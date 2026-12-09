/* Form abuse prevention. The response token exists only in this request. */
(function () {
  'use strict';
  var configured, loaded;
  var widgets = new WeakMap();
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
    if (!configured) {
      configured = fetch(endpoint, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(8000) })
        .then(function (res) { if (!res.ok) throw new Error('Verification configuration unavailable'); return res.json(); })
        .then(function (data) {
          var cfg = data && data.turnstile;
          if (!cfg || cfg.ready !== true || typeof cfg.siteKey !== 'string' || !cfg.siteKey || cfg.action !== 'banhalmi_form') throw new Error('Verification configuration unavailable');
          return cfg;
        }).catch(function (err) { configured = null; throw err; });
    }
    return configured;
  }
  function load() {
    if (window.turnstile && typeof window.turnstile.render === 'function') return Promise.resolve(window.turnstile);
    if (!loaded) loaded = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      var timer = setTimeout(fail, 15000);
      function fail() { clearTimeout(timer); script.remove(); loaded = null; reject(new Error('Verification unavailable')); }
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
  async function token(form, endpoint) {
    var cfg = await options(endpoint);
    var api = await load();
    remove(form);
    var lang = language(form);
    var host = document.createElement('div');
    host.setAttribute('data-form-verification', '');
    var submit = form.querySelector('[type=submit]');
    if (submit && submit.parentNode) submit.parentNode.insertBefore(host, submit);
    else form.appendChild(host);
    try {
      return await new Promise(function (resolve, reject) {
        var current = { api: api, host: host, id: null };
        widgets.set(form, current);
        var timer = setTimeout(fail, 120000);
        function fail() { clearTimeout(timer); reject(new Error('Verification not completed')); }
        try {
          current.id = api.render(host, {
            sitekey: cfg.siteKey,
            action: cfg.action,
            language: lang,
            execution: 'execute',
            appearance: 'interaction-only',
            size: 'compact',
            theme: 'auto',
            retry: 'never',
            'response-field': false,
            'refresh-expired': 'never',
            'refresh-timeout': 'never',
            callback: function (value) {
              if (typeof value !== 'string' || !value) { fail(); return; }
              clearTimeout(timer);
              resolve(value);
            },
            'error-callback': fail,
            'expired-callback': fail,
            'timeout-callback': fail
          });
          if (current.id == null) { fail(); return; }
          api.execute(current.id);
        } catch (e) { fail(); }
      });
    } finally { remove(form); }
  }
  window.BANHALMI_FORM_VERIFICATION = {
    token: token,
    message: function (form, failed) { return messages[language(form)][failed ? 1 : 0]; }
  };
})();
