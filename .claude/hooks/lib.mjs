import { relative, resolve } from "node:path";

export async function readInput() {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

// Repo-relative forward-slash path for a file inside the project, else null.
export function repoRelative(filePath) {
  if (typeof filePath !== "string" || !filePath) return null;
  const root = resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());
  const rel = relative(root, resolve(root, filePath)).split("\\").join("/");
  if (rel.startsWith("..") || /^[a-zA-Z]:/.test(rel)) return null;
  return rel;
}
