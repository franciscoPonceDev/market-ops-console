import Link from "next/link";
import { PageMessage } from "@/components/ui/page-message";
import { TEXT_LINK } from "@/components/ui/text-link";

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
