import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

const root = document.getElementById("root");
const data = document.getElementById("section-data");
if (data) {
  hydrateRoot(root, <App {...JSON.parse(data.textContent)} />);
} else {
  createRoot(root).render(<App />);
}
