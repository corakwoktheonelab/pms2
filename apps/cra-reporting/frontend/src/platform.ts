export type BootstrapStatus = "booting" | "awaiting_ticket" | "ready" | "error";
export type PlatformTheme = "light" | "dark";
export type WorkspaceDataMode = "live" | "demo";
export type TenantAccessContext = {
  routingMode: string;
  sessionCompanyCode: string | null;
  requestedCompanyCode: string | null;
  effectiveCompanyCode: string | null;
  selectionRequired: boolean;
  resolutionMessage: string | null;
  availableCompanies: Array<{
    companyCode: string;
    accessRole: string | null;
    isDefault: boolean;
  }>;
};

type RuntimeConfig = {
  backendUrl: string;
  loginUrl: string;
  osFrontendOrigin: string;
  serviceVersion: string;
  workspaceDataMode: WorkspaceDataMode;
};

type ShellAuthContext = {
  accountType: string;
  companyCode: string;
  email: string;
};

type SessionResponse = {
  success: boolean;
  data?: ServiceSessionContext;
};

type TicketExchangeResponse = {
  success: boolean;
  context?: ServiceSessionContext | null;
};

type HttpError = Error & {
  status?: number;
};

export type ServiceFilePayload = {
  blob: Blob;
  contentType: string;
  fileName: string;
};

export type ServiceSessionCraTeamMember = {
  id: string;
  loginId: string | null;
  userEmail: string;
  displayName: string | null;
  craRole: "PRODUCT_LINE_MANAGER" | "PSIRT_MANAGER" | "COMPLIANCE_MANAGER";
  status: string;
  notes: string | null;
};

export type ServiceSessionContext = {
  contextVersion: number;
  user: {
    id: string;
    email: string;
    companyCode: string;
    accountType: string;
  };
  role: {
    displayRoleKey: string;
    tenantRoleName: string | null;
    permissions: string[];
  };
  ui: {
    locale: string;
    theme: string;
    timezone: string;
  };
  serviceContext: Record<string, string | number | boolean | null>;
  tenantAccess?: TenantAccessContext;
  craTeamMembers?: ServiceSessionCraTeamMember[];
};

export type PlatformSnapshot = {
  detail: string;
  lang: string;
  loginUrl: string;
  session: ServiceSessionContext | null;
  status: BootstrapStatus;
  theme: PlatformTheme;
};

export type AuthTraceEntry = {
  at: string;
  step: string;
  detail: string;
};

declare global {
  interface Window {
    __CRA_REPORTING_CONFIG__?: Partial<RuntimeConfig>;
  }
}

const runtimeConfig = getRuntimeConfig();
const seenTickets = new Set<string>();
const authTraceEntries: AuthTraceEntry[] = [];
const allowedOrigins = getAllowedOrigins();

let bootstrapPromise: Promise<void> | null = null;
let changeListener: (() => void) | null = null;
let messageBridgeBound = false;
let shellRefreshBound = false;
let latestShellAuth: ShellAuthContext | null = null;
let shellAuthFirstArrivedResolve: (() => void) | null = null;
let shellAuthFirstArrivedPromise: Promise<void> | null = null;

let snapshot: PlatformSnapshot = {
  detail: "Checking THE ONE service session...",
  lang: document.documentElement.lang || "zh-Hant",
  loginUrl: runtimeConfig.loginUrl,
  session: null,
  status: "booting",
  theme: "light"
};

function pushAuthTrace(step: string, detail: string) {
  const entry: AuthTraceEntry = {
    at: new Date().toISOString(),
    step,
    detail,
  };
  authTraceEntries.push(entry);
  if (authTraceEntries.length > 80) {
    authTraceEntries.splice(0, authTraceEntries.length - 80);
  }
}

function describeSessionIdentity(session: ServiceSessionContext | null | undefined) {
  if (!session) {
    return "session=<none>";
  }

  const displayRole = session.role.tenantRoleName || session.role.displayRoleKey || "<none>";
  return `session=${session.user.email || "<none>"} | company=${session.user.companyCode || "<none>"} | role=${displayRole}`;
}

function describeShellIdentity(shellAuth: ShellAuthContext | null | undefined) {
  if (!shellAuth) {
    return "shell=<none>";
  }

  return `shell=${shellAuth.email || "<none>"} | company=${shellAuth.companyCode || "<none>"} | accountType=${shellAuth.accountType || "<none>"}`;
}

function getRuntimeConfig(): RuntimeConfig {
  const fallbackHost = window.location.host || "localhost:41005";
  const fallbackProtocol = window.location.protocol || "http:";
  const config = window.__CRA_REPORTING_CONFIG__ || {};

  return {
    backendUrl: String(config.backendUrl || `${fallbackProtocol}//${fallbackHost}`).replace(/\/$/, ""),
    loginUrl: String(config.loginUrl || `${fallbackProtocol}//${fallbackHost}:49999/auth/login`),
    osFrontendOrigin: String(config.osFrontendOrigin || `${fallbackProtocol}//${fallbackHost}:40000`).replace(/\/$/, ""),
    serviceVersion: String(config.serviceVersion || "").trim(),
    workspaceDataMode: normalizeWorkspaceDataMode(config.workspaceDataMode),
  };
}

function normalizeWorkspaceDataMode(value: unknown): WorkspaceDataMode {
  return String(value || "").trim().toLowerCase() === "demo" ? "demo" : "live";
}

function getAllowedOrigins() {
  const origins = new Set<string>();

  if (runtimeConfig.osFrontendOrigin) {
    origins.add(runtimeConfig.osFrontendOrigin);
  }

  try {
    origins.add(new URL(runtimeConfig.loginUrl).origin);
  } catch (_) {}

  try {
    if (document.referrer) {
      origins.add(new URL(document.referrer).origin);
    }
  } catch (_) {}

  pushAuthTrace("allowed-origins", Array.from(origins).join(", ") || "<none>");

  return origins;
}

function emitChange() {
  if (typeof changeListener === "function") {
    changeListener();
  }
}

function updateSnapshot(patch: Partial<PlatformSnapshot>) {
  snapshot = {
    ...snapshot,
    ...patch
  };

  applyTheme(snapshot.theme);
  applyLang(snapshot.lang);
  emitChange();
}

function normalizeTheme(value: string | null | undefined): PlatformTheme {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "dark" || normalized === "theone-dark") {
    return "dark";
  }
  return "light";
}

function applyTheme(theme: PlatformTheme) {
  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;
}

function applyLang(lang: string) {
  document.documentElement.lang = lang || "zh-Hant";
}

function normalizeIdentityValue(value: string | null | undefined) {
  return String(value || "").trim().toLowerCase();
}

function readShellAuthContext(payload: Record<string, unknown> | null | undefined): ShellAuthContext | null {
  const email = String(payload?.email || "").trim();
  const companyCode = String(payload?.companyCode || "").trim();
  const accountType = String(payload?.accountType || "").trim().toLowerCase();

  if (!email && !companyCode && !accountType) {
    return null;
  }

  return {
    email,
    companyCode,
    accountType,
  };
}

function isShellAuthMismatch(
  shellAuth: ShellAuthContext | null,
  session: ServiceSessionContext | null | undefined,
) {
  if (!shellAuth || !session) {
    return false;
  }

  const shellEmail = normalizeIdentityValue(shellAuth.email);
  const sessionEmail = normalizeIdentityValue(session.user.email);
  if (shellEmail && sessionEmail && shellEmail !== sessionEmail) {
    return true;
  }

  const shellCompany = normalizeIdentityValue(shellAuth.companyCode);
  const sessionCompany = normalizeIdentityValue(session.user.companyCode);
  if (shellCompany && sessionCompany && shellCompany !== sessionCompany) {
    return true;
  }

  const shellAccountType = normalizeIdentityValue(shellAuth.accountType);
  const sessionAccountType = normalizeIdentityValue(session.user.accountType);
  if (shellAccountType && sessionAccountType && shellAccountType !== sessionAccountType) {
    return true;
  }

  return false;
}

function getParentOrigins() {
  const origins = new Set<string>();

  if (runtimeConfig.osFrontendOrigin) {
    origins.add(runtimeConfig.osFrontendOrigin);
  }

  try {
    origins.add(new URL(runtimeConfig.loginUrl).origin);
  } catch (_) {}

  try {
    if (document.referrer) {
      origins.add(new URL(document.referrer).origin);
    }
  } catch (_) {}

  return Array.from(origins);
}

function requestShellAuthRefresh(reason: string) {
  if (window.parent === window) {
    return;
  }

  pushAuthTrace("request-shell-auth", `reason=${reason}`);

  const message = {
    type: "theone:shell",
    action: "auth:refresh",
    payload: {
      reason,
      serviceKey: "cra-reporting",
      appId: "cra-reporting",
    },
  };

  for (const origin of getParentOrigins()) {
    try {
      window.parent.postMessage(message, origin);
    } catch (_) {}
  }
}

function getShellAuthArrivedPromise(): Promise<void> {
  if (!shellAuthFirstArrivedPromise) {
    shellAuthFirstArrivedPromise = new Promise<void>((resolve) => {
      shellAuthFirstArrivedResolve = resolve;
    });
  }
  return shellAuthFirstArrivedPromise;
}

function markShellAuthArrived() {
  if (shellAuthFirstArrivedResolve) {
    shellAuthFirstArrivedResolve();
    shellAuthFirstArrivedResolve = null;
  }
}

function bindShellAuthRefresh() {
  if (shellRefreshBound) {
    return;
  }

  shellRefreshBound = true;

  window.addEventListener("focus", () => {
    requestShellAuthRefresh("window-focus");
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      requestShellAuthRefresh("visibility-change");
    }
  });
}

function isAllowedOrigin(origin: string) {
  return allowedOrigins.has(origin);
}

function toHttpError(error: unknown) {
  return error as HttpError;
}

function normalizeErrorMessage(error: unknown) {
  const httpError = toHttpError(error);
  if (typeof httpError?.message === "string" && httpError.message.trim()) {
    return httpError.message;
  }
  return "Unable to establish the CRA service session right now.";
}

async function fetchJson<T>(path: string, init?: RequestInit) {
  const response = await fetch(`${runtimeConfig.backendUrl}${path}`, {
    ...init,
    headers: init?.headers,
    credentials: "include"
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as Record<string, unknown>;
    const rawMessage = body.message;
    const message = Array.isArray(rawMessage)
      ? rawMessage.filter((item): item is string => typeof item === "string" && item.trim().length > 0).join("; ")
      : typeof rawMessage === "string" && rawMessage
      ? rawMessage
      : `${response.status} ${response.statusText}`;
    const error = new Error(message) as HttpError;
    error.status = response.status;
    throw error;
  }

  return response.json() as Promise<T>;
}

export function serviceRequest<T>(path: string, init?: RequestInit) {
  return fetchJson<T>(path, init);
}

function parseDownloadFileName(contentDisposition: string | null) {
  const value = String(contentDisposition || "").trim();
  if (!value) {
    return "cra-report-download";
  }

  const utfMatch = value.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1]);
    } catch (_) {
      return utfMatch[1];
    }
  }

  const quotedMatch = value.match(/filename=\"([^\"]+)\"/i);
  if (quotedMatch?.[1]) {
    return quotedMatch[1];
  }

  const plainMatch = value.match(/filename=([^;]+)/i);
  if (plainMatch?.[1]) {
    return plainMatch[1].trim();
  }

  return "cra-report-download";
}

export async function serviceRequestFile(path: string, init?: RequestInit) {
  const response = await fetch(`${runtimeConfig.backendUrl}${path}`, {
    ...init,
    headers: init?.headers,
    credentials: "include",
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as Record<string, unknown>;
    const rawMessage = body.message;
    const message = Array.isArray(rawMessage)
      ? rawMessage.filter((item): item is string => typeof item === "string" && item.trim().length > 0).join("; ")
      : typeof rawMessage === "string" && rawMessage
        ? rawMessage
        : `${response.status} ${response.statusText}`;
    const error = new Error(message) as HttpError;
    error.status = response.status;
    throw error;
  }

  return {
    blob: await response.blob(),
    contentType: String(response.headers.get("content-type") || "").trim(),
    fileName: parseDownloadFileName(response.headers.get("content-disposition")),
  } satisfies ServiceFilePayload;
}

async function fetchSessionContext() {
  const payload = await fetchJson<SessionResponse>("/api/session/context");
  if (!payload.success || !payload.data) {
    throw new Error("Session context is missing.");
  }
  pushAuthTrace("fetch-session-context", describeSessionIdentity(payload.data));
  return payload.data;
}

function commitSessionContext(data: NonNullable<SessionResponse["data"]>) {
  pushAuthTrace("commit-session-context", describeSessionIdentity(data));
  updateSnapshot({
    detail: data.user.email
      ? `Signed in as ${data.user.email}`
      : "Signed in through THE ONE SSO",
    lang: data.ui.locale || snapshot.lang,
    session: data,
    status: "ready",
    theme: normalizeTheme(data.ui.theme || snapshot.theme)
  });
}

async function readSessionContext() {
  commitSessionContext(await fetchSessionContext());
}

async function exchangeTicket(ticket: string) {
  const payload = await fetchJson<TicketExchangeResponse>("/api/auth/exchange", {
    body: JSON.stringify({ ticket }),
    headers: {
      "Content-Type": "application/json"
    },
    method: "POST"
  });

  if (!payload.success) {
    throw new Error("Ticket exchange failed.");
  }
}

async function clearServiceSession() {
  pushAuthTrace("clear-service-session", "POST /api/auth/logout");
  try {
    await fetchJson<{ success: boolean }>("/api/auth/logout", {
      method: "POST",
    });
  } catch (_) {
    // best effort only
  }
}

async function resolveSessionAfterTicket(ticket: string) {
  if (!ticket || seenTickets.has(ticket)) {
    return;
  }

  pushAuthTrace("resolve-session-after-ticket", `ticket=${ticket.slice(0, 14)}...`);

  seenTickets.add(ticket);
  updateSnapshot({
    detail: "Establishing CRA service session...",
    status: "booting"
  });

  try {
    pushAuthTrace("exchange-ticket", "start");
    await exchangeTicket(ticket);
    pushAuthTrace("exchange-ticket", "success");
    await readSessionContext();
    return;
  } catch (error) {
    pushAuthTrace("exchange-ticket", `failed: ${normalizeErrorMessage(error)}`);
    // Never fall back to reading a potentially stale session cookie here —
    // that would render whatever previous user's session is cached (e.g. PSIRT
    // when the current user is PLM). Always clear and ask for a fresh ticket.
    await clearServiceSession();
    const httpError = toHttpError(error);
    if (httpError.status === 401 || httpError.status === 403) {
      updateSnapshot({
        detail: "CRA could not establish session. Please reopen CRA Reporting from the desktop shell.",
        session: null,
        status: "awaiting_ticket",
      });
    } else {
      updateSnapshot({
        detail: normalizeErrorMessage(error),
        session: null,
        status: "error",
      });
    }
    // Ask the shell for a fresh ticket so the user doesn't have to manually
    // re-open CRA after a transient exchange failure.
    if (latestShellAuth) {
      requestShellAuthRefresh("exchange-failed");
    }
  }
}

function ensureMessageBridge() {
  if (messageBridgeBound) {
    return;
  }

  messageBridgeBound = true;

  window.addEventListener("message", (event) => {
    if (!isAllowedOrigin(event.origin)) {
      pushAuthTrace("message-rejected-origin", event.origin || "<empty-origin>");
      return;
    }

    const data = event.data || {};
    if (data.type === "theone:service" && data.action === "auth") {
      latestShellAuth = readShellAuthContext(data.payload);
      markShellAuthArrived();
      pushAuthTrace(
        "shell-auth-message",
        `${describeShellIdentity(latestShellAuth)} | hasTicket=${typeof data.payload?.ticket === "string" && data.payload.ticket.trim().length > 0}`,
      );
      if (isShellAuthMismatch(latestShellAuth, snapshot.session)) {
        pushAuthTrace(
          "shell-mismatch",
          `${describeShellIdentity(latestShellAuth)} <> ${describeSessionIdentity(snapshot.session)}`,
        );
        void clearServiceSession();
        updateSnapshot({
          detail: latestShellAuth?.email
            ? `Switching CRA service session to ${latestShellAuth.email}...`
            : "Switching CRA service session to the current THE ONE login...",
          session: null,
          status: "booting",
        });
      }
      const ticket = typeof data.payload?.ticket === "string" ? data.payload.ticket.trim() : "";
      if (!ticket) {
        if (latestShellAuth) {
          updateSnapshot({
            detail: "Waiting for a fresh CRA bootstrap ticket from THE ONE OS...",
            session: null,
            status: "awaiting_ticket",
          });
          requestShellAuthRefresh("missing-ticket");
        }
        return;
      }
      // If this ticket was already consumed but we just cleared a mismatched
      // session, ask the shell for a brand-new ticket instead of silently
      // dropping the stale one.
      if (seenTickets.has(ticket) && !snapshot.session) {
        requestShellAuthRefresh("stale-ticket-after-mismatch");
        return;
      }
      void resolveSessionAfterTicket(ticket);
      return;
    }

    if (data.type === "theone:theme") {
      updateSnapshot({ theme: normalizeTheme(data.theme) });
      return;
    }

    if (data.type === "theone:lang") {
      updateSnapshot({ lang: typeof data.lang === "string" && data.lang ? data.lang : snapshot.lang });
    }
  });
}

export function getPlatformSnapshot() {
  return {
    ...snapshot
  };
}

export function getAuthTraceEntries() {
  return authTraceEntries.slice();
}

export function getWorkspaceDataMode() {
  return runtimeConfig.workspaceDataMode;
}

export function getServiceVersion() {
  return runtimeConfig.serviceVersion;
}

export function bootstrapServiceSession(onChange?: () => void) {
  if (onChange) {
    changeListener = onChange;
  }

  ensureMessageBridge();
  bindShellAuthRefresh();
  applyTheme(snapshot.theme);
  applyLang(snapshot.lang);
  requestShellAuthRefresh("bootstrap");

  if (bootstrapPromise) {
    return bootstrapPromise;
  }

  bootstrapPromise = (async () => {
    pushAuthTrace("bootstrap", "start");
    updateSnapshot({
      detail: "Checking THE ONE service session...",
      status: "booting"
    });

    try {
      // Fetch the cached session data WITHOUT committing it to "ready" yet.
      // We must verify identity against the shell auth first so the user never
      // briefly sees a stale session from a previous login.
      const sessionData = await fetchSessionContext();

      // Wait for the shell to deliver auth context (up to 2 s).
      // The shell always pushes auth via postMessage on window open.
      if (!latestShellAuth) {
        pushAuthTrace("bootstrap", "waiting-shell-auth-up-to-2s");
        await Promise.race([
          getShellAuthArrivedPromise(),
          new Promise<void>((resolve) => setTimeout(resolve, 2000)),
        ]);
      }

      // If shell auth still has not arrived but we have a valid cached
      // session from cookie, proceed with it.  The shell will deliver auth
      // later and if identity mismatches the message bridge handler will
      // clear the session at that point.
      if (!latestShellAuth) {
        pushAuthTrace("bootstrap", "shell-auth-timeout-no-message");
        if (sessionData) {
          pushAuthTrace("bootstrap", "proceeding-with-cookie-session");
        } else {
          updateSnapshot({
            detail: "Waiting for secure shell identity confirmation...",
            session: null,
            status: "awaiting_ticket",
          });
          requestShellAuthRefresh("shell-auth-timeout");
          return;
        }
      }

      // If the shell user doesn't match the cached session, discard the stale
      // cookie and wait for the shell to send a fresh ticket exchange instead.
      if (latestShellAuth && isShellAuthMismatch(latestShellAuth, sessionData)) {
        pushAuthTrace(
          "bootstrap-mismatch",
          `${describeShellIdentity(latestShellAuth)} <> ${describeSessionIdentity(sessionData)}`,
        );
        await clearServiceSession();
        updateSnapshot({
          detail: latestShellAuth.email
            ? `Switching CRA service session to ${latestShellAuth.email}...`
            : "Switching CRA service session to the current THE ONE login...",
          session: null,
          status: "booting",
        });
        requestShellAuthRefresh("identity-mismatch");
        return;
      }

      // Identity confirmed – now render the workspace.
      pushAuthTrace("bootstrap", "identity-confirmed");
      commitSessionContext(sessionData);
      return;
    } catch (error) {
      pushAuthTrace("bootstrap", `failed: ${normalizeErrorMessage(error)}`);
      const httpError = toHttpError(error);
      if (httpError.status === 401 || httpError.status === 403) {
        updateSnapshot({
          detail: "Launch CRA Reporting from THE ONE OS after SSO login to open the secured workspace.",
          status: "awaiting_ticket"
        });
        return;
      }

      updateSnapshot({
        detail: normalizeErrorMessage(error),
        status: "error"
      });
    }
  })().finally(() => {
    bootstrapPromise = null;
  });

  return bootstrapPromise;
}
