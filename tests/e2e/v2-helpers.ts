/**
 * Helpers for the Version 2 browser tests. They run against the server on V2_PORT, where a
 * cookie says who each browser context is (local development only; see DevAuthProvider).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { V2_DATA_DIR, V2_PORT } from "../../playwright.config";

export { V2_PORT };
export const V2_URL = `http://localhost:${V2_PORT}`;

type Field = { id: string; lesson: string; label: string; kind: "short" | "long"; required: boolean };
type Lesson = { id: string; slug: string; module: number; kind: "reading" | "practical"; title: string; available: boolean };
type Carry = { lesson: string; fromModule: number; fields: string[]; note: string };
type ImageFile = { src: string; width: number; height: number };
type ModuleImage = { thumb: ImageFile; cover: ImageFile; alt: string; credit: string; source: string };
export type Module = { n: number; title: string; recordTitle: string; checkpoint: string; fields: Field[]; carry: Carry[]; lessons: Lesson[]; image?: ModuleImage };

/** The built Version 2 model, so tests fill in exactly the fields the course defines. */
export const course = JSON.parse(readFileSync(join(process.cwd(), "src/generated/content-v2.json"), "utf8")) as { modules: Module[] };
export const moduleN = (n: number) => course.modules.find((m) => m.n === n)!;

/** A browser context signed in as a learner ("learner-a") or an admin ("admin:supervisor"). */
export async function signedInAs(browser: Browser, who: string, options: Parameters<Browser["newContext"]>[0] = {}): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL: V2_URL, ...options });
  await context.addCookies([{ name: "genie_dev_as", value: who, url: V2_URL }]);
  return context;
}

export const seededAnswer = (who: string, field: Field) => `Seeded answer by ${who} for "${field.label}"`;

/**
 * Test data: gives a learner submitted records for the given modules, written the way the
 * platform stores them. Use a learner the server has not seen yet.
 */
export function seedSubmitted(who: string, modules: number[], at = "2026-12-01T09:00:00.000Z") {
  const records = modules.map((n) => {
    const m = moduleN(n);
    return {
      curriculum: "v2",
      module: n,
      draft: null,
      checks: [],
      read: Object.fromEntries(m.lessons.filter((l) => l.kind === "reading").map((l) => [l.id, at])),
      submission: {
        id: n.toString(16).padStart(16, "0"),
        submittedAt: at,
        moduleTitle: m.title,
        recordTitle: m.recordTitle,
        answers: m.fields.map((f) => ({ fieldId: f.id, lessonId: f.lesson, question: f.label, answer: seededAnswer(who, f) })),
        files: [],
      },
      updatedAt: at,
    };
  });
  const dir = join(process.cwd(), V2_DATA_DIR, "records");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${who}.json`), JSON.stringify(records, null, 2));
}

/** What the platform has stored for a learner, read straight from the test data folder. */
export function storedRecords(who: string): { module: number; draft: { answers: Record<string, string>; files?: { id: string; name: string }[] } | null; submission: { id: string; submittedAt: string; answers: { fieldId: string; question: string; answer: string }[] } | null }[] {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), V2_DATA_DIR, "records", `${who}.json`), "utf8"));
  } catch {
    return [];
  }
}

/** Fails every save (server action request) from this page until the returned function is called. */
export async function failSaves(page: Page): Promise<() => Promise<void>> {
  const handler = async (route: import("@playwright/test").Route) => {
    const req = route.request();
    if (req.method() === "POST" && req.headers()["next-action"]) await route.abort("failed");
    else await route.continue();
  };
  await page.route("**/*", handler);
  return () => page.unroute("**/*", handler);
}

/** Fills every field shown on a record form with a distinct answer and returns what was typed. */
export async function fillRecord(page: Page, fields: Field[], prefix: string): Promise<Record<string, string>> {
  const typed: Record<string, string> = {};
  for (const f of fields) {
    typed[f.id] = `${prefix}: ${f.label}`;
    await page.locator(`#input-${f.id}`).fill(typed[f.id]!);
  }
  return typed;
}
