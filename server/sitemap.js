import { sections } from "../src/data/sections.js";
import { normalizeJobRow } from "../src/data/jobs.js";
import { jobUrl, siteOrigin } from "../src/utils/jobUrls.js";
import { hasHeadlineAndEmployer } from "../src/utils/jobEligibility.js";
import { activeListings } from "./jobs.js";

export async function sitemap(env) {
  // jobUrl is restricted to the trusted origin, decimal IDs and ASCII slugs.
  const urls = sections.filter(section => section.indexable).map(section => siteOrigin + section.path);
  for await (const row of activeListings(env)) {
    if (hasHeadlineAndEmployer(row)) urls.push(jobUrl(normalizeJobRow(row)));
  }
  return {
    status: 200,
    type: "application/xml; charset=utf-8",
    body: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>\n`,
  };
}
