import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { formatDateTime, t } from "../lib/messages";
import type { JobProgress } from "../lib/types";
import { ErrorBox } from "./ErrorBox";

/** Earlier jobs and how they ended. Read-only; needs no connection. */
export function JobHistory({ isAdmin, refreshKey }: { isAdmin: boolean; refreshKey: unknown }) {
  const [jobs, setJobs] = useState<JobProgress[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setJobs(await api.listJobs());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  return (
    <section className="hairline bg-card" aria-labelledby="job-history">
      <div className="px-4 py-3 hairline-b">
        <h3 id="job-history" className="text-sm font-semibold text-ink">
          {t("history_title")}
        </h3>
        <p className="text-xs text-mute">{t(isAdmin ? "history_note_admin" : "history_note")}</p>
      </div>
      <ErrorBox message={error} />
      {jobs === null ? (
        error ? null : (
          <p role="status" className="p-4 text-sm text-mute">
            {t("loading")}
          </p>
        )
      ) : jobs.length === 0 ? (
        <p className="p-4 text-sm text-ink">{t("history_empty")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-mute">
                <th className="px-4 py-2 font-normal">{t("history_started")}</th>
                <th className="px-2 py-2 font-normal">{t("database")}</th>
                {isAdmin ? <th className="px-2 py-2 font-normal">{t("role_user")}</th> : null}
                <th className="px-2 py-2 font-normal text-right">{t("history_approved")}</th>
                <th className="px-2 py-2 font-normal">{t("audit_outcome")}</th>
                <th className="px-4 py-2 font-normal text-right">{t("rows")}</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.job_id} className="hairline-t text-ink">
                  <td className="px-4 py-2 whitespace-nowrap">{formatDateTime(job.created_at)}</td>
                  <td className="px-2 py-2 break-words">{job.database}</td>
                  {isAdmin ? <td className="px-2 py-2 break-words">{job.requested_by}</td> : null}
                  <td className="px-2 py-2 text-right">{job.approved}</td>
                  <td className="px-2 py-2">
                    {t(`history_${job.result}`)}
                    {job.result_at ? (
                      <span className="block whitespace-nowrap text-mute">
                        {formatDateTime(job.result_at)}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-2 text-right">{job.rows_updated ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
