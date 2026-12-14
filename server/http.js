export async function respond(req, res, generate) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.writeHead(405).end();
    return;
  }
  try {
    const result = await generate(req.url.split("?")[0]);
    if (result.location) res.setHeader("Location", result.location);
    if (result.type) res.setHeader("Content-Type", result.type);
    if (result.status === 503) res.setHeader("Retry-After", "60");
    res.writeHead(result.status).end(req.method === "HEAD" ? undefined : result.body);
  } catch (error) {
    console.error("Endpoint unavailable", error.name);
    res.writeHead(503, { "Retry-After": "60" }).end();
  }
}
