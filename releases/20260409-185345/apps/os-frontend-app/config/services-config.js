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

  window.__getServicePort__ = function (name) {
    var cfg = window.__SERVICE_CONFIG__;
    if (cfg && cfg.services && cfg.services[name] && cfg.services[name].port) {
      return cfg.services[name].port;
    }
    console.warn("[services-config] Unknown or unset service port: " + name);
    return null;
  };
})();
