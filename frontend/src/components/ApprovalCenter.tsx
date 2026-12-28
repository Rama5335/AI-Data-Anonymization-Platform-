import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { formatDateTime, label, t } from "../lib/messages";
import { ErrorBox } from "./ErrorBox";
import { Prerequisite } from "./Prerequisite";
import type { ApprovalOut, ConnectionDetails, PendingItem } from "../lib/types";

const STRATEGIES = [
  "Fake Name",
  "Fake Email",
  "Masked Phone",
  "Hash",
  "Tokenization",
  "Random Replacement",
  "Preserve Format",
  "Null",
  "Custom Rule",
  "LLM Anonymize",
] as const;

type Props = { jobId: string | null; conn: ConnectionDetails };

function sensitivityPill(s: string): string {
  const sensitive = new Set([
    "Name",
    "Email",
    "Phone",
    "Address",
    "National ID",
    "Passport",
    "IBAN",
    "Credit Card",
    "Salary",
    "Birth Date",
    "Company Name",
  ]);
  if (sensitive.has(s)) return "pill-sensitivity-sensitive";
  if (s === "Non Sensitive") return "pill-sensitivity-neutral";
  return "pill-sensitivity-unknown";
}

function decisionLabel(d: ApprovalOut): string {
  if (d.excluded) return t("decision_exclude");
  if (d.decision === "approve") return t("decision_approve");
  if (d.decision === "override") return t("decision_override");
  if (d.decision === "reject") return t("decision_reject");
  return d.decision;
}

function Row({
  item,
  onSubmit,
}: {
  item: PendingItem;
  onSubmit: (req: {
    classification_id: string;
    decision: "approve" | "reject" | "override";
    masking_strategy?: string | null;
    comment?: string | null;
    excluded?: boolean;
  }) => Promise<void>;
}) {
  const [strategy, setStrategy] = useState<string>(item.suggested_strategy);
  const [comment, setComment] = useState<string>("");
  const [busy, setBusy] = useState<"approve" | "override" | "reject" | "exclude" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"approve" | "override" | "reject" | "exclude" | null>(null);

  async function act(
    kind: "approve" | "override" | "reject" | "exclude",
  ) {
    setBusy(kind);
    setError(null);
    try {
      await onSubmit({
        classification_id: item.classification_id,
        decision: kind === "exclude" ? "reject" : kind,
        masking_strategy: kind === "override" ? strategy : null,
        comment: comment || null,
        excluded: kind === "exclude",
      });
      setDone(kind);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (done) {
    return (
      <tr className="hairline-t">
        <td colSpan={4} className="px-4 py-2 text-[11px] font-mono text-mute">
          <span className="text-accent">&#10003; {t(`decision_${done}`)}</span> &middot; {item.schema_name}.
          {item.table_name}.{item.column_name}
        </td>
      </tr>
    );
  }

  return (
    <>
      <tr className="hairline-t">
        <td className="px-4 py-2 text-ink">
          {item.schema_name}.{item.table_name}.
          <span className="font-bold">{item.column_name}</span>
          <span className="ml-2 text-[10px] font-mono text-mute">{item.data_type}</span>
        </td>
        <td className="px-2 py-2">
          <span className={sensitivityPill(item.sensitivity)}>
            {label("sensitivity", item.sensitivity)}
          </span>
          <span className="ml-2 text-[10px] text-mute font-mono">
            {(item.confidence * 100).toFixed(0)}%
          </span>
        </td>
        <td className="px-2 py-2">
          <select
            className="input min-w-[10rem]"
            aria-label={t("strategy")}
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
          >
            {STRATEGIES.map((s) => (
              <option key={s} value={s}>
                {label("strategy", s)}
              </option>
            ))}
          </select>
        </td>
        <td className="px-2 py-2 text-[11px] text-mute break-words">
          {item.reasoning}
        </td>
      </tr>
      <tr>
        <td colSpan={4} className="px-4 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder={t("comment_optional")}
              aria-label={t("comment")}
              className="input w-auto min-w-[10rem] flex-1"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <button
              type="button"
              className="btn-accent"
              disabled={busy !== null}
              onClick={() => act("approve")}
            >
              {busy === "approve" ? "…" : t("act_approve")}
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy !== null}
              onClick={() => act("override")}
            >
              {busy === "override" ? "…" : t("act_override")}
            </button>
            <button
              type="button"
              className="btn-ghost"
              disabled={busy !== null}
              onClick={() => act("reject")}
            >
              {busy === "reject" ? "…" : t("act_reject")}
            </button>
            <button
              type="button"
              className="btn-ghost"
              disabled={busy !== null}
              onClick={() => act("exclude")}
            >
              {busy === "exclude" ? "…" : t("act_exclude")}
            </button>
          </div>
          <ErrorBox message={error} />
        </td>
      </tr>
    </>
  );
}

export function ApprovalCenter({ jobId, conn }: Props) {
  const [items, setItems] = useState<PendingItem[]>([]);
  const [decided, setDecided] = useState<ApprovalOut[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [loaded, setLoaded] = useState(false);
  const [showDecided, setShowDecided] = useState<boolean>(false);

  async function refresh() {
    if (!jobId) return;
    setBusy(true);
    try {
      const [pending, approvals] = await Promise.all([
        api.listPending(jobId),
        api.listApprovals(jobId),
      ]);
      setItems(pending.items);
      setDecided(approvals);
      setLoaded(true);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  if (!jobId) {
    return <Prerequisite title="tab_approval" text="approval_run_first" />;
  }

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center gap-3 hairline-b pb-3">
        <p className="font-display text-lg text-ink">{t("tab_approval")}</p>
        <p className="text-xs text-mute">
          {t("approval_pending_count", { n: items.length })} &middot;{" "}
          {t("job_ref", { id: jobId.slice(0, 8) })}
        </p>
        <div className="ml-auto flex items-center gap-2 text-[11px] font-mono">
          <button type="button" className="btn-ghost" onClick={() => void refresh()} disabled={busy}>
            {busy ? t("refreshing") : t("refresh")}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setShowDecided(!showDecided)}
          >
            {t(showDecided ? "approval_hide_decided" : "approval_show_decided", { n: decided.length })}
          </button>
        </div>
      </header>
      <ErrorBox message={error} />
      {items.length === 0 ? (
        // Until the first answer arrives, "nothing pending" is not known.
        loaded ? (
          <Prerequisite title="dash_pending" text="approval_nothing_pending" goTo="schema" />
        ) : error ? null : (
          <p role="status" className="hairline p-6 text-center text-sm text-mute">
            {t("loading")}
          </p>
        )
      ) : (
        <div className="hairline">
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-xs">
              <thead>
                <tr className="text-left text-mute">
                  <th className="px-4 py-2 font-normal">{t("column")}</th>
                  <th className="px-2 py-2 font-normal">{t("sensitivity")}</th>
                  <th className="px-2 py-2 font-normal">{t("strategy")}</th>
                  <th className="px-2 py-2 font-normal">{t("reasoning")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <Row
                    key={it.classification_id}
                    item={it}
                    onSubmit={async (req) => {
                      await api.submitApproval(req);
                      await refresh();
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {showDecided && decided.length > 0 && (
        <div className="hairline">
          <p className="px-4 py-2 text-[11px] font-mono text-mute hairline-b">
            {t("approval_decided_title", { n: decided.length })}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-xs">
              <thead>
                <tr className="text-left text-mute">
                  <th className="px-4 py-2 font-normal">{t("column")}</th>
                  <th className="px-2 py-2 font-normal">{t("decision")}</th>
                  <th className="px-2 py-2 font-normal">{t("strategy")}</th>
                  <th className="px-2 py-2 font-normal">{t("decided_at")}</th>
                </tr>
              </thead>
              <tbody>
                {decided.map((d) => (
                  <tr key={d.id} className="hairline-t">
                    <td className="px-4 py-2 text-ink">{d.classification_id.slice(0, 8)}...</td>
                    <td className="px-2 py-2">
                      <span className={d.decision === "approve" ? "text-accent" : d.decision === "reject" ? "text-flag" : "text-warn"}>
                        {decisionLabel(d)}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-mute">{d.masking_strategy ? label("strategy", d.masking_strategy) : "—"}</td>
                    <td className="px-2 py-2 text-mute">{formatDateTime(d.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="text-[10px] font-mono text-mute">
        {conn.host}:{conn.port}/{conn.database ?? "—"} &middot; {t("approval_identity")}
      </p>
    </div>
  );
}
