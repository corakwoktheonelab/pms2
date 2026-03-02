"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

type ApprovalRequest = {
  id: string;
  companyCode: string | null;
  status: string;
  createdAt: string | null;
  reviewComment?: string | null;
  payload: {
    fullName?: string;
    contactEmail?: string;
    roleAssignment?: string;
    permissions?: string[];
  };
};

export default function TenantUserApprovalsPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"pending" | "approved" | "rejected">("pending");
  const [actionLoadingById, setActionLoadingById] = useState<Record<string, boolean>>({});
  const [approveResult, setApproveResult] = useState<{ requestId: string; credentialEmail: string; message: string } | null>(
    null,
  );

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  const isCentralAdmin = useMemo(() => user?.role === "central_admin", [user?.role]);

  const loadRequests = async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        limit: "100",
      });
      if (user.role === "tenant_admin" && user.companyCode) {
        params.set("companyCode", user.companyCode);
      }

      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const res = await fetch(`/api/services/tenant-user-approvals?${params.toString()}`, {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to load requests (${res.status})`);
      }
      const rows: ApprovalRequest[] = Array.isArray(data.requests) ? data.requests : [];
      setRequests(rows);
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
  }, [isLoading, isAuthenticated, isCentralAdmin, statusFilter, user?.id, user?.role, user?.companyCode]);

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
      });
      await loadRequests();
    } catch (e: any) {
      setError(e?.message || "Failed to approve request");
    } finally {
      setActionLoadingById((prev) => ({ ...prev, [requestId]: false }));
    }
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
        <h1 className="text-2xl font-bold">Tenant User Approval Queue</h1>
        <p className="text-sm text-muted-foreground">
          Tenant user creation requests from <code>tenant_user_approval_request</code>.
        </p>

        <div className="flex items-center gap-2">
          <label className="text-sm">Status Filter</label>
          <select
            className="rounded border px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "pending" | "approved" | "rejected")
            }
          >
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
            <div className="font-semibold">Tenant admin account created</div>
            <div>Request: {approveResult.requestId}</div>
            <div>Credential Email: {approveResult.credentialEmail}</div>
            <div>{approveResult.message}</div>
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
                  <td className="p-3 text-muted-foreground" colSpan={7}>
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
                    <div>{request.companyCode ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    <div>{request.payload?.fullName ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">{request.payload?.contactEmail ?? "-"}</div>
                  </td>
                  <td className="p-2">
                    <div>{request.payload?.roleAssignment ?? "-"}</div>
                    <div className="text-xs text-muted-foreground">
                      {Array.isArray(request.payload?.permissions) && request.payload.permissions.length > 0
                        ? request.payload.permissions.join(", ")
                        : "-"}
                    </div>
                  </td>
                  <td className="p-2">{request.status}</td>
                  <td className="p-2">{request.createdAt ? new Date(request.createdAt).toLocaleString() : "-"}</td>
                  <td className="p-2">
                    {isCentralAdmin && request.status === "pending" ? (
                      <button
                        className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        onClick={() => approveRequest(request.id)}
                        disabled={actionLoading}
                      >
                        {actionLoading ? "Processing..." : "Approve"}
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
