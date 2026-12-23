import { NextResponse } from "next/server";
import { supabaseAdmin, getUserFromRequest } from "../../../lib/server";
import { loadAccessUser } from "../../../lib/access-server";
import { ADMIN_EMAIL, canReadArticle } from "../../../lib/access-rules";

const VRS_LAUNCH_DATE = "2026-06-11";

// Same Flesch-Kincaid formula the article page used, now run on the server
function getFleschKincaid(text: string | null | undefined): number | null {
  if (!text) return null;
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
  const words = text.trim().split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  if (sentences === 0 || wordCount === 0) return null;
  const syllables = words.reduce((total, word) => {
    word = word.toLowerCase().replace(/[^a-z]/g, "");
    if (word.length <= 3) return total + 1;
    const count = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
    return total + (count ? count.length : 1);
  }, 0);
  const score = 206.835 - 1.015 * (wordCount / sentences) - 84.6 * (syllables / wordCount);
  return Math.round(score);
}

function getDifficultyMultiplier(fkScore: number): number {
  if (fkScore >= 70) return 0.8;
  if (fkScore >= 50) return 1.0;
  if (fkScore >= 30) return 1.25;
  return 1.5;
}

function computeVRS(entries: any[]): number {
  if (!entries || entries.length === 0) return 0;
  const postLaunch = entries.filter(e => {
    const d = e.created_at ? e.created_at.split("T")[0] : "";
    return d >= VRS_LAUNCH_DATE;
  });
  let accuracyPoints = 0;
  let speedBonus = 0;
  postLaunch.forEach(e => {
    const fk = e.fk_score ?? 55;
    const mult = getDifficultyMultiplier(fk);
    if (e.inference_correct) {
      accuracyPoints += 60 * mult;
      const expectedSecs = (e.estimated_read_time_mins ?? 4) * 60;
      if (e.reading_time_seconds < expectedSecs) speedBonus += 5;
    }
  });
  const volumePoints = postLaunch.length * 8;
  const cappedSpeed = Math.min(speedBonus, 100);
  return Math.round(accuracyPoints + volumePoints + cappedSpeed);
}

function cleanSeconds(value: any): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 6 * 60 * 60); // cap at 6 hours
}

// Body: { article_id, choice: number, reading_time_seconds, solving_time_seconds }
export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const articleId = body?.article_id;
  const choice = body?.choice;
  if (!articleId || typeof choice !== "number") {
    return NextResponse.json({ error: "Missing article_id or choice" }, { status: 400 });
  }

  const readingSeconds = cleanSeconds(body?.reading_time_seconds);
  const solvingSeconds = cleanSeconds(body?.solving_time_seconds);

  const { data: article } = await supabaseAdmin
    .from("articles")
    .select("id, is_free, article_date, genre, estimated_read_time, body, inference_answer, inference_explanation, inference_traps, inference_question_type")
    .eq("id", articleId)
    .single();
  if (!article) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const profile = await loadAccessUser(user.id);
  const isAdmin = user.email === ADMIN_EMAIL;

  if (!canReadArticle(profile, article, isAdmin)) {
    return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  }

  // One attempt per student per article. If one exists, keep its result.
  const { data: existing } = await supabaseAdmin
    .from("article_leaderboard")
    .select("id, inference_correct, trap_fell_for, chosen_option")
    .eq("article_id", article.id)
    .eq("user_id", user.id)
    .maybeSingle();

  let correct: boolean;
  let trapFellFor: string | null = null;
  // The option the reader actually saved; the first answer is the one that counts
  let savedChoice: number | null = null;
  if (existing) {
    correct = !!existing.inference_correct;
    trapFellFor = existing.trap_fell_for ?? null;
    savedChoice = existing.chosen_option ?? null;
  } else {
    correct = choice === article.inference_answer;
    savedChoice = choice;
    trapFellFor = correct || !Array.isArray(article.inference_traps)
      ? null
      : (article.inference_traps[choice] ?? null);
    const fk = getFleschKincaid(article.body) ?? 55;
    const displayName = profile?.display_name ?? (user.email ?? "reader").split("@")[0];
    const { error: insertError } = await supabaseAdmin.from("article_leaderboard").insert({
      user_id: user.id,
      article_id: article.id,
      display_name: displayName,
      reading_time_seconds: readingSeconds,
      solving_time_seconds: solvingSeconds,
      inference_correct: correct,
      is_free_article: article.is_free,
      article_date: article.article_date,
      fk_score: fk,
      estimated_read_time_mins: article.estimated_read_time ?? 4,
      question_type: article.inference_question_type ?? null,
      chosen_option: choice,
      // The trap tag for the option the reader chose; null when correct or when no tags exist
      trap_fell_for: trapFellFor,
    });
    if (insertError) {
      return NextResponse.json({ error: "Could not save attempt" }, { status: 500 });
    }
  }

  // Recalculate VRS from all of this student's attempts
  const { data: entries } = await supabaseAdmin
    .from("article_leaderboard")
    .select("inference_correct, reading_time_seconds, fk_score, estimated_read_time_mins, created_at")
    .eq("user_id", user.id);
  const vrsScore = computeVRS(entries ?? []);
  await supabaseAdmin.from("users").update({ vrs_score: vrsScore }).eq("id", user.id);

  return NextResponse.json({
    correct,
    correct_index: article.inference_answer,
    explanation: article.inference_explanation,
    vrs_score: vrsScore,
    already_attempted: !!existing,
    trap_fell_for: correct ? null : trapFellFor,
    choice: savedChoice,
  });
}