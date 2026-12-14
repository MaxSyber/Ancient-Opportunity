import { respond } from "../server/http.js";
import { sitemap } from "../server/sitemap.js";

export default function handler(req, res) {
  return respond(req, res, () => sitemap(process.env));
}
