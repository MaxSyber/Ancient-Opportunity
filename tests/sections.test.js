import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sections } from "../src/data/sections.js";
import { renderSection } from "../dist-server/render.js";
import handler from "../api/sections/[section].js";

const env = { VITE_SUPABASE_URL: "https://example.test", VITE_SUPABASE_PUBLISHABLE_KEY: "test" };

test("Vercel routes all section links and keeps Jobs at the root", async t => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.deepEqual(config.redirects.find(rule => rule.source === "/jobs"),
    { source: "/jobs", destination: "/", permanent: false });
  assert.ok(config.rewrites.some(rule => rule.source === "/jobs/:slug"));
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json([]));
  const titles = new Set();
  for (const section of sections.filter(s => s.path !== "/")) {
    const rewrite = config.rewrites.find(rule => rule.source === section.path);
    assert.equal(rewrite.destination, "/api/sections" + section.path);
    const { body, status } = await renderSection(rewrite.destination, env);
    assert.equal(status, 200);
    const url = "https://ancientopportunity.com" + section.path;
    assert.ok(body.includes(`rel="canonical" href="${url}"`));
    assert.ok(body.includes(`property="og:url" content="${url}"`));
    assert.ok(body.includes(`name="description" content="${section.description}"`));
    assert.ok(body.includes(`name="robots" content="${section.indexable ? "index" : "noindex"}, follow"`));
    titles.add(body.match(/<title>(.+?)<\/title>/)[1]);
    for (const tab of sections) assert.ok(body.includes(`href="${tab.path}"`));
    assert.equal(body.split(`href="${section.path}" aria-current="page"`).length - 1, 2);
    assert.match(body, /id="section-data"/);
    assert.doesNotMatch(body, /JobPosting|Loading job listings/);
    assert.equal((await renderSection(section.path + "/", env)).location, section.path);
  }
  assert.equal(titles.size, 4);
  assert.equal(fetch.mock.calls.length, 2);
  assert.equal((await renderSection("/unknown", env)).status, 404);
});

test("conference calendar is available before JavaScript, even without Supabase", async () => {
  const response = {
    setHeader() {},
    writeHead(status) { this.status = status; return this; },
    end(body) { this.body = body; },
  };
  await handler({ method: "GET", url: "/conferences?section=creators" }, response);
  assert.equal(response.status, 200);
  assert.match(response.body, /Society for American Archaeology/);
  assert.match(response.body, /aria-label="Featured conference"/);
});

test("server renders only public, current listings and serializes safe display fields", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async url => {
    if (url.pathname === "/rest/v1/field_schools") return Response.json([
      { id: 1, is_active: true, program_name: "Archaeology Field Lab", contact_email: "private@example.com" },
      { id: 2, is_active: false, program_name: "Hidden school" },
      { id: 3, is_active: true, program_name: "Past school", end_date: "2001-04-02" },
    ]);
    return Response.json([
      { id: 1, status: "approved", name: "Public educator", channel_bio: "</script><script>alert(1)</script>", contact_email: "private@example.com" },
      { id: 2, status: "pending", name: "Pending creator" },
    ]);
  });
  const schools = await renderSection("/field-schools", env);
  assert.match(schools.body, /<h3>Archaeology Field Lab<\/h3>/);
  assert.doesNotMatch(schools.body, /Hidden school|Past school|private@example.com/);
  const schoolURL = fetch.mock.calls[0].arguments[0];
  assert.equal(schoolURL.searchParams.get("is_active"), "eq.true");
  assert.match(schoolURL.searchParams.get("or"), /end_date.is.null,end_date.gte./);

  const creators = await renderSection("/creators", env);
  assert.match(creators.body, /<h3>Public educator<\/h3>/);
  assert.doesNotMatch(creators.body, /Pending creator|private@example.com|<script>alert/);
  assert.equal(fetch.mock.calls[1].arguments[0].pathname, "/rest/v1/rpc/get_approved_social_listings");
  for (const call of fetch.mock.calls) {
    assert.doesNotMatch(call.arguments[0].searchParams.get("select"), /\*|contact/);
    assert.equal(call.arguments[1].headers.apikey, "test");
  }
});

test("failed directory queries offer a retry and keep the navigation available", async t => {
  t.mock.method(console, "error", () => {});
  for (const path of ["/field-schools", "/creators"]) {
    const { status, body } = await renderSection(path, {});
    assert.equal(status, 503);
    assert.match(body, /noindex, follow/);
    assert.match(body, /Try again/);
    assert.match(body, /href="\/conferences"/);
    assert.doesNotMatch(body, /Missing Supabase configuration/);
  }
});
