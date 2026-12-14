import { renderJob } from "../../dist-server/render.js";
import { respond } from "../../server/http.js";

export default function job(req, res) {
  return respond(req, res, path => renderJob(path, process.env));
}
