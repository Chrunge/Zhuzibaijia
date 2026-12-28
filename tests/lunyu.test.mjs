import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';
import {resolve} from 'node:path';

const read=name=>readFileSync('site/lunyu/'+name,'utf8');
const ctx={window:{}};
runInNewContext(read('book.js'),ctx);
const {books,dialogue,indexes}=ctx.window.LUNYU;

test('论语二十篇、501 章、541 组对读及每章选读',()=>{
  assert.equal(books.map(b=>b.title).join(' '),'学而 为政 八佾 里仁 公冶长 雍也 述而 泰伯 子罕 乡党 先进 颜渊 子路 宪问 卫灵公 季氏 阳货 微子 子张 尧曰');
  assert.deepEqual(Array.from(books,b=>b.sections.length),[16,24,26,26,28,28,37,21,31,18,25,24,30,47,41,14,26,11,25,3]);
  const sections=books.flatMap(b=>b.sections);
  assert.equal(sections.length,501);
  assert.equal(sections.flatMap(s=>s.rows).length,541);
  for(const {rows,lesson,title} of sections){
    assert(title&&rows.length&&lesson.url.startsWith('https://'));
    assert(Object.values(lesson).every(s=>s.trim()));
    for(const row of rows)assert(row.length===3&&row.every(s=>s.trim()&&!s.includes('�')));
  }
});
test('选读字词注与提问分开，双注完整，叙述中的人名注音保留',()=>{
  const lessons=books.flatMap(b=>b.sections.map(s=>s.lesson));
  const annotated=lessons.filter(l=>l.gloss);
  assert.equal(annotated.length,104);
  assert.equal(annotated.filter(l=>l.gloss.split('。').length===3).length,12);
  assert(annotated.every(l=>l.gloss.endsWith('。')&&!l.question.includes(l.gloss)));
  const get=(n,j)=>books[n-1].sections[j-1].lesson;
  assert.equal(get(4,9).gloss,'折阅，亏本。');
  assert.equal(get(9,13).gloss,'缜（zhěn），细密。栗，坚实。');
  assert.equal(get(9,16).gloss,'呶（náo），喧嚷。僛僛（qī qī），醉舞摇晃的样子。');
  assert(get(15,1).question.startsWith('《家语》'));
  assert.equal(get(15,1).gloss,'藜（lí），一种可食的野菜。');
  assert(get(17,5).question.includes('公山不狃（niǔ）'));
  assert(!get(17,5).gloss);
});
test('六类附录和所有索引指向对应的原文或扩展',()=>{
  assert.deepEqual(Object.keys(indexes),['guide','books','people','topics','sounds','about']);
  const targets=new Set();
  books.forEach((b,i)=>{
    let line=0;
    b.sections.forEach((s,j)=>{
      for(const k of ['r','s'])targets.add(k+(i+1)+'-'+(j+1));
      s.rows.forEach(()=>targets.add('e'+(i+1)+'-'+(++line)));
    });
  });
  for(const {html} of Object.values(indexes)){
    assert(!/<script|javascript:| on\w+=/i.test(html));
    const local=new Set(Array.from(html.matchAll(/ id="([^"]+)"/g),m=>m[1]));
    for(const [,id] of html.matchAll(/ href="#([^"]+)"/g))assert(targets.has(id)||local.has(id),id);
  }
  assert.equal((indexes.sounds.html.match(/class="iterm"/g)||[]).length,610);
  assert.equal((indexes.books.html.match(/href="#r/g)||[]).length,501);
  assert.equal((indexes.people.html.match(/class="people-row"/g)||[]).length,20);
});
test('陈蔡问对依《在厄》顺序接续卫灵公 15.1，三答完整且不重复选文',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(dialogue)),JSON.parse(readFileSync('data/chen-cai.json','utf8')));
  const original=books[14].sections[0].lesson.original;
  assert(original.startsWith('孔子不得行，绝粮七日'));
  assert.equal(dialogue.groups.map(g=>g.title).join('、'),'困于陈蔡、子路、子贡、颜回');
  const all=dialogue.groups.flatMap(g=>g.rows).map(r=>r[0]).join('');
  assert(!all.includes(original));
  assert(all.startsWith('楚昭王聘孔子')&&all.endsWith('吾为尔宰。”'));
  for(const quote of ['匪兕匪虎','夫遇、不遇者，时也','夫子盍少贬焉','不容，然后见君子'])assert(all.includes(quote));
  for(const g of dialogue.groups)for(const [old,modern] of g.rows)assert(old.trim()&&modern.trim());
});
test('两书脚本语法与离线资源',()=>{
  for(const file of ['lunyu.js','../reader.js','../zhuangzi.js'])new Script(read(file));
  for(const [,f] of read('index.html').matchAll(/(?:src|href)="([^"]+)"/g)){
    if(!f.startsWith('#')&&!f.startsWith('https:'))assert(readFileSync(resolve('site/lunyu',f)).length,f);
  }
  for(const [,f] of read('lunyu.css').matchAll(/url\(([^)]+)\)/g))assert(readFileSync('site/lunyu/'+f).length,f);
});
