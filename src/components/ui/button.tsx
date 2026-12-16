import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex min-h-8 min-w-8 items-center justify-center gap-2 rounded-control px-3 text-body font-medium transition-colors disabled:cursor-not-allowed disabled:text-muted aria-disabled:cursor-not-allowed aria-disabled:text-muted",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-on-accent disabled:bg-sunken aria-disabled:bg-sunken",
        secondary:
          "border border-control bg-surface text-ink disabled:bg-sunken aria-disabled:bg-sunken",
        ghost: "text-ink hover:bg-sunken",
      },
    },
    defaultVariants: { variant: "secondary" },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants>;

export function Button({
  variant,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}
