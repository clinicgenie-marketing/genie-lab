import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LocalJsonRecordStore, toShared, type ModuleRecord } from "@/lib/platform/records";
import type { V2Model, V2Module } from "@/lib/v2/model";
import { applyCheck, applyDraft, applyFile, applyRead, applySubmit, buildCourseView, carriedInto, nextStep } from "@/lib/v2/rules";

const lesson = (module: number, order: number, kind: "reading" | "practical") => ({ id: `${module}.${order}`, slug: `${module}-${order}`, module, order, title: `Lesson ${module}.${order}`, kind, available: true });

const m1: V2Module = {
  n: 1,
  title: "First module",
  outcome: "Outcome one",
  recordTitle: "First record",
  outcomeLabel: null,
  checkpoint: "1.2",
  fields: [
    { id: "what", lesson: "1.2", label: "What did you do?", help: null, kind: "long", required: true },
    { id: "extra", lesson: "1.2", label: "Anything else?", help: null, kind: "short", required: false },
  ],
  carry: [],
  lessons: [lesson(1, 1, "reading"), lesson(1, 2, "practical")],
};
const m2: V2Module = {
  n: 2,
  title: "Second module",
  outcome: "Outcome two",
  recordTitle: "Second record",
  outcomeLabel: null,
  checkpoint: "2.2",
  fields: [
    { id: "plan", lesson: "2.1", label: "Plan", help: null, kind: "long", required: true },
    { id: "choice", lesson: "2.2", label: "Choice", help: null, kind: "short", required: true },
  ],
  carry: [{ lesson: "2.1", fromModule: 1, fields: ["what"], note: "Start from this." }],
  lessons: [lesson(2, 1, "practical"), lesson(2, 2, "practical")],
};
const model: Pick<V2Model, "modules"> = { modules: [m1, m2] };

const T1 = "2026-12-01T09:00:00.000Z";
const T2 = "2026-12-01T09:05:00.000Z";
const T3 = "2026-12-01T09:10:00.000Z";

function submitted1(): ModuleRecord {
  const read = applyRead("v2", 1, undefined, "1.1", T1).next!;
  const r = applySubmit(m1, "v2", read, { what: "Changed the heading" }, T2, "0123456789abcdef");
  return r.next!;
}

describe("Version 2 module access", () => {
  it("opens Module 1 only, until its answers are submitted", () => {
    const view = buildCourseView(model, []);
    expect(view.modules.map((m) => m.state)).toEqual(["open", "locked"]);
    expect(view.modules[1]!.lessons.every((l) => l.status === "locked")).toBe(true);
    expect(view).toMatchObject({ current: 1, complete: false, lessonsComplete: 0, lessonCount: 4, modulesComplete: 0 });
  });

  it("opens the next module as soon as the one before it is submitted", () => {
    const view = buildCourseView(model, [submitted1()]);
    expect(view.modules.map((m) => m.state)).toEqual(["complete", "open"]);
    expect(view).toMatchObject({ current: 2, lessonsComplete: 2, modulesComplete: 1 });
  });

  it("is complete once every module is submitted", () => {
    const two = applySubmit(m2, "v2", undefined, { plan: "A plan", choice: "Hero" }, T3, "fedcba9876543210").next!;
    const view = buildCourseView(model, [submitted1(), two]);
    expect(view).toMatchObject({ complete: true, current: null, lessonsComplete: 4, modulesComplete: 2 });
    expect(nextStep(model, view, [submitted1(), two])).toEqual({ kind: "complete" });
  });
});

describe("Continue learning", () => {
  it("starts with the reading lesson, then the first lesson with an empty required entry, then the checkpoint", () => {
    let records: ModuleRecord[] = [];
    let step = nextStep(model, buildCourseView(model, records), records);
    expect(step).toMatchObject({ kind: "lesson", action: "start", reason: "read", lesson: { id: "1.1" } });

    records = [applyRead("v2", 1, undefined, "1.1", T1).next!];
    step = nextStep(model, buildCourseView(model, records), records);
    expect(step).toMatchObject({ kind: "lesson", action: "continue", reason: "record", lesson: { id: "1.2" } });

    records = [applyDraft(m1, "v2", records[0], { answers: { what: "Something" }, rev: 1 }, T2).next!];
    step = nextStep(model, buildCourseView(model, records), records);
    expect(step).toMatchObject({ kind: "lesson", reason: "submit", lesson: { id: "1.2" } });
    expect(buildCourseView(model, records).modules[0]!.lessons.map((l) => l.status)).toEqual(["complete", "in_progress"]);
  });
});

describe("drafts", () => {
  it("saves only the fields sent and leaves the others alone", () => {
    const a = applyDraft(m2, "v2", undefined, { answers: { plan: "First" }, rev: 10 }, T1).next!;
    const b = applyDraft(m2, "v2", a, { answers: { choice: "Hero" }, rev: 20 }, T2).next!;
    expect(b.draft!.answers).toEqual({ plan: "First", choice: "Hero" });
    expect(b.updatedAt).toBe(T2);
  });

  it("ignores fields the module does not have", () => {
    const a = applyDraft(m2, "v2", undefined, { answers: { plan: "First", nope: "x" }, rev: 10 }, T1).next!;
    expect(a.draft!.answers).toEqual({ plan: "First" });
  });

  it("does not let a save that arrives late undo a newer edit", () => {
    const newer = applyDraft(m2, "v2", undefined, { answers: { plan: "Newer" }, rev: 200 }, T1).next!;
    const late = applyDraft(m2, "v2", newer, { answers: { plan: "Older", choice: "Hero" }, rev: 100 }, T2).next!;
    expect(late.draft!.answers).toEqual({ plan: "Newer", choice: "Hero" });
  });

  it("changes nothing once the record is submitted", () => {
    const done = submitted1();
    const r = applyDraft(m1, "v2", done, { answers: { what: "A late autosave" }, rev: 9_999_999_999_999 }, T3);
    expect(r.next).toBeNull();
    expect(r.result).toEqual({ state: "submitted", submittedAt: T2 });
  });
});

describe("Submit answers", () => {
  it("refuses while a required entry is empty or a reading lesson is unread, and keeps what was entered", () => {
    const r = applySubmit(m1, "v2", undefined, { what: "   ", extra: "A note" }, T1, "0123456789abcdef");
    expect(r.result).toEqual({
      state: "invalid",
      problems: [
        { target: "lesson-1-1", message: "Lesson 1.1 has not been marked as read." },
        { target: "field-what", message: '"What did you do?" is empty.' },
      ],
    });
    expect(r.next!.submission).toBeNull();
    expect(r.next!.draft!.answers.extra).toBe("A note");
  });

  it("stores the answers and the completion together, each with the question as worded", () => {
    const done = submitted1();
    expect(done.draft).toBeNull();
    expect(done.submission).toMatchObject({
      submittedAt: T2,
      moduleTitle: "First module",
      recordTitle: "First record",
      answers: [{ fieldId: "what", lessonId: "1.2", question: "What did you do?", answer: "Changed the heading" }],
    });
  });

  it("counts a repeated submission once and keeps the first answers", () => {
    const done = submitted1();
    const again = applySubmit(m1, "v2", done, { what: "Something different" }, T3, "ffffffffffffffff");
    expect(again.next).toBeNull();
    expect(again.result).toMatchObject({ state: "submitted", first: false, submission: { id: "0123456789abcdef", submittedAt: T2 } });
  });

  it("uses what is on screen at submission over an older draft", () => {
    const draft = applyDraft(m2, "v2", undefined, { answers: { plan: "Draft plan", choice: "Old" }, rev: 5 }, T1).next!;
    const r = applySubmit(m2, "v2", draft, { choice: "Hero" }, T2, "0123456789abcdef");
    expect(r.next!.submission!.answers.map((a) => a.answer)).toEqual(["Draft plan", "Hero"]);
  });

  it("keeps the wording the learner saw when the question is reworded later", () => {
    const done = submitted1();
    const reworded: V2Module = { ...m1, fields: [{ ...m1.fields[0]!, label: "Describe your change." }, m1.fields[1]!] };
    const again = applySubmit(reworded, "v2", done, { what: "x" }, T3, "ffffffffffffffff");
    expect(again.result).toMatchObject({ state: "submitted", submission: { answers: [{ question: "What did you do?" }] } });
  });
});

describe("read, self-check and screenshots", () => {
  it("keeps the first time a lesson was marked as read", () => {
    const a = applyRead("v2", 1, undefined, "1.1", T1);
    const b = applyRead("v2", 1, a.next!, "1.1", T2);
    expect(b).toEqual({ next: null, result: T1 });
  });

  it("ticks and unticks self-check items, and freezes them after submission", () => {
    const a = applyCheck("v2", 2, undefined, "2.1:c1", true, T1);
    const b = applyCheck("v2", 2, a.next!, "2.1:c2", true, T1);
    expect(b.result).toEqual(["2.1:c1", "2.1:c2"]);
    expect(applyCheck("v2", 2, b.next!, "2.1:c1", false, T2).result).toEqual(["2.1:c2"]);
    expect(applyCheck("v2", 1, submitted1(), "1.2:c1", true, T3).next).toBeNull();
  });

  it("adds and removes optional screenshots on the draft only", () => {
    const file = { id: "a".repeat(32), name: "home.png", size: 10, type: "image/png" };
    const a = applyFile("v2", 2, undefined, { add: file }, T1);
    expect(a.result).toEqual({ state: "saved", files: [file] });
    expect(applyFile("v2", 2, a.next!, { remove: file.id }, T2).result).toEqual({ state: "saved", files: [] });
    expect(applyFile("v2", 1, submitted1(), { add: file }, T3)).toEqual({ next: null, result: { state: "submitted" } });
  });

  it("submits the screenshots with the answers", () => {
    const file = { id: "b".repeat(32), name: "plan.png", size: 10, type: "image/png" };
    const withFile = applyFile("v2", 2, undefined, { add: file }, T1).next!;
    const done = applySubmit(m2, "v2", withFile, { plan: "P", choice: "C" }, T2, "0123456789abcdef").next!;
    expect(done.submission!.files).toEqual([file]);
  });
});

describe("carry-forward", () => {
  it("shows the submitted value from the earlier module in the lesson that needs it", () => {
    const groups = carriedInto(model, "2.1", [submitted1()]);
    expect(groups).toEqual([{ fromModule: 1, moduleTitle: "First module", recordTitle: "First record", note: "Start from this.", submittedAt: T2, values: [{ fieldId: "what", question: "What did you do?", answer: "Changed the heading" }] }]);
    expect(carriedInto(model, "2.2", [submitted1()])).toEqual([]);
  });

  it("never carries a draft", () => {
    const draft = applyDraft(m1, "v2", undefined, { answers: { what: "Only a draft" }, rev: 1 }, T1).next!;
    expect(carriedInto(model, "2.1", [draft])[0]!.values).toEqual([]);
  });
});

describe("what an admin may see", () => {
  it("never includes a draft or the self-check ticks", () => {
    let r = applyDraft(m2, "v2", undefined, { answers: { plan: "Private draft text" }, rev: 1 }, T1).next!;
    r = applyCheck("v2", 2, r, "2.1:c1", true, T1).next!;
    const shared = toShared(r);
    expect(Object.keys(shared).sort()).toEqual(["curriculum", "module", "read", "submission", "updatedAt"]);
    expect(JSON.stringify(shared)).not.toContain("Private draft text");
  });

  it("shows the same progress from the shared view as the learner sees", () => {
    const records = [submitted1(), applyDraft(m2, "v2", undefined, { answers: { plan: "Draft" }, rev: 1 }, T3).next!];
    const mine = buildCourseView(model, records);
    const theirs = buildCourseView(model, records.map(toShared));
    expect(theirs.lessonsComplete).toBe(mine.lessonsComplete);
    expect(theirs.modules.map((m) => m.state)).toEqual(mine.modules.map((m) => m.state));
    // Draft activity is the learner's own business: the shared view shows the lesson as not started.
    expect(theirs.modules[1]!.lessons[0]!.status).toBe("not_started");
    expect(mine.modules[1]!.lessons[0]!.status).toBe("in_progress");
  });
});

describe("local record store", () => {
  const store = () => new LocalJsonRecordStore(mkdtempSync(join(tmpdir(), "genie-records-")));

  it("keeps each learner's records apart", async () => {
    const s = store();
    await s.update("ada", "v2", 1, (c) => applyDraft(m1, "v2", c, { answers: { what: "Ada's draft" }, rev: 1 }, T1));
    expect(await s.list("grace", "v2")).toEqual([]);
    expect((await s.list("ada", "v2"))[0]!.draft!.answers.what).toBe("Ada's draft");
    expect(JSON.stringify(await s.listShared("ada", "v2"))).not.toContain("Ada's draft");
  });

  it("stores one completion however many times Submit answers arrives", async () => {
    const s = store();
    await s.update("ada", "v2", 1, (c) => applyRead("v2", 1, c, "1.1", T1));
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => s.update("ada", "v2", 1, (c) => applySubmit(m1, "v2", c, { what: `Attempt ${i}` }, T2, `${i}`.repeat(16)))));
    expect(results.filter((r) => r.state === "submitted" && r.first)).toHaveLength(1);
    expect(new Set(results.map((r) => (r.state === "submitted" ? r.submission.id : "")))).toEqual(new Set(["0000000000000000"]));
    const records = await s.list("ada", "v2");
    expect(records).toHaveLength(1);
    expect(records[0]!.submission!.answers[0]!.answer).toBe("Attempt 0");
  });

  it("does not let a late draft save change a submitted record", async () => {
    const s = store();
    await s.update("ada", "v2", 2, (c) => applySubmit(m2, "v2", c, { plan: "Final plan", choice: "Hero" }, T1, "0123456789abcdef"));
    const late = await s.update("ada", "v2", 2, (c) => applyDraft(m2, "v2", c, { answers: { plan: "Stale" }, rev: 1 }, T2));
    expect(late.state).toBe("submitted");
    const [record] = await s.list("ada", "v2");
    expect(record!.draft).toBeNull();
    expect(record!.submission!.answers[0]!.answer).toBe("Final plan");
  });

  it("refuses any change that would replace a submission", async () => {
    const s = store();
    await s.update("ada", "v2", 2, (c) => applySubmit(m2, "v2", c, { plan: "Final plan", choice: "Hero" }, T1, "0123456789abcdef"));
    await expect(s.update("ada", "v2", 2, (c) => ({ next: { ...c!, submission: { ...c!.submission!, answers: [{ fieldId: "plan", lessonId: "2.1", question: "Plan", answer: "Rewritten" }] } }, result: null }))).rejects.toThrow("A submitted record cannot be changed");
    await expect(s.update("ada", "v2", 2, (c) => ({ next: { ...c!, submission: null }, result: null }))).rejects.toThrow("A submitted record cannot be changed");
  });

  it("keeps records of different curriculum versions apart, and reports last activity", async () => {
    const s = store();
    await s.update("ada", "v2", 1, (c) => applyRead("v2", 1, c, "1.1", T1));
    await s.update("ada", "v3", 1, (c) => applyRead("v3", 1, c, "1.1", T2));
    expect(await s.list("ada", "v2")).toHaveLength(1);
    expect(await s.activity("v2")).toEqual(new Map([["ada", T1]]));
  });
});
