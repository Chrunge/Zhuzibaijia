import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const root=process.env.LUNYU_URL||pathToFileURL(resolve('site/lunyu/index.html')).href;
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [1440,875,390,320]){
  const p=await browser.newPage({viewport:{width,height:845}});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(8000);
  const el=s=>p.locator(s), click=s=>el(s).first().click(), shown=s=>el(s).first().isVisible();
  const menu=async()=>{if(width<=850)await click('#menu')};
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  await p.goto(root,{timeout:45000});
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await el('#r1-2 .prompt strong').textContent(),'对照');
  assert.equal(await el('#r1-1 .prompt strong').textContent(),'想一想');
  assert(await p.evaluate(()=>['.original','.translation'].every(selector=>{
    const size=parent=>getComputedStyle(document.querySelector(parent+' '+selector)).fontSize;
    return size('#e1-1')===size('#r1-1');
  })));
  const chapters=await p.evaluate(()=>window.LUNYU.books.map(b=>[b.sections.length,b.sections.flatMap(s=>s.rows).length]));
  assert.equal(chapters.length,20);
  let glosses=0;
  for(const [i,[count,lines]] of chapters.entries()){
    const n=i+1;
    if(i){await menu();await click('a.major[href="#c'+n+'"]');}
    await el('#s'+n+'-1').waitFor();
    assert.equal(await el('.section').count(),count);
    assert.equal(await el('.section > .passage').count(),lines);
    assert.equal(await el('.lesson').count(),count);
    assert(await shown('#end'+n));
    assert(!await shown('#summary'+n+' ol'));
    await menu();await click('nav a[href="#summary'+n+'"]');
    await el('#summary'+n+'[open] ol').waitFor();
    assert(await el('.dialogue-links a').count()>=1);
    const targets=await el('.chapter-summary li a').evaluateAll(links=>links.map(a=>a.hash));
    assert.deepEqual(targets,await p.evaluate(n=>window.LUNYU.books[n-1].summary.steps.map(s=>'#s'+n+'-'+s.from),n));
    glosses+=await el('.lesson > .passage .annotation,#chen-cai-kun-3 .annotation').count();
    assert(await fits(),'overflow '+width+' ch'+n);
  }
  assert.equal(glosses,104);
  await click('#flow20_3 a');
  await p.waitForFunction(()=>location.hash==='#s20-3');
  await click('#notes');
  assert(!await shown('#end20')&&!await shown('#summary20'));
  await click('#find');await el('#query').fill('那只羊是谁的');
  await click('#hits a[href="#end13"]');
  await el('#end13').waitFor();
  await click('#find');await el('#query').fill('名声、知人与交友');
  await click('#hits a[href="#flow12_4"]');
  await el('#summary12[open] #flow12_4').waitFor();
  await click('#links12 a[href="../index.html#summary4"]');
  await el('#summary4[open]').waitFor();
  await click('#links4 a[href="lunyu/index.html#summary12"]');
  await el('#summary12[open]').waitFor();
  assert(await fits());
  await menu();await click('.shortcuts a');
  await el('#chen-cai').waitFor();
  assert.equal(await el('#chen-cai .passage').count(),12);
  for(const id of ['zilu','zigong','yanhui']){
    const anchor='#chen-cai-'+id;
    await click('.voices a[href="'+anchor+'"]');
    await p.waitForFunction(hash=>location.hash===hash,anchor);
    assert.equal(await el(anchor+' .passage').count(),3);
  }
  for(const mode of ['original','translation','paired']){
    await click('button[data-mode="'+mode+'"]');
    for(const area of ['.section > .passage','#chen-cai-yanhui']){
      assert.equal(await shown(area+' .original'),mode!=='translation');
      assert.equal(await shown(area+' .translation'),mode!=='original');
    }
    assert(await fits());
  }
  await click('#notes');
  assert(!await shown('#chen-cai')&&await shown('.annotation'));
  await click('#gloss');
  assert(!await shown('.annotation'));
  await p.reload();
  assert(!await shown('.lesson')&&!await shown('.annotation'));
  await click('#find');
  await el('#query').fill('吾为尔宰');
  await click('#hits a[href="#chen-cai-yanhui-3"]');
  await el('#chen-cai-yanhui-3').waitFor();
  assert.equal(await el('#notes').getAttribute('aria-checked'),'true');
  await click('#gloss');
  assert(await shown('#chen-cai-kun-3 .annotation'));
  assert(!(await el('#chen-cai-kun .prompt').textContent()).includes('藜（lí）'));
  await click('#notes');await click('#gloss');
  await click('#find');await el('#query').fill('醉舞摇晃');
  await click('#hits a[href="#r9-16"][data-show="gloss"]');
  await el('#r9-16 .annotation').waitFor();
  assert((await el('#r9-16 .prompt p').textContent()).startsWith('把诗里的醉客'));
  await click('#gloss');
  assert(!await shown('#r9-16 .annotation')&&await shown('#r9-16 .prompt'));
  await click('#gloss');
  await menu();await click('.shortcuts button');
  assert.equal(await el('.ly-books a').count(),20);
  for(const [key,selector,total] of [['guide','.route',5],['topics','h3',8],['people','.people-row',20],['books','.bklist a',501],['about','li',5],['sounds','.iterm',610]]){
    await click('.tabs [data-index="'+key+'"]');
    assert.equal(await el('.catalog '+selector).count(),total);
    assert(await el('#panelBody').evaluate(e=>e.scrollWidth<=e.clientWidth+1),key+': panel overflow '+width);
  }
  await click('.catalog a[href="#toneZ"]');
  await click('.catalog a[href="#e10-15"]');
  await el('#e10-15').waitFor();
  assert(!await shown('#panel'));
  await menu();await click('.shortcuts button');
  await click('.tabs [data-index="books"]');
  await click('.catalog a[href="#bk4"]');
  await click('.catalog a[href="#r15-1"]');
  await el('#chen-cai').waitFor();
  await click('#theme');await click('#size');await click('#bigger');await click('#size');
  await p.reload();
  await el('body.night #chen-cai').waitFor();
  assert(await fits());
  assert.deepEqual(errors,[]);
  console.log(width,'二十篇、提纲、跨书回读、三模式、双开关、陈蔡问对、搜索、六类附录、偏好测试通过');
  await p.close();
 }
}finally{await browser.close()}
