export type Locale = "en" | "zh" | "ja" | "vi" | "hi";

export const locales = [
  { value: "en", label: "English" },
  { value: "zh", label: "中文" },
  { value: "ja", label: "日本語" },
  { value: "vi", label: "Tiếng Việt" },
  { value: "hi", label: "हिन्दी" },
] as const;

export const translations = {
  en: {
    // Company Information
    companyInformation: "Company Information",
    companyNameEn: "Company Legal Name (English)",
    companyNameZh: "Company Local Name",
    companyCode: "Company Code",
    companyCodeHint: "Unique identifier for your organization (2-20 characters, uppercase)",
    ubn: "Business Account Number",
    ubnHint: "8-digit business registration number",
    primaryDomain: "Primary Domain Name",
    primaryDomainHint: "Your organization's primary domain (without http:// or www.)",
    country: "Country/Region of Incorporation",
    contactPersonName: "Contact Person Name",
    contactTelephone: "Telephone Number",
    contactEmail: "Email Address",
    registeredAddress: "Registered Address",
    website: "Website (Optional)",
    nextPage: "Next Page",
    
    // Registration Plan
    registrationPlan: "Registration Plan",
    starter: "Starter",
    professional: "Professional", 
    enterprise: "Enterprise",
    starterFeature1: "Basic LIMS functionality",
    starterFeature2: "Up to 10 users",
    starterFeature3: "Standard support",
    professionalFeature1: "Advanced features",
    professionalFeature2: "Up to 50 users", 
    professionalFeature3: "Priority support",
    enterpriseFeature1: "Full feature set",
    enterpriseFeature2: "Unlimited users",
    enterpriseFeature3: "24/7 support",
    
    subscriptionPeriod: "Subscription Period",
    numberOfUsers: "Number of Authorized Accounts",
    year1: "1 Year",
    year2: "2 Years", 
    year3: "3 Years",
    year4: "4 Years",
    year5: "5 Years",
    unlimited: "Unlimited",
    
    // Services
    coreServices: "Core Services",
    limsCore: "LIMS Core",
    limsCoreFeature1: "Sample tracking",
    limsCoreFeature2: "Test management",
    limsCoreFeature3: "Reporting",
    projectManagement: "Project Management",
    projectManagementFeature1: "Project tracking",
    projectManagementFeature2: "Resource allocation",
    
    additionalServices: "Additional Services",
    dms: "Document Management System",
    dmsFeature1: "Document storage",
    dmsFeature2: "Version control",
    ems: "Equipment Management System", 
    emsFeature1: "Equipment tracking",
    emsFeature2: "Maintenance scheduling",
    sms: "Sample Management System",
    smsFeature1: "Sample inventory",
    smsFeature2: "Chain of custody",
    testSuite: "Test Suite",
    testSuiteFeature1: "Automated testing",
    testSuiteFeature2: "Quality assurance",
    
    // Database
    dbArchitecture: "Database Architecture",
    standardArchitecture: "Standard Architecture",
    standardArchitectureSub: "Recommended for most organizations",
    standardFeature1: "High availability",
    standardFeature2: "Automatic backups",
    standardFeature3: "Performance optimization",
    standardFeature4: "Security compliance",
    standardFeatureArrow: "Recommended",
    
    pgOwnership: "PostgreSQL Ownership",
    managedByProvider: "Managed by Provider",
    providerFeature1: "Fully managed service",
    providerFeature2: "Automatic updates",
    providerFeature3: "24/7 monitoring",
    managedByClient: "Managed by Client",
    managedByClientSub: "You provide and manage the database",
    clientFeature1: "Full control",
    clientFeature2: "Custom configuration",
    
    pgConnectionInfo: "PostgreSQL Connection Information",
    
    // Submission
    registrationSubmitted: "Registration Submitted",
    submitRegistration: "Submit Registration",
  },
  zh: {
    // Add Chinese translations as needed
    companyInformation: "公司資訊",
    registrationPlan: "註冊方案",
    registrationSubmitted: "註冊已提交",
    // ... other translations
  },
  ja: {
    // Add Japanese translations as needed
    companyInformation: "会社情報",
    registrationPlan: "登録プラン", 
    registrationSubmitted: "登録完了",
    // ... other translations
  },
  vi: {
    // Add Vietnamese translations as needed
    companyInformation: "Thông tin công ty",
    registrationPlan: "Gói đăng ký",
    registrationSubmitted: "Đã gửi đăng ký",
    // ... other translations
  },
  hi: {
    // Add Hindi translations as needed
    companyInformation: "कंपनी की जानकारी",
    registrationPlan: "पंजीकरण योजना",
    registrationSubmitted: "पंजीकरण जमा किया गया",
    // ... other translations
  },
};

export function useTranslation(locale: Locale) {
  const t = (key: keyof typeof translations.en): string => {
    return translations[locale]?.[key] || translations.en[key] || key;
  };

  return { t };
}