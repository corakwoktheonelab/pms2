/* central-admin.tsx
 * Central Admin Console for managing tenant database connections and users.
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 3.4, 3.5
 */
import React, { useEffect, useMemo, useState } from 'react';

import { centralAdminAPI } from '@/lib/api';

type TenantSummary = {
  tenantId: string;
  tenantCode: string;
  tenantSeq?: number | null;
  tenantDisplayId: string;
  companyName: string | null;
  companyLocalName?: string | null;
  contactPersonName?: string | null;
  contactEmail?: string | null;
  registrationPlan?: string | null;
  maxAccounts?: number | null;
  registryStatus?: string | null;
  hasEndpoint: boolean;
  endpointStatus?: 'active' | 'draining' | 'disabled' | null;
  status?: string | null;
  dbHost: string;
  dbPort: number | null;
  dbName: string;
  dbUser: string;
  userCount?: number | null;
};

type TenantUser = {
  id: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  role?: string;
  status?: string;
};

type JwtPayload = {
  companyCode?: string;
  accountType?: string;
  email?: string;
};

type Lang = 'zh-Hant' | 'en' | 'ja' | 'vi' | 'hi';

type Dict = Record<string, string>;

const I18N: Record<Lang, Dict> = {
  'zh-Hant': {
    loading: '載入中...',
    accessDenied: '沒有權限',
    accessDeniedHint: '此服務只允許 companyCode=ADMIN 且 accountType=central_admin 使用。',
    title: '中央租戶管理控制台',
    signedInAs: '登入帳號',
    listTitle: '租戶清單',
    tenantIdLabel: '租戶 ID',
    tenantCodeLabel: '公司代碼',
    companyLabel: '公司名稱',
    userCountLabel: '使用者數',
    registryStatusLabel: 'Registry 狀態',
    connectionTitle: '租戶資料庫連線',
    dbHost: 'DB Host / IP',
    dbPort: 'DB Port',
    dbName: 'DB Name',
    dbUser: 'DB User',
    dbPassword: 'DB Password',
    dbPasswordHint: '留空代表維持原密碼',
    endpointStatus: '端點狀態',
    statusActive: 'active',
    statusDraining: 'draining',
    saveAndTest: '儲存並測試連線',
    saving: '儲存中...',
    usersTitle: '租戶使用者',
    userId: 'ID',
    userName: '名稱',
    userRole: '角色',
    userStatus: '狀態',
    noUsers: '此租戶目前沒有使用者資料。',
    msgLoadTenantsFailed: '讀取租戶清單失敗',
    msgLoadUsersFailed: '讀取租戶使用者失敗',
    msgSaveFailed: '儲存失敗',
    msgSaveSuccess: '已儲存並完成連線測試',
    endpointMissing: '尚未建立 tenant_db_endpoint',
    endpointMissingStatus: 'endpoint missing',
    endpointMissingHint: '此租戶目前只有 registry 記錄為 active，尚未建立 tenant_db_endpoint 連線設定。可直接在下方填寫並儲存來建立端點。',
  },
  en: {
    loading: 'Loading...',
    accessDenied: 'Access denied',
    accessDeniedHint:
      'This service is available only for companyCode=ADMIN with accountType=central_admin.',
    title: 'Central Tenant Management Console',
    signedInAs: 'Signed in as',
    listTitle: 'Tenant List',
    tenantIdLabel: 'Tenant ID',
    tenantCodeLabel: 'Company Code',
    companyLabel: 'Company',
    userCountLabel: 'Users',
    registryStatusLabel: 'Registry Status',
    connectionTitle: 'Tenant DB Connection',
    dbHost: 'DB Host / IP',
    dbPort: 'DB Port',
    dbName: 'DB Name',
    dbUser: 'DB User',
    dbPassword: 'DB Password',
    dbPasswordHint: 'Leave blank to keep current password',
    endpointStatus: 'Endpoint Status',
    statusActive: 'active',
    statusDraining: 'draining',
    saveAndTest: 'Save + Test Connection',
    saving: 'Saving...',
    usersTitle: 'Tenant Users',
    userId: 'ID',
    userName: 'Name',
    userRole: 'Role',
    userStatus: 'Status',
    noUsers: 'No users found for this tenant.',
    msgLoadTenantsFailed: 'Failed to load tenants',
    msgLoadUsersFailed: 'Failed to load tenant users',
    msgSaveFailed: 'Save failed',
    msgSaveSuccess: 'Saved and tested successfully',
    endpointMissing: 'No tenant_db_endpoint record yet',
    endpointMissingStatus: 'endpoint missing',
    endpointMissingHint: 'This tenant is active in the registry, but no tenant_db_endpoint connection record exists yet. Fill the fields below and save to create it.',
  },
  ja: {
    loading: '読み込み中...',
    accessDenied: 'アクセス拒否',
    accessDeniedHint:
      'このサービスは companyCode=ADMIN かつ accountType=central_admin のみ利用できます。',
    title: '中央テナント管理コンソール',
    signedInAs: 'ログイン中',
    listTitle: 'テナント一覧',
    tenantIdLabel: 'テナント ID',
    tenantCodeLabel: '会社コード',
    companyLabel: '会社名',
    userCountLabel: 'ユーザー数',
    registryStatusLabel: 'Registry 状態',
    connectionTitle: 'テナントDB接続',
    dbHost: 'DB Host / IP',
    dbPort: 'DB Port',
    dbName: 'DB Name',
    dbUser: 'DB User',
    dbPassword: 'DB Password',
    dbPasswordHint: '空欄は現行パスワードを維持',
    endpointStatus: 'エンドポイント状態',
    statusActive: 'active',
    statusDraining: 'draining',
    saveAndTest: '保存して接続テスト',
    saving: '保存中...',
    usersTitle: 'テナントユーザー',
    userId: 'ID',
    userName: '名前',
    userRole: '役割',
    userStatus: '状態',
    noUsers: 'このテナントにはユーザーがありません。',
    msgLoadTenantsFailed: 'テナント情報の取得に失敗しました',
    msgLoadUsersFailed: 'ユーザー一覧の取得に失敗しました',
    msgSaveFailed: '保存に失敗しました',
    msgSaveSuccess: '保存と接続テストに成功しました',
    endpointMissing: 'tenant_db_endpoint が未作成です',
    endpointMissingStatus: 'endpoint missing',
    endpointMissingHint: 'このテナントは registry では active ですが、tenant_db_endpoint 接続設定はまだありません。下の項目を入力して保存すると作成できます。',
  },
  vi: {
    loading: 'Đang tải...',
    accessDenied: 'Không có quyền',
    accessDeniedHint:
      'Dịch vụ này chỉ dành cho companyCode=ADMIN và accountType=central_admin.',
    title: 'Bảng điều khiển quản trị tenant trung tâm',
    signedInAs: 'Đăng nhập bởi',
    listTitle: 'Danh sách tenant',
    tenantIdLabel: 'Tenant ID',
    tenantCodeLabel: 'Mã công ty',
    companyLabel: 'Tên công ty',
    userCountLabel: 'Số người dùng',
    registryStatusLabel: 'Trạng thái registry',
    connectionTitle: 'Kết nối DB tenant',
    dbHost: 'DB Host / IP',
    dbPort: 'DB Port',
    dbName: 'DB Name',
    dbUser: 'DB User',
    dbPassword: 'DB Password',
    dbPasswordHint: 'Để trống để giữ mật khẩu hiện tại',
    endpointStatus: 'Trạng thái endpoint',
    statusActive: 'active',
    statusDraining: 'draining',
    saveAndTest: 'Lưu + Kiểm tra kết nối',
    saving: 'Đang lưu...',
    usersTitle: 'Người dùng tenant',
    userId: 'ID',
    userName: 'Tên',
    userRole: 'Vai trò',
    userStatus: 'Trạng thái',
    noUsers: 'Không có người dùng trong tenant này.',
    msgLoadTenantsFailed: 'Không thể tải danh sách tenant',
    msgLoadUsersFailed: 'Không thể tải danh sách người dùng tenant',
    msgSaveFailed: 'Lưu thất bại',
    msgSaveSuccess: 'Đã lưu và kiểm tra kết nối thành công',
    endpointMissing: 'Chưa có bản ghi tenant_db_endpoint',
    endpointMissingStatus: 'endpoint missing',
    endpointMissingHint: 'Tenant này đang active trong registry nhưng chưa có bản ghi kết nối tenant_db_endpoint. Có thể nhập thông tin bên dưới rồi lưu để tạo endpoint.',
  },
  hi: {
    loading: 'लोड हो रहा है...',
    accessDenied: 'प्रवेश निषिद्ध',
    accessDeniedHint:
      'यह सेवा केवल companyCode=ADMIN और accountType=central_admin के लिए उपलब्ध है।',
    title: 'केंद्रीय टेनेंट प्रबंधन कंसोल',
    signedInAs: 'लॉगिन उपयोगकर्ता',
    listTitle: 'टेनेंट सूची',
    tenantIdLabel: 'टेनेंट ID',
    tenantCodeLabel: 'कंपनी कोड',
    companyLabel: 'कंपनी',
    userCountLabel: 'उपयोगकर्ता',
    registryStatusLabel: 'रजिस्ट्री स्थिति',
    connectionTitle: 'टेनेंट DB कनेक्शन',
    dbHost: 'DB Host / IP',
    dbPort: 'DB Port',
    dbName: 'DB Name',
    dbUser: 'DB User',
    dbPassword: 'DB Password',
    dbPasswordHint: 'खाली छोड़ें तो पुराना पासवर्ड बना रहेगा',
    endpointStatus: 'एंडपॉइंट स्थिति',
    statusActive: 'active',
    statusDraining: 'draining',
    saveAndTest: 'सेव + कनेक्शन टेस्ट',
    saving: 'सेव हो रहा है...',
    usersTitle: 'टेनेंट उपयोगकर्ता',
    userId: 'ID',
    userName: 'नाम',
    userRole: 'भूमिका',
    userStatus: 'स्थिति',
    noUsers: 'इस टेनेंट में कोई उपयोगकर्ता नहीं मिला।',
    msgLoadTenantsFailed: 'टेनेंट सूची लोड नहीं हो पाई',
    msgLoadUsersFailed: 'टेनेंट उपयोगकर्ता लोड नहीं हो पाए',
    msgSaveFailed: 'सेव विफल',
    msgSaveSuccess: 'सेव और कनेक्शन टेस्ट सफल',
    endpointMissing: 'tenant_db_endpoint रिकॉर्ड अभी नहीं है',
    endpointMissingStatus: 'endpoint missing',
    endpointMissingHint: 'यह टेनेंट registry में active है, लेकिन tenant_db_endpoint कनेक्शन रिकॉर्ड अभी बना नहीं है। नीचे जानकारी भरकर सेव करने से endpoint बनाया जा सकता है।',
  },
};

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

function normalizeLang(raw: string | null | undefined): Lang {
  if (!raw) return 'zh-Hant';
  if (raw.startsWith('zh')) return 'zh-Hant';
  if (raw.startsWith('ja')) return 'ja';
  if (raw.startsWith('vi')) return 'vi';
  if (raw.startsWith('hi')) return 'hi';
  return 'en';
}

function normalizeTheme(raw: string | null | undefined): 'light' | 'dark' {
  const v = String(raw || '').toLowerCase();
  return v.includes('dark') ? 'dark' : 'light';
}

export default function CentralAdminPage() {
  const [payload, setPayload] = useState<JwtPayload | null>(null);
  const [authToken, setAuthToken] = useState('');
  const [lang, setLang] = useState<Lang>('zh-Hant');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [tenantUsers, setTenantUsers] = useState<TenantUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    dbHost: '',
    dbPort: '',
    dbName: '',
    dbUser: '',
    dbPassword: '',
    status: 'active' as 'active' | 'draining',
  });

  const text = I18N[lang];

  const isAuthorized = useMemo(() => {
    return (
      String(payload?.companyCode || '').toUpperCase() === 'ADMIN' &&
      String(payload?.accountType || '').toLowerCase() === 'central_admin'
    );
  }, [payload]);

  const selectedTenant = useMemo(
    () => tenants.find((tenant) => tenant.tenantId === selectedTenantId) || null,
    [selectedTenantId, tenants],
  );

  useEffect(() => {
    const token = localStorage.getItem('authToken') || localStorage.getItem('access_token') || '';
    setAuthToken(token);
    setPayload(parseJwtPayload(token));
    setLang(normalizeLang(document.documentElement.lang || 'zh-Hant'));
    setTheme(normalizeTheme(document.documentElement.dataset.theme));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data || {};

      if (data.type === 'theone:service' && data.action === 'auth') {
        const incoming = data.payload || {};
        const token = incoming.token;
        if (token) {
          localStorage.setItem('authToken', token);
          localStorage.setItem('access_token', token);
          sessionStorage.setItem('access_token', token);
          setAuthToken(token);
          const parsed = parseJwtPayload(token);
          if (parsed) setPayload(parsed);
        }
      }

      if (data.type === 'theone:lang' && data.lang) {
        setLang(normalizeLang(data.lang));
      }

      if (data.type === 'theone:theme' && data.theme) {
        setTheme(normalizeTheme(data.theme));
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const updateFormFromTenant = (tenant: TenantSummary) => {
    setForm((prev) => ({
      ...prev,
      dbHost: tenant.dbHost || '',
      dbPort: tenant.dbPort != null ? String(tenant.dbPort) : '',
      dbName: tenant.dbName || '',
      dbUser: tenant.dbUser || '',
      status: tenant.endpointStatus === 'draining' ? 'draining' : 'active',
      dbPassword: '',
    }));
  };

  const loadTenants = async () => {
    setLoading(true);
    setMessage('');
    try {
      const response = await centralAdminAPI.listTenants();
      const list = Array.isArray(response.data) ? (response.data as TenantSummary[]) : [];
      setTenants(list);

      if (list.length > 0) {
        const nextTenantId =
          (selectedTenantId && list.some((item) => item.tenantId === selectedTenantId) ? selectedTenantId : '') ||
          list[0].tenantId;
        setSelectedTenantId(nextTenantId);
        const selected = list.find((item) => item.tenantId === nextTenantId) || list[0];
        updateFormFromTenant(selected);
      } else {
        setSelectedTenantId('');
        setTenantUsers([]);
      }
    } catch (error: any) {
      setMessage(error?.response?.data?.message || text.msgLoadTenantsFailed);
    } finally {
      setLoading(false);
    }
  };

  const loadTenantUsers = async (tenantId: string) => {
    setMessage('');
    try {
      const response = await centralAdminAPI.listTenantUsers(tenantId);
      setTenantUsers(response.data || []);
    } catch (error: any) {
      setTenantUsers([]);
      setMessage(error?.response?.data?.message || text.msgLoadUsersFailed);
    }
  };

  useEffect(() => {
    if (!isAuthorized) return;
    void loadTenants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken, isAuthorized, lang]);

  useEffect(() => {
    if (!selectedTenant?.tenantId || !isAuthorized) return;
    void loadTenantUsers(selectedTenant.tenantId);
  }, [selectedTenant, authToken, isAuthorized]);

  const onSelectTenant = (tenantId: string) => {
    setSelectedTenantId(tenantId);
    const selected = tenants.find((item) => item.tenantId === tenantId);
    if (!selected) return;
    updateFormFromTenant(selected);
  };

  const onSave = async () => {
    if (!selectedTenant?.tenantId) return;
    setSaving(true);
    setMessage('');
    try {
      const dbPort = Number.parseInt(form.dbPort, 10);
      await centralAdminAPI.updateTenantConnection(selectedTenant.tenantId, {
        dbHost: form.dbHost.trim() || undefined,
        dbPort: Number.isFinite(dbPort) ? dbPort : undefined,
        dbName: form.dbName.trim() || undefined,
        dbUser: form.dbUser.trim() || undefined,
        dbPassword: form.dbPassword || undefined,
        status: form.status,
      });

      await centralAdminAPI.testTenantConnection(selectedTenant.tenantId, {
        dbPassword: form.dbPassword || undefined,
      });

      setMessage(text.msgSaveSuccess);
      await loadTenants();
      await loadTenantUsers(selectedTenant.tenantId);
    } catch (error: any) {
      setMessage(error?.response?.data?.message || text.msgSaveFailed);
    } finally {
      setSaving(false);
    }
  };

  if (!payload) {
    return <div className="to-page">{text.loading}</div>;
  }

  if (!isAuthorized) {
    return (
      <div className="to-page">
        <div className="to-card">
          <div className="to-card__body">
            <h2 className="to-page-title">{text.accessDenied}</h2>
            <p className="to-page-sub">{text.accessDeniedHint}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="to-page central-admin-page">
      <div className="to-page-header">
        <div>
          <h1 className="to-page-title">{text.title}</h1>
          <p className="to-page-sub">
            {text.signedInAs}: {payload.email}
          </p>
        </div>
      </div>

      {message ? (
        <div className="to-card central-admin-message-card">
          <div className="to-card__body">
            <span className="to-badge" data-tone="info">
              {message}
            </span>
          </div>
        </div>
      ) : null}

      <div className="central-admin-grid">
        <section className="to-card">
          <div className="to-card__header">
            <h3 className="to-card__title">{text.listTitle}</h3>
            {loading ? <span className="to-page-sub">{text.loading}</span> : null}
          </div>
          <div className="to-card__body central-admin-tenant-list">
            {tenants.map((tenant) => (
              <button
                key={tenant.tenantId}
                type="button"
                className={`central-admin-tenant-item ${tenant.tenantId === selectedTenantId ? 'is-active' : ''}`}
                onClick={() => onSelectTenant(tenant.tenantId)}
              >
                <div className="central-admin-tenant-title">{tenant.companyName || tenant.tenantCode}</div>
                <div className="central-admin-tenant-sub">
                  {text.tenantIdLabel}: {tenant.tenantDisplayId}
                </div>
                <div className="central-admin-tenant-sub">
                  {text.tenantCodeLabel}: {tenant.tenantCode}
                </div>
                <div className="central-admin-tenant-sub">
                  {text.userCountLabel}: {tenant.userCount ?? 0}
                </div>
                <div className="central-admin-tenant-sub">
                  {tenant.hasEndpoint ? `${tenant.dbHost}:${tenant.dbPort}` : text.endpointMissing}
                </div>
                <span
                  className="to-badge"
                  data-tone={
                    !tenant.hasEndpoint
                      ? 'warn'
                      : tenant.endpointStatus === 'active'
                        ? 'success'
                        : 'warn'
                  }
                >
                  {tenant.hasEndpoint ? tenant.endpointStatus || '-' : text.endpointMissingStatus}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="to-card">
          <div className="to-card__header">
            <h3 className="to-card__title">{text.connectionTitle}</h3>
          </div>
          <div className="to-card__body">
            {selectedTenant ? (
              <div className="central-admin-meta-grid">
                <div className="central-admin-meta-item">
                  <span className="central-admin-meta-label">{text.tenantIdLabel}</span>
                  <strong>{selectedTenant.tenantDisplayId}</strong>
                </div>
                <div className="central-admin-meta-item">
                  <span className="central-admin-meta-label">{text.tenantCodeLabel}</span>
                  <strong>{selectedTenant.tenantCode}</strong>
                </div>
                <div className="central-admin-meta-item">
                  <span className="central-admin-meta-label">{text.companyLabel}</span>
                  <strong>{selectedTenant.companyName || '-'}</strong>
                </div>
                <div className="central-admin-meta-item">
                  <span className="central-admin-meta-label">{text.registryStatusLabel}</span>
                  <strong>{selectedTenant.registryStatus || '-'}</strong>
                </div>
              </div>
            ) : null}

            {selectedTenant && !selectedTenant.hasEndpoint ? (
              <div className="to-hint" style={{ marginBottom: '12px' }}>
                {text.endpointMissingHint}
              </div>
            ) : null}

            <div className="central-admin-form-grid">
              <div className="to-field">
                <label className="to-label">{text.dbHost}</label>
                <input
                  className="to-input"
                  value={form.dbHost}
                  onChange={(e) => setForm({ ...form, dbHost: e.target.value })}
                  disabled={!selectedTenant?.tenantId}
                />
              </div>
              <div className="to-field">
                <label className="to-label">{text.dbPort}</label>
                <input
                  className="to-input"
                  type="number"
                  value={form.dbPort}
                  onChange={(e) => setForm({ ...form, dbPort: e.target.value })}
                  disabled={!selectedTenant?.tenantId}
                />
              </div>
              <div className="to-field">
                <label className="to-label">{text.dbName}</label>
                <input
                  className="to-input"
                  value={form.dbName}
                  onChange={(e) => setForm({ ...form, dbName: e.target.value })}
                  disabled={!selectedTenant?.tenantId}
                />
              </div>
              <div className="to-field">
                <label className="to-label">{text.dbUser}</label>
                <input
                  className="to-input"
                  value={form.dbUser}
                  onChange={(e) => setForm({ ...form, dbUser: e.target.value })}
                  disabled={!selectedTenant?.tenantId}
                />
              </div>
              <div className="to-field central-admin-span-all">
                <label className="to-label">{text.dbPassword}</label>
                <input
                  className="to-input"
                  type="password"
                  value={form.dbPassword}
                  onChange={(e) => setForm({ ...form, dbPassword: e.target.value })}
                  disabled={!selectedTenant?.tenantId}
                />
                <div className="to-hint">{text.dbPasswordHint}</div>
              </div>
              <div className="to-field">
                <label className="to-label">{text.endpointStatus}</label>
                <select
                  className="to-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'draining' })}
                  disabled={!selectedTenant?.tenantId}
                >
                  <option value="active">{text.statusActive}</option>
                  <option value="draining">{text.statusDraining}</option>
                </select>
              </div>
            </div>

            <div className="central-admin-actions">
              <button
                type="button"
                className="to-btn"
                data-variant="primary"
                disabled={saving || !selectedTenant?.tenantId}
                onClick={onSave}
              >
                {saving ? text.saving : text.saveAndTest}
              </button>
            </div>

            <div className="central-admin-users-section">
              <h3 className="to-card__title">
                {text.usersTitle} ({selectedTenant?.tenantCode || '-'} · {tenantUsers.length})
              </h3>
              <div className="to-table-wrap">
                <table className="to-table">
                  <thead>
                    <tr>
                      <th>{text.userId}</th>
                      <th>{text.userName}</th>
                      <th>{text.userRole}</th>
                      <th>{text.userStatus}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenantUsers.map((user) => (
                      <tr key={user.id}>
                        <td>{user.id}</td>
                        <td>{user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || '-'}</td>
                        <td>{user.role || '-'}</td>
                        <td>{user.status || '-'}</td>
                      </tr>
                    ))}
                    {tenantUsers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="central-admin-empty-cell">
                          {text.noUsers}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
