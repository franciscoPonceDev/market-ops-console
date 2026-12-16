// Stop: run pnpm typecheck; on failure exit 2 so Claude sees the errors and continues.
import { spawnSync } from "node:child_process";
import { readInput } from "./lib.mjs";

const input = await readInput();
// Already continuing because of a previous block: don't loop forever.
if (input.stop_hook_active) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const r = spawnSync("pnpm typecheck", { cwd, shell: true, encoding: "utf8" });
if (r.status !== 0) {
  console.error(
    `pnpm typecheck failed. Fix these before finishing:\n${r.stdout}${r.stderr}`,
  );
  process.exit(2);
}
process.exit(0);
