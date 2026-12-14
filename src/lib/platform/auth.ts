/**
 * Who is signed in. With DATABASE_URL set, student accounts come from Better Auth (email and
 * password, stored in Neon). Without it, local development signs in a single development
 * intern when GENIE_LAB_DEV=1.
 */
import { isDatabaseMode, pool } from "./db";
import type { Auth } from "./better-auth";

export type Role = "intern" | "admin";

export type Intern = {
  id: string;
  /** The intern's name, or null when it has not been set. Never invented. */
  name: string | null;
  /** "admin" for a supervisor who may read learners' progress and submitted answers. */
  role: Role;
};

export interface AuthProvider {
  /** The signed-in intern, or null when nobody is signed in. */
  getCurrentIntern(): Promise<Intern | null>;
}

/** Local development only. Active when GENIE_LAB_DEV=1 and no database is configured. */
export class DevAuthProvider implements AuthProvider {
  async getCurrentIntern(): Promise<Intern | null> {
    if (process.env.GENIE_LAB_DEV !== "1") return null;
    const name = process.env.GENIE_LAB_DEV_NAME?.trim();
    // GENIE_LAB_DEV_ID and GENIE_LAB_DEV_ROLE make this server act as one named person.
    let id = process.env.GENIE_LAB_DEV_ID?.trim() || "dev-intern";
    let role: Role = process.env.GENIE_LAB_DEV_ROLE === "admin" ? "admin" : "intern";
    // Browser tests only: with GENIE_LAB_DEV_SWITCH=1 the "genie_dev_as" cookie chooses who
    // each browser is ("learner-a", or "admin:supervisor"), so one local server can show
    // that learners and admins see only what they should. Never active with a database.
    if (process.env.GENIE_LAB_DEV_SWITCH === "1") {
      const { cookies } = await import("next/headers");
      const as = (await cookies()).get("genie_dev_as")?.value;
      if (as && /^(admin:)?[A-Za-z0-9_-]{1,40}$/.test(as)) {
        role = as.startsWith("admin:") ? "admin" : "intern";
        id = as.replace(/^admin:/, "");
      }
    }
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error("GENIE_LAB_DEV_ID may only contain letters, numbers, hyphens and underscores");
    return { id, name: name ? name : null, role };
  }
}

const g = globalThis as unknown as { __genieBetterAuth?: Promise<Auth> };

/** The Better Auth instance, created once per server process. Database mode only. */
export function betterAuthInstance(): Promise<Auth> {
  g.__genieBetterAuth ??= import("./better-auth").then((m) => m.createAuth(pool()));
  return g.__genieBetterAuth;
}

/**
 * True when the account is listed in genie_admins. A database that has not had migration
 * 002 applied yet has no admins, rather than failing every sign-in.
 */
async function isAdminAccount(userId: string): Promise<boolean> {
  try {
    const { rows } = await pool().query("select 1 from genie_admins where user_id = $1", [userId]);
    return rows.length > 0;
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") return false;
    throw e;
  }
}

/** Student accounts in Neon: reads the session cookie on the current request. */
export class BetterAuthProvider implements AuthProvider {
  async getCurrentIntern(): Promise<Intern | null> {
    const { headers } = await import("next/headers");
    const session = await (await betterAuthInstance()).api.getSession({ headers: await headers() });
    if (!session) return null;
    return { id: session.user.id, name: session.user.name?.trim() || null, role: (await isAdminAccount(session.user.id)) ? "admin" : "intern" };
  }
}

export const auth: AuthProvider = isDatabaseMode() ? new BetterAuthProvider() : new DevAuthProvider();

/** "Ada Lovelace" becomes "AL"; one word gives one letter; no name gives null. */
export function initials(name: string | null): string | null {
  if (!name) return null;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  const first = parts[0]!.charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0) : "";
  return (first + last).toLocaleUpperCase("en-GB");
}
