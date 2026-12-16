# Dev log

One short paragraph per phase: what shipped, what changed, where AI helped or got it wrong.

Phase 0 was reading and deciding, no code yet. Checking the data first paid off: Spain is off track despite beating its forecast, and Germany's forecast dips along with its actuals, so the app reads status as given and the heat map defaults to month over month. I cut the scatter since the brief asks for a heat map or a scatter, and kept all five stretch goals after nearly trimming too hard. An architect review claimed the "next year" chip would never abstain, but checking the fixture order showed it does.

Phase 1 was setup: strict TypeScript, linting, unit, story and browser tests, CI on GitHub and the empty shell live on Vercel, plus hooks that format on edit and guard the dataset. I kept Next's new Cache Components mode on, since reading the URL needs a Suspense boundary either way, so the server never reads search params and the dashboard reads the URL on the client. AI did most of the wiring, but MSW 3 had quietly renamed an option and a piped command hid the failing check, which typecheck caught a step later. Lesson learned: a smoke test only counts if it can actually fail.

Phase 2 was the look, design tokens and app shell. I went for "less is more": people come here to read and compare numbers, so the easiest screen to read wins. That means one typeface made for readability (Atkinson Hyperlegible Next), one accent, and colour only where it means something. Every automated check passed while the region tables were visibly broken at 1024px, with the growth figures sliding under the assistant panel. Only looking at screenshots caught it, and there are now tests for it.

Phase 3 was the data layer: validated data, the calculations behind every view, and formats for three locales. Numbers are computed from the monthly series, but status is always read as given. Reviewing the plan first caught a radar scaling mistake before any code. The code review caught another: comparing two products could draw the smaller one further out. AI's first fix was a runtime error; the better one was a signature where you can't mix them.

Phase 4 was the chat: answers stream, stop and retry, and each state looks different. Citations show the real figures, and one that doesn't match says so. Clicking one updates the URL, but the dashboard only reacts from Phase 5. AI built it test-first and still missed things: double-clicking Stop could send the question you were typing, and an empty answer counted as finished. Review caught both, and they have tests now.
