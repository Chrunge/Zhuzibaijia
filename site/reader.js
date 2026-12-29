'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const all = s => [...document.querySelectorAll(s)];
  const escape = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const icon = id => '<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
  const num = i => '一二三四五六七八九十'[i] || (i===19?'二十':'十'+'一二三四五六七八九'[i-10]);
  const pad = i => String(i).padStart(2, '0');
  const panel=$('panel');
  const labels='<div class="labels"><span>原文</span><span>白话译文</span></div>';
  const annotation=comment=>comment?'<div class="annotation"><span>注</span><p>'+escape(comment)+'</p></div>':'';
  function passage([old,modern,comment],id) {
    return '<div class="passage" id="'+id+'"><div class="pair">'+
      '<p class="original">'+escape(old)+'</p><p class="translation">'+escape(modern)+'</p></div>'+
      annotation(comment)+'</div>';
  }
  const edition={
    navEnd:n=>'<a class="with-note" href="#end'+n+'">篇末读记</a>'+
      '<a class="with-note" href="#summary'+n+'">篇章提纲</a>',
    ending({end},n){
      return '<section class="ending with-note" id="end'+n+'"><div class="kicker">篇末读记</div>'+
        '<h2>'+escape(end.title)+'</h2>'+end.body.map(p=>'<p>'+escape(p)+'</p>').join('')+'</section>';
    },
    ...window.createEdition({$,escape,icon,num,open,passage,annotation,labels,linkedChapters})
  };
  const {books,store,prefix,sectionId,noteHash}=edition;
  const journeys=window.createJourneys({$,escape,icon,open,edition});
  const isNote=hash=>noteHash.test(hash)||journeys.route(hash);
  const number=(n,j)=>edition.sectionNumber?.(n,j)??(edition.numbered?n+'.'+j:num(j-1));
  // Share the original source numbering between navigation, rendering and search.
  const passageAliases=new Map();
  const sourceLines=books.map(({sections,mergedLines=[]},i)=>{
    const lines=[];
    let number=0;
    for(const s of sections)for(const row of s.rows){
      lines.push(++number);
      while(mergedLines.includes(number+1)){
        passageAliases.set('e'+(i+1)+'-'+(number+1),'e'+(i+1)+'-'+lines.at(-1));
        number++;
      }
    }
    return lines;
  });
  let pref = {};
  try { pref = JSON.parse(localStorage.getItem(store)) || {}; } catch {}
  let mode = ['original','translation','paired'].includes(pref.mode) ? pref.mode : 'paired';
  let gloss = pref.gloss !== false, notes = pref.notes !== false, dark = !!pref.dark;
  let size = [16,18,20,22,24,26].includes(pref.size) ? pref.size : 20;
  let chapter = -1, anchors = [], sections = [], selected = '', pending = false;
  const narrow = matchMedia('(max-width: 850px)');
  function settings() {
    const body = document.body;
    body.dataset.mode = mode;
    body.classList.toggle('no-gloss', !gloss);
    body.classList.toggle('no-notes', !notes);
    body.classList.toggle('night', dark);
    document.querySelector('meta[name=theme-color]').content = dark ? '#192523' : '#faf9f5';
    body.style.setProperty('--size', size+'px');
    all('[data-mode]:is(button)').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    $('gloss').setAttribute('aria-checked', String(gloss));
    $('notes').setAttribute('aria-checked', String(notes));
    $('value').textContent = size+' px';
    $('smaller').disabled = size <= 16;
    $('bigger').disabled = size >= 26;
    $('theme').innerHTML = icon(dark?'sun':'moon');
    $('theme').setAttribute('aria-label', $('theme').title = dark?'日间阅读':'夜间阅读');
    try { localStorage.setItem(store, JSON.stringify({mode,gloss,notes,size,dark})); } catch {}
  }
  const headingOffset = () => $('topbar').offsetHeight + (controls.classList.contains('tucked') ? 0 : controls.offsetHeight) + 12;
  function change(fn) {
    const offset = headingOffset();
    const ref = anchors.find(a => a.offsetHeight && a.getBoundingClientRect().bottom > offset);
    const top = ref?.getBoundingClientRect().top;
    const preserve = scrollY > $('cover').offsetHeight - 8;
    fn();
    settings();
    if(ref && preserve) {
      if(ref.offsetHeight)window.scrollBy(0,ref.getBoundingClientRect().top-top);
      else ref.closest('.section')?.scrollIntoView({block:'start'});
    }
    schedule();
  }
  function linkedChapters(text,n){
    return escape(text).replace(/《([^《》]+)》/g,(label,title)=>{
      const local=books.findIndex(b=>b.title===title)+1;
      const url=local && local!==n ? '#summary'+local : edition.reading.links[title];
      return url ? '<a href="'+escape(url)+'">'+label+'</a>' : label;
    });
  }
  function chapterSummary(book,n){
    const {overview,steps,connections,refs}=book.summary;
    const outline=steps.map((step,i)=>{
      const first=step.from, last=(steps[i+1]?.from||book.sections.length+1)-1;
      const range=edition.sectionRange?.(n,first,last)??(edition.numbered ? n+'.'+first+(first===last?'':'–'+n+'.'+last) :
        '第'+num(first-1)+(first===last?'':'至'+num(last-1))+'节');
      return '<li id="flow'+n+'_'+(i+1)+'"><a href="#'+sectionId(n,first)+'" title="回到'+
        escape(book.sections[first-1].title)+'">'+range+icon('next')+'</a>'+
        '<div><h4>'+escape(step.title)+'</h4><p>'+escape(step.text)+'</p></div></li>';
    }).join('');
    const sources=refs.map(key=>{
      const {url,label}=edition.reading.sources[key];
      return '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+icon('next')+'</a>';
    }).join('');
    return '<details class="chapter-summary with-note" id="summary'+n+'">'+
      '<summary>篇章提纲　<span>概要、思想脉络与篇章联系</span></summary><h3>《'+escape(book.title)+'》概要</h3>'+
      '<p>'+escape(overview)+'</p><h3>全篇思想脉络</h3><ol>'+outline+'</ol>'+
      '<div class="connections" id="links'+n+'"><h3>篇章之间</h3>'+
      connections.map(p=>'<p>'+linkedChapters(p,n)+'</p>').join('')+'</div>'+
      '<div class="dialogue-links"><h4>回看读书对话</h4>'+sources+'</div>'+
      (edition.credit?'<p class="fine">'+escape(edition.credit)+'</p>':'')+'</details>';
  }
  function contents() {
    $('chapters').innerHTML=books.map((b,i)=>{
      const n=i+1, chosen=i===chapter;
      const subs=chosen?b.sections.map((s,j)=>'<a href="#'+sectionId(n,j+1)+'">'+
        (edition.sectionNumber?number(n,j+1)+'　':edition.numbered?(j+1)+'　':'')+escape(s.title)+'</a>').join('')+edition.navEnd(n):'';
      return '<div class="chapter'+(chosen?' chosen':'')+'"><a class="major" href="#'+prefix+n+'"'+
        (chosen?' aria-current="page"':'')+'><span>'+num(i)+'</span>'+escape(b.title)+icon('next')+'</a>'+
        (chosen?'<div class="subs">'+subs+'</div>':'')+'</div>';
    }).join('')+(edition.navFooter||'');
  }
  function render(n) {
    chapter=n-1;
    const b=books[chapter];
    selected='';
    contents();
    document.title=b.title+' · '+edition.name+'｜云海小鲸';
    $('volume').textContent=edition.volume?.(n)??edition.label+num(chapter);
    $('title').textContent=b.title;
    $('subtitle').textContent=b.sub;
    let line=0;
    $('text').innerHTML=b.sections.map((s,i)=>{
      const j=i+1;
      const rows=s.rows.map(row=>passage(row,'e'+n+'-'+sourceLines[chapter][line++])).join('');
      return '<section class="section" id="'+sectionId(n,j)+'"><h2><small>'+
        number(n,j)+'</small>'+escape(s.title)+'</h2>'+
        labels+rows+(edition.extra?.(s,n,j)||'')+journeys.html(sectionId(n,j))+'</section>';
    }).join('')+edition.ending(b,n)+chapterSummary(b,n)+(edition.afterSummary?.(n)||'');
    edition.afterRender?.();
    const turn=(to,dir)=>'<a class="'+dir+'" href="#'+prefix+to+'">'+icon('next')+'<span>'+(dir==='prev'?'上一篇':'下一篇')+'　'+books[to-1].title+'</span></a>';
    $('turn').innerHTML=(n>1?turn(n-1,'prev'):'')+
      (n<books.length?turn(n+1,'next'):'<a href="#'+prefix+'1" class="next">'+icon('next')+'回到卷首</a>');
    anchors=all('.passage,.journey,.ending,.chapter-summary > summary,.chapter-summary li,.connections'+(edition.anchors?','+edition.anchors:''));
    sections=all('.section,.ending,.chapter-summary'+(edition.moreSections?','+edition.moreSections:''));
    if(!narrow.matches)$('contents').scrollTop=0;
  }
  function update() {
    pending=false;
    const y=headingOffset()+35;
    let current=sections[0];
    for(const s of sections)if(s.offsetHeight&&s.getBoundingClientRect().top<=y)current=s;
    if(selected!==current.id){
      selected=current.id;
      for (const a of all('.subs a, .book-link')) {
        if(a.hash==='#'+selected) {
          a.setAttribute('aria-current','location');
          const r=a.getBoundingClientRect(), box=$('contents').getBoundingClientRect();
          if(!narrow.matches && (r.bottom>box.bottom-10||r.top<box.top))$('contents').scrollTop+=r.top-box.top-90;
        } else a.removeAttribute('aria-current');
      }
    }
    $('backTop').hidden=scrollY<500;
    const max=document.documentElement.scrollHeight-innerHeight;
    $('progress').style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,max)))+')';
  }
  function schedule(){ if(!pending){pending=true;requestAnimationFrame(update);} }
  function drawer(open){
    document.body.classList.toggle('drawer',open);
    $('shade').hidden=!open;
    $('menu').setAttribute('aria-expanded',String(open));
    $('contents').inert=narrow.matches&&!open;
    $('reading').inert=$('topbar').inert=open;
    if(open){
      $('closeMenu').focus();
      const a=document.querySelector('#chapters [aria-current="location"]');
      if(a)$('contents').scrollTop=Math.max(0,a.offsetTop-150);
    }
  }
  // Respond only to reading gestures. Anchor jumps and reflow must keep the toolbar available.
  const phone = matchMedia('(max-width: 690px)');
  const controls = $('controls');
  let gestureUntil = 0, lastY = 0;
  function revealControls() {
    controls.classList.remove('tucked');
    gestureUntil = 0;
  }
  function startGesture() {
    if(!phone.matches || panel.open || document.body.classList.contains('drawer'))return;
    gestureUntil = performance.now() + 450;
  }
  function trackControls() {
    if(!phone.matches)return;
    if(scrollY <= $('cover').offsetHeight || !$('sizes').hidden) {
      controls.classList.remove('tucked');
      lastY = scrollY;
    } else if(performance.now() > gestureUntil) {
      lastY = scrollY;
    } else if(Math.abs(scrollY-lastY) >= 18) {
      controls.classList.toggle('tucked', scrollY > lastY);
      lastY = scrollY;
    }
  }
  addEventListener('wheel',startGesture,{passive:true});
  addEventListener('touchmove',startGesture,{passive:true});
  controls.addEventListener('focusin',revealControls);
  phone.addEventListener('change',revealControls);
  function go() {
    revealControls();
    const hash=location.hash;
    const route=edition.chapterNumber(journeys.route(hash)||hash), n=route||1;
    drawer(false);
    if(chapter!==n-1)render(n);
    if(isNote(hash)&&!notes){notes=true;settings();}
    const id=hash.slice(1);
    const target=route&&$(passageAliases.get(id)||id);
    if(target){
      const fold=target.closest('details');
      if(fold)fold.open=true;
    }
    if(target)target.scrollIntoView({block:'start'});
    else if(hash!=='#reading')window.scrollTo(0,0);
    schedule();
  }
  window.addEventListener('hashchange',go);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(e.defaultPrevented)return;
    if(a&&a.hash===location.hash){e.preventDefault();go();}
    if(!e.target.closest('.size-wrap')){$('sizes').hidden=true;$('size').setAttribute('aria-expanded','false');}
  });
  all('button[data-mode]').forEach(btn=>btn.onclick=()=>change(()=>mode=btn.dataset.mode));
  $('gloss').onclick=()=>change(()=>gloss=!gloss);
  $('notes').onclick=()=>change(()=>{
    notes=!notes;
    if(!notes&&isNote(location.hash)){
      const parent=$(selected)?.closest('.section');
      history.replaceState(null,'','#'+(parent?.id||prefix+(chapter+1)));
    }
  });
  $('theme').onclick=()=>change(()=>dark=!dark);
  $('menu').onclick=()=>drawer(true);
  $('closeMenu').onclick=$('shade').onclick=()=>{drawer(false);$('menu').focus();};
  narrow.addEventListener('change',()=>drawer(false));
  $('size').onclick=()=>{
    $('sizes').hidden=!$('sizes').hidden;
    $('size').setAttribute('aria-expanded',String(!$('sizes').hidden));
  };
  $('bigger').onclick=()=>change(()=>size=Math.min(26,size+2));
  $('smaller').onclick=()=>change(()=>size=Math.max(16,size-2));
  $('backTop').onclick=()=>{history.replaceState(null,'','#'+prefix+(chapter+1));window.scrollTo(0,0);};
  function open(title,html){
    drawer(false);
    $('dialogTitle').textContent=title;
    $('panelBody').innerHTML=html;
    if(!panel.open)panel.showModal();
    $('panelBody').scrollTop=0;
  }
  $('close').onclick=()=>panel.close();
  panel.onclick=e=>{if(e.target===panel)panel.close();};
  function find(){
    open(edition.searchTitle,'<input id="query" type="search" aria-label="搜索原文、译文与注记" placeholder="'+escape(edition.placeholder)+'" autocomplete="off"><div id="hits" aria-live="polite"></div>');
    const q=$('query');
    q.focus();
    q.oninput=()=>{
      const value=q.value.trim();
      if(!value){$('hits').replaceChildren();return;}
      const links=[];
      const addHit=(str,id,label,need='')=>{
        const j=str.indexOf(value);
        if(j<0)return;
        const from=Math.max(0,j-14),to=j+value.length;
        links.push('<a href="#'+id+'" data-show="'+need+'"><small>'+escape(label)+'</small>'+
          (from?'…':'')+escape(str.slice(from,j))+'<mark>'+escape(value)+'</mark>'+escape(str.slice(to,to+28))+(to+28<str.length?'…':'')+'</a>');
      };
      books.forEach((b,i)=>{
        let r=0;
        const hit=(str,id,label,need)=>addHit(str,id,b.title+'　·　'+label,need);
        b.sections.forEach((s,k)=>{
          const anchor=sectionId(i+1,k+1);
          const label=edition.sectionRange?.(i+1,k+1,k+1)??(edition.numbered?number(i+1,k+1):'第'+num(k)+'节');
          hit((edition.numbered||edition.sectionRange?label+'　':'')+s.title,anchor,label);
          s.rows.forEach(row=>{
            const line=sourceLines[i][r++];
            row.forEach((v,col)=>hit(v,'e'+(i+1)+'-'+line,['原文','译文','注释'][col]+'　'+(edition.numbered||edition.sectionRange?label:pad(line)),['original','translation','gloss'][col]));
          });
          edition.searchSection?.(hit,s,i+1,k+1);
          journeys.search(hit,anchor);
        });
        hit([b.end.title,...b.end.body].join(' '),'end'+(i+1),edition.endLabel,'notes');
        hit(b.summary.overview,'summary'+(i+1),'篇末概要','notes');
        b.summary.steps.forEach((step,j)=>hit(step.title+'　'+step.text,'flow'+(i+1)+'_'+(j+1),'全篇思想脉络','notes'));
        hit(b.summary.connections.join(' '),'links'+(i+1),'篇章之间','notes');
        edition.searchBook?.(hit,b,i);
      });
      edition.searchEnd?.(addHit);
      $('hits').innerHTML='<div class="fine">'+(links.length?'找到 '+links.length+' 处':'没有匹配的内容')+'</div>'+links.join('');
    };
    $('hits').onclick=e=>{
      const hit=e.target.closest('a');
      if(!hit)return;
      e.preventDefault();
      panel.close();
      const need=hit.dataset.show;
      if(need==='gloss')gloss=true;
      if(need==='notes')notes=true;
      if((need==='original'||need==='translation')&&mode!=='paired')mode=need;
      settings();
      if(hit.hash===location.hash)go();else location.hash=hit.hash;
    };
  }
  $('find').onclick=find;
  window.addEventListener('keydown',e=>{
    if(panel.open)return;
    if(e.key==='Escape'){
      if(document.body.classList.contains('drawer'))$('closeMenu').click();
      if(!$('sizes').hidden)$('size').click();
    }
    if(e.key==='/'&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();find();}
  });
  addEventListener('scroll',()=>{trackControls();schedule();},{passive:true});
  $('text').addEventListener('toggle',schedule,true);
  addEventListener('resize',schedule);
  settings();
  go();
  document.fonts.ready.then(schedule);
})();
