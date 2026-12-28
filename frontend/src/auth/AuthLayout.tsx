import type { FormEvent, ReactNode } from "react";
import { LanguageSwitch } from "../components/LanguageSwitch";
import { t } from "../lib/messages";

/** The card shared by the sign-in and registration pages. */
export function AuthLayout(props: {
  title: string;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-paper p-6">
      <form
        onSubmit={props.onSubmit}
        noValidate
        className="bg-card hairline rounded-2xl p-6 w-full max-w-sm space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-sm text-mute">{t("app_name")}</p>
            <h1 className="font-display text-2xl text-ink mt-1">{props.title}</h1>
          </div>
          <LanguageSwitch />
        </div>
        <p className="text-xs text-mute">{t("required_legend")}</p>
        {props.children}
      </form>
    </main>
  );
}

/** Text link with a comfortable click and touch area. */
export function AuthLink(props: {
  onClick: () => void;
  expanded?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-expanded={props.expanded}
      className="flex min-h-11 w-full items-center justify-center text-sm text-ink underline underline-offset-4 decoration-rule hover:decoration-ink"
    >
      {props.children}
    </button>
  );
}
