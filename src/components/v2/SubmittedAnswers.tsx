import { Paperclip } from "lucide-react";
import type { FileRef } from "@/lib/platform/files";
import type { SubmittedAnswer } from "@/lib/platform/records";

/**
 * Submitted questions and answers, read-only. Each question is shown as it was worded when
 * the learner submitted. `fileHref` decides where screenshots are served from.
 */
export function SubmittedAnswers({ answers, files, fileHref }: { answers: SubmittedAnswer[]; files: FileRef[]; fileHref: (id: string) => string }) {
  return (
    <div className="gl-v2answers">
      <dl>
        {answers.map((a) => (
          <div key={a.fieldId} id={`answer-${a.fieldId}`} className="gl-v2answers__item">
            <dt>
              <span className="ob-meta">Lesson {a.lessonId}</span>
              <span className="gl-v2answers__q">{a.question}</span>
            </dt>
            <dd className="gl-evidence-view__text">{a.answer}</dd>
          </div>
        ))}
      </dl>
      {files.length ? (
        <div className="gl-v2answers__files">
          <p className="ob-p gl-v2answers__q">Screenshots</p>
          <ul className="gl-v2files">
            {files.map((f) => (
              <li key={f.id}>
                <a className="gl-link gl-filelink" href={fileHref(f.id)} target="_blank" rel="noopener noreferrer">
                  <Paperclip size={20} aria-hidden="true" focusable="false" />
                  {f.name}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
