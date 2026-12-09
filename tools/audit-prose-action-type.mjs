import { chromium } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(process.env.AUDIT_SITE_DIR ?? '.');
const origin = new URL(process.env.AUDIT_BASE_URL ?? 'http://127.0.0.1:4173');
const widths = (process.env.AUDIT_WIDTHS ?? '390,1440').split(',').map(Number);
const skip = new Set(['.git', '.github', '_site', 'artifacts', 'node_modules', 'tests', 'tools']);
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const name = join(dir, entry.name);
  return entry.isDirectory() ? (skip.has(entry.name) ? [] : files(name)) : (/\.html$/.test(name) ? [name] : []);
});
const routes = files(root).filter((file) => {
  const content = readFileSync(file, 'utf8');
  return /<main\b/i.test(content) && /\/assets\/css\/site\.css\?v=/.test(content) &&
    !/http-equiv=["']refresh["']/i.test(content);
}).map((file) => '/' + relative(root, file).replace(/(^|\/)index\.html$/, '$1'));

const browser = await chromium.launch({ executablePath: process.env.AUDIT_CHROMIUM || undefined });
const issues = [];
const counts = { prose: 0, actions: 0 };
try {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.route('**/*', (route) => {
      const request = route.request();
      return new URL(request.url()).origin === origin.origin && !['image','media','font'].includes(request.resourceType())
        ? route.continue() : route.abort();
    });
    let cursor = 0;
    await Promise.all(Array.from({ length: 5 }, async () => {
      const page = await context.newPage();
      try {
        for (let at = cursor++; at < routes.length; at = cursor++) {
          const route = routes[at];
          try {
            const response = await page.goto(new URL(route, origin).href, { waitUntil: 'load', timeout: 20000 });
            if (!response?.ok()) throw Error('HTTP ' + response?.status());
            // Test the actual content of the calculator, not only its closed summary.
            const calc = page.locator('#quote-calculator > summary');
            if (await calc.count() && (await calc.first().isVisible())) await calc.first().click();
            const result = await page.evaluate(() => {
              const action = '.btn,.btn-link,.button,.button-secondary,.partner-cta,.fp-primary-action,.quote-pdf-button,main button[type="submit"],main input[type="submit"],main [role="button"][href]';
              const ignored = '[aria-hidden="true"],.visually-hidden,.sr-only,.eyebrow,.kicker,.badge,.pill,.quote-money,.quote-amount,.quote-total,sup,sub,code,kbd';
              const visible = (el) => !!el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
              const size = (el, pseudo) => getComputedStyle(el, pseudo).fontSize;
              const base = size(document.documentElement);
              const problems = [];
              let prose = 0, actions = 0;
              const label = (el) => el.tagName + '.' + (el.getAttribute('class') || '') + ' ' + el.textContent.trim().slice(0, 40);
              for (const el of document.querySelectorAll('main :is(p,li,dd,blockquote,.option-row > span,.category-card > span > em) :is(strong,b,em,i,mark,a,span)')) {
                if (!visible(el) || !el.textContent.trim() || el.closest(action + ',' + ignored) ||
                    el.closest('main nav,h1,h2,h3,h4,h5,h6')) continue;
                prose++;
                if (size(el) !== size(el.parentElement)) problems.push(label(el) + ' prose ' + size(el) + ' ≠ ' + size(el.parentElement));
              }
              for (const el of document.querySelectorAll(action + ',a.nav-cta')) {
                if (!visible(el) || !(el.textContent.trim() || el.value)) continue;
                const actual = size(el, el.matches('.nav-cta') ? '::after' : undefined);
                actions++;
                if (actual !== base) problems.push(label(el) + ' action ' + actual + ' ≠ ' + base);
                for (const child of el.querySelectorAll('strong,b,em,i,mark,span')) {
                  if (!visible(child) || !child.textContent.trim() || child.closest(ignored)) continue;
                  if (size(child) !== size(child.parentElement)) problems.push(label(child) + ' nested action label mismatch');
                }
              }
              return { problems, prose, actions };
            });
            counts.prose += result.prose;
            counts.actions += result.actions;
            issues.push(...result.problems.map((issue) => width + 'px ' + route + ' ' + issue));
          } catch (error) {
            issues.push(width + 'px ' + route + ' ' + error.message);
          }
        }
      } finally { await page.close(); }
    }));
    await context.close();
  }
} finally { await browser.close(); }
if (routes.length < 50 || counts.prose < 100 || counts.actions < 100) {
  issues.push('Insufficient coverage: ' + JSON.stringify({ routes: routes.length, ...counts }));
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Prose and action typography PASS: ${routes.length} pages × ${widths.length} widths; ${counts.prose} inline text and ${counts.actions} action labels.`);
}
