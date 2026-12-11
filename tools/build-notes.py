# Builds dist/Ethics-of-AI-Speaker-Script.pdf from the deck's own notes (resources/index.html),
# adding who speaks, a running clock, on-screen cues, bridges and Q&A answers. Prints with headless Chrome.
# Usage: python3 tools/build-notes.py
import re, html, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'resources', 'index.html')).read()
secs = re.findall(r'<section([^>]*)>(.*?)</section>', src, re.S)
strip = lambda s: html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s))).strip()
slides = []
for attrs, body in secs:
    t = int(re.search(r'data-timing="(\d+)"', attrs).group(1))
    k = re.search(r'<div class="kicker">(?:<span class="num">\d+</span>)?(.*?)</div>', body)
    h = re.search(r'<h2>(.*?)</h2>', body, re.S) or re.search(r'<h1>(.*?)</h1>', body, re.S)
    n = re.search(r'<aside class="notes">(.*?)</aside>', body, re.S).group(1)
    say = n.split('SAY:', 1)[1] if 'SAY:' in n else ''
    tips = ''
    if 'TIPS' in say: say, tips = say.split('TIPS', 1)
    slides.append(dict(t=t, kick=strip(k.group(1)) if k else '', title=strip(h.group(1)).replace(' ,', ','), say=say.strip(), tips=tips))
assert len(slides) == 29, len(slides)
slides[0]['kick'] = 'Title'; slides[0]['title'] = 'Ethics of AI'
slides[-1]['kick'] = 'Close'
slides[2]['kick'] = 'Can vs should'; slides[2]['title'] = 'What AI c̶a̶n̶ SHOULD do now?'

WHO = [1]*7 + [2]*6 + [3]*6 + [4]*6 + [5]*4
SCREEN = [
 'Title, side panel with the college and Logic Legends. No clicks.',
 'Agenda: ten items in two columns. No clicks.',
 'Two rows of tiles. Start: only the CAN row. Click 1: “can” is struck out, SHOULD stamps on top, the SHOULD row flips in.',
 'Eight topic cards flip up one by one. No clicks.',
 'Start: one orange dot (the bank employee) and nine red dots. Click 1: the dot becomes AI, red dots flood the screen, counter runs to 1,000,000+.',
 'Screenshot left, system chips and two counting numbers right. Click 1: Syed Ali ↔ Syed Hyder Ali “MATCHED”. Click 2: CUT FOODS stamp.',
 'Test-gate animation loops on its own. Click 1: Real step card.',
 'Start: map of India, a face dot over Hyderabad fades (“Forgotten”). Click 1: AI camera; a violet trail moves city to city, each city flashes MATCH.',
 'Screenshot left, court chips and numbers right. Click 1: SERIOUS PRIVACY CONCERN stamp. Click 2: “first-look order” chip.',
 'Locks-and-key animation loops on its own. Click 1: Real step card (13 May 2027).',
 'Start: doctor’s prescription, signature draws in. Click 1: AI decision slip with an empty signature line.',
 'Screenshot left, chips and a timeline right. Click 1: May 2026 step. Click 2: MISCONDUCT stamp.',
 'Slip gets the stamp “You used it, you sign it”. Click 1: Real step card (Supreme Court quote).',
 'Ten worker tiles. Click 1: three get a robot badge, seven grey out; tally shows 3 + AI and −7.',
 'Screenshot left, 12,000 and 2% count up. Click 1: CEO vs experts cards. Click 2: AI LINK: DISPUTED stamp.',
 'Bridge animation loops on its own. Click 1: Real step card.',
 'Two identical videos. Click 1: one is tagged REAL, the other AI FAKE; shared counter runs to 1,000,000+, checked stays 0.',
 'Screenshot left, ₹7.9 lakh counts up. Click 1: scam chips. Click 2: STOP · CHECK · THEN TRUST stamp.',
 'Four tiles animate in order: stamp, block, timer, handcuffs. Click 1: Real step card. Click 2: the one-line summary.',
 'Shelf, photocopier, “my book ₹499”. Click 1: labels change to News · Art · Code, AI, AI answers.',
 'Screenshot left, ₹2 crore and $7.5M. Click 1: July 2026 step. Click 2: “Still pending”.',
 'Royalty animation loops on its own. Click 1: Real step card.',
 'Car on a road with gauges. Click 1: car crashes into the wall 💥, “Nobody can stop it in time”.',
 'Screenshot left, “1 call” and “All gone”. Click 1: the agent’s quote. Click 2: NO BRAKES stamp.',
 'Approval-gates animation loops on its own. Click 1: Real step card. Click 2: the one-line summary.',
 'One well, ten villagers, price climbing. Click 1: well CLOSED, villagers grey out.',
 'Screenshot left, ~80% counts up, timeline. Click 1: Aug 2024 step. Click 2: “abusing dominance” vs “Nvidia denies”.',
 'More-wells animation loops on its own. Click 1: Real step card.',
 'Thank you, Any questions?, Logic Legends · PVKK Degree College.',
]
NEXT = [
 'Here is our plan for today.',
 'Let’s start with a simple question: what can AI do?',
 'So what should it do? Here are the eight things we focus on today.',
 'Let’s start with the first one: bias.',
 'This is not just an idea. It happened here in Telangana.',
 'So how do we fix it?',
 '[Hand over to Presenter 2] Next, privacy.',
 'This is already in our courts.',
 'So what is the fix for privacy?',
 'Next: when AI makes a decision, who answers for it?',
 'Again, this has already happened in India.',
 'So what is the fix?',
 '[Hand over to Presenter 3] Next, jobs.',
 'Let’s look at a real company.',
 'So what should companies do?',
 'Next: can you still believe what you see?',
 'Here is a real case from Karnataka.',
 'So how do we fight deepfakes?',
 '[Hand over to Presenter 4] Next, copyright.',
 'India’s main case on this is in court right now.',
 'So what is fair to creators?',
 'Next: what happens when nobody can stop the AI?',
 'This really happened, this year.',
 'So how do we keep control?',
 '[Hand over to Presenter 5] Last topic: AI monopoly.',
 'In AI, the well is the chips. Here is the real company.',
 'So what is the fix?',
 'That brings us to the end.',
 '',
]
HAND = {7: 'Presenter 1 → Presenter 2', 13: 'Presenter 2 → Presenter 3', 19: 'Presenter 3 → Presenter 4', 25: 'Presenter 4 → Presenter 5'}
COL = {1: '#d9541e', 2: '#1d5fb3', 3: '#11735a', 4: '#6b3fd1', 5: '#b4387a'}
fmt = lambda s: f'{s//60}:{s%60:02d}'

def say_html(s):
    s = html.escape(s)
    s = re.sub(r'\[click\]', '<span class="click">▶ CLICK</span>', s)
    s = re.sub(r'\(The numbers[^)]*\)', lambda m: f'<span class="illus">{m.group(0)}</span>', s)
    return s.replace('\n', '<br>')

clock = 0; rows = ''; pages = ''
per = {i: 0 for i in range(1, 6)}
for i, sl in enumerate(slides):
    w = WHO[i]; per[w] += sl['t']
    start = clock; clock += sl['t']
    clicks = sl['say'].count('[click]')
    rows += f'<tr><td>{i+1}</td><td><b>{html.escape(sl["title"])}</b><small>{html.escape(sl["kick"])}</small></td><td><span class="who" style="--c:{COL[w]}">P{w}</span></td><td>{fmt(sl["t"])}</td><td>{fmt(start)}</td><td>{clicks or "–"}</td></tr>'
    hand = f'<div class="hand">🔁 Handover: {HAND[i+1]}</div>' if (i+1) in HAND else ''
    tips = f'<div class="tips"><b>If asked:</b> {html.escape(sl["tips"].lstrip(": ").strip())}</div>' if sl['tips'] else ''
    nxt = f'<div class="next"><b>Bridge to next slide:</b> “{html.escape(NEXT[i])}”</div>' if NEXT[i] else ''
    pages += f'''<article class="slide">
<header><span class="no">{i+1}</span><div><div class="k">{html.escape(sl["kick"])}</div><h3>{html.escape(sl["title"])}</h3></div>
<div class="meta"><span class="who" style="--c:{COL[w]}">Presenter {w}</span><span>⏱ {fmt(sl["t"])}</span><span>🕒 starts {fmt(start)}</span></div></header>
<div class="screen"><b>On screen:</b> {html.escape(SCREEN[i])}</div>
<div class="say">{say_html(sl["say"])}</div>
{nxt}{tips}{hand}
</article>'''

split = ''.join(f'<div class="pc" style="--c:{COL[p]}"><b>Presenter {p}</b><span>{lbl}</span><em>{fmt(per[p])}</em></div>' for p, lbl in
   [(1, 'Intro + Bias · slides 1–7'), (2, 'Privacy + Accountability · 8–13'), (3, 'Jobs + Misinformation · 14–19'), (4, 'Copyright + Safety · 20–25'), (5, 'AI monopoly + close + Q&A · 26–29')])

QA = [
 ('What is AI, in one line?', 'A computer program that learns patterns from lots of examples and uses them to make decisions or create things.'),
 ('What is bias?', 'When AI treats some group of people unfairly, usually because of the examples it learned from.'),
 ('Can AI ever be fully fair?', 'Not always. Testing it on all kinds of people before use, and letting people appeal, helps a lot.'),
 ('What is a deepfake?', 'A fake video, photo or voice made by AI that looks and sounds real.'),
 ('How do I spot a deepfake?', 'Hard to do by eye. Check the source, look for a “Made by AI” label, and call the person back on a number you already know before you pay or share.'),
 ('Did AI really cause the TCS layoffs?', 'Disputed. The CEO said skill mismatch, not AI. Experts quoted by Reuters saw it as the start of an AI trend. We don’t know for sure.'),
 ('Is it illegal for AI to train on books and news?', 'Not settled in India yet. The ANI vs OpenAI case is still pending, and the government’s royalty plan is only a proposal.'),
 ('Is the Delhi High Court order on face data final?', 'No. It is a first-look (prima facie) order. The final ruling is still to come.'),
 ('Who checks powerful AI before release?', 'Today, mostly the companies themselves. The US and UK have tested some models before release, but only when companies agree. India has announced an IndiaAI Safety Institute.'),
 ('Are the “1,000,000+” and “made in 5 seconds” numbers real?', 'No, they are illustrative, to show the scale. Every number on a real-case slide has a source at the bottom.'),
 ('A question we can’t answer?', '“That’s a good question. We don’t know for sure, but we can find out and get back to you.”'),
]
qa = ''.join(f'<div class="qa"><b>{html.escape(q)}</b><p>{html.escape(a)}</p></div>' for q, a in QA)

doc = f'''<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ethics of AI · Speaker script</title><style>
@page {{ size: A4; margin: 16mm 15mm 16mm; }}
* {{ box-sizing: border-box; }}
body {{ font-family: -apple-system, "Helvetica Neue", Arial, sans-serif; color: #1c1c1c; font-size: 10.5pt; line-height: 1.45; margin: 0; }}
.cover {{ background: #161412; color: #f3efe8; border-radius: 14px; padding: 46px 44px 40px; position: relative; overflow: hidden; }}
.cover::after {{ content: ""; position: absolute; right: -80px; bottom: -80px; width: 300px; height: 300px; border-radius: 50%; background: radial-gradient(circle, rgba(217,84,30,.75), transparent 70%); }}
.cover .eyebrow {{ color: #ffb067; letter-spacing: .16em; font-size: 9pt; font-weight: 700; text-transform: uppercase; }}
.cover h1 {{ font-size: 54pt; line-height: .95; margin: 18px 0 10px; letter-spacing: -.02em; }}
.cover h1 span {{ color: #ff7a3d; }}
.cover h2 {{ font-size: 17pt; margin: 0 0 6px; }}
.cover p {{ color: #ffb067; margin: 0; }}
.cover .by {{ margin-top: 26px; color: #cfcfcf; font-size: 10pt; position: relative; z-index: 1; }}
.stats {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 18px 0; }}
.stats div {{ border: 1px solid #e3ddd4; border-radius: 12px; padding: 14px 16px; }}
.stats b {{ display: block; font-size: 22pt; color: #d9541e; line-height: 1.1; }}
h2.sec {{ font-size: 18pt; border-bottom: 3px solid #d9541e; padding-bottom: 6px; margin: 0 0 12px; }}
.split {{ display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 10px 0 16px; }}
.pc {{ border-radius: 10px; padding: 10px; border: 1.5px solid var(--c); }}
.pc b {{ display: block; color: var(--c); }} .pc span {{ display: block; font-size: 8.5pt; color: #555; }} .pc em {{ font-style: normal; font-weight: 700; font-size: 13pt; }}
table {{ width: 100%; border-collapse: collapse; font-size: 9pt; }}
th, td {{ text-align: left; padding: 5px 6px; border-bottom: 1px solid #eee; vertical-align: top; }}
th {{ font-size: 8pt; text-transform: uppercase; letter-spacing: .08em; color: #777; }}
td small {{ display: block; color: #888; }}
.who {{ display: inline-block; font-size: 8pt; font-weight: 700; color: #fff; background: var(--c); padding: 1px 7px; border-radius: 99px; }}
ul.keys li {{ margin-bottom: 3px; }}
kbd {{ background: #1c1c1c; color: #fff; border-radius: 4px; padding: 0 5px; font-size: 8.5pt; font-family: inherit; }}
.slide {{ break-inside: avoid; border: 1px solid #e6e0d8; border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; }}
.slide header {{ display: grid; grid-template-columns: 38px 1fr auto; gap: 10px; align-items: center; margin-bottom: 8px; }}
.slide .no {{ width: 34px; height: 34px; border-radius: 50%; background: #161412; color: #fff; display: grid; place-items: center; font-weight: 700; }}
.slide .k {{ font-size: 8pt; letter-spacing: .12em; text-transform: uppercase; color: #d9541e; font-weight: 700; }}
.slide h3 {{ margin: 0; font-size: 13pt; }}
.meta {{ display: flex; gap: 8px; font-size: 8.5pt; color: #666; align-items: center; }}
.screen {{ background: #f6f3ee; border-radius: 8px; padding: 7px 10px; font-size: 9pt; color: #444; margin-bottom: 8px; }}
.say {{ font-size: 11pt; }}
.click {{ display: inline-block; background: #d9541e; color: #fff; font-size: 7.5pt; font-weight: 700; padding: 0 6px; border-radius: 4px; letter-spacing: .06em; margin: 0 2px; }}
.illus {{ color: #888; font-style: italic; }}
.next {{ margin-top: 8px; font-size: 9.5pt; color: #11735a; }}
.tips {{ margin-top: 6px; font-size: 9.5pt; color: #555; }}
.hand {{ margin-top: 8px; font-size: 9.5pt; font-weight: 700; color: #6b3fd1; background: #f1ecff; border-radius: 6px; padding: 5px 9px; }}
.pb {{ break-before: page; }}
.qa {{ break-inside: avoid; margin-bottom: 10px; }} .qa b {{ color: #d9541e; }} .qa p {{ margin: 2px 0 0; }}
</style></head><body>
<section class="cover"><div class="eyebrow">Speaker script · Logic Legends · PVKK Degree College</div>
<h1>Ethics<br><span>of AI</span></h1><h2>What to say, when to click, who speaks</h2><p>29 slides · 8 topics · each with an analogy, a real case and a fix</p>
<div class="by">Companion to the deck in resources/index.html · Notes match the in-deck speaker notes (press T)</div></section>
<div class="stats"><div><b>{fmt(clock-120)}</b>talk, slides 1–28</div><div><b>+2:00</b>questions, slide 29</div><div><b>{fmt(clock)}</b>total</div></div>
<h2 class="sec">Who speaks when</h2>
<div class="split">{split}</div>
<p>Each presenter takes whole topics: the analogy, the real case and the fix. Replace “Presenter 1–5” with your names. Practise your handover line (shown in purple) so the switch feels smooth.</p>
<h2 class="sec">How to run the slides</h2>
<ul class="keys">
<li><kbd>→</kbd> or <kbd>Space</kbd>: next. Most slides need one or two clicks before moving on; this script marks each one with <span class="click">▶ CLICK</span>.</li>
<li><kbd>T</kbd>: show these notes on screen. <kbd>S</kbd>: speaker view with a timer (in a browser). <kbd>F</kbd>: full screen.</li>
<li>Fix slides animate on their own. Talk over the loop; you don’t need to wait for it to finish.</li>
<li>Counters and red stamps appear on the click. Pause one beat after a stamp lands: let the room read it.</li>
</ul>
<h2 class="sec pb">Running order</h2>
<table><tr><th>#</th><th>Slide</th><th>Who</th><th>Time</th><th>Starts at</th><th>Clicks</th></tr>{rows}</table>
<h2 class="sec pb">Slide by slide</h2>
{pages}
<h2 class="sec pb">Ready answers for questions</h2>
<p>Short, honest answers. It is fine to say you don’t know.</p>
{qa}
</body></html>'''
out_dir = os.path.join(ROOT, 'dist'); os.makedirs(out_dir, exist_ok=True)
html_path = os.path.join(out_dir, 'speaker-script.html'); pdf_path = os.path.join(out_dir, 'Ethics-of-AI-Speaker-Script.pdf')
open(html_path, 'w').write(doc)
subprocess.run(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--headless=new', '--no-pdf-header-footer',
                f'--print-to-pdf={pdf_path}', 'file://' + html_path], check=True, stderr=subprocess.DEVNULL)
print('Wrote', os.path.relpath(pdf_path))
