import { z } from "zod";
import { PERIOD_PATTERN } from "@/lib/period";

// No import from ./dataset: the client uses these schemas to read the stream.

const Kind = z.enum(["normal", "low_confidence", "abstain", "error"]);
const Confidence = z.enum(["high", "medium", "low"]);

export const CitationSchema = z.object({
  marketId: z.string().optional(),
  regionId: z.string().optional(),
  productId: z.string().optional(),
  period: z.string().regex(PERIOD_PATTERN).optional(),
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

const fields = {
  id: z.string(),
  keywords: z.array(z.string()).default([]),
  answer: z.object({
    text: z.string(),
    citations: z.array(CitationSchema),
    confidence: Confidence,
  }),
};

const Fixture = z.discriminatedUnion("kind", [
  z.object({
    ...fields,
    kind: z.enum(["normal", "low_confidence", "abstain"]),
  }),
  z.object({ ...fields, kind: z.literal("error"), error: z.string() }),
]);

export const FixturesSchema = z.object({
  default: Fixture,
  fixtures: z.array(Fixture),
});

export type Fixture = z.infer<typeof Fixture>;

export const ChatRequestSchema = z.object({
  question: z.string().default(""),
});
