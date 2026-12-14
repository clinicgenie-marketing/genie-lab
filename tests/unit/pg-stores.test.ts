import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";
import { PgFileStorage, PgProgressStore, PgRecordStore, PgSettingsStore, PgWorkStore } from "@/lib/platform/pg-stores";
import { PgDirectory } from "@/lib/platform/directory";
import type { V2Module } from "@/lib/v2/model";
import { applyDraft, applyRead, applySubmit } from "@/lib/v2/rules";
import { FileRefusedError } from "@/lib/platform/files";
import { newShareToken } from "@/lib/platform/work";
import { emptyProgress, recordVisit, setStep, markComplete } from "@/lib/progress-rules";

// Runs against a real Postgres when TEST_DATABASE_URL is set (a throwaway database that
// `npm run db:migrate` has prepared). Without it these tests are skipped, and say so.
const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;

d("Postgres stores (Neon)", () => {
  let db: pg.Pool;
  const ada = `test-ada-${Date.now()}`;
  const grace = `test-grace-${Date.now()}`;

  beforeAll(async () => {
    db = new pg.Pool({ connectionString: url });
    for (const [id, email] of [[ada, `${ada}@example.com`], [grace, `${grace}@example.com`]]) {
      await db.query(`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ($1, $2, $3, true, now(), now())`, [id, "Test", email]);
    }
  });
  afterAll(async () => {
    await db.query(`delete from "user" where id = any($1)`, [[ada, grace]]);
    await db.end();
  });

  it("saves lesson progress against the account and reads it back", async () => {
    const store = new PgProgressStore(db);
    expect(await store.get(ada, "1.1")).toBeUndefined();
    await store.update(ada, "1.1", (p) => recordVisit(p ?? emptyProgress("1.1"), 3));
    await store.update(ada, "1.1", (p) => markComplete(p!, "2026-11-18T10:00:00Z", "unavailable"));
    expect(await store.get(ada, "1.1")).toMatchObject({ status: "complete", lastSection: 3, completedAt: "2026-11-18T10:00:00Z" });
    expect([...(await store.list(ada)).keys()]).toEqual(["1.1"]);
  });

  it("keeps one student's progress apart from another's", async () => {
    const store = new PgProgressStore(db);
    expect(await store.get(grace, "1.1")).toBeUndefined();
    expect((await store.list(grace)).size).toBe(0);
  });

  it("keeps every one of 20 simultaneous ticks", async () => {
    const store = new PgProgressStore(db);
    await Promise.all(Array.from({ length: 20 }, (_, i) => store.update(ada, "4.2", (p) => setStep(p ?? emptyProgress("4.2"), `s${i + 1}`, true))));
    expect((await store.get(ada, "4.2"))!.tickedSteps).toHaveLength(20);
  });

  it("refuses an invalid record and leaves the stored one unchanged", async () => {
    const store = new PgProgressStore(db);
    await expect(store.update(ada, "1.1", () => ({ ...emptyProgress("1.1"), lastSection: 0 }))).rejects.toThrow();
    expect((await store.get(ada, "1.1"))!.status).toBe("complete");
  });

  it("stores work and finds a live share link through the token index", async () => {
    const store = new PgWorkStore(db);
    const token = newShareToken();
    await store.update(ada, (w) => ({ next: { ...w, shares: [{ token, lessonId: "2.4", createdAt: "2026-11-18T10:00:00Z", revokedAt: null }] }, result: null }));
    expect(await store.findShare(token)).toMatchObject({ internId: ada, share: { lessonId: "2.4" } });
    await store.update(ada, (w) => ({ next: { ...w, shares: w.shares.map((s) => ({ ...s, revokedAt: "2026-11-18T11:00:00Z" })) }, result: null }));
    expect(await store.findShare(token)).toBeNull();
    expect((await store.get(grace)).shares).toEqual([]);
  });

  it("stores settings per student", async () => {
    const store = new PgSettingsStore(db);
    await store.update(ada, (s) => ({ ...s, name: "Ada Lovelace", textSize: "large" }));
    expect(await store.get(ada)).toMatchObject({ name: "Ada Lovelace", textSize: "large" });
    expect((await store.get(grace)).name).toBeNull();
  });

  it("stores evidence files per student and refuses disallowed ones", async () => {
    const files = new PgFileStorage(db);
    const ref = await files.save(ada, "proof.txt", new TextEncoder().encode("hello"));
    expect(new TextDecoder().decode((await files.read(ada, ref.id))!.bytes)).toBe("hello");
    expect(await files.read(grace, ref.id)).toBeNull();
    await expect(files.save(ada, "page.html", new Uint8Array([1]))).rejects.toBeInstanceOf(FileRefusedError);
  });

  it("deletes a student's data when their account is deleted", async () => {
    const temp = `test-temp-${Date.now()}`;
    await db.query(`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ($1, 'Temp', $2, true, now(), now())`, [temp, `${temp}@example.com`]);
    await new PgProgressStore(db).update(temp, "1.1", (p) => recordVisit(p ?? emptyProgress("1.1"), 1));
    await db.query(`delete from "user" where id = $1`, [temp]);
    expect((await db.query("select count(*)::int as n from genie_lesson_progress where intern_id = $1", [temp])).rows[0].n).toBe(0);
  });
});

// Version 2 module records, the admin list and the learner directory, on the same throwaway
// database (migration 002).
d("Postgres record store and roles (Version 2)", () => {
  let db: pg.Pool;
  const ada = `test-v2-ada-${Date.now()}`;
  const grace = `test-v2-grace-${Date.now()}`;
  const boss = `test-v2-boss-${Date.now()}`;
  const m: V2Module = {
    n: 2,
    title: "Second module",
    outcome: "Outcome",
    recordTitle: "Website plan",
    outcomeLabel: null,
    checkpoint: "2.2",
    fields: [
      { id: "plan", lesson: "2.1", label: "Plan", help: null, kind: "long", required: true },
      { id: "choice", lesson: "2.2", label: "Choice", help: null, kind: "short", required: true },
    ],
    carry: [],
    lessons: [],
  };
  const T1 = "2026-12-01T09:00:00.000Z";
  const T2 = "2026-12-01T09:05:00.000Z";

  beforeAll(async () => {
    db = new pg.Pool({ connectionString: url });
    for (const id of [ada, grace, boss]) {
      await db.query(`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ($1, $2, $3, true, now(), now())`, [id, `Test ${id}`, `${id}@example.com`]);
    }
    await db.query("insert into genie_admins (user_id) values ($1)", [boss]);
  });
  afterAll(async () => {
    await db.query(`delete from "user" where id = any($1)`, [[ada, grace, boss]]);
    await db.end();
  });

  it("keeps a draft private: the shared view never returns it, and another learner has nothing", async () => {
    const store = new PgRecordStore(db);
    await store.update(ada, "v2", 2, (c) => applyDraft(m, "v2", c, { answers: { plan: "Ada's private draft" }, rev: 1 }, T1));
    expect((await store.list(ada, "v2"))[0]!.draft!.answers.plan).toBe("Ada's private draft");
    expect(await store.list(grace, "v2")).toEqual([]);
    const shared = await store.listShared(ada, "v2");
    expect(shared).toHaveLength(1);
    expect(shared[0]!.submission).toBeNull();
    expect(JSON.stringify(shared)).not.toContain("private draft");
  });

  it("stores one completion for 8 simultaneous submissions, with answers and date together", async () => {
    const store = new PgRecordStore(db);
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => store.update(ada, "v2", 2, (c) => applySubmit(m, "v2", c, { plan: "Final plan", choice: `Attempt ${i}` }, T2, `${i}`.repeat(16)))));
    expect(results.filter((r) => r.state === "submitted" && r.first)).toHaveLength(1);
    const { rows } = await db.query("select submitted_at, data from genie_module_records where intern_id = $1 and curriculum = 'v2'", [ada]);
    expect(rows).toHaveLength(1);
    expect(new Date(rows[0].submitted_at).toISOString()).toBe(T2);
    expect(rows[0].data.draft).toBeNull();
    const shared = await store.listShared(ada, "v2");
    expect(shared[0]!.submission!.answers.map((a) => a.question)).toEqual(["Plan", "Choice"]);
  });

  it("does not let a late draft save or a rewrite change the submission", async () => {
    const store = new PgRecordStore(db);
    const before = (await store.list(ada, "v2"))[0]!.submission;
    const late = await store.update(ada, "v2", 2, (c) => applyDraft(m, "v2", c, { answers: { plan: "Stale" }, rev: 1 }, "2026-12-02T00:00:00.000Z"));
    expect(late.state).toBe("submitted");
    await expect(store.update(ada, "v2", 2, (c) => ({ next: { ...c!, submission: null }, result: null }))).rejects.toThrow("A submitted record cannot be changed");
    expect((await store.list(ada, "v2"))[0]!.submission).toEqual(before);
  });

  it("keeps curriculum versions apart and reports last activity", async () => {
    const store = new PgRecordStore(db);
    await store.update(grace, "v3", 1, (c) => applyRead("v3", 1, c, "1.1", T1));
    expect(await store.list(grace, "v2")).toEqual([]);
    expect((await store.activity("v2")).get(ada)).toBeTruthy();
    expect((await store.activity("v2")).has(grace)).toBe(false);
  });

  it("knows who is an admin, and lists only learners in the directory", async () => {
    // The same question sign-in asks to decide a person's role.
    const isAdmin = async (id: string) => (await db.query("select 1 from genie_admins where user_id = $1", [id])).rows.length > 0;
    expect(await isAdmin(boss)).toBe(true);
    expect(await isAdmin(ada)).toBe(false);
    const directory = new PgDirectory(db);
    const ids = (await directory.learners()).map((l) => l.id);
    expect(ids).toContain(ada);
    expect(ids).toContain(grace);
    expect(ids).not.toContain(boss);
    expect(await directory.learner(boss)).toBeNull();
    expect((await directory.learner(ada))?.email).toBe(`${ada}@example.com`);
  });

  it("removes a learner's records with their account", async () => {
    await db.query(`delete from "user" where id = $1`, [grace]);
    const { rows } = await db.query("select 1 from genie_module_records where intern_id = $1", [grace]);
    expect(rows).toHaveLength(0);
  });
});

if (!url) {
  describe("Postgres stores (Neon)", () => {
    it.skip("skipped: set TEST_DATABASE_URL to a migrated throwaway database to run them", () => {});
  });
}
