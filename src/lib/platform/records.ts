/**
 * Module records: one per learner, curriculum version and module. A record holds the
 * learner's private draft, their self-check ticks, when they marked reading-only lessons as
 * read, and the one submission. Behind an interface, like the other stores.
 *
 * Drafts are private to their author. Everything an admin may see leaves through
 * `listShared`, which never returns a draft.
 */
import { randomBytes } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { FileRefSchema } from "./files";
import { dataDir, jsonFile, SAFE_ID } from "./json-file";

const FieldId = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
const LessonId = z.string().regex(/^\d+\.\d+$/);
export const CURRICULUM_ID = /^[a-z][a-z0-9]{0,15}$/;
export const MAX_ANSWER = 20000;
export const MAX_SCREENSHOTS = 6;

export const RecordDraftSchema = z.object({
  /** What the learner has entered so far, by field. */
  answers: z.record(FieldId, z.string().max(MAX_ANSWER)),
  /** When each field was last edited on the learner's device, so a late save cannot undo a newer one. */
  revs: z.record(FieldId, z.number().int().min(0)),
  /** Optional screenshots supporting the record. */
  files: z.array(FileRefSchema).max(MAX_SCREENSHOTS),
  savedAt: z.iso.datetime(),
});
export type RecordDraft = z.infer<typeof RecordDraftSchema>;

export const SubmittedAnswerSchema = z.object({
  fieldId: FieldId,
  lessonId: LessonId,
  /** The question exactly as the learner saw it when they submitted. */
  question: z.string().min(1),
  answer: z.string().max(MAX_ANSWER),
});
export type SubmittedAnswer = z.infer<typeof SubmittedAnswerSchema>;

export const RecordSubmissionSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{16}$/),
  submittedAt: z.iso.datetime(),
  /** The module and record titles as the learner saw them. */
  moduleTitle: z.string().min(1),
  recordTitle: z.string().min(1),
  answers: z.array(SubmittedAnswerSchema).min(1),
  files: z.array(FileRefSchema).max(MAX_SCREENSHOTS),
});
export type RecordSubmission = z.infer<typeof RecordSubmissionSchema>;

export const ModuleRecordSchema = z.object({
  curriculum: z.string().regex(CURRICULUM_ID),
  module: z.number().int().min(1),
  draft: RecordDraftSchema.nullable(),
  /** Ticked self-check items, as "2.1:c1". */
  checks: z.array(z.string().regex(/^\d+\.\d+:c\d+$/)).max(400),
  /** When each reading-only lesson was marked as read. */
  read: z.record(LessonId, z.iso.datetime()),
  /** Set once, by a successful "Submit answers". Never replaced. */
  submission: RecordSubmissionSchema.nullable(),
  updatedAt: z.iso.datetime(),
});
export type ModuleRecord = z.infer<typeof ModuleRecordSchema>;

/** What an admin may see of a learner's record: progress and the submission, never the draft. */
export type SharedRecord = Pick<ModuleRecord, "curriculum" | "module" | "read" | "submission" | "updatedAt">;

export const emptyRecord = (curriculum: string, module: number, at: string): ModuleRecord => ({ curriculum, module, draft: null, checks: [], read: {}, submission: null, updatedAt: at });
export const newSubmissionId = () => randomBytes(8).toString("hex");

/** Removes everything private to the learner. The only way a record reaches an admin. */
export function toShared(r: ModuleRecord): SharedRecord {
  return { curriculum: r.curriculum, module: r.module, read: r.read, submission: r.submission, updatedAt: r.updatedAt };
}

export type RecordChange<R> = { next: ModuleRecord | null; result: R };

export interface RecordStore {
  /** The signed-in learner's own records, drafts included. */
  list(internId: string, curriculum: string): Promise<ModuleRecord[]>;
  /**
   * Applies a change to one record, one change at a time per learner, and resolves once it
   * is stored. `next: null` stores nothing. A change can never replace a submission.
   */
  update<R>(internId: string, curriculum: string, module: number, change: (current: ModuleRecord | undefined) => RecordChange<R>): Promise<R>;
  /** For admin views: one learner's records without their drafts. */
  listShared(internId: string, curriculum: string): Promise<SharedRecord[]>;
  /** For admin views: every learner with a record in this curriculum, with their latest activity. */
  activity(curriculum: string): Promise<Map<string, string>>;
}

/** The rule every adapter enforces before storing: a submission, once made, stays as it is. */
export function checkedNext(current: ModuleRecord | undefined, next: ModuleRecord, curriculum: string, module: number): ModuleRecord {
  const valid = ModuleRecordSchema.parse(next);
  if (valid.curriculum !== curriculum || valid.module !== module) throw new Error("A record change cannot move a record to another module");
  if (current?.submission && JSON.stringify(valid.submission) !== JSON.stringify(current.submission)) throw new Error("A submitted record cannot be changed");
  return valid;
}

const RecordsFile = z.array(ModuleRecordSchema);
const sortRecords = (a: ModuleRecord, b: ModuleRecord) => a.curriculum.localeCompare(b.curriculum) || a.module - b.module;

export class LocalJsonRecordStore implements RecordStore {
  constructor(private readonly dir = join(dataDir(), "records")) {}

  private file(internId: string) {
    if (!SAFE_ID.test(internId)) throw new Error("Invalid intern ID");
    return jsonFile(join(this.dir, `${internId}.json`), RecordsFile, () => []);
  }

  async list(internId: string, curriculum: string): Promise<ModuleRecord[]> {
    return (await this.file(internId).read()).filter((r) => r.curriculum === curriculum);
  }

  update<R>(internId: string, curriculum: string, module: number, change: (current: ModuleRecord | undefined) => RecordChange<R>): Promise<R> {
    return this.file(internId).update((records) => {
      const current = records.find((r) => r.curriculum === curriculum && r.module === module);
      const { next, result } = change(current);
      if (!next) return { next: records, result };
      const valid = checkedNext(current, next, curriculum, module);
      return { next: [...records.filter((r) => r !== current), valid].sort(sortRecords), result };
    });
  }

  async listShared(internId: string, curriculum: string): Promise<SharedRecord[]> {
    return (await this.list(internId, curriculum)).map(toShared);
  }

  async activity(curriculum: string): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    let names: string[];
    try {
      names = await readdir(this.dir);
    } catch {
      return out;
    }
    for (const name of names) {
      if (!name.endsWith(".json")) continue;
      const internId = name.slice(0, -5);
      if (!SAFE_ID.test(internId)) continue;
      const latest = (await this.list(internId, curriculum)).map((r) => r.updatedAt).sort().pop();
      if (latest) out.set(internId, latest);
    }
    return out;
  }
}
