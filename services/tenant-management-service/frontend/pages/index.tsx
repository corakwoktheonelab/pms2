import React, { useState, useEffect, useCallback } from 'react';
import { usersAPI, tenantAPI, setCompanyCode } from '@/lib/api';
import { User, UserRequest, CreateUserPayload, TenantSettings, Department, Role } from '@/types';

type Tab = 'users' | 'departments' | 'roles' | 'settings';
type JwtPayload = {
  companyCode?: string;
  accountType?: string;
  email?: string;
  sub?: string;
  userId?: string;
};

const SAMPLE_TENANTS = ['ECTEST', 'ONE', 'NHY'] as const;

/* ── helpers ── */
function statusTone(status: string): string {
  switch (status?.toLowerCase()) {
    case 'active': return 'success';
    case 'approved': return 'success';
    case 'invited': return 'warn';
    case 'pending': return 'warn';
    case 'inactive': return 'neutral';
    case 'suspended': return 'danger';
    case 'locked': return 'danger';
    case 'rejected': return 'danger';
    default: return 'neutral';
  }
}

function roleBadgeTone(role: string): string {
  switch (role?.toLowerCase()) {
    case 'admin':   return 'danger';
    case 'manager': return 'warn';
    default:        return 'info';
  }
}

function parseJwtPayload(token: string | null): JwtPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;

  try {
    const segment = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = segment.length % 4 === 0 ? '' : '='.repeat(4 - (segment.length % 4));
    return JSON.parse(atob(segment + pad));
  } catch {
    return null;
  }
}

function isCentralAdminPayload(payload: JwtPayload | null): boolean {
  return (
    String(payload?.companyCode || '').toUpperCase() === 'ADMIN' &&
    String(payload?.accountType || '').toLowerCase() === 'central_admin'
  );
}

function normalizeTenantCompanyCode(raw: string | null | undefined): string {
  const normalized = String(raw || '').trim().toUpperCase();
  if (!normalized || normalized === 'ADMIN') {
    return '';
  }
  return normalized;
}

function extractErrorMessage(error: any, fallback: string): string {
  const responseMessage = error?.response?.data?.message;
  if (Array.isArray(responseMessage) && responseMessage.length > 0) {
    return responseMessage.join(', ');
  }
  if (typeof responseMessage === 'string' && responseMessage.trim()) {
    return responseMessage;
  }
  if (typeof error?.response?.data?.error === 'string' && error.response.data.error.trim()) {
    return error.response.data.error;
  }
  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

/* ── SVG icons (inline, no deps) ── */
const Icon = {
  users: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  plus: (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  ),
  x: (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  trash: (
    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  ),
};

/* ── Main Page ── */
export default function Home() {
  const [companyCode, setCompanyCodeState] = useState<string>('ECTEST');
  const [users, setUsers] = useState<User[]>([]);
  const [userRequests, setUserRequests] = useState<UserRequest[]>([]);
  const [settings, setSettings] = useState<TenantSettings | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [createMode, setCreateMode] = useState<'single' | 'batch'>('single');
  const [embedded, setEmbedded] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [currentUser, setCurrentUser] = useState<{ userId?: string; email?: string } | null>(null);
  const [batchText, setBatchText] = useState('');
  const [managingUserId, setManagingUserId] = useState<string | null>(null);
  const [manageForm, setManageForm] = useState<{
    fullName: string;
    phoneNumber: string;
    roleIds: string[];
    departmentIds: string[];
  }>({
    fullName: '',
    phoneNumber: '',
    roleIds: [],
    departmentIds: [],
  });
  const [savingUser, setSavingUser] = useState(false);
  const [newDepartmentName, setNewDepartmentName] = useState('');
  const [newDepartmentParentId, setNewDepartmentParentId] = useState('');
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleType, setNewRoleType] = useState<'system' | 'custom'>('custom');

  const [formData, setFormData] = useState<CreateUserPayload>({
    fullName: '',
    contactEmail: '',
    phoneNumber: '',
    roleId: '',
    roleName: '',
    departmentId: '',
    permissions: [],
    requestSource: 'manual',
  });

  /* ── Detect iframe embedding & auth ── */
  useEffect(() => {
    const isEmbedded = window.self !== window.top;
    setEmbedded(isEmbedded);

    const token = localStorage.getItem('access_token') || localStorage.getItem('authToken');
    const payload = parseJwtPayload(token);
    setCurrentUser({
      userId: payload?.sub || payload?.userId || undefined,
      email: payload?.email || localStorage.getItem('authEmail') || undefined,
    });
    if (isCentralAdminPayload(payload)) {
      window.location.replace('/central-admin');
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const qCode = params.get('companyCode');
    console.log('[Tenant Management] URL companyCode:', qCode);

    const normalizedQueryCode = normalizeTenantCompanyCode(qCode);
    if (normalizedQueryCode) {
      console.log('[Tenant Management] Setting company code from URL:', qCode);
      setCompanyCodeState(normalizedQueryCode);
    } else {
      // Try to get from localStorage (set by init-auth.js)
      const lsCode = localStorage.getItem('company_code');
      console.log('[Tenant Management] localStorage company_code:', lsCode);
      const normalizedLocalCode = normalizeTenantCompanyCode(lsCode);
      if (normalizedLocalCode) {
        setCompanyCodeState(normalizedLocalCode);
      }
    }

    const handleMessage = (event: MessageEvent) => {
      if (!event.data || event.data.type !== 'theone:service') return;
      if (event.data.action === 'auth') {
        const incoming = (event.data.payload || {}) as JwtPayload & { token?: string };
        const incomingToken = typeof incoming.token === 'string' ? incoming.token.trim() : '';
        const parsedPayload = incomingToken ? parseJwtPayload(incomingToken) : null;
        const authPayload = parsedPayload || incoming;

        if (incomingToken) {
          localStorage.setItem('access_token', incomingToken);
          localStorage.setItem('authToken', incomingToken);
          sessionStorage.setItem('access_token', incomingToken);
          setCurrentUser({
            userId: authPayload?.sub || authPayload?.userId || undefined,
            email: authPayload?.email || undefined,
          });
        }

        if (isCentralAdminPayload(authPayload)) {
          window.location.replace('/central-admin');
          return;
        }

        const normalizedMessageCode = normalizeTenantCompanyCode(authPayload?.companyCode);
        if (normalizedMessageCode) {
          localStorage.setItem('company_code', normalizedMessageCode);
          sessionStorage.setItem('company_code', normalizedMessageCode);
          console.log('[Tenant Management] Received companyCode via postMessage:', normalizedMessageCode);
          setCompanyCodeState(normalizedMessageCode);
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  /* ── Load data ── */
  const loadTenantData = useCallback(async (code: string) => {
    setLoading(true);
    setCompanyCode(code);
    try {
      const [usersRes, requestsRes, settingsRes, deptsRes, rolesRes] = await Promise.allSettled([
        usersAPI.getAll(),
        usersAPI.listRequests(),
        tenantAPI.getSettings(),
        tenantAPI.getDepartments(),
        tenantAPI.getRoles(),
      ]);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data);
      if (requestsRes.status === 'fulfilled') setUserRequests(requestsRes.value.data.requests || []);
      if (settingsRes.status === 'fulfilled') setSettings(settingsRes.value.data);
      if (deptsRes.status === 'fulfilled') setDepartments(deptsRes.value.data);
      if (rolesRes.status === 'fulfilled') setRoles(rolesRes.value.data);
    } catch (error) {
      console.error('Error loading tenant data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTenantData(companyCode); }, [companyCode, loadTenantData]);

  /* ── User CRUD ── */
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const role = roles.find((item) => item.id === formData.roleId);
      await usersAPI.create({
        ...formData,
        roleName: role?.roleName || formData.roleName,
        requestedBy: currentUser?.userId,
        requestedByEmail: currentUser?.email,
      });
      setFormData({
        fullName: '',
        contactEmail: '',
        phoneNumber: '',
        roleId: '',
        roleName: '',
        departmentId: '',
        permissions: [],
        requestSource: 'manual',
      });
      setShowForm(false);
      setSuccessMessage('Tenant user request created. Self approve it when ready.');
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error creating user:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to create tenant user request.'));
    }
  };

  const handleCreateBatchUsers = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const lines = batchText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setErrorMessage('Please paste at least one batch row.');
      return;
    }

    const startIndex =
      lines[0] && normalizeToken(lines[0]).includes('email') && normalizeToken(lines[0]).includes('name')
        ? 1
        : 0;

    const users: CreateUserPayload[] = [];
    const parseErrors: string[] = [];

    for (let index = startIndex; index < lines.length; index++) {
      const rowNumber = index + 1;
      const [fullName = '', contactEmail = '', phoneNumber = '', roleToken = '', departmentToken = ''] = lines[index]
        .split(',')
        .map((part) => part.trim());

      if (!fullName || !contactEmail) {
        parseErrors.push(`Row ${rowNumber}: full name and email are required.`);
        continue;
      }

      const role =
        roles.find((item) => item.id === roleToken) ||
        roles.find((item) => normalizeToken(item.roleName) === normalizeToken(roleToken));
      const department =
        departments.find((item) => item.id === departmentToken) ||
        departments.find((item) => normalizeToken(item.departmentName) === normalizeToken(departmentToken));

      if (roleToken && !role) {
        parseErrors.push(`Row ${rowNumber}: role not found: ${roleToken}`);
        continue;
      }
      if (departmentToken && !department) {
        parseErrors.push(`Row ${rowNumber}: department not found: ${departmentToken}`);
        continue;
      }

      users.push({
        fullName,
        contactEmail,
        phoneNumber,
        roleId: role?.id,
        roleName: role?.roleName,
        departmentId: department?.id,
        requestSource: 'excel_import',
      });
    }

    if (users.length === 0) {
      setErrorMessage(parseErrors.join(' '));
      return;
    }

    try {
      const response = await usersAPI.createRequests({
        requestSource: 'excel_import',
        users,
      });
      setBatchText('');
      setShowForm(false);
      const createdCount = Number(response?.data?.count ?? users.length);
      const failureCount = Number(response?.data?.failureCount ?? parseErrors.length);
      setSuccessMessage(
        `Created ${createdCount} tenant user request${createdCount !== 1 ? 's' : ''}` +
          (failureCount > 0 ? `, with ${failureCount} row error${failureCount !== 1 ? 's' : ''}.` : '.'),
      );
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error creating batch users:', error);
      const parsePrefix = parseErrors.length > 0 ? `${parseErrors.join(' ')} ` : '';
      setErrorMessage(
        `${parsePrefix}${extractErrorMessage(error, 'Failed to create batch tenant user requests.')}`.trim(),
      );
    }
  };

  const handleSelfApproveRequest = async (requestId: string) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await usersAPI.selfApproveRequest(requestId, {
        reviewedBy: currentUser?.userId,
        reviewedByEmail: currentUser?.email,
      });
      setSuccessMessage('Tenant user request self-approved. User is now invited and can be activated.');
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error self-approving user request:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to self-approve tenant user request.'));
    }
  };

  const handleActivateUser = async (userId: string) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await usersAPI.activate(userId, {
        reviewedBy: currentUser?.userId,
        reviewedByEmail: currentUser?.email,
      });
      setSuccessMessage('Tenant user activated.');
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error activating user:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to activate tenant user.'));
    }
  };

  const handleDeactivateUser = async (userId: string) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await usersAPI.deactivate(userId, {
        reviewedBy: currentUser?.userId,
        reviewedByEmail: currentUser?.email,
      });
      setSuccessMessage('Tenant user deactivated.');
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error deactivating user:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to deactivate tenant user.'));
    }
  };

  const handleSuspendUser = async (userId: string) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await usersAPI.suspend(userId, {
        reviewedBy: currentUser?.userId,
        reviewedByEmail: currentUser?.email,
      });
      setSuccessMessage('Tenant user suspended.');
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error suspending user:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to suspend tenant user.'));
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    try {
      await usersAPI.delete(userId);
      loadTenantData(companyCode);
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  const handleManageUser = async (userId: string) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const response = await usersAPI.getById(userId);
      const user = response.data as User;
      setManagingUserId(userId);
      setManageForm({
        fullName: user.fullName || '',
        phoneNumber: user.phoneNumber || '',
        roleIds: user.roleIds || [],
        departmentIds: user.departmentIds || [],
      });
    } catch (error) {
      console.error('Error loading user details:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to load user details.'));
    }
  };

  const toggleSelection = (
    values: string[],
    value: string,
    setter: (next: string[]) => void,
  ) => {
    setter(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  };

  const handleSaveManagedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingUserId) return;
    setSavingUser(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await usersAPI.update(managingUserId, {
        fullName: manageForm.fullName,
        phoneNumber: manageForm.phoneNumber,
        roleIds: manageForm.roleIds,
        departmentIds: manageForm.departmentIds,
      });
      setSuccessMessage('User access assignments updated.');
      setManagingUserId(null);
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error updating user assignments:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to update user assignments.'));
    } finally {
      setSavingUser(false);
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await tenantAPI.createDepartment({
        departmentName: newDepartmentName,
        parentId: newDepartmentParentId || undefined,
      });
      setNewDepartmentName('');
      setNewDepartmentParentId('');
      setSuccessMessage('Department created.');
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error creating department:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to create department.'));
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await tenantAPI.createRole({
        roleName: newRoleName,
        roleType: newRoleType,
      });
      setNewRoleName('');
      setNewRoleType('custom');
      setSuccessMessage('Role created.');
      await loadTenantData(companyCode);
    } catch (error) {
      console.error('Error creating role:', error);
      setErrorMessage(extractErrorMessage(error, 'Failed to create role.'));
    }
  };

  /* ── Tab content renderers ── */

  const renderUsers = () => (
    <div className="to-card" data-bleed="true">
      <div className="to-card__header">
        <div>
          <h3 className="to-card__title">Users</h3>
          <p className="to-card__sub">{users.length} user{users.length !== 1 ? 's' : ''} in this tenant</p>
        </div>
        <button
          className="to-btn"
          data-variant={showForm ? 'ghost' : 'accent'}
          data-size="sm"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? <>{Icon.x} Cancel</> : <>{Icon.plus} Add User</>}
        </button>
      </div>

      {showForm && (
        <div className="to-card__body" style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}>
          <div className="to-tabs" style={{ marginBottom: 'var(--s-3)' }}>
            <button
              className={`to-tab ${createMode === 'single' ? 'is-active' : ''}`}
              onClick={() => setCreateMode('single')}
              type="button"
            >
              Single Request
            </button>
            <button
              className={`to-tab ${createMode === 'batch' ? 'is-active' : ''}`}
              onClick={() => setCreateMode('batch')}
              type="button"
            >
              Batch Insert
            </button>
          </div>

          {createMode === 'single' ? (
            <form onSubmit={handleCreateUser}>
              <div className="to-row" style={{ flexWrap: 'wrap' }}>
                <div className="to-field" style={{ minWidth: 200 }}>
                  <label className="to-label">Full Name *</label>
                  <input className="to-input" required value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} />
                </div>
                <div className="to-field" style={{ minWidth: 220 }}>
                  <label className="to-label">Contact Email *</label>
                  <input className="to-input" type="email" required value={formData.contactEmail}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })} />
                </div>
                <div className="to-field" style={{ minWidth: 180 }}>
                  <label className="to-label">Phone Number</label>
                  <input className="to-input" value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })} />
                </div>
              </div>
              <div className="to-row" style={{ flexWrap: 'wrap' }}>
                <div className="to-field" style={{ minWidth: 160 }}>
                  <label className="to-label">Role</label>
                  <select className="to-select" value={formData.roleId}
                    onChange={(e) => {
                      const role = roles.find((item) => item.id === e.target.value);
                      setFormData({
                        ...formData,
                        roleId: e.target.value,
                        roleName: role?.roleName || '',
                      });
                    }}>
                    <option value="">-- Select --</option>
                    {roles.map((role) => (<option key={role.id} value={role.id}>{role.roleName}</option>))}
                  </select>
                </div>
                <div className="to-field" style={{ minWidth: 200 }}>
                  <label className="to-label">Department</label>
                  <select className="to-select" value={formData.departmentId}
                    onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}>
                    <option value="">-- Select --</option>
                    {departments.map((d) => (<option key={d.id} value={d.id}>{d.departmentName}</option>))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                <button type="submit" className="to-btn" data-variant="primary">
                  {Icon.plus} Create Request
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCreateBatchUsers}>
              <div className="to-field">
                <label className="to-label">Batch Rows</label>
                <textarea
                  className="to-input"
                  rows={8}
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  placeholder={'Full Name, Email, Phone, Role, Department\nNorton Yuen, norton@example.com, 91234567, Engineer, Laboratory'}
                  style={{ minHeight: 180, resize: 'vertical' }}
                />
                <p className="to-card__sub" style={{ marginTop: 8 }}>
                  Use one row per user: <code>Full Name, Email, Phone, Role, Department</code>.
                </p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                <button type="submit" className="to-btn" data-variant="primary">
                  {Icon.plus} Create Batch Requests
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="to-empty" style={{ color: 'var(--c-danger)', borderBottom: '1px solid var(--border)' }}>
          {errorMessage}
        </div>
      )}
      {successMessage && (
        <div className="to-empty" style={{ color: 'var(--c-success)', borderBottom: '1px solid var(--border)' }}>
          {successMessage}
        </div>
      )}

      {managingUserId && (
        <form
          onSubmit={handleSaveManagedUser}
          className="to-card__body"
          style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}
        >
          <div className="to-card__header" style={{ padding: 0, marginBottom: 12 }}>
            <div>
              <h4 className="to-card__title" style={{ marginBottom: 4 }}>Manage User Access</h4>
              <p className="to-card__sub">Assign or revoke multiple roles and departments for this user.</p>
            </div>
            <button
              type="button"
              className="to-btn"
              data-variant="ghost"
              data-size="sm"
              onClick={() => setManagingUserId(null)}
            >
              {Icon.x} Close
            </button>
          </div>

          <div className="to-row" style={{ flexWrap: 'wrap' }}>
            <div className="to-field" style={{ minWidth: 220 }}>
              <label className="to-label">Full Name</label>
              <input
                className="to-input"
                value={manageForm.fullName}
                onChange={(e) => setManageForm((current) => ({ ...current, fullName: e.target.value }))}
              />
            </div>
            <div className="to-field" style={{ minWidth: 220 }}>
              <label className="to-label">Phone Number</label>
              <input
                className="to-input"
                value={manageForm.phoneNumber}
                onChange={(e) => setManageForm((current) => ({ ...current, phoneNumber: e.target.value }))}
              />
            </div>
          </div>

          <div className="to-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div className="to-field" style={{ minWidth: 280 }}>
              <label className="to-label">Assigned Roles</label>
              <div style={{ display: 'grid', gap: 8 }}>
                {roles.map((role) => (
                  <label key={role.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={manageForm.roleIds.includes(role.id)}
                      onChange={() =>
                        toggleSelection(manageForm.roleIds, role.id, (next) =>
                          setManageForm((current) => ({ ...current, roleIds: next })),
                        )
                      }
                    />
                    <span>{role.roleName}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="to-field" style={{ minWidth: 280 }}>
              <label className="to-label">Assigned Departments</label>
              <div style={{ display: 'grid', gap: 8 }}>
                {departments.map((department) => (
                  <label key={department.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={manageForm.departmentIds.includes(department.id)}
                      onChange={() =>
                        toggleSelection(manageForm.departmentIds, department.id, (next) =>
                          setManageForm((current) => ({ ...current, departmentIds: next })),
                        )
                      }
                    />
                    <span>{department.departmentName}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
            <button type="submit" className="to-btn" data-variant="primary" disabled={savingUser}>
              {savingUser ? 'Saving…' : 'Save Assignments'}
            </button>
          </div>
        </form>
      )}

      <div className="to-card__body" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 style={{ margin: 0, marginBottom: 12 }}>Pending Requests</h4>
        {userRequests.length > 0 ? (
          <div className="to-table-wrap">
            <table className="to-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th style={{ width: 150 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {userRequests.map((request) => (
                  <tr key={request.id}>
                    <td style={{ fontWeight: 600 }}>{request.fullName}</td>
                    <td>{request.email}</td>
                    <td>{request.roleName || <span style={{ color: 'var(--text-2)' }}>—</span>}</td>
                    <td>{request.department || <span style={{ color: 'var(--text-2)' }}>—</span>}</td>
                    <td><span className="to-badge" data-tone={statusTone(request.status)}>{request.status}</span></td>
                    <td>{new Date(request.createdAt).toLocaleString()}</td>
                    <td>
                      {request.status === 'pending' ? (
                        <button
                          className="to-btn"
                          data-variant="primary"
                          data-size="sm"
                          onClick={() => handleSelfApproveRequest(request.id)}
                        >
                          Self Approve
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-2)' }}>View only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="to-empty">No tenant user requests found.</div>
        )}
      </div>

      {users.length > 0 ? (
        <div className="to-table-wrap">
          <table className="to-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Status</th>
                <th style={{ width: 220 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim()}</td>
                  <td>{u.contactEmail || <span style={{ color: 'var(--text-2)' }}>—</span>}</td>
                  <td>{u.roleNames?.join(', ') || u.role || <span style={{ color: 'var(--text-2)' }}>—</span>}</td>
                  <td>{u.departmentNames?.join(', ') || u.department || <span style={{ color: 'var(--text-2)' }}>—</span>}</td>
                  <td><span className="to-badge" data-tone={statusTone(u.status)}>{u.status}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button
                        className="to-btn"
                        data-variant="ghost"
                        data-size="sm"
                        onClick={() => handleManageUser(u.id)}
                      >
                        Manage Access
                      </button>
                      {['invited', 'inactive', 'suspended'].includes(String(u.status || '').toLowerCase()) && (
                        <button
                          className="to-btn"
                          data-variant="primary"
                          data-size="sm"
                          onClick={() => handleActivateUser(u.id)}
                        >
                          Activate
                        </button>
                      )}
                      {String(u.status || '').toLowerCase() === 'active' && (
                        <>
                          <button
                            className="to-btn"
                            data-variant="ghost"
                            data-size="sm"
                            onClick={() => handleDeactivateUser(u.id)}
                          >
                            Deactivate
                          </button>
                          <button
                            className="to-btn"
                            data-variant="ghost"
                            data-size="sm"
                            onClick={() => handleSuspendUser(u.id)}
                          >
                            Suspend
                          </button>
                        </>
                      )}
                      <button className="to-btn to-icon-btn" data-variant="ghost" data-size="sm"
                        onClick={() => handleDeleteUser(u.id)} title="Delete user"
                        style={{ color: 'var(--c-danger)' }}>
                        {Icon.trash}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="to-empty">No users found in this tenant.</div>
      )}
    </div>
  );

  const renderDepartments = () => (
    <div className="to-card" data-bleed="true">
      <div className="to-card__header">
        <div>
          <h3 className="to-card__title">Departments</h3>
          <p className="to-card__sub">{departments.length} department{departments.length !== 1 ? 's' : ''}</p>
        </div>
      </div>
      <form
        onSubmit={handleCreateDepartment}
        className="to-card__body"
        style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}
      >
        <div className="to-row" style={{ flexWrap: 'wrap' }}>
          <div className="to-field" style={{ minWidth: 220 }}>
            <label className="to-label">Department Name</label>
            <input
              className="to-input"
              required
              value={newDepartmentName}
              onChange={(e) => setNewDepartmentName(e.target.value)}
            />
          </div>
          <div className="to-field" style={{ minWidth: 220 }}>
            <label className="to-label">Parent Department</label>
            <select
              className="to-select"
              value={newDepartmentParentId}
              onChange={(e) => setNewDepartmentParentId(e.target.value)}
            >
              <option value="">None</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.departmentName}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="to-btn" data-variant="primary">
            {Icon.plus} Add Department
          </button>
        </div>
      </form>
      {departments.length > 0 ? (
        <div className="to-table-wrap">
          <table className="to-table">
            <thead>
              <tr>
                <th>Department Name</th>
                <th>Parent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 600 }}>{d.departmentName}</td>
                  <td>{departments.find((parent) => parent.id === d.parentId)?.departmentName || '—'}</td>
                  <td><span className="to-badge" data-tone={statusTone(d.status)}>{d.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="to-empty">No departments found.</div>
      )}
    </div>
  );

  const renderRoles = () => (
    <div className="to-card" data-bleed="true">
      <div className="to-card__header">
        <div>
          <h3 className="to-card__title">Roles</h3>
          <p className="to-card__sub">{roles.length} role{roles.length !== 1 ? 's' : ''}</p>
        </div>
      </div>
      <form
        onSubmit={handleCreateRole}
        className="to-card__body"
        style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}
      >
        <div className="to-row" style={{ flexWrap: 'wrap' }}>
          <div className="to-field" style={{ minWidth: 240 }}>
            <label className="to-label">Role Name</label>
            <input
              className="to-input"
              required
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
            />
          </div>
          <div className="to-field" style={{ minWidth: 180 }}>
            <label className="to-label">Role Type</label>
            <select
              className="to-select"
              value={newRoleType}
              onChange={(e) => setNewRoleType(e.target.value === 'system' ? 'system' : 'custom')}
            >
              <option value="custom">custom</option>
              <option value="system">system</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="to-btn" data-variant="primary">
            {Icon.plus} Add Role
          </button>
        </div>
      </form>
      {roles.length > 0 ? (
        <div className="to-table-wrap">
          <table className="to-table">
            <thead>
              <tr>
                <th>Role Name</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600 }}>{r.roleName}</td>
                  <td><span className="to-badge" data-tone={roleBadgeTone(r.roleType)}>{r.roleType}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="to-empty">No roles found.</div>
      )}
    </div>
  );

  const renderSettings = () => (
    <div className="to-card">
      <div className="to-card__header">
        <h3 className="to-card__title">Company Settings</h3>
      </div>
      {settings ? (
        <div className="to-card__body">
          <div className="to-stats">
            <div className="to-stat">
              <p className="to-stat__label">Company Code</p>
              <p className="to-stat__value" data-color="primary">{settings.companyCode}</p>
            </div>
            <div className="to-stat">
              <p className="to-stat__label">Max Accounts</p>
              <p className="to-stat__value" data-color="accent">{settings.maxAccountNo}</p>
            </div>
            <div className="to-stat">
              <p className="to-stat__label">Active Users</p>
              <p className="to-stat__value" data-color="primary">{settings.activeUserCount ?? 0}</p>
            </div>
            <div className="to-stat">
              <p className="to-stat__label">Remaining Active Quota</p>
              <p className="to-stat__value" data-color="warn">{settings.remainingActiveQuota ?? settings.maxAccountNo}</p>
            </div>
            <div className="to-stat">
              <p className="to-stat__label">Timezone</p>
              <p className="to-stat__value">{settings.defaultTimezone}</p>
            </div>
            <div className="to-stat">
              <p className="to-stat__label">Locale</p>
              <p className="to-stat__value">{settings.defaultLocale}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="to-empty">No settings available.</div>
      )}
    </div>
  );

  const tabs: { key: Tab; label: string }[] = [
    { key: 'users', label: 'Users' },
    { key: 'departments', label: 'Departments' },
    { key: 'roles', label: 'Roles' },
    { key: 'settings', label: 'Settings' },
  ];

  /* ── Render ── */
  return (
    <div className="to-page">
      {/* ── Page Header ── */}
      <div className="to-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 'var(--r-12)', background: 'var(--c-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            {Icon.users}
          </div>
          <div>
            <h1 className="to-page-title">Tenant Management</h1>
            <p className="to-page-sub">
              {embedded ? `Company: ${companyCode}` : 'Manage users, departments, and roles'}
            </p>
          </div>
        </div>

        {!embedded && (
          <div className="to-field" style={{ margin: 0, minWidth: 170 }}>
            <label className="to-label">Company</label>
            <select
              className="to-select"
              value={companyCode}
              onChange={(e) => setCompanyCodeState(e.target.value)}
            >
              <option value="ONE">Company ONE</option>
              <option value="GDC">Company GDC</option>
            </select>
          </div>
        )}
      </div>

      {/* ── Stats Row ── */}
      <div className="to-stats">
        <div className="to-stat">
          <p className="to-stat__label">Total Users</p>
          <p className="to-stat__value" data-color="accent">{users.length}</p>
        </div>
        <div className="to-stat">
          <p className="to-stat__label">Active Users</p>
          <p className="to-stat__value" data-color="primary">
            {settings?.activeUserCount ??
              users.filter((user) => user.isActive || user.status?.toLowerCase() === 'active').length}
          </p>
        </div>
        <div className="to-stat">
          <p className="to-stat__label">Pending Requests</p>
          <p className="to-stat__value" data-color="warn">
            {userRequests.filter((request) => request.status?.toLowerCase() === 'pending').length}
          </p>
        </div>
        <div className="to-stat">
          <p className="to-stat__label">Departments</p>
          <p className="to-stat__value" data-color="primary">{departments.length}</p>
        </div>
        <div className="to-stat">
          <p className="to-stat__label">Remaining Quota</p>
          <p className="to-stat__value" data-color="warn">
            {settings?.remainingActiveQuota ?? '—'}
          </p>
        </div>
      </div>

      {/* ── Loading ── */}
      {loading && (
        <div className="to-loading">
          <span className="to-spinner" />
          Loading tenant data…
        </div>
      )}

      {/* ── Tabs ── */}
      {!loading && (
        <>
          <div className="to-tabs" style={{ marginBottom: 'var(--s-4)' }}>
            {tabs.map((t) => (
              <button
                key={t.key}
                className={`to-tab ${activeTab === t.key ? 'is-active' : ''}`}
                onClick={() => setActiveTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* ── Tab content ── */}
          {activeTab === 'users' && renderUsers()}
          {activeTab === 'departments' && renderDepartments()}
          {activeTab === 'roles' && renderRoles()}
          {activeTab === 'settings' && renderSettings()}
        </>
      )}
    </div>
  );
}
