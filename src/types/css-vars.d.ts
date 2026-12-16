import "react";

// Lets inline styles set CSS custom properties (e.g. --panel-w) without casts.
declare module "react" {
  interface CSSProperties {
    [variable: `--${string}`]: string | number | undefined;
  }
}
