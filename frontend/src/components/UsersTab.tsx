import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ApiError, api } from "../lib/api";
import { formatDateTime, roleLabel, t } from "../lib/messages";
import type { MessageKey } from "../lib/messages";
import { useUnsavedGuard } from "../lib/route";
import type { AuthUser } from "../lib/types";
import { normalizeUsername, passwordError, usernameError } from "../lib/validation";
import { ErrorBox } from "./ErrorBox";
import { PasswordField, TextField } from "./fields";

function visible(error: MessageKey | null, submitted: boolean): MessageKey | null {
  return submitted || error?.endsWith("_too_long") ? error : null;
}

export function UsersTab() {
  const [users, setUsers] = useState<AuthUser[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [resetFor, setResetFor] = useState<AuthUser | null>(null);

  const refresh = useCallback(async () => {
    try {
      setUsers(await api.listUsers());
      setListError(null);
    } catch (e) {
      setListError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-3 hairline-b pb-3">
        <h2 className="font-display text-lg text-ink">{t("tab_users")}</h2>
        <p className="text-xs text-mute">{t("users_note")}</p>
      </header>

      {message ? (
        <p role="status" className="hairline bg-card p-3 text-xs text-ink">
          {message}
        </p>
      ) : null}

      <CreateUserForm
        onCreated={(user) => {
          setMessage(t("users_created", { name: user.username, role: roleLabel(user.role) }));
          void refresh();
        }}
      />

      <ErrorBox message={listError} />
      {users ? (
        <section className="hairline bg-card">
          <h3 className="px-4 py-3 text-sm text-ink hairline-b">
            {t("users_list", { n: users.length })}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-mute">
                  <th className="px-4 py-2 font-normal">{t("username")}</th>
                  <th className="px-2 py-2 font-normal">{t("role")}</th>
                  <th className="px-2 py-2 font-normal">{t("users_status")}</th>
                  <th className="px-2 py-2 font-normal">{t("created")}</th>
                  <th className="px-4 py-2 font-normal text-right">{t("actions")}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="hairline-t">
                    <td className="px-4 py-2 text-ink break-all">{user.username}</td>
                    <td className="px-2 py-2 text-ink">{roleLabel(user.role)}</td>
                    <td className="px-2 py-2 text-ink">
                      {t(user.is_active ? "users_active" : "users_inactive")}
                    </td>
                    <td className="px-2 py-2 text-mute whitespace-nowrap">
                      {formatDateTime(user.created_at)}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        className="btn-ghost"
                        aria-label={`${t("users_reset")}: ${user.username}`}
                        onClick={() => {
                          setMessage(null);
                          setResetFor(user);
                        }}
                      >
                        {t("users_reset")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : listError ? null : (
        <p role="status" className="hairline p-6 text-center text-sm text-mute">
          {t("loading")}
        </p>
      )}

      {resetFor ? (
        <ResetPasswordForm
          key={resetFor.id}
          user={resetFor}
          onClose={() => setResetFor(null)}
          onDone={() => {
            setMessage(t("users_reset_done", { name: resetFor.username }));
            setResetFor(null);
          }}
        />
      ) : null}
    </div>
  );
}

function CreateUserForm(props: { onCreated: (user: AuthUser) => void }) {
  const roleId = useId();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [submitted, setSubmitted] = useState(false);
  const [takenName, setTakenName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const name = normalizeUsername(username);
  const nameError: MessageKey | null =
    usernameError(username) ?? (takenName === name ? "username_taken" : null);
  const passError = passwordError(password);
  useUnsavedGuard(!busy && Boolean(username || password));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setError(null);
    if (nameError) return usernameRef.current?.focus();
    if (passError) return passwordRef.current?.focus();
    setBusy(true);
    try {
      const user = await api.createUser({ username: name, password, role });
      setUsername("");
      setPassword("");
      setRole("user");
      setSubmitted(false);
      props.onCreated(user);
    } catch (err) {
      if (err instanceof ApiError && err.code === "username_taken") {
        setTakenName(name);
        usernameRef.current?.focus();
      } else {
        setError((err as Error).message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="hairline bg-card p-4 space-y-4">
      <h3 className="text-sm text-ink">{t("users_create_title")}</h3>
      <TextField
        ref={usernameRef}
        label={t("username")}
        value={username}
        onChange={setUsername}
        hint={t("username_rules")}
        error={visible(nameError, submitted)}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        required
      />
      <PasswordField
        ref={passwordRef}
        label={t("password")}
        value={password}
        onChange={setPassword}
        hint={t("password_rules")}
        error={visible(passError, submitted)}
        autoComplete="new-password"
        required
      />
      <div>
        <label htmlFor={roleId} className="block text-sm text-ink">
          {t("role")}
        </label>
        <select
          id={roleId}
          className="input mt-1"
          value={role}
          onChange={(e) => setRole(e.target.value as "user" | "admin")}
          aria-describedby={`${roleId}-note`}
        >
          <option value="user">{t("role_user")}</option>
          <option value="admin">{t("role_admin")}</option>
        </select>
        <div id={`${roleId}-note`} className="mt-1 space-y-0.5 text-xs text-mute">
          <p>{t("role_user_note")}</p>
          <p>{t("role_admin_note")}</p>
        </div>
      </div>
      <ErrorBox message={error} />
      <button type="submit" className="btn-accent" disabled={busy}>
        {busy ? t("users_creating") : t("users_create")}
      </button>
    </form>
  );
}

function ResetPasswordForm(props: { user: AuthUser; onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const passError = passwordError(password);
  useUnsavedGuard(!busy && Boolean(password));

  useEffect(() => ref.current?.focus(), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setError(null);
    if (passError) return ref.current?.focus();
    setBusy(true);
    try {
      await api.resetPassword(props.user.id, password);
      props.onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="hairline bg-card p-4 space-y-4">
      <h3 className="text-sm text-ink break-all">
        {t("users_reset_title", { name: props.user.username })}
      </h3>
      <PasswordField
        ref={ref}
        label={t("new_password")}
        value={password}
        onChange={setPassword}
        hint={t("password_rules")}
        error={visible(passError, submitted)}
        autoComplete="new-password"
        required
      />
      <p className="text-xs text-mute">{t("users_reset_note")}</p>
      <ErrorBox message={error} />
      <div className="flex gap-2">
        <button type="submit" className="btn-accent" disabled={busy}>
          {busy ? t("saving") : t("users_reset_save")}
        </button>
        <button type="button" className="btn-ghost" onClick={props.onClose} disabled={busy}>
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
