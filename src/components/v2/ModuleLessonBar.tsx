import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { V2LessonSummary } from "@/lib/v2/model";
import { HomeIcon } from "../icons";
import { HelpButton } from "../help/HelpButton";
import { IconLink } from "../IconLink";

/**
 * The focused bar on Version 2 lesson screens. Left: back to the module and a breadcrumb.
 * Right: Help and Home. Needs HelpProvider.
 */
export function ModuleLessonBar({ lesson }: { lesson: V2LessonSummary }) {
  const moduleHref = `/modules/${lesson.module}`;
  return (
    <header className="ob-topbar gl-lessonbar">
      <Link className="ob-btn gl-barbtn gl-lessonbar__back" href={moduleHref}>
        <ArrowLeft size={20} aria-hidden="true" focusable="false" />
        Module {lesson.module}
      </Link>
      <nav className="ob-crumbs gl-lessonbar__crumbs" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/modules">Modules</Link>
          </li>
          <li>
            <Link href={moduleHref}>Module {lesson.module}</Link>
          </li>
          <li>
            <span aria-current="page">
              Lesson {lesson.id}: {lesson.title}
            </span>
          </li>
        </ol>
      </nav>
      <div className="ob-utils gl-lessonbar__end">
        <HelpButton />
        <IconLink href="/home" label="Home" icon={<HomeIcon />} />
      </div>
    </header>
  );
}
