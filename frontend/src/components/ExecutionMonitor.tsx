import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { t } from "../lib/messages";
import { ErrorBox } from "./ErrorBox";
import { JobHistory } from "./JobHistory";
import { Prerequisite } from "./Prerequisite";
import type {
  BackupList,
  ConnectionDetails,
  UpdatePlan,
  UpdateResult,
} from "../lib/types";

type Props = {
  jobId: string | null;
  conn: ConnectionDetails;
  selectedDatabase: string | null;
  isAdmin?: boolean;
};

export function ExecutionMonitor({ jobId, conn, selectedDatabase, isAdmin = false }: Props) {
  const [plans, setPlans] = useState<UpdatePlan[]>([]);
  const [results, setResults] = useState<UpdateResult[] | null>(null);
  const [busy, setBusy] = useState<"plan" | "apply" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState<string>("");
  const [backupPath, setBackupPath] = useState<string>("");
  const [backupList, setBackupList] = useState<BackupList | null>(null);
  const [lastRun, setLastRun] = useState<{ dry_run: boolean; rows: number } | null>(null);

  useEffect(() => {
    if (!selectedDatabase) {
      setBackupList(null);
      return;
    }
    api
      .listBackups(selectedDatabase)
      .then((r) => {
        setBackupList(r);
        const verified = (r.records ?? []).find((rec) => rec.verified);
        if (verified && !backupPath) {
          setBackupPath(verified.backup_path);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDatabase]);

  if (!jobId || !selectedDatabase) {
    return (
      <div className="space-y-4">
        <Prerequisite title="tab_execution" text="execution_run_first" />
        <JobHistory isAdmin={isAdmin} refreshKey={null} />
      </div>
    );
  }

  async function handlePlan() {
    if (!jobId) return;
    setBusy("plan");
    setError(null);
    try {
      await api.prepareMasking(jobId);
      const r = await api.planUpdate(jobId, { ...conn, database: selectedDatabase });
      setPlans(r.plans);
      setResults(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function handleApply() {
    if (!jobId) return;
    setBusy("apply");
    setError(null);
    try {
      await api.prepareMasking(jobId);
      const r = await api.applyUpdate({
        job_id: jobId,
        connection: { ...conn, database: selectedDatabase },
        expected_backup_path: backupPath,
        confirm: confirmText.trim() === t("apply_phrase"),
        dry_run: false,
      });
      setResults(r.results);
      setLastRun({
        dry_run: r.dry_run,
        rows: r.results.reduce((s, x) => s + x.rows_updated, 0),
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-3 hairline-b pb-3">
        <p className="font-display text-lg text-ink">{t("tab_execution")}</p>
        <p className="text-xs text-mute">
          {selectedDatabase} · {t("job_ref", { id: jobId.slice(0, 8) })}
        </p>
        <div className="ml-auto flex items-center gap-2 text-[11px] font-mono">
          <button type="button" className="btn-ghost" onClick={handlePlan} disabled={busy !== null}>
            {busy === "plan" ? t("planning") : t("plan_run")}
          </button>
        </div>
      </header>
      <ErrorBox message={error} />
      {lastRun ? (
        <div className="hairline p-3 text-[11px] font-mono">
          <span className={lastRun.dry_run ? "text-mute" : "text-accent"}>
            {lastRun.dry_run ? t("dry_run") : t("applied")}
          </span>{" "}
          · {t("rows_touched", { n: lastRun.rows })}
        </div>
      ) : null}
      {plans.length > 0 ? (
        <div className="hairline">
          <p className="px-4 py-2 text-[10px] font-mono uppercase tracking-wider text-mute hairline-b">
            {t("plan_title", { n: plans.length })}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-xs">
              <thead>
                <tr className="text-left text-mute">
                  <th className="px-4 py-2 font-normal">{t("table")}</th>
                  <th className="px-2 py-2 font-normal">{t("column")}</th>
                  <th className="px-2 py-2 font-normal text-right">{t("rows")}</th>
                  <th className="px-2 py-2 font-normal text-right">{t("batches")}</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={`${p.table}.${p.column}`} className="hairline-t">
                    <td className="px-4 py-2 text-ink">{p.table}</td>
                    <td className="px-2 py-2 text-ink">{p.column}</td>
                    <td className="px-2 py-2 text-right text-ink">{p.row_count_estimate}</td>
                    <td className="px-2 py-2 text-right text-mute">{p.batches}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      {results ? (
        <div className="hairline">
          <p className="px-4 py-2 text-[10px] font-mono uppercase tracking-wider text-accent hairline-b">
            {t("result_title", { n: results.length })}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-xs">
              <thead>
                <tr className="text-left text-mute">
                  <th className="px-4 py-2 font-normal">{t("table")}</th>
                  <th className="px-2 py-2 font-normal">{t("column")}</th>
                  <th className="px-2 py-2 font-normal text-right">{t("rows")}</th>
                  <th className="px-2 py-2 font-normal text-right">{t("duration")}</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={`${r.table}.${r.column}`} className="hairline-t">
                    <td className="px-4 py-2 text-ink">{r.table}</td>
                    <td className="px-2 py-2 text-ink">{r.column}</td>
                    <td className="px-2 py-2 text-right text-ink">{r.rows_updated}</td>
                    <td className="px-2 py-2 text-right text-mute">{t("milliseconds", { n: r.duration_ms })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      <div className="hairline p-4 space-y-3">
        <p className="text-[10px] font-mono uppercase tracking-wider text-mute">
          {t("apply_title")}
        </p>
        {!isAdmin ? (
          <p className="text-[11px] font-mono text-mute">
            {t("apply_admin_only")}
          </p>
        ) : null}
        <label className="block text-[11px] font-mono">
          <span className="text-mute">{t("apply_backup")}</span>
          {(backupList?.records ?? []).some((r) => r.verified) ? (
            <select
              className="input mt-1 text-[11px]"
              value={backupPath}
              onChange={(e) => setBackupPath(e.target.value)}
              disabled={!isAdmin}
            >
              <option value="">{t("apply_backup_pick")}</option>
              {(backupList?.records ?? [])
                .filter((r) => r.verified)
                .map((r) => (
                  <option key={r.backup_path} value={r.backup_path}>
                    {r.backup_path}
                  </option>
                ))}
            </select>
          ) : (
            <input
              className="input mt-1"
              placeholder="/var/opt/mssql/backups/anonymizer_app_*.bak"
              value={backupPath}
              onChange={(e) => setBackupPath(e.target.value)}
              disabled={!isAdmin}
            />
          )}
        </label>
        <label className="block text-[11px] font-mono">
          <span className="text-mute">
            {t("apply_phrase_label", { phrase: t("apply_phrase") })}
          </span>
          <input
            className="input mt-1"
            placeholder={t("apply_phrase")}
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            disabled={!isAdmin}
          />
        </label>
        <button
          type="button"
          className="btn-accent"
          disabled={!isAdmin || confirmText.trim() !== t("apply_phrase") || !backupPath || busy !== null}
          onClick={handleApply}
        >
          {busy === "apply" ? t("applying") : t("apply")}
        </button>
      </div>
      <JobHistory isAdmin={isAdmin} refreshKey={results} />
    </div>
  );
}
