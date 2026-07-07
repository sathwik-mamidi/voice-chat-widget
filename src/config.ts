import path from "node:path";

export type AppConfig = {
  port: number;
  projectRoot: string;
  publicDir: string;
  openai: {
    apiKey?: string;
    model: string;
    transcriptionModel: string;
  };
  cors: {
    origin?: string | string[];
  };
  rateLimit: {
    windowMs: number;
    max: number;
  };
  upload: {
    maxAudioBytes: number;
  };
};

const DEFAULT_PORT = 3000;
const DEFAULT_OPENAI_MODEL = "gpt-5.5";
const DEFAULT_TRANSCRIPTION_MODEL = "gpt-4o-mini-transcribe";
const DEFAULT_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_RATE_LIMIT_MAX = 60;
const DEFAULT_MAX_AUDIO_BYTES = 8 * 1024 * 1024;

function readOptionalString(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function readPositiveInteger(value: string | undefined, fallback: number, name: string) {
  const trimmed = value?.trim();
  if (!trimmed) return fallback;

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  if (!Number.isInteger(parsed)) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
}

function readCorsOrigin(value: string | undefined) {
  const origins = value
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (!origins?.length) return undefined;
  return origins.length === 1 ? origins[0] : origins;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env, projectRoot = path.resolve(process.cwd())): AppConfig {
  return {
    port: readPositiveInteger(env.PORT, DEFAULT_PORT, "PORT"),
    projectRoot,
    publicDir: path.join(projectRoot, "public"),
    openai: {
      apiKey: readOptionalString(env.OPENAI_API_KEY),
      model: readOptionalString(env.OPENAI_MODEL) || DEFAULT_OPENAI_MODEL,
      transcriptionModel: readOptionalString(env.OPENAI_TRANSCRIPTION_MODEL) || DEFAULT_TRANSCRIPTION_MODEL,
    },
    cors: {
      origin: readCorsOrigin(env.CORS_ORIGIN),
    },
    rateLimit: {
      windowMs: readPositiveInteger(env.RATE_LIMIT_WINDOW_MS, DEFAULT_RATE_LIMIT_WINDOW_MS, "RATE_LIMIT_WINDOW_MS"),
      max: readPositiveInteger(env.RATE_LIMIT_MAX, DEFAULT_RATE_LIMIT_MAX, "RATE_LIMIT_MAX"),
    },
    upload: {
      maxAudioBytes: readPositiveInteger(env.MAX_AUDIO_BYTES, DEFAULT_MAX_AUDIO_BYTES, "MAX_AUDIO_BYTES"),
    },
  };
}
