import Link from "next/link";
import { lessonHref } from "@/lib/v2/curriculum";
import type { LessonView } from "@/lib/v2/rules";
import { ComingSoonBadge, ProgressBadge } from "../StatusBadges";

const ACTION: Partial<Record<LessonView["status"], string>> = {
  not_started: "Start lesson",
  in_progress: "Continue lesson",
  complete: "Review lesson",
};

/** One Version 2 lesson in a list: ID, title, kind, status and at most one action. */
export function ModuleLessonRow({ lesson, checkpoint, current = false }: { lesson: LessonView; checkpoint: boolean; current?: boolean }) {
  const action = lesson.available ? ACTION[lesson.status] : undefined;
  return (
    <li className={`ob-row gl-row${current ? " ob-row--current" : ""}`}>
      <span className="ob-row__id" aria-hidden="true">
        {lesson.id}
      </span>
      <span className="gl-row__main">
        <span className="ob-row__title">
          <span className="sr-only">Lesson {lesson.id}: </span>
          {lesson.title}
        </span>
        <span className="ob-meta gl-row__meta">{lesson.kind === "reading" ? "Reading only" : checkpoint ? "Practical checkpoint: submit answers" : "Practical"}</span>
      </span>
      <span className="ob-row__badges">{lesson.available ? <ProgressBadge status={lesson.status} /> : <ComingSoonBadge />}</span>
      <span className="gl-row__action">
        {action ? (
          <Link href={lessonHref(lesson)} aria-label={`${action}: Lesson ${lesson.id}`}>
            {action}
          </Link>
        ) : !lesson.available ? (
          <span className="ob-meta">Not yet published</span>
        ) : null}
      </span>
    </li>
  );
}
