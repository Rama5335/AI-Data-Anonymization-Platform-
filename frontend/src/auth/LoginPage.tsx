import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "./AuthContext";
import { AuthLayout, AuthLink } from "./AuthLayout";
import { ErrorBox } from "../components/ErrorBox";
import { PasswordField, TextField } from "../components/fields";
import { t } from "../lib/messages";
import { usePageTitle } from "../lib/title";

export function LoginPage(props: {
  username: string;
  onUsernameChange: (value: string) => void;
  onSwitchToRegister: () => void;
}) {
  const { login, state } = useAuth();
  const notice = state.kind === "anonymous" ? state.notice : undefined;
  usePageTitle("signin_title");
  const { username } = props;
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Opening the page (also from registration) puts the keyboard in the form.
  useEffect(() => usernameRef.current?.focus(), []);

  // Only emptiness is checked here: whether the name fits today's rules is
  // no reason to stop someone who already has an account.
  const usernameError = submitted && !username.trim() ? "username_required" : null;
  const passwordError = submitted && !password ? "password_required" : null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setSubmitted(true);
    setError(null);
    if (!username.trim()) return usernameRef.current?.focus();
    if (!password) return passwordRef.current?.focus();

    setBusy(true);
    try {
      await login(username, password);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t("signin_title")} onSubmit={onSubmit}>
      {notice && !error ? (
        <p role="status" className="hairline p-3 text-xs text-ink">
          {t(notice)}
        </p>
      ) : null}
      <TextField
        ref={usernameRef}
        label={t("username")}
        value={username}
        onChange={props.onUsernameChange}
        error={usernameError}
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
        error={passwordError}
        autoComplete="current-password"
        required
      />
      <ErrorBox message={error} />
      <button type="submit" className="btn-accent w-full min-h-11" disabled={busy}>
        {busy ? t("signin_busy") : t("signin_submit")}
      </button>
      <div>
        <AuthLink onClick={props.onSwitchToRegister}>{t("signin_to_register")}</AuthLink>
        <AuthLink onClick={() => setShowHelp((v) => !v)} expanded={showHelp}>
          {t("forgot_password")}
        </AuthLink>
        {showHelp ? (
          <p role="status" className="hairline p-3 text-xs text-ink">
            {t("forgot_password_help")}
          </p>
        ) : null}
      </div>
    </AuthLayout>
  );
}
