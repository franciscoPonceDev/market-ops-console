import { useState } from "react";
import preview from "../../../.storybook/preview";
import { ChatPanel } from "./chat-panel";
import { PANEL_DEFAULT } from "./panel-width";

function ChatPanelDemo({ initialCollapsed }: { initialCollapsed: boolean }) {
  const [width, setWidth] = useState(PANEL_DEFAULT);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  return (
    <ChatPanel
      width={width}
      collapsed={collapsed}
      onWidthChange={setWidth}
      onCollapsedChange={setCollapsed}
    >
      <p>Assistant body</p>
    </ChatPanel>
  );
}

const meta = preview.meta({
  title: "Shell/Chat panel",
  component: ChatPanel,
  parameters: { layout: "fullscreen" },
});

export const Expanded = meta.story({
  render: () => <ChatPanelDemo initialCollapsed={false} />,
});

export const Collapsed = meta.story({
  render: () => <ChatPanelDemo initialCollapsed />,
});
