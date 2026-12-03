"use client";

import { useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const PLANS = [
  {
    id: "weekly",
    label: "1 Week",
    price: 29,
    duration: "7 days",
    tag: null,
    perDay: "Rs.4.1/day",
  },
  {
    id: "monthly",
    label: "1 Month",
    price: 49,
    duration: "30 days",
    tag: "Most Popular",
    perDay: "Rs.1.6/day",
  },
  {
    id: "bimonthly",
    label: "2 Months",
    price: 89,
    duration: "60 days",
    tag: "Best Value",
    perDay: "Rs.1.5/day",
  },
];

export default function SubscribePage() {

  const router = useRouter();

  const [selectedPlan, setSelectedPlan] = useState(PLANS[1]);

  const [step, setStep] = useState<"plans" | "payment" | "done">("plans");

  const [verifying, setVerifying] = useState(false);

  async function handleRazorpayPayment() {

    try {

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {

        alert("Please log in first before subscribing.");

        router.push("/login");

        return;

      }

      const response = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: selectedPlan.price,
          plan: selectedPlan.id,
        }),
      });

      const order = await response.json();

      const options = {

        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,

        amount: order.amount,

        currency: order.currency,

        name: "Articles Daily+",

        description: `${selectedPlan.label} Subscription`,

        order_id: order.id,

        theme: { color: "#C9A84C" },

        prefill: { email: user.email },

        handler: async function (response: any) {

          setVerifying(true);

          try {

            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                plan: selectedPlan.id,
                user_id: user.id,
                email: user.email,
              }),
            });

            const result = await verifyRes.json();

            if (result.success) {

              setStep("done");

            } else {

              alert("Payment verification failed. Please contact support.");

            }

          } catch {

            alert(
              "Verification error. Save this payment ID: " +
                response.razorpay_payment_id
            );

          }

          setVerifying(false);

        },

        modal: {
          ondismiss: function () {
            console.log("Payment popup closed");
          },
        },

      };

      const razorpay = new (window as any).Razorpay(options);

      razorpay.open();

    } catch (error) {

      console.log(error);

      alert("Failed to start payment.");

    }

  }

  if (verifying) {

    return (

      <main
        style={{
          minHeight: "100vh",
          background: "#0A0A0A",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "DM Sans",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <p style={{ color: "#C9A84C", fontSize: "20px", marginBottom: "12px" }}>
            Verifying your payment...
          </p>
          <p style={{ color: "#555", fontSize: "14px" }}>
            Please don&apos;t close this window.
          </p>
        </div>
      </main>

    );

  }

  if (step === "done") {

    return (

      <main
        style={{
          minHeight: "100vh",
          background: "#0A0A0A",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "DM Sans",
          padding: "20px",
        }}
      >
        <div style={{ textAlign: "center", maxWidth: "420px" }}>
          <div style={{ fontSize: "64px", marginBottom: "24px" }}>done</div>
          <h2 style={{ color: "#C9A84C", fontSize: "28px", marginBottom: "12px" }}>
            You&apos;re in!
          </h2>
          <p style={{ color: "#888", fontSize: "16px", marginBottom: "32px", lineHeight: "1.6" }}>
            Your{" "}
            <strong style={{ color: "#F5F0E8" }}>{selectedPlan.label}</strong>{" "}
            subscription is now active.
          </p>
          <button
            onClick={() => router.push("/articles")}
            style={{
              background: "#C9A84C",
              border: "none",
              padding: "16px 40px",
              borderRadius: "12px",
              fontWeight: "bold",
              color: "#000",
              fontSize: "16px",
              cursor: "pointer",
              fontFamily: "DM Sans",
            }}
          >
            Read Articles
          </button>
        </div>
      </main>

    );

  }

  return (

    <>

      <Script src="https://checkout.razorpay.com/v1/checkout.js" />

      <main
        style={{
          minHeight: "100vh",
          background: "#0A0A0A",
          color: "#F5F0E8",
          padding: "60px 20px",
          fontFamily: "DM Sans",
        }}
      >

        <div style={{ maxWidth: "600px", margin: "0 auto" }}>

          <button
            onClick={() =>
              step === "plans" ? router.push("/articles") : setStep("plans")
            }
            style={{
              background: "transparent",
              border: "1px solid rgba(201,168,76,0.3)",
              color: "#C9A84C",
              padding: "8px 18px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "14px",
              marginBottom: "40px",
              fontFamily: "DM Sans",
            }}
          >
            Back
          </button>

          {/* PLANS STEP */}

          {step === "plans" && (

            <>

              <h1
                style={{
                  fontSize: "clamp(1.6rem, 5vw, 2rem)",
                  fontWeight: "bold",
                  marginBottom: "8px",
                  lineHeight: 1.2,
                }}
              >
                Start reading like a{" "}
                <span style={{ color: "#C9A84C" }}>99%iler</span>
              </h1>

              <p
                style={{
                  color: "#888",
                  marginBottom: "40px",
                  lineHeight: 1.6,
                  fontSize: "15px",
                }}
              >
                Choose your plan. Instant access to all 4 daily articles + para breakdown, author tone, word meanings, daily inference challenge and Scan Mode.
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  marginBottom: "32px",
                }}
              >

                {PLANS.map((plan) => (

                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan)}
                    style={{
                      border:
                        selectedPlan.id === plan.id
                          ? "2px solid #C9A84C"
                          : "1px solid rgba(201,168,76,0.2)",
                      borderRadius: "16px",
                      padding: "20px 24px",
                      cursor: "pointer",
                      background:
                        selectedPlan.id === plan.id
                          ? "rgba(201,168,76,0.05)"
                          : "#111",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      transition: "0.2s",
                    }}
                  >

                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontSize: "17px", fontWeight: "bold" }}>
                          {plan.label}
                        </span>
                        {plan.tag && (
                          <span
                            style={{
                              background: "#C9A84C",
                              color: "#000",
                              fontSize: "11px",
                              fontWeight: "bold",
                              padding: "2px 8px",
                              borderRadius: "20px",
                            }}
                          >
                            {plan.tag}
                          </span>
                        )}
                      </div>
                      <div style={{ color: "#666", fontSize: "13px", marginTop: "4px" }}>
                        {plan.duration} access
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "22px", fontWeight: "bold", color: "#C9A84C" }}>
                        Rs.{plan.price}
                      </div>
                      <div style={{ color: "#666", fontSize: "12px", marginTop: "2px" }}>
                        {plan.perDay}
                      </div>
                    </div>

                  </div>

                ))}

              </div>

              <button
                onClick={() => setStep("payment")}
                style={{
                  width: "100%",
                  background: "#C9A84C",
                  border: "none",
                  padding: "16px",
                  borderRadius: "12px",
                  fontWeight: "bold",
                  color: "#000",
                  fontSize: "17px",
                  cursor: "pointer",
                  fontFamily: "DM Sans",
                }}
              >
                Continue
              </button>

            </>

          )}

          {/* PAYMENT STEP */}

          {step === "payment" && (

            <>

              <h2 style={{ fontSize: "26px", fontWeight: "bold", marginBottom: "6px" }}>
                Pay Rs.{selectedPlan.price}
              </h2>

              <p style={{ color: "#888", marginBottom: "36px" }}>
                {selectedPlan.label} &middot; {selectedPlan.duration}
              </p>

              <div
                style={{
                  background: "#111",
                  border: "1px solid rgba(201,168,76,0.2)",
                  borderRadius: "16px",
                  padding: "24px",
                }}
              >

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px",
                  }}
                >
                  <span style={{ fontWeight: "bold", fontSize: "16px" }}>
                    Pay via Card / UPI / Netbanking
                  </span>
                  <span
                    style={{
                      background: "rgba(201,168,76,0.1)",
                      color: "#C9A84C",
                      fontSize: "11px",
                      padding: "3px 10px",
                      borderRadius: "20px",
                      fontWeight: "bold",
                    }}
                  >
                    INSTANT
                  </span>
                </div>

                <p style={{ color: "#666", fontSize: "13px", marginBottom: "20px" }}>
                  Subscription activates immediately after payment.
                </p>

                {/* Trust strip */}
                <div
                  style={{
                    background: "rgba(201,168,76,0.05)",
                    border: "1px solid rgba(201,168,76,0.15)",
                    borderRadius: "8px",
                    padding: "10px 14px",
                    marginBottom: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span style={{ color: "#888", fontSize: "12px", lineHeight: 1.5 }}>
                    Secure payment via Razorpay &middot; UPI, Card &amp; Netbanking accepted
                  </span>
                </div>

                {/* IMPORTANT NOTE */}
                <div
                  style={{
                    background: "rgba(255,200,50,0.04)",
                    border: "1px solid rgba(255,200,50,0.25)",
                    borderRadius: "8px",
                    padding: "14px 16px",
                    marginBottom: "16px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: "bold",
                      color: "#f0c040",
                      fontFamily: "sans-serif",
                      letterSpacing: "0.08em",
                      marginBottom: "6px",
                    }}
                  >
                    IMPORTANT &mdash; PLEASE READ BEFORE PAYING
                  </div>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#999",
                      lineHeight: 1.7,
                      margin: "0 0 10px 0",
                      fontFamily: "sans-serif",
                    }}
                  >
                    After completing your payment, <strong style={{ color: "#F5F0E8" }}>please wait for the page to redirect automatically</strong> to confirm your subscription. Do not close the browser or navigate away immediately &mdash; this allows the payment to be recorded and your premium access to be activated without any issues.
                  </p>
                  <p
                    style={{
                      fontSize: "11px",
                      color: "#666",
                      lineHeight: 1.7,
                      margin: 0,
                      fontFamily: "sans-serif",
                    }}
                  >
                    Facing an issue? Contact us:<br />
                    Telegram: <a href="https://t.me/astiflingsoul" target="_blank" rel="noreferrer" style={{ color: "#C9A84C", textDecoration: "none" }}>@astiflingsoul</a>
                    &nbsp;&middot;&nbsp;
                    Instagram: <a href="https://www.instagram.com/articlesdaily_cat" target="_blank" rel="noreferrer" style={{ color: "#C9A84C", textDecoration: "none" }}>@articlesdaily_cat</a>
                    &nbsp;&middot;&nbsp;
                    Email: <a href="mailto:articlesdailycat@gmail.com" style={{ color: "#C9A84C", textDecoration: "none" }}>articlesdailycat@gmail.com</a>
                  </p>
                </div>

                {/* PAY BUTTON — DO NOT MODIFY */}
                <button
                  onClick={handleRazorpayPayment}
                  style={{
                    width: "100%",
                    background: "#C9A84C",
                    border: "none",
                    padding: "15px",
                    borderRadius: "10px",
                    fontWeight: "bold",
                    color: "#000",
                    fontSize: "16px",
                    cursor: "pointer",
                    fontFamily: "DM Sans",
                  }}
                >
                  Pay Rs.{selectedPlan.price} Now
                </button>

              </div>

            </>

          )}

        </div>

      </main>

    </>

  );

}