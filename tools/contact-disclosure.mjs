import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const localized = {
  en: { phone: 'Show phone number', email: 'Show email address', whatsapp: 'Open WhatsApp' },
  hu: { phone: 'Telefonszám megtekintése', email: 'E-mail megtekintése', whatsapp: 'WhatsApp megnyitása' },
  de: { phone: 'Telefonnummer anzeigen', email: 'E-Mail anzeigen', whatsapp: 'WhatsApp öffnen' }
};
const EMAIL = /(?:hello@(?:norbertbanhalmi\.com|banhalmiphotography\.com)|viko@banhalmi\.at)/gi;
const PHONE = /\+(?:43\s*677\s*616\s*55592|43\s*677\s*647\s*332\s*62|36\s*30\s*478\s*8850|36\s*70\s*469\s*83\s*97)/g;
const ANCHOR = /<a\b[^>]*\bhref=["']((?:tel:|mailto:|https:\/\/wa\.me\/)[^"']+)["'][^>]*>[\s\S]*?<\/a>/gi;
const INERT = /<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi;
export const CONTACT_PREFIX_PAGES = new Set(['contact/index.html','hu/kapcsolat/index.html','de-at/kontakt/index.html']);
const staticScript = '<script defer src="/assets/js/contact-disclosure.js?v=1"></script>';
const quoteBundleScript = '<script defer src="/assets/js/quote-path-picker.js?v=20261224-reveal-bundle-v2"></script>';

function containContact(text) {
  return !!text.match(EMAIL) || !!text.match(PHONE);
}

export function contactDisclosure(anchor, locale, kind, inFooter = false, showPrefix = false, compact = false) {
  const prefix = kind === 'phone' && showPrefix ? anchor.match(/\bhref=["']tel:(\+(?:43|36))(?=[\d\s"'])/i)?.[1] : '';
  const label = prefix ? `${prefix} · ${localized[locale][kind]}` : localized[locale][kind];
  if (inFooter) {
    return `<details class="footer-contact-disclosure" data-contact-disclosure="${kind}"><summary>${label}</summary>${anchor}</details>`;
  }
  const contents = anchor.slice(anchor.indexOf('>') + 1, -4);
  const qualifiers = contents.match(/(?:Austria|Hungary|Ausztria|Magyarország|Österreich|Ungarn)\s*·/u)?.[0].replace(/\s*·/, '');
  const aria = qualifiers ? ` aria-label="${label} (${qualifiers})"` : '';
  const compactLabel = compact && prefix && qualifiers ? `${prefix} · ${qualifiers}` : '';
  return `<button type="button" data-contact-reveal="${kind}"${compactLabel ? ' data-contact-compact=""' : ''}${aria}>${compactLabel || label}</button><template data-contact-target>${anchor}</template>`;
}

export function rewriteContactDisclosure(html, showPrefix = false) {
  const locale = html.match(/<html\b[^>]*\blang="(hu|de)/i)?.[1].toLowerCase() || 'en';
  const afterHead = html.indexOf('<body');
  if (afterHead === -1) return html;
  const before = html.slice(0, afterHead);
  let body = html.slice(afterHead);
  // Normalize already-disclosed labels too, preserving the original inert target.
  body = body.replace(/<button\b[^>]*data-contact-reveal="(phone|email)"[^>]*>[\s\S]*?<\/button><template data-contact-target>(<a\b[\s\S]*?<\/a>)<\/template>/gi,
    (entry, kind, anchor) => contactDisclosure(anchor, locale, kind, false, showPrefix, entry.startsWith('<button type="button" data-contact-reveal="phone" data-contact-compact=""')));
  body = body.replace(/<details\b[^>]*data-contact-disclosure="(phone|email)"[^>]*><summary>[\s\S]*?<\/summary>(<a\b[^>]*>[\s\S]*?<\/a>)<\/details>/gi,
    (_entry, kind, anchor) => contactDisclosure(anchor, locale, kind, true, showPrefix));
  // One pass over contact anchors or literal body text. Never rewrite scripts,
  // metadata, user-provided form values or already concealed contact targets.
  let inFooter = false;
  const parts = /<(?:script|style|template|noscript|details\b[^>]*data-contact-disclosure)\b[^>]*>[\s\S]*?<\/(?:script|style|template|noscript|details)>|<a\b[^>]*>[\s\S]*?<\/a>|<[^>]+>|[^<]+/gi;
  body = body.replace(parts, token => {
    if (/^<footer\b/i.test(token)) inFooter = true;
    if (/^<\/footer\b/i.test(token)) inFooter = false;
    if (/^<a\b/i.test(token)) {
      return token.replace(ANCHOR, (anchor, href) => {
        if (href.startsWith('https://wa.me/')) {
          // A generic WhatsApp link opens the chat without showing its routing number.
          return anchor.replace(/>[\s\S]*?<\/a>$/, (value) => containContact(value) ? `>${localized[locale].whatsapp}</a>` : value);
        }
        if (href.startsWith('mailto:') && !containContact(href)) return anchor;
        return contactDisclosure(anchor, locale, href.startsWith('tel:') ? 'phone' : 'email', inFooter, showPrefix);
      });
    }
    if (token.startsWith('<')) return token;
    return token.replace(EMAIL, value => contactDisclosure(`<a href="mailto:${value}">${value}</a>`, locale, 'email'))
      .replace(PHONE, value => contactDisclosure(`<a href="tel:${value.replace(/\s/g, '')}">${value}</a>`, locale, 'phone', false, showPrefix));
  });
  const bundled = before.includes(quoteBundleScript);
  const inject = body.includes('data-contact-reveal=') && !bundled && !body.includes(staticScript);
  if (bundled && body.includes(staticScript)) throw new Error('Quote contact disclosure is loaded twice');
  return before + (inject ? body.replace('</body>', `${staticScript}</body>`) : body);
}

const ignore = new Set(['.git', '.github', 'node_modules', '_site', 'artifacts']);
function htmlFiles(dir) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    if (ignore.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? htmlFiles(full) : entry.name.endsWith('.html') ? [full] : [];
  });
}

function run(write) {
  const bundle = fs.readFileSync('assets/js/quote-path-picker.js', 'utf8');
  const reveal = fs.readFileSync('assets/js/contact-disclosure.js', 'utf8');
  if (!bundle.endsWith(reveal)) throw new Error('Quote contact disclosure bundle must retain the exact delegated reveal implementation');
  let total = 0;
  let changed = 0;
  for (const file of htmlFiles('.')) {
    const html = fs.readFileSync(file, 'utf8');
    const next = rewriteContactDisclosure(html, CONTACT_PREFIX_PAGES.has(file.split(path.sep).join('/')));
    if (next !== html) {
      if (!write) throw new Error(`${file}: unprotected contact presentation or missing reveal script`);
      fs.writeFileSync(file, next);
      changed++;
    }
    const body = next.split(/<body\b/i)[1] || '';
    const display = body.replace(INERT, '').replace(/<details\b[^>]*data-contact-disclosure[^>]*>[\s\S]*?<\/details>/gi, '');
    for (const match of display.matchAll(/>([^<]*)</g)) {
      if (containContact(match[1])) throw new Error(`${file}: rendered contact token escaped disclosure`);
    }
    if (next.includes('data-contact-disclosure=') || next.includes('data-contact-reveal=')) total++;
  }
  if (total < 55) throw new Error('Expected sitewide direct-contact disclosure coverage');
  console.log(`Direct-contact disclosure: ${total} pages, ${changed} rewritten.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run(process.argv.includes('--write'));
