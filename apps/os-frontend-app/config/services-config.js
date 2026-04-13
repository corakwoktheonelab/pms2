(function () {
  var runtime = window.__RUNTIME_SERVICE_PORTS__ || {};

  function readLocalStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function parsePort(value) {
    var text = String(value == null ? "" : value).trim();
    if (!/^\d+$/.test(text)) return null;
    var num = Number(text);
    return Number.isFinite(num) && num > 0 ? num : null;
  }

  function servicePort(runtimeKey, fallback) {
    return parsePort(runtime[runtimeKey]) || fallback || null;
  }

  var services = {
    "login-backend": {
      port: servicePort("LOGIN_BACKEND_PORT", parsePort(readLocalStorage("theone_login_backend_port_v1")))
    },
    "login-frontend": {
      port: servicePort("LOGIN_FRONTEND_PORT", parsePort(readLocalStorage("theone_login_frontend_port_v1")))
    },
    "os-frontend": {
      port: servicePort("OS_FRONTEND_PORT", parsePort(window.location.port))
    },
    "cra-reporting": {
      port: servicePort("CRA_REPORTING_FRONTEND_PORT", 41005)
    },
    "tenant-mgmt-backend": {
      port: servicePort("TENANT_MGMT_BACKEND_PORT")
    },
    "l1-central-backend": {
      port: servicePort("L1_CENTRAL_BACKEND_PORT")
    },
    "l1-tenant-backend": {
      port: servicePort("L1_TENANT_BACKEND_PORT")
    },
    "tenant-mgmt-frontend": {
      port: servicePort("TENANT_MGMT_FRONTEND_PORT")
    },
    "system-monitor-backend": {
      port: servicePort("SYSTEM_MONITOR_BACKEND_PORT")
    },
    "system-monitor-frontend": {
      port: servicePort("SYSTEM_MONITOR_FRONTEND_PORT")
    },
    "admin-user-backend": {
      port: servicePort("ADMIN_USER_BACKEND_PORT")
    },
    "admin-user-frontend": {
      port: servicePort("ADMIN_USER_FRONTEND_PORT")
    },
    "cra-reporting-backend": {
      port: servicePort("CRA_REPORTING_BACKEND_PORT")
    },
    "cra-reporting-frontend": {
      port: servicePort("CRA_REPORTING_FRONTEND_PORT")
    },
    "pgadmin": {
      port: servicePort("PGADMIN_PORT")
    }
  };

  window.__SERVICE_CONFIG__ = { services: services };

  window.ServicesConfig = [
    {
      id: "login-history",
      nameEn: "Login History",
      badge: "Audit",
      iconUrl: "/services/login-history/icon.svg",
      entry: "/services/login-history/index.html",
      kind: "internal",
      roles: ["central_admin"],
      color: "teal"
    },
    {
      id: "tenant-registration-form",
      nameEn: "Tenant Registration Form",
      badge: "Register",
      iconUrl: "/services/clients/icon.png",
      entry: "/services/tenant-registration/index.html",
      kind: "internal",
      roles: ["central_admin", "tenant_admin"],
      color: "green"
    },
    {
      id: "tenant-registry",
      nameZh: "租戶註冊",
      nameEn: "Tenant Registry",
      badge: "Tenants",
      iconUrl: "/services/clients/icon.png",
      entry: "/api/services/tenant-registry",
      kind: "internal",
      roles: ["central_admin"],
      color: "navy"
    },
    {
      id: "tenant-licenses",
      nameZh: "租戶授權",
      nameEn: "Tenant Licenses",
      badge: "Licenses",
      iconUrl: "/services/ui-playground/moneyIcon.png",
      entry: "/api/services/tenant-licenses",
      kind: "internal",
      roles: ["central_admin"],
      color: "red"
    },
    {
      id: "tenant-user-approvals",
      nameZh: "租戶使用者審批",
      nameEn: "Tenant Approval Queue",
      badge: "Approvals",
      iconUrl: "/services/tenant-user-approvals/icon.png",
      entry: "/services/tenant-user-approvals",
      kind: "internal",
      roles: ["central_admin"],
      color: "purple"
    },
    {
      id: "schema-migrations",
      nameZh: "資料庫遷移",
      nameEn: "Schema Migrations",
      badge: "DB",
      iconUrl: "/services/settings/icon.png",
      entry: "/api/services/schema-migrations",
      kind: "internal",
      roles: ["central_admin"],
      color: "purple"
    },
    {
      id: "system-settings",
      nameZh: "系統設定",
      nameEn: "System Settings",
      badge: "Config",
      iconUrl: "/services/settings/icon.png",
      entry: "/api/services/system-settings",
      kind: "internal",
      roles: ["central_admin"],
      color: "gray"
    },
    {
      id: "system-monitor",
      nameZh: "系統監控",
      nameEn: "System Monitor",
      badge: "Monitor",
      iconUrl: "/services/settings/icon.png",
      entry: "http://localhost:4103/",
      kind: "internal",
      roles: ["central_admin"],
      color: "teal"
    },
    {
      id: "users",
      nameZh: "使用者管理",
      nameEn: "User Management",
      badge: "Users",
      iconUrl: "/services/users/icon.png",
      entry: "/api/services/users",
      kind: "internal",
      roles: ["tenant_admin"],
      color: "navy"
    },
    {
      id: "projects",
      nameZh: "專案管理",
      nameEn: "Project Management",
      badge: "Projects",
      iconUrl: "/services/lims15/icon.png",
      entry: "/api/services/projects",
      kind: "internal",
      roles: ["tenant_admin"],
      color: "teal"
    },
    {
      id: "reports",
      nameZh: "報告分析",
      nameEn: "Reports & Analytics",
      badge: "Reports",
      iconUrl: "/services/dailyReport/icon.png",
      entry: "/api/services/reports",
      kind: "internal",
      roles: ["tenant_admin"],
      color: "red"
    },
    {
      id: "my-projects",
      nameZh: "我的專案",
      nameEn: "My Projects",
      badge: "My Work",
      iconUrl: "/services/lims15/icon.png",
      entry: "/api/services/my-projects",
      kind: "internal",
      roles: ["tenant_user"],
      color: "teal"
    },
    {
      id: "documents",
      nameZh: "文件庫",
      nameEn: "Document Library",
      badge: "Docs",
      iconUrl: "/services/services/icon.png",
      entry: "/api/services/documents",
      kind: "internal",
      roles: ["tenant_user"],
      color: "navy"
    },
    {
      id: "lims",
      nameZh: "項目管理",
      nameEn: "LIMS 1.5",
      badge: "LIMS",
      iconUrl: "/services/lims15/icon.png",
      entry: "https://lims.cybersecurity.theonelab.co/",
      kind: "external",
      roles: ["central_admin", "tenant_admin", "tenant_user"],
      color: "blue"
    },
    {
      id: "daily-report",
      nameZh: "日報",
      nameEn: "Daily Report",
      badge: "Daily Report",
      iconUrl: "/services/dailyReport/icon.png",
      entry: "https://daily-report.theonelab.co/",
      kind: "external",
      roles: ["central_admin", "tenant_admin", "tenant_user"],
      color: "orange"
    },
    {
      id: "cra-reporting",
      nameZh: "CRA 通報中心",
      nameEn: "CRA Reporting",
      badge: "CRA",
      iconUrl: "/services/cra-reporting/icon-v2.png",
      entry: "http://localhost:41005/",
      kind: "internal",
      roles: ["central_admin", "tenant_admin", "tenant_user"],
      color: "red"
    },
    {
      id: "cra-consultancy-portal",
      nameZh: "CRA 顧問入口",
      nameEn: "CRA Consultancy Portal",
      badge: "Portal",
      iconUrl: "/services/cra-consultancy-portal/icon.png",
      entry: "http://localhost:41006/",
      kind: "internal",
      roles: ["central_admin", "tenant_admin", "tenant_user"],
      color: "navy"
    },
    {
      id: "cra-consultancy-client",
      nameZh: "CRA 客戶入口",
      nameEn: "CRA Consultancy Client",
      badge: "Client",
      iconUrl: "/services/cra-consultancy-client/icon.png",
      entry: "http://localhost:41016/",
      kind: "internal",
      roles: ["central_admin", "tenant_admin", "tenant_user"],
      color: "teal"
    }
  ];

  window.__getServicePort__ = function (name) {
    var cfg = window.__SERVICE_CONFIG__;
    if (cfg && cfg.services && cfg.services[name] && cfg.services[name].port) {
      return cfg.services[name].port;
    }
    console.warn("[services-config] Unknown or unset service port: " + name);
    return null;
  };
})();
