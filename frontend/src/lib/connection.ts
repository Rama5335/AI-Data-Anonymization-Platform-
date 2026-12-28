import type { MessageKey } from "./messages";
import type { ConnectionDetails } from "./types";

/** The connection form exactly as typed; the port stays text until used. */
export type ConnectionDraft = {
  host: string;
  port: string;
  auth_type: "sql" | "windows";
  username: string;
  password: string;
  database: string;
};

export const EMPTY_DRAFT: ConnectionDraft = {
  host: "",
  port: "1433",
  auth_type: "sql",
  username: "",
  password: "",
  database: "",
};

/** A whole number from 1 to 65535, or ``null``. */
export function parsePort(text: string): number | null {
  const value = text.trim();
  if (!/^\d{1,5}$/.test(value)) return null;
  const port = Number(value);
  return port >= 1 && port <= 65535 ? port : null;
}

/**
 * Trim the host and move a port written with it (``10.0.0.5:1434``, or
 * ``10.0.0.5,1434`` as SQL Server writes it) into the port field.
 */
export function tidyHost<T extends { host: string; port: string }>(draft: T): T {
  const host = draft.host.trim();
  // Only one colon: an IPv6 address such as ``fe80::1`` has more. An IPv6
  // address with a port is written ``[fe80::1]:1434``.
  const match = /^([^:,\s]+|\[[^\]\s]+\])\s*[:,]\s*(\d+)$/.exec(host);
  return match ? { ...draft, host: match[1], port: match[2] } : { ...draft, host };
}

export function hostError(host: string): MessageKey | null {
  if (!host) return null; // reported as missing, not as wrong
  if (/[\s;{}/,]/.test(host)) return "host_invalid";
  // A colon is only right in an IPv6 address, which has at least two.
  if (host.includes(":") && !/^\[?[0-9a-f.]*:[0-9a-f:.]*:[0-9a-f:.]*(%\w+)?\]?$/i.test(host)) {
    return "host_invalid";
  }
  return null;
}

export type ConnectionCheck = {
  /** Ready to send, or ``null`` while something is missing or wrong. */
  details: ConnectionDetails | null;
  hostError: MessageKey | null;
  portError: MessageKey | null;
  /** Labels of the required fields that are still empty. */
  missing: MessageKey[];
  passwordMissing: boolean;
};

export function checkConnection(raw: ConnectionDraft): ConnectionCheck {
  const draft = tidyHost(raw);
  const port = parsePort(draft.port);
  const sql = draft.auth_type === "sql";
  const username = draft.username.trim();
  const missing: MessageKey[] = [];
  if (!draft.host) missing.push("host");
  if (!draft.port.trim()) missing.push("port");
  if (sql && !username) missing.push("username");
  const wrongHost = hostError(draft.host);
  const wrongPort = draft.port.trim() && port === null ? "port_invalid" : null;
  return {
    details:
      missing.length === 0 && !wrongHost && port !== null
        ? {
            host: draft.host,
            port,
            auth_type: draft.auth_type,
            username: sql ? username : null,
            password: sql ? draft.password : null,
            database: draft.database.trim() || null,
            driver: "ODBC Driver 18 for SQL Server",
            encrypt: true,
            trust_server_certificate: true,
            timeout_seconds: 10,
          }
        : null,
    hostError: wrongHost,
    portError: wrongPort,
    missing,
    passwordMissing: sql && !draft.password,
  };
}

/**
 * Identifies the server and login a result came from. Results are stored
 * with this key and shown only while it still matches the form, so data of
 * one server is never shown, or used, for another.
 */
export function serverKey(details: ConnectionDetails | null): string {
  return details
    ? JSON.stringify([
        details.auth_type,
        details.host.toLowerCase(),
        details.port,
        details.username ?? "",
      ])
    : "";
}

export function describeTarget(details: ConnectionDetails): string {
  const login = details.username ? `${details.username}@` : "";
  return `${login}${details.host}:${details.port}/${details.database ?? "—"}`;
}
