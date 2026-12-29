"""Verify the chapter index and include only the public dialogues used by this edition."""
import json
import re
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / 'data'


def reading_index(books, name):
    sources = json.loads((DATA / 'dialogues.json').read_text('utf8'))
    if name == 'lunyu':
        other, file, path = '庄子', 'summaries.json', '../index.html'
    else:
        other, file, path = '论语', 'lunyu-readings.json', 'lunyu/index.html'
    titles = json.loads((DATA / file).read_text('utf8'))
    links = {f'{other}·{title}': f'{path}#summary{n}' for n, title in enumerate(titles, 1)}
    local = {b['title'] for b in books}
    used = {}
    for b in books:
        summary = b['summary']
        starts = [step['from'] for step in summary['steps']]
        if not starts or starts[0] != 1 or starts != sorted(set(starts)) or starts[-1] > len(b['sections']):
            raise ValueError(f"{b['title']} 提纲与正文段落不符")
        for title in re.findall(r'《([^《》]+)》', ''.join(summary['connections'])):
            if title not in local and title not in links:
                raise ValueError(f'未找到关联篇目 {title}')
        for key in summary['refs']:
            item = sources[key]
            if not item['url'].startswith('https://chrunge.github.io/blog/reading-'):
                raise ValueError(f'未识别的对话出处 {key}')
            used[key] = item
    return {'sources': used, 'links': links}
