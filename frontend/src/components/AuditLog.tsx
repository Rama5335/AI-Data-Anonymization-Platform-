import { Fragment, useCallback, useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../lib/api";
import type { AuditQuery } from "../lib/api";
import { formatDateTime, label, t, timeZoneLabel } from "../lib/messages";
import type { AuditFilters, AuditList, AuditRow } from "../lib/types";
import { ErrorBox } from "./ErrorBox";

const PAGE = 50;
type Sort = NonNullable<AuditQuery["sort"]>;

/** Midnight at the start of a local day, ``addDays`` later. */
function localMidnight(date: string, addDays = 0): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day + addDays).toISOString();
}

function text(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  return typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
}

function summary(details: Record<string, unknown>): string {
  const parts = Object.entries(details).map(
    ([key, value]) => `${key}: ${typeof value === "object" && value ? JSON.stringify(value) : text(value)}`,
  );
  return parts.join(" · ") || "—";
}

export function AuditLogView({ jobId }: { jobId: string | null }) {
  const id = useId();
  const [onlyJob, setOnlyJob] = useState(false);
  const [eventType, setEventType] = useState("");
  const [outcome, setOutcome] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<Sort>("occurred_at");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<AuditList | null>(null);
  const [menus, setMenus] = useState<AuditFilters>({ event_types: [], outcomes: [] });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const latest = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const jobFilter = onlyJob && jobId ? jobId : null;
  const wrongRange = Boolean(from && to && from > to);

  const load = useCallback(async () => {
    if (wrongRange) return;
    latest.current += 1;
    const request = latest.current;
    setBusy(true);
    try {
      const [list, filters] = await Promise.all([
        api.listAudit({
          limit: PAGE,
          offset: page * PAGE,
          job_id: jobFilter,
          event_type: eventType || null,
          outcome: outcome || null,
          since: from ? localMidnight(from) : null,
          until: to ? localMidnight(to, 1) : null,
          sort,
          order,
        }),
        api.listAuditFilters(),
      ]);
      // Only the newest question counts when answers overtake each other.
      if (request !== latest.current) return;
      setData(list);
      setMenus(filters);
      setError(null);
    } catch (e) {
      if (request !== latest.current) return;
      setData(null);
      setError((e as Error).message);
    } finally {
      if (request === latest.current) setBusy(false);
    }
  }, [eventType, from, jobFilter, order, outcome, page, sort, to, wrongRange]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
    setOpenRow(null);
  }, [data]);

  /** Any change of the question starts again on the first page. */
  function change(apply: () => void) {
    apply();
    setPage(0);
  }

  function sortBy(column: Sort) {
    change(() => {
      if (column === sort) setOrder(order === "asc" ? "desc" : "asc");
      else {
        setSort(column);
        setOrder(column === "occurred_at" ? "desc" : "asc");
      }
    });
  }

  const filtered = Boolean(eventType || outcome || from || to || jobFilter);
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-3 hairline-b pb-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="font-display text-lg text-ink">{t("tab_audit")}</h2>
          <p className="text-xs text-mute">
            {data ? t("audit_count", { n: total }) : t("audit_append_only")}
          </p>
        </div>
        <div role="group" aria-label={t("audit_scope")} className="flex gap-1">
          <button
            type="button"
            className={jobFilter ? "btn-ghost" : "btn"}
            aria-pressed={!jobFilter}
            onClick={() => change(() => setOnlyJob(false))}
          >
            {t("audit_all")}
          </button>
          <button
            type="button"
            className={jobFilter ? "btn" : "btn-ghost"}
            aria-pressed={Boolean(jobFilter)}
            onClick={() => change(() => setOnlyJob(true))}
            disabled={!jobId}
            title={jobId ? undefined : t("audit_no_job")}
          >
            {t("audit_this_job")}
          </button>
        </div>
        <button type="button" className="btn-ghost" onClick={() => void load()} disabled={busy}>
          {busy ? t("refreshing") : t("refresh")}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Filter id={`${id}-event`} name={t("audit_event")}>
          <select
            id={`${id}-event`}
            className="input"
            value={eventType}
            onChange={(e) => change(() => setEventType(e.target.value))}
          >
            <option value="">{t("audit_all")}</option>
            {menus.event_types.map((type) => (
              <option key={type} value={type}>
                {label("event", type)}
              </option>
            ))}
          </select>
        </Filter>
        <Filter id={`${id}-outcome`} name={t("audit_outcome")}>
          <select
            id={`${id}-outcome`}
            className="input"
            value={outcome}
            onChange={(e) => change(() => setOutcome(e.target.value))}
          >
            <option value="">{t("audit_all")}</option>
            {menus.outcomes.map((value) => (
              <option key={value} value={value}>
                {label("outcome", value)}
              </option>
            ))}
          </select>
        </Filter>
        <Filter id={`${id}-from`} name={t("audit_from")}>
          <input
            id={`${id}-from`}
            type="date"
            className="input"
            value={from}
            max={to || undefined}
            onChange={(e) => change(() => setFrom(e.target.value))}
          />
        </Filter>
        <Filter id={`${id}-to`} name={t("audit_to")}>
          <input
            id={`${id}-to`}
            type="date"
            className="input"
            value={to}
            min={from || undefined}
            onChange={(e) => change(() => setTo(e.target.value))}
          />
        </Filter>
      </div>
      {filtered ? (
        <button
          type="button"
          className="btn-ghost"
          onClick={() =>
            change(() => {
              setEventType("");
              setOutcome("");
              setFrom("");
              setTo("");
              setOnlyJob(false);
            })
          }
        >
          {t("audit_clear_filters")}
        </button>
      ) : null}

      <ErrorBox message={wrongRange ? t("audit_wrong_range") : error} />
      {data && data.items.length > 0 ? (
        <div className="hairline bg-card" aria-busy={busy}>
          {/* The table scrolls inside this box, so its header stays visible. */}
          <div ref={scrollRef} className="max-h-[65vh] overflow-auto" tabIndex={-1}>
            <table className="w-full min-w-[36rem] table-fixed text-xs">
              <thead>
                <tr className="text-left text-mute">
                  <SortHeader
                    width="w-[24%]"
                    column="occurred_at"
                    name={`${t("audit_time")} (${timeZoneLabel()})`}
                    sort={sort}
                    order={order}
                    onSort={sortBy}
                  />
                  <SortHeader
                    width="w-[24%]"
                    column="event_type"
                    name={t("audit_event")}
                    sort={sort}
                    order={order}
                    onSort={sortBy}
                  />
                  <SortHeader
                    width="w-[15%]"
                    column="outcome"
                    name={t("audit_outcome")}
                    sort={sort}
                    order={order}
                    onSort={sortBy}
                  />
                  <th scope="col" className="sticky top-0 bg-card px-2 py-2 font-normal">
                    {t("audit_details")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <Row
                    key={row.id}
                    row={row}
                    open={openRow === row.id}
                    onToggle={() => setOpenRow(openRow === row.id ? null : row.id)}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <nav
            aria-label={t("audit_pages")}
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 hairline-t"
          >
            <p className="text-xs text-ink">
              {t("audit_range", {
                from: page * PAGE + 1,
                to: page * PAGE + data.items.length,
                total,
              })}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setPage(page - 1)}
                disabled={busy || page === 0}
              >
                {t("audit_previous")}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setPage(page + 1)}
                disabled={busy || page + 1 >= pages}
              >
                {t("audit_next")}
              </button>
            </div>
          </nav>
        </div>
      ) : data ? (
        <p className="hairline bg-card p-6 text-center text-sm text-ink">
          {t(filtered ? "audit_no_match" : "audit_none")}
        </p>
      ) : busy ? (
        <p role="status" className="hairline p-6 text-center text-sm text-mute">
          {t("loading")}
        </p>
      ) : null}
    </div>
  );
}

function Filter(props: { id: string; name: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1 block text-xs text-ink">
        {props.name}
      </label>
      {props.children}
    </div>
  );
}

function SortHeader(props: {
  width: string;
  column: Sort;
  name: string;
  sort: Sort;
  order: "asc" | "desc";
  onSort: (column: Sort) => void;
}) {
  const active = props.sort === props.column;
  return (
    <th
      scope="col"
      aria-sort={active ? (props.order === "asc" ? "ascending" : "descending") : undefined}
      className={`sticky top-0 bg-card px-2 py-1 font-normal ${props.width}`}
    >
      <button
        type="button"
        onClick={() => props.onSort(props.column)}
        className={`min-h-8 text-left hover:text-ink ${active ? "font-semibold text-ink" : ""}`}
      >
        {props.name} <span aria-hidden>{active ? (props.order === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );
}

function Row({ row, open, onToggle }: { row: AuditRow; open: boolean; onToggle: () => void }) {
  const detailsId = `audit-${row.id}`;
  return (
    <Fragment>
      <tr className="hairline-t text-ink">
        <td className="px-2 py-2">{formatDateTime(row.occurred_at)}</td>
        <td className="break-words px-2 py-2">{label("event", row.event_type)}</td>
        <td className="px-2 py-2">
          <span className={row.outcome === "failure" ? "pill-sensitivity-sensitive" : "pill-sensitivity-neutral"}>
            {label("outcome", row.outcome)}
          </span>
        </td>
        <td className="px-2 py-2">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-mute">{summary(row.details)}</span>
            <button
              type="button"
              className="shrink-0 rounded-lg px-2 py-1 underline underline-offset-4"
              aria-expanded={open}
              aria-controls={open ? detailsId : undefined}
              onClick={onToggle}
            >
              {open ? t("hide") : t("show")}
            </button>
          </div>
        </td>
      </tr>
      {open ? (
        <tr id={detailsId} className="bg-paper text-ink">
          <td colSpan={4} className="px-4 py-3">
            <dl className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-1">
              {[
                [t("role_user"), row.username ?? "—"],
                [t("job"), row.job_id ?? "—"],
                [t("audit_code"), row.event_type],
                [t("audit_time_utc"), utcTime(row.occurred_at)],
                ...Object.entries(row.details).map(([key, value]) => [key, text(value)]),
              ].map(([key, value]) => (
                <Fragment key={key}>
                  <dt className="break-words text-mute">{key}</dt>
                  <dd className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{value}</dd>
                </Fragment>
              ))}
            </dl>
          </td>
        </tr>
      ) : null}
    </Fragment>
  );
}

/** The stored time without conversion; SQLite sends it without a zone. */
function utcTime(value: string): string {
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  return new Date(hasZone ? value : `${value}Z`).toISOString();
}
