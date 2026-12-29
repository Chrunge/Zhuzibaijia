"""Import the supplied annotated HTML, preserving its chapter and paragraph links."""
import base64
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

from lxml import html
from corrections import correct_lunyu
from readings import reading_index

root = Path(__file__).resolve().parents[1]
out = root / 'site' / 'lunyu'
source = Path(sys.argv[1]).read_text(encoding='utf-8-sig')
doc = html.fromstring(source)
dialogue = json.loads((root / 'data' / 'chen-cai.json').read_text('utf8'))


def text(node):
    return node.text_content().strip()


prompts = json.loads((root / 'data' / 'prompts.json').read_text('utf8'))


# Verified boundaries in the supplied edition. Some entries have two definitions,
# while others (e.g. "折阅，亏本。") have no phonetic markup at all.
plain_glosses = {'r4-9', 'r5-7', 'r6-13', 'r15-14', 'r15-24', 'r17-11'}
double_glosses = {'r2-2', 'r7-17', 'r7-37', 'r8-7', 'r8-14', 'r9-13',
                  'r9-16', 'r9-31', 'r10-14', 'r11-6', 'r13-9', 'r14-26'}


def reading_prompt(anchor, question):
    if anchor not in plain_glosses and not re.match(r'^[^。？！]{1,9}（[a-zāáǎàēéěèīíǐìōóǒòūúǔùǚǜ]', question):
        return {'question': question}
    count = 2 if anchor in double_glosses else 1
    parts = question.split('。', count)
    if len(parts) != count + 1 or not all(parts):
        raise ValueError(f'{anchor} 的选读注释需要复核')
    return {'gloss': '。'.join(parts[:-1]) + '。', 'question': parts[-1]}


def public_link(url):
    parsed = urlsplit(url)
    assert parsed.scheme == 'https' and parsed.hostname in {
        'zh.wikisource.org', 'www.zdic.net', 'dict.revised.moe.edu.tw', 'www.chineseclassic.com'
    }, url
    return url


# No scripts, styles or event handlers from the input are carried into the reader.
def appendix(section, targets):
    title = text(section.find('h2'))
    section.remove(section.find('h2'))
    for node in section.xpath('./a[@href="#top"]'):
        section.remove(node)
    for element in section.iterdescendants():
        assert element.tag in {'h3', 'h4', 'a', 'div', 'p', 'ul', 'li', 'span', 'b'}
        assert set(element.attrib) <= {'id', 'class', 'href', 'title'}
        if 'id' in element.attrib:
            assert re.fullmatch(r'bk\d+|tone[A-Z]', element.get('id'))
        if 'href' in element.attrib:
            url = element.get('href')
            assert element.tag == 'a'
            if url.startswith('#'):
                assert url[1:] in targets, url
            else:
                public_link(url)
                element.set('target', '_blank')
                element.set('rel', 'noopener noreferrer')
    return {'title': title, 'html': ''.join(html.tostring(e, encoding='unicode') for e in section)}


books = []
targets = set()
sections = doc.xpath('//main/section')
directory = doc.get_element_by_id('directory')
for n, (chapter, entry) in enumerate(zip(sections[:20], directory), 1):
    assert chapter.get('id') == f'c{n}' and entry.get('href') == f'#c{n}'
    title = text(chapter.find('h2'))
    assert text(entry[1]) == title
    book = {'title': title, 'sub': text(entry[2]), 'sections': []}
    line = 0
    current = None
    for elem in chapter:
        if elem.tag == 'h3':
            assert current is None
            j = len(book['sections']) + 1
            assert elem.get('id') == f's{n}-{j}' and text(elem[0]) == f'{n}.{j}'
            current = {'title': elem[0].tail.strip(), 'rows': []}
        elif elem.tag == 'article':
            line += 1
            assert elem.get('id') == f'e{n}-{line}' and current
            assert [x.get('class') for x in elem] == ['orig', 'vern', 'note']
            row = [text(x.find('p')) for x in elem]
            assert all(row)
            current['rows'].append(row)
        elif elem.tag == 'aside':
            assert current and current['rows'] and elem.get('id') == f'r{n}-{j}'
            assert elem[0][2].get('href') == f'#s{n}-{j}'
            link = elem[0][1]
            current['lesson'] = {
                'title': text(link), 'url': public_link(link.get('href')),
                'original': text(elem[1]), 'translation': text(elem[2]).removeprefix('白话'),
                **reading_prompt(elem.get('id'), text(elem[3]).removeprefix('对读'))
            }
            lesson = current['lesson']
            edit = prompts.pop(f'{n}.{j}', None)
            if edit:
                citation, kind, prompt = edit
                assert citation == lesson['title'], f'r{n}-{j} 选读出处有变'
                lesson.update(kind=kind, question=prompt)
            else:
                lesson['kind'] = '想一想'
            assert all(lesson.values())
            book['sections'].append(current)
            current = None
        else:
            continue
        targets.add(elem.get('id'))
    assert current is None and len(book['sections']) == int(text(entry[3]).split()[0])
    books.append(book)

assert len(books) == 20 and sum(len(b['sections']) for b in books) == 501
assert sum(len(s['rows']) for b in books for s in b['sections']) == 541
assert len(doc.xpath('//aside')) == 501 and len(doc.xpath('//article')) == 541
assert sum('gloss' in s['lesson'] for b in books for s in b['sections']) == 104
assert not prompts, f'未使用的延伸阅读条目 {list(prompts)}'
existing = books[14]['sections'][0]['lesson']
assert existing['original'].startswith('孔子不得行，绝粮七日') and existing['title'] == '《孔子家语·在厄》'
assert public_link(dialogue['url']).split('#')[0] == existing['url']
assert [g['id'] for g in dialogue['groups']] == ['kun', 'zilu', 'zigong', 'yanhui']
targets.update(x.get('id') for e in sections[20:] for x in e.xpath('.//*[@id]'))
indexes = {e.get('id'): appendix(e, targets) for e in sections[20:]}
assert list(indexes) == ['guide', 'books', 'people', 'topics', 'sounds', 'about']
assert indexes['sounds']['html'].count('class="iterm"') == 610
for key in ('guide', 'about'):
    indexes[key]['html'] = (indexes[key]['html']
                            .replace('课后扩展阅读', '延伸阅读')
                            .replace('对读提示', '短评或问题')
                            .replace('对读问题为编者所拟。', '短评和问题为编者所写。'))
correct_lunyu(books)
readings = json.loads((root / 'data' / 'lunyu-readings.json').read_text('utf8'))
assert list(readings) == [b['title'] for b in books], '篇末读记顺序与二十篇不符'
for book in books:
    note = readings[book['title']]
    book['end'], book['summary'] = note['end'], note['summary']
payload = {'books': books, 'dialogue': dialogue, 'indexes': indexes, 'reading': reading_index(books, 'lunyu')}
font = base64.b64decode(re.search(r'data:font/woff;base64,([A-Za-z0-9+/=]+)', source)[1])
license_text = source.rsplit('<!--', 1)[-1].split('-->', 1)[0].strip()
assert font[:4] == b'wOFF' and 'SIL OPEN FONT LICENSE' in license_text
out.mkdir(exist_ok=True)
(out / 'serif.woff').write_bytes(font)
(out / 'OFL.txt').write_text('\n'.join(line.rstrip() for line in license_text.splitlines())+'\n', encoding='utf8', newline='\n')
(out / 'book.js').write_text('window.LUNYU = ' + json.dumps(payload, ensure_ascii=False, indent=2)+';\n',
                            encoding='utf8', newline='\n')
print('《论语》二十篇，501 章、541 组对读、501 则选读、104 则选读注释、610 条字音。已接入《在厄》陈蔡问对。')
