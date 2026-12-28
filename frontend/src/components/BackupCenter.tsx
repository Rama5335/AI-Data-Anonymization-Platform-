import { useEffect, useId, useMemo, useState } from "react";
import { api } from "../lib/api";
import { formatDateTime, t } from "../lib/messages";
import { ErrorBox } from "./ErrorBox";
import { Prerequisite } from "./Prerequisite";
import type {
  BackupList,
  BackupRecord,
  BackupResult,
  ConnectionDetails,
} from "../lib/types";

type Props = {
  conn: ConnectionDetails;
  selectedDatabase: string | null;
  jobId: string | null;
};

export function BackupCenter({ conn, selectedDatabase, jobId }: Props) {
  const [list, setList] = useState<BackupList | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [backingUp, setBackingUp] = useState<boolean>(false);
  const [last, setLast] = useState<BackupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Kept as typed: an empty field stays empty instead of turning into 0.
  // ``null`` until the user types; then the server's own setting no longer
  // applies.
  const [keepText, setKeepText] = useState<string | null>(null);
  const [defaultKeep, setDefaultKeep] = useState<number | null>(null);
  const keepId = useId();
  const keepValue = keepText ?? (defaultKeep === null ? "" : String(defaultKeep));
  const keep = parseKeep(keepValue);
  const keepWrong = keepText !== null && keep === null;
  const [rollbackPath, setRollbackPath] = useState<string>("");
  const [rollbackBusy, setRollbackBusy] = useState<boolean>(false);
  const [rollbackResult, setRollbackResult] = useState<string | null>(null);

  const records = useMemo<BackupRecord[]>(() => {
    if (!list) return [];
    if (list.records.length > 0) return list.records;
    // Backwards compatibility with an API that only returned paths.
    return list.files.map((path) => ({
      backup_path: path,
      database: selectedDatabase ?? "",
      size_bytes: 0,
      verified: false,
      created_at: "",
      job_id: null,
    }));
  }, [list, selectedDatabase]);

  const verifiedRecords = useMemo(
    () => records.filter((r) => r.verified),
    [records],
  );

  async function refresh() {
    if (!selectedDatabase) return;
    setBusy(true);
    try {
      const r = await api.listBackups(selectedDatabase);
      setList(r);
      setError(null);
      const newestVerified = r.records.find((rec) => rec.verified);
      if (newestVerified) {
        setRollbackPath((current) => current || newestVerified.backup_path);
      }
    } catch (e) {
      setList(null);
      setError(`${t("backup_list_failed")}\n${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    // Clear the previous database's backups before loading the new list.
    setList(null);
    setRollbackPath("");
    setError(null);
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDatabase]);

  useEffect(() => {
    let cancelled = false;
    api.getSettings().then(
      (settings) => {
        if (!cancelled) setDefaultKeep(settings.backup_keep);
      },
      () => undefined, // the field stays empty and the server's value is used
    );
    return () => {
      cancelled = true;
    };
  }, []);

  async function runBackup() {
    if (!selectedDatabase || keepWrong) return;
    setBusy(true);
    setBackingUp(true);
    setError(null);
    try {
      const res = await api.runBackup(
        { ...conn, database: selectedDatabase },
        selectedDatabase,
        // Left alone, BACKUP_KEEP on the server decides.
        keepText === null ? null : keep,
        jobId,
      );
      setLast(res);
      setRollbackPath(res.backup_path);
      setBackingUp(false);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBackingUp(false);
      setBusy(false);
    }
  }

  async function runRollback() {
    if (!selectedDatabase || !rollbackPath) return;
    if (!window.confirm(t("backup_restore_confirm", { db: selectedDatabase }))) return;
    setRollbackBusy(true);
    setRollbackResult(null);
    setError(null);
    try {
      const res = await api.rollback({
        connection: { ...conn, database: selectedDatabase },
        backup_path: rollbackPath,
        database: selectedDatabase,
      });
      setRollbackResult(t("backup_restored", { db: res.database }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRollbackBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <header className="space-y-3 hairline-b pb-3">
        <div>
          <h2 className="font-display text-lg text-ink">{t("tab_backup")}</h2>
          <p className="break-words text-xs text-mute">
            {selectedDatabase ?? t("no_database_selected")}
            {jobId ? ` · ${t("job_ref", { id: jobId.slice(0, 8) })}` : ""}
          </p>
        </div>
        {/* On a row of its own, so its width never changes the title. */}
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={keepId} className="text-sm text-ink">
            {t("backup_keep")}
          </label>
          <input
            id={keepId}
            className="input !w-24"
            inputMode="numeric"
            autoComplete="off"
            value={keepValue}
            onChange={(e) => setKeepText(e.target.value)}
            aria-invalid={keepWrong ? true : undefined}
            aria-describedby={`${keepId}-note`}
          />
          <button
            type="button"
            className="btn-accent"
            onClick={runBackup}
            disabled={!selectedDatabase || busy || keepWrong}
          >
            {backingUp ? t("backup_running") : t("backup_run")}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => void refresh()}
            disabled={busy || !selectedDatabase}
          >
            {busy && !backingUp ? t("refreshing") : t("refresh")}
          </button>
        </div>
        <p
          id={`${keepId}-note`}
          role={keepWrong ? "alert" : undefined}
          className={`text-xs ${keepWrong ? "text-flag" : "text-mute"}`}
        >
          {keepWrong
            ? t("backup_keep_invalid")
            : keep !== null
              ? t("backup_summary", { n: keep })
              : t("backup_summary_default")}
        </p>
      </header>
      <ErrorBox message={error} />
      {last ? (
        <div className="hairline p-3 text-[11px] font-mono">
          <span className="text-accent">✓</span> {t("backup_last")} ·{" "}
          <span className="text-ink">{last.backup_path}</span> ·{" "}
          {last.size_bytes > 0 ? formatBytes(last.size_bytes) : t("backup_size_unknown")} ·{" "}
          {last.verified ? t("backup_verified") : t("backup_not_verified")} ·{" "}
          {t("backup_kept", { n: last.kept_after })}
        </div>
      ) : null}
      {rollbackResult ? (
        <div className="hairline p-3 text-[11px] font-mono text-accent">{rollbackResult}</div>
      ) : null}
      {verifiedRecords.length > 0 ? (
        <div className="hairline">
          <p className="px-4 py-2 text-[11px] font-mono text-mute hairline-b">
            {t("backup_restore_title")}
          </p>
          <div className="flex items-center gap-2 px-4 py-3">
            <select
              className="input flex-1 text-[11px]"
              aria-label={t("backup_restore_title")}
              value={rollbackPath}
              onChange={(e) => setRollbackPath(e.target.value)}
            >
              <option value="">{t("backup_restore_pick")}</option>
              {verifiedRecords.map((rec) => (
                <option key={rec.backup_path} value={rec.backup_path}>
                  {fileName(rec.backup_path)} · {formatBytes(rec.size_bytes)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-ghost text-flag border-flag"
              onClick={() => void runRollback()}
              disabled={!rollbackPath || rollbackBusy || !selectedDatabase}
            >
              {rollbackBusy ? t("backup_restoring") : t("backup_restore")}
            </button>
          </div>
        </div>
      ) : null}
      {records.length > 0 ? (
        <div className="hairline">
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-xs">
              <thead>
                <tr className="text-left text-mute">
                  <th className="px-4 py-2 font-normal">{t("file")}</th>
                  <th className="px-2 py-2 font-normal">{t("database")}</th>
                  <th className="px-2 py-2 font-normal text-right">{t("size")}</th>
                  <th className="px-2 py-2 font-normal">{t("state")}</th>
                  <th className="px-2 py-2 font-normal">{t("created")}</th>
                  <th className="px-4 py-2 font-normal">{t("job")}</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec.backup_path} className="hairline-t">
                    <td className="px-4 py-2 text-ink">{fileName(rec.backup_path)}</td>
                    <td className="px-2 py-2 text-ink">{rec.database || "—"}</td>
                    <td className="px-2 py-2 text-right text-mute">
                      {rec.size_bytes > 0 ? formatBytes(rec.size_bytes) : "—"}
                    </td>
                    <td className="px-2 py-2">
                      {rec.verified ? (
                        <span className="text-accent">{t("backup_verified")}</span>
                      ) : (
                        <span className="text-flag">{t("backup_not_verified")}</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-mute">{rec.created_at ? formatDateTime(rec.created_at) : "—"}</td>
                    <td className="px-4 py-2 text-mute">
                      {rec.job_id ? rec.job_id.slice(0, 8) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : !selectedDatabase ? (
        <Prerequisite title="backup_no_database" text="backup_pick_database" />
      ) : list ? (
        <div className="hairline p-6 text-center text-mute font-mono text-sm">
          {t("backup_none", { db: selectedDatabase })}
        </div>
      ) : busy ? (
        <div role="status" className="hairline p-6 text-center text-mute text-sm">
          {t("loading")}
        </div>
      ) : null}
      <p className="text-[10px] font-mono text-mute">
        {t("backup_dir")} <span className="text-ink">{list?.backup_dir ?? "—"}</span>{" "}
        {t("backup_dir_note")}
      </p>
    </div>
  );
}

/** A whole number from 1 to 1000, or ``null``. */
function parseKeep(value: string): number | null {
  if (!/^\d{1,4}$/.test(value.trim())) return null;
  const n = Number(value);
  return n >= 1 && n <= 1000 ? n : null;
}

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}
