import { CalendarDays, ExternalLink, MapPin, Star } from "lucide-react";
import { conferences } from "../data/conferences";

export default function ConferencesTab() {
  return (
    <section className="conferences-panel" aria-labelledby="conferences-heading">
      <div className="conferences-heading">
        <div><p className="eyebrow">Archaeology events</p><h2 id="conferences-heading">2027 Conference Calendar</h2></div>
        <span className="conference-count">{conferences.length} conferences</span>
      </div>
      <div className="conference-grid">
        {conferences.map(({ id, dates, name, meeting, location, description, website, featured }) => (
          <article className="conference-card" key={id}>
            <p className="conference-date"><CalendarDays size={18} /><span>{dates ?? "2027 dates unconfirmed"}</span></p>
            <h3>
              {featured && <Star className="conference-star" size={20} role="img" aria-label="Featured conference" />}
              {name}{meeting && <span> {meeting}</span>}
            </h3>
            {location && <p className="conference-location"><MapPin size={18} /><span>{location}</span></p>}
            <p className="conference-description">{description}</p>
            <a className="conference-website" href={website} target="_blank" rel="noreferrer"
              aria-label={`Visit the ${name} website (opens in a new tab)`}>
              <span>{new URL(website).hostname.replace(/^www\./, "")}</span><ExternalLink size={17} />
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
