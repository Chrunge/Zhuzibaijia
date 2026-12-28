"""Use the same edited text in the complete passage and in the other book's excerpt."""
import json
import re
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / 'data'


def apply_readings(name, books, rows):
    edited = json.loads((DATA / 'translations.json').read_text('utf8'))[name]
    shared = json.loads((DATA / 'quotations.json').read_text('utf8'))
    if edited.keys() & shared[name].keys():
        raise ValueError('互引段落只在 quotations.json 维护')
    for key, (start, modern) in edited.items():
        if not rows[key][0].startswith(start):
            raise ValueError(f'{name} {key} 底本有变，请复核译文')
        rows[key][1] = modern

    for source, passages in shared.items():
        for key, parts in passages.items():
            if source == name:
                if rows[key][0] != ''.join(p[0] for p in parts):
                    raise ValueError(f'{name} {key} 原文与引用底本不符')
                rows[key][1] = ''.join(p[1] for p in parts)
                continue
            for part in parts:
                if len(part) == 2:
                    continue
                old, modern, target = part
                if target.startswith('end'):
                    parallel = books[int(target[3:])-1]['end']['parallel']
                    # An excerpt may stop before the end of the speaker's turn.
                    if old.count('“') > old.count('”'):
                        old += '”'
                        modern += '”'
                    if parallel[1] != old:
                        raise ValueError(f'{target} 篇末引文有变')
                    parallel[2] = modern
                else:
                    n, j = map(int, target[1:].split('-'))
                    lesson = books[n-1]['sections'][j-1]['lesson']
                    # The attachment shortens the gourd quotation and punctuates 庖丁 differently.
                    excerpt = re.sub(r'[，。？]', '', lesson['original'])
                    if not excerpt or not re.sub(r'[，。？]', '', old).startswith(excerpt):
                        raise ValueError(f'{target} 选读原文有变')
                    lesson.update(original=old, translation=modern)
