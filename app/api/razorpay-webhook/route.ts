import { NextResponse } from "next/server";
import { getPlan } from "../../../lib/plans";
import { supabaseAdmin, hmacHex, safeEqual } from "../../../lib/server";

export async function POST(req: Request) {
  const raw = await req.text();

  // Check the message really came from Razorpay
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  const expected = hmacHex(process.env.RAZORPAY_WEBHOOK_SECRET!, raw);
  if (!safeEqual(expected, sig)) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  const event = JSON.parse(raw);
  if (event.event !== "payment.captured") {
    return NextResponse.json({ ignored: true });
  }

  const payment = event.payload.payment.entity;

  const { data: order } = await supabaseAdmin
    .from("payment_orders")
    .select("*")
    .eq("order_id", payment.order_id)
    .single();

  // Reply 200 for unknown or mismatched orders so Razorpay stops retrying.
  // The console log lets us find them later.
  if (!order) {
    console.error("Webhook: unknown order", payment.order_id);
    return NextResponse.json({ ok: true });
  }
  if (payment.amount !== order.amount_paise) {
    console.error("Webhook: amount mismatch", payment.order_id);
    return NextResponse.json({ ok: true });
  }

  const plan = getPlan(order.plan_code);
  if (!plan) return NextResponse.json({ ok: true });

  const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(order.user_id);
  const email = authUser?.user?.email ?? null;

  const { error } = await supabaseAdmin.rpc("process_captured_payment", {
    p_user: order.user_id,
    p_email: email,
    p_plan: plan.code,
    p_days: plan.days,
    p_order_id: order.order_id,
    p_payment_id: payment.id,
    p_amount: order.amount_paise,
  });

  if (error) {
    console.error("Webhook grant error", error);
    // A non-200 reply makes Razorpay retry later
    return NextResponse.json({ error: "Retry" }, { status: 500 });
  }

  await supabaseAdmin
    .from("payment_orders")
    .update({ status: "paid" })
    .eq("order_id", order.order_id);

  return NextResponse.json({ ok: true });
}