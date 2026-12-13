"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Display only. The server decides the real price (see lib/plans.ts).
const PLANS = [
  { id: "weekly", label: "1 Week", price: 29, duration: "7 days", tag: null, perDay: "Rs.4.1/day" },
  { id: "monthly", label: "1 Month", price: 49, duration: "30 days", tag: "Most Popular", perDay: "Rs.1.6/day" },
  { id: "bimonthly", label: "2 Months", price: 89, duration: "60 days", tag: null, perDay: "Rs.1.5/day" },
  { id: "yearly", label: "CAT 2027 Full-Year Pack", price: 399, duration: "365 days", tag: "Best Value", perDay: "Rs.1.1/day" },
];

const GOLD = "#C9A84C";

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!name || !domain) return "your account";
  return `${name.slice(0, 2)}***@${domain}`;
}

export default function SubscribePage() {
  const router = useRouter();

  const [selectedPlan, setSelectedPlan] = useState(PLANS[1]);
  const [step, setStep] = useState<"plans" | "payment" | "verifying" | "done" | "pending">("plans");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [validUntil, setValidUntil] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setEmail(data.session?.user.email ?? "");
    });
  }, []);

  async function confirmPayment(resp: any, token: string) {
    setStep("verifying");
    try {
      const res = await fetch("/api/verify-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          razorpay_order_id: resp.razorpay_order_id,
          razorpay_payment_id: resp.razorpay_payment_id,
          razorpay_signature: resp.razorpay_signature,
        }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setValidUntil(result.subscribed_until ?? null);
        setStep("done");
      } else {
        throw new Error(result.error || "not confirmed");
      }
    } catch {
      // Payment went through, but the page couldn't confirm it.
      // The Razorpay webhook will still activate access.
      setPaymentId(resp.razorpay_payment_id);
      setStep("pending");
    } finally {
      setBusy(false);
    }
  }

  async function handlePay() {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session) {
      router.push("/login");
      return;
    }

    setMessage("");
    setBusy(true);

    try {
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ plan: selectedPlan.id }),
      });
      const order = await res.json();

      if (!res.ok) {
        setMessage(order.error || "Could not start payment. Please try again.");
        setBusy(false);
        return;
      }

      if (!(window as any).Razorpay) {
        setMessage("The payment window is still loading. Please try again in a moment.");
        setBusy(false);
        return;
      }

      const rzp = new (window as any).Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "Articles Daily+",
        description: `${selectedPlan.label} subscription`,
        order_id: order.order_id,
        theme: { color: GOLD },
        prefill: { email: session.user.email },
        handler: (resp: any) => confirmPayment(resp, session.access_token),
        modal: {
          ondismiss: () => setBusy(false),
        },
      });
      rzp.open();
    } catch {
      setMessage("Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  const btnGold = {
    width: "100%",
    background: GOLD,
    border: "none",
    padding: "15px",
    borderRadius: "10px",
    fontWeight: "bold" as const,
    color: "#000",
    fontSize: "16px",
    cursor: "pointer",
    fontFamily: "DM Sans",
  };

  const screen = {
    minHeight: "100vh",
    background: "#0A0A0A",
    color: "#F5F0E8",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "DM Sans",
    padding: "20px",
  };

  if (step === "verifying") {
    return (
      <main style={screen}>
        <div style={{ textAlign: "center" }}>
          <p style={{ color: GOLD, fontSize: "20px", marginBottom: "12px" }}>
            Confirming your payment...
          </p>
          <p style={{ color: "#888", fontSize: "14px" }}>
            Please keep this page open for a few seconds.
          </p>
        </div>
      </main>
    );
  }

  if (step === "done") {
    const until = validUntil
      ? new Date(validUntil).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
      : null;
    return (
      <main style={screen}>
        <div style={{ textAlign: "center", maxWidth: "420px" }}>
          <div style={{ fontSize: "56px", marginBottom: "24px", color: GOLD }}>✓</div>
          <h2 style={{ color: GOLD, fontSize: "28px", marginBottom: "12px" }}>You&apos;re in!</h2>
          <p style={{ color: "#888", fontSize: "16px", marginBottom: "32px", lineHeight: "1.6" }}>
            Your <strong style={{ color: "#F5F0E8" }}>{selectedPlan.label}</strong> subscription is active
            {until ? <> until <strong style={{ color: "#F5F0E8" }}>{until}</strong></> : null}.
          </p>
          <button
            onClick={() => router.push("/articles")}
            style={{ ...btnGold, width: "auto", padding: "16px 40px", borderRadius: "12px" }}
          >
            Read Articles
          </button>
        </div>
      </main>
    );
  }

  if (step === "pending") {
    return (
      <main style={screen}>
        <div style={{ textAlign: "center", maxWidth: "460px" }}>
          <h2 style={{ color: GOLD, fontSize: "24px", marginBottom: "12px" }}>Payment received</h2>
          <p style={{ color: "#999", fontSize: "15px", marginBottom: "16px", lineHeight: "1.6" }}>
            Your access is being activated and should appear within a few minutes. You don&apos;t need to pay again.
          </p>
          <p style={{ color: "#666", fontSize: "13px", marginBottom: "28px" }}>
            Payment ID (keep this for support): <span style={{ color: "#F5F0E8" }}>{paymentId}</span>
          </p>
          <button
            onClick={() => router.push("/articles")}
            style={{ ...btnGold, width: "auto", padding: "14px 32px", borderRadius: "12px" }}
          >
            Go to Articles
          </button>
          <p style={{ color: "#666", fontSize: "13px", marginTop: "24px" }}>
            Still not active after 10 minutes? Message us on{" "}
            <a href="https://t.me/astiflingsoul" target="_blank" rel="noreferrer" style={{ color: GOLD }}>Telegram</a>{" "}
            or email{" "}
            <a href="mailto:articlesdailycat@gmail.com" style={{ color: GOLD }}>articlesdailycat@gmail.com</a>.
          </p>
        </div>
      </main>
    );
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />

      <main style={{ minHeight: "100vh", background: "#0A0A0A", color: "#F5F0E8", padding: "60px 20px", fontFamily: "DM Sans" }}>
        <div style={{ maxWidth: "600px", margin: "0 auto" }}>
          <button
            onClick={() => (step === "plans" ? router.push("/articles") : setStep("plans"))}
            style={{
              background: "transparent",
              border: "1px solid rgba(201,168,76,0.3)",
              color: GOLD,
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

          {step === "plans" && (
            <>
              <h1 style={{ fontSize: "clamp(1.6rem, 5vw, 2rem)", fontWeight: "bold", marginBottom: "8px", lineHeight: 1.2 }}>
                Your daily <span style={{ color: GOLD }}>CAT VARC</span> practice starts here
              </h1>
              <p style={{ color: "#888", marginBottom: "40px", lineHeight: 1.6, fontSize: "15px" }}>
                Choose your plan. Instant access to all 4 daily articles, paragraph breakdown, author tone, word meanings, daily inference challenge and Scan Mode.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginBottom: "32px" }}>
                {PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan)}
                    style={{
                      border: selectedPlan.id === plan.id ? "2px solid #C9A84C" : "1px solid rgba(201,168,76,0.2)",
                      borderRadius: "16px",
                      padding: "20px 24px",
                      cursor: "pointer",
                      background: selectedPlan.id === plan.id ? "rgba(201,168,76,0.05)" : "#111",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontSize: "17px", fontWeight: "bold" }}>{plan.label}</span>
                        {plan.tag && (
                          <span style={{ background: GOLD, color: "#000", fontSize: "11px", fontWeight: "bold", padding: "2px 8px", borderRadius: "20px" }}>
                            {plan.tag}
                          </span>
                        )}
                      </div>
                      <div style={{ color: "#888", fontSize: "13px", marginTop: "4px" }}>
                        {plan.duration} access
                        {plan.id === "yearly" ? " · one-time payment" : ""}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "22px", fontWeight: "bold", color: GOLD }}>Rs.{plan.price}</div>
                      <div style={{ color: "#888", fontSize: "12px", marginTop: "2px" }}>{plan.perDay}</div>
                    </div>
                  </div>
                ))}
              </div>

              <p style={{ color: "#888", fontSize: "13px", marginBottom: "16px", textAlign: "center" }}>
                One-time payment. No auto-renewal.
              </p>

              <button onClick={() => setStep("payment")} style={btnGold}>
                Continue
              </button>
            </>
          )}

          {step === "payment" && (
            <>
              <h2 style={{ fontSize: "26px", fontWeight: "bold", marginBottom: "6px" }}>
                Pay Rs.{selectedPlan.price}
              </h2>
              <p style={{ color: "#888", marginBottom: "36px" }}>
                {selectedPlan.label} · {selectedPlan.duration}
              </p>

              <div style={{ background: "#111", border: "1px solid rgba(201,168,76,0.2)", borderRadius: "16px", padding: "24px" }}>
                <p style={{ fontSize: "14px", color: "#F5F0E8", marginBottom: "8px" }}>
                  Access will be added to{" "}
                  <strong>{email ? maskEmail(email) : "your account"}</strong>
                </p>
                <p style={{ color: "#888", fontSize: "13px", marginBottom: "20px", lineHeight: 1.6 }}>
                  Pay via Card, UPI or Netbanking. Access is added automatically after payment, so you don&apos;t need to wait on this page.
                </p>

                <div style={{ background: "rgba(201,168,76,0.05)", border: "1px solid rgba(201,168,76,0.15)", borderRadius: "8px", padding: "10px 14px", marginBottom: "16px" }}>
                  <span style={{ color: "#888", fontSize: "12px", lineHeight: 1.5 }}>
                    Secure payment via Razorpay · UPI, Card &amp; Netbanking accepted
                  </span>
                </div>

                <div style={{ background: "rgba(255,200,50,0.04)", border: "1px solid rgba(255,200,50,0.25)", borderRadius: "8px", padding: "14px 16px", marginBottom: "16px" }}>
                  <p style={{ fontSize: "12px", color: "#999", lineHeight: 1.7, margin: "0 0 10px 0" }}>
                    If your access hasn&apos;t appeared within 10 minutes of paying, refresh this page or contact us with your payment ID. Refunds for failed payments are handled through Razorpay.
                  </p>
                  <p style={{ fontSize: "11px", color: "#666", lineHeight: 1.7, margin: 0 }}>
                    Need help? Telegram:{" "}
                    <a href="https://t.me/astiflingsoul" target="_blank" rel="noreferrer" style={{ color: GOLD, textDecoration: "none" }}>@astiflingsoul</a>
                    {" · "}Instagram:{" "}
                    <a href="https://www.instagram.com/articlesdaily_cat" target="_blank" rel="noreferrer" style={{ color: GOLD, textDecoration: "none" }}>@articlesdaily_cat</a>
                    {" · "}Email:{" "}
                    <a href="mailto:articlesdailycat@gmail.com" style={{ color: GOLD, textDecoration: "none" }}>articlesdailycat@gmail.com</a>
                  </p>
                </div>

                {message && (
                  <p role="status" style={{ color: "#f0a0a0", fontSize: "13px", marginBottom: "12px" }}>
                    {message}
                  </p>
                )}

                <button onClick={handlePay} disabled={busy} style={{ ...btnGold, opacity: busy ? 0.6 : 1, cursor: busy ? "not-allowed" : "pointer" }}>
                  {busy ? "Opening payment..." : `Pay Rs.${selectedPlan.price} Now`}
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}