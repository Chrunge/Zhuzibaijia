'use strict';
window.createEdition = ({$,escape,icon,num,open,passage,labels}) => {
  const {books,dialogue,indexes}=window.LUNYU;
  const context=books[14].sections[0].lesson;
  const prefix='chen-cai';
  const groups=dialogue.groups.map((g,i)=>({
    ...g, anchor:prefix+'-'+g.id,
    // The last introductory paragraph is already the reading for 15.1.
    rows:i?g.rows:[...g.rows,[context.original,context.translation,context.gloss]]
  }));
  const source=(title,url)=>'<a class="citation" target="_blank" rel="noopener noreferrer" href="'+
    escape(url)+'">'+escape(title)+icon('next')+'</a>';
  const prompt=(text,kind)=>'<div class="prompt"><strong>'+escape(kind)+'</strong><p>'+escape(text)+'</p></div>';
  const related='<a class="related" href="#chen-cai">陈蔡问对'+icon('next')+'</a>';
  function chenCai(){
    return '<aside class="lesson with-note" id="r15-1"><div id="chen-cai">'+
      '<div class="lesson-head"><span>延伸阅读</span>'+source(dialogue.source,dialogue.url)+'</div>'+
      '<h3>'+escape(dialogue.title)+'</h3><div class="voices">'+groups.map(g=>
        '<a href="#'+g.anchor+'">'+escape(g.title)+'</a>').join('')+'</div>'+
      groups.map((g,i)=>'<section class="exchange" id="'+g.anchor+'"><h4>'+escape(g.title)+
        (g.sub?'<span>'+escape(g.sub)+'</span>':'')+'</h4>'+labels+
        g.rows.map((row,j)=>passage(row,g.anchor+'-'+(j+1))).join('')+
        (i===0?prompt(context.question,context.kind):'')+'</section>').join('')+
      prompt(dialogue.reflection,'合读')+
      '<div class="fine">据《孔子家语》卷五《在厄第二十》节录，略去夹注。“陈蔡问对”为本页所加小标题。</div>'+
      '<div class="voices"><a href="#s15-1">卫灵公 15.1　君子固穷</a><a href="#s11-2">先进 11.2　从我于陈蔡者</a></div></div></aside>';
  }
  function extra({lesson:l},n,j){
    if(n===15&&j===1)return chenCai();
    const id='r'+n+'-'+j;
    return '<aside class="lesson with-note" id="'+id+'"><div class="lesson-head"><span>延伸阅读</span>'+
      source(l.title,l.url)+'</div>'+passage([l.original,l.translation,l.gloss],id+'-text')+prompt(l.question,l.kind)+
      (n===11&&j===2?related:'')+'</aside>';
  }
  const catalog={
    directory:{title:'全书目录',html:'<div class="ly-books">'+books.map((b,i)=>
      '<a href="#c'+(i+1)+'"><span>'+num(i)+'</span>'+escape(b.title)+'<small>'+b.sections.length+' 章</small></a>').join('')+
      '</div>'+related},
    ...indexes
  };
  function showIndex(key){
    const entry=catalog[key];
    const tabs=Object.entries(catalog).map(([id,item])=>'<button data-index="'+id+'"'+
      (key===id?' aria-current="true"':'')+'>'+escape(item.title)+'</button>').join('');
    open(entry.title,'<div class="catalog"><div class="tabs">'+tabs+'</div>'+
      (key==='guide'?'<p>打开“延伸”，每篇末尾可读本篇读记，展开提纲看章段与篇章联系。点章号回到经文，点“回看读书对话”下的链接可查原讨论。</p>':'')+entry.html+
      (key==='about'?'<p>《陈蔡问对》另据'+source(dialogue.source,dialogue.url)+
        '补入三位弟子的问答，附白话与注释。</p><p class="fine">正文字体　<a href="OFL.txt">Noto Serif CJK SC · SIL OFL</a></p>':'')+
      (['guide','books','topics'].includes(key)?related:'')+'</div>');
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-index]');
    if(button){showIndex(button.dataset.index);return;}
    const link=event.target.closest('.catalog a[href^="#"]');
    if(!link)return;
    if(/^#(?:tone|bk)/.test(link.hash)){
      event.preventDefault();
      $(link.hash.slice(1))?.scrollIntoView({block:'start'});
      return;
    }
    $('panel').close();
  });
  function searchSection(hit,{lesson:l},n,j){
    const label='延伸阅读　'+n+'.'+j;
    if(n===15&&j===1)return;
    const id='r'+n+'-'+j;
    hit(l.title+'　'+l.question,id,label,'notes');
    if(l.gloss)hit(l.gloss,id,label+' 注释','gloss');
    hit(l.original,id,label+' 原文','original');
    hit(l.translation,id,label+' 白话','translation');
  }
  function searchEnd(hit){
    hit(dialogue.title+'　'+dialogue.source+' '+dialogue.reflection,'chen-cai','卫灵公 15.1　陈蔡问对','notes');
    hit(context.question,'r15-1','卫灵公 15.1　延伸阅读','notes');
    for(const g of groups){
      const title='陈蔡问对　'+g.title;
      hit(g.title+'　'+(g.sub||''),g.anchor,title,'notes');
      g.rows.forEach((row,i)=>row.forEach((s,k)=>hit(s,g.anchor+'-'+(i+1),
        title+' · '+['原文','白话','注释'][k],['original','translation','gloss'][k])));
    }
  }
  return {
    books, name:'论语', label:'论语第', store:'lunyu.v1', prefix:'c', numbered:true,
    sectionId:(n,j)=>'s'+n+'-'+j,
    extra, anchors:'.lesson-head,.exchange h4,.prompt',
    reading:window.LUNYU.reading, endLabel:'篇末读记',
    navEnd:n=>'<a class="with-note" href="#end'+n+'">篇末读记</a>'+
      '<a class="with-note" href="#summary'+n+'">篇章提纲</a>',
    ending({end},n){
      return '<section class="ending with-note" id="end'+n+'"><div class="kicker">篇末读记</div>'+
        '<h2>'+escape(end.title)+'</h2>'+end.body.map(p=>'<p>'+escape(p)+'</p>').join('')+'</section>';
    },
    noteHash:/^#(?:r\d|chen-cai|end|summary|flow|links)/,
    chapterNumber(hash){
      if(/^#chen-cai(?:-(?:kun|zilu|zigong|yanhui)(?:-[1-3])?)?$/.test(hash))return 15;
      const m=hash.match(/^#(?:c|s|e|r|end|summary|flow|links)([1-9]|1\d|20)(?:[-_]\d+)?$/);
      return m?Number(m[1]):0;
    },
    searchTitle:'搜索论语', placeholder:'如　学而时习之、陈蔡问对、15.1',searchSection,searchEnd
  };
};
