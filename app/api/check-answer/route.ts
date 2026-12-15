import { NextResponse } from "next/server";
import { supabaseAdmin, getUserFromRequest } from "../../../lib/server";

const ADMIN_EMAIL = "prncparida@gmail.com";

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
    .select("id, is_free, inference_answer, inference_explanation, inference_answer_2, inference_explanation_2")
    .eq("id", articleId)
    .single();

  if (!article) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const user = await getUserFromRequest(req);
  const isAdmin = user?.email === ADMIN_EMAIL;

  let isSubscribed = false;
  if (user) {
    const { data: u } = await supabaseAdmin
      .from("users")
      .select("is_subscribed, subscribed_until")
      .eq("id", user.id)
      .single();
    isSubscribed =
      !!u?.is_subscribed &&
      (!u.subscribed_until || new Date(u.subscribed_until) > new Date());
  }

  // Premium questions need a subscription
  if (!article.is_free && !isSubscribed && !isAdmin) {
    return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  }

  const question = body?.question === 2 ? 2 : 1;
  const correctIndex = question === 2 ? article.inference_answer_2 : article.inference_answer;
  const explanation = question === 2 ? article.inference_explanation_2 : article.inference_explanation;

  // Check mode: a choice was sent
  if (typeof body?.choice === "number") {
    return NextResponse.json({
      correct: body.choice === correctIndex,
      correct_index: correctIndex,
      explanation,
    });
  }

  // Reveal mode: only for a logged-in student who already attempted this article
  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  const { data: attempt } = await supabaseAdmin
    .from("article_leaderboard")
    .select("inference_correct")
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
  });
}