// ═══════════════════════════════════════════════════════════
// AUTO-GENERATED from services.json — do NOT edit by hand
// Re-generate:  cd /home/theone/apps && node generate-config.js
// ═══════════════════════════════════════════════════════════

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
    "tenant-mgmt-frontend": {
      "port": 41001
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
