import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { getPlan } from "../../../lib/plans";
import { supabaseAdmin, getUserFromRequest } from "../../../lib/server";

const razorpay = new Razorpay({
  key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(req: Request) {
  try {
    // 1. Only logged-in users can create an order
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Please log in first" }, { status: 401 });
    }

    // 2. The browser sends only the plan name. The price is looked up here.
    const body = await req.json();
    const plan = getPlan(body?.plan);
    if (!plan) {
      return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
    }

    // 3. Create the order with the server's price
    const order = await razorpay.orders.create({
      amount: plan.amountPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      notes: { user_id: user.id, plan_code: plan.code },
    });

    // 4. Save the order so the payment check can confirm the price later
    const { error: insertError } = await supabaseAdmin.from("payment_orders").insert({
      order_id: order.id,
      user_id: user.id,
      plan_code: plan.code,
      amount_paise: plan.amountPaise,
      status: "created",
    });
    if (insertError) {
      console.error("payment_orders insert failed:", insertError);
      return NextResponse.json({ error: "Could not save order" }, { status: 500 });
    }

    return NextResponse.json({
      id: order.id,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("create-order error:", error);
    return NextResponse.json({ error: "Failed to create Razorpay order" }, { status: 500 });
  }
}