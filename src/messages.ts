import { HttpError } from "./errors.js";

export type ChatMessage = {
  role: "assistant" | "user";
  content: string;
};

export const MAX_MESSAGES = 20;
export const MAX_MESSAGE_LENGTH = 4_000;
export const VOICE_PLACEHOLDER = "[Voice message]";

function cleanMessageContent(value: unknown) {
  return String(value ?? "").trim().slice(0, MAX_MESSAGE_LENGTH);
}

function isValidRole(value: unknown): value is ChatMessage["role"] {
  return value === "assistant" || value === "user";
}

export function parseMessages(value: unknown): ChatMessage[] {
  let parsed: unknown;

  try {
    parsed = typeof value === "string" ? JSON.parse(value) : value;
  } catch {
    throw new HttpError(400, "Messages must be valid JSON.");
  }

  if (!Array.isArray(parsed)) {
    throw new HttpError(400, "Messages must be an array.");
  }

  return parsed
    .slice(-MAX_MESSAGES)
    .map((message): ChatMessage => {
      if (!message || typeof message !== "object") {
        throw new HttpError(400, "Each message must be an object.");
      }

      const { role, content } = message as Record<string, unknown>;
      if (!isValidRole(role)) {
        throw new HttpError(400, "Message role must be either \"user\" or \"assistant\".");
      }

      return {
        role,
        content: cleanMessageContent(content),
      };
    })
    .filter((message) => message.content.length > 0);
}

export function removeVoicePlaceholder(messages: ChatMessage[]) {
  return messages.filter((message) => message.content !== VOICE_PLACEHOLDER);
}

export function buildFallbackReply(messages: ChatMessage[], transcribedText?: string) {
  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
  const input = transcribedText || lastUserMessage?.content || "your message";
  return `Local fallback: I received "${input}". Add OPENAI_API_KEY to enable live AI replies and audio transcription.`;
}
