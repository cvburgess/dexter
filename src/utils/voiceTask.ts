import { Temporal } from "@js-temporal/polyfill";
import { generateText, LanguageModel, Output } from "ai";
import { z } from "zod";

import { TList } from "@/api/lists";
import { ETaskPriority } from "@/api/tasks";
import { formatWeekday } from "@/utils/formatPlainDate";
import { TASK_TITLE_MAX_LENGTH } from "@/utils/subtasks";
import { normalizeTaskUrl } from "@/utils/taskUrl";

/** What a spoken description resolves to. A field the speaker never mentioned
 * is absent, so the form keeps its own default for it. */
export type TParsedVoiceTask = {
  title: string;
  priority?: ETaskPriority;
  listId?: string;
  scheduledFor?: string;
  dueOn?: string;
  /** `"HH:MM"`, 24-hour. */
  alarmTime?: string;
  url?: string;
  subtasks: string[];
};

const PRIORITIES = {
  "urgent and important": ETaskPriority.IMPORTANT_AND_URGENT,
  urgent: ETaskPriority.URGENT,
  important: ETaskPriority.IMPORTANT,
  "not urgent or important": ETaskPriority.NEITHER,
  unspecified: ETaskPriority.UNPRIORITIZED,
} as const;

type TPriorityLabel = keyof typeof PRIORITIES;

const PRIORITY_LABELS = Object.keys(PRIORITIES) as [
  TPriorityLabel,
  ...TPriorityLabel[],
];

// Nullable fields become optional in Apple's guided generation; the
// descriptions are the model's only instructions per field.
const voiceTaskSchema = z.object({
  title: z
    .string()
    .describe(
      "The task itself as a short imperative phrase, without any date, time, priority, list or subtask words",
    ),
  priority: z
    .enum(PRIORITY_LABELS)
    .describe('How the speaker ranked it; "unspecified" unless they said so'),
  list: z
    .string()
    .nullable()
    .describe("The exact name of one of the user's lists, only if named"),
  scheduledFor: z
    .string()
    .nullable()
    .describe("YYYY-MM-DD the speaker plans to do it, only if said"),
  deadline: z
    .string()
    .nullable()
    .describe("YYYY-MM-DD it is due by, only if a deadline was said"),
  alarmTime: z
    .string()
    .nullable()
    .describe("24-hour HH:MM to be reminded at, only if a time was said"),
  link: z
    .string()
    .nullable()
    .describe("A web address the speaker spelled out, only if said"),
  subtasks: z
    .array(z.string())
    .describe("Separate steps the speaker listed, otherwise empty"),
});

type TVoiceTaskOutput = z.infer<typeof voiceTaskSchema>;

const UPCOMING_DAYS = 14;

// A small on-device model does weekday arithmetic badly, so it picks from a
// calendar instead of computing "next Friday" itself.
const calendarLines = (today: Temporal.PlainDate): string =>
  Array.from({ length: UPCOMING_DAYS }, (_, offset) => {
    const day = today.add({ days: offset });
    const weekday = formatWeekday(day);
    const label = offset === 0 ? " (today)" : offset === 1 ? " (tomorrow)" : "";
    return `- ${weekday} ${day.toString()}${label}`;
  }).join("\n");

const buildPrompt = ({
  transcript,
  today,
  lists,
}: {
  transcript: string;
  today: Temporal.PlainDate;
  lists: TList[];
}): string =>
  [
    "Turn this spoken description into one to-do task.",
    "Upcoming dates:",
    calendarLines(today),
    lists.length > 0
      ? `The user's lists: ${lists.map((list) => list.title).join(", ")}`
      : "The user has no lists.",
    `Spoken description: "${transcript}"`,
  ].join("\n\n");

const toPlainDate = (value: string | null): string | undefined => {
  if (!value) return undefined;
  try {
    return Temporal.PlainDate.from(value).toString();
  } catch {
    return undefined;
  }
};

const toAlarmTime = (value: string | null): string | undefined => {
  const match = value?.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return undefined;
  const [hour, minute] = [Number(match[1]), Number(match[2])];
  if (hour > 23 || minute > 59) return undefined;
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
};

const findList = (lists: TList[], name: string | null): string | undefined => {
  const wanted = name?.trim().toLowerCase();
  if (!wanted) return undefined;
  return lists.find((list) => list.title.trim().toLowerCase() === wanted)?.id;
};

const clampTitle = (title: string): string =>
  title.trim().slice(0, TASK_TITLE_MAX_LENGTH).trim();

/** Validates the model's output: anything it invented that the form can't hold
 * (an unknown list, a malformed date) is dropped rather than saved. */
export const toParsedVoiceTask = ({
  output,
  transcript,
  lists,
}: {
  output: TVoiceTaskOutput;
  transcript: string;
  lists: TList[];
}): TParsedVoiceTask => {
  const priority = PRIORITIES[output.priority];
  const parsed: TParsedVoiceTask = {
    title: clampTitle(output.title) || clampTitle(transcript),
    subtasks: output.subtasks
      .map((subtask) => clampTitle(subtask))
      .filter((subtask) => subtask.length > 0),
    ...(priority !== ETaskPriority.UNPRIORITIZED && { priority }),
  };

  const listId = findList(lists, output.list);
  const scheduledFor = toPlainDate(output.scheduledFor);
  const dueOn = toPlainDate(output.deadline);
  const alarmTime = toAlarmTime(output.alarmTime);
  // normalizeTaskUrl trusts a typist; a misheard phrase with spaces is no link.
  const link = output.link?.trim() ?? "";
  const url = /\s/.test(link) ? null : normalizeTaskUrl(link);

  if (listId) parsed.listId = listId;
  if (scheduledFor) parsed.scheduledFor = scheduledFor;
  if (dueOn) parsed.dueOn = dueOn;
  if (alarmTime) parsed.alarmTime = alarmTime;
  if (url) parsed.url = url;
  return parsed;
};

/** Extracts task fields from a transcript. Never throws: a failed parse
 * still keeps what was said, as the title. */
export const parseVoiceTask = async ({
  transcript,
  model,
  lists,
  today = Temporal.Now.plainDateISO(),
}: {
  transcript: string;
  model: LanguageModel;
  lists: TList[];
  today?: Temporal.PlainDate;
}): Promise<TParsedVoiceTask> => {
  try {
    const { output } = await generateText({
      model,
      prompt: buildPrompt({ transcript, today, lists }),
      output: Output.object({ schema: voiceTaskSchema }),
    });
    return toParsedVoiceTask({ output, transcript, lists });
  } catch (error) {
    console.warn("[voiceTask] Parsing failed; using the transcript", error);
    return { title: clampTitle(transcript), subtasks: [] };
  }
};
