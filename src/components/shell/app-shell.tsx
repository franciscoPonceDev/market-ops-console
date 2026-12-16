"use client";

import { useState, type ReactNode } from "react";
import { ChatPanel } from "./chat-panel";
import { PANEL_DEFAULT } from "./panel-width";

const SKIP_LINK =
  "sr-only rounded-control bg-surface px-3 py-2 text-body text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:outline-2 focus:outline-focus";

/** Owns the assistant panel's width and collapsed state; header and content arrive as server-rendered nodes. */
export function AppShell({
  header,
  children,
}: {
  header: ReactNode;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(PANEL_DEFAULT);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <a href="#main" className={SKIP_LINK}>
        Skip to main content
      </a>
      <a href="#assistant" className={SKIP_LINK}>
        Skip to assistant
      </a>
      {header}
      <div className="flex flex-1 flex-col lg:flex-row">
        <main
          id="main"
          tabIndex={-1}
          className="min-w-0 flex-1 p-3 outline-none sm:p-4 lg:p-6"
        >
          {children}
        </main>
        <ChatPanel
          width={width}
          collapsed={collapsed}
          onWidthChange={setWidth}
          onCollapsedChange={setCollapsed}
        />
      </div>
    </div>
  );
}
