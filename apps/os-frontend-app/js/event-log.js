/* js/event-log.js
 * ─────────────────────────────────────────────────────────────────────────────
 * OS Global Event Logger  (V0.6)
 *
 * Captures theone:* custom events, global JS errors, and filtered console
 * messages so the Settings > 事件 tab can display them for debugging.
 *
 * API  (window.OsEventLog):
 *   push(level, category, message, detail?)  → entry
 *   getAll()      → entry[]  (oldest first)
 *   clear()
 *   getCount()    → number
 *   onChange(fn)  → unsubscribe fn   (fn receives entry | null on clear)
@@ *   flushAsync() → Promise<{created: N, error?: string}>  (upload to backend)
 *
 * Levels:  'info' | 'warn' | 'error' | 'debug'
 * ─────────────────────────────────────────────────────────────────────────────
 */
window.OsEventLog = (function () {
  'use strict';

  var MAX_ENTRIES = 500;
  var _entries    = [];
  var _seq        = 0;
  var _listeners  = [];
  var _pendingEvents = [];  // Buffer for async upload
  var _isUploading = false;
  var _flushInterval = null;
  var FLUSH_INTERVAL_MS = 30000;  // Flush every 30 seconds
  var FLUSH_THRESHOLD = 100;      // Or when hitting 100 entries

  function _eventLogEndpoint() {
    var port = (window.__getServicePort__ && window.__getServicePort__('login-backend')) || 39999;
    return window.location.protocol + '//' + window.location.hostname + ':' + port + '/api/os/event-logs';
  }

  function _authHeaders() {
    try {
      var token = String(localStorage.getItem('authToken') || '').trim();
      if (token) {
        return {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        };
      }
    } catch (_) {}

    return { 'Content-Type': 'application/json' };
  }

  // ── Formatted timestamp ────────────────────────────────────────────────────
  function _ts() {
    var d   = new Date();
    var p2  = function (n) { return String(n).padStart(2, '0'); };
    var p3  = function (n) { return String(n).padStart(3, '0'); };
    return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + '.' + p3(d.getMilliseconds());
  }

  // ── Core: push an entry ────────────────────────────────────────────────────
  function push(level, category, message, detail) {
    var entry = {
      seq:      ++_seq,
      isoTs:    new Date().toISOString(),
      ts:       _ts(),
      level:    String(level    || 'info'),
      category: String(category || 'app').replace(/^theone:/, ''),
      message:  String(message  || '').slice(0, 500),
      detail:   (detail !== undefined && detail !== null)
                  ? (typeof detail === 'object' ? detail : { value: detail })
                  : null,
    };
    _entries.push(entry);
    if (_entries.length > MAX_ENTRIES) _entries.shift();

        // Add to pending batch for backend upload
        _pendingEvents.push({
          level:    entry.level,
          category: entry.category,
          message:  entry.message,
          detail:   entry.detail,
        });

        // Auto-flush if pending threshold reached
        if (_pendingEvents.length >= FLUSH_THRESHOLD && !_isUploading) {
          flushAsync().catch(function () {});  // Silent fail
        }
    var i;
    for (i = 0; i < _listeners.length; i++) {
      try { _listeners[i](entry); } catch (_e) {}
    }
    return entry;
  }

  function getAll()    { return _entries.slice(); }
  function getCount()  { return _entries.length; }

  function clear() {
    _entries = [];
      _pendingEvents = [];
    var i;
    for (i = 0; i < _listeners.length; i++) {
      try { _listeners[i](null); } catch (_e) {}   // null = cleared signal
    }
  }

  function onChange(fn) {
    _listeners.push(fn);
    return function unsubscribe() {
      var idx = _listeners.indexOf(fn);
      if (idx !== -1) _listeners.splice(idx, 1);
    };
  }

  // ── Async batch upload to backend ──────────────────────────────────────────
  function flushAsync() {
    if (_pendingEvents.length === 0) {
      return Promise.resolve({ created: 0 });
    }

    if (_isUploading) {
      return Promise.resolve({ created: 0, message: 'upload already in progress' });
    }

    _isUploading = true;

    var eventsBatch = _pendingEvents.slice();
    _pendingEvents = [];  // Clear pending buffer immediately

    return fetch(_eventLogEndpoint(), {
      method: 'POST',
      headers: _authHeaders(),
      body: JSON.stringify({ events: eventsBatch }),
      credentials: 'include',  // Include cookies for session auth
    })
      .then(function (res) {
        if (!res.ok) {
          throw new Error('HTTP ' + res.status);
        }
        return res.json();
      })
      .then(function (data) {
        _isUploading = false;
        return { created: data.created || 0, timestamp: data.timestamp };
      })
      .catch(function (err) {
        _isUploading = false;
        console.error('[OsEventLog.flushAsync] failed:', err.message);
        // Re-add events to pending buffer on failure (up to a limit to prevent explosion)
        _pendingEvents = eventsBatch.concat(_pendingEvents).slice(0, 500);
        return { created: 0, error: err.message };
      });
  }

  // ── Auto-capture theone:* custom events ────────────────────────────────────
  var AUTO_HOOKS = [
    { name: 'theone:auth-ready',               level: 'info', cat: 'auth'     },
    { name: 'theone:services-updated',         level: 'info', cat: 'manifest' },
    { name: 'theone:theme',                    level: 'info', cat: 'prefs'    },
    { name: 'theone:lang',                     level: 'info', cat: 'prefs'    },
    { name: 'theone:wall',                     level: 'info', cat: 'prefs'    },
    { name: 'theone:shell-services-refreshed', level: 'info', cat: 'shell'    },
  ];

  AUTO_HOOKS.forEach(function (hook) {
    window.addEventListener(hook.name, function (e) {
      var d   = e.detail;
      var msg = hook.name;
      if (d && typeof d === 'object') {
        if (d.count  !== undefined) msg += ' — ' + d.count + ' services [' + (d.source || '?') + ']';
        else if (d.theme)           msg += ' → ' + d.theme;
        else if (d.lang)            msg += ' → ' + d.lang;
        else if (d.wall)            msg += ' → ' + d.wall;
      }
      push(hook.level, hook.cat, msg, d || null);
    });
  });

  // ── Global JS error capture ────────────────────────────────────────────────
  window.addEventListener('error', function (e) {
    push('error', 'js-error', e.message || 'Script error', {
      file: (e.filename || '').split('/').pop(),
      line: e.lineno,
    });
  });

  window.addEventListener('unhandledrejection', function (e) {
    push('error', 'promise', String(e.reason || 'Unhandled rejection').slice(0, 300), null);
  });

  // ── console.warn / .error intercept (OS-related messages only) ────────────
  var _oWarn  = console.warn.bind(console);
  var _oError = console.error.bind(console);

  var _isOsMsg = function (s) {
    return /manifest|theone|tenant|auth|service|sso|jwt|OsEventLog/i.test(s);
  };

  console.warn = function () {
    _oWarn.apply(console, arguments);
    var msg = Array.prototype.slice.call(arguments).map(String).join(' ');
    if (_isOsMsg(msg)) push('warn', 'console', msg.slice(0, 300), null);
  };

  console.error = function () {
    _oError.apply(console, arguments);
    var msg = Array.prototype.slice.call(arguments).map(String).join(' ');
    push('error', 'console', msg.slice(0, 300), null);
  };

  // ── Boot entry ─────────────────────────────────────────────────────────────
  push('info', 'system', 'OsEventLog v0.6 initialized (max ' + MAX_ENTRIES + ' entries)');

  // ── Auto-flush timer ──────────────────────────────────────────────────────
  _flushInterval = setInterval(function () {
    if (_pendingEvents.length > 0 && !_isUploading) {
      flushAsync().catch(function () {});  // Silent fail
    }
  }, FLUSH_INTERVAL_MS);

  return {
    push:      push,
    getAll:    getAll,
    clear:     clear,
    getCount:  getCount,
    onChange:  onChange,
    flushAsync: flushAsync,
  };
})();
