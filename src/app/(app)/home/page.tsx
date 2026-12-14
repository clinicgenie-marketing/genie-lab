import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, BookOpen, FolderCheck, GraduationCap, Layers, LifeBuoy, ListChecks, UserRound } from "lucide-react";
import { getIdentity } from "@/lib/identity";
import { course, lessonHref } from "@/lib/v2/curriculum";
import { getMyCourse } from "@/lib/v2/course";
import { PageHeader } from "@/components/PageHeader";
import { ModuleChip, ProgressBadge } from "@/components/StatusBadges";

export const metadata = { title: "Home" };

const iconProps = { size: 20, "aria-hidden": true, focusable: false } as const;

/** Decoration on the Continue learning card: four-point sparkles. Hidden from assistive technology. */
function Sparkles() {
  const star = (cx: number, cy: number, r: number) => `M${cx},${cy - r} Q${cx},${cy} ${cx + r},${cy} Q${cx},${cy} ${cx},${cy + r} Q${cx},${cy} ${cx - r},${cy} Q${cx},${cy} ${cx},${cy - r} Z`;
  return (
    <svg className="gl-today__deco" viewBox="0 0 400 240" preserveAspectRatio="xMaxYMid meet" aria-hidden="true" focusable="false">
      <path d={star(330, 20, 140)} fill="currentColor" opacity="0.28" />
      <path d={star(120, 235, 120)} fill="currentColor" opacity="0.22" />
      <path d={star(395, 240, 100)} fill="currentColor" opacity="0.2" />
      <path d={star(235, 122, 58)} fill="currentColor" opacity="0.95" />
    </svg>
  );
}

/** The ring's arc: `fraction` of a circle of radius 56, starting at the top. */
const RING_R = 56;
const RING_C = 2 * Math.PI * RING_R;

export default async function HomePage() {
  await connection();
  const [{ records, view, next }, { initials }] = await Promise.all([getMyCourse(), getIdentity()]);
  const current = view.modules.find((m) => m.n === view.current) ?? null;
  const last = course.modules[course.modules.length - 1]!;
  const handover = last.fields.find((f) => f.id === "final-handover");

  // Every number comes from the course view.
  const fraction = view.lessonCount ? view.lessonsComplete / view.lessonCount : 0;
  const percent = Math.round(fraction * 100);
  const draft = next.kind === "lesson" ? records.find((r) => r.module === next.module.n)?.draft : null;

  return (
    <div className="gl-home">
      <div className="gl-home__main">
        <PageHeader title="Home" lead={current ? `Module ${current.n} of ${view.moduleCount}: ${current.title}` : "You have completed the course."} />

        <section className="ob-card ob-card--featured gl-today" aria-labelledby="today-title">
          <Sparkles />
          {next.kind === "lesson" ? (
            <>
              <p className="ob-p gl-today__meta gl-inline-status">
                <span className="gl-today__eyebrow">
                  Module {next.module.n} · Lesson {next.lesson.id}
                </span>
                <ProgressBadge status={next.lesson.status} />
              </p>
              <h2 id="today-title" className="ob-h t-page-heading">
                {next.lesson.title}
              </h2>
              <p className="ob-p gl-today__text">
                {!next.lesson.available
                  ? "This lesson is not published yet. Everything you have completed stays open to read."
                  : next.reason === "read"
                  ? "A demonstration to read. Mark it as read when you reach the end."
                  : next.reason === "submit"
                    ? `Your ${next.module.recordTitle.toLowerCase()} is filled in. Review it, then submit your answers to open ${next.module.n < view.moduleCount ? `Module ${next.module.n + 1}` : "the end of the course"}.`
                    : draft
                      ? `Your ${next.module.recordTitle.toLowerCase()} is saved as a draft. Carry on from this lesson.`
                      : "Follow the practical steps, then add to your record. It saves as you type."}
              </p>
              <div className="ob-card__actions">
                <Link className="ob-btn ob-btn--primary ob-btn--large" href={lessonHref(next.lesson)}>
                  {next.action === "continue" ? "Continue learning" : "Start learning"}
                  <span className="gl-today__arrow" aria-hidden="true">
                    <ArrowRight size={18} focusable="false" />
                  </span>
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 id="today-title" className="ob-h t-page-heading">
                Course complete
              </h2>
              <p className="ob-p gl-today__text">
                You have submitted all {view.moduleCount} modules. Every lesson, your submitted answers and your final handover stay open to read.
              </p>
              <div className="ob-card__actions">
                <Link className="ob-btn ob-btn--primary ob-btn--large" href={`/modules/${last.n}/record${handover ? `#answer-${handover.id}` : ""}`}>
                  Open your final handover
                </Link>
                <Link className="ob-btn ob-btn--secondary ob-btn--large" href="/work">
                  View your submitted answers
                </Link>
              </div>
            </>
          )}
        </section>

        <ul className="gl-stats" aria-label="Your course in numbers">
          <li className="gl-statchip">
            <span className="gl-statchip__icon gl-tint--lavender" aria-hidden="true">
              <GraduationCap {...iconProps} />
            </span>
            <span className="gl-statchip__text">
              <span className="gl-statchip__figure">
                {view.lessonsComplete} of {view.lessonCount}
              </span>
              <span className="gl-statchip__label">Lessons complete</span>
            </span>
          </li>
          <li className="gl-statchip">
            <span className="gl-statchip__icon gl-tint--butter" aria-hidden="true">
              <Layers {...iconProps} />
            </span>
            <span className="gl-statchip__text">
              <span className="gl-statchip__figure">
                {view.modulesComplete} of {view.moduleCount}
              </span>
              <span className="gl-statchip__label">Modules complete</span>
            </span>
          </li>
          {current ? (
            <li className="gl-statchip">
              <span className="gl-statchip__icon gl-tint--cyan" aria-hidden="true">
                <ListChecks {...iconProps} />
              </span>
              <span className="gl-statchip__text">
                <span className="gl-statchip__figure">
                  {current.completeCount} of {current.lessons.length}
                </span>
                <span className="gl-statchip__label">Lessons in Module {current.n}</span>
              </span>
            </li>
          ) : null}
        </ul>

        <section className="gl-section" aria-labelledby="modules">
          <h2 id="modules" className="ob-h t-section-heading">
            Your {view.moduleCount} modules
          </h2>
          <p className="ob-p ob-secondary">Work at your own pace. Each module opens as soon as you submit your answers for the one before it.</p>
          <ol className="gl-dayrow">
            {view.modules.map((m) => {
              const isCurrent = m.n === view.current;
              return (
                <li key={m.n}>
                  <Link className={`gl-daytile${isCurrent ? " gl-daytile--current" : ""}`} href={`/modules/${m.n}`} aria-current={isCurrent ? "step" : undefined}>
                    <span className="gl-daytile__n">Module {m.n}</span>
                    {isCurrent ? <span className="t-label-meta">Current</span> : null}
                    <ModuleChip state={m.state} />
                    <span className="t-label-meta gl-daytile__title">{m.title}</span>
                    <span className="t-label-meta">
                      {m.completeCount} of {m.lessons.length} lessons
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <div className="gl-home__rail">
        <section className="ob-card gl-railcard" aria-labelledby="progress-title">
          <h2 id="progress-title" className="ob-h t-card-title">
            Your progress
          </h2>
          <div className="gl-ring">
            <svg viewBox="0 0 128 128" aria-hidden="true" focusable="false">
              <circle className="gl-ring__track" cx="64" cy="64" r={RING_R} />
              {fraction > 0 ? <circle className="gl-ring__arc" cx="64" cy="64" r={RING_R} strokeDasharray={`${fraction * RING_C} ${RING_C}`} transform="rotate(-90 64 64)" /> : null}
            </svg>
            <span className="gl-ring__who" aria-hidden="true">
              {initials ?? <UserRound size={32} focusable="false" />}
            </span>
            <span className="gl-ring__percent" aria-hidden="true">
              {percent}%
            </span>
          </div>
          <p className="ob-p gl-railcard__lead">
            {view.lessonsComplete} of {view.lessonCount} lessons complete
          </p>
          <p className="ob-p ob-meta gl-railcard__sub">{percent}% of the course. Submit a module&apos;s answers to move the ring.</p>

          <figure className="gl-chart">
            <figcaption className="t-label-meta">Lessons complete by module</figcaption>
            <ol className="gl-chart__bars">
              {view.modules.map((m) => {
                const isCurrent = m.n === view.current;
                const share = m.lessons.length ? m.completeCount / m.lessons.length : 0;
                return (
                  <li key={m.n} className={isCurrent ? "gl-chart__col gl-chart__col--current" : "gl-chart__col"}>
                    <span className="gl-chart__track" aria-hidden="true">
                      <span className="gl-chart__fill" style={{ height: `${share * 100}%` }} />
                    </span>
                    <span className="gl-chart__x" aria-hidden="true">
                      {m.n}
                    </span>
                    <span className="sr-only">
                      Module {m.n}
                      {isCurrent ? " (current)" : ""}: {m.completeCount} of {m.lessons.length} lessons complete
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="ob-p ob-meta">One bar for each module. A full bar means every lesson in that module is complete.</p>
          </figure>
        </section>

        <section className="ob-card gl-railcard" aria-labelledby="shortcuts">
          <h2 id="shortcuts" className="ob-h t-card-title">
            Shortcuts
          </h2>
          <ul className="gl-shortcuts">
            <li className="gl-shortcut">
              <span className="gl-statchip__icon gl-tint--lavender" aria-hidden="true">
                <BookOpen {...iconProps} />
              </span>
              <div className="gl-shortcut__main">
                <p className="ob-tk__kind ob-p">Modules</p>
                <p className="ob-p ob-meta">All {view.moduleCount} modules and {view.lessonCount} lessons, in order.</p>
                <Link className="ob-link" href="/modules">
                  View modules
                </Link>
              </div>
            </li>
            <li className="gl-shortcut">
              <span className="gl-statchip__icon gl-tint--butter" aria-hidden="true">
                <FolderCheck {...iconProps} />
              </span>
              <div className="gl-shortcut__main">
                <p className="ob-tk__kind ob-p">My work</p>
                <p className="ob-p ob-meta">Your record for each module, draft or submitted.</p>
                <Link className="ob-link" href="/work">
                  View my work
                </Link>
              </div>
            </li>
            <li className="gl-shortcut">
              <span className="gl-statchip__icon gl-tint--cyan" aria-hidden="true">
                <LifeBuoy {...iconProps} />
              </span>
              <div className="gl-shortcut__main">
                <p className="ob-tk__kind ob-p">Help</p>
                <p className="ob-p ob-meta">How saving works, and how to reach your supervisor.</p>
                <Link className="ob-link" href="/help">
                  Open Help
                </Link>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
