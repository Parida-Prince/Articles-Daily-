"use client";
import { useState, useEffect } from "react";

export default function Home() {
  const [scrolled, setScrolled] = useState(false);
  const [activeCard, setActiveCard] = useState<number | null>(1);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const plans = [
    {
      id: 0,
      label: "Weekly",
      price: "₹29",
      duration: "7 days",
      badge: null,
      features: ["4 articles daily", "Paragraph analysis", "Author's tone", "Word meanings", "Passage conclusion"],
    },
    {
      id: 1,
      label: "Monthly",
      price: "₹99",
      duration: "30 days",
      badge: "Most Popular",
      features: ["4 articles daily", "Paragraph analysis", "Author's tone", "Word meanings", "Passage conclusion", "Reading streak tracker", "Genre performance insights"],
    },
    {
      id: 2,
      label: "2 Months",
      price: "₹149",
      duration: "60 days",
      badge: "Best Value",
      features: ["4 articles daily", "Paragraph analysis", "Author's tone", "Word meanings", "Passage conclusion", "Reading streak tracker", "Genre performance insights", "Leaderboard access"],
    },
  ];

  const testimonials = [
    {
      text: "This daily article changed everything for me. What started as a simple habit became the backbone of my VARC prep. It pushed me out of my comfort zone, made me fall in love with reading again, and trained me to think like the CAT wants you to. I owe my 99 percentile in VARC to this one habit.",
      name: "CAT Aspirant",
      tag: "99 %ile VARC",
    },
    {
      text: "I just wanted to say thanks for sharing such great articles on daily basis. I really appreciate the effort you put into making them so clear and the summary of every para is always useful. It's obvious you care about quality, and it really reflects in the articles.",
      name: "Articles Daily+ Subscriber",
      tag: "Active Subscriber",
    },
    {
      text: "This is working now — these articles seem quiet easy as compared to when I started. Thanks @astiflingsoul for the initiative. A stoic one indeed!",
      name: "Shiv",
      tag: "Community Member",
    },
  ];

  const genres = ["Politics", "Science", "Business", "Philosophy", "Environment", "Culture", "Technology"];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=DM+Sans:wght@300;400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --gold: #C9A84C;
          --gold-light: #E8C97A;
          --gold-dim: #8B6914;
          --black: #0A0A0A;
          --black-2: #111111;
          --black-3: #181818;
          --black-4: #222222;
          --white: #F5F0E8;
          --white-dim: #A89880;
          --serif: 'Cormorant Garamond', Georgia, serif;
          --sans: 'DM Sans', sans-serif;
        }

        html { scroll-behavior: smooth; }

        body {
          background: var(--black);
          color: var(--white);
          font-family: var(--sans);
          font-weight: 300;
          line-height: 1.7;
          overflow-x: hidden;
        }

        /* NAV */
        nav {
          position: fixed; top: 0; left: 0; right: 0; z-index: 100;
          padding: 20px 48px;
          display: flex; align-items: center; justify-content: space-between;
          transition: all 0.4s ease;
          border-bottom: 1px solid transparent;
        }
        nav.scrolled {
          background: rgba(10,10,10,0.92);
          backdrop-filter: blur(12px);
          border-bottom-color: rgba(201,168,76,0.15);
          padding: 14px 48px;
        }
        .nav-logo {
          font-family: var(--serif);
          font-size: 1.15rem;
          font-weight: 600;
          letter-spacing: 0.12em;
          color: var(--gold);
          text-transform: uppercase;
        }
        .nav-links { display: flex; gap: 32px; align-items: center; }
        .nav-links a {
          color: var(--white-dim);
          text-decoration: none;
          font-size: 0.8rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          transition: color 0.2s;
        }
        .nav-links a:hover { color: var(--gold); }
        .nav-cta {
          background: var(--gold);
          color: var(--black) !important;
          padding: 8px 20px;
          font-weight: 500 !important;
          border-radius: 2px;
        }
        .nav-cta:hover { background: var(--gold-light) !important; color: var(--black) !important; }

        /* HERO */
        .hero {
          min-height: 100vh;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          text-align: center;
          padding: 120px 24px 80px;
          position: relative;
          overflow: hidden;
        }
        .hero::before {
          content: '';
          position: absolute; inset: 0;
          background: radial-gradient(ellipse 80% 60% at 50% 40%, rgba(201,168,76,0.07) 0%, transparent 70%);
          pointer-events: none;
        }
        .hero-grain {
          position: absolute; inset: 0; opacity: 0.025;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          pointer-events: none;
        }
        .hero-eyebrow {
          font-size: 0.72rem;
          letter-spacing: 0.25em;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 24px;
          opacity: 0;
          animation: fadeUp 0.8s 0.1s forwards;
        }
        .hero-title {
          font-family: var(--serif);
          font-size: clamp(3rem, 8vw, 7rem);
          font-weight: 700;
          line-height: 1.05;
          letter-spacing: -0.01em;
          color: var(--white);
          max-width: 900px;
          opacity: 0;
          animation: fadeUp 0.9s 0.25s forwards;
        }
        .hero-title em {
          font-style: italic;
          color: var(--gold);
        }
        .hero-sub {
          margin-top: 28px;
          font-size: 1rem;
          color: var(--white-dim);
          max-width: 480px;
          line-height: 1.8;
          opacity: 0;
          animation: fadeUp 0.9s 0.4s forwards;
        }
        .hero-actions {
          margin-top: 48px;
          display: flex; gap: 16px; flex-wrap: wrap; justify-content: center;
          opacity: 0;
          animation: fadeUp 0.9s 0.55s forwards;
        }
        .btn-primary {
          background: var(--gold);
          color: var(--black);
          padding: 14px 36px;
          font-family: var(--sans);
          font-size: 0.82rem;
          font-weight: 500;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          border: none; cursor: pointer;
          text-decoration: none;
          display: inline-block;
          border-radius: 2px;
          transition: all 0.25s;
        }
        .btn-primary:hover { background: var(--gold-light); transform: translateY(-1px); }
        .btn-outline {
          background: transparent;
          color: var(--white-dim);
          padding: 14px 36px;
          font-family: var(--sans);
          font-size: 0.82rem;
          font-weight: 400;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          border: 1px solid rgba(201,168,76,0.3);
          cursor: pointer;
          text-decoration: none;
          display: inline-flex; align-items: center; gap: 8px;
          border-radius: 2px;
          transition: all 0.25s;
        }
        .btn-outline:hover { border-color: var(--gold); color: var(--gold); }
        .hero-stats {
          margin-top: 80px;
          display: flex; gap: 64px; justify-content: center;
          border-top: 1px solid rgba(201,168,76,0.12);
          padding-top: 48px;
          opacity: 0;
          animation: fadeUp 0.9s 0.7s forwards;
        }
        .stat { text-align: center; }
        .stat-num {
          font-family: var(--serif);
          font-size: 2.4rem;
          font-weight: 600;
          color: var(--gold);
          line-height: 1;
        }
        .stat-label {
          font-size: 0.72rem;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: var(--white-dim);
          margin-top: 6px;
        }

        /* SECTIONS */
        section { padding: 100px 24px; }
        .section-inner { max-width: 1100px; margin: 0 auto; }
        .section-label {
          font-size: 0.7rem;
          letter-spacing: 0.25em;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 16px;
        }
        .section-title {
          font-family: var(--serif);
          font-size: clamp(2rem, 4vw, 3.2rem);
          font-weight: 600;
          line-height: 1.15;
          color: var(--white);
          max-width: 600px;
        }
        .section-title em { font-style: italic; color: var(--gold); }

        /* WHAT YOU GET */
        .features-grid {
          margin-top: 64px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 2px;
        }
        .feature-card {
          background: var(--black-3);
          padding: 40px 36px;
          border: 1px solid rgba(201,168,76,0.08);
          transition: border-color 0.3s, background 0.3s;
        }
        .feature-card:hover {
          border-color: rgba(201,168,76,0.3);
          background: var(--black-4);
        }
        .feature-icon {
          font-size: 1.6rem;
          margin-bottom: 20px;
        }
        .feature-title {
          font-family: var(--serif);
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--white);
          margin-bottom: 10px;
        }
        .feature-desc {
          font-size: 0.85rem;
          color: var(--white-dim);
          line-height: 1.8;
        }

        /* ARTICLE PREVIEW */
        .preview-section { background: var(--black-2); }
        .compare-grid {
          margin-top: 56px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2px;
        }
        @media(max-width:700px){ .compare-grid { grid-template-columns: 1fr; } }
        .compare-card {
          background: var(--black-3);
          border: 1px solid rgba(201,168,76,0.08);
          padding: 36px;
        }
        .compare-card.premium { border-color: rgba(201,168,76,0.3); }
        .compare-badge {
          display: inline-block;
          font-size: 0.65rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          padding: 4px 12px;
          margin-bottom: 20px;
          border-radius: 2px;
        }
        .compare-badge.free { background: rgba(255,255,255,0.06); color: var(--white-dim); }
        .compare-badge.paid { background: rgba(201,168,76,0.15); color: var(--gold); }
        .article-text {
          font-size: 0.88rem;
          color: var(--white-dim);
          line-height: 1.9;
          margin-bottom: 20px;
        }
        .blur-block {
          filter: blur(5px);
          user-select: none;
          pointer-events: none;
          color: var(--white-dim);
          font-size: 0.88rem;
          line-height: 1.9;
          margin-bottom: 20px;
        }
        .unlock-badge {
          display: flex; align-items: center; gap: 8px;
          color: var(--gold);
          font-size: 0.78rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-top: 12px;
        }
        .analysis-block {
          margin-top: 20px;
          padding: 16px 20px;
          background: rgba(201,168,76,0.05);
          border-left: 2px solid var(--gold);
        }
        .analysis-label {
          font-size: 0.65rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 6px;
        }
        .analysis-text {
          font-size: 0.84rem;
          color: var(--white);
          line-height: 1.7;
        }
        .tone-badge {
          display: inline-block;
          border: 1px solid var(--gold-dim);
          color: var(--gold-light);
          font-size: 0.7rem;
          letter-spacing: 0.15em;
          padding: 3px 10px;
          border-radius: 2px;
          margin-top: 12px;
        }

        /* GENRES */
        .genres-section { background: var(--black); }
        .genre-pills {
          margin-top: 48px;
          display: flex; flex-wrap: wrap; gap: 12px;
        }
        .genre-pill {
          border: 1px solid rgba(201,168,76,0.2);
          color: var(--white-dim);
          padding: 8px 20px;
          font-size: 0.78rem;
          letter-spacing: 0.1em;
          border-radius: 2px;
          cursor: default;
          transition: all 0.2s;
        }
        .genre-pill:hover { border-color: var(--gold); color: var(--gold); }
        .genres-insight {
          margin-top: 48px;
          padding: 32px 36px;
          background: var(--black-3);
          border: 1px solid rgba(201,168,76,0.15);
          max-width: 560px;
        }
        .genres-insight p {
          font-family: var(--serif);
          font-size: 1.1rem;
          font-style: italic;
          color: var(--white-dim);
          line-height: 1.8;
        }
        .genres-insight strong { color: var(--gold); font-style: normal; }

        /* PRICING */
        .pricing-section { background: var(--black-2); }
        .pricing-grid {
          margin-top: 64px;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 2px;
          align-items: start;
        }
        @media(max-width:800px){ .pricing-grid { grid-template-columns: 1fr; } }
        .pricing-card {
          background: var(--black-3);
          border: 1px solid rgba(201,168,76,0.08);
          padding: 40px 32px;
          position: relative;
          cursor: pointer;
          transition: all 0.3s;
        }
        .pricing-card.active {
          background: var(--black-4);
          border-color: var(--gold);
          transform: translateY(-4px);
        }
        .pricing-card-badge {
          position: absolute; top: -1px; left: 50%; transform: translateX(-50%);
          background: var(--gold);
          color: var(--black);
          font-size: 0.62rem;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          padding: 4px 14px;
          font-weight: 500;
        }
        .plan-label {
          font-size: 0.7rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--white-dim);
          margin-bottom: 16px;
        }
        .plan-price {
          font-family: var(--serif);
          font-size: 3rem;
          font-weight: 700;
          color: var(--white);
          line-height: 1;
        }
        .plan-duration {
          font-size: 0.78rem;
          color: var(--white-dim);
          margin-top: 4px;
          margin-bottom: 28px;
        }
        .plan-features {
          list-style: none;
          margin-bottom: 32px;
        }
        .plan-features li {
          font-size: 0.82rem;
          color: var(--white-dim);
          padding: 6px 0;
          display: flex; align-items: flex-start; gap: 10px;
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }
        .plan-features li::before {
          content: '—';
          color: var(--gold);
          flex-shrink: 0;
          font-size: 0.7rem;
          margin-top: 3px;
        }
        .plan-btn {
          width: 100%;
          padding: 14px;
          background: transparent;
          border: 1px solid rgba(201,168,76,0.35);
          color: var(--gold);
          font-family: var(--sans);
          font-size: 0.78rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.25s;
          border-radius: 2px;
        }
        .plan-btn:hover, .pricing-card.active .plan-btn {
          background: var(--gold);
          color: var(--black);
          border-color: var(--gold);
        }
        .free-note {
          margin-top: 40px;
          text-align: center;
          font-size: 0.8rem;
          color: var(--white-dim);
        }
        .free-note span { color: var(--gold); }

        /* TESTIMONIALS */
        .testimonials-section { background: var(--black); }
        .testimonials-grid {
          margin-top: 64px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 2px;
        }
        .testimonial-card {
          background: var(--black-3);
          border: 1px solid rgba(201,168,76,0.08);
          padding: 40px 36px;
          position: relative;
        }
        .testimonial-card::before {
          content: '\x201C';
          position: absolute; top: 24px; left: 32px;
          font-family: var(--serif);
          font-size: 5rem;
          color: rgba(201,168,76,0.15);
          line-height: 1;
        }
        .testimonial-text {
          font-family: var(--serif);
          font-size: 1rem;
          font-style: italic;
          color: var(--white-dim);
          line-height: 1.85;
          margin-top: 24px;
          margin-bottom: 28px;
        }
        .testimonial-author {
          font-size: 0.75rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--white);
        }
        .testimonial-tag {
          font-size: 0.68rem;
          color: var(--gold);
          letter-spacing: 0.1em;
          margin-top: 4px;
        }

        /* SOCIAL */
        .social-section { background: var(--black-2); }
        .social-grid {
          margin-top: 48px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2px;
          max-width: 640px;
        }
        @media(max-width:500px){ .social-grid { grid-template-columns: 1fr; } }
        .social-card {
          background: var(--black-3);
          border: 1px solid rgba(201,168,76,0.1);
          padding: 28px 32px;
          text-decoration: none;
          display: flex; align-items: center; gap: 16px;
          transition: all 0.25s;
        }
        .social-card:hover { border-color: var(--gold); background: var(--black-4); }
        .social-icon { font-size: 1.5rem; }
        .social-info {}
        .social-name {
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--white);
          letter-spacing: 0.05em;
        }
        .social-handle {
          font-size: 0.72rem;
          color: var(--gold);
          margin-top: 2px;
        }

        /* FOOTER */
        footer {
          padding: 48px;
          border-top: 1px solid rgba(201,168,76,0.12);
          display: flex; align-items: center; justify-content: space-between;
          flex-wrap: wrap; gap: 16px;
        }
        .footer-brand {
          font-family: var(--serif);
          font-size: 1rem;
          font-weight: 600;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--gold);
        }
        .footer-copy {
          font-size: 0.75rem;
          color: var(--white-dim);
        }
        .footer-links { display: flex; gap: 24px; }
        .footer-links a {
          font-size: 0.72rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--white-dim);
          text-decoration: none;
          transition: color 0.2s;
        }
        .footer-links a:hover { color: var(--gold); }

        /* DIVIDER */
        .gold-divider {
          width: 48px; height: 1px;
          background: var(--gold);
          margin: 24px 0;
        }

        /* ANIMATIONS */
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @media(max-width:768px){
          nav { padding: 16px 24px; }
          nav.scrolled { padding: 12px 24px; }
          .nav-links { display: none; }
          .hero-stats { gap: 32px; flex-wrap: wrap; }
          section { padding: 72px 20px; }
          footer { padding: 32px 24px; flex-direction: column; align-items: flex-start; }
        }
      `}</style>

      {/* NAV */}
      <nav className={scrolled ? "scrolled" : ""}>
        <div className="nav-logo">Articles Daily+</div>
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <a href="#testimonials">Reviews</a>
          <a href="#pricing" className="nav-cta">Subscribe</a>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="hero-grain" />
        <div className="hero-eyebrow">CAT · MBA · VARC Preparation</div>
        <h1 className="hero-title">
          Read Smarter.<br /><em>Score Higher.</em>
        </h1>
        <p className="hero-sub">
          Four curated articles every day — from The Economist, NYT, TIME and more — 
          with deep analysis designed to rewire how you read for CAT.
        </p>
        <div className="hero-actions">
          <a href="#pricing" className="btn-primary">Start Reading — ₹29/week</a>
          <a href="https://t.me/ArticlesDailyCATMBAVARCgroup" target="_blank" rel="noopener noreferrer" className="btn-outline">
            <span>✈</span> Free Telegram Group
          </a>
        </div>
        <div className="hero-stats">
          <div className="stat">
            <div className="stat-num">4</div>
            <div className="stat-label">Articles Daily</div>
          </div>
          <div className="stat">
            <div className="stat-num">99</div>
            <div className="stat-label">%ile Results</div>
          </div>
          <div className="stat">
            <div className="stat-num">₹29</div>
            <div className="stat-label">Starting Price</div>
          </div>
          <div className="stat">
            <div className="stat-num">7+</div>
            <div className="stat-label">Article Genres</div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features">
        <div className="section-inner">
          <div className="section-label">What You Get</div>
          <h2 className="section-title">Everything your VARC prep is <em>missing</em></h2>
          <div className="gold-divider" />
          <div className="features-grid">
            {[
              { icon: "📰", title: "4 Daily Articles", desc: "Handpicked from the world's best publications — The Economist, NYT, Washington Post, TIME. CAT-difficulty passages, every single day." },
              { icon: "🧠", title: "Paragraph Analysis", desc: "Every paragraph broken down to its main idea. Train your brain to extract structure fast — exactly what CAT's RC demands." },
              { icon: "🎭", title: "Author's Tone", desc: "Critical, satirical, wry, scientific — learn to identify tone instantly. A skill that unlocks an entire question type in CAT VARC." },
              { icon: "📖", title: "Word Meanings", desc: "Difficult vocabulary decoded in context. Build your lexicon naturally through reading, not rote memorization." },
              { icon: "🔥", title: "Reading Streak", desc: "Daily streaks that keep you accountable. Miss a day, lose your streak. Simple, powerful habit formation." },
              { icon: "📊", title: "Genre Insights", desc: "Discover which article genres slow you down. Philosophy taking longer than Business? We'll show you, so you can fix it." },
            ].map((f, i) => (
              <div className="feature-card" key={i}>
                <div className="feature-icon">{f.icon}</div>
                <div className="feature-title">{f.title}</div>
                <p className="feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ARTICLE PREVIEW */}
      <section className="preview-section">
        <div className="section-inner">
          <div className="section-label">Free vs Premium</div>
          <h2 className="section-title">See the <em>difference</em></h2>
          <div className="gold-divider" />
          <div className="compare-grid">
            <div className="compare-card">
              <span className="compare-badge free">Free Access</span>
              <p className="article-text">
                Memory, it appears, is a fragile faculty, susceptible to the erosions of convenience, 
                and nowhere is this more palpable than in the recent posture adopted by The Washington Post — 
                a publication once indignant, unflinching in its pursuit of justice for a colleague silenced 
                in the most barbarous of fashions...
              </p>
              <div className="blur-block">
                The aftermath of the killing precipitated not only widespread moral outrage but a diplomatic rupture, as the U.S. Senate passed a resolution identifying the culpable hand of Crown Prince Mohammed bin Salman. No outlet arguably bore the journalistic mantle with more fervor...
              </div>
              <div className="unlock-badge">🔒 Analysis locked — subscribe to unlock</div>
            </div>
            <div className="compare-card premium">
              <span className="compare-badge paid">Premium Access</span>
              <p className="article-text">
                Memory, it appears, is a fragile faculty, susceptible to the erosions of convenience, 
                and nowhere is this more palpable than in the recent posture adopted by The Washington Post...
              </p>
              <div className="analysis-block">
                <div className="analysis-label">Paragraph Main Idea</div>
                <div className="analysis-text">The Washington Post seems to have forgotten its strong stance on a major issue — the murder of its own journalist.</div>
              </div>
              <div className="analysis-block" style={{marginTop: '8px'}}>
                <div className="analysis-label">Passage Conclusion</div>
                <div className="analysis-text">The article criticises The Washington Post for its fading attention — a shift from moral conviction to diplomatic and financial convenience.</div>
              </div>
              <div className="tone-badge">Tone: Critical</div>
            </div>
          </div>
        </div>
      </section>

      {/* GENRES */}
      <section className="genres-section">
        <div className="section-inner">
          <div className="section-label">Genre Intelligence</div>
          <h2 className="section-title">Know exactly where <em>to improve</em></h2>
          <div className="gold-divider" />
          <p style={{color:'var(--white-dim)', fontSize:'0.9rem', maxWidth:'520px', lineHeight:'1.8'}}>
            Every article is tagged by genre. Your reading timer tracks how long each type takes you. 
            Over time, you see your own blind spots — and fix them.
          </p>
          <div className="genre-pills">
            {genres.map((g) => (
              <div className="genre-pill" key={g}>{g}</div>
            ))}
          </div>
          <div className="genres-insight">
            <p>You spend <strong>42% more time</strong> on Philosophy articles than Science ones. 
            Focus your next week on abstract passages — that's where your CAT score will move.</p>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="pricing-section">
        <div className="section-inner">
          <div className="section-label">Plans</div>
          <h2 className="section-title">Less than a <em>cup of chai</em></h2>
          <div className="gold-divider" />
          <div className="pricing-grid">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`pricing-card ${activeCard === plan.id ? "active" : ""}`}
                onClick={() => setActiveCard(plan.id)}
              >
                {plan.badge && <div className="pricing-card-badge">{plan.badge}</div>}
                <div className="plan-label">{plan.label}</div>
                <div className="plan-price">{plan.price}</div>
                <div className="plan-duration">{plan.duration}</div>
                <ul className="plan-features">
                  {plan.features.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
                <a
                  href="https://t.me/astiflingsoul"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{textDecoration:'none', display:'block'}}
                >
                  <button className="plan-btn">Subscribe Now</button>
                </a>
              </div>
            ))}
          </div>
          <p className="free-note">
            Pay via UPI · Send screenshot to <span>@astiflingsoul</span> on Telegram · Access activated within 2 hours
          </p>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="testimonials-section">
        <div className="section-inner">
          <div className="section-label">What Aspirants Say</div>
          <h2 className="section-title">Words from the <em>community</em></h2>
          <div className="gold-divider" />
          <div className="testimonials-grid">
            {testimonials.map((t, i) => (
              <div className="testimonial-card" key={i}>
                <p className="testimonial-text">{t.text}</p>
                <div className="testimonial-author">{t.name}</div>
                <div className="testimonial-tag">{t.tag}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SOCIAL */}
      <section className="social-section">
        <div className="section-inner">
          <div className="section-label">Join the Community</div>
          <h2 className="section-title">Find us <em>everywhere</em></h2>
          <div className="gold-divider" />
          <p style={{color:'var(--white-dim)', fontSize:'0.88rem', maxWidth:'440px', lineHeight:'1.8', marginBottom:'0'}}>
            The free Telegram group has daily articles for everyone. 
            Articles Daily+ is the premium layer on top.
          </p>
          <div className="social-grid">
            <a
              href="https://t.me/ArticlesDailyCATMBAVARCgroup"
              target="_blank"
              rel="noopener noreferrer"
              className="social-card"
            >
              <div className="social-icon">✈</div>
              <div className="social-info">
                <div className="social-name">Telegram Group</div>
                <div className="social-handle">Articles Daily — Free</div>
              </div>
            </a>
            <a
              href="https://www.instagram.com/articlesdaily_cat?igsh=cWJuNGt4Zmp6bm92"
              target="_blank"
              rel="noopener noreferrer"
              className="social-card"
            >
              <div className="social-icon">◈</div>
              <div className="social-info">
                <div className="social-name">Instagram</div>
                <div className="social-handle">@articlesdaily_cat</div>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer>
        <div className="footer-brand">Articles Daily+</div>
        <div className="footer-copy">© 2025 Articles Daily. Built for CAT aspirants.</div>
        <div className="footer-links">
          <a href="https://t.me/ArticlesDailyCATMBAVARCgroup" target="_blank" rel="noopener noreferrer">Telegram</a>
          <a href="https://www.instagram.com/articlesdaily_cat?igsh=cWJuNGt4Zmp6bm92" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://t.me/astiflingsoul" target="_blank" rel="noopener noreferrer">Contact</a>
        </div>
      </footer>
    </>
  );
}