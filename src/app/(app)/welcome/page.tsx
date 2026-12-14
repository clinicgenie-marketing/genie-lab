import Link from "next/link";
import { connection } from "next/server";
import { platform } from "@/lib/content/curriculum";
import { getV2Lesson, lessonHref } from "@/lib/v2/curriculum";
import { getMyCourse } from "@/lib/v2/course";
import { Inlines } from "@/components/content/Inlines";
import { WelcomeAction } from "./WelcomeActions";

export const metadata = { title: "Welcome" };

const STEPS = ["What you will build", "How a lesson works", "How your answers are saved", "Get set up for Module 1"] as const;

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  await connection();
  const requested = Number((await searchParams).step ?? "1");
  const step = Number.isInteger(requested) && requested >= 1 && requested <= STEPS.length ? requested : 1;
  const { view, next } = await getMyCourse();
  const module1 = view.modules[0]!;

  return (
    <div className="gl-welcome">
      <header className="gl-page-head">
        <p className="ob-p t-label-meta gl-eyebrow">{platform.description}</p>
        <h1 className="ob-h t-page-heading">Welcome to {platform.name}</h1>
      </header>

      <nav className="gl-welcome__steps" aria-label="Welcome tour">
        <p className="ob-p t-label-meta" aria-live="polite">
          Step {step} of {STEPS.length}
        </p>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s}>
              <Link href={`/welcome?step=${i + 1}`} aria-current={i + 1 === step ? "step" : undefined}>
                {s}
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      <section className="ob-card ob-card--outlined gl-welcome__card" aria-labelledby="step-title">
        <h2 id="step-title" className="ob-h t-section-heading">
          {STEPS[step - 1]}
        </h2>

        {step === 1 ? (
          <div className="gl-prose">
            <p>
              You will build a website for Saffron Wellness Clinic, a fictional practice client, in VS Code with Claude Code and a browser. The course has {view.moduleCount} modules of four lessons each, and you work through them at your own pace.
            </p>
            <ol>
              {view.modules.map((m) => (
                <li key={m.n}>
                  Module {m.n}: {m.title}
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="gl-prose">
            <p>Every lesson has the same parts. Keep Genie Lab in one half of your screen and VS Code in the other.</p>
            <ol>
              <li>Read the outcome and the starting materials, and the worked example where there is one.</li>
              <li>Follow the practical steps on the practice website, in VS Code and your browser.</li>
              <li>Use the self-check to confirm what you can see for yourself. Only you can see your ticks.</li>
              <li>Add what you found to the module&apos;s record.</li>
            </ol>
            <p>A lesson that is only a demonstration to read ends with Mark as read instead of a record.</p>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="gl-prose">
            <p>Each module has one practical record, which you build up across its lessons. It saves as you type, as a private draft that only you can see.</p>
            <p>In the module&apos;s last lesson you review the whole record and select Submit answers, once. Your supervisor can then read your answers, and the next module opens straight away. Nobody needs to approve them first.</p>
            <p>If a save fails, your answers stay on the page and you can try again. Continue learning on Home always takes you back to where you were.</p>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="gl-prose">
            <p>Module 1&apos;s lessons ask for these materials:</p>
            <dl className="gl-needs">
              {module1.lessons.map((l) => {
                const full = getV2Lesson(l.id);
                return (
                  <div key={l.id} className="gl-needs__item">
                    <dt className="t-label-meta">
                      Lesson {l.id}: {l.title}
                    </dt>
                    <dd className="ob-p">{full ? <Inlines nodes={full.startingMaterials} /> : "Not published yet."}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
        ) : null}

        <div className="gl-welcome__nav">
          {step > 1 ? (
            <Link className="ob-btn ob-btn--secondary ob-btn--large" href={`/welcome?step=${step - 1}`}>
              Back
            </Link>
          ) : (
            <span />
          )}
          {step < STEPS.length ? (
            <Link className="ob-btn ob-btn--primary ob-btn--large" href={`/welcome?step=${step + 1}`}>
              Next
            </Link>
          ) : next.kind === "lesson" ? (
            <WelcomeAction href={lessonHref(next.lesson)} label={`${next.action === "start" ? "Start" : "Continue"} Lesson ${next.lesson.id}`} variant="primary" />
          ) : (
            <WelcomeAction href="/home" label="Go to Home" variant="primary" />
          )}
        </div>
      </section>

      {step < STEPS.length ? (
        <p className="ob-p">
          <WelcomeAction href="/home" label="Skip tour" variant="tertiary" />
        </p>
      ) : (
        <p className="ob-p ob-secondary">You can reopen this tour from Help at any time.</p>
      )}
    </div>
  );
}
