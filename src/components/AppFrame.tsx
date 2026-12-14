import type { ReactNode } from "react";
import { CanvasScroll } from "./CanvasScroll";

/**
 * The application frame: the `outer` backdrop, a white `shell` frame holding the bar, and
 * the `canvas` interior. Content stays in normal page flow.
 *
 * `sidebar` is the signed-in layout: from 1024px the frame fills the window exactly, the
 * bar stands beside the canvas as a sidebar and the canvas scrolls inside the frame; below
 * that the bar lies across the top and the page scrolls. `bar` keeps the bar on top at every
 * width, for lessons and the pages with no navigation (sign-in, shared links, not found).
 */
export function AppFrame({ bar, children, layout = "bar" }: { bar: ReactNode; children: ReactNode; layout?: "sidebar" | "bar" }) {
  return (
    <div className={`ob-outer gl-outer gl-outer--${layout}`}>
      <div className={`ob-frame gl-frame gl-frame--${layout}`}>
        {layout === "sidebar" ? <CanvasScroll /> : null}
        {bar}
        <main id="main" tabIndex={-1} className="ob-canvas gl-canvas">
          <div className="gl-content">{children}</div>
        </main>
      </div>
    </div>
  );
}
