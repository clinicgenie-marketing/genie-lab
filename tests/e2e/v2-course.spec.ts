import { expect, test, type Page } from "@playwright/test";
import { course, signedInAs, storedRecords, type Module } from "./v2-helpers";

/**
 * Walks one fresh learner through every published module in order, using only the links
 * the platform offers: dashboard, module page, lesson pager and the links after submission.
 * Checks each lesson's ID, title, sections and controls, the saved state after a refresh,
 * previous and next links, and that carried-forward values appear where the next module
 * needs them. Ends with the admin reading the same answers and, once all 11 modules are
 * published, with Course complete.
 */

const modules: Module[] = course.modules;
const firstUnpublished = modules.findIndex((m) => m.lessons.some((l) => !l.available));
const published = firstUnpublished < 0 ? modules : modules.slice(0, firstUnpublished);

const WORKED_EXAMPLE = new Set(["1.1", "3.2", "4.4", "8.3", "9.1", "10.3"]);
const FOLLOW_UP = new Set(["11.4"]);
const WHO = "walk-a";

const saved = (page: Page) => page.getByRole("status").filter({ hasText: "Draft saved at" });

test(`a learner completes ${published.length} of 11 modules through normal navigation`, async ({ browser }) => {
  test.setTimeout(240_000);
  const learner = await signedInAs(browser, WHO);
  const page = await learner.newPage();
  const typed: Record<number, Record<string, string>> = {};

  // Fresh start: the dashboard offers the first lesson.
  await page.goto("/home");
  await expect(page.locator(".gl-today")).toContainText("Module 1 · Lesson 1.1");
  await expect(page.getByRole("link", { name: "Start learning" })).toHaveAttribute("href", "/modules/1/1-1");

  // The Modules page lists all 11 modules and 44 lessons in order.
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Modules" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Modules" })).toBeVisible();
  expect(await page.locator(".gl-daycard h2").allTextContents()).toEqual(modules.map((m) => m.title));
  expect(await page.locator(".gl-daycard .ob-row__id").allTextContents()).toEqual(modules.flatMap((m) => m.lessons.map((l) => l.id)));

  for (const m of published) {
    typed[m.n] = {};
    const answer = (id: string) => (typed[m.n]![id] = `Walk M${m.n} ${id}: observed and checked.`);

    // The module page: title, outcome, lessons in order.
    await page.goto(`/modules/${m.n}`);
    await expect(page.getByRole("heading", { level: 1, name: m.title, exact: true })).toBeVisible();
    expect(await page.locator(".ob-row__id").allTextContents()).toEqual(m.lessons.map((l) => l.id));
    await page.getByRole("link", { name: new RegExp(`: Lesson ${m.n}\\.1$`) }).first().click();

    for (const [i, l] of m.lessons.entries()) {
      const isCheckpoint = l.id === m.checkpoint;
      await expect(page).toHaveURL(new RegExp(`/modules/${m.n}/${l.slug}$`));
      await expect(page.getByRole("heading", { level: 1, name: l.title, exact: true })).toBeVisible();
      await expect(page).toHaveTitle(new RegExp(`^Lesson ${l.id.replace(".", "\\.")}: `));
      await expect(page.locator(".gl-page-head")).toContainText(`Module ${m.n}: ${m.title} · Lesson ${l.id}`);

      // Learn: outcome, starting materials, practical steps and a self-check on every lesson.
      const facts = page.getByRole("region", { name: "Outcome and starting materials" });
      await expect(facts.locator("dt")).toHaveText(["Outcome", "Starting materials"]);
      await expect(page.getByRole("heading", { level: 2, name: "Practical steps" })).toBeVisible();
      expect(await page.locator(".gl-v2steps > li").count()).toBeGreaterThanOrEqual(3);
      await expect(page.getByRole("heading", { level: 2, name: "Self-check" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: "Worked example" })).toHaveCount(WORKED_EXAMPLE.has(l.id) ? 1 : 0);
      await expect(page.getByRole("heading", { level: 2, name: "Follow-up request" })).toHaveCount(FOLLOW_UP.has(l.id) ? 1 : 0);

      // Module 11: the practice brief in 11.1 and the prepared follow-up request in 11.4, as written.
      if (l.id === "11.1") await expect(page.locator(".gl-v2steps").locator("xpath=..")).toContainText("Help mobile visitors reach the relevant outlet directly from a service page. Use the existing site design and approved location information.");
      if (l.id === "11.4") {
        const followUp = page.locator(".gl-v2followup");
        await expect(followUp.locator(".gl-disclosure__body")).toBeHidden();
        await followUp.getByText("Open the prepared follow-up request").click();
        await expect(followUp.locator(".gl-disclosure__body")).toContainText("A second service using the same template is offered at a different outlet. Verify the destination from each page.");
      }

      // Carried forward: the earlier module's submitted answers, where this lesson needs them.
      const carries = m.carry.filter((c) => c.lesson === l.id);
      await expect(page.locator(".gl-v2carried")).toHaveCount(carries.length);
      for (const c of carries) {
        const source = modules[c.fromModule - 1]!;
        const panel = page.locator(".gl-v2carried").filter({ hasText: `Carried forward from Module ${c.fromModule}: ${source.recordTitle}` });
        await expect(panel).toContainText(c.note);
        for (const id of c.fields) {
          await expect(panel).toContainText(source.fields.find((f) => f.id === id)!.label);
          await expect(panel).toContainText(typed[c.fromModule]![id]!);
        }
      }

      // Self-check: a tick is kept.
      const boxes = page.getByRole("checkbox");
      await boxes.first().check();
      await expect(page.locator(".gl-v2check, .gl-v2section").filter({ hasText: "Only you can see your ticks." }).first()).toContainText("1 of");

      const mine = m.fields.filter((f) => f.lesson === l.id);
      if (l.kind === "reading") {
        // Reading-only: Mark as read, no record and no Submit answers.
        await expect(page.getByRole("textbox")).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Submit answers" })).toHaveCount(0);
        await page.getByRole("button", { name: "Mark as read" }).click();
        await expect(page.getByRole("status").filter({ hasText: "Marked as read on" })).toBeVisible();
        await page.reload();
        await expect(page.getByRole("status").filter({ hasText: "Marked as read on" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Mark as read" })).toHaveCount(0);
      } else {
        // Practical: this lesson's part of the one module record; the checkpoint shows all of it.
        await expect(page.getByRole("button", { name: "Mark as read" })).toHaveCount(0);
        const shown = isCheckpoint ? m.fields : mine;
        await expect(page.getByRole("textbox")).toHaveCount(shown.length);
        await expect(page.getByRole("button", { name: "Submit answers" })).toHaveCount(isCheckpoint ? 1 : 0);
        for (const f of shown) await expect(page.getByRole("textbox", { name: f.label, exact: false }).first()).toBeVisible();
        if (isCheckpoint) for (const f of m.fields.filter((f) => f.lesson !== l.id)) await expect(page.locator(`#input-${f.id}`)).toHaveValue(typed[m.n]![f.id]!);
        for (const f of mine) await page.locator(`#input-${f.id}`).fill(answer(f.id));
        await expect(saved(page)).toBeVisible();
        await page.reload();
        for (const f of mine) await expect(page.locator(`#input-${f.id}`)).toHaveValue(typed[m.n]![f.id]!);
        await expect(saved(page)).toBeVisible();
      }
      await expect(page.getByRole("checkbox").first()).toBeChecked();

      // Previous and next.
      const pager = page.getByRole("navigation", { name: "Lessons" });
      const flat = modules.flatMap((x) => x.lessons);
      const at = flat.findIndex((x) => x.id === l.id);
      const previous = flat[at - 1];
      const next = flat[at + 1];
      if (previous) await expect(pager.getByRole("link", { name: `Previous: Lesson ${previous.id}` })).toHaveAttribute("href", `/modules/${previous.module}/${previous.slug}`);
      else await expect(pager.getByRole("link", { name: /^Previous/ })).toHaveCount(0);

      if (!isCheckpoint) {
        await pager.getByRole("link", { name: `Next: Lesson ${next!.id}` }).click();
        continue;
      }

      // The checkpoint: the next module stays closed until the answers are submitted.
      if (next) {
        await expect(pager).toContainText(`Lesson ${next.id} opens when you submit this module's answers.`);
        await expect(pager.getByRole("link", { name: /^Next/ })).toHaveCount(0);
      }
      await page.getByRole("button", { name: "Submit answers" }).click();
      const done = page.locator(".gl-v2done");
      await expect(done).toContainText("Answers submitted");
      await expect(done).toContainText(next ? `Module ${m.n} is complete.` : `Module ${m.n} is complete, and so is the course.`);
      await expect(page.getByRole("textbox")).toHaveCount(0);

      // Stored once, with the question wording and answers together.
      const stored = storedRecords(WHO).filter((r) => r.module === m.n);
      expect(stored).toHaveLength(1);
      expect(stored[0]!.submission!.answers.map((a) => [a.question, a.answer])).toEqual(m.fields.map((f) => [f.label, typed[m.n]![f.id]]));

      if (next) {
        const following = modules[m.n]!;
        await done.getByRole("link", { name: `Start Module ${following.n}: ${following.title}` }).click();
        await expect(page).toHaveURL(new RegExp(`/modules/${following.n}/${next.slug}$`));
        await expect(page.getByRole("heading", { level: 1, name: next.title, exact: true })).toBeVisible();
        if (following.lessons[0]!.available) await expect(page.locator("main")).not.toContainText("This lesson is locked");
        else await expect(page.locator("main")).toContainText("This lesson is coming soon.");
      } else {
        await done.getByRole("link", { name: "Course complete: go to Home" }).click();
        await expect(page).toHaveURL(/\/home$/);
      }
    }

    // After the module: its lessons are complete and stay open; the dashboard has moved on.
    await page.goto(`/modules/${m.n}`);
    await expect(page.locator(".ob-row").filter({ hasText: "Complete" })).toHaveCount(4);
    await page.goto(`/modules/${m.n}/${m.lessons[1]!.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: m.lessons[1]!.title, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Practical steps" })).toBeVisible();
    await expect(page.getByRole("textbox")).toHaveCount(0);
    for (const f of m.fields.filter((f) => f.lesson === m.lessons[1]!.id)) await expect(page.locator("main")).toContainText(typed[m.n]![f.id]!);
  }

  // The dashboard agrees with what was completed.
  const count = published.length;
  await page.goto("/home");
  await expect(page.locator(".gl-stats")).toContainText(`${count * 4} of 44`);
  await expect(page.locator(".gl-stats")).toContainText(`${count} of 11`);
  await expect(page.locator(".gl-dayrow .gl-chip--done")).toHaveCount(count);

  if (count === modules.length) {
    // Course complete, once, and still there after a refresh, with the handover and earlier answers.
    await expect(page.getByRole("heading", { name: "Course complete" })).toHaveCount(1);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Course complete" })).toHaveCount(1);
    await page.getByRole("link", { name: "Open your final handover" }).click();
    await expect(page).toHaveURL(/\/modules\/11\/record#answer-final-handover$/);
    await expect(page.locator("#answer-final-handover")).toContainText(typed[11]!["final-handover"]!);
    await page.goto("/modules/1/record");
    for (const f of modules[0]!.fields) await expect(page.locator("main")).toContainText(typed[1]![f.id]!);
    await page.goto("/modules/1/1-1");
    await expect(page.getByRole("heading", { level: 2, name: "Worked example" })).toBeVisible();
    await page.goto("/modules");
    await expect(page.getByRole("note").filter({ hasText: "Course complete" })).toHaveCount(1);
  } else {
    await expect(page.locator(".gl-today")).toContainText(`Module ${count + 1} · Lesson ${count + 1}.1`);
    await expect(page.getByRole("heading", { name: "Course complete" })).toHaveCount(0);
  }

  // The admin reads the same questions and answers, with their dates, for every module.
  const admin = await signedInAs(browser, "admin:walk-supervisor");
  const adminPage = await admin.newPage();
  await adminPage.goto("/admin");
  const row = adminPage.getByRole("row").filter({ hasText: WHO });
  await expect(row).toContainText(`${count} of 11`);
  await expect(row).toContainText(`${count * 4} of 44`);
  await expect(row).toContainText(count === modules.length ? "Course complete" : `Module ${count + 1}`);
  for (const m of published) {
    await adminPage.goto(`/admin/interns/${WHO}/modules/${m.n}`);
    await expect(adminPage.getByRole("heading", { level: 1, name: m.recordTitle, exact: true })).toBeVisible();
    await expect(adminPage.locator("main")).toContainText(/Submitted \d{1,2} \w+ \d{4}/);
    const rows = await adminPage.locator(".gl-v2answers__item").evaluateAll((items) => items.map((i) => [i.querySelector(".gl-v2answers__q")!.textContent, i.querySelector("dd")!.textContent]));
    expect(rows).toEqual(m.fields.map((f) => [f.label, typed[m.n]![f.id]]));
  }

  await admin.close();
  await learner.close();
});
