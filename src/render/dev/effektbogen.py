"""Setzt die Bilder aus effektbogen.mjs zusammen: python3 src/render/dev/effektbogen.py ziel.jpg <ordner> <wer> [breite je Bild] [--gegen <ordner vorher>] [--nur a,b]. Mit --gegen steht je Angriff erst vorher, dann nachher."""
import glob, os, sys
from PIL import Image, ImageDraw
a = sys.argv[1:]
def take(n):
    if '--' + n in a: i = a.index('--' + n); v = a[i + 1]; del a[i:i + 2]; return v
old, only = take('gegen'), take('nur'); out, new, who = a[:3]; W = int(a[3]) if len(a) > 3 else 300
rows = []
for w in who.split(','):
    names = sorted({os.path.basename(f)[len(w) + 1:-6] for f in glob.glob(f'{new}/{w}-*-0.jpg')}, key=lambda n: ({'intro': 1, 'phase': 2, 'death': 3}.get(n, 0), n))
    for n in names:
        if only and n not in only.split(','): continue
        for d, tag in ([(old, 'vorher')] if old else []) + [(new, 'nachher' if old else '')]:
            f = [f'{d}/{w}-{n}-{i}.jpg' for i in range(6)]
            if os.path.exists(f[0]): rows.append((f'{w} {n} {tag}', f))
im = Image.open(rows[0][1][0]); H = round(W * 0.72); s = Image.new('RGB', (W * 6, H * len(rows)))
for y, (t, f) in enumerate(rows):
    for x, p in enumerate(f):
        q = Image.open(p); w, h = q.size; k = min(w / W, h / H) * 0.86; cw, ch = W * k, H * k; cx, cy = w * 0.47, h * 0.45; s.paste(q.crop((int(cx - cw / 2), int(cy - ch / 2), int(cx + cw / 2), int(cy + ch / 2))).resize((W, H)), (x * W, y * H))
    ImageDraw.Draw(s).text((5, y * H + 4), t, fill=(255, 240, 200), stroke_width=2, stroke_fill=(20, 12, 30))
s.save(out, quality=72, optimize=True, progressive=True)
