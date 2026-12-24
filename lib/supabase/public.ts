import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

export const STORE_TAG = "store";

/** Cliente anónimo para la tienda. Sin cookies: las lecturas se cachean 60 s y se invalidan desde el panel. */
export function publicClient() {
  return createClient<Database>(supabaseUrl(), supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, next: { tags: [STORE_TAG], revalidate: 60 } } as RequestInit),
    },
  });
}
