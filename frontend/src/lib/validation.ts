import type { MessageKey } from "./messages";

const USERNAME_MIN = 3;
const USERNAME_MAX = 128;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 256;

/** The same rules as the server: composed Unicode form, trimmed ends. */
export function normalizeUsername(value: string): string {
  return value.normalize("NFC").trim();
}

// Count characters the way the server does (an emoji is one, not two).
function length(value: string): number {
  return Array.from(value).length;
}

export function usernameError(value: string): MessageKey | null {
  const name = normalizeUsername(value);
  if (!name) return "username_required";
  if (/[\p{Cc}\p{Cf}]/u.test(name)) return "username_invisible";
  if (length(name) < USERNAME_MIN) return "username_too_short";
  if (length(name) > USERNAME_MAX) return "username_too_long";
  return null;
}

export function passwordError(value: string): MessageKey | null {
  if (!value) return "password_required";
  if (length(value) < PASSWORD_MIN) return "password_too_short";
  if (length(value) > PASSWORD_MAX) return "password_too_long";
  return null;
}
