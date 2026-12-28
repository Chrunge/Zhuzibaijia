"""Rebuild the reading data from the two supplied editions. Requires lxml and pypdf."""
from pathlib import Path
import base64
import json
import re
import sys
from lxml import html as H
from pypdf import PdfReader
from corrections import correct_zhuangzi

html,pdf=map(Path,sys.argv[1:])
root=Path(__file__).resolve().parents[1]
out=root/'site'
out.mkdir(exist_ok=True)
endings=json.loads((root/'data/endings.json').read_text('utf8'))
notes=json.loads((root/'data/notes.json').read_text('utf8'))
summaries=json.loads((root/'data/summaries.json').read_text('utf8'))
s=html.read_text('utf8')
doc=H.fromstring(s)
def txt(e):return e.text_content().strip()
def cls(e,n):return e.xpath('.//*[contains(concat(" ",normalize-space(@class)," ")," '+n+' ")]')
d=PdfReader(pdf)
P=cls(doc,'passage')
def norm(s):return re.sub(r'\s+','',s)
actual=[[txt(cls(p,k)[0].xpath('p')[0])for k in ['original','literal','gloss']]for p in P]
groups=[]; pageNos=[]
for no,page in enumerate(d.pages[1:102],2):
 lines=page.extract_text().splitlines()[1:-1]
 for l in lines:
  if not l.strip() or re.match(r'^\d\d ',l):continue
  key=re.match(r'^(原文|译文|注释)\s+(.*)',l)
  if key:
   kind=['原文','译文','注释'].index(key[1])
   if not kind:groups.append([]);pageNos.append(no)
   assert len(groups[-1])==kind,(no,key[1])
   groups[-1].append(key[2])
  else:groups[-1][-1]+=l
assert len(groups)==len(actual)==328
for i,(a,b) in enumerate(zip(actual,groups)):
 assert len(a)==len(b)==3 and list(map(norm,a))==list(map(norm,b)),(pageNos[i],i+1)
books=[]
for n,chapter in enumerate(cls(doc,'chap'),1):
 head=cls(chapter,'sectionhead')[0]
 book={'title':txt(head.find('h2')),'sub':txt(cls(head,'subtitle')[0]),'sections':[]}
 for item in chapter.xpath('article[not(@class)]'):
  title=item.find('h3/i').tail.strip()
  rows=[]
  for p in cls(item,'passage'):
   no=len([r for sect in book['sections'] for r in sect['rows']])+len(rows)+1
   assert p.get('id')==f'e{n}-{no}'
   rows.append(actual[P.index(p)])
  book['sections'].append({'title':title,'rows':rows,'note':notes.pop(f"z{n}_{len(book['sections'])+1}")})
 end=cls(chapter,'end')[0]
 book['end']={**endings['chapters'].pop(book['title']),
  'parallel':[txt(end.find('h4')),*(txt(cls(end,k)[0].find('p')) for k in ['original','literal'])],
  'related':txt(cls(end,'introline')[0])}
 book['summary']=summaries.pop(book['title'])
 starts=[step['from'] for step in book['summary']['steps']]
 assert starts[0]==1 and starts==sorted(set(starts)) and starts[-1]<=len(book['sections']),book['title']
 books.append(book)
assert not summaries and not notes and not endings['chapters']
essays=endings['essays']
assert len(essays)==5 and all(tag in ('p','h4') for e in essays for tag,_ in e['parts'])
assert len(books)==7 and sum(len(b['sections']) for b in books)==62
assert sum(len(s['rows']) for b in books for s in b['sections'])==328
overview=json.loads((root/'data/overview.json').read_text('utf8'))
assert list(overview['chapters'])==[b['title'] for b in books]
assert all(b['summary']['connections'] for b in books)
assert all(ref['id'] in {p.get('id') for p in P} for ref in overview['passages'])
correct_zhuangzi(books)
payload={'books':books,'essays':essays,'overview':overview}
(out/'book.js').write_text('window.ZHUANGZI = '+json.dumps(payload,ensure_ascii=False,indent=2)+';\n',encoding='utf8',newline='\n')
font=base64.b64decode(re.search(r'data:font/woff;base64,([A-Za-z0-9+/=]+)',s)[1])
assert font[:4]==b'wOFF'
(out/'serif.woff').write_bytes(font)
license=s.rsplit('<!--',1)[-1].split('-->',1)[0].strip()
assert 'SIL OPEN FONT LICENSE' in license
(out/'OFL.txt').write_text('\n'.join(line.rstrip() for line in license.splitlines())+'\n',encoding='utf8',newline='\n')
print('HTML 与 PDF 的 328 组底本逐项一致，已应用阅读版校订，共 62 节、7 篇。')
