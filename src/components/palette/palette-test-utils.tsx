import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { enableHistorySync, NuqsAdapter } from "nuqs/adapters/react";
import { HomeView } from "@/app/home-view";
import { dataset } from "@/components/chat/chat-test-utils";

// Next's adapter follows History writes by itself; the plain React one has to be told.
enableHistorySync();

/** The whole page at `url`. */
export function renderHome(url = "/") {
  window.history.replaceState(null, "", url);
  return {
    user: userEvent.setup(),
    ...render(<HomeView dataset={dataset} />, { wrapper: NuqsAdapter }),
  };
}

type User = ReturnType<typeof userEvent.setup>;

export const trigger = () =>
  screen.getByRole("button", { name: "Search markets" });

export const palette = () =>
  screen.getByRole("dialog", { name: "Command palette" });

export const queryPalette = () =>
  screen.queryByRole("dialog", { name: "Command palette" });

export const search = () =>
  within(palette()).getByRole("combobox", { name: /search places/i });

export const options = () =>
  within(palette())
    .getAllByRole("option")
    .map((option) => option.textContent);

export async function openPalette(user: User) {
  await user.keyboard("{Control>}k{/Control}");
  await screen.findByRole("dialog", { name: "Command palette" });
}
