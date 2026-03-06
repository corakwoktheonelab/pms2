"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

type TenantRecord = {
  id: string;
  companyCode: string | null;
  companyLegalNameEn: string | null;
  companyLocalName: string | null;
  primaryDomainName: string | null;
  contactPersonName: string | null;
  contactPosition: string | null;
  contactEmail: string | null;
  registrationPlan: string | null;
  subscriptionPeriod: string | null;
  numberOfAuthorizedAccounts: number | null;
  coreServices?: Record<string, boolean> | null;
  additionalServices?: Record<string, boolean> | null;
  databaseHostingType: string | null;
  dbName: string | null;
  status: string;
  provisionedAt: string | null;
  createdAt: string | null;
};

type TenantLicense = {
  tenantId: string | null;
  companyCode: string | null;
  modules: any;
};

const MODULE_LABELS: Record<string, string> = {
  projectManagementSystem: "Project Management",
  basicWorkflowManagementSystem: "Basic Workflow",
  documentManagementSystem: "Document Management",
  equipmentManagementSystem: "Equipment Management",
  sampleManagementSystem: "Sample Management",
  testSuiteManagementSystem: "Test Suite",
  customizeWorkflowManagementSystem: "Custom Workflow",
};

const DEFAULT_SUBSCRIBED_MODULES = ["Project Management", "Basic Workflow", "Document Management"];

const humanizeModuleKey = (value: string): string =>
  value
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());

const collectEnabledModules = (input: any): string[] => {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.map((item) => humanizeModuleKey(String(item ?? ""))).filter((value) => value.length > 0);
  }
  if (typeof input !== "object") return [];

  const enabled = new Set<string>();
  const collectFromObject = (obj: Record<string, any>) => {
    Object.entries(obj).forEach(([key, value]) => {
      if (value === true || value === "true") {
        enabled.add(MODULE_LABELS[key] ?? humanizeModuleKey(key));
      }
    });
  };

  collectFromObject(input as Record<string, any>);
  Object.values(input).forEach((value) => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      collectFromObject(value as Record<string, any>);
    }
  });

  return Array.from(enabled).sort((a, b) => a.localeCompare(b));
};

function toEnabledModuleNames(
  coreServices?: Record<string, boolean> | null,
  additionalServices?: Record<string, boolean> | null,
): string[] {
  const asModuleMap = (value: unknown): Record<string, unknown> => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return value as Record<string, unknown>;
  };

  const coreMap = asModuleMap(coreServices);
  const additionalMap = asModuleMap(additionalServices);

  const merged: Record<string, unknown> = {
    ...asModuleMap(coreMap.core),
    ...asModuleMap(coreMap.additional),
    ...coreMap,
    ...additionalMap,
  };

  return Object.entries(merged)
    .filter(([, enabled]) => enabled === true || enabled === "true")
    .map(([key]) => MODULE_LABELS[key] ?? key)
    .sort((a, b) => a.localeCompare(b));
}

export default function TenantRegistryPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();
  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [licenseModulesByTenantId, setLicenseModulesByTenantId] = useState<Record<string, string[]>>({});
  const [licenseModulesByCompanyCode, setLicenseModulesByCompanyCode] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "provisioning" | "inactive" | "suspended">(
    "all",
  );

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  const loadTenants = async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ limit: "200" });
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (user.role === "tenant_admin" && user.companyCode) {
        params.set("companyCode", user.companyCode);
      }
      const res = await fetch(`/api/services/tenant-registry/tenants?${params.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to load tenants (${res.status})`);
      }
      const rows: TenantRecord[] = Array.isArray(data.tenants) ? data.tenants : [];
      setTenants(rows);

      // Fallback source: for legacy tenant_registry rows, modules may only exist in tenant_license.modules.
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const licenseRes = await fetch("/api/services/tenant-licenses?limit=300", {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const licenseData = await licenseRes.json().catch(() => ({}));
      const licenses: TenantLicense[] = Array.isArray(licenseData?.licenses) ? licenseData.licenses : [];

      const byTenantId: Record<string, string[]> = {};
      const byCompanyCode: Record<string, string[]> = {};

      for (const license of licenses) {
        const modules = collectEnabledModules(license?.modules);
        if (modules.length === 0) continue;

        const tenantId = String(license?.tenantId ?? "").trim();
        if (tenantId && !byTenantId[tenantId]) {
          byTenantId[tenantId] = modules;
        }

        const companyCode = String(license?.companyCode ?? "").trim().toUpperCase();
        if (companyCode && !byCompanyCode[companyCode]) {
          byCompanyCode[companyCode] = modules;
        }
      }

      setLicenseModulesByTenantId(byTenantId);
      setLicenseModulesByCompanyCode(byCompanyCode);
    } catch (e: any) {
      setError(e?.message || "Failed to load tenants");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      loadTenants();
    }
  }, [isLoading, isAuthenticated, user?.id, user?.role, user?.companyCode, statusFilter]);

  if (isLoading || loading) {
    return <main className="min-h-screen bg-background p-6">Loading tenant registry...</main>;
  }

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <h1 className="text-2xl font-bold">Tenant Registry</h1>
        <p className="text-sm text-muted-foreground">
          Created tenant records from <code>tenant_registry</code>.
        </p>

        <div className="flex items-center gap-2">
          <label className="text-sm">Status Filter</label>
          <select
            className="rounded border px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | "active" | "provisioning" | "inactive" | "suspended")
            }
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="provisioning">Provisioning</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
          <button className="rounded border px-3 py-2 text-sm" onClick={loadTenants}>
            Refresh
          </button>
        </div>

        {error && <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="overflow-x-auto rounded border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-2 text-left">Tenant ID</th>
                <th className="p-2 text-left">Company</th>
                <th className="p-2 text-left">Contact</th>
                <th className="p-2 text-left">Plan</th>
                <th className="p-2 text-left">Subscribed Modules</th>
                <th className="p-2 text-left">Accounts</th>
                <th className="p-2 text-left">Database</th>
                <th className="p-2 text-left">Status</th>
                <th className="p-2 text-left">Created</th>
              </tr>
            </thead>
            <tbody>
              {tenants.length === 0 && (
                <tr>
                  <td className="p-3 text-muted-foreground" colSpan={9}>
                    No tenant records found.
                  </td>
                </tr>
              )}
              {tenants.map((tenant) => (
                <tr key={tenant.id} className="border-t">
                  <td className="p-2 font-mono text-xs">{tenant.id}</td>
                  <td className="p-2">
                    <div>{tenant.companyLegalNameEn ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">
                      {tenant.companyCode ?? "-"}
                      {tenant.companyLocalName ? ` • ${tenant.companyLocalName}` : ""}
                    </div>
                    <div className="text-xs text-muted-foreground">{tenant.primaryDomainName ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    <div>{tenant.contactPersonName ?? "-"}</div>
                    {tenant.contactPosition && (
                      <div className="text-xs text-muted-foreground">{tenant.contactPosition}</div>
                    )}
                    <div className="text-xs text-muted-foreground">{tenant.contactEmail ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    <div>{tenant.registrationPlan ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">{tenant.subscriptionPeriod ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    {(() => {
                      const modules = toEnabledModuleNames(tenant.coreServices, tenant.additionalServices);
                      const fallbackByTenantId =
                        tenant.id && licenseModulesByTenantId[tenant.id] ? licenseModulesByTenantId[tenant.id] : [];
                      const fallbackByCompanyCode =
                        tenant.companyCode && licenseModulesByCompanyCode[String(tenant.companyCode).toUpperCase()]
                          ? licenseModulesByCompanyCode[String(tenant.companyCode).toUpperCase()]
                          : [];
                      const resolvedModules =
                        modules.length > 0 ? modules : fallbackByTenantId.length > 0 ? fallbackByTenantId : fallbackByCompanyCode;
                      const displayModules = resolvedModules.length > 0 ? resolvedModules : DEFAULT_SUBSCRIBED_MODULES;
                      return (
                        <div className="flex flex-wrap gap-1">
                          {displayModules.map((moduleName) => (
                            <span
                              key={`${tenant.id}_${moduleName}`}
                              className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                            >
                              {moduleName}
                            </span>
                          ))}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="p-2">{tenant.numberOfAuthorizedAccounts ?? "-"}</td>
                  <td className="p-2">
                    <div>{tenant.databaseHostingType ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">{tenant.dbName ?? "-"}</div>
                  </td>
                  <td className="p-2">{tenant.status ?? "-"}</td>
                  <td className="p-2">
                    {tenant.provisionedAt
                      ? new Date(tenant.provisionedAt).toLocaleString()
                      : tenant.createdAt
                        ? new Date(tenant.createdAt).toLocaleString()
                        : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
