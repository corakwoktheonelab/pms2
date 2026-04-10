// services/services-list.js
// ✅ 之後新增/修改服務，只改呢個檔案就得

window.ServiceList = [
  {
    id: "clients",
    nameZh: "客戶管理",
    nameEn: "Clients",
    badge: "Clients",
    iconUrl:"services/clients/icon.png",
    entry: "services/clients/index.html", // legacy / external
    kind: "legacy", // micro | legacy
  },
  {
    id: "services",
    nameZh: "服務管理",
    nameEn: "Services",
    badge: "Services",
    entry: "services/services/index.html",
    iconUrl:"services/services/icon.png",
    kind: "micro",
  },
{
  id:"users",
  nameZh:"使用者管理",
  nameEn:"Users",
  badge:"Users",
  entry:"services/users/index.html",
  iconUrl:"services/users/icon.png"
},
  {
    id: "settings",
    nameZh: "系統設定",
    nameEn: "Settings",
    badge: "Settings",
    iconUrl:"services/settings/icon.png",
    entry: "services/settings/index.html"
  },
{
  id: "tenant-registration-form",
  nameZh: "租戶註冊表單",
  nameEn: "Tenant Registration Form",
  badge: "Register",
  iconUrl: "services/tenant-registration/icon.svg",
  entry: "services/tenant-registration/index.html",
  kind: "micro"
},
{
  id:"LIMS",
  nameZh:"項目管理",
  nameEn:"LIMS 1.5",
  badge:"LIMS",
  entry: "https://lims.cybersecurity.theonelab.co/", // legacy / external
  iconUrl:"services/lims15/icon.png"
},
{
  id:"DailyReport",
  nameZh:"日報",
  nameEn:"Daily Report",
  badge:"DailyReport",
  entry: "https://daily-report.theonelab.co/", // legacy / external
  iconUrl:"services/dailyReport/icon.png"
},
{
  id: "cra-reporting",
  nameZh: "CRA Reporting",
  nameEn: "CRA Reporting Hub",
  badge: "CRA Reporting",
  entry: "http://{hostname}:41005/?ui=0.86.0-sbom-upload-20260409",
  serviceKey: "cra-reporting",
  authMode: "sso-session-ticket",
  kind: "micro"
},
];
