/** The brief's four questions, then one the data can't answer and one that fails. */
export const SUGGESTIONS = [
  "Which markets are at risk this quarter, and why?",
  "Why did Germany's revenue dip in March 2026?",
  "Compare APAC and Europe on growth and forecast attainment",
  "What's driving the portfolio's forecast miss?",
  "Will sales grow next year?",
  "Force error (demo)",
] as const;

/** The suggestion that exists to show the error state, so it can look quieter than the real questions. */
export const isDemoSuggestion = (suggestion: string): boolean =>
  suggestion === "Force error (demo)";
