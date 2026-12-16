import { useState } from "react";
import preview from "../../../.storybook/preview";
import { ModeToggle, type Mode } from "./mode-toggle";

function ModeToggleDemo() {
  const [mode, setMode] = useState<Mode>("executive");
  return <ModeToggle value={mode} onChange={setMode} />;
}

const meta = preview.meta({
  title: "Shell/Mode toggle",
  component: ModeToggle,
});

export const Enabled = meta.story({
  render: () => <ModeToggleDemo />,
});

export const Disabled = meta.story({
  args: { value: "analyst", disabled: true },
});
