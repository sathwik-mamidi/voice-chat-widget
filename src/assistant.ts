import OpenAI, { toFile } from "openai";
import type { EasyInputMessage } from "openai/resources/responses/responses.js";

import { HttpError } from "./errors.js";
import { buildFallbackReply, type ChatMessage } from "./messages.js";

export type AssistantReply = {
  content: string;
  source: "fallback" | "openai";
};

export type AssistantService = {
  transcribeAudio(file: Express.Multer.File): Promise<string | null>;
  generateReply(messages: ChatMessage[], transcribedText?: string): Promise<AssistantReply>;
};

export type AssistantOptions = {
  apiKey?: string;
  model: string;
  transcriptionModel: string;
};

const ASSISTANT_INSTRUCTIONS =
  "You are a concise website assistant in an embeddable chat widget. Answer helpfully in 1-4 sentences. If the user asks to speak to a human, acknowledge it and say a human handoff should be configured by the host app.";

function toResponseInput(messages: ChatMessage[]): EasyInputMessage[] {
  return messages.map((message) => ({
    role: message.role,
    content: message.content,
  }));
}

function createClient(apiKey: string | undefined) {
  return apiKey ? new OpenAI({ apiKey }) : null;
}

export function createAssistantService(options: AssistantOptions): AssistantService {
  const client = createClient(options.apiKey);

  return {
    async transcribeAudio(file) {
      if (!client) return null;

      const uploadFile = await toFile(file.buffer, file.originalname || "recording.webm", {
        type: file.mimetype || "audio/webm",
      });

      const transcription = await client.audio.transcriptions.create({
        file: uploadFile,
        model: options.transcriptionModel,
      });

      return transcription.text.trim();
    },

    async generateReply(messages, transcribedText) {
      if (!client) {
        return {
          content: buildFallbackReply(messages, transcribedText),
          source: "fallback",
        };
      }

      try {
        const response = await client.responses.create({
          model: options.model,
          instructions: ASSISTANT_INSTRUCTIONS,
          input: toResponseInput(messages),
          max_output_tokens: 500,
          reasoning: { effort: "low" },
          text: { verbosity: "low" },
        });

        return {
          content: response.output_text || "I could not generate a response.",
          source: "openai",
        };
      } catch (error) {
        throw new HttpError(502, "AI service request failed.", { expose: true, cause: error });
      }
    },
  };
}
