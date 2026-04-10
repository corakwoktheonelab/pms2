export type BootstrapStatus = "booting" | "awaiting_ticket" | "login" | "ready" | "error";
export type PlatformTheme = "light" | "dark";

const SERVICE_KEY = "cra-reporting";
const SHELL_AUTH_REQUEST_TIMEOUT_MS = 4000;

type RuntimeConfig = {
  backendUrl: string;
  loginUrl: string;
  osFrontendOrigin: string;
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
};

export type PlatformSnapshot = {
  detail: string;
  lang: string;
  loginUrl: string;
  session: ServiceSessionContext | null;
  status: BootstrapStatus;
  theme: PlatformTheme;
};

declare global {
  interface Window {
    __CRA_REPORTING_CONFIG__?: Partial<RuntimeConfig>;
  }
}

const runtimeConfig = getRuntimeConfig();
const seenTickets = new Set<string>();
const allowedOrigins = getAllowedOrigins();

let bootstrapPromise: Promise<void> | null = null;
let changeListener: (() => void) | null = null;
let messageBridgeBound = false;
let shellAuthFallbackTimer: number | null = null;

let snapshot: PlatformSnapshot = {
  detail: "Checking THE ONE service session...",
  lang: document.documentElement.lang || "zh-Hant",
  loginUrl: runtimeConfig.loginUrl,
  session: null,
  status: "booting",
  theme: "light"
};

function getRuntimeConfig(): RuntimeConfig {
  const fallbackHost = window.location.host || "localhost:41005";
  const fallbackProtocol = window.location.protocol || "http:";
  const config = window.__CRA_REPORTING_CONFIG__ || {};

  return {
    backendUrl: String(config.backendUrl || `${fallbackProtocol}//${fallbackHost}`).replace(/\/$/, ""),
    loginUrl: String(config.loginUrl || `${fallbackProtocol}//${fallbackHost}:4999/auth/login`),
    osFrontendOrigin: String(config.osFrontendOrigin || `${fallbackProtocol}//${fallbackHost}:4000`).replace(/\/$/, "")
  };
}

function getAllowedOrigins() {
  const origins = new Set<string>();

  if (runtimeConfig.osFrontendOrigin) {
    origins.add(runtimeConfig.osFrontendOrigin);
  }

  try {
    if (document.referrer) {
      origins.add(new URL(document.referrer).origin);
    }
  } catch (_) {}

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

function isEmbeddedInShell() {
  try {
    return window.parent !== window;
  } catch (_) {
    return false;
  }
}

function clearShellAuthFallbackTimer() {
  if (shellAuthFallbackTimer !== null) {
    window.clearTimeout(shellAuthFallbackTimer);
    shellAuthFallbackTimer = null;
  }
}

function requestShellAuth() {
  if (!isEmbeddedInShell()) {
    return false;
  }

  try {
    window.parent.postMessage(
      {
        type: "theone:shell",
        action: "auth:request",
        payload: {
          authMode: "sso-session-ticket",
          serviceKey: SERVICE_KEY
        }
      },
      "*"
    );
    return true;
  } catch (_) {
    return false;
  }
}

function scheduleShellAuthFallback() {
  clearShellAuthFallbackTimer();
  shellAuthFallbackTimer = window.setTimeout(() => {
    if (snapshot.status === "ready") {
      return;
    }

    if (isEmbeddedInShell()) {
      updateSnapshot({
        detail: "THE ONE SSO ticket timed out. Retry session check to request a fresh CRA service ticket.",
        status: "error"
      });
      return;
    }

    updateSnapshot({
      detail: "Please sign in to access CRA Reporting.",
      status: "login"
    });
  }, SHELL_AUTH_REQUEST_TIMEOUT_MS);
}

async function fetchJson<T>(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers || {});
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  let response: Response;
  try {
    response = await fetch(`${runtimeConfig.backendUrl}${path}`, {
      ...init,
      headers,
      credentials: "include",
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as Record<string, unknown>;
    const message = typeof body.message === "string" && body.message
      ? body.message
      : `${response.status} ${response.statusText}`;
    const error = new Error(message) as HttpError;
    error.status = response.status;
    throw error;
  }

  return response.json() as Promise<T>;
}

async function readSessionContext() {
  const payload = await fetchJson<SessionResponse>("/api/session/context");
  if (!payload.success || !payload.data) {
    throw new Error("Session context is missing.");
  }

  updateSnapshot({
    detail: payload.data.user.email
      ? `Signed in as ${payload.data.user.email}`
      : "Signed in through THE ONE SSO",
    lang: payload.data.ui.locale || snapshot.lang,
    session: payload.data,
    status: "ready",
    theme: normalizeTheme(payload.data.ui.theme || snapshot.theme)
  });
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

async function resolveSessionAfterTicket(ticket: string) {
  if (!ticket || seenTickets.has(ticket)) {
    return;
  }

  clearShellAuthFallbackTimer();
  seenTickets.add(ticket);
  updateSnapshot({
    detail: "Establishing CRA service session...",
    status: "booting"
  });

  try {
    await exchangeTicket(ticket);
    await readSessionContext();
    return;
  } catch (error) {
    try {
      await readSessionContext();
      return;
    } catch (_) {
      updateSnapshot({
        detail: normalizeErrorMessage(error),
        status: "error"
      });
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
      return;
    }

    const data = event.data || {};
    if (data.type === "theone:service" && data.action === "auth") {
      const ticket = typeof data.payload?.ticket === "string" ? data.payload.ticket.trim() : "";
      if (!ticket) {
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

export async function localLogin(email: string, password: string) {
  updateSnapshot({ detail: "Signing in...", status: "booting" });
  try {
    await fetchJson<{ success: boolean }>("/api/auth/login", {
      body: JSON.stringify({ email, password }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    await readSessionContext();
  } catch (error) {
    updateSnapshot({
      detail: normalizeErrorMessage(error),
      status: "login"
    });
    throw error;
  }
}

export async function localLogout() {
  try {
    await fetchJson<{ success: boolean }>("/api/auth/logout", { method: "POST" });
  } catch (_) {}

  updateSnapshot({
    detail: "Please sign in to access CRA Reporting.",
    session: null,
    status: "login"
  });
}

export async function fetchApiJson<T>(path: string, init?: RequestInit): Promise<T> {
  return fetchJson<T>(path, init);
}

export function bootstrapServiceSession(onChange?: () => void) {
  if (onChange) {
    changeListener = onChange;
  }

  ensureMessageBridge();
  applyTheme(snapshot.theme);
  applyLang(snapshot.lang);

  if (bootstrapPromise) {
    return bootstrapPromise;
  }

  bootstrapPromise = (async () => {
    updateSnapshot({
      detail: "Checking THE ONE service session...",
      status: "booting"
    });

    try {
      await readSessionContext();
      return;
    } catch (error) {
      if (requestShellAuth()) {
        updateSnapshot({
          detail: "Waiting for THE ONE to issue a CRA service ticket...",
          status: "awaiting_ticket"
        });
        scheduleShellAuthFallback();
        return;
      }

      updateSnapshot({
        detail: "Please sign in to access CRA Reporting.",
        status: "login"
      });
    }
  })().finally(() => {
    bootstrapPromise = null;
  });

  return bootstrapPromise;
}
