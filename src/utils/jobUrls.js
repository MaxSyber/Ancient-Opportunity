export const siteOrigin = "https://ancientopportunity.com";

export function parseJobId(segment) {
  const match = /^([1-9]\d{0,18})(?:-[a-z0-9-]+)?$/i.exec(segment);
  return match && BigInt(match[1]) <= 9223372036854775807n ? match[1] : null;
}

function slugify(value) {
  return (value || "").normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function jobPath(job) {
  const title = slugify(job.title) || "archaeology-job";
  const state = slugify(job.location.state);
  const suffix = state && !`-${title}-`.includes(`-${state}-`) ? `-${state}` : "";
  const full = title + suffix;
  const boundary = full.lastIndexOf("-", 110);
  const slug = full.length > 110 ? full.slice(0, boundary > 0 ? boundary : 110) : full;
  return `/jobs/${job.id}-${slug}`;
}

export function jobUrl(job) {
  return siteOrigin + jobPath(job);
}

export function publicLink(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {
    // Legacy imports may contain text in place of a link.
  }
  return "";
}
