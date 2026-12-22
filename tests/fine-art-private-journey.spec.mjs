import { test, expect } from '@playwright/test';

const locales=[
  ['/fine-art/','/portrait/','/lifestyle/','/terms-conditions/','/requestaquote/','https://www.banhalmi.art/#works'],
  ['/hu/muveszi-fotografia/','/hu/portre/','/hu/brand/','/hu/aszf/','/hu/ajanlatkeres/','https://www.banhalmi.art/hu/#works'],
  ['/de-at/fine-art/','/de-at/portrait/','/de-at/brand/','/de-at/agb/','/de-at/anfrage/','https://www.banhalmi.art/de-at/#works']
];

for(const [old,portrait,brand,terms,quote,art] of locales){
  for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
    test(`${old} navigates to current service galleries with readable credits at ${viewport.width}px`,async({page})=>{
      await page.setViewportSize(viewport);
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.addInitScript(()=>{
        const now=Date.now();
        localStorage.setItem('banhalmi_consent_v3',JSON.stringify({choice:'essential',version:'3.0',savedAt:now,expiresAt:now+180*24*60*60*1000}));
      });
      const requested=new Set();
      page.on('request',req=>{
        const path=new URL(req.url()).pathname;
        if(/^\/assets\/img\/fine-art\//.test(path))requested.add(path);
      });
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if (url.href===art.split('#')[0]) return route.fulfill({contentType:'text/html',body:'<h1>ART route fixture</h1>'});
        return url.hostname==='127.0.0.1'?route.continue():route.abort();
      });
      const absolute=route=>new URL(route,'http://127.0.0.1:4173').href;
      await page.goto(old);
      await expect(page).toHaveURL(absolute(portrait));
      await expect(page.locator('details[open][data-service-decision]')).toHaveCount(0);
      await page.goto(old+'#professional-portfolio');
      await expect(page).toHaveURL(absolute(portrait+'#professional-portfolio'));
      await expect(page.locator('#professional-portfolio')).toHaveAttribute('open','');
      await page.goto(old+'#personal-fine-art');
      await expect(page).toHaveURL(art);
      const allowed=new Set();
      for(const [dest,amount] of [[portrait,16],[brand,6]]){
        if (dest===brand) {
          await page.goto(old+'#art-directed-concept');
          await expect(page).toHaveURL(absolute(brand+'#art-directed-concept'));
          await expect(page.locator('#art-directed-concept')).toHaveAttribute('open','');
        } else {
          await page.goto(dest);
        }
        const gallery=page.locator('section[data-service-gallery]');
        const buttons=gallery.locator('button[data-lightbox-src^="/assets/img/fine-art/"]');
        await expect(buttons).toHaveCount(amount);
        await expect(page.locator('#adult-artistic-work,[data-age-restricted],[data-universal-gallery-scope="adult-art"]')).toHaveCount(0);
        const candidates=await buttons.evaluateAll(items=>items.flatMap(el=>[el.dataset.lightboxSrc,...[...el.querySelectorAll('[srcset]')].flatMap(x=>x.getAttribute('srcset').split(',').map(p=>p.trim().split(/\s+/)[0]))]));
        candidates.forEach(v=>allowed.add(v));
        const first=buttons.first(), full=await first.getAttribute('data-lightbox-src');
        await first.click();
        const dialog=page.locator('[data-universal-lightbox]'), shown=dialog.locator('img');
        await expect(dialog).toHaveAttribute('aria-hidden','false');
        await expect(shown).toHaveAttribute('src',full);
        await expect(dialog.locator('figcaption')).toHaveText(await first.getAttribute('data-lightbox-cap'));
        const rights=dialog.locator('.universal-lightbox-links a');
        await expect(rights).toHaveCount(2);
        await expect(rights.first()).toHaveAttribute('href',terms);
        await expect(rights.last()).toHaveAttribute('href',quote);
        await page.keyboard.press('ArrowRight');
        await expect(shown).toHaveAttribute('src',await buttons.nth(1).getAttribute('data-lightbox-src'));
        await page.keyboard.press('Escape');
        await expect(dialog).toHaveAttribute('aria-hidden','true');
        await expect(first).toBeFocused();
        await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      }
      expect([...requested].filter(path=>!allowed.has(path))).toEqual([]);
    });
  }
}
