import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getIdentity } from "@/lib/identity";
import { isDatabaseMode } from "@/lib/platform/db";

/** An admin goes to the intern list. A learner's first visit goes to the Welcome tour; after that, straight to Home. */
export default async function Root() {
  await connection();
  const { intern, settings } = await getIdentity();
  if (isDatabaseMode() && !intern) redirect("/sign-in");
  if (intern?.role === "admin") redirect("/admin");
  redirect(intern && !settings.welcomeCompletedAt ? "/welcome" : "/home");
}
