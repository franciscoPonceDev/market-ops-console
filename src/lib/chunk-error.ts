/** True when code failed to download, which no retry in the page can fix. */
export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "ChunkLoadError" ||
    /Failed to load chunk|Loading chunk .+ failed|Failed to fetch dynamically imported module/i.test(
      error.message,
    )
  );
}
