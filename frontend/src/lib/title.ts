import { useEffect } from "react";
import { t } from "./messages";
import type { MessageKey } from "./messages";

/** Name the page in the browser tab and history, in the current language. */
export function usePageTitle(page: MessageKey): void {
  const title = `${t(page)} · ${t("app_name")}`;
  useEffect(() => {
    document.title = title;
  }, [title]);
}
