import { useEffect, useId, useRef, useState } from "react";
import { t } from "../lib/messages";
import { TABS, canOpen, tabRoute, tabTitle } from "../lib/tabs";
import type { Tab } from "../lib/tabs";

/**
 * Page menu. It opens over the page, so nothing below it moves, and closes
 * with Escape, a click elsewhere, or a choice. The entries are real links:
 * they can be copied or opened in a new browser tab.
 */
export function WorkspaceMenu({ active, isAdmin }: { active: Tab | null; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onOutside = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
    };
  }, [open]);

  return (
    <nav ref={rootRef} aria-label={t("workspace")} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-pink-200 bg-white px-4 text-left text-sm shadow-sm transition-colors hover:border-pink-300 sm:w-auto sm:min-w-[20rem]"
      >
        <span aria-hidden className="text-base text-pink-800">
          {open ? "✕" : "☰"}
        </span>
        <span className="font-semibold text-pink-800">{t("workspace")}</span>
        {active ? <span className="ml-auto text-ink">{t(tabTitle(active))}</span> : null}
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="absolute left-0 top-full z-20 mt-2 w-full gap-1 rounded-xl border border-pink-200 bg-white p-2 shadow-lg sm:w-[24rem] sm:grid-cols-2 [&:not([hidden])]:grid"
      >
        {TABS.filter((tab) => canOpen(tab, isAdmin)).map((tab) => (
          <li key={tab}>
            <a
              href={`#${tabRoute(tab)}`}
              aria-current={tab === active ? "page" : undefined}
              onClick={() => setOpen(false)}
              className={
                tab === active
                  ? "flex min-h-10 items-center rounded-lg bg-pink-800 px-3 text-sm font-semibold text-white"
                  : "flex min-h-10 items-center rounded-lg px-3 text-sm text-ink hover:bg-slate-100"
              }
            >
              {t(tabTitle(tab))}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
