import { readPublicRows } from "./supabase.js";
import { isActive } from "../src/utils/jobEligibility.js";

// PostgREST casts bigint before JSON encoding to preserve the entire ID.
const common = "listing_id:id::text,status,posting_title,title,state,company";
const details = "description,posted_date,company_website,employment_type,salary_min,salary_max,salary_unit,apply_url,is_direct_post";
const pageSize = 250;

async function readRows(env, fields, filters) {
  return readPublicRows(env, "job_listings", {
    select: fields + (env.JOB_CLOSING_DATE_ENABLED === "true" ? ",closing_date" : ""),
    status: "eq.approved",
    ...filters,
  });
}

export async function readJob(env, id) {
  const [row] = await readRows(env, `${common},${details}`, { id: `eq.${id}`, limit: "1" });
  return row?.listing_id === id && isActive(row) ? row : null;
}

export async function* activeListings(env) {
  let cursor = "0";
  const today = new Date().toISOString().slice(0, 10);
  while (true) {
    const rows = await readRows(env, common, {
      id: `gt.${cursor}`, order: "id.asc", limit: String(pageSize),
      // Enforce the description requirement without downloading every description.
      description: "match.[^[:space:]]",
    });
    if (!rows.length) return;
    for (const row of rows) {
      if (!/^[1-9]\d*$/.test(row.listing_id) || BigInt(row.listing_id) <= BigInt(cursor)) {
        throw new Error("Unexpected sitemap order");
      }
      cursor = row.listing_id;
      if (isActive(row, today)) yield row;
    }
    if (rows.length < pageSize) return;
  }
}
