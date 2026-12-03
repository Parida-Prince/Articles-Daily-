import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  istNow.setDate(istNow.getDate() + 2);
  const targetDate = istNow.toISOString().split("T")[0];

  const { data: expiring, error } = await supabase
    .from("users")
    .select("id, display_name, email, subscribed_until")
    .eq("is_subscribed", true)
    .gte("subscribed_until", `${targetDate}T00:00:00`)
    .lt("subscribed_until", `${targetDate}T23:59:59`)
    .or(`last_reminder_sent_for.is.null,last_reminder_sent_for.neq.${targetDate}`);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sentCount = 0;

  for (const u of expiring ?? []) {
    if (!u.email) continue;

    const emailRes = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": process.env.BREVO_API_KEY!,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Articles Daily+", email: process.env.BREVO_SENDER_EMAIL },
        to: [{ email: u.email, name: u.display_name || "" }],
        subject: "Your VARC subscription expires in 2 days",
        htmlContent: `<div style="text-align:center; background-color:#0a0a0a; padding:24px 0;">
            <img src="https://xihlnqmdwizqzkgeccob.supabase.co/storage/v1/object/public/email-assets/Screenshot%202026-06-21%20095854.png" alt="Articles Daily+" style="max-width:320px; width:100%; height:auto;" />
          </div>
          <p>Hi ${u.display_name || "there"},</p>
          <p>Your Articles Daily+ access ends in 2 days. Renew now to keep your streak and VRS score climbing.</p>
          <p><a href="https://articlesdaily.in/#pricing">Renew here</a></p>`,
      }),
    });

    if (emailRes.ok) {
      sentCount++;
      await supabase.from("users").update({ last_reminder_sent_for: targetDate }).eq("id", u.id);
    }
  }

  return NextResponse.json({ sent: sentCount, candidates: expiring?.length ?? 0 });
}