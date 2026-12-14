import { ArrowLeft, Moon, Sun } from "lucide-react";
import JobDetails from "../components/JobDetails.jsx";
import { useTheme } from "../utils/useTheme.js";

export default function JobPage({ job, year }) {
  const { darkMode, toggleTheme } = useTheme();

  function returnToBoard(event) {
    // A refresh of a board modal retains its original history entry.
    if (history.state?.jobId === job.id && history.state?.fromBoard &&
        !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      history.back();
    }
  }

  return (
    <div className={darkMode ? "app-shell dark-mode job-page" : "app-shell job-page"}>
      <header className="top-band">
        <div className="hero-panel">
          <a className="job-brand" href="/">
            <img src="/Images/AO Primary.png" alt="" width="92" height="92" />
            Ancient Opportunity
          </a>
          <button className="icon-button" type="button" onClick={toggleTheme} aria-pressed={darkMode}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}>
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>
      <main>
        <a href="/" className="board-link" onClick={returnToBoard}><ArrowLeft size={18} /> Back to Job Board</a>
        <article className="detail-panel">
          <JobDetails job={job} standalone />
        </article>
      </main>
      <footer className="site-footer">
        <div className="footer-bottom">
          <p>© {year} Ancient Opportunity</p>
          <p>Always verify listing details with the original organization before applying.</p>
        </div>
      </footer>
    </div>
  );
}
