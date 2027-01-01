const KEY = "pm-theme"

/** @returns {"light" | "dark"} */
export function getTheme() {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

/** @param {"light" | "dark"} theme */
export function setTheme(theme) {
  document.documentElement.classList.toggle("dark", theme === "dark")
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Storage can be unavailable (private mode); the theme still applies for this visit.
  }
}

export function toggleTheme() {
  const next = getTheme() === "dark" ? "light" : "dark"
  setTheme(next)
  return next
}
