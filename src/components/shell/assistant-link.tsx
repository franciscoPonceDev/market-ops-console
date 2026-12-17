"use client";

import { MessageSquare } from "lucide-react";
import { TEXT_LINK } from "@/components/ui/text-link";
import { useAsker } from "./assistant-bridge";
import { InPageLink } from "./in-page-link";

/** On narrow screens the assistant sits far down the page; this takes you there, opening it if collapsed. */
export function AssistantLink() {
  const { show } = useAsker();
  return (
    <InPageLink
      to="assistant"
      onFollow={show}
      className={`${TEXT_LINK} gap-1 lg:hidden`}
    >
      <MessageSquare aria-hidden="true" className="size-4" />
      Assistant
    </InPageLink>
  );
}
