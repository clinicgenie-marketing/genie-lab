/**
 * The storage the app uses: Neon (Postgres) when DATABASE_URL is set, local JSON files in
 * development otherwise. Everything that reads or writes intern data imports from here.
 */
import { isDatabaseMode, pool } from "./db";
import { LocalFileStorage, type FileStorage } from "./files";
import { PgFileStorage, PgProgressStore, PgRecordStore, PgSettingsStore, PgWorkStore } from "./pg-stores";
import { LocalJsonProgressStore, type ProgressStore } from "./progress";
import { LocalJsonRecordStore, type RecordStore } from "./records";
import { LocalJsonSettingsStore, type SettingsStore } from "./settings";
import { LocalJsonWorkStore, type WorkStore } from "./work";

type Stores = { progress: ProgressStore; work: WorkStore; settings: SettingsStore; files: FileStorage; records: RecordStore };

const g = globalThis as unknown as { __genieStores?: Stores };

function create(): Stores {
  if (isDatabaseMode()) {
    const db = pool();
    return { progress: new PgProgressStore(db), work: new PgWorkStore(db), settings: new PgSettingsStore(db), files: new PgFileStorage(db), records: new PgRecordStore(db) };
  }
  return { progress: new LocalJsonProgressStore(), work: new LocalJsonWorkStore(), settings: new LocalJsonSettingsStore(), files: new LocalFileStorage(), records: new LocalJsonRecordStore() };
}

// Recreated when a newer version of this file adds a store, so a long-running server never holds a partial set.
const stores = g.__genieStores?.records ? g.__genieStores : (g.__genieStores = create());

export const progressStore = stores.progress;
export const workStore = stores.work;
export const settingsStore = stores.settings;
export const fileStorage = stores.files;
export const recordStore = stores.records;
