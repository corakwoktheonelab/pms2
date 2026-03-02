"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

type DraftUser = {
  id: string;
  fullName: string;
  contactEmail: string;
  phoneNumber: string;
  roleAssignment: string;
  permissions: string[];
  notes: string;
  passwordOption: "auto" | "manual";
  manualPassword: string;
};

type ApprovalQueueItem = {
  id: string;
  companyCode: string | null;
  status: string;
  createdAt: string | null;
  reviewComment: string | null;
  payload: {
    fullName?: string;
    contactEmail?: string;
    roleAssignment?: string;
    permissions?: string[];
  };
};

const ROLE_OPTIONS = [
  { label: "Tenant User", value: "tenant_user" },
  { label: "Lab Analyst", value: "lab_analyst" },
  { label: "QA Reviewer", value: "qa_reviewer" },
  { label: "Project Manager", value: "project_manager" },
];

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

function createDraftUser(): DraftUser {
  return {
    id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    fullName: "",
    contactEmail: "",
    phoneNumber: "",
    roleAssignment: "tenant_user",
    permissions: [],
    notes: "",
    passwordOption: "auto",
    manualPassword: "",
  };
}

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"' && inQuotes && nextChar === '"') {
      current += '"';
      i++;
      continue;
    }
    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (char === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }

  values.push(current.trim());
  return values;
}

function parsePermissions(raw: string): string[] {
  return raw
    .split(/[|,;]/g)
    .map((value) => value.trim())
    .filter((value, index, arr) => value.length > 0 && arr.indexOf(value) === index);
}

function parseCsvUsers(csvText: string): DraftUser[] {
  const lines = csvText
    .split(/\r?\n/g)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((value) => value.toLowerCase());
  const getIndex = (name: string) => headers.indexOf(name.toLowerCase());

  const fullNameIndex = getIndex("fullName");
  const emailIndex = getIndex("contactEmail");
  const phoneIndex = getIndex("phoneNumber");
  const roleIndex = getIndex("roleAssignment");
  const permissionsIndex = getIndex("permissions");
  const notesIndex = getIndex("notes");
  const passwordOptionIndex = getIndex("passwordOption");
  const manualPasswordIndex = getIndex("manualPassword");

  const drafts: DraftUser[] = [];

  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    const fullName = fullNameIndex >= 0 ? row[fullNameIndex] ?? "" : "";
    const contactEmail = emailIndex >= 0 ? row[emailIndex] ?? "" : "";
    const phoneNumber = phoneIndex >= 0 ? row[phoneIndex] ?? "" : "";
    const roleAssignment = roleIndex >= 0 ? row[roleIndex] ?? "tenant_user" : "tenant_user";
    const permissionsRaw = permissionsIndex >= 0 ? row[permissionsIndex] ?? "" : "";
    const notes = notesIndex >= 0 ? row[notesIndex] ?? "" : "";
    const passwordOptionRaw = passwordOptionIndex >= 0 ? row[passwordOptionIndex] ?? "auto" : "auto";
    const manualPassword = manualPasswordIndex >= 0 ? row[manualPasswordIndex] ?? "" : "";

    drafts.push({
      id: `csv_${Date.now()}_${i}`,
      fullName,
      contactEmail,
      phoneNumber,
      roleAssignment: roleAssignment || "tenant_user",
      permissions: parsePermissions(permissionsRaw),
      notes,
      passwordOption: passwordOptionRaw.toLowerCase() === "manual" ? "manual" : "auto",
      manualPassword,
    });
  }

  return drafts;
}

export default function UsersPage() {
  const { user, isAuthenticated, isLoading, requireAuth } = useAuth();

  const [draftUsers, setDraftUsers] = useState<DraftUser[]>([createDraftUser()]);
  const [batchName, setBatchName] = useState("");
  const [batchNotes, setBatchNotes] = useState("");
  const [queue, setQueue] = useState<ApprovalQueueItem[]>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    requireAuth();
  }, [requireAuth]);

  const isTenantAdmin = useMemo(() => user?.role === "tenant_admin", [user?.role]);

  const loadQueue = async () => {
    if (!user?.companyCode) return;
    setQueueLoading(true);
    setError("");
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const params = new URLSearchParams({
        companyCode: user.companyCode,
        limit: "100",
      });
      const res = await fetch(`/api/services/tenant-user-approvals?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to fetch queue (${res.status})`);
      }
      setQueue(Array.isArray(data.requests) ? data.requests : []);
    } catch (e: any) {
      setError(e?.message || "Failed to load approval queue");
    } finally {
      setQueueLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading && isAuthenticated && user?.companyCode) {
      loadQueue();
    }
  }, [isLoading, isAuthenticated, user?.id, user?.companyCode]);

  const updateDraft = (id: string, patch: Partial<DraftUser>) => {
    setDraftUsers((prev) => prev.map((draft) => (draft.id === id ? { ...draft, ...patch } : draft)));
  };

  const removeDraft = (id: string) => {
    setDraftUsers((prev) => {
      const next = prev.filter((draft) => draft.id !== id);
      return next.length > 0 ? next : [createDraftUser()];
    });
  };

  const togglePermission = (id: string, permission: string) => {
    setDraftUsers((prev) =>
      prev.map((draft) => {
        if (draft.id !== id) return draft;
        const exists = draft.permissions.includes(permission);
        return {
          ...draft,
          permissions: exists
            ? draft.permissions.filter((value) => value !== permission)
            : [...draft.permissions, permission],
        };
      }),
    );
  };

  const handleCsvUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (/\.(xlsx|xls)$/i.test(file.name)) {
      setError("XLSX upload is not enabled in this build. Export from Excel as CSV and upload again.");
      return;
    }

    if (!/\.(csv|txt)$/i.test(file.name)) {
      setError("Unsupported file type. Please upload a CSV file.");
      return;
    }

    try {
      const content = await file.text();
      const parsed = parseCsvUsers(content);
      if (parsed.length === 0) {
        setError("No users found in CSV. Include at least one data row.");
        return;
      }
      setDraftUsers((prev) => [...prev, ...parsed]);
      setSuccess(`Imported ${parsed.length} users from CSV`);
    } catch (e: any) {
      setError(e?.message || "Failed to parse CSV file");
    } finally {
      event.target.value = "";
    }
  };

  const submitBatch = async () => {
    if (!user) return;
    setError("");
    setSuccess("");
    setIsSubmitting(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const payloadUsers = draftUsers.map((draft) => ({
        fullName: draft.fullName.trim(),
        contactEmail: draft.contactEmail.trim(),
        phoneNumber: draft.phoneNumber.trim(),
        roleAssignment: draft.roleAssignment.trim() || "tenant_user",
        permissions: draft.permissions,
        notes: draft.notes.trim() || undefined,
        passwordOption: draft.passwordOption,
        manualPassword: draft.passwordOption === "manual" ? draft.manualPassword : undefined,
      }));

      const res = await fetch("/api/services/tenant-user-approvals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          companyCode: user.companyCode,
          requestedBy: user.id,
          requestedByEmail: user.email,
          batchName: batchName.trim() || undefined,
          batchNotes: batchNotes.trim() || undefined,
          users: payloadUsers,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Failed to submit batch (${res.status})`);
      }

      setSuccess(
        `Batch submitted. ${data.successCount ?? 0} request(s) queued, ${data.failureCount ?? 0} row(s) failed validation.`,
      );
      setDraftUsers([createDraftUser()]);
      setBatchName("");
      setBatchNotes("");
      await loadQueue();
    } catch (e: any) {
      setError(e?.message || "Failed to submit tenant user requests");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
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
      <div className="mx-auto max-w-6xl space-y-4">
        <h1 className="text-2xl font-bold">Tenant User Batch Creation</h1>
        <p className="text-sm text-muted-foreground">
          Create tenant user requests in batch. Requests are submitted to central admin for approval.
        </p>

        {error && <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {success && <div className="rounded border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}

        <section className="space-y-3 rounded border bg-card p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-medium">Batch Name</span>
              <input
                className="w-full rounded border px-3 py-2"
                value={batchName}
                onChange={(event) => setBatchName(event.target.value)}
                placeholder="e.g. Q1 lab onboarding"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium">CSV Upload (Excel export)</span>
              <input className="w-full rounded border px-3 py-2" type="file" accept=".csv,.txt,.xlsx,.xls" onChange={handleCsvUpload} />
            </label>
          </div>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Batch Notes</span>
            <textarea
              className="w-full rounded border px-3 py-2"
              rows={2}
              value={batchNotes}
              onChange={(event) => setBatchNotes(event.target.value)}
              placeholder="Optional notes for central admin"
            />
          </label>
          <div className="rounded bg-muted/40 p-3 text-xs">
            CSV headers: <code>fullName,contactEmail,phoneNumber,roleAssignment,permissions,notes,passwordOption,manualPassword</code>
            <div>Permissions can be split by comma or pipe.</div>
          </div>
        </section>

        <section className="space-y-3">
          {draftUsers.map((draft, index) => (
            <div key={draft.id} className="rounded border bg-card p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">User #{index + 1}</h2>
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  onClick={() => removeDraft(draft.id)}
                >
                  Remove
                </button>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span>Full Name</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={draft.fullName}
                    onChange={(event) => updateDraft(draft.id, { fullName: event.target.value })}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Contact Email</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={draft.contactEmail}
                    onChange={(event) => updateDraft(draft.id, { contactEmail: event.target.value })}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Phone Number</span>
                  <input
                    className="w-full rounded border px-3 py-2"
                    value={draft.phoneNumber}
                    onChange={(event) => updateDraft(draft.id, { phoneNumber: event.target.value })}
                    placeholder="+886912345678"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Role Assignment</span>
                  <select
                    className="w-full rounded border px-3 py-2"
                    value={draft.roleAssignment}
                    onChange={(event) => updateDraft(draft.id, { roleAssignment: event.target.value })}
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span>Password Option</span>
                  <select
                    className="w-full rounded border px-3 py-2"
                    value={draft.passwordOption}
                    onChange={(event) =>
                      updateDraft(draft.id, {
                        passwordOption: event.target.value === "manual" ? "manual" : "auto",
                      })
                    }
                  >
                    <option value="auto">Auto Generate</option>
                    <option value="manual">Manual</option>
                  </select>
                </label>
                {draft.passwordOption === "manual" && (
                  <label className="space-y-1 text-sm">
                    <span>Manual Password</span>
                    <input
                      className="w-full rounded border px-3 py-2"
                      type="text"
                      value={draft.manualPassword}
                      onChange={(event) => updateDraft(draft.id, { manualPassword: event.target.value })}
                    />
                  </label>
                )}
              </div>

              <div className="mt-3">
                <div className="mb-1 text-sm font-medium">Permissions</div>
                <div className="grid gap-2 md:grid-cols-2">
                  {PERMISSION_OPTIONS.map((permission) => {
                    const checked = draft.permissions.includes(permission);
                    return (
                      <label key={permission} className="flex items-center gap-2 rounded border px-2 py-1 text-sm">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(draft.id, permission)}
                        />
                        <span>{permission}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className="mt-3 block space-y-1 text-sm">
                <span>Notes</span>
                <textarea
                  className="w-full rounded border px-3 py-2"
                  rows={2}
                  value={draft.notes}
                  onChange={(event) => updateDraft(draft.id, { notes: event.target.value })}
                />
              </label>
            </div>
          ))}

          <div className="flex gap-2">
            <button
              type="button"
              className="rounded border px-3 py-2 text-sm"
              onClick={() => setDraftUsers((prev) => [...prev, createDraftUser()])}
            >
              Add User Row
            </button>
            <button
              type="button"
              className="rounded bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={submitBatch}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit For Central Approval"}
            </button>
          </div>
        </section>

        <section className="space-y-2 rounded border bg-card p-4">
          <h2 className="text-lg font-semibold">Submitted Requests</h2>
          {queueLoading ? (
            <div className="text-sm text-muted-foreground">Loading queue...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="p-2 text-left">Request ID</th>
                    <th className="p-2 text-left">User</th>
                    <th className="p-2 text-left">Role</th>
                    <th className="p-2 text-left">Status</th>
                    <th className="p-2 text-left">Submitted</th>
                    <th className="p-2 text-left">Review Comment</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.length === 0 && (
                    <tr>
                      <td className="p-3 text-muted-foreground" colSpan={6}>
                        No tenant user requests found.
                      </td>
                    </tr>
                  )}
                  {queue.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="p-2 font-mono text-xs">{item.id}</td>
                      <td className="p-2">
                        <div>{item.payload?.fullName ?? "-"}</div>
                        <div className="text-xs text-muted-foreground">{item.payload?.contactEmail ?? "-"}</div>
                      </td>
                      <td className="p-2">{item.payload?.roleAssignment ?? "-"}</td>
                      <td className="p-2">{item.status}</td>
                      <td className="p-2">{item.createdAt ? new Date(item.createdAt).toLocaleString() : "-"}</td>
                      <td className="p-2">{item.reviewComment ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
