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
const lockedSources = articles
  .filter((a) => a !== freeArticle)
  .map((a) => a.source)
  .join(" • ");

const readTime = freeArticle.estimated_read_time || 4;
const teaser = freeArticle.passage_conclusion;

// 6. Format the exact Daily VARC Read post
const message = [
  `⚡ Daily VARC Read | ${displayDate}`,
  ``,
  `🆓 FREE READ — ${freeArticle.genre} | ${freeArticle.source}`,
  `${teaser} Read the ${readTime}-min passage & test your inference accuracy.`,
  ``,
  `👉 Read Free: https://www.articlesdaily.in/free/${todayISO}`,
  ``,
  `🔒 Locked in Articles Daily+ (3 more reads today):`,
  `${lockedSources}`,
  ``,
  `📌 Unlock all 4 daily reads + Scan Mode:`,
  `https://articlesdaily.in/#pricing`,
].join("\n");

// 7. Send to Telegram
const tgRes = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN.trim()}/sendMessage`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    chat_id: TELEGRAM_CHAT_ID.trim(),
    text: message,
    disable_web_page_preview: false,
  }),
});

if (!tgRes.ok) {
  throw new Error(`Telegram error (${tgRes.status}): ${await tgRes.text()}`);
}

console.log(`Successfully posted Daily VARC Read for ${todayISO}.`);