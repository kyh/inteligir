import { APICallError, generateText } from "ai";

import { gatewayReachable } from "../agent/availability.ts";
import { stampedParagraphs } from "./spoken-text.ts";

const WATCHER_MODEL = "google/gemini-3.5-flash";

const NO_SPEECH = "NO SPEECH";

const ASK = `Transcribe everything said in this video, in order, in the language it is spoken. Write plain paragraphs separated by blank lines, starting a new one every 30 to 60 seconds or when the speaker or topic changes, each led by the time it starts as [m:ss] or [h:mm:ss]. Keep the words as spoken and add nothing of your own: no description, no speaker names you were not told, no headings and no markdown. If nobody speaks, answer exactly: ${NO_SPEECH}`;

const watchUrl = (videoId: string) =>
  `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;

/** A public YouTube video's spoken words, which the model reads from the address alone. */
export const youTubeParagraphs = async (videoId: string) => {
  if (!gatewayReachable()) {
    return [];
  }

  try {
    const { text } = await generateText({
      maxOutputTokens: 32_000,
      maxRetries: 1,
      messages: [
        {
          content: [
            { data: new URL(watchUrl(videoId)), mediaType: "video/mp4", type: "file" },
            { text: ASK, type: "text" },
          ],
          role: "user",
        },
      ],
      model: WATCHER_MODEL,
      providerOptions: { google: { mediaResolution: "MEDIA_RESOLUTION_LOW" } },
    });

    return stampedParagraphs(text, NO_SPEECH);
  } catch (error) {
    if (APICallError.isInstance(error) && error.isRetryable) {
      throw error;
    }

    console.warn({ error: String(error), event: "video-text-unread" });

    return [];
  }
};
