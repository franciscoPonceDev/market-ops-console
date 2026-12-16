import { z } from "zod";

// No import from ./dataset: the client uses these schemas to read the stream.

const Kind = z.enum(["normal", "low_confidence", "abstain", "error"]);
const Confidence = z.enum(["high", "medium", "low"]);

export const CitationSchema = z.object({
  marketId: z.string().optional(),
  regionId: z.string().optional(),
  productId: z.string().optional(),
  period: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
  label: z.string().optional(),
});

export const ChatEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("token"), value: z.string() }),
  z.object({
    type: z.literal("done"),
    kind: Kind,
    citations: z.array(CitationSchema),
    confidence: Confidence,
  }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);

export type Citation = z.infer<typeof CitationSchema>;
export type ChatEvent = z.infer<typeof ChatEventSchema>;
