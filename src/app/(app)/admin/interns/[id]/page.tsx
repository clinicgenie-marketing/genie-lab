import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { learnerDetail, learnerName } from "@/lib/v2/admin";
import { dateTime } from "@/lib/v2/format";
import { PageHeader } from "@/components/PageHeader";
import { ModuleChip } from "@/components/StatusBadges";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Intern progress" };

export default async function AdminInternPage({ params }: Props) {
  await connection();
  const detail = await learnerDetail((await params).id);
  if (!detail) notFound();
  const { learner, view, lastActivity, legacy } = detail;
  const base = `/admin/interns/${encodeURIComponent(learner.id)}`;

  return (
    <>
      <PageHeader eyebrow="Intern" title={learnerName(learner)} lead={learner.name && learner.email ? learner.email : undefined} />

      <dl className="gl-adminfacts">
        <div>
          <dt>Progress</dt>
          <dd>{view.complete ? "Course complete" : `Module ${view.current} of ${view.moduleCount}`}</dd>
        </div>
        <div>
          <dt>Modules complete</dt>
          <dd>
            {view.modulesComplete} of {view.moduleCount}
          </dd>
        </div>
        <div>
          <dt>Lessons complete</dt>
          <dd>
            {view.lessonsComplete} of {view.lessonCount}
          </dd>
        </div>
        <div>
          <dt>Last activity</dt>
          <dd>{lastActivity ? dateTime(lastActivity) : "No activity yet"}</dd>
        </div>
      </dl>

      <section className="gl-section" aria-labelledby="modules-title">
        <h2 id="modules-title" className="ob-h t-section-heading">
          Modules and submitted answers
        </h2>
        <p className="ob-p ob-secondary">A module is complete when its answers are submitted. Draft answers are private to the intern and are not shown.</p>
        <ol className="gl-daylist">
          {view.modules.map((m) => {
            const done = m.lessons.filter((l) => l.status === "complete");
            return (
              <li key={m.n}>
                <section className="ob-card ob-card--outlined gl-daycard" aria-labelledby={`admin-module-${m.n}`}>
                  <div className="gl-daycard__head">
                    <div className="gl-daycard__titles">
                      <p className="ob-p t-label-meta gl-daycard__eyebrow">Module {m.n}</p>
                      <h3 id={`admin-module-${m.n}`} className="ob-h t-card-title">
                        {m.title}
                      </h3>
                    </div>
                    <ModuleChip state={m.state} />
                  </div>
                  <p className="ob-p gl-daycard__meta">
                    Completed lessons: {done.length ? done.map((l) => l.id).join(", ") : "none yet"} ({done.length} of {m.lessons.length})
                  </p>
                  {m.submittedAt ? (
                    <>
                      <p className="ob-p">
                        {m.recordTitle} submitted {dateTime(m.submittedAt)}
                      </p>
                      <div className="ob-card__actions">
                        <Link className="ob-btn ob-btn--secondary" href={`${base}/modules/${m.n}`} aria-label={`Read submitted answers: Module ${m.n}`}>
                          Read submitted answers
                        </Link>
                      </div>
                    </>
                  ) : (
                    <p className="ob-p ob-secondary">{m.state === "locked" ? "Not open yet." : "Answers not submitted yet."}</p>
                  )}
                </section>
              </li>
            );
          })}
        </ol>
      </section>

      {legacy.lessonsComplete.length || legacy.submissions.length ? (
        <section className="gl-section" aria-labelledby="legacy-title">
          <h2 id="legacy-title" className="ob-h t-section-heading">
            Version 1 history
          </h2>
          <p className="ob-p ob-secondary">Work this intern did in the earlier 10-day programme. It is kept as it was and does not count towards Version 2.</p>
          <p className="ob-p">
            Version 1 lessons complete: {legacy.lessonsComplete.length ? legacy.lessonsComplete.map((l) => l.id).join(", ") : "none"}
          </p>
          {legacy.submissions.length ? (
            <ul className="gl-daylist">
              {legacy.submissions.map((s) => (
                <li key={s.id} className="ob-card ob-card--outlined gl-daycard">
                  <p className="ob-p gl-v2answers__q">
                    Version 1 · Lesson {s.lessonId}: {s.title}
                  </p>
                  <p className="ob-p ob-secondary t-label-meta">
                    Version {s.version} · Submitted {dateTime(s.submittedAt)}
                    {s.gitCommit ? ` · Git commit ${s.gitCommit}` : ""}
                  </p>
                  <ol className="gl-evidence-view__items">
                    {s.items.map((item) => (
                      <li key={item.itemId}>
                        {item.kind === "text" ? <p className="ob-p gl-evidence-view__text">{item.text}</p> : null}
                        {item.kind === "link" ? <p className="ob-p gl-v2answers__q">{item.url}</p> : null}
                        {item.kind === "file" ? <p className="ob-p">File: {item.file.name}</p> : null}
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <p className="ob-p">
        <Link className="gl-link" href="/admin">
          Back to all interns
        </Link>
      </p>
    </>
  );
}
