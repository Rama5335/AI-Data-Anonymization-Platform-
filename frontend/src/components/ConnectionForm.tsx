import { useId, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { tidyHost } from "../lib/connection";
import type { ConnectionCheck, ConnectionDraft } from "../lib/connection";
import { t } from "../lib/messages";
import type { MessageKey } from "../lib/messages";
import { usePortInput } from "../lib/usePortInput";

type Props = {
  value: ConnectionDraft;
  check: ConnectionCheck;
  onChange: (next: ConnectionDraft) => void;
  /** The database text is complete (the field was left). */
  onDatabaseDone: () => void;
  onTest: () => void;
  onListDatabases: () => void;
  testing: boolean;
  listing: boolean;
};

const LABEL = "block whitespace-nowrap text-[10px] font-mono uppercase tracking-wider text-mute mb-1";

function wasPasted(e: ChangeEvent<HTMLInputElement>): boolean {
  return (e.nativeEvent as InputEvent).inputType === "insertFromPaste";
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="text-xs text-flag">
      {children}
    </p>
  );
}

export function ConnectionForm({
  value,
  check,
  onChange,
  onDatabaseDone,
  onTest,
  onListDatabases,
  testing,
  listing,
}: Props) {
  const id = useId();
  const portRef = usePortInput();
  const passRef = useRef<HTMLInputElement>(null);
  // Judged when the field is left: "mssql:" is on its way to "mssql:1434".
  const [hostActive, setHostActive] = useState(false);
  const hostError = hostActive ? null : check.hostError;
  const [passError, setPassError] = useState<MessageKey | null>(null);

  function patch(change: Partial<ConnectionDraft>) {
    onChange({ ...value, ...change });
  }

  function tidy() {
    const next = tidyHost(value);
    if (next.host !== value.host || next.port !== value.port) onChange(next);
  }

  // Stop here when the password is missing instead of sending a request
  // that the server is certain to reject.
  function submit(action: () => void, missingPassword: MessageKey) {
    if (check.passwordMissing) {
      setPassError(missingPassword);
      passRef.current?.focus();
      return;
    }
    setPassError(null);
    action();
  }

  const ready = check.details !== null;
  const shownPassError = check.passwordMissing ? passError : null;
  const blocked = check.missing.length
    ? t("connection_missing", { fields: check.missing.map((key) => t(key)).join(", ") })
    : ready
      ? null
      : t("connection_fix");

  return (
    <section className="space-y-3">
      <header>
        <h2 className="font-display text-lg text-ink leading-none">{t("target_title")}</h2>
        <p className="text-xs text-mute mt-1">{t("target_note")}</p>
      </header>

      <div className="grid grid-cols-[1fr_5.5rem] gap-2">
        <div>
          <label htmlFor={`${id}-host`} className={LABEL}>
            {t("host")}
          </label>
          <input
            id={`${id}-host`}
            data-step
            className="input"
            value={value.host}
            placeholder="127.0.0.1"
            onChange={(e) => {
              const next = { ...value, host: e.target.value };
              onChange(wasPasted(e) ? tidyHost(next) : next);
            }}
            onFocus={() => setHostActive(true)}
            onBlur={() => {
              setHostActive(false);
              tidy();
            }}
            spellCheck={false}
            autoCapitalize="none"
            autoComplete="off"
            aria-invalid={hostError ? true : undefined}
            aria-describedby={hostError ? `${id}-host-error` : undefined}
          />
        </div>
        <div>
          <label htmlFor={`${id}-port`} className={LABEL}>
            {t("port")}
          </label>
          <input
            ref={portRef}
            id={`${id}-port`}
            className="input"
            inputMode="numeric"
            value={value.port}
            onChange={(e) =>
              patch({ port: wasPasted(e) ? e.target.value.trim() : e.target.value })
            }
            autoComplete="off"
            aria-invalid={check.portError ? true : undefined}
            aria-describedby={check.portError ? `${id}-port-error` : undefined}
          />
        </div>
      </div>
      {hostError ? (
        <FieldError id={`${id}-host-error`}>{t(hostError)}</FieldError>
      ) : null}
      {check.portError ? (
        <FieldError id={`${id}-port-error`}>{t(check.portError)}</FieldError>
      ) : null}

      {value.auth_type === "windows" ? (
        <p className="text-xs text-ink">{t("windows_auth_note")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={`${id}-user`} className={LABEL}>
              {t("username")}
            </label>
            <input
              id={`${id}-user`}
              data-step
              className="input"
              name="mssql-login"
              value={value.username}
              onChange={(e) =>
                patch({ username: wasPasted(e) ? e.target.value.trim() : e.target.value })
              }
              onBlur={() => {
                const username = value.username.trim();
                if (username !== value.username) patch({ username });
              }}
              spellCheck={false}
              autoCapitalize="none"
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
            />
          </div>
          <div>
            <label htmlFor={`${id}-pass`} className={LABEL}>
              {t("password")}
            </label>
            <input
              id={`${id}-pass`}
              data-step
              className="input"
              ref={passRef}
              type="password"
              name="mssql-secret"
              value={value.password}
              onChange={(e) => {
                setPassError(null);
                patch({ password: e.target.value });
              }}
              // "off" is ignored by browsers for passwords; "new-password"
              // stops them from filling in this app's own login here.
              autoComplete="new-password"
              data-1p-ignore
              data-lpignore="true"
              aria-invalid={shownPassError ? true : undefined}
              aria-describedby={shownPassError ? `${id}-pass-error` : undefined}
            />
          </div>
        </div>
      )}
      {shownPassError ? (
        <FieldError id={`${id}-pass-error`}>{t(shownPassError)}</FieldError>
      ) : null}

      <div>
        <label htmlFor={`${id}-db`} className={LABEL}>
          {t("database_optional")}
        </label>
        <input
          id={`${id}-db`}
          className="input"
          value={value.database}
          onChange={(e) => patch({ database: e.target.value })}
          onBlur={onDatabaseDone}
          onKeyDown={(e) => {
            if (e.key === "Enter") onDatabaseDone();
          }}
          spellCheck={false}
          autoCapitalize="none"
          autoComplete="off"
          placeholder={t("database_placeholder")}
        />
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          className="btn"
          onClick={() => submit(onTest, "password_required_test")}
          disabled={testing || !ready}
          aria-describedby={blocked ? `${id}-blocked` : undefined}
        >
          {testing ? t("testing") : t("test_connection")}
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => submit(onListDatabases, "password_required_list")}
          disabled={listing || !ready}
          aria-describedby={blocked ? `${id}-blocked` : undefined}
        >
          {listing ? t("listing") : t("list_databases")}
        </button>
      </div>
      {blocked ? (
        <p id={`${id}-blocked`} className="text-xs text-mute">
          {blocked}
        </p>
      ) : null}
    </section>
  );
}
