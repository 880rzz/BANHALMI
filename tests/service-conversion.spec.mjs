import { test, expect } from '@playwright/test';

const groups = [
  ['portrait','hu/portre','de-at/portrait'],
  ['lifestyle','hu/brand','de-at/brand'],
  ['event-photography','hu/rendezvenyfotozas','de-at/eventfotografie'],
  ['fine-art','hu/muveszi-fotografia','de-at/fine-art'],
];
const archives=['/event-references/','/hu/rendezvenyreferenciak/','/de-at/eventreferenzen/'];
for(const [kind,routes] of groups.entries()) for(const [locale,route] of routes.entries()){
  test('/'+route+'/ keeps a single service flow, without named showcases',async({page})=>{
    await page.goto('/'+route+'/');
    const main=page.locator('main');
    const folds=main.locator('[data-service-decisions] > .wrap > details');
    await expect(main.locator('[data-service-pain]')).toBeVisible();
    await expect(main.locator('[data-service-approach]')).toBeVisible();
    await expect(main.locator('[data-service-project-link],[data-service-editorial],[data-service-evidence]')).toHaveCount(0);
    await expect(folds).toHaveCount(5);
    await expect(main.locator('details')).toHaveCount(5);
    await expect(main.locator('details[open]')).toHaveCount(0);
    await expect(main.locator('section[data-service-gallery] .lightbox-gallery')).toHaveCount(1);
    const archive=main.locator('.service-archive-link a');
    await expect(archive).toHaveCount(1);
    await expect(archive).toHaveAttribute('href',archives[locale]);
    const pricing=folds.nth(4);
    await expect(pricing).toHaveAttribute('data-pricing-disclosure','service');
    const choices=['portrait_mode=headshotcv','brand_duration=brand60'];
    await pricing.locator('summary').press('Enter');
    await expect(pricing).toHaveJSProperty('open',true);
    if(kind===0) for(const query of choices) {
      const shortcut=pricing.locator('a[href*="'+query+'"]').first();
      await expect(shortcut).toBeVisible();
      await expect(shortcut).toHaveAttribute('href',new RegExp(query+'#quote-calculator$'));
    }
    if(kind===1) await expect(pricing.locator('a[href*="brand_duration=brand120"]').first()).toBeVisible();
    if(kind===2) await expect(pricing.locator('a[href*="event_duration=event60"]').first()).toBeVisible();
    if(kind===3) await expect(pricing.locator('a[href*="art_type=performer"]').first()).toBeVisible();
    await folds.first().locator('summary').press('Space');
    await expect(pricing).toHaveJSProperty('open',false);
    await expect(folds.first()).toHaveJSProperty('open',true);
    await expect(main.locator('section[data-service-gallery]')).toBeVisible();
    await archive.click();
    await expect(page).toHaveURL(new RegExp(archives[locale]+'$'));
  });
}
