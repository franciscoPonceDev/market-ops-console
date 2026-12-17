"use client";

import { MessageSquare } from "lucide-react";
import { TEXT_LINK } from "@/components/ui/text-link";
import { useAsker } from "./assistant-bridge";

/** On narrow screens the assistant sits far down the page; this takes you there, opening it if collapsed. */
export function AssistantLink() {
  const { show } = useAsker();
  return (
    <a
      href="#assistant"
      onClick={() => {
        show();
        // The browser scrolls to the fragment; focus goes there too, as it is hidden when collapsed.
        document.getElementById("assistant")?.focus();
      }}
      className={`${TEXT_LINK} gap-1 lg:hidden`}
    >
      <MessageSquare aria-hidden="true" className="size-4" />
      Assistant
    </a>
  );
}
