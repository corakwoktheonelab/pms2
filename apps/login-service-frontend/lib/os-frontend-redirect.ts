export type OsFrontendRedirectInput = {
  token?: string | null;
  ticket?: string | null;
  ticketServiceKey?: string | null;
  email?: string | null;
  companyCode?: string | null;
  loginFrontendPort?: string | null;
};

function getPort(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.port || (parsed.protocol === "https:" ? "443" : "80");
  } catch {
    return null;
  }
}

function getOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function resolveOsFrontendBaseUrl(): string {
  const port = process.env.NEXT_PUBLIC_OS_FRONTEND_PORT?.trim() || "4000";
  const fallbackUrl = `${window.location.protocol}//${window.location.hostname}:${port}`;

  const explicitUrl = process.env.NEXT_PUBLIC_OS_FRONTEND_URL?.trim();
  if (!explicitUrl) {
    return fallbackUrl;
  }

  const normalizedExplicitUrl = explicitUrl.replace(/\/+$/, "");
  const explicitOrigin = getOrigin(normalizedExplicitUrl);
  if (!explicitOrigin) {
    return fallbackUrl;
  }

  const backendPublicUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
  const backendOrigin = backendPublicUrl ? getOrigin(backendPublicUrl) : null;

  // Guard against env mistakes that point OS redirect to backend service.
  if (backendOrigin && explicitOrigin === backendOrigin) {
    console.warn(
      "[os-frontend-redirect] NEXT_PUBLIC_OS_FRONTEND_URL matches backend origin; using port-based fallback."
    );
    return fallbackUrl;
  }

  return normalizedExplicitUrl;
}

export function buildOsFrontendRedirectUrl(input: OsFrontendRedirectInput): string | null {
  if (!input.token) return null;
  const target = new URL(resolveOsFrontendBaseUrl());
  target.searchParams.set("token", input.token);

  if (input.ticket) {
    target.searchParams.set("ticket", input.ticket);
  }
  if (input.ticketServiceKey) {
    target.searchParams.set("ticketServiceKey", input.ticketServiceKey);
  }

  if (input.email) {
    target.searchParams.set("email", input.email);
  }
  if (input.companyCode) {
    target.searchParams.set("companyCode", input.companyCode);
  }

  const currentPort = window.location.port || "";
  const loginFrontendPort = (input.loginFrontendPort || currentPort || "").trim();
  if (loginFrontendPort) {
    target.searchParams.set("loginFrontendPort", loginFrontendPort);
  }

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
  const loginBackendPort = backendUrl ? getPort(backendUrl) : null;
  if (loginBackendPort) {
    target.searchParams.set("loginBackendPort", loginBackendPort);
  }

  return target.toString();
}

export function redirectToOsFrontend(input: OsFrontendRedirectInput): boolean {
  if (!input.token) return false;

  const target = new URL(`${window.location.origin}/auth/os-redirect`);
  target.searchParams.set("token", input.token);

  if (input.ticket) {
    target.searchParams.set("ticket", input.ticket);
  }
  if (input.ticketServiceKey) {
    target.searchParams.set("ticketServiceKey", input.ticketServiceKey);
  }

  if (input.email) {
    target.searchParams.set("email", input.email);
  }
  if (input.companyCode) {
    target.searchParams.set("companyCode", input.companyCode);
  }

  // Replace the login page in browser history so a successful sign-in
  // does not bounce the user back to /auth/login on back navigation.
  window.location.replace(target.toString());
  return true;
}
