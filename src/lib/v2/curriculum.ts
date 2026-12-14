/**
 * The Version 2 course the app renders, read from the model that scripts/build-content.ts
 * builds from content/v2 (src/generated/content-v2.json). Server-side only.
 */
import generated from "@/generated/content-v2.json";
import type { V2Lesson, V2LessonSummary, V2Model, V2Module } from "./model";

export const course = generated as unknown as V2Model;
export const modules: readonly V2Module[] = course.modules;
export const v2Lessons: readonly V2LessonSummary[] = course.modules.flatMap((m) => m.lessons);

/** Parses a module route segment strictly: "4" is valid, "04" and "four" are not. */
export function getModuleFromParam(param: string): V2Module | undefined {
  return /^[1-9]\d*$/.test(param) ? modules.find((m) => m.n === Number(param)) : undefined;
}

export function getModule(n: number): V2Module | undefined {
  return modules.find((m) => m.n === n);
}

/** Accepts only a well-formed slug such as "4-2"; anything else returns undefined. */
export function getV2LessonBySlug(slug: string): V2LessonSummary | undefined {
  return /^\d+-\d+$/.test(slug) ? v2Lessons.find((l) => l.slug === slug) : undefined;
}

export function getV2LessonSummary(id: string): V2LessonSummary | undefined {
  return v2Lessons.find((l) => l.id === id);
}

/** The full parsed lesson, or undefined when its file is missing ("Coming soon"). */
export function getV2Lesson(id: string): V2Lesson | undefined {
  return course.lessons[id];
}

export const lessonHref = (l: Pick<V2LessonSummary, "module" | "slug">) => `/modules/${l.module}/${l.slug}`;

/** The lessons before and after one, in course order. */
export function neighbours(id: string): { previous: V2LessonSummary | null; next: V2LessonSummary | null } {
  const i = v2Lessons.findIndex((l) => l.id === id);
  return { previous: i > 0 ? v2Lessons[i - 1]! : null, next: i >= 0 && i < v2Lessons.length - 1 ? v2Lessons[i + 1]! : null };
}
