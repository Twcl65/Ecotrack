"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";

/** Resolve username or email to the Supabase Auth email for sign-in. */
export async function resolveLoginEmail(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (trimmed.includes("@")) return trimmed.toLowerCase();

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("system_users")
      .select("email")
      .eq("username", trimmed)
      .maybeSingle();

    if (data?.email) return data.email.toLowerCase();
  } catch {
    // Continue to the Auth account lookup below.
  }

  if (hasAdminClient()) {
    try {
      const admin = createAdminClient();
      const { data } = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      const account = data.users.find((user) => {
        const metadata = user.user_metadata as Record<string, unknown>;
        return (
          String(metadata.username ?? "").toLowerCase() === trimmed.toLowerCase()
        );
      });
      if (account?.email) return account.email.toLowerCase();
    } catch {
      // Fall through to the legacy local email format.
    }
  }

  return `${trimmed}@ecotrack.local`;
}
