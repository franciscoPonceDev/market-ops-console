import { readFileSync } from "node:fs";

// The page the server sends for "/". Its script tags are what a visitor downloads before doing anything.
const PAGE = ".next/server/app/index.html";

/** The files the first page load runs. Chunk names are hashed, so they are read from the page, not listed here. */
function firstLoadScripts() {
  let html;
  try {
    html = readFileSync(PAGE, "utf8");
  } catch {
    throw new Error(`${PAGE} is missing. Run "pnpm build" before "pnpm size".`);
  }
  const files = new Set();
  for (const [, attributes] of html.matchAll(/<script\b([^>]*)>/g)) {
    // Only old browsers run these, so they aren't part of the first load.
    if (/\bnoModule\b/i.test(attributes)) continue;
    const src = attributes.match(/\bsrc="([^"]+)"/)?.[1];
    if (!src?.startsWith("/_next/")) continue;
    // "/_next/static/…js?dpl=…" is the file ".next/static/…js".
    const [path = ""] = src.slice("/_next/".length).split("?");
    files.add(`.next/${decodeURIComponent(path)}`);
  }
  if (files.size === 0)
    throw new Error(
      `No script tags found in ${PAGE}, so the first load can't be measured. Did the page's markup change?`,
    );
  return [...files];
}

// Gzipped, which is what the server sends. Each limit is about 5% above what the build measured.
const limits = [
  {
    name: "First load (the scripts the page loads)",
    path: firstLoadScripts(),
    gzip: true,
    limit: "282 kB",
  },
  {
    name: "All JavaScript (every file in .next/static)",
    path: ".next/static/**/*.js",
    gzip: true,
    limit: "720 kB",
  },
];

export default limits;
