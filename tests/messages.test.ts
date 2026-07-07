import assert from "node:assert/strict";
import test from "node:test";

import { MAX_MESSAGE_LENGTH, MAX_MESSAGES, parseMessages, removeVoicePlaceholder, VOICE_PLACEHOLDER } from "../src/messages.js";

test("parseMessages accepts JSON strings and trims empty content", () => {
  const messages = parseMessages(
    JSON.stringify([
      { role: "assistant", content: "  Hello  " },
      { role: "user", content: "   " },
      { role: "user", content: "Question" },
    ])
  );

  assert.deepEqual(messages, [
    { role: "assistant", content: "Hello" },
    { role: "user", content: "Question" },
  ]);
});

test("parseMessages keeps only the newest bounded history", () => {
  const input = Array.from({ length: MAX_MESSAGES + 2 }, (_, index) => ({
    role: "user",
    content: `message ${index}`,
  }));

  const messages = parseMessages(input);

  assert.equal(messages.length, MAX_MESSAGES);
  assert.equal(messages[0]?.content, "message 2");
});

test("parseMessages truncates message content", () => {
  const messages = parseMessages([{ role: "user", content: "x".repeat(MAX_MESSAGE_LENGTH + 10) }]);

  assert.equal(messages[0]?.content.length, MAX_MESSAGE_LENGTH);
});

test("parseMessages rejects malformed messages", () => {
  assert.throws(() => parseMessages("{"), /Messages must be valid JSON/);
  assert.throws(() => parseMessages({ role: "user", content: "hello" }), /Messages must be an array/);
  assert.throws(() => parseMessages([{ role: "system", content: "hello" }]), /Message role/);
});

test("removeVoicePlaceholder removes only the client placeholder", () => {
  const messages = removeVoicePlaceholder([
    { role: "assistant", content: "Ready" },
    { role: "user", content: VOICE_PLACEHOLDER },
    { role: "user", content: "Keep this" },
  ]);

  assert.deepEqual(messages, [
    { role: "assistant", content: "Ready" },
    { role: "user", content: "Keep this" },
  ]);
});
