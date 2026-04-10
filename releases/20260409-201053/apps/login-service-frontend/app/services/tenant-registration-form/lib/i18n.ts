export type Locale = "en" | "zh-TW"

export const locales = [
  { value: "en", label: "English" },
  { value: "zh-TW", label: "繁體中文" },
]

export const translations = {
  en: {
    // Page titles
    companyInformation: "Company Information",
    registrationPlan: "Registration Plan",
    registrationSubmitted: "Registration Submitted",

    // Company Information
    companyNameEn: "Company Legal Name (English)",
    companyNameZh: "Company Local Name",
    companyCode: "Company Code",
    companyCodeHint: "Used for system identification. Letters and numbers only.",
    companyCodeLockedHint: "Company code is locked after the request is created.",
    ubn: "Business Account Number",
    ubnHint: "Enter your business registration number based on incorporation country.",
    ubnHintTw: "Taiwan companies: exactly 8 digits.",
    ubnHintGlobal: "Non-Taiwan companies: 5-50 characters (letters, numbers, hyphen).",
    primaryDomain: "Primary Domain Name",
    primaryDomainHint: "Your company's primary email domain (e.g., example.com)",
    country: "Country/Region of Incorporation",
    contactPersonName: "Contact Person Name",
    contactPosition: "Contact Position",
    contactTelephone: "Telephone Number",
    officePhone: "Office Phone",
    officeExt: "Office Extension",
    mobilePhone: "Mobile Phone",
    contactEmail: "Email Address",
    registeredAddress: "Registered Address",
    website: "Website (Optional)",

    // Plans
    starter: "Starter",
    starterFeature1: "Up to 10 users",
    starterFeature2: "Basic LIMS features",
    starterFeature3: "Email support",
    professional: "Professional",
    professionalFeature1: "Up to 50 users",
    professionalFeature2: "Advanced LIMS features",
    professionalFeature3: "Priority support",
    enterprise: "Enterprise",
    enterpriseFeature1: "Unlimited users",
    enterpriseFeature2: "Full LIMS suite",
    enterpriseFeature3: "Dedicated support",

    // Subscription
    subscriptionPeriod: "Subscription Period",
    year1: "1 Year",
    year2: "2 Years",
    year3: "3 Years",
    year4: "4 Years",
    year5: "5 Years",
    numberOfUsers: "Number of Authorized Accounts",
    unlimited: "Unlimited",

    // Core Services
    coreServices: "Core Services",
    limsCore: "LIMS Core",
    limsCoreFeature1: "Sample Management",
    limsCoreFeature2: "Test Management",
    limsCoreFeature3: "Report Generation",
    projectManagement: "Project Management",
    projectManagementFeature1: "Project Tracking",
    projectManagementFeature2: "Resource Allocation",

    // Additional Services
    additionalServices: "Additional Services",
    dms: "Document Management System",
    dmsFeature1: "Version Control",
    dmsFeature2: "Document Approval",
    ems: "Equipment Management System",
    emsFeature1: "Calibration Tracking",
    emsFeature2: "Maintenance Scheduling",
    sms: "Sample Management System",
    smsFeature1: "Sample Tracking",
    smsFeature2: "Chain of Custody",
    testSuite: "Test Suite",
    testSuiteFeature1: "Test Automation",
    testSuiteFeature2: "Result Validation",

    // Database Architecture
    dbArchitecture: "Database Architecture",
    standardArchitecture: "Standard Architecture",
    standardArchitectureSub: "Cloud-hosted",
    standardFeature1: "Managed PostgreSQL",
    standardFeature2: "Automatic Backups",
    standardFeature3: "High Availability",
    standardFeature4: "Security Updates",
    standardFeatureArrow: "Recommended",
    hybridArchitecture: "Hybrid Architecture",
    hybridArchitectureSub: "On-premise + Cloud",
    hybridFeature1: "Existing Database Integration",
    hybridFeature2: "Custom Configuration",
    externalDbType: "External Database Type",

    // PostgreSQL Ownership
    pgOwnership: "PostgreSQL Ownership",
    managedByProvider: "Service Provider Managed Database",
    managedByClient: "Self-hosted (Client Managed Database)",
    managedByClientSub: "Client-managed PostgreSQL",
    providerFeature1: "Full Management",
    providerFeature2: "24/7 Monitoring",
    providerFeature3: "Automatic Updates",
    clientFeature1: "Client Responsibility",
    clientFeature2: "Custom Configuration",
    pgConnectionInfo: "PostgreSQL Connection Information",
    pgVersion: "PostgreSQL Version",
    connectionString: "Application Connection String",
    connectionStringHint: "postgres://app_user:password@host:port/existing_db",
    providerDbHost: "Database Host / IP",
    providerDbPort: "Database Port",
    providerDatabaseName: "System Database Name",
    providerDatabaseNameAuto: "Generated after validation",
    providerDbHostDefaultHint:
      "Deployment default host: {host}. Replace this with the actual database host/IP assigned for the tenant when needed.",
    providerDbHostSelectionHint:
      "Central admin can enter the actual PostgreSQL host/IP for this tenant. It does not have to be host.docker.internal.",
    providerDbPortDefaultHint:
      "Deployment default port: {port}. Update this if the assigned PostgreSQL server uses a different port in this environment.",
    providerDatabaseNameHint: "The system assigns the next tenant database name from the tenant sequence tracker.",
    providerValidationHint:
      "Validation checks the selected host/IP, port reachability, and whether the next tenant database name is available on that PostgreSQL server.",
    connectionEncrypted:
      "Connection details are used for provisioning and runtime access, stored encrypted, and never shown in plaintext.",
    slaExcludes: "Service availability depends on the external database. Provider SLA does not cover client-managed infrastructure.",
    testConnection: "Test Connection",
    testingConnection: "Testing Connection...",
    connectionVerified: "Connection Verified",
    connectionFailed: "Connection Failed",
    connectionSuccess: "Successfully connected to your PostgreSQL database",
    connectionError: "Failed to connect. Please check your connection string.",
    validateProviderDatabase: "Validate Provider Database",
    providerValidationTesting: "Validating Provider Database...",
    providerValidationVerified: "Provider Database Verified",
    providerValidationFailed: "Provider Database Validation Failed",
    providerValidationSuccess: "Provider database target passed validation",
    providerValidationChecklist: "Validation checklist",
    providerCheckHost: "Host / IP is reachable",
    providerCheckPort: "Port is accessible",
    providerCheckDatabase: "Database name is available",
    providerValidateFirst: "Please validate the provider database target first",
    confirmOwnership: "I confirm this PostgreSQL instance is owned and maintained by us.",
    testConnectionFirst: "Please test connection first",

    // Notice
    importantNotice: "Important Notice",
    notice1: "This is an internal onboarding form. Submit complete and accurate tenant information.",
    notice2: "Contact email will be used as the tenant admin login account. Use an email that is not already registered.",
    notice3: "If you select self-hosted database, test the PostgreSQL connection before submission.",

    // Pricing Understanding
    pricingUnderstanding: "I understand that pricing will be quoted separately",
    pricingUnderstandingZh: "我了解實際費用將另行報價",

    // Navigation
    nextPage: "Next",
    previous: "Previous",
    submit: "Submit Registration",
    saveChanges: "Save Changes",
    savingChanges: "Saving Changes...",

    // Result Page
    submittedMessage: "Your registration has been successfully submitted and is currently under review.",
    registrationUpdated: "Registration Updated",
    updatedMessage: "The pending registration request has been updated and remains under review.",
    currentStatus: "Current Status",
    status: "Status",
    pendingReview: "Pending Review",
    submittedOn: "Submitted on",
    whatHappensNext: "What happens next?",
    nextStep1: "Central admin reviews your request and validates tenant onboarding data.",
    nextStep2: "If login email already exists or data is incomplete, you will be asked to edit and resubmit.",
    nextStep3:
      "After approval, tenant admin account is created and a one-time set-password link is sent by email.",
    noActionRequired: "No further action is required at this time.",
    reviewContinues: "Review continues with the updated information.",
    backToLogin: "Back to Login",
  },
  "zh-TW": {
    // Page titles
    companyInformation: "公司資訊",
    registrationPlan: "註冊方案",
    registrationSubmitted: "註冊已提交",

    // Company Information
    companyNameEn: "公司英文名稱",
    companyNameZh: "公司本地名稱",
    companyCode: "公司代碼",
    companyCodeHint: "用於系統識別。僅限字母和數字。",
    companyCodeLockedHint: "申請建立後，公司代碼將鎖定不可修改。",
    ubn: "統一編號",
    ubnHint: "請依註冊國家填寫商業登記號碼。",
    ubnHintTw: "台灣公司：必須為 8 位數字。",
    ubnHintGlobal: "非台灣公司：5-50 字元（英數與連字號）。",
    primaryDomain: "主要網域名稱",
    primaryDomainHint: "您公司的主要電子郵件網域（例如：example.com）",
    country: "註冊國家/地區",
    contactPersonName: "聯絡人姓名",
    contactPosition: "聯絡人職稱",
    contactTelephone: "聯絡電話",
    officePhone: "辦公室電話",
    officeExt: "分機",
    mobilePhone: "手機號碼",
    contactEmail: "電子郵件",
    registeredAddress: "註冊地址",
    website: "網站（選填）",

    // Plans
    starter: "入門版",
    starterFeature1: "最多10位用戶",
    starterFeature2: "基本LIMS功能",
    starterFeature3: "電子郵件支援",
    professional: "專業版",
    professionalFeature1: "最多50位用戶",
    professionalFeature2: "進階LIMS功能",
    professionalFeature3: "優先支援",
    enterprise: "企業版",
    enterpriseFeature1: "無限用戶",
    enterpriseFeature2: "完整LIMS套件",
    enterpriseFeature3: "專屬支援",

    // Subscription
    subscriptionPeriod: "訂閱期間",
    year1: "1年",
    year2: "2年",
    year3: "3年",
    year4: "4年",
    year5: "5年",
    numberOfUsers: "授權帳號數量",
    unlimited: "無限制",

    // Core Services
    coreServices: "核心服務",
    limsCore: "LIMS核心",
    limsCoreFeature1: "樣品管理",
    limsCoreFeature2: "測試管理",
    limsCoreFeature3: "報告生成",
    projectManagement: "專案管理",
    projectManagementFeature1: "專案追蹤",
    projectManagementFeature2: "資源分配",

    // Additional Services
    additionalServices: "附加服務",
    dms: "文件管理系統",
    dmsFeature1: "版本控制",
    dmsFeature2: "文件審批",
    ems: "設備管理系統",
    emsFeature1: "校準追蹤",
    emsFeature2: "維護排程",
    sms: "樣品管理系統",
    smsFeature1: "樣品追蹤",
    smsFeature2: "監管鏈",
    testSuite: "測試套件",
    testSuiteFeature1: "測試自動化",
    testSuiteFeature2: "結果驗證",

    // Database Architecture
    dbArchitecture: "資料庫架構",
    standardArchitecture: "標準架構",
    standardArchitectureSub: "雲端託管",
    standardFeature1: "託管PostgreSQL",
    standardFeature2: "自動備份",
    standardFeature3: "高可用性",
    standardFeature4: "安全更新",
    standardFeatureArrow: "推薦",
    hybridArchitecture: "混合架構",
    hybridArchitectureSub: "本地端+雲端",
    hybridFeature1: "現有資料庫整合",
    hybridFeature2: "自定義配置",
    externalDbType: "外部資料庫類型",

    // PostgreSQL Ownership
    pgOwnership: "PostgreSQL管理權",
    managedByProvider: "由服務提供商管理資料庫",
    managedByClient: "自管資料庫（客戶管理）",
    managedByClientSub: "客戶自管PostgreSQL",
    providerFeature1: "完整管理",
    providerFeature2: "24/7監控",
    providerFeature3: "自動更新",
    clientFeature1: "客戶責任",
    clientFeature2: "自定義配置",
    pgConnectionInfo: "PostgreSQL連線資訊",
    pgVersion: "PostgreSQL版本",
    connectionString: "應用程式連線字串",
    connectionStringHint: "postgres://app_user:password@host:port/existing_db",
    providerDbHost: "資料庫主機 / IP",
    providerDbPort: "資料庫連接埠",
    providerDatabaseName: "系統資料庫名稱",
    providerDatabaseNameAuto: "驗證後自動產生",
    providerDbHostDefaultHint:
      "部署預設主機為 {host}。如租戶實際指派到其他資料庫主機/IP，請在此覆寫。",
    providerDbHostSelectionHint:
      "中央管理員可直接填入此租戶實際使用的 PostgreSQL 主機/IP，不必固定為 host.docker.internal。",
    providerDbPortDefaultHint:
      "部署預設連接埠為 {port}。若此環境實際指派的 PostgreSQL 使用不同連接埠，請在此更新。",
    providerDatabaseNameHint: "系統會依租戶流水號自動分配下一個資料庫名稱。",
    providerValidationHint:
      "驗證會檢查所選主機/IP、連接埠是否可達，以及該 PostgreSQL 伺服器上下一個租戶資料庫名稱是否可用。",
    connectionEncrypted: "連線資訊僅供佈署與執行使用，會加密儲存，且不會以明碼顯示。",
    slaExcludes: "服務可用性取決於外部資料庫；服務商 SLA 不涵蓋客戶自管基礎設施。",
    testConnection: "測試連線",
    testingConnection: "測試連線中...",
    connectionVerified: "連線已驗證",
    connectionFailed: "連線失敗",
    connectionSuccess: "成功連接到您的PostgreSQL資料庫",
    connectionError: "連線失敗。請檢查您的連線字串。",
    validateProviderDatabase: "驗證服務提供商資料庫",
    providerValidationTesting: "正在驗證服務提供商資料庫...",
    providerValidationVerified: "服務提供商資料庫已驗證",
    providerValidationFailed: "服務提供商資料庫驗證失敗",
    providerValidationSuccess: "服務提供商資料庫目標已通過驗證",
    providerValidationChecklist: "驗證檢查項目",
    providerCheckHost: "主機 / IP 可連線",
    providerCheckPort: "連接埠可存取",
    providerCheckDatabase: "資料庫名稱可使用",
    providerValidateFirst: "請先驗證服務提供商資料庫目標",
    confirmOwnership: "我確認此PostgreSQL實例由我方擁有並維護。",
    testConnectionFirst: "請先測試連線",

    // Notice
    importantNotice: "重要通知",
    notice1: "此為內部上線申請表，請提交完整且正確的租戶資料。",
    notice2: "聯絡電子郵件將作為 tenant_admin 登入帳號，請使用尚未註冊的電子郵件。",
    notice3: "若選擇自管資料庫，提交前請先完成 PostgreSQL 連線測試。",

    // Pricing Understanding
    pricingUnderstanding: "I understand that pricing will be quoted separately",
    pricingUnderstandingZh: "我了解實際費用將另行報價",

    // Navigation
    nextPage: "下一步",
    previous: "上一步",
    submit: "提交註冊",
    saveChanges: "儲存變更",
    savingChanges: "儲存變更中...",

    // Result Page
    submittedMessage: "您的註冊已成功提交，目前正在審核中。",
    registrationUpdated: "註冊資料已更新",
    updatedMessage: "待審核的註冊申請已更新，審核流程會依最新資料繼續進行。",
    currentStatus: "目前狀態",
    status: "狀態",
    pendingReview: "審核中",
    submittedOn: "提交日期",
    whatHappensNext: "接下來會發生什麼？",
    nextStep1: "中央管理員將審核申請並驗證租戶上線資料。",
    nextStep2: "若登入郵件已存在或資料不完整，系統會要求您修改後重新提交。",
    nextStep3: "核准後將建立 tenant_admin 帳號，並以電子郵件發送一次性設定密碼連結。",
    noActionRequired: "目前無需採取任何行動。",
    reviewContinues: "審核會依更新後的資料繼續進行。",
    backToLogin: "返回登入",
  },
}

type TranslationKey = keyof typeof translations.en

export function useTranslation(locale: Locale) {
  const t = (key: TranslationKey): string => {
    return translations[locale][key] || translations.en[key] || key
  }

  return { t }
}
