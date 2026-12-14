"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { markLessonRead } from "@/lib/actions/records";
import { dateTime } from "@/lib/v2/format";

/** "Mark as read" for a reading-only demonstration. Marking it completes the lesson. */
export function MarkAsRead({ lessonId, readAt, canSave, next }: { lessonId: string; readAt: string | null; canSave: boolean; next: { href: string; label: string } | null }) {
  const router = useRouter();
  const [at, setAt] = useState(readAt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function mark() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await markLessonRead(lessonId);
      if (r.ok) {
        setAt(r.readAt);
        router.refresh();
      } else setError(r.error);
    } catch {
      setError("We couldn't save that. Check your connection, then try again.");
    }
    setBusy(false);
  }

  return (
    <section className="ob-card ob-card--outlined gl-v2read" aria-labelledby="read-title">
      <h2 id="read-title" className="ob-h t-card-title">
        Finish this lesson
      </h2>
      {at ? (
        <>
          <p className="ob-p" role="status">
            Marked as read on {dateTime(at)}. This lesson is complete.
          </p>
          {next ? (
            <div className="ob-card__actions">
              <Link className="ob-btn ob-btn--primary" href={next.href}>
                {next.label}
              </Link>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <p className="ob-p">This lesson is a demonstration to read. There is nothing to submit.</p>
          <div className="ob-card__actions">
            <button type="button" className="ob-btn ob-btn--primary" disabled={!canSave || busy} aria-busy={busy || undefined} onClick={() => void mark()}>
              {busy ? "Saving…" : "Mark as read"}
            </button>
          </div>
          {!canSave ? <p className="ob-p ob-secondary">Your progress can&apos;t be saved because you&apos;re not signed in.</p> : null}
        </>
      )}
      <p className="ob-p ob-error-text gl-save--error" role="alert">
        {error ? (
          <>
            <span className="ob-glyph" aria-hidden="true">!</span>
            {error}
          </>
        ) : null}
      </p>
    </section>
  );
}
