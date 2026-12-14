import { useEffect, useState } from "react";

export function useTheme() {
  // Start with the same theme on the server and during hydration.
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    function restore() {
      try {
        setDarkMode(sessionStorage.getItem("ao.dark") === "true");
      } catch {
        // Keep the current theme if storage is disabled.
      }
    }
    restore();
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  function toggleTheme() {
    setDarkMode(!darkMode);
    try {
      sessionStorage.setItem("ao.dark", String(!darkMode));
    } catch {
      // The theme still works for this page.
    }
  }

  return { darkMode, toggleTheme };
}
