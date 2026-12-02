import { APICallError, NoTranscriptGeneratedError, transcribe } from "ai";

import { gatewayReachable } from "../agent/availability.ts";
import { spokenParagraphs } from "./spoken-text.ts";

const TRANSCRIBER_MODEL = "openai/gpt-transcribe";

/** The transcriber takes one upload up to 25 MB. */
const AUDIO_BYTES_MAX = 25_000_000;

export const audioParagraphs = async (bytes: Uint8Array) => {
  if (!gatewayReachable() || bytes.byteLength > AUDIO_BYTES_MAX) {
    return [];
  }

  try {
    const { segments, text } = await transcribe({
      audio: bytes,
      maxRetries: 1,
      model: TRANSCRIBER_MODEL,
      timestampGranularities: ["segment"],
    });

    return spokenParagraphs(segments, text);
  } catch (error) {
    if (APICallError.isInstance(error) && error.isRetryable) {
      throw error;
    }

    if (!NoTranscriptGeneratedError.isInstance(error)) {
      console.warn({ error: String(error), event: "audio-text-unread" });
    }

    return [];
  }
};
