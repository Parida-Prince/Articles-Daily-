"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const GOLD = "#C9A84C";
const CREAM = "#F5F0E8";
const BLACK = "#0A0A0A";
const CARD = "#111111";
const BORDER = "#1e1e1e";
const TELEGRAM_URL = "https://t.me/ArticlesDailyCATMBAVARCgroup";
const INSTAGRAM_URL = "https://www.instagram.com/articlesdaily_cat";
// Words that rotate in the gold line of the hero headline
const SWAP_WORDS = ["differently", "closely", "for the argument", "with intent"];

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "Reviews", href: "#testimonials" },
  { label: "FAQ", href: "#faq" },
  { label: "Feedback", href: "#feedback" },
];

const PLANS = [
  { name: "Weekly", price: 29, days: 7, badge: "", note: "", archive: false },
  { name: "Monthly", price: 49, days: 30, badge: "Most Popular", note: "", archive: false },
  { name: "2 Months", price: 89, days: 60, badge: "", note: "", archive: true },
  { name: "CAT 2027 Full-Year Pack", price: 399, days: 365, badge: "Best Value", note: "One-time payment. No auto-renewal.", archive: true },
];

const PLAN_FEATURES = [
  "4 articles daily",
  "Paragraph analysis",
  "Author's tone",
  "Word meanings",
  "Passage conclusion",
  "Live leaderboard",
  "Scan Mode",
  "Reading streak tracker",
  "Genre insights",
  "Mock score tracker",
];

const FAQ_TABS = [
  {
    label: "Daily practice",
    items: [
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
        q: "Is the Telegram group free?",
        a: "Yes. The group posts one free article link each day, from the four on articlesdaily.in.",
      },
      {
        q: "Will this improve my VARC score?",
        a: "Regular practice with the Deep Dive analysis is designed to help you understand why answers are right or wrong. Results depend on your effort and starting level.",
      },
    ],
  },
  {
    label: "Plans & archive",
    items: [
      {
        q: "What plans are available?",
        a: "Weekly: ₹29 · Monthly: ₹49 · 2 Months: ₹89 · CAT 2027 Full-Year Pack: ₹399 (one-time payment, 365 days).",
      },
      {
        q: "Which plan should I choose?",
        a: "If you want to practise over a short period, choose Weekly or Monthly. If you want Past Articles and genre practice, choose 2 Months or the Full-Year Pack.",
      },
    ],
  },
  {
    label: "Payments & renewal",
    items: [
      {
        q: "How do I pay?",
        a: "Card, UPI and Netbanking are accepted, processed securely through Razorpay.",
      },
      {
        q: "Do plans renew automatically?",
        a: "No. The Full-Year Pack is a one-time payment, and none of the plans renew automatically.",
      },
      {
        q: "Can I cancel after subscribing?",
        a: "Plans are one-time purchases and do not renew, so there is nothing to cancel.",
      },
    ],
  },
];

// Quotes are copied word for word from the messages. Names used with permission.
const TESTIMONIALS = [
  {
    text: "I have converted MDI-G, IIM SHILLONG, BITSOM, XIMB, IIM Sambalpur, Cap calls, IIM AMRITSAR, IIFT-Kolkata. My initial love for reading proliferated due to the articles on VARC daily. They are a treasure hunt and truly challenge your intellect and understanding. So, they have been helpful in my initial journey. Thank you Prince for the efforts.",
    name: "Richa",
    tag: "MDI-G | IIM Shillong | IIFT Kolkata",
  },
  {
    text: "This daily article changed everything for me. What started as a simple habit became the backbone of my VARC prep. It pushed me out of my comfort zone, made me fall in love with reading again, and trained me to think like the CAT wants you to. I owe my 99 percentile in VARC to this one habit. If you're serious about cracking it, don't think twice — just start. It's worth every penny.",
    name: "Shiv",
    tag: "99 %ile VARC",
  },
  {
    text: "Being an engineer, VARC was honestly the most unpredictable section for me during CAT preparation. Subscribing to Articles Daily turned out to be one of the smartest decisions I made. Consistently reading high quality articles across diverse genres improved my comprehension, focus, reading stamina, and comfort with abstract topics, which is exactly what CAT VARC demands. I eventually scored 98.47 percentile in CAT 2025, received calls from all baby and new IIMs, SIBM Pune, and my best IIM K, IIM C. Definitely recommended.",
    name: "Kunal Priyadarshi",
    tag: "CAT 2025 · 98.47 %ile",
  },
  {
    text: "The Articles are top notch. NGL, I struggle a lot with psychology passages, the biggest hurdle was where to get the right article due to this I stopped the idea only to read those articles but youre collection of articles have made my life simpler. Exactly got what I was looking for, I wish I would have joined earlier",
    name: "Shubhang Sinha",
    tag: "CAT aspirant",
  },
];

type Reader = { rank: number; name: string; vrs: number; subscribed: boolean };
type PricingView = "daily" | "archive";

function getVRSTier(vrs: number) {
  if (vrs >= 1200) return { label: "MAESTRO", icon: "♛", color: "#FFD700" };
  if (vrs >= 900) return { label: "SCHOLAR", icon: "✦", color: GOLD };
  if (vrs >= 600) return { label: "ANALYST", icon: "◈", color: "#A8C4D0" };
  if (vrs >= 300) return { label: "THINKER", icon: "◆", color: "#CD7F32" };
  return { label: "READER", icon: "○", color: "#888888" };
}

const cardStyle = {
  background: CARD,
  border: `1px solid ${BORDER}`,
  borderRadius: "10px",
  padding: "28px",
} as const;

const eyebrowStyle = {
  color: GOLD,
  fontSize: "0.75rem",
  letterSpacing: "0.22em",
  textTransform: "uppercase" as const,
  marginBottom: "14px",
  fontFamily: "sans-serif",
};

const sectionStyle = {
  maxWidth: "1100px",
  margin: "0 auto",
  padding: "96px 40px",
};

function Eyebrow({ children }: { children: ReactNode }) {
  return <p style={eyebrowStyle}>{children}</p>;
}

function SectionHead({ eyebrow, children, sub }: { eyebrow: string; children: ReactNode; sub?: string }) {
  return (
    <div style={{ textAlign: "center", marginBottom: "56px" }}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)", fontWeight: "normal", lineHeight: 1.15, margin: "0 0 16px" }}>
        {children}
      </h2>
      {sub && <p style={{ opacity: 0.6, lineHeight: 1.6, margin: 0 }}>{sub}</p>}
    </div>
  );
}

function FeatureCard({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div style={cardStyle}>
      <h3 style={{ fontSize: "1.1rem", margin: "0 0 12px", color: GOLD, fontWeight: "normal" }}>{title}</h3>
      <p style={{ opacity: 0.65, lineHeight: 1.65, fontSize: "0.95rem", margin: 0 }}>{text}</p>
      {children}
    </div>
  );
}

export default function HomePage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [topReaders, setTopReaders] = useState<Reader[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pricingView, setPricingView] = useState<PricingView>("daily");
  const [faqTab, setFaqTab] = useState(0);
  const [swapIndex, setSwapIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [activeReview, setActiveReview] = useState(0);
  const [hovering, setHovering] = useState(false);
  const testimonialsRef = useRef<HTMLElement | null>(null);
  // The rotation pauses on hover, when the section is off screen, or with reduced motion
  const paused = hovering || !inView || reduceMotion;

  useEffect(() => {
    const el = testimonialsRef.current;
    if (!el) return;
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Rotates the hero word every 2.5 seconds. Skipped when reduce motion is on.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setSwapIndex((i) => (i + 1) % SWAP_WORDS.length), 2500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setLoggedIn(!!data.session?.user));

    supabase
      .from("users")
      .select("display_name, vrs_score, is_subscribed")
      .gt("vrs_score", 0)
      .order("vrs_score", { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (!data || data.length === 0) return;
        setTopReaders(
          data.map((u, i) => ({
            rank: i + 1,
            name: u.display_name ?? "Reader",
            vrs: u.vrs_score ?? 0,
            subscribed: u.is_subscribed ?? false,
          }))
        );
      });
  }, []);

  const authHref = loggedIn ? "/articles" : "/login";
  const authLabel = loggedIn ? "My Articles" : "Login";

  return (
    <main style={{ background: BLACK, color: CREAM, fontFamily: "Georgia, serif", minHeight: "100vh" }}>
      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        a { transition: opacity 0.2s ease; }
        a:hover { opacity: 1 !important; }
        .menu-btn { display: none; }
        .mobile-menu { display: none; }
        .mobile-cta { display: none; }
        .pill { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 10px; font-weight: bold; font-family: sans-serif; }
        .pill-gold { background: rgba(201,168,76,0.15); color: #C9A84C; border: 1px solid rgba(201,168,76,0.3); }
        .pill-green { background: rgba(90,158,90,0.15); color: #5a9e5a; border: 1px solid rgba(90,158,90,0.3); }
        .pill-gray { background: #1a1a1a; color: #666; border: 1px solid #222; }
        .source-tag { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 9px; font-family: sans-serif; background: #1a1a1a; color: #555; border: 1px solid #222; white-space: nowrap; }
        .text-line { height: 5px; border-radius: 3px; background: #1e1e1e; margin-bottom: 5px; }
        .text-line-key { height: 5px; border-radius: 3px; background: rgba(201,168,76,0.45); margin-bottom: 5px; }
        .lb-row { display: flex; align-items: center; gap: 6px; padding: 4px 0; border-bottom: 1px solid #1a1a1a; font-family: sans-serif; }
        .streak-day { width: 20px; height: 20px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 8px; font-weight: bold; font-family: sans-serif; }
        .word-row { display: flex; justify-content: space-between; align-items: baseline; padding: 4px 0; border-bottom: 1px solid #1a1a1a; font-family: sans-serif; }
        .feature-preview { background: #0A0A0A; border: 1px solid #1e1e1e; border-radius: 8px; padding: 12px; margin-top: 18px; }
        .pricing-toggle button, .faq-tabs button { transition: background 0.2s ease, color 0.2s ease; }
        .plan-card { transition: opacity 0.25s ease, border-color 0.25s ease; }
        @keyframes heroRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        .hero-anim { opacity: 0; animation: heroRise 0.8s ease forwards; }
        .hero-anim-1 { animation-delay: 0.1s; }
        .hero-anim-2 { animation-delay: 0.25s; }
        .hero-anim-3 { animation-delay: 0.45s; }
        .hero-anim-4 { animation-delay: 0.6s; }
        @keyframes swapIn { from { opacity: 0; transform: translateY(0.45em); } to { opacity: 1; transform: translateY(0); } }
        .swap-word { display: inline-block; animation: swapIn 0.6s ease both; }
        @keyframes spotIn { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spotFill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .spot-card { animation: spotIn 0.6s ease both; }
        .spot-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: #C9A84C; transform-origin: left; animation: spotFill 7s linear forwards; }
        @media (min-width: 861px) {
          .features-grid { grid-template-columns: repeat(3, 1fr) !important; }
        }
        @media (max-width: 860px) and (min-width: 641px) {
          .features-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .pricing-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .testimonials-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .section-pad { padding: 72px 28px !important; }
        }
        @media (max-width: 640px) {
          .nav-links { display: none !important; }
          .menu-btn { display: block !important; }
          .nav-inner { padding: 16px 20px !important; }
          .hero-section { padding: 64px 20px 48px !important; }
          .hero-h1 { font-size: 2.3rem !important; }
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
          .footer-links { justify-content: center !important; flex-wrap: wrap; }
          .section-pad { padding: 56px 20px !important; }
          .mobile-cta { display: flex !important; position: fixed; bottom: 0; left: 0; right: 0; z-index: 90; background: #0A0A0A; border-top: 1px solid #1e1e1e; padding: 12px 20px; justify-content: space-between; align-items: center; }
          .mobile-menu { display: block !important; }
        }
        @media (min-width: 641px) {
          .mobile-menu { display: none !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          .pricing-toggle button, .faq-tabs button, .plan-card { transition: none !important; }
          .hero-anim { opacity: 1 !important; animation: none !important; transform: none !important; }
          .swap-word { animation: none !important; }
          .spot-card { animation: none !important; }
          .spot-bar { display: none; }
        }
      `}</style>

      {/* NAV */}
      <nav
        className="nav-inner"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "18px 40px",
          borderBottom: "1px solid #1a1a1a",
          position: "sticky",
          top: 0,
          background: BLACK,
          zIndex: 100,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <img src="/logo.png" alt="Articles Daily+" style={{ height: "34px", width: "34px", objectFit: "contain" }} />
          <span style={{ color: GOLD, fontWeight: "bold", fontSize: "1.05rem", letterSpacing: "0.05em" }}>Articles Daily+</span>
        </div>

        <div className="nav-links" style={{ display: "flex", gap: "26px", alignItems: "center" }}>
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} style={{ color: CREAM, opacity: 0.7, textDecoration: "none", fontSize: "0.9rem" }}>
              {l.label}
            </a>
          ))}
          <a href={authHref} style={{ background: GOLD, color: BLACK, padding: "8px 20px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.9rem" }}>
            {authLabel}
          </a>
        </div>

        <button
          className="menu-btn"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          style={{ background: "transparent", border: `1px solid ${GOLD}66`, color: GOLD, padding: "8px 14px", borderRadius: "4px", fontSize: "0.85rem", fontFamily: "sans-serif", cursor: "pointer" }}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
      </nav>

      {menuOpen && (
        <div
          className="mobile-menu"
          style={{ position: "sticky", top: "70px", zIndex: 99, background: "#0d0d0d", borderBottom: `1px solid ${BORDER}`, padding: "8px 20px 16px" }}
        >
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              style={{ display: "block", color: CREAM, opacity: 0.85, textDecoration: "none", fontSize: "1rem", padding: "12px 0", borderBottom: "1px solid #1a1a1a" }}
            >
              {l.label}
            </a>
          ))}
          <a href={authHref} onClick={() => setMenuOpen(false)} style={{ display: "block", marginTop: "12px", background: GOLD, color: BLACK, padding: "12px", borderRadius: "4px", textAlign: "center", textDecoration: "none", fontWeight: "bold" }}>
            {authLabel}
          </a>
        </div>
      )}

      {/* HERO */}
      <section className="hero-section" style={{ maxWidth: "860px", margin: "0 auto", padding: "110px 40px 90px", textAlign: "center" }}>
        <div className="hero-anim hero-anim-1" style={{ display: "inline-block", background: "#1a1a1a", border: `1px solid ${GOLD}33`, color: GOLD, padding: "6px 16px", borderRadius: "20px", fontSize: "0.78rem", letterSpacing: "0.15em", marginBottom: "32px", fontFamily: "sans-serif" }}>
          CAT &middot; MBA &middot; VARC PREPARATION
        </div>
        <h1 className="hero-h1 hero-anim hero-anim-2" style={{ fontSize: "clamp(2.2rem, 6vw, 4.5rem)", lineHeight: 1.1, margin: "0 0 26px", fontWeight: "normal" }}>
          Most CAT aspirants read.
          <br />
          <em style={{ color: GOLD }}>
            Top scorers read{" "}
            <span key={swapIndex} className="swap-word">{SWAP_WORDS[swapIndex]}</span>.
          </em>
        </h1>
        <p className="hero-p hero-anim hero-anim-3" style={{ fontSize: "1.1rem", opacity: 0.75, maxWidth: "600px", margin: "0 auto 44px", lineHeight: 1.7 }}>
          Four CAT-level RC passages every day, with paragraph breakdowns, author tone, word meanings and a daily inference challenge.
          From <strong style={{ color: GOLD }}>₹1.1/day</strong> on the Full-Year Pack.
        </p>
        <div className="hero-buttons hero-anim hero-anim-4" style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap", marginBottom: "20px" }}>
          <a href="/articles" style={{ background: GOLD, color: BLACK, padding: "16px 36px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "1.05rem" }}>
            Read Today&apos;s Articles
          </a>
          <a href="#pricing" style={{ border: `1px solid ${GOLD}55`, color: GOLD, padding: "16px 32px", borderRadius: "4px", textDecoration: "none", fontSize: "1rem" }}>
            See Plans from ₹29
          </a>
        </div>
        <p style={{ fontSize: "0.82rem", opacity: 0.5, margin: "0 0 6px", fontFamily: "sans-serif" }}>
          One article free every day · Secure payment via Razorpay · Card, UPI &amp; Netbanking
        </p>
        <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" style={{ color: GOLD, opacity: 0.7, fontSize: "0.9rem", textDecoration: "none" }}>
          Join the free Telegram group &rarr;
        </a>

        <div className="stats-row" style={{ display: "flex", gap: "40px", justifyContent: "center", marginTop: "72px", flexWrap: "wrap" }}>
          {[
            ["4", "Articles Daily"],
            ["5", "VRS Tiers"],
            ["₹29", "Starting Price"],
            ["8", "Article Genres"],
          ].map(([num, label]) => (
            <div key={label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: "2rem", fontWeight: "bold", color: GOLD }}>{num}</div>
              <div style={{ fontSize: "0.78rem", opacity: 0.5, marginTop: "4px", letterSpacing: "0.1em" }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={{ ...sectionStyle, scrollMarginTop: "100px" }} className="section-pad">
        <SectionHead eyebrow="What You Get">
          Everything your VARC prep is <em style={{ color: GOLD }}>missing</em>
        </SectionHead>
        <div className="features-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
          <FeatureCard title="4 Daily Articles" text="Handpicked from the world's best publications, with CAT-difficulty passages every day.">
            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "14px" }}>
              {["Aeon Essays", "The Guardian", "NYT", "The Atlantic", "WSJ", "Scientific American", "Smithsonian", "JSTOR"].map((s) => (
                <span key={s} className="source-tag">{s}</span>
              ))}
            </div>
            <div className="feature-preview">
              {[
                { free: true, genre: "Politics", w1: "88%", w2: "65%" },
                { free: false, genre: "Science", w1: "75%", w2: "55%" },
                { free: false, genre: "Philosophy", w1: "82%", w2: "" },
              ].map((a, i) => (
                <div key={i} style={{ paddingBottom: "8px", marginBottom: "8px", borderBottom: i < 2 ? "1px solid #1a1a1a" : "none" }}>
                  <div style={{ display: "flex", gap: "6px", marginBottom: "5px" }}>
                    <span className={`pill ${a.free ? "pill-green" : "pill-gold"}`}>{a.free ? "FREE" : "PREMIUM"}</span>
                    <span className="pill pill-gray">{a.genre}</span>
                  </div>
                  <div className="text-line" style={{ width: a.w1 }} />
                  {a.w2 && <div className="text-line" style={{ width: a.w2 }} />}
                </div>
              ))}
            </div>
          </FeatureCard>

          <FeatureCard title="Paragraph Analysis" text="Every paragraph broken down to its main idea, so you learn to extract structure quickly.">
            <div className="feature-preview">
              {[
                { label: "Para 1", idea: "Author sets up the tension between memory and convenience.", pct: "85%" },
                { label: "Para 2", idea: "Neuroscience evidence challenges the optimism narrative.", pct: "65%" },
                { label: "Para 3", idea: "A counterpoint is introduced but quickly dismantled.", pct: "50%" },
              ].map((p) => (
                <div key={p.label} style={{ marginBottom: "10px" }}>
                  <span style={{ fontSize: "9px", color: GOLD, fontFamily: "sans-serif", fontWeight: "bold" }}>{p.label}</span>
                  <div style={{ fontSize: "9px", color: "#888", fontFamily: "sans-serif", lineHeight: 1.4, margin: "3px 0 5px" }}>{p.idea}</div>
                  <div style={{ height: "3px", borderRadius: "2px", background: "#1e1e1e" }}>
                    <div style={{ height: "3px", borderRadius: "2px", background: GOLD, width: p.pct }} />
                  </div>
                </div>
              ))}
            </div>
          </FeatureCard>

          <FeatureCard title="Author&apos;s Tone" text="Critical, satirical, wry, scientific. Learn to identify tone quickly, a skill that unlocks a whole question type in CAT VARC.">
            <div className="feature-preview">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(201,168,76,0.08)", border: "1px solid rgba(201,168,76,0.2)", borderRadius: "6px", padding: "8px 10px", marginBottom: "8px" }}>
                <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: GOLD, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: "10px", color: GOLD, fontFamily: "sans-serif", fontWeight: "bold", marginBottom: "3px" }}>Critical &middot; Satirical</div>
                  <div style={{ fontSize: "9px", color: "#888", fontFamily: "sans-serif", lineHeight: 1.4 }}>The author uses irony to undercut the optimism of techno-solutionists.</div>
                </div>
              </div>
              <div style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif", lineHeight: 1.5 }}>
                Key signals: &quot;apparently&quot;, &quot;we are told&quot;, rhetorical questions in para 3
              </div>
            </div>
          </FeatureCard>

          <FeatureCard title="Word Meanings" text="Difficult vocabulary decoded in context, so you build your vocabulary through reading.">
            <div className="feature-preview">
              {[
                ["Epistemic", "relating to knowledge"],
                ["Solipsistic", "only own mind is real"],
                ["Anachronistic", "belonging to another era"],
                ["Tendentious", "promoting a viewpoint"],
              ].map(([word, def]) => (
                <div key={word} className="word-row">
                  <span style={{ fontSize: "10px", fontWeight: "bold", color: GOLD }}>{word}</span>
                  <span style={{ fontSize: "9px", color: "#666", textAlign: "right", maxWidth: "110px", lineHeight: 1.3 }}>{def}</span>
                </div>
              ))}
            </div>
          </FeatureCard>

          <FeatureCard title="Reading Streak" text="A daily streak that keeps you consistent. Miss a day and the streak resets.">
            <div className="feature-preview">
              <div style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif", marginBottom: "8px" }}>This week</div>
              <div style={{ display: "flex", gap: "5px", marginBottom: "12px" }}>
                {[
                  { d: "M", done: true, today: false },
                  { d: "T", done: true, today: false },
                  { d: "W", done: true, today: false },
                  { d: "T", done: true, today: false },
                  { d: "F", done: true, today: false },
                  { d: "S", done: false, today: true },
                  { d: "S", done: false, today: false },
                ].map(({ d, done, today }, idx) => (
                  <div
                    key={idx}
                    className="streak-day"
                    style={{
                      background: done ? GOLD : today ? "rgba(201,168,76,0.1)" : "#1a1a1a",
                      color: done ? "#000" : today ? GOLD : "#333",
                      border: today ? `1px solid ${GOLD}` : "1px solid transparent",
                    }}
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                <span style={{ fontSize: "28px", fontWeight: "bold", color: GOLD }}>12</span>
                <span style={{ fontSize: "11px", color: "#666", fontFamily: "sans-serif" }}>day streak</span>
              </div>
            </div>
          </FeatureCard>

          <FeatureCard title="Live Leaderboard" text="Compare reading speed and inference accuracy with other CAT aspirants after every article.">
            <div className="feature-preview">
              <div className="lb-row" style={{ borderBottom: `1px solid ${BORDER}` }}>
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
                <div
                  key={row.rank}
                  className="lb-row"
                  style={{ background: row.you ? "rgba(201,168,76,0.07)" : "transparent", borderRadius: row.you ? "4px" : "0", padding: row.you ? "4px" : "4px 0" }}
                >
                  <span style={{ fontSize: "9px", color: row.you ? GOLD : "#555", width: "14px", fontWeight: row.you ? "bold" : "normal" }}>{row.rank}</span>
                  <span style={{ fontSize: "10px", color: row.you ? GOLD : "#aaa", flex: 1, fontWeight: row.you ? "bold" : "normal" }}>{row.name}</span>
                  <span style={{ fontSize: "9px", color: row.you ? GOLD : "#555" }}>{row.time}</span>
                  <span style={{ fontSize: "9px", width: "16px", textAlign: "center", color: row.correct ? "#5a9e5a" : "#9e5a5a" }}>{row.correct ? "ok" : "no"}</span>
                </div>
              ))}
            </div>
          </FeatureCard>

          <FeatureCard title="Scan Mode" text="Two or three key sentences in every paragraph are highlighted, so you grasp the structure in under a minute.">
            <div className="feature-preview">
              <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.3)", borderRadius: "99px", padding: "2px 10px", marginBottom: "10px" }}>
                <span style={{ fontSize: "9px", color: GOLD, fontFamily: "sans-serif", fontWeight: "bold" }}>SCAN ON</span>
              </div>
              <div style={{ marginBottom: "8px" }}>
                <div className="text-line" style={{ width: "100%" }} />
                <div className="text-line-key" style={{ width: "95%" }} />
                <div className="text-line" style={{ width: "80%" }} />
                <div className="text-line" style={{ width: "88%" }} />
                <div className="text-line-key" style={{ width: "72%" }} />
              </div>
              <div style={{ marginBottom: "8px" }}>
                <div className="text-line" style={{ width: "92%" }} />
                <div className="text-line-key" style={{ width: "100%" }} />
                <div className="text-line" style={{ width: "60%" }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", paddingTop: "8px", borderTop: "1px solid #1a1a1a" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <div style={{ width: "10px", height: "4px", borderRadius: "2px", background: "rgba(201,168,76,0.45)" }} />
                  <span style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif" }}>Key sentence</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <div style={{ width: "10px", height: "4px", borderRadius: "2px", background: "#1e1e1e" }} />
                  <span style={{ fontSize: "9px", color: "#555", fontFamily: "sans-serif" }}>Supporting text</span>
                </div>
              </div>
            </div>
          </FeatureCard>
        </div>
      </section>

      {/* FREE VS PREMIUM */}
      <section style={sectionStyle} className="section-pad">
        <SectionHead eyebrow="Free vs Premium">
          See the <em style={{ color: GOLD }}>difference</em>
        </SectionHead>
        <div className="compare-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          <div style={cardStyle}>
            <div style={{ color: "#888", fontSize: "0.78rem", letterSpacing: "0.15em", marginBottom: "20px", fontFamily: "sans-serif" }}>FREE ACCESS</div>
            <p style={{ lineHeight: 1.7, opacity: 0.65, fontSize: "0.95rem", marginBottom: "24px" }}>
              Memory, it appears, is a fragile faculty, susceptible to the erosions of convenience...
            </p>
            <div style={{ background: BLACK, border: "1px dashed #333", borderRadius: "6px", padding: "16px", color: "#666", fontSize: "0.85rem", fontFamily: "sans-serif" }}>
              Analysis locked &mdash; subscribe to unlock
            </div>
          </div>
          <div style={{ ...cardStyle, border: `1px solid ${GOLD}44` }}>
            <div style={{ color: GOLD, fontSize: "0.78rem", letterSpacing: "0.15em", marginBottom: "20px", fontFamily: "sans-serif" }}>PREMIUM ACCESS</div>
            <p style={{ lineHeight: 1.7, opacity: 0.8, fontSize: "0.95rem", marginBottom: "24px" }}>
              Memory, it appears, is a fragile faculty, susceptible to the erosions of convenience...
            </p>
            <div style={{ background: `${GOLD}11`, border: `1px solid ${GOLD}33`, borderRadius: "6px", padding: "16px", marginBottom: "14px" }}>
              <div style={{ color: GOLD, fontSize: "0.75rem", marginBottom: "6px", fontFamily: "sans-serif" }}>PARAGRAPH MAIN IDEA</div>
              <div style={{ fontSize: "0.9rem", opacity: 0.85 }}>The Washington Post seems to have forgotten its strong stance on a major issue.</div>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <span style={{ background: `${GOLD}22`, color: GOLD, padding: "4px 12px", borderRadius: "20px", fontSize: "0.8rem" }}>Tone: Critical</span>
              <span style={{ background: `${GOLD}22`, color: GOLD, padding: "4px 12px", borderRadius: "20px", fontSize: "0.8rem" }}>Genre: Politics</span>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" style={{ ...sectionStyle, scrollMarginTop: "100px" }} className="section-pad">
        <SectionHead eyebrow="Plans">
          Your CAT rank is built <em style={{ color: GOLD }}>one article at a time</em>
        </SectionHead>

        {/* View toggle */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", marginBottom: "36px" }}>
          <div className="pricing-toggle" role="group" aria-label="Compare plans" style={{ display: "inline-flex", background: CARD, border: `1px solid ${BORDER}`, borderRadius: "999px", padding: "4px" }}>
            {(
              [
                { key: "daily", label: "Daily practice" },
                { key: "archive", label: "Full archive" },
              ] as { key: PricingView; label: string }[]
            ).map((opt) => {
              const active = pricingView === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPricingView(opt.key)}
                  aria-pressed={active}
                  style={{
                    background: active ? GOLD : "transparent",
                    color: active ? BLACK : CREAM,
                    border: "none",
                    borderRadius: "999px",
                    padding: "10px 22px",
                    fontSize: "0.9rem",
                    fontFamily: "sans-serif",
                    fontWeight: active ? 700 : 400,
                    cursor: "pointer",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p style={{ margin: 0, opacity: 0.6, fontSize: "0.88rem", textAlign: "center", fontFamily: "sans-serif", lineHeight: 1.6, maxWidth: "520px" }}>
            {pricingView === "daily"
              ? "Every plan includes the four daily articles, Deep Dive analysis and the Mock score tracker."
              : "2 Months and Full-Year add the Past Articles Archive and Genre Filter, so you can practise by genre across past passages."}
          </p>
        </div>

        <div className="pricing-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "20px", alignItems: "stretch" }}>
          {PLANS.map((plan) => {
            const highlighted = plan.badge === "Most Popular";
            const showArchive = pricingView === "archive";
            const dimmed = showArchive && !plan.archive;
            const perDay = (plan.price / plan.days).toFixed(1);
            return (
              <div
                key={plan.name}
                className="plan-card"
                style={{
                  background: highlighted ? CARD : "#0d0d0d",
                  border: highlighted ? `1px solid ${GOLD}` : `1px solid ${BORDER}`,
                  borderRadius: "10px",
                  padding: "32px 26px 28px",
                  position: "relative",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  opacity: dimmed ? 0.5 : 1,
                  borderColor: showArchive && plan.archive ? GOLD : undefined,
                }}
              >
                {plan.badge && (
                  <div style={{ position: "absolute", top: "-12px", left: "50%", transform: "translateX(-50%)", background: GOLD, color: BLACK, padding: "4px 14px", borderRadius: "20px", fontSize: "0.72rem", fontWeight: "bold", whiteSpace: "nowrap", fontFamily: "sans-serif" }}>
                    {plan.badge}
                  </div>
                )}
                <div style={{ fontSize: "1rem", marginBottom: "10px", opacity: 0.75 }}>{plan.name}</div>
                <div style={{ fontSize: "2.6rem", fontWeight: "bold", color: GOLD, lineHeight: 1 }}>₹{plan.price}</div>
                <div style={{ opacity: 0.5, fontSize: "0.85rem", margin: "8px 0 4px", fontFamily: "sans-serif" }}>{plan.days} days</div>
                <div style={{ opacity: 0.6, fontSize: "0.8rem", marginBottom: plan.note ? "6px" : "24px", fontFamily: "sans-serif" }}>
                  ₹{perDay} per day
                </div>
                {plan.note && <div style={{ opacity: 0.45, fontSize: "0.75rem", marginBottom: "24px", fontFamily: "sans-serif" }}>{plan.note}</div>}

                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 28px", textAlign: "left", flex: 1 }}>
                  {PLAN_FEATURES.map((f) => (
                    <li key={f} style={{ padding: "5px 0", fontSize: "0.88rem", opacity: 0.8, display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ color: GOLD }}>+</span> {f}
                    </li>
                  ))}
                  {plan.archive && (
                    <>
                      <li style={{ padding: "7px 10px", marginTop: "10px", fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "8px", background: showArchive ? `${GOLD}26` : `${GOLD}14`, border: `1px solid ${GOLD}${showArchive ? "80" : "40"}`, borderRadius: "6px" }}>
                        <span style={{ color: GOLD }}>&#9733;</span>
                        <span style={{ color: GOLD, fontWeight: 600 }}>Past Articles Archive</span>
                      </li>
                      <li style={{ padding: "7px 10px", marginTop: "8px", fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "8px", background: showArchive ? `${GOLD}26` : `${GOLD}14`, border: `1px solid ${GOLD}${showArchive ? "80" : "40"}`, borderRadius: "6px" }}>
                        <span style={{ color: GOLD }}>&#9733;</span>
                        <span style={{ color: GOLD, fontWeight: 600 }}>Genre Filter</span>
                      </li>
                    </>
                  )}
                </ul>

                <a
                  href="/subscribe"
                  style={{
                    display: "block",
                    background: highlighted ? GOLD : "transparent",
                    color: highlighted ? BLACK : GOLD,
                    border: `1px solid ${GOLD}`,
                    padding: "13px",
                    borderRadius: "4px",
                    textDecoration: "none",
                    fontWeight: "bold",
                    fontSize: "0.95rem",
                  }}
                >
                  Subscribe Now
                </a>
              </div>
            );
          })}
        </div>
        <p style={{ textAlign: "center", marginTop: "28px", opacity: 0.5, fontSize: "0.85rem", padding: "0 20px", fontFamily: "sans-serif" }}>
          Secure payment via Razorpay &middot; Card, UPI &amp; Netbanking accepted &middot; Instant access after payment
        </p>
      </section>

      {/* TESTIMONIALS */}
      <section
        ref={testimonialsRef}
        id="testimonials"
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        style={{ ...sectionStyle, maxWidth: "1000px", scrollMarginTop: "100px" }}
        className="section-pad"
      >
        <SectionHead eyebrow="What Aspirants Say">
          Words from the <em style={{ color: GOLD }}>community</em>
        </SectionHead>
        <div style={{ ...cardStyle, padding: "clamp(28px, 5vw, 52px)", minHeight: "240px" }}>
          <div key={activeReview} className="spot-card">
            <p style={{ lineHeight: 1.8, opacity: 0.85, fontSize: "clamp(1rem, 2.2vw, 1.2rem)", margin: "0 0 28px" }}>
              &quot;{TESTIMONIALS[activeReview].text}&quot;
            </p>
            <div style={{ fontWeight: "bold", fontSize: "1rem" }}>{TESTIMONIALS[activeReview].name}</div>
            <div style={{ color: GOLD, fontSize: "0.85rem", marginTop: "4px" }}>{TESTIMONIALS[activeReview].tag}</div>
          </div>
        </div>
        <div role="tablist" aria-label="Reviews" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "24px" }}>
          {TESTIMONIALS.map((t, i) => {
            const active = i === activeReview;
            return (
              <button
                key={t.name}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveReview(i)}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  background: active ? `${GOLD}14` : "transparent",
                  border: `1px solid ${active ? GOLD : BORDER}`,
                  color: active ? GOLD : CREAM,
                  padding: "10px 18px 12px",
                  borderRadius: "999px",
                  cursor: "pointer",
                  fontFamily: "sans-serif",
                  fontSize: "0.85rem",
                }}
              >
                {t.name}
                {active && (
                  <span
                    key={`bar-${activeReview}`}
                    className="spot-bar"
                    style={{ animationPlayState: paused ? "paused" : "running" }}
                    onAnimationEnd={() => setActiveReview((v) => (v + 1) % TESTIMONIALS.length)}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* TOP READERS */}
      {topReaders.length > 0 && (
        <section style={{ maxWidth: "600px", margin: "0 auto", padding: "0 40px 96px" }} className="section-pad">
          <SectionHead eyebrow="VARC Readiness Score" sub="Real aspirants. Real progress. Updated live.">
            Top <em style={{ color: GOLD }}>Readers</em>
          </SectionHead>
          <div style={{ background: CARD, border: `1px solid ${GOLD}33`, borderRadius: "10px", overflow: "hidden" }}>
            {topReaders.map((reader, i) => {
              const tier = getVRSTier(reader.vrs);
              const medalColors = ["#FFD700", "#C0C0C0", "#CD7F32"];
              return (
                <div
                  key={reader.rank}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                    padding: "18px 24px",
                    borderBottom: i < topReaders.length - 1 ? "1px solid #1a1a1a" : "none",
                    background: i === 0 ? `${GOLD}0d` : "transparent",
                  }}
                >
                  <div style={{ fontSize: "1.1rem", fontWeight: 700, color: medalColors[i], minWidth: "28px", fontFamily: "sans-serif" }}>#{reader.rank}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "0.95rem", fontWeight: 600, color: CREAM, fontFamily: "sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {reader.name}
                      </span>
                      {reader.subscribed && (
                        <span style={{ color: tier.color, fontSize: "0.85rem", flexShrink: 0 }} title={tier.label}>{tier.icon}</span>
                      )}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#555", fontFamily: "sans-serif", marginTop: "2px" }}>VARC Readiness Score</div>
                  </div>
                  {reader.subscribed && reader.vrs > 0 && (
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontSize: "0.72rem", color: tier.color, fontFamily: "sans-serif", fontWeight: 600, letterSpacing: "0.05em" }}>{tier.label}</div>
                      <div style={{ fontSize: "1rem", fontWeight: 700, color: GOLD, fontFamily: "sans-serif" }}>{reader.vrs}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{ textAlign: "center", marginTop: "20px" }}>
            <a href="/login" style={{ display: "inline-block", border: `1px solid ${GOLD}55`, color: GOLD, padding: "10px 28px", borderRadius: "4px", textDecoration: "none", fontSize: "0.85rem", fontFamily: "sans-serif" }}>
              Build your VRS &rarr;
            </a>
          </div>
        </section>
      )}

      {/* VRS EXPLAINER (collapsed by default) */}
      <section style={{ maxWidth: "640px", margin: "0 auto", padding: "0 40px 96px" }} className="section-pad">
        <details style={{ ...cardStyle, padding: "20px 24px" }}>
          <summary style={{ cursor: "pointer", color: CREAM, fontSize: "1rem", listStyle: "none" }}>
            How is your VARC Readiness Score (VRS) calculated? <span style={{ color: GOLD }}>+</span>
          </summary>
          <div style={{ marginTop: "20px" }}>
            <p style={{ color: "#888", fontSize: "0.8rem", fontFamily: "sans-serif", lineHeight: 1.7, marginBottom: "16px", textAlign: "center" }}>
              VRS = <span style={{ color: GOLD, fontWeight: 600 }}>Accuracy Points</span> + <span style={{ color: GOLD, fontWeight: 600 }}>Volume Points</span> + <span style={{ color: GOLD, fontWeight: 600 }}>Speed Bonus</span> (capped at 100)
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
              {[
                { label: "Correct Inference", value: "60 pts × Difficulty Multiplier" },
                { label: "Wrong Inference", value: "0 pts" },
                { label: "Every Article Read", value: "+8 Volume pts" },
                { label: "Read Faster Than Estimated", value: "+5 Speed pts (max 100)" },
              ].map((r) => (
                <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: BLACK, borderRadius: "4px", gap: "12px" }}>
                  <span style={{ fontSize: "0.78rem", color: "#888", fontFamily: "sans-serif" }}>{r.label}</span>
                  <span style={{ fontSize: "0.78rem", color: GOLD, fontWeight: 600, fontFamily: "sans-serif", textAlign: "right" }}>{r.value}</span>
                </div>
              ))}
            </div>
            <div style={{ color: GOLD, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", marginBottom: "10px", fontFamily: "sans-serif" }}>DIFFICULTY MULTIPLIER</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "20px" }}>
              {[
                { d: "Easy", m: "×0.8", c: "#5a9e5a" },
                { d: "Moderate", m: "×1.0", c: GOLD },
                { d: "Difficult", m: "×1.25", c: "#d4884a" },
                { d: "Very Difficult", m: "×1.5", c: "#c04a4a" },
              ].map((r) => (
                <div key={r.d} style={{ display: "flex", justifyContent: "space-between", padding: "7px 12px", background: BLACK, borderRadius: "4px" }}>
                  <span style={{ fontSize: "0.75rem", color: "#888", fontFamily: "sans-serif" }}>{r.d}</span>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: r.c, fontFamily: "sans-serif" }}>{r.m}</span>
                </div>
              ))}
            </div>
            <div style={{ color: GOLD, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", marginBottom: "10px", fontFamily: "sans-serif" }}>BADGE TIERS</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {[
                { icon: "♛", label: "MAESTRO", range: "1200+", color: "#FFD700" },
                { icon: "✦", label: "SCHOLAR", range: "900–1199", color: GOLD },
                { icon: "◈", label: "ANALYST", range: "600–899", color: "#A8C4D0" },
                { icon: "◆", label: "THINKER", range: "300–599", color: "#CD7F32" },
                { icon: "○", label: "READER", range: "0–299", color: "#888888" },
              ].map((t) => (
                <div key={t.label} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 12px", background: BLACK, borderRadius: "4px" }}>
                  <span style={{ color: t.color, fontSize: "1rem", width: "18px", textAlign: "center" }}>{t.icon}</span>
                  <span style={{ color: t.color, fontWeight: 700, fontSize: "0.75rem", fontFamily: "sans-serif", width: "72px" }}>{t.label}</span>
                  <span style={{ color: "#666", fontSize: "0.72rem", fontFamily: "sans-serif" }}>{t.range}</span>
                </div>
              ))}
            </div>
            <p style={{ color: "#666", fontSize: "0.72rem", fontFamily: "sans-serif", margin: "16px 0 0", lineHeight: 1.6, textAlign: "center" }}>
              VRS only counts attempts after 11 June 2026. Score never decreases; every article moves you forward.
            </p>
          </div>
        </details>
        <div style={{ textAlign: "center", marginTop: "24px" }}>
          <a href="/articles" style={{ display: "inline-block", background: GOLD, color: BLACK, padding: "11px 28px", borderRadius: "4px", textDecoration: "none", fontWeight: 700, fontSize: "0.88rem", fontFamily: "sans-serif" }}>
            Start Building Your VRS &rarr;
          </a>
        </div>
      </section>

      {/* COMMUNITY */}
      <section style={{ maxWidth: "700px", margin: "0 auto", padding: "0 40px 96px", textAlign: "center" }} className="section-pad">
        <SectionHead eyebrow="Join the Community" sub="The free Telegram group has daily articles for everyone. Articles Daily+ is the premium layer on top.">
          Find us <em style={{ color: GOLD }}>everywhere</em>
        </SectionHead>
        <div className="community-buttons" style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap", marginTop: "-24px" }}>
          <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" style={{ background: CARD, border: "1px solid #222", color: CREAM, padding: "16px 28px", borderRadius: "8px", textDecoration: "none", flex: "1", maxWidth: "240px" }}>
            <div style={{ fontWeight: "bold" }}>Telegram Group</div>
            <div style={{ opacity: 0.5, fontSize: "0.8rem" }}>Articles Daily &mdash; Free</div>
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" style={{ background: CARD, border: "1px solid #222", color: CREAM, padding: "16px 28px", borderRadius: "8px", textDecoration: "none", flex: "1", maxWidth: "240px" }}>
            <div style={{ fontWeight: "bold" }}>Instagram</div>
            <div style={{ opacity: 0.5, fontSize: "0.8rem" }}>@articlesdaily_cat</div>
          </a>
        </div>
      </section>

      {/* FAQ — tabbed */}
      <section id="faq" style={{ maxWidth: "760px", margin: "0 auto", padding: "0 40px 96px", scrollMarginTop: "100px" }} className="section-pad">
        <SectionHead eyebrow="FAQ">
          Common <em style={{ color: GOLD }}>questions</em>
        </SectionHead>
        <div className="faq-tabs" role="group" aria-label="FAQ topics" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "8px", marginBottom: "28px" }}>
          {FAQ_TABS.map((tab, i) => {
            const active = faqTab === i;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setFaqTab(i)}
                aria-pressed={active}
                style={{
                  background: active ? GOLD : "transparent",
                  color: active ? BLACK : CREAM,
                  border: `1px solid ${active ? GOLD : BORDER}`,
                  borderRadius: "999px",
                  padding: "8px 18px",
                  fontSize: "0.85rem",
                  fontFamily: "sans-serif",
                  fontWeight: active ? 700 : 400,
                  cursor: "pointer",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {FAQ_TABS[faqTab].items.map((item) => (
            <details key={item.q} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: "8px", padding: "18px 22px" }}>
              <summary style={{ cursor: "pointer", color: CREAM, fontSize: "1rem", listStyle: "none" }}>{item.q}</summary>
              <p style={{ opacity: 0.7, lineHeight: 1.7, fontSize: "0.92rem", marginTop: "12px", marginBottom: 0 }}>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FEEDBACK — Tally form */}
      <section id="feedback" style={{ maxWidth: "700px", margin: "0 auto", padding: "0 40px 96px", textAlign: "center", scrollMarginTop: "100px" }} className="section-pad">
        <SectionHead eyebrow="Feedback" sub="Tell us what would make Articles Daily+ better. It takes about a minute.">
          Help us <em style={{ color: GOLD }}>improve</em>
        </SectionHead>
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: "10px", overflow: "hidden" }}>
          <iframe
            src="https://tally.so/embed/M1O2DX?transparentBackground=1&hideTitle=1"
            loading="lazy"
            width="100%"
            height="1000"
            frameBorder={0}
            title="Articles Daily+ feedback form"
            style={{ border: 0, display: "block" }}
          />
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer-inner" style={{ borderTop: "1px solid #1a1a1a", padding: "28px 40px 110px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <img src="/logo.png" alt="Articles Daily+" style={{ height: "24px", width: "24px", objectFit: "contain" }} />
          <span style={{ color: GOLD, fontWeight: "bold" }}>Articles Daily+</span>
        </div>
        <span style={{ opacity: 0.4, fontSize: "0.85rem" }}>&copy; 2026 Articles Daily. Built for CAT aspirants.</span>
        <div className="footer-links" style={{ display: "flex", gap: "20px" }}>
          {[
            { label: "FAQ", href: "#faq" },
            { label: "Feedback", href: "#feedback" },
            { label: "Telegram", href: TELEGRAM_URL },
            { label: "Instagram", href: INSTAGRAM_URL },
            { label: "Contact", href: "https://t.me/astiflingsoul" },
          ].map((l) => {
            const isAnchor = l.href.startsWith("#");
            return (
              <a
                key={l.label}
                href={l.href}
                target={isAnchor ? undefined : "_blank"}
                rel={isAnchor ? undefined : "noreferrer"}
                style={{ color: CREAM, opacity: 0.5, textDecoration: "none", fontSize: "0.85rem" }}
              >
                {l.label}
              </a>
            );
          })}
        </div>
      </footer>

      {/* MOBILE STICKY CTA (guests only) */}
      {!loggedIn && (
        <div className="mobile-cta">
          <span style={{ fontSize: "0.85rem", opacity: 0.8, fontFamily: "sans-serif" }}>Plans from ₹29</span>
          <a href="#pricing" style={{ background: GOLD, color: BLACK, padding: "10px 18px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.9rem" }}>
            See plans
          </a>
        </div>
      )}
    </main>
  );
}