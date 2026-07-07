# Voice Chat Widget

Voice Chat Widget is a lightweight embeddable assistant widget with text chat, browser voice recording, optional OpenAI transcription, and an Express API backend. It is intentionally small: static browser assets in `public/`, a TypeScript server in `src/`, and no frontend build step.

## Features

- Floating chat widget with keyboard-friendly text input and voice capture.
- Multipart `/api/chat` endpoint for conversation history plus optional audio.
- OpenAI Responses API integration for assistant replies.
- OpenAI audio transcription when `OPENAI_API_KEY` is configured.
- Local fallback replies when no API key is present, so the widget can run offline for development.
- Request validation, upload limits, rate limiting, configurable CORS, and a health check.

## Requirements

- Node.js 24 or newer
- npm
- An OpenAI API key for live assistant replies and transcription

## Setup

```bash
npm install
cp .env.example .env
```

Add `OPENAI_API_KEY` in `.env` when you want live OpenAI responses. Without a key, the API returns deterministic local fallback replies.

Run the development server:

```bash
npm run dev
```

Open `http://localhost:3000/widget`.

## Commands

```bash
npm run dev      # Start the TypeScript server with watch mode
npm run check    # Type-check application and test files
npm test         # Run Node test runner through tsx
npm run build    # Compile TypeScript into dist/
npm start        # Run the compiled server
```

## Architecture

```text
public/
  widget.html    Static demo page and widget markup
  widget.css     Widget styling
  widget.js      Browser chat, fetch, and MediaRecorder behavior
  icons/         Preserved UI assets
src/
  server.ts      Runtime entrypoint
  config.ts      Environment parsing and defaults
  app.ts         Express app, routes, middleware, and HTTP errors
  assistant.ts   OpenAI client integration and local fallback service
  messages.ts    Conversation validation and normalization
  errors.ts      Public error mapping
tests/
  *.test.ts      Focused config, validation, and endpoint tests
```

The browser widget posts `FormData` to `/api/chat`. The server validates the message history, optionally transcribes the uploaded audio, appends any transcribed user turn, and returns the updated conversation plus a `source` field of `openai` or `fallback`.

For cross-origin embedding, configure `CORS_ORIGIN` on the server and set the browser API base before loading `widget.js`:

```html
<script>
  window.VoiceChatWidgetConfig = {
    apiBaseUrl: "https://chat.example.com"
  };
</script>
<script src="https://chat.example.com/widget.js"></script>
```

## Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port for the Express server. |
| `OPENAI_API_KEY` | empty | Enables OpenAI assistant replies and audio transcription. |
| `OPENAI_MODEL` | `gpt-5.5` | Responses API model used for assistant replies. |
| `OPENAI_TRANSCRIPTION_MODEL` | `gpt-4o-mini-transcribe` | Audio transcription model. |
| `CORS_ORIGIN` | empty | Optional allowed origin. Use a comma-separated list for multiple origins. |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate-limit window for `/api/*` routes. |
| `RATE_LIMIT_MAX` | `60` | Maximum `/api/*` requests per window per client. |
| `MAX_AUDIO_BYTES` | `8388608` | Maximum uploaded audio size in bytes. |
| `NODE_ENV` | `development` | Standard Node environment label. |

## Operational Notes

- Keep `.env`, logs, `node_modules/`, and `dist/` out of Git; `.gitignore` already covers them.
- Browser microphone access requires HTTPS in production. `localhost` is allowed by modern browsers for development.
- The app stores no conversation history server-side. Clients send the recent bounded history with each request.
- The default upload limit is 8 MiB. Tune `MAX_AUDIO_BYTES` and any reverse-proxy body limits together.
- `CORS_ORIGIN` is only needed when the widget is served or embedded from a different origin than the API.
- `GET /healthz` returns `{ "ok": true }` for readiness checks.
