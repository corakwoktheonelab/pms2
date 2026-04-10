// ===========================================================
// AUTO-GENERATED from services.json — do NOT edit by hand
// Re-generate: cd /home/theone/apps && node generate-config.js
// ===========================================================

window.__SERVICE_CONFIG__ = {
  "services": {
    "login-backend": {
      "port": 39999
    },
    "login-frontend": {
      "port": 49999
    },
    "os-frontend": {
      "port": 40000
    },
    "tenant-mgmt-backend": {
      "port": 31001
    },
    "l1-central-backend": {
      "port": 20001
    },
    "l1-tenant-backend": {
      "port": 21001
    },
    "tenant-mgmt-frontend": {
      "port": 41002
    },
    "system-monitor-backend": {
      "port": 31003
    },
    "system-monitor-frontend": {
      "port": 41003
    },
    "admin-user-backend": {
      "port": 31004
    },
    "admin-user-frontend": {
      "port": 41004
    },
    "cra-reporting-backend": {
      "port": 31005
    },
    "cra-reporting-frontend": {
      "port": 41005
    },
    "consultancy-portal-backend": {
      "port": 31006
    },
    "consultancy-portal-frontend": {
      "port": 41006
    },
    "consultancy-client-frontend": {
      "port": 41016
    },
    "pgadmin": {
      "port": 5050
    }
  }
};

// Helper: get port by service name
window.__getServicePort__ = function(name) {
  var cfg = window.__SERVICE_CONFIG__;
  if (cfg && cfg.services && cfg.services[name]) return cfg.services[name].port;
  console.warn("[services-config] Unknown service: " + name);
  return null;
};
