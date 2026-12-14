import { expect, test } from "@playwright/test";
import { failSaves, fillRecord, moduleN, seedSubmitted, signedInAs, storedRecords } from "./v2-helpers";

/**
 * The Version 2 vertical slice: a learner resumes Module 2, edits the website plan, submits
 * once and opens Module 3 with the selected section; the admin reads the submitted plan.
 */

const m2 = moduleN(2);
const m3 = moduleN(3);

test("resume Module 2, recover the draft, submit once, open Module 3, and the admin reads the plan", async ({ browser }) => {
  seedSubmitted("slice-a", [1]);
  seedSubmitted("slice-b", [1]);
  const learner = await signedInAs(browser, "slice-a");
  const other = await signedInAs(browser, "slice-b");
  const admin = await signedInAs(browser, "admin:slice-supervisor");
  const page = await learner.newPage();

  // Resume: Home names the current module and lesson and offers Continue learning.
  await page.goto("/home");
  await expect(page.getByRole("heading", { level: 1, name: "Home" })).toBeVisible();
  await expect(page.locator(".gl-today")).toContainText("Module 2 · Lesson 2.1");
  await page.getByRole("link", { name: "Continue learning" }).click();
  await expect(page).toHaveURL(/\/modules\/2\/2-1$/);
  await expect(page.getByRole("heading", { level: 1, name: "Understand the brief" })).toBeVisible();

  // Edit the plan: it saves by itself and says so.
  const draftText = "DRAFT-ONLY: goal is bookings; visitor is a first-time patient.";
  await page.getByRole("textbox", { name: "Audience statement" }).fill(draftText);
  await expect(page.getByRole("status").filter({ hasText: "Draft saved at" })).toBeVisible();

  // Refresh: the private draft is restored.
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Audience statement" })).toHaveValue(draftText);
  await expect(page.getByRole("status").filter({ hasText: "Draft saved at" })).toBeVisible();

  // The draft is private: another learner and the admin cannot read it.
  const otherPage = await other.newPage();
  await otherPage.goto("/modules/2/2-1");
  await expect(otherPage.getByRole("textbox", { name: "Audience statement" })).toHaveValue("");
  await otherPage.goto("/modules/2/record");
  await expect(otherPage.locator("main")).not.toContainText("DRAFT-ONLY");
  const adminPage = await admin.newPage();
  await adminPage.goto("/admin/interns/slice-a");
  await expect(adminPage.getByRole("heading", { level: 1, name: "slice-a" })).toBeVisible();
  await expect(adminPage.locator("main")).not.toContainText("DRAFT-ONLY");
  await expect(adminPage.getByRole("region", { name: m2.title, exact: true })).toContainText("Answers not submitted yet.");
  await adminPage.goto("/admin/interns/slice-a/modules/2");
  await expect(adminPage.locator("main")).toContainText("has not submitted answers for this module");
  await expect(adminPage.locator("main")).not.toContainText("DRAFT-ONLY");

  // Module 3 is not open before the plan is submitted.
  await page.goto("/modules/3/3-1");
  await expect(page.locator("main")).toContainText("This lesson is locked. Module 3 opens as soon as you submit your answers for Module 2.");

  // The checkpoint shows the whole plan, with the draft in place.
  await page.goto("/modules/2/2-4");
  await expect(page.getByRole("textbox", { name: "Audience statement" })).toHaveValue(draftText);
  const typed = await fillRecord(page, m2.fields, "Plan");
  typed["selected-section"] = "Hero with outlet finder";
  await page.getByRole("textbox", { name: "Selected section" }).fill(typed["selected-section"]);

  // Self-check, then Submit answers once. A double click still submits once.
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByRole("button", { name: "Submit answers" }).dblclick();
  const done = page.locator(".gl-v2done");
  await expect(done).toContainText("Answers submitted");
  await expect(done).toContainText("Module 2 is complete.");
  await expect(done).toBeFocused();
  await expect(page.getByRole("button", { name: "Submit answers" })).toHaveCount(0);

  // The stored record: answers and completion together, one submission, no draft left.
  const stored = storedRecords("slice-a").filter((r) => r.module === 2);
  expect(stored).toHaveLength(1);
  expect(stored[0]!.draft).toBeNull();
  expect(stored[0]!.submission!.answers.map((a) => [a.fieldId, a.question, a.answer])).toEqual(m2.fields.map((f) => [f.id, f.label, typed[f.id]]));

  // Module 3 is offered immediately and opens with the selected section.
  await done.getByRole("link", { name: `Start Module 3: ${m3.title}` }).click();
  await expect(page).toHaveURL(/\/modules\/3\/3-1$/);
  const carried = page.locator(".gl-v2carried");
  await expect(carried).toContainText("Carried forward from Module 2: Website plan");
  await expect(carried).toContainText("Selected section");
  await expect(carried).toContainText("Hero with outlet finder");

  // Reopened as the learner: the submitted record, read-only, with its date.
  await page.goto("/modules/2/record");
  await expect(page.locator("main")).toContainText("Submitted 1");
  const mine = await page.locator(".gl-v2answers__item").evaluateAll((items) => items.map((i) => [i.querySelector(".gl-v2answers__q")!.textContent, i.querySelector("dd")!.textContent]));
  expect(mine).toEqual(m2.fields.map((f) => [f.label, typed[f.id]]));
  await page.goto("/modules/2/2-4");
  await expect(page.getByRole("button", { name: "Submit answers" })).toHaveCount(0);
  await expect(page.getByRole("textbox")).toHaveCount(0);

  // Home moves on: progress and the next action follow the submission.
  await page.goto("/home");
  await expect(page.locator(".gl-today")).toContainText("Module 3 · Lesson 3.1");
  await expect(page.locator(".gl-stats")).toContainText("2 of 11");

  // The admin selects the intern, sees progress and opens the same questions and answers.
  await adminPage.goto("/admin");
  const row = adminPage.getByRole("row").filter({ hasText: "slice-a" });
  await expect(row).toContainText("2 of 11");
  await expect(row).toContainText("Module 3");
  await row.getByRole("link", { name: "View progress: slice-a" }).click();
  await expect(adminPage.getByRole("region", { name: m2.title, exact: true })).toContainText("Completed lessons: 2.1, 2.2, 2.3, 2.4");
  await adminPage.getByRole("link", { name: "Read submitted answers: Module 2" }).click();
  await expect(adminPage).toHaveURL(/\/admin\/interns\/slice-a\/modules\/2$/);
  await expect(adminPage.locator("main")).toContainText("Submitted 1");
  const theirs = await adminPage.locator(".gl-v2answers__item").evaluateAll((items) => items.map((i) => [i.querySelector(".gl-v2answers__q")!.textContent, i.querySelector("dd")!.textContent]));
  expect(theirs).toEqual(mine);

  // Another learner still sees none of it.
  await otherPage.goto("/modules/2/record");
  await expect(otherPage.locator("main")).not.toContainText("Hero with outlet finder");
  for (const path of ["/admin", "/admin/interns/slice-a", "/admin/interns/slice-a/modules/2"]) {
    expect((await otherPage.goto(path))!.status(), path).toBe(404);
  }

  await learner.close();
  await other.close();
  await admin.close();
});

test("a failed save keeps the input and offers retry; a late autosave cannot change a submission", async ({ browser }) => {
  seedSubmitted("slice-c", [1]);
  const learner = await signedInAs(browser, "slice-c");
  const page = await learner.newPage();

  // Autosave fails: the status says so, the answer stays, and retry saves it.
  await page.goto("/modules/2/2-1");
  let restore = await failSaves(page);
  const text = "Kept through a failed save.";
  await page.getByRole("textbox", { name: "Audience statement" }).fill(text);
  const failed = page.getByRole("alert").filter({ hasText: "Draft not saved" });
  await expect(failed).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Audience statement" })).toHaveValue(text);
  expect(storedRecords("slice-c").find((r) => r.module === 2)).toBeUndefined();
  await restore();
  await failed.getByRole("button", { name: "Try saving again" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Draft saved at" })).toBeVisible();
  await expect(failed).toHaveCount(0);
  expect(storedRecords("slice-c").find((r) => r.module === 2)!.draft!.answers["audience-statement"]).toBe(text);

  // A second tab opened now holds an older view of the same lesson.
  const stale = await learner.newPage();
  await stale.goto("/modules/2/2-1");
  await expect(stale.getByRole("textbox", { name: "Audience statement" })).toHaveValue(text);

  // Submission fails: the module stays open, the answers stay, and retry submits once.
  await page.goto("/modules/2/2-4");
  const typed = await fillRecord(page, m2.fields, "Final");
  await expect(page.getByRole("status").filter({ hasText: "Draft saved at" })).toBeVisible();
  restore = await failSaves(page);
  await page.getByRole("button", { name: "Submit answers" }).click();
  const notSubmitted = page.getByRole("alert").filter({ hasText: "Answers not submitted" });
  await expect(notSubmitted).toContainText("They are still here");
  for (const f of m2.fields) await expect(page.locator(`#input-${f.id}`)).toHaveValue(typed[f.id]!);
  expect(storedRecords("slice-c").find((r) => r.module === 2)!.submission).toBeNull();
  await restore();
  await notSubmitted.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator(".gl-v2done")).toContainText("Answers submitted");
  const first = storedRecords("slice-c").find((r) => r.module === 2)!.submission!;

  // The older tab now autosaves an edit: it is told the record is submitted, and nothing changes.
  await stale.getByRole("textbox", { name: "Audience statement" }).fill("STALE edit that must not replace the submitted answer");
  await expect(stale.locator(".gl-v2done")).toContainText("Submitted");
  await expect(stale.getByRole("textbox")).toHaveCount(0);
  const after = storedRecords("slice-c").filter((r) => r.module === 2);
  expect(after).toHaveLength(1);
  expect(after[0]!.draft).toBeNull();
  expect(after[0]!.submission).toEqual(first);
  expect(first.answers.find((a) => a.fieldId === "audience-statement")!.answer).toBe(typed["audience-statement"]);

  await learner.close();
});
