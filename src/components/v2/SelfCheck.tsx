"use client";

import { useState } from "react";
import type { CheckItem } from "@/lib/content/model";
import { saveSelfCheck } from "@/lib/actions/records";
import { Blocks } from "../content/Blocks";
import { Inlines } from "../content/Inlines";

/**
 * The lesson's self-check: observable checks the learner ticks for themselves. Ticks are
 * saved privately and are never part of what an admin sees.
 */
export function SelfCheck({ lessonId, items, ticked, canSave, frozen }: { lessonId: string; items: CheckItem[]; ticked: string[]; canSave: boolean; frozen: boolean }) {
  const [done, setDone] = useState(() => new Set(ticked));
  const [error, setError] = useState<string | null>(null);

  async function toggle(id: string, checked: boolean) {
    const before = done;
    const next = new Set(done);
    if (checked) next.add(id);
    else next.delete(id);
    setDone(next);
    setError(null);
    try {
      const r = await saveSelfCheck(lessonId, id, checked);
      if (!r.ok) {
        setDone(before);
        setError(r.error);
      }
    } catch {
      setDone(before);
      setError("We couldn't save that tick. Check your connection, then try again.");
    }
  }

  return (
    <div className="gl-v2check">
      <p className="ob-p t-label-meta ob-secondary">
        {frozen ? "Your ticks from before you submitted." : `${done.size} of ${items.length} checked. Only you can see your ticks.`}
      </p>
      <ul className="gl-steps">
        {items.map((item, i) => {
          const [first, ...rest] = item.children;
          const label = first?.type === "paragraph" ? first.children : null;
          const id = `check-${lessonId.replace(".", "-")}-${item.id}`;
          return (
            <li key={item.id} className="gl-step">
              <div className="ob-check">
                <input type="checkbox" id={id} checked={done.has(item.id)} disabled={!canSave || frozen} onChange={(e) => void toggle(item.id, e.target.checked)} />
                <label htmlFor={id}>{label ? <Inlines nodes={label} /> : `Check ${i + 1}`}</label>
              </div>
              {(label ? rest : item.children).length ? (
                <div className="gl-prose gl-prose--compact gl-step__more">
                  <Blocks blocks={label ? rest : item.children} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="ob-p ob-error-text gl-save--error" role="alert">
        {error ? (
          <>
            <span className="ob-glyph" aria-hidden="true">!</span>
            {error}
          </>
        ) : null}
      </p>
    </div>
  );
}
