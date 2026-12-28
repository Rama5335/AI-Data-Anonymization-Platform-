import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../lib/api";
import { isMessageKey, t } from "../lib/messages";
import type { ProbeServerResult, Server } from "../lib/types";
import { ErrorBox } from "./ErrorBox";
import { PasswordField, TextField } from "./fields";

export function ServerProbe({ server, onClose }: { server: Server; onClose: () => void }) {
  const id = useId();
  const needsLogin = server.auth_type === "sql";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ProbeServerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userRef = useRef<HTMLInputElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);

  useEffect(() => (userRef.current ?? runRef.current)?.focus(), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api.probeServer(server.id, { username: username.trim(), password }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const failure =
    result && !result.reachable
      ? t(isMessageKey(result.error_code) ? result.error_code : "sql_error")
      : null;

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={`${id}-title`}
      className="hairline bg-card space-y-4 p-4"
    >
      <h3 id={`${id}-title`} className="break-words text-sm font-semibold text-ink">
        {t("probe_title", { name: server.name })}
      </h3>
      {needsLogin ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            ref={userRef}
            label={t("username")}
            value={username}
            onChange={setUsername}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
          <PasswordField
            label={t("password_not_stored")}
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            required
          />
        </div>
      ) : (
        <p className="text-xs text-ink">{t("windows_auth_note")}</p>
      )}
      <ErrorBox message={error ?? failure} />
      {result?.reachable ? (
        <div role="status" className="hairline p-3 text-xs text-ink">
          <p>✓ {t("probe_ok")}</p>
          {result.databases ? (
            <p className="mt-1 break-words">
              {t("probe_databases", { list: result.databases.join(", ") || "—" })}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          ref={runRef}
          type="submit"
          className="btn-accent"
          disabled={busy || (needsLogin && (!username.trim() || !password))}
        >
          {busy ? t("probing") : t("probe_run")}
        </button>
        <button type="button" className="btn-ghost" onClick={onClose}>
          {t("close")}
        </button>
      </div>
    </form>
  );
}
