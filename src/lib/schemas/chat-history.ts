import "@/lib/zod-without-eval";
import { z } from "zod";
import { CitationSchema, ViewContextSchema } from "./chat";

const MAX_DATE = 8.64e15;

const base = {
  id: z.int().nonnegative(),
  question: z.string(),
  context: ViewContextSchema.optional(),
  text: z.string(),
};

// No turn is in progress here: one that was is saved as stopped.
const savedTurnSchema = z.discriminatedUnion("status", [
  z.object({ ...base, status: z.literal("aborted") }),
  z.object({
    ...base,
    status: z.literal("done"),
    kind: z.enum(["normal", "low_confidence", "abstain"]),
    citations: z.array(CitationSchema),
    confidence: z.enum(["high", "medium", "low"]),
  }),
  z.object({ ...base, status: z.literal("error"), message: z.string() }),
]);

/** One conversation as kept in the browser. */
export const savedChatSchema = z.object({
  id: z.string(),
  /** Milliseconds since the epoch; the newest chat is listed first. */
  // Within what a Date holds, or listing it would throw.
  updatedAt: z.number().min(-MAX_DATE).max(MAX_DATE),
  turns: z.array(savedTurnSchema).min(1),
});

export type SavedChat = z.infer<typeof savedChatSchema>;
export type SavedTurn = SavedChat["turns"][number];
