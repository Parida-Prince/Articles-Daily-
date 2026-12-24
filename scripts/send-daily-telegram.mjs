// scripts/send-daily-telegram.mjs
const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
  throw new Error("Missing one or more required environment variables.");
}

// Helper: Escape characters that break Telegram HTML parse_mode
function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// 1. Clean SUPABASE_URL (removes trailing slashes or accidental /rest/v1)
const baseUrl = SUPABASE_URL.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");

// 2. Get today's date in IST (YYYY-MM-DD and DD Mon YYYY)
const nowIST = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
const yyyy = nowIST.getFullYear();
const mm = String(nowIST.getMonth() + 1).padStart(2, "0");
const dd = String(nowIST.getDate()).padStart(2, "0");
const todayISO = `${yyyy}-${mm}-${dd}`;
const displayDate = nowIST.toLocaleDateString("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

// 3. Build headers (handles both new sb_secret_ keys and legacy JWT keys)
const dbHeaders = {
  apikey: SUPABASE_SERVICE_ROLE_KEY.trim(),
};
if (SUPABASE_SERVICE_ROLE_KEY.trim().startsWith("eyJ")) {
  dbHeaders.Authorization = `Bearer ${SUPABASE_SERVICE_ROLE_KEY.trim()}`;
}

// 4. Fetch today's 4 articles from Supabase
const dbRes = await fetch(
  `${baseUrl}/rest/v1/articles?article_date=eq.${todayISO}&select=genre,source,is_free,passage_conclusion,estimated_read_time`,
  { headers: dbHeaders }
);

if (!dbRes.ok) {
  throw new Error(`Supabase error (${dbRes.status}): ${await dbRes.text()}`);
}

const articles = await dbRes.json();
if (!Array.isArray(articles) || articles.length === 0) {
  throw new Error(`No articles found in Supabase for ${todayISO}`);
}

// 5. Identify Free Read vs. 3 Locked Reads
const freeArticle = articles.find((a) => a.is_free === true) || articles[0];
const lockedBullets = articles
  .filter((a) => a !== freeArticle)
  .map((a) => `• ${escapeHtml(a.source)}`)
  .join("\n");

const readTime = freeArticle.estimated_read_time || 4;
const genre = escapeHtml(freeArticle.genre);
const source = escapeHtml(freeArticle.source);
const teaser = escapeHtml(freeArticle.passage_conclusion);

// 6. Format Option 1: The Editorial Dispatch (Telegram HTML)
const message = [
  `<b>ARTICLES DAILY+ · ${displayDate}</b>`,
  ``,
  `<b>FREE READ — ${genre}</b>`,
  `<i>${source} · ${readTime} min read</i>`,
  ``,
  `<blockquote>${teaser}</blockquote>`,
  ``,
  `<i>Test your inference accuracy on today's passage below.</i>`,
  ``,
  `<b>Also in today's edition:</b>`,
  lockedBullets,
].join("\n");

// 7. Send to Telegram with HTML formatting & stacked inline buttons
const tgRes = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN.trim()}/sendMessage`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    chat_id: TELEGRAM_CHAT_ID.trim(),
    text: message,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "📖 Read Free Passage",
            url: `https://www.articlesdaily.in/free/${todayISO}`,
          },
        ],
        [
          {
            text: "🔓 Unlock All 4 Reads + Scan Mode",
            url: "https://articlesdaily.in/#pricing",
          },
        ],
      ],
    },
  }),
});

if (!tgRes.ok) {
  throw new Error(`Telegram error (${tgRes.status}): ${await tgRes.text()}`);
}

console.log(`Successfully posted Editorial Dispatch for ${todayISO}.`);