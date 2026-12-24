"use client";
import { useEffect, useLayoutEffect, useState, useRef, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";
import { useParams } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const ADMIN_EMAIL = "prncparida@gmail.com";

function getWordCount(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(w => w.length > 0).length;
}

function getFleschKincaid(text) {
  if (!text) return null;
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
  const words = text.trim().split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  if (sentences === 0 || wordCount === 0) return null;
  const syllables = words.reduce((total, word) => {
    word = word.toLowerCase().replace(/[^a-z]/g, "");
    if (word.length <= 3) return total + 1;
    const count = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
    return total + (count ? count.length : 1);
  }, 0);
  const score = 206.835 - 1.015 * (wordCount / sentences) - 84.6 * (syllables / wordCount);
  return { score: Math.round(score) };
}

function getDifficultyFromScore(score: number) {
  if (score >= 70) return { label: "Easy", color: "#5a9e5a" };
  else if (score >= 50) return { label: "Moderate", color: "#C9A84C" };
  else if (score >= 30) return { label: "Difficult", color: "#d4884a" };
  else return { label: "Very Difficult", color: "#c04a4a" };
}

function getVRSTier(vrs: number) {
  if (vrs >= 1200) return { label: "MAESTRO", icon: "♛", color: "#FFD700", glow: "#FFD70066", next: null, nextThreshold: null };
  if (vrs >= 900) return { label: "SCHOLAR", icon: "✦", color: "#C9A84C", glow: "#C9A84C55", next: "Maestro", nextThreshold: 1200 };
  if (vrs >= 600) return { label: "ANALYST", icon: "◈", color: "#A8C4D0", glow: "#A8C4D044", next: "Scholar", nextThreshold: 900 };
  if (vrs >= 300) return { label: "THINKER", icon: "◆", color: "#CD7F32", glow: "#CD7F3244", next: "Analyst", nextThreshold: 600 };
  return { label: "READER", icon: "○", color: "#888888", glow: "#88888833", next: "Thinker", nextThreshold: 300 };
}

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split("T")[0];
}

function splitIntoSentences(text: string): string[] {
  if (!text || !text.trim()) return [];
  let t = text
    .replace(/(\d)\.(\d)/g, "$1DECIMALDOT$2")
    .replace(/([A-Z]{2,})\./g, "$1ABBRDT");
  const raw = t.match(/[^.!?]*[.!?]+(?=\s+[A-Z]|$)/g);
  if (!raw || raw.length === 0) return [text.trim()];
  const parts = raw
    .map(s => s.replace(/DECIMALDOT/g, ".").replace(/ABBRDT/g, ".").trim())
    .filter(s => s.split(/\s+/).filter(Boolean).length >= 4);
  const lastPart = parts[parts.length - 1];
  if (lastPart) {
    const lastIdx = text.lastIndexOf(lastPart.substring(0, 20));
    if (lastIdx >= 0) {
      const trailing = text.slice(lastIdx + lastPart.length).trim();
      if (trailing && trailing.split(/\s+/).filter(Boolean).length >= 4) parts.push(trailing);
    }
  }
  return parts.length > 0 ? parts : [text.trim()];
}

function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, "")
    .replace(/[\u201C\u201D"]/g, "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isKeySentence(sentence: string, keyList: string[]): boolean {
  const norm = normalizeForMatch(sentence);
  if (!norm) return false;
  return keyList.some(k => {
    const kNorm = normalizeForMatch(k);
    if (!kNorm) return false;
    return norm === kNorm || norm.includes(kNorm) || kNorm.includes(norm);
  });
}

const SCAN_KEYWORDS = [
  "argues", "suggests", "however", "therefore", "because", "as a result",
  "in fact", "crucially", "importantly", "essentially", "evidence",
  "concludes", "found that", "significant", "fundamental", "ultimately",
  "central", "primarily", "demonstrates", "reveals", "highlights",
  "according to", "research shows", "studies show", "this means",
  "in other words", "for example", "for instance", "consequently",
  "thus", "hence", "while", "although", "despite", "unlike", "rather",
  "must", "should", "need to", "critical", "vital", "the core"
];

function scoreSentence(sentence: string, index: number, total: number): number {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  let score = 0;

  if (wordCount >= 8 && wordCount <= 40) {
    score += Math.min(wordCount, 25);
  } else if (wordCount < 8) {
    score -= 5;
  }

  const lower = sentence.toLowerCase();
  let kwCount = 0;
  for (const kw of SCAN_KEYWORDS) {
    if (lower.includes(kw)) kwCount++;
  }
  if (kwCount > 0) {
    score += 8 + Math.min(kwCount - 1, 2) * 3;
  }

  if (index === 0) score += 6;
  if (/\d/.test(sentence)) score += 3;

  return score;
}

const ARGUMENT_MARKERS = [
  "although", "though", "even though", "while", "whereas", "despite", "in spite of",
  "however", "nevertheless", "nonetheless", "yet", "rather",
  "because", "since", "therefore", "thus", "hence", "consequently", "as a result",
  "which means", "this means", "in order to",
  "argues", "suggests", "demonstrates", "reveals", "shows", "indicates",
  "concludes", "found that", "evidence", "according to",
  "crucially", "importantly", "essentially", "fundamentally", "ultimately",
  "the key", "the core", "central", "critical", "vital",
  "in other words", "namely", "specifically", "in fact", "indeed",
  "must", "should", "cannot", "resolve", "inequality",
  "simultaneously", "disavows", "personhood", "apparatus", "institutional",
  "underscores", "anonymity", "cognitive", "transgressed", "servitude",
  "reprogrammed", "surpassed", "precision", "efficiency", "revolutionary",
  "transformed", "demonstration"
];

function getArgumentChunks(sentence: string): { text: string; isKey: boolean }[] {
  const tokens = sentence.split(/(\s+)/);
  const wordTokens = tokens.filter((_: string, i: number) => i % 2 === 0);
  const n = wordTokens.length;
  if (n <= 12) return [{ text: sentence, isKey: true }];
  const windowSize = Math.min(20, Math.max(10, Math.floor(n * 0.55)));
  let bestScore = -999;
  let bestStart = 0;
  let bestEnd = windowSize;
  for (let i = 0; i <= n - windowSize; i++) {
    const windowText = wordTokens.slice(i, i + windowSize).join(" ").toLowerCase();
    let score = 0;
    for (const marker of ARGUMENT_MARKERS) {
      if (windowText.includes(marker)) score += 10;
    }
    if (i === 0 && /^(in |at |by |on |from |during |within |through |between )/i.test(wordTokens[0] + " ")) score -= 12;
    if (i >= Math.floor(n * 0.3)) score += 4;
    if (score > bestScore) { bestScore = score; bestStart = i; bestEnd = i + windowSize; }
  }
  let charIdx = 0, wordIdx = 0, startChar = 0, endChar = sentence.length;
  for (let i = 0; i < tokens.length; i++) {
    if (i % 2 === 0) {
      if (wordIdx === bestStart) startChar = charIdx;
      if (wordIdx === bestEnd - 1) endChar = charIdx + tokens[i].length;
      wordIdx++;
    }
    charIdx += tokens[i].length;
  }
  const chunks: { text: string; isKey: boolean }[] = [];
  if (startChar > 0) chunks.push({ text: sentence.slice(0, startChar), isKey: false });
  chunks.push({ text: sentence.slice(startChar, endChar), isKey: true });
  if (endChar < sentence.length) chunks.push({ text: sentence.slice(endChar), isKey: false });
  return chunks;
}

// CHANGE 1: selectKeyIndices now takes paraIndex and uses position-first logic for para 1+
function buildScanIndex(
  paragraphs: string[],
  scanModeSentences: string[]
): Map<string, Set<number>> {
  const result = new Map<string, Set<number>>();
  paragraphs.forEach((para, pi) => {
    const lines = para.split(/\n+/).filter((l: string) => l.trim());
    lines.forEach((line: string, li: number) => {
      const sentences = splitIntoSentences(line);
      const keySet = new Set<number>();
      sentences.forEach((sentence: string, si: number) => {
        if (isKeySentence(sentence, scanModeSentences)) keySet.add(si);
      });
      if (keySet.size > 0) result.set(`${pi}-${li}`, keySet);
    });
  });
  return result;
}

function selectKeyIndices(sentences: string[], keyList: string[], paraIndex: number): Set<number> {
  const total = sentences.length;
  if (total === 1) return new Set([0]);

  // Para 0: score-based multi-sentence highlight (read fully)
  if (paraIndex === 0) {
    const matched = new Set<number>();
    sentences.forEach((s, i) => {
      if (isKeySentence(s, keyList)) matched.add(i);
    });
    const target = total <= 3 ? 1 : total <= 5 ? 2 : 3;
    if (matched.size > target + 1) {
      const arr = Array.from(matched).sort(
        (a, b) => scoreSentence(sentences[b], b, total) - scoreSentence(sentences[a], a, total)
      );
      return new Set(arr.slice(0, target + 1));
    }
    if (matched.size >= target) return matched;
    const remaining = sentences
      .map((s, i) => ({ i, score: scoreSentence(s, i, total) }))
      .filter(x => !matched.has(x.i))
      .sort((a, b) => b.score - a.score);
    const need = target - matched.size;
    for (let j = 0; j < need && j < remaining.length; j++) matched.add(remaining[j].i);
    return matched;
  }

  // Para 1+: position-first — sentence[0] always highlighted
  const result = new Set<number>([0]);

  if (sentences.length >= 2) {
    const first = sentences[0].trim();
    const second = sentences[1].trim();
    const firstWordCount = first.split(/\s+/).filter(Boolean).length;
    const isQuestion = first.endsWith("?");
    const isShort = firstWordCount < 10;
    const isBackground = /^(this|it|that|these|there|one|in|at|by|for|with|when|as)\s/i.test(first) && firstWordCount < 15;
    const secondStartsWithContrast = /^(but|yet|however|rather|still|instead|nevertheless|nonetheless|though|although|while|despite|whereas)\b/i.test(second);
    if (isQuestion || isShort || isBackground || secondStartsWithContrast) {
      result.add(1);
    }
  }

  // Also add any mid-para sentence that matches keyList (pivotal argument)
  sentences.forEach((s, i) => {
    if (i > 1 && isKeySentence(s, keyList)) result.add(i);
  });

  return result;
}

// Live countdown to the end of the free window: midnight IST after the article's date.
// Mirrors canReadFor() in the articles page: free until article_date + 24 hours (IST).
function FreeCountdown({ articleDate }: { articleDate: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const end = new Date(articleDate + "T00:00:00+05:30").getTime() + 24 * 60 * 60 * 1000;
  const left = Math.max(0, Math.floor((end - now) / 1000));
  if (left === 0) return null;

  const hh = String(Math.floor(left / 3600)).padStart(2, "0");
  const mm = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <span style={{ background: "#131309", border: "1px solid #C9A84C44", color: "#C9A84C", padding: "3px 10px", borderRadius: "4px", fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.04em", fontVariantNumeric: "tabular-nums", fontFamily: "Inter, sans-serif" }}>
      Free until midnight IST · {hh}:{mm}:{ss}
    </span>
  );
}

// Plain-English labels for the four distractor types the generator uses
const TRAP_INFO: Record<string, { name: string; hint: string }> = {
  scope_creep: { name: "Scope Creep", hint: "The option starts with something the author said, then goes one step further than the author did." },
  mirror_trap: { name: "Mirror Trap", hint: "The option uses the author's words but reverses the direction of the cause or relationship." },
  outside_logic: { name: "Plausible Outside Logic", hint: "The option sounds reasonable, but nothing in the passage supports it." },
  true_irrelevant: { name: "True But Irrelevant", hint: "The option is accurate to the passage, but it does not answer the question asked." },
};

const SKEL_CSS = `
.ad-skel{position:relative;overflow:hidden;background:#111;border:1px solid #1e1e1e;border-radius:6px}
.ad-skel::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(201,168,76,0.06) 50%,transparent 60%);transform:translateX(-100%);animation:adSkelSweep 1.8s ease-in-out infinite}
@keyframes adSkelSweep{to{transform:translateX(100%)}}
@media (prefers-reduced-motion: reduce){.ad-skel::after{animation:none;display:none}}
`;

function SkelBar({ w = "100%", h = 14, mb = 0 }: { w?: string; h?: number; mb?: number }) {
  return <div style={{ width: w, height: h, borderRadius: 4, marginBottom: mb, background: "#1a1a1a" }} />;
}

function ArticleSkeleton() {
  return (
    <div style={{ background: "#0A0A0A", minHeight: "100vh", color: "#F5F0E8", fontFamily: "Georgia, serif" }}>
      <style>{SKEL_CSS}</style>
      <div className="ad-skel" style={{ height: 56, borderRadius: 0, borderLeft: 0, borderRight: 0, borderTop: 0 }} />
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "40px 20px" }}>
        <SkelBar w="30%" h={12} mb={18} />
        <SkelBar w="88%" h={34} mb={12} />
        <SkelBar w="62%" h={34} mb={28} />
        <div className="ad-skel" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
          <SkelBar w="92%" />
          <SkelBar w="96%" />
          <SkelBar w="88%" />
          <SkelBar w="94%" />
          <SkelBar w="70%" />
          <SkelBar w="90%" />
          <SkelBar w="45%" />
        </div>
      </div>
    </div>
  );
}

export default function ArticleDetailPage() {
  const params = useParams();
  const id = params?.id;
  const [article, setArticle] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  // Access details from the server (/api/article)
  const [hasFullAccess, setHasFullAccess] = useState(false);
  const [outsideWindow, setOutsideWindow] = useState(false);
  const [windowFrom, setWindowFrom] = useState<string | null>(null);
  const [freeExpired, setFreeExpired] = useState(false);
  // This month's real counts for the expired-free message (logged-in readers only)
  const [monthStats, setMonthStats] = useState<{ read: number; attempted: number } | null>(null);
  // Seconds of reading before the inference question unlocks
  const INFERENCE_UNLOCK_SECONDS = 120;
  // How far the reader has scrolled through the page, from 0 to 1
  const [scrollProgress, setScrollProgress] = useState(0);
  // Split-pane layout: true on desktop (1180px and up), false on tablet and mobile
  const [isWide, setIsWide] = useState(false);
  // Mobile and tablet view: the passage or the questions
  const [mobileView, setMobileView] = useState<"passage" | "questions">("passage");
  const savedScrollRef = useRef<Record<string, number>>({ passage: 0, questions: 0 });
  const leftPaneRef = useRef<HTMLDivElement>(null);
  // Reading comfort: text size (0.9 to 1.3) and passage theme (false = Obsidian, true = Warm Paper)
  const [fontScale, setFontScale] = useState(1);
  const [paperTheme, setPaperTheme] = useState(false);
  const [navH, setNavH] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1180px)");
    const update = () => setIsWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const measure = () => {
      const nav = document.querySelector("nav");
      setNavH(nav ? (nav as HTMLElement).offsetHeight : 0);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [article]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ad_reader_prefs") || "{}");
      if (typeof saved.fontScale === "number") setFontScale(Math.min(1.3, Math.max(0.9, saved.fontScale)));
      if (typeof saved.paper === "boolean") setPaperTheme(saved.paper);
    } catch {}
  }, []);

  // Restores the scroll position of the view you are returning to (mobile and tablet only)
  useLayoutEffect(() => {
    if (isWide) return;
    window.scrollTo(0, savedScrollRef.current[mobileView] ?? 0);
  }, [mobileView, isWide]);

  const switchView = (v: "passage" | "questions") => {
    if (v === mobileView) return;
    savedScrollRef.current[mobileView] = window.scrollY;
    setMobileView(v);
  };

  const savePrefs = (f: number, p: boolean) => {
    try { localStorage.setItem("ad_reader_prefs", JSON.stringify({ fontScale: f, paper: p })); } catch {}
  };
  const changeFont = (delta: number) => {
    const n = Math.round(Math.min(1.3, Math.max(0.9, fontScale + delta)) * 10) / 10;
    setFontScale(n);
    savePrefs(n, paperTheme);
  };
  const changePaper = (on: boolean) => {
    setPaperTheme(on);
    savePrefs(fontScale, on);
  };

  // In split view the passage scrolls inside its own pane, so progress is read from that pane
  const handleLeftScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!isWide) return;
    const el = e.currentTarget;
    const max = el.scrollHeight - el.clientHeight;
    setScrollProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
  };

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setScrollProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [readingTime, setReadingTime] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    const saved = localStorage.getItem(`reading_timer_${id}`);
    return saved ? parseInt(saved, 10) : 0;
  });

  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<any>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState<any>(null);
  const [streak, setStreak] = useState(0);
  const [isLightMode, setIsLightMode] = useState(false);
  const [daysUntilCAT, setDaysUntilCAT] = useState(0);
  const sessionSavedRef = useRef(false);
  const [scanMode, setScanMode] = useState(false);

  const [showProfile, setShowProfile] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [subscriptionExpiry, setSubscriptionExpiry] = useState<string | null>(null);

  const [showInference, setShowInference] = useState(false);
  const [selectedOption, setSelectedOption] = useState<any>(null);
  const [inferenceSubmitted, setInferenceSubmitted] = useState(false);
  const [inferenceTime, setInferenceTime] = useState(0);
  const [solvingTime, setSolvingTime] = useState(0);
  const [solvingTimerRunning, setSolvingTimerRunning] = useState(false);
  const solveTimerRef = useRef<any>(null);
  const [buttonUnlocked, setButtonUnlocked] = useState(false);
  const [scrollDepthReached, setScrollDepthReached] = useState(false);
  const articleBodyRef = useRef<HTMLDivElement>(null);
  // CHANGE 2: Q2 state variables
  const [selectedOption2, setSelectedOption2] = useState<any>(null);
  const [inferenceSubmitted2, setInferenceSubmitted2] = useState(false);
  const [showQ2, setShowQ2] = useState(false);
  // Answer info from the server (correct index + explanation), filled after a check
  const [answerInfo, setAnswerInfo] = useState<any>(null);
  const [answerInfo2, setAnswerInfo2] = useState<any>(null);
  // Options the reader has crossed out with the ✕ toggle (question 1 only)
  const [struckOptions, setStruckOptions] = useState<number[]>([]);
  // True while a submit is in flight, so extra clicks are ignored
  const [submitting, setSubmitting] = useState(false);
  const [submitting2, setSubmitting2] = useState(false);

  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [userRank, setUserRank] = useState<any>(null);
  const [userPercentile, setUserPercentile] = useState<any>(null);
  const [overallLeaderboard, setOverallLeaderboard] = useState<any[]>([]);
  const [leaderboardTab, setLeaderboardTab] = useState("article");
  const [articlePosition, setArticlePosition] = useState(1);

  const [vrsScore, setVrsScore] = useState(0);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [levelUpTier, setLevelUpTier] = useState<any>(null);
  const [leaderboardVRS, setLeaderboardVRS] = useState<Record<string, { vrs: number; subscribed: boolean }>>({});

  const theme = {
    bg: isLightMode ? "#FAFAF8" : "#0A0A0A",
    text: isLightMode ? "#1a1a1a" : "#F5F0E8",
    subtext: isLightMode ? "#555555" : "#888888",
    border: isLightMode ? "#e8e8e8" : "#1e1e1e",
    cardBg: isLightMode ? "#ffffff" : "#111111",
    cardBorder: isLightMode ? "#e8e8e8" : "#C9A84C33",
    navBg: isLightMode ? "#ffffff" : "#0A0A0A",
    gold: "#C9A84C",
    tagBg: isLightMode ? "#f0f0ee" : "#151515",
    tagColor: isLightMode ? "#666666" : "#888888",
    tagBorder: isLightMode ? "#e0e0e0" : "#222222",
    divider: isLightMode ? "#e8e8e8" : "#1e1e1e",
    rowBorder: isLightMode ? "#eeeeee" : "#1e1e1e",
    statBg: isLightMode ? "#f0f0ee" : "#1a1a1a",
    quizActive: isLightMode ? "#fff8e6" : "#C9A84C22",
    quizInactive: isLightMode ? "#ffffff" : "#0A0A0A",
    quizBorderInactive: isLightMode ? "#dddddd" : "#222222",
  };

  // Shows the VRS score the server calculated and handles tier level-ups
  const applyVRS = (newVRS: number, currentUserId: string) => {
    const prevTierLabel = localStorage.getItem("vrs_tier_" + currentUserId);
    const newTier = getVRSTier(newVRS);
    if (prevTierLabel && prevTierLabel !== newTier.label) {
      const tierOrder = ["READER", "THINKER", "ANALYST", "SCHOLAR", "MAESTRO"];
      if (tierOrder.indexOf(newTier.label) > tierOrder.indexOf(prevTierLabel)) {
        setLevelUpTier(newTier);
        setShowLevelUp(true);
      }
    }
    localStorage.setItem("vrs_tier_" + currentUserId, newTier.label);
    setVrsScore(newVRS);
  };

  // Sends the reading time to the server, which checks access and saves one session per article per day
  const saveReadingSession = async (currentUser: any, currentArticle: any, seconds: number) => {
    if (!currentUser || !currentArticle || sessionSavedRef.current) return;
    if (seconds < 30) return;
    sessionSavedRef.current = true;
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) return;
      await fetch("/api/reading-session", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ article_id: currentArticle.id, seconds }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  const loadProfileData = async (currentUser: any) => {
    if (!currentUser) return;
    setProfileLoading(true);
    const { data: userData } = await supabase
      .from("users")
      .select("display_name, is_subscribed, subscribed_until, streak, vrs_score")
      .eq("id", currentUser.id)
      .single();
    if (userData) {
      setDisplayName(userData.display_name ?? currentUser.email.split("@")[0]);
      setNameInput(userData.display_name ?? currentUser.email.split("@")[0]);
      if (userData.subscribed_until) {
        setSubscriptionExpiry(new Date(userData.subscribed_until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }));
      }
      if (userData.vrs_score != null) setVrsScore(userData.vrs_score);
    }
    const now = new Date();
    const weekStart = getWeekStart(now);
    const { data: allSessions } = await supabase
      .from("reading_sessions")
      .select("genre, time_taken_seconds, completed_at, week_start")
      .eq("user_id", currentUser.id);
    if (allSessions && allSessions.length > 0) {
      const allTimeAvg = Math.round(allSessions.reduce((s, r) => s + r.time_taken_seconds, 0) / allSessions.length);
      const thisWeek = allSessions.filter(r => r.week_start === weekStart);
      const weekAvg = thisWeek.length > 0
        ? Math.round(thisWeek.reduce((s, r) => s + r.time_taken_seconds, 0) / thisWeek.length)
        : null;
      const genreMap: Record<string, { count: number; totalTime: number }> = {};
      allSessions.forEach(r => {
        const g = r.genre ?? "Unknown";
        if (!genreMap[g]) genreMap[g] = { count: 0, totalTime: 0 };
        genreMap[g].count++;
        genreMap[g].totalTime += r.time_taken_seconds;
      });
      const genres = Object.entries(genreMap)
        .map(([genre, data]) => ({ genre, count: (data as any).count, avgTime: Math.round((data as any).totalTime / (data as any).count) }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
      setProfileData({ allTimeAvg, weekAvg, genres, totalArticles: allSessions.length, thisWeekCount: thisWeek.length, overallRank: null, overallCorrect: 0, overallArticles: 0, overallTotal: 0 });
    } else {
      setProfileData({ allTimeAvg: null, weekAvg: null, genres: [], totalArticles: 0, thisWeekCount: 0, overallRank: null, overallCorrect: 0, overallArticles: 0, overallTotal: 0 });
    }
    let overallRank: number | null = null;
    let overallCorrect = 0;
    let overallArticles = 0;
    let overallTotal = 0;
    const { data: statsData } = await supabase
      .rpc("get_user_leaderboard_stats", { p_user_id: currentUser.id });
    if (statsData && statsData.length > 0) {
      const s = statsData[0];
      overallRank = s.overall_rank ?? null;
      overallTotal = s.overall_total ?? 0;
      overallCorrect = s.overall_correct ?? 0;
      overallArticles = s.overall_articles ?? 0;
    }
    setProfileData((prev: any) => prev ? { ...prev, overallRank, overallCorrect, overallArticles, overallTotal } : null);
    setProfileLoading(false);
  };

  const saveDisplayName = async () => {
    if (!user || !nameInput.trim()) return;
    setSavingName(true);
    await supabase.from("users").update({ display_name: nameInput.trim() }).eq("id", user.id);
    setDisplayName(nameInput.trim());
    setEditingName(false);
    setSavingName(false);
  };

  const downloadShareCard = () => {
    const tier = getVRSTier(vrsScore);
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0A0A0A";
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.strokeStyle = "#C9A84C33";
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, 1000, 1000);
    ctx.strokeStyle = "#C9A84C";
    ctx.lineWidth = 1;
    ctx.strokeRect(52, 52, 976, 976);
    ctx.fillStyle = "#C9A84C";
    ctx.font = "bold 28px serif";
    ctx.textAlign = "center";
    ctx.fillText("ARTICLES DAILY+", 540, 160);
    ctx.fillStyle = tier.color;
    ctx.font = "bold 180px serif";
    ctx.textAlign = "center";
    ctx.fillText(tier.icon, 540, 460);
    ctx.fillStyle = tier.color;
    ctx.font = "bold 72px serif";
    ctx.textAlign = "center";
    ctx.fillText(tier.label, 540, 580);
    ctx.fillStyle = "#F5F0E8";
    ctx.font = "48px serif";
    ctx.fillText("VARC Readiness Score", 540, 680);
    ctx.fillStyle = "#C9A84C";
    ctx.font = "bold 96px serif";
    ctx.fillText(String(vrsScore), 540, 800);
    ctx.fillStyle = "#888888";
    ctx.font = "30px serif";
    ctx.fillText("articles-daily.vercel.app", 540, 920);
    ctx.fillStyle = "#C9A84C44";
    ctx.font = "24px serif";
    ctx.fillText("CAT 2027 VARC Preparation", 540, 970);
    const link = document.createElement("a");
    link.download = "my-vrs-" + tier.label.toLowerCase() + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  useEffect(() => {
    const cat = new Date("2027-11-28T00:00:00");
    const diff = Math.ceil((cat.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    setDaysUntilCAT(diff);
    async function load() {
      // Admin is decided by the logged-in email, not by a URL parameter
      const { data: sessionData } = await supabase.auth.getSession();
      const currentUser = sessionData.session?.user ?? null;
      const adminMode = currentUser?.email === ADMIN_EMAIL;
      setIsAdmin(adminMode);
      setUser(currentUser);
      let subscribed = adminMode;
      if (currentUser && !adminMode) {
        const { data: userData } = await supabase
          .from("users")
          .select("is_subscribed, subscribed_until, display_name, vrs_score")
          .eq("id", currentUser.id)
          .single();
        if (userData && userData.is_subscribed) {
          if (userData.subscribed_until) {
            const validUntil = new Date(userData.subscribed_until);
            subscribed = validUntil > new Date();
          } else {
            subscribed = true;
          }
        }
        if (userData?.display_name) {
          setDisplayName(userData.display_name);
          setNameInput(userData.display_name);
        } else {
          setDisplayName(currentUser.email.split("@")[0]);
          setNameInput(currentUser.email.split("@")[0]);
        }
        if (userData?.subscribed_until) {
          setSubscriptionExpiry(new Date(userData.subscribed_until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }));
        }
        if (userData?.vrs_score != null) setVrsScore(userData.vrs_score);
        if (!localStorage.getItem("vrs_tier_" + currentUser.id)) {
          const tier = getVRSTier(userData?.vrs_score ?? 0);
          localStorage.setItem("vrs_tier_" + currentUser.id, tier.label);
        }
      }
      setIsSubscribed(subscribed);
      if (currentUser && !adminMode) {
        try {
          const storedStreak = localStorage.getItem("streak_" + currentUser.id);
          const lastRead = localStorage.getItem("last_read_" + currentUser.id);
          const today = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];
          if (lastRead === today) {
            setStreak(parseInt(storedStreak || "1"));
          } else if (lastRead) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            if (lastRead === yesterday.toISOString().split("T")[0]) {
              const newStreak = parseInt(storedStreak || "0") + 1;
              setStreak(newStreak);
              localStorage.setItem("streak_" + currentUser.id, String(newStreak));
            } else {
              setStreak(1);
              localStorage.setItem("streak_" + currentUser.id, "1");
            }
          } else {
            setStreak(1);
            localStorage.setItem("streak_" + currentUser.id, "1");
          }
          localStorage.setItem("last_read_" + currentUser.id, today);
        } catch(e) {}
      }

      // Article content comes from the server, which only sends what this user may see
      const token = sessionData.session?.access_token;
      const artRes = await fetch(`/api/article?id=${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!artRes.ok) { setLoading(false); return; }
      const art = await artRes.json();
      if (!art || art.error) { setLoading(false); return; }
      if (!art.has_full_access) { setAccessDenied(true); }
      setHasFullAccess(!!art.has_full_access);
      setOutsideWindow(!!art.outside_window);
      setWindowFrom(art.window_from ?? null);
      setFreeExpired(!!art.free_expired);
      setArticle(art);

      // Counts from the database for this month (IST), loaded without delaying the page
      if (art.free_expired && currentUser && !adminMode) {
        (async () => {
          const nowIST = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
          const monthDate = `${nowIST.getUTCFullYear()}-${String(nowIST.getUTCMonth() + 1).padStart(2, "0")}-01`;
          const { count: readCount } = await supabase
            .from("reading_sessions")
            .select("article_id", { count: "exact", head: true })
            .eq("user_id", currentUser.id)
            .gte("completed_at", monthDate + "T00:00:00+05:30");
          const { count: attemptCount } = await supabase
            .from("article_leaderboard")
            .select("article_id", { count: "exact", head: true })
            .eq("user_id", currentUser.id)
            .gte("article_date", monthDate);
          setMonthStats({ read: readCount ?? 0, attempted: attemptCount ?? 0 });
        })();
      }

      const today = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];
      const { data: todaysArticles } = await supabase
        .from("articles")
        .select("id")
        .eq("article_date", art.article_date ?? today)
        .order("id", { ascending: true });
      if (todaysArticles && todaysArticles.length > 0) {
        const pos = todaysArticles.findIndex((a: any) => a.id === art.id) + 1;
        setArticlePosition(pos > 0 ? pos : 1);
      }
      setLoading(false);
      if (currentUser && !adminMode) {
        const existing = await checkExistingAttempt(art.id, currentUser.id);
        if (existing) {
          localStorage.removeItem(`reading_timer_${id}`);
          setInferenceTime(existing.reading_time_seconds);
          setReadingTime(existing.reading_time_seconds);
          setShowInference(true);
          setInferenceSubmitted(true);
          // Returning student: the server reveals the correct answer for their own attempt
          const revealed = await checkAnswer(art.id, 1, null);
          setAnswerInfo(revealed);
          setSelectedOption(revealed?.choice ?? -1);
          setButtonUnlocked(true);
          await loadLeaderboard(art.id, art.is_free, currentUser.id, subscribed, art.article_date);
          setShowLeaderboard(true);
          // CHANGE 3: show Q2 for returning users if article has it
          if (art.inference_question_2) setShowQ2(true);
          setTimerRunning(false);
          return;
        }
      }
      setTimerRunning(true);
    }
    load();
  }, [id]);

  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setReadingTime(t => {
          const next = t + 1;
          try { localStorage.setItem(`reading_timer_${id}`, next.toString()); } catch(e) {}
          return next;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timerRunning]);

  useEffect(() => {
    if (solvingTimerRunning) {
      solveTimerRef.current = setInterval(() => {
        setSolvingTime(t => t + 1);
      }, 1000);
    } else {
      if (solveTimerRef.current) clearInterval(solveTimerRef.current);
    }
    return () => { if (solveTimerRef.current) clearInterval(solveTimerRef.current); };
  }, [solvingTimerRunning]);

  useEffect(() => {
    if (buttonUnlocked || showInference || !article) return;
    // The inference question unlocks after 2 minutes (120 seconds) of reading
    if (readingTime >= INFERENCE_UNLOCK_SECONDS) setButtonUnlocked(true);
  }, [readingTime, scrollDepthReached, article, buttonUnlocked, showInference]);

  useEffect(() => {
    if (scrollDepthReached || showInference || !article) return;
    const handleScroll = () => {
      if (!articleBodyRef.current) return;
      const rect = articleBodyRef.current.getBoundingClientRect();
      // A hidden passage (mobile questions view) has height 0 and must not count as read
      if (rect.height === 0) return;
      if (rect.bottom <= window.innerHeight * 1.15) setScrollDepthReached(true);
    };
    const pane = leftPaneRef.current;
    window.addEventListener("scroll", handleScroll, { passive: true });
    pane?.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      pane?.removeEventListener("scroll", handleScroll);
    };
  }, [scrollDepthReached, showInference, article]);

  // Saves the session when the reader leaves the page after 30+ seconds.
  // "Test My Inference" saves it too, with the real reading time.
  useEffect(() => {
    const handleUnload = () => {
      if (user && article && readingTime >= 30 && !sessionSavedRef.current) {
        saveReadingSession(user, article, readingTime);
      }
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [user, article, readingTime]);

  // Asks the server to check an answer. choice = null means "reveal my previous attempt".
  const checkAnswer = async (articleId: string, question: number, choice: number | null) => {
    const { data: sess } = await supabase.auth.getSession();
    const token = sess.session?.access_token;
    const res = await fetch("/api/check-answer", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(
        choice === null ? { article_id: articleId } : { article_id: articleId, question, choice }
      ),
    });
    if (!res.ok) return null;
    return await res.json();
  };

  const checkExistingAttempt = async (articleId: string, currentUserId: string) => {
    const { data } = await supabase
      .from("article_leaderboard")
      .select("*")
      .eq("article_id", articleId)
      .eq("user_id", currentUserId)
      .single();
    return data;
  };

  const loadLeaderboard = async (articleId: string, isFree: boolean, currentUserId: string, subscribed: boolean, articleDate: string) => {
    const today = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];
    const dateFilter = articleDate ?? today;
    const { data } = await supabase
      .from("article_leaderboard")
      .select("user_id, display_name, reading_time_seconds, inference_correct")
      .eq("article_id", articleId)
      .eq("article_date", dateFilter)
      .order("inference_correct", { ascending: false })
      .order("reading_time_seconds", { ascending: true });
    if (!data) return;
    const ranked = data.map((entry, i) => ({ ...entry, rank: i + 1 }));
    setLeaderboard(ranked);
    if (currentUserId) {
      const myEntry = ranked.find(e => e.user_id === currentUserId);
      if (myEntry) {
        setUserRank(myEntry.rank);
        const total = ranked.length;
        const below = ranked.filter(e => e.rank > myEntry.rank).length;
        setUserPercentile(Math.round((below / total) * 100));
      }
    }
    const userIds = ranked.map(e => e.user_id);
    if (userIds.length > 0) {
      const { data: vrsData } = await supabase
        .from("users")
        .select("id, vrs_score, is_subscribed")
        .in("id", userIds);
      if (vrsData) {
        const map: Record<string, any> = {};
        vrsData.forEach(u => { map[u.id] = { vrs: u.vrs_score ?? 0, subscribed: u.is_subscribed }; });
        setLeaderboardVRS(map);
      }
    }
    if (subscribed) {
      const { data: overallData } = await supabase
        .rpc("get_overall_leaderboard");
      if (overallData) {
        const overall = overallData.map((e: any) => ({
          user_id: e.user_id,
          display_name: e.display_name,
          articles: Number(e.articles),
          correct: Number(e.correct),
          avgTime: Number(e.avg_time),
          rank: Number(e.rank),
        }));
        setOverallLeaderboard(overall);
      }
    }
  };

  const handleToggleAnalysis = () => {
    if (!showAnalysis) setTimerRunning(false);
    setShowAnalysis(a => !a);
  };

  const handleTestInference = () => {
    setTimerRunning(false);
    setInferenceTime(readingTime);
    setSolvingTimerRunning(true);
    try { localStorage.removeItem(`reading_timer_${id}`); } catch(e) {}
    if (user && article && readingTime >= 30) {
      saveReadingSession(user, article, readingTime);
    }
    setShowInference(true);
  };

  const handleSubmitInference = async () => {
    if (submitting || inferenceSubmitted) return;
    setSubmitting(true);
    setSolvingTimerRunning(false);

    // Logged-out readers: check the answer only. Nothing is saved.
    if (!user) {
      const info = await checkAnswer(article.id, 1, selectedOption);
      if (!info) { alert("Could not check your answer. Please try again."); setSolvingTimerRunning(true); setSubmitting(false); return; }
      setAnswerInfo(info);
      setInferenceSubmitted(true);
      setSubmitting(false);
      if (article.inference_question_2) setShowQ2(true);
      return;
    }

    // Logged-in readers: the server checks the answer, saves the attempt and recalculates VRS
    const { data: sess } = await supabase.auth.getSession();
    const token = sess.session?.access_token;
    const res = await fetch("/api/submit-attempt", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        article_id: article.id,
        choice: selectedOption,
        reading_time_seconds: inferenceTime,
        solving_time_seconds: solvingTime,
      }),
    });
    if (!res.ok) { alert("Could not save your answer. Please try again."); setSolvingTimerRunning(true); setSubmitting(false); return; }
    const info = await res.json();
    setAnswerInfo(info);
    setInferenceSubmitted(true);
    setSubmitting(false);
    if (typeof info.choice === "number") setSelectedOption(info.choice);
    if (typeof info.vrs_score === "number") applyVRS(info.vrs_score, user.id);

    await loadLeaderboard(article.id, article.is_free, user.id, isSubscribed, article.article_date);
    setShowLeaderboard(true);
    await loadProfileData(user);
    // CHANGE 4: trigger Q2 if article has it
    if (article.inference_question_2) {
      setShowQ2(true);
    }
  };

  // CHANGE 5: Q2 submit handler — checked on the server, no leaderboard writes
  const handleSubmitInference2 = async () => {
    if (submitting2 || inferenceSubmitted2) return;
    setSubmitting2(true);
    const info = await checkAnswer(article.id, 2, selectedOption2);
    setSubmitting2(false);
    if (!info) { alert("Could not check your answer. Please try again."); return; }
    setAnswerInfo2(info);
    setInferenceSubmitted2(true);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m + ":" + s.toString().padStart(2, "0");
  };

  const parseJSON = (str: any) => {
    if (!str) return null;
    try { return JSON.parse(str); } catch { return null; }
  };

  const paraAnalysis = parseJSON(article?.para_analysis);
  const wordMeanings = parseJSON(article?.word_meanings);
  const inferenceOptions = parseJSON(article?.inference_options) ?? article?.inference_options ?? [];
  const rawParas = article?.body?.split(/\r?\n\r?\n+/).filter((p: string) => p.trim()) ?? [];
  const paragraphs = rawParas.length > 0 ? rawParas : [article?.body ?? ""];
  const wordCount = getWordCount(article?.body);
  const fk = getFleschKincaid(article?.body);
  const fkLabel = fk ? getDifficultyFromScore(fk.score) : null;
  const hasInference = article?.inference_question && inferenceOptions.length > 0;
  // The inference test needs full access; locked readers would get an error from the server
  const canTest = hasInference && !accessDenied;
  const scanModeSentences: string[] = Array.isArray(article?.scan_mode_sentences)
    ? article.scan_mode_sentences
    : (parseJSON(article?.scan_mode_sentences) ?? []);
  const hasScanMode = scanModeSentences.length > 0;
  const scanIndex = useMemo(
    () => (scanMode && hasScanMode)
      ? buildScanIndex(paragraphs, scanModeSentences)
      : new Map<string, Set<number>>(),
    [scanMode, article?.id]
  );
  const currentTier = getVRSTier(vrsScore);
  // Start date of the subscriber's access window, shown when an article falls before it
  const windowLabel = windowFrom
    ? new Date(windowFrom + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : null;

  const getMedalColor = (rank: number) => {
    if (rank === 1) return "#FFD700";
    if (rank === 2) return "#C0C0C0";
    if (rank === 3) return "#CD7F32";
    return theme.subtext;
  };

  if (loading) return <ArticleSkeleton />;

  const paneH = isWide ? `calc(100vh - ${navH}px)` : undefined;
  const articleStyle: React.CSSProperties = isWide
    ? { maxWidth: 1320, margin: "0 auto", padding: "0 clamp(24px, 3vw, 40px)" }
    : { maxWidth: 700, margin: "0 auto" };
  const gridStyle: React.CSSProperties = isWide
    ? { display: "grid", gridTemplateColumns: "58fr 42fr", alignItems: "start", height: paneH }
    : {};
  const leftPaneStyle: React.CSSProperties = isWide
    ? { height: paneH, overflowY: "auto", padding: "48px 40px 120px 0", minWidth: 0, alignSelf: "start", scrollbarWidth: "thin", scrollbarColor: "#333 transparent", overscrollBehavior: "contain" }
    : { display: mobileView === "passage" ? "block" : "none", padding: "clamp(32px, 5vw, 64px) clamp(16px, 4vw, 40px) 80px" };
  const rightPaneStyle: React.CSSProperties = isWide
    ? { height: paneH, overflowY: "auto", padding: "48px 0 120px 40px", borderLeft: "1px solid " + theme.border, minWidth: 0, alignSelf: "start", scrollbarWidth: "thin", scrollbarColor: "#333 transparent", overscrollBehavior: "contain" }
    : { display: mobileView === "questions" ? "block" : "none", padding: "24px clamp(16px, 4vw, 40px) 80px" };

  if (!article) return (
    <div style={{ background: "#0A0A0A", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#F5F0E8", fontFamily: "Georgia, serif" }}>
      <div style={{ opacity: 0.4 }}>Article not found.</div>
    </div>
  );

  const LevelUpOverlay = () => (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.92)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", padding: "32px" }}
      onClick={() => setShowLevelUp(false)}>
      <div style={{ textAlign: "center", maxWidth: "420px" }}>
        <div style={{ fontSize: "5rem", marginBottom: "16px", filter: "drop-shadow(0 0 24px " + (levelUpTier?.color ?? "#C9A84C") + ")" }}>
          {levelUpTier?.icon}
        </div>
        <div style={{ color: levelUpTier?.color ?? "#C9A84C", fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.2em", fontFamily: "Inter, sans-serif", marginBottom: "12px" }}>
          TIER UNLOCKED
        </div>
        <div style={{ color: levelUpTier?.color ?? "#C9A84C", fontSize: "2.8rem", fontWeight: "700", fontFamily: "Inter, sans-serif", marginBottom: "16px" }}>
          {levelUpTier?.label}
        </div>
        <p style={{ color: "#F5F0E8", opacity: 0.7, lineHeight: 1.7, fontFamily: "Inter, sans-serif", fontSize: "0.95rem", marginBottom: "32px" }}>
          Your VARC Readiness Score has reached <strong style={{ color: levelUpTier?.color }}>{vrsScore}</strong>. You have levelled up. Keep reading.
        </p>
        <button onClick={downloadShareCard}
          style={{ background: levelUpTier?.color ?? "#C9A84C", color: "#0A0A0A", border: "none", padding: "12px 28px", borderRadius: "4px", cursor: "pointer", fontSize: "0.88rem", fontWeight: "700", fontFamily: "Inter, sans-serif", marginBottom: "16px", width: "100%" }}>
          Download Share Card
        </button>
        <div style={{ color: "#888", fontSize: "0.75rem", fontFamily: "Inter, sans-serif" }}>Tap anywhere to close</div>
      </div>
    </div>
  );

  const VRSBadgeCard = () => {
    const tier = getVRSTier(vrsScore);
    const tierFloor = tier.nextThreshold ? tier.nextThreshold - 300 : 900;
    const progressPct = tier.nextThreshold
      ? Math.min(100, Math.round(((vrsScore - tierFloor) / (tier.nextThreshold - tierFloor)) * 100))
      : 100;

    return (
      <div style={{ background: theme.cardBg, border: "1px solid " + tier.color + "44", borderRadius: "8px", padding: "20px", marginBottom: "20px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, right: 0, width: "80px", height: "80px", background: tier.glow, borderRadius: "0 8px 0 80px", pointerEvents: "none" }} />
        <div style={{ color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "16px", fontFamily: "Inter, sans-serif" }}>VARC READINESS SCORE</div>
        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "16px" }}>
          <div style={{ fontSize: "2.8rem", filter: "drop-shadow(0 0 8px " + tier.color + "88)", lineHeight: 1 }}>{tier.icon}</div>
          <div>
            <div style={{ color: tier.color, fontSize: "1.4rem", fontWeight: "700", fontFamily: "Inter, sans-serif", letterSpacing: "0.04em" }}>{tier.label}</div>
            <div style={{ color: theme.gold, fontSize: "1.8rem", fontWeight: "700", fontFamily: "Inter, sans-serif", lineHeight: 1.1 }}>{vrsScore}</div>
          </div>
        </div>
        {tier.nextThreshold && (
          <>
            <div style={{ background: theme.statBg, borderRadius: "4px", height: "4px", marginBottom: "6px" }}>
              <div style={{ background: tier.color, height: "4px", borderRadius: "4px", width: progressPct + "%", transition: "width 0.6s ease" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ fontSize: "0.68rem", color: theme.subtext, fontFamily: "Inter, sans-serif" }}>{tier.nextThreshold - vrsScore} pts to {tier.next}</div>
              <div style={{ fontSize: "0.68rem", color: theme.subtext, fontFamily: "Inter, sans-serif" }}>{progressPct}%</div>
            </div>
          </>
        )}
        {!tier.nextThreshold && (
          <div style={{ fontSize: "0.72rem", color: tier.color, fontFamily: "Inter, sans-serif", opacity: 0.8 }}>Maximum tier reached. Elite.</div>
        )}
        <button onClick={downloadShareCard}
          style={{ marginTop: "16px", width: "100%", background: "transparent", border: "1px solid " + tier.color + "66", color: tier.color, padding: "8px", borderRadius: "4px", cursor: "pointer", fontSize: "0.75rem", fontWeight: "600", fontFamily: "Inter, sans-serif", letterSpacing: "0.05em" }}>
          Share My Badge
        </button>
        {!isSubscribed && (
          <div style={{ marginTop: "12px", background: "#C9A84C11", border: "1px dashed #C9A84C44", borderRadius: "6px", padding: "10px 12px" }}>
            <div style={{ fontSize: "0.72rem", color: theme.gold, fontFamily: "Inter, sans-serif", lineHeight: 1.5 }}>
              Premium readers earn VRS 4× faster — 4 articles per day vs your 1. Your badge on the leaderboard is hidden until you subscribe.
            </div>
            <a href="/subscribe" style={{ display: "inline-block", marginTop: "8px", background: "#C9A84C", color: "#0A0A0A", padding: "5px 14px", borderRadius: "4px", textDecoration: "none", fontWeight: "600", fontSize: "0.72rem", fontFamily: "Inter, sans-serif" }}>Unlock Full VRS</a>
          </div>
        )}
      </div>
    );
  };

  const VRSExplainer = () => {
    const [vrsOpen, setVrsOpen] = useState(false);
    return (
      <div style={{ background: theme.cardBg, border: "1px solid #C9A84C22", borderRadius: "8px", marginBottom: "20px", overflow: "hidden" }}>
        <button onClick={() => setVrsOpen(o => !o)}
          style={{ width: "100%", background: "transparent", border: "none", cursor: "pointer", padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", color: theme.gold, fontFamily: "Inter, sans-serif" }}>
          <span style={{ fontSize: "0.68rem", fontWeight: "700", letterSpacing: "0.12em" }}>HOW IS VRS CALCULATED?</span>
          <span style={{ fontSize: "0.75rem", opacity: 0.6, transform: vrsOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s", display: "inline-block" }}>▾</span>
        </button>
        {vrsOpen && (
          <div style={{ padding: "0 16px 16px", borderTop: "1px solid #C9A84C1a" }}>
            <p style={{ color: theme.subtext, fontSize: "0.75rem", fontFamily: "Inter, sans-serif", lineHeight: 1.65, margin: "12px 0 14px" }}>
              VRS = <span style={{ color: theme.gold }}>Accuracy Points</span> + <span style={{ color: theme.gold }}>Volume Points</span> + <span style={{ color: theme.gold }}>Speed Bonus</span> (capped at 100)
            </p>
          </div>
        )}
      </div>
    );
  };

  const ProfilePanel = () => (
    <>
      <div onClick={() => setShowProfile(false)}
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
      <div style={{ position: "fixed", top: 0, right: 0, width: "min(380px, 100vw)", height: "100vh", background: isLightMode ? "#ffffff" : "#0d0d0d", borderLeft: "1px solid " + theme.border, zIndex: 201, overflowY: "auto", padding: "32px 28px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
          <div style={{ color: theme.gold, fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.15em", fontFamily: "Inter, sans-serif" }}>MY PROFILE</div>
          <button onClick={() => setShowProfile(false)} style={{ background: "transparent", border: "none", color: theme.subtext, cursor: "pointer", fontSize: "1.4rem", lineHeight: 1 }}>×</button>
        </div>
        <VRSBadgeCard />

        <div style={{ background: theme.cardBg, border: "1px solid #C9A84C22", borderRadius: "8px", padding: "20px", marginBottom: "20px" }}>
          <div style={{ color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "16px", fontFamily: "Inter, sans-serif" }}>OVERALL STANDING</div>
          {profileLoading ? (
            <div style={{ opacity: 0.3, fontSize: "0.78rem", color: theme.text, fontFamily: "Inter, sans-serif", textAlign: "center", padding: "12px 0" }}>Loading...</div>
          ) : profileData && profileData.overallRank ? (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", textAlign: "center" }}>
                <div style={{ background: theme.statBg, borderRadius: "6px", padding: "14px 6px" }}>
                  <div style={{ fontSize: "1.5rem", fontWeight: "700", color: theme.gold, fontFamily: "Inter, sans-serif" }}>#{profileData.overallRank}</div>
                  <div style={{ opacity: 0.4, fontSize: "0.6rem", marginTop: "3px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.06em" }}>RANK</div>
                  <div style={{ opacity: 0.3, fontSize: "0.58rem", marginTop: "2px", color: theme.text, fontFamily: "Inter, sans-serif" }}>of {profileData.overallTotal}</div>
                </div>
                <div style={{ background: theme.statBg, borderRadius: "6px", padding: "14px 6px" }}>
                  <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#5a9e5a", fontFamily: "Inter, sans-serif" }}>{profileData.overallCorrect}</div>
                  <div style={{ opacity: 0.4, fontSize: "0.6rem", marginTop: "3px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.06em" }}>CORRECT</div>
                </div>
                <div style={{ background: theme.statBg, borderRadius: "6px", padding: "14px 6px" }}>
                  <div style={{ fontSize: "1.5rem", fontWeight: "700", color: theme.text, fontFamily: "Inter, sans-serif" }}>{profileData.overallArticles}</div>
                  <div style={{ opacity: 0.4, fontSize: "0.6rem", marginTop: "3px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.06em" }}>ATTEMPTED</div>
                </div>
              </div>
              <div style={{ marginTop: "10px", fontSize: "0.65rem", color: theme.subtext, fontFamily: "Inter, sans-serif", opacity: 0.5, textAlign: "center" }}>
                Ranked by correct answers · ties broken by avg reading speed
              </div>
            </>
          ) : (
            <div style={{ opacity: 0.35, fontSize: "0.78rem", color: theme.text, fontFamily: "Inter, sans-serif", textAlign: "center", padding: "12px 0" }}>
              Complete your first article to see your rank.
            </div>
          )}
        </div>

        <div style={{ background: theme.cardBg, border: "1px solid " + theme.border, borderRadius: "8px", padding: "20px", marginBottom: "20px" }}>
          <div style={{ color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "12px", fontFamily: "Inter, sans-serif" }}>DISPLAY NAME</div>
          {editingName ? (
            <div style={{ display: "flex", gap: "8px" }}>
              <input value={nameInput} onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && saveDisplayName()}
                style={{ flex: 1, background: theme.bg, border: "1px solid " + theme.border, color: theme.text, padding: "8px 12px", borderRadius: "4px", fontSize: "0.9rem", fontFamily: "Inter, sans-serif" }}
                autoFocus />
              <button onClick={saveDisplayName} disabled={savingName}
                style={{ background: theme.gold, color: "#0A0A0A", border: "none", padding: "8px 14px", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem", fontWeight: "600", fontFamily: "Inter, sans-serif" }}>
                {savingName ? "..." : "Save"}
              </button>
              <button onClick={() => { setEditingName(false); setNameInput(displayName); }}
                style={{ background: "transparent", border: "1px solid " + theme.border, color: theme.subtext, padding: "8px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem", fontFamily: "Inter, sans-serif" }}>
                Cancel
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: "600", color: theme.text, fontFamily: "Inter, sans-serif" }}>{displayName}</div>
              <button onClick={() => setEditingName(true)}
                style={{ background: "transparent", border: "1px solid " + theme.border, color: theme.subtext, padding: "5px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "0.75rem", fontFamily: "Inter, sans-serif" }}>
                Edit
              </button>
            </div>
          )}
          <div style={{ opacity: 0.45, fontSize: "0.75rem", marginTop: "8px", color: theme.text, fontFamily: "Inter, sans-serif" }}>Visible on the leaderboard</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
          <div style={{ background: theme.cardBg, border: "1px solid " + theme.border, borderRadius: "8px", padding: "16px", textAlign: "center" }}>
            <div style={{ fontSize: "1.8rem", fontWeight: "700", color: theme.gold, fontFamily: "Inter, sans-serif" }}>{streak}</div>
            <div style={{ opacity: 0.5, fontSize: "0.7rem", marginTop: "4px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.08em" }}>DAY STREAK</div>
          </div>
          <div style={{ background: theme.cardBg, border: "1px solid " + theme.border, borderRadius: "8px", padding: "16px", textAlign: "center" }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", color: isSubscribed ? "#5a9e5a" : "#e07070", fontFamily: "Inter, sans-serif" }}>{isSubscribed ? "Active" : "Inactive"}</div>
            <div style={{ opacity: 0.5, fontSize: "0.7rem", marginTop: "4px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.08em" }}>SUBSCRIPTION</div>
            {subscriptionExpiry && isSubscribed && (
              <div style={{ opacity: 0.5, fontSize: "0.65rem", marginTop: "4px", color: theme.text, fontFamily: "Inter, sans-serif" }}>Expires {subscriptionExpiry}</div>
            )}
          </div>
        </div>
        {profileLoading ? (
          <div style={{ textAlign: "center", padding: "40px", opacity: 0.4, fontSize: "0.85rem", fontFamily: "Inter, sans-serif", color: theme.text }}>Loading stats...</div>
        ) : profileData ? (
          <>
            <div style={{ background: theme.cardBg, border: "1px solid " + theme.border, borderRadius: "8px", padding: "20px", marginBottom: "16px" }}>
              <div style={{ color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "16px", fontFamily: "Inter, sans-serif" }}>READING PERFORMANCE</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "1.4rem", fontWeight: "700", color: theme.gold, fontFamily: "Inter, sans-serif" }}>{profileData.allTimeAvg ? formatTime(profileData.allTimeAvg) : "---"}</div>
                  <div style={{ opacity: 0.45, fontSize: "0.65rem", marginTop: "4px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.06em" }}>ALL TIME AVG</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "1.4rem", fontWeight: "700", color: theme.gold, fontFamily: "Inter, sans-serif" }}>{profileData.weekAvg ? formatTime(profileData.weekAvg) : "---"}</div>
                  <div style={{ opacity: 0.45, fontSize: "0.65rem", marginTop: "4px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.06em" }}>THIS WEEK AVG</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div style={{ background: theme.statBg, borderRadius: "6px", padding: "12px", textAlign: "center" }}>
                  <div style={{ fontSize: "1.2rem", fontWeight: "700", color: theme.text, fontFamily: "Inter, sans-serif" }}>{profileData.totalArticles}</div>
                  <div style={{ opacity: 0.4, fontSize: "0.65rem", marginTop: "2px", color: theme.text, fontFamily: "Inter, sans-serif" }}>TOTAL READ</div>
                </div>
                <div style={{ background: theme.statBg, borderRadius: "6px", padding: "12px", textAlign: "center" }}>
                  <div style={{ fontSize: "1.2rem", fontWeight: "700", color: theme.text, fontFamily: "Inter, sans-serif" }}>{profileData.thisWeekCount}</div>
                  <div style={{ opacity: 0.4, fontSize: "0.65rem", marginTop: "2px", color: theme.text, fontFamily: "Inter, sans-serif" }}>THIS WEEK</div>
                </div>
              </div>
            </div>
            {profileData.genres.length > 0 && (
              <div style={{ background: theme.cardBg, border: "1px solid " + theme.border, borderRadius: "8px", padding: "20px", marginBottom: "16px" }}>
                <div style={{ color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "16px", fontFamily: "Inter, sans-serif" }}>TOP GENRES</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {profileData.genres.map((g: any, i: number) => {
                    const maxCount = profileData.genres[0].count;
                    const pct = Math.round((g.count / maxCount) * 100);
                    return (
                      <div key={g.genre}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                          <span style={{ fontSize: "0.8rem", color: theme.text, fontFamily: "Inter, sans-serif" }}>{g.genre}</span>
                          <span style={{ fontSize: "0.75rem", color: theme.subtext, fontFamily: "Inter, sans-serif" }}>{g.count} · avg {formatTime(g.avgTime)}</span>
                        </div>
                        <div style={{ background: theme.statBg, borderRadius: "4px", height: "4px" }}>
                          <div style={{ background: i === 0 ? theme.gold : theme.gold + "88", height: "4px", borderRadius: "4px", width: pct + "%", transition: "width 0.5s" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {profileData.totalArticles === 0 && (
              <div style={{ background: theme.cardBg, border: "1px dashed " + theme.border, borderRadius: "8px", padding: "24px", textAlign: "center", opacity: 0.5 }}>
                <div style={{ fontSize: "0.85rem", color: theme.text, fontFamily: "Inter, sans-serif" }}>No reading data yet.</div>
                <div style={{ fontSize: "0.75rem", color: theme.text, fontFamily: "Inter, sans-serif", marginTop: "6px" }}>Read an article for 30+ seconds to start tracking.</div>
              </div>
            )}
          </>
        ) : null}
        <button onClick={() => setIsLightMode(m => !m)}
          style={{ width: "100%", background: "transparent", border: "1px solid " + theme.border, color: theme.subtext, padding: "12px", borderRadius: "6px", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", marginTop: "8px" }}>
          Switch to {isLightMode ? "dark" : "light"} theme
        </button>
        <button onClick={async () => { await supabase.auth.signOut(); window.location.href = "/"; }}
          style={{ width: "100%", background: "transparent", border: "1px solid " + theme.border, color: theme.subtext, padding: "12px", borderRadius: "6px", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", marginTop: "8px" }}>
          Sign Out
        </button>
      </div>
    </>
  );

  const LeaderboardPanel = () => (
    <div style={{ background: theme.cardBg, border: "1px solid #C9A84C44", borderRadius: "8px", padding: "16px", marginTop: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.12em" }}>LEADERBOARD</div>
        {isSubscribed && overallLeaderboard.length > 0 && (
          <div style={{ display: "flex", gap: "6px" }}>
            {[["article", "This Article"], ["overall", "Overall"]].map(([tab, label]) => (
              <button key={tab} onClick={() => setLeaderboardTab(tab)}
                style={{ background: leaderboardTab === tab ? "#C9A84C22" : "transparent", border: leaderboardTab === tab ? "1px solid #C9A84C" : "1px solid #333", color: leaderboardTab === tab ? theme.gold : theme.subtext, padding: "4px 12px", borderRadius: "20px", cursor: "pointer", fontSize: "0.7rem", fontFamily: "Inter, sans-serif" }}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {userRank && (
        <div style={{ background: isLightMode ? "#fffdf5" : "#1a1a09", border: "1px solid #C9A84C44", borderRadius: "6px", padding: "12px 14px", marginBottom: "14px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "8px", alignItems: "center" }}>
          <div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: "0.72rem", color: theme.gold, marginBottom: "2px" }}>YOUR RANK</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "bold", color: theme.gold }}>#{userRank}</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: "0.72rem", color: theme.subtext, marginBottom: "2px" }}>TIME</div>
            <div style={{ fontWeight: "bold", color: theme.text }}>{formatTime(inferenceTime)}</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: "0.72rem", color: theme.subtext, marginBottom: "2px" }}>ANSWER</div>
            <div style={{ fontWeight: "bold", color: answerInfo?.correct ? "#5a9e5a" : "#c96a4a" }}>
              {answerInfo?.correct ? "Correct" : "Wrong"}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: "0.72rem", color: theme.subtext, marginBottom: "2px" }}>PERCENTILE</div>
            <div style={{ fontSize: "1.2rem", fontWeight: "bold", color: theme.gold }}>{userPercentile}%ile</div>
          </div>
        </div>
      )}
      {leaderboardTab === "article" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "28px 1fr 52px 28px", gap: "6px", padding: "6px 8px", opacity: 0.4, fontSize: "0.62rem", letterSpacing: "0.1em", fontFamily: "Inter, sans-serif" }}>
            <div>#</div><div>USER</div><div style={{ textAlign: "center" }}>TIME</div><div style={{ textAlign: "center" }}>ANS</div>
          </div>
          {leaderboard.slice(0, 10).map((entry, i) => {
            const isMe = user && entry.user_id === user.id;
            const vrsInfo = leaderboardVRS[entry.user_id];
            const entryTier = vrsInfo && vrsInfo.subscribed ? getVRSTier(vrsInfo.vrs) : null;
            return (
              <div key={entry.user_id} style={{ display: "grid", gridTemplateColumns: "28px 1fr 52px 28px", gap: "6px", padding: "10px 8px", background: isMe ? (isLightMode ? "#fffdf5" : "#1a1a09") : "transparent", borderRadius: "4px", alignItems: "center", borderBottom: i < leaderboard.slice(0, 10).length - 1 ? "1px solid " + theme.divider : "none" }}>
                <div style={{ fontWeight: "bold", color: getMedalColor(entry.rank), fontSize: entry.rank <= 3 ? "0.95rem" : "0.82rem" }}>
                  {"#" + entry.rank}
                </div>
                <div style={{ fontFamily: "Inter, sans-serif", fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "5px", minWidth: 0 }}>
                  {entryTier ? (
                    <span title={entryTier.label} style={{ color: entryTier.color, fontSize: "0.8rem", flexShrink: 0 }}>{entryTier.icon}</span>
                  ) : vrsInfo && !vrsInfo.subscribed ? (
                    <span title="Subscribe to show badge" style={{ fontSize: "0.72rem", opacity: 0.35, flexShrink: 0 }}>🔒</span>
                  ) : null}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {entry.display_name} {isMe && <span style={{ color: theme.gold, fontSize: "0.62rem" }}>(you)</span>}
                  </span>
                </div>
                <div style={{ textAlign: "center", fontFamily: "Inter, sans-serif", fontSize: "0.8rem", opacity: 0.8 }}>{formatTime(entry.reading_time_seconds)}</div>
                <div style={{ textAlign: "center", color: entry.inference_correct ? "#5a9e5a" : "#c96a4a", fontSize: "0.8rem" }}>
                  {entry.inference_correct ? "✓" : "✗"}
                </div>
              </div>
            );
          })}
          {leaderboard.length === 0 && (
            <div style={{ textAlign: "center", padding: "24px", opacity: 0.4, fontSize: "0.85rem", fontFamily: "Inter, sans-serif" }}>Be the first on this leaderboard!</div>
          )}
        </div>
      )}
      {leaderboardTab === "overall" && isSubscribed && (
        <div>
          <div style={{ marginBottom: "10px", fontSize: "0.72rem", opacity: 0.5, fontFamily: "Inter, sans-serif" }}>
            Ranked by most correct answers, then fastest average reading time. Minimum 2 articles required.
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "28px 1fr 36px 28px 52px", gap: "6px", padding: "6px 8px", opacity: 0.4, fontSize: "0.62rem", letterSpacing: "0.1em", fontFamily: "Inter, sans-serif" }}>
            <div>#</div><div>USER</div><div style={{ textAlign: "center" }}>ART</div><div style={{ textAlign: "center" }}>+</div><div style={{ textAlign: "center" }}>AVG</div>
          </div>
          {overallLeaderboard.slice(0, 10).map((entry, i) => {
            const isMe = user && entry.user_id === user.id;
            const vrsInfo = leaderboardVRS[entry.user_id];
            const entryTier = vrsInfo && vrsInfo.subscribed ? getVRSTier(vrsInfo.vrs) : null;
            return (
              <div key={entry.user_id} style={{ display: "grid", gridTemplateColumns: "28px 1fr 36px 28px 52px", gap: "6px", padding: "10px 8px", background: isMe ? (isLightMode ? "#fffdf5" : "#1a1a09") : "transparent", borderRadius: "4px", alignItems: "center", borderBottom: i < overallLeaderboard.slice(0, 10).length - 1 ? "1px solid " + theme.divider : "none" }}>
                <div style={{ fontWeight: "bold", color: getMedalColor(entry.rank), fontSize: "0.85rem" }}>{"#" + entry.rank}</div>
                <div style={{ fontFamily: "Inter, sans-serif", fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "5px", minWidth: 0 }}>
                  {entryTier && <span style={{ color: entryTier.color, fontSize: "0.8rem", flexShrink: 0 }}>{entryTier.icon}</span>}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {entry.display_name} {isMe && <span style={{ color: theme.gold, fontSize: "0.62rem" }}>(you)</span>}
                  </span>
                </div>
                <div style={{ textAlign: "center", fontFamily: "Inter, sans-serif", fontSize: "0.8rem", opacity: 0.8 }}>{entry.articles}</div>
                <div style={{ textAlign: "center", color: "#5a9e5a", fontFamily: "Inter, sans-serif", fontSize: "0.8rem" }}>{entry.correct}</div>
                <div style={{ textAlign: "center", fontFamily: "Inter, sans-serif", fontSize: "0.8rem", opacity: 0.8 }}>{formatTime(entry.avgTime)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const AnalysisBlock = ({ isFreeUser }: { isFreeUser: boolean }) => (
    <div style={{ marginTop: "64px", borderTop: "1px solid " + theme.divider, paddingTop: "48px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "40px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.15em", marginBottom: "6px" }}>{isFreeUser ? "FREE" : "PREMIUM"} ANALYSIS</div>
          <h2 style={{ fontFamily: "Merriweather, Georgia, serif", fontSize: "1.3rem", fontWeight: "400", color: theme.text, margin: 0 }}>Deep Dive</h2>
        </div>
        <button onClick={handleToggleAnalysis} style={{ background: "transparent", color: theme.gold, border: "1px solid " + theme.gold, padding: "9px 20px", borderRadius: "4px", cursor: "pointer", fontSize: "0.82rem", fontWeight: "600", fontFamily: "Inter, sans-serif", letterSpacing: "0.02em" }}>
          {showAnalysis ? "Hide Analysis" : "Show Full Analysis"}
        </button>
      </div>
      {showAnalysis && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {article.author_tone && (
            <div style={{ background: theme.cardBg, border: "1px solid " + theme.cardBorder, borderRadius: "8px", padding: "28px" }}>
              <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.15em", marginBottom: "16px" }}>AUTHOR TONE</div>
              <span style={{ background: "#C9A84C22", border: "1px solid " + theme.gold, color: theme.gold, padding: "6px 16px", borderRadius: "4px", fontSize: "0.95rem", fontWeight: "600", display: "inline-block", marginBottom: "12px", fontFamily: "Inter, sans-serif" }}>{article.author_tone}</span>
              {article.tone_explanation && <p style={{ opacity: 0.7, lineHeight: 1.7, fontSize: "0.92rem", margin: 0, color: theme.text, fontFamily: "Inter, sans-serif" }}>{article.tone_explanation}</p>}
            </div>
          )}
          {article.passage_conclusion && (
            <div style={{ background: theme.cardBg, border: "1px solid " + theme.cardBorder, borderRadius: "8px", padding: "28px" }}>
              <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.15em", marginBottom: "16px" }}>PASSAGE CONCLUSION</div>
              <p style={{ opacity: 0.8, lineHeight: 1.75, fontSize: "0.95rem", margin: 0, color: theme.text, fontFamily: "Merriweather, Georgia, serif" }}>{article.passage_conclusion}</p>
            </div>
          )}
          {paraAnalysis && paraAnalysis.length > 0 && (
            <div style={{ background: theme.cardBg, border: "1px solid " + theme.cardBorder, borderRadius: "8px", padding: "28px" }}>
              <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.15em", marginBottom: "20px" }}>PARAGRAPH BREAKDOWN</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {paraAnalysis.map((item: any, i: number) => (
                  <div key={i} style={{ display: "flex", gap: "16px", padding: "12px 0", borderBottom: i < paraAnalysis.length - 1 ? "1px solid " + theme.rowBorder : "none" }}>
                    <div style={{ width: "28px", height: "28px", background: "#C9A84C22", border: "1px solid #C9A84C44", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: theme.gold, fontSize: "0.72rem", flexShrink: 0, fontFamily: "Inter, sans-serif", fontWeight: "600" }}>{i + 1}</div>
                    <div style={{ paddingTop: "4px", opacity: 0.82, lineHeight: 1.65, fontSize: "0.9rem", color: theme.text, fontFamily: "Inter, sans-serif" }}>{item.idea}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {wordMeanings && wordMeanings.length > 0 && (
            <div style={{ background: theme.cardBg, border: "1px solid " + theme.cardBorder, borderRadius: "8px", padding: "28px" }}>
              <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.15em", marginBottom: "20px" }}>DIFFICULT WORDS</div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {wordMeanings.map((item: any, i: number) => (
                  <div key={i} style={{ display: "flex", gap: "20px", padding: "14px 0", borderBottom: i < wordMeanings.length - 1 ? "1px solid " + theme.rowBorder : "none", alignItems: "baseline" }}>
                    <div style={{ minWidth: "150px", color: theme.gold, fontStyle: "italic", fontFamily: "Merriweather, Georgia, serif", fontSize: "0.95rem" }}>{item.word}</div>
                    <div style={{ opacity: 0.72, fontSize: "0.88rem", color: theme.text, fontFamily: "Inter, sans-serif", lineHeight: 1.55 }}>{item.meaning}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {!article.author_tone && !article.passage_conclusion && (!paraAnalysis || paraAnalysis.length === 0) && (!wordMeanings || wordMeanings.length === 0) && (
            <div style={{ background: theme.cardBg, border: "1px dashed " + theme.border, borderRadius: "8px", padding: "32px", textAlign: "center", opacity: 0.5, color: theme.text, fontFamily: "Inter, sans-serif" }}>Analysis for this article is being prepared. Check back soon!</div>
          )}
          {isFreeUser && (
            <div style={{ background: theme.cardBg, border: "1px solid #C9A84C33", borderRadius: "8px", padding: "28px", textAlign: "center" }}>
              <div style={{ color: theme.gold, marginBottom: "8px", fontSize: "0.9rem", fontWeight: "600", fontFamily: "Inter, sans-serif" }}>Enjoying the analysis?</div>
              <p style={{ opacity: 0.6, marginBottom: "20px", lineHeight: 1.6, color: theme.text, fontSize: "0.85rem", fontFamily: "Inter, sans-serif" }}>Subscribe to unlock 3 more articles and full analysis every day.</p>
              <a href="/subscribe" style={{ background: theme.gold, color: "#0A0A0A", padding: "10px 24px", borderRadius: "4px", textDecoration: "none", fontWeight: "600", fontSize: "0.85rem" }}>Subscribe from ₹29</a>
            </div>
          )}
          {!isFreeUser && (
            <>
              <div style={{ background: theme.cardBg, border: "1px solid " + theme.cardBorder, borderRadius: "8px", padding: "28px" }}>
                <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.15em", marginBottom: "14px" }}>YOUR READING STATS</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", textAlign: "center" }}>
                  <div><div style={{ fontSize: "1.5rem", fontWeight: "700", color: theme.gold, fontFamily: "Inter, sans-serif" }}>{formatTime(readingTime)}</div><div style={{ opacity: 0.45, fontSize: "0.72rem", marginTop: "4px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.05em" }}>TIME SPENT</div></div>
                  <div><div style={{ fontSize: "1.5rem", fontWeight: "700", color: theme.gold, fontFamily: "Inter, sans-serif" }}>{article.estimated_read_time}m</div><div style={{ opacity: 0.45, fontSize: "0.72rem", marginTop: "4px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.05em" }}>ESTIMATED</div></div>
                  <div><div style={{ fontSize: "1.5rem", fontWeight: "700", color: theme.gold, fontFamily: "Inter, sans-serif" }}>{streak}d</div><div style={{ opacity: 0.45, fontSize: "0.72rem", marginTop: "4px", color: theme.text, fontFamily: "Inter, sans-serif", letterSpacing: "0.05em" }}>STREAK</div></div>
                </div>
                <div style={{ marginTop: "20px", background: theme.statBg, borderRadius: "4px", height: "3px" }}>
                  <div style={{ background: theme.gold, height: "3px", borderRadius: "4px", width: Math.min(100, Math.round((readingTime / (article.estimated_read_time * 60)) * 100)) + "%", transition: "width 1s" }} />
                </div>
              </div>
              <div style={{ background: theme.cardBg, border: "1px solid " + theme.cardBorder, borderRadius: "8px", padding: "28px" }}>
                <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.15em", marginBottom: "14px" }}>COMPREHENSION CHECK</div>
                <p style={{ opacity: 0.6, marginBottom: "18px", fontSize: "0.88rem", color: theme.text, fontFamily: "Inter, sans-serif", lineHeight: 1.5 }}>How well did you understand the passage?</p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {["Struggled", "Okay", "Good", "Excellent"].map(opt => (
                    <button key={opt} onClick={() => setQuizAnswer(opt)} style={{ background: quizAnswer === opt ? theme.quizActive : theme.quizInactive, border: "1px solid " + (quizAnswer === opt ? theme.gold : theme.quizBorderInactive), color: quizAnswer === opt ? theme.gold : theme.text, padding: "9px 18px", borderRadius: "6px", cursor: "pointer", fontSize: "0.82rem", fontFamily: "Inter, sans-serif", fontWeight: quizAnswer === opt ? "600" : "400" }}>{opt}</button>
                  ))}
                </div>
                {quizAnswer && (
                  <p style={{ marginTop: "16px", opacity: 0.85, fontSize: "0.85rem", color: theme.gold, fontFamily: "Inter, sans-serif", lineHeight: 1.55 }}>
                    {quizAnswer === "Excellent" ? "Amazing! You are building serious RC skills." : quizAnswer === "Good" ? "Solid. Read the para analysis to reinforce." : quizAnswer === "Okay" ? "Re-read the analysis, it will click." : "Do not worry, this genre takes practice."}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;1,400&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      <style>{`
        body { margin: 0; }
        .check-svg circle, .check-svg path { stroke-dasharray: 1; stroke-dashoffset: 1; }
        .check-svg circle { animation: drawStroke 0.6s ease forwards; }
        .check-svg path { animation: drawStroke 0.4s ease 0.55s forwards; }
        @keyframes drawStroke { to { stroke-dashoffset: 0; } }
        @media (prefers-reduced-motion: reduce) {
          .check-svg circle, .check-svg path { animation: none; stroke-dashoffset: 0; }
        }
      `}</style>
      {/* Reading progress: a thin gold line that fills as the reader scrolls */}
      <div aria-hidden="true" style={{ position: "fixed", top: 0, left: 0, right: 0, height: "2px", background: "#C9A84C", transform: `scaleX(${scrollProgress})`, transformOrigin: "left", zIndex: 200, transition: "transform 0.15s linear" }} />

      {showLevelUp && levelUpTier && <LevelUpOverlay />}

      <main style={{ background: theme.bg, color: theme.text, fontFamily: "'Inter', sans-serif", minHeight: "100vh", transition: "background 0.3s, color 0.3s" }}>
        <style>{`
          .ad-read-links { display: flex; gap: 18px; align-items: center; }
          .ad-read-links a { color: ${theme.subtext}; text-decoration: none; font-size: 0.8rem; font-family: 'Inter', sans-serif; }
          .ad-read-links a:hover { color: ${theme.gold}; }
          @media (max-width: 760px) { .ad-read-links { display: none; } }
        `}</style>
        <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderBottom: "1px solid " + theme.border, position: "sticky", top: 0, background: theme.navBg, zIndex: 100, transition: "background 0.3s, border-color 0.3s", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "22px" }}>
            <a href="/" style={{ display: "flex", alignItems: "center" }}>
              <img src="/logo.png" alt="Articles Daily+" style={{ height: "32px", width: "auto", display: "block" }} />
            </a>
            <div className="ad-read-links">
              <a href="/#features">Features</a>
              <a href="/#pricing">Pricing</a>
              <a href="/#testimonials">Testimonials</a>
              <a href="/#faq">FAQ</a>
              <a href="/#feedback">Feedback</a>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <a href="/articles" style={{ color: theme.gold, textDecoration: "none", fontSize: "0.8rem", fontWeight: "500", padding: "5px 4px" }}>← Articles</a>
            {isAdmin && <span style={{ background: "#1a1a2a", color: "#8888ff", padding: "4px 12px", borderRadius: "20px", fontSize: "0.72rem", border: "1px solid #8888ff44", fontWeight: "500" }}>Admin</span>}
            <div style={{ background: "#131309", border: "1px solid #C9A84C44", padding: "5px 12px", borderRadius: "20px", fontSize: "0.72rem", color: theme.gold, fontWeight: "600", letterSpacing: "0.03em" }}>
              CAT {daysUntilCAT}d
            </div>
            <div style={{ background: theme.cardBg, border: "1px solid " + theme.border, padding: "5px 12px", borderRadius: "20px", fontSize: "0.72rem", color: timerRunning ? theme.subtext : theme.gold, fontWeight: timerRunning ? "400" : "600" }}>
              {formatTime(readingTime)}{!timerRunning && readingTime > 0 ? " ✓" : ""}
            </div>
            {user && streak > 0 && !isAdmin && (
              <div style={{ background: "#1a1a0a", border: "1px solid #C9A84C44", padding: "5px 12px", borderRadius: "20px", fontSize: "0.72rem", color: theme.gold }}>
                {streak}d 🔥
              </div>
            )}
            {userRank && (
              <div style={{ background: "#C9A84C22", border: "1px solid #C9A84C44", padding: "5px 12px", borderRadius: "20px", fontSize: "0.72rem", color: theme.gold, fontWeight: "600" }}>
                #{userRank} {userPercentile}%ile
              </div>
            )}
            {user ? (
              <button
                onClick={() => { setShowProfile(true); loadProfileData(user); }}
                style={{ background: "#C9A84C22", border: "1px solid #C9A84C44", color: theme.gold, padding: "5px 14px", borderRadius: "20px", fontSize: "0.72rem", cursor: "pointer", fontFamily: "'Inter', sans-serif", fontWeight: "600" }}>
                Profile
              </button>
            ) : (
              <a href="/login" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "5px 14px", borderRadius: "20px", fontSize: "0.72rem", textDecoration: "none", fontFamily: "'Inter', sans-serif", fontWeight: "600" }}>
                Log in
              </a>
            )}
          </div>
        </nav>

        {showProfile && <ProfilePanel />}

        <article style={articleStyle}>
          {/* Mobile and tablet: sticky Passage | Questions switcher, under the navbar */}
          {!isWide && (
            <div style={{ position: "sticky", top: navH, zIndex: 90, background: theme.bg, borderBottom: "1px solid " + theme.border, padding: "10px clamp(16px, 4vw, 40px)", display: "flex", gap: "8px" }}>
              {(["passage", "questions"] as const).map(v => (
                <button key={v} onClick={() => switchView(v)} style={{ flex: 1, padding: "10px", borderRadius: "6px", border: "1px solid " + (mobileView === v ? "#C9A84C" : theme.border), background: mobileView === v ? "#C9A84C" : "transparent", color: mobileView === v ? "#0A0A0A" : theme.subtext, fontFamily: "Inter, sans-serif", fontSize: "0.85rem", fontWeight: "600", cursor: "pointer" }}>
                  {v === "passage" ? "Passage" : "Questions"}
                </button>
              ))}
            </div>
          )}

          <div style={gridStyle}>
          <div ref={leftPaneRef} onScroll={handleLeftScroll} style={leftPaneStyle}>
          <div style={{ display: "flex", gap: "8px", marginBottom: "28px", flexWrap: "wrap" }}>
            <span style={{ background: article.is_free ? (isLightMode ? "#e8f5e8" : "#0f1f0f") : (isLightMode ? "#fff8e6" : "#131309"), color: article.is_free ? "#4a8e4a" : theme.gold, border: "1px solid " + (article.is_free ? "#4a8e4a44" : "#C9A84C44"), padding: "3px 10px", borderRadius: "4px", fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.08em" }}>{article.is_free ? "FREE" : "PREMIUM"}</span>
            {article.is_free && !isSubscribed && !isAdmin && !freeExpired && article.article_date && (
              <FreeCountdown articleDate={article.article_date} />
            )}
            <span style={{ background: theme.tagBg, color: theme.tagColor, border: "1px solid " + theme.tagBorder, padding: "3px 10px", borderRadius: "4px", fontSize: "0.68rem", letterSpacing: "0.05em" }}>{article.genre?.toUpperCase()}</span>
            <span style={{ background: theme.tagBg, color: theme.tagColor, border: "1px solid " + theme.tagBorder, padding: "3px 10px", borderRadius: "4px", fontSize: "0.68rem" }}>{article.estimated_read_time} min</span>
            {fkLabel && (
              <span style={{ background: theme.tagBg, color: fkLabel.color, border: "1px solid " + fkLabel.color + "44", padding: "3px 10px", borderRadius: "4px", fontSize: "0.68rem", fontWeight: "600" }}>
                {fkLabel.label}
              </span>
            )}
          </div>

          <h1 style={{ fontFamily: "'Merriweather', Georgia, serif", fontSize: "clamp(1.4rem, 4vw, 2rem)", fontWeight: "700", lineHeight: 1.35, marginBottom: "32px", color: theme.text, letterSpacing: "-0.01em" }}>{article.title}</h1>
          <div style={{ borderTop: "1px solid " + theme.divider, marginBottom: "32px" }} />

          {hasScanMode && (
            <div style={{ marginBottom: "28px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              {isSubscribed || isAdmin ? (
                <>
                  <p style={{ margin: 0, fontSize: "0.75rem", color: theme.subtext, fontFamily: "Inter, sans-serif", lineHeight: 1.5 }}>
                    {scanMode ? "Highlighting the key sentences in each paragraph. Skim those first." : "Scan Mode highlights the 2-3 most important sentences in every paragraph."}
                  </p>
                  <button onClick={() => setScanMode(m => !m)}
                    style={{ background: scanMode ? theme.gold : "transparent", color: scanMode ? "#0A0A0A" : theme.gold, border: "1px solid " + theme.gold, padding: "6px 16px", borderRadius: "4px", cursor: "pointer", fontSize: "0.75rem", fontWeight: "600", fontFamily: "Inter, sans-serif", letterSpacing: "0.05em", whiteSpace: "nowrap", transition: "all 0.2s" }}>
                    {scanMode ? "Exit Scan Mode" : "Scan Mode"}
                  </button>
                </>
              ) : (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", background: theme.cardBg, border: "1px solid #C9A84C22", borderRadius: "6px", padding: "10px 16px", gap: "12px", flexWrap: "wrap" }}>
                  <p style={{ margin: 0, fontSize: "0.78rem", color: theme.subtext, fontFamily: "Inter, sans-serif" }}>
                    <span style={{ color: theme.gold, fontWeight: "600" }}>Scan Mode</span> — found {scanModeSentences.length} key insights in this article. Subscribe to unlock.
                  </p>
                  <a href="/subscribe" style={{ background: theme.gold, color: "#0A0A0A", padding: "5px 16px", borderRadius: "4px", textDecoration: "none", fontWeight: "600", fontSize: "0.75rem", fontFamily: "Inter, sans-serif", whiteSpace: "nowrap" }}>Unlock</a>
                </div>
              )}
            </div>
          )}

          {/* Reading toolbar: text size and passage theme */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap", background: theme.cardBg, border: "1px solid " + theme.border, borderRadius: "8px", padding: "6px 8px", marginBottom: "28px", position: isWide ? "sticky" : "static", top: 0, zIndex: 5 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <button aria-label="Smaller text" onClick={() => changeFont(-0.1)} disabled={fontScale <= 0.9} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid " + theme.border, background: "transparent", color: fontScale <= 0.9 ? theme.border : theme.text, cursor: fontScale <= 0.9 ? "default" : "pointer", fontFamily: "Inter, sans-serif", fontSize: "0.8rem" }}>A−</button>
              <span style={{ fontSize: "0.7rem", color: theme.subtext, minWidth: "40px", textAlign: "center", fontFamily: "Inter, sans-serif" }}>{Math.round(fontScale * 100)}%</span>
              <button aria-label="Larger text" onClick={() => changeFont(0.1)} disabled={fontScale >= 1.3} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid " + theme.border, background: "transparent", color: fontScale >= 1.3 ? theme.border : theme.text, cursor: fontScale >= 1.3 ? "default" : "pointer", fontFamily: "Inter, sans-serif", fontSize: "0.95rem" }}>A+</button>
            </div>
            <div style={{ display: "flex", gap: "4px", background: theme.statBg, borderRadius: "6px", padding: "3px" }}>
              <button onClick={() => changePaper(false)} style={{ padding: "5px 12px", borderRadius: "4px", border: "none", background: !paperTheme ? "#C9A84C" : "transparent", color: !paperTheme ? "#0A0A0A" : theme.subtext, cursor: "pointer", fontFamily: "Inter, sans-serif", fontSize: "0.75rem", fontWeight: "600" }}>Obsidian</button>
              <button onClick={() => changePaper(true)} style={{ padding: "5px 12px", borderRadius: "4px", border: "none", background: paperTheme ? "#C9A84C" : "transparent", color: paperTheme ? "#0A0A0A" : theme.subtext, cursor: "pointer", fontFamily: "Inter, sans-serif", fontSize: "0.75rem", fontWeight: "600" }}>Warm Paper</button>
            </div>
          </div>

          <div ref={articleBodyRef} style={{ fontFamily: "'Merriweather', Georgia, serif", lineHeight: 1.8, fontSize: `calc(clamp(0.95rem, 2.5vw, 1.1rem) * ${fontScale})`, color: paperTheme ? "#1a1a1a" : theme.text, maxWidth: "66ch", background: paperTheme ? "#F5F0E8" : "transparent", border: paperTheme ? "1px solid #e0d2b4" : "none", borderRadius: paperTheme ? "12px" : "0", padding: paperTheme ? "clamp(20px, 4vw, 40px)" : "0", transition: "background 0.3s, color 0.3s" }}>
            {paragraphs.map((para: string, i: number) => (
              <div key={i} style={{ marginBottom: "44px" }}>
                {para.split(/\n+/).map((line: string, idx: number) => {
                  if (!line.trim()) return null;
                  if (!scanMode) {
                    return <p key={idx} style={{ margin: "0 0 24px 0", opacity: accessDenied && i > 0 ? 0.18 : (isLightMode ? 0.9 : 0.87), filter: accessDenied && i > 0 ? "blur(3px)" : "none", letterSpacing: "0.01em", lineHeight: 1.9, userSelect: accessDenied && i > 0 ? "none" : "auto" }}>{line}</p>;
                  }
                  const sentences = splitIntoSentences(line);
                  const dbMatches = scanIndex.get(`${i}-${idx}`) ?? new Set<number>();
                  const keyIndices = dbMatches.size > 0
                    ? dbMatches
                    : selectKeyIndices(sentences, scanModeSentences, i);
                  return (
                    <p key={idx} style={{ margin: "0 0 24px 0", letterSpacing: "0.01em", lineHeight: 1.9 }}>
                      {sentences.map((sentence: string, si: number) => {
                        const isSentenceKey = keyIndices.has(si);
                        if (!isSentenceKey) {
                          return (
                            <span key={si} style={{ opacity: 0.1, filter: "blur(0.3px)", transition: "opacity 0.35s, filter 0.35s" }}>
                              {sentence}{si < sentences.length - 1 ? " " : ""}
                            </span>
                          );
                        }
                        // CHANGE 7: short sentences shown fully bright, no chunk splitting
                        const sentenceWordCount = sentence.trim().split(/\s+/).filter(Boolean).length;
                        const chunks = sentenceWordCount <= 30 ? [{ text: sentence, isKey: true }] : getArgumentChunks(sentence);
                        return (
                          <span key={si}>
                            {chunks.map((chunk, ci) => (
                              <span key={ci} style={{ opacity: chunk.isKey ? (isLightMode ? 0.92 : 0.88) : 0.25, filter: chunk.isKey ? "none" : "blur(0.2px)", borderBottom: chunk.isKey ? "1px solid #C9A84C55" : "none", paddingBottom: chunk.isKey ? "1px" : "0", transition: "opacity 0.35s, filter 0.35s" }}>
                                {chunk.text}
                              </span>
                            ))}
                            {si < sentences.length - 1 ? " " : ""}
                          </span>
                        );
                      })}
                    </p>
                  );
                })}
              </div>
            ))}
          </div>

          {/* OUTSIDE THE SUBSCRIBER'S ACCESS WINDOW — shown to subscribers on articles dated before their plan's start */}
          {accessDenied && outsideWindow && (
            <div style={{ margin: "0 0 44px 0", background: "#111", border: "1px solid #C9A84C44", borderRadius: "12px", padding: "28px 24px", textAlign: "center" }}>
              <div style={{ color: "#C9A84C", fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.15em", fontFamily: "Inter, sans-serif", marginBottom: "10px" }}>OUTSIDE YOUR ACCESS WINDOW</div>
              <p style={{ color: "#888", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", lineHeight: 1.6, marginBottom: "20px" }}>
                This article is older than your plan&apos;s access window.{windowLabel ? ` Your plan includes articles from ${windowLabel} onward.` : ""} Past articles are included in the 2 Months and CAT 2027 Full-Year Pack plans.
              </p>
              <a href="/subscribe" style={{ display: "inline-block", background: "#C9A84C", color: "#0A0A0A", padding: "11px 28px", borderRadius: "6px", textDecoration: "none", fontWeight: "700", fontSize: "0.88rem", fontFamily: "Inter, sans-serif" }}>
                See plans
              </a>
            </div>
          )}

          {/* PAYWALL — shown to non-subscribers on premium articles, and to everyone on expired free articles (server sends only the first paragraph) */}
          {accessDenied && !outsideWindow && (
            <div style={{ margin: "0 0 44px 0", background: "#111", border: "1px solid #C9A84C44", borderRadius: "12px", padding: "28px 24px", textAlign: "center" }}>
              <div style={{ fontSize: "1.4rem", marginBottom: "10px" }}>✦</div>
              <div style={{ color: "#C9A84C", fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.15em", fontFamily: "Inter, sans-serif", marginBottom: "10px" }}>{freeExpired ? "FREE ARTICLE CLOSED" : "PREMIUM ARTICLE"}</div>
              {hasScanMode && (
                <div style={{ background: "#C9A84C11", border: "1px solid #C9A84C33", borderRadius: "6px", padding: "10px 14px", marginBottom: "14px", fontSize: "0.78rem", color: "#C9A84C", fontFamily: "Inter, sans-serif", lineHeight: 1.5 }}>
                  Scan Mode found {scanModeSentences.length} key insights in this article. Subscribe to unlock them.
                </div>
              )}
              <p style={{ color: "#888", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", lineHeight: 1.6, marginBottom: "20px" }}>
                {freeExpired && monthStats && monthStats.read + monthStats.attempted > 0
                  ? `This month you have logged ${monthStats.read} reading session${monthStats.read === 1 ? "" : "s"} and ${monthStats.attempted} inference attempt${monthStats.attempted === 1 ? "" : "s"}. Subscribe from ₹29 to keep going: the daily inference challenge, para analysis, author tone, word meanings and Scan Mode.`
                  : freeExpired
                    ? "Free articles stay open for 24 hours after they are published. Subscribe from ₹29 to keep the daily inference challenge, para analysis, author tone, word meanings and Scan Mode."
                    : "Subscribe from ₹29 to read today's 3 premium breakdowns — para analysis, author tone, word meanings, Scan Mode, and the daily inference challenge."}
              </p>
              <a href="/subscribe" style={{ display: "inline-block", background: "#C9A84C", color: "#0A0A0A", padding: "11px 28px", borderRadius: "6px", textDecoration: "none", fontWeight: "700", fontSize: "0.88rem", fontFamily: "Inter, sans-serif" }}>
                Subscribe from ₹29
              </a>
              {!user && (
                <div style={{ marginTop: "12px", fontSize: "0.75rem", color: "#666", fontFamily: "Inter, sans-serif" }}>
                  Already subscribed? <a href="/login" style={{ color: "#C9A84C", textDecoration: "none" }}>Log in</a>
                </div>
              )}
            </div>
          )}

          </div>

          <div style={rightPaneStyle}>
          {canTest && !showInference && (
            <div style={{ marginTop: "48px", background: theme.cardBg, border: "1px solid #C9A84C44", borderRadius: "8px", padding: "28px", textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", marginBottom: "12px" }}>🧠</div>
              <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "8px" }}>TEST YOUR INFERENCE</div>
              <p style={{ opacity: 0.6, fontSize: "0.88rem", lineHeight: 1.6, marginBottom: "8px", color: theme.text, fontFamily: "Inter, sans-serif" }}>Done reading? Test if you got the overall inference right before diving into the analysis.</p>
              <p style={{ opacity: 0.45, fontSize: "0.78rem", marginBottom: "20px", color: theme.text, fontFamily: "Inter, sans-serif" }}>Your reading time stops here and counts toward the leaderboard.</p>
              {!buttonUnlocked && (
                <p style={{ fontSize: "0.75rem", color: theme.gold, opacity: 0.6, marginBottom: "14px", fontFamily: "Inter, sans-serif" }}>
                  {buttonUnlocked ? "✓ Ready when you are" : `⏳ Unlocks in ${Math.max(0, INFERENCE_UNLOCK_SECONDS - readingTime)}s`}
                </p>
              )}
              <button
                onClick={buttonUnlocked ? handleTestInference : undefined}
                disabled={!buttonUnlocked}
                style={{ background: buttonUnlocked ? theme.gold : theme.statBg, color: buttonUnlocked ? "#0A0A0A" : theme.subtext, border: "none", padding: "12px 28px", borderRadius: "4px", cursor: buttonUnlocked ? "pointer" : "not-allowed", fontSize: "0.9rem", fontWeight: "600", fontFamily: "Inter, sans-serif", opacity: buttonUnlocked ? 1 : 0.45, transition: "all 0.3s", width: "100%" }}>
                {buttonUnlocked ? "Test My Inference" : "🔒 Keep reading to unlock"}
              </button>
            </div>
          )}

          {canTest && showInference && (
            <div style={{ marginTop: "48px", background: theme.cardBg, border: "1px solid #C9A84C44", borderRadius: "8px", padding: "32px" }}>
              <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "4px" }}>
                {article.inference_question_2 ? "QUESTION 1 OF 2" : "INFERENCE QUESTION"}
              </div>
              {article.inference_question_2 && (
                <div style={{ fontFamily: "Inter, sans-serif", color: theme.subtext, fontSize: "0.68rem", marginBottom: "16px" }}>Main Inference</div>
              )}
              {!article.inference_question_2 && <div style={{ marginBottom: "16px" }} />}
              <p style={{ fontFamily: "Merriweather, Georgia, serif", fontSize: "1rem", lineHeight: 1.7, marginBottom: "24px", color: theme.text }}>{article.inference_question}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
                {inferenceOptions.map((opt: string, i: number) => {
                  const isCorrect = answerInfo?.correct_index === i;
                  const isSelected = selectedOption === i;
                  let bg = theme.quizInactive;
                  let border = "1px solid " + theme.quizBorderInactive;
                  let color = theme.text;
                  if (inferenceSubmitted) {
                    if (isCorrect) { bg = "#1a2a1a"; border = "1px solid #5a9e5a"; color = "#5a9e5a"; }
                    else if (isSelected) { bg = "#2a1a1a"; border = "1px solid #c96a4a"; color = "#c96a4a"; }
                  } else if (isSelected) {
                    bg = theme.quizActive; border = "1px solid " + theme.gold; color = theme.gold;
                  }
                  const struck = struckOptions.includes(i);
                  const crossed = struck && !inferenceSubmitted;
                  return (
                    <div key={i} style={{ display: "flex", gap: "8px", alignItems: "stretch" }}>
                      <button onClick={() => !inferenceSubmitted && setSelectedOption(i)}
                        style={{ background: bg, border, color, padding: "12px 16px", borderRadius: "6px", cursor: inferenceSubmitted ? "default" : "pointer", fontSize: "0.9rem", fontFamily: "Inter, sans-serif", textAlign: "left", display: "flex", gap: "12px", alignItems: "flex-start", transition: "all 0.2s", flex: 1, minWidth: 0, opacity: crossed ? 0.4 : 1 }}>
                        <span style={{ fontWeight: "700", minWidth: "20px" }}>{String.fromCharCode(65 + i)}.</span>
                        <span style={{ textDecoration: crossed ? "line-through" : "none" }}>{opt}</span>
                        {inferenceSubmitted && isCorrect && <span style={{ marginLeft: "auto" }}>✓</span>}
                        {inferenceSubmitted && isSelected && !isCorrect && <span style={{ marginLeft: "auto" }}>✗</span>}
                      </button>
                      {!inferenceSubmitted && (
                        <button type="button"
                          aria-label={struck ? "Restore this option" : "Cross out this option"}
                          title={struck ? "Restore" : "Cross out"}
                          onClick={() => setStruckOptions(s => s.includes(i) ? s.filter(x => x !== i) : [...s, i])}
                          style={{ background: struck ? "#C9A84C22" : "transparent", border: "1px solid " + (struck ? "#C9A84C" : "#333"), color: struck ? theme.gold : theme.subtext, width: "36px", borderRadius: "6px", cursor: "pointer", flexShrink: 0, fontSize: "0.9rem", fontFamily: "Inter, sans-serif" }}>
                          ✕
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {!inferenceSubmitted && selectedOption !== null && (
                <button onClick={handleSubmitInference} disabled={submitting}
                  style={{ background: submitting ? "#555" : theme.gold, color: "#0A0A0A", border: "none", padding: "11px 28px", borderRadius: "4px", cursor: submitting ? "not-allowed" : "pointer", fontSize: "0.88rem", fontWeight: "600", fontFamily: "Inter, sans-serif", width: "100%" }}>
                  {submitting ? "Submitting..." : "Submit Answer"}
                </button>
              )}
              {inferenceSubmitted && (
                <>
                  <div style={{ marginTop: "16px", background: answerInfo?.correct ? (isLightMode ? "#edf7ed" : "#1a2a1a") : (isLightMode ? "#fdf0ee" : "#2a1a1a"), border: "1px solid " + (answerInfo?.correct ? "#5a9e5a44" : "#c96a4a44"), borderRadius: "6px", padding: "16px" }}>
                    {answerInfo?.correct && (
                      <svg className="check-svg" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" style={{ display: "block", marginBottom: "10px" }}>
                        <circle cx="22" cy="22" r="20" fill="none" stroke="#5a9e5a" strokeWidth="2" pathLength="1" />
                        <path d="M13 23 L19.5 29.5 L31 16" fill="none" stroke="#5a9e5a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
                      </svg>
                    )}
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: "600", fontSize: "0.85rem", marginBottom: "6px", color: answerInfo?.correct ? "#5a9e5a" : "#c96a4a" }}>
                      {answerInfo?.correct ? "Correct! Well done." : "Not quite. The correct answer is " + String.fromCharCode(65 + (answerInfo?.correct_index ?? 0)) + "."}
                    </div>
                    {answerInfo?.explanation && (
                      <p style={{ opacity: 0.8, fontSize: "0.85rem", lineHeight: 1.6, margin: 0, color: theme.text, fontFamily: "Inter, sans-serif" }}>{answerInfo.explanation}</p>
                    )}
                    {!answerInfo?.correct && answerInfo?.trap_fell_for && TRAP_INFO[answerInfo.trap_fell_for] && (
                      <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid #c96a4a33" }}>
                        <div style={{ fontFamily: "Inter, sans-serif", fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", color: "#c96a4a", marginBottom: "4px" }}>
                          TRAP: {TRAP_INFO[answerInfo.trap_fell_for].name.toUpperCase()}
                        </div>
                        <p style={{ opacity: 0.8, fontSize: "0.82rem", lineHeight: 1.55, margin: 0, color: theme.text, fontFamily: "Inter, sans-serif" }}>{TRAP_INFO[answerInfo.trap_fell_for].hint}</p>
                      </div>
                    )}
                  </div>
                  {showLeaderboard && <LeaderboardPanel />}

                  {/* CHANGE 8: Q2 block — only renders if article has inference_question_2 */}
                  {showQ2 && article.inference_question_2 && (() => {
                    const opts2 = parseJSON(article.inference_options_2) ?? article.inference_options_2 ?? [];
                    return (
                      <div style={{ marginTop: "28px", background: theme.cardBg, border: "1px solid #C9A84C44", borderRadius: "8px", padding: "32px" }}>
                        <div style={{ fontFamily: "Inter, sans-serif", color: theme.gold, fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "6px" }}>QUESTION 2 OF 2</div>
                        <div style={{ fontFamily: "Inter, sans-serif", color: theme.subtext, fontSize: "0.68rem", marginBottom: "16px" }}>Tone · Purpose · Structure</div>
                        <p style={{ fontFamily: "Merriweather, Georgia, serif", fontSize: "1rem", lineHeight: 1.7, marginBottom: "24px", color: theme.text }}>{article.inference_question_2}</p>
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
                          {opts2.map((opt: string, i: number) => {
                            const isCorrect2 = answerInfo2?.correct_index === i;
                            const isSelected2 = selectedOption2 === i;
                            let bg2 = theme.quizInactive;
                            let border2 = "1px solid " + theme.quizBorderInactive;
                            let color2 = theme.text;
                            if (inferenceSubmitted2) {
                              if (isCorrect2) { bg2 = "#1a2a1a"; border2 = "1px solid #5a9e5a"; color2 = "#5a9e5a"; }
                              else if (isSelected2) { bg2 = "#2a1a1a"; border2 = "1px solid #c96a4a"; color2 = "#c96a4a"; }
                            } else if (isSelected2) {
                              bg2 = theme.quizActive; border2 = "1px solid " + theme.gold; color2 = theme.gold;
                            }
                            return (
                              <button key={i} onClick={() => !inferenceSubmitted2 && setSelectedOption2(i)}
                                style={{ background: bg2, border: border2, color: color2, padding: "12px 16px", borderRadius: "6px", cursor: inferenceSubmitted2 ? "default" : "pointer", fontSize: "0.9rem", fontFamily: "Inter, sans-serif", textAlign: "left", display: "flex", gap: "12px", alignItems: "flex-start", transition: "all 0.2s" }}>
                                <span style={{ fontWeight: "700", minWidth: "20px" }}>{String.fromCharCode(65 + i)}.</span>
                                <span>{opt}</span>
                                {inferenceSubmitted2 && isCorrect2 && <span style={{ marginLeft: "auto" }}>✓</span>}
                                {inferenceSubmitted2 && isSelected2 && !isCorrect2 && <span style={{ marginLeft: "auto" }}>✗</span>}
                              </button>
                            );
                          })}
                        </div>
                        {!inferenceSubmitted2 && selectedOption2 !== null && (
                          <button onClick={handleSubmitInference2} disabled={submitting2}
                            style={{ background: submitting2 ? "#555" : theme.gold, color: "#0A0A0A", border: "none", padding: "11px 28px", borderRadius: "4px", cursor: submitting2 ? "not-allowed" : "pointer", fontSize: "0.88rem", fontWeight: "600", fontFamily: "Inter, sans-serif", width: "100%" }}>
                            {submitting2 ? "Submitting..." : "Submit Answer"}
                          </button>
                        )}
                        {inferenceSubmitted2 && (
                          <div style={{ marginTop: "16px", background: answerInfo2?.correct ? (isLightMode ? "#edf7ed" : "#1a2a1a") : (isLightMode ? "#fdf0ee" : "#2a1a1a"), border: "1px solid " + (answerInfo2?.correct ? "#5a9e5a44" : "#c96a4a44"), borderRadius: "6px", padding: "16px" }}>
                            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: "600", fontSize: "0.85rem", marginBottom: "6px", color: answerInfo2?.correct ? "#5a9e5a" : "#c96a4a" }}>
                              {answerInfo2?.correct ? "Correct! Sharp reading." : "Not quite. The correct answer is " + String.fromCharCode(65 + (answerInfo2?.correct_index ?? 0)) + "."}
                            </div>
                            {answerInfo2?.explanation && (
                              <p style={{ opacity: 0.8, fontSize: "0.85rem", lineHeight: 1.6, margin: 0, color: theme.text, fontFamily: "Inter, sans-serif" }}>{answerInfo2.explanation}</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* Analysis only for readers the server has granted full access to */}
          {hasFullAccess && <AnalysisBlock isFreeUser={!isSubscribed} />}

          <div style={{ marginTop: "64px", paddingTop: "28px", borderTop: "1px solid " + theme.divider, display: "flex", justifyContent: "space-between" }}>
            <a href="/articles" style={{ color: theme.gold, opacity: 0.9, textDecoration: "none", fontSize: "0.9rem", fontFamily: "'Inter', sans-serif" }}>All Articles</a>
            <a href="/" style={{ color: theme.gold, opacity: 0.9, textDecoration: "none", fontSize: "0.9rem", fontFamily: "'Inter', sans-serif" }}>Home</a>
          </div>
          </div>
          </div>
        </article>
      </main>
    </>
  );
}