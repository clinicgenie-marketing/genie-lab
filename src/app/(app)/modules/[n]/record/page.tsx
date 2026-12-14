import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getModuleFromParam, lessonHref } from "@/lib/v2/curriculum";
import { getMyCourse } from "@/lib/v2/course";
import { dateTime } from "@/lib/v2/format";
import { PageHeader } from "@/components/PageHeader";
import { SubmissionBadge } from "@/components/StatusBadges";
import { SubmittedAnswers } from "@/components/v2/SubmittedAnswers";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const module = getModuleFromParam((await params).n);
  return { title: module ? `${module.recordTitle} · Module ${module.n}` : "Page not found" };
}

/** The signed-in learner's own record for one module: the draft so far, or the submitted answers. */
export default async function RecordPage({ params }: Props) {
  const module = getModuleFromParam((await params).n);
  if (!module) notFound();
  await connection();
  const { records, view } = await getMyCourse();
  const mv = view.modules.find((m) => m.n === module.n)!;
  const record = records.find((r) => r.module === module.n);
  const submission = record?.submission ?? null;
  const checkpoint = module.lessons.find((l) => l.id === module.checkpoint)!;

  return (
    <div className="gl-v2recordpage">
      <PageHeader eyebrow={`Module ${module.n}: ${module.title}`} title={module.recordTitle} />

      {mv.state === "locked" ? (
        <p className="ob-p">
          This record belongs to Module {module.n}, which opens when you submit your answers for Module {module.n - 1}. <Link className="gl-link" href="/modules">See all modules</Link>.
        </p>
      ) : submission ? (
        <>
          <p className="ob-p gl-inline-status">
            <SubmissionBadge state="submitted" />
            <span>Submitted {dateTime(submission.submittedAt)}. Your supervisor can read these answers.</span>
          </p>
          {module.outcomeLabel ? <h2 className="ob-h t-section-heading">{module.outcomeLabel}</h2> : null}
          <SubmittedAnswers answers={submission.answers} files={submission.files} fileHref={(id) => `/files/${id}`} />
        </>
      ) : (
        <>
          <p className="ob-p gl-inline-status">
            <SubmissionBadge state="draft" />
            <span>{record?.draft ? `Last saved ${dateTime(record.draft.savedAt)}. ` : ""}Only you can see this draft. You submit it in Lesson {module.checkpoint}.</span>
          </p>
          <dl className="gl-v2answers gl-v2answers--draft">
            {module.fields.map((f) => {
              const value = record?.draft?.answers[f.id]?.trim();
              const lesson = module.lessons.find((l) => l.id === f.lesson)!;
              return (
                <div key={f.id} className="gl-v2answers__item">
                  <dt>
                    <span className="ob-meta">Lesson {f.lesson}</span>
                    <span className="gl-v2answers__q">{f.label}</span>
                  </dt>
                  <dd className={value ? "gl-evidence-view__text" : "ob-secondary"}>{value || "Not filled in yet."}</dd>
                  <dd>
                    <Link className="gl-link" href={`${lessonHref(lesson)}#field-${f.id}`} aria-label={`Edit in Lesson ${f.lesson}: ${f.label}`}>
                      Edit in Lesson {f.lesson}
                    </Link>
                  </dd>
                </div>
              );
            })}
          </dl>
          <div className="ob-card__actions">
            <Link className="ob-btn ob-btn--primary" href={lessonHref(checkpoint)}>
              Review and submit in Lesson {checkpoint.id}
            </Link>
          </div>
        </>
      )}

      <p className="ob-p">
        <Link className="gl-link" href={`/modules/${module.n}`}>
          Back to Module {module.n}
        </Link>
      </p>
    </div>
  );
}
