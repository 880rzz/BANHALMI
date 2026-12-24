import { expect,test } from '@playwright/test';

const editions=[
  ['/', '/event-references/', ['/portrait/','/lifestyle/','/event-photography/']],
  ['/hu/', '/hu/rendezvenyreferenciak/', ['/hu/portre/','/hu/brand/','/hu/rendezvenyfotozas/']],
  ['/de-at/', '/de-at/eventreferenzen/', ['/de-at/portrait/','/de-at/brand/','/de-at/eventfotografie/']]
];
const viewportWidths=[320,390,820,1024,1440];
const ruleForHeading=el=>{
  const style=getComputedStyle(el), rule=getComputedStyle(el,'::before');
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  let glyph=null;
  while(walker.nextNode()){
    const n=walker.currentNode, i=n.data.search(/\S/);
    if(i<0)continue;
    const r=new Range();
    r.setStart(n,i);r.setEnd(n,i+1);
    const box=r.getBoundingClientRect();
    if(box.width&&box.height){glyph=box.left;break;}
  }
  return {position:rule.position,display:rule.display,height:parseFloat(rule.blockSize),glyph,
    x:el.getBoundingClientRect().left+parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth)+parseFloat(rule.marginLeft)};
};
const checkRule=mark=>{
  expect(mark).toMatchObject({position:'static',display:'block',height:1});
  expect(mark.glyph).not.toBeNull();
  expect(Math.abs(mark.x-mark.glyph)).toBeLessThanOrEqual(1);
};


test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/*',route=>{
    const host=new URL(route.request().url()).hostname;
    return ['localhost','127.0.0.1'].includes(host)&&route.request().method()==='GET'?route.continue():route.abort();
  });
});

for(const [home,reference,services] of editions)for(const width of viewportWidths){
  for(const pathname of services){
    test(`service decoration protects the reading rail: ${pathname} @ ${width}`,async({page})=>{
      await page.setViewportSize({width,height:900});
      await page.goto(pathname,{waitUntil:'domcontentloaded'});
      const decisions=page.locator('.service-decision');
      await expect(decisions).toHaveCount(5);
      await expect(page.locator('.service-decision[open]')).toHaveCount(0);
      const surfaces=await page.evaluate(()=>{
        const cut=q=>{
          const el=document.querySelector(q),style=getComputedStyle(el);
          const sizes=style.backgroundSize.split(',').map(s=>parseFloat(s.trim()));
          const pseudo=getComputedStyle(el,'::before');
          return {sizes,pos:style.backgroundPosition,images:style.backgroundImage,overlay:pseudo.content,base:style.backgroundColor,
            ink:pseudo.backgroundImage,mask:pseudo.maskImage,inset:pseudo.inset,pointer:pseudo.pointerEvents};
        };
        const frame=document.querySelector('[data-service-decisions] .wrap');
        const end=getComputedStyle(frame).paddingInlineEnd;
        return {main:cut('main'),hero:cut('[data-service-first-fold]'),approach:cut('[data-service-approach]'),
          decisions:cut('[data-service-decisions]'),edge:parseFloat(end),
          overflow:document.documentElement.scrollWidth-innerWidth,
          galleryImages:document.querySelectorAll('[data-service-gallery] :is(button[data-lightbox-src],[data-lightbox-item])').length};
      });
      // Light sections keep the text rail clear; the navy hero's optional art is
      // non-interactive and fades out before the next section instead of hard clipping.
      expect(surfaces.main.images).toBe('none');
      expect(surfaces.approach).toMatchObject({ink:'none',base:'rgb(238, 236, 231)'});
      expect(surfaces.decisions).toMatchObject({ink:'none',base:'rgb(255, 255, 255)'});
      for(const paper of [surfaces.approach,surfaces.decisions]){
        expect(paper.images).toMatch(/linear-gradient\(.*(?:84|90)%\), linear-gradient\(135deg,/);
        expect(paper.images).toContain('linear-gradient(135deg,');
        expect(paper.images).toMatch(/diagonal\/paper-(mount|counter)\.svg/);expect(paper.images).not.toMatch(/repeating-linear-gradient/);
      }
      expect(surfaces.approach.images).not.toBe(surfaces.decisions.images);
      expect(surfaces.decisions.images).toMatch(/^url\(.*paper-counter\.svg.*radial-gradient\(.*rgba\(0, 0, 0, 0\) 100%\), linear-gradient/);
      expect(surfaces.edge).toBeGreaterThan(0);
      expect(surfaces.hero).toMatchObject({base:'rgb(24, 57, 53)',inset:'0px',pointer:'none'});
      expect(surfaces.hero.images).toMatch(/^(linear-gradient|radial-gradient)/);
      expect(surfaces.hero.images).toContain('linear-gradient(112deg, rgb(27, 99, 92) 0%');
      expect(surfaces.hero.ink).toMatch(/diagonal\/blue-/);
      expect(surfaces.hero.mask).toMatch(/rgba\(0, 0, 0, 0\) 98%/);
      expect(surfaces.overflow).toBeLessThanOrEqual(1);
      expect(surfaces.galleryImages).toBeGreaterThan(0);
      const galleryGeometry=await page.locator('[data-service-gallery]').evaluate(el=>{
        const head=el.querySelector('.section-head'), grid=el.querySelector('.collage-gallery');
        const rect=x=>x.getBoundingClientRect();
        const prose=[...head.querySelectorAll(':scope > :is(.eyebrow,h2,p)')];
        const credits=el.querySelector('.service-photo-sources');
        const title=rect(head.querySelector('h2'));
        return {rail:[...prose,...(credits?[credits,...credits.querySelectorAll('p')]:[])].map(x=>rect(x).left-title.left),
          caption:head.querySelectorAll('.service-gallery-caption').length,
          titleWidth:rect(head).width,gridWidth:rect(grid).width};
      });
      expect(galleryGeometry.rail.every(x=>Math.abs(x)<=1)).toBe(true);
      checkRule(await page.locator('[data-service-gallery] .section-head h2').first().evaluate(ruleForHeading));
      if(pathname.includes('event')||pathname.includes('rendezvenyfotozas')){
        expect(galleryGeometry.caption).toBe(1);
        if(width>=1024)expect(galleryGeometry.gridWidth).toBeGreaterThan(galleryGeometry.titleWidth);
      }
      const observations=[];
      for(const n of [0,4]){
        const row=decisions.nth(n);
        await row.locator('summary').press('Enter');
        await expect(row).toHaveJSProperty('open',true);
        observations.push(await row.locator('.service-decision__body').evaluate(body=>{
          const visible=el=>!!el.getClientRects().length;
          const rail=body.getBoundingClientRect().left;
          const parts=[...body.querySelectorAll('.cards > .card,.card-grid > .card,.service-process-grid > .step')].filter(visible);
          const titleBody=[...body.querySelectorAll(':is(h2,h3) + p')].filter(visible);
          const glyph=el=>{
            const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
            for(let n;n=w.nextNode();){
              const j=n.data.search(/\S/);
              if(j<0)continue;
              const r=new Range();
              r.setStart(n,j);r.setEnd(n,j+1);
              return r.getBoundingClientRect().left;
            }
            return null;
          };
          const pairs=titleBody.map(p=>{
            const title=p.previousElementSibling;
            const style=getComputedStyle(title), mark=getComputedStyle(title,'::before');
            const left=title.getBoundingClientRect().left+parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth)+parseFloat(mark.marginLeft);
            return {title:glyph(title),copy:glyph(p),mark:left,inFlow:mark.position==='static'&&mark.display==='block'&&parseFloat(mark.blockSize)===1,rail};
          });
          return {pairs,bodyPaint:getComputedStyle(body).backgroundImage,parts:parts.map(el=>{const style=getComputedStyle(el);return [style.backgroundImage,parseFloat(style.paddingInlineStart)];})};
        }));
        await row.locator('summary').press('Space');
        await expect(row).toHaveJSProperty('open',false);
      }
      for(const row of observations)expect(row.bodyPaint).toMatch(/^radial-gradient\(.*rgba\(0, 0, 0, 0\) 100%\)/);
      const pairs=observations.flatMap(x=>x.pairs);
      expect(pairs.length).toBeGreaterThan(0);
      for(const x of pairs.filter(pair=>pair.title!==null&&pair.copy!==null)){
        expect(Math.abs(x.title-x.copy),JSON.stringify(x)).toBeLessThanOrEqual(1);
        expect(x.inFlow,JSON.stringify(x)).toBe(true);
        expect(Math.abs(x.mark-x.copy),JSON.stringify(x)).toBeLessThanOrEqual(1);
      }
      for(const [paint,inset] of observations.flatMap(x=>x.parts)){
        // Flat prose must be plain; truly padded inset cards may own an 8px edge.
        if(inset<8)expect(paint).toBe('none');
      }
    });
  }

  test(`home and references keep the motif away from text: ${home} @ ${width}`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto(home,{waitUntil:'domcontentloaded'});
    const homePaint=await page.locator('#services .cards > .card').first().evaluate(el=>{
      const s=getComputedStyle(el);
      return {base:s.backgroundColor,paint:s.backgroundImage,pad:parseFloat(s.paddingInlineEnd),
        pictureWidth:el.querySelector('img')?.getBoundingClientRect().width || 0};
    });
    expect(homePaint.base).toBe('rgb(26, 61, 57)');
    expect(homePaint.paint).toContain('linear-gradient(');
    expect(homePaint.pad).toBeGreaterThan(8);
    expect(homePaint.pictureWidth).toBeGreaterThan(100);
    const railHeadings=page.locator('[data-homepage-archive-bridge] .section-head h2, [data-homepage-archive-bridge] .archive-card h3, #editorial-publication .section-head h2');
    expect(await railHeadings.count()).toBeGreaterThanOrEqual(4);
    for(const heading of await railHeadings.all()){
      const nearCopy=heading.locator('xpath=following-sibling::p[1]');
      const mark=await heading.evaluate(ruleForHeading);
      checkRule(mark);
      if(await nearCopy.count()){
        expect(Math.abs((await nearCopy.evaluate(el=>el.getBoundingClientRect().left))-mark.x)).toBeLessThanOrEqual(1);
      }
    }
    const learn=page.locator('#editorial-publication .section-head h2');
    const learnCopy=page.locator('#editorial-publication .prose p').first();
    expect(Math.abs((await learn.evaluate(ruleForHeading)).x-(await learnCopy.evaluate(el=>el.getBoundingClientRect().left)))).toBeLessThanOrEqual(1);
    const serviceCards=page.locator('#services .cards').first();
    const gridRule=await serviceCards.evaluate(el=>({border:getComputedStyle(el).borderTopWidth,before:getComputedStyle(el,'::before').content}));
    expect(gridRule.border).toBe('0px');
    expect(['none','normal']).toContain(gridRule.before);
    await page.goto(reference,{waitUntil:'domcontentloaded'});
    const archive=await page.evaluate(()=>{
      const hero=document.querySelector('.event-reference-site-hero');
      const heading=hero.querySelector('h1'), p=hero.querySelector('.lead');
      const card=document.querySelector('.reference-work-list .reference-card');
      const title=card.querySelector('.reference-card-title'), copy=card.querySelector('.reference-card-summary');
      return {offset:heading.getBoundingClientRect().left-p.getBoundingClientRect().left,
        railSize:getComputedStyle(hero).backgroundSize,
        railPosition:getComputedStyle(hero).backgroundPosition,
        railPaint:getComputedStyle(hero).backgroundImage,
        cardOffset:copy?title.getBoundingClientRect().left-copy.getBoundingClientRect().left:0,
        overflow:document.documentElement.scrollWidth-innerWidth};
    });
    expect(Math.abs(archive.offset)).toBeLessThanOrEqual(1);
    expect(Math.abs(archive.cardOffset)).toBeLessThanOrEqual(1);
    checkRule(await page.locator('.event-reference-site-hero h1').evaluate(ruleForHeading));
    checkRule(await page.locator('.reference-work-list .reference-card-title').first().evaluate(ruleForHeading));
    expect(archive.railSize).toMatch(/^100% auto, 100% 100%$/);
    expect(archive.railPaint).toMatch(/diagonal\/blue-.*linear-gradient/);
    expect(archive.railPosition).toMatch(/^100%|^right/);
    expect(archive.overflow).toBeLessThanOrEqual(1);
  });
}

const compactWideMenus=[{width:1024,height:650},{width:1180,height:700},{width:1280,height:640},{width:1440,height:700}];
const roomyWideMenus=[{width:1024,height:768},{width:1180,height:820},{width:1280,height:720},{width:1440,height:768},{width:1440,height:900},{width:1920,height:1080}];
for(const [home] of editions) for(const [viewport,roomy] of [
  ...compactWideMenus.map(size=>[size,false]),
  ...roomyWideMenus.map(size=>[size,true])
]){
  test(`wide menu has distinct, fully visible groups: ${home} @ ${viewport.width}×${viewport.height}`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto(home,{waitUntil:'domcontentloaded'});
    await page.locator('.site-header .menu-btn').click();
    const menu=page.locator('#bn-mega-menu');
    await expect(menu.locator('details[open]')).toHaveCount(0);
    await expect(menu.locator('.bn-mega-item > a:visible')).toHaveCount(0);
    await expect(menu.locator('.bn-mega-seal')).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    const read=await menu.evaluate(el=>{
      const columns=[...el.querySelectorAll('.bn-mega-column')];
      const rect=x=>x.getBoundingClientRect();
      const bounds=rect(el);
      const primary=columns.map(col=>rect(col.firstElementChild.querySelector('summary')));
      const secondary=columns.filter(col=>col.children.length===2);
      return {
        navigationWidth:rect(el.querySelector('.bn-mega-stack')).width,
        headerGap:primary[0].top-rect(document.querySelector('.site-header')).bottom,
        columnGaps:columns.slice(0,-1).map((col,i)=>rect(columns[i+1]).left-rect(col).right),
        groupGaps:secondary.map(col=>rect(col.children[1]).top-rect(col.children[0]).bottom),
        firstRow:primary.map(row=>[row.top,row.bottom]),
        secondRow:secondary.map(col=>rect(col.children[1]).top),
        itemGap:parseFloat(getComputedStyle(el.querySelector('.bn-mega-submenu')).rowGap),
        allFit:[...el.querySelectorAll('summary')].every(c=>{
          const box=rect(c);
          return (c.matches('.bn-mega-desc') || box.height>=44)
            && box.top>=bounds.top && box.bottom<=bounds.bottom
            && box.left>=bounds.left && box.right<=bounds.right;
        }),
        overflow:[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]
      };
    });
    expect(read.headerGap).toBeGreaterThanOrEqual(50);
    expect(read.columnGaps).toHaveLength(3);
    expect(read.groupGaps).toHaveLength(2);
    expect(read.columnGaps.every(x=>x>=28&&x<=72.1),JSON.stringify(read)).toBe(true);
    expect(read.groupGaps.every(x=>x>=(roomy?30:22))).toBe(true);
    expect(read.itemGap).toBeGreaterThanOrEqual(roomy?8:4);
    expect(read.allFit).toBe(true);
    expect(read.overflow).toEqual([0,0]);
    if(roomy){
      // Translated descriptions may wrap. Align the row starts, not the last line of each description.
      expect(read.firstRow.every(([top])=>Math.abs(top-read.firstRow[0][0])<1),JSON.stringify(read)).toBe(true);
      expect(Math.abs(read.secondRow[0]-read.secondRow[1]),JSON.stringify(read)).toBeLessThanOrEqual(26);
      expect(read.navigationWidth).toBeGreaterThan(viewport.width>=1920?1400:viewport.width*.94);
    }
    for(const [name,count] of [['services',3],['prices',2],['work',4],['journal',4],['about',4],['contact',4]]){
      const group=menu.locator('[data-menu-group="'+name+'"]');
      const summary=group.locator('summary');
      await summary.click();
      await expect(menu.locator('details[open]')).toHaveCount(1);
      await expect(group.locator('.bn-mega-item > a:visible')).toHaveCount(count);
      await expect(menu.locator('.bn-mega-seal')).toBeHidden();
      await expect(group.locator('.bn-mega-item > a').last()).toBeInViewport();
      expect(await menu.evaluate(el=>el.scrollHeight-el.clientHeight)).toBe(0);
      await summary.click();
      await expect(group).toHaveJSProperty('open',false);
    }
    await menu.locator('[data-menu-group="services"] summary').click();
    await menu.locator('[data-menu-group="work"] summary').click();
    await expect(menu.locator('details[open]')).toHaveCount(2);
    const trigger=page.locator('.site-header .menu-btn');
    await trigger.click();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(menu.locator('details[open]')).toHaveCount(0);
    await expect(menu.locator('.bn-mega-item > a:visible')).toHaveCount(0);
  });
}

for(const [home] of editions){
  test(`short desktop menu can reach the last contact link by keyboard: ${home}`,async({page})=>{
    await page.setViewportSize({width:1024,height:340});
    await page.goto(home,{waitUntil:'domcontentloaded'});
    const trigger=page.locator('.site-header .menu-btn');
    const menu=page.locator('#bn-mega-menu');
    await trigger.press('Enter');
    await expect(menu.locator('details[open]')).toHaveCount(0);
    await expect(menu.locator('.bn-mega-item > a:visible')).toHaveCount(0);
    const phone=menu.locator('a[data-menu-contact-role="phone"]');
    await expect(menu.locator('[data-menu-group="services"] summary')).toBeFocused();
    for(let i=0;i<5;i++)await page.keyboard.press('Tab');
    await expect(menu.locator('[data-menu-group="contact"] summary')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu.locator('details[open]')).toHaveCount(1);
    await expect(phone).not.toBeInViewport();
    for(let i=0;i<27&&!(await phone.evaluate(el=>document.activeElement===el));i++){
      await page.keyboard.press('Tab');
    }
    await expect(phone).toBeFocused();
    await expect(phone).toBeInViewport();
    const scroll=await menu.evaluate(el=>[el.scrollTop,el.scrollWidth-el.clientWidth]);
    expect(scroll[0]).toBeGreaterThan(0);
    expect(scroll[1]).toBe(0);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(menu).toBeHidden();
  });
}

for(const [home] of editions)for(const viewport of [{width:390,height:844},{width:844,height:390}]){
  test(`narrow menu keeps its own scrollbar and one disclosure: ${home} @ ${viewport.width}×${viewport.height}`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto(home,{waitUntil:'domcontentloaded'});
    const trigger=page.locator('.site-header .menu-btn'), menu=page.locator('#bn-mega-menu');
    await trigger.click();
    await expect(menu.locator('details[open]')).toHaveCount(0);
    const dimensions=()=>menu.evaluate(el=>({x:el.scrollWidth-el.clientWidth,y:el.scrollHeight-el.clientHeight,
      position:el.scrollTop, scrollbar:getComputedStyle(el).overflowY,
      rowsFit:[...el.querySelectorAll('summary')].every(row=>row.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom),
      layout:getComputedStyle(el.querySelector('.bn-mega-stack')).gridTemplateColumns.split(' ').length}));
    const initial=await dimensions();
    expect(initial).toMatchObject({x:0,position:0,scrollbar:'auto',layout:1,rowsFit:true});
    // The existing decorative seal can add up to 12px on very short landscape
    // screens. All six controls still fit there; normal-height phones have no scroll.
    if(viewport.height>=800)expect(initial.y).toBe(0);
    else expect(initial.y).toBeLessThanOrEqual(12);
    await menu.locator('[data-menu-group="services"] summary').press('Enter');
    await expect(menu.locator('details[open]')).toHaveCount(1);
    await menu.locator('[data-menu-group="contact"] summary').press('Enter');
    await expect(menu.locator('details[open]')).toHaveCount(1);
    const phone=menu.locator('a[data-menu-contact-role="phone"]');
    await phone.focus();
    await expect(phone).toBeInViewport();
    expect((await dimensions()).x).toBe(0);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(menu.locator('details[open]')).toHaveCount(0);
    expect(await dimensions()).toEqual(initial);
  });
}

/* These are the actual public background assets, separate from text and the
   tonal paper/navy fill. Exercise browser paint, not just CSS declarations. */
test('shared paper and navy diagonal assets leave the final rows transparent',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await page.goto('/event-references/',{waitUntil:'domcontentloaded'});
  const consent=page.locator('.cookie.show [data-decline]');
  if(await consent.isVisible())await consent.click();
  const variants=['paper-rail-fade','navy-rail-fade','paper-fold','paper-counter','paper-mount','blue-fold','blue-register','blue-index'];
  for(const name of variants){
    const fixture=await page.evaluateHandle(async name=>{
      const asset='/assets/img/brand/diagonal/'+name+'.svg';
      await fetch(asset).then(r=>{if(!r.ok)throw Error(asset+' failed to load');});
      const el=document.createElement('div');
      el.style.cssText='position:fixed;top:80px;left:45px;width:280px;height:340px;z-index:2147483640;';
      el.style.backgroundColor=name.startsWith('paper')?'#fff':'#183935';
      el.style.backgroundImage='url("'+asset+'")';
      el.style.backgroundPosition='right top';
      el.style.backgroundRepeat='no-repeat';
      el.style.backgroundSize=name.endsWith('rail-fade')?'22px 100%':'100% 100%';
      document.body.append(el);
      return el;
    },name);
    const el=fixture.asElement();
    const pixels=(await el.screenshot()).toString('base64');
    const ink=await el.evaluate(async(e,data)=>{
      const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
      const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      const base=e.style.backgroundColor.match(/\d+/g).map(Number);
      let painted=false,tailPeak=0;
      const full=ctx.getImageData(0,0,c.width,c.height).data;
      for(let y=0;y<c.height;y++){
        for(let x=0;x<c.width;x++){
          const d=(y*c.width+x)*4;
          const deviation=Math.max(...base.map((v,j)=>Math.abs(full[d+j]-v)));
          if(y<c.height*.8&&deviation>2)painted=true;
          if(y>=c.height*.99)tailPeak=Math.max(tailPeak,deviation);
        }
      }
      return {painted,tailPeak};
    },pixels);
    expect(ink,name).toEqual({painted:true,tailPeak:0});
    await el.evaluate(e=>e.remove());await fixture.dispose();
  }
});

/* Homes share one responsive rail. Its card count and order do not change. */
for(const [home,,services] of editions)for(const width of [320,375,390,768,1024,1180,1280,1440,1920]){
  test(`home services use one responsive card rail: ${home} @ ${width}`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto(home,{waitUntil:'domcontentloaded'});
    const region=page.locator('main[data-homepage-redesign] > #services');
    const cards=region.locator('.cards > a.card');
    await expect(cards).toHaveCount(3);
    const result=await region.evaluate(el=>{
      const list=el.querySelector('.cards');
      const boxes=[...list.children].map(card=>{
        const {x,y,width}=card.getBoundingClientRect();
        return {x,y,width,href:card.getAttribute('href')};
      });
      const heading=el.querySelector('h2').getBoundingClientRect();
      const archive=document.querySelector('[data-homepage-archive-bridge]');
      const archiveCards=[...archive.querySelectorAll('.archive-cards > .archive-card')].map(card=>{
        const {x,width}=card.getBoundingClientRect();
        return {x,width};
      });
      const archiveTitle=archive.querySelector('h2').getBoundingClientRect();
      const imageShape=[...list.querySelectorAll('picture[data-home-service-image] img')].map(img=>{
        const {y,width,height}=img.getBoundingClientRect();
        return {y,width,height,src:img.getAttribute('src')};
      });
      return {boxes,headingX:heading.x,archiveCards,archiveHeadingX:archiveTitle.x,imageShape,
        navy:[...list.children].map(card=>getComputedStyle(card).backgroundImage),
        pale:getComputedStyle(el).backgroundImage,paper:getComputedStyle(archive).backgroundImage,
        overflow:document.documentElement.scrollWidth-innerWidth};
    });
    expect(result.boxes.map(card=>card.href)).toEqual(services);
    expect(new Set(result.boxes.map(card=>Math.round(card.x))).size).toBe(width>=1180?3:width>=769?2:1);
    if(width>=1180){
      expect(result.archiveCards).toHaveLength(3);
      for(const [i,card] of result.boxes.entries()){
        const lower=result.archiveCards[i];
        expect(Math.abs(card.x-lower.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(card.width-lower.width)).toBeLessThanOrEqual(1);
      }
      expect(Math.abs(result.headingX-result.archiveHeadingX)).toBeLessThanOrEqual(1);
      expect(result.pale).toMatch(/radial-gradient.*linear-gradient\(135deg/);
      expect(result.paper).toMatch(/radial-gradient.*linear-gradient\(135deg/);
      expect(result.navy[0]).toContain('radial-gradient');
      expect(result.navy[1]).toContain('radial-gradient');
      expect(result.navy[1]).not.toBe(result.navy[0]);
      expect(Math.max(...result.imageShape.map(frame=>frame.y))-Math.min(...result.imageShape.map(frame=>frame.y))).toBeLessThanOrEqual(1);
    }else{
      expect(Math.abs(result.headingX-result.boxes[0].x)).toBeLessThanOrEqual(1);
    }
    expect(result.imageShape).toHaveLength(3);
    for(const frame of result.imageShape){
      expect(frame.src).toMatch(/^\/assets\/img\//);
      expect(frame.width).toBeGreaterThan(0);
      expect(Math.abs(frame.width-frame.height)).toBeLessThanOrEqual(1);
    }
    expect(result.overflow).toBeLessThanOrEqual(1);
  });
}
