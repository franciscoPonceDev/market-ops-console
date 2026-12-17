import { useAlertRules } from "@/components/alerts/use-alert-rules";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";
import { LiveBar } from "./live-bar";
import { useAnnouncement } from "./use-announcement";
import { useLatestLive } from "./use-live";

/** The live bar and what it announces. Reads the alert rules here, so editing them doesn't redraw the dashboard. */
export function LiveControls({
  published,
  node,
}: {
  published: Dataset;
  node: Node;
}) {
  const live = useLatestLive();
  const rules = useAlertRules(published).data ?? [];
  const message = useAnnouncement({
    state: live.state,
    published,
    live: live.dataset,
    tick: live.tick,
    failing: live.failing,
    node,
    rules,
  });
  return (
    <LiveBar
      state={live.state}
      hasFigures={live.hasFigures}
      message={message}
      latestPeriod={published.meta.latestPeriod}
      onGoLive={live.goLive}
      onPause={live.pause}
      onTurnOff={live.turnOff}
    />
  );
}
