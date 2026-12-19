"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const FAQS = [
  {
    q: "What is Articles Daily+?",
    a: "Articles Daily+ is a VARC practice platform for CAT and MBA aspirants. Each day you get a curated article from sources such as Aeon, The New York Times and The Guardian, followed by comprehension questions and a Deep Dive that explains the reasoning behind each answer.",
  },
  {
    q: "Do I need to pay to start?",
    a: "No. Every day one of the four articles is free to read. The Telegram group also posts one free article link each day.",
  },
  {
    q: "What's included in a paid plan?",
    a: "Paid plans give you daily articles with the full question sets and Deep Dive analysis. The 2 Months and Full-Year plans also include the Past Articles archive, where you can filter by genre.",
  },
  {
    q: "What plans are available?",
    a: "Weekly: ₹29 · Monthly: ₹49 · 2 Months: ₹89 · CAT 2027 Full-Year Pack: ₹399 (one-time payment, 365 days).",
  },
  {
    q: "Do plans renew automatically?",
    a: "No. The Full-Year Pack is a one-time payment, and none of the plans renew automatically.",
  },
  {
    q: "Can I cancel after subscribing?",
    a: "Plans are one-time purchases and do not renew, so there is nothing to cancel.",
  },
  {
    q: "Which plan should I choose?",
    a: "If you want to practise over a short period, choose Weekly or Monthly. If you want Past Articles and genre practice, choose 2 Months or the Full-Year Pack.",
  },
  {
    q: "How do I pay?",
    a: "Card, UPI and Netbanking are accepted, processed securely through Razorpay.",
  },
  {
    q: "Is the Telegram group free?",
    a: "Yes. The group posts one free article link each day, from the four on articlesdaily.in.",
  },
  {
    q: "Will this improve my VARC score?",
    a: "Regular practice with the Deep Dive analysis is designed to help you understand why answers are right or wrong. 90% of our users reported increase in reading speed and better mock scores by 30 days of consistently using Articles Daily+.",
  },
];

function getVRSTier(vrs: number) {
  if (vrs >= 1200) return { label: "MAESTRO", icon: "♛", color: "#FFD700" };
  if (vrs >= 900) return { label: "SCHOLAR", icon: "✦", color: "#C9A84C" };
  if (vrs >= 600) return { label: "ANALYST", icon: "◈", color: "#A8C4D0" };
  if (vrs >= 300) return { label: "THINKER", icon: "◆", color: "#CD7F32" };
  return { label: "READER", icon: "○", color: "#888888" };
}

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split("T")[0];
}

export default function HomePage() {
  const [user, setUser] = useState<any>(null);
  const [topReaders, setTopReaders] = useState<any[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    loadTopReaders();
  }, []);

  const loadTopReaders = async () => {
    const { data: users } = await supabase
      .from("users")
      .select("id, display_name, vrs_score, is_subscribed")
      .gt("vrs_score", 0)
      .order("vrs_score", { ascending: false })
      .limit(3);
    if (!users || users.length === 0) return;
    const result = users.map((u, i) => ({
      rank: i + 1,
      name: u.display_name ?? "Reader",
      vrs: u.vrs_score ?? 0,
      subscribed: u.is_subscribed ?? false,
      articles: null,
    }));
    setTopReaders(result);
  };

  return (
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "'Georgia', serif", minHeight: "100vh" }}>
      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        @media (max-width: 640px) {
          .nav-links { display: none !important; }
          .hero-section { padding: 60px 20px 40px !important; }
          .hero-h1 { font-size: 2.2rem !important; }
          .hero-p { font-size: 1rem !important; }
          .hero-buttons { flex-direction: column !important; align-items: stretch !important; }
          .hero-buttons a { text-align: center !important; }
          .stats-row { gap: 24px !important; }
          .features-grid { grid-template-columns: 1fr !important; }
          .compare-grid { grid-template-columns: 1fr !important; }
          .pricing-grid { grid-template-columns: 1fr !important; }
          .testimonials-grid { grid-template-columns: 1fr !important; }
          .community-buttons { flex-direction: column !important; align-items: stretch !important; }
          .community-buttons a { text-align: center !important; }
          .footer-inner { flex-direction: column !important; text-align: center !important; gap: 12px !important; }
          .footer-links { justify-content: center !important; }
          .section-pad { padding: 48px 20px !important; }
          .nav-inner { padding: 16px 20px !important; }
        }
        @media (max-width: 860px) and (min-width: 641px) {
          .features-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .pricing-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .testimonials-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .section-pad { padding: 60px 28px !important; }
        }
        .feature-preview {
          background: #0A0A0A;
          border: 1px solid #1e1e1e;
          border-radius: 8px;
          padding: 10px;
          margin-top: 16px;
        }
        .pill {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 99px;
          font-size: 10px;
          font-weight: bold;
          font-family: sans-serif;
        }
        .pill-gold { background: rgba(201,168,76,0.15); color: #C9A84C; border: 1px solid rgba(201,168,76,0.3); }
        .pill-green { background: rgba(90,158,90,0.15); color: #5a9e5a; border: 1px solid rgba(90,158,90,0.3); }
        .pill-gray { background: #1a1a1a; color: #666; border: 1px solid #222; }
        .source-tag {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 9px;
          font-family: sans-serif;
          background: #1a1a1a;
          color: #555;
          border: 1px solid #222;
          white-space: nowrap;
        }
        .text-line { height: 5px; border-radius: 3px; background: #1e1e1e; margin-bottom: 5px; }
        .text-line-key { height: 5px; border-radius: 3px; background: rgba(201,168,76,0.45); margin-bottom: 5px; }
        .lb-row { display: flex; align-items: center; gap: 6px; padding: 4px 0; border-bottom: 1px solid #1a1a1a; font-family: sans-serif; }
        .streak-day { width: 20px; height: 20px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 8px; font-weight: bold; font-family: sans-serif; }
        .word-row { display: flex; justify-content: space-between; align-items: baseline; padding: 4px 0; border-bottom: 1px solid #1a1a1a; font-family: sans-serif; }
      `}</style>

      {/* NAV */}
      <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 40px", borderBottom: "1px solid #1a1a1a", position: "sticky", top: 0, background: "#0A0A0A", zIndex: 100 }} className="nav-inner">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <img src="/logo.png" alt="Articles Daily+" style={{ height: "36px", width: "36px", objectFit: "contain" }} />
          <span style={{ color: "#C9A84C", fontWeight: "bold", fontSize: "1.1rem", letterSpacing: "0.05em" }}>Articles Daily+</span>
        </div>
        <div style={{ display: "flex", gap: "24px", alignItems: "center" }} className="nav-links">
          <a href="#features" style={{ color: "#F5F0E8", opacity: 0.7, textDecoration: "none", fontSize: "0.9rem" }}>Features</a>
          <a href="#pricing" style={{ color: "#F5F0E8", opacity: 0.7, textDecoration: "none", fontSize: "0.9rem" }}>Pricing</a>
          <a href="#testimonials" style={{ color: "#F5F0E8", opacity: 0.7, textDecoration: "none", fontSize: "0.9rem" }}>Reviews</a>
          <a href="#faq" style={{ color: "#F5F0E8", opacity: 0.7, textDecoration: "none", fontSize: "0.9rem" }}>FAQ</a>
          <a href="#feedback" style={{ color: "#F5F0E8", opacity: 0.7, textDecoration: "none", fontSize: "0.9rem" }}>Feedback</a>
          {user ? (
            <a href="/articles" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "8px 20px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.9rem" }}>My Articles</a>
          ) : (
            <a href="/login" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "8px 20px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.9rem" }}>Login</a>
          )}
        </div>
        <div style={{ display: "none" }} className="mobile-nav-btn">
          {user ? (
            <a href="/articles" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "8px 18px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.9rem" }}>Read</a>
          ) : (
            <a href="/login" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "8px 18px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.9rem" }}>Login</a>
          )}
        </div>
      </nav>
      <style>{`@media (max-width: 640px) { .mobile-nav-btn { display: block !important; } }`}</style>

      {/* HERO */}
      <section style={{ maxWidth: "900px", margin: "0 auto", padding: "100px 40px 80px", textAlign: "center" }} className="hero-section">
        <div style={{ display: "inline-block", background: "#1a1a1a", border: "1px solid #C9A84C33", color: "#C9A84C", padding: "6px 16px", borderRadius: "20px", fontSize: "0.8rem", letterSpacing: "0.15em", marginBottom: "32px" }}>
          CAT &middot; MBA &middot; VARC Preparation
        </div>
        <h1 style={{ fontSize: "clamp(2.2rem, 6vw, 4.5rem)", lineHeight: 1.1, marginBottom: "24px", fontWeight: "normal" }} className="hero-h1">
          Most CAT aspirants read.<br /><em style={{ color: "#C9A84C" }}>Top scorers read differently.</em>
        </h1>
        <p style={{ fontSize: "1.1rem", opacity: 0.75, maxWidth: "600px", margin: "0 auto 48px", lineHeight: 1.7 }} className="hero-p">
          4 CAT-level RC passages daily &mdash; para breakdown, author tone, word meanings and a daily inference challenge. The exact training your VARC score needs. <strong style={{ color: "#C9A84C" }}>Rs.1.6/day.</strong>
        </p>
        <div style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap", marginBottom: "20px" }} className="hero-buttons">
          <a href="/articles" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "16px 36px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "1.05rem", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
            Read Today&apos;s Articles
          </a>
          <a href="#pricing" style={{ border: "1px solid #C9A84C55", color: "#C9A84C", padding: "16px 32px", borderRadius: "4px", textDecoration: "none", fontSize: "1rem", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            Start Reading &mdash; Rs.29/week
          </a>
        </div>
        <a href="https://t.me/ArticlesDailyCATMBAVARCgroup" target="_blank" rel="noreferrer" style={{ color: "#C9A84C", opacity: 0.6, fontSize: "0.9rem", textDecoration: "none" }}>
          Free Telegram Group
        </a>
        <div style={{ display: "flex", gap: "32px", justifyContent: "center", marginTop: "72px", flexWrap: "wrap" }} className="stats-row">
          {[["4", "Articles Daily"], ["5", "VRS Tiers"], ["Rs.29", "Starting Price"], ["7+", "Article Genres"]].map(([num, label]) => (
            <div key={label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: "2rem", fontWeight: "bold", color: "#C9A84C" }}>{num}</div>
              <div style={{ fontSize: "0.8rem", opacity: 0.5, marginTop: "4px", letterSpacing: "0.1em" }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={{ maxWidth: "1100px", margin: "0 auto", padding: "80px 40px" }} className="section-pad">
        <div style={{ textAlign: "center", marginBottom: "64px" }}>
          <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "16px" }}>What You Get</p>
          <h2 style={{ fontSize: "clamp(1.8rem, 4vw, 2.5rem)", fontWeight: "normal" }}>Everything your VARC prep is <em style={{ color: "#C9A84C" }}>missing</em></h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }} className="features-grid">

          {/* 1 - 4 Daily Articles */}
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "12px", color: "#C9A84C" }}>4 Daily Articles</h3>
            <p style={{ opacity: 0.65, lineHeight: 1.65, fontSize: "0.95rem", margin: "0 0 12px 0" }}>Handpicked from the world&apos;s best publications &mdash; CAT-difficulty passages, every single day.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginBottom: "4px" }}>
              {["Aeon Essays", "The Guardian", "NYT", "The Atlantic", "WSJ", "Scientific American", "Smithsonian", "JSTOR"].map(s => (
                <span key={s} className="source-tag">{s}</span>
              ))}
            </div>
            <div className="feature-preview">
              {[
                { free: true, genre: "Politics", w1: "88%", w2: "65%" },
                { free: false, genre: "Science", w1: "75%", w2: "55%" },
                { free: false, genre: "Philosophy", w1: "82%", w2: null },
              ].map((a, i) => (
                <div key={i} style={{ paddingBottom: "8px", marginBottom: "8px", borderBottom: i < 2 ? "1px solid #1a1a1a" : "none" }}>
                  <div style={{ display: "flex", gap: "6px", marginBottom: "5px" }}>
                    <span className={`pill ${a.free ? "pill-green" : "pill-gold"}`}>{a.free ? "FREE" : "PREMIUM"}</span>
                    <span className="pill pill-gray">{a.genre}</span>
                  </div>
                  <div className="text-line" style={{ width: a.w1 }}></div>
                  {a.w2 && <div className="text-line" style={{ width: a.w2 }}></div>}
                </div>
              ))}
            </div>
          </div>

          {/* 2 - Paragraph Analysis */}
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "12px", color: "#C9A84C" }}>Paragraph Analysis</h3>
            <p style={{ opacity: 0.65, lineHeight: 1.65, fontSize: "0.95rem", margin: 0 }}>Every paragraph broken down to its main idea. Train your brain to extract structure fast &mdash; exactly what CAT&apos;s RC demands.</p>
            <div className="feature-preview">
              {[
                { label: "Para 1", idea: "Author sets up the tension between memory and convenience.", pct: "85%" },
                { label: "Para 2", idea: "Neuroscience evidence challenges the optimism narrative.", pct: "65%" },
                { label: "Para 3", idea: "A counterpoint is introduced but quickly dismantled.", pct: "50%" },
              ].map((p, i) => (
                <div key={i} style={{ marginBottom: "10px" }}>
                  <span style={{ fontSize: "9px", color: "#C9A84C", fontFamily: "sans-serif", fontWeight: "bold" }}>{p.label}</span>
                  <div style={{ fontSize: "9px", color: "#888", fontFamily: "sans-serif", lineHeight: 1.4, margin: "3px 0 5px" }}>{p.idea}</div>
                  <div style={{ height: "3px", borderRadius: "2px", background: "#1e1e1e" }}>
                    <div style={{ height: "3px", borderRadius: "2px", background: "#C9A84C", width: p.pct }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3 - Author Tone */}
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "12px", color: "#C9A84C" }}>Author&apos;s Tone</h3>
            <p style={{ opacity: 0.65, lineHeight: 1.65, fontSize: "0.95rem", margin: 0 }}>Critical, satirical, wry, scientific &mdash; learn to identify tone instantly. A skill that unlocks an entire question type in CAT VARC.</p>
            <div className="feature-preview">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(201,168,76,0.08)", border: "1px solid rgba(201,168,76,0.2)", borderRadius: "6px", padding: "8px 10px", marginBottom: "8px" }}>
                <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#C9A84C", flexShrink: 0 }}></div>
                <div>
                  <div style={{ fontSize: "10px", color: "#C9A84C", fontFamily: "sans-serif", fontWeight: "bold", marginBottom: "3px" }}>Critical &middot; Satirical</div>
                  <div style={{ fontSize: "9px", color: "#888", fontFamily: "sans-serif", lineHeight: 1.4 }}>The author uses irony to undercut the optimism of techno-solutionists.</div>
                </div>
              </div>
              <div style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif", lineHeight: 1.5 }}>Key signals: &quot;apparently&quot;, &quot;we are told&quot;, rhetorical questions in para 3</div>
            </div>
          </div>

          {/* 4 - Word Meanings */}
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "12px", color: "#C9A84C" }}>Word Meanings</h3>
            <p style={{ opacity: 0.65, lineHeight: 1.65, fontSize: "0.95rem", margin: 0 }}>Difficult vocabulary decoded in context. Build your lexicon naturally through reading, not rote memorization.</p>
            <div className="feature-preview">
              {[
                ["Epistemic", "relating to knowledge"],
                ["Solipsistic", "only own mind is real"],
                ["Anachronistic", "belonging to another era"],
                ["Tendentious", "promoting a viewpoint"],
              ].map(([word, def]) => (
                <div key={word} className="word-row">
                  <span style={{ fontSize: "10px", fontWeight: "bold", color: "#C9A84C" }}>{word}</span>
                  <span style={{ fontSize: "9px", color: "#666", textAlign: "right", maxWidth: "110px", lineHeight: 1.3 }}>{def}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 5 - Reading Streak */}
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "12px", color: "#C9A84C" }}>Reading Streak</h3>
            <p style={{ opacity: 0.65, lineHeight: 1.65, fontSize: "0.95rem", margin: 0 }}>Daily streaks that keep you accountable. Miss a day, lose your streak. Simple, powerful habit formation.</p>
            <div className="feature-preview">
              <div style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif", marginBottom: "8px" }}>This week</div>
              <div style={{ display: "flex", gap: "5px", marginBottom: "12px" }}>
                {[
                  { d: "M", done: true }, { d: "T", done: true }, { d: "W", done: true },
                  { d: "T", done: true }, { d: "F", done: true },
                  { d: "S", done: false, today: true }, { d: "S", done: false },
                ].map(({ d, done, today }, idx) => (
                  <div key={idx} className="streak-day" style={{
                    background: done ? "#C9A84C" : today ? "rgba(201,168,76,0.1)" : "#1a1a1a",
                    color: done ? "#000" : today ? "#C9A84C" : "#333",
                    border: today ? "1px solid #C9A84C" : "1px solid transparent",
                  }}>{d}</div>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                <span style={{ fontSize: "28px", fontWeight: "bold", color: "#C9A84C" }}>12</span>
                <span style={{ fontSize: "11px", color: "#666", fontFamily: "sans-serif" }}>day streak</span>
              </div>
            </div>
          </div>

          {/* 6 - Live Leaderboard */}
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "12px", color: "#C9A84C" }}>Live Leaderboard</h3>
            <p style={{ opacity: 0.65, lineHeight: 1.65, fontSize: "0.95rem", margin: 0 }}>Compete on reading speed and inference accuracy with other CAT aspirants. See your rank and percentile after every article.</p>
            <div className="feature-preview">
              <div className="lb-row" style={{ borderBottom: "1px solid #1e1e1e" }}>
                <span style={{ fontSize: "9px", color: "#444", width: "14px" }}>#</span>
                <span style={{ fontSize: "9px", color: "#444", flex: 1 }}>Name</span>
                <span style={{ fontSize: "9px", color: "#444" }}>Time</span>
                <span style={{ fontSize: "9px", color: "#444", width: "16px", textAlign: "center" }}>Ans</span>
              </div>
              {[
                { rank: "1", name: "Richa S.", time: "3:42", correct: true, you: false },
                { rank: "2", name: "You", time: "4:10", correct: true, you: true },
                { rank: "3", name: "Arjun M.", time: "4:55", correct: false, you: false },
              ].map((row) => (
                <div key={row.rank} className="lb-row" style={{ background: row.you ? "rgba(201,168,76,0.07)" : "transparent", borderRadius: row.you ? "4px" : "0", padding: row.you ? "4px 4px" : "4px 0" }}>
                  <span style={{ fontSize: "9px", color: row.you ? "#C9A84C" : "#555", width: "14px", fontWeight: row.you ? "bold" : "normal" }}>{row.rank}</span>
                  <span style={{ fontSize: "10px", color: row.you ? "#C9A84C" : "#aaa", flex: 1, fontWeight: row.you ? "bold" : "normal" }}>{row.name}</span>
                  <span style={{ fontSize: "9px", color: row.you ? "#C9A84C" : "#555" }}>{row.time}</span>
                  <span style={{ fontSize: "9px", width: "16px", textAlign: "center", color: row.correct ? "#5a9e5a" : "#9e5a5a" }}>{row.correct ? "ok" : "no"}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 7 - Scan Mode */}
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "12px", color: "#C9A84C" }}>Scan Mode</h3>
            <p style={{ opacity: 0.65, lineHeight: 1.65, fontSize: "0.95rem", margin: 0 }}>2&ndash;3 key sentences in every paragraph &mdash; highlighted so you grasp the passage structure in under a minute.</p>
            <div className="feature-preview">
              <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.3)", borderRadius: "99px", padding: "2px 10px", marginBottom: "10px" }}>
                <span style={{ fontSize: "9px", color: "#C9A84C", fontFamily: "sans-serif", fontWeight: "bold" }}>SCAN ON</span>
              </div>
              <div style={{ marginBottom: "8px" }}>
                <div className="text-line" style={{ width: "100%" }}></div>
                <div className="text-line-key" style={{ width: "95%" }}></div>
                <div className="text-line" style={{ width: "80%" }}></div>
                <div className="text-line" style={{ width: "88%" }}></div>
                <div className="text-line-key" style={{ width: "72%" }}></div>
              </div>
              <div style={{ marginBottom: "8px" }}>
                <div className="text-line" style={{ width: "92%" }}></div>
                <div className="text-line-key" style={{ width: "100%" }}></div>
                <div className="text-line" style={{ width: "60%" }}></div>
              </div>
              <div style={{ marginBottom: "8px" }}>
                <div className="text-line-key" style={{ width: "96%" }}></div>
                <div className="text-line" style={{ width: "78%" }}></div>
                <div className="text-line-key" style={{ width: "65%" }}></div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", paddingTop: "8px", borderTop: "1px solid #1a1a1a" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <div style={{ width: "10px", height: "4px", borderRadius: "2px", background: "rgba(201,168,76,0.45)" }}></div>
                  <span style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif" }}>Key sentence</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <div style={{ width: "10px", height: "4px", borderRadius: "2px", background: "#1e1e1e" }}></div>
                  <span style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif" }}>Supporting text</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* FREE VS PREMIUM */}
      <section style={{ maxWidth: "1100px", margin: "0 auto", padding: "80px 40px" }} className="section-pad">
        <div style={{ textAlign: "center", marginBottom: "64px" }}>
          <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "16px" }}>Free vs Premium</p>
          <h2 style={{ fontSize: "clamp(1.8rem, 4vw, 2.5rem)", fontWeight: "normal" }}>See the <em style={{ color: "#C9A84C" }}>difference</em></h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px" }} className="compare-grid">
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
            <div style={{ color: "#888", fontSize: "0.8rem", letterSpacing: "0.15em", marginBottom: "20px" }}>FREE ACCESS</div>
            <p style={{ lineHeight: 1.7, opacity: 0.65, fontSize: "0.95rem", marginBottom: "24px" }}>Memory, it appears, is a fragile faculty, susceptible to the erosions of convenience...</p>
            <div style={{ background: "#0A0A0A", border: "1px dashed #333", borderRadius: "6px", padding: "16px", color: "#555", fontSize: "0.85rem" }}>Analysis locked &mdash; subscribe to unlock</div>
          </div>
          <div style={{ background: "#111", border: "1px solid #C9A84C44", borderRadius: "8px", padding: "28px" }}>
            <div style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.15em", marginBottom: "20px" }}>PREMIUM ACCESS</div>
            <p style={{ lineHeight: 1.7, opacity: 0.8, fontSize: "0.95rem", marginBottom: "24px" }}>Memory, it appears, is a fragile faculty, susceptible to the erosions of convenience...</p>
            <div style={{ background: "#C9A84C11", border: "1px solid #C9A84C33", borderRadius: "6px", padding: "16px", marginBottom: "12px" }}>
              <div style={{ color: "#C9A84C", fontSize: "0.75rem", marginBottom: "6px" }}>PARAGRAPH MAIN IDEA</div>
              <div style={{ fontSize: "0.9rem", opacity: 0.85 }}>The Washington Post seems to have forgotten its strong stance on a major issue.</div>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <span style={{ background: "#C9A84C22", color: "#C9A84C", padding: "4px 12px", borderRadius: "20px", fontSize: "0.8rem" }}>Tone: Critical</span>
              <span style={{ background: "#C9A84C22", color: "#C9A84C", padding: "4px 12px", borderRadius: "20px", fontSize: "0.8rem" }}>Genre: Politics</span>
            </div>
          </div>
          <div style={{ background: "#111", border: "1px solid #C9A84C44", borderRadius: "8px", padding: "28px" }}>
            <div style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.15em", marginBottom: "20px" }}>SCAN MODE</div>
            <p style={{ lineHeight: 1.7, opacity: 0.8, fontSize: "0.95rem", marginBottom: "16px" }}>Memory, it appears, is a fragile faculty, susceptible to the erosions of convenience...</p>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.3)", borderRadius: "99px", padding: "2px 10px", marginBottom: "12px" }}>
              <span style={{ fontSize: "9px", color: "#C9A84C", fontFamily: "sans-serif", fontWeight: "bold" }}>SCAN ON</span>
            </div>
            <div style={{ marginBottom: "6px" }}>
              <div className="text-line" style={{ width: "100%" }}></div>
              <div className="text-line-key" style={{ width: "90%" }}></div>
              <div className="text-line" style={{ width: "75%" }}></div>
              <div className="text-line-key" style={{ width: "95%" }}></div>
              <div className="text-line" style={{ width: "60%" }}></div>
              <div className="text-line-key" style={{ width: "85%" }}></div>
              <div className="text-line" style={{ width: "70%" }}></div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", paddingTop: "8px", borderTop: "1px solid #1a1a1a" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <div style={{ width: "10px", height: "4px", borderRadius: "2px", background: "rgba(201,168,76,0.45)" }}></div>
                <span style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif" }}>Key sentence</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <div style={{ width: "10px", height: "4px", borderRadius: "2px", background: "#1e1e1e" }}></div>
                <span style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif" }}>Supporting text</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" style={{ maxWidth: "1100px", margin: "0 auto", padding: "80px 40px" }} className="section-pad">
        <div style={{ textAlign: "center", marginBottom: "64px" }}>
          <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "16px" }}>Plans</p>
          <h2 style={{ fontSize: "clamp(1.8rem, 4vw, 2.5rem)", fontWeight: "normal" }}>Your CAT rank is built <em style={{ color: "#C9A84C" }}>one article at a time</em></h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "20px" }} className="pricing-grid">
          {[
            { name: "Weekly", price: "Rs.29", duration: "7 days", badge: null, note: null, archive: false },
            { name: "Monthly", price: "Rs.49", duration: "30 days", badge: "Most Popular", note: null, archive: false },
            { name: "2 Months", price: "Rs.89", duration: "60 days", badge: null, note: null, archive: true },
            { name: "CAT 2027 Full-Year Pack", price: "Rs.399", duration: "365 days", badge: "Best Value", note: "One-time payment. No auto-renewal.", archive: true },
          ].map(plan => (
            <div key={plan.name} style={{ background: plan.badge === "Most Popular" ? "#111" : "#0d0d0d", border: plan.badge === "Most Popular" ? "1px solid #C9A84C" : "1px solid #1e1e1e", borderRadius: "8px", padding: "28px", position: "relative", textAlign: "center" }}>
              {plan.badge && <div style={{ position: "absolute", top: "-12px", left: "50%", transform: "translateX(-50%)", background: "#C9A84C", color: "#0A0A0A", padding: "4px 14px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: "bold", whiteSpace: "nowrap" }}>{plan.badge}</div>}
              <div style={{ fontSize: "1.1rem", marginBottom: "8px", opacity: 0.7 }}>{plan.name}</div>
              <div style={{ fontSize: "2.5rem", fontWeight: "bold", color: "#C9A84C", marginBottom: "4px" }}>{plan.price}</div>
              <div style={{ opacity: 0.5, fontSize: "0.85rem", marginBottom: plan.note ? "6px" : "28px" }}>{plan.duration}</div>
              {plan.note && <div style={{ opacity: 0.45, fontSize: "0.75rem", marginBottom: "28px" }}>{plan.note}</div>}
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 28px", textAlign: "left" }}>
                {["4 articles daily", "Paragraph analysis", "Author's tone", "Word meanings", "Passage conclusion", "Live leaderboard", "Scan Mode", "Reading streak tracker", "Genre insights", "Mock score tracker"].map(f => (
                  <li key={f} style={{ padding: "5px 0", fontSize: "0.88rem", opacity: 0.75, display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ color: "#C9A84C" }}>+</span> {f}
                  </li>
                ))}
                {plan.archive && (
                  <>
                    <li style={{ padding: "7px 10px", marginTop: "10px", fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "8px", background: "rgba(201,168,76,0.08)", border: "1px solid rgba(201,168,76,0.25)", borderRadius: "6px" }}>
                      <span style={{ color: "#C9A84C" }}>&#9733;</span>
                      <span style={{ color: "#C9A84C", fontWeight: "600" }}>Past Articles Archive</span>
                    </li>
                    <li style={{ padding: "7px 10px", marginTop: "8px", fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "8px", background: "rgba(201,168,76,0.08)", border: "1px solid rgba(201,168,76,0.25)", borderRadius: "6px" }}>
                      <span style={{ color: "#C9A84C" }}>&#9733;</span>
                      <span style={{ color: "#C9A84C", fontWeight: "600" }}>Genre Filter</span>
                    </li>
                  </>
                )}
              </ul>
              <a href="/subscribe" style={{ display: "block", background: plan.badge === "Most Popular" ? "#C9A84C" : "transparent", color: plan.badge === "Most Popular" ? "#0A0A0A" : "#C9A84C", border: "1px solid #C9A84C", padding: "13px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.95rem" }}>
                Subscribe Now
              </a>
            </div>
          ))}
        </div>
        <p style={{ textAlign: "center", marginTop: "24px", opacity: 0.45, fontSize: "0.85rem", padding: "0 20px" }}>
          Secure payment via Razorpay &middot; Card, UPI &amp; Netbanking accepted &middot; Instant access after payment
        </p>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" style={{ maxWidth: "1000px", margin: "0 auto", padding: "80px 40px" }} className="section-pad">
        <div style={{ textAlign: "center", marginBottom: "64px" }}>
          <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "16px" }}>What Aspirants Say</p>
          <h2 style={{ fontSize: "clamp(1.8rem, 4vw, 2.5rem)", fontWeight: "normal" }}>Words from the <em style={{ color: "#C9A84C" }}>community</em></h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }} className="testimonials-grid">
          {[
            { text: "I have converted MDI-G, IIM Shillong, BITSOM, XIMB, IIM Sambalpur, Cap calls, IIM Amritsar, IIFT-Kolkata. My initial love for reading proliferated due to the articles on Articles Daily+. They are a treasure hunt and truly challenge your intellect and understanding. Thank you Prince!", name: "Richa", tag: "MDI-G | IIM Shillong | IIFT Kolkata" },
            { text: "This daily article changed everything for me. What started as a simple habit became the backbone of my VARC prep. I owe my 99 percentile in VARC to this one habit.", name: "CAT Aspirant", tag: "99 %ile VARC" },
            { text: "I just wanted to say thanks for sharing such great articles on daily basis. The summary of every para is always useful. It's obvious you care about quality.", name: "Articles Daily+ Subscriber", tag: "Active Subscriber" },
          ].map(t => (
            <div key={t.name} style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "28px" }}>
              <p style={{ lineHeight: 1.7, opacity: 0.75, marginBottom: "24px", fontSize: "0.95rem" }}>&quot;{t.text}&quot;</p>
              <div style={{ fontWeight: "bold", fontSize: "0.9rem" }}>{t.name}</div>
              <div style={{ color: "#C9A84C", fontSize: "0.8rem", marginTop: "4px" }}>{t.tag}</div>
            </div>
          ))}
        </div>
      </section>

      {/* TOP READERS */}
      {topReaders.length > 0 && (
        <section style={{ maxWidth: "600px", margin: "0 auto", padding: "20px 40px 80px" }} className="section-pad">
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "12px" }}>VARC Readiness Score</p>
            <h2 style={{ fontSize: "clamp(1.6rem, 4vw, 2.2rem)", fontWeight: "normal", marginBottom: "8px" }}>Top <em style={{ color: "#C9A84C" }}>Readers</em></h2>
            <p style={{ opacity: 0.45, fontSize: "0.85rem", lineHeight: 1.6 }}>Real aspirants. Real progress. Updated live.</p>
          </div>
          <div style={{ background: "#111", border: "1px solid #C9A84C33", borderRadius: "10px", overflow: "hidden" }}>
            {topReaders.map((reader, i) => {
              const tier = getVRSTier(reader.vrs);
              const medalColors = ["#FFD700", "#C0C0C0", "#CD7F32"];
              return (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: "16px",
                  padding: "18px 24px",
                  borderBottom: i < topReaders.length - 1 ? "1px solid #1a1a1a" : "none",
                  background: i === 0 ? "rgba(201,168,76,0.05)" : "transparent",
                }}>
                  <div style={{ fontSize: "1.1rem", fontWeight: "700", color: medalColors[i], minWidth: "28px", fontFamily: "sans-serif" }}>
                    #{i + 1}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "0.95rem", fontWeight: "600", color: "#F5F0E8", fontFamily: "sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {reader.name}
                      </span>
                      {reader.subscribed && (
                        <span style={{ color: tier.color, fontSize: "0.85rem", flexShrink: 0 }} title={tier.label}>{tier.icon}</span>
                      )}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#555", fontFamily: "sans-serif", marginTop: "2px" }}>
                      VARC Readiness Score
                    </div>
                  </div>
                  {reader.subscribed && reader.vrs > 0 && (
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontSize: "0.72rem", color: tier.color, fontFamily: "sans-serif", fontWeight: "600", letterSpacing: "0.05em" }}>{tier.label}</div>
                      <div style={{ fontSize: "1rem", fontWeight: "700", color: "#C9A84C", fontFamily: "sans-serif" }}>{reader.vrs}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{ textAlign: "center", marginTop: "20px" }}>
            <a href="/login" style={{ display: "inline-block", background: "transparent", border: "1px solid #C9A84C55", color: "#C9A84C", padding: "10px 28px", borderRadius: "4px", textDecoration: "none", fontSize: "0.85rem", fontFamily: "sans-serif" }}>
              Build your VRS &rarr;
            </a>
          </div>
        </section>
      )}

      {/* VRS EXPLAINER */}
      <section style={{ maxWidth: "600px", margin: "0 auto", padding: "0 40px 80px" }} className="section-pad">
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "12px" }}>VARC Readiness Score</p>
          <h2 style={{ fontSize: "clamp(1.4rem, 3vw, 1.9rem)", fontWeight: "normal", marginBottom: "8px" }}>How is <em style={{ color: "#C9A84C" }}>VRS Calculated?</em></h2>
          <p style={{ opacity: 0.45, fontSize: "0.85rem", lineHeight: 1.6 }}>Every article you read moves your score forward. Here&apos;s how.</p>
        </div>
        <div style={{ background: "#111", border: "1px solid #C9A84C22", borderRadius: "10px", padding: "24px", marginBottom: "20px" }}>
          <p style={{ color: "#888", fontSize: "0.8rem", fontFamily: "sans-serif", lineHeight: 1.7, marginBottom: "16px", textAlign: "center" }}>
            VRS = <span style={{ color: "#C9A84C", fontWeight: "600" }}>Accuracy Points</span> + <span style={{ color: "#C9A84C", fontWeight: "600" }}>Volume Points</span> + <span style={{ color: "#C9A84C", fontWeight: "600" }}>Speed Bonus</span> (capped at 100)
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
            {[
              { label: "Correct Inference", value: "60 pts × Difficulty Multiplier" },
              { label: "Wrong Inference", value: "0 pts" },
              { label: "Every Article Read", value: "+8 Volume pts" },
              { label: "Read Faster Than Estimated", value: "+5 Speed pts (max 100)" },
            ].map(r => (
              <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "#0d0d0d", borderRadius: "4px" }}>
                <span style={{ fontSize: "0.78rem", color: "#888", fontFamily: "sans-serif" }}>{r.label}</span>
                <span style={{ fontSize: "0.78rem", color: "#C9A84C", fontWeight: "600", fontFamily: "sans-serif" }}>{r.value}</span>
              </div>
            ))}
          </div>
          <div style={{ color: "#C9A84C", fontSize: "0.7rem", fontWeight: "700", letterSpacing: "0.12em", marginBottom: "10px", fontFamily: "sans-serif" }}>DIFFICULTY MULTIPLIER</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "20px" }}>
            {[
              { d: "Easy", m: "×0.8", c: "#5a9e5a" },
              { d: "Moderate", m: "×1.0", c: "#C9A84C" },
              { d: "Difficult", m: "×1.25", c: "#d4884a" },
              { d: "Very Difficult", m: "×1.5", c: "#c04a4a" },
            ].map(r => (
              <div key={r.d} style={{ display: "flex", justifyContent: "space-between", padding: "7px 12px", background: "#0d0d0d", borderRadius: "4px" }}>
                <span style={{ fontSize: "0.75rem", color: "#888", fontFamily: "sans-serif" }}>{r.d}</span>
                <span style={{ fontSize: "0.75rem", fontWeight: "700", color: r.c, fontFamily: "sans-serif" }}>{r.m}</span>
              </div>
            ))}
          </div>
          <div style={{ color: "#C9A84C", fontSize: "0.7rem", fontWeight: "700", letterSpacing: "0.12em", marginBottom: "10px", fontFamily: "sans-serif" }}>BADGE TIERS</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {[
              { icon: "♛", label: "MAESTRO", range: "1200+", color: "#FFD700" },
              { icon: "✦", label: "SCHOLAR", range: "900–1199", color: "#C9A84C" },
              { icon: "◈", label: "ANALYST", range: "600–899", color: "#A8C4D0" },
              { icon: "◆", label: "THINKER", range: "300–599", color: "#CD7F32" },
              { icon: "○", label: "READER", range: "0–299", color: "#888888" },
            ].map(t => (
              <div key={t.label} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 12px", background: "#0d0d0d", borderRadius: "4px" }}>
                <span style={{ color: t.color, fontSize: "1rem", width: "18px", textAlign: "center" }}>{t.icon}</span>
                <span style={{ color: t.color, fontWeight: "700", fontSize: "0.75rem", fontFamily: "sans-serif", width: "72px" }}>{t.label}</span>
                <span style={{ color: "#555", fontSize: "0.72rem", fontFamily: "sans-serif" }}>{t.range}</span>
              </div>
            ))}
          </div>
          <p style={{ color: "#555", fontSize: "0.72rem", fontFamily: "sans-serif", margin: "16px 0 0", lineHeight: 1.6, textAlign: "center" }}>
            VRS only counts attempts after 11 June 2026. Score never decreases — every article moves you forward.
          </p>
        </div>
        <div style={{ textAlign: "center" }}>
          <a href="/articles" style={{ display: "inline-block", background: "#C9A84C", color: "#0A0A0A", padding: "11px 28px", borderRadius: "4px", textDecoration: "none", fontWeight: "700", fontSize: "0.88rem", fontFamily: "sans-serif" }}>
            Start Building Your VRS &rarr;
          </a>
        </div>
      </section>

      {/* COMMUNITY */}
      <section style={{ maxWidth: "700px", margin: "0 auto", padding: "40px 40px 80px", textAlign: "center" }} className="section-pad">
        <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "16px" }}>Join the Community</p>
        <h2 style={{ fontSize: "clamp(1.8rem, 4vw, 2.5rem)", fontWeight: "normal", marginBottom: "16px" }}>Find us <em style={{ color: "#C9A84C" }}>everywhere</em></h2>
        <p style={{ opacity: 0.6, marginBottom: "40px", lineHeight: 1.6 }}>The free Telegram group has daily articles for everyone. Articles Daily+ is the premium layer on top.</p>
        <div style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap" }} className="community-buttons">
          <a href="https://t.me/ArticlesDailyCATMBAVARCgroup" target="_blank" rel="noreferrer" style={{ background: "#111", border: "1px solid #222", color: "#F5F0E8", padding: "16px 28px", borderRadius: "8px", textDecoration: "none", flex: "1", maxWidth: "240px" }}>
            <div style={{ fontWeight: "bold" }}>Telegram Group</div>
            <div style={{ opacity: 0.5, fontSize: "0.8rem" }}>Articles Daily &mdash; Free</div>
          </a>
          <a href="https://www.instagram.com/articlesdaily_cat" target="_blank" rel="noreferrer" style={{ background: "#111", border: "1px solid #222", color: "#F5F0E8", padding: "16px 28px", borderRadius: "8px", textDecoration: "none", flex: "1", maxWidth: "240px" }}>
            <div style={{ fontWeight: "bold" }}>Instagram</div>
            <div style={{ opacity: 0.5, fontSize: "0.8rem" }}>@articlesdaily_cat</div>
          </a>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" style={{ maxWidth: "760px", margin: "0 auto", padding: "40px 40px 80px", scrollMarginTop: "100px" }} className="section-pad">
        <div style={{ textAlign: "center", marginBottom: "48px" }}>
          <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "16px" }}>FAQ</p>
          <h2 style={{ fontSize: "clamp(1.8rem, 4vw, 2.5rem)", fontWeight: "normal" }}>Common <em style={{ color: "#C9A84C" }}>questions</em></h2>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {FAQS.map((item, i) => (
            <details key={i} style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "18px 22px" }}>
              <summary style={{ cursor: "pointer", color: "#F5F0E8", fontSize: "1rem", listStyle: "none" }}>{item.q}</summary>
              <p style={{ opacity: 0.7, lineHeight: 1.7, fontSize: "0.92rem", marginTop: "12px", marginBottom: 0 }}>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FEEDBACK — Tally form */}
      <section id="feedback" style={{ maxWidth: "700px", margin: "0 auto", padding: "40px 40px 80px", textAlign: "center", scrollMarginTop: "100px" }} className="section-pad">
        <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "16px" }}>Feedback</p>
        <h2 style={{ fontSize: "clamp(1.8rem, 4vw, 2.5rem)", fontWeight: "normal", marginBottom: "16px" }}>Help us <em style={{ color: "#C9A84C" }}>improve</em></h2>
        <p style={{ opacity: 0.6, marginBottom: "32px", lineHeight: 1.6 }}>Tell us what would make Articles Daily+ better. It takes about a minute.</p>
        <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", overflow: "hidden" }}>
          <iframe
            src="https://tally.so/embed/M1O2DX?transparentBackground=1&hideTitle=1"
            loading="lazy"
            width="100%"
            height="700"
            frameBorder={0}
            title="Articles Daily+ feedback form"
            style={{ border: 0, display: "block" }}
          />
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: "1px solid #1a1a1a", padding: "28px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }} className="footer-inner">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <img src="/logo.png" alt="Articles Daily+" style={{ height: "24px", width: "24px", objectFit: "contain" }} />
          <span style={{ color: "#C9A84C", fontWeight: "bold" }}>Articles Daily+</span>
        </div>
        <span style={{ opacity: 0.4, fontSize: "0.85rem" }}>&copy; 2026 Articles Daily. Built for CAT aspirants.</span>
        <div style={{ display: "flex", gap: "20px" }} className="footer-links">
          {[["FAQ", "#faq"], ["Feedback", "#feedback"], ["Telegram", "https://t.me/ArticlesDailyCATMBAVARCgroup"], ["Instagram", "https://www.instagram.com/articlesdaily_cat"], ["Contact", "https://t.me/astiflingsoul"]].map(([label, href]) => (
            <a key={label} href={href as string} target={(href as string).startsWith("#") ? undefined : "_blank"} rel={(href as string).startsWith("#") ? undefined : "noreferrer"} style={{ color: "#F5F0E8", opacity: 0.5, textDecoration: "none", fontSize: "0.85rem" }}>{label}</a>
          ))}
        </div>
      </footer>
    </main>
  );
}