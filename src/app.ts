import path from "node:path";

import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";

import type { AssistantService } from "./assistant.js";
import type { AppConfig } from "./config.js";
import { HttpError, toPublicError } from "./errors.js";
import { parseMessages, removeVoicePlaceholder } from "./messages.js";

const ACCEPTED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/webm",
  "video/webm",
  "application/octet-stream",
]);

type AppDependencies = {
  config: AppConfig;
  assistant: AssistantService;
};

function isAcceptedAudioType(mimetype: string) {
  return ACCEPTED_AUDIO_TYPES.has(mimetype) || mimetype.startsWith("audio/");
}

function createUpload(maxAudioBytes: number) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxAudioBytes,
      files: 1,
    },
    fileFilter: (_req, file, callback) => {
      if (!isAcceptedAudioType(file.mimetype)) {
        callback(new HttpError(415, "Audio upload must use a supported audio MIME type."));
        return;
      }

      callback(null, true);
    },
  });
}

export function createApp({ config, assistant }: AppDependencies) {
  const app = express();
  const upload = createUpload(config.upload.maxAudioBytes);

  app.disable("x-powered-by");

  if (config.cors.origin) {
    app.use(cors({ origin: config.cors.origin }));
  }

  app.use(express.static(config.publicDir, { maxAge: "1h" }));
  app.use(express.json({ limit: "1mb" }));
  app.use(
    "/api",
    rateLimit({
      windowMs: config.rateLimit.windowMs,
      limit: config.rateLimit.max,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get("/healthz", (_req, res) => res.json({ ok: true }));
  app.get("/", (_req, res) => res.redirect("/widget"));
  app.get("/widget", (_req, res) => {
    res.sendFile(path.join(config.publicDir, "widget.html"));
  });

  app.post("/api/chat", upload.single("audio"), async (req, res, next) => {
    try {
      let messages = parseMessages(req.body.messages || []);
      let transcribedText: string | null = null;

      if (req.file) {
        transcribedText = await assistant.transcribeAudio(req.file);
        if (transcribedText) {
          messages = removeVoicePlaceholder(messages);
          messages.push({ role: "user", content: transcribedText });
        }
      }

      if (!messages.length) {
        throw new HttpError(400, "At least one message is required.");
      }

      const reply = await assistant.generateReply(messages, transcribedText || undefined);
      messages.push({ role: "assistant", content: reply.content });

      res.json({ messages, transcription: transcribedText, source: reply.source });
    } catch (error) {
      next(error);
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const publicError = toPublicError(error);

    if (publicError.statusCode >= 500) {
      console.error(error);
    }

    res.status(publicError.statusCode).json({ error: publicError.message });
  });

  return app;
}
