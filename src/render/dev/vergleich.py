"""Vergleicht zwei Ordner aus vergleich.mjs: mittlere, 99,9-%- und größte Abweichung je Bild (0..255), Anteil geänderter Bildpunkte; auf Wunsch ein Bogen vorher | nachher | Unterschied x8."""
import glob, os, sys
import numpy as np
from PIL import Image
a, b = sys.argv[1:3]; rows = []
for f in sorted(glob.glob(f'{a}/*.png')):
    n = os.path.basename(f); g = f'{b}/{n}'
    if not os.path.exists(g): print(f'{n:28} fehlt'); continue
    x, y = (np.asarray(Image.open(p).convert('RGB')).astype(int) for p in (f, g)); d = np.abs(x - y); m = d.max(2)
    print(f'{n:28} mittel {d.mean():6.3f}  p99.9 {np.percentile(m, 99.9):5.0f}  max {m.max():3d}  >8: {(m > 8).mean() * 100:6.3f} %'); rows += [(x, y, np.clip(d * 8, 0, 255))] if len(sys.argv) > 3 else []
if len(sys.argv) > 3 and rows:
    h, w = rows[0][0].shape[:2]; s = Image.new('RGB', (w // 2 * 3, h // 2 * len(rows)))
    for j, r in enumerate(rows):
        for i, q in enumerate(r): s.paste(Image.fromarray(q.astype('uint8')).resize((w // 2, h // 2)), (i * (w // 2), j * (h // 2)))
    s.save(sys.argv[3])
