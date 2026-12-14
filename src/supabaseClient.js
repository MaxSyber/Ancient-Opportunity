import { createClient } from "@supabase/supabase-js";

// Server reads use the public REST API without a browser session.
export const supabase = import.meta.env.SSR ? null : createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);
