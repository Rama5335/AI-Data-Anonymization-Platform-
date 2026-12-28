import { useId } from "react";
import type { ConnectionCheck } from "../lib/connection";
import { objectTypeLabel, t } from "../lib/messages";
import type { MessageKey } from "../lib/messages";

type Props = {
  check: ConnectionCheck;
  /** ``null`` until the databases of this server have been listed. */
  databases: string[] | null;
  /** What the form's database field holds right now. */
  database: string;
  onSelectDatabase: (database: string) => void;
  schemas: string[] | null;
  selectedSchema: string | null;
  onSelectSchema: (s: string | null) => void;
  onDiscover: () => void;
  onListSchemas: () => void;
  discovering: boolean;
  listingSchemas: boolean;
  tablesAndViews: { schema: string; name: string; object_type: string }[];
};

const LABEL = "block text-[10px] font-mono uppercase tracking-wider text-mute mb-1";

function blockedReason(check: ConnectionCheck, database: string): MessageKey | null {
  if (!check.details) return "discovery_needs_connection";
  if (check.passwordMissing) return "discovery_needs_password";
  if (!database) return "discovery_needs_database";
  return null;
}

export function DiscoveryPanel(props: Props) {
  const id = useId();
  const database = props.database.trim();
  const listed = props.databases ?? [];
  // A name typed in the form is a valid choice even if it was never listed.
  const options = database && !listed.includes(database) ? [database, ...listed] : listed;
  const databaseHint: MessageKey | null =
    database
      ? null
      : props.databases === null
      ? "databases_not_listed"
      : listed.length === 0
        ? "databases_none"
        : null;
  const blocked = blockedReason(props.check, database);

  return (
    <section className="space-y-3">
      <header>
        <h2 className="font-display text-lg text-ink leading-none">{t("discovery_title")}</h2>
        <p className="text-xs text-mute mt-1">{t("discovery_note")}</p>
      </header>

      <div>
        <label htmlFor={`${id}-db`} className={LABEL}>
          {t("database")}
        </label>
        <select
          id={`${id}-db`}
          data-step
          className="input"
          value={database}
          onChange={(e) => props.onSelectDatabase(e.target.value)}
          disabled={options.length === 0}
          aria-describedby={databaseHint ? `${id}-db-hint` : undefined}
        >
          <option value="">{t("pick_one")}</option>
          {options.map((db) => (
            <option key={db} value={db}>
              {db}
            </option>
          ))}
        </select>
        {databaseHint ? (
          <p id={`${id}-db-hint`} className="mt-1 text-xs text-mute">
            {t(databaseHint)}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor={`${id}-schema`} className={LABEL}>
          {t("schema")}
        </label>
        <select
          id={`${id}-schema`}
          className="input"
          value={props.selectedSchema ?? ""}
          onChange={(e) => props.onSelectSchema(e.target.value || null)}
          disabled={!props.schemas?.length}
          aria-describedby={props.schemas?.length ? `${id}-schema-hint` : undefined}
        >
          <option value="">{t("all_schemas")}</option>
          {(props.schemas ?? []).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {props.schemas?.length ? (
          <p id={`${id}-schema-hint`} className="mt-1 text-xs text-mute">
            {t("schema_filter_note")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          className="btn-ghost"
          onClick={props.onListSchemas}
          disabled={props.listingSchemas || blocked !== null}
          aria-describedby={blocked ? `${id}-blocked` : undefined}
        >
          {props.listingSchemas ? t("loading_schemas") : t("list_schemas")}
        </button>
        <button
          type="button"
          className="btn"
          onClick={props.onDiscover}
          disabled={props.discovering || blocked !== null}
          aria-describedby={blocked ? `${id}-blocked` : undefined}
        >
          {props.discovering ? t("discovering") : t("run_discovery")}
        </button>
      </div>
      {blocked ? (
        <p id={`${id}-blocked`} className="text-xs text-mute">
          {t(blocked)}
        </p>
      ) : null}

      {props.tablesAndViews.length > 0 ? (
        <div className="hairline p-3 space-y-1">
          <p className="text-[10px] font-mono uppercase tracking-wider text-mute">
            {t("discovered_count", { n: props.tablesAndViews.length })}
          </p>
          <ul className="font-mono text-xs space-y-0.5 max-h-48 overflow-auto">
            {props.tablesAndViews.map((o) => (
              <li key={`${o.schema}.${o.name}`} className="flex justify-between gap-2">
                <span className="text-ink truncate" title={`${o.schema}.${o.name}`}>
                  {o.schema}.{o.name}
                </span>
                <span className="text-mute shrink-0">{objectTypeLabel(o.object_type)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
