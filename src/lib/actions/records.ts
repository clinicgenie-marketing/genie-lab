"use server";

/**
 * Version 2 saves. Every action identifies the learner from the session and reads and
 * writes only that learner's records: no action takes a learner ID from the browser.
 */
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/platform/auth";
import { FileRefusedError, type FileRef } from "@/lib/platform/files";
import { MAX_ANSWER, newSubmissionId } from "@/lib/platform/records";
import { fileStorage, recordStore } from "@/lib/platform/stores";
import { course, getModule, getV2Lesson, getV2LessonSummary, lessonHref } from "@/lib/v2/curriculum";
import { FIELD_ID } from "@/lib/v2/curriculum-schema";
import { V2, type V2Module } from "@/lib/v2/model";
import { applyCheck, applyDraft, applyFile, applyRead, applySubmit, buildCourseView, type SubmitProblem } from "@/lib/v2/rules";

type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });

const NOT_SIGNED_IN = "Your work can't be saved because you're not signed in.";
const SAVE_FAILED = "We couldn't save your changes. Check your connection, then try again.";

/** The signed-in learner and a module that is open to them, or the reason the save cannot go ahead. */
async function guard(moduleN: unknown): Promise<Fail | { ok: true; internId: string; module: V2Module }> {
  const module = typeof moduleN === "number" && Number.isInteger(moduleN) ? getModule(moduleN) : undefined;
  if (!module) return fail("This module does not exist.");
  const intern = await auth.getCurrentIntern();
  if (!intern) return fail(NOT_SIGNED_IN);
  let state;
  try {
    state = buildCourseView(course, await recordStore.list(intern.id, V2)).modules.find((m) => m.n === module.n)!.state;
  } catch {
    return fail(SAVE_FAILED);
  }
  if (state === "locked") return fail(`Module ${module.n} opens when you have submitted your answers for Module ${module.n - 1}.`);
  return { ok: true, internId: intern.id, module };
}

const Answers = z.record(z.string().regex(FIELD_ID), z.string().max(MAX_ANSWER));
const DraftInput = z.object({ answers: Answers, rev: z.number().int().min(0) });

export type DraftSaved = { ok: true; state: "saved"; savedAt: string } | { ok: true; state: "submitted"; submittedAt: string };

/**
 * Autosave. Stores the changed fields in the learner's private draft. Once the module is
 * submitted it stores nothing, so a save that arrives late cannot undo the submission.
 */
export async function saveRecordDraft(moduleN: number, input: { answers: Record<string, string>; rev: number }): Promise<DraftSaved | Fail> {
  const g = await guard(moduleN);
  if (!g.ok) return g;
  const parsed = DraftInput.safeParse(input);
  if (!parsed.success) return fail("Some of your entries could not be read. Reload the page, then try again.");
  const now = new Date();
  // A device clock that runs ahead must not stop later edits from being saved.
  const rev = Math.min(parsed.data.rev, now.getTime());
  try {
    const result = await recordStore.update(g.internId, V2, g.module.n, (current) => applyDraft(g.module, V2, current, { answers: parsed.data.answers, rev }, now.toISOString()));
    return { ok: true, ...result };
  } catch {
    return fail(SAVE_FAILED);
  }
}

export type SubmitDone = {
  ok: true;
  submittedAt: string;
  /** The module that opened as a result, or null after the last module. */
  nextModule: { n: number; title: string; href: string } | null;
  courseComplete: boolean;
};

/**
 * "Submit answers". Stores the answers and the module's completion in one write. Pressing
 * it again, or retrying after a lost reply, returns the same submission and counts once.
 */
export async function submitRecord(moduleN: number, answers: Record<string, string>): Promise<SubmitDone | (Fail & { problems?: SubmitProblem[] })> {
  const g = await guard(moduleN);
  if (!g.ok) return g;
  const parsed = Answers.safeParse(answers);
  if (!parsed.success) return fail("Some of your entries could not be read. Reload the page, then try again.");
  try {
    const result = await recordStore.update(g.internId, V2, g.module.n, (current) => applySubmit(g.module, V2, current, parsed.data, new Date().toISOString(), newSubmissionId()));
    if (result.state === "invalid") return { ok: false, error: "Some entries need attention before you can submit.", problems: result.problems };
    revalidatePath("/", "layout");
    const following = getModule(g.module.n + 1);
    const first = following?.lessons[0];
    return {
      ok: true,
      submittedAt: result.submission.submittedAt,
      nextModule: following && first ? { n: following.n, title: following.title, href: lessonHref(first) } : null,
      courseComplete: !following,
    };
  } catch {
    return fail("We couldn't submit your answers. They are still here. Check your connection, then try again.");
  }
}

/** "Mark as read" on a reading-only lesson. */
export async function markLessonRead(lessonId: string): Promise<{ ok: true; readAt: string } | Fail> {
  const lesson = typeof lessonId === "string" ? getV2LessonSummary(lessonId) : undefined;
  if (!lesson || !getV2Lesson(lesson.id)) return fail("This lesson does not exist.");
  if (lesson.kind !== "reading") return fail("This lesson is completed by submitting the module's answers.");
  const g = await guard(lesson.module);
  if (!g.ok) return g;
  try {
    const readAt = await recordStore.update(g.internId, V2, g.module.n, (current) => applyRead(V2, g.module.n, current, lesson.id, new Date().toISOString()));
    revalidatePath("/", "layout");
    return { ok: true, readAt };
  } catch {
    return fail(SAVE_FAILED);
  }
}

/** Ticks or unticks one self-check item. The ticks are the learner's own and stay private. */
export async function saveSelfCheck(lessonId: string, itemId: string, checked: boolean): Promise<{ ok: true; checks: string[] } | Fail> {
  const lesson = typeof lessonId === "string" ? getV2Lesson(lessonId) : undefined;
  if (!lesson || typeof checked !== "boolean" || !lesson.selfCheck.items.some((i) => i.id === itemId)) return fail("This self-check item does not exist.");
  const g = await guard(lesson.module);
  if (!g.ok) return g;
  try {
    const checks = await recordStore.update(g.internId, V2, g.module.n, (current) => applyCheck(V2, g.module.n, current, `${lesson.id}:${itemId}`, checked, new Date().toISOString()));
    return { ok: true, checks };
  } catch {
    return fail(SAVE_FAILED);
  }
}

// ---------- Optional screenshots ----------

export type FilesSaved = { ok: true; files: FileRef[] };

export async function addScreenshot(moduleN: number, form: FormData): Promise<FilesSaved | Fail> {
  const g = await guard(moduleN);
  if (!g.ok) return g;
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Choose an image to upload.");
  if (!/\.(png|jpe?g|webp|gif)$/i.test(file.name)) return fail(`${file.name} is not an image you can upload. Use PNG, JPG, WebP or GIF.`);
  try {
    const ref = await fileStorage.save(g.internId, file.name, new Uint8Array(await file.arrayBuffer()));
    const result = await recordStore.update(g.internId, V2, g.module.n, (current) => applyFile(V2, g.module.n, current, { add: ref }, new Date().toISOString()));
    if (result.state === "submitted") return fail("These answers are already submitted, so screenshots can no longer be added.");
    if (result.state === "full") return fail("This record already has the most screenshots it can hold. Remove one to add another.");
    return { ok: true, files: result.files };
  } catch (e) {
    if (e instanceof FileRefusedError) return fail(e.message);
    return fail(`We couldn't upload ${file.name}. Try again.`);
  }
}

export async function removeScreenshot(moduleN: number, fileId: string): Promise<FilesSaved | Fail> {
  const g = await guard(moduleN);
  if (!g.ok) return g;
  if (typeof fileId !== "string" || !/^[0-9a-f]{32}$/.test(fileId)) return fail("This screenshot does not exist.");
  try {
    const result = await recordStore.update(g.internId, V2, g.module.n, (current) => applyFile(V2, g.module.n, current, { remove: fileId }, new Date().toISOString()));
    if (result.state !== "saved") return fail("These answers are already submitted, so screenshots can no longer be removed.");
    return { ok: true, files: result.files };
  } catch {
    return fail(SAVE_FAILED);
  }
}
