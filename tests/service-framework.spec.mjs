import { test, expect } from '@playwright/test';

const routes=['/portrait/','/lifestyle/','/event-photography/','/hu/portre/','/hu/brand/','/hu/rendezvenyfotozas/','/de-at/portrait/','/de-at/brand/','/de-at/eventfotografie/'];
for(const route of routes){
  test(route+' preserves the project terms inside the two relevant peer decisions',async({page})=>{
    await page.goto(route);
    const delivery=page.locator('[data-service-decision="4"]');
    const pricing=page.locator('[data-service-decision="5"]');
    await expect(delivery).toHaveJSProperty('open',false);
    await expect(pricing).toHaveJSProperty('open',false);
    await delivery.locator('summary').press('Enter');
    for(const f of ['data-photography-method','data-image-licence','data-delivery-system','data-data-retention','data-image-rights','data-governance-confidentiality'])
      await expect(delivery.locator('['+f+']')).toBeVisible();
    await pricing.locator('summary').press('Space');
    await expect(delivery).toHaveJSProperty('open',false);
    for(const f of ['data-pricing-licensing','data-booking-contingency']) await expect(pricing.locator('['+f+']')).toBeVisible();
    await expect(pricing.locator('a').filter({hasText:/Terms|feltételek|Vertragsbedingungen/i})).toHaveCount(1);
    await expect(pricing.locator('a').filter({hasText:/Privacy|Adatvédelem|Datenschutz/i})).toHaveCount(1);
    await expect(page.locator('main')).not.toContainText(/Private and family occasions|Privát és családi alkalmak|Private und familiäre Anlässe/i);
  });
}
for(const [route,id] of [['/portrait/','executive-portraits'],['/hu/portre/','headshot-fotozas'],['/de-at/portrait/','executive-portraets'],['/lifestyle/','production-capability'],['/hu/brand/','production-capability'],['/de-at/brand/','production-capability'],['/fine-art/','art-directed-concept'],['/hu/muveszi-fotografia/','professional-portfolio'],['/de-at/fine-art/','personal-fine-art']]){
  test(route+' opens the appropriate decision for legacy #'+id,async({page})=>{
    await page.goto(route+'#'+id);
    const focus=page.locator('[id="'+id+'"]');
    await expect(focus).toBeVisible();
    await expect(focus.locator('xpath=ancestor::details')).toHaveJSProperty('open',true);
  });
}
