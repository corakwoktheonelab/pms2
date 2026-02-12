// services-config.js
// Dynamic service configuration with role-based access control

window.ServicesConfig = [
  // Central Admin Services
  {
    id: "login-history",
    nameEn: "Login History",
    badge: "Audit",
    iconUrl: "history", // logical icon key, not path
    entry: "/services/login-history/index.html",
    kind: "internal",
    roles: ["central_admin"],
    color: "teal"
  },
  {
    id: "tenant-registration-form",
    nameEn: "Tenant Registration Form",
    badge: "Register",
    iconUrl: "form",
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
    iconUrl: "icons/building.svg",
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
    iconUrl: "icons/key.svg",
    entry: "/api/services/tenant-licenses",
    kind: "internal",
    roles: ["central_admin"],
    color: "red"
  },
  {
    id: "schema-migrations",
    nameZh: "資料庫遷移",
    nameEn: "Schema Migrations",
    badge: "DB",
    iconUrl: "icons/database.svg",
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
    iconUrl: "icons/gear.svg",
    entry: "/api/services/system-settings",
    kind: "internal",
    roles: ["central_admin"],
    color: "gray"
  },

  // Tenant Admin Services
  {
    id: "users",
    nameZh: "使用者管理",
    nameEn: "User Management",
    badge: "Users",
    iconUrl: "icons/users.svg",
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
    iconUrl: "icons/folder.svg",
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
    iconUrl: "icons/chart.svg",
    entry: "/api/services/reports",
    kind: "internal",
    roles: ["tenant_admin"],
    color: "red"
  },

  // Tenant User Services
  {
    id: "my-projects",
    nameZh: "我的專案",
    nameEn: "My Projects",
    badge: "My Work",
    iconUrl: "icons/folder.svg",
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
    iconUrl: "icons/file.svg",
    entry: "/api/services/documents",
    kind: "internal",
    roles: ["tenant_user"],
    color: "navy"
  },

  // External Services (available to all roles)
  {
    id: "lims",
    nameZh: "項目管理",
    nameEn: "LIMS 1.5",
    badge: "LIMS",
    iconUrl: "icons/lims.svg",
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
    iconUrl: "icons/report.svg",
    entry: "https://daily-report.theonelab.co/",
    kind: "external",
    roles: ["central_admin", "tenant_admin", "tenant_user"],
    color: "orange"
  },
  {
    id: "os-frontend",
    nameZh: "操作系統前端",
    nameEn: "OS Frontend",
    badge: "Desktop",
    iconUrl: "icons/desktop.svg",
    entry: "http://localhost:40000",
    kind: "external-with-auth",
    roles: ["central_admin", "tenant_admin", "tenant_user"],
    color: "purple"
  }
];

// Helper function to get service entry URL with auth token
window.getServiceUrl = function(serviceId, token, userEmail, companyCode) {
  const service = window.ServicesConfig.find(s => s.id === serviceId);
  if (!service) return null;
  
  if (service.kind === 'external-with-auth') {
    // Pass token and user info to services that need authentication
    const params = new URLSearchParams();
    if (token) params.append('token', token);
    if (userEmail) params.append('email', userEmail);
    if (companyCode) params.append('companyCode', companyCode);
    const separator = service.entry.includes('?') ? '&' : '?';
    return service.entry + separator + params.toString();
  }
  
  return service.entry;
};

// Helper function to get service port dynamically
window.__getServicePort__ = function(serviceName) {
  const servicePortMap = {
    'login-frontend': 3100,
    'login-backend': 5002,
    'os-frontend': 40000
  };
  return servicePortMap[serviceName] || null;
};