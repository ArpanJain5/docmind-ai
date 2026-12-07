import { parseEvent } from "./chatApi";

// Reads a Server-Sent Events response and calls onEvent({ name, data }) for every complete event.
// Returns when the server closes the stream. If onEvent throws, the reading stops and the error goes up.
export async function readEventStream(response, onEvent) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });

      // Events are separated by an empty line. The last part may be unfinished, so we keep it.
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop();
      for (const block of blocks) {
        const event = parseEvent(block);
        if (event) onEvent(event);
      }

      if (done) {
        const last = parseEvent(buffer);
        if (last) onEvent(last);
        return;
      }
    }
  } finally {
    reader.cancel().catch(() => {}); // let go of the connection, also after an error
  }
}