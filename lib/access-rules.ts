// Access rules for articles. These are plain functions, so both server routes and
// browser pages can use them. The server routes are the real lock; the pages use
// the same rules only to show the right buttons.

export const ADMIN_EMAIL = "prncparida@gmail.com";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Plans that get the full archive (past articles and the genre filter)
export const FULL_ARCHIVE_PLANS = ["bimonthly", "yearly"];

export type AccessUser = {
  display_name?: string | null;
  is_subscribed: boolean | null;
  subscribed_until: string | null;
  plan: string | null;
  plan_start: string | null;
  access_window_rule: boolean | null;
} | null;

export type AccessArticle = {
  is_free: boolean | null;
  article_date: string | null; // YYYY-MM-DD
};

// Calendar date (YYYY-MM-DD) in India for a moment in time
export function istDate(ts: string | number | Date): string {
  return new Date(new Date(ts).getTime() + IST_OFFSET_MS).toISOString().split("T")[0];
}

// The moment an IST calendar date begins
function istDayStartMs(date: string): number {
  return new Date(date + "T00:00:00+05:30").getTime();
}

export function isActiveSubscriber(user: AccessUser): boolean {
  if (!user || !user.is_subscribed) return false;
  if (!user.subscribed_until) return true;
  return new Date(user.subscribed_until).getTime() > Date.now();
}

// True when this user gets the full archive (past articles, genre filter)
export function hasFullArchive(user: AccessUser, isAdmin = false): boolean {
  if (isAdmin) return true;
  return isActiveSubscriber(user) && FULL_ARCHIVE_PLANS.includes(user?.plan ?? "");
}

// First date a monthly/weekly subscriber can read premium articles from.
// Returns null when there is no date limit.
export function windowStartDate(user: AccessUser): string | null {
  if (!user || !isActiveSubscriber(user)) return null;
  if (FULL_ARCHIVE_PLANS.includes(user.plan ?? "")) return null;
  if (!user.access_window_rule) return null; // older subscribers keep full access until they renew
  return istDate(user.plan_start ?? Date.now());
}

// Can this visitor read the full text of this article?
export function canReadArticle(user: AccessUser, article: AccessArticle, isAdmin = false): boolean {
  if (isAdmin) return true;
  if (!article.article_date) return false;

  if (article.is_free) {
    if (isActiveSubscriber(user)) return true;
    // Free articles stay open to everyone for 24 hours from the start of their date (IST)
    return Date.now() < istDayStartMs(article.article_date) + DAY_MS;
  }

  if (!user || !isActiveSubscriber(user)) return false;
  if (FULL_ARCHIVE_PLANS.includes(user.plan ?? "")) return true;
  if (!user.access_window_rule) return true; // older subscribers keep full access until they renew

  const start = windowStartDate(user);
  return start !== null && article.article_date >= start;
}