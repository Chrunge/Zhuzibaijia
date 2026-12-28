import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';
const read=f=>readFileSync('site/'+f,'utf8');
const ctx={window:{}};
runInNewContext(read('book.js'),ctx);
const {books,essays,overview}=ctx.window.ZHUANGZI;
test('内篇七篇按通行顺序完整收录',()=>{
  assert.equal(books.map(b=>b.title).join('、'),'逍遥游、齐物论、养生主、人间世、德充符、大宗师、应帝王');
  assert.equal(books.flatMap(b=>b.sections).length,62);
  assert.equal(essays.length,5);
  assert.deepEqual(Array.from(books,b=>b.sections.flatMap(s=>s.rows).length),[38,65,17,63,42,74,29]);
});
test('原文、白话、注释配对，分节和篇末读记与正文分开',()=>{
  const seen=new Set();
  for(const b of books){
    assert(b.end.body.length===3 && b.end.title && b.end.parallel.length===4);
    for(const s of b.sections){
      assert(s.rows.length&&s.title&&s.note);
      assert(!seen.has(s.note));seen.add(s.note);
      for(const row of s.rows){
        assert.equal(row.length,3);
        for(const text of row)assert(text.trim()&&!text.includes('�'));
        assert(!row.includes(s.note));
      }
    }
  }
});
test('七篇总结与整理稿一致，逻辑梳理按节顺序覆盖全篇',()=>{
  const source=JSON.parse(readFileSync('data/summaries.json','utf8'));
  assert.equal(Object.keys(source).length,books.length);
  for(const {title,summary,sections,end} of books){
    assert.deepEqual(JSON.parse(JSON.stringify(summary)),source[title]);
    assert(summary.overview.trim()&&!end.body.includes(summary.overview));
    assert.equal(summary.steps[0].from,1);
    let previous=0;
    for(const step of summary.steps){
      assert(Number.isInteger(step.from)&&step.from>previous&&step.from<=sections.length);
      assert(step.title.trim()&&step.text.trim());
      assert(!sections.some(s=>s.note===step.text||s.rows.some(row=>row.includes(step.text))));
      previous=step.from;
    }
  }
});
test('篇章联系可回读相邻篇，卷末总览与整理稿和段落相符',()=>{
  const source=JSON.parse(readFileSync('data/overview.json','utf8'));
  assert.deepEqual(JSON.parse(JSON.stringify(overview)),source);
  const titles=Array.from(books,b=>b.title);
  assert.deepEqual(Object.keys(overview.chapters),titles);
  books.forEach(({title,summary},i)=>{
    const {theme,text}=overview.chapters[title];
    assert(theme.trim()&&text.trim());
    const refs=Array.from(summary.connections.join('').matchAll(/《([^《》]+)》/g),m=>m[1]);
    assert(refs.every(name=>titles.includes(name)));
    for(const near of [titles[i-1],titles[i+1]].filter(Boolean))assert(refs.includes(near),title+' → '+near);
    if(i===6)assert(titles.slice(0,6).every(name=>refs.includes(name)));
  });
  assert.equal(overview.passages.length,2);
  for(const [i,{id}] of overview.passages.entries()){
    const [,chapter,line]=id.match(/^e([1-7])-(\d+)$/);
    const [original]=books[chapter-1].sections.flatMap(s=>s.rows)[line-1];
    assert(original.includes(['裹饭而往','日凿一窍'][i]));
  }
});
test('离线入口只引用相邻资源，读者脚本可解析',()=>{
  new Script(read('reader.js'));
  for(const [,f] of read('index.html').matchAll(/(?:src|href)="([^"]+)"/g)){
    if(!f.startsWith('#')&&!f.startsWith('https:'))assert(readFileSync('site/'+f).length,f);
  }
  for(const [,f] of read('reader.css').matchAll(/url\(([^)]+)\)/g))assert(readFileSync('site/'+f).length,f);
});
