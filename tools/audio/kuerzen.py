#!/usr/bin/env python3
"""
Spart Speicher ohne hörbaren Verlust. Schreibt nichts, solange `--schreiben` fehlt.
    python3 tools/audio/kuerzen.py [--schreiben]        braucht ffmpeg, numpy, scipy
1. Ausklang: Was mehr als 50 dB unter der Spitze liegt, wird an der MP3-Rahmengrenze abgeschnitten, ohne neu zu kodieren.
2. Dekodierrate (`rate` in listen/): so niedrig, dass in keinem Augenblick etwas fehlt, das über der Hörschwelle läge (Ruhe und Verdeckung
   durch den Klang selbst). Ein Anteil an der Gesamtenergie genügt nicht: 40 dB unter einem tiefen Ton ist ein Zischen noch deutlich zu hören.
Schleifen behalten ihre Länge; Kuschel und Gizmo (cat_*) bleiben, wie sie sind. Danach: messen.py, node tools/audiomanifest.mjs.
"""
import glob, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from messen import AUDIO, HERE, SR, decode

QUIET, LOST, LOUD, SPARE, WORTH = 50, 0, 72, 0.03, 0.05
# Der Browser dämpft beim Umrechnen schon unterhalb der halben Rate (gemessen an at_lift: 9 kHz bei 22 050 Hz)
USABLE = 0.36
RATES = (16000, 22050, 24000, 32000)


def bark(f): return 13 * np.arctan(.00076 * f) + 3.5 * np.arctan((f / 7500) ** 2)


def lost(x):
    """Wie weit ragt das, was eine Rate nicht trägt, über die Hörschwelle? In dB je Rate, im hellsten Augenblick. Schwelle: Ruhehörschwelle bei LOUD dB für den lautesten Augenblick
    und was der übrige Klang im selben Augenblick verdeckt (halbe Bark, 10 dB je Bark nach oben, 27 nach unten)."""
    n, f = 2048, np.fft.rfftfreq(2048, 1 / SR); w = np.hanning(n); y = np.pad(x, (n // 2, n)); k = np.floor(bark(f) * 2).astype(int); many = k.max() + 1
    p = np.array([np.bincount(k, np.abs(np.fft.rfft(y[i:i + n] * w)) ** 2, many) for i in range(0, len(x), n // 4)]); level = 10 * np.log10(p + 1e-12) + LOUD - 10 * np.log10(p.sum(1).max())
    hz = np.bincount(k, f, many) / np.maximum(1, np.bincount(k)); q = np.maximum(hz, 20) / 1000; still = 3.64 * q ** -.8 - 6.5 * np.exp(-.6 * (q - 3.3) ** 2) + 1e-3 * q ** 4; d = bark(hz)[None, :] - bark(hz)[:, None]; spread = np.where(d >= 0, -10 * d, 27 * d) - 8; out = {}
    for r in RATES:
        keep = hz <= r * USABLE; mask = np.maximum(10 * np.log10((10 ** ((level[:, keep, None] + spread[None, keep]) / 10)).sum(1) + 1e-12), still); out[r] = float((level - mask)[:, ~keep].max())
    return out


def look(job):
    f, loop = job; x = decode(os.path.join(AUDIO, f)).mean(0); e = 10 * np.log10(np.array([(x[i:i + 480] ** 2).mean() for i in range(0, len(x), 480)]) + 1e-14)
    end = (np.nonzero(e > e.max() - QUIET)[0][-1] + 1) * 0.01 + SPARE; return f, lost(x), None if loop or len(x) / SR - end < WORTH else end


def cut(f, end):
    path = os.path.join(AUDIO, f); part = path + '.neu.mp3'
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', path, '-t', f'{end:.3f}', '-c', 'copy', '-map_metadata', '-1', '-fflags', '+bitexact', part], check=True)
    a, b = decode(path), decode(part); n = min(a.shape[1], b.shape[1]) - 2400  # der letzte Rahmen blendet im Dekoder anders aus
    if np.abs(a[:, :n] - b[:, :n]).max() > 1e-4: os.remove(part); return f'{f}: Schnitt ist nicht verlustfrei, übersprungen'
    os.replace(part, path); return f'{f}: {a.shape[1] / SR:.2f} -> {b.shape[1] / SR:.2f} s'


def main():
    write = '--schreiben' in sys.argv; texts = {p: open(p, encoding='utf8').read() for p in glob.glob(os.path.join(HERE, 'listen', '*.json')) if not p.endswith('stuecke.json')}
    entries = {n: (p, e) for p, s in texts.items() for n, e in json.loads(s).items() if e['ladeart'] != 'strom' and not n.startswith('cat_')}
    with ThreadPoolExecutor(3) as pool: seen = {f: (l, end) for f, l, end in pool.map(look, [(f, bool(e.get('schleife'))) for _, e in entries.values() for f in e['dateien']])}
    for f, (_, end) in seen.items():
        if end: print(cut(f, end) if write else f'{f}: Ausklang ab {end:.2f} s')
    for n, (p, e) in entries.items():
        rate = next((r for r in RATES if r < e['rate'] and all(seen[f][0][r] < LOST for f in e['dateien'])), None)
        if not rate or e['rate'] < 24000: continue
        print(f'{n}: {e["rate"]} -> {rate} Hz'); s = texts[p]; at = re.search(rf'"{re.escape(n)}"\s*:\s*\{{', s).end(); texts[p] = s[:at] + re.sub(r'"rate"\s*:\s*\d+', f'"rate": {rate}', s[at:], count=1)
    if write:
        for p, s in texts.items(): open(p, 'w', encoding='utf8').write(s)


if __name__ == '__main__':
    main()
