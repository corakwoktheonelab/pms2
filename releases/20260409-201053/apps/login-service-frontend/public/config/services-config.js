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
    entry: "/services/tenant-registration-form",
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
    entry: "/services/tenant-registry",
    kind: "internal",
    roles: ["central_admin", "tenant_admin"],
    color: "navy"
  },
  {
    id: "tenant-licenses",
    nameZh: "租戶授權",
    nameEn: "Tenant Licenses",
    badge: "Licenses",
    iconUrl: "icons/key.svg",
    entry: "/services/tenant-licenses",
    kind: "internal",
    roles: ["central_admin", "tenant_admin"],
    color: "red"
  },
  {
    id: "tenant-user-approvals",
    nameZh: "租戶使用者審批",
    nameEn: "Tenant User Approvals",
    badge: "Approvals",
    iconUrl: "icons/users.svg",
    entry: "/services/tenant-user-approvals",
    kind: "internal",
    roles: ["central_admin"],
    color: "orange"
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
    entry: "/services/users",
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
  }
];
