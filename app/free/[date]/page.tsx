import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

// Server-side redirect: /free/2026-12-22 -> the free article for that date.
// /free/today -> today's free article (IST date).
// Uses the same public view the articles page already reads.
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const IST_MS = 5.5 * 60 * 60 * 1000;

export default async function FreeArticleByDate({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;

  const day =
    date === "today"
      ? new Date(Date.now() + IST_MS).toISOString().split("T")[0]
      : date;

  // Anything that isn't a plain YYYY-MM-DD date goes to the articles list
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    redirect("/articles");
  }

  const { data } = await supabase
    .from("article_cards")
    .select("id")
    .eq("article_date", day)
    .eq("is_free", true)
    .limit(1);

  // redirect() throws internally, so it must stay outside any try/catch
  if (data && data.length > 0) {
    redirect(`/articles/${data[0].id}`);
  }

  // No free article for that date: show the articles list instead
  redirect("/articles");
}
