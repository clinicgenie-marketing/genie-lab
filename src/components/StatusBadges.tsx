import { Check, FilePen, FileCheck, Circle, CircleCheck, CircleDashed, Clock, Hourglass, Lock, LockOpen, Minus, PenLine, type LucideIcon } from "lucide-react";
import type { DayAccess, LessonProgressStatus } from "@/lib/schedule";

/**
 * Three kinds of status, kept apart (docs/DECISIONS.md, decision 3). Each pairs an icon with
 * a word; colour only supports the word. They differ by fill, outline and icon:
 *   Lesson progress  filled pill, round icons
 *   Review decision  outlined tag
 *   Day access       icon and word, no container
 */

const iconProps = { size: 20, "aria-hidden": true, focusable: false } as const;

function Badge({ className, icon: Icon, label }: { className: string; icon: LucideIcon; label: string }) {
  return (
    <span className={className}>
      <Icon {...iconProps} />
      {label}
    </span>
  );
}

const PROGRESS: Record<LessonProgressStatus, { label: string; icon: LucideIcon; variant: string }> = {
  locked: { label: "Locked", icon: Lock, variant: "" },
  not_started: { label: "Not started", icon: Circle, variant: "" },
  in_progress: { label: "In progress", icon: CircleDashed, variant: "ob-badge--progress" },
  complete: { label: "Complete", icon: CircleCheck, variant: "ob-badge--complete" },
};

export function ProgressBadge({ status }: { status: LessonProgressStatus }) {
  const p = PROGRESS[status];
  return <Badge className={`ob-badge gl-badge ${p.variant}`} icon={p.icon} label={p.label} />;
}

export type ReviewDecision = "not_submitted" | "awaiting_review" | "changes_requested" | "accepted";

const REVIEW: Record<ReviewDecision, { label: string; icon: LucideIcon; variant: string }> = {
  not_submitted: { label: "Not submitted", icon: Minus, variant: "" },
  awaiting_review: { label: "Awaiting review", icon: Hourglass, variant: "ob-badge--awaiting" },
  changes_requested: { label: "Changes requested", icon: PenLine, variant: "ob-badge--changes" },
  accepted: { label: "Accepted", icon: Check, variant: "ob-badge--accepted" },
};

export function ReviewTag({ decision }: { decision: ReviewDecision }) {
  const r = REVIEW[decision];
  return <Badge className={`ob-badge gl-badge gl-tag ${r.variant}`} icon={r.icon} label={r.label} />;
}

const DAY: Record<DayAccess, { label: string; icon: LucideIcon }> = {
  locked: { label: "Locked", icon: Lock },
  open: { label: "Open", icon: LockOpen },
  done: { label: "Done", icon: Check },
};

export function DayChip({ access }: { access: DayAccess }) {
  const d = DAY[access];
  return <Badge className={`ob-badge gl-badge gl-chip gl-chip--${access}`} icon={d.icon} label={d.label} />;
}

const MODULE: Record<"locked" | "open" | "complete", { label: string; icon: LucideIcon; chip: DayAccess }> = {
  locked: { label: "Locked", icon: Lock, chip: "locked" },
  open: { label: "Open", icon: LockOpen, chip: "open" },
  complete: { label: "Complete", icon: Check, chip: "done" },
};

/** Version 2 module access: opens when the module before it is submitted. Same treatment as day access. */
export function ModuleChip({ state }: { state: "locked" | "open" | "complete" }) {
  const m = MODULE[state];
  return <Badge className={`ob-badge gl-badge gl-chip gl-chip--${m.chip}`} icon={m.icon} label={m.label} />;
}

/** Availability, a separate dimension: a lesson whose file is missing. Never "Locked". */
export function ComingSoonBadge() {
  return <Badge className="ob-badge gl-badge ob-badge--soon" icon={Clock} label="Coming soon" />;
}

/** Submission (decision 6): whether evidence has been sent. Separate from the review decision. */
export function SubmissionBadge({ state }: { state: "draft" | "submitted" }) {
  return state === "submitted" ? (
    <Badge className="ob-badge gl-badge ob-badge--submitted" icon={FileCheck} label="Submitted" />
  ) : (
    <Badge className="ob-badge gl-badge ob-badge--draft" icon={FilePen} label="Draft" />
  );
}
