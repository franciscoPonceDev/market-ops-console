// Runs before the page paints, so a saved theme shows without a flash. Kept outside the page because the security policy refuses inline scripts.
// The key and values match src/lib/theme.ts.
try {
  var saved = localStorage.getItem("theme");
  if (saved === "light" || saved === "dark")
    document.documentElement.dataset.theme = saved;
} catch {
  // Storage is blocked: the system setting applies.
}
