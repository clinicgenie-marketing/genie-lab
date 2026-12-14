"use client";

import { Tooltip } from "../Tooltip";
import { HelpIcon } from "../icons";
import { useHelp } from "./HelpContext";

/**
 * Opens the Help drawer. Icon-only, so it has an accessible name and a tooltip. `labelled`
 * adds the word beside the icon where the bar is a sidebar; the stylesheet shows the word
 * there and the tooltip everywhere else.
 */
export function HelpButton({ labelled = false }: { labelled?: boolean }) {
  const { open, setOpen } = useHelp();
  return (
    <Tooltip label="Help" align="end" suppressed={open}>
      <button
        type="button"
        className={`ob-btn gl-barbtn ob-btn--icon${labelled ? " gl-helpbtn--labelled" : ""}`}
        aria-label="Help"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <HelpIcon />
        {labelled ? <span className="gl-helpbtn__label">Help</span> : null}
      </button>
    </Tooltip>
  );
}
