import { Temporal } from "@js-temporal/polyfill";
import { act, renderHook } from "@testing-library/react-native";

import { TList } from "@/api/lists";
import { ETaskPriority, ETaskStatus, TTask } from "@/api/tasks";
import { useTaskForm } from "@/hooks/useTaskForm";

const homeList: TList = {
  id: "list-home",
  title: "Home",
  emoji: "🏠",
  isArchived: false,
  createdAt: "2026-01-01T00:00:00Z",
};

const makeTask = (overrides: Partial<TTask> = {}): TTask => ({
  id: "task-1",
  alarmTime: null,
  dueOn: null,
  goalId: null,
  listId: null,
  priority: ETaskPriority.NEITHER,
  scheduledFor: null,
  status: ETaskStatus.TODO,
  subtasks: [],
  templateId: null,
  title: "Saved task",
  url: null,
  ...overrides,
});

const today = () => Temporal.Now.plainDateISO();

describe("useTaskForm", () => {
  it("defaults to an unprioritized, unlisted task scheduled for today", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    expect(result.current.priority).toBe(ETaskPriority.UNPRIORITIZED);
    expect(result.current.listId).toBeNull();
    expect(result.current.dueOn).toBeNull();
    expect(result.current.scheduledFor).toBe(today().toString());
    expect(result.current.templateId).toBeNull();
    expect(result.current.task.templateId).toBeNull();
    expect(result.current.canSave).toBe(false);
  });

  it("schedules for the provided default date instead of today", async () => {
    const { result } = await renderHook(() =>
      useTaskForm([], { defaultScheduledFor: "2026-07-08" }),
    );

    expect(result.current.scheduledFor).toBe("2026-07-08");
    expect(result.current.task.scheduledFor).toBe("2026-07-08");
  });

  it("falls back to today when no default date is provided", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    expect(result.current.scheduledFor).toBe(today().toString());
  });

  it("falls back to today when the default date is malformed", async () => {
    // e.g. a deep link like /new-task?scheduledFor=garbage
    const { result } = await renderHook(() =>
      useTaskForm([], { defaultScheduledFor: "not-a-date" }),
    );

    expect(result.current.scheduledFor).toBe(today().toString());
  });

  describe("anchorDate", () => {
    it("is the provided default date, so empty date rows fill with it", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([], { defaultScheduledFor: "2026-07-08" }),
      );

      expect(result.current.anchorDate).toBe("2026-07-08");
    });

    it("falls back to today when no default date is provided", async () => {
      const { result } = await renderHook(() => useTaskForm([]));

      expect(result.current.anchorDate).toBe(today().toString());
    });

    it("falls back to today when the default date is malformed", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([], { defaultScheduledFor: "not-a-date" }),
      );

      expect(result.current.anchorDate).toBe(today().toString());
    });

    it("is the task's own schedule when editing", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([], { task: makeTask({ scheduledFor: "2026-09-02" }) }),
      );

      expect(result.current.anchorDate).toBe("2026-09-02");
    });

    it("falls back to today when editing an unscheduled task", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([], { task: makeTask({ scheduledFor: null }) }),
      );

      expect(result.current.anchorDate).toBe(today().toString());
    });

    it("holds still when the schedule is changed or cleared", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([], { defaultScheduledFor: "2026-07-08" }),
      );

      await act(() => result.current.setScheduledFor("2026-07-20"));
      expect(result.current.anchorDate).toBe("2026-07-08");

      await act(() => result.current.setScheduledFor(null));
      expect(result.current.anchorDate).toBe("2026-07-08");
    });
  });

  it("carries a cleared schedule through to the payload as unscheduled", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    await act(() => result.current.setScheduledFor(null));

    expect(result.current.scheduledFor).toBeNull();
    expect(result.current.task.scheduledFor).toBeNull();
  });

  it("cannot save a whitespace-only title", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    await act(() => result.current.setTitle("   "));

    expect(result.current.canSave).toBe(false);
  });

  // tasks.title is varchar(100); an over-long title would fail server-side and
  // lose the edit, so the form refuses to save before it ever reaches the API.
  it("cannot save a title longer than 100 characters", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    await act(() => result.current.setTitle("a".repeat(101)));

    expect(result.current.canSave).toBe(false);
  });

  it("can save a title of exactly 100 characters", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    await act(() => result.current.setTitle("a".repeat(100)));

    expect(result.current.canSave).toBe(true);
  });

  it("cannot save an over-long title in edit mode, so a pasted title can't be lost", async () => {
    const { result } = await renderHook(() =>
      useTaskForm([], { task: makeTask({ title: "a".repeat(120) }) }),
    );

    expect(result.current.canSave).toBe(false);
  });

  it("live-updates priority, list, and deadline from shorthand tokens", async () => {
    const { result } = await renderHook(() => useTaskForm([homeList]));

    await act(() => result.current.setTitle("!!! Ship the report #home due:3"));

    expect(result.current.priority).toBe(ETaskPriority.IMPORTANT_AND_URGENT);
    expect(result.current.listId).toBe(homeList.id);
    expect(result.current.dueOn).toBe(today().add({ days: 3 }).toString());
    expect(result.current.canSave).toBe(true);
    expect(result.current.task).toEqual({
      templateId: null,
      title: "Ship the report",
      priority: ETaskPriority.IMPORTANT_AND_URGENT,
      listId: homeList.id,
      scheduledFor: today().toString(),
      dueOn: today().add({ days: 3 }).toString(),
      alarmTime: null,
      url: null,
      subtasks: [],
    });
  });

  // The token and the Deadline row have to agree: both count from the day the
  // form was opened on, not the wall clock (DEX-165).
  it("counts a due: token from the viewed day, not today", async () => {
    const { result } = await renderHook(() =>
      useTaskForm([homeList], { defaultScheduledFor: "2026-07-08" }),
    );

    await act(() => result.current.setTitle("Ship the report due:3"));

    expect(result.current.dueOn).toBe("2026-07-11");
    expect(result.current.task.dueOn).toBe("2026-07-11");
  });

  it.each([
    ["!", ETaskPriority.URGENT],
    ["!!", ETaskPriority.IMPORTANT],
    ["!!!", ETaskPriority.IMPORTANT_AND_URGENT],
    ["!!!!", ETaskPriority.NEITHER],
  ])("maps the %s token to the right priority", async (token, priority) => {
    const { result } = await renderHook(() => useTaskForm([]));

    await act(() => result.current.setTitle(`${token} Pay bills`));

    expect(result.current.priority).toBe(priority);
    expect(result.current.task.title).toBe("Pay bills");
  });

  it("ignores an unknown list slug", async () => {
    const { result } = await renderHook(() => useTaskForm([homeList]));

    await act(() => result.current.setTitle("Pay bills #nonexistent"));

    expect(result.current.listId).toBeNull();
    // The unmatched token stays in the title rather than silently vanishing.
    expect(result.current.task.title).toBe("Pay bills #nonexistent");
  });

  it("reverts to defaults when tokens are deleted from the title", async () => {
    const { result } = await renderHook(() => useTaskForm([homeList]));

    await act(() => result.current.setTitle("! Pay bills #home"));
    await act(() => result.current.setTitle("Pay bills"));

    expect(result.current.priority).toBe(ETaskPriority.UNPRIORITIZED);
    expect(result.current.listId).toBeNull();
  });

  it("keeps a manual priority over a typed token", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    await act(() => result.current.setTitle("! Pay bills"));
    await act(() => result.current.setPriority(ETaskPriority.IMPORTANT));
    await act(() => result.current.setTitle("!!! Pay bills"));

    expect(result.current.priority).toBe(ETaskPriority.IMPORTANT);
    expect(result.current.task.priority).toBe(ETaskPriority.IMPORTANT);
  });

  it("keeps a manually cleared list over a typed token", async () => {
    const { result } = await renderHook(() => useTaskForm([homeList]));

    await act(() => result.current.setTitle("Pay bills #home"));
    await act(() => result.current.setListId(null));

    expect(result.current.listId).toBeNull();
  });

  it("keeps a manual deadline over a typed due token", async () => {
    const { result } = await renderHook(() => useTaskForm([]));
    const manualDate = today().add({ days: 10 }).toString();

    await act(() => result.current.setTitle("Pay bills due:2"));
    await act(() => result.current.setDueOn(manualDate));

    expect(result.current.dueOn).toBe(manualDate);
    expect(result.current.task.dueOn).toBe(manualDate);
  });

  it("uses the schedule control's value in the payload", async () => {
    const { result } = await renderHook(() => useTaskForm([]));
    const nextWeek = today().add({ days: 7 }).toString();

    await act(() => result.current.setTitle("Plan sprint"));
    await act(() => result.current.setScheduledFor(nextWeek));

    expect(result.current.task.scheduledFor).toBe(nextWeek);
  });

  it("defaults to no alarm", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    expect(result.current.alarmTime).toBeNull();
    expect(result.current.task.alarmTime).toBeNull();
  });

  it("carries a set alarm time into the payload, and clears it back to null", async () => {
    const { result } = await renderHook(() => useTaskForm([]));

    await act(() => result.current.setAlarmTime("09:00"));
    expect(result.current.alarmTime).toBe("09:00");
    expect(result.current.task.alarmTime).toBe("09:00");

    await act(() => result.current.setAlarmTime(null));
    expect(result.current.task.alarmTime).toBeNull();
  });

  describe("subtasks", () => {
    it("starts with an empty checklist", async () => {
      const { result } = await renderHook(() => useTaskForm([]));

      expect(result.current.subtasks).toEqual([]);
      expect(result.current.task.subtasks).toEqual([]);
    });

    it("carries titled subtasks into the create payload, in order", async () => {
      const { result } = await renderHook(() => useTaskForm([]));

      await act(() =>
        result.current.setSubtasks([
          { id: "s1", title: "First", done: false },
          { id: "s2", title: "Second", done: false },
        ]),
      );

      // A task and its checklist are created in one insert.
      expect(result.current.task.subtasks?.map(({ title }) => title)).toEqual([
        "First",
        "Second",
      ]);
    });

    it("omits an untitled row from the payload without discarding it from the form", async () => {
      const { result } = await renderHook(() => useTaskForm([]));

      await act(() =>
        result.current.setSubtasks([
          { id: "s1", title: "Real", done: false },
          { id: "s2", title: "   ", done: false },
        ]),
      );

      // The row stays visible so it can be typed into, but a half-finished
      // edit is not a checklist item.
      expect(result.current.subtasks).toHaveLength(2);
      expect(result.current.task.subtasks?.map(({ title }) => title)).toEqual([
        "Real",
      ]);
    });
  });

  describe("applyTemplate", () => {
    const template = {
      id: "template-1",
      alarmTime: "07:30",
      createdAt: "2026-01-01T00:00:00Z",
      goalId: null,
      listId: "list-home",
      priority: ETaskPriority.IMPORTANT,
      schedule: null,
      subtasks: [
        { id: "s1", title: "Passport" },
        { id: "s2", title: "Charger" },
      ],
      title: "Trip packing",
      userId: "user-1",
    };

    it("fills the form from the template", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() => result.current.applyTemplate(template));

      expect(result.current.title).toBe("Trip packing");
      expect(result.current.priority).toBe(ETaskPriority.IMPORTANT);
      expect(result.current.listId).toBe("list-home");
    });

    // templateId just records provenance here — the picker only offers
    // scheduleless rows, so nothing recurs from the link.
    it("stamps the template's id onto the form and the payload", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() => result.current.applyTemplate(template));

      expect(result.current.templateId).toBe("template-1");
      expect(result.current.task.templateId).toBe("template-1");
    });

    // Seeded values survive an edit, so provenance must too — clearing it
    // would misattribute a template-sourced task.
    it("keeps the id after the user edits a seeded field", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() => result.current.applyTemplate(template));
      await act(() => result.current.setTitle("Trip packing (Berlin)"));

      expect(result.current.task.templateId).toBe("template-1");
    });

    // A copied alarm can't promise AlarmKit authorization or a day to fire on,
    // so it would silently never ring — "Add alarm" is what asks for permission.
    it("does not carry the template's alarm across", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() => result.current.applyTemplate(template));

      expect(result.current.alarmTime).toBeNull();
      expect(result.current.task.alarmTime).toBeNull();
    });

    // A template's checklist is a blueprint with no status, so every item has
    // to start this task's own copy open.
    it("materializes the checklist blueprint as unchecked subtasks", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() => result.current.applyTemplate(template));

      expect(result.current.task.subtasks).toEqual([
        { id: expect.any(String), title: "Passport", done: false },
        { id: expect.any(String), title: "Charger", done: false },
      ]);
    });

    // Every other copy-onto-a-different-row path re-keys (see `withFreshIds`),
    // so two tasks stamped from one template never share subtask ids.
    it("mints fresh subtask ids rather than reusing the template's", async () => {
      const first = await renderHook(() => useTaskForm([homeList]));
      const second = await renderHook(() => useTaskForm([homeList]));

      await act(() => first.result.current.applyTemplate(template));
      await act(() => second.result.current.applyTemplate(template));

      const ids = (rows: { id: string }[] = []) => rows.map(({ id }) => id);
      const firstIds = ids(first.result.current.task.subtasks);
      const secondIds = ids(second.result.current.task.subtasks);

      expect(firstIds).not.toEqual(["s1", "s2"]);
      expect(firstIds).not.toEqual(secondIds);
    });

    // The template editor's title field does no shorthand parsing, so a `due:5`
    // round-trips verbatim instead of moving the deadline when applied.
    it("ignores a due: token in the template's own title", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() => result.current.setDueOn("2026-07-20"));
      await act(() =>
        result.current.applyTemplate({ ...template, title: "Pay rent due:5" }),
      );

      expect(result.current.dueOn).toBe("2026-07-20");
    });

    // The template carries no dates, so the day the user was viewing has to
    // survive the moment they pick one.
    it("leaves the schedule and deadline alone", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], { defaultScheduledFor: "2026-07-08" }),
      );

      await act(() => result.current.setDueOn("2026-07-20"));
      await act(() => result.current.applyTemplate(template));

      expect(result.current.scheduledFor).toBe("2026-07-08");
      expect(result.current.dueOn).toBe("2026-07-20");
    });

    // The title arrives from the template, and it may well contain a `!` or a
    // `#list` that was only ever meant as text.
    it("keeps the template's own priority and list over its title's shorthand", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() =>
        result.current.applyTemplate({
          ...template,
          title: "!!!! Pack #home",
          priority: ETaskPriority.NEITHER,
          listId: null,
        }),
      );

      expect(result.current.priority).toBe(ETaskPriority.NEITHER);
      expect(result.current.listId).toBeNull();
    });
  });

  describe("link", () => {
    it("starts empty and saves as no link at all, not an empty one", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      expect(result.current.url).toBe("");
      expect(result.current.task.url).toBeNull();
    });

    it("seeds create mode from a shared link", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], { defaultUrl: "https://example.com/article" }),
      );

      expect(result.current.url).toBe("https://example.com/article");
      expect(result.current.task.url).toBe("https://example.com/article");
    });

    // Typing is left verbatim; the rule runs on the way into the payload, so a
    // half-typed host is never rewritten mid-keystroke.
    it("normalizes on save without touching what is being typed", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() => result.current.setUrl("  dexterplanner.com "));

      expect(result.current.url).toBe("  dexterplanner.com ");
      expect(result.current.task.url).toBe("https://dexterplanner.com");
    });

    it("clears a saved link back to null", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], {
          task: makeTask({ url: "https://example.com" }),
        }),
      );

      await act(() => result.current.setUrl(""));

      expect(result.current.task.url).toBeNull();
    });

    // A link is not a task: it says nothing about whether there is one to save.
    it("does not make an untitled task saveable", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], { defaultUrl: "https://example.com" }),
      );

      expect(result.current.canSave).toBe(false);
    });

    // Editing is never the target of a share, so the two can't both be live.
    it("prefers the saved task's link over a shared one", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], {
          task: makeTask({ url: "https://saved.example.com" }),
          defaultUrl: "https://shared.example.com",
        }),
      );

      expect(result.current.url).toBe("https://saved.example.com");
    });
  });

  describe("applyParsed", () => {
    it("keeps every value the speaker left unsaid", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], {
          defaultScheduledFor: "2026-07-08",
          defaultUrl: "https://example.com",
        }),
      );

      await act(() =>
        result.current.applyParsed({ title: "Pack", subtasks: [] }),
      );

      expect(result.current.task).toEqual({
        title: "Pack",
        priority: ETaskPriority.UNPRIORITIZED,
        listId: null,
        scheduledFor: "2026-07-08",
        dueOn: null,
        alarmTime: null,
        url: "https://example.com",
        templateId: null,
        subtasks: [],
      });
    });

    it("does not re-parse shorthand that happens to be in a spoken title", async () => {
      const { result } = await renderHook(() => useTaskForm([homeList]));

      await act(() =>
        result.current.applyParsed({ title: "Fix issue #home", subtasks: [] }),
      );

      expect(result.current.task.listId).toBeNull();
    });

    it("appends spoken subtasks after the ones already typed", async () => {
      const { result } = await renderHook(() => useTaskForm([]));

      await act(() =>
        result.current.setSubtasks([
          { id: "typed", title: "Typed", done: false },
          { id: "blank", title: "", done: false },
        ]),
      );
      await act(() =>
        result.current.applyParsed({ title: "Trip", subtasks: ["Passport"] }),
      );

      expect(result.current.task.subtasks?.map((row) => row.title)).toEqual([
        "Typed",
        "Passport",
      ]);
    });

    it("pulls an unscheduled task onto today for a spoken alarm", async () => {
      const { result } = await renderHook(() => useTaskForm([]));

      await act(() => result.current.setScheduledFor(null));
      await act(() =>
        result.current.applyParsed({
          title: "Call",
          alarmTime: "23:59",
          subtasks: [],
        }),
      );

      // 23:59 can itself be past if the suite runs in the last minute of a day.
      if (result.current.alarmTime === null) return;
      expect(result.current.task.scheduledFor).toBe(today().toString());
      expect(result.current.task.alarmTime).toBe("23:59");
    });

    it("drops a spoken alarm that has already passed today", async () => {
      const { result } = await renderHook(() => useTaskForm([]));

      await act(() =>
        result.current.applyParsed({
          title: "Call",
          alarmTime: "00:00",
          subtasks: [],
        }),
      );

      expect(result.current.task.alarmTime).toBeNull();
    });
  });

  describe("edit mode", () => {
    it("seeds every field from the task rather than from create defaults", async () => {
      const task = makeTask({
        alarmTime: "07:15",
        dueOn: "2026-08-01",
        listId: "list-home",
        priority: ETaskPriority.IMPORTANT,
        scheduledFor: "2026-07-20",
        subtasks: [{ id: "s1", title: "Passport", done: true }],
        templateId: "template-1",
        title: "Pack for Berlin",
        url: "https://example.com/packing",
      });

      const { result } = await renderHook(() =>
        useTaskForm([homeList], { task }),
      );

      expect(result.current.title).toBe("Pack for Berlin");
      expect(result.current.priority).toBe(ETaskPriority.IMPORTANT);
      expect(result.current.listId).toBe("list-home");
      expect(result.current.scheduledFor).toBe("2026-07-20");
      expect(result.current.dueOn).toBe("2026-08-01");
      expect(result.current.alarmTime).toBe("07:15");
      expect(result.current.url).toBe("https://example.com/packing");
      expect(result.current.subtasks).toEqual(task.subtasks);
      expect(result.current.canSave).toBe(true);
    });

    // defaultScheduledFor describes where a *new* task lands; applying it here
    // would silently reschedule a task the user only opened to rename.
    it("keeps an unscheduled task unscheduled, ignoring the create default", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], {
          task: makeTask({ scheduledFor: null }),
          defaultScheduledFor: "2026-07-08",
        }),
      );

      expect(result.current.scheduledFor).toBeNull();
      expect(result.current.task.scheduledFor).toBeNull();
    });

    // The whole point of gating the parser: a saved title is text, not input.
    it("leaves shorthand characters in a saved title alone", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], {
          task: makeTask({ title: "Ship it!! #home due:3" }),
        }),
      );

      expect(result.current.title).toBe("Ship it!! #home due:3");
      expect(result.current.task.title).toBe("Ship it!! #home due:3");
      // Read off the task's own columns, never re-derived from those tokens.
      expect(result.current.priority).toBe(ETaskPriority.NEITHER);
      expect(result.current.listId).toBeNull();
      expect(result.current.dueOn).toBeNull();
    });

    // Typing tokens while editing is just typing — the row's own columns keep
    // their values, and the characters survive into the payload.
    it("does not parse tokens typed into the title while editing", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], { task: makeTask() }),
      );

      await act(() =>
        result.current.setTitle("!!! Rewrite the deck #home due:2"),
      );

      expect(result.current.task.title).toBe(
        "!!! Rewrite the deck #home due:2",
      );
      expect(result.current.priority).toBe(ETaskPriority.NEITHER);
      expect(result.current.listId).toBeNull();
      expect(result.current.dueOn).toBeNull();
    });

    it("still trims the title and refuses to save an emptied one", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], { task: makeTask() }),
      );

      await act(() => result.current.setTitle("  Renamed  "));
      expect(result.current.task.title).toBe("Renamed");

      await act(() => result.current.setTitle("   "));
      expect(result.current.canSave).toBe(false);
    });

    // The payload is spread into `updateTask`, so a field the form doesn't own
    // must stay out of it entirely rather than go along as a stale value.
    it("omits goalId and status from the payload so an update can't clobber them", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], {
          task: makeTask({ goalId: "goal-1", status: ETaskStatus.IN_PROGRESS }),
        }),
      );

      expect(result.current.task).not.toHaveProperty("goalId");
      expect(result.current.task).not.toHaveProperty("status");
    });

    // Provenance is the task's, not the form's — writing the payload back has
    // to leave `template_id` pointing where it already pointed.
    it("carries the task's template link through unchanged", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], {
          task: makeTask({ templateId: "template-1" }),
        }),
      );

      await act(() => result.current.setTitle("Renamed"));

      expect(result.current.task.templateId).toBe("template-1");
    });

    it("carries manual edits into the payload", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], { task: makeTask() }),
      );

      await act(() => result.current.setPriority(ETaskPriority.URGENT));
      await act(() => result.current.setListId("list-home"));
      await act(() => result.current.setDueOn("2026-09-09"));
      await act(() => result.current.setScheduledFor(null));

      expect(result.current.task).toMatchObject({
        priority: ETaskPriority.URGENT,
        listId: "list-home",
        dueOn: "2026-09-09",
        scheduledFor: null,
      });
    });

    // `undefined` means "follow the tokens" in create mode, so a null that
    // collapsed back to the task's own value would make the list unclearable.
    it("lets a seeded list and deadline be cleared back to null", async () => {
      const { result } = await renderHook(() =>
        useTaskForm([homeList], {
          task: makeTask({ listId: "list-home", dueOn: "2026-08-01" }),
        }),
      );

      await act(() => result.current.setListId(null));
      await act(() => result.current.setDueOn(null));

      expect(result.current.task.listId).toBeNull();
      expect(result.current.task.dueOn).toBeNull();
    });
  });
});
