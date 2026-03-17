"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

type RequestType = "tenant_user_creation" | "tenant_onboarding";

type ApprovalRequest = {
  id: string;
  requestType: RequestType;
  companyCode: string | null;
  status: string;
  createdAt: string | null;
  reviewComment?: string | null;
  payload: {
    fullName?: string;
    contactPersonName?: string;
    contactEmail?: string;
    registrationPlan?: string;
    roleAssignment?: string;
    permissions?: string[];
  };
};

export default function TenantUserApprovalsPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [requestTypeFilter, setRequestTypeFilter] = useState<"all" | RequestType>("all");
  const [actionLoadingById, setActionLoadingById] = useState<Record<string, boolean>>({});
  const [approveResult, setApproveResult] = useState<{
    requestId: string;
    credentialEmail: string;
    message: string;
    subscribedServices?: string[];
    dbName?: string | null;
    dbHost?: string | null;
  } | null>(null);

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  const isCentralAdmin = useMemo(() => user?.role === "central_admin", [user?.role]);

  const loadRequests = async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (user.role === "tenant_admin" && user.companyCode) {
        params.set("companyCode", user.companyCode);
      }

      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

      const fetchRequests = async (url: string): Promise<any[]> => {
        const res = await fetch(url, { cache: "no-store", headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || `Failed to load requests (${res.status})`);
        }
        return Array.isArray(data.requests) ? data.requests : [];
      };

      const mapped: ApprovalRequest[] = [];

      if (requestTypeFilter === "all" || requestTypeFilter === "tenant_user_creation") {
        const rows = await fetchRequests(`/api/services/tenant-user-approvals?${params.toString()}`);
        mapped.push(
          ...rows.map((raw: any) => ({
            id: String(raw?.id ?? ""),
            requestType: "tenant_user_creation" as const,
            companyCode: raw?.companyCode ?? null,
            status: String(raw?.status ?? "pending").toLowerCase(),
            createdAt: raw?.createdAt ?? null,
            reviewComment: raw?.reviewComment ?? null,
            payload: {
              fullName: raw?.payload?.fullName,
              contactEmail: raw?.payload?.contactEmail,
              roleAssignment: raw?.payload?.roleAssignment,
              permissions: Array.isArray(raw?.payload?.permissions) ? raw.payload.permissions : [],
            },
          })),
        );
      }

      if (requestTypeFilter === "all" || requestTypeFilter === "tenant_onboarding") {
        const rows = await fetchRequests(`/api/services/tenant-registry/approval-requests?${params.toString()}`);
        mapped.push(
          ...rows.map((raw: any) => ({
            id: String(raw?.id ?? ""),
            requestType: "tenant_onboarding" as const,
            companyCode: raw?.companyCode ?? raw?.payload?.companyCode ?? null,
            status: String(raw?.status ?? "pending").toLowerCase(),
            createdAt: raw?.createdAt ?? null,
            reviewComment: raw?.reviewComment ?? null,
            payload: {
              fullName: raw?.payload?.companyNameEn ?? raw?.payload?.companyNameZh ?? undefined,
              contactPersonName: raw?.payload?.contactPersonName ?? undefined,
              contactEmail: raw?.payload?.contactEmail ?? undefined,
              registrationPlan: raw?.payload?.registrationPlan ?? undefined,
            },
          })),
        );
      }

      mapped.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });

      setRequests(mapped);
    } catch (e: any) {
      setError(e?.message || "Failed to load tenant onboarding approval queue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      loadRequests();
    } else if (!isLoading) {
      setLoading(false);
    }
  }, [isLoading, isAuthenticated, isCentralAdmin, statusFilter, requestTypeFilter, user?.id, user?.role, user?.companyCode]);

  const approveRequest = async (requestId: string) => {
    if (!user) return;

    setError("");
    setApproveResult(null);
    setActionLoadingById((prev) => ({ ...prev, [requestId]: true }));
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const res = await fetch(`/api/services/tenant-user-approvals/${requestId}/decision`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: "approved",
          reviewedBy: user.id,
          reviewedByEmail: user.email,
          reviewComment: "Approved by central admin",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to approve request (${res.status})`);
      }

      setApproveResult({
        requestId: data.requestId,
        credentialEmail: data.credentialEmail ?? data.email ?? "-",
        message: data.message ?? "Approval completed for tenant user request.",
        subscribedServices: Array.isArray(data?.subscribedServices) ? data.subscribedServices : [],
        dbName: data?.dbName ?? null,
        dbHost: data?.dbHost ?? null,
      });
      await loadRequests();
    } catch (e: any) {
      setError(e?.message || "Failed to approve request");
    } finally {
      setActionLoadingById((prev) => ({ ...prev, [requestId]: false }));
    }
  };

  const selfApproveTenantRegistration = async (requestId: string) => {
    if (!user) return;

    setError("");
    setApproveResult(null);
    setActionLoadingById((prev) => ({ ...prev, [requestId]: true }));
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const res = await fetch(
        `/api/services/tenant-registry/approval-requests/${encodeURIComponent(requestId)}/self-approve`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            reviewedBy: user.id,
            reviewedByEmail: user.email,
            reviewComment: "Self-approved by central admin",
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to self-approve request (${res.status})`);
      }

      setApproveResult({
        requestId: data.requestId ?? requestId,
        credentialEmail: data.credentialEmail ?? data.email ?? "-",
        message: data.message ?? "Tenant registration self-approval completed.",
        subscribedServices: Array.isArray(data?.subscribedServices) ? data.subscribedServices : [],
        dbName: data?.dbName ?? null,
        dbHost: data?.dbHost ?? null,
      });
      await loadRequests();
    } catch (e: any) {
      setError(e?.message || "Failed to self-approve tenant registration");
    } finally {
      setActionLoadingById((prev) => ({ ...prev, [requestId]: false }));
    }
  };

  const editTenantRegistration = (requestId: string) => {
    const target = `/services/tenant-registration-form?requestId=${encodeURIComponent(requestId)}&edit=1`;
    window.location.assign(target);
  };

  const viewTenantRegistration = (requestId: string) => {
    const target = `/services/tenant-registration-form?requestId=${encodeURIComponent(requestId)}`;
    window.location.assign(target);
  };

  if (isLoading || loading) {
    return <main className="min-h-screen bg-background p-6">Loading tenant user approvals...</main>;
  }

  if (!isCentralAdmin) {
    return (
      <main className="min-h-screen bg-background p-6">
        <div className="mx-auto max-w-4xl rounded border border-amber-300 bg-amber-50 p-4 text-sm">
          This page is available to central admin users.
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <h1 className="text-2xl font-bold">Tenant Approval Queue</h1>
        <p className="text-sm text-muted-foreground">
          Requests from <code>tenant_user_approval_request</code> (tenant registration + tenant user creation).
        </p>

        <div className="flex items-center gap-2">
          <label className="text-sm">Request Type</label>
          <select
            className="rounded border px-3 py-2 text-sm"
            value={requestTypeFilter}
            onChange={(event) => setRequestTypeFilter(event.target.value as "all" | RequestType)}
          >
            <option value="all">All</option>
            <option value="tenant_onboarding">Tenant Registration</option>
            <option value="tenant_user_creation">Tenant User Creation</option>
          </select>
          <label className="text-sm">Status Filter</label>
          <select
            className="rounded border px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | "pending" | "approved" | "rejected")
            }
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <button className="rounded border px-3 py-2 text-sm" onClick={loadRequests}>
            Refresh
          </button>
        </div>

        {approveResult && (
          <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">
            <div className="font-semibold">Approval completed</div>
            <div>Request: {approveResult.requestId}</div>
            <div>Credential Email: {approveResult.credentialEmail}</div>
            <div>{approveResult.message}</div>
            {approveResult.dbName && <div>Tenant Database: {approveResult.dbName}</div>}
            {approveResult.dbHost && <div>Database Host: {approveResult.dbHost}</div>}
            {approveResult.subscribedServices && approveResult.subscribedServices.length > 0 && (
              <div>Subscribed Services: {approveResult.subscribedServices.join(", ")}</div>
            )}
            <div className="mt-1 text-xs text-muted-foreground">
              For security, temporary passwords are not shown in the UI.
            </div>
          </div>
        )}

        {error && <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="overflow-x-auto rounded border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-2 text-left">Request ID</th>
                <th className="p-2 text-left">Request Type</th>
                <th className="p-2 text-left">Company</th>
                <th className="p-2 text-left">Requested User</th>
                <th className="p-2 text-left">Role / Permissions</th>
                <th className="p-2 text-left">Status</th>
                <th className="p-2 text-left">Submitted</th>
                <th className="p-2 text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 && (
                <tr>
                  <td className="p-3 text-muted-foreground" colSpan={8}>
                    No requests for the selected status.
                  </td>
                </tr>
          )}

          {requests.map((request) => {
            const actionLoading = Boolean(actionLoadingById[request.id]);
            return (
                <tr key={request.id} className="border-t">
                  <td className="p-2 font-mono text-xs">{request.id}</td>
                  <td className="p-2">
                    {request.requestType === "tenant_onboarding" ? "Tenant Registration" : "Tenant User Creation"}
                  </td>
                  <td className="p-2">
                    <div>{request.companyCode ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    <div>{request.payload?.contactPersonName ?? request.payload?.fullName ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">{request.payload?.contactEmail ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    <div>
                      {request.requestType === "tenant_onboarding"
                        ? "Tenant Onboarding"
                        : request.payload?.roleAssignment ?? "-"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {request.requestType === "tenant_onboarding"
                        ? request.payload?.registrationPlan ?? "-"
                        : Array.isArray(request.payload?.permissions) && request.payload.permissions.length > 0
                          ? request.payload.permissions.join(", ")
                          : "-"}
                    </div>
                  </td>
                  <td className="p-2">{request.status}</td>
                  <td className="p-2">{request.createdAt ? new Date(request.createdAt).toLocaleString() : "-"}</td>
                  <td className="p-2">
                    {isCentralAdmin && request.requestType === "tenant_user_creation" && request.status === "pending" ? (
                      <button
                        className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        onClick={() => approveRequest(request.id)}
                        disabled={actionLoading}
                      >
                        {actionLoading ? "Processing..." : "Approve"}
                      </button>
                    ) : isCentralAdmin && request.requestType === "tenant_onboarding" && request.status === "pending" ? (
                      <div className="flex items-center gap-2">
                        <button
                          className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          onClick={() => viewTenantRegistration(request.id)}
                          disabled={actionLoading}
                        >
                          View
                        </button>
                        <button
                          className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          onClick={() => editTenantRegistration(request.id)}
                          disabled={actionLoading}
                        >
                          Edit
                        </button>
                        <button
                          className="rounded bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                          onClick={() => selfApproveTenantRegistration(request.id)}
                          disabled={actionLoading}
                        >
                          {actionLoading ? "Processing..." : "Self Approve"}
                        </button>
                      </div>
                    ) : request.requestType === "tenant_onboarding" ? (
                      <button
                        className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        onClick={() => viewTenantRegistration(request.id)}
                      >
                        View
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">View only</span>
                    )}
                  </td>
                </tr>
            );
          })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
