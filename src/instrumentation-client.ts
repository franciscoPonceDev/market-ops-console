import { digestOf } from "@/lib/digest-of";
import { reportError } from "@/lib/report-error";

/** The dashboard is left for the browser to draw, because it reads the URL. When React's runtime file arrives late, React calls that an error (#419). A real server failure has a digest. */
function isPlannedHandoff(error: unknown) {
  return (
    error instanceof Error &&
    /React error #419|could not finish this Suspense boundary/.test(
      error.message,
    ) &&
    !digestOf(error)
  );
}

// React only logs what an error boundary catches. These two catch what is left.
window.addEventListener("error", (event) => {
  const { error } = event;
  if (isPlannedHandoff(error)) {
    event.preventDefault();
    return;
  }
  // The browser's own notices, like ResizeObserver's, come without an error.
  if (error) reportError("Uncaught error", error);
});

window.addEventListener("unhandledrejection", ({ reason }) => {
  if (reason !== undefined && reason !== null)
    reportError("Unhandled rejection", reason);
});
