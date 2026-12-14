"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FolderCheck, LayoutDashboard, Settings, Users, type LucideIcon } from "lucide-react";
import { adminNav, mainNav, navCurrent } from "@/lib/nav";
import { AccountMenu } from "./AccountMenu";
import { Avatar } from "./Avatar";
import { HelpButton } from "./help/HelpButton";
import { Brand } from "@/components/Brand";

const NAV_ICONS: Record<(typeof mainNav)[number]["section"] | typeof adminNav.section, LucideIcon> = {
  "/home": LayoutDashboard,
  "/modules": BookOpen,
  "/work": FolderCheck,
  "/admin": Users,
};

const iconProps = { size: 20, "aria-hidden": true, focusable: false } as const;

/**
 * The main bar on every page except lessons. From 1024px it is a sidebar: the platform
 * name in plain type (no logo exists), the four main items with icons, then Help, Settings
 * and the learner at the foot. Below 1024px it lies across the top: name, Help, Settings
 * and initials on one row, the main items as text on their own full-width row. A signed-in
 * admin has one more item, Interns. Below 768px
 * Settings and the initials move into the account menu; Help stays in the bar at every
 * width because it fits. No notifications in version 1.
 */
export function TopBar({ brand, initials, name, admin = false }: { brand: string; initials: string | null; name: string | null; admin?: boolean }) {
  const pathname = usePathname();
  const items = admin ? [...mainNav, adminNav] : mainNav;
  return (
    <header className="ob-topbar gl-topbar">
      <Link className="ob-brand gl-brand gl-topbar__brand" href="/home">
        <Brand name={brand} />
      </Link>
      <nav className="gl-topbar__nav" aria-label="Main">
        <p className="ob-p gl-topbar__label" aria-hidden="true">
          Overview
        </p>
        <ul className="ob-nav">
          {items.map((item) => {
            const current = navCurrent(item.section, item.href, pathname);
            const Icon = NAV_ICONS[item.section];
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={current || undefined}>
                  <Icon {...iconProps} className="gl-topbar__icon" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="ob-utils gl-topbar__utils">
        <p className="ob-p gl-topbar__label" aria-hidden="true">
          Account
        </p>
        <HelpButton labelled />
        <Link className="ob-btn gl-barbtn gl-topbar__settings gl-topbar__wide" href="/settings" aria-current={pathname === "/settings" ? "page" : undefined}>
          <Settings {...iconProps} className="gl-topbar__icon" />
          Settings
        </Link>
        <span className="gl-topbar__wide gl-topbar__who">
          <Avatar initials={initials} name={name} />
          <span className="gl-topbar__name" aria-hidden="true">
            {name ?? "Name not set"}
          </span>
        </span>
        <span className="gl-topbar__menu">
          <AccountMenu initials={initials} name={name} />
        </span>
      </div>
    </header>
  );
}
