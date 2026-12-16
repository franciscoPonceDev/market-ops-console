# Dev log

One entry per phase: what shipped, what changed from the plan, where AI helped or got it wrong, and a short reflection.

## Phase 0: read and decide (2026-12-15)

**Delivered.** Stack frozen, risks listed, all 5 stretch goals committed, `decisions.md` written. No code yet.

**Deviations from the first plan.**

- Next.js 16, not 15. The plan was written from memory; npm and context7 said otherwise. Zod 4 and TanStack Table 9 also moved a major.
- Scatter cut. The brief asks for a heat map _or_ a scatter, so one advanced chart is enough.
- Dropped Zustand. Chat state fits in a reducer.
- Live mode was briefly deferred, then brought back once I re-read the brief ("all is optimal").

**Decisions worth remembering.**

- Status isn't attainment. Spain is off track at 104.5% of forecast, and the UK and France are at risk too. The app reads `kpis.status` and never derives it.
- Germany's forecast dips in March along with actuals, so a "vs forecast" heat map shows nothing. Default to month over month or vs prior year.
- TanStack Query only where data really changes: live mode polling and the alerts form. The static dataset comes in as server props.

**Where AI helped.** Summarising the dataset with a node script instead of eyeballing 300KB of JSON, and catching the stale version numbers.

**Where AI was wrong, and how it was caught.**

- The independent architect review said the "next year" chip would never abstain. Checked the fixture keyword order: "Will sales grow next year?" does abstain. Only "which markets…" phrasings collide.
- My own first pass trimmed too hard (no web-vitals, no bundle budget, live mode deferred). Re-reading the brief caught it, since it asks for all three.

**Workflow changes.** Plans and superpowers docs stay out of the repo. Drafts in my voice stay short.

**My reflection.** Checking the data before designing anything paid off. Two of the biggest calls came from numbers, not from the brief.
