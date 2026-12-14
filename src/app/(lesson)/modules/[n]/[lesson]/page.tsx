import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { course, getModuleFromParam, getV2Lesson, getV2LessonBySlug, lessonHref, neighbours } from "@/lib/v2/curriculum";
import { getMyCourse } from "@/lib/v2/course";
import { carriedInto } from "@/lib/v2/rules";
import { Blocks } from "@/components/content/Blocks";
import { Inlines } from "@/components/content/Inlines";
import { ComingSoonBadge, ProgressBadge } from "@/components/StatusBadges";
import { CarriedForward } from "@/components/v2/CarriedForward";
import { MarkAsRead } from "@/components/v2/MarkAsRead";
import { RecordForm, type RecordGroup } from "@/components/v2/RecordForm";
import { SelfCheck } from "@/components/v2/SelfCheck";

type Props = { params: Promise<{ n: string; lesson: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getV2LessonBySlug((await params).lesson);
  return { title: lesson ? `Lesson ${lesson.id}: ${lesson.title}` : "Page not found" };
}

export default async function ModuleLessonPage({ params }: Props) {
  const p = await params;
  const module = getModuleFromParam(p.n);
  const summary = getV2LessonBySlug(p.lesson);
  if (!module || !summary || summary.module !== module.n) notFound();
  await connection();
  const { intern, records, view, next: step } = await getMyCourse();
  const moduleView = view.modules.find((m) => m.n === module.n)!;
  const lesson = getV2Lesson(summary.id);
  const eyebrow = `Module ${module.n}: ${module.title} · Lesson ${summary.id}`;

  if (!lesson || moduleView.state === "locked") {
    const soon = !lesson;
    return (
      <section className="ob-soon" aria-labelledby="unavailable-title">
        {soon ? <ComingSoonBadge /> : <ProgressBadge status="locked" />}
        <p className="ob-p t-label-meta gl-eyebrow">{eyebrow}</p>
        <h1 id="unavailable-title" className="ob-h t-lesson-title">
          {summary.title}
        </h1>
        <p className="ob-p">
          {soon
            ? "This lesson is coming soon. It isn't published yet, so there is nothing to read or record here."
            : `This lesson is locked. Module ${module.n} opens as soon as you submit your answers for Module ${module.n - 1}.`}
        </p>
        <div className="ob-card__actions">
          {step.kind === "lesson" ? (
            <Link className="ob-btn ob-btn--primary" href={lessonHref(step.lesson)}>
              Continue learning: Lesson {step.lesson.id}
            </Link>
          ) : null}
          <Link className="ob-btn ob-btn--tertiary" href="/modules">
            All modules
          </Link>
        </div>
      </section>
    );
  }

  const record = records.find((r) => r.module === module.n);
  const status = moduleView.lessons.find((l) => l.id === lesson.id)!.status;
  const checkpoint = module.checkpoint === lesson.id;
  const submitted = Boolean(record?.submission);
  const canSave = Boolean(intern);
  const carried = carriedInto(course, lesson.id, records);
  const { previous, next } = neighbours(lesson.id);
  const nextOpen = next ? view.modules.find((m) => m.n === next.module)!.state !== "locked" : false;
  const following = course.modules.find((m) => m.n === module.n + 1);

  // The checkpoint shows the whole record; other lessons show only their own part of it.
  const groups: RecordGroup[] = module.lessons
    .filter((l) => (checkpoint ? l.kind === "practical" : l.id === lesson.id))
    .map((l) => ({ lessonId: l.id, title: l.title, href: lessonHref(l), fields: module.fields.filter((f) => f.lesson === l.id).map((f) => ({ id: f.id, label: f.label, help: f.help, kind: f.kind, required: f.required })) }))
    .filter((g) => g.fields.length);
  const initial = Object.fromEntries(groups.flatMap((g) => g.fields.map((f) => [f.id, record?.draft?.answers[f.id] ?? ""])));

  return (
    <article className="gl-v2lesson">
      <header className="gl-page-head">
        <p className="ob-p t-label-meta gl-eyebrow">{eyebrow}</p>
        <h1 className="ob-h t-lesson-title">{lesson.title}</h1>
        <p className="ob-p gl-inline-status">
          <ProgressBadge status={status} />
          <span className="ob-secondary">{lesson.kind === "reading" ? "Reading only" : checkpoint ? "Practical checkpoint" : "Practical lesson"}</span>
        </p>
      </header>

      <section className="ob-card ob-card--outlined gl-v2facts" aria-label="Outcome and starting materials">
        <dl>
          <div>
            <dt>Outcome</dt>
            <dd>
              <Inlines nodes={lesson.outcome} />
            </dd>
          </div>
          <div>
            <dt>Starting materials</dt>
            <dd>
              <Inlines nodes={lesson.startingMaterials} />
            </dd>
          </div>
        </dl>
      </section>

      {carried.map((g) => (
        <CarriedForward key={g.fromModule} group={g} />
      ))}

      {lesson.workedExample ? (
        <section className="ob-callout ob-callout--example gl-v2example" aria-labelledby="worked-example">
          <h2 id="worked-example" className="ob-h t-section-heading">
            Worked example
          </h2>
          <div className="gl-prose">
            <Blocks blocks={lesson.workedExample} />
          </div>
        </section>
      ) : null}

      <section className="gl-v2section" aria-labelledby="practical-steps">
        <h2 id="practical-steps" className="ob-h t-section-heading">
          Practical steps
        </h2>
        <div className="gl-prose">
          <Blocks blocks={lesson.steps.before} />
          <ol className="gl-v2steps">
            {lesson.steps.items.map((s) => (
              <li key={s.id}>
                <div className="gl-prose">
                  <Blocks blocks={s.children} />
                </div>
              </li>
            ))}
          </ol>
          <Blocks blocks={lesson.steps.after} />
        </div>
      </section>

      {lesson.followUp ? (
        <section className="gl-v2section" aria-labelledby="follow-up">
          <h2 id="follow-up" className="ob-h t-section-heading">
            Follow-up request
          </h2>
          <details className="gl-disclosure gl-v2followup">
            <summary>Open the prepared follow-up request</summary>
            <div className="gl-prose gl-disclosure__body">
              <Blocks blocks={lesson.followUp} />
            </div>
          </details>
        </section>
      ) : null}

      <section className="gl-v2section" aria-labelledby="self-check">
        <h2 id="self-check" className="ob-h t-section-heading">
          Self-check
        </h2>
        {lesson.selfCheck.intro.length ? (
          <div className="gl-prose">
            <Blocks blocks={lesson.selfCheck.intro} />
          </div>
        ) : null}
        <SelfCheck
          key={lesson.id}
          lessonId={lesson.id}
          items={lesson.selfCheck.items}
          ticked={(record?.checks ?? []).filter((c) => c.startsWith(`${lesson.id}:`)).map((c) => c.slice(lesson.id.length + 1))}
          canSave={canSave}
          frozen={submitted}
        />
        {lesson.selfCheck.after.length ? (
          <div className="gl-prose">
            <Blocks blocks={lesson.selfCheck.after} />
          </div>
        ) : null}
      </section>

      {lesson.kind === "reading" ? (
        <MarkAsRead key={lesson.id} lessonId={lesson.id} readAt={record?.read[lesson.id] ?? null} canSave={canSave} next={next && nextOpen ? { href: lessonHref(next), label: `Next: Lesson ${next.id}` } : null} />
      ) : (
        <section className="ob-card ob-card--outlined gl-v2section gl-v2recordcard" aria-labelledby="your-record">
          <h2 id="your-record" className="ob-h t-section-heading">
            {checkpoint ? `Your record: ${module.recordTitle}` : `What to record: ${module.recordTitle}`}
          </h2>
          {lesson.record && !submitted ? (
            <div className="gl-prose">
              <Blocks blocks={lesson.record} />
            </div>
          ) : null}
          <RecordForm
            key={lesson.id}
            module={module.n}
            recordTitle={module.recordTitle}
            outcomeLabel={module.outcomeLabel}
            groups={groups}
            initial={initial}
            draftSavedAt={record?.draft?.savedAt ?? null}
            canSave={canSave}
            checkpoint={checkpoint}
            files={record?.draft?.files ?? []}
            submission={record?.submission ?? null}
            onward={following?.lessons[0] ? { href: lessonHref(following.lessons[0]), label: `Start Module ${following.n}: ${following.title}` } : null}
            recordHref={`/modules/${module.n}/record`}
          />
        </section>
      )}

      <nav className="gl-v2pager" aria-label="Lessons">
        {previous ? (
          <Link className="ob-btn ob-btn--secondary" href={lessonHref(previous)}>
            Previous: Lesson {previous.id}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          nextOpen ? (
            <Link className="ob-btn ob-btn--secondary" href={lessonHref(next)}>
              Next: Lesson {next.id}
            </Link>
          ) : (
            <p className="ob-p ob-secondary">Lesson {next.id} opens when you submit this module&apos;s answers.</p>
          )
        ) : null}
      </nav>
    </article>
  );
}
