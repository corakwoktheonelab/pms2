export type OsFrontendRedirectInput = {
  token?: string | null;
  email?: string | null;
  companyCode?: string | null;
};

function resolveOsFrontendBaseUrl(): string {
  const explicitUrl = process.env.NEXT_PUBLIC_OS_FRONTEND_URL?.trim();
  if (explicitUrl) {
    return explicitUrl.replace(/\/+$/, "");
  }

  const port = process.env.NEXT_PUBLIC_OS_FRONTEND_PORT?.trim() || "40000";
  return `${window.location.protocol}//${window.location.hostname}:${port}`;
}

export function redirectToOsFrontend(input: OsFrontendRedirectInput): boolean {
  if (!input.token) return false;

  const target = new URL(resolveOsFrontendBaseUrl());
  target.searchParams.set("token", input.token);

  if (input.email) {
    target.searchParams.set("email", input.email);
  }
  if (input.companyCode) {
    target.searchParams.set("companyCode", input.companyCode);
  }

  window.location.assign(target.toString());
  return true;
}
