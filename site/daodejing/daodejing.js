'use strict';
window.createEdition = ({$,open}) => {
  const {books,reading}=window.DAODEJING;
  const chapter=(n,j)=>books[n-1].sections[j-1].id;
  const range=(n,first,last)=>'第'+chapter(n,first)+(first===last?'':'–'+chapter(n,last))+'章';
  $('sources').onclick=()=>open('底本与读法',
    '<h3>道经三十七章，德经四十四章</h3>'+
    '<p>正文据维基文库<a href="https://zh.wikisource.org/w/index.php?title=道德經_(王弼本)&amp;oldid=14096719&amp;variant=zh-hans" target="_blank" rel="noopener noreferrer">《道德经》（王弼本）</a>简体显示本，取经文，略去注文、跋与音义。部分标点按本页读法重断，章题为便于查找所加。白话逐段新译，歧义与异文择要随文注出。</p>'+
    '<h3>从一个问题读下去</h3>'+
    '<p>打开“读记”，在章后展开“思路回看”。“我的原话”节录自公开对谈中求学者的发言，保留原来的用字。答话里的老子、孔子由 AI 扮演。整理旁记和篇末读记是另写的，和当时的发言分开读。</p>'+
    '<p>目录可在上下篇之间切换。按章号或关键词搜索，例如“第64章”“水往低处流”。点篇章提纲中的章号可回到正文。</p>'+
    '<p class="fine">正文字体　<a href="../OFL.txt">Noto Serif CJK SC · SIL OFL</a></p>');
  return {
    books,reading,name:'道德经',prefix:'vol',store:'daodejing.v1',
    volume:n=>'道德经　'+(n===1?'上篇':'下篇'),
    sectionId:(n,j)=>'d'+chapter(n,j),sectionNumber:chapter,sectionRange:range,
    endLabel:'篇末读记',
    credit:'据三篇公开读书对话整理，章节分组为本页所加。',
    noteHash:/^#(?:end|summary|flow|links)/,
    chapterNumber(hash){
      const d=hash.match(/^#d([1-9]\d?)$/);
      if(d)return Number(d[1])<=37?1:Number(d[1])<=81?2:0;
      const m=hash.match(/^#(?:vol|e|end|summary|flow|links)([12])(?:[-_]\d+)?$/);
      return m?Number(m[1]):0;
    },
    searchTitle:'搜索道德经',placeholder:'如　第64章、上善若水、柔学'
  };
};
