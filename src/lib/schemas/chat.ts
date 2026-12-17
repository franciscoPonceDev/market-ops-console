import "@/lib/zod-without-eval";
import { z } from "zod";

// No import from ./dataset: the client uses these schemas to read the stream.

const Kind = z.enum(["normal", "low_confidence", "abstain", "error"]);
const Confidence = z.enum(["high", "medium", "low"]);

export const CitationSchema = z.object({
  marketId: z.string().optional(),
  regionId: z.string().optional(),
  productId: z.string().optional(),
  period: z.string().optional(),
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
export type DoneEvent = Extract<ChatEvent, { type: "done" }>;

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

/** What the dashboard showed when the question was asked. */
export const ViewContextSchema = z.object({
  period: z.string(),
  regionId: z.string().optional(),
  marketId: z.string().optional(),
  productId: z.string().optional(),
});

export type ViewContext = z.infer<typeof ViewContextSchema>;

/** The longest question, in characters. The composer stops here too, so it never meets the 400. */
export const QUESTION_MAX_LENGTH = 2000;

export const ChatRequestSchema = z.object({
  question: z.string().max(QUESTION_MAX_LENGTH).default(""),
  context: ViewContextSchema.optional(),
});
