import Link from "next/link";
import { TEXT_LINK } from "@/components/ui/text-link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-lg flex-1 flex-col items-start justify-center gap-4 p-6">
      <h1 className="text-view font-semibold text-ink">Page not found</h1>
      <p className="text-body text-ink">There is nothing at this address.</p>
      <Link href="/" className={TEXT_LINK}>
        Back to the console
      </Link>
    </main>
  );
}
