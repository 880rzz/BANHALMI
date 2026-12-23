import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../assets/js/form-turnstile.js', import.meta.url), 'utf8');

function fixture(sequence, options = {}) {
  const calls = { render: 0, execute: 0, reset: 0, remove: 0, detached: 0 };
  const host = { setAttribute() {}, remove() { calls.detached++; } };
  const panel = { hidden: false, appendChild(node) { if (node['data-verification-startup-status'] === '') startup = node; }, querySelector() { return startup; } };
  const disclosure = { open: false, addEventListener(_type, cb) { toggle = cb; } };
  const form = { dataset: { lang: 'hu' }, querySelector() { return panel; }, addEventListener(_type, cb) { focus = cb; }, closest() { return options.disclosure ? disclosure : null; } };
  let widget, configRequests = 0, intersect, focus, toggle, startup;
  let alive = true;
  const window = {
    turnstile: {
      render(_host, config) {
        calls.render++; widget = config;
        assert.equal(config.execution, 'render');
        queueMicrotask(runChallenge);
        return 0;
      },
      reset() { calls.reset++; queueMicrotask(runChallenge); },
      remove() { calls.remove++; alive = false; },
    }
  };
  function runChallenge() {
    const outcome = sequence[calls.execute++];
    if (typeof outcome === 'string') widget['error-callback'](outcome);
    else if (outcome === null) widget['timeout-callback']();
    else if (outcome !== false) widget.callback('returned-verified-token');
  }
  if (options.observed) window.IntersectionObserver = function (cb) { intersect = cb; this.observe = () => {}; this.unobserve = () => {}; };
  if (options.initOrigin) {
    window.location = new URL(options.initOrigin);
    window.BANHALMI_CONFIG = { formEndpoint: '/fixture', siteDomain: 'www.banhalmiphotography.com' };
  }
  runInNewContext(source, {
    window, AbortController,
    document: { documentElement: { lang: 'hu' }, createElement(kind) { return kind === 'span' ? {setAttribute(k, v) { this[k] = v; }, remove() { startup = undefined; }} : host; }, readyState: 'complete', addEventListener() {}, querySelectorAll() { return options.initOrigin ? [form] : []; } },
    fetch: async () => { configRequests++; return { ok: !options.configFails && !(options.failFirstConfig && configRequests === 1), json: async () => ({
      turnstile: options.invalidMode ? { ready: true, action: 'banhalmi_form' } : { ready: options.required !== false, required: options.required !== false, siteKey: 'fixture-only', action: 'banhalmi_form' }
    }) }; },
    setTimeout: (callback, delay) => setTimeout(callback, delay === 1200 || delay === 800 ? 0 : delay),
    clearTimeout,
  });
  return { calls, form, panel, configRequests: () => configRequests, api: window.BANHALMI_FORM_VERIFICATION, visibility: yes => intersect([{ target: form, isIntersecting: yes }]), focus: () => focus(), expand: () => { disclosure.open = true; toggle(); }, startup: () => startup?.textContent, settings: () => widget, alive: () => alive };
}

test('retries one documented iframe load error and still returns only a widget token', async () => {
  const { calls, form, api, settings, alive } = fixture(['200500', true]);
  assert.equal(await api.token(form, '/fixture'), 'returned-verified-token');
  assert.equal(settings().retry, 'never');
  assert.equal(settings()['response-field'], false);
  assert.deepEqual(calls, { render: 1, execute: 2, reset: 1, remove: 1, detached: 1 });
  assert.equal(alive(), false);
});

test('a repeated timeout never submits or retries endlessly and gives a support code', async () => {
  const { calls, form, api } = fixture(['110620', '110600']);
  await assert.rejects(api.token(form, '/fixture'), { code: '110600' });
  assert.equal(calls.reset, 1);
  assert.equal(calls.execute, 2);
  assert.match(api.message(form, true), /CF: 110600/);
  assert.equal(calls.remove, 1);
});

test('an unauthorized hostname or a rejected challenge is never retried', async () => {
  for (const code of ['110200', '600010']) {
    const { calls, form, api } = fixture([code]);
    await assert.rejects(api.token(form, '/fixture'), { code });
    assert.equal(calls.execute, 1);
    assert.equal(calls.reset, 0);
  }
});

test('unavailable gateway config never starts the widget', async () => {
  const { calls, form, api } = fixture([], { configFails: true });
  await assert.rejects(api.token(form, '/fixture'), { code: 'CONFIG' });
  assert.equal(calls.render, 0);
});

test('explicit operator-off mode hides the inactive panel and does not render a widget', async () => {
  const { calls, form, panel, api } = fixture([], { required: false });
  const result = await api.token(form, '/fixture');
  assert.equal(result, undefined);
  assert.equal(JSON.stringify({ 'cf-turnstile-response': result }), '{}');
  assert.equal(panel.hidden, true);
  assert.equal(calls.render, 0);
});

test('missing mode is not interpreted as disabled', async () => {
  const { calls, form, panel, api } = fixture([], { invalidMode: true });
  await assert.rejects(api.token(form, '/fixture'), { code: 'CONFIG' });
  assert.equal(panel.hidden, false);
  assert.equal(calls.render, 0);
});

test('initial display checks the operator mode on canonical production only', async () => {
  const local = fixture([], { required: false, initOrigin: 'http://127.0.0.1:4173' });
  assert.equal(local.configRequests(), 0);
  assert.equal(local.panel.hidden, false);
  const production = fixture([], { required: false, initOrigin: 'https://www.banhalmiphotography.com' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(production.configRequests(), 1);
  assert.equal(production.panel.hidden, true);
  assert.equal(production.calls.render, 0);
});

test('visible form starts verification without submitting, then a token is consumed only once', async () => {
  const x = fixture([true, true], { observed: true, initOrigin: 'https://www.banhalmiphotography.com' });
  x.visibility(false);
  assert.equal(x.configRequests(), 0);
  x.visibility(true);
  x.focus();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(x.configRequests(), 1);
  assert.equal(x.calls.render, 1);
  assert.equal(x.calls.remove, 0);
  assert.equal(x.settings()['refresh-expired'], 'auto');
  assert.equal(x.settings()['refresh-timeout'], 'auto');
  assert.equal(await x.api.token(x.form, '/fixture'), 'returned-verified-token');
  assert.equal(x.calls.render, 1);
  assert.equal(x.calls.remove, 1);
  await x.api.token(x.form, '/fixture');
  assert.equal(x.calls.render, 2);
});

test('expired token is cleared until Cloudflare produces a fresh one', async () => {
  const x = fixture([true], { observed: true, initOrigin: 'https://www.banhalmiphotography.com' });
  x.visibility(true);
  await new Promise(resolve => setImmediate(resolve));
  x.settings()['expired-callback']();
  let resolved = false;
  const got = x.api.token(x.form, '/fixture').then(value => { resolved = true; return value; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(resolved, false);
  x.settings().callback('fresh-only');
  assert.equal(await got, 'fresh-only');
  assert.equal(x.calls.render, 1);
});

test('opening the calculator starts one shared configuration check before focus or scrolling', async () => {
  const x = fixture([true], { observed: true, disclosure: true, initOrigin: 'https://www.banhalmiphotography.com' });
  assert.equal(x.configRequests(), 0);
  x.expand();
  x.focus();
  x.visibility(true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(x.configRequests(), 1);
  assert.equal(x.calls.render, 1);
});

test('one failed configuration request is retried once without submission', async () => {
  const x = fixture([true], { observed: true, disclosure: true, failFirstConfig: true, initOrigin: 'https://www.banhalmiphotography.com' });
  x.expand();
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(x.configRequests(), 2);
  assert.equal(x.calls.render, 1);
  assert.equal(x.startup(), undefined);
});

test('starting remains fail closed and explains a second configuration failure before submit', async () => {
  const x = fixture([], { observed: true, configFails: true, initOrigin: 'https://www.banhalmiphotography.com' });
  x.visibility(true);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(x.configRequests(), 2);
  assert.equal(x.calls.render, 0);
  assert.match(x.startup(), /CF: CONFIG/);
  await assert.rejects(x.api.token(x.form, '/fixture'), { code: 'CONFIG' });
});

test('delivery cooldown is recognized without turning unknown outcomes into a success or retry', () => {
  const { form, api } = fixture([]);
  assert.equal(api.isRateLimited(429, null), true);
  assert.equal(api.isRateLimited(400, {ok:false, code:'rate_limited'}), true);
  assert.equal(api.isRateLimited(400, {ok:false, error:'Please wait before trying again.'}), true);
  // Exact response text from the active shared Apps Script cooldown branch.
  assert.equal(api.isRateLimited(400, {ok:false, error:'Please wait before sending another request.'}), true);
  assert.equal(api.isRateLimited(200, {ok:true, error:'Please wait before sending another request.'}), false);
  assert.equal(api.isRateLimited(400, {ok:false, error:'Please wait while we check the request.'}), false);
  assert.equal(api.isRateLimited(502, {ok:false, error:'The form service is temporarily unavailable.'}), false);
  assert.equal(api.isRateLimited(200, {ok:true, error:'Please wait before trying again.'}), false);
  assert.match(api.rateLimitMessage(form), /beírt adatok megmaradtak/);
  form.dataset.lang = 'de';
  assert.match(api.rateLimitMessage(form), /Ihre Eingaben sind noch da/);
  form.dataset.lang = 'en';
  assert.match(api.rateLimitMessage(form), /Your details are still here/);
});
