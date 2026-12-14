import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { course, getV2Lesson, neighbours } from "@/lib/v2/curriculum";

/**
 * The module headings and lesson IDs of INTERN_ONBOARDING_V2.md, the agreed reference.
 * The stored curriculum, and so the dashboard and navigation built from it, must match.
 */
const SPEC: [string, string[]][] = [
  ["Run a website and make your first change", ["See the workflow once", "Open and run the project", "Find the hero before editing", "Make one verified change"]],
  ["Turn a brief into a website plan", ["Understand the brief", "Choose useful references", "Map the pages and journey", "Outline the homepage"]],
  ["Turn a section plan into a design direction", ["Write the section brief", "Explore two layouts", "Create and refine a mock-up", "Record the selected direction"]],
  ["Prepare the project and write the build prompt", ["Inspect the project", "Find the applicable instructions", "Gather references", "Test the prompt"]],
  ["Build, inspect and refine one section", ["Run the build prompt", "Compare the result", "Refine a discrepancy", "Save the checkpoint"]],
  ["Build a coherent homepage", ["Map remaining work", "Build remaining sections", "Review the page in sequence", "Test the journey"]],
  ["Build supporting pages and test a visitor journey", ["Choose the journey", "Build the first supporting page", "Reuse related layouts", "Test from the homepage"]],
  ["Build interactive features and handle data", ["Define the interaction", "Build the form and feedback", "Decide what is saved", "Test failure and retry"]],
  ["Test the website, diagnose issues and verify fixes", ["Design a checklist", "Review manually", "Reproduce and fix an issue", "Repeat a check with Playwright"]],
  ["Prepare for staging and handover", ["Identify the version", "Check the production build", "Verify staging", "Rehearse handover"]],
  ["Complete an independent change request", ["Interpret the request", "Plan and implement", "Verify delivery", "Hand over and respond"]],
];

const OUTCOMES = [
  "Open a supplied project, change one heading and verify what changed.",
  "Plan the same practice website around a visitor's goal.",
  "Develop one section from its brief into a reference someone can build.",
  "Turn the design into a scoped instruction grounded in the actual project.",
  "Translate the checked prompt into a verified Git checkpoint.",
  "Extend the verified section into a complete responsive homepage.",
  "Enable one complete visitor journey beyond the homepage.",
  "Implement a form and explain what happens to user input throughout its lifecycle.",
  "Build a repeatable test from a visitor goal and verify a correction.",
  "Deliver a verified practice staging version another person can review.",
  "Take a fresh request from brief to verified staging change and respond to feedback independently.",
];

/** The self-review questions the specification words exactly, by module. */
const SELF_REVIEW: Record<number, string[]> = {
  1: ["What instruction did you give Claude, and where did the heading change?", "What did you check in the browser and Git diff, and did you find anything unexpected?"],
  4: ["What did Claude understand correctly, and what did you clarify?"],
  5: ["What did you check on desktop and mobile, and what did you observe?", "What correction did you make, if any, and which Git checkpoint contains the verified version?"],
  6: ["What did the whole-page review reveal that was difficult to see in isolation?", "Which visitor actions did you verify, what is pending and which checkpoint contains the reviewed homepage?"],
  7: ["Which links did you follow and what confirmed that the visitor reached their goal on both layouts?", "Which layout or component did you reuse and what did you check on another page?"],
  8: ["What was saved as a draft and on submission, and how did you verify visibility?", "What happened when submission failed and what did you observe after retrying?"],
  9: ["Which issue did you investigate and what did you observe before and after the fix?", "Which check did you automate and what did you inspect yourself?"],
  10: ["Which version did you deploy and what did you verify at the staging URL?", "What should a reviewer test first and what limitation should they know about?"],
  11: ["What were your acceptance criteria and what staging observations showed each was met?", "What did the follow-up cause you to inspect, change or retest?"],
};

describe("Version 2 curriculum against the specification", () => {
  it("has 11 modules of four lessons, 44 unique lessons, in the specified order", () => {
    expect(course.version).toBe("v2");
    expect(course.modules.map((m) => m.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(course.modules.map((m) => [m.title, m.lessons.map((l) => l.title)])).toEqual(SPEC);
    const ids = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    expect(ids).toEqual(SPEC.flatMap((_, i) => [1, 2, 3, 4].map((o) => `${i + 1}.${o}`)));
    expect(new Set(ids).size).toBe(44);
    expect(new Set(course.modules.flatMap((m) => m.lessons.map((l) => l.slug))).size).toBe(44);
  });

  it("uses each module's outcome as written", () => {
    expect(course.modules.map((m) => m.outcome)).toEqual(OUTCOMES);
  });

  it("asks the specification's self-review questions word for word", () => {
    for (const [n, questions] of Object.entries(SELF_REVIEW)) {
      const labels = course.modules[Number(n) - 1]!.fields.map((f) => f.label);
      for (const q of questions) expect(labels, `Module ${n}`).toContain(q);
    }
  });

  it("keeps the named records: website plan, section design record, QA record", () => {
    const m2 = course.modules[1]!;
    expect(m2.recordTitle).toBe("Website plan");
    expect(m2.fields.map((f) => f.label)).toEqual(["Audience statement", "Reference choices", "Sitemap", "Journey", "Homepage outline", "Selected section"]);
    const m3 = course.modules[2]!;
    expect(m3.recordTitle).toBe("Section design record");
    expect(m3.outcomeLabel).toBe("Selected design direction");
    expect(m3.fields.map((f) => f.label)).toEqual(["Section brief", "Options", "Rationale", "Mock-up reference", "Revision", "Build notes"]);
    const m4 = course.modules[3]!;
    expect(m4.fields.map((f) => f.label)).toEqual(expect.arrayContaining(["Design reference", "Project paths", "Checked prompt"]));
    const m9 = course.modules[8]!;
    expect(m9.recordTitle).toBe("QA record");
    expect(m9.fields.map((f) => f.label)).toEqual(expect.arrayContaining(["QA record: steps", "QA record: expected result", "QA record: actual result", "QA record: outcome"]));
  });

  it("has one practical record and one checkpoint per module, at its last lesson", () => {
    for (const m of course.modules) {
      expect(m.checkpoint, `Module ${m.n}`).toBe(`${m.n}.4`);
      expect(m.fields.length, `Module ${m.n}`).toBeGreaterThan(0);
      for (const l of m.lessons.filter((l) => l.kind === "practical")) expect(m.fields.some((f) => f.lesson === l.id), `Lesson ${l.id} adds to the record`).toBe(true);
      for (const f of m.fields) expect(m.lessons.find((l) => l.id === f.lesson)?.kind, `${f.id}`).toBe("practical");
    }
    expect(course.modules.flatMap((m) => m.lessons).filter((l) => l.kind === "reading").map((l) => l.id)).toEqual(["1.1"]);
  });

  it("carries each module's output into the next one", () => {
    for (const m of course.modules.slice(1)) {
      expect(m.carry.some((c) => c.fromModule === m.n - 1), `Module ${m.n} reuses Module ${m.n - 1}`).toBe(true);
      for (const c of m.carry) {
        expect(c.fromModule).toBeLessThan(m.n);
        const source = course.modules[c.fromModule - 1]!;
        for (const id of c.fields) expect(source.fields.some((f) => f.id === id), `${c.lesson} from ${id}`).toBe(true);
      }
    }
    const into = (lesson: string) => course.modules.flatMap((m) => m.carry).filter((c) => c.lesson === lesson).flatMap((c) => c.fields);
    expect(into("3.1")).toContain("selected-section");
  });

  it("links every lesson to the one before and after it, across modules", () => {
    const ids = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    ids.forEach((id, i) => {
      const { previous, next } = neighbours(id);
      expect(previous?.id).toBe(ids[i - 1]);
      expect(next?.id).toBe(ids[i + 1]);
    });
  });
});

describe("published Version 2 lessons", () => {
  const published = course.modules.flatMap((m) => m.lessons).filter((l) => l.available);

  it("each has an outcome, starting materials, practical steps and a self-check", () => {
    for (const s of published) {
      const l = getV2Lesson(s.id)!;
      expect(l.title).toBe(s.title);
      expect(l.outcome.length, `${s.id} outcome`).toBeGreaterThan(0);
      expect(l.startingMaterials.length, `${s.id} starting materials`).toBeGreaterThan(0);
      expect(l.steps.items.length, `${s.id} steps`).toBeGreaterThanOrEqual(3);
      expect(l.selfCheck.items.length, `${s.id} self-check`).toBeGreaterThanOrEqual(2);
      expect(Boolean(l.record), `${s.id} record`).toBe(s.kind === "practical");
    }
  });

  it("names Submit answers only at each module's checkpoint, and Mark as read only in reading lessons", () => {
    for (const s of published) {
      const text = readFileSync(join(process.cwd(), "content/v2/lessons", `lesson-${s.id}.md`), "utf8");
      const m = course.modules[s.module - 1]!;
      expect(text.includes("**Submit answers**"), `${s.id} Submit answers`).toBe(s.id === m.checkpoint);
      expect(text.includes("**Mark as read**"), `${s.id} Mark as read`).toBe(s.kind === "reading");
    }
  });

  it("puts the supplied worked examples and the prepared follow-up where the specification places them", () => {
    const expected: Record<string, "workedExample" | "followUp"> = { "1.1": "workedExample", "3.2": "workedExample", "4.4": "workedExample", "8.3": "workedExample", "9.1": "workedExample", "10.3": "workedExample", "11.4": "followUp" };
    for (const [id, part] of Object.entries(expected)) {
      const l = getV2Lesson(id);
      expect(l![part], `${id} ${part}`).not.toBeNull();
    }
    const text = (id: string) => readFileSync(join(process.cwd(), "content/v2/lessons", `lesson-${id}.md`), "utf8");
    expect(text("11.1")).toContain("Help mobile visitors reach the relevant outlet directly from a service page. Use the existing site design and approved location information.");
    expect(text("11.4")).toContain("A second service using the same template is offered at a different outlet. Verify the destination from each page.");
    expect(text("4.4")).toContain("Flag inaccessible references. Stop after the plan.");
    expect(published).toHaveLength(44);
  });

  it("is written in UK English", () => {
    const american = /\b(color|colors|center|centered|organize|organized|behavior|recognize|analyze|customize|program\b(?! ))|\bgotten\b|\bfavorite\b/i;
    for (const s of published) {
      const text = readFileSync(join(process.cwd(), "content/v2/lessons", `lesson-${s.id}.md`), "utf8");
      expect(text.match(american)?.[0], `${s.id}`).toBeUndefined();
    }
  });
});

describe("Version 2 module images", () => {
  const root = process.cwd();
  const fileOf = (src: string) => src.split("?")[0]!.split("/").pop()!;

  it("gives each of the 11 modules its own thumbnail and cover, sized for their places", () => {
    expect(course.modules.filter((m) => m.image)).toHaveLength(11);
    for (const m of course.modules) {
      const nn = String(m.n).padStart(2, "0");
      const { thumb, cover } = m.image!;
      // The file names carry the module number, so an image cannot drift to another module unnoticed.
      expect(thumb.src, `Module ${m.n}`).toMatch(new RegExp(`^/v2/images/module-${nn}-thumb\\.webp\\?v=[0-9a-f]{8}$`));
      expect(cover.src, `Module ${m.n}`).toMatch(new RegExp(`^/v2/images/module-${nn}-cover\\.webp\\?v=[0-9a-f]{8}$`));
      expect(thumb.width / thumb.height, `Module ${m.n} thumbnail is 4:3`).toBeCloseTo(4 / 3, 2);
      expect(cover.width / cover.height, `Module ${m.n} cover is 16:9`).toBeCloseTo(16 / 9, 2);
      expect(thumb.width).toBeGreaterThanOrEqual(640);
      expect(cover.width).toBeGreaterThanOrEqual(1600);
      // Small enough to serve as they are.
      expect(readFileSync(join(root, "content/v2/images", fileOf(thumb.src))).length).toBeLessThan(80_000);
      expect(readFileSync(join(root, "content/v2/images", fileOf(cover.src))).length).toBeLessThan(250_000);
    }
  });

  it("uses a different photograph for every module, each described and credited", () => {
    const images = course.modules.map((m) => m.image!);
    expect(new Set(images.map((i) => i.source)).size).toBe(11);
    expect(new Set(images.flatMap((i) => [i.thumb.src, i.cover.src])).size).toBe(22);
    expect(new Set(images.map((i) => i.alt)).size).toBe(11);
    for (const i of images) {
      expect(i.alt.length).toBeGreaterThan(20);
      expect(i.alt).not.toMatch(/^(image|photo|picture|photograph) of/i);
      expect(i.credit).toMatch(/^Photo by .+ from .+$/);
      expect(i.source).toMatch(/^https:\/\//);
      expect(i.licence.length).toBeGreaterThan(0);
    }
  });

  it("records every image's source page, licence and files in the asset credits", () => {
    const credits = readFileSync(join(root, "content/v2/images/CREDITS.md"), "utf8");
    for (const m of course.modules) {
      const row = credits.split("\n").find((line) => line.startsWith(`| ${m.n} · ${m.title} |`));
      expect(row, `Module ${m.n} is listed`).toBeTruthy();
      expect(row).toContain(`<${m.image!.source}>`);
      expect(row).toContain(m.image!.licence);
      expect(row).toContain(m.image!.credit.replace(/^Photo by (.+) from .+$/, "$1"));
      expect(row).toContain(fileOf(m.image!.thumb.src));
      expect(row).toContain(fileOf(m.image!.cover.src));
    }
  });
});
