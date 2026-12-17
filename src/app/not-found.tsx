import type { Metadata } from "next";
import Link from "next/link";
import { PageMessage } from "@/components/ui/page-message";
import { TEXT_LINK } from "@/components/ui/text-link";
import { APP_NAME } from "@/lib/view-heading";

export const metadata: Metadata = {
  title: `Page not found · ${APP_NAME}`,
};

export default function NotFound() {
  return (
    <PageMessage
      title="Page not found"
      message="There is nothing at this address."
    >
      <Link href="/" className={TEXT_LINK}>
        Back to the console
      </Link>
    </PageMessage>
  );
}
