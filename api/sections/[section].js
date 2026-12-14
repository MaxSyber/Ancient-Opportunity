import { renderSection } from "../../dist-server/render.js";
import { respond } from "../../server/http.js";

export default function section(req, res) {
  return respond(req, res, path => renderSection(path, process.env));
}
