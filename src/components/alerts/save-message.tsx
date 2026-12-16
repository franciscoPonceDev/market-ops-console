import { Button } from "@/components/ui/button";

/** The result of the last save, after the form and held to the bottom of the screen while the card is in view, so it never covers Save. It stays until dismissed or the next save. */
export function SaveMessage({
  status,
  onDismiss,
}: {
  status: "idle" | "pending" | "success" | "error";
  onDismiss: () => void;
}) {
  const box =
    "flex items-center gap-3 rounded-card border border-control bg-surface px-3 py-2 text-body text-ink";
  const dismiss = (
    <Button variant="ghost" onClick={onDismiss}>
      Dismiss
    </Button>
  );
  return (
    <div className="sticky bottom-3 z-10 max-w-full">
      {/* Always present, so a later success is announced. Not role="status": the dashboard has one for view changes. */}
      <div aria-live="polite">
        {status === "success" ? (
          <div className={box}>
            <p>Alert rules saved.</p>
            {dismiss}
          </div>
        ) : null}
      </div>
      {status === "error" ? (
        <div role="alert" className={box}>
          <p>
            Couldn’t save. The flags show the last saved rules; your edits are
            still in the form.
          </p>
          {dismiss}
        </div>
      ) : null}
    </div>
  );
}
