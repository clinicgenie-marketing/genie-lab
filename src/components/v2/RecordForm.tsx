"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { addScreenshot, removeScreenshot, saveRecordDraft, submitRecord } from "@/lib/actions/records";
import type { FileRef } from "@/lib/platform/files";
import type { RecordSubmission } from "@/lib/platform/records";
import { dateTime, timeOnly } from "@/lib/v2/format";
import type { SubmitProblem } from "@/lib/v2/rules";
import { SubmittedAnswers } from "./SubmittedAnswers";

export type RecordField = { id: string; label: string; help: string | null; kind: "short" | "long"; required: boolean };
export type RecordGroup = { lessonId: string; title: string; href: string; fields: RecordField[] };

type Save = { state: "idle" } | { state: "saving" } | { state: "saved"; at: string } | { state: "failed"; message: string };
type Done = { submittedAt: string; nextModule: { n: number; title: string; href: string } | null; courseComplete: boolean };

/** How long after the last keystroke a draft is saved. */
const AUTOSAVE_MS = 900;
const SUBMIT_FAILED = "We couldn't submit your answers. They are still here. Check your connection, then try again.";

/**
 * A module's practical record, or the part of it that one lesson fills in.
 *
 * While it is a draft: every edit is saved automatically and privately, and the form says
 * whether it is saving, saved or failed. At the module's checkpoint it shows the whole
 * record, optional screenshots and "Submit answers". Once submitted it is read-only.
 */
export function RecordForm({
  module,
  recordTitle,
  outcomeLabel,
  groups,
  initial,
  draftSavedAt,
  canSave,
  checkpoint,
  files: initialFiles,
  submission,
  onward,
  recordHref,
}: {
  module: number;
  recordTitle: string;
  outcomeLabel: string | null;
  groups: RecordGroup[];
  initial: Record<string, string>;
  draftSavedAt: string | null;
  canSave: boolean;
  /** True on the module's last lesson: shows the whole record, screenshots and "Submit answers". */
  checkpoint: boolean;
  files: FileRef[];
  submission: RecordSubmission | null;
  /** Where to go once the module is submitted: the next module, or null after the last one. */
  onward: { href: string; label: string } | null;
  recordHref: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [save, setSave] = useState<Save>(draftSavedAt ? { state: "saved", at: draftSavedAt } : { state: "idle" });
  const [problems, setProblems] = useState<SubmitProblem[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [files, setFiles] = useState(initialFiles);
  const [upload, setUpload] = useState<{ state: "idle" } | { state: "uploading"; name: string } | { state: "failed"; message: string }>({ state: "idle" });
  const [unsaved, setUnsaved] = useState(false);

  // Edits not yet stored, by field, with the time each was made.
  const pending = useRef<Record<string, { value: string; rev: number }>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const submitBusy = useRef(false);
  const closed = useRef(Boolean(submission));
  const summaryRef = useRef<HTMLDivElement>(null);
  const focusSummary = useRef(false);
  const doneRef = useRef<HTMLDivElement>(null);

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (closed.current || inFlight.current) return;
    const batch = { ...pending.current };
    const ids = Object.keys(batch);
    if (!ids.length) return;
    inFlight.current = true;
    setSave({ state: "saving" });
    let failed: string | null = null;
    try {
      const r = await saveRecordDraft(module, { answers: Object.fromEntries(ids.map((id) => [id, batch[id]!.value])), rev: Math.max(...ids.map((id) => batch[id]!.rev)) });
      if (!r.ok) failed = r.error;
      else if (r.state === "submitted") {
        // Submitted from another tab or an earlier click: nothing more to save here.
        closed.current = true;
        pending.current = {};
        setUnsaved(false);
        setSave({ state: "idle" });
        router.refresh();
      } else {
        // Keep anything typed while the save was on its way.
        for (const id of ids) if (pending.current[id]?.rev === batch[id]!.rev) delete pending.current[id];
        setSave({ state: "saved", at: r.savedAt });
      }
    } catch {
      failed = "We couldn't save your draft. Your answers are still on this page.";
    }
    inFlight.current = false;
    if (failed) setSave({ state: "failed", message: failed });
    const left = Object.keys(pending.current).length > 0;
    setUnsaved(left);
    if (left && !failed && !closed.current) timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
  }, [module, router]);

  // Warn before leaving while an edit is not yet stored.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  // After a submit that found gaps, move to the summary once it is on the page.
  useEffect(() => {
    if (!focusSummary.current || !problems.length) return;
    focusSummary.current = false;
    summaryRef.current?.focus();
  }, [problems]);

  function edit(id: string, value: string) {
    setValues((v) => ({ ...v, [id]: value }));
    setProblems((list) => list.filter((p) => p.target !== `field-${id}`));
    if (!canSave) return;
    pending.current[id] = { value, rev: Date.now() };
    setUnsaved(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
  }

  async function onSubmit() {
    // One submission at a time, however many times the button is pressed.
    if (submitBusy.current || closed.current) return;
    submitBusy.current = true;
    setSubmitting(true);
    setSubmitError(null);
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    try {
      const r = await submitRecord(module, values);
      if (r.ok) {
        closed.current = true;
        pending.current = {};
        setUnsaved(false);
        setProblems([]);
        setDone({ submittedAt: r.submittedAt, nextModule: r.nextModule, courseComplete: r.courseComplete });
        router.refresh();
      } else if ("problems" in r && r.problems?.length) {
        // What was entered has been stored with the draft.
        pending.current = {};
        setUnsaved(false);
        focusSummary.current = true;
        setProblems(r.problems);
      } else setSubmitError(r.error);
    } catch {
      setSubmitError(SUBMIT_FAILED);
    }
    submitBusy.current = false;
    setSubmitting(false);
  }

  async function onUpload(file: File) {
    setUpload({ state: "uploading", name: file.name });
    const form = new FormData();
    form.set("file", file);
    try {
      const r = await addScreenshot(module, form);
      if (r.ok) {
        setFiles(r.files);
        setUpload({ state: "idle" });
      } else setUpload({ state: "failed", message: r.error });
    } catch {
      setUpload({ state: "failed", message: `We couldn't upload ${file.name}. Check your connection, then try again.` });
    }
  }

  async function onRemove(id: string) {
    try {
      const r = await removeScreenshot(module, id);
      if (r.ok) setFiles(r.files);
      else setUpload({ state: "failed", message: r.error });
    } catch {
      setUpload({ state: "failed", message: "We couldn't remove that screenshot. Check your connection, then try again." });
    }
  }

  const shownIds = new Set(groups.flatMap((g) => g.fields.map((f) => f.id)));
  const submittedAt = submission?.submittedAt ?? done?.submittedAt ?? null;

  // ---------- Submitted: read-only ----------
  if (submittedAt) {
    const answers = submission
      ? submission.answers.filter((a) => shownIds.has(a.fieldId))
      : groups.flatMap((g) => g.fields.filter((f) => values[f.id]?.trim()).map((f) => ({ fieldId: f.id, lessonId: g.lessonId, question: f.label, answer: values[f.id]!.trim() })));
    const next = done ? (done.nextModule ? { href: done.nextModule.href, label: `Start Module ${done.nextModule.n}: ${done.nextModule.title}` } : null) : onward;
    const finished = done ? done.courseComplete : !onward;
    return (
      <div className="gl-v2record">
        <div ref={doneRef} tabIndex={-1} className="ob-alert ob-alert--success gl-v2done" role="status">
          <span className="ob-glyph" aria-hidden="true">✓</span>
          <div>
            <p className="ob-alert__title">{done ? "Answers submitted" : "Submitted"}</p>
            <p className="ob-p">
              {recordTitle} submitted on {dateTime(submittedAt)}. Module {module} is complete{finished ? ", and so is the course." : "."} Your supervisor can now read these answers.
            </p>
            <div className="ob-card__actions">
              {next ? (
                <Link className="ob-btn ob-btn--primary" href={next.href}>
                  {next.label}
                </Link>
              ) : (
                <Link className="ob-btn ob-btn--primary" href="/home">
                  Course complete: go to Home
                </Link>
              )}
              <Link className="ob-btn ob-btn--tertiary" href={recordHref}>
                View the whole record
              </Link>
            </div>
          </div>
        </div>
        {outcomeLabel && checkpoint ? <p className="ob-p gl-v2record__outcome">{outcomeLabel}</p> : null}
        <SubmittedAnswers answers={answers} files={checkpoint ? (submission?.files ?? files) : []} fileHref={(id) => `/files/${id}`} />
      </div>
    );
  }

  // ---------- Draft: editable ----------
  return (
    <form
      className="gl-v2record"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (checkpoint) void onSubmit();
      }}
    >
      {!canSave ? <p className="ob-p ob-alert ob-alert--info">Your answers can&apos;t be saved because you&apos;re not signed in.</p> : null}

      {problems.length ? (
        <div ref={summaryRef} tabIndex={-1} className="ob-alert ob-alert--error gl-error-summary" role="alert" aria-labelledby="problems-title">
          <span className="ob-glyph" aria-hidden="true">!</span>
          <div>
            <p id="problems-title" className="ob-alert__title">
              Some entries need attention before you can submit
            </p>
            <p className="ob-p">Nothing has been lost: what you entered is saved in your draft.</p>
            <ul className="gl-bullets">
              {problems.map((p) => (
                <li key={p.target}>
                  {p.target.startsWith("lesson-") ? (
                    <a className="gl-link" href={`/modules/${module}/${p.target.slice(7)}`}>
                      {p.message}
                    </a>
                  ) : (
                    // Go to the entry itself and put the cursor in it, not only scroll to it.
                    <a
                      className="gl-link"
                      href={`#input-${p.target.slice(6)}`}
                      onClick={(e) => {
                        const input = document.getElementById(`input-${p.target.slice(6)}`);
                        if (!input) return;
                        e.preventDefault();
                        input.focus();
                        input.scrollIntoView({ block: "center" });
                      }}
                    >
                      {p.message}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {groups.map((g) => (
        <fieldset key={g.lessonId} className="gl-v2record__group">
          {groups.length > 1 ? (
            <legend className="gl-v2record__legend">
              <span className="ob-meta">Lesson {g.lessonId}</span> {g.title}
            </legend>
          ) : (
            <legend className="sr-only">
              Lesson {g.lessonId}: {g.title}
            </legend>
          )}
          {g.fields.map((f) => {
            const problem = problems.find((p) => p.target === `field-${f.id}`);
            const inputId = `input-${f.id}`;
            const describedBy = [f.help ? `help-${f.id}` : null, problem ? `err-${f.id}` : null].filter(Boolean).join(" ") || undefined;
            const common = {
              id: inputId,
              className: "ob-input",
              value: values[f.id] ?? "",
              "aria-describedby": describedBy,
              "aria-invalid": problem ? true : undefined,
              "aria-required": f.required || undefined,
              onBlur: () => void flush(),
            } as const;
            return (
              <div key={f.id} id={`field-${f.id}`} className="ob-field gl-field gl-v2field">
                <label className="ob-label" htmlFor={inputId}>
                  {f.label} <span className="ob-req">({f.required ? "required" : "optional"})</span>
                </label>
                {f.help ? (
                  <p className="ob-help" id={`help-${f.id}`}>
                    {f.help}
                  </p>
                ) : null}
                {problem ? (
                  <p id={`err-${f.id}`} className="ob-error-text">
                    <span className="ob-glyph" aria-hidden="true">!</span>
                    {problem.message}
                  </p>
                ) : null}
                {f.kind === "long" ? (
                  <textarea {...common} rows={5} maxLength={20000} onChange={(e) => edit(f.id, e.target.value)} />
                ) : (
                  <input {...common} type="text" autoComplete="off" maxLength={500} onChange={(e) => edit(f.id, e.target.value)} />
                )}
              </div>
            );
          })}
        </fieldset>
      ))}

      <div className="gl-v2save">
        <p className="ob-p t-label-meta gl-save" role="status">
          {save.state === "saving"
            ? "Saving…"
            : save.state === "saved"
              ? unsaved
                ? "Changes not saved yet…"
                : `Draft saved at ${timeOnly(save.at)}. Only you can see it until you submit.`
              : save.state === "idle"
                ? unsaved
                  ? "Changes not saved yet…"
                  : "Your answers save automatically as a private draft."
                : null}
        </p>
        {save.state === "failed" ? (
          <div className="ob-alert ob-alert--error gl-v2save__failed" role="alert">
            <span className="ob-glyph" aria-hidden="true">!</span>
            <div>
              <p className="ob-alert__title">Draft not saved</p>
              <p className="ob-p">{save.message}</p>
              <div className="ob-card__actions">
                <button type="button" className="ob-btn ob-btn--secondary" onClick={() => void flush()}>
                  Try saving again
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {checkpoint ? (
        <>
          <div className="ob-field gl-field gl-v2shots">
            <label className="ob-label" htmlFor={`shots-${module}`}>
              Screenshots <span className="ob-req">(optional)</span>
            </label>
            <p className="ob-help" id={`shots-help-${module}`}>
              Screenshots can support your answers. PNG, JPG, WebP or GIF, up to 10 MB each. Each one uploads as soon as you choose it.
            </p>
            {files.length ? (
              <ul className="gl-v2files">
                {files.map((f) => (
                  <li key={f.id} className="gl-filechip">
                    <Paperclip size={20} aria-hidden="true" focusable="false" />
                    <a className="gl-link" href={`/files/${f.id}`} target="_blank" rel="noopener noreferrer">
                      {f.name}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    <button type="button" className="ob-btn ob-btn--tertiary" onClick={() => void onRemove(f.id)}>
                      <X size={20} aria-hidden="true" focusable="false" />
                      Remove<span className="sr-only"> {f.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <input
              id={`shots-${module}`}
              type="file"
              className="gl-fileinput"
              accept=".png,.jpg,.jpeg,.webp,.gif"
              aria-describedby={`shots-help-${module}`}
              disabled={!canSave || upload.state === "uploading"}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void onUpload(f);
              }}
            />
            <p className="ob-p t-label-meta gl-upload-status" role="status">
              {upload.state === "uploading" ? `Uploading ${upload.name}…` : null}
            </p>
            {upload.state === "failed" ? (
              <p className="ob-error-text" role="alert">
                <span className="ob-glyph" aria-hidden="true">!</span>
                {upload.message}
              </p>
            ) : null}
          </div>

          {submitError ? (
            <div className="ob-alert ob-alert--error" role="alert">
              <span className="ob-glyph" aria-hidden="true">!</span>
              <div>
                <p className="ob-alert__title">Answers not submitted</p>
                <p className="ob-p">{submitError}</p>
                <div className="ob-card__actions">
                  <button type="button" className="ob-btn ob-btn--secondary" disabled={submitting} onClick={() => void onSubmit()}>
                    Try again
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <div className="gl-evidence__actions">
            <button type="submit" className="ob-btn ob-btn--primary ob-btn--large" disabled={!canSave || submitting} aria-busy={submitting || undefined}>
              {submitting ? "Submitting…" : "Submit answers"}
            </button>
            <p className="ob-p ob-secondary gl-v2record__note">You submit once. After that, your answers are final and your supervisor can read them.</p>
          </div>
        </>
      ) : (
        <p className="ob-p ob-secondary">
          You submit the whole record at the end of the module.{" "}
          <Link className="gl-link" href={recordHref}>
            See the whole record so far
          </Link>
          .
        </p>
      )}
    </form>
  );
}
