/* Form abuse prevention. The response token exists only in this request. */
(function () {
  'use strict';
  var loaded;
  var modes = new WeakMap();
  var widgets = new WeakMap();
  var failures = new WeakMap();
  var recoverable = { '110600': true, '110620': true, '200500': true };
  function failure(code) {
    var error = new Error('Verification not completed');
    error.code = code;
    return error;
  }
  var messages = {
    en: ['Checking that you are not a robot…', 'Robot verification could not be completed. Please try again or use the contact options on this page.'],
    hu: ['Ellenőrizzük, hogy nem robot küldi az űrlapot…', 'A robotellenőrzés nem sikerült. Próbálja újra, vagy válasszon másik elérhetőséget az oldalon.'],
    de: ['Wir prüfen, ob die Anfrage von einem Menschen kommt…', 'Die Sicherheitsprüfung konnte nicht abgeschlossen werden. Bitte versuchen Sie es erneut oder nutzen Sie eine andere Kontaktmöglichkeit auf dieser Seite.']
  };
  function language(form) {
    var code = (form.dataset.lang || document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
    return Object.prototype.hasOwnProperty.call(messages, code) ? code : 'en';
  }
  function options(endpoint) {
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 8000);
    return fetch(endpoint, { credentials: 'omit', cache: 'no-store', signal: controller.signal })
      .then(function (res) { if (!res.ok) throw failure('CONFIG'); return res.json(); })
      .then(function (data) {
        var cfg = data && data.turnstile;
        if (!cfg || (cfg.required !== true && cfg.required !== false) || cfg.action !== 'banhalmi_form') throw failure('CONFIG');
        if (cfg.required && (cfg.ready !== true || typeof cfg.siteKey !== 'string' || !cfg.siteKey)) throw failure('CONFIG');
        return cfg;
      }).catch(function () { throw failure('CONFIG'); })
      .finally(function () { clearTimeout(timeout); });
  }
  function showMode(form, cfg) {
    modes.set(form, cfg.required);
    var panel = form.querySelector('[data-robot-check]');
    if (panel) {
      panel.hidden = !cfg.required;
      if (panel.style) {
        if (cfg.required) panel.style.removeProperty('display');
        else panel.style.setProperty('display', 'none', 'important');
      }
    }
  }
  function init() {
    var cfg = window.BANHALMI_CONFIG;
    var forms = document.querySelectorAll('form[data-contact-form]');
    if (!cfg || !cfg.formEndpoint || !forms.length) return;
    // Do not call the production gateway from an embedded preview or local QA origin.
    if (!window.location || window.location.protocol !== 'https:' || window.location.hostname !== cfg.siteDomain) return;
    function open(form) {
      function read(attempt) {
        options(cfg.formEndpoint).then(function (opt) {
          if (modes.has(form)) return; // A submit has already established the current mode.
          showStartupError(form, null);
          showMode(form, opt);
          if (opt.required) start(form, opt);
        }).catch(function () {
          if (modes.has(form)) return;
          if (!attempt) setTimeout(function () { if (!modes.has(form)) read(1); }, 800);
          else showStartupError(form, 'CONFIG');
        });
      }
      read(0);
    }
    var opened = new WeakSet();
    var observer = typeof window.IntersectionObserver === 'function' && new window.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) activate(entry.target); });
    }, { threshold: 0.01 });
    function activate(form) {
      if (opened.has(form)) return;
      opened.add(form);
      if (observer) observer.unobserve(form);
      open(form);
    }
    forms.forEach(function (form) {
      var disclosure = typeof form.closest === 'function' && form.closest('details.quote-calculator-disclosure');
      if (disclosure) disclosure.addEventListener('toggle', function () { if (disclosure.open) activate(form); });
      if (typeof form.addEventListener === 'function') form.addEventListener('focusin', function () { activate(form); }, { once: true });
      if (observer) observer.observe(form);
      else if (!disclosure || disclosure.open) activate(form);
    });
  }
  function showStartupError(form, code) {
    var panel = form.querySelector('[data-robot-check]');
    if (!panel || typeof panel.querySelector !== 'function') return;
    var status = panel.querySelector('[data-verification-startup-status]');
    if (!code) {
      if (status) status.remove();
      return;
    }
    if (!status) {
      status = document.createElement('span');
      status.setAttribute('data-verification-startup-status', '');
      status.setAttribute('role', 'status');
      panel.appendChild(status);
    }
    status.textContent = messages[language(form)][1] + ' (CF: ' + code + ')';
  }
  function load() {
    if (window.turnstile && typeof window.turnstile.render === 'function') return Promise.resolve(window.turnstile);
    if (!loaded) loaded = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      var timer = setTimeout(fail, 15000);
      function fail() { clearTimeout(timer); script.remove(); loaded = null; reject(failure('SCRIPT')); }
      script.onerror = fail;
      script.onload = function () {
        clearTimeout(timer);
        if (!window.turnstile || typeof window.turnstile.render !== 'function') { fail(); return; }
        resolve(window.turnstile);
      };
      document.head.appendChild(script);
    });
    return loaded;
  }
  function remove(form) {
    var current = widgets.get(form);
    if (!current) return;
    widgets.delete(form);
    clearTimeout(current.retryTimer);
    current.token = null;
    if (current.waiter) current.waiter(failure('RESET'));
    if (current.id != null) {
      try { current.api.remove(current.id); } catch (e) {}
    }
    if (current.host) current.host.remove();
  }
  function start(form, cfg) {
    remove(form);
    showStartupError(form, null);
    var current = { id: null, siteKey: cfg.siteKey, action: cfg.action, retryTimer: null, retried: false };
    widgets.set(form, current);
    function active() { return widgets.get(form) === current; }
    function fail(code) {
      if (!active()) return;
      current.token = null;
      current.error = failure(code);
      showStartupError(form, code);
      if (current.waiter) current.waiter(current.error);
    }
    function clearToken() {
      if (active()) current.token = null;
    }
    function recover(code) {
      if (!active()) return;
      clearToken();
      if (current.retryTimer) return;
      if (!recoverable[code] || current.retried || typeof current.api.reset !== 'function') { fail(code); return; }
      current.retried = true;
      current.retryTimer = setTimeout(function () {
        current.retryTimer = null;
        if (!active()) return;
        try { current.api.reset(current.id); }
        catch (e) { fail('WIDGET'); }
      }, 1200);
    }
    load().then(function (api) {
      if (!active()) return;
      current.api = api;
      var host = current.host = document.createElement('div');
      host.setAttribute('data-form-verification', '');
      var panel = form.querySelector('[data-robot-check]');
      (panel || form).appendChild(host);
      current.id = api.render(host, {
        sitekey: cfg.siteKey,
        action: cfg.action,
        language: language(form),
        execution: 'render',
        appearance: 'always',
        size: 'compact',
        theme: 'auto',
        retry: 'never',
        'response-field': false,
        'refresh-expired': 'auto',
        'refresh-timeout': 'auto',
        callback: function (value) {
          if (!active() || current.error) return;
          if (typeof value !== 'string' || !value) { fail('TOKEN'); return; }
          current.token = value;
          current.issuedAt = Date.now();
          current.retried = false;
          if (current.waiter) current.waiter(null, value);
        },
        'error-callback': function (code) {
          var value = String(code || '');
          recover(/^\d{6}$/.test(value) ? value : 'WIDGET');
          return true;
        },
        'expired-callback': clearToken,
        'timeout-callback': clearToken,
        'unsupported-callback': function () { fail('BROWSER'); }
      });
      if (current.id == null) fail('WIDGET');
    }).catch(function (error) { fail(error && error.code || 'WIDGET'); });
    return current;
  }
  function awaitToken(current) {
    if (current.error) return Promise.reject(current.error);
    if (current.token) return Promise.resolve(current.token);
    if (current.waiter) return Promise.reject(failure('BUSY'));
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { finish(failure('TIMEOUT')); }, 120000);
      function finish(error, value) {
        clearTimeout(timer);
        current.waiter = null;
        if (error) reject(error);
        else resolve(value);
      }
      current.waiter = finish;
    });
  }
  async function run(form, endpoint) {
    var cfg = await options(endpoint);
    showStartupError(form, null);
    showMode(form, cfg);
    if (!cfg.required) { remove(form); return; }
    var current = widgets.get(form);
    if (current && current.waiter) throw failure('BUSY');
    // Keep the pre-started widget if it still matches the live configuration.
    // Cloudflare tokens expire after five minutes. Leave a safety margin for delivery.
    if (!current || current.siteKey !== cfg.siteKey || current.action !== cfg.action ||
        (current.token && Date.now() - current.issuedAt >= 240000)) current = start(form, cfg);
    try {
      return await awaitToken(current);
    } finally { remove(form); }
  }
  window.BANHALMI_FORM_VERIFICATION = {
    isRateLimited: function (status, data) {
      if (status === 429) return true;
      if (!data || data.ok !== false) return false;
      var code = String(data.code || '').toLowerCase();
      var error = String(data.error || '').trim();
      return /^(rate_limit|rate_limited|too_many_requests)$/.test(code) ||
        /^(?:error:\s*)?please wait before (?:trying again|sending another request)[.!]?$/i.test(error);
    },
    rateLimitMessage: function (form) {
      return {
        en: 'Too many requests in a short time. Your details are still here. Please wait before trying again, or contact us by email.',
        hu: 'Rövid időn belül túl sok kérés érkezett. A beírt adatok megmaradtak. Kérjük, várjon az újabb próbával, vagy írjon nekünk e-mailt.',
        de: 'Zu viele Anfragen in kurzer Zeit. Ihre Eingaben sind noch da. Bitte warten Sie vor einem erneuten Versuch oder schreiben Sie uns eine E-Mail.'
      }[language(form)];
    },
    token: async function (form, endpoint) {
      failures.delete(form);
      try { return await run(form, endpoint); }
      catch (error) {
        failures.set(form, error && error.code || 'WIDGET');
        throw error;
      }
    },
    message: function (form, failed) {
      if (!failed && modes.get(form) === false) {
        return {en: "Sending…", hu: "Küldés…", de: "Wird gesendet…"}[language(form)];
      }
      var code = failed && failures.get(form);
      return messages[language(form)][failed ? 1 : 0] + (code ? ' (CF: ' + code + ')' : '');
    }
  };
  if (typeof document.addEventListener === 'function') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }
})();
