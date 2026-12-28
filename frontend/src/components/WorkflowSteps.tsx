import { focusConnectionPanel } from "../lib/focus";
import { t } from "../lib/messages";
import { canOpen, tabRoute } from "../lib/tabs";
import type { JobProgress } from "../lib/types";
import { WORKFLOW_STEPS } from "../lib/workflow";
import type { StepState, WorkflowStep } from "../lib/workflow";

type Props = {
  states: StepState[];
  progress: JobProgress | null;
  isAdmin: boolean;
  /** Also show how each step is done and how far it is. */
  detailed?: boolean;
};

const BOX = "flex h-full w-full flex-col items-start rounded-xl border px-4 py-3 text-left";
const LOOK: Record<StepState, string> = {
  done: "border-emerald-700/30 bg-emerald-50",
  next: "border-pink-800 bg-pink-50",
  waiting: "border-pink-100 bg-white",
};

function amount(step: WorkflowStep, progress: JobProgress | null): string | null {
  if (!progress) return null;
  if (step.key === "discover") {
    return t("step_discover_amount", { tables: progress.tables, columns: progress.columns });
  }
  if (step.key === "classify") {
    return t("step_classify_amount", { n: progress.classified, total: progress.columns });
  }
  if (step.key === "approve" && progress.classified > 0) {
    return t("step_approve_amount", { approved: progress.approved, pending: progress.pending });
  }
  if (step.key === "anonymize" && progress.rows_updated !== null) {
    return t("rows_touched", { n: progress.rows_updated });
  }
  return null;
}

export function WorkflowSteps({ states, progress, isAdmin, detailed = false }: Props) {
  return (
    <ol className={`grid gap-3 ${detailed ? "" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"}`}>
      {WORKFLOW_STEPS.map((step, i) => {
        const state = states[i];
        const forAdmin = step.adminOnly && !isAdmin;
        const reachable = step.tab === null || canOpen(step.tab, isAdmin);
        const count = detailed ? amount(step, progress) : null;
        const content = (
          <>
            <span className="flex w-full flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-sm font-semibold text-ink">
                {i + 1}. {t(step.title)}
              </span>
              <span className={`text-xs ${state === "next" ? "font-semibold text-pink-800" : "text-ink"}`}>
                {state === "done" ? "✓ " : ""}
                {t(`step_${state}`)}
              </span>
            </span>
            {detailed ? <span className="mt-1 text-sm text-ink">{t(step.help)}</span> : null}
            {count ? <span className="mt-1 text-xs text-ink">{count}</span> : null}
            <span className="mt-1 text-xs text-mute">
              {forAdmin ? t("step_by_admin") : t("step_place", { place: t(step.place) })}
              {reachable && !forAdmin ? " →" : ""}
            </span>
          </>
        );
        const look = `${BOX} ${LOOK[state]}`;
        const hover = "transition-colors hover:border-pink-800";
        return (
          <li key={step.key} aria-current={state === "next" ? "step" : undefined}>
            {!reachable ? (
              <div className={look}>{content}</div>
            ) : step.tab ? (
              <a href={`#${tabRoute(step.tab)}`} className={`${look} ${hover}`}>
                {content}
              </a>
            ) : (
              <button type="button" onClick={focusConnectionPanel} className={`${look} ${hover}`}>
                {content}
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}
