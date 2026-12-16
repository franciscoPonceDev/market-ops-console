# Dev log

One short paragraph per phase: what shipped, what changed, where AI helped or got it wrong.

Phase 0 was reading and deciding, no code yet. Checking the data first paid off: Spain is off track despite beating its forecast, and Germany's forecast dips along with its actuals, so the app reads status as given and the heat map defaults to month over month. I cut the scatter since the brief asks for a heat map or a scatter, and kept all five stretch goals after nearly trimming too hard. An architect review claimed the "next year" chip would never abstain, but checking the fixture order showed it does.

Phase 1 was setup: strict TypeScript, linting, unit, story and browser tests, CI on GitHub and the empty shell live on Vercel, plus hooks that format on edit and guard the dataset. I kept Next's new Cache Components mode on, since reading the URL needs a Suspense boundary either way, so the server never reads search params and the dashboard reads the URL on the client. AI did most of the wiring, but MSW 3 had quietly renamed an option and a piped command hid the failing check, which typecheck caught a step later. Lesson learned: a smoke test only counts if it can actually fail.
