'use strict';
window.createEdition = ({$, escape, icon, num, open, annotation}) => {
  const {books, essays, overview} = window.ZHUANGZI;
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
    return '<details class="chapter-summary with-note" id="summary'+n+'">'+
      '<summary>篇章提纲　<span>概要、思想脉络与篇章联系</span></summary><h3>《'+escape(book.title)+'》概要</h3>'+
      '<p>'+escape(overview)+'</p><h3>全篇思想脉络</h3><ol>'+outline+'</ol>'+
      '<div class="connections" id="links'+n+'"><h3>篇章之间</h3>'+
      book.summary.connections.map(p=>'<p>'+linkedChapters(p,n)+'</p>').join('')+'</div>'+
      '<p class="fine">据我与 dot 的《庄子》共读笔记整理</p></details>';
  }
  function ending(b,n){
    const end=b.end;
    return '<section class="ending with-note" id="end'+n+'"><div class="kicker">篇末随笔</div><h2>'+escape(end.title)+'</h2>'+
      end.body.map(p=>'<p>'+escape(p)+'</p>').join('')+
      '<details id="parallel'+n+'"><summary>延伸阅读　'+escape(end.parallel[0])+'</summary>'+
      '<p class="original">'+escape(end.parallel[1])+'</p><p class="translation">'+escape(end.parallel[2])+'</p>'+
      annotation(end.gloss)+'<p class="comment">'+escape(end.comment)+'</p><p>'+escape(end.related)+'</p></details></section>'+chapterSummary(b,n)+(n===books.length?volumeSummary():'');
  }
  function showEssays(){
    open('卷末合读',essays.map((a,i)=>
    '<details '+(i?'':'open')+'><summary>'+num(i)+'　'+escape(a.title)+'</summary>'+
      a.parts.map(([tag,p])=>'<'+tag+'>'+escape(p)+'</'+tag+'>').join('')+'</details>').join(''));
  }
  $('essays').onclick=showEssays;
  $('sources').onclick=()=>open('参校书目',
    '<p>《庄子》内篇七篇，依通行篇次排为六十二节，底本共三百二十八组。王骀章一处断行合并后，网页共三百二十七组对读。分节和小标题为便于阅读所加。</p>'+
    '<h3>底本与读记</h3><p>《庄子内篇七篇·原文白话对照与注释》<br>《庄子》内篇读书笔记·全文对读<br>《庄子内篇读书笔记全汇编》</p>'+
    '<p>篇末随笔、提纲与卷末总览据我和 dot 共读内篇时的讨论整理。</p>'+
    '<h3>主要参校书目</h3><p>郭象注、成玄英疏《南华真经注疏》<br>郭庆藩《庄子集释》<br>王先谦《庄子集解》<br>陆西星《南华真经副墨》</p>'+
    '<p>字音与释义参看《汉典》《重编国语辞典修订本》。古字、通假字依语境保留，标点及分段以底本为主。跨节引语保留段首引号，读记可展开。</p>'+
    '<p class="fine">正文字体　<a href="OFL.txt">Noto Serif CJK SC · SIL OFL</a></p>');
  return {
    books, name:'庄子内篇', label:'内篇第', store:'zhuangzi.inner.v1', prefix:'ch',
    sectionId:(n,j)=>'z'+n+'_'+j,
    navEnd:n=>'<a class="with-note" href="#end'+n+'">篇末随笔</a>'+
      '<a class="with-note" href="#summary'+n+'">篇章提纲</a>',
    navFooter:'<a class="book-link with-note" href="#overview">'+icon('book')+'卷末总览</a>',
    extra(s,n,j){
      const id='note'+n+'_'+j;
      const body=s.note.split('\n').map(p=>'<p>'+escape(p)+'</p>').join('');
      if(s.speechContinues)return '<details class="reflection with-note" id="'+id+'"><summary>本节读记</summary>'+body+'</details>';
      return '<div class="reflection with-note" id="'+id+'"><h3>'+icon('leaf')+'本节读记</h3>'+body+'</div>';
    },
    ending,
    afterRender(){ if($('readEssays'))$('readEssays').onclick=showEssays; },
    anchors:'.reflection,.ending,.chapter-summary > summary,.chapter-summary li,.connections,#overview h2,#overview li,#overview-end',
    sections:'.section,.ending,.chapter-summary,#overview',
    noteHash:/^#(?:end|parallel|note|summary|flow|links|overview)/,
    chapterNumber(hash){
      const m=hash.match(/^#(?:ch|end|parallel|note|summary|flow|links|z|e)([1-7])(?:[_-]\d+)?$/);
      return /^#overview(?:-[1-7]|-end)?$/.test(hash)?books.length:m?Number(m[1]):0;
    },
    searchTitle:'搜索内篇', placeholder:'如　庖丁、心斋、庄周梦蝶',
    searchSection(hit,s,n,j){hit(s.note,'note'+n+'_'+j,'本节读记','notes');},
    searchBook(hit,b,i){
        hit([b.end.title,...b.end.body].join(' '),'end'+(i+1),'篇末随笔','notes');
        const {parallel,comment,gloss,related}=b.end;
        const id='parallel'+(i+1);
        hit([parallel[0],comment,related].join(' '),id,'延伸阅读','notes');
        hit(parallel[1],id,'延伸阅读 · 原文','original');
        hit(parallel[2],id,'延伸阅读 · 白话','translation');
        if(gloss)hit(gloss,id,'延伸阅读 · 注释','gloss');
        hit(b.summary.overview,'summary'+(i+1),'篇末概要','notes');
        b.summary.steps.forEach((step,j)=>hit(step.title+'　'+step.text,'flow'+(i+1)+'_'+(j+1),'全篇思想脉络','notes'));
        hit(b.summary.connections.join(' '),'links'+(i+1),'篇章之间','notes');
        const entry=overview.chapters[b.title];
        hit(entry.theme+'　'+entry.text,'overview-'+(i+1),'卷末总览','notes');
    },
    searchEnd(addHit){
      addHit(overview.title+'　'+overview.lead,'overview','卷末总览','notes');
      addHit([overview.closing,...overview.paragraphs].join(' '),'overview-end','卷末总览','notes');
    }
  };
};
