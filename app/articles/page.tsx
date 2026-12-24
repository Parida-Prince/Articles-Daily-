"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const ADMIN_EMAIL = "prncparida@gmail.com";
const PAGE_SIZE = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const IST_MS = 5.5 * 60 * 60 * 1000;

// The 8 genres in the archive filter (spelled exactly as in the database)
const GENRES = [
  "Science & Technology",
  "Science & Ecology",
  "Social Sciences & History",
  "Business & Economics",
  "Philosophy & Psychology",
  "Philosophy & Sociology",
  "Art & Culture",
  "Literature & Book Reviews",
];

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split("T")[0];
}

// Mirrors the server rules in lib/access-rules.ts. The server is the real lock;
// this only decides which buttons to show.
function canReadFor(
  a: any,
  acc: { isAdmin: boolean; active: boolean; fullArchive: boolean; windowFrom: string | null }
): boolean {
  if (acc.isAdmin) return true;
  if (a.is_free) {
    if (acc.active) return true;
    return Date.now() < new Date(a.article_date + "T00:00:00+05:30").getTime() + DAY_MS;
  }
  if (!acc.active) return false;
  if (acc.fullArchive) return true;
  if (acc.windowFrom) return a.article_date >= acc.windowFrom;
  return true;
}

const SKEL_CSS = `
.ad-skel{position:relative;overflow:hidden;background:#111;border:1px solid #1e1e1e;border-radius:6px}
.ad-skel::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(201,168,76,0.06) 50%,transparent 60%);transform:translateX(-100%);animation:adSkelSweep 1.8s ease-in-out infinite}
@keyframes adSkelSweep{to{transform:translateX(100%)}}
@media (prefers-reduced-motion: reduce){.ad-skel::after{animation:none;display:none}}
`;

function SkelBar({ w = "100%", h = 14, mb = 0 }: { w?: string; h?: number; mb?: number }) {
  return <div style={{ width: w, height: h, borderRadius: 4, marginBottom: mb, background: "#1a1a1a" }} />;
}

function SkelCard({ large = false }: { large?: boolean }) {
  return (
    <div className="ad-skel" style={{ padding: large ? 28 : 18, minHeight: large ? 200 : 84, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <SkelBar w="30%" h={10} mb={12} />
      <SkelBar w={large ? "70%" : "60%"} h={large ? 22 : 16} mb={10} />
      <SkelBar w="45%" h={10} />
    </div>
  );
}

function ArticlesSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <style>{SKEL_CSS}</style>
      {!compact && <SkelCard large />}
      <SkelCard />
      <SkelCard />
      <SkelCard />
    </div>
  );
}

export default function ArticlesPage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [access, setAccess] = useState<{ active: boolean; fullArchive: boolean; windowFrom: string | null }>({
    active: false,
    fullArchive: false,
    windowFrom: null,
  });
  // Days left on a paid plan, shown as a banner when 7 or fewer remain
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<any>(null);
  const [previewDate, setPreviewDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [howToCollapsed, setHowToCollapsed] = useState(() => {
    try { return localStorage.getItem("htc_collapsed") === "1"; } catch (e) { return false; }
  });

  // Today's reading status for the logged-in user
  const [todayReadIds, setTodayReadIds] = useState<Set<string>>(new Set());
  const [todayAttemptIds, setTodayAttemptIds] = useState<Set<string>>(new Set());

  // Derived access: admin sees everything
  const isSubscribed = isAdmin || access.active;
  const fullArchive = isAdmin || access.fullArchive;
  const accessNow = {
    isAdmin,
    active: access.active,
    fullArchive: access.fullArchive,
    windowFrom: access.windowFrom,
  };

  // Archive tab state
  const [activeTab, setActiveTab] = useState<"today" | "archive">("today");
  const [archiveDate, setArchiveDate] = useState("");
  const [archiveGenre, setArchiveGenre] = useState("");
  const [archiveArticles, setArchiveArticles] = useState<any[]>([]);
  const [archivePage, setArchivePage] = useState(0);
  const [archiveHasMore, setArchiveHasMore] = useState(false);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveReadIds, setArchiveReadIds] = useState<Set<string>>(new Set());
  const [archiveInferenceIds, setArchiveInferenceIds] = useState<Set<string>>(new Set());
  // Date presets, unread filter, and which dropdown is open
  const [archivePreset, setArchivePreset] = useState<"" | "7d" | "month">("");
  const [archiveStatus, setArchiveStatus] = useState<"" | "unread">("");
  const [openMenu, setOpenMenu] = useState<"" | "genre" | "date">("");

  // Profile panel state
  const [showProfile, setShowProfile] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [subscriptionExpiry, setSubscriptionExpiry] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);

  // Yesterday in IST: the archive only shows past dates (today is on the Today tab)
  const istYesterday = new Date(Date.now() + IST_MS - 86400000).toISOString().split("T")[0];

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m + ":" + s.toString().padStart(2, "0");
  };

  const loadProfileData = async (currentUser: any) => {
    if (!currentUser) return;
    setProfileLoading(true);
    const { data: userData } = await supabase
      .from("users")
      .select("display_name, is_subscribed, subscribed_until, streak")
      .eq("id", currentUser.id)
      .single();
    if (userData) {
      setDisplayName(userData.display_name ?? currentUser.email.split("@")[0]);
      setNameInput(userData.display_name ?? currentUser.email.split("@")[0]);
      if (userData.subscribed_until) {
        setSubscriptionExpiry(new Date(userData.subscribed_until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }));
      }
    }
    const weekStart = getWeekStart(new Date());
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
        .map(([genre, data]) => ({ genre, count: data.count, avgTime: Math.round(data.totalTime / data.count) }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
      setProfileData({ allTimeAvg, weekAvg, genres, totalArticles: allSessions.length, thisWeekCount: thisWeek.length });
    } else {
      setProfileData({ allTimeAvg: null, weekAvg: null, genres: [], totalArticles: 0, thisWeekCount: 0 });
    }
    setProfileLoading(false);
  };

  const saveDisplayName = async (currentUser: any) => {
    if (!currentUser || !nameInput.trim()) return;
    setSavingName(true);
    await supabase.from("users").update({ display_name: nameInput.trim() }).eq("id", currentUser.id);
    setDisplayName(nameInput.trim());
    setEditingName(false);
    setSavingName(false);
  };

  // Scroll listener for sticky bar
  useEffect(() => {
    const handleScroll = () => {
      setShowStickyBar(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    async function load() {
      const { data: sessionData } = await supabase.auth.getSession();
      const currentUser = sessionData.session?.user ?? null;
      const token = sessionData.session?.access_token;
      // Admin is decided by the logged-in email, not by a URL parameter
      const adminMode = currentUser?.email === ADMIN_EMAIL;
      setIsAdmin(adminMode);
      setUser(currentUser);

      if (currentUser) {
        // Access rules come from the server, the same logic that guards every article
        try {
          const res = await fetch("/api/my-access", {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (res.ok) {
            const a = await res.json();
            setAccess({
              active: !!a.active,
              fullArchive: !!a.full_archive,
              windowFrom: a.window_from ?? null,
            });
          }
        } catch (e) {}
      }

      if (currentUser && !adminMode) {
        const { data: userData } = await supabase
          .from("users")
          .select("is_subscribed, subscribed_until, display_name, streak, plan")
          .eq("id", currentUser.id)
          .single();
        if (userData?.subscribed_until) {
          const msLeft = new Date(userData.subscribed_until).getTime() - Date.now();
          const days = Math.ceil(msLeft / DAY_MS);
          setDaysLeft(msLeft > 0 && days <= 7 ? days : null);
          setSubscriptionExpiry(new Date(userData.subscribed_until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }));
        }
        if (userData?.display_name) {
          setDisplayName(userData.display_name);
          setNameInput(userData.display_name);
        } else {
          setDisplayName(currentUser.email.split("@")[0]);
          setNameInput(currentUser.email.split("@")[0]);
        }
        try {
          const storedStreak = localStorage.getItem("streak_" + currentUser.id);
          setStreak(parseInt(storedStreak || "0"));
        } catch (e) {}
      }

      // Date preview is an admin-only feature
      const pd = adminMode ? urlParams.get("date") : null;
      const istNow = new Date(Date.now() + IST_MS);
      const today = pd || istNow.toISOString().split("T")[0];
      if (pd) setPreviewDate(pd);
      let { data } = await supabase
        .from("article_cards")
        .select("id, title, genre, estimated_read_time, article_date, is_free, excerpt")
        .eq("article_date", today)
        .order("is_free", { ascending: false });
      if ((!data || data.length === 0) && !pd) {
        const { data: fallback } = await supabase
          .from("article_cards")
          .select("id, title, genre, estimated_read_time, article_date, is_free, excerpt")
          .order("article_date", { ascending: false })
          .limit(4);
        data = fallback;
      }
      setArticles(data ?? []);

      // Which of today's articles this reader has read or attempted
      if (currentUser && data && data.length > 0) {
        const ids = data.map((a: any) => a.id);
        const { data: sessions } = await supabase
          .from("reading_sessions")
          .select("article_id")
          .eq("user_id", currentUser.id)
          .in("article_id", ids);
        const { data: attempts } = await supabase
          .from("article_leaderboard")
          .select("article_id")
          .eq("user_id", currentUser.id)
          .in("article_id", ids);
        setTodayReadIds(new Set((sessions ?? []).map((r: any) => r.article_id)));
        setTodayAttemptIds(new Set((attempts ?? []).map((r: any) => r.article_id)));
      }

      setLoading(false);
    }
    load();
  }, []);

  // Loads past articles. Filters are optional: a date, a genre, or both.
  // page 0 replaces the list; later pages add to it.
  // Only 2 Months and yearly subscribers get here (the server would block the text anyway).
  const runArchive = async (date: string, genre: string, page: number, preset: "" | "7d" | "month" = archivePreset) => {
    if (!user || !fullArchive) return;
    if (!date && !genre && !preset) {
      setArchiveArticles([]);
      setArchiveHasMore(false);
      return;
    }
    setArchiveLoading(true);
    const from = page * PAGE_SIZE;

    // Date presets: last 7 days, or this month so far (up to yesterday)
    let rangeStart = "";
    if (preset === "7d") {
      const d = new Date(istYesterday + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() - 6);
      rangeStart = d.toISOString().slice(0, 10);
    } else if (preset === "month") {
      rangeStart = istYesterday.slice(0, 8) + "01";
    }

    let q = supabase
      .from("article_cards")
      .select("id, title, genre, estimated_read_time, article_date, is_free, excerpt")
      .lte("article_date", istYesterday)
      .order("article_date", { ascending: false })
      .order("is_free", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    if (date) q = q.eq("article_date", date);
    if (genre) q = q.eq("genre", genre);
    if (rangeStart) q = q.gte("article_date", rangeStart);

    const { data: arts } = await q;
    const list = arts ?? [];

    if (list.length > 0) {
      const ids = list.map((a: any) => a.id);
      const { data: sessions } = await supabase
        .from("reading_sessions")
        .select("article_id")
        .eq("user_id", user.id)
        .in("article_id", ids);
      const { data: attempts } = await supabase
        .from("article_leaderboard")
        .select("article_id")
        .eq("user_id", user.id)
        .in("article_id", ids);

      setArchiveReadIds(prev => {
        const next = page === 0 ? new Set<string>() : new Set(prev);
        (sessions ?? []).forEach((s: any) => next.add(s.article_id));
        return next;
      });
      setArchiveInferenceIds(prev => {
        const next = page === 0 ? new Set<string>() : new Set(prev);
        (attempts ?? []).forEach((a: any) => next.add(a.article_id));
        return next;
      });
    } else if (page === 0) {
      setArchiveReadIds(new Set());
      setArchiveInferenceIds(new Set());
    }

    setArchiveArticles(prev => (page === 0 ? list : [...prev, ...list]));
    setArchiveHasMore(list.length === PAGE_SIZE);
    setArchiveLoading(false);
  };

  // Re-runs the archive query whenever a filter or the tab changes
  useEffect(() => {
    if (activeTab !== "archive" || !user || !fullArchive) return;
    setArchivePage(0);
    runArchive(archiveDate, archiveGenre, 0, archivePreset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, archiveDate, archiveGenre, archivePreset, user, fullArchive]);

  // Unread means not read and not attempted. Applied to the articles loaded so far.
  const visibleArchive = archiveStatus === "unread"
    ? archiveArticles.filter((a: any) => !archiveReadIds.has(a.id) && !archiveInferenceIds.has(a.id))
    : archiveArticles;

  const pillStyle = (on: boolean): React.CSSProperties => ({
    padding: "7px 14px", borderRadius: "20px", border: "1px solid " + (on ? "#C9A84C" : "#333"),
    background: on ? "#C9A84C22" : "transparent", color: on ? "#C9A84C" : (fullArchive ? "#888" : "#666"),
    cursor: "pointer", fontSize: "0.78rem", fontFamily: "Inter, sans-serif", whiteSpace: "nowrap",
  });
  const optStyle = (on: boolean): React.CSSProperties => ({
    padding: "8px 10px", borderRadius: "6px", border: "1px solid " + (on ? "#C9A84C" : "#2a2a2a"),
    background: on ? "#C9A84C22" : "transparent", color: on ? "#C9A84C" : "#ccc",
    cursor: "pointer", fontSize: "0.78rem", fontFamily: "Inter, sans-serif", textAlign: "left",
  });
  const popoverStyle: React.CSSProperties = {
    position: "absolute", top: "calc(100% + 8px)", left: 0, zIndex: 42, background: "#111",
    border: "1px solid #C9A84C44", borderRadius: "8px", padding: "12px", minWidth: "300px",
    maxWidth: "calc(100vw - 32px)", boxShadow: "0 12px 32px rgba(0,0,0,0.6)",
  };
  const chip = (label: string, onRemove: () => void) => (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#C9A84C22", border: "1px solid #C9A84C", color: "#C9A84C", padding: "5px 10px", borderRadius: "20px", fontSize: "0.78rem", fontFamily: "Inter, sans-serif" }}>
      {label}
      <button onClick={onRemove} aria-label="Remove filter" style={{ background: "transparent", border: "none", color: "#C9A84C", cursor: "pointer", fontSize: "0.9rem", padding: 0, lineHeight: 1 }}>×</button>
    </span>
  );

  const handleArticleClick = (article: any) => {
    window.location.href = "/articles/" + article.id;
  };

  const handleDelete = async (articleId: string) => {
    if (!window.confirm("Delete this article? This cannot be undone.")) return;
    setDeletingId(articleId);
    const { error } = await supabase.from("articles").delete().eq("id", articleId);
    if (error) {
      alert("Delete failed: " + error.message);
      setDeletingId(null);
      return;
    }
    setArticles(prev => prev.filter((a: any) => a.id !== articleId));
    setDeletingId(null);
  };

  const todayLabel = new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const windowLabel = access.windowFrom
    ? new Date(access.windowFrom + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : "";

  // Locked archive controls send the reader to the plans that include them
  const goToPlans = () => {
    window.location.href = "/subscribe";
  };

  // Progress for today's set (logged-in readers only)
  const todayDoneCount = articles.filter((a: any) => todayReadIds.has(a.id)).length;

  const ProfilePanel = () => (
    <>
      <div onClick={() => setShowProfile(false)}
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
      <div style={{ position: "fixed", top: 0, right: 0, width: "min(380px, 100vw)", height: "100vh", background: "#0d0d0d", borderLeft: "1px solid #1e1e1e", zIndex: 201, overflowY: "auto", padding: "32px 28px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
          <div style={{ color: "#C9A84C", fontSize: "0.72rem", fontWeight: "600", letterSpacing: "0.15em", fontFamily: "Inter, sans-serif" }}>MY PROFILE</div>
          <button onClick={() => setShowProfile(false)} style={{ background: "transparent", border: "none", color: "#888", cursor: "pointer", fontSize: "1.4rem", lineHeight: 1 }}>×</button>
        </div>

        <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "20px", marginBottom: "20px" }}>
          <div style={{ color: "#C9A84C", fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "12px", fontFamily: "Inter, sans-serif" }}>DISPLAY NAME</div>
          {editingName ? (
            <div style={{ display: "flex", gap: "8px" }}>
              <input value={nameInput} onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && saveDisplayName(user)}
                style={{ flex: 1, background: "#0A0A0A", border: "1px solid #333", color: "#F5F0E8", padding: "8px 12px", borderRadius: "4px", fontSize: "0.9rem", fontFamily: "Inter, sans-serif" }}
                autoFocus />
              <button onClick={() => saveDisplayName(user)} disabled={savingName}
                style={{ background: "#C9A84C", color: "#0A0A0A", border: "none", padding: "8px 14px", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem", fontWeight: "600", fontFamily: "Inter, sans-serif" }}>
                {savingName ? "..." : "Save"}
              </button>
              <button onClick={() => { setEditingName(false); setNameInput(displayName); }}
                style={{ background: "transparent", border: "1px solid #333", color: "#888", padding: "8px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "0.8rem", fontFamily: "Inter, sans-serif" }}>
                Cancel
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: "1.1rem", fontWeight: "600", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>{displayName}</div>
              <button onClick={() => setEditingName(true)}
                style={{ background: "transparent", border: "1px solid #333", color: "#888", padding: "5px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "0.75rem", fontFamily: "Inter, sans-serif" }}>
                Edit
              </button>
            </div>
          )}
          <div style={{ opacity: 0.45, fontSize: "0.75rem", marginTop: "8px", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>Visible on the leaderboard</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "16px", textAlign: "center" }}>
            <div style={{ fontSize: "1.8rem", fontWeight: "700", color: "#C9A84C", fontFamily: "Inter, sans-serif" }}>{streak}</div>
            <div style={{ opacity: 0.5, fontSize: "0.7rem", marginTop: "4px", color: "#F5F0E8", fontFamily: "Inter, sans-serif", letterSpacing: "0.08em" }}>DAY STREAK 🔥</div>
          </div>
          <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "16px", textAlign: "center" }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", color: isSubscribed ? "#5a9e5a" : "#e07070", fontFamily: "Inter, sans-serif" }}>{isSubscribed ? "Active" : "Inactive"}</div>
            <div style={{ opacity: 0.5, fontSize: "0.7rem", marginTop: "4px", color: "#F5F0E8", fontFamily: "Inter, sans-serif", letterSpacing: "0.08em" }}>SUBSCRIPTION</div>
            {subscriptionExpiry && isSubscribed && (
              <div style={{ opacity: 0.5, fontSize: "0.65rem", marginTop: "4px", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>Expires {subscriptionExpiry}</div>
            )}
          </div>
        </div>

        {profileLoading ? (
          <div style={{ textAlign: "center", padding: "40px", opacity: 0.4, fontSize: "0.85rem", fontFamily: "Inter, sans-serif", color: "#F5F0E8" }}>Loading stats...</div>
        ) : profileData ? (
          <>
            <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "20px", marginBottom: "16px" }}>
              <div style={{ color: "#C9A84C", fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "16px", fontFamily: "Inter, sans-serif" }}>READING PERFORMANCE</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "1.4rem", fontWeight: "700", color: "#C9A84C", fontFamily: "Inter, sans-serif" }}>
                    {profileData.allTimeAvg ? formatTime(profileData.allTimeAvg) : "—"}
                  </div>
                  <div style={{ opacity: 0.45, fontSize: "0.65rem", marginTop: "4px", color: "#F5F0E8", fontFamily: "Inter, sans-serif", letterSpacing: "0.06em" }}>ALL TIME AVG</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "1.4rem", fontWeight: "700", color: "#C9A84C", fontFamily: "Inter, sans-serif" }}>
                    {profileData.weekAvg ? formatTime(profileData.weekAvg) : "—"}
                  </div>
                  <div style={{ opacity: 0.45, fontSize: "0.65rem", marginTop: "4px", color: "#F5F0E8", fontFamily: "Inter, sans-serif", letterSpacing: "0.06em" }}>THIS WEEK AVG</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div style={{ background: "#1a1a1a", borderRadius: "6px", padding: "12px", textAlign: "center" }}>
                  <div style={{ fontSize: "1.2rem", fontWeight: "700", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>{profileData.totalArticles}</div>
                  <div style={{ opacity: 0.4, fontSize: "0.65rem", marginTop: "2px", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>TOTAL READ</div>
                </div>
                <div style={{ background: "#1a1a1a", borderRadius: "6px", padding: "12px", textAlign: "center" }}>
                  <div style={{ fontSize: "1.2rem", fontWeight: "700", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>{profileData.thisWeekCount}</div>
                  <div style={{ opacity: 0.4, fontSize: "0.65rem", marginTop: "2px", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>THIS WEEK</div>
                </div>
              </div>
            </div>

            {profileData.genres.length > 0 && (
              <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "20px", marginBottom: "16px" }}>
                <div style={{ color: "#C9A84C", fontSize: "0.68rem", fontWeight: "600", letterSpacing: "0.12em", marginBottom: "16px", fontFamily: "Inter, sans-serif" }}>TOP GENRES</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {profileData.genres.map((g: any, i: number) => {
                    const maxCount = profileData.genres[0].count;
                    const pct = Math.round((g.count / maxCount) * 100);
                    return (
                      <div key={g.genre}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                          <span style={{ fontSize: "0.8rem", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>{g.genre}</span>
                          <span style={{ fontSize: "0.75rem", color: "#888", fontFamily: "Inter, sans-serif" }}>{g.count} · avg {formatTime(g.avgTime)}</span>
                        </div>
                        <div style={{ background: "#1a1a1a", borderRadius: "4px", height: "4px" }}>
                          <div style={{ background: i === 0 ? "#C9A84C" : "#C9A84C88", height: "4px", borderRadius: "4px", width: pct + "%", transition: "width 0.5s" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {profileData.totalArticles === 0 && (
              <div style={{ background: "#111", border: "1px dashed #333", borderRadius: "8px", padding: "24px", textAlign: "center", opacity: 0.5 }}>
                <div style={{ fontSize: "0.85rem", color: "#F5F0E8", fontFamily: "Inter, sans-serif" }}>No reading data yet.</div>
                <div style={{ fontSize: "0.75rem", color: "#F5F0E8", fontFamily: "Inter, sans-serif", marginTop: "6px" }}>Read an article for 30+ seconds to start tracking.</div>
              </div>
            )}
          </>
        ) : null}

        <button onClick={async () => { await supabase.auth.signOut(); window.location.href = "/"; }}
          style={{ width: "100%", background: "transparent", border: "1px solid #333", color: "#888", padding: "12px", borderRadius: "6px", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", marginTop: "8px" }}>
          Sign Out
        </button>
      </div>
    </>
  );

  // Reusable article card renderer.
  // compact: smaller card for the premium articles below today's featured free article.
  // showStatus: shows Read / Attempted / Not started for logged-in readers on today's tab.
  const ArticleCard = ({ article, showDelete = false, compact = false, showStatus = false }: { article: any; showDelete?: boolean; compact?: boolean; showStatus?: boolean }) => {
    const canRead = canReadFor(article, accessNow);
    const outsideWindow = !canRead && isSubscribed && !!access.windowFrom && article.article_date < access.windowFrom;
    const alreadyRead = archiveReadIds.has(article.id);
    const alreadyInference = archiveInferenceIds.has(article.id);

    const statusText = todayAttemptIds.has(article.id)
      ? "Attempted"
      : todayReadIds.has(article.id)
        ? "Read"
        : "Not started";
    const statusColor = statusText === "Attempted" ? "#8888ff" : statusText === "Read" ? "#5a9e5a" : "#666";
    const showStatusRow = showStatus && !!user && canRead;

    return (
      <div key={article.id} onClick={() => handleArticleClick(article)}
        style={{ background: "#111", border: "1px solid " + (canRead ? "#C9A84C33" : "#1e1e1e"), borderRadius: "8px", padding: compact ? "20px 24px" : "32px", cursor: "pointer", transition: "border-color 0.2s" }}
        onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = "#C9A84C66"}
        onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = canRead ? "#C9A84C33" : "#1e1e1e"}>
        <div style={{ display: "flex", gap: "8px", marginBottom: compact ? "10px" : "16px", alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ background: article.is_free ? "#1a2a1a" : "#1a1a0a", color: article.is_free ? "#5a9e5a" : "#C9A84C", border: "1px solid " + (article.is_free ? "#5a9e5a44" : "#C9A84C44"), padding: "3px 10px", borderRadius: "20px", fontSize: "0.72rem", fontWeight: "bold" }}>
            {article.is_free ? "FREE" : "PREMIUM"}
          </span>
          <span style={{ background: "#1a1a1a", color: "#888", padding: "3px 10px", borderRadius: "20px", fontSize: "0.72rem" }}>{article.genre}</span>
          <span style={{ color: "#555", fontSize: "0.8rem", marginLeft: "auto" }}>{article.estimated_read_time} min read</span>
          {activeTab === "archive" && alreadyRead && (
            <span style={{ background: "#1a2a1a", color: "#5a9e5a", border: "1px solid #5a9e5a44", padding: "3px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: "600" }}>✓ Read</span>
          )}
          {activeTab === "archive" && alreadyInference && (
            <span style={{ background: "#1a1a2a", color: "#8888ff", border: "1px solid #8888ff44", padding: "3px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: "600" }}>✓ Attempted</span>
          )}
        </div>
        <h2 style={{ fontSize: compact ? "1.1rem" : "1.25rem", fontWeight: "normal", marginBottom: compact ? "8px" : "12px", lineHeight: 1.4 }}>{article.title}</h2>
        <p style={{ opacity: 0.55, fontSize: "0.9rem", lineHeight: 1.65, marginBottom: compact ? "14px" : "20px" }}>
          {compact ? article.excerpt?.substring(0, 120) : article.excerpt?.substring(0, 180)}...
        </p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ color: canRead ? "#C9A84C" : (outsideWindow ? "#555" : "#C9A84C"), fontSize: "0.9rem", fontWeight: "bold" }}>
            {canRead
              ? "Read Article →"
              : outsideWindow
                ? "Outside your access window"
                : "Unlock with a plan →"}
          </span>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            {!canRead && <span style={{ fontSize: "1.1rem" }}>🔒</span>}
            {showDelete && isAdmin && (
              <button onClick={e => { e.stopPropagation(); handleDelete(article.id); }} disabled={deletingId === article.id}
                style={{ background: "#2a1a1a", border: "1px solid #9e5a5a44", color: "#e07070", padding: "4px 12px", borderRadius: "4px", cursor: "pointer", fontSize: "0.75rem", fontFamily: "Georgia, serif" }}>
                {deletingId === article.id ? "Deleting..." : "Delete"}
              </button>
            )}
          </div>
        </div>
        {showStatusRow && (
          <div style={{ marginTop: compact ? "12px" : "16px", paddingTop: compact ? "10px" : "14px", borderTop: "1px solid #1a1a1a", fontSize: "0.78rem", fontFamily: "Inter, sans-serif", color: statusColor }}>
            {statusText}
          </div>
        )}
      </div>
    );
  };

  return (
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "Georgia, serif", minHeight: "100vh" }}>
      <style>{`
        .ad-nav-links { display: flex; gap: 24px; align-items: center; }
        .ad-nav-link { color: #F5F0E8; opacity: 0.7; text-decoration: none; font-size: 0.9rem; font-family: Georgia, serif; }
        .ad-nav-link:hover { opacity: 1; }
        @media (max-width: 760px) {
          .ad-nav-links { display: none !important; }
        }
      `}</style>

      {showProfile && <ProfilePanel />}

      {/* NAV — same as the homepage */}
      <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid #1a1a1a", flexWrap: "wrap", gap: "8px", position: "sticky", top: 0, background: "#0A0A0A", zIndex: 100 }}>
        <a href="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none" }}>
          <img src="/logo.png" alt="Articles Daily+" style={{ height: "34px", width: "34px", objectFit: "contain" }} />
          <span style={{ color: "#C9A84C", fontWeight: "bold", fontSize: "1.05rem", letterSpacing: "0.05em" }}>Articles Daily+</span>
        </a>

        <div className="ad-nav-links">
          <a className="ad-nav-link" href="/#features">Features</a>
          <a className="ad-nav-link" href="/#pricing">Pricing</a>
          <a className="ad-nav-link" href="/#testimonials">Reviews</a>
          <a className="ad-nav-link" href="/#faq">FAQ</a>
          <a className="ad-nav-link" href="/#feedback">Feedback</a>
          <a className="ad-nav-link" href="/" style={{ color: "#C9A84C", opacity: 1 }}>← Back to home</a>
        </div>

        <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
          {isAdmin && (
            <span style={{ background: "#1a1a2a", color: "#8888ff", padding: "4px 12px", borderRadius: "20px", fontSize: "0.75rem", border: "1px solid #8888ff44" }}>
              Admin Preview
            </span>
          )}
          {user && isSubscribed && !isAdmin && (
            <span style={{ background: "#C9A84C22", color: "#C9A84C", padding: "4px 12px", borderRadius: "20px", fontSize: "0.75rem", border: "1px solid #C9A84C44" }}>
              Premium Active
            </span>
          )}
          {user ? (
            <button
              onClick={() => { setShowProfile(true); loadProfileData(user); }}
              style={{ background: "#C9A84C22", border: "1px solid #C9A84C44", color: "#C9A84C", padding: "8px 16px", borderRadius: "4px", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Georgia, serif", fontWeight: "bold", display: "flex", alignItems: "center", gap: "6px" }}>
              👤 {displayName || "Profile"}
            </button>
          ) : (
            <a href="/login" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "8px 20px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.9rem" }}>Login</a>
          )}
        </div>
      </nav>

      <div style={{ maxWidth: "860px", margin: "0 auto", padding: "clamp(24px, 5vw, 60px) clamp(16px, 4vw, 40px)" }}>
        <div style={{ marginBottom: "32px" }}>
          <p style={{ color: "#C9A84C", fontSize: "0.8rem", letterSpacing: "0.2em", marginBottom: "8px" }}>TODAY'S READING</p>
          <h1 style={{ fontSize: "2.2rem", fontWeight: "normal", marginBottom: "8px" }}>Daily Articles</h1>
          <p style={{ opacity: 0.45, fontSize: "0.9rem" }}>{todayLabel}</p>
          {previewDate && (
            <div style={{ marginTop: "8px", background: "#1a1a2a", border: "1px solid #8888ff44", color: "#8888ff", padding: "4px 12px", borderRadius: "20px", fontSize: "0.75rem", display: "inline-block" }}>
              Admin Preview — {previewDate}
            </div>
          )}
        </div>

        {/* Command bar: tabs and archive filters in one place. Filters show only on Past Articles. */}
        <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "8px", display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", justifyContent: "space-between", marginBottom: "24px" }}>
          <div style={{ display: "flex", gap: "4px", padding: "4px", background: "#0A0A0A", borderRadius: "6px" }}>
            <button
              onClick={() => setActiveTab("today")}
              style={{ padding: "8px 20px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", fontWeight: "600", background: activeTab === "today" ? "#C9A84C" : "transparent", color: activeTab === "today" ? "#0A0A0A" : "#888", transition: "all 0.15s" }}>
              Today
            </button>
            <button
              onClick={() => setActiveTab("archive")}
              title={fullArchive ? "" : "Included in the 2 Months and CAT 2027 Full-Year Pack plans"}
              style={{ padding: "8px 20px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", fontWeight: "600", background: activeTab === "archive" ? "#C9A84C" : "transparent", color: activeTab === "archive" ? "#0A0A0A" : (fullArchive ? "#888" : "#666"), transition: "all 0.15s" }}>
              Past Articles{!fullArchive && " 🔒"}
            </button>
          </div>

          {activeTab === "archive" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
              {openMenu && <div onClick={() => setOpenMenu("")} style={{ position: "fixed", inset: 0, zIndex: 40 }} />}

              <div style={{ position: "relative", zIndex: 41 }}>
                <button
                  onClick={() => { if (!fullArchive) { goToPlans(); return; } setOpenMenu(openMenu === "genre" ? "" : "genre"); }}
                  style={pillStyle(archiveGenre !== "")}>
                  Genre: {archiveGenre || "All"} ▾
                </button>
                {openMenu === "genre" && (
                  <div style={popoverStyle}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                      <button onClick={() => { setArchiveGenre(""); setOpenMenu(""); }} style={optStyle(archiveGenre === "")}>All genres</button>
                      {GENRES.map(g => (
                        <button key={g} onClick={() => { setArchiveGenre(g); setOpenMenu(""); }} style={optStyle(archiveGenre === g)}>{g}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ position: "relative", zIndex: 41 }}>
                <button
                  onClick={() => { if (!fullArchive) { goToPlans(); return; } setOpenMenu(openMenu === "date" ? "" : "date"); }}
                  style={pillStyle(!!archiveDate || archivePreset !== "")}>
                  Date: {archiveDate ? (archiveDate === istYesterday ? "Yesterday" : archiveDate) : archivePreset === "7d" ? "Last 7 days" : archivePreset === "month" ? "This month" : "Any"} ▾
                </button>
                {openMenu === "date" && (
                  <div style={{ ...popoverStyle, minWidth: "260px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "10px" }}>
                      <button onClick={() => { setArchiveDate(istYesterday); setArchivePreset(""); setOpenMenu(""); }} style={optStyle(archiveDate === istYesterday)}>Yesterday</button>
                      <button onClick={() => { setArchiveDate(""); setArchivePreset("7d"); setOpenMenu(""); }} style={optStyle(archivePreset === "7d")}>Last 7 days</button>
                      <button onClick={() => { setArchiveDate(""); setArchivePreset("month"); setOpenMenu(""); }} style={optStyle(archivePreset === "month")}>This month</button>
                      <button onClick={() => { setArchiveDate(""); setArchivePreset(""); setOpenMenu(""); }} style={optStyle(!archiveDate && !archivePreset)}>Any date</button>
                    </div>
                    <input
                      type="date"
                      max={istYesterday}
                      value={archiveDate}
                      onChange={e => { setArchiveDate(e.target.value); setArchivePreset(""); setOpenMenu(""); }}
                      style={{ background: "#0A0A0A", border: "1px solid #C9A84C44", color: "#F5F0E8", padding: "8px 10px", borderRadius: "6px", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", width: "100%", boxSizing: "border-box" }}
                    />
                  </div>
                )}
              </div>

              <button
                onClick={() => { if (!fullArchive) { goToPlans(); return; } setArchiveStatus(archiveStatus ? "" : "unread"); }}
                style={pillStyle(archiveStatus === "unread")}>
                Status: {archiveStatus === "unread" ? "Unread" : "All"}
              </button>
            </div>
          )}
        </div>

        {daysLeft !== null && isSubscribed && !isAdmin && (
          <div style={{ background: "#C9A84C", color: "#0A0A0A", padding: "12px 20px", textAlign: "center", fontFamily: "Georgia, serif", fontSize: "15px", fontWeight: "bold", borderRadius: "6px", marginBottom: "24px" }}>
            Your plan ends in {daysLeft} day{daysLeft === 1 ? "" : "s"}. Renew from ₹49 to keep {articles.length > 0 ? `today's ${articles.length} articles` : "reading today's articles"}.{" "}
            <a href="/subscribe" style={{ color: "#0A0A0A", textDecoration: "underline" }}>Renew now</a>
          </div>
        )}

        {!isSubscribed && (
          <div style={{ background: "#111", border: "1px solid #C9A84C33", borderRadius: "8px", padding: "20px 24px", marginBottom: "40px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
            <div>
              <div style={{ color: "#C9A84C", fontWeight: "bold", marginBottom: "4px" }}>Unlock Premium Analysis</div>
              <div style={{ opacity: 0.6, fontSize: "0.9rem" }}>Rs.1.6/day — para breakdown, tone guide, word meanings and daily inference challenge.</div>
            </div>
            <a href="/subscribe" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "10px 24px", borderRadius: "4px", textDecoration: "none", fontWeight: "bold", fontSize: "0.9rem", whiteSpace: "nowrap" }}>
              Get My Edge
            </a>
          </div>
        )}

        {/* HOW TO USE BANNER */}
        {activeTab === "today" && (
          <div style={{ marginBottom: "28px", background: "#0d0d0b", border: "1px solid #C9A84C33", borderRadius: "8px", overflow: "hidden" }}>
            <button
              onClick={() => {
                const next = !howToCollapsed;
                setHowToCollapsed(next);
                try { localStorage.setItem("htc_collapsed", next ? "1" : "0"); } catch (e) {}
              }}
              style={{ width: "100%", background: "transparent", border: "none", cursor: "pointer", padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#C9A84C", fontFamily: "Inter, sans-serif" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "0.68rem", fontWeight: "700", letterSpacing: "0.15em" }}>HOW TO USE ARTICLES DAILY+</span>
                <span style={{ background: "#C9A84C22", border: "1px solid #C9A84C44", color: "#C9A84C", padding: "2px 8px", borderRadius: "20px", fontSize: "0.62rem", fontWeight: "600" }}>4-STEP SYSTEM</span>
              </div>
              <span style={{ fontSize: "0.8rem", opacity: 0.7, transform: howToCollapsed ? "rotate(-90deg)" : "rotate(0deg)", transition: "transform 0.2s", display: "inline-block" }}>▾</span>
            </button>
            {!howToCollapsed && (
              <div style={{ padding: "0 20px 20px", borderTop: "1px solid #C9A84C1a" }}>
                <p style={{ color: "#888", fontSize: "0.78rem", fontFamily: "Inter, sans-serif", margin: "14px 0 16px", lineHeight: 1.6 }}>
                  Most aspirants read. Very few improve. Follow this daily and watch your VARC comprehension transform.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
                  {[
                    { step: "1", title: "Read the Article", desc: "Read actively. Track the argument, identify the author's main point, note transitions. Don't worry about every line — grasp the overall flow.", tip: "Jot key ideas in a notebook (optional)" },
                    { step: "2", title: "Attempt the Inference", desc: "Done reading? Test yourself before looking at analysis. Can you identify the central idea? Can you eliminate tempting traps?", tip: "This is where comprehension becomes measurable." },
                    { step: "3", title: "Turn on Scan Mode", desc: "Scan Mode highlights only the 8–10 sentences carrying the core argument. Check if you identified the same sentences.", tip: "Note gaps in your reading notebook." },
                    { step: "4", title: "Open Deep Dive Analysis", desc: "Review Author Tone, Para Breakdown, Passage Conclusion, and Vocabulary in Context. This is where improvement happens.", tip: "Repeat for all 4 daily articles." },
                  ].map((s) => (
                    <div key={s.step} style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "6px", padding: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                        <div style={{ width: "26px", height: "26px", background: "#C9A84C", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#0A0A0A", fontWeight: "700", fontSize: "0.78rem", fontFamily: "Inter, sans-serif", flexShrink: 0 }}>{s.step}</div>
                        <div style={{ color: "#F5F0E8", fontWeight: "600", fontSize: "0.82rem", fontFamily: "Inter, sans-serif" }}>{s.title}</div>
                      </div>
                      <p style={{ color: "#888", fontSize: "0.75rem", lineHeight: 1.65, margin: "0 0 8px", fontFamily: "Inter, sans-serif" }}>{s.desc}</p>
                      <div style={{ color: "#C9A84C", fontSize: "0.7rem", fontFamily: "Inter, sans-serif", opacity: 0.8 }}>→ {s.tip}</div>
                    </div>
                  ))}
                </div>
                <p style={{ margin: "14px 0 0", color: "#555", fontSize: "0.72rem", fontFamily: "Inter, sans-serif", textAlign: "center", letterSpacing: "0.05em" }}>
                  SHOW UP. READ. ANALYZE. IMPROVE. — 20 minutes a day. Massive long-term gains.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TODAY TAB */}
        {activeTab === "today" && (
          <>
            {user && access.active && !fullArchive && windowLabel && (
              <div style={{ marginBottom: "20px", fontSize: "0.8rem", color: "#888", fontFamily: "Inter, sans-serif" }}>
                Your plan includes articles from {windowLabel} onward.
              </div>
            )}

            {/* Daily progress strip */}
            {!loading && articles.length > 0 && (
              <div style={{ background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "16px 20px", marginBottom: "24px" }}>
                {user ? (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "10px", gap: "12px", flexWrap: "wrap" }}>
                      <span style={{ color: "#F5F0E8", fontSize: "0.9rem", fontFamily: "Inter, sans-serif" }}>
                        {todayDoneCount} of {articles.length} read today
                      </span>
                      {todayDoneCount === articles.length && (
                        <span style={{ color: "#5a9e5a", fontSize: "0.8rem", fontFamily: "Inter, sans-serif" }}>Today&apos;s set complete. Well done.</span>
                      )}
                    </div>
                    <div style={{ background: "#1a1a1a", borderRadius: "4px", height: "6px" }}>
                      <div style={{ background: "#C9A84C", height: "6px", borderRadius: "4px", width: `${Math.round((todayDoneCount / articles.length) * 100)}%`, transition: "width 0.4s" }} />
                    </div>
                  </>
                ) : (
                  <div style={{ color: "#888", fontSize: "0.85rem", fontFamily: "Inter, sans-serif" }}>
                    <a href="/login" style={{ color: "#C9A84C" }}>Log in</a> to track your progress through today&apos;s articles.
                  </div>
                )}
              </div>
            )}

            {loading ? (
              <ArticlesSkeleton />
            ) : articles.length === 0 ? (
              <div style={{ textAlign: "center", padding: "80px", opacity: 0.4 }}>No articles yet for today. Check back soon!</div>
            ) : (
              (() => {
                const featured = articles.find((a: any) => a.is_free) ?? articles[0];
                const rest = articles.filter((a: any) => a.id !== featured.id);
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <ArticleCard article={featured} showDelete={true} showStatus={true} compact={false} />
                    {rest.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {rest.map((article: any) => (
                          <ArticleCard key={article.id} article={article} showDelete={true} showStatus={true} compact={true} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </>
        )}

        {/* ARCHIVE TAB: everyone sees it. Without the 2 Months or yearly plan, the controls are locked and lead to the plans. */}
        {activeTab === "archive" && (
          <div>
            {!fullArchive && (
              <div style={{ background: "#111", border: "1px solid #C9A84C44", borderRadius: "8px", padding: "20px 24px", marginBottom: "28px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
                <div>
                  <div style={{ color: "#C9A84C", fontWeight: "bold", marginBottom: "4px" }}>Past articles and genre filter</div>
                  <div style={{ opacity: 0.6, fontSize: "0.9rem" }}>Included in the 2 Months and CAT 2027 Full-Year Pack plans.</div>
                </div>
                <button onClick={goToPlans}
                  style={{ background: "#C9A84C", color: "#0A0A0A", border: "none", padding: "10px 24px", borderRadius: "4px", cursor: "pointer", fontWeight: "bold", fontSize: "0.9rem", whiteSpace: "nowrap", fontFamily: "Georgia, serif" }}>
                  See plans
                </button>
              </div>
            )}

            {fullArchive && (archiveGenre || archiveDate || archivePreset || archiveStatus) && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", marginBottom: "16px" }}>
                {archiveGenre && chip(archiveGenre, () => setArchiveGenre(""))}
                {archiveDate && chip(archiveDate === istYesterday ? "Yesterday" : archiveDate, () => setArchiveDate(""))}
                {archivePreset && chip(archivePreset === "7d" ? "Last 7 days" : "This month", () => setArchivePreset(""))}
                {archiveStatus && chip("Unread", () => setArchiveStatus(""))}
                <span style={{ color: "#888", fontSize: "0.78rem", fontFamily: "Inter, sans-serif", marginLeft: "4px" }}>
                  Showing {visibleArchive.length}{archiveHasMore ? "+" : ""} article{visibleArchive.length === 1 ? "" : "s"}
                </span>
              </div>
            )}
            {fullArchive && (
              <p style={{ opacity: 0.35, fontSize: "0.75rem", marginBottom: "24px", fontFamily: "Inter, sans-serif" }}>
                ✓ Read and ✓ Attempted badges show your progress on each article.
              </p>
            )}

            {fullArchive && !archiveDate && !archiveGenre && !archivePreset && (
              <div style={{ textAlign: "center", padding: "60px 20px", opacity: 0.35 }}>
                <div style={{ fontSize: "2rem", marginBottom: "12px" }}>📚</div>
                <div style={{ fontSize: "0.9rem", fontFamily: "Inter, sans-serif" }}>Pick a genre or a date to browse past articles</div>
              </div>
            )}

            {archiveLoading && <ArticlesSkeleton compact />}

            {fullArchive && !archiveLoading && (archiveDate || archiveGenre || archivePreset) && archiveArticles.length === 0 && (
              <div style={{ textAlign: "center", padding: "60px 20px", opacity: 0.4 }}>
                <div style={{ fontSize: "0.9rem", fontFamily: "Inter, sans-serif" }}>No articles found.</div>
              </div>
            )}

            {visibleArchive.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {visibleArchive.map((article: any) => (
                  <ArticleCard key={article.id} article={article} showDelete={false} />
                ))}
              </div>
            )}

            {fullArchive && !archiveLoading && archiveArticles.length > 0 && visibleArchive.length === 0 && (
              <div style={{ textAlign: "center", padding: "40px 20px", opacity: 0.4, fontFamily: "Inter, sans-serif", fontSize: "0.9rem" }}>
                None of the loaded articles are unread. Load more to keep looking.
              </div>
            )}

            {fullArchive && !archiveLoading && archiveHasMore && (
              <div style={{ textAlign: "center", marginTop: "24px" }}>
                <button
                  onClick={() => {
                    const next = archivePage + 1;
                    setArchivePage(next);
                    runArchive(archiveDate, archiveGenre, next, archivePreset);
                  }}
                  style={{ background: "transparent", border: "1px solid #C9A84C44", color: "#C9A84C", padding: "10px 24px", borderRadius: "4px", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Inter, sans-serif" }}>
                  Load more
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {!isSubscribed && !isAdmin && <div style={{ height: "70px" }} />}

      {!isSubscribed && !isAdmin && showStickyBar && (
        <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "linear-gradient(135deg, #1a1400 0%, #0A0A0A 100%)", borderTop: "1px solid #C9A84C44", padding: "clamp(10px, 2vw, 14px) clamp(12px, 4vw, 24px)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", zIndex: 999, flexWrap: "wrap" }}>
          <p style={{ margin: 0, color: "#F5F0E8", fontSize: "clamp(0.75rem, 2vw, 0.9rem)", lineHeight: 1.4, flex: 1 }}>
            <span style={{ color: "#C9A84C", fontWeight: 700 }}>3 premium articles locked.</span>{" "}Unlock para breakdown, tone guide + daily inference challenge.
          </p>
          <a href="/subscribe" style={{ background: "#C9A84C", color: "#0A0A0A", padding: "8px 16px", borderRadius: "6px", fontWeight: 700, fontSize: "clamp(0.75rem, 2vw, 0.85rem)", textDecoration: "none", whiteSpace: "nowrap", flexShrink: 0 }}>
            Start — Rs.49/mo
          </a>
        </div>
      )}
    </main>
  );
}