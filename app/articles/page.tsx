"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split("T")[0];
}

export default function ArticlesPage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isBimonthly, setIsBimonthly] = useState(false);
  const [isExpiringSoon, setIsExpiringSoon] = useState(false);
  const [deletingId, setDeletingId] = useState<any>(null);
  const [previewDate, setPreviewDate] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [howToCollapsed, setHowToCollapsed] = useState(() => {
    try { return localStorage.getItem("htc_collapsed") === "1"; } catch(e) { return false; }
  });

  // Archive tab state
  const [activeTab, setActiveTab] = useState<"today" | "archive">("today");
  const [archiveDate, setArchiveDate] = useState("");
  const [archiveArticles, setArchiveArticles] = useState<any[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveReadIds, setArchiveReadIds] = useState<Set<string>>(new Set());
  const [archiveInferenceIds, setArchiveInferenceIds] = useState<Set<string>>(new Set());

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
    const params = new URLSearchParams(window.location.search);
    if (params.get("admin") === "true") {
      setIsAdmin(true);
      setIsSubscribed(true);
    }
    async function load() {
      const { data: sessionData } = await supabase.auth.getSession();
      const currentUser = sessionData.session?.user ?? null;
      setUser(currentUser);
      if (currentUser && params.get("admin") !== "true") {
        const { data: userData } = await supabase
          .from("users")
          .select("is_subscribed, subscribed_until, display_name, streak, plan")
          .eq("id", currentUser.id)
          .single();
        if (userData && userData.is_subscribed) {
          if (userData.subscribed_until) {
            const validUntil = new Date(userData.subscribed_until);
            const now = new Date();
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            setIsSubscribed(validUntil > now);
            setIsExpiringSoon(validUntil > now && validUntil <= tomorrow);
          } else {
            setIsSubscribed(true);
          }
        }
        if (userData?.plan === "bimonthly" && userData?.is_subscribed) {
          setIsBimonthly(true);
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
        try {
          const storedStreak = localStorage.getItem("streak_" + currentUser.id);
          setStreak(parseInt(storedStreak || "0"));
        } catch(e) {}
      }
      const urlParams = new URLSearchParams(window.location.search);
      const pd = urlParams.get("date");
      const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
      const today = pd || istNow.toISOString().split("T")[0];
      if (pd) setPreviewDate(pd);
      let { data } = await supabase
        .from("articles")
        .select("id, title, genre, estimated_read_time, article_date, is_free, body")
        .eq("article_date", today)
        .order("is_free", { ascending: false });
      if ((!data || data.length === 0) && !pd) {
        const { data: fallback } = await supabase
          .from("articles")
          .select("id, title, genre, estimated_read_time, article_date, is_free, body")
          .order("article_date", { ascending: false })
          .limit(4);
        data = fallback;
      }
      setArticles(data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  // Fetch archive articles for selected date
  const loadArchiveArticles = async (date: string) => {
    if (!date || !user) return;
    setArchiveLoading(true);
    setArchiveArticles([]);
    setArchiveReadIds(new Set());
    setArchiveInferenceIds(new Set());

    const { data: arts } = await supabase
      .from("articles")
      .select("id, title, genre, estimated_read_time, article_date, is_free, body")
      .eq("article_date", date)
      .order("is_free", { ascending: false });

    if (arts && arts.length > 0) {
      const articleIds = arts.map((a: any) => a.id);

      // Check which ones user has already read (reading_sessions)
      const { data: sessions } = await supabase
        .from("reading_sessions")
        .select("article_id")
        .eq("user_id", user.id)
        .in("article_id", articleIds);
      const readSet = new Set((sessions ?? []).map((s: any) => s.article_id));
      setArchiveReadIds(readSet);

      // Check which ones user has already attempted inference (article_leaderboard)
      const { data: attempts } = await supabase
        .from("article_leaderboard")
        .select("article_id")
        .eq("user_id", user.id)
        .in("article_id", articleIds);
      const inferenceSet = new Set((attempts ?? []).map((a: any) => a.article_id));
      setArchiveInferenceIds(inferenceSet);
    }

    setArchiveArticles(arts ?? []);
    setArchiveLoading(false);
  };

  const handleArticleClick = (article: any) => {
    if (article.is_free || isSubscribed) {
      const adminParam = isAdmin ? "?admin=true" : "";
      window.location.href = "/articles/" + article.id + adminParam;
      return;
    }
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

  // Max date for archive picker = yesterday IST
  const istYesterday = new Date(Date.now() + 5.5 * 60 * 60 * 1000 - 86400000).toISOString().split("T")[0];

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

  // Reusable article card renderer
  const ArticleCard = ({ article, showDelete = false }: { article: any; showDelete?: boolean }) => {
    const canRead = article.is_free || isSubscribed;
    const needsLogin = !article.is_free && !user;
    const alreadyRead = archiveReadIds.has(article.id);
    const alreadyInference = archiveInferenceIds.has(article.id);
    return (
      <div key={article.id} onClick={() => handleArticleClick(article)}
        style={{ background: "#111", border: "1px solid " + (canRead ? "#C9A84C33" : "#1e1e1e"), borderRadius: "8px", padding: "32px", cursor: "pointer", transition: "border-color 0.2s" }}
        onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = "#C9A84C66"}
        onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = canRead ? "#C9A84C33" : "#1e1e1e"}>
        <div style={{ display: "flex", gap: "8px", marginBottom: "16px", alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ background: article.is_free ? "#1a2a1a" : "#1a1a0a", color: article.is_free ? "#5a9e5a" : "#C9A84C", border: "1px solid " + (article.is_free ? "#5a9e5a44" : "#C9A84C44"), padding: "3px 10px", borderRadius: "20px", fontSize: "0.72rem", fontWeight: "bold" }}>
            {article.is_free ? "FREE" : "PREMIUM"}
          </span>
          <span style={{ background: "#1a1a1a", color: "#888", padding: "3px 10px", borderRadius: "20px", fontSize: "0.72rem" }}>{article.genre}</span>
          <span style={{ color: "#555", fontSize: "0.8rem", marginLeft: "auto" }}>{article.estimated_read_time} min read</span>
          {/* Archive progress badges */}
          {activeTab === "archive" && alreadyRead && (
            <span style={{ background: "#1a2a1a", color: "#5a9e5a", border: "1px solid #5a9e5a44", padding: "3px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: "600" }}>✓ Read</span>
          )}
          {activeTab === "archive" && alreadyInference && (
            <span style={{ background: "#1a1a2a", color: "#8888ff", border: "1px solid #8888ff44", padding: "3px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: "600" }}>✓ Attempted</span>
          )}
        </div>
        <h2 style={{ fontSize: "1.25rem", fontWeight: "normal", marginBottom: "12px", lineHeight: 1.4 }}>{article.title}</h2>
        <p style={{ opacity: 0.55, fontSize: "0.9rem", lineHeight: 1.65, marginBottom: "20px" }}>{article.body?.substring(0, 180)}...</p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ color: canRead ? "#C9A84C" : "#555", fontSize: "0.9rem", fontWeight: "bold" }}>
            {canRead ? "Read Article →" : needsLogin ? "Login to access →" : "Subscribe to unlock →"}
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
        {!article.is_free && (
          <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "1px solid #1a1a1a", display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {["Para Analysis", "Tone Guide", "Word Meanings", "Conclusion"].map(f => (
              <span key={f} style={{ background: "#0A0A0A", border: "1px solid #1e1e1e", color: "#555", padding: "4px 10px", borderRadius: "4px", fontSize: "0.75rem" }}>{f}</span>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <main style={{ background: "#0A0A0A", color: "#F5F0E8", fontFamily: "Georgia, serif", minHeight: "100vh" }}>
      {showProfile && <ProfilePanel />}

      <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid #1a1a1a", flexWrap: "wrap", gap: "8px" }}>
        <a href="/" style={{ color: "#C9A84C", fontWeight: "bold", fontSize: "1.2rem", textDecoration: "none" }}>Articles Daily+</a>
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

        {/* Tabs — Today / Archive (bimonthly only) */}
        {isSubscribed && (
          <div style={{ display: "flex", gap: "4px", marginBottom: "32px", background: "#111", border: "1px solid #1e1e1e", borderRadius: "8px", padding: "4px", width: "fit-content" }}>
            <button
              onClick={() => setActiveTab("today")}
              style={{ padding: "8px 20px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", fontWeight: "600", background: activeTab === "today" ? "#C9A84C" : "transparent", color: activeTab === "today" ? "#0A0A0A" : "#888", transition: "all 0.15s" }}>
              Today
            </button>
            {isBimonthly ? (
              <button
                onClick={() => setActiveTab("archive")}
                style={{ padding: "8px 20px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", fontWeight: "600", background: activeTab === "archive" ? "#C9A84C" : "transparent", color: activeTab === "archive" ? "#0A0A0A" : "#888", transition: "all 0.15s" }}>
                Past Articles
              </button>
            ) : (
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <button
                  disabled
                  title="Available on the 60-day ₹89 plan"
                  style={{ padding: "8px 20px", borderRadius: "6px", border: "none", cursor: "not-allowed", fontSize: "0.85rem", fontFamily: "Inter, sans-serif", fontWeight: "600", background: "transparent", color: "#444", display: "flex", alignItems: "center", gap: "6px" }}>
                  Past Articles 🔒
                </button>
              </div>
            )}
          </div>
        )}

        {isExpiringSoon && (
          <div style={{ background: "#C9A84C", color: "#0A0A0A", padding: "12px 20px", textAlign: "center", fontFamily: "Georgia, serif", fontSize: "15px", fontWeight: "bold", borderRadius: "6px", marginBottom: "24px" }}>
            Your subscription expires tomorrow!{" "}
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
                try { localStorage.setItem("htc_collapsed", next ? "1" : "0"); } catch(e) {}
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
            {loading ? (
              <div style={{ textAlign: "center", padding: "80px", opacity: 0.4 }}>Loading articles...</div>
            ) : articles.length === 0 ? (
              <div style={{ textAlign: "center", padding: "80px", opacity: 0.4 }}>No articles yet for today. Check back soon!</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {articles.map((article: any) => (
                  <ArticleCard key={article.id} article={article} showDelete={true} />
                ))}
              </div>
            )}
          </>
        )}

        {/* ARCHIVE TAB */}
        {activeTab === "archive" && (
          <div>
            <div style={{ marginBottom: "28px" }}>
              <p style={{ color: "#C9A84C", fontSize: "0.75rem", letterSpacing: "0.15em", marginBottom: "10px", fontFamily: "Inter, sans-serif" }}>SELECT A PAST DATE</p>
              <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="date"
                  max={istYesterday}
                  value={archiveDate}
                  onChange={e => {
                    setArchiveDate(e.target.value);
                    if (e.target.value) loadArchiveArticles(e.target.value);
                  }}
                  style={{ background: "#111", border: "1px solid #C9A84C44", color: "#F5F0E8", padding: "10px 16px", borderRadius: "6px", fontSize: "0.9rem", fontFamily: "Inter, sans-serif", cursor: "pointer", outline: "none" }}
                />
                {archiveDate && (
                  <span style={{ opacity: 0.45, fontSize: "0.85rem", fontFamily: "Inter, sans-serif" }}>
                    {new Date(archiveDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  </span>
                )}
              </div>
              <p style={{ opacity: 0.35, fontSize: "0.75rem", marginTop: "8px", fontFamily: "Inter, sans-serif" }}>
                ✓ Read and ✓ Attempted badges show your progress on each article.
              </p>
            </div>

            {!archiveDate && (
              <div style={{ textAlign: "center", padding: "60px 20px", opacity: 0.35 }}>
                <div style={{ fontSize: "2rem", marginBottom: "12px" }}>📅</div>
                <div style={{ fontSize: "0.9rem", fontFamily: "Inter, sans-serif" }}>Pick a date above to view past articles</div>
              </div>
            )}

            {archiveLoading && (
              <div style={{ textAlign: "center", padding: "60px", opacity: 0.4, fontFamily: "Inter, sans-serif" }}>Loading...</div>
            )}

            {!archiveLoading && archiveDate && archiveArticles.length === 0 && (
              <div style={{ textAlign: "center", padding: "60px 20px", opacity: 0.4 }}>
                <div style={{ fontSize: "0.9rem", fontFamily: "Inter, sans-serif" }}>No articles found for this date.</div>
              </div>
            )}

            {!archiveLoading && archiveArticles.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {archiveArticles.map((article: any) => (
                  <ArticleCard key={article.id} article={article} showDelete={false} />
                ))}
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