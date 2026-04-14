import React, { useEffect, useMemo, useRef, useState } from 'react';

import { authAPI, centralAdminAPI } from '@/lib/api';

type TenantEndpoint = {
  tenantCode: string;
  dbHost: string;
  dbPort: number;
  dbName: string;
  dbUser: string;
  status: 'active' | 'draining' | 'disabled';
};

type TenantUser = {
  id: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  role?: string;
  status?: string;
};

type SessionContextPayload = {
  user?: {
    id?: string;
    email?: string;
    companyCode?: string;
    accountType?: string;
  };
  role?: {
    displayRoleKey?: string;
    tenantRoleName?: string | null;
    permissions?: string[];
  };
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
    msgLoadTenantsFailed: '讀取租戶端點失敗',
    msgLoadUsersFailed: '讀取租戶使用者失敗',
    msgUsersInactive: '租戶狀態非 active，已略過使用者資料讀取',
    msgSaveFailed: '儲存失敗',
    msgSaveSuccess: '已儲存並完成連線測試',
  },
  en: {
    loading: 'Loading...',
    accessDenied: 'Access denied',
    accessDeniedHint:
      'This service is available only for companyCode=ADMIN with accountType=central_admin.',
    title: 'Central Tenant Management Console',
    signedInAs: 'Signed in as',
    listTitle: 'Tenant List',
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
    msgLoadTenantsFailed: 'Failed to load tenant endpoints',
    msgLoadUsersFailed: 'Failed to load tenant users',
    msgUsersInactive: 'Tenant is not active, user listing is skipped',
    msgSaveFailed: 'Save failed',
    msgSaveSuccess: 'Saved and tested successfully',
  },
  ja: {
    loading: '読み込み中...',
    accessDenied: 'アクセス拒否',
    accessDeniedHint:
      'このサービスは companyCode=ADMIN かつ accountType=central_admin のみ利用できます。',
    title: '中央テナント管理コンソール',
    signedInAs: 'ログイン中',
    listTitle: 'テナント一覧',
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
    msgUsersInactive: 'テナントが active ではないため、ユーザー取得をスキップしました',
    msgSaveFailed: '保存に失敗しました',
    msgSaveSuccess: '保存と接続テストに成功しました',
  },
  vi: {
    loading: 'Đang tải...',
    accessDenied: 'Không có quyền',
    accessDeniedHint:
      'Dịch vụ này chỉ dành cho companyCode=ADMIN và accountType=central_admin.',
    title: 'Bảng điều khiển quản trị tenant trung tâm',
    signedInAs: 'Đăng nhập bởi',
    listTitle: 'Danh sách tenant',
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
    msgLoadTenantsFailed: 'Không thể tải endpoint tenant',
    msgLoadUsersFailed: 'Không thể tải danh sách người dùng tenant',
    msgUsersInactive: 'Tenant không ở trạng thái active, đã bỏ qua tải danh sách người dùng',
    msgSaveFailed: 'Lưu thất bại',
    msgSaveSuccess: 'Đã lưu và kiểm tra kết nối thành công',
  },
  hi: {
    loading: 'लोड हो रहा है...',
    accessDenied: 'प्रवेश निषिद्ध',
    accessDeniedHint:
      'यह सेवा केवल companyCode=ADMIN और accountType=central_admin के लिए उपलब्ध है।',
    title: 'केंद्रीय टेनेंट प्रबंधन कंसोल',
    signedInAs: 'लॉगिन उपयोगकर्ता',
    listTitle: 'टेनेंट सूची',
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
    msgLoadTenantsFailed: 'टेनेंट एंडपॉइंट लोड नहीं हो पाए',
    msgLoadUsersFailed: 'टेनेंट उपयोगकर्ता लोड नहीं हो पाए',
    msgUsersInactive: 'टेनेंट active स्थिति में नहीं है, उपयोगकर्ता सूची लोड नहीं की गई',
    msgSaveFailed: 'सेव विफल',
    msgSaveSuccess: 'सेव और कनेक्शन टेस्ट सफल',
  },
};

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
  const [sessionContext, setSessionContext] = useState<SessionContextPayload | null>(null);
  const [sessionResolved, setSessionResolved] = useState(false);
  const lastTicketRef = useRef<string>('');
  const [lang, setLang] = useState<Lang>('zh-Hant');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [tenants, setTenants] = useState<TenantEndpoint[]>([]);
  const [selectedTenantCode, setSelectedTenantCode] = useState<string>('');
  const [tenantUsers, setTenantUsers] = useState<TenantUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    dbHost: '',
    dbPort: 5432,
    dbName: '',
    dbUser: '',
    dbPassword: '',
    status: 'active' as 'active' | 'draining',
  });

  const text = I18N[lang];

  const isAuthorized = useMemo(() => {
    return (
      String(sessionContext?.user?.companyCode || '').toUpperCase() === 'ADMIN' &&
      String(sessionContext?.user?.accountType || '').toLowerCase() === 'central_admin'
    );
  }, [sessionContext]);

  const loadSessionContext = async () => {
    try {
      const response = await authAPI.sessionContext();
      setSessionContext(response.data?.data || null);
    } catch {
      setSessionContext(null);
    } finally {
      setSessionResolved(true);
    }
  };

  useEffect(() => {
    setLang(normalizeLang(document.documentElement.lang || 'zh-Hant'));
    setTheme(normalizeTheme(document.documentElement.dataset.theme));
    void loadSessionContext();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const parentOrigin = (() => {
      try {
        return document.referrer ? new URL(document.referrer).origin : null;
      } catch {
        return null;
      }
    })();

    const onMessage = (event: MessageEvent) => {
      if (parentOrigin && event.origin !== parentOrigin) return;
      const data = event.data || {};

      if (data.type === 'theone:service' && data.action === 'auth') {
        const incoming = data.payload || {};
        const ticket = String(incoming.ticket || '').trim();
        if (ticket) {
          if (lastTicketRef.current === ticket) return;
          lastTicketRef.current = ticket;
          authAPI
            .exchange(ticket)
            .then(() => loadSessionContext())
            .catch(() => {
              // If exchange already succeeded earlier, fallback to current session cookie.
              void loadSessionContext();
            });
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

  const loadTenants = async () => {
    setLoading(true);
    setMessage('');
    try {
      const response = await centralAdminAPI.listTenants();
      const list = response.data as TenantEndpoint[];
      setTenants(list);

      if (list.length > 0) {
        const preserved = list.find((item) => item.tenantCode === selectedTenantCode);
        const preferred = preserved || list.find((item) => item.status === 'active') || list[0];
        const code = preferred.tenantCode;
        setSelectedTenantCode(code);
        const selected = list.find((item) => item.tenantCode === code) || preferred;
        setForm((prev) => ({
          ...prev,
          dbHost: selected.dbHost,
          dbPort: selected.dbPort,
          dbName: selected.dbName,
          dbUser: selected.dbUser,
          status: selected.status === 'draining' ? 'draining' : 'active',
          dbPassword: '',
        }));
      }
    } catch (error: any) {
      setMessage(error?.response?.data?.message || text.msgLoadTenantsFailed);
    } finally {
      setLoading(false);
    }
  };

  const loadTenantUsers = async (tenantCode: string) => {
    const selected = tenants.find((item) => item.tenantCode === tenantCode);
    if (selected && selected.status !== 'active') {
      setTenantUsers([]);
      setMessage(`${text.msgUsersInactive}: ${selected.status}`);
      return;
    }

    setMessage('');
    try {
      const response = await centralAdminAPI.listTenantUsers(tenantCode);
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
  }, [isAuthorized, lang]);

  useEffect(() => {
    if (!selectedTenantCode || !isAuthorized) return;
    void loadTenantUsers(selectedTenantCode);
  }, [selectedTenantCode, isAuthorized, tenants]);

  const onSelectTenant = (tenantCode: string) => {
    setSelectedTenantCode(tenantCode);
    const selected = tenants.find((item) => item.tenantCode === tenantCode);
    if (!selected) return;

    setForm((prev) => ({
      ...prev,
      dbHost: selected.dbHost,
      dbPort: selected.dbPort,
      dbName: selected.dbName,
      dbUser: selected.dbUser,
      status: selected.status === 'draining' ? 'draining' : 'active',
      dbPassword: '',
    }));
  };

  const onSave = async () => {
    if (!selectedTenantCode) return;
    setSaving(true);
    setMessage('');
    try {
      await centralAdminAPI.updateTenantConnection(selectedTenantCode, {
        dbHost: form.dbHost,
        dbPort: Number(form.dbPort),
        dbName: form.dbName,
        dbUser: form.dbUser,
        dbPassword: form.dbPassword || undefined,
        status: form.status,
      });

      await centralAdminAPI.testTenantConnection(selectedTenantCode, {
        dbPassword: form.dbPassword || undefined,
      });

      setMessage(text.msgSaveSuccess);
      await loadTenants();
      await loadTenantUsers(selectedTenantCode);
    } catch (error: any) {
      setMessage(error?.response?.data?.message || text.msgSaveFailed);
    } finally {
      setSaving(false);
    }
  };

  if (!sessionResolved) {
    return <div className="to-page">{text.loading}</div>;
  }

  if (!sessionContext || !isAuthorized) {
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
            {text.signedInAs}: {sessionContext.user?.email || '-'}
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
                key={tenant.tenantCode}
                type="button"
                className={`central-admin-tenant-item ${tenant.tenantCode === selectedTenantCode ? 'is-active' : ''}`}
                onClick={() => onSelectTenant(tenant.tenantCode)}
              >
                <div className="central-admin-tenant-title">{tenant.tenantCode}</div>
                <div className="central-admin-tenant-sub">
                  {tenant.dbHost}:{tenant.dbPort}
                </div>
                <span className="to-badge" data-tone={tenant.status === 'active' ? 'success' : 'warn'}>
                  {tenant.status}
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
            <div className="central-admin-form-grid">
              <div className="to-field">
                <label className="to-label">{text.dbHost}</label>
                <input
                  className="to-input"
                  value={form.dbHost}
                  onChange={(e) => setForm({ ...form, dbHost: e.target.value })}
                />
              </div>
              <div className="to-field">
                <label className="to-label">{text.dbPort}</label>
                <input
                  className="to-input"
                  type="number"
                  value={form.dbPort}
                  onChange={(e) => setForm({ ...form, dbPort: Number(e.target.value) })}
                />
              </div>
              <div className="to-field">
                <label className="to-label">{text.dbName}</label>
                <input
                  className="to-input"
                  value={form.dbName}
                  onChange={(e) => setForm({ ...form, dbName: e.target.value })}
                />
              </div>
              <div className="to-field">
                <label className="to-label">{text.dbUser}</label>
                <input
                  className="to-input"
                  value={form.dbUser}
                  onChange={(e) => setForm({ ...form, dbUser: e.target.value })}
                />
              </div>
              <div className="to-field central-admin-span-all">
                <label className="to-label">{text.dbPassword}</label>
                <input
                  className="to-input"
                  type="password"
                  value={form.dbPassword}
                  onChange={(e) => setForm({ ...form, dbPassword: e.target.value })}
                />
                <div className="to-hint">{text.dbPasswordHint}</div>
              </div>
              <div className="to-field">
                <label className="to-label">{text.endpointStatus}</label>
                <select
                  className="to-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'draining' })}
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
                disabled={saving || !selectedTenantCode}
                onClick={onSave}
              >
                {saving ? text.saving : text.saveAndTest}
              </button>
            </div>

            <div className="central-admin-users-section">
              <h3 className="to-card__title">
                {text.usersTitle} ({selectedTenantCode || '-'})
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
