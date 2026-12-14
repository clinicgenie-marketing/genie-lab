import Link from "next/link";
import { connection } from "next/server";
import { lessonHref } from "@/lib/v2/curriculum";
import { getMyCourse } from "@/lib/v2/course";
import { dateTime } from "@/lib/v2/format";
import { progressStore, workStore } from "@/lib/platform/stores";
import { PageHeader } from "@/components/PageHeader";
import { ModuleChip, SubmissionBadge } from "@/components/StatusBadges";

export const metadata = { title: "My work" };

/** The learner's own practical records, one per module, and their Version 1 archive if they have one. */
export default async function WorkPage() {
  await connection();
  const { intern, records, view, next } = await getMyCourse();
  const [progress, work] = intern ? await Promise.all([progressStore.list(intern.id), workStore.get(intern.id)]) : [new Map(), null];
  const hasArchive = progress.size > 0 || Boolean(work && (work.submissions.length || work.drafts.length));
  const started = records.some((r) => r.submission || r.draft);

  return (
    <>
      <PageHeader title="My work" lead="Your practical record for each module. A draft is private to you. Once you submit your answers, your supervisor can read them." />

      {view.complete ? (
        <div className="ob-alert ob-alert--success gl-alert" role="note">
          <span className="ob-glyph" aria-hidden="true">✓</span>
          <div>
            <p className="ob-alert__title">Course complete</p>
            <p className="ob-p">
              All {view.moduleCount} records are submitted.{" "}
              <Link className="gl-link" href={`/modules/${view.moduleCount}/record#answer-final-handover`}>
                Open your final handover
              </Link>
            </p>
          </div>
        </div>
      ) : !started && next.kind === "lesson" ? (
        <section className="ob-card ob-card--outlined gl-empty" aria-label="No records yet">
          <p className="ob-p">You haven&apos;t started a record yet. Each module has one, and you build it up as you work through its lessons.</p>
          <p className="ob-p">
            <Link className="ob-btn ob-btn--primary" href={lessonHref(next.lesson)}>
              Go to Lesson {next.lesson.id}
            </Link>
          </p>
        </section>
      ) : null}

      <ul className="ob-list gl-sublist" aria-label="Module records">
        {view.modules.map((m) => {
          const record = records.find((r) => r.module === m.n);
          const checkpoint = m.lessons.find((l) => l.id === m.checkpoint)!;
          return (
            <li key={m.n} className="ob-sub gl-sub">
              <div className="gl-sub__main">
                <p className="ob-meta ob-p">Module {m.n}</p>
                <p className="ob-p gl-sub__title">{m.recordTitle}</p>
                <p className="ob-sub__meta ob-meta ob-p">
                  <span>{m.title}</span>
                  {record?.submission ? <span>Submitted {dateTime(record.submission.submittedAt)}</span> : record?.draft ? <span>Draft last saved {dateTime(record.draft.savedAt)}</span> : null}
                </p>
              </div>
              <div className="ob-sub__actions">
                {record?.submission ? <SubmissionBadge state="submitted" /> : record?.draft ? <SubmissionBadge state="draft" /> : <ModuleChip state={m.state} />}
                {record?.submission ? (
                  <Link className="ob-link" href={`/modules/${m.n}/record`} aria-label={`View submitted answers: Module ${m.n}`}>
                    View submitted answers
                  </Link>
                ) : m.state === "open" ? (
                  <Link className="ob-link" href={record?.draft ? `/modules/${m.n}/record` : lessonHref(m.lessons[0]!)} aria-label={`${record?.draft ? "Continue record" : `Start Lesson ${m.lessons[0]!.id}`}: Module ${m.n}`}>
                    {record?.draft ? "Continue record" : `Start Lesson ${m.lessons[0]!.id}`}
                  </Link>
                ) : (
                  <span className="ob-meta">Opens after Module {m.n - 1}</span>
                )}
                {record?.draft && m.state === "open" ? (
                  <Link className="ob-link" href={lessonHref(checkpoint)} aria-label={`Review and submit: Module ${m.n}`}>
                    Review and submit
                  </Link>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {hasArchive ? (
        <section className="ob-card ob-card--outlined gl-v2recordsummary" aria-labelledby="archive-title">
          <h2 id="archive-title" className="ob-h t-card-title">
            Version 1 archive
          </h2>
          <p className="ob-p">Your lessons, evidence and review decisions from the earlier 10-day programme are kept as they were. They do not count towards this course.</p>
          <ul className="gl-v2files">
            <li>
              <Link className="gl-link" href="/work/v1">
                Version 1 work and review decisions
              </Link>
            </li>
            <li>
              <Link className="gl-link" href="/syllabus">
                Version 1 syllabus and lessons
              </Link>
            </li>
            <li>
              <Link className="gl-link" href="/toolkit/prompts">
                Version 1 Toolkit
              </Link>
            </li>
          </ul>
        </section>
      ) : null}
    </>
  );
}
