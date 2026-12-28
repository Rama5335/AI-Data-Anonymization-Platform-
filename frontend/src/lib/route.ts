import { useEffect, useSyncExternalStore } from "react";
import { t } from "./messages";

// The page is kept in the URL hash (``/#/register``): it survives a reload,
// works with Back and Forward, and cannot collide with API paths such as
// ``/users`` that the development server forwards to the backend.
function fromUrl(): string {
  return window.location.hash.replace(/^#/, "") || "/";
}

// The page being shown. It follows the URL, except while someone decides to
// stay because of unsaved input.
let shown = fromUrl();
const listeners = new Set<() => void>();
const unsaved = new Set<symbol>();

/** True when leaving is fine: nothing is unsaved, or the user agreed. */
function mayLeave(): boolean {
  if (unsaved.size === 0) return true;
  if (!window.confirm(t("unsaved_confirm"))) return false;
  unsaved.clear();
  return true;
}

function show(route: string): void {
  shown = route;
  listeners.forEach((notify) => notify());
}

function onUrlChange(): void {
  const next = fromUrl();
  if (next === shown) return;
  if (mayLeave()) show(next);
  // Staying: put the address of the page that is still open back.
  else window.history.replaceState(null, "", `#${shown}`);
}

window.addEventListener("hashchange", onUrlChange);
window.addEventListener("popstate", onUrlChange);
// Menu links are plain links. Ask before the browser follows one: afterwards
// it would already have added a history entry, and Back would seem dead.
document.addEventListener("click", (e) => {
  if (unsaved.size === 0 || e.defaultPrevented || e.button !== 0) return;
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // new tab or window
  const link = e.target instanceof Element ? e.target.closest('a[href^="#/"]') : null;
  if (!link) return;
  e.preventDefault();
  navigate(link.getAttribute("href")!.slice(1));
});
window.addEventListener("beforeunload", (e) => {
  if (unsaved.size > 0) e.preventDefault();
});

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRoute(): string {
  return useSyncExternalStore(subscribe, () => shown);
}

/** Go to a page. Returns ``false`` when the user chose to stay. */
export function navigate(route: string, options: { replace?: boolean } = {}): boolean {
  if (!mayLeave()) return false;
  if (route === shown) return true;
  const url = `#${route}`;
  if (options.replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
  show(route);
  return true;
}

/** While ``dirty``, ask before this page is left or closed. */
export function useUnsavedGuard(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;
    const token = Symbol("unsaved");
    unsaved.add(token);
    return () => {
      unsaved.delete(token);
    };
  }, [dirty]);
}
