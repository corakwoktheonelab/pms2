// services/services-list.js
// Build the OS desktop catalog from the legacy dashboard config so both shells
// stay aligned on service coverage and icon choices.

(function () {
  var P = function (name) {
    return (window.__getServicePort__ && window.__getServicePort__(name)) || null;
  };

  var ROLE_TO_ACCOUNT_TYPE = {
    central_admin: "central_admin",
    tenant_admin: "tenant_admin",
    tenant_user: "tenant_user",
    all: "all",
  };

  var I18N_BY_ID = {
    "users": {
      labelKey: "svc.users.label",
      captionKey: "svc.users.caption",
      badgeKey: "svc.users.badge",
    },
    "login-history": {
      labelKey: "svc.loginHistory.label",
      captionKey: "svc.loginHistory.caption",
      badgeKey: "svc.loginHistory.badge",
    },
    "tenant-registration-form": {
      labelKey: "svc.tenantRegistrationForm.label",
      captionKey: "svc.tenantRegistrationForm.caption",
      badgeKey: "svc.tenantRegistrationForm.badge",
    },
    "tenant-registry": {
      labelKey: "svc.tenantRegistry.label",
      captionKey: "svc.tenantRegistry.caption",
      badgeKey: "svc.tenantRegistry.badge",
    },
    "tenant-licenses": {
      labelKey: "svc.tenantLicenses.label",
      captionKey: "svc.tenantLicenses.caption",
      badgeKey: "svc.tenantLicenses.badge",
    },
    "tenant-user-approvals": {
      labelKey: "svc.tenantUserApprovals.label",
      captionKey: "svc.tenantUserApprovals.caption",
      badgeKey: "svc.tenantUserApprovals.badge",
    },
    "lims": {
      labelKey: "svc.lims.label",
      captionKey: "svc.lims.caption",
      badgeKey: "svc.lims.badge",
    },
    "daily-report": {
      labelKey: "svc.dailyReport.label",
      captionKey: "svc.dailyReport.caption",
      badgeKey: "svc.dailyReport.badge",
    },
    "cra-reporting": {
      labelKey: "svc.craReporting.label",
      captionKey: "svc.craReporting.caption",
      badgeKey: "svc.craReporting.badge",
    },
    "cra-consultancy-portal": {
      labelKey: "svc.craConsultancy.label",
      captionKey: "svc.craConsultancy.caption",
      badgeKey: "svc.craConsultancy.badge",
    },
    "cra-consultancy-client": {
      labelKey: "svc.craConsultancyClient.label",
      captionKey: "svc.craConsultancyClient.caption",
      badgeKey: "svc.craConsultancyClient.badge",
    },
    "system-monitor": {
      labelKey: "svc.systemMonitor.label",
      captionKey: "svc.systemMonitor.caption",
      badgeKey: "svc.systemMonitor.badge",
    },
  };

  var ICON_ALIAS_BY_PATH = {
    "icons/database.svg": "database",
    "icons/gear.svg": "settings",
    "icons/users.svg": "users",
    "icons/folder.svg": "folder",
    "icons/chart.svg": "chart",
    "icons/file.svg": "file",
    "icons/lims.svg": "lims",
    "icons/report.svg": "report",
  };

  // Keep the OS desktop on the legacy glossy icon family used by the
  // previous dashboard where those assets already exist.
  var GLOSSY_ICON_OVERRIDE_BY_ID = {
    "tenant-registration-form": "/services/clients/icon.png",
    "tenant-registry": "/services/clients/icon.png",
    "tenant-licenses": "/services/ui-playground/moneyIcon.png",
    "tenant-user-approvals": "/services/tenant-user-approvals/icon.png",
    "schema-migrations": "/services/settings/icon.png",
    "system-settings": "/services/settings/icon.png",
    "system-monitor": "/services/settings/icon.png",
    "users": "/services/users/icon.png",
    "projects": "/services/lims15/icon.png",
    "reports": "/services/dailyReport/icon.png",
    "my-projects": "/services/lims15/icon.png",
    "documents": "/services/services/icon.png",
    "lims": "/services/lims15/icon.png",
    "daily-report": "/services/dailyReport/icon.png",
    "cra-reporting": "/services/cra-reporting/icon-v2.png",
    "cra-consultancy-portal": "/services/cra-consultancy-portal/icon.png",
    "cra-consultancy-client": "/services/cra-consultancy-client/icon.png",
  };

  function normalizedId(value) {
    var id = String(value || "").trim();
    if (!id) return "";
    if (id === "LIMS") return "lims";
    if (id === "DailyReport") return "daily-report";
    return id;
  }

  function trimString(value) {
    return String(value || "").trim();
  }

  function normalizeIcon(service, id) {
    var glossyOverride = trimString(GLOSSY_ICON_OVERRIDE_BY_ID[id]);
    if (glossyOverride) {
      return { iconUrl: glossyOverride.replace(/^\//, "") };
    }

    var value = trimString(service && service.iconUrl);
    if (!value) return {};

    if (ICON_ALIAS_BY_PATH[value]) {
      return { icon: ICON_ALIAS_BY_PATH[value] };
    }

    if (value.indexOf("/services/") === 0) {
      return { iconUrl: value.slice(1) };
    }

    return { iconUrl: value.replace(/^\//, "") };
  }

  function normalizeEntry(service) {
    var id = normalizedId(service && service.id);
    var value = trimString(service && service.entry);
    if (!value) return "";

    if (/^https?:\/\//i.test(value)) {
      switch (id) {
        case "system-monitor":
          return "http://{hostname}:" + P("system-monitor-frontend") + "/";
        case "cra-reporting":
          return "http://{hostname}:" + P("cra-reporting-frontend") + "/?ui=0.86.0-sbom-upload-20260409";
        case "cra-consultancy-portal":
          return "http://{hostname}:" + P("consultancy-portal-frontend") + "/index.html";
        case "cra-consultancy-client":
          return "http://{hostname}:" + P("consultancy-client-frontend") + "/index.html";
        default:
          return value.replace(/:\/\/localhost(?::\d+)?/i, "://{hostname}");
      }
    }

    switch (id) {
      case "login-history":
        return "http://{hostname}:" + P("login-frontend") + "/services/login-history/index.html";
      case "tenant-registration-form":
        return "http://{hostname}:" + P("login-frontend") + "/services/tenant-registration-form";
      case "tenant-registry":
        return "http://{hostname}:" + P("login-frontend") + "/services/tenant-registry";
      case "tenant-licenses":
        return "http://{hostname}:" + P("login-frontend") + "/services/tenant-licenses";
      case "tenant-user-approvals":
        return "http://{hostname}:" + P("login-frontend") + "/services/tenant-user-approvals";
      case "users":
        return "http://{hostname}:" + P("login-frontend") + "/services/users";
      default:
        return value;
    }
  }

  function normalizeRoles(roles) {
    return Array.isArray(roles)
      ? roles
          .map(function (item) { return ROLE_TO_ACCOUNT_TYPE[trimString(item).toLowerCase()] || ""; })
          .filter(Boolean)
      : [];
  }

  function buildSearchKeywords(service) {
    var values = [
      service && service.id,
      service && service.nameZh,
      service && service.nameEn,
      service && service.badge,
    ];

    return values
      .map(trimString)
      .filter(Boolean);
  }

  function normalizeService(service) {
    var id = normalizedId(service && service.id);
    if (!id) return null;

    var roles = normalizeRoles(service && service.roles);
    var normalized = {
      id: id,
      nameZh: trimString(service && service.nameZh),
      nameEn: trimString(service && service.nameEn) || id,
      badge: trimString(service && service.badge),
      color: trimString(service && service.color),
      entry: normalizeEntry(service),
      kind: trimString(service && service.kind).toLowerCase() === "external" ? "legacy" : "micro",
      authMode: "none",
      allowedAccountTypes: roles.indexOf("all") >= 0
        ? ["central_admin", "tenant_admin", "tenant_user"]
        : roles,
      keepWhenManifestMissing: true,
      searchKeywords: buildSearchKeywords(service),
    };

    Object.assign(normalized, I18N_BY_ID[id] || {});
    Object.assign(normalized, normalizeIcon(service, id));

    if (roles.length === 1 && roles[0] === "central_admin") {
      normalized.requiresCentralAdmin = true;
      normalized.allowedAccountTypes = ["central_admin"];
    }

    switch (id) {
      case "cra-reporting":
        normalized.serviceKey = "cra-reporting";
        normalized.authMode = "sso-session-ticket";
        break;
      case "cra-consultancy-portal":
        normalized.serviceKey = "consultancy-portal";
        normalized.authMode = "sso-session-ticket";
        break;
      case "cra-consultancy-client":
        normalized.serviceKey = "consultancy-portal";
        normalized.authMode = "sso-session-ticket";
        break;
      default:
        break;
    }

    return normalized;
  }

  var dashboardServices = Array.isArray(window.ServicesConfig) ? window.ServicesConfig : [];
  if (!dashboardServices.length) {
    console.warn("OS shared service catalog is empty; check same-origin /config/services-config.js loading.");
  }
  var sharedCatalog = dashboardServices
    .map(normalizeService)
    .filter(Boolean);

  sharedCatalog.push({
    id: "tenant-user-approvals",
    labelKey: "svc.tenantUserApprovals.label",
    captionKey: "svc.tenantUserApprovals.caption",
    badgeKey: "svc.tenantUserApprovals.badge",
    nameZh: "租戶使用者審批",
    nameEn: "Tenant Approval Queue",
    badge: "Approvals",
    entry: "http://{hostname}:" + P("login-frontend") + "/services/tenant-user-approvals",
    icon: "users",
    color: "purple",
    kind: "micro",
    authMode: "none",
    requiresCentralAdmin: true,
    allowedAccountTypes: ["central_admin"],
    keepWhenManifestMissing: true,
    searchKeywords: [
      "tenant",
      "user",
      "approval",
      "approvals",
      "queue",
      "租戶",
      "使用者",
      "審批",
    ],
  });

  var byId = new Map();
  sharedCatalog.forEach(function (service) {
    var id = normalizedId(service && service.id);
    if (!id || byId.has(id)) return;
    byId.set(id, service);
  });

  window.ServiceList = Array.from(byId.values());
})();
