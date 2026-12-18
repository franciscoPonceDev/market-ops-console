# Market Operations Console

A dashboard over a portfolio's market performance, with a streaming assistant that cites the figures it uses. The assistant is a fixture mock: no model, no backend beyond Next.js route handlers.

- **Live:** https://market-ops-console-five.vercel.app
- **Video walkthrough:** https://www.loom.com/share/b1529594aca541ce9faeb12372e8d9e4
- **Dev log:** [docs/dev-log.md](docs/dev-log.md), one short paragraph per phase on how it got built

## TL;DR

- **Easy to read.** Calm on purpose: no flashy animations, colour never carries meaning alone, and every chart has a table next to it.
- **Fast.** Lighthouse on the live site gives 100 on desktop, plus 100 for accessibility, best practices and SEO. CI fails if the JS grows past its budget, and the 1,560-row table only draws the rows you see.
- **Intuitive.** What you pick lives in the URL, so a link reopens the same view. Ctrl+K (⌘K on Mac) jumps anywhere, and the assistant cites the numbers it uses and says when it isn't sure.
- **Solid.** Strict TypeScript, test-first, about 1,500 unit and 200 end-to-end tests with axe checks, and a strict security policy.
- **Light on tokens.** Opus planned and reviewed, Sonnet built, Haiku did the mechanical work, and each feature got a clean session.
- **Next steps** are in [What I'd do with more time](#what-id-do-with-more-time).

## Author's philosophy

AI is just the pen. The final version of a poem isn't written by the pen, it's written by the poet. Same with code: the final version isn't the AI's, it's the engineer's. My job is to go from zero, to a draft, to the final version, using my pen, the AI.

## Quick setup

Needs Node 26 (as in CI and on Vercel) and pnpm (version pinned in `package.json`).

```bash
pnpm install
pnpm exec playwright install chromium   # for test:stories and e2e
pnpm dev                                # http://localhost:3000
```

| Command                           | What it does                                |
| --------------------------------- | ------------------------------------------- |
| `pnpm build` / `pnpm start`       | Production build and server                 |
| `pnpm typecheck`                  | Route types, then `tsc --noEmit`            |
| `pnpm lint` / `pnpm format:check` | ESLint and Prettier                         |
| `pnpm test`                       | Unit and integration tests (Vitest)         |
| `pnpm test:stories`               | Every Storybook story in Chromium, with axe |
| `pnpm e2e`                        | Builds, then runs Playwright                |
| `pnpm storybook`                  | Storybook on port 6006                      |
| `pnpm size`                       | Bundle budget (run `pnpm build` first)      |

No environment variables are required. Set `NEXT_PUBLIC_SENTRY_DSN` at build time to turn on Sentry.

## Architecture

Next.js 16 (App Router, Cache Components), React 19, TypeScript `strict` with `noUncheckedIndexedAccess`.

### Component architecture

```
src/app/            page, layout, error pages, route handlers
src/components/
  ui/               primitives: button, card, badge, error boundary, ...
  shell/            header, panels, breadcrumb, skip links
  dashboard/ markets/ analyst/ alerts/ live/ palette/
  charts/           each chart with its model, plot and table alternative
  chat/             conversation, composer, turns, citations, confidence
src/lib/            selectors, formatters, URL params, SSE parser, Zod schemas
src/styles/         contrast checks on the tokens
```

`page.tsx`, a server component, loads the dataset and passes it to `home-view.tsx`. Views that read the URL (header controls, context chip, dashboard) are client components inside `<Suspense>` boundaries. The chat sits outside them.

### Data flow

```mermaid
flowchart LR
  data[(src/data/data.json)] --> loader["getDataset()<br/>Zod, 'use cache'"]
  loader --> page["page.tsx<br/>(server)"]
  page -->|props| selectors["pure selectors"]
  url[["URL (nuqs)"]] --> views
  selectors --> views["dashboard views"]
  views -->|selection| url
  chat["chat (useChatStream)"] -->|question + view| chatApi["/api/chat<br/>SSE from fixtures"]
  chatApi -->|tokens, citations, confidence| chat
  chat -->|citation click| url
  views <-->|TanStack Query| alertsApi["/api/alerts<br/>cookie"]
  liveApi["/api/live?tick=N"] -->|poll every 5 s| views
```

### Server vs client state

| State                                                            | Where it lives                          |
| ---------------------------------------------------------------- | --------------------------------------- |
| Dataset                                                          | Loaded on the server, passed as props   |
| Alert rules, live figures                                        | TanStack Query (the only changing data) |
| Region, market, product, period, compare, KPI, mode, heat metric | The URL, via nuqs                       |
| Chat turns                                                       | A reducer in `useChatStream`            |
| Saved conversations                                              | The browser (50 at most)                |
| Theme choice                                                     | The browser, applied before first paint |
| Live on/off/paused, table sort and columns                       | Local React state                       |

## Productionising

Everything below is wired up in this repo.

**Performance budgets**

- [`.size-limit.mjs`](.size-limit.mjs) caps gzipped JS at 282 kB on first load and 720 kB in total; CI fails above either.
- The map, both chart plots and the analyst table load on demand; charts further down wait until near the screen ([`when-near.tsx`](src/components/ui/when-near.tsx)).
- The analyst table is virtualised (1,560 rows).
- Streaming the long answer headless showed no long tasks and no frame over 34 ms, so no batching was added (Phase 4). Headed runs on the development machine showed gaps of about 350 ms, even with plain DOM text and no React.

**Observability**

- [`web-vitals.tsx`](src/components/web-vitals.tsx) beacons to [`/api/vitals`](src/app/api/vitals/route.ts); Vercel Speed Insights runs on Vercel only.
- [`report-error.ts`](src/lib/report-error.ts) is the one reporting path: error boundaries, uncaught errors and failed queries go to [`/api/errors`](src/app/api/errors/route.ts), and to Sentry if a DSN is set.
- Limits: both routes only write a log line, with no dashboard, alerting or rate limit.

**Resilience and hardening**

- [`error-boundary.tsx`](src/components/ui/error-boundary.tsx) keeps a failure to one card, so the chat and the rest of the dashboard stay up; [`error.tsx`](src/app/error.tsx) and [`global-error.tsx`](src/app/global-error.tsx) catch the rest.
- A chat stream that goes silent fails after 20 s; partial answers are kept and can be retried. Alert and live requests time out too.
- Model output is rendered as plain text paragraphs, with no `dangerouslySetInnerHTML` and no markdown-to-HTML step.
- [`security-headers.ts`](src/lib/security-headers.ts): a CSP with no inline scripts (inline styles are allowed), plus `nosniff`, referrer, opener and permissions policies. It relies on `experimental.externalBrowserRuntime`, which runs the app on experimental React.
- Everything from outside is parsed with Zod; request bodies are size-capped.

**Build, serve, cache**

- Hosted on Vercel. The dataset loader is `'use cache'` and the page shell is prerendered.
- Mock parts: chat answers are fixtures, alert rules live in a cookie, live figures are simulated from the tick number.

**CI/CD**

[`ci.yml`](.github/workflows/ci.yml) runs on pull requests and on `main`: typecheck, lint, format check, unit tests, story tests, Storybook build, production build, bundle budget, then Playwright with axe. Vercel deploys previews and `main`.

Before real users I'd want a real API, sign-in, rate limits on the two logging routes, and alerts when errors spike, since right now they only end up in a log. The number I'd watch first is mobile load time. Desktop is fine, but phones are where it's weakest, and new features will keep pushing the bundle up.

### Lighthouse

**On production, desktop scores 100 in all four. Mobile scores 100 in three, and its performance varied between 81 and 89 over four local runs (17 December 2026).**

The table is from the Vercel preview of `5fce79f`, one run each, 17 December 2026.

|                | Mobile | Desktop |
| -------------- | -----: | ------: |
| Performance    |     91 |     100 |
| Accessibility  |    100 |     100 |
| Best practices |     92 |      92 |
| SEO            |     60 |      60 |

- **SEO:** the only failed check is `noindex`, which Vercel adds to every preview so it stays out of search. Production doesn't send it.
- **Best practices:** the only error is Vercel's preview toolbar, which the content security policy blocks on purpose.
- **Performance:** Next renders the page on request for Lighthouse instead of serving the prerendered one, so real visits may be faster.

## Front-end approach & decisions

| Area                    | Chosen                                                                                    | Considered                       |
| ----------------------- | ----------------------------------------------------------------------------------------- | -------------------------------- |
| Framework               | Next.js 16 App Router                                                                     | Remix, TanStack Start            |
| Components and tokens   | Tailwind v4 with CSS-variable tokens; primitives written by hand (cva); Radix Dialog only | CSS Modules, MUI, Chakra, shadcn |
| Streaming               | `fetch` + `ReadableStream` + `AbortController`, own SSE parser                            | Vercel AI SDK                    |
| Data viz                | Recharts (time-series, radar), d3-geo (map), own HTML grid (heat map)                     | visx, ECharts, Nivo              |
| Server / client state   | Server props for the dataset, TanStack Query for what changes, React state for the rest   | SWR, Zustand, Redux, Jotai       |
| Coordinated views / URL | nuqs; the URL is the only selection store                                                 | hand-written `useSearchParams`   |
| Forms and validation    | React Hook Form + Zod                                                                     | Conform, TanStack Form           |
| Tables                  | TanStack Table + Virtual                                                                  | AG Grid                          |
| Command palette         | cmdk inside a Radix Dialog, with own filtering and ranking                                | kbar                             |

**Making AI output trustworthy (what's built):**

- Answers sit on their own surface, labelled as AI. Data views never use it.
- Citations resolve against the dataset and show the real figures; one that doesn't match says so.
- Confidence is text plus icon; low confidence adds a "directional" banner.
- "Can't answer from this data" and errors have their own states.
- Each question shows the view it was asked from.

I picked Next.js because it's the one I'd put in production, and Vercel hosting comes almost for free. Cache Components stayed on because reading the URL needs a Suspense boundary either way, so I'd rather have the prerendered page too.

I wrote the primitives by hand because I only needed a few, and a component library would've brought its own look. People come here to read and compare numbers, so I went for one readable typeface, one accent, and colour only where it means something.

The AI SDK felt like too much for a faked backend. The contract is a handful of events, so a small parser and a hook do the job, and I control what happens on stop, silence and retry.

Trust was about not letting someone act on a sentence that only sounds right. That's why AI text has its own look, citations show the real figures from the dataset, and confidence is a visible line. Nobody hovers a tooltip before making a decision.

No single chart library did everything well. Recharts is fine for lines and the radar, but the map and heat map needed arrow keys and marks I could control, so those are my own SVG and HTML.

The URL holds the selection because a shared link has to open the same view, and a second store would only drift from it. TanStack Query is there just for what really changes, alerts and live figures. React Hook Form with Zod lets the form and the API share the same rules.

## Accessibility

Target: WCAG 2.1 AA.

**Covered**

- Keyboard: skip links, arrow keys inside the map, heat map and figures table (one tab stop each), month buttons on the revenue chart, focus moved to the view heading when it would be lost.
- Screen readers: landmarks, `role="grid"` on the heat map, short status announcements for the chat rather than every token, spoken live-mode summaries.
- Never colour alone: status icons and text, line styles, vertex shapes, `−−−` to `+++` marks and hatching on the heat map.
- Every chart has a table alternative.
- Contrast is checked on the tokens, light and dark follow the OS or a toggle in the header, and forced colours and reduced motion are handled.
- Automated: axe on stories and in Playwright, `jsx-a11y` strict lint rules.

**Not done**

- No manual screen-reader (NVDA) or keyboard-only pass yet, so nothing here is verified with a real screen reader.

First I'd do a proper pass with a real screen reader, starting with the chat and the map, since automated checks can't tell you if something makes sense out loud. I ran out of time for it. After that I'd try it with people who use one every day.

## Testing

| Layer                         | Tool                         | Result on 17 December 2026 |
| ----------------------------- | ---------------------------- | -------------------------- |
| Unit and integration          | Vitest, Testing Library, MSW | 1,525 pass (156 files)     |
| Stories, with axe as an error | Storybook + Vitest browser   | 170 pass (49 files)        |
| End to end, with axe          | Playwright (Chromium)        | 210 pass                   |

Coverage from unit and integration tests only, excluding tests, stories, mocks and test helpers: statements 97.5%, branches 91.2%, functions 98.7%, lines 98.9%.

- **Unit:** selectors, formatters, schemas, SSE parser, route handlers.
- **Integration:** each fixture kind in the chat, coordinated views, alert save and rollback, live mode.
- **E2E:** the main flows, layout at several widths, security headers, chunk load failures, printing.
- Logic and components were written test-first; styling and stories were exempt.
- **Skipped:** browsers other than Chromium, visual regression, real screen readers, load testing.

I put the time into behaviour, since a wrong number or a lost answer hurts more than a pixel out of place. Chromium covers most people but not Safari, so that's the first gap I'd close. Load testing a mock wouldn't have told me much.

## Key technical decisions

- **Status is read, never derived.** Spain is off track despite beating its forecast, so numbers come from the monthly series and status from the data (Phase 0, Phase 3).
- **Heat map defaults to month on month.** Germany's forecast dips with its actuals, so "vs forecast" hides the dip (Phase 0).
- **Server components never read the URL.** Cache Components stays on; URL views are client components behind Suspense (Phase 1, Phase 5).
- **The revenue chart has its own month buttons.** Recharts' dots can remount and lose focus (Phase 6).
- **The radar isn't focusable.** Radios that show the real figures give keyboard access (Phase 6).
- **The theme toggle loads a tiny script file before the page.** A saved theme shows with no flash, and the file isn't inline, so the security policy stays strict.
- **The palette ranks its own results.** cmdk's sorting would put "Ask assistant" above real matches (Phase 9).
- **One addition to the contract:** a question carries an optional `context` (the view). The streamed events are unchanged ([`docs/CONTRACT.md`](docs/CONTRACT.md)).

What I aimed for:

> Honestly, if someone opens this and gets the Germany story in under a minute, that's most of the win.
> The chat should stream, cite real numbers, and admit when it doesn't know.
> AI text and actual data need to look clearly different.
> A shared link should reopen the same view, and everything has to work with a keyboard.
> I'd rather finish fewer things properly than rush a lot of them.

The hardest call was actually the security policy. Blocking every inline script means running on React's experimental build, which I wouldn't do lightly. I took it because this app shows model output, and if it ever causes trouble I can loosen the policy and go back to the stable one.

## Engineering standards

**Followed:** strict TypeScript with no `any` (a lint error); types inferred from Zod; styling through tokens only; test-first for logic; conventional commits; pull requests to `main`; CI as the gate; the dataset is never edited (a hook blocks it).

**Skipped:**

- No locale switcher (formatters take a locale and are tested in en-US, de-DE and ja-JP).
- The React Compiler is not enabled.
- One lint warning stays: `useVirtualizer` can't be memoised by the compiler.
- The Top risks test was written alongside its component, so it was never seen failing (Phase 7).

Nobody else reviewed the code, so every review ran in a fresh session that hadn't seen it being written. It's not the same as a colleague, but it caught a lot. I also skipped visual regression tests and looked at screenshots instead, because the look was still changing.

## How I used AI tools

Built with Claude Code.

**Setup**

- [`CLAUDE.md`](CLAUDE.md): project rules (tokens only, types from Zod, test-first, never edit data, no real model).
- Hooks ([`.claude/settings.json`](.claude/settings.json)): block edits to the dataset, format on edit, typecheck when a turn ends.
- An accessibility review subagent ([`a11y-reviewer.md`](.claude/agents/a11y-reviewer.md)) and a `/slice` command that runs a phase.
- Model routing: Opus for plans and reviews, Sonnet for building, Haiku for mechanical work.

**Loop per phase:** plan in plan mode, approve a behaviour list, build test-first, commit, review (code review, React best practices, targeted agents), verify each finding before fixing it, then check completion in a fresh session. A short [dev log](docs/dev-log.md) records each phase.

**Where AI was wrong and how it was caught** (details in the dev log)

| Phase | Miss                                                                                                               | Caught by                |
| ----- | ------------------------------------------------------------------------------------------------------------------ | ------------------------ |
| 0     | A review claimed the "next year" question would never abstain; it did                                              | Checking fixture order   |
| 1     | A piped command hid a failing check                                                                                | Typecheck, a step later  |
| 2     | All checks passed with region tables broken at 1024px                                                              | Screenshots              |
| 3     | Comparing two products on the radar could draw the smaller one further out; the first fix was only a runtime error | Code review              |
| 4     | Double-clicking Stop could send the question being typed                                                           | Code review              |
| 6     | All three chart lines were the same colour; some map colours contradicted their figures                            | Review and testing       |
| 8     | The first rollback test couldn't fail                                                                              | Code review              |
| 9     | Storybook couldn't build although story tests passed                                                               | Code review              |
| 10    | Sentry could have received a chat question                                                                         | Review                   |
| 11    | Fixes introduced five new problems; a selected option vanished in high contrast                                    | Reading diffs, a browser |

I kept it repeatable by doing every phase the same way: plan, agree on the behaviours, test first, review in a fresh session, then check it cold. The rules live in the repo, and the ones that really matter are hooks or CI, because AI can forget an instruction but it can't skip a failing check.

My main do is to give it a way to prove its work, and then look at the screen anyway. My main don'ts are letting it edit a test to make it pass, trusting a review finding without checking it, or letting the session that wrote the code be the one that approves it.

I didn't take every suggestion either. AI's first fix for the radar was a runtime error, and it ended up as a type that won't let you mix them. I also cut the scatter chart and kept all five stretch goals after nearly trimming too hard.

## Where LLM output is fine vs where I wrote it myself

AI typed most of the code, the tests and the stories, and I'm fine with that because they can be checked. It was also the pen for this README. What I kept for myself is the judgment: what to build, what to cut, how the assistant earns trust, how it should look, and when something is done.

I wouldn't trust it to say its own work is finished, or to decide what a number means. Spain is the good example, off track while beating its forecast, and a confident guess would've got that wrong.

The product follows the same idea. A generated answer is fine for a summary or a place to start looking, but before anyone acts on a figure they should see the real one, so it's always right there under the answer.

## What I'd do with more time

**Deferred**

- Manual NVDA and keyboard-only pass.
- Locale switcher.
- Scatter chart (cut in Phase 0; the heat map covers the brief's fourth chart).
- Alert flags on the heat map, Top risks and the analyst table.
- Rate limits on the beacon routes; loading the alert form on demand.

**Known limits**

- Canned answers disagree with the data in places: "at risk" omits Spain, the UK and France, and the "forecast miss" portfolio is at about 100.4% of forecast. Citations show the real values.
- The Germany answer asked from March 2026 says revenue "has steadied since", and "here" questions are matched whatever their topic.
- Alerts: the last save wins across two tabs, "saved" shows even with cookies blocked, and one invalid saved rule hides the rest.
- Chat: the oldest chats are dropped silently past 50, and a palette question is lost if the assistant has crashed.
- Live mode: only the latest month's revenue and units move; portfolio revenue barely changes.
- An error first seen offline may not be reported again.

My top three would be the screen reader pass, because it's the biggest thing I haven't verified, then the locale switcher, since this is for people in many markets and the formatting is already there. Third is showing alert flags on the heat map and the analyst table, because an alert should follow you wherever you're looking.

## Screenshots

Taken from the live site.

| Executive                                                      | Analyst                                                    |
| -------------------------------------------------------------- | ---------------------------------------------------------- |
| ![Executive view, light](docs/screenshots/executive-light.png) | ![Analyst view, light](docs/screenshots/analyst-light.png) |
| ![Executive view, dark](docs/screenshots/executive-dark.png)   | ![Analyst view, dark](docs/screenshots/analyst-dark.png)   |

| Europe on the map                                                   | Germany drilled into                                        |
| ------------------------------------------------------------------- | ----------------------------------------------------------- |
| ![Europe view with the market map](docs/screenshots/map-europe.png) | ![Germany market view](docs/screenshots/market-germany.png) |

| Streaming                                                                   | Cited answer                                              | Low confidence                                                     |
| --------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Answer streaming with a Stop button](docs/screenshots/chat-streaming.png) | ![Answer with citations](docs/screenshots/chat-cited.png) | ![Low confidence answer](docs/screenshots/chat-low-confidence.png) |

| Abstain                                                           | Error                                                        | Alert validation                                                             |
| ----------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| ![Can't answer from this data](docs/screenshots/chat-abstain.png) | ![Failed answer with Retry](docs/screenshots/chat-error.png) | ![Alert form with a validation error](docs/screenshots/alert-validation.png) |

![Command palette](docs/screenshots/command-palette.png)
