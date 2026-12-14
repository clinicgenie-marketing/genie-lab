/** The signed-in learner's course: the content model joined with their own records. Server-side only. */
import { cache } from "react";
import { auth, type Intern } from "../platform/auth";
import type { ModuleRecord } from "../platform/records";
import { recordStore } from "../platform/stores";
import { course } from "./curriculum";
import { V2 } from "./model";
import { buildCourseView, nextStep, type CourseView, type NextStep } from "./rules";

export type MyCourse = { intern: Intern | null; records: ModuleRecord[]; view: CourseView; next: NextStep };

/** Read once per request. Only ever the signed-in learner's own records. */
export const getMyCourse = cache(async (): Promise<MyCourse> => {
  const intern = await auth.getCurrentIntern();
  const records = intern ? await recordStore.list(intern.id, V2) : [];
  const view = buildCourseView(course, records);
  return { intern, records, view, next: nextStep(course, view, records) };
});
