import { reportError } from "@/lib/report-error";

// React only logs what an error boundary catches. These two catch what is left.
window.addEventListener("error", ({ error }) => {
  // The browser's own notices, like ResizeObserver's, come without an error.
  if (error) reportError("Uncaught error", error);
});

window.addEventListener("unhandledrejection", ({ reason }) => {
  if (reason !== undefined && reason !== null)
    reportError("Unhandled rejection", reason);
});
