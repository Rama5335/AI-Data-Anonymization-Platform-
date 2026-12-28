import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { t } from "../lib/messages";
import type { Server } from "../lib/types";
import { ErrorBox } from "./ErrorBox";
import { ServerForm } from "./ServerForm";
import { ServerProbe } from "./ServerProbe";

type Props = {
  onActivate: (server: Server) => void;
  activeServerId: string | null;
  isAdmin: boolean;
};

type Panel = { kind: "new" } | { kind: "edit" | "probe"; server: Server } | null;

export function ServersTab({ onActivate, activeServerId, isAdmin }: Props) {
  // ``null`` until the first answer: "loading" is not "0 servers".
  const [servers, setServers] = useState<Server[] | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [panelId, setPanelId] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dirty = useRef(false);
  const newButton = useRef<HTMLButtonElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      setServers(await api.listServers());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);

  function open(next: NonNullable<Panel>, opener: HTMLElement) {
    if (dirty.current && !window.confirm(t("unsaved_confirm"))) return;
    returnFocusTo.current = opener;
    setMessage(null);
    setPanel(next);
    setPanelId((n) => n + 1); // a fresh form each time
  }

  // When a form closes, the keyboard goes back to the button that opened it
  // (after a save: once the list has been loaded and buttons work again).
  const closing = useRef(false);
  function close() {
    closing.current = true;
    setPanel(null);
  }
  useEffect(() => {
    if (panel || busy || !closing.current) return;
    closing.current = false;
    const target = returnFocusTo.current;
    (target?.isConnected ? target : newButton.current)?.focus();
  }, [panel, busy]);

  async function remove(server: Server) {
    if (!window.confirm(t("server_delete_confirm", { name: server.name }))) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteServer(server.id);
      setMessage(t("server_deleted", { name: server.name }));
      returnFocusTo.current = newButton.current;
      close();
      await refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-3 hairline-b pb-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="font-display text-lg text-ink">{t("tab_servers")}</h2>
          <p className="text-xs text-mute">
            {servers ? `${t("servers_count", { n: servers.length })} · ` : ""}
            {isAdmin ? t("servers_admin_note") : t("servers_user_note")}
          </p>
        </div>
        {isAdmin ? (
          <button
            ref={newButton}
            type="button"
            className="btn-accent"
            onClick={(e) => open({ kind: "new" }, e.currentTarget)}
            disabled={busy}
          >
            {t("server_new")}
          </button>
        ) : null}
        <button type="button" className="btn-ghost" onClick={() => void refresh()} disabled={busy}>
          {busy ? t("refreshing") : t("refresh")}
        </button>
      </header>

      <ErrorBox message={error} />
      {message ? (
        <p role="status" className="hairline bg-card p-3 text-xs text-ink">
          {message}
        </p>
      ) : null}

      {/* The form is above the list, next to the button that opens it. */}
      {panel?.kind === "probe" ? (
        <ServerProbe key={panelId} server={panel.server} onClose={close} />
      ) : panel ? (
        <ServerForm
          key={panelId}
          server={panel.kind === "edit" ? panel.server : null}
          onDirtyChange={setDirty}
          onCancel={close}
          onSaved={(saved) => {
            setMessage(
              t(panel.kind === "edit" ? "server_updated" : "server_created", { name: saved.name }),
            );
            close();
            void refresh();
          }}
        />
      ) : null}

      {servers === null ? (
        error ? null : (
          <p role="status" className="hairline p-6 text-center text-sm text-mute">
            {t("loading")}
          </p>
        )
      ) : servers.length === 0 ? (
        <p className="hairline bg-card p-6 text-center text-sm text-ink">
          {isAdmin ? t("servers_empty_admin") : t("servers_empty_user")}
        </p>
      ) : (
        <div className="hairline bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-mute">
                  <th className="px-4 py-2 font-normal">{t("name")}</th>
                  <th className="px-2 py-2 font-normal">{t("host")}</th>
                  <th className="px-2 py-2 font-normal">{t("port")}</th>
                  <th className="px-2 py-2 font-normal">{t("auth")}</th>
                  <th className="px-4 py-2 font-normal text-right">{t("actions")}</th>
                </tr>
              </thead>
              <tbody>
                {servers.map((s) => (
                  <tr key={s.id} className="hairline-t text-ink">
                    <td className="px-4 py-2 break-words">{s.name}</td>
                    <td className="px-2 py-2 break-all">{s.host}</td>
                    <td className="px-2 py-2">{s.port}</td>
                    <td className="px-2 py-2">
                      {s.auth_type === "windows" ? t("auth_windows") : t("auth_sql")}
                    </td>
                    <td className="space-x-1 whitespace-nowrap px-4 py-2 text-right">
                      <button
                        type="button"
                        className={s.id === activeServerId ? "btn" : "btn-ghost"}
                        aria-pressed={s.id === activeServerId}
                        onClick={() => {
                          if (dirty.current && !window.confirm(t("unsaved_confirm"))) return;
                          setPanel(null);
                          setMessage(
                            t(
                              s.auth_type === "windows"
                                ? "server_selected_windows"
                                : "server_selected_note",
                              { name: s.name },
                            ),
                          );
                          onActivate(s);
                        }}
                      >
                        {s.id === activeServerId ? t("server_active") : t("server_use")}
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={(e) => open({ kind: "probe", server: s }, e.currentTarget)}
                      >
                        {t("server_probe")}
                      </button>
                      {isAdmin ? (
                        <>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={(e) => open({ kind: "edit", server: s }, e.currentTarget)}
                          >
                            {t("edit")}
                          </button>
                          <button
                            type="button"
                            className="btn-ghost text-flag"
                            onClick={() => void remove(s)}
                            disabled={busy}
                          >
                            {t("delete")}
                          </button>
                        </>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
