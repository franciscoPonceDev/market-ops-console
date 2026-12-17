/** The digest is what Next's server logs show for the same failure. Only an Error from the server has one. */
export function digestOf(error: unknown): string | undefined {
  return typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string"
    ? error.digest
    : undefined;
}
