import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getModuleFromParam, lessonHref } from "@/lib/v2/curriculum";
import { getMyCourse } from "@/lib/v2/course";
import { dateTime } from "@/lib/v2/format";
import { PageHeader } from "@/components/PageHeader";
import { ModuleChip, SubmissionBadge } from "@/components/StatusBadges";
import { ModuleCover } from "@/components/v2/ModuleImage";
import { ModuleLessonRow } from "@/components/v2/ModuleLessonRow";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const module = getModuleFromParam((await params).n);
  return { title: module ? `Module ${module.n}: ${module.title}` : "Page not found" };
}

export default async function ModulePage({ params }: Props) {
  const module = getModuleFromParam((await params).n);
  if (!module) notFound();
  await connection();
  const { records, view, next } = await getMyCourse();
  const mv = view.modules.find((m) => m.n === module.n)!;
  const record = records.find((r) => r.module === module.n);
  const here = next.kind === "lesson" && next.module.n === module.n ? next : null;
  const following = view.modules.find((m) => m.n === module.n + 1);

  const action = here ? (
    <div className="ob-card__actions">
      <Link className="ob-btn ob-btn--primary" href={lessonHref(here.lesson)}>
        {here.reason === "submit" ? `Review and submit: Lesson ${here.lesson.id}` : `${mv.started ? "Continue" : "Start"}: Lesson ${here.lesson.id}`}
      </Link>
    </div>
  ) : mv.state === "complete" && following ? (
    <div className="ob-card__actions">
      <Link className="ob-btn ob-btn--primary" href={`/modules/${following.n}`}>
        Go to Module {following.n}: {following.title}
      </Link>
    </div>
  ) : null;

  return (
    <>
      {/* Title, progress and the next action come first; the photograph sits beside them on wide screens and after them on narrow ones. */}
      <div className={module.image ? "gl-modhero gl-modhero--media" : "gl-modhero"}>
        <div className="gl-modhero__text">
          <PageHeader eyebrow={`Module ${module.n} of ${view.moduleCount}`} title={module.title} lead={module.outcome} />
          <p className="ob-p gl-inline-status">
            <ModuleChip state={mv.state} />
            <span className="ob-secondary">
              {mv.completeCount} of {mv.lessons.length} lessons complete
            </span>
          </p>
          {mv.state === "locked" ? (
            <div className="ob-alert ob-alert--info gl-alert" role="note">
              <span className="ob-glyph" aria-hidden="true">i</span>
              <div>
                <p className="ob-alert__title">This module is locked</p>
                <p className="ob-p">It opens as soon as you submit your answers for Module {module.n - 1}. Nobody needs to approve them first.</p>
                {next.kind === "lesson" ? (
                  <p className="ob-p">
                    <Link className="gl-link" href={lessonHref(next.lesson)}>
                      Continue learning: Lesson {next.lesson.id}
                    </Link>
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
          {action}
        </div>
        {module.image ? <ModuleCover image={module.image} /> : null}
      </div>

      <section className="gl-section" aria-labelledby="lessons-title">
        <h2 id="lessons-title" className="ob-h t-section-heading">
          Lessons
        </h2>
        <ol className="ob-list">
          {mv.lessons.map((l) => (
            <ModuleLessonRow key={l.id} lesson={l} checkpoint={l.id === module.checkpoint} current={here?.lesson.id === l.id} />
          ))}
        </ol>
      </section>

      <section className="ob-card ob-card--outlined gl-v2recordsummary" aria-labelledby="record-title">
        <h2 id="record-title" className="ob-h t-card-title">
          Practical record: {module.recordTitle}
        </h2>
        <p className="ob-p">You build this one record across the module&apos;s lessons, then submit it once in Lesson {module.checkpoint}.</p>
        <p className="ob-p gl-inline-status">
          {record?.submission ? (
            <>
              <SubmissionBadge state="submitted" />
              <span>Submitted {dateTime(record.submission.submittedAt)}</span>
            </>
          ) : record?.draft ? (
            <>
              <SubmissionBadge state="draft" />
              <span>Last saved {dateTime(record.draft.savedAt)}. Only you can see your draft.</span>
            </>
          ) : (
            <span className="ob-secondary">Not started yet.</span>
          )}
        </p>
        {mv.state !== "locked" ? (
          <div className="ob-card__actions">
            <Link className="ob-btn ob-btn--secondary" href={`/modules/${module.n}/record`}>
              {record?.submission ? "View submitted answers" : "View record"}
            </Link>
          </div>
        ) : null}
      </section>
    </>
  );
}
