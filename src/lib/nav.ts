/** The main destinations of the Version 2 course, in a fixed order. */
export const mainNav = [
  { label: "Home", href: "/home", section: "/home" },
  { label: "Modules", href: "/modules", section: "/modules" },
  { label: "My work", href: "/work", section: "/work" },
] as const;

/** A fifth destination, shown only to a signed-in admin. */
export const adminNav = { label: "Interns", href: "/admin", section: "/admin" } as const;

/**
 * Version 1 pages (the 10-day syllabus, its days and its Toolkit) are an archive reached
 * from My work, so My work stays marked while on one.
 */
const sectionAliases: Record<string, string> = { "/syllabus": "/work", "/day": "/work", "/toolkit": "/work" };

/**
 * How a main item relates to the current path: "page" when it is the page itself,
 * "true" when the path is inside its section, false otherwise.
 */
export function navCurrent(section: string, href: string, pathname: string): "page" | "true" | false {
  if (pathname === href) return "page";
  const first = "/" + (pathname.split("/")[1] ?? "");
  const owner = sectionAliases[first] ?? first;
  return owner === section ? "true" : false;
}
