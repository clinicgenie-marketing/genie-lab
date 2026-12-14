import AxeBuilder from "@axe-core/playwright";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { V2_DATA_DIR } from "../../playwright.config";
import { fillRecord, moduleN, seedSubmitted, signedInAs, storedRecords, V2_URL } from "./v2-helpers";

/**
 * Platform verification for Version 2, beyond the Module 2 to 3 slice and the course walk:
 * sessions, role separation on direct routes and files, screenshots, simultaneous submission,
 * saving states, keyboard use on a phone, Module 8's draft and submitted data, and the
 * Version 1 records an existing learner already has.
 */

const saved = (page: Page) => page.getByRole("status").filter({ hasText: "Draft saved at" });
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

async function axe(page: Page) {
  await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))), new Promise((r) => setTimeout(r, 1000))]));
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

test("resume in a new session: the dashboard, the draft and the self-check ticks return for the same learner only", async ({ browser }) => {
  seedSubmitted("plat-resume", [1, 2]);
  const first = await signedInAs(browser, "plat-resume");
  const page = await first.newPage();
  await page.goto("/modules/3/3-1");
  await page.getByRole("textbox", { name: "Section brief" }).fill("RESUME-DRAFT hero copy and image path");
  await expect(saved(page)).toBeVisible();
  await page.getByRole("checkbox").nth(1).check();
  await expect(page.locator("main")).toContainText("1 of 3 checked");
  await first.close();

  // A later session: a new browser with nothing remembered but who the learner is.
  const later = await signedInAs(browser, "plat-resume");
  const again = await later.newPage();
  await again.goto("/");
  await expect(again).toHaveURL(/\/(home|welcome)$/);
  await again.goto("/home");
  await expect(again.locator(".gl-today")).toContainText("Module 3 · Lesson 3.2");
  await expect(again.locator(".gl-stats")).toContainText("8 of 44");
  await expect(again.getByRole("link", { name: "Continue learning" })).toHaveAttribute("href", "/modules/3/3-2");
  // Earlier material stays open to revisit.
  await again.goto("/modules/1/1-3");
  await expect(again.getByRole("heading", { level: 1, name: "Find the hero before editing" })).toBeVisible();
  await again.goto("/modules/3/3-1");
  await expect(again.getByRole("textbox", { name: "Section brief" })).toHaveValue("RESUME-DRAFT hero copy and image path");
  await expect(again.getByRole("checkbox").nth(1)).toBeChecked();
  await expect(again.getByRole("checkbox").nth(0)).not.toBeChecked();
  await later.close();

  // Someone else, and the admin, see none of it.
  seedSubmitted("plat-other", [1, 2]);
  const other = await signedInAs(browser, "plat-other");
  const otherPage = await other.newPage();
  await otherPage.goto("/modules/3/3-1");
  await expect(otherPage.getByRole("textbox", { name: "Section brief" })).toHaveValue("");
  await expect(otherPage.getByRole("checkbox").nth(1)).not.toBeChecked();
  const admin = await signedInAs(browser, "admin:plat-supervisor");
  const adminPage = await admin.newPage();
  for (const path of ["/admin", "/admin/interns/plat-resume", "/admin/interns/plat-resume/modules/3"]) {
    await adminPage.goto(path);
    await expect(adminPage.locator("body")).not.toContainText("RESUME-DRAFT");
  }
  await adminPage.goto("/admin/interns/plat-resume");
  await expect(adminPage.getByRole("region", { name: moduleN(3).title, exact: true })).toContainText("Completed lessons: none yet (0 of 4)");
  await other.close();
  await admin.close();
});

test("role separation on direct routes: learners reach only their own records and files; only the admin reaches the admin views", async ({ browser }) => {
  seedSubmitted("plat-a", [1]);
  seedSubmitted("plat-b", [1]);
  const a = await signedInAs(browser, "plat-a");
  const b = await signedInAs(browser, "plat-b");
  const admin = await signedInAs(browser, "admin:plat-supervisor");
  const pageA = await a.newPage();

  // Learner A adds an optional screenshot to the Module 2 draft.
  await pageA.goto("/modules/2/2-4");
  await pageA.getByLabel(/^Screenshots/).setInputFiles({ name: "plan-sketch.png", mimeType: "image/png", buffer: PNG });
  await expect(pageA.locator(".gl-v2files")).toContainText("plan-sketch.png");
  const fileId = storedRecords("plat-a").find((r) => r.module === 2)!.draft!.files![0]!.id;
  expect((await a.request.get(`/files/${fileId}`)).status()).toBe(200);

  // While it is a draft: not learner B, and not the admin either.
  expect((await b.request.get(`/files/${fileId}`)).status()).toBe(404);
  expect((await b.request.get(`/admin/interns/plat-a/files/${fileId}`)).status()).toBe(404);
  expect((await admin.request.get(`/admin/interns/plat-a/files/${fileId}`)).status()).toBe(404);

  // Learner B's pages show B's own record, whatever address is typed.
  const pageB = await b.newPage();
  await pageB.goto("/modules/2/record");
  await expect(pageB.locator("main")).not.toContainText("plan-sketch.png");
  await pageB.goto("/modules/1/record");
  await expect(pageB.locator("main")).toContainText("Seeded answer by plat-b");
  await expect(pageB.locator("main")).not.toContainText("Seeded answer by plat-a");
  for (const path of ["/admin", "/admin/interns/plat-a", "/admin/interns/plat-a/modules/1", "/admin/interns/plat-b", "/admin/interns/plat-b/modules/1"]) {
    const res = await pageB.goto(path);
    expect(res!.status(), path).toBe(404);
    await expect(pageB.locator("body"), path).not.toContainText("Seeded answer by");
  }
  await pageB.goto("/home");
  await expect(pageB.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Interns" })).toHaveCount(0);

  // Learner A submits. Now the admin can read the answers and open the screenshot; learner B still cannot.
  const typed = await fillRecord(pageA, moduleN(2).fields, "Plat A");
  await pageA.getByRole("button", { name: "Submit answers" }).click();
  await expect(pageA.locator(".gl-v2done")).toContainText("Answers submitted");
  await expect(pageA.locator("main")).toContainText("plan-sketch.png");
  const adminPage = await admin.newPage();
  await adminPage.goto("/home");
  await adminPage.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Interns" }).click();
  await adminPage.getByRole("link", { name: "View progress: plat-a" }).click();
  await adminPage.getByRole("link", { name: "Read submitted answers: Module 2" }).click();
  await expect(adminPage.locator("main")).toContainText(typed["sitemap"]!);
  await expect(adminPage.getByRole("link", { name: /plan-sketch\.png/ })).toHaveAttribute("href", `/admin/interns/plat-a/files/${fileId}`);
  const served = await admin.request.get(`/admin/interns/plat-a/files/${fileId}`);
  expect(served.status()).toBe(200);
  expect(served.headers()["content-type"]).toBe("image/png");
  expect((await admin.request.get(`/admin/interns/plat-b/files/${fileId}`)).status()).toBe(404);
  expect((await b.request.get(`/files/${fileId}`)).status()).toBe(404);
  expect((await b.request.get(`/admin/interns/plat-a/files/${fileId}`)).status()).toBe(404);

  // The admin's pages are read-only, and the admin is not listed as an intern.
  await expect(adminPage.getByRole("textbox")).toHaveCount(0);
  await expect(adminPage.getByRole("button", { name: /Submit|Save|Remove/ })).toHaveCount(0);
  await adminPage.goto("/admin");
  await expect(adminPage.getByRole("row").filter({ hasText: "plat-supervisor" })).toHaveCount(0);
  expect((await adminPage.goto("/admin/interns/plat-supervisor"))!.status()).toBe(404);
  expect((await adminPage.goto("/admin/interns/nobody-here"))!.status()).toBe(404);
  expect(await axe(adminPage)).toEqual([]);

  await a.close();
  await b.close();
  await admin.close();
});

test("submitting from two tabs at once stores one completion, and a locked module refuses saves", async ({ browser }) => {
  seedSubmitted("plat-twice", [1]);
  const learner = await signedInAs(browser, "plat-twice");
  const one = await learner.newPage();
  await one.goto("/modules/2/2-4");
  await fillRecord(one, moduleN(2).fields, "Tab one");
  await expect(saved(one)).toBeVisible();
  const two = await learner.newPage();
  await two.goto("/modules/2/2-4");
  await expect(two.getByRole("textbox", { name: "Sitemap" })).toHaveValue("Tab one: Sitemap");

  await Promise.all([one.getByRole("button", { name: "Submit answers" }).click(), two.getByRole("button", { name: "Submit answers" }).click()]);
  await expect(one.locator(".gl-v2done")).toBeVisible();
  await expect(two.locator(".gl-v2done")).toBeVisible();
  const stored = storedRecords("plat-twice").filter((r) => r.module === 2);
  expect(stored).toHaveLength(1);
  expect(stored[0]!.submission!.answers).toHaveLength(moduleN(2).fields.length);
  // Both tabs show the same single submission time.
  const when = /submitted on (.+? UTC)/.exec(await one.locator(".gl-v2done").innerText())?.[1];
  expect(when).toBeTruthy();
  await expect(two.locator(".gl-v2done")).toContainText(when!);

  // Module 4 is still locked: its lesson offers no form, so nothing can be saved or submitted there.
  await one.goto("/modules/4/4-4");
  await expect(one.locator("main")).toContainText("This lesson is locked.");
  await expect(one.getByRole("textbox")).toHaveCount(0);
  await expect(one.getByRole("button", { name: "Submit answers" })).toHaveCount(0);
  expect(storedRecords("plat-twice").some((r) => r.module === 4)).toBe(false);
  await learner.close();
});

test("saving states are accurate: saving, saved, and what is missing when a required entry is empty", async ({ browser }) => {
  seedSubmitted("plat-states", [1]);
  const learner = await signedInAs(browser, "plat-states");
  const page = await learner.newPage();
  await page.goto("/modules/2/2-1");
  await expect(page.getByRole("status").filter({ hasText: "Your answers save automatically as a private draft." })).toBeVisible();

  // Hold the save back for a moment to see the pending state.
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST" && route.request().headers()["next-action"]) await new Promise((r) => setTimeout(r, 1200));
    await route.continue();
  });
  await page.getByRole("textbox", { name: "Audience statement" }).fill("Goal, visitor and action.");
  await expect(page.getByRole("status").filter({ hasText: "Saving…" })).toBeVisible();
  await expect(saved(page)).toBeVisible();
  await expect(saved(page)).toContainText("Only you can see it until you submit.");

  // Submitting with entries missing: nothing is submitted, each gap is named and linked, and what was typed stays.
  await page.goto("/modules/2/2-4");
  await page.getByRole("textbox", { name: "Selected section" }).fill("Hero");
  const submit = page.getByRole("button", { name: "Submit answers" });
  await submit.click();
  await expect(page.getByRole("button", { name: "Submitting…" })).toBeDisabled();
  const summary = page.locator(".gl-error-summary");
  await expect(summary).toContainText("Some entries need attention before you can submit");
  await expect(summary).toBeFocused();
  await expect(summary.getByRole("link")).toHaveCount(4);
  await expect(page.getByRole("textbox", { name: "Selected section" })).toHaveValue("Hero");
  await expect(page.getByRole("textbox", { name: "Audience statement" })).toHaveValue("Goal, visitor and action.");
  expect(storedRecords("plat-states").find((r) => r.module === 2)!.submission).toBeNull();
  await summary.getByRole("link").first().click();
  await expect(page.getByRole("textbox", { name: "Reference choices" })).toBeFocused();
  expect(await axe(page)).toEqual([]);
  await learner.close();
});

test("on a phone with the keyboard only: continue, record, self-check and submit", async ({ browser }) => {
  seedSubmitted("plat-keys", [1, 2]);
  const learner = await signedInAs(browser, "plat-keys", { viewport: { width: 390, height: 844 } });
  const page = await learner.newPage();
  const noSideways = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const focusVisible = async () => expect(await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement!);
    return s.outlineStyle !== "none" || s.boxShadow !== "none";
  })).toBe(true);
  /** Tab until the element with this accessible name has focus. */
  const tabTo = async (name: RegExp) => {
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      const label = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement | null;
        if (!e) return "";
        const labelled = e.getAttribute("aria-labelledby")?.split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
        return e.getAttribute("aria-label") ?? labelled ?? (e.id ? document.querySelector(`label[for="${e.id}"]`)?.textContent : null) ?? e.textContent ?? "";
      });
      if (name.test(label.trim())) return;
    }
    throw new Error(`Tab never reached ${name}`);
  };

  await page.goto("/home");
  await noSideways();
  await tabTo(/^Continue learning/);
  await focusVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/modules\/3\/3-1$/);
  await noSideways();

  // Each lesson's entries, by keyboard, following the pager from 3.1 to the checkpoint.
  const m3 = moduleN(3);
  for (const l of m3.lessons) {
    await expect(page.getByRole("heading", { level: 1, name: l.title, exact: true })).toBeVisible();
    for (const f of m3.fields.filter((f) => f.lesson === l.id)) {
      await page.locator(`#input-${f.id}`).focus();
      await focusVisible();
      await page.keyboard.type(`Keys: ${f.id}`);
    }
    await page.keyboard.press("Tab");
    await expect(saved(page)).toBeVisible();
    await noSideways();
    if (l.id !== m3.checkpoint) {
      await page.locator(".gl-v2pager a").last().focus();
      await focusVisible();
      await page.keyboard.press("Enter");
    }
  }

  // Self-check with Space, then Submit answers with Enter. Focus moves to the confirmation.
  const box = page.getByRole("checkbox").first();
  await box.focus();
  await focusVisible();
  await page.keyboard.press("Space");
  await expect(box).toBeChecked();
  await page.getByRole("button", { name: "Submit answers" }).focus();
  await focusVisible();
  await page.keyboard.press("Enter");
  const done = page.locator(".gl-v2done");
  await expect(done).toBeFocused();
  await expect(done).toContainText("Module 3 is complete.");
  await noSideways();
  await tabTo(/^Start Module 4/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/modules\/4\/4-1$/);
  await expect(page.locator(".gl-v2carried").first()).toBeVisible();
  await noSideways();
  expect(await axe(page)).toEqual([]);
  expect(storedRecords("plat-keys").find((r) => r.module === 3)!.submission!.answers.map((a) => a.answer)).toEqual(m3.fields.map((f) => `Keys: ${f.id}`));
  await learner.close();
});

test("Module 8: what the learner drafts about draft and submitted data stays private until submitted, then the admin reads both answers", async ({ browser }) => {
  seedSubmitted("plat-m8", [1, 2, 3, 4, 5, 6, 7]);
  const learner = await signedInAs(browser, "plat-m8");
  const admin = await signedInAs(browser, "admin:plat-supervisor");
  const page = await learner.newPage();
  const adminPage = await admin.newPage();
  const m8 = moduleN(8);

  await page.goto("/modules/8/8-3");
  await expect(page.getByRole("heading", { level: 2, name: "Worked example" })).toBeVisible();
  await expect(page.locator(".gl-v2example")).toContainText("A draft and a submission are two different things.");
  const draft = page.getByRole("textbox", { name: "Draft data on the practice website" });
  const submitted = page.getByRole("textbox", { name: "Submitted data on the practice website" });
  await draft.fill("M8-DRAFT-SIDE: typing is kept in the visitor's browser until they submit.");
  await submitted.fill("M8-SUBMITTED-SIDE: name, email and message stored in enquiries; clinic staff only.");
  await expect(saved(page)).toBeVisible();
  await page.reload();
  await expect(draft).toHaveValue(/M8-DRAFT-SIDE/);
  await expect(submitted).toHaveValue(/M8-SUBMITTED-SIDE/);

  // The learner's record is itself a draft here: the admin sees neither answer, and Module 8 as not submitted.
  await adminPage.goto("/admin/interns/plat-m8/modules/8");
  await expect(adminPage.locator("main")).toContainText("has not submitted answers for this module");
  await expect(adminPage.locator("body")).not.toContainText(/M8-(DRAFT|SUBMITTED)-SIDE/);
  await adminPage.goto("/admin");
  await expect(adminPage.getByRole("row").filter({ hasText: "plat-m8" })).toContainText("28 of 44");
  const stored = storedRecords("plat-m8").find((r) => r.module === 8)!;
  expect(stored.submission).toBeNull();
  expect(stored.draft!.answers["draft-data"]).toContain("M8-DRAFT-SIDE");

  // Submit at the checkpoint: both answers arrive, each under its own question.
  await page.goto("/modules/8/8-4");
  await expect(page.getByRole("textbox", { name: "Draft data on the practice website" })).toHaveValue(/M8-DRAFT-SIDE/);
  for (const f of m8.fields.filter((f) => !["draft-data", "submitted-data"].includes(f.id))) await page.locator(`#input-${f.id}`).fill(`M8 ${f.id}`);
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.locator(".gl-v2done")).toContainText("Module 8 is complete.");
  await adminPage.goto("/admin/interns/plat-m8/modules/8");
  await expect(adminPage.locator("#answer-draft-data")).toContainText("Draft data on the practice website");
  await expect(adminPage.locator("#answer-draft-data")).toContainText("M8-DRAFT-SIDE");
  await expect(adminPage.locator("#answer-draft-data")).not.toContainText("M8-SUBMITTED-SIDE");
  await expect(adminPage.locator("#answer-submitted-data")).toContainText("Submitted data on the practice website");
  await expect(adminPage.locator("#answer-submitted-data")).toContainText("M8-SUBMITTED-SIDE");
  const after = storedRecords("plat-m8").find((r) => r.module === 8)!;
  expect(after.draft).toBeNull();
  expect(after.submission!.answers).toHaveLength(m8.fields.length);
  // Module 9 opens with the Module 8 answers it needs.
  await page.goto("/modules/9/9-1");
  await expect(page.locator(".gl-v2carried")).toContainText("M8 interaction");
  await learner.close();
  await admin.close();
});

test("existing Version 1 records stay as they were, attributable and readable, while the learner works through Version 2", async ({ browser }) => {
  const WHO = "plat-legacy";
  const learner = await signedInAs(browser, WHO);
  const page = await learner.newPage();
  const v1File = (kind: "progress" | "work") => join(process.cwd(), V2_DATA_DIR, kind, `${WHO}.json`);

  // Before: a learner with Version 1 history. A lesson in progress, ticks, and submitted evidence.
  const visit = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await page.goto("/lesson/1-1#section-3");
  await visit;
  await page.goto("/lesson/1-1/submit");
  const items = page.locator("fieldset.gl-evidence__item");
  for (let i = 0; i < (await items.count()); i++) await items.nth(i).getByLabel("Your text").fill(`LEGACY evidence item ${i + 1}.`);
  await page.locator("form.gl-evidence").getByRole("button", { name: "Submit evidence" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Submit evidence" }).click();
  await page.waitForURL(/\/work\/1-1\?submitted=1$/);
  const before = { progress: readFileSync(v1File("progress"), "utf8"), work: readFileSync(v1File("work"), "utf8") };
  expect(before.work).toContain("LEGACY evidence item 1.");
  expect(existsSync(join(process.cwd(), V2_DATA_DIR, "records", `${WHO}.json`))).toBe(false);

  // Version 1 progress is not counted as Version 2 progress.
  await page.goto("/home");
  await expect(page.locator(".gl-stats")).toContainText("0 of 44");
  await expect(page.locator(".gl-today")).toContainText("Module 1 · Lesson 1.1");

  // The learner completes Version 2 Module 1.
  await page.goto("/modules/1/1-1");
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Marked as read on" })).toBeVisible();
  await page.goto("/modules/1/1-4");
  await fillRecord(page, moduleN(1).fields, "V2");
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.locator(".gl-v2done")).toContainText("Module 1 is complete.");

  // After: the Version 1 files are unchanged, byte for byte.
  expect(readFileSync(v1File("progress"), "utf8")).toBe(before.progress);
  expect(readFileSync(v1File("work"), "utf8")).toBe(before.work);

  // And still readable by the learner, from My work.
  await page.goto("/work");
  await page.getByRole("region", { name: "Version 1 archive" }).getByRole("link", { name: "Version 1 work and review decisions" }).click();
  await page.getByRole("link", { name: "View submission: Lesson 1.1" }).click();
  await expect(page.locator("main")).toContainText("LEGACY evidence item 1.");
  await page.goto("/lesson/1-1");
  await expect(page).toHaveURL(/#section-3$/);

  // The admin sees it against the same intern, labelled as Version 1, apart from Version 2 progress.
  const admin = await signedInAs(browser, "admin:plat-supervisor");
  const adminPage = await admin.newPage();
  await adminPage.goto(`/admin/interns/${WHO}`);
  await expect(adminPage.getByRole("heading", { level: 1 })).toHaveText(WHO);
  const history = adminPage.getByRole("region", { name: "Version 1 history" });
  await expect(history).toContainText("Version 1 · Lesson 1.1");
  await expect(history).toContainText("LEGACY evidence item 1.");
  await expect(history).toContainText(/Version 1 · Submitted \d{1,2} \w+ \d{4}/);
  await expect(adminPage.locator("dl.gl-adminfacts")).toContainText("1 of 11");
  await expect(adminPage.locator("dl.gl-adminfacts")).toContainText("4 of 44");
  await learner.close();
  await admin.close();
});

test("empty and waiting states: a learner with nothing yet, and an intern the admin has nothing to read for", async ({ browser }) => {
  const learner = await signedInAs(browser, "plat-new");
  const page = await learner.newPage();
  await page.goto("/work");
  await expect(page.getByRole("region", { name: "No records yet" })).toContainText("You haven't started a record yet.");
  await expect(page.getByRole("link", { name: "Go to Lesson 1.1" })).toHaveAttribute("href", "/modules/1/1-1");
  await page.goto("/modules/1/record");
  await expect(page.locator("main")).toContainText("Not filled in yet.");
  await page.goto("/modules/5");
  await expect(page.locator("main")).toContainText("This module is locked");
  await expect(page.getByRole("link", { name: "Continue learning: Lesson 1.1" })).toBeVisible();
  await page.goto("/modules/5/record");
  await expect(page.locator("main")).toContainText("which opens when you submit your answers for Module 4");
  // Marking a lesson as read makes this learner known to the admin.
  await page.goto("/modules/1/1-1");
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Marked as read on" })).toBeVisible();

  const admin = await signedInAs(browser, "admin:plat-supervisor");
  const adminPage = await admin.newPage();
  await adminPage.goto("/admin");
  const row = adminPage.getByRole("row").filter({ hasText: "plat-new" });
  await expect(row).toContainText("0 of 11");
  await expect(row).toContainText("1 of 44");
  await expect(row).toContainText("Module 1");
  await adminPage.goto("/admin/interns/plat-new");
  await expect(adminPage.getByRole("region", { name: moduleN(1).title, exact: true })).toContainText("Completed lessons: 1.1 (1 of 4)");
  await expect(adminPage.getByRole("region", { name: moduleN(1).title, exact: true })).toContainText("Answers not submitted yet.");
  await expect(adminPage.getByRole("region", { name: moduleN(2).title, exact: true })).toContainText("Not open yet.");
  await expect(adminPage.getByRole("link", { name: /Read submitted answers/ })).toHaveCount(0);
  for (const width of [390, 1280]) {
    await adminPage.setViewportSize({ width, height: 900 });
    for (const path of ["/admin", "/admin/interns/plat-new", "/admin/interns/plat-new/modules/1"]) {
      await adminPage.goto(path);
      expect(await adminPage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
      expect(await axe(adminPage), `${path} at ${width}px`).toEqual([]);
    }
  }
  await learner.close();
  await admin.close();
});
