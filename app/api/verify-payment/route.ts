import { NextResponse } from "next/server";
import { getPlan } from "../../../lib/plans";
import { supabaseAdmin, getUserFromRequest, hmacHex, safeEqual } from "../../../lib/server";

export async function POST(req: Request) {
  try {
    // 1. Only a logged-in user can confirm a payment
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Please log in first" }, { status: 401 });
    }

    const body = await req.json();
    const razorpay_order_id = String(body?.razorpay_order_id ?? "");
    const razorpay_payment_id = String(body?.razorpay_payment_id ?? "");
    const razorpay_signature = String(body?.razorpay_signature ?? "");

    // 2. Check the Razorpay signature. Proves the payment really happened.
    const expected = hmacHex(
      process.env.RAZORPAY_KEY_SECRET!,
      `${razorpay_order_id}|${razorpay_payment_id}`
    );
    if (!safeEqual(expected, razorpay_signature)) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    // 3. Load the order we saved when it was created
    const { data: order } = await supabaseAdmin
      .from("payment_orders")
      .select("*")
      .eq("order_id", razorpay_order_id)
      .single();

    // The order must belong to this user
    if (!order || order.user_id !== user.id) {
      return NextResponse.json({ error: "Order not found" }, { status: 403 });
    }

    const plan = getPlan(order.plan_code);
    if (!plan) {
      return NextResponse.json({ error: "Unknown plan on order" }, { status: 500 });
    }

    // 4. Record the payment and grant access (one safe database step)
    const { data, error } = await supabaseAdmin.rpc("process_captured_payment", {
      p_user: user.id,
      p_email: user.email,
      p_plan: plan.code,
      p_days: plan.days,
      p_order_id: razorpay_order_id,
      p_payment_id: razorpay_payment_id,
      p_amount: order.amount_paise,
    });

    if (error) {
      console.error("Grant access error:", error);
      return NextResponse.json({ error: "Activation failed" }, { status: 500 });
    }

    await supabaseAdmin
      .from("payment_orders")
      .update({ status: "paid" })
      .eq("order_id", razorpay_order_id);

    return NextResponse.json({
      success: true,
      subscribed_until: data?.subscribed_until ?? null,
    });
  } catch (error) {
    console.error("verify-payment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}