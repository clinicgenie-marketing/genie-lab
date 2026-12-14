/**
 * Parses one Version 2 lesson file. Strict, like the Version 1 parser: any structure it does
 * not recognise throws a ContentError naming the lesson and line, so a mistake in content/v2
 * fails the build instead of rendering wrongly.
 *
 * A lesson file reads:
 *
 *   # Lesson 2.1: Understand the brief
 *   **Outcome:** one sentence
 *   **Starting materials:** what to have open
 *   ## Worked example      (optional)
 *   ## Practical steps     (one numbered list)
 *   ## Self-check          (one bulleted list)
 *   ## What to record      (optional)
 *   ## Follow-up request   (optional; shown when the learner opens it)
 *
 * Runs at build time and in tests. Plain erasable TypeScript, so Node can run it directly.
 */
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import type { Root, RootContent } from "mdast";
import type { Block, CodeCounts, Inline } from "../content/model.ts";
import { checkItems, ContentError, countCode, labelledParagraph, phrasingText, splitAroundOne, toBlocks, type Ctx } from "../content/parse.ts";
import type { LessonKind, V2Lesson } from "./model.ts";

export type V2LessonMeta = { id: string; slug: string; module: number; order: number; kind: LessonKind };

/** The headings a lesson may use, in the order they must appear. */
export const V2_SECTIONS = ["Worked example", "Practical steps", "Self-check", "What to record", "Follow-up request"] as const;
type SectionName = (typeof V2_SECTIONS)[number];

const PREAMBLE = { "Outcome:": "outcome", "Starting materials:": "startingMaterials" } as const;

export function parseV2Lesson(markdown: string, meta: V2LessonMeta): V2Lesson {
  const ctx: Ctx = { id: meta.id };
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown) as Root;
  const [h1, ...rest] = tree.children;

  if (!h1 || h1.type !== "heading" || h1.depth !== 1) throw new ContentError(ctx.id, "the first line is not a level 1 heading", h1?.position?.start.line);
  const titleMatch = /^Lesson (\d+\.\d+): (.+)$/.exec(phrasingText(h1.children).trim());
  if (!titleMatch) throw new ContentError(ctx.id, 'the first line does not read "# Lesson X.Y: Title"', h1.position?.start.line);
  if (titleMatch[1] !== meta.id) throw new ContentError(ctx.id, `the file is headed Lesson ${titleMatch[1]}`, h1.position?.start.line);

  const preamble: RootContent[] = [];
  const sections = new Map<SectionName, { nodes: RootContent[]; line?: number }>();
  let current: { nodes: RootContent[]; line?: number } | null = null;
  let lastIndex = -1;
  for (const node of rest) {
    if (node.type === "heading" && node.depth <= 2) {
      const name = phrasingText(node.children).trim();
      const index = node.depth === 2 ? (V2_SECTIONS as readonly string[]).indexOf(name) : -1;
      if (index < 0) throw new ContentError(ctx.id, `unrecognised heading "${name}"`, node.position?.start.line);
      if (sections.has(name as SectionName)) throw new ContentError(ctx.id, `"${name}" appears twice`, node.position?.start.line);
      if (index < lastIndex) throw new ContentError(ctx.id, `"${name}" is out of order`, node.position?.start.line);
      lastIndex = index;
      current = { nodes: [], line: node.position?.start.line };
      sections.set(name as SectionName, current);
    } else if (current) current.nodes.push(node);
    else preamble.push(node);
  }

  const fields: Partial<Record<(typeof PREAMBLE)[keyof typeof PREAMBLE], Inline[]>> = {};
  for (const node of preamble) {
    const lp = node.type === "paragraph" ? labelledParagraph(node, ctx) : null;
    const key = lp ? PREAMBLE[lp.label as keyof typeof PREAMBLE] : undefined;
    if (!lp || !key) throw new ContentError(ctx.id, "unrecognised content before the first section", node.position?.start.line);
    if (fields[key]) throw new ContentError(ctx.id, `"${lp.label}" appears twice`, node.position?.start.line);
    if (!lp.content.length) throw new ContentError(ctx.id, `"${lp.label}" is empty`, node.position?.start.line);
    fields[key] = lp.content;
  }
  if (!fields.outcome) throw new ContentError(ctx.id, 'missing "**Outcome:**"');
  if (!fields.startingMaterials) throw new ContentError(ctx.id, 'missing "**Starting materials:**"');

  const stepsRaw = sections.get("Practical steps");
  if (!stepsRaw) throw new ContentError(ctx.id, 'missing the "Practical steps" section');
  const checkRaw = sections.get("Self-check");
  if (!checkRaw) throw new ContentError(ctx.id, 'missing the "Self-check" section');
  const prose = (name: SectionName): Block[] | null => {
    const s = sections.get(name);
    if (!s) return null;
    if (!s.nodes.length) throw new ContentError(ctx.id, `"${name}" is empty`, s.line);
    return toBlocks(s.nodes, ctx);
  };
  const record = prose("What to record");
  if (meta.kind === "practical" && !record) throw new ContentError(ctx.id, 'a practical lesson needs a "What to record" section');
  if (meta.kind === "reading" && record) throw new ContentError(ctx.id, 'a reading-only lesson has no record, so it cannot have "What to record"');

  const steps = splitAroundOne(stepsRaw.nodes, (n) => n.type === "list" && Boolean(n.ordered), ctx, "numbered list of practical steps", stepsRaw.line);
  const check = splitAroundOne(checkRaw.nodes, (n) => n.type === "list" && !n.ordered, ctx, "bulleted list of self-check items", checkRaw.line);

  const lesson: V2Lesson = {
    id: meta.id,
    slug: meta.slug,
    module: meta.module,
    order: meta.order,
    title: titleMatch[2]!.trim(),
    kind: meta.kind,
    outcome: fields.outcome,
    startingMaterials: fields.startingMaterials,
    workedExample: prose("Worked example"),
    steps: { before: toBlocks(steps.before, ctx), items: checkItems(steps.list, "s", ctx), after: toBlocks(steps.after, ctx) },
    selfCheck: { intro: toBlocks(check.before, ctx), items: checkItems(check.list, "c", ctx), after: toBlocks(check.after, ctx) },
    record,
    followUp: prose("Follow-up request"),
    codeCounts: { prompt: 0, command: 0, example: 0, template: 0, plain: 0 } satisfies CodeCounts,
  };
  countCode(lessonBlocks(lesson), lesson.codeCounts);
  return lesson;
}

/** Every block in a lesson, for counting and collecting its prompts and commands. */
export function lessonBlocks(lesson: V2Lesson): Block[] {
  return [
    ...(lesson.workedExample ?? []),
    ...lesson.steps.before,
    ...lesson.steps.items.flatMap((s) => s.children),
    ...lesson.steps.after,
    ...lesson.selfCheck.intro,
    ...lesson.selfCheck.items.flatMap((s) => s.children),
    ...lesson.selfCheck.after,
    ...(lesson.record ?? []),
    ...(lesson.followUp ?? []),
  ];
}
