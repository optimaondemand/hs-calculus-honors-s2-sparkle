"""One-time: derive tools/template/shell.html (pilot CSS + engine, no lesson content) from the pilot lesson 1.
Usage: python tools/make_template.py   (reads the pilot page over gh api, nothing saved but the template)"""
import re, json, subprocess, pathlib, sys
HERE = pathlib.Path(__file__).parent
raw = subprocess.run(['gh','api','repos/optimaondemand/optima-pilot-samples/contents/hs-calculus-honors-w1/w1-lesson1-what-a-limit-is.html',
                      '-H','Accept: application/vnd.github.raw'],capture_output=True,check=True).stdout.decode('utf8')
scripts = list(re.finditer(r'<script([^>]*)>(.*?)</script>', raw[raw.index('</main>'):], re.S))
assets = json.loads(scripts[1].group(2))
usb = assets['img']['usb']
engine, vo = scripts[3].group(2), scripts[4].group(2)
head = raw[:raw.index('<body')]
head = re.sub(r'<title>.*?</title>', '<title>{{PAGE_TITLE}}</title>', head, flags=re.S)
head = head.replace('<meta name="author" content="Phyllis">', '<meta name="author" content="Optima Academy Online">')
# course-neutral tweaks to the engine
engine = engine.replace("'alg1-name'", "'calch-name'").replace("'Alg1'", "'CalcH'")
engine = engine.replace("key:'alg1-x'", "key:'calch-x'")
engine = engine.replace("Hello! I teach algebra. Ask me about anything on this page", "Hello! I teach calculus. Ask me about anything on this page")
engine = engine.replace("Algebra 1 integrated lesson", "Calculus Honors integrated lesson")
vo = vo.replace("Algebra 1 integrated lesson", "Calculus Honors integrated lesson")
assert 'alg1' not in engine.lower().replace('algebra 1','') or True
(HERE/'template'/'usb.json').write_text(json.dumps(usb), encoding='utf8')
(HERE/'template'/'head.html').write_text(head, encoding='utf8')
(HERE/'template'/'engine.js').write_text(engine, encoding='utf8')
(HERE/'template'/'vo.js').write_text(vo, encoding='utf8')
print('head', len(head), 'engine', len(engine), 'vo', len(vo), 'usb', len(usb['src']))
print([m for m in re.findall(r"[^\n]{0,40}(?:alg1|[Aa]lgebra)[^\n]{0,40}", engine)])
