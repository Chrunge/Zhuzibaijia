import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const root=process.env.DAODEJING_URL||pathToFileURL(resolve('site/daodejing/index.html')).href;
const browser=await chromium.launch({channel:'chrome'});
try{
  for(const width of [1440,875,390,320]){
    const p=await browser.newPage({viewport:{width,height:845}});
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('requestfailed',r=>errors.push(r.url()));
    p.setDefaultTimeout(6000);
    const el=s=>p.locator(s).first(), click=s=>el(s).click();
    const menu=async()=>{if(width<=850)await click('#menu')};
    const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
    const jump=async id=>{
      await p.evaluate(id=>location.hash=id,id);
      await el('#'+id).waitFor({state:'visible'});
    };
    if(width===1440){
      for(const [key,page] of [['z','../index.html'],['s','../lunyu/index.html'],['d','index.html']]){
        await p.goto(new URL(page,root).href);
        const routes=await p.evaluate(k=>window.JOURNEYS.items.flatMap(t=>
          t.targets.filter(id=>id.startsWith(k)).map(id=>[id,'trace-'+t.id])),key);
        for(const [section,id] of routes){
          await jump(id);
          await el('#'+section+' #'+id+'[open] blockquote').waitFor();
          assert.equal(await p.locator('#'+id).count(),1);
        }
      }
    }
    await p.goto(root);
    await p.evaluate(()=>document.fonts.ready);
    await fit();
    assert.equal(await p.locator('.section').count(),37);
    assert.equal(await el('#d1 h2 small').innerText(),'1');
    await click('[data-mode=original]');
    assert(!(await el('.translation').isVisible()));
    await click('[data-mode=translation]');
    assert(!(await el('.original').isVisible()));
    await click('[data-mode=paired]');
    await click('#gloss');
    assert(!(await el('.annotation').isVisible()));
    await click('#notes');
    assert(!(await el('.journey').isVisible()));
    await menu();
    await click('#journeys');
    await click('.trace-list a[href="#trace-water"]');
    await el('#trace-water[open] blockquote').waitFor();
    assert.equal(await el('#notes').getAttribute('aria-checked'),'true');
    assert.equal(await el('#gloss').getAttribute('aria-checked'),'false');
    await fit();
    await click('#trace-water .trace-links a[href="#d8"]');
    await p.waitForURL('**#d8');
    await menu();
    await click('.volumes a[href="#vol2"]');
    await el('#d38').waitFor();
    assert.equal(await p.locator('.section').count(),44);
    assert.equal(await el('.subs a').textContent(),'38　'+await p.evaluate(()=>window.DAODEJING.books[1].sections[0].title));
    await jump('d81');
    assert.match(await el('#d81').innerText(),/为而不争/);
    await jump('flow2_7');
    assert.equal(await el('#flow2_7 a').getAttribute('href'),'#d76');
    await click('#flow2_7 a');
    await p.waitForURL('**#d76');
    await click('#find');
    await el('#query').fill('第64章');
    await click('#hits a[href="#d64"]');
    await p.waitForURL('**#d64');
    await click('#find');
    await el('#query').fill('事守柔学');
    await click('#hits a[href="#trace-draft"]');
    await el('#trace-draft[open] .reply').waitFor();
    await click('#theme');
    await click('#size');
    for(let i=0;i<3;i++)await click('#bigger');
    await click('#size');
    await fit();
    await click('#trace-draft a[href*="lunyu/index.html"]');
    await el('#s7-10 #trace-draft[open]').waitFor();
    await fit();
    await click('#trace-draft a[href$="/index.html#trace-draft"]:not([href*="daodejing"])');
    await el('#z1_4 #trace-draft[open]').waitFor();
    await click('#notes');
    assert(!p.url().includes('#trace-'));
    await jump('trace-finite');
    await el('#trace-finite[open] blockquote').waitFor();
    assert.match(await el('#trace-finite').innerText(),/幸也/);
    await click('#trace-finite a[href*="daodejing"]');
    await el('#d71 #trace-finite[open]').waitFor();
    await fit();
    await p.reload();
    await el('#d71 #trace-finite[open]').waitFor();
    assert.equal(await el('#value').textContent(),'26 px');
    assert(await p.locator('body.night').count());
    await click('#notes');
    assert(!(await el('.journey').isVisible()));
    await click('#find');
    await el('#query').fill('科学能解释的东西');
    await click('#hits a[href="#trace-water"]');
    await el('#d8 #trace-water[open]').waitFor();
    await fit();
    assert.deepEqual(errors,[]);
    console.log(width,'八十一章、两卷提纲、三种模式、双开关、跨书读记与直达链接通过');
    await p.close();
  }
} finally {await browser.close()}
