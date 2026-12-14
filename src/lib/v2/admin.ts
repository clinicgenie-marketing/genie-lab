/**
 * What an admin may read about learners. Every function here checks for a signed-in admin
 * itself, whatever page or route calls it, and reads learners' records only through the
 * shared view, which never contains a draft.
 */
import { lessons as v1Lessons } from "../content/curriculum";
import { requireAdmin } from "../identity";
import { auth } from "../platform/auth";
import { directory, type Learner } from "../platform/directory";
import type { FileRef } from "../platform/files";
import type { SharedRecord } from "../platform/records";
import { fileStorage, progressStore, recordStore, workStore } from "../platform/stores";
import type { Submission } from "../platform/work";
import { course } from "./curriculum";
import { V2 } from "./model";
import { buildCourseView, type CourseView } from "./rules";

export type LearnerRow = { learner: Learner; view: CourseView; lastActivity: string | null };

const latest = (records: SharedRecord[]) => records.map((r) => r.updatedAt).sort().pop() ?? null;

/** Every learner with their progress and last activity. */
export async function learnerRows(): Promise<LearnerRow[]> {
  const admin = await requireAdmin();
  // An admin is never listed as a learner, even when they have opened lessons themselves.
  const learners = (await directory.learners()).filter((l) => l.id !== admin.id);
  return Promise.all(
    learners.map(async (learner) => {
      const shared = await recordStore.listShared(learner.id, V2);
      return { learner, view: buildCourseView(course, shared), lastActivity: latest(shared) };
    }),
  );
}

export type LegacyWork = { lessonsComplete: { id: string; title: string; completedAt: string | null }[]; submissions: (Submission & { title: string })[] };

export type LearnerDetail = LearnerRow & { shared: SharedRecord[]; legacy: LegacyWork };

/** One learner: progress, submitted records and their Version 1 history. Null when there is no such learner. */
export async function learnerDetail(id: string): Promise<LearnerDetail | null> {
  const admin = await requireAdmin();
  const learner = admin.id === id ? null : await directory.learner(id);
  if (!learner) return null;
  const [shared, progress, work] = await Promise.all([recordStore.listShared(learner.id, V2), progressStore.list(learner.id), workStore.get(learner.id)]);
  const title = (lessonId: string) => v1Lessons.find((l) => l.id === lessonId)?.title ?? "";
  const legacy: LegacyWork = {
    lessonsComplete: [...progress.values()].filter((p) => p.status === "complete").map((p) => ({ id: p.lessonId, title: title(p.lessonId), completedAt: p.completedAt })),
    // Version 1 submissions only. Version 1 drafts stay private, like every other draft.
    submissions: [...work.submissions].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)).map((s) => ({ ...s, title: title(s.lessonId) })),
  };
  return { learner, view: buildCourseView(course, shared), lastActivity: latest(shared), shared, legacy };
}

/**
 * A screenshot attached to a learner's submitted record. Returns nothing unless the caller
 * is an admin and the file is part of a submission, so draft uploads stay private.
 */
export async function submittedFile(learnerId: string, fileId: string): Promise<{ ref: FileRef; bytes: Uint8Array } | null> {
  const admin = await auth.getCurrentIntern();
  if (!admin || admin.role !== "admin") return null;
  const learner = await directory.learner(learnerId);
  if (!learner) return null;
  const shared = await recordStore.listShared(learner.id, V2);
  if (!shared.some((r) => r.submission?.files.some((f) => f.id === fileId))) return null;
  return fileStorage.read(learner.id, fileId);
}

export const learnerName = (l: Learner) => l.name ?? l.email ?? l.id;
