import { supabaseAdmin } from "./server";
import type { AccessUser } from "./access-rules";

// Loads what the access rules need for one user. Returns null for logged-out visitors.
export async function loadAccessUser(userId: string | null | undefined): Promise<AccessUser> {
  if (!userId) return null;
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("display_name, is_subscribed, subscribed_until, plan, plan_start, access_window_rule")
    .eq("id", userId)
    .single();
  if (error) console.error("loadAccessUser error:", error);
  return (data as AccessUser) ?? null;
}