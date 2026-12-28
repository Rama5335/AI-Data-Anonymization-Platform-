import type { MessageKey } from "./messages";
import type { Tab } from "./tabs";
import type { JobProgress } from "./types";

export type StepState = "done" | "next" | "waiting";

export type WorkflowStep = {
  key: "connect" | "discover" | "classify" | "approve" | "backup" | "anonymize";
  title: MessageKey;
  /** Where the step is carried out. */
  place: MessageKey;
  help: MessageKey;
  /** The page to open, or ``null`` for the connection panel beside it. */
  tab: Tab | null;
  /** Carried out by an administrator. */
  adminOnly: boolean;
};

// The one list of steps: the dashboard and the Workflow page both show it.
export const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    key: "connect",
    title: "step_connect",
    place: "target_title",
    help: "step_connect_help",
    tab: null,
    adminOnly: false,
  },
  {
    key: "discover",
    title: "step_discover",
    place: "discovery_title",
    help: "step_discover_help",
    tab: null,
    adminOnly: false,
  },
  {
    key: "classify",
    title: "step_classify",
    place: "tab_schema",
    help: "step_classify_help",
    tab: "schema",
    adminOnly: false,
  },
  {
    key: "approve",
    title: "step_approve",
    place: "tab_approval",
    help: "step_approve_help",
    tab: "approval",
    adminOnly: false,
  },
  {
    key: "backup",
    title: "step_backup",
    place: "tab_backup",
    help: "step_backup_help",
    tab: "backup",
    adminOnly: true,
  },
  {
    key: "anonymize",
    title: "step_anonymize",
    place: "tab_execution",
    help: "step_anonymize_help",
    tab: "execution",
    adminOnly: true,
  },
];

/** The state of each step, from what was really done. */
export function stepStates(
  connected: boolean,
  hasJob: boolean,
  progress: JobProgress | null,
): StepState[] {
  const applied = progress?.result === "applied";
  const done = [
    connected || hasJob,
    hasJob,
    applied || (progress !== null && progress.classified > 0),
    applied || (progress !== null && progress.approved > 0 && progress.pending === 0),
    applied || (progress !== null && progress.backup_ready),
    applied,
  ];
  const next = done.indexOf(false);
  return done.map((isDone, i) => (isDone ? "done" : i === next ? "next" : "waiting"));
}
