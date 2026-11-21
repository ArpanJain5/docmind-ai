// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import MessageBubble from "./MessageBubble";

afterEach(cleanup);

const sources = { mode: "PAGES", pages: [{ from: 14, to: 14 }] };

describe("MessageBubble and sources", () => {
  it("shows the sources under an answer about a document", () => {
    render(<MessageBubble message={{ role: "assistant", text: "KANGAROO", sources }} documentName="long.pdf" />);

    expect(screen.getByText("KANGAROO")).toBeTruthy();
    expect(screen.getByText("Sources: page 14")).toBeTruthy();
  });

  it("shows no sources under an ordinary answer", () => {
    render(<MessageBubble message={{ role: "assistant", text: "Hello!" }} />);

    expect(screen.queryByText(/Sources:/)).toBeNull();
  });

  it("never shows sources under the person's own message or under an error", () => {
    const { unmount } = render(<MessageBubble message={{ role: "user", text: "Hi", sources }} />);
    expect(screen.queryByText(/Sources:/)).toBeNull();
    unmount();

    render(<MessageBubble message={{ role: "assistant", text: "Oops", error: true, sources }} />);
    expect(screen.queryByText(/Sources:/)).toBeNull();
  });
});