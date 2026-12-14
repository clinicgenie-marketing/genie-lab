/**
 * Who the learners are, for the admin views. With a database, every account that is not an
 * admin. In local development, everyone with saved data in .data/.
 */
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import type { Pool } from "pg";
import { isDatabaseMode, pool } from "./db";
import { dataDir, SAFE_ID } from "./json-file";
import { LocalJsonSettingsStore } from "./settings";

export type Learner = { id: string; name: string | null; email: string | null };

export interface Directory {
  learners(): Promise<Learner[]>;
  learner(id: string): Promise<Learner | null>;
}

export class PgDirectory implements Directory {
  constructor(private readonly db: Pool) {}

  async learners(): Promise<Learner[]> {
    const { rows } = await this.db.query<Learner>(
      `select u.id, u.name, u.email from "user" u where not exists (select 1 from genie_admins a where a.user_id = u.id) order by lower(u.name), u.id`,
    );
    return rows.map((r) => ({ id: r.id, name: r.name?.trim() || null, email: r.email ?? null }));
  }

  async learner(id: string): Promise<Learner | null> {
    const { rows } = await this.db.query<Learner>(
      `select u.id, u.name, u.email from "user" u where u.id = $1 and not exists (select 1 from genie_admins a where a.user_id = u.id)`,
      [id],
    );
    const r = rows[0];
    return r ? { id: r.id, name: r.name?.trim() || null, email: r.email ?? null } : null;
  }
}

/** Local development: learners are the people with files in .data/. */
export class LocalDirectory implements Directory {
  constructor(private readonly root = dataDir()) {}

  private async ids(): Promise<string[]> {
    const found = new Set<string>();
    for (const folder of ["records", "progress", "work"]) {
      let names: string[];
      try {
        names = await readdir(join(this.root, folder));
      } catch {
        continue;
      }
      for (const name of names) {
        if (!name.endsWith(".json")) continue;
        const id = name.slice(0, -5);
        if (SAFE_ID.test(id)) found.add(id);
      }
    }
    return [...found].sort();
  }

  private async named(id: string): Promise<Learner> {
    const settings = await new LocalJsonSettingsStore(join(this.root, "settings")).get(id);
    return { id, name: settings.name, email: null };
  }

  async learners(): Promise<Learner[]> {
    return Promise.all((await this.ids()).map((id) => this.named(id)));
  }

  async learner(id: string): Promise<Learner | null> {
    if (!SAFE_ID.test(id) || !(await this.ids()).includes(id)) return null;
    return this.named(id);
  }
}

const g = globalThis as unknown as { __genieDirectory?: Directory };
export const directory: Directory = (g.__genieDirectory ??= isDatabaseMode() ? new PgDirectory(pool()) : new LocalDirectory());
