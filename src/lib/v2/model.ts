/**
 * The Version 2 content model: a self-paced course of modules, each with four lessons and
 * one practical record. Built at build time from content/v2 by scripts/build-content.ts.
 *
 * Course -> Module -> Lesson, plus the module's record fields and carry-forward rules.
 */
import type { Block, CheckItem, CodeCounts, Inline } from "../content/model";

/** The curriculum version every Version 2 record is stored against. */
export const V2 = "v2";

/** "reading": a demonstration the learner marks as read. "practical": adds to the module's record. */
export type LessonKind = "reading" | "practical";

export type V2Lesson = {
  id: string;
  slug: string;
  module: number;
  order: number;
  title: string;
  kind: LessonKind;
  outcome: Inline[];
  startingMaterials: Inline[];
  workedExample: Block[] | null;
  steps: { before: Block[]; items: CheckItem[]; after: Block[] };
  selfCheck: { intro: Block[]; items: CheckItem[]; after: Block[] };
  /** What the lesson asks the learner to record, in prose. The fields themselves are on the module. */
  record: Block[] | null;
  /** Shown only when the learner opens it: the prepared follow-up request in Lesson 11.4. */
  followUp: Block[] | null;
  codeCounts: CodeCounts;
};

/** One question or entry in a module's practical record. */
export type V2Field = {
  /** Stable within the module, such as "selected-section". */
  id: string;
  /** The lesson in which the learner fills it in. */
  lesson: string;
  /** The exact wording shown to the learner and stored with the submitted answer. */
  label: string;
  help: string | null;
  kind: "short" | "long";
  required: boolean;
};

/** Submitted values from an earlier module, shown again in a later lesson. */
export type V2Carry = {
  /** The lesson that shows the values. */
  lesson: string;
  fromModule: number;
  fields: string[];
  /** One sentence telling the learner what to do with them. */
  note: string;
};

export type V2LessonSummary = {
  id: string;
  slug: string;
  module: number;
  order: number;
  title: string;
  kind: LessonKind;
  /** False when the lesson's file is missing: shown as "Coming soon". */
  available: boolean;
};

/** One prepared image file, as served, with its pixel size so the page can reserve its space. */
export type V2ImageFile = { src: string; width: number; height: number };

/** A module's photograph: a 4:3 thumbnail for the module list and a 16:9 image for the module's page. */
export type V2ModuleImage = {
  thumb: V2ImageFile;
  cover: V2ImageFile;
  alt: string;
  credit: string;
  /** The page the photograph came from. */
  source: string;
  licence: string;
};

export type V2Module = {
  n: number;
  title: string;
  outcome: string;
  /** Absent when the module has no photograph: the pages then show none. */
  image?: V2ModuleImage;
  /** The name of the module's practical record, such as "Website plan". */
  recordTitle: string;
  /** The label of the submitted outcome when the module gives one, such as "Selected design direction". */
  outcomeLabel: string | null;
  /** The lesson with "Submit answers": the module's last lesson. */
  checkpoint: string;
  fields: V2Field[];
  carry: V2Carry[];
  lessons: V2LessonSummary[];
};

export type V2Model = {
  version: typeof V2;
  title: string;
  modules: V2Module[];
  /** Full lessons for every available lesson, keyed by ID. */
  lessons: Record<string, V2Lesson>;
};
