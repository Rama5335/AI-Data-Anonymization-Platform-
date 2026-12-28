import { focusConnectionPanel } from "../lib/focus";
import { t } from "../lib/messages";
import type { MessageKey } from "../lib/messages";
import { tabRoute } from "../lib/tabs";
import type { Tab } from "../lib/tabs";

/** Names the page, says what is missing, and leads to where it is done. */
export function Prerequisite(props: { title: MessageKey; text: MessageKey; goTo?: Tab }) {
  return (
    <div className="hairline bg-card p-8 text-center">
      <h2 className="font-display text-xl text-ink">{t(props.title)}</h2>
      <p className="mx-auto mt-2 max-w-prose text-sm text-ink">{t(props.text)}</p>
      {props.goTo ? (
        <a href={`#${tabRoute(props.goTo)}`} className="btn mt-4">
          {t("go_to_page", { page: t(`tab_${props.goTo}`) })}
        </a>
      ) : (
        <button type="button" className="btn mt-4" onClick={focusConnectionPanel}>
          {t("go_to_connection")}
        </button>
      )}
    </div>
  );
}
