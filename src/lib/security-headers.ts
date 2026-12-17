/** The headers every response carries. The policy is the second line of defence: the app never renders raw HTML. */
export function securityHeaders({
  dev = false,
  sentryDsn,
}: { dev?: boolean; sentryDsn?: string } = {}) {
  // The dev server puts scripts in the page, uses eval for its error messages and reloads over a socket.
  const scripts = dev ? ["'unsafe-inline'", "'unsafe-eval'"] : [];
  const connections = [
    ...(dev ? ["ws:"] : []),
    // The origin only: a DSN also holds a key.
    ...(sentryDsn ? [new URL(sentryDsn).origin] : []),
  ];
  const policy = {
    "default-src": ["'self'"],
    "script-src": ["'self'", ...scripts],
    // The panel's width is a style attribute, and an open dialog adds a style element to lock scrolling.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...connections],
    "object-src": ["'none'"],
    // The app has no <base>, and its forms are sent by its own code, never by the browser.
    "base-uri": ["'none'"],
    "form-action": ["'none'"],
    "frame-ancestors": ["'none'"],
  };
  return [
    {
      key: "Content-Security-Policy",
      value: Object.entries(policy)
        .map(([name, sources]) => [name, ...sources].join(" "))
        .join("; "),
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), geolocation=(), microphone=()",
    },
  ];
}
