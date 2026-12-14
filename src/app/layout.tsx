import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Manrope, Plus_Jakarta_Sans } from "next/font/google";
import { platform } from "@/lib/content/curriculum";
import { SkipLink } from "@/components/SkipLink";
import { getIdentity } from "@/lib/identity";
import "@/styles/generated/tokens.css";
import "@/styles/generated/ds.css";
import "@/styles/theme.css";
import "@/styles/app.css";

// The two faces, self-hosted at build time. The token stacks read them from
// --font-face-heading and --font-face-body. The body face is the design system's; the
// heading face is the theme's (src/styles/theme.css, decision 12).
const heading = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-face-heading", display: "swap" });
const body = Manrope({ subsets: ["latin"], variable: "--font-face-body", display: "swap" });

export const metadata: Metadata = {
  title: { template: `%s · ${platform.name}`, default: platform.name },
  description: platform.description,
  applicationName: platform.name,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Text size and reduced motion are applied here, on the server, so pages never flash at the wrong size.
  const { settings } = await getIdentity();
  return (
    <html lang="en-GB" className={`${heading.variable} ${body.variable}`} data-text-size={settings.textSize} data-reduced-motion={String(settings.reducedMotion)}>
      <body>
        <SkipLink />
        {children}
      </body>
    </html>
  );
}
