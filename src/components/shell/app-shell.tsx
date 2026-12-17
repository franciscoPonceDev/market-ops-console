"use client";

import { useCallback, useState, type ReactNode } from "react";
import { AssistantBridge } from "./assistant-bridge";
import { ChatPanel } from "./chat-panel";
import { InPageLink } from "./in-page-link";
import { PANEL_DEFAULT } from "./panel-width";

const SKIP_LINK =
  "sr-only rounded-control bg-surface text-body text-ink focus:not-sr-only focus:px-3 focus:py-2 focus:fixed focus:top-2 focus:left-2 focus:z-20 focus-visible:-outline-offset-2";

/** Owns the assistant panel's width and collapsed state; header, content and assistant arrive as server-rendered nodes. */
export function AppShell({
  header,
  assistant,
  children,
}: {
  header: ReactNode;
  assistant: ReactNode;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(PANEL_DEFAULT);
  const [collapsed, setCollapsed] = useState(false);

  const showAssistant = useCallback(() => setCollapsed(false), []);

  return (
    <AssistantBridge onShow={showAssistant}>
      <div className="flex min-h-screen flex-1 flex-col">
        <InPageLink to="main" className={SKIP_LINK}>
          Skip to main content
        </InPageLink>
        <InPageLink to="assistant" className={SKIP_LINK}>
          Skip to assistant
        </InPageLink>
        {header}
        <div className="flex flex-1 flex-col lg:flex-row">
          <main
            id="main"
            tabIndex={-1}
            className="min-w-0 flex-1 p-3 outline-none sm:p-4 lg:p-6 xl:p-8"
          >
            {children}
          </main>
          <ChatPanel
            width={width}
            collapsed={collapsed}
            onWidthChange={setWidth}
            onCollapsedChange={setCollapsed}
          >
            {assistant}
          </ChatPanel>
        </div>
      </div>
    </AssistantBridge>
  );
}
