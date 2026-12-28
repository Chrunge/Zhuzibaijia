"""Reading-edition corrections, applied only after the source checks have passed."""


from quotations import apply_readings


def replace(row, column, before, after):
    if row[column].count(before) != 1:
        raise ValueError(f'底本有变，请复核「{before}」')
    row[column] = row[column].replace(before, after)


def passages(books):
    return {
        f'e{n}-{line}': row
        for n, book in enumerate(books, 1)
        for line, row in enumerate((r for s in book['sections'] for r in s['rows']), 1)
    }


def correct_zhuangzi(books):
    rows = passages(books)
    replace(rows['e1-10'], 2, '放在一起比较。', '放在一起比较。下文说朝菌不知晦朔、蟪蛄不知春秋，讲的是寿命长短限制了见闻。')
    replace(rows['e5-19'], 2, '“胡不”即为何不。', '“胡不”即为何不。“请讲以所闻”依成玄英疏，孔子请无趾入室，想把自己所闻讲给他听。')
    apply_readings('zhuangzi', books, rows)

    # Two physical source blocks carry one sentence. Keep their original link numbers.
    wang = books[4]['sections'][0]['rows']
    first, second = wang[7:9]
    if not (first[0].endswith('而犹若是，') and second[0].startswith('“而况官天地')
            and first[1].endswith('，') and second[1].startswith('“何况')):
        raise ValueError('请复核《德充符》王骀章的分段')
    wang[7:9] = [[first[0] + second[0][1:], first[1] + second[1][1:], first[2] + second[2]]]
    books[4]['mergedLines'] = [9]

    # Preserve the repeated opening quote in multi-paragraph speech.
    for book in books:
        sections = book['sections']
        for current, following in zip(sections, sections[1:]):
            if following['rows'][0][0].startswith('“') and not current['rows'][-1][0].endswith('”'):
                current['speechContinues'] = True


def correct_lunyu(books):
    rows = passages(books)
    replace(rows['e8-9'], 2, '这里依旧注断句，把“不可”解为能力上难以做到。原句没有明说“之”指什么。',
            '正文依旧注断句，“不可”指难以做到。朱熹用“所以然”解释“知之”，原句未明说“之”所指。另有“民可，使由之。不可，使知之”的断法，把“可”解为认可，读法有争议。')
    replace(rows['e9-1'], 2, '这里按旧注把“与”解作“和”。因书中多处谈仁，也有人把“与”解作赞许，读成“子罕言利，与命，与仁”。',
            '正文依旧注，两个“与”都作“和”，利、命、仁三者并列。书中多处谈仁，因此也有人断作“子罕言利，与命，与仁”，把“与”读作赞许，意思是孔子很少谈利，却赞许天命与仁。')
    replace(rows['e15-1'], 2, '固穷，另解为身处困境仍能坚守。',
            '“固”在译文里作“本来”讲，回应子路的疑问。另一说把“固”解作坚守，意为君子身处困境，仍守得住自己的操守。')
    for key in ('e1-8', 'e9-25'):
        replace(rows[key], 1, '以尽心和守信为主，别跟不如自己的人结交。',
                '做事要尽心，待人要守信。别同在这两点上不如自己的人交朋友。')
    replace(rows['e5-28'], 1, '让老人安适，让朋友信任我，让年轻人得到关怀。',
            '我愿让老人过得安稳，对朋友守信，关心年轻人。')
    replace(rows['e6-4'], 1, '九百斗粮食做俸禄', '九百〔斗〕粮食作俸禄')
    replace(rows['e6-4'], 2, '“九百”原文没有写量名，旧注有解作“斗”的，也有认为难以确考的。',
            '原文只说“九百”，未记量名。译文依一说补“斗”，朱熹《论语集注》认为量名不可考。')
    replace(rows['e11-1'], 1, '前辈的做法，人们说像乡下人，后辈的做法，人们说像有教养的士大夫。要我来用礼乐，我就照前辈的做法。',
            '人们嫌前辈质朴，像乡下人，称赞后辈文雅，像士大夫。要我选择，我愿跟从前辈。')
    replace(rows['e11-19'], 1, '他不用步步都踩着前人的脚印走，也能不做坏事。可他也难以登堂入室。',
            '他不必步步跟着前人走，也能不做坏事。可单凭天性好，修养也很难达到精深的地步。')
    replace(rows['e11-19'], 2, '入室，比喻', '“也能不做坏事”据《论语集注》所引程子“自不为恶”补出。入室，比喻')
    replace(rows['e14-6'], 1, '大禹和后稷亲自下田耕作，反倒得了天下。',
            '大禹和后稷都亲自下田耕作。大禹得了天下，后稷的后代周武王也得了天下。')
    replace(rows['e17-8'], 2, '系（xì）而不食，又解为挂着不供人吃，比喻闲置。',
            '系（xì），挂着。朱熹把“不食”解作不吃饭，葫芦能一直挂在那里，人却不能。另一说是挂着不给人吃，比喻闲置。')

    # Match repeated passages without changing the speakers or the surrounding dialogue.
    for first, again in [('e1-3', 'e17-18'), ('e8-14', 'e14-27')]:
        if rows[first][0] != rows[again][0]:
            raise ValueError(f'请复核重出章句 {first} 与 {again}')
        rows[again][1] = rows[first][1]
    replace(rows['e4-20'], 1, '三年内不改变父亲', '三年内不改父亲')
    replace(rows['e6-26'], 1, '广泛学习古代的文献，又用礼约束自己，这样大概就能不偏离正道了吧！',
            '广泛学习古代的典籍，再用礼来约束自己，也就可以不背离正道了吧！')
    replace(rows['e15-12'], 1, '我还没见过谁爱好美德，像爱好美色那样呢！',
            '我还没见过谁喜爱美德，能像喜爱美色那样！')
    replace(rows['e12-2'], 1, '自己不愿承受的，别加在别人身上。', '自己不愿意承受的，就不要强加给别人。')
    replace(rows['e13-16'], 1, '很难指望一句话就有这样的效果。', '很难断定一句话就会有这样的结果。')
    replace(rows['e16-15'], 1, '说的大概就是这个意思吧？', '说的就是这个意思吧？')

    lessons = {f'r{n}-{j}': s['lesson'] for n, b in enumerate(books, 1)
               for j, s in enumerate(b['sections'], 1)}
    replace(lessons['r2-21'], 'translation', '一家谦让，一国也兴起谦让的风气。',
            '在上者一家谦让，举国就兴起谦让的风气。')
    replace(rows['e8-3'], 1, '战战兢兢，好像站在深渊边上，好像踩着薄冰。', lessons['r16-8']['translation'])
    apply_readings('lunyu', books, rows)
