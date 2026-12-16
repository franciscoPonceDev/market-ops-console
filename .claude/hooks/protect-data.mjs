// PreToolUse: block edits to src/data/*.json and starter-pack/**. Exit 2 = block.
import { readInput, repoRelative } from "./lib.mjs";

const input = await readInput();
const rel = repoRelative(input.tool_input?.file_path);
if (
  rel &&
  (/^src\/data\/[^/]+\.json$/.test(rel) || rel.startsWith("starter-pack/"))
) {
  console.error(
    `Blocked: ${rel} is read-only (src/data/*.json is the source of truth; starter-pack/ is provenance).`,
  );
  process.exit(2);
}
process.exit(0);
