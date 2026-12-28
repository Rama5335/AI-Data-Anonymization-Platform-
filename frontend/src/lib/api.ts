import type {
  ApprovalDecisionRequest,
  ApprovalOut,
  AuditFilters,
  AuditList,
  AuthUser,
  BackupList,
  BackupResult,
  ClassificationReport,
  ClassificationRunResponse,
  ConnectionDetails,
  CreateServerRequest,
  CreateUserRequest,
  DiscoveredTableOut,
  JobClassificationResponse,
  JobProgress,
  JobSchemaResponse,
  LoginRequest,
  LoginResponse,
  ObjectInfo,
  PendingItem,
  ProbeServerRequest,
  ProbeServerResult,
  RegisterRequest,
  SampleResultResponse,
  SampleTableRequest,
  SchemaDiscoveryResponse,
  Server,
  UpdatePlan,
  UpdateResult,
  WorkflowState,
} from "./types";
import { isMessageKey, t } from "./messages";
import type { MessageKey } from "./messages";

// All API requests go through the Nginx proxy.
const API_BASE = "/api";

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

// The short-lived access token is kept in memory only. The browser keeps the
// session itself in an HttpOnly cookie that scripts cannot read.
let authToken: string | null = null;
let sessionUserId: string | null = null;

export function setSession(session: LoginResponse | null): void {
  authToken = session?.access_token ?? null;
  sessionUserId = session?.user.id ?? null;
}

function authHeaders(): Record<string, string> {
  return authToken ? { authorization: `Bearer ${authToken}` } : {};
}

/** A failed request. ``message`` is always safe to show to the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Called once when the server no longer accepts the current token.
let onSessionExpired: () => void = () => undefined;

export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

function fallbackKey(status: number): MessageKey {
  if (status === 401) return "session_expired";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status >= 400 && status < 500) return "invalid_request";
  return "server_error";
}

async function toApiError(resp: Response): Promise<ApiError> {
  let code: unknown;
  let detail: unknown;
  try {
    const body = (await resp.json()) as { code?: unknown; detail?: unknown };
    code = body.code;
    detail = body.detail;
  } catch {
    // Not JSON (for example a proxy error page): use the generic message.
  }
  if (isMessageKey(code)) return new ApiError(resp.status, code, t(code));

  const key = fallbackKey(resp.status);
  // A 409 explains which rule blocked the action; keep that explanation.
  const reason = resp.status === 409 && typeof detail === "string" ? `\n${detail}` : "";
  return new ApiError(resp.status, key, t(key) + reason);
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(apiUrl(path), {
      ...init,
      credentials: "same-origin",
      headers: {
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...authHeaders(),
      },
    });
  } catch {
    throw new ApiError(0, "network", t("network"));
  }
}

let renewal: Promise<boolean> | null = null;

/** Replace an expired access token; requests that fail together share it. */
function renewToken(expiredToken: string): Promise<boolean> {
  renewal ??= (async () => {
    const resp = await send("/auth/refresh", { method: "POST" });
    if (resp.status === 401) return false;
    if (!resp.ok) throw await toApiError(resp);
    const session = (await resp.json()) as LoginResponse;
    // Signed out, or signed in again, while waiting: leave that state alone.
    if (authToken !== expiredToken) return authToken !== null;
    // Another tab may have signed in as someone else. Never continue one
    // person's screen with another person's session.
    if (session.user.id !== sessionUserId) return false;
    setSession(session);
    return true;
  })().finally(() => {
    renewal = null;
  });
  return renewal;
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const sentToken = authToken;
  const sentUserId = sessionUserId;
  // Still the same person? Someone else may have signed in meanwhile, and
  // their session must neither repeat nor be ended by this request.
  const sameUser = () => authToken !== null && sessionUserId === sentUserId;
  let resp = await send(path, init);

  // A 401 is refused before any work is done, so repeating is safe.
  if (resp.status === 401 && sentToken && sameUser()) {
    const renewed = authToken === sentToken ? await renewToken(sentToken) : true;
    if (renewed && sameUser()) resp = await send(path, init);
  }
  if (resp.ok) return resp;

  const error = await toApiError(resp);
  if (resp.status === 401 && sentToken && sameUser()) {
    setSession(null);
    onSessionExpired();
  }
  throw error;
}

async function sendJson<T>(method: string, path: string, body: unknown): Promise<T> {
  const resp = await request(path, { method, body: JSON.stringify(body) });
  return (await resp.json()) as T;
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return sendJson<T>("POST", path, body);
}

async function getJson<T>(path: string): Promise<T> {
  return (await (await request(path)).json()) as T;
}

export type AuditQuery = {
  limit: number;
  offset: number;
  job_id?: string | null;
  event_type?: string | null;
  outcome?: string | null;
  since?: string | null;
  until?: string | null;
  sort?: "occurred_at" | "event_type" | "outcome";
  order?: "asc" | "desc";
};

let pendingSignOut: Promise<void> = Promise.resolve();

export const api = {
  health: () => getJson<{ status: string }>("/health"),

  login: async (req: LoginRequest): Promise<LoginResponse> => {
    // A sign-out still on its way would delete the new session's cookie.
    await pendingSignOut;
    return postJson<LoginResponse>("/auth/login", req);
  },

  register: (req: RegisterRequest) =>
    postJson<LoginResponse["user"]>("/auth/register", req),

  restoreSession: () => postJson<LoginResponse>("/auth/refresh", {}),

  logout: (): Promise<void> => {
    const done = request("/auth/logout", { method: "POST" }).then(() => undefined);
    pendingSignOut = done.catch(() => undefined);
    return done;
  },

  listUsers: () => getJson<AuthUser[]>("/users"),

  resetPassword: async (id: string, password: string): Promise<void> => {
    await request(`/users/${id}/password`, {
      method: "POST",
      body: JSON.stringify({ password }),
    });
  },

  createUser: (req: CreateUserRequest) =>
    postJson<LoginResponse["user"]>("/users", req),

  getPhases: () => getJson<Record<string, string[]>>("/workflow/phases"),

  listServers: () => getJson<Server[]>("/servers"),

  createServer: (req: CreateServerRequest) =>
    postJson<Server>("/servers", req),

  updateServer: (id: string, req: Partial<CreateServerRequest>) =>
    sendJson<Server>("PATCH", `/servers/${id}`, req),

  deleteServer: async (id: string): Promise<void> => {
    await request(`/servers/${id}`, { method: "DELETE" });
  },

  probeServer: (id: string, req: ProbeServerRequest) =>
    postJson<ProbeServerResult>(`/servers/${id}/probe`, req),

  testConnection: (c: ConnectionDetails) =>
    postJson<{ success: boolean }>("/discovery/test-connection", c),

  listDatabases: (c: ConnectionDetails) =>
    postJson<{ databases: string[] }>("/discovery/databases", c),

  listSchemas: (c: ConnectionDetails) =>
    postJson<{ schemas: string[] }>("/discovery/schemas", c),

  listObjects: (c: ConnectionDetails, object_type: "TABLE" | "VIEW") =>
    postJson<{ objects: ObjectInfo[] }>(
      `/discovery/objects?object_type=${object_type}`,
      c,
    ),

  discoverSchema: (c: ConnectionDetails) =>
    postJson<SchemaDiscoveryResponse>("/schema/discover", {
      connection: c,
    }),

  getJobSchema: (job_id: string) =>
    getJson<JobSchemaResponse>(`/schema/job/${job_id}`),

  sampleTable: (table_id: string, req: SampleTableRequest) =>
    postJson<SampleResultResponse>(`/sampling/tables/${table_id}`, req),

  classifyColumn: (column_id: string, max_retries = 3) =>
    postJson<ClassificationRunResponse>(
      `/classification/columns/${column_id}`,
      { max_retries },
    ),

  classifyTable: (table_id: string, max_retries = 3) =>
    postJson<ClassificationRunResponse>(
      `/classification/tables/${table_id}`,
      { max_retries },
    ),

  classifyJob: (job_id: string, max_retries = 3) =>
    postJson<ClassificationRunResponse>(
      `/classification/jobs/${job_id}`,
      { max_retries },
    ),

  getJobClassifications: (job_id: string) =>
    getJson<JobClassificationResponse>(`/classification/jobs/${job_id}`),

  getJobReport: (job_id: string, format: "json" | "md" = "json") =>
    getJson<ClassificationReport | { job_id: string; markdown: string }>(
      `/classification/jobs/${job_id}/report?format=${format}`,
    ),

  listPending: (job_id: string) =>
    getJson<{ job_id: string; items: PendingItem[] }>(
      `/approvals/jobs/${job_id}/pending`,
    ),

  listApprovals: (job_id: string) =>
    getJson<ApprovalOut[]>(`/approvals/jobs/${job_id}`),

  submitApproval: (req: ApprovalDecisionRequest) =>
    postJson<ApprovalOut>("/approvals", req),

  runBackup: (
    connection: ConnectionDetails,
    database: string | null,
    keep: number | null = null,
    job_id: string | null = null,
  ) =>
    postJson<BackupResult>("/backups", {
      connection,
      database,
      keep,
      job_id,
    }),

  listBackups: (database: string | null = null) => {
    const q = database ? `?database=${encodeURIComponent(database)}` : "";
    return getJson<BackupList>(`/backups${q}`);
  },

  planUpdate: (job_id: string, connection: ConnectionDetails) =>
    postJson<{ job_id: string; plans: UpdatePlan[] }>("/updates/plan", {
      job_id,
      connection,
    }),

  applyUpdate: (req: {
    job_id: string;
    connection: ConnectionDetails;
    expected_backup_path: string;
    confirm: boolean;
    dry_run: boolean;
  }) =>
    postJson<{
      job_id: string;
      results: UpdateResult[];
      dry_run: boolean;
    }>("/updates/apply", req),

  prepareMasking: (job_id: string) =>
    postJson<{ job_id: string; status: string }>(
      "/masking/prepare",
      { job_id },
    ),

  listAudit: (query: AuditQuery) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined) params.set(key, String(value));
    }
    return getJson<AuditList>(`/audit?${params}`);
  },

  listAuditFilters: () => getJson<AuditFilters>("/audit/filters"),

  listJobs: () => getJson<JobProgress[]>("/workflow/jobs"),

  getJobProgress: (job_id: string) =>
    getJson<JobProgress>(`/workflow/jobs/${job_id}/progress`),

  getWorkflowState: (job_id: string) =>
    getJson<WorkflowState>(`/workflow/jobs/${job_id}`),

  transitionWorkflow: (
    job_id: string,
    to_phase: string,
    note: string | null = null,
  ) =>
    postJson<{ ok: boolean; state: WorkflowState }>(
      `/workflow/jobs/${job_id}/transition`,
      { to_phase, note },
    ),

  getSettings: () =>
    getJson<{
      llm_provider: string;
      ollama_model: string;
      ollama_base_url: string | null;
      backup_dir: string | null;
      backup_keep: number;
      safe_update_batch_size: number;
      credential_encryption_key_set: boolean;
    }>("/settings"),

  rollback: (req: {
    connection: ConnectionDetails;
    backup_path: string;
    database: string;
  }) =>
    postJson<{
      success: boolean;
      database: string;
      backup_path: string;
      message: string;
    }>("/updates/rollback", req),
};

export type { ConnectionDetails, DiscoveredTableOut }