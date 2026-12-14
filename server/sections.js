import { normalizeFieldSchoolRow } from "../src/data/fieldSchools.js";
import { normalizeSocialListing } from "../src/data/socialListings.js";
import { readPublicRows } from "./supabase.js";

export async function readSection(path, env) {
  if (path === "/field-schools") {
    // Include the final day even for visitors in UTC−12. The browser refines this to local time.
    const earliestToday = new Date(Date.now() - 12 * 3600000).toISOString().slice(0, 10);
    const rows = await readPublicRows(env, "field_schools", {
      select: "id,is_active,program_name,location,website_url,start_date,end_date,application_deadline,cost,season_year,organization,format,methods_taught,program_description",
      is_active: "eq.true",
      or: `(end_date.is.null,end_date.gte.${earliestToday})`,
      order: "start_date.asc.nullslast",
    });
    return rows.filter(row => row.is_active === true && (!row.end_date || row.end_date >= earliestToday))
      .map(normalizeFieldSchoolRow);
  }

  if (path === "/creators") {
    const rows = await readPublicRows(env, "rpc/get_approved_social_listings", {
      select: "id,status,name,instagram_url,tiktok_url,youtube_url,x_url,podcast_url,website_url,primary_profile_url,content_focus,channel_bio",
      status: "eq.approved",
    });
    return rows.filter(row => row.status === "approved").map(normalizeSocialListing);
  }
}
