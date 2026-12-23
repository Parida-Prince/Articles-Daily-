import { NextResponse } from "next/server";
import { supabaseAdmin, getUserFromRequest } from "../../../lib/server";
import { loadAccessUser } from "../../../lib/access-server";
import { ADMIN_EMAIL, canReadArticle } from "../../../lib/access-rules";

// Body:
//   { article_id, question: 1 | 2, choice: number }  -> checks one answer
//   { article_id }                                    -> reveals a previous attempt (logged-in only)
export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const articleId = body?.article_id;
  if (!articleId) {
    return NextResponse.json({ error: "Missing article_id" }, { status: 400 });
  }

  const { data: article } = await supabaseAdmin
    .from("articles")
    .select("id, is_free, article_date, inference_answer, inference_explanation, inference_answer_2, inference_explanation_2, inference_traps")
    .eq("id", articleId)
    .single();

  if (!article) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const user = await getUserFromRequest(req);
  const isAdmin = user?.email === ADMIN_EMAIL;

  // Check mode: a choice was sent. Needs the same access as reading the article.
  if (typeof body?.choice === "number") {
    const profile = user ? await loadAccessUser(user.id) : null;
    if (!canReadArticle(profile, article, isAdmin)) {
      return NextResponse.json({ error: "Subscription required" }, { status: 403 });
    }
    const question = body?.question === 2 ? 2 : 1;
    const correctIndex = question === 2 ? article.inference_answer_2 : article.inference_answer;
    const explanation = question === 2 ? article.inference_explanation_2 : article.inference_explanation;
    const correct = body.choice === correctIndex;
    // Only a wrong Q1 choice gets a trap tag back, and only the tag for the option chosen
    const trapFellFor =
      !correct && question === 1 && Array.isArray(article.inference_traps)
        ? (article.inference_traps[body.choice] ?? null)
        : null;
    return NextResponse.json({
      correct,
      correct_index: correctIndex,
      explanation,
      trap_fell_for: trapFellFor,
    });
  }

  // Reveal mode: only for a logged-in student who already attempted this article
  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  const { data: attempt } = await supabaseAdmin
    .from("article_leaderboard")
    .select("inference_correct, trap_fell_for, chosen_option")
    .eq("article_id", articleId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: "No attempt found" }, { status: 404 });
  }

  return NextResponse.json({
    correct: attempt.inference_correct,
    correct_index: article.inference_answer,
    explanation: article.inference_explanation,
    trap_fell_for: attempt.trap_fell_for ?? null,
    choice: attempt.chosen_option ?? null,
  });
}
