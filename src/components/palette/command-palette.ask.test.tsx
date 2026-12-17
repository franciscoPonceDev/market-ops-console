import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  done,
  input,
  token,
  withManualChat,
} from "@/components/chat/chat-test-utils";
import {
  openPalette,
  options,
  palette,
  queryPalette,
  renderHome,
  search,
} from "./palette-test-utils";
import { QUESTION_MAX_LENGTH } from "@/lib/schemas/chat";
// Loaded up front, so the first wait in a cold run doesn't include fetching the dialog.
import "./command-dialog";

const { exchange } = withManualChat();

afterEach(() => vi.restoreAllMocks());

const closed = () => waitFor(() => expect(queryPalette()).toBeNull());
const conversation = () => screen.getByRole("region", { name: "Conversation" });
const askOption = () =>
  within(palette()).queryByRole("option", { name: /^Ask assistant/ });

describe("Command palette: asking the assistant", () => {
  it("stops at the longest question the server takes", async () => {
    const { user } = renderHome();
    await openPalette(user);
    expect(search()).toHaveAttribute("maxlength", String(QUESTION_MAX_LENGTH));
  });

  it("offers to ask only once something is typed", async () => {
    const { user } = renderHome();
    await openPalette(user);
    expect(askOption()).toBeNull();
    await user.type(search(), "   ");
    expect(askOption()).toBeNull();
    await user.type(search(), "ger");
    expect(askOption()).toHaveTextContent("Ask assistant: ger");
  });

  it("stays last while typing, so Enter takes the match", async () => {
    const { user } = renderHome();
    await openPalette(user);
    await user.type(search(), "germany");
    expect(options()).toEqual(["Germany", "Ask assistant: germany"]);
    await user.keyboard("{Enter}");
    await closed();
    expect(window.location.search).toBe("?market=de");
  });

  it("leaves the ask item out of the result count", async () => {
    const { user } = renderHome();
    await openPalette(user);
    await user.type(search(), "why is it down");
    expect(within(palette()).getByRole("status")).toHaveTextContent(
      "No places match. Press Enter to ask the assistant.",
    );
  });

  it("sends the question about the view in the URL, and focuses the conversation", async () => {
    const { user } = renderHome("/?market=de&period=2026-03");
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    await openPalette(user);
    await user.type(search(), "  why is it down  {Enter}");
    await closed();
    const asked = await exchange();
    expect(asked.question).toBe("why is it down");
    expect(asked.context).toEqual({ marketId: "de", period: "2026-03" });
    expect(conversation()).toHaveFocus();
    expect(scroll.mock.contexts).toContain(conversation());
  });

  it("expands a collapsed panel before focusing the conversation", async () => {
    const { user } = renderHome();
    await user.click(
      screen.getByRole("button", { name: "Collapse assistant" }),
    );
    // jsdom focuses hidden elements too, so look at the moment of the call.
    let hiddenWhenFocused: boolean | undefined;
    const native = HTMLElement.prototype.focus;
    vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (
      this: HTMLElement,
      opts,
    ) {
      if (this.getAttribute("aria-label") === "Conversation")
        hiddenWhenFocused = this.closest("[hidden]") !== null;
      native.call(this, opts);
    });
    await openPalette(user);
    await user.type(search(), "why{Enter}");
    await closed();
    expect(hiddenWhenFocused).toBe(false);
    expect((await exchange()).question).toBe("why");
  });

  it("can't ask while an answer is in progress, and says why", async () => {
    const { user } = renderHome();
    await user.type(input(), "first{Enter}");
    const first = await exchange();
    await openPalette(user);
    await user.type(search(), "second");
    expect(askOption()).toHaveAttribute("aria-disabled", "true");
    expect(within(palette()).getByRole("status")).toHaveTextContent(
      "The assistant is still answering.",
    );

    act(() => {
      first.send(token("Answer"), done());
      first.close();
    });
    await waitFor(() =>
      expect(askOption()).toHaveAttribute("aria-disabled", "false"),
    );
    expect(within(palette()).getByRole("status")).not.toHaveTextContent(
      "still answering",
    );
  });

  it("asks on Enter once the answer in progress has finished", async () => {
    const { user } = renderHome();
    await user.type(input(), "first{Enter}");
    const first = await exchange();
    await openPalette(user);
    await user.type(search(), "why is it down");
    act(() => {
      first.send(token("Answer"), done());
      first.close();
    });
    await waitFor(() =>
      expect(askOption()).toHaveAttribute("aria-selected", "true"),
    );
    await user.keyboard("{Enter}");
    await closed();
    expect((await exchange(1)).question).toBe("why is it down");
  });
});
