import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../lib/api";
import { hostError, parsePort, tidyHost } from "../lib/connection";
import { t } from "../lib/messages";
import type { MessageKey } from "../lib/messages";
import { useUnsavedGuard } from "../lib/route";
import type { Server } from "../lib/types";
import { usePortInput } from "../lib/usePortInput";
import { ErrorBox } from "./ErrorBox";
import { TextField } from "./fields";

type Props = {
  /** The server to edit, or ``null`` for a new one. */
  server: Server | null;
  onDirtyChange: (dirty: boolean) => void;
  onSaved: (server: Server) => void;
  onCancel: () => void;
};

export function ServerForm({ server, onDirtyChange, onSaved, onCancel }: Props) {
  const id = useId();
  const [initial] = useState({
    name: server?.name ?? "",
    host: server?.host ?? "",
    port: String(server?.port ?? 1433),
    auth_type: server?.auth_type ?? ("sql" as const),
  });
  const [draft, setDraft] = useState(initial);
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const portRef = usePortInput();

  // The keyboard continues in the form that was just opened.
  useEffect(() => nameRef.current?.focus(), []);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useUnsavedGuard(dirty && !busy);
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);

  const tidy = tidyHost(draft);
  const name = draft.name.trim();
  const port = parsePort(tidy.port);
  const errors: Record<"name" | "host" | "port", MessageKey | null> = {
    name: !name ? "field_required" : name.length > 128 ? "server_name_too_long" : null,
    host: !tidy.host ? "field_required" : hostError(tidy.host),
    port: !tidy.port.trim() ? "field_required" : port === null ? "port_invalid" : null,
  };
  const valid = !errors.name && !errors.host && !errors.port;
  const leave = (field: string) => setLeft((fields) => new Set(fields).add(field));
  // An empty field is reported once it was left; anything wrong in the port
  // is reported while typing, because it is never on its way to being right.
  const shown = (field: "name" | "host" | "port") =>
    left.has(field) || (field === "port" && errors.port === "port_invalid") ? errors[field] : null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !valid || port === null) return;
    setBusy(true);
    setError(null);
    const payload = { name, host: tidy.host, port, auth_type: draft.auth_type };
    try {
      onSaved(server ? await api.updateServer(server.id, payload) : await api.createServer(payload));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={`${id}-title`}
      className="hairline bg-card space-y-4 p-4"
    >
      <h3 id={`${id}-title`} className="text-sm font-semibold text-ink">
        {server ? t("server_edit") : t("server_new")}
      </h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          ref={nameRef}
          label={t("name")}
          value={draft.name}
          onChange={(value) => setDraft({ ...draft, name: value })}
          onBlur={() => leave("name")}
          error={shown("name")}
          autoComplete="off"
          required
        />
        <TextField
          label={t("host")}
          value={draft.host}
          onChange={(value) => setDraft({ ...draft, host: value })}
          onBlur={() => {
            leave("host");
            if (tidy.host !== draft.host || tidy.port !== draft.port) setDraft(tidy);
          }}
          error={shown("host")}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <TextField
          ref={portRef}
          label={t("port")}
          value={draft.port}
          onChange={(value) => setDraft({ ...draft, port: value })}
          onBlur={() => leave("port")}
          error={shown("port")}
          inputMode="numeric"
          autoComplete="off"
          required
        />
        <div>
          <label htmlFor={`${id}-auth`} className="block text-sm text-ink">
            {t("auth")}
          </label>
          <select
            id={`${id}-auth`}
            className="input mt-1"
            value={draft.auth_type}
            onChange={(e) =>
              setDraft({ ...draft, auth_type: e.target.value as "sql" | "windows" })
            }
          >
            <option value="sql">{t("auth_sql")}</option>
            <option value="windows">{t("auth_windows")}</option>
          </select>
        </div>
      </div>
      <ErrorBox message={error} />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="btn-accent"
          disabled={busy || !valid}
          aria-describedby={valid ? undefined : `${id}-hint`}
        >
          {busy ? t("saving") : server ? t("save") : t("create")}
        </button>
        <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>
          {t("cancel")}
        </button>
        {valid ? null : (
          <p id={`${id}-hint`} className="text-xs text-mute">
            {t("server_form_incomplete")}
          </p>
        )}
      </div>
    </form>
  );
}
