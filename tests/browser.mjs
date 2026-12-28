import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const root=process.env.READER_URL||pathToFileURL(resolve('site/index.html')).href;
const browser=await chromium.launch({channel:'chrome'});
try{
 for (const width of [1440,875,390,320]){
  const p=await browser.newPage({viewport:{width,height:838}});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,160))});
  p.setDefaultTimeout(7500);
  const el=s=>p.locator(s);
  const click=s=>el(s).click();
  const visible=s=>el(s).first().isVisible();
  await p.goto(root,{timeout:35000});
  await p.evaluate(()=>document.fonts.ready);
  async function nav(id){
    if(width<=850)await click('#menu');
    await click('nav a[href="#'+id+'"]');
    await p.waitForFunction(id=>location.hash==='#'+id&&(!id.startsWith('ch')||document.querySelector('.chosen a').hash==='#'+id),id);
  }
  for(const [i,count] of [38,65,17,63,42,74,29].entries()){
    if(i)await nav('ch'+(i+1));
    assert.equal(await el('.passage').count(),count);
    assert.equal(await el('.section').count(),await el('.section > .reflection:last-child').count());
    assert.equal(await el('.ending').count(),1);
    const n=i+1;
    await nav('summary'+n);
    await el('nav a[href="#summary'+n+'"][aria-current="location"]').waitFor({state:'attached'});
    assert(await visible('#text > .ending + .chapter-summary:last-child'));
    const steps=await p.evaluate(i=>window.ZHUANGZI.books[i].summary.steps,i);
    assert.equal(await el('.chapter-summary li').count(),steps.length);
    for(const [j,step] of steps.entries()){
      const target='#z'+n+'_'+step.from;
      const link=el('#flow'+n+'_'+(j+1)+' a');
      assert.equal(await link.getAttribute('href'),target);
      assert.equal(await el(target).count(),1);
    }
    for(const mode of ['original','translation','paired']){
      await click('button[data-mode="'+mode+'"]');
      assert.equal(await visible('.pair .original'),mode!=='translation');
      assert.equal(await visible('.pair .translation'),mode!=='original');
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width+' '+i);
    }
  }
  await click('#flow7_2 a');
  await p.waitForFunction(()=>location.hash==='#z7_3');
  await nav('summary7');
  await click('#notes');
  assert(!await visible('.chapter-summary')&&!await visible('nav a[href="#summary7"]'));
  assert(!new URL(p.url()).hash.startsWith('#summary'));
  await click('#find');
  await el('#query').fill('天与人的界线');
  await click('#hits a[href="#flow6_1"]');
  await p.waitForFunction(()=>location.hash==='#flow6_1'&&document.querySelector('#flow6_1')?.offsetHeight);
  assert.equal(await el('#notes').getAttribute('aria-checked'),'true');
  await click('#find');
  await el('#query').fill('冒雨送饭');
  await click('#hits a[href="#summary6"]');
  await p.waitForFunction(()=>location.hash==='#summary6');
  await nav('ch1');
  await nav('z1_3');
  const y=()=>el('#e1-10').evaluate(e=>e.getBoundingClientRect().top);
  const before=await y();
  await click('#gloss');
  assert(!(await visible('.annotation'))&&await visible('.reflection'));
  await click('#notes');
  assert(!(await visible('.reflection'))&&!(await visible('.ending')));
  await click('[data-mode=translation]:is(button)');
  assert(Math.abs(before-await y())<4,'位置漂移 '+before+' '+await y());
  await p.reload();
  assert(!(await visible('.annotation'))&&!(await visible('.reflection'))&&!(await visible('.pair .original')));
  await click('#gloss');
  assert(await visible('.annotation')&&!(await visible('.reflection')));
  await click('#notes');
  await click('#size');await click('#bigger');await click('#size');
  await click('#theme');assert(await el('body.night').count());
  await click('#find');await el('#query').fill('庖丁');
  await el('#hits a[href^="#e3-"]').first().click();
  await p.waitForFunction(()=>document.querySelector('h1').innerText==='养生主');
  if(width<=850)await click('#menu');
  await click('#essays');
  assert.equal(await el('#panel details').count(),5);
  await p.keyboard.press('Escape');
  await nav('end3');
  await el('#end3 details summary').click();
  assert(await visible('#end3 details[open]'));
  assert.deepEqual(errors,[]);
  console.log(width,'七篇、三模式、两开关、段落定位、偏好、搜索、回读与篇末总结通过');
  await p.close();
 }
}finally{await browser.close()}
