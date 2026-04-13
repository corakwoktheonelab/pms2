window.ServiceManifest = (function () {
  const state = {
    source: Array.isArray(window.ServiceList) && window.ServiceList.length > 0 ? 'static' : 'empty',
    loadingPromise: null,
    lastLang: null,
    currentServices: Array.isArray(window.ServiceList)
      ? JSON.parse(JSON.stringify(window.ServiceList))
      : [],
    staticFallback: Array.isArray(window.ServiceList)
      ? JSON.parse(JSON.stringify(window.ServiceList))
      : [],
  };

  function getLoginFrontendPort() {
    return (window.__getServicePort__ && window.__getServicePort__('login-frontend')) || 49999;
  }

  function getManifestUrl(lang) {
    const url = new URL(
      `${window.location.protocol}//${window.location.hostname}:${getLoginFrontendPort()}/api/os/manifest`,
    );
    if (lang) {
      url.searchParams.set('lang', lang);
    }
    return url.toString();
  }

  function getCurrentLang() {
    return (
      localStorage.getItem('lang') ||
      document.documentElement.lang ||
      'zh-Hant'
    );
  }

  function normalizeService(service) {
    const serviceId = normalizeServiceId(service?.appId || service?.id);
    const searchKeywords = Array.isArray(service?.searchKeywords)
      ? service.searchKeywords
          .map((item) => String(item || '').trim())
          .filter(Boolean)
      : [];

    const normalizeStringList = function (input) {
      return Array.isArray(input)
        ? input.map((item) => String(item || '').trim()).filter(Boolean)
        : [];
    };

    return {
      id: serviceId,
      title: String(service?.title || serviceId || ''),
      badge: service?.badge ? String(service.badge) : '',
      entry: String(service?.entry || ''),
      iconUrl: service?.iconUrl ? String(service.iconUrl) : '',
      color: service?.color ? String(service.color) : '',
      kind: String(service?.kind || 'micro'),
      serviceKey: service?.serviceKey ? String(service.serviceKey) : '',
      authMode: String(service?.authMode || 'none'),
      requiresCentralAdmin: Boolean(service?.requiresCentralAdmin),
      allowedAccountTypes: normalizeStringList(service?.allowedAccountTypes),
      allowedDisplayRoleKeys: normalizeStringList(service?.allowedDisplayRoleKeys),
      allowedCompanyCodes: normalizeStringList(service?.allowedCompanyCodes),
      allowedTenantRoleNames: normalizeStringList(service?.allowedTenantRoleNames),
      searchKeywords,
    };
  }

  function normalizeServiceId(value) {
    const id = String(value || '').trim();
    if (!id) return '';

    switch (id) {
      case 'LIMS':
        return 'lims';
      case 'DailyReport':
        return 'daily-report';
      default:
        return id;
    }
  }

  function getServiceId(service) {
    return normalizeServiceId(service?.id || service?.appId || '');
  }

  function mergeServicesWithFallback(services) {
    const manifestServices = Array.isArray(services) ? services : [];
    const manifestById = new Map(
      manifestServices
        .map((service) => [getServiceId(service), service])
        .filter(([id]) => id),
    );

    const merged = [];
    const seen = new Set();

    state.staticFallback.forEach((service) => {
      const id = getServiceId(service);
      if (!id || seen.has(id)) return;

      const manifestService = manifestById.get(id);
      if (manifestService) {
        merged.push(manifestService);
        seen.add(id);
        return;
      }

      merged.push(service);
      seen.add(id);
    });

    const droppedManifestOnlyIds = manifestServices
      .map((service) => getServiceId(service))
      .filter((id) => id && !seen.has(id));

    if (droppedManifestOnlyIds.length) {
      console.warn(
        'OS manifest ignored services not present in shared desktop catalog:',
        droppedManifestOnlyIds,
      );
    }

    return merged;
  }

  function applyServices(services, source) {
    const mergedServices = mergeServicesWithFallback(services);

    // Restore i18n keys from static list so local translations keep working
    // even when manifest provides server-translated titles.
    const staticMap = new Map(state.staticFallback.map((s) => [getServiceId(s), s]));
    const merged = mergedServices.map((svc) => {
      const svcId = getServiceId(svc);
      const stat = staticMap.get(svcId);
      if (!stat) return svc;
      return Object.assign({}, svc, {
        labelKey:   stat.labelKey   || stat.titleKey  || svc.labelKey   || '',
        captionKey: stat.captionKey || stat.subKey    || svc.captionKey || '',
        badgeKey:   stat.badgeKey   || svc.badgeKey   || '',
        nameZh: stat.nameZh || '',
        nameEn: stat.nameEn || '',
        icon: stat.icon || svc.icon || '',
        iconUrl: stat.iconUrl || svc.iconUrl || '',
        color: stat.color || svc.color || '',
        keepWhenManifestMissing: Boolean(stat.keepWhenManifestMissing || svc.keepWhenManifestMissing),
        requiresCentralAdmin: Boolean(svc.requiresCentralAdmin || stat.requiresCentralAdmin),
        allowedAccountTypes: Array.isArray(svc.allowedAccountTypes) && svc.allowedAccountTypes.length
          ? svc.allowedAccountTypes
          : (Array.isArray(stat.allowedAccountTypes) ? stat.allowedAccountTypes.slice() : []),
        allowedDisplayRoleKeys: Array.isArray(svc.allowedDisplayRoleKeys) && svc.allowedDisplayRoleKeys.length
          ? svc.allowedDisplayRoleKeys
          : (Array.isArray(stat.allowedDisplayRoleKeys) ? stat.allowedDisplayRoleKeys.slice() : []),
        allowedCompanyCodes: Array.isArray(svc.allowedCompanyCodes) && svc.allowedCompanyCodes.length
          ? svc.allowedCompanyCodes
          : (Array.isArray(stat.allowedCompanyCodes) ? stat.allowedCompanyCodes.slice() : []),
        allowedTenantRoleNames: Array.isArray(svc.allowedTenantRoleNames) && svc.allowedTenantRoleNames.length
          ? svc.allowedTenantRoleNames
          : (Array.isArray(stat.allowedTenantRoleNames) ? stat.allowedTenantRoleNames.slice() : []),
      });
    });

    state.currentServices = JSON.parse(JSON.stringify(merged));
    state.source = source;
    window.__SERVICE_LIST_SOURCE__ = source;
    window.ServiceList = state.currentServices;

    window.AppRegistry?.rebuild?.();
    window.DesktopIcons?.render?.();
    window.StartMenu?.renderPinned?.();
    window.StartMenu?.renderRightLists?.();

    window.dispatchEvent(
      new CustomEvent('theone:services-updated', {
        detail: {
          source,
          count: state.currentServices.length,
        },
      }),
    );
  }

  async function load(options) {
    const nextOptions = options || {};
    const lang = String(nextOptions.lang || getCurrentLang()).trim() || 'zh-Hant';

    if (state.loadingPromise && !nextOptions.force) {
      return state.loadingPromise;
    }

    state.loadingPromise = (async () => {
      const response = await fetch(getManifestUrl(lang), {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(`Manifest fetch failed: ${response.status}`);
      }

      const payload = await response.json().catch(() => null);
      const services = Array.isArray(payload?.data?.services)
        ? payload.data.services.map(normalizeService).filter((service) => service.id)
        : [];

      state.lastLang = lang;
      applyServices(services, 'manifest');
      return services;
    })()
      .catch((error) => {
        console.warn('OS manifest load failed, keeping current service list:', error);
        if (!state.currentServices.length && state.staticFallback.length) {
          applyServices(state.staticFallback, 'static-fallback');
        }
        return state.currentServices;
      })
      .finally(() => {
        state.loadingPromise = null;
      });

    return state.loadingPromise;
  }

  function bootstrap() {
    const authReady = window.__THEONE_AUTH_READY__;
    if (authReady && typeof authReady.then === 'function') {
      authReady
        .then(() => load({ force: true }))
        .catch(() => {
          // auth bootstrap handles redirect itself
        });
      return;
    }

    void load({ force: true });
  }

  window.addEventListener('theone:auth-ready', () => {
    void load({ force: true });
  });

  setTimeout(bootstrap, 0);

  return {
    load,
    getSource() {
      return state.source;
    },
    getCurrentServices() {
      return JSON.parse(JSON.stringify(state.currentServices));
    },
  };
})();
