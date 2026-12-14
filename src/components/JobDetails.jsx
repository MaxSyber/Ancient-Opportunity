import { useState } from "react";
import { Building2, CalendarDays, ExternalLink } from "lucide-react";
import ShareJob from "./ShareJob.jsx";

const availableLogos = new Set(__COMPANY_LOGO_URLS__);

export function CompanyLogo({ job, iconSize, detail = false }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const logoUrl = job.employer.logoUrl;
  const hasLogo = availableLogos.has(logoUrl) && logoUrl !== failedUrl;
  const className = [
    "company-logo-placeholder",
    detail ? "detail-company-logo" : "",
    hasLogo ? "has-logo" : "",
  ].filter(Boolean).join(" ");

  return (
    <div className={className}>
      {hasLogo ? (
        <img
          className="company-logo-image"
          src={logoUrl}
          alt={`${job.employer.name} logo`}
          decoding="async"
          ref={image => {
            if (image?.complete && !image.naturalWidth) setFailedUrl(logoUrl);
          }}
          onError={() => setFailedUrl(logoUrl)}
        />
      ) : (
        <Building2
          size={iconSize}
          role="img"
          aria-label={`${job.employer.name} logo unavailable`}
        />
      )}
    </div>
  );
}

export default function JobDetails({ job, standalone = false }) {
  const Heading = standalone ? "h1" : "h2";
  return (
    <div className="detail-content">
      <div className="detail-company-heading">
        <CompanyLogo job={job} iconSize={24} detail />
        <span className="source-badge">{job.employer.name}</span>
      </div>
      <Heading id="job-detail-heading">{job.title}</Heading>
      <dl className="detail-list">
        <div><dt>Organization</dt><dd>{job.employer.name}</dd></div>
        <div><dt>Location</dt><dd>{job.location.display}</dd></div>
        <div><dt>Compensation</dt><dd>{job.compensation.display}</dd></div>
        <div><dt>Employment type</dt><dd>{job.employmentType}</dd></div>
      </dl>
      <div className="freshness-note">
        <CalendarDays size={17} />
        <span>Posted <time dateTime={job.dates.postedDate || undefined}>{job.dates.postedLabel}</time></span>
        {job.dates.closingDate && <span>Apply by {job.dates.closingDate}</span>}
      </div>
      <div className="detail-actions">
        {job.urls.apply && (
          <a className="primary-action" href={job.urls.apply} target="_blank" rel="noreferrer">
            <ExternalLink size={18} />Apply
          </a>
        )}
        {job.employer.website && (
          <a className="primary-action" href={job.employer.website} target="_blank" rel="noreferrer">
            <ExternalLink size={18} />View Company Website
          </a>
        )}
        <ShareJob key={job.id} job={job} />
      </div>
      <p className="job-description-plain">{job.description.summary}</p>
    </div>
  );
}
