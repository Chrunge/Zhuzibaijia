# 诸子百家

[庄子 · 内篇七篇](https://chrunge.github.io/Zhuzibaijia/) · [论语 · 二十篇](https://chrunge.github.io/Zhuzibaijia/lunyu/) · [云海小鲸](https://chrunge.github.io/)

## 论语

二十篇，501 章，541 组原文、白话和注释，逐章附 501 则课后选读。“目录与索引”可查阅读指引、典籍、人物称谓、主题、610 条字音和参校说明。

[陈蔡问对](https://chrunge.github.io/Zhuzibaijia/lunyu/#chen-cai) 收在《卫灵公》15.1“君子固穷”后，依次可读[子路](https://chrunge.github.io/Zhuzibaijia/lunyu/#chen-cai-zilu)、[子贡](https://chrunge.github.io/Zhuzibaijia/lunyu/#chen-cai-zigong)、[颜回](https://chrunge.github.io/Zhuzibaijia/lunyu/#chen-cai-yanhui)与孔子的对话。《先进》11.2 也可跳转。

## 庄子

七篇依次为逍遥游、齐物论、养生主、人间世、德充符、大宗师、应帝王。六十二节共三百二十八组原文、白话和注释。每节结束可读本节读记，每篇结束有篇末回读、掩卷一问和延伸阅读，最后是本篇概要、全篇思想脉络和篇章之间的联系。《应帝王》之后是[卷末总览](https://chrunge.github.io/Zhuzibaijia/#overview)，另有卷末合读五则随笔。

## 阅读

- 工具栏可选原文、译文或对读。电脑上并排对读，窄屏按段上下排列。注释和《庄子》的读记或《论语》的扩展阅读可分别开关。两书独立保存阅读偏好。
- 点击篇目或节名跳转。按 `/` 搜索，按 Esc 关闭。点击搜索结果会显示对应文字。
- 单独下载整个 [site](site/) 目录，打开 `index.html` 阅读《庄子》，打开 `lunyu/index.html` 阅读《论语》。两书共用 `reader.js`、`reader.css` 和山景。单独复制 `lunyu/` 会丢失公共文件。
- 《论语》可分享 `#c15`、`#s15-1`、`#e15-1` 和 `#r15-1` 等篇、章、段落和选读标识。《庄子》可使用 `#ch3`、`#z3_2` 和 `#e3-4` 等篇、节、段落标识。

## 资料与校对

### 论语

- 使用 Python 3.9+ 和 lxml，运行 `python tools/import_lunyu.py "论语二十篇_原文白话注释与课后扩展阅读.html"`。导入器验证原附件的篇章顺序与索引，写入 `site/lunyu/book.js` 和附件自带的字体子集及[字体许可](site/lunyu/OFL.txt)。附件原件不随站点发布。
- [补充选读](data/chen-cai.json) 据维基文库[《孔子家语》卷五《在厄第二十》](https://zh.wikisource.org/zh-hans/%E5%AD%94%E5%AD%90%E5%AE%B6%E8%AA%9E/%E5%8D%B7%E4%BA%94#在厄第二十)简体显示本，自“楚昭王聘孔子”至“吾为尔宰”，略去夹注。第 3 段“孔子不得行”沿用附件 15.1 选文及译文，渲染时接在前两段后面。其余白话、注释、小标题和篇末对读问题为本页编写。修改后重新运行导入脚本。

### 庄子

- 正文取自《庄子内篇七篇·原文白话对照与注释》，与《庄子》内篇读书笔记·全文对读中的全文逐段比对。省去节首重复摘录及卷末合读中的重复引文。读记、篇末回读与相关典籍对读单独编排。
- [整理脚本](tools/import.py) 使用 Python、lxml 与 pypdf。运行 `python tools/import.py "笔记.html" "对读.pdf"` 时按顺序传入两份原件，逐项核对原文、译文、注释，写入数据文件和随附字体。扫描版或版式不同的 PDF 需另行适配。原件不随站点发布。
- [篇末总结](data/summaries.json) 依据与 dot 共读的《庄子内篇读书笔记全汇编》整理。分篇依据第 1.05、2.23、3.01 与 3.02、4.08、5.05、6.06、7.02 则，并参照各节读记。保留讨论中的修订，合并重复解释。每组的 `from` 填本篇起始节号，从 1 开始，结束位置按下一组起点或本篇末节确定。更新后运行整理脚本，将总结写入 `site/book.js`。目录可直接进入[篇末总结](https://chrunge.github.io/Zhuzibaijia/#summary1)，点击节号回到原文。“篇章之间”里的其他内篇篇名自动链接至相应总结。
- [卷末总览](data/overview.json) 参照第 7.02 则的对照表及第八辑 8.01 至 8.03 整理。按七篇次序维护 `chapters`，结语的 `passages` 引用正文段落编号。篇末与卷末共用读记开关，搜索可定位到 `#links1`、`#overview-1` 或 `#overview-end`。更新资料后重新生成阅读数据，原始聊天汇编不随站点发布。
- 正文使用原件内嵌的 Noto Serif CJK SC 字体子集，许可见 [SIL Open Font License](site/OFL.txt)。[山景](tools/landscape.mjs) 用 Canvas 绘制，网站只加载渲染好的 WebP。

## 测试与发布

在仓库根目录运行 `node --test` 检查资料和离线入口。安装 Playwright 和 Chrome 后分别运行 `node tests/browser.mjs` 和 `node tests/lunyu-browser.mjs` 检查不同屏幕下的三种模式、阅读设置与定位。设置 `READER_URL` 和 `LUNYU_URL` 可分别指定两书验收地址。

本仓库存放阅读页与资料。[博客发布流程](https://github.com/Chrunge/Chrunge.github.io/blob/master/.github/workflows/jekyll-gh-pages.yml) 按指定提交读取本仓库的 `site/`，发布到博客域名下的 `/Zhuzibaijia/`。更新时先提交本仓库，再把博客工作流中的阅读页版本号更新为新提交并发布。无需另开域名或单独启用 Pages。
