"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

type TenantUser = {
  id: string;
  fullName: string;
  contactEmail: string;
  role: string;
  department?: string;
  status: string;
};

type TenantUserRequest = {
  id: string;
  email: string;
  fullName: string;
  roleName?: string;
  department?: string;
  status: string;
  createdAt: string;
};

type TenantRole = {
  id: string;
  roleName: string;
};

type Department = {
  id: string;
  departmentName: string;
};

type FormState = {
  fullName: string;
  contactEmail: string;
  phoneNumber: string;
  roleId: string;
  departmentId: string;
  permissions: string[];
};

const PERMISSION_OPTIONS = [
  "PROJECT_VIEW",
  "PROJECT_EDIT",
  "SAMPLE_VIEW",
  "SAMPLE_EDIT",
  "DOCUMENT_VIEW",
  "DOCUMENT_EDIT",
  "TEST_VIEW",
  "TEST_EXECUTE",
  "REPORT_VIEW",
  "REPORT_EXPORT",
];

const EMPTY_FORM: FormState = {
  fullName: "",
  contactEmail: "",
  phoneNumber: "",
  roleId: "",
  departmentId: "",
  permissions: [],
};

function readAuthHeaders(companyCode: string): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "x-company-code": companyCode,
  };
}

async function parseJson(res: Response): Promise<any> {
  return res.json().catch(() => ({}));
}

function statusTone(status: string): string {
  switch (String(status).toLowerCase()) {
    case "active":
    case "approved":
      return "bg-emerald-100 text-emerald-800";
    case "invited":
    case "pending":
      return "bg-amber-100 text-amber-800";
    case "suspended":
      return "bg-rose-100 text-rose-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export default function UsersPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();

  const [users, setUsers] = useState<TenantUser[]>([]);
  const [requests, setRequests] = useState<TenantUserRequest[]>([]);
  const [roles, setRoles] = useState<TenantRole[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  const isTenantAdmin = useMemo(() => user?.role === "tenant_admin", [user?.role]);

  const loadData = async () => {
    if (!user?.companyCode) return;

    setLoading(true);
    setError("");

    try {
      const headers = readAuthHeaders(user.companyCode);
      const [usersRes, requestsRes, rolesRes, departmentsRes] = await Promise.all([
        fetch("/api/services/users", {
          method: "GET",
          cache: "no-store",
          headers,
        }),
        fetch("/api/services/users/requests", {
          method: "GET",
          cache: "no-store",
          headers,
        }),
        fetch("/api/services/tenant/roles", {
          method: "GET",
          cache: "no-store",
          headers,
        }),
        fetch("/api/services/tenant/departments", {
          method: "GET",
          cache: "no-store",
          headers,
        }),
      ]);

      const [usersData, requestsData, rolesData, departmentsData] = await Promise.all([
        parseJson(usersRes),
        parseJson(requestsRes),
        parseJson(rolesRes),
        parseJson(departmentsRes),
      ]);

      if (!usersRes.ok) {
        throw new Error(usersData?.message || `Failed to load tenant users (${usersRes.status})`);
      }
      if (!requestsRes.ok) {
        throw new Error(requestsData?.message || `Failed to load tenant user requests (${requestsRes.status})`);
      }
      if (!rolesRes.ok) {
        throw new Error(rolesData?.message || `Failed to load tenant roles (${rolesRes.status})`);
      }
      if (!departmentsRes.ok) {
        throw new Error(
          departmentsData?.message || `Failed to load tenant departments (${departmentsRes.status})`,
        );
      }

      setUsers(Array.isArray(usersData) ? usersData : []);
      setRequests(Array.isArray(requestsData?.requests) ? requestsData.requests : []);
      setRoles(
        Array.isArray(rolesData)
          ? rolesData.map((role: any) => ({
              id: String(role?.id ?? ""),
              roleName: String(role?.roleName ?? ""),
            }))
          : [],
      );
      setDepartments(
        Array.isArray(departmentsData)
          ? departmentsData.map((department: any) => ({
              id: String(department?.id ?? ""),
              departmentName: String(department?.departmentName ?? ""),
            }))
          : [],
      );
    } catch (e: any) {
      setError(e?.message || "Failed to load tenant user management data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading && isAuthenticated && isTenantAdmin && user?.companyCode) {
      loadData();
      return;
    }

    if (!isLoading) {
      setLoading(false);
    }
  }, [isLoading, isAuthenticated, isTenantAdmin, user?.id, user?.companyCode]);

  const updateForm = (patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const togglePermission = (permission: string) => {
    setForm((prev) => {
      const exists = prev.permissions.includes(permission);
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter((value) => value !== permission)
          : [...prev.permissions, permission],
      };
    });
  };

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user?.companyCode) return;

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const selectedRole = roles.find((role) => role.id === form.roleId);
      const res = await fetch("/api/services/users/requests", {
        method: "POST",
        headers: {
          ...readAuthHeaders(user.companyCode),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          users: [
            {
              fullName: form.fullName.trim(),
              contactEmail: form.contactEmail.trim(),
              phoneNumber: form.phoneNumber.trim(),
              departmentId: form.departmentId || undefined,
              roleId: form.roleId || undefined,
              roleName: selectedRole?.roleName || undefined,
              permissions: form.permissions,
              requestSource: "manual",
            },
          ],
        }),
      });

      const data = await parseJson(res);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to create request (${res.status})`);
      }

      setForm(EMPTY_FORM);
      setSuccess("Tenant user request created. Self-approve it when ready.");
      await loadData();
    } catch (e: any) {
      setError(e?.message || "Failed to create tenant user request");
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (
    key: string,
    url: string,
    successMessage: string,
    body: Record<string, unknown> = {},
  ) => {
    if (!user?.companyCode) return;

    setActionLoading((prev) => ({ ...prev, [key]: true }));
    setError("");
    setSuccess("");

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          ...readAuthHeaders(user.companyCode),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await parseJson(res);
      if (!res.ok || data?.success === false) {
        throw new Error(data?.message || `Request failed (${res.status})`);
      }

      setSuccess(successMessage);
      await loadData();
    } catch (e: any) {
      setError(e?.message || "Request failed");
    } finally {
      setActionLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  if (loading) {
    return <main className="min-h-screen bg-background p-6">Loading user management...</main>;
  }

  if (!isTenantAdmin) {
    return (
      <main className="min-h-screen bg-background p-6">
        <div className="mx-auto max-w-4xl rounded border border-amber-300 bg-amber-50 p-4 text-sm">
          This page is available to tenant admin users only.
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="space-y-2">
          <h1 className="text-2xl font-bold">Tenant User Management</h1>
          <p className="text-sm text-muted-foreground">
            Tenant admins create local tenant-user requests, self-approve them, then activate the
            invited user to provision the matching <code>login</code> and <code>central_user</code>
            records in the central database.
          </p>
        </section>

        {error ? (
          <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>
        ) : null}
        {success ? (
          <div className="rounded border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-700">
            {success}
          </div>
        ) : null}

        <section className="rounded border bg-card p-4">
          <div className="mb-4">
            <h2 className="text-lg font-semibold">Create Tenant User Request</h2>
            <p className="text-sm text-muted-foreground">
              This request stays inside the tenant until you approve it.
            </p>
          </div>

          <form className="space-y-4" onSubmit={submitRequest}>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span className="font-medium">Full Name</span>
                <input
                  className="w-full rounded border px-3 py-2"
                  value={form.fullName}
                  onChange={(event) => updateForm({ fullName: event.target.value })}
                  required
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium">Contact Email</span>
                <input
                  className="w-full rounded border px-3 py-2"
                  type="email"
                  value={form.contactEmail}
                  onChange={(event) => updateForm({ contactEmail: event.target.value })}
                  required
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium">Phone Number</span>
                <input
                  className="w-full rounded border px-3 py-2"
                  value={form.phoneNumber}
                  onChange={(event) => updateForm({ phoneNumber: event.target.value })}
                  placeholder="+886912345678"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium">Role</span>
                <select
                  className="w-full rounded border px-3 py-2"
                  value={form.roleId}
                  onChange={(event) => updateForm({ roleId: event.target.value })}
                >
                  <option value="">Select role</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.roleName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-sm md:col-span-2">
                <span className="font-medium">Department</span>
                <select
                  className="w-full rounded border px-3 py-2"
                  value={form.departmentId}
                  onChange={(event) => updateForm({ departmentId: event.target.value })}
                >
                  <option value="">Select department</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.departmentName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium">Permissions</div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {PERMISSION_OPTIONS.map((permission) => (
                  <label key={permission} className="flex items-center gap-2 rounded border px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.permissions.includes(permission)}
                      onChange={() => togglePermission(permission)}
                    />
                    <span>{permission}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Create Request"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded border bg-card p-4">
          <div className="mb-4">
            <h2 className="text-lg font-semibold">Pending And Historical Requests</h2>
            <p className="text-sm text-muted-foreground">
              Self-approve pending requests to create the invited tenant user in the tenant database.
            </p>
          </div>

          {requests.length === 0 ? (
            <div className="rounded border border-dashed p-4 text-sm text-muted-foreground">
              No tenant user requests found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Email</th>
                    <th className="px-3 py-2 font-medium">Role</th>
                    <th className="px-3 py-2 font-medium">Department</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Submitted</th>
                    <th className="px-3 py-2 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr key={request.id} className="border-b last:border-b-0">
                      <td className="px-3 py-2 font-medium">{request.fullName}</td>
                      <td className="px-3 py-2">{request.email}</td>
                      <td className="px-3 py-2">{request.roleName || "—"}</td>
                      <td className="px-3 py-2">{request.department || "—"}</td>
                      <td className="px-3 py-2">
                        <span className={`rounded px-2 py-1 text-xs font-medium ${statusTone(request.status)}`}>
                          {request.status}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        {request.createdAt ? new Date(request.createdAt).toLocaleString() : "—"}
                      </td>
                      <td className="px-3 py-2">
                        {String(request.status).toLowerCase() === "pending" ? (
                          <button
                            className="rounded border px-3 py-1 text-xs font-medium"
                            disabled={Boolean(actionLoading[`request:${request.id}`])}
                            onClick={() =>
                              runAction(
                                `request:${request.id}`,
                                `/api/services/users/requests/${request.id}/self-approve`,
                                "Tenant user request self-approved. Invited user created in tenant DB.",
                              )
                            }
                          >
                            {actionLoading[`request:${request.id}`] ? "Approving..." : "Self Approve"}
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">No action</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded border bg-card p-4">
          <div className="mb-4">
            <h2 className="text-lg font-semibold">Tenant Users</h2>
            <p className="text-sm text-muted-foreground">
              Activate invited users to provision central authentication records. Deactivate or
              suspend users when needed.
            </p>
          </div>

          {users.length === 0 ? (
            <div className="rounded border border-dashed p-4 text-sm text-muted-foreground">
              No tenant users found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Email</th>
                    <th className="px-3 py-2 font-medium">Role</th>
                    <th className="px-3 py-2 font-medium">Department</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((tenantUser) => {
                    const normalizedStatus = String(tenantUser.status).toLowerCase();
                    return (
                      <tr key={tenantUser.id} className="border-b last:border-b-0">
                        <td className="px-3 py-2 font-medium">{tenantUser.fullName}</td>
                        <td className="px-3 py-2">{tenantUser.contactEmail || "—"}</td>
                        <td className="px-3 py-2">{tenantUser.role || "—"}</td>
                        <td className="px-3 py-2">{tenantUser.department || "—"}</td>
                        <td className="px-3 py-2">
                          <span className={`rounded px-2 py-1 text-xs font-medium ${statusTone(tenantUser.status)}`}>
                            {tenantUser.status}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap gap-2">
                            {["invited", "inactive", "suspended"].includes(normalizedStatus) ? (
                              <button
                                className="rounded border px-3 py-1 text-xs font-medium"
                                disabled={Boolean(actionLoading[`user:${tenantUser.id}:activate`])}
                                onClick={() =>
                                  runAction(
                                    `user:${tenantUser.id}:activate`,
                                    `/api/services/users/${tenantUser.id}/activate`,
                                    "Tenant user activated. Central login and central_user records were provisioned.",
                                  )
                                }
                              >
                                {actionLoading[`user:${tenantUser.id}:activate`] ? "Activating..." : "Activate"}
                              </button>
                            ) : null}
                            {normalizedStatus === "active" ? (
                              <>
                                <button
                                  className="rounded border px-3 py-1 text-xs font-medium"
                                  disabled={Boolean(actionLoading[`user:${tenantUser.id}:deactivate`])}
                                  onClick={() =>
                                    runAction(
                                      `user:${tenantUser.id}:deactivate`,
                                      `/api/services/users/${tenantUser.id}/deactivate`,
                                      "Tenant user deactivated.",
                                    )
                                  }
                                >
                                  {actionLoading[`user:${tenantUser.id}:deactivate`] ? "Deactivating..." : "Deactivate"}
                                </button>
                                <button
                                  className="rounded border px-3 py-1 text-xs font-medium"
                                  disabled={Boolean(actionLoading[`user:${tenantUser.id}:suspend`])}
                                  onClick={() =>
                                    runAction(
                                      `user:${tenantUser.id}:suspend`,
                                      `/api/services/users/${tenantUser.id}/suspend`,
                                      "Tenant user suspended.",
                                    )
                                  }
                                >
                                  {actionLoading[`user:${tenantUser.id}:suspend`] ? "Suspending..." : "Suspend"}
                                </button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
