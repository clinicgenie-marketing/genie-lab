/** What the Help drawer shows about the intern's position and how to reach the supervisor. */
import { getLesson } from "./content/curriculum";
import { getIdentity } from "./identity";
import { nextUp } from "./home";
import { type LessonProgress } from "./platform/progress";
import { getProgrammeView } from "./programme";
import { loadSupport } from "./toolkit-config";
import { progressStore } from "./platform/stores";
import { course as v2Course, lessonHref } from "./v2/curriculum";
import { getMyCourse } from "./v2/course";

export type HelpData = {
  /** The learner's position in the Version 2 course. */
  course: {
    current: { n: number; total: number; title: string } | null;
    complete: boolean;
    next: { id: string; title: string; href: string } | null;
    setup: { id: string; title: string; href: string } | null;
    /** Lesson titles by slug, so Help can name the lesson on screen. */
    lessons: Record<string, { id: string; title: string; module: number }>;
  };
  /** The fields below describe the Version 1 archive. */
  today: { n: number; total: number; title: string } | null;
  next: { id: string; slug: string; title: string; section: number | null; sectionTitle: string | null } | null;
  /** "not_open" before the first day opens; "all_done" when every open lesson is complete. */
  nextState: "lesson" | "not_open" | "all_done";
  support: { howToReach: string; channel: string | null } | null;
  setupProblems: { href: string; title: string } | null;
};

export async function getHelpData(): Promise<HelpData> {
  const [view, { intern }, mine] = await Promise.all([getProgrammeView(), getIdentity(), getMyCourse()]);
  const currentModule = mine.view.modules.find((m) => m.n === mine.view.current);
  const setupLesson = v2Course.modules[0]?.lessons[1];
  const progress = intern ? await progressStore.list(intern.id) : new Map<string, LessonProgress>();
  const up = nextUp(view, progress);
  const day = view.currentDay ? view.days.find((d) => d.n === view.currentDay)! : null;
  const l12 = getLesson("1.2");
  const setup = l12?.sections.find((s) => /setup problems/i.test(s.title));
  let next: HelpData["next"] = null;
  if (up.kind === "lesson") {
    const full = getLesson(up.lesson.id);
    next = { id: up.lesson.id, slug: up.lesson.slug, title: up.lesson.title, section: up.section, sectionTitle: full?.sections.find((s) => s.number === up.section)?.title ?? null };
  }
  return {
    course: {
      current: currentModule ? { n: currentModule.n, total: mine.view.moduleCount, title: currentModule.title } : null,
      complete: mine.view.complete,
      next: mine.next.kind === "lesson" ? { id: mine.next.lesson.id, title: mine.next.lesson.title, href: lessonHref(mine.next.lesson) } : null,
      setup: setupLesson ? { id: setupLesson.id, title: setupLesson.title, href: lessonHref(setupLesson) } : null,
      lessons: Object.fromEntries(v2Course.modules.flatMap((m) => m.lessons.map((l) => [l.slug, { id: l.id, title: l.title, module: l.module }]))),
    },
    today: day ? { n: day.n, total: view.days.length, title: day.title } : null,
    next,
    nextState: up.kind,
    support: await loadSupport(),
    setupProblems: setup ? { href: `/lesson/1-2#section-${setup.number}`, title: setup.title } : null,
  };
}
