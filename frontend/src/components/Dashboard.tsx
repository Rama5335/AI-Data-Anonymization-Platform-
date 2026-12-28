import type { ReactNode } from "react";
import { t } from "../lib/messages";
import { tabRoute } from "../lib/tabs";
import type { Tab } from "../lib/tabs";
import type { JobProgress } from "../lib/types";
import type { StepState } from "../lib/workflow";
import { WORKFLOW_STEPS } from "../lib/workflow";
import { WorkflowSteps } from "./WorkflowSteps";

type Props = {
  /** ``null`` means "not looked up yet", which is not the same as zero. */
  databaseCount: number | null;
  tableCount: number | null;
  hasJob: boolean;
  progress: JobProgress | null;
  states: StepState[];
  isAdmin: boolean;
};

function Card(props: {
  title: string;
  value: ReactNode;
  note: string;
  link?: { tab: Tab; text: string };
}) {
  return (
    <div className="rounded-2xl border border-pink-200 bg-white p-6 shadow-sm">
      <h3 className="text-sm text-pink-700">{props.title}</h3>
      <p className="mt-3 text-2xl font-bold text-pink-900">{props.value}</p>
      <p className="mt-2 text-sm text-mute">{props.note}</p>
      {props.link ? (
        <a href={`#${tabRoute(props.link.tab)}`} className="btn-ghost mt-4">
          {props.link.text}
        </a>
      ) : null}
    </div>
  );
}

export function Dashboard(props: Props) {
  const { progress, states } = props;
  const next = states.indexOf("next");
  const stage =
    !props.hasJob || !progress
      ? "—"
      : next === -1
        ? t("history_applied")
        : t("dash_next_step", { step: t(WORKFLOW_STEPS[next].title) });
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-pink-200 bg-gradient-to-br from-pink-50 via-white to-pink-100 p-8 shadow-sm">
        <p className="text-sm font-semibold text-pink-700">{t("dash_welcome")}</p>
        <h2 className="mt-3 text-3xl font-bold text-pink-900">{t("tab_dashboard")}</h2>
        <p className="mt-2 text-pink-700">{t("dash_intro")}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card
          title={t("dash_databases")}
          value={props.databaseCount ?? "—"}
          note={t(props.databaseCount === null ? "dash_databases_unknown" : "dash_databases_note")}
        />
        <Card
          title={t("dash_tables")}
          value={props.tableCount ?? "—"}
          note={t(props.tableCount === null ? "dash_tables_unknown" : "dash_tables_note")}
        />
        <Card
          title={t("dash_pending")}
          value={progress?.pending ?? "—"}
          note={t(props.hasJob ? "dash_pending_note" : "dash_pending_empty")}
          link={{ tab: "approval", text: t("dash_open_approval") }}
        />
        <Card
          title={t("dash_anonymization")}
          value={stage}
          note={
            progress
              ? t("dash_anonymization_note", { n: progress.approved })
              : t("dash_anonymization_empty")
          }
          link={{ tab: "execution", text: t("dash_open_execution") }}
        />
      </div>

      <section className="rounded-2xl border border-pink-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-pink-900">{t("dash_workflow")}</h3>
        <p className="mb-5 mt-2 text-sm text-mute">{t("dash_workflow_note")}</p>
        <WorkflowSteps states={states} progress={progress} isAdmin={props.isAdmin} />
        <a href={`#${tabRoute("workflow")}`} className="btn-accent mt-5">
          {t("dash_open_workflow")}
        </a>
      </section>
    </div>
  );
}
