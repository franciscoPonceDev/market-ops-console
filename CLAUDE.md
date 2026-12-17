# Market Ops Console

@AGENTS.md

Installed: Next.js 16.5 (App Router, Turbopack, cacheComponents) · React 19 · TS strict + noUncheckedIndexedAccess · Tailwind v4 · Zod 4 · nuqs · cmdk · Radix Dialog · Vitest 5/RTL/MSW 3 · Playwright + axe · Storybook 11.
Planned (add in the phase that needs it, not before): other Radix primitives · RHF · TanStack Query (live-mode polling + alerts only) · TanStack Table + Virtual · Recharts + d3-geo.

## Commands

pnpm dev | typecheck | lint | format | format:check | test | test:stories | e2e | storybook | build-storybook | build

## Rules

- No `any`, no non-null `!` on external data. Types come from Zod schemas in src/lib/schemas.
- src/data/*.json is source of truth: never edit. starter-pack/ is read-only provenance.
- Styling via tokens only (no hex/px literals in components).
- Every chart: table alternative, keyboard access, non-colour encoding, story, test.
- AI output: plain text/markdown only, never raw HTML; always visually marked as AI.
- Selection state lives in the URL (nuqs); don't duplicate it in stores.
- TDD with superpowers test-driven-development for all logic/components (styling and stories exempt). Never modify tests to make them pass without asking.
- Use context7 for library APIs; verify UI with the playwright MCP.
- Planning happens in plan mode against ../PLAN.md (outside the repo). Never commit plans or superpowers docs. Don't use superpowers brainstorming, writing-plans, executing-plans, subagent-driven-development, or using-git-worktrees, and don't run /feature-dev.
- The assistant backend stays a fixture mock. Don't add the AI SDK, AI Gateway, or any real model.
- Small commits, conventional messages.

## Gotchas

- Next 16 differs from training data: read node_modules/next/dist/docs before using its APIs.
- MSW 3: the option is `onUnhandledFrame`, not `onUnhandledRequest`.
- Tailwind runs via the turbopack loader in Next and @tailwindcss/vite in Storybook.
- cacheComponents stays on. Forbids a route segment `runtime` export.
- Rendering rule: server components never read `searchParams`. page.tsx loads the `'use cache'` Zod-validated dataset and passes it as props; URL-driven views are client components reading nuqs inside two `<Suspense>` boundaries: header controls (fallback: the disabled controls) and the dashboard (fallback: `<DashboardSkeleton/>`). Chat panel sits outside both. Anything reading `cookies()`/request data gets its own Suspense boundary.
- Never pipe a check through tail/head when its exit code matters.
- On Windows, use forward slashes in bash/sed/node -e strings, never backslashes.

## Workflow

Read ../PLAN.md current phase first. Plan before code. Verify with tests + playwright screenshots.
