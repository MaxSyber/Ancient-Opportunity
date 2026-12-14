import { jobUrl } from "../src/utils/jobUrls.js";
import { isIndexable } from "../src/utils/jobEligibility.js";

// Only unambiguous, single US jurisdictions can be inferred from the current state field.
const states = new Set(("Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|" +
  "Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|" +
  "Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|" +
  "North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|" +
  "Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming").split("|"));

const employment = new Map([
  ["Full-Time", "FULL_TIME"], ["Part-Time", "PART_TIME"], ["Temporary", "TEMPORARY"],
  ["Temporary Full-Time", ["TEMPORARY", "FULL_TIME"]], ["Internship", "INTERN"],
]);

function descriptionHtml(text) {
  const escaped = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return escaped.trim().split(/\r?\n\s*\r?\n/).map(p => `<p>${p.replace(/\r?\n/g, "<br>")}</p>`).join("");
}

export function jobPosting(row, job, today = new Date().toISOString().slice(0, 10)) {
  const region = row.state?.trim();
  const date = row.posted_date;
  if (!isIndexable(row) || !job.urls.apply || !states.has(region) ||
      !row.posting_title?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) return null;

  // Remove a recognizable location suffix, retaining hyphenated job titles.
  const parts = job.title.split(/\s+[-–—]\s+/);
  const tail = parts.at(-1);
  const hasLocation = parts.length > 1 && (tail === region || tail.endsWith(", " + region));
  const title = hasLocation ? parts.slice(0, -1).join(" - ") : job.title;
  if (!title || title.includes(region) || /\bremote\b/i.test(title) || row.description.trim() === title) return null;

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title,
    description: descriptionHtml(row.description),
    datePosted: date,
    validThrough: row.closing_date || undefined,
    url: jobUrl(job),
    hiringOrganization: {
      "@type": "Organization",
      name: job.employer.name,
      sameAs: job.employer.website || undefined,
    },
    jobLocation: {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressRegion: region, addressCountry: "US" },
    },
    employmentType: employment.get(job.employmentType),
  };
}

export function jobMetadata(row, job) {
  const location = row.state?.trim();
  const headline = [job.title, location && !job.title.includes(location) && location]
    .filter(Boolean).join(" in ");
  const intro = `${headline} at ${job.employer.name} (job #${job.id}).`;
  const summary = [intro, row.employment_type, row.description].filter(Boolean).join(" ").replace(/\s+/g, " ");
  return {
    title: `${headline} | ${job.employer.name} | Ancient Opportunity #${job.id}`,
    description: summary.length <= 165 ? summary : summary.slice(0, 162).replace(/\s+\S*$/, "") + "…",
    canonical: jobUrl(job),
    indexable: isIndexable(row),
    posting: jobPosting(row, job),
  };
}
