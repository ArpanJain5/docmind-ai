import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubStorage } from "../test/helpers";
import { fetchSummary, streamSummary } from "./summaryApi";

function jsonResponse(data, status = 200) {
  return { ok: status < 400, status, json: async () => data };
}

function errorResponse(status) {
  return { ok: false, status, json: async () => ({}) };
}

function streamResponse(chunks) {
  const encoder = new TextEncoder();
  return {
    ok: true,
    status: 200,
    body: new ReadableStream({
      start(controller) {
        chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
        controller.close();
      },
    }),
  };
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  stubStorage({ "docmind.token": "abc" });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchSummary", () => {
  it("returns the saved summary", async () => {
    fetch.mockResolvedValue(jsonResponse({ summary: "The summary", createdAt: "2026-11-27T10:00:00Z" }));

    await expect(fetchSummary(7)).resolves.toEqual({ summary: "The summary", createdAt: "2026-11-27T10:00:00Z" });
    expect(fetch.mock.calls[0][0]).toMatch(/\/documents\/7\/summary$/);
  });

  it("returns null when there is no summary yet", async () => {
    fetch.mockResolvedValue(errorResponse(404));

    await expect(fetchSummary(7)).resolves.toBeNull();
  });

  it("passes on other errors", async () => {
    fetch.mockResolvedValue(errorResponse(500));

    await expect(fetchSummary(7)).rejects.toMatchObject({ status: 500 });
  });
});

describe("streamSummary", () => {
  it("reports the progress and the pieces, and finishes when the server says done", async () => {
    fetch.mockResolvedValue(
      streamResponse([
        'event:progress\ndata:{"phase":"PARTS","done":0,"of":2}\n\n',
        'event:progress\ndata:{"phase":"WRITING","done":0,"of":0}\n\n',
        'event:token\ndata:{"text":"Hello "}\n\n',
        'event:token\ndata:{"text":"world"}\n\n',
        "event:done\ndata:{}\n\n",
      ])
    );
    const seen = [];

    await streamSummary(7, {
      onProgress: (progress) => seen.push(progress.phase),
      onToken: (piece) => seen.push(piece),
    });

    expect(seen).toEqual(["PARTS", "WRITING", "Hello ", "world"]);
    const [url, options] = fetch.mock.calls[0];
    expect(url).toMatch(/\/documents\/7\/summary\/stream$/);
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toBe("Bearer abc");
  });

  it("works when nobody listens to the progress", async () => {
    fetch.mockResolvedValue(
      streamResponse(['event:progress\ndata:{"phase":"WRITING","done":0,"of":0}\n\n', "event:done\ndata:{}\n\n"])
    );

    await expect(streamSummary(7, {})).resolves.toBeUndefined();
  });

  it("throws the message of an error event", async () => {
    fetch.mockResolvedValue(
      streamResponse(['event:error\ndata:{"message":"The AI service is unavailable right now."}\n\n'])
    );

    await expect(streamSummary(7, {})).rejects.toMatchObject({ message: "The AI service is unavailable right now." });
  });

  it("throws when the connection closes before the summary is finished", async () => {
    fetch.mockResolvedValue(streamResponse(['event:token\ndata:{"text":"Hello"}\n\n']));

    await expect(streamSummary(7, {})).rejects.toMatchObject({
      status: 0,
      message: expect.stringMatching(/closed before/),
    });
  });

  it("explains in its own words why the server refused", async () => {
    const cases = [
      [400, "no readable text"],
      [404, "not found"],
      [409, "already being written"],
      [422, "too long"],
    ];
    for (const [status, message] of cases) {
      fetch.mockResolvedValue(errorResponse(status));
      await expect(streamSummary(7, {})).rejects.toMatchObject({ status, message: expect.stringContaining(message) });
    }
  });

  it("passes on a stop by the person, and a server that cannot be reached", async () => {
    fetch.mockRejectedValue(Object.assign(new Error("aborted"), { name: "AbortError" }));
    await expect(streamSummary(7, {})).rejects.toMatchObject({ name: "AbortError" });

    fetch.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(streamSummary(7, {})).rejects.toMatchObject({
      status: 0,
      message: expect.stringContaining("Cannot reach the server"),
    });
  });
});