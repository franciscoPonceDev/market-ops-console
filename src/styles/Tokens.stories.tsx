import type { ReactNode } from "react";
import { expect } from "storybook/test";
import preview from "../../.storybook/preview";

type Token = { name: string; className: string };
type TextToken = Token & { sample: string };
type RampStep = { name: string; swatch: string; text: string };

const SURFACES: Token[] = [
  { name: "canvas", className: "bg-canvas" },
  { name: "surface", className: "bg-surface" },
  { name: "sunken", className: "bg-sunken" },
  { name: "hover", className: "bg-hover" },
  { name: "accent-hover", className: "bg-accent-hover" },
];

const BORDERS: Token[] = [
  { name: "line", className: "border-4 border-line bg-surface" },
  { name: "control", className: "border-4 border-control bg-surface" },
  {
    name: "data-outline",
    className: "border-4 border-data-outline bg-surface",
  },
];

const TEXT: TextToken[] = [
  { name: "ink", className: "text-ink", sample: "Ink: primary text" },
  { name: "muted", className: "text-muted", sample: "Muted: secondary text" },
];

const ACCENT: TextToken[] = [
  {
    name: "accent",
    className: "text-accent",
    sample: "Accent: links and selection",
  },
];

const STATUS_TEXT: TextToken[] = [
  {
    name: "on-track-text",
    className: "text-on-track-text",
    sample: "On track text",
  },
  {
    name: "at-risk-text",
    className: "text-at-risk-text",
    sample: "At risk text",
  },
  {
    name: "off-track-text",
    className: "text-off-track-text",
    sample: "Off track text",
  },
];

const STATUS_MARKS: Token[] = [
  { name: "on-track-mark", className: "bg-on-track-mark" },
  { name: "at-risk-mark", className: "bg-at-risk-mark" },
  { name: "off-track-mark", className: "bg-off-track-mark" },
];

const STATUS_TINTS: TextToken[] = [
  {
    name: "at-risk-tint",
    className: "bg-at-risk-tint text-at-risk-text",
    sample: "At risk tint",
  },
  {
    name: "off-track-tint",
    className: "bg-off-track-tint text-off-track-text",
    sample: "Off track tint",
  },
];

const SEQUENTIAL: RampStep[] = [
  { name: "seq-1", swatch: "bg-seq-1", text: "text-seq-1-text" },
  { name: "seq-2", swatch: "bg-seq-2", text: "text-seq-2-text" },
  { name: "seq-3", swatch: "bg-seq-3", text: "text-seq-3-text" },
  { name: "seq-4", swatch: "bg-seq-4", text: "text-seq-4-text" },
  { name: "seq-5", swatch: "bg-seq-5", text: "text-seq-5-text" },
];

const DIVERGING: RampStep[] = [
  { name: "div-1", swatch: "bg-div-1", text: "text-div-1-text" },
  { name: "div-2", swatch: "bg-div-2", text: "text-div-2-text" },
  { name: "div-3", swatch: "bg-div-3", text: "text-div-3-text" },
  { name: "div-4", swatch: "bg-div-4", text: "text-div-4-text" },
  { name: "div-5", swatch: "bg-div-5", text: "text-div-5-text" },
  { name: "div-6", swatch: "bg-div-6", text: "text-div-6-text" },
  { name: "div-7", swatch: "bg-div-7", text: "text-div-7-text" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-title font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Ramp({ steps }: { steps: RampStep[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {steps.map((step) => (
        <div
          key={step.name}
          className={`${step.swatch} ${step.text} flex h-16 w-28 items-end rounded-control p-2 text-caption font-medium`}
        >
          {step.name} / {step.text}
        </div>
      ))}
    </div>
  );
}

function TokenSheet() {
  return (
    <div className="flex flex-col gap-8 p-6">
      <h1 className="text-title font-semibold text-ink">Design tokens</h1>

      <Section title="Surfaces">
        <ul className="flex flex-col gap-2">
          {SURFACES.map((token) => (
            <li key={token.name} className="flex items-center gap-3">
              <span
                className={`${token.className} h-10 w-24 shrink-0 rounded-control border border-line`}
              />
              <span className="text-body text-ink">{token.name}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Selected segment">
        <div className="flex flex-wrap gap-3">
          <span className="rounded-control border border-segment-border bg-segment px-3 py-1 text-body font-medium text-on-segment">
            Selected (segment, on-segment, segment-border)
          </span>
          <span className="chrome rounded-control border border-segment-border bg-segment px-3 py-1 text-body font-medium text-on-segment">
            Selected on the header
          </span>
        </div>
      </Section>

      <Section title="Header (chrome)">
        <div className="chrome flex flex-wrap items-center gap-3 bg-chrome p-4">
          <span className="text-body text-ink">Ink on chrome</span>
          <span className="text-body text-muted">Muted on chrome</span>
          <span className="rounded-control bg-accent px-3 py-1 text-body text-on-accent">
            Accent, on-accent
          </span>
          <span className="rounded-control border border-control bg-surface px-3 py-1 text-body text-ink">
            Control on surface
          </span>
          <span className="text-body text-off-track-text">Off track text</span>
          <span className="rounded-control p-2 text-body text-ink outline-2 outline-offset-2 outline-focus">
            Focus ring
          </span>
        </div>
      </Section>

      <Section title="Borders">
        <ul className="flex flex-col gap-2">
          {BORDERS.map((token) => (
            <li key={token.name} className="flex items-center gap-3">
              <span
                className={`${token.className} h-10 w-24 shrink-0 rounded-control`}
              />
              <span className="text-body text-ink">{token.name}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Text">
        <ul className="flex flex-col gap-2">
          {TEXT.map((token) => (
            <li key={token.name} className={`${token.className} text-body`}>
              {token.sample} ({token.name})
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Accent">
        <ul className="flex flex-col gap-2">
          {ACCENT.map((token) => (
            <li key={token.name} className={`${token.className} text-body`}>
              {token.sample} ({token.name})
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-control bg-accent px-3 py-1 text-body text-on-accent">
            On accent (accent, on-accent)
          </span>
          <span className="rounded-control p-2 text-body text-ink outline-2 outline-offset-2 outline-focus">
            Focus ring (focus)
          </span>
        </div>
      </Section>

      <Section title="Status">
        <ul className="flex flex-col gap-2">
          {STATUS_TEXT.map((token) => (
            <li
              key={token.name}
              className={`${token.className} text-body font-medium`}
            >
              {token.sample} ({token.name})
            </li>
          ))}
        </ul>
        <ul className="flex flex-col gap-2">
          {STATUS_MARKS.map((token) => (
            <li key={token.name} className="flex items-center gap-3">
              <span
                className={`${token.className} h-6 w-6 shrink-0 rounded-pill`}
              />
              <span className="text-body text-ink">{token.name}</span>
            </li>
          ))}
        </ul>
        <ul className="flex flex-col gap-2">
          {STATUS_TINTS.map((token) => (
            <li
              key={token.name}
              className={`${token.className} rounded-pill px-3 py-1 text-body`}
            >
              {token.sample} ({token.name})
            </li>
          ))}
        </ul>
      </Section>

      <Section title="AI">
        <div className="rounded-card border-l-4 border-ai-border bg-ai-surface p-4">
          <p className="text-body text-ai-text">AI text (ai-text)</p>
          <p className="text-body text-ink">
            AI surface (ai-surface) with AI border (ai-border)
          </p>
        </div>
      </Section>

      <Section title="Sequential ramp">
        <Ramp steps={SEQUENTIAL} />
      </Section>

      <Section title="Diverging ramp">
        <Ramp steps={DIVERGING} />
      </Section>

      <Section title="Type scale">
        <ul className="flex flex-col gap-2 text-ink">
          <li className="text-caption">caption (0.75rem): Caption sample</li>
          <li className="text-small">small (0.8125rem): Small sample</li>
          <li className="text-body">body (0.875rem): Body sample</li>
          <li className="text-lead">lead (1rem): Lead sample</li>
          <li className="text-title">title (1.25rem): Title sample</li>
          <li className="text-view">view (1.625rem): View title sample</li>
          <li className="text-kpi">kpi (2rem): KPI sample</li>
          <li className="text-kpi-compact">
            kpi-compact (1.75rem): KPI sample in narrow containers
          </li>
        </ul>
      </Section>

      <Section title="Radii">
        <ul className="flex flex-wrap gap-4">
          <li className="flex flex-col items-start gap-1 text-body text-ink">
            <span className="h-12 w-24 rounded-mark border border-line bg-surface" />
            mark (0.25rem), swatches and small labels
          </li>
          <li className="flex flex-col items-start gap-1 text-body text-ink">
            <span className="h-12 w-24 rounded-control border border-line bg-surface" />
            control (0.5rem)
          </li>
          <li className="flex flex-col items-start gap-1 text-body text-ink">
            <span className="h-12 w-24 rounded-card border border-line bg-surface" />
            card (0.625rem)
          </li>
          <li className="flex flex-col items-start gap-1 text-body text-ink">
            <span className="h-12 w-24 rounded-pill border border-line bg-surface" />
            pill (fully round)
          </li>
        </ul>
      </Section>

      <Section title="Motion">
        <ul className="flex flex-col gap-1 text-body text-ink">
          <li>motion-fast: 120ms, used for colour transitions</li>
          <li>motion-base: 200ms, used for larger changes</li>
          <li>motion-ease: cubic-bezier(0.2, 0, 0, 1)</li>
          <li>
            Both durations drop to 0s when the user prefers reduced motion
          </li>
        </ul>
      </Section>
    </div>
  );
}

const meta = preview.meta({
  title: "Design/Tokens",
  render: () => <TokenSheet />,
  parameters: { layout: "fullscreen" },
});

export const Light = meta.story({
  globals: { theme: "light" },
  play: async () => {
    await expect(getComputedStyle(document.body).backgroundColor).toBe(
      "rgb(243, 245, 246)",
    );
  },
});

export const Dark = meta.story({
  globals: { theme: "dark" },
  play: async () => {
    await expect(getComputedStyle(document.body).backgroundColor).toBe(
      "rgb(14, 22, 26)",
    );
  },
});
