import { Href, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView } from "react-native";

import { isTaskTemplate } from "@/api/templates";
import { ModalScreen } from "@/components/ModalScreen";
import {
  SegmentedControl,
  TSegmentedControlOption,
} from "@/components/SegmentedControl";
import { TaskForm } from "@/components/TaskForm";
import { TemplatePicker } from "@/components/TemplatePicker";
import { VoiceOverlay } from "@/components/VoiceOverlay";
import { WebModalHeader } from "@/components/WebModalHeader";
import { useDismissModal } from "@/hooks/useDismissModal";
import { useLists } from "@/hooks/useLists";
import { useModalHeaderActions } from "@/hooks/useModalHeaderActions";
import { useTaskForm } from "@/hooks/useTaskForm";
import { useTaskFormScroll } from "@/hooks/useTaskFormScroll";
import { useTasks } from "@/hooks/useTasks";
import { useTemplates } from "@/hooks/useTemplates";
import { useVoiceTask } from "@/hooks/useVoiceTask";
import { isAlarmSupported, requestAlarmAuthorization } from "@/utils/alarms";
import { showSaveError } from "@/utils/showSaveError";
import type { TParsedVoiceTask } from "@/utils/voiceTask";

type TNewTaskMode = "new" | "template";

const MODE_OPTIONS: TSegmentedControlOption<TNewTaskMode>[] = [
  { value: "new", label: "New" },
  { value: "template", label: "Template" },
];

/** Where this modal returns to when it can't just pop — one value, because a
 * cold deep link and a ✕ have to land in the same place. */
const HOME: Href = "/";

export default function NewTaskScreen() {
  const [lists, { isLoading: isLoadingLists }] = useLists();
  const [, { createTask }] = useTasks({ skipQuery: true });
  const [allTemplates, { isLoading: isLoadingTemplates }] = useTemplates();
  // scheduledFor: NewTaskButton's viewed day (absent → today). url:
  // ShareIntentRedirect's shared link (DEX-66).
  const { scheduledFor, url } = useLocalSearchParams<{
    scheduledFor?: string;
    url?: string;
  }>();
  const form = useTaskForm(lists, {
    defaultScheduledFor: scheduledFor,
    defaultUrl: url,
  });
  const [mode, setMode] = useState<TNewTaskMode>("new");
  const hasSaved = useRef(false);
  const { scrollViewProps, scrollToEndOnNextLayout } = useTaskFormScroll();

  // Repeat tasks share the templates table; only the scheduleless rows are
  // blueprints a new task can start from.
  const templates = allTemplates.filter(isTaskTemplate);

  // A spoken alarm is kept only once AlarmKit is authorized, the same gate as
  // the form's own "Add alarm" — otherwise it would silently never ring.
  const handleVoiceParsed = async (parsed: TParsedVoiceTask) => {
    const keepsAlarm =
      parsed.alarmTime !== undefined &&
      isAlarmSupported &&
      (await requestAlarmAuthorization());
    form.applyParsed(keepsAlarm ? parsed : { ...parsed, alarmTime: undefined });
  };

  const voice = useVoiceTask({ lists, onParsed: handleVoiceParsed });

  // Waits for lists so `#list` tokens resolve; one-shot against double taps.
  // Locked while voice runs: the form is about to be overwritten.
  const canSave = form.canSave && !isLoadingLists && voice.status === "idle";

  const handleClose = useDismissModal(HOME);

  const handleSave = () => {
    if (hasSaved.current || !canSave) return;
    hasSaved.current = true;
    createTask(form.task, {
      onSuccess: handleClose,
      onError: () => {
        hasSaved.current = false;
        showSaveError("task");
      },
    });
  };

  useModalHeaderActions({ canSave, onClose: handleClose, onSave: handleSave });

  return (
    <ModalScreen>
      <WebModalHeader
        isDisabled={!canSave}
        onClose={handleClose}
        onSave={handleSave}
      />
      <ScrollView {...scrollViewProps}>
        <SegmentedControl
          options={MODE_OPTIONS}
          testIDPrefix="new-task-mode"
          value={mode}
          onChange={setMode}
        />

        {/* Selecting seeds the form, not saving — still editable before the
            task is created. */}
        {mode === "template" && (
          <TemplatePicker
            templates={templates}
            selectedId={form.templateId}
            isLoading={isLoadingTemplates}
            onSelect={form.applyTemplate}
          />
        )}

        <TaskForm
          autoFocus
          form={form}
          lists={lists}
          testIDPrefix="new-task"
          onSubmit={handleSave}
          onAddSubtaskRow={scrollToEndOnNextLayout}
          onVoicePress={voice.isAvailable ? voice.start : undefined}
        />
      </ScrollView>
      {voice.status !== "idle" && (
        <VoiceOverlay
          level={voice.level}
          status={voice.status}
          onCancel={voice.cancel}
          onDone={voice.finish}
        />
      )}
    </ModalScreen>
  );
}
