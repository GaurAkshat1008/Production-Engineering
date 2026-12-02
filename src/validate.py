"""Check every phase page: tag balance, scenario links, duplicate ids, and per-chapter interactive counts."""
import re, sys, html.parser, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build import PHASES, ROOT

VOID = {"br", "img", "input", "hr", "meta", "link", "source", "wbr", "col"}


class Bal(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(); self.stack = []; self.errs = []
    def handle_starttag(self, t, a):
        if t not in VOID: self.stack.append((t, self.getpos()[0]))
    def handle_endtag(self, t):
        if t in VOID: return
        if self.stack and self.stack[-1][0] == t: self.stack.pop(); return
        if any(s[0] == t for s in self.stack):
            while self.stack and self.stack[-1][0] != t:
                if self.stack[-1][0] not in ("li", "p", "td", "th", "tr"):
                    self.errs.append(f"unclosed <{self.stack[-1][0]}> from line {self.stack[-1][1]} (closed by </{t}> at {self.getpos()[0]})")
                self.stack.pop()
            self.stack.pop()
        else:
            self.errs.append(f"stray </{t}> at line {self.getpos()[0]}")


bad = 0
for pid, track, title, chapters, *_ in PHASES:
    f = ROOT / "pages" / f"{pid}.html"
    if not f.exists():
        print(f"MISSING {pid}"); bad += 1; continue
    s = f.read_text()
    probs = []
    secs = re.findall(r'<section id="([^"]+)" data-toc="[^"]+">\s*<h2>', s)
    if len(secs) != len(chapters): probs.append(f"{len(secs)} sections, expected {len(chapters)}")
    if len(secs) != len(set(secs)): probs.append("duplicate section ids")
    for typ in ("quiz", "scenario", "order", "sort"):
        ids = re.findall(rf'class="{typ}"[^>]*data-id="([^"]+)"', s)
        d = {i for i in ids if ids.count(i) > 1}
        if d: probs.append(f"duplicate {typ} ids {sorted(d)}")
    for sc in re.findall(r'<div class="scenario".*?(?=<div class="scenario"|<div class="part-label"|$)', s, re.S):
        steps = set(re.findall(r'data-step="([^"]+)"', sc))
        missing = set(re.findall(r'data-go="([^"]+)"', sc)) - steps
        if missing: probs.append(f"scenario missing steps {sorted(missing)}")
    if s.count('class="quiz"') != len(re.findall(r'data-correct', s)): probs.append(f"quizzes {s.count(chr(34)+'quiz'+chr(34))} vs data-correct {len(re.findall('data-correct', s))}")
    p = Bal(); p.feed(s); probs += p.errs[:3]
    if p.stack: probs.append(f"unclosed at EOF: {[x[0] for x in p.stack[-3:]]}")
    parts = re.split(r'<section id=', s)[1:]
    per = [(len(re.findall('class="quiz"', x)), len(re.findall(r'class="(?:scenario|order|sort)"', x)), len(re.findall('class="flash"', x))) for x in parts]
    thin = [i + 1 for i, (q, z, fl) in enumerate(per) if q < 3 or z < 1 or fl < 1]
    if thin: probs.append(f"thin chapters (quiz<3/no puzzle/no flash): {thin}")
    print(("OK   " if not probs else "WARN ") + pid + (" :: " + " | ".join(probs) if probs else ""))
    bad += bool(probs)
sys.exit(1 if bad else 0)
