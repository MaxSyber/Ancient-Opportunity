import { useEffect, useMemo, useState } from "react";
import { Moon, Sun } from "lucide-react";
import JobsTab from "./components/JobsTab";
import FieldSchoolsTab from "./components/FieldSchoolsTab";
import ConferencesTab from "./components/ConferencesTab";
import InfluencersTab from "./components/InfluencersTab";
import FieldEquipmentStoresTab from "./components/FieldEquipmentStoresTab";
import { normalizeJobRow } from "./data/jobs";
import { useTheme } from "./utils/useTheme.js";
import { isActive } from "./utils/jobEligibility.js";
import { supabase } from "./supabaseClient";
import { findSection, sections } from "./data/sections.js";

function restoreBoard() {
  if (history.state?.board) return history.state.board;
  try {
    const from = new URL(document.referrer);
    if (from.origin === location.origin && from.pathname !== "/" && findSection(from.pathname)) {
      return JSON.parse(sessionStorage.getItem("ao.board")) ?? {};
    }
  } catch {
    // Direct visits and browsers with disabled storage start with a fresh board.
  }
  return {};
}

function JobsBoard() {
  const [jobListings, setJobListings] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [board] = useState(restoreBoard);
  const [query, setQuery] = useState(board.query ?? "");
  const [datePosted, setDatePosted] = useState(board.datePosted ?? "Any date");
  const [selectedState, setSelectedState] = useState(board.selectedState ?? "Any state");
  const [selectedJobTitles, setSelectedJobTitles] = useState(board.selectedJobTitles ?? []);
  const [type, setType] = useState(board.type ?? "Any type");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let isCurrent = true;

    async function getJobs() {
      setJobsLoading(true);
      setJobsError("");

      let { data, error } = await supabase.rpc("get_ranked_jobs").select("*,listing_id:id::text");

      if (error) {
        console.warn("Ranked jobs query unavailable; falling back to posted date ordering:", {
          message: error.message,
          code: error.code,
        });
        ({ data, error } = await supabase
          .from("job_listings")
          .select("*,listing_id:id::text")
          .eq("status", "approved")
          .order("posted_date", { ascending: false, nullsFirst: false }));
      }

      if (!isCurrent) return;

      if (error) {
        console.error("Error fetching jobs:", error);
        setJobsError(error.message);
        setJobsLoading(false);
        return;
      }

      const normalizedJobs = (data ?? []).filter(row => isActive(row)).map(normalizeJobRow);
      setJobListings(normalizedJobs);
      setSelectedId(board.selectedId ?? normalizedJobs[0]?.id ?? null);
      setJobsLoading(false);
    }

    getJobs();
    return () => {
      isCurrent = false;
    };
  }, [board]);

  const stateOptions = useMemo(() => [
    "Any state",
    ...Array.from(new Set(
      jobListings
        .map((job) => job.location.state?.trim())
        .filter(Boolean),
    )).sort((stateA, stateB) => stateA.localeCompare(stateB)),
  ], [jobListings]);

  const filteredJobs = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return jobListings.filter((job) => {
      const matchesQuery = !normalizedQuery || [job.title, job.employer.name, job.location.display, job.description.summary, job.source.name, ...job.tags].join(" ").toLowerCase().includes(normalizedQuery);
      const postedAt = new Date(`${job.dates.postedDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const ageInMs = today.getTime() - postedAt.getTime();
      const dateRanges = {
        "Past 24 hrs": 24 * 60 * 60 * 1000,
        "Past 3 days": 3 * 24 * 60 * 60 * 1000,
        "Past week": 7 * 24 * 60 * 60 * 1000,
        "Past month": 30 * 24 * 60 * 60 * 1000,
      };
      const matchesDate = datePosted === "Any date" || ageInMs <= dateRanges[datePosted];
      const matchesState = selectedState === "Any state" || job.location.state?.trim().toLowerCase() === selectedState.toLowerCase();
      const matchesJobTitle = selectedJobTitles.length === 0 || selectedJobTitles.some((jobTitle) => job.jobTitles.includes(jobTitle));
      const matchesType = type === "Any type" || job.employmentType === type;
      return matchesQuery && matchesDate && matchesState && matchesJobTitle && matchesType;
    });
  }, [jobListings, query, datePosted, selectedState, selectedJobTitles, type]);

  const selectedJob = filteredJobs.find((job) => job.id === selectedId) || filteredJobs[0] || jobListings[0];

  useEffect(() => {
    // Forward can revisit a job after the visitor changed filters.
    // If the board can no longer show that dialog, resolve the URL on the server.
    function checkHistory(event) {
      const id = event.state?.jobId;
      if (id && !filteredJobs.some(job => job.id === id)) {
        window.location.reload();
      }
    }
    window.addEventListener("popstate", checkHistory);
    return () => window.removeEventListener("popstate", checkHistory);
  }, [filteredJobs]);

  return (
    <JobsTab
      filteredJobs={filteredJobs}
      selectedJob={selectedJob}
      setSelectedId={setSelectedId}
      query={query}
      setQuery={setQuery}
      datePosted={datePosted}
      setDatePosted={setDatePosted}
      selectedState={selectedState}
      setSelectedState={setSelectedState}
      stateOptions={stateOptions}
      selectedJobTitles={selectedJobTitles}
      setSelectedJobTitles={setSelectedJobTitles}
      type={type}
      setType={setType}
      board={board}
      jobsLoading={jobsLoading}
      jobsError={jobsError}
    />
  );
}

function SectionLinks({ current, footer = false }) {
  function scrollToTop(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return sections.map(tab => (
    <a
      key={tab.path}
      className={footer ? undefined : current === tab ? "section-tab active" : "section-tab"}
      href={tab.path}
      aria-current={current === tab ? "page" : undefined}
      onClick={current === tab ? scrollToTop : undefined}
    >
      {tab.label}
    </a>
  ));
}

export default function App({ path = "/", listings, year = new Date().getFullYear() }) {
  const { darkMode, toggleTheme } = useTheme();
  const section = findSection(path);

  return (
    <div className={darkMode ? "app-shell dark-mode" : "app-shell"}>
      <header className="top-band">
        <div className="hero-panel">
          <div className="brand-lockup">
            <img className="brand-logo" src="/Images/AO Primary.png" alt="" aria-hidden="true" />
            <h1>Ancient Opportunity<span className="sr-only"> — {section.label}</span></h1>
            <span className="alpha-badge">Beta</span>
          </div>
          <div className="nav-actions">
            <button className="icon-button" type="button" aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} title={darkMode ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={darkMode} onClick={toggleTheme}>
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
          <nav className="tabs-band" aria-label="Ancient Opportunity sections">
            <div className="topbar-tabs">
              <SectionLinks current={section} />
            </div>
          </nav>
        </div>
      </header>

      <main>
        {path === "/" && <JobsBoard />}
        {path === "/field-schools" && <FieldSchoolsTab listings={listings} />}
        {path === "/conferences" && <ConferencesTab />}
        {path === "/creators" && <InfluencersTab creators={listings} />}
        {path === "/field-equipment" && <FieldEquipmentStoresTab />}
      </main>

      <footer className="site-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <div className="footer-brand-heading">
              <h2>Ancient Opportunity</h2>
              <span className="footer-alpha-badge">Beta</span>
            </div>
            <p>Connecting archaeology professionals, students, organizations, and creators with opportunities across the field.</p>
          </div>

          <nav className="footer-navigation" aria-label="Footer navigation">
            <h3>Explore</h3>
            <div>
              <SectionLinks current={section} footer />
            </div>
          </nav>

          <div className="footer-purpose">
            <h3>Our purpose</h3>
            <p>Making archaeology opportunities easier to discover and share in one community-focused place.</p>
            <p className="footer-contact">
              Questions or comments? Email us at{" "}
              <a href="mailto:ancientopportunity@gmail.com">ancientopportunity@gmail.com</a>
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {year} Ancient Opportunity</p>
          <p>Always verify listing details with the original organization before applying.</p>
        </div>
      </footer>
    </div>
  );
}
