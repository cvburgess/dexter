// iOS voice layer on Apple's on-device models (iOS 26+): SpeechTranscriber for
// speech, Foundation Models for parsing, both through the AI SDK.
import { apple } from "@react-native-ai/apple";
import { experimental_transcribe as transcribe } from "ai";

import type { TList } from "@/api/lists";
import { parseVoiceTask, TParsedVoiceTask } from "@/utils/voiceTask";

const transcriptionModel = apple.transcriptionModel();
let hasPrepared = false;

/** True only when both models can run now. Parsing needs Apple Intelligence,
 * which older devices lack and users can turn off. */
export const isVoiceTaskAvailable = async (): Promise<boolean> => {
  try {
    const [llm, speech] = await Promise.all([
      apple.getModelInfo(),
      transcriptionModel.getModelInfo(),
    ]);
    const isAvailable =
      llm.availability === "available" &&
      speech.isAvailable &&
      speech.supportsLocale &&
      speech.assets !== "unsupported";
    // Not awaited: a first-run asset download shouldn't hold back the mic.
    if (isAvailable && !hasPrepared) {
      hasPrepared = true;
      transcriptionModel.prepare().catch((error: unknown) => {
        hasPrepared = false;
        console.warn("[voice] Speech asset download failed", error);
      });
    }
    return isAvailable;
  } catch (error) {
    console.warn("[voice] Model availability check failed", error);
    return false;
  }
};

/** `null` when nothing intelligible was said. */
export const transcribeAndParse = async ({
  audio,
  lists,
}: {
  audio: Uint8Array;
  lists: TList[];
}): Promise<TParsedVoiceTask | null> => {
  const { text } = await transcribe({ model: transcriptionModel, audio });
  const transcript = text.trim();
  if (!transcript) return null;
  return parseVoiceTask({ transcript, model: apple(), lists });
};
