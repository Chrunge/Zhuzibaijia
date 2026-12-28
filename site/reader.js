'use strict';
(() => {
  const {books, essays, overview} = window.ZHUANGZI;
  const $ = id => document.getElementById(id);
  const all = s => [...document.querySelectorAll(s)];
  const escape = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const icon = id => '<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
  const num = i => '一二三四五六七八九十'[i] || '十' + '一二'[i-10];
  const pad = i => String(i).padStart(2, '0');
  const store = 'zhuangzi.inner.v1';
  let pref = {};
  try { pref = JSON.parse(localStorage.getItem(store)) || {}; } catch {}
  let mode = ['original','translation','paired'].includes(pref.mode) ? pref.mode : 'paired';
  let gloss = pref.gloss !== false, notes = pref.notes !== false, dark = !!pref.dark;
  let size = [16,18,20,22,24,26].includes(pref.size) ? pref.size : 20;
  let chapter = -1, anchors = [], sections = [], selected = '', pending = false;
  const narrow = matchMedia('(max-width: 850px)');
  const questions = [
    '假如大鹏和小鸟都不再笑对方，哪一只就算得上逍遥了？再想想风停下来的时候。',
    '下次与人争得面红耳赤，试着替对方说一遍他的理由。他会认得你说的那个自己吗？',
    '读到庖丁停刀，我想到一件做熟了的事。上一次让我停手看清楚再动的细节是什么？',
    '替朋友传一句难听的话，原话里有几分是事实，有几分是气话？经过我的嘴，又多了几分？',
    '把王骀的遭遇先遮住，只看人们在他身边怎样相处。我会怎样向朋友介绍这个人？',
    '子舆带了一包饭去找子桑。若把这一包饭从故事里拿掉，末尾那个“命”字，读起来还一样吗？',
    '替人解难之前，先想想他有没有说过自己缺什么。倘若浑沌能开口，第一天他会怎样回答？'
  ];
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
  const headingOffset = () => $('topbar').offsetHeight + $('controls').offsetHeight + 12;
  function change(fn) {
    const offset = headingOffset();
    const ref = anchors.find(a => a.offsetHeight && a.getBoundingClientRect().bottom > offset);
    const top = ref?.getBoundingClientRect().top;
    const preserve = scrollY > $('cover').offsetHeight - 8;
    fn();
    settings();
    if (ref && ref.offsetHeight && preserve) window.scrollBy(0,ref.getBoundingClientRect().top - top);
    schedule();
  }
  function contents() {
    $('chapters').innerHTML = books.map((b,i) => {
      const n=i+1, chosen=i===chapter;
      return '<div class="chapter'+(chosen?' chosen':'')+'"><a class="major" href="#ch'+n+'"'+
        (chosen?' aria-current="page"':'')+'><span>'+num(i)+'</span>'+b.title+icon('next')+'</a>'+
        (chosen?'<div class="subs">'+b.sections.map((s,j) => '<a href="#z'+n+'_'+(j+1)+'">'+escape(s.title)+'</a>').join('')+
          '<a class="with-note" href="#end'+n+'">篇末回读</a>'+
          '<a class="with-note" href="#summary'+n+'">篇末总结</a></div>':'')+'</div>';
    }).join('')+'<a class="book-link with-note" href="#overview">'+icon('book')+'卷末总览</a>';
  }
  function linkedChapters(text,n) {
    return escape(text).replace(/《([^《》]+)》/g,(label,title)=>{
      const other=books.findIndex(b=>b.title===title)+1;
      return other && other!==n ? '<a href="#summary'+other+'">'+label+'</a>' : label;
    });
  }
  function volumeSummary() {
    const outline=books.map(({title},i)=>{
      const {theme,text}=overview.chapters[title];
      return '<li id="overview-'+(i+1)+'"><h3><a href="#summary'+(i+1)+'">'+
        '<small>'+num(i)+'</small>'+escape(title)+icon('next')+'</a></h3>'+
        '<div><h4>'+escape(theme)+'</h4><p>'+escape(text)+'</p></div></li>';
    }).join('');
    return '<section id="overview" class="with-note">'+
      '<div class="kicker">卷末总览</div><h2>'+escape(overview.title)+'</h2>'+
      '<p>'+linkedChapters(overview.lead)+'</p><ol>'+outline+'</ol>'+
      '<div id="overview-end"><h3>'+escape(overview.closing)+'</h3>'+
      overview.paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')+
      '<div class="references">'+overview.passages.map(({id,label})=>
        '<a href="#'+escape(id)+'">'+escape(label)+icon('next')+'</a>').join('')+'</div></div>'+
      '<button id="readEssays">'+icon('leaf')+'卷末合读　五则随笔'+icon('next')+'</button></section>';
  }
  function chapterSummary(book,n) {
    const {overview,steps}=book.summary;
    const outline=steps.map((step,i)=>{
      const first=step.from, last=steps[i+1] ? steps[i+1].from-1 : book.sections.length;
      const range='第'+num(first-1)+(first===last?'':'至'+num(last-1))+'节';
      return '<li id="flow'+n+'_'+(i+1)+'"><a href="#z'+n+'_'+first+'" title="回到'+
        escape(book.sections[first-1].title)+'">'+range+icon('next')+'</a>'+
        '<div><h4>'+escape(step.title)+'</h4><p>'+escape(step.text)+'</p></div></li>';
    }).join('');
    return '<section class="chapter-summary with-note" id="summary'+n+'">'+
      '<h2 class="kicker">篇末总结</h2><h3>《'+escape(book.title)+'》概要</h3>'+
      '<p>'+escape(overview)+'</p><h3>全篇思想脉络</h3><ol>'+outline+'</ol>'+
      '<div class="connections" id="links'+n+'"><h3>篇章之间</h3>'+
      book.summary.connections.map(p=>'<p>'+linkedChapters(p,n)+'</p>').join('')+'</div>'+
      '<p class="fine">据我与 dot 的《庄子》共读笔记整理</p></section>';
  }
  function render(n) {
    chapter = n-1;
    const b = books[chapter], end=b.end;
    selected='';
    contents();
    document.title = b.title+' · 庄子内篇｜云海小鲸';
    $('volume').textContent = '内篇第'+num(chapter);
    $('title').textContent = b.title;
    $('subtitle').textContent = b.sub;
    let line = 0;
    $('text').innerHTML = b.sections.map((s,i) => {
      const rows = s.rows.map(([old,modern,comment])=>{
        line++;
        return '<div class="passage" id="e'+n+'-'+line+'"><div class="pair">'+
          '<p class="original">'+escape(old)+'</p><p class="translation">'+escape(modern)+'</p></div>'+
          '<div class="annotation"><span>注</span><p>'+escape(comment)+'</p></div></div>';
      }).join('');
      return '<section class="section" id="z'+n+'_'+(i+1)+'"><h2><small>'+num(i)+'</small>'+escape(s.title)+'</h2>'+
        '<div class="labels"><span>原文</span><span>白话译文</span></div>'+rows+
        '<div class="reflection with-note" id="note'+n+'_'+(i+1)+'"><h3>'+icon('leaf')+'本节读记</h3><p>'+escape(s.note)+'</p></div></section>';
    }).join('')+
      '<section class="ending with-note" id="end'+n+'"><div class="kicker">篇末回读</div><h2>'+escape(end.title)+'</h2>'+
      end.body.map(p=>'<p>'+escape(p)+'</p>').join('')+
      '<blockquote><strong>掩卷一问</strong>'+escape(questions[chapter])+'</blockquote>'+
      '<details><summary>延伸阅读　'+escape(end.parallel[0])+'</summary>'+
      '<p class="original">'+escape(end.parallel[1])+'</p><p class="translation">'+escape(end.parallel[2])+'</p>'+
      '<p>'+escape(end.parallel[3])+'</p><p>'+escape(end.related)+'</p></details></section>'+chapterSummary(b,n)+(n===books.length?volumeSummary():'');
    if($('readEssays'))$('readEssays').onclick=showEssays;
    const turn=(to,dir)=>'<a class="'+dir+'" href="#ch'+to+'">'+icon('next')+'<span>'+(dir==='prev'?'上一篇':'下一篇')+'　'+books[to-1].title+'</span></a>';
    $('turn').innerHTML=(n>1?turn(n-1,'prev'):'')+
      (n<7?turn(n+1,'next'):'<a href="#ch1" class="next">'+icon('next')+'回到卷首</a>');
    anchors=all('.passage,.reflection,.ending,.chapter-summary > h2,.chapter-summary li,.connections,#overview h2,#overview li,#overview-end');
    sections=all('.section,.ending,.chapter-summary,#overview');
    if(!narrow.matches) $('contents').scrollTop=0;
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
  const noteHash=/^#(?:end|note|summary|flow|links|overview)/;
  function go() {
    const m=location.hash.match(/^#(?:ch|end|note|summary|flow|links|z|e)([1-7])(?:[_-]\d+)?$/);
    const atEnd=/^#overview(?:-[1-7]|-end)?$/.test(location.hash);
    const n=atEnd?books.length:m?Number(m[1]):1;
    drawer(false);
    if(chapter!==n-1)render(n);
    if(noteHash.test(location.hash)&&!notes){notes=true;settings();}
    const target=(m||atEnd)&&$(location.hash.slice(1));
    if(target) target.scrollIntoView({block:'start'});
    else if(location.hash!=='#reading')window.scrollTo(0,0);
    schedule();
  }
  window.addEventListener('hashchange',go);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(a&&a.hash===location.hash){e.preventDefault();go();}
    if(!e.target.closest('.size-wrap')){$('sizes').hidden=true;$('size').setAttribute('aria-expanded','false');}
  });
  all('button[data-mode]').forEach(btn=>btn.onclick=()=>change(()=>mode=btn.dataset.mode));
  $('gloss').onclick=()=>change(()=>gloss=!gloss);
  $('notes').onclick=()=>change(()=>{
    notes=!notes;
    if(!notes&&noteHash.test(location.hash))history.replaceState(null,'','#'+(selected.startsWith('z')?selected:'ch'+(chapter+1)));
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
  $('backTop').onclick=()=>{history.replaceState(null,'','#ch'+(chapter+1));window.scrollTo(0,0);};
  const panel=$('panel');
  function open(title,html){
    drawer(false);
    $('dialogTitle').textContent=title;
    $('panelBody').innerHTML=html;
    panel.showModal();
    $('panelBody').scrollTop=0;
  }
  $('close').onclick=()=>panel.close();
  panel.onclick=e=>{if(e.target===panel)panel.close();};
  function showEssays(){
    open('卷末合读',essays.map((a,i)=>
    '<details '+(i?'':'open')+'><summary>'+num(i)+'　'+escape(a.title)+'</summary>'+
      a.parts.map(([tag,p])=>'<'+tag+'>'+escape(p)+'</'+tag+'>').join('')+'</details>').join(''));
  }
  $('essays').onclick=showEssays;
  $('sources').onclick=()=>open('参校书目',
    '<p>《庄子》内篇七篇，依通行篇次排为六十二节，共三百二十八组原文、白话与随文注释。分节和小标题为便于阅读所加。</p>'+
    '<h3>底本与读记</h3><p>《庄子内篇七篇·原文白话对照与注释》<br>《庄子》内篇读书笔记·全文对读<br>《庄子内篇读书笔记全汇编》</p>'+
    '<p>篇末总结与卷末总览根据我和 dot 共读内篇时的讨论整理。</p>'+
    '<h3>主要参校书目</h3><p>郭象注、成玄英疏《南华真经注疏》<br>郭庆藩《庄子集释》<br>王先谦《庄子集解》<br>陆西星《南华真经副墨》</p>'+
    '<p>字音与释义参看《汉典》《重编国语辞典修订本》。古字、通假字依语境保留，标点及分段随底本。</p>'+
    '<p class="fine">正文字体　<a href="OFL.txt">Noto Serif CJK SC · SIL OFL</a></p>');
  function find(){
    open('搜索内篇','<input id="query" type="search" aria-label="搜索原文、译文与注记" placeholder="如　庖丁、心斋、庄周梦蝶" autocomplete="off"><div id="hits" aria-live="polite"></div>');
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
          const anchor='z'+(i+1)+'_'+(k+1);
          hit(s.title,anchor,'第'+num(k)+'节');
          s.rows.forEach(row=>{
            r++;
            row.forEach((v,col)=>hit(v,'e'+(i+1)+'-'+r,['原文','译文','注释'][col]+'　'+pad(r),['original','translation','gloss'][col]));
          });
          if(s.note.includes(value))hit(s.note,'note'+(i+1)+'_'+(k+1),'本节读记','notes');
        });
        hit([b.end.title,...b.end.body,questions[i]].join(' '),'end'+(i+1),'篇末回读','notes');
        hit(b.summary.overview,'summary'+(i+1),'篇末概要','notes');
        b.summary.steps.forEach((step,j)=>hit(step.title+'　'+step.text,'flow'+(i+1)+'_'+(j+1),'全篇思想脉络','notes'));
        hit(b.summary.connections.join(' '),'links'+(i+1),'篇章之间','notes');
        const entry=overview.chapters[b.title];
        hit(entry.theme+'　'+entry.text,'overview-'+(i+1),'卷末总览','notes');
      });
      addHit(overview.title+'　'+overview.lead,'overview','卷末总览','notes');
      addHit([overview.closing,...overview.paragraphs].join(' '),'overview-end','卷末总览','notes');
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
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  settings();
  go();
  document.fonts.ready.then(schedule);
})();
