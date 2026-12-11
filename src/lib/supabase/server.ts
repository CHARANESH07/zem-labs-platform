import { createServerClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { config } from "../config";

/**
 * Supabase server client (staging/production auth path).
 * Only usable when AUTH_PROVIDER=supabase and SUPABASE_URL is configured.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    config.supabaseUrl ?? "",
    config.supabaseAnonKey ?? "",
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
          try {
            for (const c of cookiesToSet) {
              cookieStore.set(c.name, c.value, c.options);
            }
          } catch {
            // Server Component context — ignore (middleware handles set).
          }
        },
      },
    }
  );
}
