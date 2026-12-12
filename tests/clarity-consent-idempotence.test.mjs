import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../assets/js/analytics.js', import.meta.url), 'utf8');

function fixture() {
  const elements = new Map();
  const events = new Map();
  let choice = null;
  const window = { addEventListener(type, fn) { events.set(type, fn); } };
  const head = {
    appendChild(node) { elements.set(node.id, node); node.parentNode = head; },
    removeChild(node) { elements.delete(node.id); node.parentNode = null; }
  };
  const document = {
    head,
    cookie: '',
    readyState: 'complete',
    getElementById(id) { return elements.get(id); },
    createElement() { return {}; },
    querySelectorAll() { return []; }
  };
  const localStorage = { getItem() { return choice ? JSON.stringify({ version: '3.0', choice, savedAt: Date.now() }) : null; } };
  runInNewContext(source, {
    window, document, localStorage, location: { hostname: 'www.banhalmiphotography.com' }, Date,
    setTimeout() { return 1; }, clearTimeout() {}
  }, { filename: 'analytics.js' });
  events.get('pointerdown')();
  return { window, elements, saveChoice(value) { choice = value; } };
}

test('repeated analytics grant retains the already-loaded Clarity provider', () => {
  const f = fixture();
  assert.equal(f.elements.size, 0, 'No optional script before permission');
  f.saveChoice('all');
  f.window.BANHALMI_ANALYTICS.grant();
  const script = f.elements.get('banhalmi-clarity');
  assert.ok(script, 'The first accepted consent loads one Clarity tag');
  assert.equal(f.window.clarity.q[0][1].analytics_Storage, 'granted');
  const received = [];
  const installedProvider = (...args) => { received.push(args); };
  f.window.clarity = installedProvider;
  f.window.BANHALMI_ANALYTICS.grant();
  assert.equal(f.window.clarity, installedProvider, 'Reconfirming consent must not displace the loaded SDK');
  assert.equal(f.elements.get('banhalmi-clarity'), script, 'No duplicate tag');
  assert.equal(received[0][0], 'consentv2');
  assert.equal(received[0][1].analytics_Storage, 'granted');
  assert.equal(received[0][1].ad_Storage, 'denied');

  f.saveChoice('essential');
  f.window.BANHALMI_ANALYTICS.revoke();
  assert.ok(received.some(args => args[0] === 'consentv2' && args[1].analytics_Storage === 'denied'));
  assert.equal(f.elements.has('banhalmi-clarity'), false, 'Revocation removes the tag');
  assert.equal(f.window.BANHALMI_ANALYTICS.hasConsent(), false);
  f.saveChoice('all');
  f.window.BANHALMI_ANALYTICS.grant();
  assert.notEqual(f.elements.get('banhalmi-clarity'), script, 'Fresh permission reloads the tag');
  assert.equal(f.window.clarity.q[0][1].analytics_Storage, 'granted');
});
