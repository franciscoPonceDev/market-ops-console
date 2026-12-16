import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ask,
  done,
  input,
  renderChat,
  token,
  withManualChat,
} from "./chat-test-utils";

const { exchange } = withManualChat();
const region = () => screen.getByRole("region", { name: "Conversation" });

describe("Chat focus", () => {
  it("moves to the conversation when a suggestion is used", async () => {
    const { user } = renderChat();
    await user.click(
      screen.getByRole("button", { name: "Will sales grow next year?" }),
    );
    expect(region()).toHaveFocus();
  });

  it("moves to the conversation when Stop is used", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    await exchange();
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(region()).toHaveFocus();
  });

  it("moves to the conversation when Retry is used", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    (await exchange()).send({ type: "error", message: "Nope" });
    await user.click(await screen.findByRole("button", { name: "Retry" }));
    expect(region()).toHaveFocus();
  });

  it("moves to the conversation when the answer finishes while Stop has focus", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    const server = await exchange();
    const stop = screen.getByRole("button", { name: "Stop" });
    act(() => stop.focus());
    server.send(token("Hi."), done());
    expect(await screen.findByText("High confidence")).toBeVisible();
    expect(region()).toHaveFocus();
  });

  it("keeps focus in the input after Enter, and never takes it from elsewhere", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    const server = await exchange();
    expect(input()).toHaveFocus();

    act(() => region().focus());
    act(() => screen.getByRole("textbox").focus());
    server.send(token("Hi."), done());
    await screen.findByText("High confidence");
    expect(input()).toHaveFocus();
  });

  it("does not take focus from outside the chat when the answer finishes", async () => {
    const { user } = renderChat();
    await ask(user, "Q");
    const server = await exchange();
    const outside = document.createElement("button");
    document.body.append(outside);
    act(() => outside.focus());
    server.send(token("Hi."), done());
    await screen.findByText("High confidence");
    expect(outside).toHaveFocus();
    outside.remove();
  });
});
