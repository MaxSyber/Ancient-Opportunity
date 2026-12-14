import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { normalizeJobRow } from "../src/data/jobs.js";
import { jobPath, jobUrl, parseJobId } from "../src/utils/jobUrls.js";
import { isActive } from "../src/utils/jobEligibility.js";
import { renderJob } from "../dist-server/render.js";
import { sitemap } from "../server/sitemap.js";
import handler from "../api/jobs/[slug].js";
import sitemapHandler from "../api/sitemap.js";

const env = { VITE_SUPABASE_URL: "https://example.test", VITE_SUPABASE_PUBLISHABLE_KEY: "test" };
const row = {
  listing_id: "241", status: "approved", posting_title: "On Call Field Archaeologist - Reno, Nevada",
  state: "Nevada", company: "Field & Lab", posted_date: "2025-01-03", is_direct_post: true,
  description: "Survey land and record finds.\n\nApplicants need a degree in archaeology and field experience.",
  apply_url: "https://example.com/apply", company_website: "https://example.com",
  salary_min: 20, salary_max: 35, salary_unit: "hourly", employment_type: "Temporary Full-Time",
};
const path = "/jobs/241-on-call-field-archaeologist-reno-nevada";
const url = "https://ancientopportunity.com" + path;

function stub(t, rows) {
  return t.mock.method(globalThis, "fetch", async () => Response.json(rows));
}

test("URLs survive repeated titles, dates, accents, punctuation and bigint IDs", () => {
  assert.equal(jobPath(normalizeJobRow(row)), path);
  assert.equal(jobUrl(normalizeJobRow({ ...row, posted_date: null })), url);
  assert.equal(jobPath(normalizeJobRow({ ...row, listing_id: "9223372036854775807", posting_title: "Café & Lab" })),
    "/jobs/9223372036854775807-cafe-and-lab-nevada");
  assert.equal(parseJobId("9223372036854775807-lab"), "9223372036854775807");
  for (const bad of ["0", "001", "-1", "1.2", "9223372036854775808", "3/other", "4ABC"]) {
    assert.equal(parseJobId(bad), null);
  }
});

test("server sends the complete page and safe, matching metadata before hydration", async t => {
  const fetch = stub(t, [{ ...row, contact_email: "private@example.com" }]);
  const { status, body } = await renderJob(path, env);
  assert.equal(status, 200);
  assert.equal(fetch.mock.calls.length, 1);
  const [request, options] = fetch.mock.calls[0].arguments;
  assert.equal(request.searchParams.get("id"), "eq.241");
  assert.equal(request.searchParams.get("status"), "eq.approved");
  assert.doesNotMatch(request.searchParams.get("select"), /\*|contact/);
  assert.equal(options.headers.apikey, "test");
  assert.doesNotMatch(body, /private@example.com/);
  assert.doesNotMatch(body, />Saved?<\/button>/);
  assert.match(body, />Copy link<\/button>/);
  assert.equal(body.match(/rel="canonical"/g).length, 1);
  for (const text of [`href="${url}"`, `property="og:url" content="${url}"`, "<h1", row.posting_title,
    "Field &amp; Lab", row.description, "$20–$35/hour", 'href="https://example.com/apply"', "Back to Job Board"]) {
    assert.ok(body.includes(text), text);
  }
  const posting = JSON.parse(body.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.equal(posting.title, "On Call Field Archaeologist");
  assert.equal(posting.datePosted, row.posted_date);
  assert.equal(posting.jobLocation.address.addressCountry, "US");
  assert.equal(posting.validThrough, undefined);
  assert.equal(posting.directApply, undefined);
  assert.equal(posting.description, "<p>Survey land and record finds.</p><p>Applicants need a degree in archaeology and field experience.</p>");
  for (const match of body.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)) assert.ok(existsSync("dist" + match[1]));
});

test("unknown companies use the building icon without an image request or preload", async t => {
  const rows = [row];
  stub(t, rows);
  const missing = await renderJob(path, env);
  assert.match(missing.body, /aria-label="Field &amp; Lab logo unavailable"/);
  assert.doesNotMatch(missing.body, /(?:src|href)="\/Images\/Company_Logos\//);

  rows[0] = { ...row, company: "WSP" };
  const present = await renderJob(path, env);
  assert.match(present.body, /src="\/Images\/Company_Logos\/wsp.png"/);
  assert.doesNotMatch(present.body, /logo unavailable/);
});

test("changed headlines, bare IDs and stale slugs resolve through the approved ID", async t => {
  stub(t, [row]);
  for (const input of ["/jobs/241", "/jobs/241-old-title", "/jobs/241-OLD", path + "/"]) {
    assert.deepEqual(await renderJob(input, env), { status: 308, location: path, body: "" });
  }
});

test("malformed requests skip Supabase entirely", async t => {
  const fetch = stub(t, [row]);
  for (const input of ["/jobs/bad", "/jobs/241/other", "/jobs/0", "/jobs/241-%2F"]) {
    assert.equal((await renderJob(input, env)).status, 404);
  }
  assert.equal(fetch.mock.calls.length, 0);
});

test("pending, expired, deleted and missing records never disclose details or redirects", async t => {
  const rows = [];
  stub(t, rows);
  for (const item of [null, { status: "pending" }, { status: null }, { closing_date: "2000-01-02" }]) {
    if (item) rows[0] = { ...row, ...item };
    const page = await renderJob("/jobs/241", env);
    assert.equal(page.status, 404);
    assert.equal(page.location, undefined);
    assert.doesNotMatch(page.body, /Field Archaeologist|JobPosting|job-data/);
    assert.doesNotMatch((await sitemap(env)).body, /jobs\//);
  }
  assert.ok(isActive({ ...row, closing_date: "2026-01-10" }, "2026-01-10"));
});

test("bad links and incomplete information suppress rich results, and script text stays inert", async t => {
  const rows = [];
  stub(t, rows);
  for (const change of [{ state: "Remote" }, { state: null }, { posted_date: null },
    { company: "" }, { state: "Nevada / Utah" }, { apply_url: "javascript:alert(1)" }]) {
    rows[0] = { ...row, ...change };
    const page = await renderJob(jobPath(normalizeJobRow(rows[0])), env);
    assert.equal(page.status, 200);
    assert.doesNotMatch(page.body, /JobPosting|href="javascript:/);
  }
  rows[0] = { ...row, description: 'Quotes " & </script><script>alert(1)</script>' };
  const { body } = await renderJob(path, env);
  assert.doesNotMatch(body, /<script>alert/);
  assert.match(body, /&lt;script&gt;/);
});

test("sitemap paginates by ID and returns only eligible canonical URLs", async t => {
  const page = Array.from({ length: 250 }, (_, i) => ({ ...row, listing_id: String(i + 1) }));
  const fetch = t.mock.method(globalThis, "fetch", async request => {
    assert.equal(request.searchParams.get("status"), "eq.approved");
    assert.equal(request.searchParams.get("description"), "match.[^[:space:]]");
    assert.ok(!request.searchParams.get("select").includes("description"));
    return Response.json(request.searchParams.get("id") === "gt.0" ? page :
      [{ ...row, listing_id: "251", company: null }, { ...row, listing_id: "252" }]);
  });
  const { body } = await sitemap(env);
  assert.equal(fetch.mock.calls[1].arguments[0].searchParams.get("id"), "gt.250");
  assert.equal(body.match(/<loc>/g).length, 255);
  for (const path of ["/", "/field-schools", "/conferences", "/creators"]) {
    assert.ok(body.includes(`<loc>https://ancientopportunity.com${path}</loc>`));
  }
  assert.doesNotMatch(body, /field-equipment|\/jobs<\/loc>/);
  assert.ok(body.includes(url));
  assert.doesNotMatch(body, /jobs\/251-/);
  assert.match(body, /jobs\/252-/);
});

function request(handler, url, method = "GET") {
  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    writeHead(status, headers) { this.status = status; Object.assign(this.headers, headers); return this; },
    end(body) { this.body = body; },
  };
  return handler({ method, url }, response).then(() => response);
}

test("Vercel handlers support rewritten paths, HEAD, no-store and transient errors", async t => {
  const previous = process.env;
  process.env = { ...previous, ...env };
  t.after(() => { process.env = previous; });
  const fetch = stub(t, [row]);
  const response = await request(handler, "/api" + path + "?slug=999");
  assert.equal(response.status, 200);
  assert.equal(response.headers["Cache-Control"], "private, no-store");
  assert.equal((await request(handler, path, "HEAD")).body, undefined);
  assert.equal((await request(handler, path, "POST")).status, 405);
  assert.match((await request(sitemapHandler, "/sitemap.xml")).headers["Content-Type"], /xml/);
  fetch.mock.mockImplementation(async () => new Response("down", { status: 500 }));
  t.mock.method(console, "error", () => {});
  for (const result of [await request(handler, path), await request(sitemapHandler, "/sitemap.xml")]) {
    assert.equal(result.status, 503);
    assert.equal(result.headers["Retry-After"], "60");
  }
});
