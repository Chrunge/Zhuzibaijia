import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const window={};
for(const path of ['site/book.js','site/lunyu/book.js']){
  runInNewContext(readFileSync(path,'utf8'),{window});
}
const z=window.ZHUANGZI.books, l=window.LUNYU.books;
const rows=book=>book.sections.flatMap(section=>section.rows);
const entry=(n,j)=>l[n-1].sections[j-1];
const translation=(n,j)=>entry(n,j).rows.map(row=>row[1]).join('');

test('核对两树、荤食、送饭次序及《论语》的纪事和异读',()=>{
  assert.match(z[3].sections[2].note,/葱蒜/);
  assert.match(z[3].summary.steps.at(-1).text,/做船会沉/);
  assert.doesNotMatch(z[3].summary.steps.at(-1).text,/绳墨/);
  assert.match(z[5].sections.at(-1).note,/裹了饭.*才听见/);
  assert.match(translation(14,6),/后稷的后代.*周武王/);
  assert.match(translation(6,3),/九百〔斗〕/);
  assert.match(translation(1,8),/尽心.*守信.*在这两点上/);
  assert(entry(9,1).rows[0][2].includes('子罕言利，与命，与仁'));
  assert(entry(8,9).rows[0][2].includes('民可，使由之'));
});

function compare(book,original,modern){
  // An excerpt can close a quotation earlier than the complete speech.
  const candidates=rows(book).filter(([old])=>old.includes(original.replace(/”$/,'')));
  assert(candidates.length,book.title+' 未找到 '+original);
  assert(candidates.some(([,text])=>text.includes(modern.replace(/”$/,''))),book.title+' 译文不一致 '+modern);
}

test('《庄子》七篇延伸阅读逐条对照《论语》相应篇目',()=>{
  for(const book of z){
    const [title,original,modern]=book.end.parallel;
    const source=l.find(b=>title.startsWith('《论语·'+b.title+'》'));
    assert(source,title);
    compare(source,original,modern);
  }
});

test('《论语》九则内篇引文逐条核对，外篇、杂篇保持独立',()=>{
  let count=0;
  for(const {lesson} of l.flatMap(b=>b.sections)){
    const source=z.find(b=>lesson.title==='《庄子·'+b.title+'》');
    if(!source)continue;
    compare(source,lesson.original,lesson.translation);
    count++;
  }
  assert.equal(count,9);
});

test('《论语》同文重出、章中摘引及《诗》《大学》引文',()=>{
  assert.equal(translation(1,3),translation(17,17));
  assert.equal(translation(8,14),translation(14,27));
  for(const [a,b,c,d] of [[1,8,9,25],[1,11,4,20],[6,25,12,15],[15,12,9,18]]){
    const short=translation(c,d).replace(/^孔子说：“|[。！]”$/g,'');
    assert(translation(a,b).includes(short),short);
  }
  for(const [a,b] of [[12,2],[15,23]])assert(translation(a,b).includes('自己不愿意承受的，就不要强加给别人。'));
  assert(translation(8,3).includes(entry(16,8).lesson.translation));
  assert.equal(translation(13,15).split('很难断定一句话就会有这样的结果。').length,3);
  assert(entry(2,21).lesson.translation.endsWith(entry(4,13).lesson.translation.split('。')[0]+'。'));
});

const data=name=>JSON.parse(readFileSync('data/'+name+'.json','utf8'));
test('二十篇读记、提纲和章号与编辑稿及经文一致',()=>{
  const input=data('lunyu-readings');
  assert.deepEqual(Object.keys(input),Array.from(l,b=>b.title));
  const covered=[];
  for(const [i,{title,sections,end,summary}] of l.entries()){
    assert.deepEqual(JSON.parse(JSON.stringify({end,summary})),input[title],title);
    assert(end.title&&end.body.length>=2&&end.body.every(p=>p.trim()),title);
    assert(summary.overview&&summary.connections.length,title);
    assert.equal(summary.steps[0].from,1);
    for(const [j,step] of summary.steps.entries()){
      const limit=summary.steps[j+1]?.from??sections.length+1;
      assert(Number.isInteger(step.from)&&step.from<limit&&step.title&&step.text,title);
      for(let k=step.from;k<limit;k++)covered.push((i+1)+'.'+k);
    }
  }
  assert.deepEqual(covered,Array.from(l,(b,i)=>Array.from(b.sections,(_,j)=>(i+1)+'.'+(j+1))).flat());
  assert(l[19].end.body.some(p=>p.includes('对己知止，待人如心')));
  assert(z[2].sections[0].note.includes('幸也'));
  assert(!rows(z[2])[0][0].includes('幸也'));
});

test('逐篇核对两书跨篇链接和三份公开对话的出处',()=>{
  const sources=data('dialogues'), used=new Set();
  for(const item of data('journeys')){
    used.add(item.ref);
    for(const step of item.steps)used.add(step.round);
  }
  for(const b of data('daodejing-readings'))for(const key of b.summary.refs)used.add(key);
  for(const [edition,other,base,name] of [
    [window.ZHUANGZI,l,'lunyu/index.html','论语'],[window.LUNYU,z,'../index.html','庄子']
  ]){
    const {reading,books}=edition;
    assert.deepEqual({...reading.links},Object.fromEntries(Array.from(other,(b,i)=>[name+'·'+b.title,base+'#summary'+(i+1)])));
    for(const {title,summary} of books){
      assert(summary.refs.length,title);
      for(const key of summary.refs){
        assert.deepEqual({...reading.sources[key]},sources[key]);
        const url=new URL(sources[key].url);
        assert.equal(url.origin,'https://chrunge.github.io');
        assert.match(url.pathname,/^\/blog\/reading-(?:confucius-dialogues|laozi-dialogues|confucius-laozi-collected)\/$/);
        assert(url.hash.length>1);
        if(/^[KL]/.test(key))assert(url.hash.startsWith('#'+key.toLowerCase()));
        used.add(key);
      }
      for(const [,ref] of summary.connections.join('').matchAll(/《([^《》]+)》/g)){
        // A chapter may name itself in prose. Only other titles need a link.
        if(ref!==title)assert(reading.links[ref]||books.some(b=>b.title===ref),title+' → '+ref);
      }
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(sources).sort());
});

test('逐章核对延伸阅读的出处、短评与保留的问题',()=>{
  const prompts=data('prompts');
  for(const [i,b] of l.entries()){
    for(const [j,{lesson}] of b.sections.entries()){
      const id=(i+1)+'.'+(j+1);
      assert(lesson.question.trim(),id);
      if(prompts[id]){
        assert.deepEqual([lesson.title,lesson.kind,lesson.question],prompts[id],id);
        delete prompts[id];
      }else assert.equal(lesson.kind,'想一想',id);
    }
  }
  assert.deepEqual(prompts,{});
  assert.match(entry(4,21).lesson.question,/在世.*去世以后/);
  assert.doesNotMatch(entry(5,26).lesson.question,/格外看重/);
  assert.match(entry(14,22).lesson.question,/《左传》/);
});

test('按底本段号核对编辑译文、互引全文和每个摘引位置',()=>{
  const edited=data('translations'), shared=data('quotations'), used=new Set();
  for(const [name,books] of Object.entries({zhuangzi:z,lunyu:l})){
    const source=new Map();
    for(const [i,b] of books.entries()){
      let line=0;
      for(const row of rows(b)){
        do { line++; } while(b.mergedLines?.includes(line));
        source.set('e'+(i+1)+'-'+line,row);
      }
    }
    for(const [key,[start,modern]] of Object.entries(edited[name])){
      const row=source.get(key);
      assert(row[0].startsWith(start),name+' '+key);
      assert.equal(row[1],modern,name+' '+key);
      assert(!shared[name][key],key+' 不可重复维护');
    }
    for(const [key,parts] of Object.entries(shared[name])){
      const row=source.get(key);
      for(const col of [0,1])assert.equal(row[col],parts.map(p=>p[col]).join(''),name+' '+key);
      for(const [old,modern,target] of parts){
        if(!target)continue;
        assert(!used.has(target),target);
        used.add(target);
        if(name==='lunyu'){
          assert.match(target,/^end[1-7]$/);
          const excerpt=z[Number(target.slice(3))-1].end.parallel;
          const close=old.split('“').length>old.split('”').length?'”':'';
          assert.deepEqual([excerpt[1],excerpt[2]],[old+close,modern+close],target);
        }else{
          assert.match(target,/^r\d+-\d+$/);
          const lesson=entry(...target.slice(1).split('-').map(Number)).lesson;
          assert.deepEqual([lesson.original,lesson.translation],[old,modern],target);
        }
      }
    }
  }
  assert.equal(used.size,16);
});
