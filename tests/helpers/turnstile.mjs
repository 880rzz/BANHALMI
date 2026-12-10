import { expect } from '@playwright/test';

const endpoint = '**/api/banhalmi-form';

export async function mockTurnstile(page) {
  await page.route(endpoint, route => {
    if (route.request().method() !== 'GET') return route.abort();
    return route.fulfill({ json: { turnstile: { ready: true, required: true, siteKey: 'not-a-real-sitekey', action: 'banhalmi_form' } } });
  });
  await page.route('https://challenges.cloudflare.com/turnstile/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: `let sequence = 0;
      const widgets = new Map();
      window.turnstile = {
        render(host, settings) {
          window.__verifiedFormOptions = [settings.action, settings.language, settings['response-field']];
          const id = ++sequence;
          widgets.set(id, settings);
          if (settings.execution === 'render') queueMicrotask(() => window.turnstile.execute(id));
          return id;
        },
        execute(id) {
          const options = widgets.get(id);
          if (window.__failFormVerification) options['error-callback']();
          else options.callback('mock-token-' + id);
        },
        remove(id) { widgets.delete(id); }
      };`
  }));
}

export async function mockFormPost(page, handle) {
  await page.route(endpoint, async route => {
    if (route.request().method() !== 'POST') return route.fallback();
    const data = route.request().postDataJSON();
    expect(data['cf-turnstile-response']).toMatch(/^mock-token-\d+$/);
    expect(data).not.toHaveProperty('turnstileToken');
    return handle(route);
  });
}
