"""Generate the offline Laozi edition and the shared public dialogue excerpts."""
import argparse
import json
import re
from pathlib import Path

from readings import DATA, reading_index

SITE = DATA.parent / 'site'


def data(name):
    return json.loads((DATA / f'{name}.json').read_text('utf8'))


def check_quotes(posts, items):
    """Optional source check against the public posts, never a private chat log."""
    article = (posts / '2026-10-16-reading-confucius-laozi-collected.md').read_text('utf8')
    confucius = (posts / '2026-10-16-reading-confucius-dialogues.md').read_text('utf8')
    turns = {}
    for part in re.split(r'^#### 【(?=[KL]\d+】)', article, flags=re.M)[1:]:
        key = part.split('】', 1)[0]
        pair = re.split(r'^\*\*【[^\n]+', part, maxsplit=2, flags=re.M)
        if len(pair) == 3 and '【求学者提问】' in part:
            turns[key] = pair[1:]
    for item in items:
        for s in item['steps']:
            key = s['round']
            if key == 'F9' and s.get('reply'):
                found = any(s['quote'] in part.split('#### ', 1)[0]
                            for part in confucius.split('#### 【夫子】')[1:])
            else:
                body = turns[key][int(s.get('reply', False))]
                found = s['quote'] in body.replace('**', '')
            if not found:
                raise ValueError(f"{key} 未在相应发言中找到摘录 {s['quote']}")


def script(var, obj):
    return f'window.{var} = ' + json.dumps(obj, ensure_ascii=False, indent=2) + ';\n'


def build(posts=None):
    chapters = data('daodejing')
    if [c['id'] for c in chapters] != list(range(1, 82)):
        raise ValueError('《道德经》须有连续的八十一章')
    first, second = data('daodejing-readings')
    first['sections'], second['sections'] = chapters[:37], chapters[37:]
    books = [first, second]
    edition = {'books': books, 'reading': reading_index(books, 'daodejing')}
    items, sources = data('journeys'), data('dialogues')
    if posts:
        check_quotes(posts, items)
    used = {key for item in items for key in [item['ref'], *(s['round'] for s in item['steps'])]}
    bundle = {'items': items, 'sources': {k: sources[k] for k in sorted(used)}}
    return {
        'daodejing/book.js': script('DAODEJING', edition),
        'journeys.js': script('JOURNEYS', bundle),
    }


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--posts', type=Path, help='公开博客的 _posts 目录，提供时逐条核对发言')
    cli.add_argument('--check', action='store_true', help='仅检查生成结果')
    opts = cli.parse_args()
    for filename, content in build(opts.posts).items():
        path = SITE / filename
        if opts.check:
            if not path.exists() or path.read_text('utf8') != content:
                raise SystemExit(f'{filename} 未同步，请运行 python tools/build_reading.py')
        else:
            path.parent.mkdir(exist_ok=True)
            path.write_text(content, 'utf8', newline='\n')
        print(filename)
