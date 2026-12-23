const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ROUTES = [
  [
    "/",
    "/client-orders/",
    "/monthly-photography/",
    "en"
  ],
  [
    "/hu/",
    "/hu/szerzodeses-megrendeles/",
    "/hu/havi-ceges-fotokeret/",
    "hu-HU"
  ],
  [
    "/de-at/",
    "/de-at/auftragsportal/",
    "/de-at/fotografie-monatskontingent/",
    "de-AT"
  ]
];
const legacyPaths = new Set(ROUTES.map(row => row[1]));
const overviews = new Map([
  ['/', '/services-2027/'],
  ['/hu/', '/hu/szolgaltatasok-2027/'],
  ['/de-at/', '/de-at/leistungen-2027/']
]);

test('old client portal links lead to e-mail, with no public portal entry', {timeout: 95000}, async () => {
  const app = http.createServer(async (req,res) => {
    try {
      const url = new URL(req.url,'http://127.0.0.1');
      const target = path.join(ROOT,url.pathname,url.pathname.endsWith('/') ? 'index.html' : '');
      const ext = path.extname(target);
      res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8'})[ext] || 'application/octet-stream');
      res.end(await fs.readFile(target));
    } catch {res.statusCode = 404;res.end();}
  });
  await new Promise(resolve => app.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch({...(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {}), args:['--no-sandbox']});
    const front = 'http://127.0.0.1:' + app.address().port;
    for (const [home, legacy, plan, lang] of ROUTES) {
      const source = await fs.readFile(path.join(ROOT,legacy,'index.html'),'utf8');
      assert.match(source, /name="robots" content="noindex, follow"/);
      assert.match(source, /http-equiv="refresh"/);
      assert.ok(!/<script|<form|retainer-order(?:-config)?\.js/i.test(source), 'old page contains no runnable portal');
      for (const width of [320,390,768,1024,1440,1920]) {
        const page = await browser.newPage({viewport:{width,height:900}});
        const retiredRequests = [];
        page.on('request',req=>{ if(/workers\.dev\/api\/retainer|retainer-order(?:-config)?\.js/.test(req.url())) retiredRequests.push(req.url()); });
        await page.route('**/*', req => req.request().url().startsWith(front) ? req.continue() : req.abort());
        await page.goto(front + home,{waitUntil:'domcontentloaded'});
        const panel = page.locator('.hero-copy-only[data-bn-hero-edition]');
        const overview = panel.locator('.home-hero-service-band a.btn-link');
        const monthly = panel.locator('[data-photography-path="monthly"]');
        assert.equal(await monthly.getAttribute('href'),plan);
        assert.ok(await monthly.isVisible(),lang+' monthly route is independently visible');
        assert.equal(await overview.evaluate(a=>getComputedStyle(a).borderTopWidth),'0px',lang+' overview is a plain link');
        const quote = panel.locator('.btn-primary');
        assert.equal(await overview.getAttribute('href'),overviews.get(home));
        assert.ok(await overview.isVisible(),lang+' overview action is visible');
        const [headingBox,quoteBox,overviewBox] = await Promise.all([
          panel.locator('h1').boundingBox(),quote.boundingBox(),overview.boundingBox()
        ]);
        assert.ok(Math.abs(headingBox.x-overviewBox.x)<=1&&Math.abs(quoteBox.x-overviewBox.x)<=1,lang+' aligned action at '+width);
        assert.ok(overviewBox.height>=44,lang+' overview touch target');
        assert.match(await panel.evaluate(el=>getComputedStyle(el).backgroundImage),/linear-gradient|url\(/);
        if (width === 390 || width === 1024 || width === 1440) {
          const cards = page.locator('#services .cards > a.card');
          assert.equal(await cards.count(),3,lang+' current service entry count');
          assert.equal(await cards.filter({hasText:/Artists & Performers|Művészek és előadók|Kunstschaffende & Performer/}).count(),0,lang+' retirement must not reintroduce a fourth card');
          const surface = await page.locator('#services').evaluate(el=>{
            const ink=el.querySelector(':scope > .bn-diagonal-motion-clip > .bn-diagonal-motion-ink');
            return {base:getComputedStyle(el).backgroundImage,ink:ink&&getComputedStyle(ink).backgroundImage};
          });
          assert.match(surface.ink||surface.base,/\/brand\/diagonal\/paper-fold\.svg/,lang+' restrained diagonal paper field');
          assert.doesNotMatch([surface.ink,surface.base].join(' '),/paper-rail-fade/,lang+' no height-stretched paper rail');
          assert.match(surface.base,/linear-gradient/,lang+' static paper base');
          for (const card of await cards.all()) {
            const shape = await card.evaluate(el=>({
              parent:getComputedStyle(el).clipPath,
              parentColor:getComputedStyle(el).backgroundColor,
              parentImage:getComputedStyle(el).backgroundImage,
              hiddenCopy:[...el.querySelectorAll('p strong')].some(node=>getComputedStyle(node).display==='none')
            }));
            assert.match(shape.parent,/^polygon\(/,lang+' diagonal corners');
            assert.notEqual(shape.parentColor,'rgba(0, 0, 0, 0)',lang+' accessible painted background behind the card copy');
            assert.notEqual(shape.parentImage,'none',lang+' navy artwork is preserved');
            assert.equal(shape.hiddenCopy,false,lang+' emphasized copy stays visible');
          }
          for (const card of await cards.all()) {
            const photo = card.locator('[data-home-service-image] img');
            assert.equal(await photo.count(),1,lang+' one photo per card');
            assert.equal(await photo.getAttribute('loading'),'lazy');
            await photo.scrollIntoViewIfNeeded();
            const size = await photo.evaluate(async img => {
              await img.decode();
              const picture = img.parentElement;
              const card = picture.parentElement;
              const cs = getComputedStyle(card);
              const inner = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
              return {inner, pictureWidth:picture.getBoundingClientRect().width, imageWidth:img.getBoundingClientRect().width,
                imageHeight:img.getBoundingClientRect().height, ratio:img.naturalWidth/img.naturalHeight,
                objectFit:getComputedStyle(img).objectFit,source:img.currentSrc,mode:picture.dataset.homeServiceImage};
            });
            assert.ok(Math.abs(size.inner-size.pictureWidth)<=1,lang+' photo fills the shared card width at '+width);
            if (size.mode === 'brand-square') {
              assert.match(size.source,/\/brand-hero-(?:640|960)\.webp$/,lang+' keeps the authentic Brand photo');
              assert.ok(Math.abs(size.imageWidth-size.imageHeight)<=1,lang+' Brand photo is framed square at '+width);
              assert.equal(size.objectFit,'cover',lang+' Brand framing crops without distortion');
            } else {
              assert.ok(Math.abs(size.imageWidth/size.ratio-size.imageHeight)<=1,lang+' the source ratio is preserved at '+width);
              assert.equal(size.objectFit,'contain',lang+' other service photos are not cropped');
            }
            const [frame, image] = await Promise.all([card.boundingBox(),photo.boundingBox()]);
            assert.ok(image.width > 0 && image.x >= frame.x && image.x+image.width <= frame.x+frame.width+1,lang+' image fits card at '+width);
          }
          await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
        }
        await page.locator('.menu-btn').first().click({timeout:3000});
        const destinations = await page.locator('#bn-mega-menu a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')));
        assert.ok(!destinations.some(href=>legacyPaths.has(href)),lang+' navigation');
        await page.goto(front + legacy,{waitUntil:'domcontentloaded'});
        await page.waitForURL(front+plan+'#existing-client-email');
        assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0],lang.split('-')[0]);
        const email = page.locator('[data-existing-client-email]');
        assert.equal(await email.locator('a').count(),0);
        await email.locator('button[data-contact-reveal="email"]').click();
        const mail = email.locator('a');
        assert.ok(await mail.isVisible());
        assert.match(await mail.getAttribute('href'),/^mailto:hello@norbertbanhalmi\.com\?subject=/);
        assert.equal(await page.locator('form[data-monthly-plan]').count(),1);
        assert.equal(await page.locator('#retainer-auth,#retainer-order').count(),0);
        assert.deepEqual(retiredRequests,[]);
        await page.close();
      }
    }
  } finally {
    await browser?.close();
    await new Promise(resolve=>app.close(resolve));
  }
});

test('single-column menu fits a short viewport and expanded routes scroll in every locale', {timeout: 35000}, async () => {
  const app = http.createServer(async (req,res) => {
    try {
      const url = new URL(req.url,'http://127.0.0.1');
      const target = path.join(ROOT,url.pathname,url.pathname.endsWith('/') ? 'index.html' : '');
      const ext = path.extname(target);
      res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8'})[ext] || 'application/octet-stream');
      res.end(await fs.readFile(target));
    } catch {res.statusCode = 404;res.end();}
  });
  await new Promise(resolve => app.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch({...(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {}), args:['--no-sandbox']});
    const origin='http://127.0.0.1:' + app.address().port;
    for(const [home] of ROUTES){
      const page=await browser.newPage({viewport:{width:320,height:480},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
      await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
      await page.goto(origin+home);
      const reject=page.locator('.cookie.show [data-decline]');
      if(await reject.isVisible())await reject.click();
      const trigger=page.locator('.menu-btn');
      await trigger.click();
      const menu=page.locator('#bn-mega-menu');
      const size=()=>menu.evaluate(el=>{
        const panel=el.getBoundingClientRect();
        const active=Array.from(el.querySelectorAll('a,summary')).filter(n=>n.getClientRects().length&&(!n.closest('details:not([open])')||n.tagName==='SUMMARY'));
        return {overflow:el.scrollHeight-el.clientHeight,touches:active.length,clipped:active.filter(n=>{
          const r=n.getBoundingClientRect();return r.height<43.5||r.bottom>panel.bottom+1||r.right>panel.right+1||r.left<panel.left-1;
        }).map(n=>n.textContent)};
      });
      const fitted={overflow:0,touches:6,clipped:[]};
      assert.deepEqual(await size(),fitted,home+' collapsed menu fits');
      assert.equal(await menu.locator('[data-menu-direct]').count(),0);
      assert.equal(await menu.locator('.bn-mega-cities').count(),0);
      const seal=menu.locator('.bn-mega-seal');
      assert.ok(await seal.isVisible(),home+' closed menu shows the gold seal');
      const spacing=await menu.evaluate(el=>el.querySelector('summary').getBoundingClientRect().top-el.getBoundingClientRect().top);
      assert.ok(spacing>=15,home+' header separation');
      const pricingRoutes={
        '/':['/requestaquote/','/monthly-photography/'],
        '/hu/':['/hu/ajanlatkeres/','/hu/havi-ceges-fotokeret/'],
        '/de-at/':['/de-at/anfrage/','/de-at/fotografie-monatskontingent/']
      };
      const references = {
        '/': '/event-references/',
        '/hu/': '/hu/rendezvenyreferenciak/',
        '/de-at/': '/de-at/eventreferenzen/'
      };
      for(const [group,count] of [['services',3],['prices',2],['work',4],['journal',4],['about',4],['contact',4]]){
        const chapter=menu.locator('[data-menu-group="'+group+'"]');
        await chapter.locator('summary').press('Enter');
        assert.equal(await menu.locator('details[open]').count(),1,home+' single open group');
        assert.equal(await chapter.locator('.bn-mega-desc:visible').count(),count,home+' localized route descriptions');
        if(group==='about'){
          const expected={
            '/':[['/about/','Norbert Bánhalmi – founder'],['/speier-viko/','Vikó Speier – Creative Production Lead'],['/faq/','FAQ'],['https://www.linkedin.com/company/banhalmi','News']],
            '/hu/':[['/hu/eletmu/','Bánhalmi Norbert – alapító'],['/hu/speier-viko/','Speier Vikó – kreatív produkciós vezető'],['/hu/gyik/','GYIK'],['https://www.linkedin.com/company/banhalmi','Hírek']],
            '/de-at/':[['/de-at/werk/','Norbert Bánhalmi – Gründer'],['/de-at/speier-viko/','Vikó Speier – kreative Produktionsleitung'],['/de-at/faq/','FAQ'],['https://www.linkedin.com/company/banhalmi','Aktuelles']]
          }[home];
          const actual=await chapter.locator('a:visible').evaluateAll(nodes=>nodes.map(a=>[a.getAttribute('href'),Array.from(a.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()]));
          assert.deepEqual(actual,expected,home+' exact localized leadership, FAQ and News order');
          for(const a of await chapter.locator('a:visible').all()){
            const id=await a.getAttribute('aria-describedby');assert.ok(id,home+' link has description');assert.ok(await chapter.locator('[id="'+id+'"]').isVisible(),home+' link description visible');
          }
        }

        if(group==='journal')assert.equal(await chapter.locator('a[href*="fine-art-nude-photography"],a[href*="aktfotozas-muveszi-szemmel"],a[href*="kuenstlerische-aktfotografie"]').count(),0,home+' Journal menu excludes only the requested article');
        if(group==='work'){
          const partners={'/':'/partners/','/hu/':'/hu/partnerek/','/de-at/':'/de-at/partner/'};
          const labels={'/':'References','/hu/':'Referenciák','/de-at/':'Referenzen'};
          const expected=[references[home],partners[home]];
          assert.equal((await chapter.locator('summary').textContent()).trim(),labels[home]);
          assert.deepEqual((await chapter.locator('a:visible').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))).slice(0,2),expected);
          for(const href of expected)assert.equal(await menu.locator('a[href="'+href+'"]').count(),1,home+' unique References destination');
        }
        if(group==='prices'){
          assert.deepEqual(await chapter.locator('a:visible').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),pricingRoutes[home]);
          for(const href of pricingRoutes[home])assert.equal(await menu.locator('a[href="'+href+'"]').count(),1,home+' pricing route appears once');
        }
        assert.ok(!(await seal.isVisible()),home+' expanded menu hides decorative seal');
        const last=chapter.locator('a').last();
        await last.focus();
        const rect=await last.boundingBox(),portal=await menu.boundingBox();
        assert.ok(rect.height>=43.5&&rect.y+rect.height<=portal.y+portal.height+1,home+' last expanded route remains reachable');
      }
      const contactPaths={'/':'/contact/#contact-form','/hu/':'/hu/kapcsolat/#kapcsolatfelveteli-urlap','/de-at/':'/de-at/kontakt/#kontaktformular'};
      const contact=menu.locator('[data-menu-group="contact"]');
      assert.equal((await contact.locator('summary').textContent()).trim(),{'/':'Contact & leadership','/hu/':'Kapcsolat és vezetőség','/de-at/':'Kontakt & Leitung'}[home]);
      const menuContact=await contact.locator('[data-menu-contact-role]').evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>[el.dataset.menuContactRole,el.getAttribute('href')])));
      assert.equal(menuContact.form,contactPaths[home]);
      assert.match(menuContact.phone,/^tel:\+43/);
      assert.match(menuContact.whatsapp,/^https:\/\/wa\.me\//);
      assert.equal(await contact.locator('a').count(),4);
      await page.keyboard.press('Escape');
      assert.equal(await trigger.getAttribute('aria-expanded'),'false');
      assert.equal(await trigger.evaluate(n=>document.activeElement===n),true);
      await trigger.click();
      assert.deepEqual(await size(),fitted,home+' reopened clean and fits');
      assert.ok(await seal.isVisible());
      await page.keyboard.press('Escape');
      const dock=page.locator('.banhalmi-contact-dock');
      await dock.locator('.banhalmi-contact-trigger').click();
      assert.equal(menuContact.booking,await dock.locator('[data-contact-role="booking"]').getAttribute('href'));
      assert.equal(menuContact.whatsapp,await dock.locator('[data-contact-role="whatsapp"]').getAttribute('href'));
      assert.equal(menuContact.form,await dock.locator('.banhalmi-contact-fallback a').getAttribute('href'));
      await dock.locator('[data-contact-kind="phone"]').click();
      assert.equal(menuContact.phone,await dock.locator('a[href^="tel:"]').getAttribute('href'));
      await page.close();
    }
  } finally {if(browser)await browser.close();await new Promise(resolve=>app.close(resolve));}
});
