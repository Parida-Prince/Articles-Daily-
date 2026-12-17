import { NextResponse } from "next/server";
import { supabaseAdmin, getUserFromRequest } from "../../../lib/server";

const ADMIN_EMAIL = "prncparida@gmail.com";

// Indian Standard Time helpers, so week and day boundaries match Indian users
function istNow() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000);
}

function istTodayStartIso() {
  const today = istNow().toISOString().split("T")[0];
  return new Date(today + "T00:00:00+05:30").toISOString();
}

function getWeekStartIST() {
  const d = istNow();
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  d.setUTCDate(diff);
  return d.toISOString().split("T")[0];
}

export async function POST(req: Request) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const articleId = body?.article_id;
  const seconds = Number(body?.seconds);

  if (!articleId || !Number.isFinite(seconds)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (seconds < 30) {
    return NextResponse.json({ saved: false, reason: "too_short" });
  }
  const cleanSeconds = Math.min(Math.round(seconds), 21600);

  const { data: article } = await supabaseAdmin
    .from("articles")
    .select("id, genre, is_free")
    .eq("id", articleId)
    .single();

  if (!article) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const { data: profile } = await supabaseAdmin
    .from("users")
    .select("is_subscribed, subscribed_until")
    .eq("id", user.id)
    .single();

  const isAdmin = user.email === ADMIN_EMAIL;
  const hasActiveSub =
    !!profile?.is_subscribed &&
    !!profile?.subscribed_until &&
    new Date(profile.subscribed_until) > new Date();

  if (!article.is_free && !hasActiveSub && !isAdmin) {
    return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  }

  // One recorded session per user per article per day
  const { data: existing } = await supabaseAdmin
    .from("reading_sessions")
    .select("id")
    .eq("user_id", user.id)
    .eq("article_id", article.id)
    .gte("completed_at", istTodayStartIso())
    .limit(1);

  if (existing && existing.length > 0) {
    return NextResponse.json({ saved: false, already_recorded: true });
  }

  const { error: insertError } = await supabaseAdmin.from("reading_sessions").insert({
    user_id: user.id,
    article_id: article.id,
    genre: article.genre ?? "Unknown",
    time_taken_seconds: cleanSeconds,
    completed_at: new Date().toISOString(),
    week_start: getWeekStartIST(),
  });

  if (insertError) {
    return NextResponse.json({ error: "Could not save" }, { status: 500 });
  }

  return NextResponse.json({ saved: true });
}