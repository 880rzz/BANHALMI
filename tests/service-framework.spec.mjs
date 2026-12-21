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

const decisionRoutes=[...routes,'/fine-art/','/hu/muveszi-fotografia/','/de-at/fine-art/'];
for(const route of decisionRoutes){
  test(route+' aligns service disclosure text, heading marks and pricing copy on one reading axis',async({page,baseURL})=>{
    if(baseURL){
      const origin=new URL(baseURL).origin;
      await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    }
    await page.goto(route,{waitUntil:'domcontentloaded'});
    const rows=page.locator('[data-service-decisions] .service-decision');
    await expect(rows).toHaveCount(5);
    await expect(page.locator('[data-service-decisions] .service-decision[open]')).toHaveCount(0);
    for(const width of [320,390,768,1024,1440]){
      await page.setViewportSize({width,height:900});
      const geometry=await rows.evaluateAll(decisions=>{
        const measurements=[];
        const x=el=>{
          const range=document.createRange();
          range.selectNodeContents(el);
          return range.getBoundingClientRect().left;
        };
        for(const row of decisions){
          row.open=true;
          const summary=row.querySelector(':scope > summary span');
          const start=x(summary);
          const controls=row.querySelectorAll(':scope > .service-decision__body > section > :is(h2,h3,p), :scope > .service-decision__body > section > :is(.wrap,.container) > p, :scope > .service-decision__body .service-price-examples > :is(h2,p)');
          for(const el of controls){
            const style=getComputedStyle(el);
            const marker=getComputedStyle(el,'::before');
            const left=el.getBoundingClientRect().left;
            const isHeading=/^H[23]$/.test(el.tagName);
            measurements.push({
              sample:el.textContent.trim().slice(0,42),
              textDrift:Math.abs(x(el)-start),
              markDrift:isHeading?Math.abs(left+parseFloat(style.paddingInlineStart)+parseFloat(style.borderInlineStartWidth)+parseFloat(marker.marginInlineStart)-start):0,
              markInFlow:!isHeading||(marker.position==='static'&&marker.display==='block'&&parseFloat(marker.blockSize)===1),
              align:style.textAlign,
              summaryHeight:summary.closest('summary').getBoundingClientRect().height,
              overflow:document.documentElement.scrollWidth>innerWidth,
              divider:getComputedStyle(row).borderBlockEndWidth
            });
          }
          row.open=false;
        }
        return measurements;
      });
      expect(geometry.length).toBeGreaterThan(3);
      for(const sample of geometry){
        expect(sample.textDrift,sample.sample+' @'+width).toBeLessThan(1);
        expect(sample.markDrift,sample.sample+' rail @'+width).toBeLessThan(1);
        expect(sample.markInFlow,sample.sample+' marker @'+width).toBe(true);
        expect(['start','left']).toContain(sample.align);
        expect(sample.summaryHeight).toBeGreaterThanOrEqual(44);
        expect(sample.divider).toBe('1px');
        expect(sample.overflow).toBe(false);
      }
    }
  });
}
