import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated, {
  SharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";

import { Button } from "@/components/Button";
import type { TVoiceTaskStatus } from "@/hooks/useVoiceTask";
import { useTheme, withOpacity } from "@/utils/theme";

// Taller in the middle so a single loudness reads as a wave, not a meter.
const BAR_WEIGHTS = [0.35, 0.6, 0.85, 1, 0.85, 0.6, 0.35];
const SPRING = { damping: 14, stiffness: 220 };

type TVoiceOverlayProps = {
  status: Exclude<TVoiceTaskStatus, "idle">;
  level: SharedValue<number>;
  onDone: () => void;
  onCancel: () => void;
};

/** Covers the task form while it listens, then while the spoken task is
 * parsed; the host unmounts it once the form is filled. */
export function VoiceOverlay({
  status,
  level,
  onDone,
  onCancel,
}: TVoiceOverlayProps) {
  const theme = useTheme();
  const isRecording = status === "recording";

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          backgroundColor: withOpacity(theme.colors.background, 0.95),
          gap: theme.space.lg,
          padding: theme.space.lg,
        },
      ]}
      testID="voice-overlay"
    >
      {isRecording ? (
        <View
          style={[
            styles.wave,
            { gap: theme.space.sm, height: theme.controls.md * 2 },
          ]}
        >
          {BAR_WEIGHTS.map((weight, index) => (
            <WaveBar key={index} level={level} weight={weight} />
          ))}
        </View>
      ) : (
        <ActivityIndicator color={theme.colors.primary} size="large" />
      )}

      <Text style={[theme.fonts.title, { color: theme.colors.text }]}>
        {isRecording ? "Listening…" : "Filling in your task…"}
      </Text>

      {isRecording && (
        <View style={[styles.actions, { gap: theme.space.sm }]}>
          <Button testID="voice-cancel" onPress={onCancel}>
            Cancel
          </Button>
          <Button testID="voice-done" variant="primary" onPress={onDone}>
            Done
          </Button>
        </View>
      )}
    </View>
  );
}

function WaveBar({
  level,
  weight,
}: {
  level: SharedValue<number>;
  weight: number;
}) {
  const theme = useTheme();
  const maxHeight = theme.controls.md * 2;
  const minHeight = theme.space.sm;

  const style = useAnimatedStyle(() => ({
    height: withSpring(
      minHeight + (maxHeight - minHeight) * level.value * weight,
      SPRING,
    ),
  }));

  return (
    <Animated.View
      style={[
        style,
        {
          backgroundColor: theme.colors.primary,
          borderRadius: theme.radii.full,
          width: theme.space.sm,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
  },
  overlay: {
    alignItems: "center",
    justifyContent: "center",
  },
  wave: {
    alignItems: "center",
    flexDirection: "row",
  },
});
