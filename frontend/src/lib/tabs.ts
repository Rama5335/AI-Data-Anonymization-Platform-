import type { MessageKey } from "./messages";

export const TABS = [
  "dashboard",
  "schema",
  "approval",
  "backup",
  "execution",
  "audit",
  "workflow",
  "settings",
  "servers",
  "users",
] as const;

export type Tab = (typeof TABS)[number];

// These views call admin-only endpoints (backup create/list, audit read,
// user management), so they are hidden for ordinary users.
const ADMIN_ONLY: ReadonlySet<Tab> = new Set<Tab>(["backup", "audit", "users"]);

export function canOpen(tab: Tab, isAdmin: boolean): boolean {
  return isAdmin || !ADMIN_ONLY.has(tab);
}

export function tabRoute(tab: Tab): string {
  return tab === "dashboard" ? "/" : `/${tab}`;
}

/** The page a route names, or ``null`` when there is no such page. */
export function routeTab(route: string): Tab | null {
  return TABS.find((tab) => tabRoute(tab) === route) ?? null;
}

export function tabTitle(tab: Tab): MessageKey {
  return `tab_${tab}`;
}
