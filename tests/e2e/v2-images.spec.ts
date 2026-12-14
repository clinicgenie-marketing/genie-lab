import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { course, fillRecord, moduleN, seedSubmitted, signedInAs } from "./v2-helpers";

/**
 * Module images: a thumbnail on each card of the module list and a wider crop of the same
 * photograph on the module's page. Each must load, belong to its module and leave the
 * title, progress and next action as easy to reach as before.
 */

const nn = (n: number) => String(n).padStart(2, "0");
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const loaded = (page: Page) =>
  page.evaluate(async () => {
    const images = [...document.querySelectorAll<HTMLImageElement>(".gl-modcard__thumb, .gl-modhero__img")];
    for (const i of images) i.scrollIntoView({ block: "center" });
    await Promise.all(images.map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r)))));
    return images.map((i) => i.naturalWidth);
  });
async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

test("the module list shows each module's own thumbnail, and the cards work as before", async ({ browser }) => {
  seedSubmitted("img-list", [1, 2]);
  const learner = await signedInAs(browser, "img-list", { viewport: { width: 1280, height: 900 } });
  const page = await learner.newPage();
  await page.goto("/modules");

  const thumbs = page.locator(".gl-modcard__thumb");
  await expect(thumbs).toHaveCount(11);
  for (const m of course.modules) {
    const card = page.getByRole("region", { name: m.title, exact: true });
    const img = card.locator(".gl-modcard__thumb");
    await expect(img).toHaveAttribute("src", m.image!.thumb.src);
    expect(m.image!.thumb.src).toContain(`/module-${nn(m.n)}-thumb.`);
    // Decorative beside the module's heading; space reserved; only the first loads straight away.
    await expect(img).toHaveAttribute("alt", "");
    await expect(img).toHaveAttribute("width", String(m.image!.thumb.width));
    await expect(img).toHaveAttribute("height", String(m.image!.thumb.height));
    await expect(img).toHaveAttribute("loading", m.n === 1 ? "eager" : "lazy");
    const res = await learner.request.get(m.image!.thumb.src);
    expect(res.status(), m.image!.thumb.src).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/webp");
  }
  expect(await loaded(page)).toEqual(Array(11).fill(640));
  for (const box of await thumbs.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))) expect(box.width / box.height).toBeCloseTo(4 / 3, 1);

  // The thumbnails add nothing to what a screen reader or the Tab key meets.
  await expect(page.getByRole("img")).toHaveCount(0);
  await expect(page.locator(".gl-modcard__media")).toHaveCount(11);
  expect(await page.locator(".gl-modcard__media").evaluateAll((els) => els.every((e) => e.getAttribute("tabindex") === "-1" && e.getAttribute("aria-hidden") === "true"))).toBe(true);
  expect(await axe(page)).toEqual([]);

  // Progress and navigation are unchanged.
  await expect(page.getByRole("region", { name: moduleN(1).title, exact: true })).toContainText("Complete");
  await expect(page.getByRole("region", { name: moduleN(1).title, exact: true })).toContainText("4 of 4 complete");
  await expect(page.getByRole("region", { name: moduleN(3).title, exact: true })).toContainText("Current module");
  await expect(page.getByRole("region", { name: moduleN(4).title, exact: true })).toContainText("Opens when you submit your answers for Module 3");
  await expect(page.locator(".gl-stat")).toContainText("8");
  await page.getByRole("link", { name: "Open Module 3", exact: true }).click();
  await expect(page).toHaveURL(/\/modules\/3$/);
  // Selecting a thumbnail opens the same module.
  await page.goto("/modules");
  await page.getByRole("region", { name: moduleN(2).title, exact: true }).locator(".gl-modcard__media").click();
  await expect(page).toHaveURL(/\/modules\/2$/);
  await learner.close();
});

test("each module's page shows the wider crop, described and credited, with the title and next action first", async ({ browser }) => {
  seedSubmitted("img-pages", [1, 2]);
  for (const width of [1280, 390]) {
    const learner = await signedInAs(browser, "img-pages", { viewport: { width, height: 844 } });
    const page = await learner.newPage();
    for (const m of course.modules) {
      await page.goto(`/modules/${m.n}`);
      await expect(page.getByRole("heading", { level: 1, name: m.title, exact: true })).toBeVisible();
      const img = page.getByRole("img", { name: m.image!.alt, exact: true });
      await expect(img).toHaveCount(1);
      await expect(img).toHaveAttribute("src", m.image!.cover.src);
      expect(m.image!.cover.src).toContain(`/module-${nn(m.n)}-cover.`);
      await expect(img).toHaveAttribute("width", "1600");
      await expect(img).toHaveAttribute("height", "900");
      expect(await loaded(page), `Module ${m.n} at ${width}px`).toEqual([1600]);
      await expect(page.locator(".gl-modhero__credit")).toHaveText(m.image!.credit);
      expect(await sideways(page), `Module ${m.n} at ${width}px`).toBeLessThanOrEqual(0);
      const box = (await img.boundingBox())!;
      expect(box.width / box.height).toBeCloseTo(16 / 9, 1);
      // The module's state and its way forward are not pushed below the photograph on a phone.
      const state = (await page.locator(".gl-modhero .gl-inline-status").boundingBox())!;
      const forward = m.n === 3 ? page.getByRole("link", { name: "Start: Lesson 3.1" }) : m.n < 3 ? page.getByRole("link", { name: new RegExp(`^Go to Module ${m.n + 1}:`) }) : page.getByRole("link", { name: "Continue learning: Lesson 3.1" });
      const action = (await forward.boundingBox())!;
      if (width === 390) {
        expect(state.y, `Module ${m.n} state`).toBeLessThan(box.y);
        expect(action.y, `Module ${m.n} action`).toBeLessThan(box.y);
        expect(action.y + action.height, `Module ${m.n} action is on the first screen`).toBeLessThan(844);
      } else {
        expect(box.x, `Module ${m.n} image sits beside the text`).toBeGreaterThan(state.x + state.width);
      }
    }
    for (const path of ["/modules", "/modules/1", "/modules/3", "/modules/9"]) {
      await page.goto(path);
      await loaded(page);
      expect(await axe(page), `${path} at ${width}px`).toEqual([]);
      expect(await sideways(page), `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
    await learner.close();
  }
});

test("images keep their place before they arrive, and learning carries on from a module with images", async ({ browser }) => {
  seedSubmitted("img-flow", [1]);
  const learner = await signedInAs(browser, "img-flow", { viewport: { width: 390, height: 844 } });
  const page = await learner.newPage();

  // With the image files held back, the boxes are already the size the pictures will be.
  await page.route("**/v2/images/**", (route) => route.abort());
  await page.goto("/modules/2");
  const cover = (await page.locator(".gl-modhero__img").boundingBox())!;
  expect(cover.height).toBeGreaterThan(150);
  expect(cover.width / cover.height).toBeCloseTo(16 / 9, 1);
  // Measured from the top of the page, wherever it is scrolled to.
  const lessonsAt = () => page.getByRole("heading", { level: 2, name: "Lessons" }).evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  const lessonsTop = await lessonsAt();
  await page.goto("/modules");
  const thumb = (await page.locator(".gl-modcard__thumb").first().boundingBox())!;
  expect(thumb.width / thumb.height).toBeCloseTo(4 / 3, 1);
  await page.unroute("**/v2/images/**");
  await page.goto("/modules/2");
  await loaded(page);
  expect(await lessonsAt()).toBeCloseTo(lessonsTop, 0);

  // Continue learning, Submit answers and the next module still work from here.
  await page.goto("/home");
  await page.getByRole("link", { name: /^(Continue|Start) learning/ }).click();
  await expect(page).toHaveURL(/\/modules\/2\/2-1$/);
  await page.goto("/modules/2");
  await page.getByRole("link", { name: "Start: Lesson 2.1" }).click();
  await expect(page).toHaveURL(/\/modules\/2\/2-1$/);
  await page.goto("/modules/2/2-4");
  await fillRecord(page, moduleN(2).fields, "Img");
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.locator(".gl-v2done")).toContainText("Module 2 is complete.");
  await page.goto("/modules");
  await expect(page.getByRole("region", { name: moduleN(2).title, exact: true })).toContainText("4 of 4 complete");
  await expect(page.getByRole("region", { name: moduleN(3).title, exact: true })).toContainText("Current module");
  await page.goto("/modules/2");
  await expect(page.getByRole("link", { name: `Go to Module 3: ${moduleN(3).title}` })).toBeVisible();
  await expect(page.getByRole("img", { name: moduleN(2).image!.alt, exact: true })).toBeVisible();
  await learner.close();
});
