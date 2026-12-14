import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { learnerDetail, learnerName } from "@/lib/v2/admin";
import { getModuleFromParam } from "@/lib/v2/curriculum";
import { dateTime } from "@/lib/v2/format";
import { PageHeader } from "@/components/PageHeader";
import { SubmissionBadge } from "@/components/StatusBadges";
import { SubmittedAnswers } from "@/components/v2/SubmittedAnswers";

type Props = { params: Promise<{ id: string; n: string }> };

export const metadata: Metadata = { title: "Submitted answers" };

/** One learner's submitted questions and answers for one module, for a signed-in admin. */
export default async function AdminRecordPage({ params }: Props) {
  const p = await params;
  const module = getModuleFromParam(p.n);
  if (!module) notFound();
  await connection();
  const detail = await learnerDetail(p.id);
  if (!detail) notFound();
  const { learner, shared } = detail;
  const submission = shared.find((r) => r.module === module.n)?.submission ?? null;
  const base = `/admin/interns/${encodeURIComponent(learner.id)}`;

  return (
    <div className="gl-v2recordpage">
      <PageHeader eyebrow={`${learnerName(learner)} · Module ${module.n}: ${submission?.moduleTitle ?? module.title}`} title={submission?.recordTitle ?? module.recordTitle} />
      {submission ? (
        <>
          <p className="ob-p gl-inline-status">
            <SubmissionBadge state="submitted" />
            <span>Submitted {dateTime(submission.submittedAt)}</span>
          </p>
          {module.outcomeLabel ? <h2 className="ob-h t-section-heading">{module.outcomeLabel}</h2> : null}
          <SubmittedAnswers answers={submission.answers} files={submission.files} fileHref={(id) => `${base}/files/${id}`} />
        </>
      ) : (
        <p className="ob-p">{learnerName(learner)} has not submitted answers for this module. Draft answers are private to the intern.</p>
      )}
      <p className="ob-p">
        <Link className="gl-link" href={base}>
          Back to {learnerName(learner)}
        </Link>
      </p>
    </div>
  );
}
