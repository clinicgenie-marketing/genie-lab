"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * From 1024px the signed-in frame fills the window and the canvas (main#main) scrolls
 * inside it, so two things the browser does for a scrolling page are done here instead:
 * a new page starts at the top, and the scrolling keys work while nothing has focus.
 * Below 1024px the page itself scrolls and this does nothing.
 */
export function CanvasScroll() {
  const pathname = usePathname();

  useEffect(() => {
    // A link to a place on the page (#term) is left to the browser.
    if (!window.location.hash) document.getElementById("main")?.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      // Only when no control has focus; a focused control keeps its own keys.
      if (e.target !== document.body && e.target !== document.documentElement) return;
      const main = document.getElementById("main");
      if (!main || main.scrollHeight <= main.clientHeight) return;
      const page = main.clientHeight * 0.875;
      const line = 40;
      if (e.key === "Home") main.scrollTo({ top: 0 });
      else if (e.key === "End") main.scrollTo({ top: main.scrollHeight });
      else if (e.key === "PageDown") main.scrollBy({ top: page });
      else if (e.key === "PageUp") main.scrollBy({ top: -page });
      else if (e.key === " ") main.scrollBy({ top: e.shiftKey ? -page : page });
      else if (e.key === "ArrowDown") main.scrollBy({ top: line });
      else if (e.key === "ArrowUp") main.scrollBy({ top: -line });
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return null;
}
