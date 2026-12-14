import { useEffect, useState } from "react";
import { Link2, Share2 } from "lucide-react";
import { jobUrl } from "../utils/jobUrls.js";

export default function ShareJob({ job }) {
  const [canShare, setCanShare] = useState(false);
  const [copyState, setCopyState] = useState("idle");
  const url = jobUrl(job);

  useEffect(() => setCanShare(Boolean(navigator.share)), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("copied");
    } catch {
      setCopyState("manual");
    }
  }

  async function share() {
    try {
      await navigator.share({ title: job.title, url });
    } catch (error) {
      if (error.name !== "AbortError") await copy();
    }
  }

  return (
    <>
      <button type="button" className="secondary-action" onClick={copy}><Link2 size={18} />Copy link</button>
      {canShare && <button type="button" className="secondary-action" onClick={share}><Share2 size={18} />Share</button>}
      <span role="status">
        {copyState === "copied" && "Link copied"}
        {copyState === "manual" && "Copy the link below"}
      </span>
      {copyState === "manual" && (
        <input className="job-url" aria-label="Job URL" value={url} readOnly onFocus={event => event.target.select()} autoFocus />
      )}
    </>
  );
}
