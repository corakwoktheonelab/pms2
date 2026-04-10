// services/services-list.js
// ✅ Single source of truth for service icons/apps
// ✅ i18n-ready: use labelKey/captionKey/badgeKey (fallback to nameZh/nameEn/badge)
// ✅ Ports are read from /config/services-config.js (generated from services.json)

(function() {
  // Helper: get port from centralized config
  var P = function(name) {
    return (window.__getServicePort__ && window.__getServicePort__(name)) || null;
  };

  var U = function(name, path) {
    var port = P(name);
    return port ? "http://{hostname}:" + port + path : "";
  };

  // Use runtime login-frontend port captured during login redirect when available.
  var LP = function() {
    var saved = null;
    try { saved = localStorage.getItem("theone_login_frontend_port_v1"); } catch(e) {}
    return P("login-frontend") || saved || null;
  };

  var LU = function(path) {
    var port = LP();
    return port ? "http://{hostname}:" + port + path : "";
  };

  window.ServiceList = [
  {
    id: "clients",
    labelKey: "svc.clients.label",
    captionKey: "svc.clients.caption",
    badgeKey: "svc.clients.badge",

    nameZh: "客戶管理",   // fallback
    nameEn: "Clients",   // fallback
    badge: "Clients",    // fallback

    iconUrl: "services/clients/icon.png",
    entry: "services/clients/index.html",
    kind: "legacy" // micro | legacy
  },
{
  id: "login-history",
  labelKey: "svc.loginHistory.label",
  captionKey: "svc.loginHistory.caption",
  badgeKey: "svc.loginHistory.badge",
  nameZh: "登入紀錄",
  nameEn: "Login History",
  badge: "History",
  entry: LU("/services/login-history/index.html"),
  iconUrl: "services/dailyReport/icon.png",
  kind: "micro",
  requiresCentralAdmin: true
},
{
  id: "tenant-registration-form",
  labelKey: "svc.tenantRegistrationForm.label",
  captionKey: "svc.tenantRegistrationForm.caption",
  badgeKey: "svc.tenantRegistrationForm.badge",
  nameZh: "租戶註冊表單",
  nameEn: "Tenant Registration Form",
  badge: "Register",
  entry: LU("/services/tenant-registration-form"),
  iconUrl: "services/services/icon.png",
  kind: "micro",
  requiresCentralAdmin: true
},
{
  id: "tenant-registry",
  labelKey: "svc.tenantRegistry.label",
  captionKey: "svc.tenantRegistry.caption",
  badgeKey: "svc.tenantRegistry.badge",
  nameZh: "租戶清單",
  nameEn: "Tenant Registry",
  badge: "Registry",
  entry: LU("/services/tenant-registry"),
  iconUrl: "services/clients/icon.png",
  kind: "micro",
  requiresCentralAdmin: true
},
{
  id: "tenant-user-approvals",
  labelKey: "svc.tenantUserApprovals.label",
  captionKey: "svc.tenantUserApprovals.caption",
  badgeKey: "svc.tenantUserApprovals.badge",
  nameZh: "租戶使用者審批",
  nameEn: "Tenant User Approvals",
  badge: "Approvals",
  entry: LU("/services/tenant-user-approvals"),
  iconUrl: "services/users/icon.png",
  kind: "micro",
  requiresCentralAdmin: true
},
{
  id: "tenant-licenses",
  labelKey: "svc.tenantLicenses.label",
  captionKey: "svc.tenantLicenses.caption",
  badgeKey: "svc.tenantLicenses.badge",
  nameZh: "租戶授權",
  nameEn: "Tenant Licenses",
  badge: "Licenses",
  entry: LU("/services/tenant-licenses"),
  iconUrl: "services/settings/icon.png",
  kind: "micro",
  requiresCentralAdmin: true
},
{
  id: "tenant-personal",
  nameZh: "租戶個人資料",
  nameEn: "Tenant Personal",
  badge: "Profile",
  entry: LU("/services/tenant-personal"),
  iconUrl: "services/users/icon.png",
  kind: "micro",
  allowedAccountTypes: ["tenant_admin", "tenant_user"]
},
{
  id: "cra-reporting",
  nameZh: "CRA 通報中心",
  nameEn: "CRA Reporting",
  badge: "CRA",
  entry: U("cra-reporting", "/"),
  iconUrl: "services/dailyReport/icon.png",
  kind: "micro",
  serviceKey: "cra-reporting",
  authMode: "sso-session-ticket"
},

  {
    id: "services",
    labelKey: "svc.services.label",
    captionKey: "svc.services.caption",
    badgeKey: "svc.services.badge",

    nameZh: "服務管理",
    nameEn: "Services",
    badge: "Services",

    entry: U("tenant-mgmt-frontend", "/"),
    iconUrl: "services/services/icon.png",
    kind: "micro",
    allowedAccountTypes: ["tenant_admin"]
  },

  {
    id: "users",
    labelKey: "svc.users.label",
    captionKey: "svc.users.caption",
    badgeKey: "svc.users.badge",

    nameZh: "使用者管理",
    nameEn: "Users",
    badge: "Users",

    // Hidden until there is a real, non-demo user experience in the OS shell.
    entry: "services/users/index.html",
    iconUrl: "services/users/icon.png",
    kind: "legacy",
    enabled: false
  },

  {
    id: "central-admin",
    labelKey: "svc.centralAdmin.label",
    captionKey: "svc.centralAdmin.caption",
    badgeKey: "svc.centralAdmin.badge",

    nameZh: "中央管理",
    nameEn: "Central Admin",
    badge: "System Admin",

    entry: U("tenant-mgmt-frontend", "/central-admin"),
    iconUrl: "services/settings/icon.png",
    kind: "micro",
    requiresCentralAdmin: true
  },

  {
    id: "system-monitor",
    labelKey: "svc.systemMonitor.label",
    captionKey: "svc.systemMonitor.caption",

    nameZh: "系統監控",
    nameEn: "System Monitor",
    badge: "Health Monitor",

    entry: U("system-monitor-frontend", "/"),
    iconUrl: "services/settings/icon.png",
    kind: "micro",
    requiresCentralAdmin: true
  },

  {
    id: "settings",
    labelKey: "svc.settings.label",
    captionKey: "svc.settings.caption",
    badgeKey: "svc.settings.badge",

    nameZh: "系統設定",
    nameEn: "Settings",
    badge: "Settings",

    iconUrl: "services/settings/icon.png",
    entry: "services/settings/index.html",
    kind: "legacy",
    enabled: false
  },

  {
    id: "LIMS",
    labelKey: "svc.lims.label",
    captionKey: "svc.lims.caption",
    badgeKey: "svc.lims.badge",

    nameZh: "項目管理",
    nameEn: "LIMS 1.5",
    badge: "LIMS",

    entry: "https://lims.cybersecurity.theonelab.co/",
    iconUrl: "services/lims15/icon.png",
    kind: "legacy"
  },

  {
    id: "DailyReport",
    labelKey: "svc.dailyReport.label",
    captionKey: "svc.dailyReport.caption",
    badgeKey: "svc.dailyReport.badge",

    nameZh: "日報",
    nameEn: "Daily Report",
    badge: "DailyReport",

    entry: "https://daily-report.theonelab.co/",
    iconUrl: "services/dailyReport/icon.png",
    kind: "legacy"
  },

  {
    id: "PMSOperationPulse",
    labelKey: "svc.operationPulse.label",
    captionKey: "svc.operationPulse.caption",
    badgeKey: "svc.operationPulse.badge",

    nameZh: "案件圖表",
    nameEn: "OperationPulse",
    badge: "OperationPulse",

    entry: "http://127.0.0.1:5500/services/analytics/ops-pulse.html",
    iconUrl: "services/dailyReport/icon.png",
    kind: "legacy",
    // The legacy OperationPulse page is not present in this repo or runtime.
    // Hide the launcher entry until a real frontend is wired back in.
    enabled: false
  },

  {
    id: "cra-reporting",
    nameZh: "CRA 通報中心",
    nameEn: "CRA Reporting",
    badge: "CRA",
    entry: U("cra-reporting-frontend", "/"),
    iconUrl: "services/dailyReport/icon.png",
    kind: "micro",
    authMode: "sso-session-ticket",
    serviceKey: "cra-reporting",
    requiresCentralAdmin: true
  },

  {
    id: "ui-playground",
    labelKey: "svc.uiPlayground.label",
    captionKey: "svc.uiPlayground.caption",
    badgeKey: "svc.uiPlayground.badge",

    nameZh: "按鈕設計",
    nameEn: "UI Playground",
    badge: "UIPlayground",

    entry: "services/ui-playground/index.html",
    iconUrl: "services/ui-playground/icon.png",
    kind: "legacy"
  }
];

})();
