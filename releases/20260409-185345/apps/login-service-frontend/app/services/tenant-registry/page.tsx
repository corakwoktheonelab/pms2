"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

type TenantRecord = {
  id: string;
  companyCode: string | null;
  companyLegalNameEn: string | null;
  companyLocalName: string | null;
  primaryDomainName: string | null;
  contactPersonName: string | null;
  contactPosition: string | null;
  telephoneNumber: string | null;
  officePhone: string | null;
  officeExt: string | null;
  mobilePhone: string | null;
  contactEmail: string | null;
  website: string | null;
  registrationPlan: string | null;
  subscriptionPeriod: string | null;
  numberOfAuthorizedAccounts: number | null;
  coreServices?: Record<string, boolean> | null;
  additionalServices?: Record<string, boolean> | null;
  databaseHostingType: string | null;
  preferredLanguage: string | null;
  dbName: string | null;
  status: string;
  provisionedAt: string | null;
  createdAt: string | null;
};

type EditTenantForm = {
  companyLegalNameEn: string;
  companyLocalName: string;
  primaryDomainName: string;
  contactPersonName: string;
  contactPosition: string;
  telephoneNumber: string;
  officeExt: string;
  mobilePhone: string;
  contactEmail: string;
  website: string;
  registrationPlan: string;
  subscriptionPeriod: string;
  numberOfAuthorizedAccounts: string;
  preferredLanguage: string;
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
  const [editingTenant, setEditingTenant] = useState<TenantRecord | null>(null);
  const [editForm, setEditForm] = useState<EditTenantForm>({
    companyLegalNameEn: "",
    companyLocalName: "",
    primaryDomainName: "",
    contactPersonName: "",
    contactPosition: "",
    telephoneNumber: "",
    officeExt: "",
    mobilePhone: "",
    contactEmail: "",
    website: "",
    registrationPlan: "starter",
    subscriptionPeriod: "12 months",
    numberOfAuthorizedAccounts: "10",
    preferredLanguage: "en",
  });
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);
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

  const canEditRegistry = user?.role === "central_admin";

  const openEditTenant = (tenant: TenantRecord) => {
    setEditingTenant(tenant);
    setEditError("");
    setEditForm({
      companyLegalNameEn: tenant.companyLegalNameEn ?? "",
      companyLocalName: tenant.companyLocalName ?? "",
      primaryDomainName: tenant.primaryDomainName ?? "",
      contactPersonName: tenant.contactPersonName ?? "",
      contactPosition: tenant.contactPosition ?? "",
      telephoneNumber: tenant.telephoneNumber ?? tenant.officePhone ?? "",
      officeExt: tenant.officeExt ?? "",
      mobilePhone: tenant.mobilePhone ?? "",
      contactEmail: tenant.contactEmail ?? "",
      website: tenant.website ?? "",
      registrationPlan: tenant.registrationPlan ?? "starter",
      subscriptionPeriod: tenant.subscriptionPeriod ?? "12 months",
      numberOfAuthorizedAccounts: String(tenant.numberOfAuthorizedAccounts ?? 10),
      preferredLanguage: tenant.preferredLanguage ?? "en",
    });
  };

  const closeEditTenant = () => {
    setEditingTenant(null);
    setEditError("");
    setSaving(false);
  };

  const handleEditChange = (field: keyof EditTenantForm, value: string) => {
    setEditForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const submitTenantEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingTenant) return;

    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
    if (!token) {
      setEditError("Missing auth token. Please sign in again.");
      return;
    }

    setSaving(true);
    setEditError("");

    try {
      const parsedAccounts = Number.parseInt(editForm.numberOfAuthorizedAccounts, 10);
      const response = await fetch(`/api/services/tenant-registry/tenants/${editingTenant.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          companyLegalNameEn: editForm.companyLegalNameEn,
          companyLocalName: editForm.companyLocalName,
          primaryDomainName: editForm.primaryDomainName,
          contactPersonName: editForm.contactPersonName,
          contactPosition: editForm.contactPosition,
          telephoneNumber: editForm.telephoneNumber,
          officePhone: editForm.telephoneNumber || undefined,
          officeExt: editForm.officeExt,
          mobilePhone: editForm.mobilePhone,
          contactEmail: editForm.contactEmail,
          website: editForm.website,
          registrationPlan: editForm.registrationPlan,
          subscriptionPeriod: editForm.subscriptionPeriod,
          numberOfAuthorizedAccounts: Number.isFinite(parsedAccounts) ? parsedAccounts : 10,
          preferredLanguage: editForm.preferredLanguage,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.success || !data?.tenant) {
        throw new Error(data?.message || `Failed to update tenant registry (${response.status})`);
      }

      setTenants((current) =>
        current.map((tenant) => (tenant.id === data.tenant.id ? (data.tenant as TenantRecord) : tenant)),
      );
      closeEditTenant();
    } catch (e: any) {
      setEditError(e?.message || "Failed to update tenant registry");
    } finally {
      setSaving(false);
    }
  };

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
                {canEditRegistry && <th className="p-2 text-left">Action</th>}
              </tr>
            </thead>
            <tbody>
              {tenants.length === 0 && (
                <tr>
                  <td className="p-3 text-muted-foreground" colSpan={canEditRegistry ? 10 : 9}>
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
                    {(tenant.telephoneNumber || tenant.officePhone) && (
                      <div className="text-xs text-muted-foreground">
                        Telephone: {tenant.telephoneNumber ?? tenant.officePhone}
                        {tenant.officeExt ? ` ext. ${tenant.officeExt}` : ""}
                      </div>
                    )}
                    {tenant.mobilePhone && (
                      <div className="text-xs text-muted-foreground">Mobile: {tenant.mobilePhone}</div>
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
                  {canEditRegistry && (
                    <td className="p-2">
                      <button
                        className="rounded border px-3 py-1 text-xs font-medium hover:bg-slate-50"
                        onClick={() => openEditTenant(tenant)}
                        type="button"
                      >
                        Edit
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-3xl rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">Edit Tenant Registry</h2>
                <p className="text-sm text-muted-foreground">
                  Update the registry row and the pending onboarding payload for{" "}
                  <span className="font-medium">{editingTenant.companyCode ?? editingTenant.id}</span>.
                </p>
              </div>
              <button className="rounded border px-3 py-2 text-sm" onClick={closeEditTenant} type="button">
                Close
              </button>
            </div>

            <form className="space-y-4" onSubmit={submitTenantEdit}>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span>Company Name (EN)</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.companyLegalNameEn}
                    onChange={(event) => handleEditChange("companyLegalNameEn", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Company Name (Local)</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.companyLocalName}
                    onChange={(event) => handleEditChange("companyLocalName", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Primary Domain</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.primaryDomainName}
                    onChange={(event) => handleEditChange("primaryDomainName", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Website</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.website}
                    onChange={(event) => handleEditChange("website", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Contact Person</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.contactPersonName}
                    onChange={(event) => handleEditChange("contactPersonName", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Contact Position</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.contactPosition}
                    onChange={(event) => handleEditChange("contactPosition", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Telephone Number</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.telephoneNumber}
                    onChange={(event) => handleEditChange("telephoneNumber", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Office Extension</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.officeExt}
                    onChange={(event) => handleEditChange("officeExt", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Mobile Phone</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.mobilePhone}
                    onChange={(event) => handleEditChange("mobilePhone", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Contact Email</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    type="email"
                    value={editForm.contactEmail}
                    onChange={(event) => handleEditChange("contactEmail", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Plan</span>
                  <select
                    className="w-full rounded border px-3 py-2"
                    value={editForm.registrationPlan}
                    onChange={(event) => handleEditChange("registrationPlan", event.target.value)}
                  >
                    <option value="starter">Starter</option>
                    <option value="professional">Professional</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span>Subscription Period</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.subscriptionPeriod}
                    onChange={(event) => handleEditChange("subscriptionPeriod", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Authorized Accounts</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    inputMode="numeric"
                    value={editForm.numberOfAuthorizedAccounts}
                    onChange={(event) => handleEditChange("numberOfAuthorizedAccounts", event.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Preferred Language</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={editForm.preferredLanguage}
                    onChange={(event) => handleEditChange("preferredLanguage", event.target.value)}
                  />
                </label>
              </div>

              {editError && (
                <div className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button className="rounded border px-4 py-2 text-sm" onClick={closeEditTenant} type="button">
                  Cancel
                </button>
                <button
                  className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
