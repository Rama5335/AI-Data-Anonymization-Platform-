import { getLang, setLang, t } from "../lib/messages";
import type { Lang } from "../lib/messages";

const OPTIONS: ReadonlyArray<{ code: Lang; short: string; name: string }> = [
  { code: "tr", short: "TR", name: "Türkçe" },
  { code: "en", short: "EN", name: "English" },
];

export function LanguageSwitch() {
  const active = getLang();
  return (
    <div role="group" aria-label={t("language")} className="flex gap-1">
      {OPTIONS.map(({ code, short, name }) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-label={name}
          aria-pressed={code === active}
          onClick={() => setLang(code)}
          className={`min-h-8 min-w-9 rounded-lg px-2 text-xs font-semibold transition-colors ${
            code === active ? "bg-ink text-white" : "text-mute hover:text-ink"
          }`}
        >
          {short}
        </button>
      ))}
    </div>
  );
}
