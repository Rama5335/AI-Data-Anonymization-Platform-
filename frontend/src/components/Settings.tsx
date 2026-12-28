import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { t } from "../lib/messages";
import { ErrorBox } from "./ErrorBox";

type SettingsData = {
  llm_provider: string;
  ollama_model: string;
  ollama_base_url: string | null;
  backup_dir: string | null;
  backup_keep: number;
  safe_update_batch_size: number;
  credential_encryption_key_set: boolean;
};

export function SettingsView() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getSettings().then(setSettings).catch((e) => setError((e as Error).message));
  }, []);

  if (error) return <ErrorBox message={error} />;
  if (!settings) return <p className="text-mute text-sm p-4">{t("loading")}</p>;

  const rows: Array<[string, string]> = [
    [t("settings_llm"), settings.llm_provider],
    [t("settings_model"), settings.ollama_model],
    // The server sends these to administrators only.
    ...(settings.ollama_base_url
      ? [[t("settings_url"), settings.ollama_base_url] as [string, string]]
      : []),
    ...(settings.backup_dir
      ? [[t("settings_backup_dir"), settings.backup_dir] as [string, string]]
      : []),
    [t("settings_backup_keep"), t("settings_backup_keep_value", { n: settings.backup_keep })],
    [t("settings_batch"), t("settings_batch_value", { n: settings.safe_update_batch_size })],
    [t("settings_encryption"), settings.credential_encryption_key_set ? t("yes") : t("no")],
  ];

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-3 hairline-b pb-3">
        <p className="font-display text-lg text-ink">{t("tab_settings")}</p>
        <p className="text-xs text-mute">{t("settings_note")}</p>
      </header>
      <div className="hairline">
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="text-left text-mute">
                <th className="px-4 py-2 font-normal w-64">{t("settings_key")}</th>
                <th className="px-2 py-2 font-normal">{t("settings_value")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k} className="hairline-t">
                  <td className="px-4 py-2 text-ink">{k}</td>
                  <td className="px-2 py-2 text-ink">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-[10px] font-mono text-mute">
        {t("settings_edit", { file: "backend/.env" })}
      </p>
    </div>
  );
}
