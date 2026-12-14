import { hydrateRoot } from "react-dom/client";
import JobPage from "./pages/JobPage.jsx";
import "./styles.css";

const props = JSON.parse(document.getElementById("job-data").textContent);
hydrateRoot(document.getElementById("root"), <JobPage {...props} />);

// A modal's pushState entry can share its document with the board even
// after a reload. Load the correct entry point when traversing that history.
const initialPath = location.pathname;
window.addEventListener("popstate", () => {
  if (location.pathname !== initialPath) location.reload();
});
