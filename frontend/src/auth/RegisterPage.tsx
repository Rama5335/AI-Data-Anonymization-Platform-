import { useState } from "react";
import { useAuth } from "../auth/AuthContext";

export function RegisterPage(props: { onSwitchToLogin: () => void }) {
  const { register } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Validate password match
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // Validate password length
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    // Validate username length
    if (username.length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }

    setBusy(true);
    try {
      await register(username, password);
      // Registration successful - AuthContext handles auto-login
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper p-6">
      <form
        onSubmit={onSubmit}
        className="bg-card hairline p-6 w-full max-w-sm space-y-4"
      >
        <div>
          <h1 className="font-display text-xl text-ink leading-none">AI Data Anonymization</h1>
          <p className="text-xs text-mute font-mono mt-1">create account</p>
        </div>
        <label className="block text-[11px] font-mono">
          <span className="text-mute">username</span>
          <input
            className="input mt-1"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            minLength={3}
            maxLength={128}
            required
          />
        </label>
        <label className="block text-[11px] font-mono">
          <span className="text-mute">password</span>
          <input
            className="input mt-1"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            maxLength={256}
            required
          />
        </label>
        <label className="block text-[11px] font-mono">
          <span className="text-mute">confirm password</span>
          <input
            className="input mt-1"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            maxLength={256}
            required
          />
        </label>
        {error ? (
          <div className="hairline p-2 text-[11px] font-mono text-flag">
            {error}
          </div>
        ) : null}
        <button type="submit" className="btn-accent w-full" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
        <button
          type="button"
          onClick={props.onSwitchToLogin}
          className="text-[10px] font-mono text-mute hover:text-ink transition-colors w-full text-center"
        >
          Already have an account? Sign in
        </button>
        <p className="text-[10px] font-mono text-mute">
          token is kept in memory only · you will be assigned user role
        </p>
      </form>
    </div>
  );
}
