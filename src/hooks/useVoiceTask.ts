import {
  AudioQuality,
  type AudioRecorder,
  IOSOutputFormat,
  RecordingOptions,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  setIsAudioActiveAsync,
  useAudioRecorder,
} from "expo-audio";
import { File } from "expo-file-system";
import { useEffect, useRef, useState } from "react";
import { Alert, Keyboard } from "react-native";
import { SharedValue, useSharedValue } from "react-native-reanimated";

import { TList } from "@/api/lists";
import { isVoiceTaskAvailable, transcribeAndParse } from "@/utils/voiceModels";
import type { TParsedVoiceTask } from "@/utils/voiceTask";

export type TVoiceTaskStatus = "idle" | "recording" | "processing";

type TVoiceTask = {
  /** Whether this device can run the on-device models; the mic hides if not. */
  isAvailable: boolean;
  status: TVoiceTaskStatus;
  /** Live input loudness, 0–1, written off the render path for the waveform. */
  level: SharedValue<number>;
  start: () => Promise<void>;
  /** Stops recording and hands the parsed task to `onParsed`. */
  finish: () => Promise<void>;
  /** Stops recording and throws the audio away. */
  cancel: () => Promise<void>;
};

// Mono 16 kHz LPCM: what Apple's transcriber reads natively, and a WAV that
// AVAudioFile opens without the temp file needing an extension.
const VOICE_RECORDING: RecordingOptions = {
  extension: ".wav",
  sampleRate: 16_000,
  numberOfChannels: 1,
  bitRate: 256_000,
  isMeteringEnabled: true,
  ios: {
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  android: { outputFormat: "default", audioEncoder: "default" },
  web: {},
};

/** Long enough for a task with a few subtasks, short enough for the model's
 * small context window. */
const MAX_RECORDING_MS = 60_000;
const LEVEL_INTERVAL_MS = 50;
/** Metering is dBFS; below this floor is room noise, drawn as silence. */
const SILENCE_DB = -50;

const toLevel = (decibels: number | undefined): number =>
  decibels === undefined
    ? 0
    : Math.min(1, Math.max(0, (decibels - SILENCE_DB) / -SILENCE_DB));

// The rest of the app leaves iOS's session alone so the silent switch holds
// (utils/audio.ts); recording borrows it and hands it back the same way.
const restoreSilentSwitchSession = async () => {
  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: false,
    interruptionMode: "doNotMix",
  });
  await setIsAudioActiveAsync(false);
};

// Never throws, so a native failure can't strand the overlay or the mic.
const releaseMicrophone = async (recorder: AudioRecorder) => {
  try {
    await recorder.stop();
  } catch (error) {
    console.warn("[voice] Stopping the recorder failed", error);
  }
  await restoreSilentSwitchSession().catch((error: unknown) => {
    console.warn("[voice] Restoring the audio session failed", error);
  });
};

// The recording is the user's voice: never left behind in the cache.
const discard = (file: File) => {
  try {
    file.delete();
  } catch (error) {
    console.warn("[voice] Deleting the recording failed", error);
  }
};

/** Records a spoken task, then transcribes and parses it on-device. */
export const useVoiceTask = ({
  lists,
  onParsed,
}: {
  lists: TList[];
  onParsed: (parsed: TParsedVoiceTask) => void | Promise<void>;
}): TVoiceTask => {
  const recorder = useAudioRecorder(VOICE_RECORDING);
  const [isAvailable, setIsAvailable] = useState(false);
  const [status, setStatus] = useState<TVoiceTaskStatus>("idle");
  const level = useSharedValue(0);
  const meterTimer = useRef<ReturnType<typeof setInterval>>(undefined);
  // Status only updates after the permission and session awaits, so it
  // can't stop a second tap from preparing the recorder twice.
  const isStarting = useRef(false);

  useEffect(() => {
    let isMounted = true;
    void isVoiceTaskAvailable().then((available) => {
      if (isMounted) setIsAvailable(available);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const stopMetering = () => {
    clearInterval(meterTimer.current);
    meterTimer.current = undefined;
    level.value = 0;
  };

  // Returns the recording's file, or null when nothing was being recorded.
  const stopRecording = async (): Promise<File | null> => {
    if (!meterTimer.current) return null;
    stopMetering();
    await releaseMicrophone(recorder);
    return recorder.uri ? new File(recorder.uri) : null;
  };

  const start = async () => {
    if (status !== "idle" || isStarting.current) return;
    isStarting.current = true;
    try {
      await startRecording();
    } finally {
      isStarting.current = false;
    }
  };

  const startRecording = async () => {
    Keyboard.dismiss();
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Microphone is off",
        "Allow Dexter to use the microphone in Settings to add tasks by voice.",
      );
      return;
    }
    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (error) {
      console.warn("[voice] Recording failed to start", error);
      await releaseMicrophone(recorder);
      Alert.alert("Couldn't start recording", "Try again in a moment.");
      return;
    }
    setStatus("recording");
    meterTimer.current = setInterval(() => {
      const { metering, durationMillis } = recorder.getStatus();
      level.value = toLevel(metering);
      if (durationMillis >= MAX_RECORDING_MS) void finish();
    }, LEVEL_INTERVAL_MS);
  };

  const finish = async () => {
    if (!meterTimer.current) return;
    // Before the stop awaits, so Cancel can't race the hand-off to parsing.
    setStatus("processing");
    const file = await stopRecording();
    if (!file) {
      setStatus("idle");
      return;
    }
    try {
      const parsed = await transcribeAndParse({
        audio: await file.bytes(),
        lists,
      });
      if (parsed) {
        await onParsed(parsed);
      } else {
        Alert.alert("Didn't catch that", "Try again a little closer.");
      }
    } catch (error) {
      console.warn("[voice] Transcription failed", error);
      Alert.alert("Couldn't understand that", "Try again, or type the task.");
    } finally {
      discard(file);
      setStatus("idle");
    }
  };

  const cancel = async () => {
    const file = await stopRecording();
    if (file) discard(file);
    setStatus("idle");
  };

  // Closing the modal mid-recording must not leave the mic live or the audio
  // on disk; the uri is read now, before the recorder is released.
  useEffect(
    () => () => {
      if (!meterTimer.current) return;
      clearInterval(meterTimer.current);
      const uri = recorder.uri;
      void releaseMicrophone(recorder).then(() => {
        if (uri) discard(new File(uri));
      });
    },
    [recorder],
  );

  return { isAvailable, status, level, start, finish, cancel };
};
