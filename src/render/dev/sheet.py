"""Bilder zu einem Kontaktbogen zusammenfassen: python3 src/render/dev/sheet.py ziel.png [spalten] bild..."""
import sys
from PIL import Image
a = sys.argv[1:]; out = a.pop(0); cols = int(a.pop(0)) if a[0].isdigit() else 2
im = [Image.open(x).convert('RGB') for x in a]; w, h = im[0].size; k = min(1, 2400 / (w * cols)); w, h = int(w * k), int(h * k)
s = Image.new('RGB', (w * cols, h * -(-len(im) // cols)))
for i, x in enumerate(im): s.paste(x.resize((w, h)), (i % cols * w, i // cols * h))
s.save(out)
