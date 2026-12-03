"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const ADMIN_EMAIL = "um25336@stu.xim.edu.in";
const ADMIN_PASSWORD = "articlesadmin2025";

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [activeTab, setActiveTab] = useState("upload");
  const [jsonInput, setJsonInput] = useState("");
  const [jsonUploading, setJsonUploading] = useState(false);
  const [jsonResult, setJsonResult] = useState(null);

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [sourceName, setSourceName] = useState(""); // Added for source tracking
  const [readTime, setReadTime] = useState("4");
  const [articleDate, setArticleDate] = useState(new Date().toISOString().split("T")[0]);
  const [isFree, setIsFree] = useState(false);
  const [body, setBody] = useState("");
  const [authorTone, setAuthorTone] = useState("");
  const [toneExplanation, setToneExplanation] = useState("");
  const [passageConclusion, setPassageConclusion] = useState("");
  const [paraRows, setParaRows] = useState([{ idea: "" }, { idea: "" }, { idea: "" }, { idea: "" }]);
  const [wordRows, setWordRows] = useState([{ word: "", meaning: "" }, { word: "", meaning: "" }, { word: "", meaning: "" }]);
  const [inferenceQuestion, setInferenceQuestion] = useState("");
  const [inferenceOptions, setInferenceOptions] = useState(["", "", "", ""]);
  const [inferenceAnswer, setInferenceAnswer] = useState(0);
  const [inferenceExplanation, setInferenceExplanation] = useState("");

  const [dashLoading, setDashLoading] = useState(false);
  const [activeSubscribers, setActiveSubscribers] = useState([]);
  const [expiringSubscribers, setExpiringSubscribers] = useState([]);
  const [planBreakdown, setPlanBreakdown] = useState({ weekly: 0, monthly: 0, bimonthly: 0 });
  const [monthlyRevenue, setMonthlyRevenue] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const email = data.session?.user?.email ?? "";
      if (email === ADMIN_EMAIL) setUnlocked(true);
      setCheckingSession(false);
    });
  }, []);

  useEffect(() => {
    if (unlocked && activeTab === "dashboard") loadDashboard();
  }, [unlocked, activeTab]);

  const loadDashboard = async () => {
    setDashLoading(true);
    const now = new Date().toISOString();
    const in7days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

    const { data: subs } = await supabase
      .from("users")
      .select("email, plan, subscribed_until, is_subscribed")
      .eq("is_subscribed", true)
      .gt("subscribed_until", now)
      .order("subscribed_until", { ascending: true });

    const { data: expiring } = await supabase
      .from("users")
      .select("email, plan, subscribed_until")
      .eq("is_subscribed", true)
      .gt("subscribed_until", now)
      .lt("subscribed_until", in7days)
      .order("subscribed_until", { ascending: true });

    const { data: monthSubs } = await supabase
      .from("users")
      .select("plan, subscribed_until")
      .eq("is_subscribed", true)
      .gte("subscribed_until", startOfMonth);

    setActiveSubscribers(subs ?? []);
    setExpiringSubscribers(expiring ?? []);

    const getPlanPrice = (plan: any) => {
      const p = plan?.toLowerCase();
      if (p === "weekly") return 29;
      if (p === "monthly") return 49;
      if (p === "bimonthly" || p === "2 months" || p === "2months") return 89;
      return 0;
    };

    const breakdown = { weekly: 0, monthly: 0, bimonthly: 0 };
    let total = 0;
    (subs ?? []).forEach((s: any) => {
      const p = s.plan?.toLowerCase();
      const price = getPlanPrice(p);
      total += price;
      if (p === "weekly") breakdown.weekly++;
      else if (p === "monthly") breakdown.monthly++;
      else if (p === "bimonthly" || p === "2 months" || p === "2months") breakdown.bimonthly++;
    });
    setPlanBreakdown(breakdown);
    setTotalRevenue(total);

    let monthly = 0;
    (monthSubs ?? []).forEach((s: any) => { monthly += getPlanPrice(s.plan); });
    setMonthlyRevenue(monthly);
    setDashLoading(false);
  };

  const handleSave = async () => {
    if (!title || !body) { setError("Title and body are required."); return; }
    setSaving(true); setError(""); setSuccess(false);
    const paraAnalysis = paraRows.filter(r => r.idea.trim()).map((r, i) => ({ para: i + 1, idea: r.idea.trim() }));
    const wordMeanings = wordRows.filter(r => r.word.trim() && r.meaning.trim());
    const payload: Record<string, unknown> = {
      title: title.trim(), 
      genre: genre.trim(),
      source: sourceName.trim() || null, // Maps manual upload to database source column
      estimated_read_time: parseInt(readTime) || 4,
      article_date: articleDate,
      is_free: isFree,
      body: body
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .split("\n")
        .map(line => line.trimEnd())
        .join("\n")
        .trim(),
    };
    if (authorTone.trim()) payload.author_tone = authorTone.trim();
    if (toneExplanation.trim()) payload.tone_explanation = toneExplanation.trim();
    if (passageConclusion.trim()) payload.passage_conclusion = passageConclusion.trim();
    if (paraAnalysis.length > 0) payload.para_analysis = JSON.stringify(paraAnalysis);
    if (wordMeanings.length > 0) payload.word_meanings = JSON.stringify(wordMeanings);
    if (inferenceQuestion.trim()) {
      payload.inference_question = inferenceQuestion.trim();
      payload.inference_options = inferenceOptions.filter(o => o.trim());
      payload.inference_answer = inferenceAnswer;
      payload.inference_explanation = inferenceExplanation.trim();
    }
    const { error: dbError } = await supabase.from("articles").insert([payload]);
    if (dbError) { setError(dbError.message); }
    else {
      setSuccess(true);
      setTitle(""); setBody(""); setAuthorTone(""); setToneExplanation(""); setPassageConclusion(""); setSourceName("");
      setParaRows([{ idea: "" }, { idea: "" }, { idea: "" }, { idea: "" }]);
      setWordRows([{ word: "", meaning: "" }, { word: "", meaning: "" }, { word: "", meaning: "" }]);
      setInferenceQuestion("");
      setInferenceOptions(["", "", "", ""]);
      setInferenceAnswer(0);
      setInferenceExplanation("");
      setIsFree(false);
    }
    setSaving(false);
  };

  const daysLeft = (dateStr: string) => {
    const diff = Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  const inp: React.CSSProperties = { background: "#111", border: "1px solid #222", color: "#F5F0E8", padding: "12px 16px", borderRadius: "4px", fontSize: "0.95rem", width: "100%", boxSizing: "border-box", fontFamily: "Georgia, serif" };
  const lbl: React.CSSProperties = { display: "block", color: "#C9A84C", fontSize: "0.75rem", letterSpacing: "0.12em", marginBottom: "8px" };
  const sec: React.CSSProperties = { background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px", marginBottom: "24px" };

  if (checkingSession) return (
    <div style={{ background: "#0A0A0A", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#F5F0E8", fontFamily: "Georgia, serif" }}>
      <div style={{ opacity: 0.4 }}>Checking access...</div>
    </div>
  );

  if (!unlocked) return (
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "Georgia, serif", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: "380px", textAlign: "center" }}>
        <div style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "12px" }}>ADMIN ACCESS</div>
        <h1 style={{ fontSize: "1.8rem", fontWeight: "normal", marginBottom: "8px" }}>Articles Daily+</h1>
        <p style={{ opacity: 0.4, fontSize: "0.85rem", marginBottom: "32px" }}>Restricted. Enter password to continue.</p>
        <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "32px" }}>
          <label style={{ ...lbl, textAlign: "left" }}>ADMIN PASSWORD</label>
          <input type="password" value={passwordInput}
            onChange={e => { setPasswordInput(e.target.value); setPasswordError(""); }}
            onKeyDown={e => { if (e.key === "Enter") { if (passwordInput === ADMIN_PASSWORD) setUnlocked(true); else setPasswordError("Incorrect password."); } }}
            placeholder="Enter password"
            style={{ ...inp, marginBottom: "12px" }} autoFocus />
          {passwordError && <div style={{ color: "#e07070", fontSize: "0.85rem", marginBottom: "12px", textAlign: "left" }}>{passwordError}</div>}
          <button onClick={() => { if (passwordInput === ADMIN_PASSWORD) setUnlocked(true); else setPasswordError("Incorrect password."); }}
            style={{ background: "#C9A84C", color: "#0A0A0A", border: "none", padding: "13px", borderRadius: "4px", fontSize: "1rem", fontWeight: "bold", cursor: "pointer", width: "100%" }}>
            Enter Admin Panel
          </button>
        </div>
        <a href="/" style={{ display: "block", marginTop: "12px", color: "#C9A84C", opacity: 0.4, textDecoration: "none", fontSize: "0.85rem" }}>Back to site</a>
      </div>
    </main>
  );

  return (
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "Georgia, serif", minHeight: "100vh" }}>
      <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 40px", borderBottom: "1px solid #1a1a1a" }}>
        <a href="/" style={{ color: "#C9A84C", fontWeight: "bold", fontSize: "1.1rem", textDecoration: "none" }}>Articles Daily+</a>
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <span style={{ background: "#1a1a2a", color: "#8888ff", padding: "4px 12px", borderRadius: "20px", fontSize: "0.75rem", border: "1px solid #8888ff44" }}>Admin</span>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              type="date"
              defaultValue={new Date().toISOString().split("T")[0]}
              id="preview-date-input"
              style={{ background: "#111", border: "1px solid #C9A84C33", color: "#C9A84C", padding: "5px 10px", borderRadius: "4px", fontSize: "0.82rem", fontFamily: "Georgia, serif", cursor: "pointer" }}
            />
            <button onClick={() => {
              const date = (document.getElementById("preview-date-input") as HTMLInputElement).value;
              window.open("/articles?admin=true&date=" + date, "_blank");
            }} style={{ color: "#C9A84C", opacity: 0.7, textDecoration: "none", fontSize: "0.85rem", border: "1px solid #C9A84C33", padding: "6px 14px", borderRadius: "4px", background: "transparent", cursor: "pointer", fontFamily: "Georgia, serif" }}>
              Preview Date →
            </button>
          </div>
          <button onClick={() => setUnlocked(false)} style={{ background: "transparent", border: "1px solid #333", color: "#888", padding: "6px 14px", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem" }}>Lock</button>
        </div>
      </nav>

      <div style={{ borderBottom: "1px solid #1a1a1a", padding: "0 40px", display: "flex" }}>
        {[["upload", "Upload Article"], ["json", "JSON Upload"], ["dashboard", "Dashboard"]].map(([tab, label]) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            style={{ background: "transparent", border: "none", borderBottom: activeTab === tab ? "2px solid #C9A84C" : "2px solid transparent", color: activeTab === tab ? "#C9A84C" : "#888", padding: "16px 24px", cursor: "pointer", fontSize: "0.9rem", fontFamily: "Georgia, serif", fontWeight: activeTab === tab ? "bold" : "normal", marginBottom: "-1px" }}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === "upload" && (
        <div style={{ maxWidth: "800px", margin: "0 auto", padding: "48px 40px" }}>
          <div style={{ marginBottom: "40px" }}>
            <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "8px" }}>ADMIN PANEL</p>
            <h1 style={{ fontSize: "2rem", fontWeight: "normal" }}>Upload New Article</h1>
            <p style={{ opacity: 0.5, marginTop: "8px", fontSize: "0.9rem" }}>Fill basic info + premium analysis. Premium fields are optional but fill them for a great subscriber experience.</p>
          </div>
          {success && <div style={{ background: "#1a2a1a", border: "1px solid #5a9e5a44", color: "#5a9e5a", padding: "16px 20px", borderRadius: "6px", marginBottom: "24px" }}>Article uploaded and live!</div>}
          {error && <div style={{ background: "#2a1a1a", border: "1px solid #9e5a5a44", color: "#e07070", padding: "16px 20px", borderRadius: "6px", marginBottom: "24px" }}>{error}</div>}

          <div style={sec}>
            <h2 style={{ fontSize: "1rem", color: "#C9A84C", marginBottom: "24px", letterSpacing: "0.1em" }}>BASIC INFO</h2>
            <div style={{ marginBottom: "20px" }}>
              <label style={lbl}>TITLE *</label>
              <input style={inp} value={title} onChange={e => setTitle(e.target.value)} placeholder="Article headline..." />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "16px", marginBottom: "20px" }}>
              <div>
                <label style={lbl}>GENRE</label>
                <input style={inp} value={genre} onChange={e => setGenre(e.target.value)} placeholder="e.g. Philosophy, Science..." />
              </div>
              <div>
                <label style={lbl}>SOURCE</label>
                <input style={inp} value={sourceName} onChange={e => setSourceName(e.target.value)} placeholder="e.g. The Guardian" />
              </div>
              <div>
                <label style={lbl}>READ TIME (mins)</label>
                <input style={inp} type="number" value={readTime} onChange={e => setReadTime(e.target.value)} min="1" max="20" />
              </div>
              <div>
                <label style={lbl}>ARTICLE DATE</label>
                <input style={inp} type="date" value={articleDate} onChange={e => setArticleDate(e.target.value)} />
              </div>
            </div>
            <div style={{ marginBottom: "20px" }}>
              <label style={lbl}>ACCESS TYPE</label>
              <div style={{ display: "flex", gap: "12px" }}>
                {[false, true].map(val => (
                  <button key={String(val)} type="button" onClick={() => setIsFree(val)}
                    style={{ padding: "10px 24px", borderRadius: "4px", border: isFree === val ? "1px solid #C9A84C" : "1px solid #222", background: isFree === val ? "#C9A84C22" : "#0A0A0A", color: isFree === val ? "#C9A84C" : "#888", cursor: "pointer", fontSize: "0.9rem" }}>
                    {val ? "Free" : "Locked (Premium)"}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label style={lbl}>ARTICLE BODY * — separate paragraphs with a blank line</label>
              <textarea style={{ ...inp, height: "320px", resize: "vertical", lineHeight: 1.65 }} value={body} onChange={e => setBody(e.target.value)} placeholder="Paste the full CAT-style RC passage here..." />
            </div>
          </div>

          <div style={sec}>
            <h2 style={{ fontSize: "1rem", color: "#C9A84C", marginBottom: "6px", letterSpacing: "0.1em" }}>PREMIUM ANALYSIS</h2>
            <p style={{ opacity: 0.5, fontSize: "0.85rem", marginBottom: "24px" }}>For subscribers. Can leave blank and fill later.</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "16px", marginBottom: "20px" }}>
              <div>
                <label style={lbl}>AUTHOR TONE</label>
                <input style={inp} value={authorTone} onChange={e => setAuthorTone(e.target.value)} placeholder="e.g. Critical" />
              </div>
              <div>
                <label style={lbl}>TONE EXPLANATION</label>
                <input style={inp} value={toneExplanation} onChange={e => setToneExplanation(e.target.value)} placeholder="Why this tone?" />
              </div>
            </div>
            <div style={{ marginBottom: "24px" }}>
              <label style={lbl}>PASSAGE CONCLUSION</label>
              <textarea style={{ ...inp, height: "80px", resize: "vertical" }} value={passageConclusion} onChange={e => setPassageConclusion(e.target.value)} placeholder="What does the passage ultimately argue?" />
            </div>
            <div style={{ marginBottom: "24px" }}>
              <label style={lbl}>PARAGRAPH MAIN IDEAS</label>
              {paraRows.map((row, i) => (
                <div key={i} style={{ display: "flex", gap: "10px", marginBottom: "10px", alignItems: "center" }}>
                  <span style={{ color: "#C9A84C", opacity: 0.6, fontSize: "0.8rem", minWidth: "24px" }}>P{i + 1}</span>
                  <input style={{ ...inp, flex: 1 }} value={row.idea} onChange={e => setParaRows(rows => rows.map((r, j) => j === i ? { idea: e.target.value } : r))} placeholder={"Main idea of paragraph " + (i + 1) + "..."} />
                  {paraRows.length > 1 && <button type="button" onClick={() => setParaRows(rows => rows.filter((_, j) => j !== i))} style={{ background: "transparent", border: "none", color: "#555", cursor: "pointer", fontSize: "1.3rem" }}>x</button>}
                </div>
              ))}
              <button type="button" onClick={() => setParaRows(r => [...r, { idea: "" }])} style={{ background: "transparent", border: "1px dashed #333", color: "#888", padding: "8px 20px", borderRadius: "4px", cursor: "pointer", fontSize: "0.85rem", marginTop: "4px" }}>+ Add Paragraph</button>
            </div>
            <div>
              <label style={lbl}>DIFFICULT WORDS AND MEANINGS</label>
              {wordRows.map((row, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: "10px", marginBottom: "10px", alignItems: "center" }}>
                  <input style={inp} value={row.word} onChange={e => setWordRows(rows => rows.map((r, j) => j === i ? { ...r, word: e.target.value } : r))} placeholder="Word" />
                  <input style={inp} value={row.meaning} onChange={e => setWordRows(rows => rows.map((r, j) => j === i ? { ...r, meaning: e.target.value } : r))} placeholder="Meaning in context" />
                  {wordRows.length > 1 && <button type="button" onClick={() => setWordRows(rows => rows.filter((_, j) => j !== i))} style={{ background: "transparent", border: "none", color: "#555", cursor: "pointer", fontSize: "1.3rem" }}>x</button>}
                </div>
              ))}
              <button type="button" onClick={() => setWordRows(r => [...r, { word: "", meaning: "" }])} style={{ background: "transparent", border: "1px dashed #333", color: "#888", padding: "8px 20px", borderRadius: "4px", cursor: "pointer", fontSize: "0.85rem", marginTop: "4px" }}>+ Add Word</button>
            </div>
          </div>

          <div style={sec}>
            <h2 style={{ fontSize: "1rem", color: "#C9A84C", marginBottom: "6px", letterSpacing: "0.1em" }}>INFERENCE QUESTION</h2>
            <p style={{ opacity: 0.5, fontSize: "0.85rem", marginBottom: "24px" }}>A single MCQ testing the overall inference. Visible to all users after reading. Optional.</p>
            <div style={{ marginBottom: "20px" }}>
              <label style={lbl}>QUESTION</label>
              <textarea style={{ ...inp, height: "80px", resize: "vertical" }} value={inferenceQuestion} onChange={e => setInferenceQuestion(e.target.value)} placeholder="What is the primary inference of this passage?" />
            </div>
            <div style={{ marginBottom: "20px" }}>
              <label style={lbl}>OPTIONS — click the letter circle to mark correct answer</label>
              {inferenceOptions.map((opt, i) => (
                <div key={i} style={{ display: "flex", gap: "10px", marginBottom: "10px", alignItems: "center" }}>
                  <button type="button" onClick={() => setInferenceAnswer(i)}
                    style={{ width: "32px", height: "32px", borderRadius: "50%", border: inferenceAnswer === i ? "2px solid #C9A84C" : "1px solid #333", background: inferenceAnswer === i ? "#C9A84C22" : "transparent", color: inferenceAnswer === i ? "#C9A84C" : "#888", cursor: "pointer", fontSize: "0.8rem", fontWeight: "bold", flexShrink: 0 }}>
                    {String.fromCharCode(65 + i)}
                  </button>
                  <input style={{ ...inp, flex: 1 }} value={opt} onChange={e => setInferenceOptions(opts => opts.map((o, j) => j === i ? e.target.value : o))} placeholder={"Option " + String.fromCharCode(65 + i) + "..."} />
                </div>
              ))}
              <p style={{ opacity: 0.4, fontSize: "0.78rem", marginTop: "6px" }}>Click the letter circle to mark the correct answer. Currently marked: Option {String.fromCharCode(65 + inferenceAnswer)}</p>
            </div>
            <div>
              <label style={lbl}>EXPLANATION (shown to user after answering)</label>
              <textarea style={{ ...inp, height: "80px", resize: "vertical" }} value={inferenceExplanation} onChange={e => setInferenceExplanation(e.target.value)} placeholder="Why is this the correct inference? Brief explanation..." />
            </div>
          </div>

          <button type="button" onClick={handleSave} disabled={saving}
            style={{ background: saving ? "#555" : "#C9A84C", color: "#0A0A0A", border: "none", padding: "16px 40px", borderRadius: "4px", fontSize: "1rem", fontWeight: "bold", cursor: saving ? "not-allowed" : "pointer", width: "100%" }}>
            {saving ? "Saving..." : "Upload Article"}
          </button>
        </div>
      )}

      {activeTab === "json" && (
        <div style={{ maxWidth: "800px", margin: "0 auto", padding: "48px 40px" }}>
          <div style={{ marginBottom: "32px" }}>
            <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "8px" }}>BULK UPLOAD</p>
            <h1 style={{ fontSize: "2rem", fontWeight: "normal", marginBottom: "8px" }}>JSON Article Upload</h1>
            <p style={{ opacity: 0.5, fontSize: "0.9rem", lineHeight: 1.6 }}>
              Paste the JSON block generated by Claude at the end of your daily article generation. All 4 articles will be uploaded in one click.
            </p>
          </div>

          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px", marginBottom: "24px" }}>
            <div style={{ marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ color: "#C9A84C", fontSize: "0.75rem", letterSpacing: "0.12em" }}>PASTE JSON HERE</label>
              <button onClick={() => { setJsonInput(""); setJsonResult(null); }}
                style={{ background: "transparent", border: "1px solid #333", color: "#888", padding: "4px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "0.75rem", fontFamily: "Georgia, serif" }}>
                Clear
              </button>
            </div>
            <textarea
              value={jsonInput}
              onChange={e => { setJsonInput(e.target.value); setJsonResult(null); }}
              placeholder={`Paste the JSON array from Claude here...\n\nExample format:\n[\n  {\n    "title": "Article 1",\n    "is_free": true,\n    "article_date": "2026-05-29",\n    "genre": "Philosophy & Psychology",\n    ...\n  },\n  ...\n]`}
              style={{ background: "#0A0A0A", border: "1px solid #222", color: "#F5F0E8", padding: "16px", borderRadius: "4px", fontSize: "0.85rem", width: "100%", boxSizing: "border-box", fontFamily: "monospace", height: "320px", resize: "vertical", lineHeight: 1.5 }}
            />
          </div>

          {jsonInput.trim() && (
            <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "20px", marginBottom: "24px" }}>
              <div style={{ color: "#C9A84C", fontSize: "0.72rem", letterSpacing: "0.12em", marginBottom: "12px" }}>PREVIEW</div>
              {(() => {
                try {
                  const parsed = JSON.parse(jsonInput.trim());
                  if (!Array.isArray(parsed)) return <div style={{ color: "#e07070", fontSize: "0.85rem" }}>Invalid JSON: must be an array of articles.</div>;
                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {parsed.map((a, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#0A0A0A", borderRadius: "4px", flexWrap: "wrap", gap: "8px" }}>
                          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                            <span style={{ background: a.is_free ? "#1a2a1a" : "#1a1a0a", color: a.is_free ? "#5a9e5a" : "#C9A84C", border: `1px solid ${a.is_free ? "#5a9e5a44" : "#C9A84C44"}`, padding: "2px 8px", borderRadius: "4px", fontSize: "0.68rem", fontWeight: "600" }}>
                              {a.is_free ? "FREE" : "PREMIUM"}
                            </span>
                            <span style={{ fontSize: "0.88rem" }}>{a.title}</span>
                            <span style={{ opacity: 0.5, fontSize: "0.78rem" }}>{a.genre}</span>
                          </div>
                          <div style={{ display: "flex", gap: "12px", opacity: 0.5, fontSize: "0.75rem" }}>
                            <span>{a.article_date}</span>
                            <span>{a.estimated_read_time} min</span>
                            <span>{a.para_analysis?.length ?? 0} paras</span>
                            <span>{a.inference_question ? "MCQ ✓" : "No MCQ"}</span>
                          </div>
                        </div>
                      ))}
                      <div style={{ marginTop: "8px", opacity: 0.5, fontSize: "0.78rem" }}>
                        {parsed.length} article{parsed.length !== 1 ? "s" : ""} ready to upload for {parsed[0]?.article_date}
                      </div>
                    </div>
                  );
                } catch(e) {
                  return <div style={{ color: "#e07070", fontSize: "0.85rem" }}>Invalid JSON: {e.message}</div>;
                }
              })()}
            </div>
          )}

          {jsonResult && (
            <div style={{ background: jsonResult.success ? "#1a2a1a" : "#2a1a1a", border: `1px solid ${jsonResult.success ? "#5a9e5a44" : "#9e5a5a44"}`, color: jsonResult.success ? "#5a9e5a" : "#e07070", padding: "16px 20px", borderRadius: "6px", marginBottom: "24px", fontSize: "0.88rem", lineHeight: 1.6 }}>
              {jsonResult.message}
            </div>
          )}

          <button
            onClick={async () => {
              if (!jsonInput.trim()) return;
              let parsed;
              try {
                parsed = JSON.parse(jsonInput.trim());
                if (!Array.isArray(parsed) || parsed.length === 0) {
                  setJsonResult({ success: false, message: "Invalid JSON: must be a non-empty array of articles." });
                  return;
                }
              } catch(e) {
                setJsonResult({ success: false, message: "Invalid JSON: " + e.message });
                return;
              }
              setJsonUploading(true);
              setJsonResult(null);
              let successCount = 0;
              let errors = [];
              for (const article of parsed) {
                const payload = {
                  title: article.title?.trim(),
                  source: article.source?.trim() || null, // Correctly reads the 'source' field
                  genre: article.genre?.trim(),
                  estimated_read_time: article.estimated_read_time || 4,
                  article_date: article.article_date,
                  is_free: article.is_free === true,
                  body: article.body?.trim(),
                  author_tone: article.author_tone?.trim() || null,
                  tone_explanation: article.tone_explanation?.trim() || null,
                  passage_conclusion: article.passage_conclusion?.trim() || null,
                  para_analysis: article.para_analysis ? JSON.stringify(article.para_analysis) : null,
                  word_meanings: article.word_meanings ? JSON.stringify(article.word_meanings) : null,
                  inference_question: article.inference_question?.trim() || null,
                  inference_options: article.inference_options || null,
                  inference_answer: article.inference_answer ?? null,
                  inference_explanation: article.inference_explanation?.trim() || null,
                  scan_mode_sentences: article.scan_mode_sentences || null,
                };
                if (!payload.title || !payload.body || !payload.article_date) {
                  errors.push(`${article.title || "Unknown"}: missing title, body or date`);
                  continue;
                }
                const { error } = await supabase.from("articles").insert([payload]);
                if (error) { errors.push(`${article.title}: ${error.message}`); }
                else { successCount++; }
              }
              setJsonUploading(false);
              if (errors.length === 0) {
                setJsonResult({ success: true, message: `All ${successCount} articles uploaded successfully for ${parsed[0]?.article_date}! They will appear on the articles page on that date.` });
                setJsonInput("");
              } else {
                setJsonResult({ success: successCount > 0, message: `${successCount} uploaded successfully. ${errors.length} failed:\n${errors.join("\n")}` });
              }
            }}
            disabled={jsonUploading || !jsonInput.trim()}
            style={{ background: jsonUploading || !jsonInput.trim() ? "#555" : "#C9A84C", color: "#0A0A0A", border: "none", padding: "16px 40px", borderRadius: "4px", fontSize: "1rem", fontWeight: "bold", cursor: jsonUploading || !jsonInput.trim() ? "not-allowed" : "pointer", width: "100%", fontFamily: "Georgia, serif" }}>
            {jsonUploading ? "Uploading articles..." : "Upload All Articles to Supabase"}
          </button>

          <div style={{ marginTop: "32px", background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "24px" }}>
            <div style={{ color: "#C9A84C", fontSize: "0.72rem", letterSpacing: "0.12em", marginBottom: "16px" }}>HOW TO USE</div>
            <ol style={{ margin: 0, paddingLeft: "20px", lineHeight: 2, opacity: 0.7, fontSize: "0.88rem" }}>
              <li>Start your message to Claude with: <code style={{ background: "#0A0A0A", padding: "2px 6px", borderRadius: "3px", fontSize: "0.82rem" }}>RELEASE_DATE: 2026-05-29</code></li>
              <li>Paste your master prompt below that</li>
              <li>Paste all 4 raw articles at the end</li>
              <li>Claude generates full analysis + JSON block at the end</li>
              <li>Copy only the JSON block (starts with <code style={{ background: "#0A0A0A", padding: "2px 6px", borderRadius: "3px", fontSize: "0.82rem" }}>[</code> ends with <code style={{ background: "#0A0A0A", padding: "2px 6px", borderRadius: "3px", fontSize: "0.82rem" }}>]</code>)</li>
              <li>Paste here and click Upload</li>
            </ol>
          </div>
        </div>
      )}

      {activeTab === "dashboard" && (
        <div style={{ maxWidth: "900px", margin: "0 auto", padding: "48px 40px" }}>
          <div style={{ marginBottom: "40px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "8px" }}>ADMIN DASHBOARD</p>
              <h1 style={{ fontSize: "2rem", fontWeight: "normal" }}>Business Overview</h1>
            </div>
            <button onClick={loadDashboard} style={{ background: "transparent", border: "1px solid #C9A84C33", color: "#C9A84C", padding: "8px 20px", borderRadius: "4px", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Georgia, serif" }}>Refresh</button>
          </div>

          {dashLoading ? (
            <div style={{ textAlign: "center", padding: "80px", opacity: 0.4 }}>Loading dashboard...</div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "32px" }}>
                {[
                  { label: "ACTIVE SUBSCRIBERS", value: activeSubscribers.length, sub: "right now" },
                  { label: "THIS MONTH REVENUE", value: "Rs." + monthlyRevenue, sub: new Date().toLocaleString("en-IN", { month: "long" }) },
                  { label: "TOTAL REVENUE", value: "Rs." + totalRevenue, sub: "all time" },
                  { label: "EXPIRING IN 7 DAYS", value: expiringSubscribers.length, sub: "need renewal" },
                ].map(card => (
                  <div key={card.label} style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "20px" }}>
                    <div style={{ color: "#C9A84C", fontSize: "0.65rem", letterSpacing: "0.12em", marginBottom: "10px" }}>{card.label}</div>
                    <div style={{ fontSize: "1.8rem", fontWeight: "bold", color: "#F5F0E8", marginBottom: "4px" }}>{card.value}</div>
                    <div style={{ opacity: 0.4, fontSize: "0.75rem" }}>{card.sub}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px", marginBottom: "24px" }}>
                <div style={{ color: "#C9A84C", fontSize: "0.75rem", letterSpacing: "0.15em", marginBottom: "20px" }}>PLAN BREAKDOWN</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
                  {[
                    { plan: "Weekly", count: planBreakdown.weekly, price: 29 },
                    { plan: "Monthly", count: planBreakdown.monthly, price: 49 },
                    { plan: "2 Months", count: planBreakdown.bimonthly, price: 89 },
                  ].map(p => (
                    <div key={p.plan} style={{ background: "#0A0A0A", border: "1px solid #1e1e1e", borderRadius: "6px", padding: "20px", textAlign: "center" }}>
                      <div style={{ fontSize: "2rem", fontWeight: "bold", color: "#C9A84C", marginBottom: "4px" }}>{p.count}</div>
                      <div style={{ fontSize: "0.85rem", marginBottom: "4px" }}>{p.plan}</div>
                      <div style={{ opacity: 0.4, fontSize: "0.75rem" }}>Rs.{p.price}/sub</div>
                      <div style={{ marginTop: "8px", fontSize: "0.8rem", color: "#C9A84C", opacity: 0.7 }}>Rs.{p.count * p.price} active value</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px", marginBottom: "24px" }}>
                <div style={{ color: "#C9A84C", fontSize: "0.75rem", letterSpacing: "0.15em", marginBottom: "20px" }}>EXPIRING IN NEXT 7 DAYS</div>
                {expiringSubscribers.length === 0 ? (
                  <div style={{ opacity: 0.4, fontSize: "0.9rem" }}>No subscriptions expiring in the next 7 days.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    {expiringSubscribers.map((s: any, i: number) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: i < expiringSubscribers.length - 1 ? "1px solid #1a1a1a" : "none" }}>
                        <div>
                          <div style={{ fontSize: "0.9rem", marginBottom: "2px" }}>{s.email}</div>
                          <div style={{ opacity: 0.5, fontSize: "0.78rem" }}>{s.plan} plan</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ color: daysLeft(s.subscribed_until) <= 1 ? "#e07070" : "#C9A84C", fontSize: "0.85rem", fontWeight: "bold" }}>
                            {daysLeft(s.subscribed_until)} day{daysLeft(s.subscribed_until) !== 1 ? "s" : ""} left
                          </div>
                          <div style={{ opacity: 0.4, fontSize: "0.75rem" }}>{formatDate(s.subscribed_until)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
                <div style={{ color: "#C9A84C", fontSize: "0.75rem", letterSpacing: "0.15em", marginBottom: "20px" }}>ALL ACTIVE SUBSCRIBERS ({activeSubscribers.length})</div>
                {activeSubscribers.length === 0 ? (
                  <div style={{ opacity: 0.4, fontSize: "0.9rem" }}>No active subscribers.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    {activeSubscribers.map((s: any, i: number) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: i < activeSubscribers.length - 1 ? "1px solid #1a1a1a" : "none" }}>
                        <div>
                          <div style={{ fontSize: "0.9rem", marginBottom: "2px" }}>{s.email}</div>
                          <div style={{ opacity: 0.5, fontSize: "0.78rem", textTransform: "capitalize" }}>{s.plan ?? "—"} plan</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: "0.82rem", color: daysLeft(s.subscribed_until) <= 3 ? "#e07070" : "#5a9e5a" }}>
                            {daysLeft(s.subscribed_until)} days left
                          </div>
                          <div style={{ opacity: 0.4, fontSize: "0.75rem" }}>Expires {formatDate(s.subscribed_until)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </main>
  );
}