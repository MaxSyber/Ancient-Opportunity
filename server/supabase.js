export async function readPublicRows(env, resource, params) {
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!key || !env.VITE_SUPABASE_URL) throw new Error("Missing Supabase configuration");
  const url = new URL(`/rest/v1/${resource}`, env.VITE_SUPABASE_URL);
  url.search = new URLSearchParams(params);
  const response = await fetch(url, {
    headers: { apikey: key },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Public lookup failed (${response.status})`);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error("Invalid public lookup response");
  return rows;
}
