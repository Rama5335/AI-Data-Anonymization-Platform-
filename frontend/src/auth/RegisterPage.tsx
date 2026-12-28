import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "./AuthContext";
import { AuthLayout, AuthLink } from "./AuthLayout";
import { ErrorBox } from "../components/ErrorBox";
import { PasswordField, TextField } from "../components/fields";
import { ApiError } from "../lib/api";
import { t } from "../lib/messages";
import { usePageTitle } from "../lib/title";
import type { MessageKey } from "../lib/messages";
import { normalizeUsername, passwordError, usernameError } from "../lib/validation";

/** Too-long input is reported while typing; the rest waits for the submit. */
function visibleError(error: MessageKey | null, submitted: boolean): MessageKey | null {
  return submitted || error?.endsWith("_too_long") ? error : null;
}

export function RegisterPage(props: {
  username: string;
  onUsernameChange: (value: string) => void;
  onSwitchToLogin: () => void;
}) {
  const { register } = useAuth();
  usePageTitle("register_title");
  const { username } = props;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [takenName, setTakenName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  useEffect(() => usernameRef.current?.focus(), []);

  const name = normalizeUsername(username);
  const nameError: MessageKey | null =
    usernameError(username) ?? (takenName === name ? "username_taken" : null);
  const passError = passwordError(password);
  const confirmError: MessageKey | null = !confirm
    ? "password_confirm_required"
    : confirm !== password
      ? "password_mismatch"
      : null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setError(null);
    if (nameError) return usernameRef.current?.focus();
    if (passError) return passwordRef.current?.focus();
    if (confirmError) return confirmRef.current?.focus();

    setBusy(true);
    try {
      await register(name, password);
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.code === "username_taken") {
        setTakenName(name);
        usernameRef.current?.focus();
      } else {
        setError((err as Error).message);
      }
    }
  }

  return (
    <AuthLayout title={t("register_title")} onSubmit={onSubmit}>
      <TextField
        ref={usernameRef}
        label={t("username")}
        value={username}
        onChange={props.onUsernameChange}
        hint={t("username_rules")}
        error={visibleError(nameError, submitted)}
        autoComplete="username"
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
        error={visibleError(passError, submitted)}
        autoComplete="new-password"
        required
      />
      <PasswordField
        ref={confirmRef}
        label={t("password_confirm")}
        value={confirm}
        onChange={setConfirm}
        error={visibleError(confirmError, submitted)}
        autoComplete="new-password"
        required
      />
      <ErrorBox message={error} />
      <button type="submit" className="btn-accent w-full min-h-11" disabled={busy}>
        {busy ? t("register_busy") : t("register_submit")}
      </button>
      <AuthLink onClick={props.onSwitchToLogin}>{t("register_to_signin")}</AuthLink>
      <p className="text-xs text-mute">{t("register_role_note")}</p>
    </AuthLayout>
  );
}
