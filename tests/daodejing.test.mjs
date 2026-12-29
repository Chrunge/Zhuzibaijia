import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {Script} from 'node:vm';

const read=file=>readFileSync(file,'utf8');
const data=name=>JSON.parse(read('data/'+name+'.json'));
function load(file,name){
  const window={};
  new Script(read('site/'+file+'.js')).runInNewContext({window});
  return JSON.parse(JSON.stringify(window[name]));
}
const {books,reading}=load('daodejing/book','DAODEJING');
const {items,sources}=load('journeys','JOURNEYS');
const chapters=books.flatMap(b=>b.sections);
const dialogue=data('dialogues');

test('王弼本八十一章，逐段对读，正文与底本字序相同',()=>{
  assert.deepEqual(books.map(b=>b.sections.length),[37,44]);
  assert.deepEqual(chapters,data('daodejing'));
  const clean=chapters.map(({id,title,rows},i)=>{
    assert.equal(id,i+1);
    assert(title && rows.length && rows.some(row=>row[2]),title);
    for(const row of rows){
      assert.equal(row.length,3);
      assert(row.every(s=>typeof s==='string'&&s===s.trim()));
      assert(row[0] && row[1] && row[0]!==row[1],title);
    }
    return rows.map(r=>r[0]).join('').replace(/[^\p{L}\p{N}]/gu,'');
  });
  // Wikisource oldid 14096719, text only, 𦈎 written as 繟, one chapter per line.
  assert.equal(createHash('sha256').update(clean.join('\n')).digest('hex'),
    '23bdbaf1edfc80c061e0c611d96e4e70ac25973dc5529b6c4a49e829349546b5');
  assert.equal(chapters.flatMap(s=>s.rows).length,201);
  assert.match(clean[12],/宠辱若惊/);
  assert.match(clean[41],/强梁者不得其死/);
  assert.match(clean[80],/圣人之道为而不争$/);
});

test('两篇读记、提纲与对话出处可回读',()=>{
  assert.deepEqual(books.map(({sections,...b})=>b),data('daodejing-readings'));
  for(const b of books){
    const {steps,refs,connections}=b.summary;
    assert.equal(steps[0].from,1);
    for(const [i,step] of steps.entries()){
      assert(b.sections[step.from-1] && (!i||step.from>steps[i-1].from));
    }
    for(const key of refs)assert.deepEqual(reading.sources[key],dialogue[key]);
    for(const [,title] of connections.join('').matchAll(/《([^》]+)》/g)){
      assert(books.some(b=>b.title===title)||reading.links[title],title);
    }
  }
});

test('公开对话逐段区分发言，跨书各有唯一落点，保留未采纳的改稿',()=>{
  const ids=new Set(), targets=new Set(chapters.map(c=>'d'+c.id)), used=new Set();
  for(const [book,key] of [[load('book','ZHUANGZI'),'z'],[load('lunyu/book','LUNYU'),'s']]){
    for(const [i,b] of book.books.entries())for(const [j] of b.sections.entries())
      targets.add(key+(i+1)+(key==='z'?'_':'-')+(j+1));
  }
  assert.deepEqual(items,data('journeys'));
  for(const item of items){
    assert(!ids.has(item.id)&&/^[a-z-]+$/.test(item.id));
    ids.add(item.id);
    assert.equal(new Set(item.targets.map(t=>t[0])).size,item.targets.length);
    assert(item.targets.length && item.steps.length>=2 && item.note && item.title);
    for(const id of item.targets)assert(targets.has(id),id);
    used.add(item.ref);
    for(const step of item.steps){
      assert(step.label&&step.quote);
      assert(!/Google Drive ID|附图片附件|<script/i.test(step.quote));
      assert(/^[KL]\d+$/.test(step.round)||step.reply&&step.round==='F9');
      used.add(step.round);
    }
  }
  assert.deepEqual(Object.keys(sources).sort(),[...used].sort());
  for(const [key,src] of Object.entries(sources)){
    assert.deepEqual(src,dialogue[key]);
    const url=new URL(src.url);
    assert.equal(url.origin,'https://chrunge.github.io');
    assert(url.hash.length>1);
    if(/^[KL]/.test(key))assert(url.hash.startsWith('#'+key.toLowerCase()));
  }
  const parts=id=>items.find(t=>t.id===id).steps;
  assert(parts('finite').some(s=>!s.reply&&s.quote.includes('幸也')));
  assert(parts('finite').some(s=>!s.reply&&s.quote.includes('未知中游玩')));
  assert(parts('draft').some(s=>s.reply&&s.quote.includes('处事虚柔')));
  assert(parts('draft').some(s=>!s.reply&&s.quote.includes('事守柔学')));
  assert(parts('water').at(-1).quote.endsWith('？'));
});

test('三书的离线入口可找到共享索引、脚本和图标',()=>{
  for(const page of ['site/index.html','site/lunyu/index.html','site/daodejing/index.html']){
    const html=read(page);
    for(const [,url] of html.matchAll(/<(?:script|img|link) [^>]*?(?:href|src)="([^"]+)"/g)){
      const asset=resolve(dirname(page),url);
      assert(existsSync(asset),asset);
      if(url.endsWith('.js'))new Script(read(asset));
    }
    for(const id of ['journeys','library','notes'])assert(html.includes('id="'+id+'"'));
    assert(html.indexOf('journeys.js')>0 && html.indexOf('journey-reader.js')>html.indexOf('journeys.js'));
  }
});
