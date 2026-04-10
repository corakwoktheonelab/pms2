// services/services-list.js
// ✅ Single source of truth for service icons/apps
// ✅ i18n-ready: use labelKey/captionKey/badgeKey (fallback to nameZh/nameEn/badge)
// ✅ Ports are read from /config/services-config.js (generated from services.json)

(function() {
  // Helper: get port from centralized config
  var P = function(name) {
    return (window.__getServicePort__ && window.__getServicePort__(name)) || null;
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
    kind: "legacy", // micro | legacy
    authMode: "none"
  },

  {
    id: "services",
    labelKey: "svc.services.label",
    captionKey: "svc.services.caption",
    badgeKey: "svc.services.badge",

    nameZh: "服務安裝",
    nameEn: "Service Installation",
    badge: "Install",

    entry: "http://{hostname}:" + P('admin-user-frontend') + "/os-services.html",
    iconUrl: "services/services/icon.png",
    kind: "micro",
    serviceKey: "admin-user-management",
    authMode: "sso-session-ticket",
    requiresCentralAdmin: true,
    searchKeywords: ["service", "installation", "marketplace", "install", "服務", "安裝"]
  },

  {
    id: "admin-users",
    labelKey: "svc.users.label",
    captionKey: "svc.users.caption",
    badgeKey: "svc.users.badge",

    nameZh: "使用者管理",
    nameEn: "Users",
    badge: "Users",

    entry: "http://{hostname}:" + P('tenant-mgmt-frontend') + "/",
    iconUrl: "services/users/icon.png",
    kind: "micro",
    serviceKey: "tenant-management",
    authMode: "sso-session-ticket"
  },

  {
    id: "users",
    labelKey: "svc.adminUsers.label",
    captionKey: "svc.adminUsers.caption",
    badgeKey: "svc.adminUsers.badge",

    nameZh: "系統使用者",
    nameEn: "Admin Users",
    badge: "Admin Users",

    entry: "http://{hostname}:" + P('admin-user-frontend') + "/",
    iconUrl: "services/admin-users/icon.png",
    kind: "micro",
    serviceKey: "admin-user-management",
    authMode: "sso-session-ticket",
    requiresCentralAdmin: true
  },

  {
    id: "central-admin",
    labelKey: "svc.centralAdmin.label",
    captionKey: "svc.centralAdmin.caption",
    badgeKey: "svc.centralAdmin.badge",

    nameZh: "中央管理",
    nameEn: "Central Admin",
    badge: "System Admin",

    entry: "http://{hostname}:" + P('tenant-mgmt-frontend') + "/central-admin",
    iconUrl: "services/settings/icon.png",
    kind: "micro",
    serviceKey: "tenant-management",
    authMode: "sso-session-ticket",
    requiresCentralAdmin: true
  },

  {
    id: "system-monitor",
    labelKey: "svc.systemMonitor.label",
    captionKey: "svc.systemMonitor.caption",

    nameZh: "系統監控",
    nameEn: "System Monitor",
    badge: "Health Monitor",

    entry: "http://{hostname}:" + P('system-monitor-frontend') + "/",
    iconUrl: "services/settings/icon.png",
    kind: "micro",
    serviceKey: "system-monitor",
    authMode: "sso-session-ticket",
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
    authMode: "none"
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
    kind: "legacy",
    authMode: "none"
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
    kind: "legacy",
    authMode: "none"
  },

  {
    id: "cra-reporting",
    labelKey: "svc.craReporting.label",
    captionKey: "svc.craReporting.caption",
    badgeKey: "svc.craReporting.badge",

    nameZh: "CRA 通報中心",
    nameEn: "CRA Reporting",
    badge: "CRA",

    entry: "http://{hostname}:" + P('cra-reporting-frontend') + "/?ui=0.86.0-sbom-upload-20260409",
    iconUrl: "services/cra-reporting/icon-v2.png",
    kind: "micro",
    serviceKey: "cra-reporting",
    authMode: "sso-session-ticket"
  },

  {
    id: "cra-consultancy-portal",
    labelKey: "svc.craConsultancy.label",
    captionKey: "svc.craConsultancy.caption",
    badgeKey: "svc.craConsultancy.badge",

    nameZh: "CRA 顧問服務",
    nameEn: "CRA Consultancy Portal",
    badge: "Consultancy",

    entry: "http://{hostname}:" + P('consultancy-portal-frontend') + "/index.html",
    iconUrl: "http://{hostname}:" + P('consultancy-portal-frontend') + "/frontend/CRA-Consult-icon.png",
    kind: "micro",
    serviceKey: "consultancy-portal",
    authMode: "sso-session-ticket",
    allowedAccountTypes: ["tenant_admin", "tenant_user", "central_admin"],
    searchKeywords: ["cra", "consultancy", "portal", "顧問", "合規"]
  },

  {
    id: "cra-consultancy-client",
    labelKey: "svc.craConsultancyClient.label",
    captionKey: "svc.craConsultancyClient.caption",
    badgeKey: "svc.craConsultancyClient.badge",

    nameZh: "CRA 客戶進度",
    nameEn: "CRA Client Progress",
    badge: "Client",

    entry: "http://{hostname}:" + P('consultancy-client-frontend') + "/index.html",
    iconUrl: "http://{hostname}:" + P('consultancy-client-frontend') + "/frontend/CRA-Client-icon.png",
    kind: "micro",
    serviceKey: "consultancy-portal",
    authMode: "sso-session-ticket",
    allowedAccountTypes: ["tenant_client"],
    searchKeywords: ["cra", "client", "progress", "客戶", "進度"]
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
    authMode: "none"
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
    kind: "legacy",
    authMode: "none"
  }
];

})();
