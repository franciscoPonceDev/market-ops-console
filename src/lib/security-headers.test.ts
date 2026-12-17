import { describe, expect, it } from "vitest";
import { securityHeaders } from "./security-headers";

type Options = Parameters<typeof securityHeaders>[0];

const header = (name: string, options: Options = {}) =>
  securityHeaders(options).find(({ key }) => key === name)?.value;

/** The policy as directive → sources. */
const policy = (options?: Options) =>
  Object.fromEntries(
    (header("Content-Security-Policy", options) ?? "")
      .split("; ")
      .map((directive) => {
        const [name = "", ...sources] = directive.split(" ");
        return [name, sources];
      }),
  );

describe("securityHeaders", () => {
  it("only runs scripts and opens connections from this site", () => {
    expect(policy()).toMatchObject({
      "default-src": ["'self'"],
      "script-src": ["'self'"],
      "connect-src": ["'self'"],
      "font-src": ["'self'"],
      "object-src": ["'none'"],
      "base-uri": ["'self'"],
      "form-action": ["'self'"],
      "frame-ancestors": ["'none'"],
    });
  });

  it("only shows images from this site", () => {
    expect(policy()["img-src"]).toEqual(["'self'"]);
  });

  it("also allows what the dev server needs, only in development", () => {
    const dev = policy({ dev: true });
    expect(dev["script-src"]).toEqual([
      "'self'",
      "'unsafe-inline'",
      "'unsafe-eval'",
    ]);
    expect(dev["connect-src"]).toEqual(["'self'", "ws:"]);
  });

  it("allows Sentry's address only when there is a DSN, and never its key", () => {
    const withSentry = { sentryDsn: "https://abc123@o1.ingest.sentry.io/42" };
    expect(policy(withSentry)["connect-src"]).toEqual([
      "'self'",
      "https://o1.ingest.sentry.io",
    ]);
    expect(header("Content-Security-Policy", withSentry)).not.toContain(
      "abc123",
    );
    expect(policy({ sentryDsn: "" })["connect-src"]).toEqual(["'self'"]);
  });

  it("sends the other protections", () => {
    expect(header("X-Content-Type-Options")).toBe("nosniff");
    expect(header("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(header("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(header("Permissions-Policy")).toBe(
      "camera=(), geolocation=(), microphone=()",
    );
  });
});
