import { test, expect } from '@playwright/test';
const locales=[
 ['/partners/','/faq/','/references/','Partners from more than 20 years of work','photographer since 1999','excluding public holidays','Photographer since 1999'],
 ['/hu/partnerek/','/hu/gyik/','/hu/referenciak/','Több mint 20 év partnerei','fotográfus 1999 óta','ünnepnapok kivételével','Fotográfus 1999 óta'],
 ['/de-at/partner/','/de-at/faq/','/de-at/referenzen/','Partner aus mehr als 20 Jahren Arbeit','Fotograf seit 1999','außer an gesetzlichen Feiertagen','Fotograf seit 1999']
];
const widths=[320,390,768,960,1440,1920];
for(const [partner,faq,ref,heading,footer,holiday,seal] of locales)for(const width of widths){
 test(`partner wall and career ${partner} ${width}`,async({page,baseURL})=>{
  await page.setViewportSize({width,height:900});
  const origin=new URL(baseURL).origin;
  await page.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(partner,{waitUntil:'domcontentloaded'});
  await expect(page.locator('main h1')).toHaveText(heading);
  const grid=page.locator('main .partner-grid').first();
  const tiles=grid.locator('.partner-card');await expect(tiles).toHaveCount(34);
  await expect(grid.locator('img[src$="/hososz.png"]')).toHaveCount(1);
  await expect(grid.locator('img[src$="/meex.png"]')).toHaveCount(1);
  await expect(grid.locator('img[src$="/worldskills-kazan-2019.png"]')).toHaveCount(1);
  for (const asset of ['roxy-radio-964.png','rise-fm-registered-mark.png','golin-ketchum-official.png','coke-club-siofok-owner-reference.png']) await expect(grid.locator('img[src$="/'+asset+'"]')).toHaveCount(1);
  await expect(grid.locator('.partner-text-only')).toHaveCount(0);
  const allMarks=page.locator('main .partner-grid .partner-logo img');
  await expect(allMarks).toHaveCount(39);
  // White ink only, normal blending and no clipping. MEEX deliberately presents its original logo-only top strip.
  const markStyles=await allMarks.evaluateAll(imgs=>imgs.map(img=>({file:img.getAttribute('src').split('/').at(-1),filter:getComputedStyle(img).filter,blend:getComputedStyle(img).mixBlendMode,clip:getComputedStyle(img).clipPath,fit:getComputedStyle(img).objectFit})));
  for(const m of markStyles){
    const dark=['red-bull.png','ferrari.png','gumball-3000.png','hell-energy.png','the-voice.png','hososz.png','rise-fm-registered-mark.png','starbucks-official-wordmark.png','worldskills-kazan-2019.png'];
    const exact=dark.includes(m.file)?'white-detail-dark':['roxy-radio-964.png','oreo.png','monster-energy.png'].includes(m.file)?'white-detail-light':m.file==='bomba-energy.png'?'white-bomba-wordmark':'brightness(0) invert(1)';
    expect(m.filter).toContain(exact);expect(m.blend).toBe('normal');expect(m.clip).toBe('none');
    expect(m.fit).toBe(m.file==='meex.png'?'cover':'contain');
  }
  const checks=await tiles.evaluateAll(ns=>ns.map(n=>({bg:getComputedStyle(n).backgroundColor,color:getComputedStyle(n.querySelector('.partner-name')).color,box:n.getBoundingClientRect().toJSON(),scroll:n.scrollWidth,width:n.clientWidth})));
  for(const a of checks){expect(a.bg).toBe('rgb(31, 67, 63)');expect(a.color).toBe('rgb(255, 255, 255)');expect(a.scroll).toBeLessThanOrEqual(a.width+1);expect(a.box.left).toBeGreaterThanOrEqual(-1);expect(a.box.right).toBeLessThanOrEqual(width+1);}
  await expect(page.locator('main article.partner-card')).toHaveCount(0);
  const index=page.locator('#public-project-references');
  await expect(index.locator('details')).toHaveCount(0);
  await expect(index.locator('a')).toHaveCount(1);
  await expect(index.locator('a')).toHaveAttribute('href',ref);
  await expect(index.locator('#historical-studio-projects')).toHaveCount(1);
  await expect(index.locator('span[id]')).toHaveCount(14);
  await expect(index.locator('#hipstudio-snowattack')).toBeAttached();
  const footerText=page.locator('footer').getByText(footer,{exact:false}).first();
  await expect(footerText).toBeAttached();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  expect(overflow).toBe(false);
  await page.locator('header .menu-btn').click();
  if(width>=960){const mark=page.locator('.bn-mega-seal');await expect(mark).toHaveAttribute('data-since',seal);}
 });
 test(`FAQ network and holidays ${faq} ${width}`,async({page,baseURL})=>{
  await page.setViewportSize({width,height:900});const origin=new URL(baseURL).origin;
  await page.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(faq,{waitUntil:'domcontentloaded'});
  const answer=page.locator('main details').filter({hasText:holiday}).first();await answer.locator('summary').click();
  await expect(answer.locator('p')).toContainText(holiday);
  const team=page.locator('main details').filter({hasText:'OM SYSTEM'}).first();await team.locator('summary').click();
  await expect(team.getByRole('link',{name:'VIPACH',exact:true})).toBeVisible();
  await expect(team.getByRole('link',{name:'OM SYSTEM',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
 });
}
