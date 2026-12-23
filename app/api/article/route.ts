import { NextResponse } from "next/server";
import { supabaseAdmin, getUserFromRequest } from "../../../lib/server";
import { loadAccessUser } from "../../../lib/access-server";
import { ADMIN_EMAIL, canReadArticle, windowStartDate } from "../../../lib/access-rules";

// Only people with access (and admin) can see these
const PREMIUM_FIELDS = [
  "body", "paragraph_analysis", "key_words", "conclusion", "tone",
  "word_meanings", "para_summaries", "author_tone", "passage_conclusion",
  "genre_tag", "tone_explanation", "para_analysis", "scan_mode_sentences",
  "inference_question", "inference_options",
  "inference_question_2", "inference_options_2",
];

// Answers, explanations and trap tags never leave the server
const SECRET_FIELDS = [
  "inference_answer", "inference_explanation",
  "inference_answer_2", "inference_explanation_2",
  "inference_traps",
];

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const { data: article, error } = await supabaseAdmin
    .from("articles")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !article) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const user = await getUserFromRequest(req);
  const isAdmin = user?.email === ADMIN_EMAIL;
  const profile = user ? await loadAccessUser(user.id) : null;

  const fullAccess = canReadArticle(profile, article, isAdmin);
  const windowFrom = windowStartDate(profile);

  const out: Record<string, any> = { ...article };
  for (const f of SECRET_FIELDS) delete out[f];

  if (!fullAccess) {
    // Everyone without full access sees only the first paragraph
    out.body = (article.body ?? "").split(/\r?\n\r?\n+/)[0] ?? "";
    for (const f of PREMIUM_FIELDS) {
      if (f !== "body") delete out[f];
    }
  }

  out.has_full_access = fullAccess;
  // Tells the page why access is limited, so it can explain it
  out.window_from = windowFrom;                                  // e.g. "2026-12-20", or null
  out.outside_window = !fullAccess && windowFrom !== null;       // subscriber, article is before their start date
  out.free_expired = !fullAccess && article.is_free === true;    // free article after its 24 hours

  return NextResponse.json(out);
}
