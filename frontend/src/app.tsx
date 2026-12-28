import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { LoginPage } from "./auth/LoginPage";
import { RegisterPage } from "./auth/RegisterPage";
import { ConnectionForm } from "./components/ConnectionForm";
import { DiscoveryPanel } from "./components/DiscoveryPanel";
import { LiveWire } from "./components/LiveWire";
import type { WireStatus } from "./components/LiveWire";
import { SchemaViewer } from "./components/SchemaViewer";
import { ApprovalCenter } from "./components/ApprovalCenter";
import { BackupCenter } from "./components/BackupCenter";
import { ExecutionMonitor } from "./components/ExecutionMonitor";
import { AuditLogView } from "./components/AuditLog";
import { WorkflowView } from "./components/Workflow";
import { SettingsView } from "./components/Settings";
import { ServersTab } from "./components/ServersTab";
import { UsersTab } from "./components/UsersTab";
import { LanguageSwitch } from "./components/LanguageSwitch";
import { Prerequisite } from "./components/Prerequisite";
import { WorkspaceMenu } from "./components/WorkspaceMenu";
import { Dashboard } from "./components/Dashboard";
import { ErrorBox } from "./components/ErrorBox";
import { api } from "./lib/api";
import { getLang, roleLabel, subscribeLang, t } from "./lib/messages";
import type { MessageKey } from "./lib/messages";
import { CONNECTION_PANEL_ID, CONTENT_ID, focusConnectionPanel, focusContent } from "./lib/focus";
import { navigate, useRoute } from "./lib/route";
import { canOpen, routeTab, tabTitle } from "./lib/tabs";
import { usePageTitle } from "./lib/title";
import { EMPTY_DRAFT, checkConnection, describeTarget, serverKey } from "./lib/connection";
import type { ConnectionDraft } from "./lib/connection";
import type { ConnectionDetails, DiscoveredTableOut, JobProgress, Server } from "./lib/types";
import { stepStates } from "./lib/workflow";

type Log = { id: number; at: number; label: MessageKey; ok: boolean };
const REGISTER_ROUTE = "/register";

function Inner() {
  const { state, logout } = useAuth();
  const route = useRoute();
  // Kept here so a name typed on one page is still there on the other.
  const [username, setUsername] = useState("");

  const signedIn = state.kind === "authenticated";
  useEffect(() => {
    if (!signedIn) return;
    setUsername("");
    if (route === REGISTER_ROUTE) navigate("/", { replace: true });
  }, [signedIn, route]);

  // Show nothing definite until we know whether there is a session.
  if (state.kind === "loading") {
    return (
      <div role="status" className="min-h-screen flex items-center justify-center text-mute">
        {t("loading")}
      </div>
    );
  }
  if (state.kind === "anonymous") {
    return route === REGISTER_ROUTE ? (
      <RegisterPage
        username={username}
        onUsernameChange={setUsername}
        onSwitchToLogin={() => navigate("/")}
      />
    ) : (
      <LoginPage
        username={username}
        onUsernameChange={setUsername}
        onSwitchToRegister={() => navigate(REGISTER_ROUTE)}
      />
    );
  }

  // The key gives each person a fresh screen, never the previous one's data.
  return <AppShell key={state.user.id} user={state.user} logout={logout} />;
}

function AppShell(props: { user: { id: string; username: string; role: string }; logout: () => void }) {
  const isAdmin = props.user.role === "admin";
  const [draft, setDraft] = useState<ConnectionDraft>(EMPTY_DRAFT);
  // The database the pages work with. It follows the form's text field once
  // that field is left, so half a name is never looked up.
  const [chosenDatabase, setChosenDatabase] = useState("");
  // A registered server chosen in Servers. It fills in host, port and
  // authentication; the login is still typed by the user.
  const [activeServer, setActiveServer] = useState<Server | null>(null);

  const check = checkConnection(draft);
  const server = serverKey(check.details);
  const database = chosenDatabase || null;
  const place = JSON.stringify([server, database]);

  // Each result remembers where it came from; see ``serverKey``.
  const [databaseList, setDatabaseList] = useState<{ server: string; names: string[] } | null>(null);
  const [schemaList, setSchemaList] = useState<{ place: string; names: string[] } | null>(null);
  const [schemaFilter, setSchemaFilter] = useState<{ place: string; name: string } | null>(null);
  const [discovery, setDiscovery] = useState<{
    place: string;
    jobId: string;
    tables: DiscoveredTableOut[];
  } | null>(null);
  const [lastCheck, setLastCheck] = useState<{ login: string; ok: boolean } | null>(null);
  const [apiOnline, setApiOnline] = useState(true);

  const databases = databaseList?.server === server ? databaseList.names : null;
  const schemas = schemaList?.place === place ? schemaList.names : null;
  const selectedSchema = schemaFilter?.place === place ? schemaFilter.name : null;
  const current = check.details && discovery?.place === place ? discovery : null;
  const jobId = current?.jobId ?? null;
  const tables = current?.tables ?? [];
  const shownTables = selectedSchema
    ? tables.filter((table) => table.schema_name === selectedSchema)
    : tables;

  // What the pages send. They need a job or a database first, and those are
  // only available while the form is complete.
  const conn: ConnectionDetails = check.details
    ? { ...check.details, database }
    : { host: "", port: 1433, auth_type: draft.auth_type, database };
  const pageDatabase = check.details ? database : null;

  const login = JSON.stringify([server, draft.password]);
  const status: WireStatus = !apiOnline
    ? "offline"
    : !check.details
      ? "unset"
      : lastCheck?.login !== login
        ? "unverified"
        : lastCheck.ok
          ? "verified"
          : "failed";

  const [lastQuery, setLastQuery] = useState<{ at: number; label: MessageKey }>();
  const [log, setLog] = useState<Log[]>([]);
  const logId = useRef(0);
  const [error, setError] = useState<string | null>(null);
  // The URL decides which page is shown, so every page can be linked,
  // reloaded, and reached with Back and Forward.
  const route = useRoute();
  const requested = routeTab(route);
  const allowed = requested !== null && canOpen(requested, isAdmin);
  const tab = allowed ? requested : null;
  const title: MessageKey =
    requested === null ? "page_missing_title" : allowed ? tabTitle(requested) : "page_forbidden_title";
  usePageTitle(title);

  // After a page change the keyboard continues in the new content instead of
  // passing through the menu and the connection form again.
  const shownRoute = useRef(route);
  useEffect(() => {
    if (shownRoute.current === route) return;
    shownRoute.current = route;
    focusContent();
  }, [route]);

  const [testing, setTesting] = useState(false);
  const [listing, setListing] = useState(false);
  const [listingSchemas, setListingSchemas] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [jobProgress, setJobProgress] = useState<JobProgress | null>(null);

  const target = check.details ? describeTarget(check.details) : t("target_not_set");

  function record(label: MessageKey, from: string, message: string | null) {
    const ok = message === null;
    const at = Date.now();
    logId.current += 1;
    const id = logId.current;
    setLog((l) => [{ id, at, label, ok }, ...l].slice(0, 8));
    setLastCheck({ login: from, ok });
    setError(message);
    setLastQuery({ at, label });
  }

  function chooseDatabase(name: string) {
    setDraft((d) => ({ ...d, database: name }));
    setChosenDatabase(name.trim());
  }

  async function run<T>(
    label: MessageKey | ((result: T) => MessageKey),
    setBusy: (busy: boolean) => void,
    action: () => Promise<T>,
    done: (result: T) => void,
    failedLabel: MessageKey = typeof label === "function" ? "call_discover" : label,
  ) {
    const from = login;
    setBusy(true);
    try {
      const result = await action();
      record(typeof label === "function" ? label(result) : label, from, null);
      done(result);
    } catch (e) {
      record(failedLabel, from, (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function handleTest() {
    const details = check.details;
    if (!details) return;
    void run("call_test_connection", setTesting, () => api.testConnection(details), () => undefined);
  }

  function handleListDatabases() {
    const details = check.details;
    if (!details) return;
    // Without a database: a wrong name in the form must not stop the user
    // from finding the right one.
    void run(
      "call_list_databases",
      setListing,
      () => api.listDatabases({ ...details, database: null }),
      (r) => setDatabaseList({ server, names: r.databases }),
    );
  }

  function handleListSchemas() {
    const details = check.details;
    if (!details?.database) return;
    const from = JSON.stringify([server, details.database]);
    void run(
      "call_list_schemas",
      setListingSchemas,
      () => api.listSchemas(details),
      (r) => setSchemaList({ place: from, names: r.schemas }),
    );
  }

  function handleDiscover() {
    const details = check.details;
    if (!details?.database) return;
    const from = JSON.stringify([server, details.database]);
    void run(
      (r) => (r.cached ? "call_discover_cached" : "call_discover"),
      setDiscovering,
      async () => {
        const started = await api.discoverSchema(details);
        const job = await api.getJobSchema(started.job_id);
        return {
          place: from,
          jobId: started.job_id,
          tables: job.tables,
          cached: started.cached,
        };
      },
      setDiscovery,
    );
  }

  function handleUseServer(s: Server) {
    const same = activeServer?.id === s.id;
    setActiveServer(s);
    setDraft((d) => ({
      ...d,
      host: s.host,
      port: String(s.port),
      auth_type: s.auth_type,
      // These belong to the previous server.
      password: same ? d.password : "",
      database: same ? d.database : "",
    }));
    if (!same) setChosenDatabase("");
    setError(null);
    setFocusForm((n) => n + 1);
  }

  function handleClearServer() {
    setActiveServer(null);
    setDraft((d) => ({ ...EMPTY_DRAFT, username: d.username }));
    setChosenDatabase("");
    setError(null);
    setFocusForm((n) => n + 1);
  }

  // After the form was filled in or cleared for the user, continue there.
  const [focusForm, setFocusForm] = useState(0);
  useEffect(() => {
    if (focusForm > 0) focusConnectionPanel();
  }, [focusForm]);

  // Is the application itself reachable? Checked every 30 s. This says
  // nothing about the database connection, which has its own status.
  useEffect(() => {
    const timer = window.setInterval(() => {
      api.health().then(
        () => setApiOnline(true),
        () => setApiOnline(false),
      );
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // What was really done in the current job. Read again on every page change,
  // so decisions made on another page are reflected at once.
  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    api.getJobProgress(jobId).then(
      (p) => {
        if (!cancelled) setJobProgress(p);
      },
      // Unknown is shown as "—", never as zero or as an older value.
      () => {
        if (!cancelled) setJobProgress(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [jobId, tab]);
  const progress = jobProgress?.job_id === jobId ? jobProgress : null;
  const states = stepStates(status === "verified", jobId !== null, progress);

  return (
    <div className="min-h-screen flex flex-col">
      <button
        type="button"
        onClick={focusContent}
        className="btn fixed left-4 top-2 z-30 -translate-y-20 focus:translate-y-0"
      >
        {t("skip_to_content")}
      </button>
      <LiveWire
        status={status}
        lastQueryLabel={lastQuery ? t(lastQuery.label) : undefined}
        lastQueryAt={lastQuery?.at}
        target={target}
      />

      <header className="hairline-b">
        <div className="mx-auto max-w-7xl px-6 py-4 flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="font-display text-2xl text-ink leading-tight">{t("app_name")}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:ml-auto">
            <LanguageSwitch />
            <span className="max-w-[12rem] truncate text-ink" title={props.user.username}>
              {props.user.username}
            </span>
            <span className="pill-sensitivity-neutral">{roleLabel(props.user.role)}</span>
            <button
              type="button"
              className="btn-ghost whitespace-nowrap"
              onClick={() => {
                // The next person starts on the first page, not on this one.
                if (navigate("/", { replace: true })) props.logout();
              }}
            >
              {t("sign_out")}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-6 py-6 space-y-6">
          <WorkspaceMenu active={tab} isAdmin={isAdmin} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <aside className="min-w-0 space-y-6 lg:col-span-1">
              <div id={CONNECTION_PANEL_ID} className="bg-card hairline p-5 space-y-6">
                {activeServer ? (
                  <div className="flex items-center gap-3 rounded-lg border border-pink-200 bg-pink-50 px-3 py-2">
                    <p className="min-w-0 flex-1 break-words text-xs text-ink">
                      <strong>{activeServer.name}</strong> ·{" "}
                      {check.details
                        ? `${check.details.host}:${check.details.port}`
                        : t("target_not_set")}
                      {check.details &&
                      (check.details.host !== activeServer.host ||
                        check.details.port !== activeServer.port)
                        ? ` (${t("server_changed")})`
                        : null}
                    </p>
                    <button type="button" className="btn-ghost" onClick={handleClearServer}>
                      {t("clear")}
                    </button>
                  </div>
                ) : null}
                <ConnectionForm
                  value={draft}
                  check={check}
                  onChange={setDraft}
                  onDatabaseDone={() => chooseDatabase(draft.database.trim())}
                  onTest={handleTest}
                  onListDatabases={handleListDatabases}
                  testing={testing}
                  listing={listing}
                />
                <hr className="hairline" />
                <DiscoveryPanel
                  check={check}
                  databases={databases}
                  database={draft.database}
                  onSelectDatabase={chooseDatabase}
                  schemas={schemas}
                  selectedSchema={selectedSchema}
                  onSelectSchema={(name) => setSchemaFilter(name ? { place, name } : null)}
                  onListSchemas={handleListSchemas}
                  onDiscover={handleDiscover}
                  discovering={discovering}
                  listingSchemas={listingSchemas}
                  tablesAndViews={shownTables.map((table) => ({
                    schema: table.schema_name,
                    name: table.table_name,
                    object_type: table.object_type,
                  }))}
                />
              </div>

              <ErrorBox message={error} />

              <div className="bg-card hairline p-3">
                <p className="text-[10px] font-mono uppercase tracking-wider text-mute mb-2">
                  {t("recent_calls")}
                </p>
                <ul className="font-mono text-[11px] space-y-0.5">
                  {log.length === 0 ? (
                    <li className="text-mute">{t("recent_calls_empty")}</li>
                  ) : (
                    log.map((l) => (
                      <li key={l.id} className="flex items-center gap-2">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            l.ok ? "bg-accent" : "bg-flag"
                          }`}
                        />
                        <span className={l.ok ? "text-ink" : "text-flag"}>
                          {t(l.label)}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </aside>

        
<section
  id={CONTENT_ID}
  tabIndex={-1}
  aria-label={t(title)}
  className="min-w-0 scroll-mt-4 outline-none lg:col-span-2"
>
  {tab === "dashboard" ? (
    <Dashboard
      databaseCount={databases?.length ?? null}
      tableCount={current ? tables.length : null}
      hasJob={jobId !== null}
      progress={progress}
      states={states}
      isAdmin={isAdmin}
    />
  ) : tab === "schema" ? (
    <SchemaViewer
      key={place}
      tables={shownTables}
      jobId={jobId}
      conn={conn}
      selectedDatabase={pageDatabase}
    />
  ) : tab === "approval" ? (
    <ApprovalCenter key={place} jobId={jobId} conn={conn} />
  ) : tab === "backup" ? (
    <BackupCenter
      key={place}
      conn={conn}
      selectedDatabase={pageDatabase}
      jobId={jobId}
    />
  ) : tab === "execution" ? (
    <ExecutionMonitor
      key={place}
      jobId={jobId}
      conn={conn}
      selectedDatabase={pageDatabase}
      isAdmin={isAdmin}
    />
  ) : tab === "audit" ? (
    <AuditLogView jobId={jobId} />
  ) : tab === "workflow" ? (
    <WorkflowView
      jobId={jobId}
      target={target}
      progress={progress}
      states={states}
      isAdmin={isAdmin}
    />
  ) : tab === "settings" ? (
    <SettingsView />
  ) : tab === "users" ? (
    <UsersTab />
  ) : tab === "servers" ? (
    <ServersTab
      isAdmin={isAdmin}
      activeServerId={activeServer?.id ?? null}
      onActivate={handleUseServer}
    />
  ) : requested !== null ? (
    <Prerequisite title="page_forbidden_title" text="page_forbidden" goTo="dashboard" />
  ) : (
    <Prerequisite title="page_missing_title" text="page_missing" goTo="dashboard" />
  )}
</section>

          </div>
        </div>
      </main>

      <footer className="hairline-t">
        <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-1 px-6 py-4 text-xs text-mute sm:grid-cols-[1fr_auto]">
          <p>{t("footer_safety")}</p>
          <p>{t("footer_ai")}</p>
        </div>
      </footer>
    </div>
  );
}

export function App() {
  // Re-renders everything below when the language changes; state is kept.
  useSyncExternalStore(subscribeLang, getLang);
  return (
    <AuthProvider>
      <Inner />
    </AuthProvider>
  );
}
