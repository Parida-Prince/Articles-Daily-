"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const MOCK_TYPES = ["CL", "TIME", "IMS", "SIMCAT", "Mindworkzz", "CAT Official", "Other"];

const CAT_DATE = "2027-11-28T00:00:00"; // CAT 2027 exam date

export default function TrackerPage() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mocks, setMocks] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [expandedMock, setExpandedMock] = useState(null);
  const [leaderboardType, setLeaderboardType] = useState("overall");
  const [daysUntilCAT, setDaysUntilCAT] = useState(0);

  const [form, setForm] = useState({
    mock_name: "", mock_type: "CL", mock_date: new Date().toISOString().split("T")[0],
    varc_score: "", dilr_score: "", qa_score: "", overall_score: "",
    overall_percentile: "", varc_percentile: "", dilr_percentile: "", qa_percentile: "",
    varc_attempts: "", varc_correct: "", dilr_attempts: "", dilr_correct: "",
    qa_attempts: "", qa_correct: "", varc_notes: "", dilr_notes: "", qa_notes: ""
  });

  useEffect(() => {
    const cat = new Date(CAT_DATE);
    const diff = Math.ceil((cat.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    setDaysUntilCAT(diff);
    init();
  }, []);

  const init = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const currentUser = sessionData.session?.user ?? null;
    setUser(currentUser);
    if (currentUser) await loadMocks(currentUser.id);
    await loadLeaderboard();
    setLoading(false);
  };

  const loadMocks = async (userId) => {
    const { data } = await supabase
      .from("mock_scores")
      .select("*")
      .eq("user_id", userId)
      .order("mock_date", { ascending: false });
    setMocks(data ?? []);
  };

  const loadLeaderboard = async () => {
    const { data } = await supabase
      .from("mock_scores")
      .select("user_id, overall_percentile, varc_percentile, dilr_percentile, qa_percentile, mock_name, mock_date");

    if (!data) return;

    const userMap = {};
    data.forEach(m => {
      if (!userMap[m.user_id]) userMap[m.user_id] = { user_id: m.user_id, mocks: [] };
      userMap[m.user_id].mocks.push(m);
    });

    // Names come from display_name only. Emails are never read here.
    const { data: usersData } = await supabase
      .from("users")
      .select("id, display_name");

    const nameMap = {};
    (usersData ?? []).forEach(u => { nameMap[u.id] = u.display_name; });

    const entries = Object.values(userMap).map((u: any) => {
      const validMocks = u.mocks.filter(m => m.overall_percentile);
      const avgOverall = validMocks.length ? (validMocks.reduce((s, m) => s + Number(m.overall_percentile), 0) / validMocks.length) : 0;
      const avgVARC = validMocks.filter(m => m.varc_percentile).length ? (validMocks.filter(m => m.varc_percentile).reduce((s, m) => s + Number(m.varc_percentile), 0) / validMocks.filter(m => m.varc_percentile).length) : 0;
      const avgDILR = validMocks.filter(m => m.dilr_percentile).length ? (validMocks.filter(m => m.dilr_percentile).reduce((s, m) => s + Number(m.dilr_percentile), 0) / validMocks.filter(m => m.dilr_percentile).length) : 0;
      const avgQA = validMocks.filter(m => m.qa_percentile).length ? (validMocks.filter(m => m.qa_percentile).reduce((s, m) => s + Number(m.qa_percentile), 0) / validMocks.filter(m => m.qa_percentile).length) : 0;
      const bestOverall = validMocks.length ? Math.max(...validMocks.map(m => Number(m.overall_percentile))) : 0;
      const displayName = nameMap[u.user_id] || "Anonymous";
      return {
        user_id: u.user_id,
        displayName,
        totalMocks: u.mocks.length,
        avgOverall: Math.round(avgOverall * 100) / 100,
        avgVARC: Math.round(avgVARC * 100) / 100,
        avgDILR: Math.round(avgDILR * 100) / 100,
        avgQA: Math.round(avgQA * 100) / 100,
        bestOverall: Math.round(bestOverall * 100) / 100,
      };
    });

    setLeaderboard(entries.sort((a, b) => b.avgOverall - a.avgOverall));
  };

  const handleSave = async () => {
    if (!user) return;
    if (!form.mock_name || !form.mock_date) return;
    setSaving(true);
    const payload: any = {
      user_id: user.id,
      mock_name: form.mock_name.trim(),
      mock_type: form.mock_type,
      mock_date: form.mock_date,
    };
    if (form.varc_score !== "") payload.varc_score = parseInt(form.varc_score);
    if (form.dilr_score !== "") payload.dilr_score = parseInt(form.dilr_score);
    if (form.qa_score !== "") payload.qa_score = parseInt(form.qa_score);
    if (form.overall_score !== "") payload.overall_score = parseInt(form.overall_score);
    if (form.overall_percentile !== "") payload.overall_percentile = parseFloat(form.overall_percentile);
    if (form.varc_percentile !== "") payload.varc_percentile = parseFloat(form.varc_percentile);
    if (form.dilr_percentile !== "") payload.dilr_percentile = parseFloat(form.dilr_percentile);
    if (form.qa_percentile !== "") payload.qa_percentile = parseFloat(form.qa_percentile);
    if (form.varc_attempts !== "") payload.varc_attempts = parseInt(form.varc_attempts);
    if (form.varc_correct !== "") payload.varc_correct = parseInt(form.varc_correct);
    if (form.dilr_attempts !== "") payload.dilr_attempts = parseInt(form.dilr_attempts);
    if (form.dilr_correct !== "") payload.dilr_correct = parseInt(form.dilr_correct);
    if (form.qa_attempts !== "") payload.qa_attempts = parseInt(form.qa_attempts);
    if (form.qa_correct !== "") payload.qa_correct = parseInt(form.qa_correct);
    if (form.varc_notes.trim()) payload.varc_notes = form.varc_notes.trim();
    if (form.dilr_notes.trim()) payload.dilr_notes = form.dilr_notes.trim();
    if (form.qa_notes.trim()) payload.qa_notes = form.qa_notes.trim();

    await supabase.from("mock_scores").insert([payload]);
    await loadMocks(user.id);
    await loadLeaderboard();
    setForm({
      mock_name: "", mock_type: "CL", mock_date: new Date().toISOString().split("T")[0],
      varc_score: "", dilr_score: "", qa_score: "", overall_score: "",
      overall_percentile: "", varc_percentile: "", dilr_percentile: "", qa_percentile: "",
      varc_attempts: "", varc_correct: "", dilr_attempts: "", dilr_correct: "",
      qa_attempts: "", qa_correct: "", varc_notes: "", dilr_notes: "", qa_notes: ""
    });
    setShowForm(false);
    setSaving(false);
  };

  const handleDelete = async (id) => {
    await supabase.from("mock_scores").delete().eq("id", id);
    await loadMocks(user.id);
    await loadLeaderboard();
  };

  const avg = (arr) => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length * 100) / 100 : null;
  const best = (arr) => arr.length ? Math.max(...arr) : null;

  const varcScores = mocks.filter(m => m.varc_score != null).map(m => m.varc_score);
  const dilrScores = mocks.filter(m => m.dilr_score != null).map(m => m.dilr_score);
  const qaScores = mocks.filter(m => m.qa_score != null).map(m => m.qa_score);
  const overallPercentiles = mocks.filter(m => m.overall_percentile != null).map(m => Number(m.overall_percentile));
  const varcPercentiles = mocks.filter(m => m.varc_percentile != null).map(m => Number(m.varc_percentile));
  const dilrPercentiles = mocks.filter(m => m.dilr_percentile != null).map(m => Number(m.dilr_percentile));
  const qaPercentiles = mocks.filter(m => m.qa_percentile != null).map(m => Number(m.qa_percentile));

  const sortedLeaderboard = [...leaderboard].sort((a, b) => {
    if (leaderboardType === "overall") return b.avgOverall - a.avgOverall;
    if (leaderboardType === "varc") return b.avgVARC - a.avgVARC;
    if (leaderboardType === "dilr") return b.avgDILR - a.avgDILR;
    if (leaderboardType === "qa") return b.avgQA - a.avgQA;
    return b.totalMocks - a.totalMocks;
  });

  const inp = { background: "#111", border: "1px solid #222", color: "#F5F0E8", padding: "10px 14px", borderRadius: "4px", fontSize: "0.9rem", width: "100%", boxSizing: "border-box" as const, fontFamily: "Georgia, serif" };
  const lbl = { display: "block", color: "#C9A84C", fontSize: "0.7rem", letterSpacing: "0.12em", marginBottom: "6px" };

  const GraphBar = ({ label, value, max, color }: any) => (
    <div style={{ marginBottom: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
        <span style={{ fontSize: "0.78rem", opacity: 0.7 }}>{label}</span>
        <span style={{ fontSize: "0.78rem", color, fontWeight: "600" }}>{value ?? "—"}</span>
      </div>
      <div style={{ background: "#1a1a1a", borderRadius: "4px", height: "6px" }}>
        <div style={{ background: color, height: "6px", borderRadius: "4px", width: value ? Math.min(100, (value / max) * 100) + "%" : "0%", transition: "width 0.5s" }} />
      </div>
    </div>
  );

  const getMedalColor = (rank) => {
    if (rank === 0) return "#FFD700";
    if (rank === 1) return "#C0C0C0";
    if (rank === 2) return "#CD7F32";
    return "#555";
  };

  if (loading) return (
    <div style={{ background: "#0A0A0A", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#F5F0E8", fontFamily: "Georgia, serif" }}>
      <div style={{ opacity: 0.4 }}>Loading...</div>
    </div>
  );

  return (
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "Georgia, serif", minHeight: "100vh" }}>
      <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderBottom: "1px solid #1a1a1a", flexWrap: "wrap", gap: "8px" }}>
        <a href="/" style={{ color: "#C9A84C", fontWeight: "bold", fontSize: "1.1rem", textDecoration: "none" }}>Articles Daily+</a>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ background: "#131309", border: "1px solid #C9A84C44", padding: "5px 12px", borderRadius: "20px", fontSize: "0.72rem", color: "#C9A84C", fontWeight: "600" }}>
            CAT 2027 — {daysUntilCAT} days
          </div>
          {user ? (
            <a href="/articles" style={{ color: "#C9A84C", opacity: 0.7, textDecoration: "none", fontSize: "0.85rem", border: "1px solid #C9A84C33", padding: "6px 14px", borderRadius: "4px" }}>Articles</a>
          ) : (
            <a href="/login" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "7px 18px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.85rem" }}>Login</a>
          )}
        </div>
      </nav>

      <div style={{ maxWidth: "960px", margin: "0 auto", padding: "clamp(24px, 4vw, 48px) clamp(16px, 4vw, 40px)" }}>
        <div style={{ marginBottom: "40px" }}>
          <p style={{ color: "#C9A84C", fontSize: "0.75rem", letterSpacing: "0.2em", marginBottom: "8px" }}>CAT AUTOPILOT</p>
          <h1 style={{ fontSize: "2.2rem", fontWeight: "normal", marginBottom: "8px" }}>Mock Score Tracker</h1>
          <p style={{ opacity: 0.5, fontSize: "0.9rem" }}>Track every mock. Know your trends. See where you stand.</p>
        </div>

        {/* TABS */}
        <div style={{ borderBottom: "1px solid #1a1a1a", marginBottom: "40px", display: "flex", gap: "0" }}>
          {[["dashboard", "My Dashboard"], ["history", "Mock History"], ["leaderboard", "Leaderboard"]].map(([tab, label]) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{ background: "transparent", border: "none", borderBottom: activeTab === tab ? "2px solid #C9A84C" : "2px solid transparent", color: activeTab === tab ? "#C9A84C" : "#888", padding: "12px 24px", cursor: "pointer", fontSize: "0.88rem", fontFamily: "Georgia, serif", marginBottom: "-1px" }}>
              {label}
            </button>
          ))}
        </div>

        {/* NOT LOGGED IN BANNER */}
        {!user && (
          <div style={{ background: "#111", border: "1px solid #C9A84C33", borderRadius: "8px", padding: "24px", marginBottom: "32px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
            <div>
              <div style={{ color: "#C9A84C", fontWeight: "bold", marginBottom: "4px" }}>Login to track your mocks</div>
              <div style={{ opacity: 0.6, fontSize: "0.88rem" }}>Your data saves automatically. Leaderboard is visible to all.</div>
            </div>
            <a href="/login" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "10px 24px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.88rem" }}>Login Free</a>
          </div>
        )}

        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div>
            {user && (
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "24px" }}>
                <button onClick={() => setShowForm(!showForm)}
                  style={{ background: showForm ? "transparent" : "#C9A84C", color: showForm ? "#C9A84C" : "#0A0A0A", border: "1px solid #C9A84C", padding: "10px 24px", borderRadius: "4px", cursor: "pointer", fontSize: "0.88rem", fontWeight: "bold", fontFamily: "Georgia, serif" }}>
                  {showForm ? "Cancel" : "+ Log New Mock"}
                </button>
              </div>
            )}

            {/* LOG FORM */}
            {showForm && user && (
              <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "32px", marginBottom: "32px" }}>
                <h3 style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.15em", marginBottom: "24px" }}>LOG NEW MOCK</h3>

                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "16px", marginBottom: "20px" }}>
                  <div>
                    <label style={lbl}>MOCK NAME *</label>
                    <input style={inp} value={form.mock_name} onChange={e => setForm(f => ({ ...f, mock_name: e.target.value }))} placeholder="e.g. CL Mock 5, SIMCAT 12..." />
                  </div>
                  <div>
                    <label style={lbl}>TYPE</label>
                    <select style={inp} value={form.mock_type} onChange={e => setForm(f => ({ ...f, mock_type: e.target.value }))}>
                      {MOCK_TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>DATE</label>
                    <input style={inp} type="date" value={form.mock_date} onChange={e => setForm(f => ({ ...f, mock_date: e.target.value }))} />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "20px" }}>
                  {[["varc_score", "VARC SCORE"], ["dilr_score", "DILR SCORE"], ["qa_score", "QA SCORE"], ["overall_score", "OVERALL SCORE"]].map(([key, label]) => (
                    <div key={key}>
                      <label style={lbl}>{label}</label>
                      <input style={inp} type="number" value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder="0" />
                    </div>
                  ))}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "20px" }}>
                  {[["overall_percentile", "OVERALL %ILE"], ["varc_percentile", "VARC %ILE"], ["dilr_percentile", "DILR %ILE"], ["qa_percentile", "QA %ILE"]].map(([key, label]) => (
                    <div key={key}>
                      <label style={lbl}>{label}</label>
                      <input style={inp} type="number" step="0.01" value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder="0.00" />
                    </div>
                  ))}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "20px" }}>
                  {[
                    ["varc_attempts", "varc_correct", "VARC"],
                    ["dilr_attempts", "dilr_correct", "DILR"],
                    ["qa_attempts", "qa_correct", "QA"],
                  ].map(([attKey, corrKey, sec]) => (
                    <div key={sec} style={{ background: "#0A0A0A", borderRadius: "6px", padding: "16px" }}>
                      <div style={{ color: "#C9A84C", fontSize: "0.7rem", letterSpacing: "0.1em", marginBottom: "12px" }}>{sec} ATTEMPTS</div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                        <div>
                          <label style={{ ...lbl, fontSize: "0.65rem" }}>ATTEMPTED</label>
                          <input style={inp} type="number" value={form[attKey]} onChange={e => setForm(f => ({ ...f, [attKey]: e.target.value }))} placeholder="0" />
                        </div>
                        <div>
                          <label style={{ ...lbl, fontSize: "0.65rem" }}>CORRECT</label>
                          <input style={inp} type="number" value={form[corrKey]} onChange={e => setForm(f => ({ ...f, [corrKey]: e.target.value }))} placeholder="0" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "24px" }}>
                  {[["varc_notes", "VARC NOTES"], ["dilr_notes", "DILR NOTES"], ["qa_notes", "QA NOTES"]].map(([key, label]) => (
                    <div key={key}>
                      <label style={lbl}>{label}</label>
                      <textarea style={{ ...inp, height: "80px", resize: "vertical" }} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder="What went wrong? What to fix?" />
                    </div>
                  ))}
                </div>

                <button onClick={handleSave} disabled={saving}
                  style={{ background: saving ? "#555" : "#C9A84C", color: "#0A0A0A", border: "none", padding: "13px 32px", borderRadius: "4px", cursor: saving ? "not-allowed" : "pointer", fontSize: "0.9rem", fontWeight: "bold", fontFamily: "Georgia, serif", width: "100%" }}>
                  {saving ? "Saving..." : "Save Mock"}
                </button>
              </div>
            )}

            {mocks.length === 0 && user ? (
              <div style={{ textAlign: "center", padding: "80px", opacity: 0.4 }}>
                <div style={{ fontSize: "2rem", marginBottom: "16px" }}>📊</div>
                <div>No mocks logged yet. Click "+ Log New Mock" to get started.</div>
              </div>
            ) : mocks.length > 0 ? (
              <>
                {/* SUMMARY CARDS */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "32px" }}>
                  {[
                    { label: "MOCKS GIVEN", value: mocks.length, sub: "total", color: "#C9A84C" },
                    { label: "AVG OVERALL %ILE", value: avg(overallPercentiles) ?? "—", sub: "across all mocks", color: "#C9A84C" },
                    { label: "BEST OVERALL %ILE", value: best(overallPercentiles) ?? "—", sub: "personal best", color: "#5a9e5a" },
                    { label: "LATEST SCORE", value: mocks[0]?.overall_score ?? "—", sub: mocks[0]?.mock_name ?? "", color: "#C9A84C" },
                  ].map(card => (
                    <div key={card.label} style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "20px" }}>
                      <div style={{ color: "#C9A84C", fontSize: "0.65rem", letterSpacing: "0.12em", marginBottom: "10px" }}>{card.label}</div>
                      <div style={{ fontSize: "1.8rem", fontWeight: "bold", color: card.color, marginBottom: "4px" }}>{card.value}</div>
                      <div style={{ opacity: 0.4, fontSize: "0.72rem" }}>{card.sub}</div>
                    </div>
                  ))}
                </div>

                {/* SECTION PERFORMANCE */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "32px" }}>
                  {[
                    { sec: "VARC", scores: varcScores, percentiles: varcPercentiles, color: "#6a9fd8" },
                    { sec: "DILR", scores: dilrScores, percentiles: dilrPercentiles, color: "#9d6ad8" },
                    { sec: "QA", scores: qaScores, percentiles: qaPercentiles, color: "#d8936a" },
                  ].map(s => (
                    <div key={s.sec} style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "24px" }}>
                      <div style={{ color: s.color, fontSize: "0.75rem", letterSpacing: "0.15em", marginBottom: "16px", fontWeight: "600" }}>{s.sec}</div>
                      <GraphBar label="Avg Score" value={avg(s.scores)} max={90} color={s.color} />
                      <GraphBar label="Best Score" value={best(s.scores)} max={90} color={s.color} />
                      <GraphBar label="Avg %ile" value={avg(s.percentiles)} max={100} color={s.color} />
                      {s.scores.length > 1 && (
                        <div style={{ marginTop: "12px", fontSize: "0.75rem", opacity: 0.5 }}>
                          Trend: {s.scores[0] > s.scores[s.scores.length - 1] ? "📈 Improving" : s.scores[0] < s.scores[s.scores.length - 1] ? "📉 Declining" : "➡️ Stable"}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* SCORE TREND — simple visual */}
                {mocks.length > 1 && (
                  <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px", marginBottom: "32px" }}>
                    <div style={{ color: "#C9A84C", fontSize: "0.75rem", letterSpacing: "0.15em", marginBottom: "20px" }}>PERCENTILE TREND</div>
                    <div style={{ display: "flex", gap: "4px", alignItems: "flex-end", height: "80px" }}>
                      {[...mocks].reverse().filter(m => m.overall_percentile).map((m, i) => (
                        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                          <div style={{ fontSize: "0.6rem", opacity: 0.5 }}>{Number(m.overall_percentile).toFixed(0)}</div>
                          <div style={{ width: "100%", background: "#C9A84C", borderRadius: "2px 2px 0 0", height: (Number(m.overall_percentile) / 100 * 60) + "px", minHeight: "4px", transition: "height 0.3s" }} />
                          <div style={{ fontSize: "0.55rem", opacity: 0.4, textAlign: "center", wordBreak: "break-all" }}>{m.mock_name.substring(0, 6)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>
        )}

        {/* HISTORY TAB */}
        {activeTab === "history" && (
          <div>
            {!user ? (
              <div style={{ textAlign: "center", padding: "80px", opacity: 0.4 }}>Login to see your mock history.</div>
            ) : mocks.length === 0 ? (
              <div style={{ textAlign: "center", padding: "80px", opacity: 0.4 }}>No mocks logged yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {mocks.map((m, i) => (
                  <div key={m.id} style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", overflow: "hidden" }}>
                    <div onClick={() => setExpandedMock(expandedMock === m.id ? null : m.id)}
                      style={{ padding: "20px 24px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                      <div>
                        <div style={{ fontWeight: "bold", marginBottom: "4px" }}>{m.mock_name}</div>
                        <div style={{ opacity: 0.5, fontSize: "0.78rem" }}>{m.mock_type} · {new Date(m.mock_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                      </div>
                      <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
                        {[
                          { label: "VARC", score: m.varc_score, pct: m.varc_percentile, color: "#6a9fd8" },
                          { label: "DILR", score: m.dilr_score, pct: m.dilr_percentile, color: "#9d6ad8" },
                          { label: "QA", score: m.qa_score, pct: m.qa_percentile, color: "#d8936a" },
                        ].map(s => (
                          <div key={s.label} style={{ textAlign: "center" }}>
                            <div style={{ fontSize: "0.62rem", color: s.color, letterSpacing: "0.08em" }}>{s.label}</div>
                            <div style={{ fontWeight: "bold", fontSize: "1rem" }}>{s.score ?? "—"}</div>
                            {s.pct && <div style={{ fontSize: "0.62rem", opacity: 0.5 }}>{s.pct}%ile</div>}
                          </div>
                        ))}
                        <div style={{ textAlign: "center" }}>
                          <div style={{ fontSize: "0.62rem", color: "#C9A84C", letterSpacing: "0.08em" }}>OVERALL</div>
                          <div style={{ fontWeight: "bold", fontSize: "1.1rem", color: "#C9A84C" }}>{m.overall_percentile ?? m.overall_score ?? "—"}{m.overall_percentile ? "%ile" : ""}</div>
                        </div>
                        <div style={{ opacity: 0.4, fontSize: "0.9rem" }}>{expandedMock === m.id ? "▲" : "▼"}</div>
                      </div>
                    </div>

                    {expandedMock === m.id && (
                      <div style={{ borderTop: "1px solid #1a1a1a", padding: "20px 24px" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "16px" }}>
                          {[
                            { sec: "VARC", att: m.varc_attempts, corr: m.varc_correct, notes: m.varc_notes, color: "#6a9fd8" },
                            { sec: "DILR", att: m.dilr_attempts, corr: m.dilr_correct, notes: m.dilr_notes, color: "#9d6ad8" },
                            { sec: "QA", att: m.qa_attempts, corr: m.qa_correct, notes: m.qa_notes, color: "#d8936a" },
                          ].map(s => (
                            <div key={s.sec} style={{ background: "#0A0A0A", borderRadius: "6px", padding: "16px" }}>
                              <div style={{ color: s.color, fontSize: "0.7rem", letterSpacing: "0.1em", marginBottom: "10px" }}>{s.sec}</div>
                              {s.att != null && <div style={{ fontSize: "0.82rem", marginBottom: "4px", opacity: 0.7 }}>Attempted: {s.att} · Correct: {s.corr ?? "—"} · Accuracy: {s.att && s.corr ? Math.round(s.corr / s.att * 100) + "%" : "—"}</div>}
                              {s.notes && <div style={{ fontSize: "0.82rem", opacity: 0.65, lineHeight: 1.5, marginTop: "8px", fontStyle: "italic" }}>"{s.notes}"</div>}
                              {!s.att && !s.notes && <div style={{ opacity: 0.3, fontSize: "0.78rem" }}>No details logged</div>}
                            </div>
                          ))}
                        </div>
                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                          <button onClick={() => handleDelete(m.id)} style={{ background: "transparent", border: "1px solid #333", color: "#888", padding: "6px 16px", borderRadius: "4px", cursor: "pointer", fontSize: "0.78rem", fontFamily: "Georgia, serif" }}>
                            Delete Mock
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* LEADERBOARD TAB */}
        {activeTab === "leaderboard" && (
          <div>
            <div style={{ marginBottom: "24px" }}>
              <p style={{ opacity: 0.5, fontSize: "0.85rem", marginBottom: "16px" }}>Rankings based on average percentile across all logged mocks. Open to all Articles Daily+ users.</p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {[["overall", "Overall %ile"], ["varc", "VARC %ile"], ["dilr", "DILR %ile"], ["qa", "QA %ile"], ["mocks", "Most Mocks"]].map(([type, label]) => (
                  <button key={type} onClick={() => setLeaderboardType(type)}
                    style={{ background: leaderboardType === type ? "#C9A84C22" : "transparent", border: leaderboardType === type ? "1px solid #C9A84C" : "1px solid #333", color: leaderboardType === type ? "#C9A84C" : "#888", padding: "6px 16px", borderRadius: "20px", cursor: "pointer", fontSize: "0.78rem", fontFamily: "Georgia, serif" }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {sortedLeaderboard.length === 0 ? (
              <div style={{ textAlign: "center", padding: "80px", opacity: 0.4 }}>No data yet. Be the first to log a mock!</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
                {/* HEADER */}
                <div style={{ display: "grid", gridTemplateColumns: "48px 1fr 80px 80px 80px 80px 80px", gap: "8px", padding: "10px 20px", opacity: 0.4, fontSize: "0.68rem", letterSpacing: "0.1em" }}>
                  <div>RANK</div><div>USER</div><div style={{ textAlign: "center" }}>MOCKS</div>
                  <div style={{ textAlign: "center" }}>OVERALL</div><div style={{ textAlign: "center" }}>VARC</div>
                  <div style={{ textAlign: "center" }}>DILR</div><div style={{ textAlign: "center" }}>QA</div>
                </div>

                {sortedLeaderboard.map((entry, i) => {
                  const isCurrentUser = user && entry.user_id === user.id;
                  return (
                    <div key={entry.user_id}
                      style={{ display: "grid", gridTemplateColumns: "48px 1fr 80px 80px 80px 80px 80px", gap: "8px", padding: "16px 20px", background: isCurrentUser ? "#1a1a09" : i % 2 === 0 ? "#111" : "#0d0d0d", border: isCurrentUser ? "1px solid #C9A84C44" : "1px solid transparent", borderRadius: isCurrentUser ? "6px" : "0", marginBottom: isCurrentUser ? "2px" : "0", alignItems: "center" }}>
                      <div style={{ color: getMedalColor(i), fontWeight: "bold", fontSize: i < 3 ? "1.1rem" : "0.9rem" }}>
                        {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "#" + (i + 1)}
                      </div>
                      <div>
                        <div style={{ fontSize: "0.9rem", fontWeight: isCurrentUser ? "bold" : "normal" }}>
                          {entry.displayName} {isCurrentUser && <span style={{ color: "#C9A84C", fontSize: "0.7rem" }}>(you)</span>}
                        </div>
                        <div style={{ opacity: 0.4, fontSize: "0.72rem" }}>{entry.totalMocks} mock{entry.totalMocks !== 1 ? "s" : ""}</div>
                      </div>
                      <div style={{ textAlign: "center", fontSize: "0.85rem", opacity: 0.7 }}>{entry.totalMocks}</div>
                      <div style={{ textAlign: "center", fontWeight: "bold", color: "#C9A84C" }}>{entry.avgOverall || "—"}</div>
                      <div style={{ textAlign: "center", color: "#6a9fd8" }}>{entry.avgVARC || "—"}</div>
                      <div style={{ textAlign: "center", color: "#9d6ad8" }}>{entry.avgDILR || "—"}</div>
                      <div style={{ textAlign: "center", color: "#d8936a" }}>{entry.avgQA || "—"}</div>
                    </div>
                  );
                })}
              </div>
            )}

            <p style={{ marginTop: "24px", opacity: 0.3, fontSize: "0.78rem", textAlign: "center" }}>
              Rankings update in real time. Only users who have logged mocks appear here.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}