import { renderToStaticMarkup, renderToString } from "react-dom/server";
import App from "../src/App.jsx";
import { findSection } from "../src/data/sections.js";
import { readSection } from "./sections.js";
import JobPage from "../src/pages/JobPage.jsx";
import { normalizeJobRow } from "../src/data/jobs.js";
import { jobPath, parseJobId, siteOrigin } from "../src/utils/jobUrls.js";
import { jobMetadata } from "./seo.js";
import { readJob } from "./jobs.js";

// Escape '<' even inside JSON strings so user input cannot close a script tag.
function json(value) {
  return { __html: JSON.stringify(value).replaceAll("<", "\\u003c") };
}

function Metadata({ meta }) {
  const image = siteOrigin + "/Images/AO%20Primary.png";
  return (
    <>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
      <meta name="robots" content={meta.indexable ? "index, follow" : "noindex, follow"} />
      <link rel="canonical" href={meta.canonical} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Ancient Opportunity" />
      <meta property="og:title" content={meta.title} />
      <meta property="og:description" content={meta.description} />
      <meta property="og:url" content={meta.canonical} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content="Ancient Opportunity" />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={meta.title} />
      <meta name="twitter:description" content={meta.description} />
      <meta name="twitter:image" content={image} />
      {meta.posting && <script type="application/ld+json" dangerouslySetInnerHTML={json(meta.posting)} />}
    </>
  );
}

function documentResponse(status, assets, { meta, page, props, dataId, message }) {
  const html = renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="stylesheet" href={assets.css} />
        {meta ? <Metadata meta={meta} /> : (
          <>
            <title>{message + " | Ancient Opportunity"}</title>
            <meta name="robots" content="noindex" />
          </>
        )}
      </head>
      <body>
        {page ? (
          <>
            <div id="root" dangerouslySetInnerHTML={{ __html: renderToString(page) }} />
            <script id={dataId} type="application/json" dangerouslySetInnerHTML={json(props)} />
            <script type="module" src={assets.js} />
          </>
        ) : (
          <main className="empty-state">
            <h1>{message}</h1>
            <a className="board-link" href="/">Back to Job Board</a>
          </main>
        )}
      </body>
    </html>
  );
  return { status, type: "text/html; charset=utf-8", body: "<!doctype html>" + html };
}

export async function renderJob(path, env, assets = __JOB_ASSETS__) {
  const segment = /^\/(?:api\/)?jobs\/([^/]+)\/?$/.exec(path)?.[1];
  const id = segment && parseJobId(segment);
  if (!id) return documentResponse(404, assets, { message: "Job listing unavailable" });
  try {
    const row = await readJob(env, id);
    if (!row) return documentResponse(404, assets, { message: "Job listing unavailable" });
    const job = normalizeJobRow(row);
    const canonical = jobPath(job);
    if (path.replace(/^\/api\//, "/") !== canonical) {
      return { status: 308, location: canonical, body: "" };
    }
    const props = { job, year: new Date().getFullYear() };
    return documentResponse(200, assets, {
      meta: jobMetadata(row, job), page: <JobPage {...props} />, props, dataId: "job-data",
    });
  } catch (error) {
    console.error("Job rendering failed", error.name);
    return documentResponse(503, assets, { message: "Job listings are temporarily unavailable" });
  }
}

export async function renderSection(path, env, assets = __SECTION_ASSETS__) {
  const publicPath = path.replace(/^\/api\/sections\//, "/");
  const section = findSection(publicPath.replace(/\/$/, ""));
  if (!section || section.path === "/") {
    return documentResponse(404, assets, { message: "Section unavailable" });
  }
  if (section.path !== publicPath) return { status: 308, location: section.path, body: "" };

  const props = { path: section.path, year: new Date().getFullYear() };
  let status = 200;
  try {
    props.listings = await readSection(section.path, env);
  } catch (error) {
    console.error("Section lookup failed", error.name);
    status = 503;
  }
  const meta = {
    title: section.label + " | Ancient Opportunity",
    description: section.description,
    canonical: siteOrigin + section.path,
    indexable: status === 200 && section.indexable,
  };
  return documentResponse(status, assets, {
    meta, page: <App {...props} />, props, dataId: "section-data",
  });
}
