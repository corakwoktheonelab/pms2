// desktop/theone-ui/i18n.js
(function () {
  const SUPPORTED = ["zh-Hant", "en", "ja", "vi", "hi"];
  const DEFAULT_LANG = "zh-Hant";

  // If you later host under a sub-path, change this:
  // e.g. "/Desktop/i18n" or "./i18n"
  const BASE_PATH = "/i18n";

  let currentLang = DEFAULT_LANG;

  // dictionaries: { lang: { key: value } }
  const dicts = Object.create(null);

  // init/requests control
  let initPromise = null;
  let reqSeq = 0; // anti-race
  const listeners = new Set();

  function normalizeLang(lang) {
    return SUPPORTED.includes(lang) ? lang : DEFAULT_LANG;
  }

  function getLang() {
    const saved = localStorage.getItem("lang");
    return normalizeLang(saved || DEFAULT_LANG);
  }

  async function fetchJson(url) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Failed to load i18n: ${url} (${res.status})`);
    return res.json();
  }

  async function loadLang(lang) {
    lang = normalizeLang(lang);

    // cache per language
    if (!dicts[lang]) {
      dicts[lang] = await fetchJson(`${BASE_PATH}/${encodeURIComponent(lang)}.json`);
    }

    currentLang = lang;
    localStorage.setItem("lang", lang);
    document.documentElement.setAttribute("lang", lang);
    return dicts[lang];
  }

  function t(key, vars) {
    const lang = currentLang || DEFAULT_LANG;
    const d = dicts[lang] || {};
    const en = dicts["en"] || {};

    // fallback chain: lang -> en -> key
    let s = (d[key] ?? en[key] ?? key);

    if (vars && typeof vars === "object") {
      for (const [k, v] of Object.entries(vars)) {
        // support {name} template
        s = s.split(`{${k}}`).join(String(v));
      }
    }
    return s;
  }

  function applyTranslations(root = document) {
    root.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });

    root.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const key = el.getAttribute("data-i18n-placeholder");
      el.setAttribute("placeholder", t(key));
    });

    root.querySelectorAll("[data-i18n-title]").forEach(el => {
      const key = el.getAttribute("data-i18n-title");
      el.setAttribute("title", t(key));
    });
  }

  function emit(lang) {
    // event for shell (icons, start menu etc.)
    window.dispatchEvent(new CustomEvent("theone:lang", { detail: { lang } }));
    // optional callbacks
    listeners.forEach(fn => {
      try { fn(lang); } catch (e) { console.error(e); }
    });
  }

  async function setLang(lang) {
    lang = normalizeLang(lang);

    const mySeq = ++reqSeq;
    await loadLang(lang);

    // anti-race: only latest request applies
    if (mySeq !== reqSeq) return;

    applyTranslations(document);
    emit(lang);
  }

  // Helpful for modules that want to wait for i18n ready
  function ready() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      const lang = getLang();
      try {
        await loadLang(lang);

        // Ensure EN is preloaded for fallback (optional but recommended)
        if (lang !== "en") {
          try { await loadLang("en"); } catch (_) {}
          // restore current lang after loading en
          await loadLang(lang);
        }

        applyTranslations(document);

        // ✅ IMPORTANT: first load also emits so DesktopIcons can render correctly
        emit(lang);
      } catch (e) {
        console.error(e);
      }
    })();
    return initPromise;
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.add(fn);
    return () => listeners.delete(fn);
  }

  // auto-init immediately
  ready();

  window.TheOneI18N = {
    SUPPORTED,
    DEFAULT_LANG,
    getLang,
    setLang,
    t,
    applyTranslations,
    ready,
    onChange
  };
})();
