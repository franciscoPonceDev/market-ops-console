import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex min-h-8 min-w-8 items-center justify-center gap-2 rounded-control px-3 text-body transition-colors disabled:cursor-not-allowed disabled:text-muted aria-disabled:cursor-not-allowed aria-disabled:text-muted",
  {
    variants: {
      variant: {
        primary:
          "bg-accent font-medium text-on-accent enabled:not-aria-disabled:hover:bg-accent-hover disabled:bg-sunken aria-disabled:bg-sunken",
        secondary:
          "border border-control bg-surface font-medium text-ink enabled:not-aria-disabled:hover:border-ink enabled:not-aria-disabled:hover:bg-hover disabled:bg-sunken aria-disabled:bg-sunken",
        // A lighter border and regular weight, for a stack of choices such as suggested questions.
        quiet:
          "border border-line bg-surface font-normal text-ink enabled:not-aria-disabled:hover:bg-hover disabled:bg-sunken aria-disabled:bg-sunken",
        ghost: "font-medium text-ink enabled:not-aria-disabled:hover:bg-hover",
        // Quieter than ghost, for an action that should not look like a main one.
        subtle:
          "font-normal text-muted enabled:not-aria-disabled:hover:bg-hover",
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
