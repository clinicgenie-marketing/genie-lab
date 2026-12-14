import type { ReactNode } from "react";
import { platform } from "@/lib/content/curriculum";
import { AppFrame } from "@/components/AppFrame";
import { Brand } from "@/components/Brand";

/** The supervisor's view: the platform name in plain type, no navigation and no sign-in. */
export function ShareShell({ children }: { children: ReactNode }) {
  return (
    <AppFrame
      bar={
        <header className="ob-topbar gl-plainbar">
          <p className="ob-brand gl-brand ob-p">
            <Brand name={platform.name} />
          </p>
        </header>
      }
    >
      {children}
    </AppFrame>
  );
}
