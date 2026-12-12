// Base (web + Android) voice layer; the bundler picks `voiceModels.ios.ts` on
// iOS, where Apple's on-device models live. Off iOS voice entry is unavailable.
import type { TList } from "@/api/lists";
import type { TParsedVoiceTask } from "@/utils/voiceTask";

/** Off iOS there are no on-device models, so the mic never shows. */
export const isVoiceTaskAvailable = (): Promise<boolean> =>
  Promise.resolve(false);

export const transcribeAndParse = (_options: {
  audio: Uint8Array;
  lists: TList[];
}): Promise<TParsedVoiceTask | null> =>
  Promise.reject(new Error("Voice tasks need Apple's on-device models"));
