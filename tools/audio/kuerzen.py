#!/usr/bin/env python3
"""
Spart Speicher ohne hörbaren Verlust. Schreibt nichts, solange `--schreiben` fehlt.
    python3 tools/audio/kuerzen.py [--schreiben]        braucht ffmpeg, numpy, scipy
1. Ausklang: Was mehr als 50 dB unter der Spitze liegt, wird an der MP3-Rahmengrenze abgeschnitten, ohne neu zu kodieren.
2. Dekodierrate (`rate` in listen/): so niedrig, dass darüber höchstens −40 dB der gehörrichtig bewerteten Energie fehlen, im Ganzen und in jedem
   Augenblick, gemessen am lautesten.
Schleifen behalten ihre Länge; Kuschel und Gizmo (cat_*) bleiben, wie sie sind. Danach: messen.py, node tools/audiomanifest.mjs.
"""
import glob, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from messen import AUDIO, HERE, SR, decode

QUIET, LOST, SPARE, WORTH = 50, -40, 0.03, 0.05
# Der Browser dämpft beim Umrechnen schon unterhalb der halben Rate (gemessen an at_lift: 9 kHz bei 22 050 Hz)
USABLE = 0.36
# Tiefe Dauertöne, die immer unter Musik und Kampf liegen: Bei ihnen darf oben etwas mehr fehlen
GROUND, LOST_GROUND = re.compile(r'eclipse_bed$|ak_(ton|puls)_'), -30
RATES = (16000, 22050, 24000, 32000)


def lost(x):
    """Anteil der Energie oberhalb dessen, was eine Rate trägt, in dB je Rate; A-bewertet. Der hellste Augenblick zählt gegen den lautesten, sonst ginge ein kurzes Zischen im Mittel unter"""
    n, f = 2048, np.fft.rfftfreq(2048, 1 / SR); q = f ** 2; w = np.hanning(n); y = np.pad(x, (0, n))
    a = (12194 ** 2 * q ** 2) / ((q + 20.6 ** 2) * np.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2) + 1e-9)
    p = np.array([np.abs(np.fft.rfft(y[i:i + n] * w)) ** 2 for i in range(0, len(x), n // 2)]) * a ** 2; top = p.sum(1).max()
    return {r: float(10 * np.log10(max(p[:, f > r * USABLE].sum() / p.sum(), p[:, f > r * USABLE].sum(1).max() / top) + 1e-20)) for r in RATES}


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
        rate = next((r for r in RATES if r < e['rate'] and all(seen[f][0][r] < (LOST_GROUND if GROUND.match(n) else LOST) for f in e['dateien'])), None)
        if not rate or e['rate'] < 24000: continue
        print(f'{n}: {e["rate"]} -> {rate} Hz'); s = texts[p]; at = re.search(rf'"{re.escape(n)}"\s*:\s*\{{', s).end(); texts[p] = s[:at] + re.sub(r'"rate"\s*:\s*\d+', f'"rate": {rate}', s[at:], count=1)
    if write:
        for p, s in texts.items(): open(p, 'w', encoding='utf8').write(s)


if __name__ == '__main__':
    main()
