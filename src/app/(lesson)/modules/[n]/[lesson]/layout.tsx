import type { ReactNode } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getModuleFromParam, getV2LessonBySlug } from "@/lib/v2/curriculum";
import { getHelpData } from "@/lib/help-data";
import { requireIntern } from "@/lib/identity";
import { AppFrame } from "@/components/AppFrame";
import { HelpProvider } from "@/components/help/HelpContext";
import { ModuleLessonBar } from "@/components/v2/ModuleLessonBar";

export default async function ModuleLessonLayout({ children, params }: { children: ReactNode; params: Promise<{ n: string; lesson: string }> }) {
  const { n, lesson } = await params;
  const module = getModuleFromParam(n);
  const summary = getV2LessonBySlug(lesson);
  if (!module || !summary || summary.module !== module.n) notFound();
  await connection();
  await requireIntern();
  return (
    <HelpProvider data={await getHelpData()}>
      <AppFrame bar={<ModuleLessonBar lesson={summary} />}>{children}</AppFrame>
    </HelpProvider>
  );
}
