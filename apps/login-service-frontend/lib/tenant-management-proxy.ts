const RETRYABLE_NETWORK_CODES = new Set([
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
]);

export class TenantManagementUnavailableError extends Error {
  readonly attempts: string[];

  constructor(message: string, attempts: string[], cause?: unknown) {
    super(message);
    this.name = "TenantManagementUnavailableError";
    this.attempts = attempts;
    if (cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = cause;
    }
  }
}

function safeOrigin(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    return url.origin;
  } catch {
    return null;
  }
}

function hostAlternates(origin: string): string[] {
  try {
    const url = new URL(origin);
    const originals = [url.origin];

    if (url.hostname === "localhost") {
      url.hostname = "127.0.0.1";
      originals.push(url.origin);
    } else if (url.hostname === "127.0.0.1") {
      url.hostname = "localhost";
      originals.push(url.origin);
    }

    return originals;
  } catch {
    return [origin];
  }
}

function tenantManagementOrigins(): string[] {
  const envOrigins = [
    process.env.TENANT_MGMT_BACKEND_URL,
    process.env.TENANT_MGMT_BACKEND_INTERNAL_URL,
    process.env.INTERNAL_TENANT_MGMT_BACKEND_URL,
    process.env.TENANT_MGMT_BASE_URL,
    process.env.TENANT_MGMT_BACKEND_PUBLIC_URL,
    process.env.NEXT_PUBLIC_TENANT_MGMT_BACKEND_URL,
  ]
    .filter((value): value is string => Boolean(value && value.trim()))
    .map((value) => value.trim())
    .map(safeOrigin)
    .filter((value): value is string => Boolean(value));

  const configuredPort = process.env.TENANT_MGMT_BACKEND_PORT?.trim() || "";
  const fallbackOrigins = configuredPort
    ? [
        `http://tenant-management-backend:${configuredPort}`,
        `http://host.docker.internal:${configuredPort}`,
        `http://localhost:${configuredPort}`,
        `http://127.0.0.1:${configuredPort}`,
      ]
    : [];

  const allOrigins = [...envOrigins, ...fallbackOrigins].flatMap(hostAlternates);
  return [...new Set(allOrigins)];
}

function errorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") {
    return null;
  }

  const err = error as { code?: unknown; cause?: unknown };
  if (typeof err.code === "string") {
    return err.code;
  }

  if (!err.cause || typeof err.cause !== "object") {
    return null;
  }

  const cause = err.cause as { code?: unknown; errors?: unknown };
  if (typeof cause.code === "string") {
    return cause.code;
  }

  if (Array.isArray(cause.errors)) {
    for (const nested of cause.errors) {
      if (nested && typeof nested === "object" && typeof (nested as { code?: unknown }).code === "string") {
        return (nested as { code: string }).code;
      }
    }
  }

  return null;
}

function errorName(error: unknown): string | null {
  if (!error || typeof error !== "object") {
    return null;
  }

  const err = error as { name?: unknown; cause?: unknown };
  if (typeof err.name === "string") {
    return err.name;
  }

  if (!err.cause || typeof err.cause !== "object") {
    return null;
  }

  const cause = err.cause as { name?: unknown; errors?: unknown };
  if (typeof cause.name === "string") {
    return cause.name;
  }

  if (Array.isArray(cause.errors)) {
    for (const nested of cause.errors) {
      if (nested && typeof nested === "object" && typeof (nested as { name?: unknown }).name === "string") {
        return (nested as { name: string }).name;
      }
    }
  }

  return null;
}

function isRetryableNetworkError(error: unknown): boolean {
  const code = errorCode(error);
  if (code && RETRYABLE_NETWORK_CODES.has(code)) {
    return true;
  }

  const name = errorName(error);
  if (name === "TimeoutError") {
    return true;
  }

  if (error instanceof TypeError) {
    const message = String(error.message || "").toLowerCase();
    return message.includes("fetch failed") || message.includes("network");
  }

  if (error instanceof Error) {
    const message = String(error.message || "").toLowerCase();
    if (message.includes("aborted due to timeout") || message.includes("timed out")) {
      return true;
    }
  }

  return false;
}

export async function fetchTenantManagement(pathname: string, init?: RequestInit): Promise<Response> {
  const origins = tenantManagementOrigins();
  const attemptedUrls: string[] = [];
  let lastError: unknown = null;

  for (const origin of origins) {
    const targetUrl = new URL(pathname, `${origin}/`).toString();
    attemptedUrls.push(targetUrl);

    try {
      return await fetch(targetUrl, {
        ...init,
        signal: init?.signal ?? AbortSignal.timeout(8000),
      });
    } catch (error) {
      lastError = error;
      if (isRetryableNetworkError(error)) {
        continue;
      }
      throw error;
    }
  }

  throw new TenantManagementUnavailableError(
    "Tenant management service unavailable. Start tenant-management-service and verify TENANT_MGMT_BACKEND_URL or TENANT_MGMT_BACKEND_PORT.",
    attemptedUrls,
    lastError,
  );
}

export async function parseProxyJson(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: "Invalid JSON response from tenant management service" };
  }
}

export function buildTenantManagementHeaders(
  req: Request,
  options?: { includeContentType?: boolean },
): Record<string, string> {
  const headers: Record<string, string> = {};
  const authHeader = req.headers.get("authorization");
  const companyCode = req.headers.get("x-company-code");

  if (options?.includeContentType !== false) {
    headers["Content-Type"] = "application/json";
  }
  if (authHeader) {
    headers.Authorization = authHeader;
  }
  if (companyCode) {
    headers["x-company-code"] = companyCode;
  }

  return headers;
}
