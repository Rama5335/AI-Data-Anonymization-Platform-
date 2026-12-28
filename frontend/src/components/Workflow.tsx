import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { formatDateTime, label, t } from "../lib/messages";
import type { JobProgress, WorkflowState } from "../lib/types";
import type { StepState } from "../lib/workflow";
import { ErrorBox } from "./ErrorBox";
import { WorkflowSteps } from "./WorkflowSteps";

type Props = {
  jobId: string | null;
  target: string;
  progress: JobProgress | null;
  states: StepState[];
  isAdmin: boolean;
};

export function WorkflowView({ jobId, target, progress, states, isAdmin }: Props) {
  return (
    <div className="space-y-4">
      <header className="hairline-b pb-3">
        <h2 className="font-display text-lg text-ink">{t("tab_workflow")}</h2>
        <p className="mt-1 break-words text-xs text-ink">
          {jobId
            ? `${t("workflow_target")}: ${target} · ${t("job_ref", { id: jobId.slice(0, 8) })}`
            : t("workflow_run_first")}
        </p>
      </header>
      <WorkflowSteps states={states} progress={progress} isAdmin={isAdmin} detailed />
      {jobId ? <ManualPhase key={jobId} jobId={jobId} /> : null}
    </div>
  );
}

/** The phase kept by hand. It is a note for the team and starts nothing. */
function ManualPhase({ jobId }: { jobId: string }) {
  const [state, setState] = useState<WorkflowState | null>(null);
  const [phases, setPhases] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setState(await api.getWorkflowState(jobId));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [jobId]);

  useEffect(() => {
    void refresh();
    api.getPhases().then(setPhases, (e: Error) => setError(e.message));
  }, [refresh]);

  async function advance(phase: string) {
    setBusy(true);
    try {
      await api.transitionWorkflow(jobId, phase);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const next = state ? (phases[state.phase] ?? null) : null;
  return (
    <details className="hairline bg-card px-4 py-3">
      <summary className="cursor-pointer text-sm text-ink">{t("manual_phase")}</summary>
      <div className="mt-3 space-y-3">
        <p className="text-xs text-mute">{t("manual_phase_note")}</p>
        <ErrorBox message={error} />
        {state ? (
          <p className="text-xs text-ink">
            {t("workflow_phase")}: <strong>{label("phase", state.phase)}</strong> ·{" "}
            {t("workflow_updated", { time: formatDateTime(state.updated_at) })}
            {state.is_stale ? <span className="text-flag"> · {t("workflow_stale")}</span> : null}
          </p>
        ) : null}
        {next?.length ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-mute">{t("workflow_advance")}:</span>
            {next.map((phase) => (
              <button
                key={phase}
                type="button"
                className="btn-ghost"
                onClick={() => void advance(phase)}
                disabled={busy}
              >
                {label("phase", phase)}
              </button>
            ))}
          </div>
        ) : next ? (
          <p className="text-xs text-mute">{t("workflow_terminal")}</p>
        ) : null}
      </div>
    </details>
  );
}
