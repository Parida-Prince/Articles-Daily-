"use client";
import { useState, useEffect, Suspense } from "react";
import { createClient } from "@supabase/supabase-js";
import { useSearchParams, useRouter } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const redirectTo = searchParams?.get("redirect") ?? "/articles";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace(redirectTo);
    });
  }, []);

  const handleSubmit = async () => {
    if (!email || !password) { setError("Please enter email and password."); return; }
    setLoading(true);
    setError("");
    setMessage("");

    if (mode === "signup") {
      const { data, error: signupError } = await supabase.auth.signUp({ email, password });
      if (signupError) {
        setError(signupError.message);
      } else {
        if (data.user) {
          await supabase.from("users").upsert({ id: data.user.id, email: data.user.email, is_subscribed: false });
        }
        setMessage("Account created! You can now log in using the same email and password.");
      }
    } else {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      if (loginError) {
        setError(loginError.message);
      } else {
        router.replace(redirectTo);
      }
    }
    setLoading(false);
  };

  const handleForgotPassword = async () => {
    if (!email) { setError("Please enter your email address first."); return; }
    setLoading(true);
    setError("");
    setMessage("");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: "https://articles-daily.vercel.app/reset-password"
    });
    setLoading(false);
    if (resetError) {
      setError(resetError.message);
    } else {
      setMessage("Password reset link sent! Please check your email inbox.");
    }
  };

  const inputStyle: React.CSSProperties = {
    background: "#111",
    border: "1px solid #222",
    color: "#F5F0E8",
    padding: "14px 16px",
    borderRadius: "4px",
    fontSize: "0.95rem",
    width: "100%",
    boxSizing: "border-box",
    fontFamily: "Georgia, serif",
    outline: "none"
  };

  return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 16px" }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "12px" }}>
            {mode === "login" ? "WELCOME BACK" : mode === "signup" ? "GET STARTED" : "RESET PASSWORD"}
          </div>
          <h1 style={{ fontSize: "2rem", fontWeight: "normal" }}>
            {mode === "login" ? "Log in" : mode === "signup" ? "Create Account" : "Forgot Password"}
          </h1>
        </div>

        <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "32px" }}>
          {error && (
            <div style={{ background: "#2a1a1a", border: "1px solid #9e5a5a44", color: "#e07070", padding: "12px 16px", borderRadius: "4px", marginBottom: "20px", fontSize: "0.85rem" }}>
              {error}
            </div>
          )}
          {message && (
            <div style={{ background: "#1a2a1a", border: "1px solid #5a9e5a44", color: "#5a9e5a", padding: "12px 16px", borderRadius: "4px", marginBottom: "20px", fontSize: "0.85rem" }}>
              {message}
            </div>
          )}

          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", color: "#C9A84C", fontSize: "0.72rem", letterSpacing: "0.12em", marginBottom: "8px" }}>EMAIL</label>
            <input style={inputStyle} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" onKeyDown={e => e.key === "Enter" && (mode === "forgot" ? handleForgotPassword() : handleSubmit())} />
          </div>

          {mode !== "forgot" && (
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", color: "#C9A84C", fontSize: "0.72rem", letterSpacing: "0.12em", marginBottom: "8px" }}>PASSWORD</label>
              <input style={inputStyle} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && handleSubmit()} />
            </div>
          )}

          {mode === "forgot" ? (
            <button onClick={handleForgotPassword} disabled={loading}
              style={{ background: loading ? "#555" : "#C9A84C", color: "#0A0A0A", border: "none", padding: "14px", borderRadius: "4px", fontSize: "1rem", fontWeight: "bold", cursor: loading ? "not-allowed" : "pointer", width: "100%", marginBottom: "20px" }}>
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={loading}
              style={{ background: loading ? "#555" : "#C9A84C", color: "#0A0A0A", border: "none", padding: "14px", borderRadius: "4px", fontSize: "1rem", fontWeight: "bold", cursor: loading ? "not-allowed" : "pointer", width: "100%", marginBottom: "20px" }}>
              {loading ? "Please wait..." : mode === "login" ? "Log In" : "Create Account"}
            </button>
          )}

          <div style={{ textAlign: "center", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "10px" }}>
            {mode === "login" && (
              <button onClick={() => { setMode("forgot"); setError(""); setMessage(""); }}
                style={{ background: "transparent", border: "none", color: "#888", cursor: "pointer", fontSize: "0.82rem", textDecoration: "underline" }}>
                Forgot password?
              </button>
            )}
            {mode === "forgot" ? (
              <button onClick={() => { setMode("login"); setError(""); setMessage(""); }}
                style={{ background: "transparent", border: "none", color: "#C9A84C", cursor: "pointer", fontSize: "0.9rem", textDecoration: "underline" }}>
                Back to login
              </button>
            ) : (
              <div>
                <span style={{ opacity: 0.5 }}>{mode === "login" ? "Don't have an account? " : "Already have an account? "}</span>
                <button onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); setMessage(""); }}
                  style={{ background: "transparent", border: "none", color: "#C9A84C", cursor: "pointer", fontSize: "0.9rem", textDecoration: "underline" }}>
                  {mode === "login" ? "Sign up" : "Log in"}
                </button>
              </div>
            )}
          </div>
        </div>

        <p style={{ textAlign: "center", marginTop: "24px", opacity: 0.4, fontSize: "0.8rem" }}>
          By signing up you agree to use Articles Daily+ for CAT prep only 📖
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "Georgia, serif", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <nav style={{ padding: "20px 40px", borderBottom: "1px solid #1a1a1a" }}>
        <a href="/" style={{ color: "#C9A84C", fontWeight: "bold", fontSize: "1.1rem", textDecoration: "none" }}>Articles Daily+</a>
      </nav>
      <Suspense fallback={<div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.4 }}>Loading...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}