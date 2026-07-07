import assert from "node:assert/strict";
import test from "node:test";

import { loadConfig } from "../src/config.js";

test("loadConfig applies production defaults", () => {
  const config = loadConfig({}, "/repo");

  assert.equal(config.port, 3000);
  assert.equal(config.publicDir, "/repo/public");
  assert.equal(config.openai.model, "gpt-5.5");
  assert.equal(config.openai.transcriptionModel, "gpt-4o-mini-transcribe");
  assert.equal(config.openai.apiKey, undefined);
  assert.equal(config.rateLimit.max, 60);
  assert.equal(config.upload.maxAudioBytes, 8 * 1024 * 1024);
});

test("loadConfig parses comma-separated CORS origins", () => {
  const config = loadConfig(
    {
      CORS_ORIGIN: "https://example.com, https://docs.example.com",
    },
    "/repo"
  );

  assert.deepEqual(config.cors.origin, ["https://example.com", "https://docs.example.com"]);
});

test("loadConfig rejects invalid numeric settings", () => {
  assert.throws(() => loadConfig({ PORT: "0" }, "/repo"), /PORT must be a positive integer/);
  assert.throws(() => loadConfig({ RATE_LIMIT_MAX: "10x" }, "/repo"), /RATE_LIMIT_MAX/);
  assert.throws(() => loadConfig({ MAX_AUDIO_BYTES: "not-a-number" }, "/repo"), /MAX_AUDIO_BYTES/);
});
