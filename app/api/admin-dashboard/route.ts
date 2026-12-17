import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, getUserFromRequest } from "../../../lib/server";

const ADMIN_EMAIL = "prncparida@gmail.com";

export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user || user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const in7days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const { data: active, error: e1 } = await supabaseAdmin
    .from("users")
    .select("email, plan, subscribed_until")
    .eq("is_subscribed", true)
    .gt("subscribed_until", nowIso)
    .order("subscribed_until", { ascending: true });

  const { data: expiring, error: e2 } = await supabaseAdmin
    .from("users")
    .select("email, plan, subscribed_until")
    .eq("is_subscribed", true)
    .gt("subscribed_until", nowIso)
    .lt("subscribed_until", in7days)
    .order("subscribed_until", { ascending: true });

  const { data: monthSubs, error: e3 } = await supabaseAdmin
    .from("users")
    .select("plan, subscribed_until")
    .eq("is_subscribed", true)
    .gte("subscribed_until", startOfMonth);

  if (e1 || e2 || e3) {
    return NextResponse.json({ error: "Could not load dashboard" }, { status: 500 });
  }

  return NextResponse.json({
    active: active ?? [],
    expiring: expiring ?? [],
    monthSubs: monthSubs ?? [],
  });
}