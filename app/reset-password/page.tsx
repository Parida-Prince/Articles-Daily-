"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
      }
    });
  }, []);

  const handleReset = async () => {
    if (!password || !confirm) { setError("Please fill in both fields."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) {
      setError(updateError.message);
    } else {
      setMessage("Password updated successfully! Redirecting to login...");
      setTimeout(() => router.replace("/login"), 2500);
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
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "Georgia, serif", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <nav style={{ padding: "20px 40px", borderBottom: "1px solid #1a1a1a" }}>
        <a href="/" style={{ color: "#C9A84C", fontWeight: "bold", fontSize: "1.1rem", textDecoration: "none" }}>Articles Daily+</a>
      </nav>

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px" }}>
        <div style={{ width: "100%", maxWidth: "420px" }}>
          <div style={{ textAlign: "center", marginBottom: "40px" }}>
            <div style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "12px" }}>RESET PASSWORD</div>
            <h1 style={{ fontSize: "2rem", fontWeight: "normal" }}>Set New Password</h1>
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

            {!ready ? (
              <div style={{ textAlign: "center", opacity: 0.5, padding: "20px 0" }}>
                Verifying reset link...
              </div>
            ) : (
              <>
                <div style={{ marginBottom: "16px" }}>
                  <label style={{ display: "block", color: "#C9A84C", fontSize: "0.72rem", letterSpacing: "0.12em", marginBottom: "8px" }}>NEW PASSWORD</label>
                  <input style={inputStyle} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && handleReset()} />
                </div>

                <div style={{ marginBottom: "24px" }}>
                  <label style={{ display: "block", color: "#C9A84C", fontSize: "0.72rem", letterSpacing: "0.12em", marginBottom: "8px" }}>CONFIRM PASSWORD</label>
                  <input style={inputStyle} type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && handleReset()} />
                </div>

                <button onClick={handleReset} disabled={loading}
                  style={{ background: loading ? "#555" : "#C9A84C", color: "#0A0A0A", border: "none", padding: "14px", borderRadius: "4px", fontSize: "1rem", fontWeight: "bold", cursor: loading ? "not-allowed" : "pointer", width: "100%" }}>
                  {loading ? "Updating..." : "Update Password"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}