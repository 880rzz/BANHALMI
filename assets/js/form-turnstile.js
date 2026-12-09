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
    // The operator's setting is reported by the normal form service, not by client overrides.
    options(cfg.formEndpoint).then(function (opt) {
      forms.forEach(function (form) { if (!modes.has(form)) showMode(form, opt); });
    }).catch(function () { /* Keep the required-by-default presentation; submit will check again. */ });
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
    if (current.id != null) {
      try { current.api.remove(current.id); } catch (e) {}
    }
    current.host.remove();
  }
  async function run(form, endpoint) {
    var cfg = await options(endpoint);
    showMode(form, cfg);
    if (!cfg.required) return; // undefined omits the response field from the JSON payload.
    var api = await load();
    remove(form);
    var lang = language(form);
    var host = document.createElement('div');
    host.setAttribute('data-form-verification', '');
    var panel = form.querySelector('[data-robot-check]');
    if (panel) panel.appendChild(host);
    else form.appendChild(host);
    try {
      return await new Promise(function (resolve, reject) {
        var current = { api: api, host: host, id: null };
        widgets.set(form, current);
        var completed = false, retried = false, retryTimer;
        var timer = setTimeout(function () { fail('TIMEOUT'); }, 120000);
        function finish() { completed = true; clearTimeout(timer); clearTimeout(retryTimer); }
        function fail(code) {
          if (completed) return;
          finish();
          reject(failure(code));
        }
        // Recover once from a documented load/timeout error. Do not retry
        // a rejected challenge, a bad site key or an unauthorized hostname.
        function recover(code) {
          if (completed) return true;
          if (!recoverable[code] || typeof api.reset !== 'function') { fail(code); return true; }
          if (retryTimer) return true;
          if (retried) { fail(code); return true; }
          retried = true;
          retryTimer = setTimeout(function () {
            retryTimer = null;
            if (completed) return;
            try { api.reset(current.id); api.execute(current.id); }
            catch (e) { fail('WIDGET'); }
          }, 1200);
          return true;
        }
        try {
          current.id = api.render(host, {
            sitekey: cfg.siteKey,
            action: cfg.action,
            language: lang,
            execution: 'execute',
            appearance: 'always',
            size: 'compact',
            theme: 'auto',
            retry: 'never',
            'response-field': false,
            'refresh-expired': 'never',
            'refresh-timeout': 'never',
            callback: function (value) {
              if (completed) return;
              if (typeof value !== 'string' || !value) { fail('TOKEN'); return; }
              finish();
              resolve(value);
            },
            'error-callback': function (code) {
              var value = String(code || '');
              return recover(/^\d{6}$/.test(value) ? value : 'WIDGET');
            },
            'expired-callback': function () { fail('EXPIRED'); },
            'timeout-callback': function () { recover('110620'); },
            'unsupported-callback': function () { fail('BROWSER'); }
          });
          if (current.id == null) { fail('WIDGET'); return; }
          if (!completed) api.execute(current.id);
        } catch (e) { fail('WIDGET'); }
      });
    } finally { remove(form); }
  }
  window.BANHALMI_FORM_VERIFICATION = {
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
