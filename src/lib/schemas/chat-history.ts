import { z } from "zod";
import { CitationSchema, ViewContextSchema } from "./chat";

const base = {
  id: z.number(),
  question: z.string(),
  context: ViewContextSchema.optional(),
  text: z.string(),
};

// A turn that was still in progress when it was saved can never finish, so it is read back as stopped.
const stopped = z
  .object({
    ...base,
    status: z.enum(["aborted", "connecting", "streaming"]),
  })
  .transform((turn) => ({ ...turn, status: "aborted" as const }));

const savedTurnSchema = z.union([
  stopped,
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
  updatedAt: z.number(),
  turns: z.array(savedTurnSchema).min(1),
});

export type SavedChat = z.infer<typeof savedChatSchema>;
export type SavedTurn = SavedChat["turns"][number];
