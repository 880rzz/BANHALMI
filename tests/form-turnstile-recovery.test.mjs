import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../assets/js/form-turnstile.js', import.meta.url), 'utf8');

function fixture(sequence, options = {}) {
  const calls = { render: 0, execute: 0, reset: 0, remove: 0, detached: 0 };
  const host = { setAttribute() {}, remove() { calls.detached++; } };
  const panel = { hidden: false, appendChild() {} };
  const form = { dataset: { lang: 'hu' }, querySelector() { return panel; } };
  let widget, configRequests = 0;
  let alive = true;
  const window = {
    turnstile: {
      render(_host, config) { calls.render++; widget = config; return 0; },
      execute(id) {
        assert.equal(id, 0);
        const outcome = sequence[calls.execute++];
        if (typeof outcome === 'string') widget['error-callback'](outcome);
        else if (outcome === null) widget['timeout-callback']();
        else widget.callback('returned-verified-token');
      },
      reset() { calls.reset++; },
      remove() { calls.remove++; alive = false; },
    }
  };
  if (options.initOrigin) {
    window.location = new URL(options.initOrigin);
    window.BANHALMI_CONFIG = { formEndpoint: '/fixture', siteDomain: 'www.banhalmiphotography.com' };
  }
  runInNewContext(source, {
    window, AbortController,
    document: { documentElement: { lang: 'hu' }, createElement() { return host; }, readyState: 'complete', addEventListener() {}, querySelectorAll() { return options.initOrigin ? [form] : []; } },
    fetch: async () => { configRequests++; return { ok: !options.configFails, json: async () => ({
      turnstile: options.invalidMode ? { ready: true, action: 'banhalmi_form' } : { ready: options.required !== false, required: options.required !== false, siteKey: 'fixture-only', action: 'banhalmi_form' }
    }) }; },
    setTimeout: (callback, delay) => setTimeout(callback, delay === 1200 ? 0 : delay),
    clearTimeout,
  });
  return { calls, form, panel, configRequests: () => configRequests, api: window.BANHALMI_FORM_VERIFICATION, settings: () => widget, alive: () => alive };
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
  const { calls, form, api } = fixture([null, '110600']);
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
