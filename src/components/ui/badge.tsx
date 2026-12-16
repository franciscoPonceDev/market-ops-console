import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center rounded-pill px-2 text-caption font-medium",
  {
    variants: {
      tone: {
        neutral: "border border-line text-muted",
        accent: "bg-accent text-on-accent",
        "at-risk": "bg-at-risk-tint text-at-risk-text",
        "off-track": "bg-off-track-tint text-off-track-text",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type BadgeProps = HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants>;

export function Badge({ tone, className, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
