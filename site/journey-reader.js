'use strict';
// Each discussion is stored once. The three books attach it to different passages.
window.createJourneys = ({$,escape,icon,open,edition}) => {
  const {items,sources}=window.JOURNEYS;
  const {books,sectionId}=edition;
  const editions={
    z:['庄子','index.html'],
    s:['论语','lunyu/index.html'],
    d:['道德经','daodejing/index.html']
  };
  const here=sectionId(1,1)[0];
  const page=key=>(here==='z'?'':'../')+editions[key][1];
  const anchor=item=>'trace-'+item.id;
  const bySection=new Map(), byHash=new Map(), index=[];
  for(const item of items){
    const id=item.targets.find(t=>t[0]===here);
    if(!id)continue;
    if(!bySection.has(id))bySection.set(id,[]);
    bySection.get(id).push(item);
    byHash.set('#'+anchor(item),'#'+id);
  }
  for(const [i,b] of books.entries()){
    for(const [j,s] of b.sections.entries()){
      const id=sectionId(i+1,j+1);
      for(const item of bySection.get(id)||[]){
        const part=here==='d'?'第'+s.id+'章':here==='s'?(i+1)+'.'+(j+1):'第'+(j+1)+'节';
        index.push('<a href="#'+anchor(item)+'"><small>'+escape(b.title)+' · '+part+
          '</small>'+escape(item.title)+icon('next')+'</a>');
      }
    }
  }
  const button=$('journeys');
  button.innerHTML=icon('leaf')+'思路回看 <span>'+index.length+'</span>';
  button.onclick=()=>open('思路回看',
    '<p class="fine">摘自三篇公开对话。老子、孔子由 AI 扮演。“整理旁记”是回读时另写的文字。按本书篇次找问题，展开可读当时的想法、改稿和追问。K、L 是两组对话各自的轮次，跨组并读不代表先后。点编号回到博客看上下文。</p>'+
    '<div class="trace-list">'+index.join('')+'</div>');
  $('panelBody').addEventListener('click',e=>{
    if(e.target.closest('.trace-list a'))$('panel').close();
  });
  $('library').innerHTML=Object.entries(editions).map(([key,[name]])=>
    key===here?'<span aria-current="page">'+name+'</span>':'<a href="'+page(key)+'">'+name+'</a>').join('');
  function citation(key,label){
    const src=sources[key];
    return '<a href="'+escape(src.url)+'" title="'+escape(src.label)+'" target="_blank" rel="noopener noreferrer">'+
      escape(label||src.label)+icon('next')+'</a>';
  }
  function render(item){
    const quotes=item.steps.map(({round,label,quote,reply})=>
      '<li'+(reply?' class="reply"':'')+'><div><span>'+(reply?'AI 答语':'我的原话')+'</span>'+
      escape(label)+citation(round,round==='F9'?'夫子之道 · 卷九':round)+'</div>'+
      '<blockquote>'+escape(quote)+'</blockquote></li>').join('');
    const back='<a href="'+byHash.get('#'+anchor(item))+'">回到本节正文'+icon('next')+'</a>';
    const related=item.targets.filter(t=>t[0]!==here).map(t=>
      '<a href="'+page(t[0])+'#'+anchor(item)+'">到《'+editions[t[0]][0]+'》对读'+icon('next')+'</a>').join('');
    return '<details class="journey with-note" id="'+anchor(item)+'"><summary><span>思路回看</span>'+
      escape(item.title)+'</summary><ol>'+quotes+'</ol><div class="aside-note"><h4>整理旁记</h4><p>'+
      escape(item.note)+'</p></div><div class="trace-links">'+back+citation(item.ref)+related+'</div></details>';
  }
  return {
    route:hash=>byHash.get(hash),
    html:id=>(bySection.get(id)||[]).map(render).join(''),
    search(hit,id){
      for(const item of bySection.get(id)||[]){
        const words=item.steps.map(s=>s.round+' '+s.label+' '+s.quote);
        hit([item.title,...words,item.note].join(' '),anchor(item),'思路回看 · '+item.title,'notes');
      }
    }
  };
};
