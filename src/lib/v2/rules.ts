/**
 * How Version 2 progress works. Pure functions over the content model and a learner's
 * records, unit-tested.
 *
 * - Module 1 is open from the start. Each later module opens when the one before it has
 *   been submitted. Nothing waits for an admin.
 * - A module is complete when its answers have been submitted. That is recorded once: a
 *   repeated submission, or a draft save that arrives late, changes nothing.
 * - A reading-only lesson is complete when it is marked as read. A practical lesson is
 *   complete when its module's answers are submitted.
 */
import type { FileRef } from "../platform/files";
import { emptyRecord, MAX_SCREENSHOTS, type ModuleRecord, type RecordChange, type RecordSubmission, type SharedRecord } from "../platform/records";
import type { V2Field, V2LessonSummary, V2Model, V2Module } from "./model";

export type ModuleState = "locked" | "open" | "complete";
export type V2LessonStatus = "locked" | "not_started" | "in_progress" | "complete";

type AnyRecord = Pick<ModuleRecord, "module" | "read" | "submission"> & Partial<Pick<ModuleRecord, "draft" | "checks">>;

export type LessonView = V2LessonSummary & { status: V2LessonStatus };

export type ModuleView = {
  n: number;
  title: string;
  outcome: string;
  recordTitle: string;
  checkpoint: string;
  state: ModuleState;
  lessons: LessonView[];
  completeCount: number;
  submittedAt: string | null;
  /** True when the learner has saved anything for this module. */
  started: boolean;
};

export type CourseView = {
  modules: ModuleView[];
  moduleCount: number;
  modulesComplete: number;
  lessonCount: number;
  lessonsComplete: number;
  /** True once every module's answers are submitted. */
  complete: boolean;
  /** The first module that is not complete, or null when the course is complete. */
  current: number | null;
};

const filled = (v: string | undefined) => Boolean(v && v.trim());

/** True when the learner has entered every required field that belongs to this lesson. */
export function lessonDrafted(module: Pick<V2Module, "fields">, lessonId: string, record: AnyRecord | undefined): boolean {
  const fields = module.fields.filter((f) => f.lesson === lessonId && f.required);
  return fields.length > 0 && fields.every((f) => filled(record?.draft?.answers[f.id]));
}

function lessonStatus(module: V2Module, lesson: V2LessonSummary, state: ModuleState, record: AnyRecord | undefined): V2LessonStatus {
  if (state === "locked") return "locked";
  if (record?.submission) return "complete";
  if (lesson.kind === "reading") return record?.read[lesson.id] ? "complete" : "not_started";
  const touched = module.fields.some((f) => f.lesson === lesson.id && filled(record?.draft?.answers[f.id])) || Boolean(record?.checks?.some((c) => c.startsWith(`${lesson.id}:`)));
  return touched ? "in_progress" : "not_started";
}

/** The course as one learner sees it. Works from full records or from the shared (admin) view. */
export function buildCourseView(model: Pick<V2Model, "modules">, records: readonly AnyRecord[]): CourseView {
  const byModule = new Map(records.map((r) => [r.module, r]));
  let previousComplete = true;
  const modules = model.modules.map((m): ModuleView => {
    const record = byModule.get(m.n);
    const state: ModuleState = record?.submission ? "complete" : previousComplete ? "open" : "locked";
    previousComplete = state === "complete";
    const lessons = m.lessons.map((l) => ({ ...l, status: lessonStatus(m, l, state, record) }));
    return {
      n: m.n,
      title: m.title,
      outcome: m.outcome,
      recordTitle: m.recordTitle,
      checkpoint: m.checkpoint,
      state,
      lessons,
      completeCount: lessons.filter((l) => l.status === "complete").length,
      submittedAt: record?.submission?.submittedAt ?? null,
      started: Boolean(record && (record.submission || record.draft || record.checks?.length || Object.keys(record.read).length)),
    };
  });
  const modulesComplete = modules.filter((m) => m.state === "complete").length;
  return {
    modules,
    moduleCount: modules.length,
    modulesComplete,
    lessonCount: modules.reduce((n, m) => n + m.lessons.length, 0),
    lessonsComplete: modules.reduce((n, m) => n + m.completeCount, 0),
    complete: modules.length > 0 && modulesComplete === modules.length,
    current: modules.find((m) => m.state !== "complete")?.n ?? null,
  };
}

export type NextStep =
  | { kind: "complete" }
  | { kind: "lesson"; module: ModuleView; lesson: LessonView; action: "start" | "continue"; reason: "read" | "record" | "submit" };

/**
 * Where "Continue learning" goes: in the current module, the first lesson still to read or
 * with a required entry still empty; when none is left, the checkpoint, to submit.
 */
export function nextStep(model: Pick<V2Model, "modules">, view: CourseView, records: readonly ModuleRecord[]): NextStep {
  const current = view.modules.find((m) => m.n === view.current);
  if (!current) return { kind: "complete" };
  const def = model.modules.find((m) => m.n === current.n)!;
  const record = records.find((r) => r.module === current.n);
  const action = view.modules.some((m) => m.started) ? "continue" : "start";
  for (const lesson of current.lessons) {
    // A lesson that is not published yet is still the next one: the learner waits there.
    if (lesson.kind === "reading") {
      if (!record?.read[lesson.id]) return { kind: "lesson", module: current, lesson, action, reason: "read" };
    } else if (!lessonDrafted(def, lesson.id, record)) return { kind: "lesson", module: current, lesson, action, reason: "record" };
  }
  const checkpoint = current.lessons.find((l) => l.id === current.checkpoint)!;
  return { kind: "lesson", module: current, lesson: checkpoint, action, reason: "submit" };
}

// ---------- Changes to one record ----------

export type DraftInput = {
  /** Only the fields that changed. */
  answers: Record<string, string>;
  /** When they were edited on the learner's device. */
  rev: number;
};

export type DraftResult = { state: "saved"; savedAt: string } | { state: "submitted"; submittedAt: string };

/**
 * Saves part of a draft. After submission it changes nothing and says so. A field is kept
 * only when this edit is not older than the one already stored for it.
 */
export function applyDraft(module: Pick<V2Module, "n" | "fields">, curriculum: string, current: ModuleRecord | undefined, input: DraftInput, now: string): RecordChange<DraftResult> {
  if (current?.submission) return { next: null, result: { state: "submitted", submittedAt: current.submission.submittedAt } };
  const base = current ?? emptyRecord(curriculum, module.n, now);
  const draft = base.draft ?? { answers: {}, revs: {}, files: [], savedAt: now };
  const answers = { ...draft.answers };
  const revs = { ...draft.revs };
  for (const f of module.fields) {
    const value = input.answers[f.id];
    if (typeof value !== "string") continue;
    if ((revs[f.id] ?? 0) > input.rev) continue;
    answers[f.id] = value;
    revs[f.id] = input.rev;
  }
  return { next: { ...base, draft: { ...draft, answers, revs, savedAt: now }, updatedAt: now }, result: { state: "saved", savedAt: now } };
}

export type SubmitProblem = { target: string; message: string };
export type SubmitResult =
  | { state: "submitted"; submission: RecordSubmission; first: boolean }
  | { state: "invalid"; problems: SubmitProblem[] };

/**
 * "Submit answers". Stores the answers and the completion together, each answer with the
 * question as it was worded. When the record is already submitted it returns that
 * submission unchanged, so a repeated click or retry counts once.
 */
export function applySubmit(
  module: Pick<V2Module, "n" | "title" | "recordTitle" | "fields" | "lessons">,
  curriculum: string,
  current: ModuleRecord | undefined,
  input: Record<string, string>,
  now: string,
  id: string,
): RecordChange<SubmitResult> {
  if (current?.submission) return { next: null, result: { state: "submitted", submission: current.submission, first: false } };
  const base = current ?? emptyRecord(curriculum, module.n, now);
  const draft = base.draft ?? { answers: {}, revs: {}, files: [], savedAt: now };
  // What is on screen when the learner submits is the latest version of every field.
  const answers = { ...draft.answers };
  for (const f of module.fields) if (typeof input[f.id] === "string") answers[f.id] = input[f.id]!;

  const problems: SubmitProblem[] = [];
  for (const l of module.lessons) {
    if (l.kind === "reading" && !base.read[l.id]) problems.push({ target: `lesson-${l.slug}`, message: `Lesson ${l.id} has not been marked as read.` });
  }
  for (const f of module.fields) {
    if (f.required && !filled(answers[f.id])) problems.push({ target: `field-${f.id}`, message: `"${f.label}" is empty.` });
  }
  if (problems.length) {
    // Keep what was entered, so nothing is lost while the learner fixes the gaps.
    return { next: { ...base, draft: { ...draft, answers, savedAt: now }, updatedAt: now }, result: { state: "invalid", problems } };
  }
  const submission: RecordSubmission = {
    id,
    submittedAt: now,
    moduleTitle: module.title,
    recordTitle: module.recordTitle,
    answers: module.fields.filter((f) => filled(answers[f.id])).map((f: V2Field) => ({ fieldId: f.id, lessonId: f.lesson, question: f.label, answer: answers[f.id]!.trim() })),
    files: draft.files,
  };
  return { next: { ...base, draft: null, submission, updatedAt: now }, result: { state: "submitted", submission, first: true } };
}

/** "Mark as read" for a reading-only lesson. Marking it again keeps the first time. */
export function applyRead(curriculum: string, module: number, current: ModuleRecord | undefined, lessonId: string, now: string): RecordChange<string> {
  const already = current?.read[lessonId];
  if (already) return { next: null, result: already };
  const base = current ?? emptyRecord(curriculum, module, now);
  return { next: { ...base, read: { ...base.read, [lessonId]: now }, updatedAt: now }, result: now };
}

/** Ticks or unticks one self-check item. After submission the ticks stay as they were. */
export function applyCheck(curriculum: string, module: number, current: ModuleRecord | undefined, key: string, checked: boolean, now: string): RecordChange<string[]> {
  if (current?.submission) return { next: null, result: current.checks };
  const base = current ?? emptyRecord(curriculum, module, now);
  const without = base.checks.filter((c) => c !== key);
  const checks = checked ? [...without, key] : without;
  return { next: { ...base, checks, updatedAt: now }, result: checks };
}

export type FilesResult = { state: "saved"; files: FileRef[] } | { state: "submitted" } | { state: "full" };

/** Adds or removes an optional screenshot on the draft. */
export function applyFile(curriculum: string, module: number, current: ModuleRecord | undefined, change: { add: FileRef } | { remove: string }, now: string): RecordChange<FilesResult> {
  if (current?.submission) return { next: null, result: { state: "submitted" } };
  const base = current ?? emptyRecord(curriculum, module, now);
  const draft = base.draft ?? { answers: {}, revs: {}, files: [], savedAt: now };
  let files: FileRef[];
  if ("add" in change) {
    if (draft.files.length >= MAX_SCREENSHOTS) return { next: null, result: { state: "full" } };
    files = [...draft.files, change.add];
  } else files = draft.files.filter((f) => f.id !== change.remove);
  return { next: { ...base, draft: { ...draft, files, savedAt: now }, updatedAt: now }, result: { state: "saved", files } };
}

// ---------- Carry-forward ----------

export type CarriedValue = { fieldId: string; question: string; answer: string };
export type CarriedGroup = { fromModule: number; moduleTitle: string; recordTitle: string; note: string; submittedAt: string | null; values: CarriedValue[] };

/** The submitted values from earlier modules that a lesson shows again. */
export function carriedInto(model: Pick<V2Model, "modules">, lessonId: string, records: readonly Pick<SharedRecord, "module" | "submission">[]): CarriedGroup[] {
  const module = model.modules.find((m) => m.lessons.some((l) => l.id === lessonId));
  if (!module) return [];
  return module.carry
    .filter((c) => c.lesson === lessonId)
    .map((c) => {
      const source = model.modules.find((m) => m.n === c.fromModule)!;
      const submission = records.find((r) => r.module === c.fromModule)?.submission ?? null;
      const values = c.fields.flatMap((id) => {
        const a = submission?.answers.find((x) => x.fieldId === id);
        return a ? [{ fieldId: id, question: a.question, answer: a.answer }] : [];
      });
      return { fromModule: source.n, moduleTitle: source.title, recordTitle: source.recordTitle, note: c.note, submittedAt: submission?.submittedAt ?? null, values };
    });
}
