import { test, expect } from '@playwright/test';

const routes=['/fine-art/','/hu/muveszi-fotografia/','/de-at/fine-art/'];

for(const route of routes)for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
  test(`${route} only serves the public Fine Art gallery at ${viewport.width}px`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.addInitScript(()=>{
      const now=Date.now();
      localStorage.setItem('banhalmi_consent_v3',JSON.stringify({choice:'essential',version:'3.0',savedAt:now,expiresAt:now+180*24*60*60*1000}));
    });
    const requested=new Set();
    page.on('request',request=>{
      const path=new URL(request.url()).pathname;
      if(/^\/assets\/img\/fine-art\/(?:archive-extended|service-gallery|age-preview)\//.test(path))requested.add(path);
    });
    await page.route('**/*',request=>{
      const url=new URL(request.request().url());
      return url.hostname==='127.0.0.1'?request.continue():request.abort();
    });
    await page.goto(route,{waitUntil:'domcontentloaded'});
    await page.locator('[data-service-approach] a[href="#fine-art-selected-work"]').click();
    await expect(page).toHaveURL(/#fine-art-selected-work$/);
    const gallery=page.locator('#fine-art-selected-work');
    await expect(gallery).toBeVisible();
    await expect(page.locator('#private-conversation,#personal-fine-art,#archive-references')).toHaveCount(3);
    const quote=page.locator('a[data-service-custom-quote]').last();
    const conversion=new URL(await quote.getAttribute('href'),page.url());
    expect(conversion.searchParams.get('art_type')).toBe('performer');
    expect(conversion.hash).toBe('#quote-calculator');
    const buttons=gallery.locator('[data-universal-gallery-scope="public-art"] button[data-lightbox-src]');
    await expect(buttons).toHaveCount(39);
    const roster=await buttons.evaluateAll(items=>items.map(b=>b.getAttribute('data-lightbox-src')));
    const responsive=await buttons.evaluateAll(items=>items.flatMap(b=>
      [...b.querySelectorAll('img[srcset],source[srcset]')].flatMap(element=>
        element.getAttribute('srcset').split(',').map(value=>value.trim().split(/\s+/)[0])
      )
    ));
    const expectedRequests=new Set([...roster,...responsive]);
    await expect(page.locator('#adult-artistic-work,[data-age-restricted],[data-universal-gallery-scope="adult-art"]')).toHaveCount(0);

    const lightbox=page.locator('[data-universal-lightbox]');
    const shown=lightbox.locator('img');
    await buttons.first().click();
    await expect(lightbox).toHaveAttribute('aria-hidden','false');
    await expect(shown).toHaveAttribute('src',roster[0]);
    const caption=lightbox.locator('figcaption');
    await expect(caption).toBeVisible();
    await expect(caption).toHaveText(await buttons.first().getAttribute('data-lightbox-cap'));
    const rightsLinks=lightbox.locator('.universal-lightbox-links a');
    await expect(rightsLinks).toHaveCount(2);
    await expect(rightsLinks.first()).toHaveAttribute('href',await buttons.first().getAttribute('data-lightbox-link-1'));
    await expect(rightsLinks.last()).toHaveAttribute('href',await buttons.first().getAttribute('data-lightbox-link-2'));
    await page.keyboard.press('ArrowLeft');
    await expect(shown).toHaveAttribute('src',roster.at(-1));
    expect(roster.at(-1)).toMatch(/study-01-horizontal-light\.webp$/);
    await expect(caption).toBeVisible();
    await expect(caption).toHaveText(await buttons.last().getAttribute('data-lightbox-cap'));
    await expect(rightsLinks).toHaveCount(0);
    for(const src of roster){
      await page.keyboard.press('ArrowRight');
      await expect(shown).toHaveAttribute('src',src);
      if(/(?:alley-beige-coat|windblown-close-up|longboard-city|curly-haired-upward-gaze)-portrait\.webp$/.test(src)){
        const thumb=buttons.nth(roster.indexOf(src));
        await expect(caption).toHaveText(await thumb.getAttribute('data-lightbox-cap'));
        await expect(rightsLinks).toHaveCount(2);
        await expect(rightsLinks.first()).toHaveAttribute('href',await thumb.getAttribute('data-lightbox-link-1'));
        await expect(rightsLinks.last()).toHaveAttribute('href',await thumb.getAttribute('data-lightbox-link-2'));
      }
    }
    await expect(page.locator('.age-verification-dialog')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(lightbox).toHaveAttribute('aria-hidden','true');
    await expect(buttons.first()).toBeFocused();
    expect([...requested].filter(path=>!expectedRequests.has(path))).toEqual([]);
    await expect.poll(()=>roster.filter(path=>!requested.has(path))).toEqual([]);
  });
}
