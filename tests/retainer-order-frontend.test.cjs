const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ROUTES = [['/', '/client-orders/', 'en'], ['/hu/', '/hu/szerzodeses-megrendeles/', 'hu-HU'], ['/de-at/', '/de-at/auftragsportal/', 'de-AT']];
const HOST = 'https://retainer.invalid';
const TOKEN = 'x'.repeat(43);

test('retainer portal fixture: locale and menu parity, no unsigned form, active orders only', {timeout: 95000}, async () => {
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
    for (const [home, route, lang] of ROUTES) {
      for (const width of [320,390,1440]) {
        const page = await browser.newPage({viewport:{width,height:900}});
        const pageErrors=[];
        page.on('pageerror', e => pageErrors.push(e.message));
        await page.route('**/*', req => req.request().url().startsWith(front) ? req.continue() : req.abort());
        await page.route('**/assets/js/retainer-order-config.js?*',req=>req.fulfill({contentType:'text/javascript',body:"window.BANHALMI_RETAINER_API_ORIGIN = '';"}));
        await page.goto(front + home,{waitUntil:'domcontentloaded'});
        await page.locator('.menu-btn').first().click({timeout:3000});
        const link = page.locator('#bn-mega-menu a[href="'+route+'"]');
        assert.equal(await link.isVisible(),true,lang+' menu control '+width);
        await link.click();
        await page.waitForURL(front+route);
        assert.equal(await page.locator('html').getAttribute('lang'),lang);
        assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex, follow');
        assert.equal(await page.locator('#retainer-auth').isVisible(),false);
        assert.equal(await page.locator('#retainer-order').count(),0);
        const switches = await page.locator('.lang-switch a').evaluateAll(a => a.map(x => x.getAttribute('href')));
        assert.deepEqual(new Set(switches),new Set(ROUTES.map(row=>row[1])));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.route('**/assets/js/retainer-order-config.js?*',req=>req.fulfill({contentType:'text/javascript',body:'window.BANHALMI_RETAINER_API_ORIGIN = '+JSON.stringify(HOST)}));
        let state='inactive', submit=0, issued, errorOnFirstSubmit=true;
        await page.route(HOST+'/**',async req=>{
          const {pathname} = new URL(req.request().url());
          const headers = {'access-control-allow-origin':front,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,content-type'};
          const finish=(status,json)=>req.fulfill({status,headers,json});
          if (req.request().method()==='OPTIONS') return req.fulfill({status:204,headers});
          if (pathname.endsWith('/auth/verify')) {
            assert.deepEqual(req.request().postDataJSON(),{email:'fixture@example.com',code:'z'.repeat(43)});
            return finish(200,{accessToken:TOKEN});
          }
          assert.equal(req.request().headers().authorization,'Bearer '+TOKEN);
          assert.equal(req.request().headers().cookie,undefined);
          assert.equal(req.request().headers().referer,undefined);
          if(pathname.endsWith('/session')) return finish(200,{active:state==='active',companyName:'Fictional Fixture GmbH'});
          if(pathname.endsWith('/auth/logout')) return finish(200,{ok:true});
          if(pathname.endsWith('/orders')) {
            const payload=req.request().postDataJSON();
            ++submit;
            assert.equal(payload.approverName,'Test contact');
            assert.equal(payload.estimatedHours,1.5);
            assert.equal(payload.companyName,undefined);
            if(errorOnFirstSubmit) { issued=payload.requestId;errorOnFirstSubmit=false;return finish(503,{}); }
            assert.equal(payload.requestId,issued);
            return finish(201,{accepted:true,requestId:payload.requestId,orderId:'reference-12345'});
          }
          assert.fail(pathname);
        });
        await page.reload({waitUntil:'domcontentloaded'});
        const authenticate=async()=>{
          await page.locator('#retainer-email').fill('fixture@example.com');
          await page.locator('#retainer-code').fill('z'.repeat(43));
          await page.locator('#retainer-auth button').click();
        };
        await authenticate();
        await page.waitForFunction(()=>document.querySelector('#retainer-status').dataset.state==='error');
        assert.equal(await page.locator('#retainer-order').count(),0);
        state='active';
        await authenticate();
        await page.locator('#retainer-order').waitFor();
        assert.match(await page.locator('[data-company]').textContent(),/Fictional Fixture GmbH/);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const values = {date:'2090-05-04',time:'14:30',venue:'Test address',estimatedHours:'1.5',agenda:'Fictional schedule',deliverables:'Example press photos',approverName:'Test contact',approverRole:'Manager'};
        for (const [key,value] of Object.entries(values)) await page.locator('#order-'+key).fill(value);
        await page.locator('#retainer-order button').click();
        await page.waitForFunction(()=>document.querySelector('#retainer-status').dataset.state==='error');
        await page.locator('#retainer-order button').click();
        await page.waitForFunction(()=>document.querySelector('#retainer-status').dataset.state==='success');
        assert.match(await page.locator('#retainer-status').innerText(),/reference-12345/);
        assert.equal(submit,2);
        await page.locator('[data-signout]').click();
        assert.equal(await page.locator('#retainer-order').count(),0);
        assert.deepEqual(await page.evaluate(() => [localStorage.length,sessionStorage.length]),[0,0]);
        await page.reload({waitUntil:'domcontentloaded'});
        assert.equal(await page.locator('#retainer-order').count(),0);
        assert.deepEqual(pageErrors,[]);
        await page.close();
      }
    }
  } finally {await browser?.close();await new Promise(resolve=>app.close(resolve));}
});
