import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const pricing = JSON.parse(readFileSync(new URL('../pricing.json', import.meta.url), 'utf8'));
const monthly = JSON.parse(readFileSync(new URL('../monthly-photography-policy.json', import.meta.url), 'utf8'));
const packages = Object.fromEntries(pricing.services.flatMap(service => service.packages ?? []).map(item => [item.code, item.grossEUR]));
packages.eventBusiness = pricing.priceComponentsGrossEUR.businessEventEntry;
const digits = s => s.replace(/[^\d]/g, '');
const eur = amount => new RegExp(`(?:[€\\s]*${amount}[,.]00|\\b${amount}[,.]00)`);
const locales = [
  ['/','/portrait/','/lifestyle/','/event-photography/','/fine-art/','/requestaquote/','/monthly-photography/'],
  ['/hu/','/hu/portre/','/hu/brand/','/hu/rendezvenyfotozas/','/hu/muveszi-fotografia/','/hu/ajanlatkeres/','/hu/havi-ceges-fotokeret/'],
  ['/de-at/','/de-at/portrait/','/de-at/brand/','/de-at/eventfotografie/','/de-at/fine-art/','/de-at/anfrage/','/de-at/fotografie-monatskontingent/'],
];

async function ready(page) {
  await expect(page.locator('[data-pricing-ready="true"]')).toHaveCount(1, {timeout: 10000});
}
test.use({ reducedMotion: 'reduce' });
test.beforeEach(async ({page,baseURL}) => {
  const local = new URL(baseURL).origin;
  await page.route('**/*', route => new URL(route.request().url()).origin === local && !['image','media','font'].includes(route.request().resourceType()) ? route.continue() : route.abort());
});

async function dismissConsent(page) {
  const control = page.locator('.cookie.show [data-decline]');
  await control.waitFor({state:'visible', timeout:2500}).catch(() => {});
  if(await control.isVisible()) await control.click();
}

const amount = page => page.locator('[data-estimate-gross] [data-currency="EUR"]');

for (const [home,portrait,brand,event,art,quote,month] of locales) {
  const journeys = [
    [portrait,'headshotcv','individual_mode','.service-decision-list a[href*="portrait_mode="]'],
    [portrait,'brand60','brand_duration','.service-decision .btn-primary'],
    [brand,'brand120','brand_duration','.service-decision .btn-primary'],
    [event,'eventBusiness','event_duration','.service-decision .btn-primary'],
    [event,'event60','event_duration','.service-decision-list a[href*="event_duration="]'],
    [art,'art60','art_duration','.service-decision .btn-primary'],
  ];
  for (const [route,code,field,selector] of journeys) {
    test(home+' → '+route+' → '+code+' carries the published price to the localized calculator', async ({page}) => {
      test.setTimeout(90000);
      await page.goto(home,{waitUntil:'domcontentloaded'});
      await dismissConsent(page);
      await expect(page.locator('#services .cards > a')).toHaveCount(4);
      await page.locator(`#services .cards > a[href="${route}"]`).press('Enter');
      await expect(page).toHaveURL(new RegExp(route+'$'));
      const service = page.locator('.service-decision');
      await expect(service.locator('.btn-primary')).toHaveCount(1);
      const price = await service.locator(`[data-decision-price="${code}"]`).innerText();
      expect(Number(digits(price))).toBe(packages[code]);
      await page.locator(selector).press('Enter');
      await expect(page).toHaveURL(new RegExp(quote+'.*#quote-calculator$'));
      await ready(page);
      const selected = page.locator(field==='art_duration'?`[name="${field}"]`:`[name="${field}"]:checked`);
      await expect(selected).toHaveValue(code);
      await expect(amount(page)).toHaveText(eur(packages[code]));
    });
  }

  test(home+' keeps the standalone quote in EUR-first order and the monthly minimum out of the empty total', async ({page}) => {
    await page.goto(quote,{waitUntil:'domcontentloaded'});
    await dismissConsent(page);
    await ready(page);
    const totals = page.locator('[data-estimate-gross] [data-currency]');
    await expect(totals.first()).toHaveAttribute('data-currency','EUR');
    await expect(totals.first()).toHaveText(eur(0));
    if(home==='/hu/') await expect(totals.nth(1)).toHaveAttribute('data-currency','HUF');
    await expect(page.locator('[data-download-quote-pdf]')).toHaveText(/download estimate|irányár letöltése|richtpreis herunterladen/i);
    await expect(page.locator('main [data-simple-enquiry]')).toHaveCount(1);
    await page.goto(month);
    await expect(page.locator('[data-plan-minimum-pricing]')).toContainText(/1[.\s,]?500/);
    await expect(page.locator('[data-plan-running-gross]')).toHaveText(eur(0));
    await expect(page.locator('#hours')).toHaveValue('');
    await page.locator('#hours').fill(String(monthly.minimumHoursPerMonth));
    for (const [membership, amount] of [['standard',monthly.pricing.grossPerHour.standard],['member',monthly.pricing.grossPerHour.verifiedAmChamAustriaMember]]) {
      await page.locator('#membership').selectOption(membership);
      for (const term of monthly.termMonths) {
        await page.locator('#term').selectOption(String(term));
        await expect(page.locator('[data-total="total"]')).toHaveText(new RegExp(`${(amount*monthly.minimumHoursPerMonth).toString().replace(/(\d)(?=\d{3}$)/,'$1[,.\\s\\u00a0]?')}[.,]00`));
        const digest=digits(await page.locator('[data-total="commit"]').innerText());
        expect(Number(digest)).toBe(amount*monthly.minimumHoursPerMonth*term*100);
      }
    }
  });
}
