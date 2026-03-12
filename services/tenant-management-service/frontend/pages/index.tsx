import React, { useState, useEffect, useCallback } from 'react';
import { usersAPI, tenantAPI, setCompanyCode } from '@/lib/api';
import { User, CreateUserPayload, TenantSettings, Department, Role } from '@/types';

type Tab = 'users' | 'departments' | 'roles' | 'settings';
type JwtPayload = {
  companyCode?: string;
  accountType?: string;
};

const SAMPLE_TENANTS = ['ECTEST', 'ONE', 'NHY'] as const;

/* ── helpers ── */
function statusTone(status: string): string {
  switch (status?.toLowerCase()) {
    case 'active':   return 'success';
    case 'inactive': return 'neutral';
    case 'locked':   return 'danger';
    default:         return 'neutral';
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
  const [settings, setSettings] = useState<TenantSettings | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [embedded, setEmbedded] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState<CreateUserPayload>({
    centralUserId: '',
    firstName: '',
    lastName: '',
    displayName: '',
    role: 'employee',
    departmentId: '',
  });

  /* ── Detect iframe embedding & auth ── */
  useEffect(() => {
    const isEmbedded = window.self !== window.top;
    setEmbedded(isEmbedded);

    const token = localStorage.getItem('access_token') || localStorage.getItem('authToken');
    const payload = parseJwtPayload(token);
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
      if (event.data.action === 'auth' && event.data.payload?.companyCode) {
        const payload = event.data.payload as JwtPayload;
        if (isCentralAdminPayload(payload)) {
          window.location.replace('/central-admin');
          return;
        }

        const normalizedMessageCode = normalizeTenantCompanyCode(payload.companyCode);
        if (normalizedMessageCode) {
          console.log('[Tenant Management] Received companyCode via postMessage:', payload.companyCode);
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
      const [usersRes, settingsRes, deptsRes, rolesRes] = await Promise.allSettled([
        usersAPI.getAll(),
        tenantAPI.getSettings(),
        tenantAPI.getDepartments(),
        tenantAPI.getRoles(),
      ]);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data);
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
    try {
      await usersAPI.create(formData);
      setFormData({ centralUserId: '', firstName: '', lastName: '', displayName: '', role: 'employee', departmentId: '' });
      setShowForm(false);
      loadTenantData(companyCode);
    } catch (error) {
      console.error('Error creating user:', error);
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
        <form onSubmit={handleCreateUser} className="to-card__body" style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}>
          <div className="to-row" style={{ flexWrap: 'wrap' }}>
            <div className="to-field" style={{ minWidth: 200 }}>
              <label className="to-label">Central User ID *</label>
              <input className="to-input" required value={formData.centralUserId}
                onChange={(e) => setFormData({ ...formData, centralUserId: e.target.value })} />
            </div>
            <div className="to-field" style={{ minWidth: 160 }}>
              <label className="to-label">First Name *</label>
              <input className="to-input" required value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} />
            </div>
            <div className="to-field" style={{ minWidth: 160 }}>
              <label className="to-label">Last Name</label>
              <input className="to-input" value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} />
            </div>
            <div className="to-field" style={{ minWidth: 160 }}>
              <label className="to-label">Display Name</label>
              <input className="to-input" value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })} />
            </div>
          </div>
          <div className="to-row" style={{ flexWrap: 'wrap' }}>
            <div className="to-field" style={{ minWidth: 160 }}>
              <label className="to-label">Role</label>
              <select className="to-select" value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}>
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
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
              {Icon.plus} Create User
            </button>
          </div>
        </form>
      )}

      {users.length > 0 ? (
        <div className="to-table-wrap">
          <table className="to-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Display Name</th>
                <th>Role</th>
                <th>Department</th>
                <th>Status</th>
                <th style={{ width: 70 }}></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.firstName} {u.lastName || ''}</td>
                  <td>{u.displayName || <span style={{ color: 'var(--text-2)' }}>—</span>}</td>
                  <td><span className="to-badge" data-tone={roleBadgeTone(u.role)}>{u.role}</span></td>
                  <td>{u.department || <span style={{ color: 'var(--text-2)' }}>—</span>}</td>
                  <td><span className="to-badge" data-tone={statusTone(u.status)}>{u.status}</span></td>
                  <td>
                    <button className="to-btn to-icon-btn" data-variant="ghost" data-size="sm"
                      onClick={() => handleDeleteUser(u.id)} title="Delete user"
                      style={{ color: 'var(--c-danger)' }}>
                      {Icon.trash}
                    </button>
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
      {departments.length > 0 ? (
        <div className="to-table-wrap">
          <table className="to-table">
            <thead>
              <tr>
                <th>Department Name</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 600 }}>{d.departmentName}</td>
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
          <p className="to-stat__label">Departments</p>
          <p className="to-stat__value" data-color="primary">{departments.length}</p>
        </div>
        <div className="to-stat">
          <p className="to-stat__label">Roles</p>
          <p className="to-stat__value" data-color="primary">{roles.length}</p>
        </div>
        <div className="to-stat">
          <p className="to-stat__label">Company</p>
          <p className="to-stat__value">{companyCode}</p>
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
