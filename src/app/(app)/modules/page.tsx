import Link from "next/link";
import { connection } from "next/server";
import { getModule } from "@/lib/v2/curriculum";
import { getMyCourse } from "@/lib/v2/course";
import { dateTime } from "@/lib/v2/format";
import type { ModuleView } from "@/lib/v2/rules";
import { PageHeader } from "@/components/PageHeader";
import { ModuleChip } from "@/components/StatusBadges";
import { ModuleThumb } from "@/components/v2/ModuleImage";
import { ModuleLessonRow } from "@/components/v2/ModuleLessonRow";

export const metadata = { title: "Modules" };

function ModuleCard({ module, current, total }: { module: ModuleView; current: boolean; total: number }) {
  const image = getModule(module.n)?.image;
  const body = (
    <>
      <div className="gl-daycard__head">
        <div className="gl-daycard__titles">
          <p className="ob-p t-label-meta gl-daycard__eyebrow">
            Module {module.n} of {total}
            {current ? " · Current module" : ""}
          </p>
          <h2 id={`module-${module.n}`} className="ob-h t-card-title">
            {module.title}
          </h2>
        </div>
        <ModuleChip state={module.state} />
      </div>

      <p className="ob-p">{module.outcome}</p>
      <p className="ob-p gl-daycard__meta">
        {module.lessons.length} lessons · {module.completeCount} of {module.lessons.length} complete
        {module.submittedAt ? ` · Answers submitted ${dateTime(module.submittedAt)}` : ""}
      </p>
      {module.state === "locked" ? <p className="ob-p gl-daycard__opens">Opens when you submit your answers for Module {module.n - 1}</p> : null}

      <details className="gl-disclosure" open={current}>
        <summary>Lessons in Module {module.n}</summary>
        <ol className="ob-list gl-disclosure__body">
          {module.lessons.map((l) => (
            <ModuleLessonRow key={l.id} lesson={l} checkpoint={l.id === module.checkpoint} />
          ))}
        </ol>
      </details>

      <div className="ob-card__actions">
        <Link className={current ? "ob-btn ob-btn--primary" : "ob-btn ob-btn--secondary"} href={`/modules/${module.n}`}>
          Open Module {module.n}
        </Link>
      </div>
    </>
  );
  return (
    <li>
      <section className={`ob-card gl-daycard${image ? " gl-modcard" : ""}${current ? " ob-card--cyan" : ""}`} aria-labelledby={`module-${module.n}`}>
        {image ? (
          <>
            {/* Only the first thumbnail is on screen when the page opens; the rest load as they come near. */}
            <ModuleThumb image={image} href={`/modules/${module.n}`} eager={module.n === 1} />
            <div className="gl-modcard__body">{body}</div>
          </>
        ) : (
          body
        )}
      </section>
    </li>
  );
}

export default async function ModulesPage() {
  await connection();
  const { view } = await getMyCourse();
  return (
    <>
      <PageHeader
        title="Modules"
        lead={`${view.moduleCount} modules, ${view.lessonCount} lessons. Work through them at your own pace. Each module opens as soon as you submit your answers for the one before it.`}
      />

      {view.complete ? (
        <div className="ob-alert ob-alert--success gl-alert" role="note">
          <span className="ob-glyph" aria-hidden="true">✓</span>
          <div>
            <p className="ob-alert__title">Course complete</p>
            <p className="ob-p">Every lesson and every record you submitted stays open to read.</p>
          </div>
        </div>
      ) : null}

      <section className="ob-card ob-card--cyan gl-stat" aria-labelledby="progress-label">
        <p id="progress-label" className="ob-stat__label ob-p">Lessons complete</p>
        <p className="ob-stat__figure ob-p">{view.lessonsComplete}</p>
        <p className="ob-stat__scope ob-p">of {view.lessonCount} lessons in the course</p>
      </section>

      <ol className="gl-daylist">
        {view.modules.map((m) => (
          <ModuleCard key={m.n} module={m} current={m.n === view.current} total={view.moduleCount} />
        ))}
      </ol>
    </>
  );
}
