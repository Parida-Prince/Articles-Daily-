import { NextResponse } from "next/server";
import { getUserFromRequest } from "../../../lib/server";
import { loadAccessUser } from "../../../lib/access-server";
import { ADMIN_EMAIL, isActiveSubscriber, hasFullArchive, windowStartDate } from "../../../lib/access-rules";

// Returns only the logged-in user's own access status. Used by the articles listing page.
export async function GET(req: Request) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ logged_in: false, active: false, full_archive: false, window_from: null });
  }

  const isAdmin = user.email === ADMIN_EMAIL;
  const profile = await loadAccessUser(user.id);

  return NextResponse.json({
    logged_in: true,
    active: isActiveSubscriber(profile),
    full_archive: hasFullArchive(profile, isAdmin),
    window_from: windowStartDate(profile), // e.g. "2026-12-20", or null when there is no date limit
  });
}