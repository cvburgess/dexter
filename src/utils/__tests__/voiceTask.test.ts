import { Temporal } from "@js-temporal/polyfill";
import { MockLanguageModelV4 } from "ai/test";

import { TList } from "@/api/lists";
import { ETaskPriority } from "@/api/tasks";
import { parseVoiceTask, toParsedVoiceTask } from "@/utils/voiceTask";

const homeList: TList = {
  id: "list-home",
  title: "Home",
  emoji: "🏠",
  isArchived: false,
  createdAt: "2026-01-01T00:00:00Z",
};

const blankOutput = {
  title: "Water the plants",
  priority: "unspecified" as const,
  list: null,
  scheduledFor: null,
  deadline: null,
  alarmTime: null,
  link: null,
  subtasks: [],
};

const modelReturning = (output: object) =>
  new MockLanguageModelV4({
    doGenerate: () =>
      Promise.resolve({
        content: [{ type: "text", text: JSON.stringify(output) }],
        finishReason: { unified: "stop", raw: "stop" },
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 1, text: 1, reasoning: 0 },
        },
        warnings: [],
      }),
  });

describe("toParsedVoiceTask", () => {
  it("leaves every unsaid field absent so the form keeps its defaults", () => {
    expect(
      toParsedVoiceTask({
        output: blankOutput,
        transcript: "water the plants",
        lists: [homeList],
      }),
    ).toEqual({ title: "Water the plants", subtasks: [] });
  });

  it("maps a spoken list name case-insensitively and drops an unknown one", () => {
    const parse = (list: string) =>
      toParsedVoiceTask({
        output: { ...blankOutput, list },
        transcript: "",
        lists: [homeList],
      }).listId;

    expect(parse("home")).toBe("list-home");
    expect(parse("Work")).toBeUndefined();
  });

  it("drops dates and times the form could not hold", () => {
    const parsed = toParsedVoiceTask({
      output: {
        ...blankOutput,
        scheduledFor: "next friday",
        deadline: "2026-02-30",
        alarmTime: "25:00",
        link: "not a link",
      },
      transcript: "",
      lists: [],
    });

    expect(parsed).toEqual({ title: "Water the plants", subtasks: [] });
  });

  it("normalizes valid fields", () => {
    const parsed = toParsedVoiceTask({
      output: {
        ...blankOutput,
        priority: "urgent and important",
        scheduledFor: "2026-03-04",
        deadline: "2026-03-06",
        alarmTime: "9:05",
        link: "example.com",
        subtasks: ["  Fill the can ", ""],
      },
      transcript: "",
      lists: [],
    });

    expect(parsed).toEqual({
      title: "Water the plants",
      priority: ETaskPriority.IMPORTANT_AND_URGENT,
      scheduledFor: "2026-03-04",
      dueOn: "2026-03-06",
      alarmTime: "09:05",
      url: "https://example.com",
      subtasks: ["Fill the can"],
    });
  });

  it("falls back to the transcript for an empty title and clamps to 100 characters", () => {
    const transcript = "a".repeat(150);
    const parsed = toParsedVoiceTask({
      output: { ...blankOutput, title: " " },
      transcript,
      lists: [],
    });

    expect(parsed.title).toBe("a".repeat(100));
  });
});

describe("parseVoiceTask", () => {
  const today = Temporal.PlainDate.from("2026-12-12");

  it("gives the model a calendar and the user's lists, and validates its answer", async () => {
    const model = modelReturning({ ...blankOutput, list: "Home" });

    const parsed = await parseVoiceTask({
      transcript: "water the plants for home",
      model,
      lists: [homeList],
      today,
    });

    const prompt = JSON.stringify(model.doGenerateCalls[0].prompt);
    expect(prompt).toContain("Sunday 2026-12-13 (tomorrow)");
    expect(prompt).toContain("Home");
    expect(parsed).toEqual({
      title: "Water the plants",
      listId: "list-home",
      subtasks: [],
    });
  });

  it("keeps what was said as the title when the model fails", async () => {
    const model = new MockLanguageModelV4({
      doGenerate: () => Promise.reject(new Error("Apple Intelligence is busy")),
    });
    jest.spyOn(console, "warn").mockImplementation(() => {});

    const parsed = await parseVoiceTask({
      transcript: "water the plants",
      model,
      lists: [],
      today,
    });

    expect(parsed).toEqual({ title: "water the plants", subtasks: [] });
  });
});
