import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import crypto from "crypto";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function getPlanDays(plan: string): number {
  if (plan === "weekly") return 7;
  if (plan === "monthly") return 30;
  if (plan === "bimonthly") return 60;
  return 30;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      plan,
      user_id,
      email,
    } = body;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    const now = new Date();
    const days = getPlanDays(plan);
    const subscribedUntil = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const { error: upsertError } = await supabaseAdmin
      .from("users")
      .upsert(
        {
          id: user_id,
          email: email,
          is_subscribed: true,
          is_paid: true,
          plan: plan,
          plan_start: now.toISOString(),
          subscribed_until: subscribedUntil.toISOString(),
          updated_at: now.toISOString(),
        },
        { onConflict: "id" }
      );

    if (upsertError) {
      console.error("UPSERT ERROR:", JSON.stringify(upsertError));
      return NextResponse.json({ error: "Failed to activate subscription" }, { status: 500 });
    }

    // payments insert — log error but don't fail
    const { error: paymentError } = await supabaseAdmin.from("payments").insert([
      {
        user_id: user_id,
        email: email,
        plan: plan,
        razorpay_order_id,
        razorpay_payment_id,
        status: "paid",
        created_at: now.toISOString(),
      },
    ]);

    if (paymentError) {
      console.error("PAYMENT INSERT ERROR:", JSON.stringify(paymentError));
      // Don't return error — subscription is already activated
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}