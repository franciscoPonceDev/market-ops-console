import preview from "../../../.storybook/preview";
import { Card } from "./card";

const meta = preview.meta({
  title: "UI/Card",
  component: Card,
  args: {
    title: "Europe",
    titleId: "story-card-title",
    children: (
      <p className="px-3 pb-3 text-body text-ink">
        Card body content sits below the heading.
      </p>
    ),
  },
});

export const Default = meta.story({});
