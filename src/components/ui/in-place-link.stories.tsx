import preview from "../../../.storybook/preview";
import { InPlaceLink } from "./in-place-link";

const meta = preview.meta({
  title: "UI/In-place link",
  component: InPlaceLink,
  args: {
    href: "/",
    children: "Germany",
  },
});

export const Default = meta.story({});
