(function () {
  'use strict';

  var API_BASE = 'http://' + window.location.hostname + ':31006';
  var seenTickets = new Set();
  var authReady = false;
  var saveTimer = null;
  var saveInFlight = false;
  var saveQueued = false;
  var suppressAutoSave = false;

  function docCodeFromPath() {
    var path = String(window.location.pathname || '').split('/').pop() || '';
    var name = path.toLowerCase();
    if (name.endsWith('.html')) {
      name = name.slice(0, -5);
    }
    return name || 'index';
  }

  function titleFromPage() {
    return String(document.title || docCodeFromPath());
  }

  function jsonFetch(path, options) {
    return fetch(API_BASE + path, Object.assign({
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    }, options || {})).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        if (!res.ok) {
          var msg = body && body.message ? body.message : ('HTTP ' + res.status);
          var err = new Error(msg);
          err.status = res.status;
          throw err;
        }
        return body;
      });
    });
  }

  function readShellAuthContext(payload) {
    var p = payload || {};
    return {
      email: String(p.email || '').trim(),
      companyCode: String(p.companyCode || '').trim().toUpperCase(),
      accountType: String(p.accountType || '').trim().toLowerCase(),
      ticket: String(p.ticket || '').trim(),
    };
  }

  function exchangeTicket(ticket) {
    return jsonFetch('/api/auth/exchange', {
      method: 'POST',
      body: JSON.stringify({ ticket: ticket }),
    });
  }

  function ensureSessionContext() {
    return jsonFetch('/api/session/context').then(function (r) {
      authReady = Boolean(r && r.success);
      return r;
    });
  }

  function resolveSessionAfterTicket(ticket) {
    if (!ticket || seenTickets.has(ticket)) {
      return Promise.resolve();
    }
    seenTickets.add(ticket);

    return exchangeTicket(ticket)
      .then(function () { return ensureSessionContext(); })
      .catch(function () {
        return ensureSessionContext();
      });
  }

  function fieldElements() {
    return Array.prototype.slice.call(document.querySelectorAll('input, textarea, select'));
  }

  function fieldKey(el, idx) {
    if (!el) return 'f_' + idx;
    if (el.id) return 'id:' + el.id;
    if (el.name) return 'name:' + el.name + ':' + idx;
    var ph = el.getAttribute('placeholder');
    if (ph) return 'ph:' + ph + ':' + idx;
    return el.tagName.toLowerCase() + ':' + idx;
  }

  function capturePayload() {
    var out = {};
    var els = fieldElements();
    els.forEach(function (el, idx) {
      var key = fieldKey(el, idx);
      var type = String(el.type || '').toLowerCase();
      if (type === 'checkbox' || type === 'radio') {
        out[key] = { t: type, c: Boolean(el.checked), v: String(el.value || '') };
        return;
      }
      out[key] = { t: 'value', v: String(el.value || '') };
    });
    return out;
  }

  function applyPayload(payload) {
    var data = payload && typeof payload === 'object' ? payload : {};
    var els = fieldElements();
    suppressAutoSave = true;
    try {
      els.forEach(function (el, idx) {
        var key = fieldKey(el, idx);
        var rec = data[key];
        if (!rec) return;

        var type = String(el.type || '').toLowerCase();
        if ((type === 'checkbox' || type === 'radio') && rec.t === type) {
          var nextChecked = Boolean(rec.c);
          if (el.checked !== nextChecked) {
            el.checked = nextChecked;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
          return;
        }

        if (Object.prototype.hasOwnProperty.call(rec, 'v')) {
          var nextValue = String(rec.v || '');
          if (String(el.value || '') !== nextValue) {
            el.value = nextValue;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
    } finally {
      suppressAutoSave = false;
    }
  }

  function loadState() {
    if (!authReady) return Promise.resolve();
    var docCode = docCodeFromPath();
    return jsonFetch('/api/forms/' + encodeURIComponent(docCode) + '/state')
      .then(function (resp) {
        var payload = resp && resp.data ? resp.data.payload : null;
        applyPayload(payload);
      })
      .catch(function (error) {
        console.warn('[state-sync] load failed:', error.message || error);
      });
  }

  function saveStateNow() {
    if (!authReady || saveInFlight) {
      saveQueued = true;
      return;
    }
    saveInFlight = true;
    saveQueued = false;

    var docCode = docCodeFromPath();
    var payload = capturePayload();
    jsonFetch('/api/forms/' + encodeURIComponent(docCode) + '/state', {
      method: 'PUT',
      body: JSON.stringify({
        docTitle: titleFromPage(),
        schemaVersion: 1,
        payload: payload,
      }),
    })
      .catch(function (error) {
        console.warn('[state-sync] save failed:', error.message || error);
      })
      .finally(function () {
        saveInFlight = false;
        if (saveQueued) {
          saveStateNow();
        }
      });
  }

  function queueSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
    }
    saveTimer = setTimeout(saveStateNow, 500);
  }

  function bindFieldEvents() {
    document.addEventListener('input', function (e) {
      if (suppressAutoSave) return;
      if (!e.target || !e.target.matches || !e.target.matches('input, textarea, select')) return;
      queueSave();
    });

    document.addEventListener('change', function (e) {
      if (suppressAutoSave) return;
      if (!e.target || !e.target.matches || !e.target.matches('input, textarea, select')) return;
      queueSave();
    });
  }

  function bootstrapAuthViaRedis() {
    // Extract bridgeId from URL query param
    var url = new URL(window.location.href);
    var bridgeId = String(url.searchParams.get('auth-bridge-id') || '').trim();
    
    if (!bridgeId) {
      // Fallback for older links: ask shell for a short-lived ticket via postMessage.
      try {
        window.parent.postMessage({
          type: 'theone:shell',
          action: 'auth:request',
          payload: { serviceKey: 'consultancy-portal' },
        }, '*');
      } catch (_) {}

      var start = Date.now();
      var maxWait = 3000;
      var interval = 120;

      return new Promise(function (resolve, reject) {
        var check = function () {
          ensureSessionContext()
            .then(function () {
              if (authReady) {
                resolve();
              } else if (Date.now() - start < maxWait) {
                setTimeout(check, interval);
              } else {
                reject(new Error('Missing auth-bridge-id in URL'));
              }
            })
            .catch(function () {
              if (Date.now() - start < maxWait) {
                setTimeout(check, interval);
              } else {
                reject(new Error('Missing auth-bridge-id in URL'));
              }
            });
        };

        check();
      });
    }

    // Server-to-server SSO Token Bridge via Redis
    // CRA backend will exchange bridgeId with central backend
    return jsonFetch('/api/auth/bootstrap', {
      method: 'POST',
      body: JSON.stringify({ bridgeId: bridgeId }),
    }).then(function () {
      // Poll for session establishment (up to 2 seconds)
      var startTime = Date.now();
      var pollInterval = 100;
      var maxWait = 2000;

      return new Promise(function (resolve, reject) {
        var checkSession = function () {
          ensureSessionContext()
            .then(function () {
              if (authReady) {
                resolve();
              } else if (Date.now() - startTime < maxWait) {
                setTimeout(checkSession, pollInterval);
              } else {
                reject(new Error('Session bootstrap timeout'));
              }
            })
            .catch(function (err) {
              if (Date.now() - startTime < maxWait) {
                setTimeout(checkSession, pollInterval);
              } else {
                reject(err);
              }
            });
        };

        checkSession();
      });
    });
  }

  function hasBridgeIdInUrl() {
    try {
      var url = new URL(window.location.href);
      return Boolean(String(url.searchParams.get('auth-bridge-id') || '').trim());
    } catch (_) {
      return false;
    }
  }

  function initMessageBridge() {
    var parentOrigin = null;
    try {
      parentOrigin = document.referrer ? new URL(document.referrer).origin : null;
    } catch (_) {}

    window.addEventListener('message', function (event) {
      if (parentOrigin && event.origin !== parentOrigin) return;
      var data = event.data || {};

      if (data.type === 'theone:service' && data.action === 'auth') {
        var shell = readShellAuthContext(data.payload || {});
        resolveSessionAfterTicket(shell.ticket)
          .then(function () { return loadState(); })
          .catch(function (err) {
            console.warn('[state-sync] auth/bootstrap failed:', err && err.message ? err.message : err);
          });
      }
    });
  }

  function init() {
    bindFieldEvents();
    initMessageBridge();

    if (hasBridgeIdInUrl()) {
      bootstrapAuthViaRedis()
        .then(function () { return loadState(); })
        .catch(function (err) {
          console.warn('[state-sync] Bridge-first bootstrap failed:', err && err.message ? err.message : err);
        });
      return;
    }

    ensureSessionContext().then(function () {
      if (authReady) {
        loadState();
      } else {
        bootstrapAuthViaRedis()
          .then(function () { return loadState(); })
          .catch(function (err) {
            console.warn('[state-sync] Redis bootstrap failed:', err && err.message ? err.message : err);
          });
      }
    }).catch(function () {
      bootstrapAuthViaRedis()
        .then(function () { return loadState(); })
        .catch(function (err) {
          console.warn('[state-sync] Redis bootstrap failed (catch):', err && err.message ? err.message : err);
        });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
