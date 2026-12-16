// PostToolUse: prettier --write then eslint --fix on the edited file. Never fails the tool.
import { spawnSync } from "node:child_process";
import { readInput, repoRelative } from "./lib.mjs";

const input = await readInput();
const rel = repoRelative(input.tool_input?.file_path);
const skip =
  /^(src\/data\/|starter-pack\/|node_modules\/|\.next\/|storybook-static\/)/;
if (!rel || skip.test(rel) || !/\.(ts|tsx|js|mjs|css|json|md)$/.test(rel))
  process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const run = (cmd) => spawnSync(cmd, { cwd, shell: true, encoding: "utf8" });

const messages = [];
const p = run(`pnpm exec prettier --write "${rel}"`);
if (p.status !== 0)
  messages.push(`prettier failed on ${rel}:\n${p.stdout}${p.stderr}`);
if (/\.(ts|tsx|js|mjs)$/.test(rel)) {
  const e = run(`pnpm exec eslint --fix "${rel}"`);
  if (e.status !== 0)
    messages.push(
      `eslint issues in ${rel} (not auto-fixable):\n${e.stdout}${e.stderr}`,
    );
}
if (messages.length) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: messages.join("\n"),
      },
    }),
  );
}
process.exit(0);
