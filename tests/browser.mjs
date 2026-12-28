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
  if(width<=690){
    await p.mouse.move(width/2,650);
    await p.mouse.wheel(0,430);
    await p.waitForFunction(()=>document.querySelector('#controls').getBoundingClientRect().bottom<=document.querySelector('#topbar').offsetHeight+1);
    await p.mouse.wheel(0,-100);
    await p.waitForFunction(()=>document.querySelector('#controls').getBoundingClientRect().top>=document.querySelector('#topbar').offsetHeight-1);
    await p.evaluate(()=>scrollTo(0,0));
  }
  async function nav(id){
    if(width<=850)await click('#menu');
    await click('nav a[href="#'+id+'"]');
    await p.waitForFunction(id=>location.hash==='#'+id&&(!id.startsWith('ch')||document.querySelector('.chosen a').hash==='#'+id),id);
  }
  for(const [i,count] of [38,65,17,63,41,74,29].entries()){
    if(i)await nav('ch'+(i+1));
    assert.equal(await el('.passage').count(),count);
    assert.equal(await el('.section').count(),await el('.section > .reflection:last-child').count());
    assert.equal(await el('.ending').count(),1);
    assert(await el('.ending').evaluate(e=>e.offsetWidth<=parseFloat(getComputedStyle(e).fontSize)*36+1));
    const n=i+1;
    assert(!await visible('.chapter-summary ol'));
    await nav('summary'+n);
    await el('nav a[href="#summary'+n+'"][aria-current="location"]').waitFor({state:'attached'});
    assert(await visible('#text > .ending + .chapter-summary'));
    assert.equal(await el('.connections p').count(),2);
    assert.equal(await el('#overview').count(),i===6?1:0);
    const other=i<6?n+1:n-1;
    assert(await visible('#links'+n+' a[href="#summary'+other+'"]'));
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
  await click('#links7 a[href="#summary1"]');
  await el('#summary1').waitFor();
  await nav('overview');
  await el('.book-link[aria-current="location"]').waitFor({state:'attached'});
  assert.equal(await el('#overview li').count(),7);
  await click('#overview-6 a');
  await el('#summary6').waitFor();
  await nav('overview');
  await click('#readEssays');
  assert.equal(await el('#panel details').count(),5);
  await p.keyboard.press('Escape');
  await click('#overview-end a[href="#e6-73"]');
  await el('#e6-73').waitFor();
  await nav('overview');
  await click('#notes');
  assert(!await visible('#overview')&&!await visible('.book-link'));
  await click('#find');
  await el('#query').fill('七个窍');
  await click('#hits a[href="#overview-end"]');
  await el('#overview-end').waitFor();
  await p.reload();
  await el('#overview-end').waitFor();
  assert(await el('#overview-end').evaluate(e=>e.getBoundingClientRect().top<innerHeight));
  await click('#find');
  await el('#query').fill('少了一只脚的王骀');
  await click('#hits a[href="#links4"]');
  await el('#links4').waitFor();
  await nav('ch7');
  await click('#summary7 > summary');
  await click('#flow7_2 a');
  await p.waitForFunction(()=>location.hash==='#z7_3');
  await nav('summary7');
  await click('#notes');
  assert(!await visible('.chapter-summary')&&!await visible('nav a[href="#summary7"]'));
  assert(!new URL(p.url()).hash.startsWith('#summary'));
  await click('#find');
  await el('#query').fill('这条分界');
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
  await nav('ch3');
  assert.equal(await el('details.reflection:not([open])').count(),2);
  await p.evaluate(()=>location.hash='note3_2');
  await el('#note3_2[open] p').waitFor();
  assert(!await visible('#note3_3 p'));
  await p.evaluate(()=>location.hash='e5-9');
  await p.waitForFunction(()=>document.querySelector('#e5-8')?.getBoundingClientRect().top<innerHeight);
  assert((await el('#e5-8 .original').textContent()).includes('而犹若是，而况'));
  assert((await el('#e5-19 .original').textContent()).includes('请讲以所闻'));
  await click('#find');await el('#query').fill('而犹若是，而况');
  await click('#hits a[href="#e5-8"]');
  await p.waitForFunction(()=>location.hash==='#e5-8');
  await nav('ch3');
  await nav('end3');
  await el('#end3 details summary').click();
  assert(await visible('#end3 details[open]'));
  assert(await visible('#parallel3 .annotation'));
  await click('#gloss');
  assert(!await visible('#parallel3 .annotation') && await visible('#parallel3 .comment'));
  await el('#end3 details summary').click();
  await click('#find');await el('#query').fill('末句按孔子自谦');
  await click('#hits a[href="#parallel3"]');
  await el('#parallel3 .annotation').waitFor();
  assert.deepEqual(errors,[]);
  console.log(width,'七篇、三模式、两开关、段落定位、偏好、搜索、延伸阅读、篇章联系与卷末总览通过');
  await p.close();
 }
}finally{await browser.close()}
