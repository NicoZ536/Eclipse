#!/usr/bin/env python3
"""
Baut neue Klänge allein aus Aufnahmen, die schon im Spiel sind: schneiden, umkehren, umstimmen, filtern, schichten, falten.
    python3 tools/audio/ableiten.py [--nur teil-des-namens]        braucht ffmpeg, numpy, scipy
Rezepte stehen in ableitungen.json: Klang -> Liste der Fassungen, je Fassung
    schichten: [Datei ohne Endung oder @Stimme (synthese.py: gerechnete Glocken, Hörner, Pfeifen, Wind, Tropfen, Vögel …), {ab: Einsatz s, von/bis: Ausschnitt s, rate, um: rückwärts, db, hp, tp: Filter in Hz, ein, aus: Blenden s, hall: eigener Anteil an der Faltung in dB}]
    hall: [Nachhall s, Anteil dB, Hochpass Hz, Tiefpass Hz]   Faltung mit einer gerechneten Antwort; kurz gewählt, den Raum gibt das Spiel dazu
    bett: true   Klangteppich eines Gebiets: 64 s stereo nach ambience/, jede Seite eigen gewürfelt, Enden überblendet
    laenge, aus: Länge und Ausblenden in s · druck: sanfte Sättigung 0..1 · schleife: Länge der Schleife in s (Enden überlappen, Punkte 0,05 s innen)
Jede Schicht wird vor dem Mischen auf gleiche Lautheit gebracht; `db` ist also ihr wirkliches Verhältnis. Das Ergebnis liegt bei −16 LUFS in 100 ms, Spitze höchstens −1,5 dBTP.
Danach: messen.py, dann node tools/audiomanifest.mjs.
"""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfiltfilt
from messen import AUDIO, HERE, SR, decode, loudest, peak
from synthese import VOICES

SFX = os.path.join(AUDIO, 'sfx')
LISTS = {}
for n in ('bestand', 'kampf', 'gegner', 'welt', 'zwischengegner', 'abgeleitet'):
    LISTS.update(json.load(open(os.path.join(HERE, 'listen', n + '.json'))))
cache = {}


def source(name, side=None):
    if name.startswith('bed_'):
        if name not in cache: cache[name] = decode(os.path.join(AUDIO, 'ambience', name + '.mp3'))
        x = cache[name]; return x[(side or 0) % len(x)], 0, None
    if name not in cache:
        x = decode(os.path.join(SFX, name + '.mp3')).mean(0)
        start = int(np.argmax(np.abs(x) > 0.004))
        base, take = name.rsplit('_', 1)
        loop = (LISTS.get(base, {}).get('schleifen') or [None] * 9)[int(take) - 1] if base in LISTS else None
        cache[name] = (x, start, loop)
    return cache[name]


def ramp(n):
    return np.sin(np.linspace(0, np.pi / 2, max(1, n))) ** 2


def filtered(x, hz, kind):
    return sosfiltfilt(butter(2, min(hz, SR * 0.45), kind, fs=SR, output='sos'), x, padlen=min(len(x) - 1, 300))


def layer(name, o, need, side=None):
    x, start, loop = (VOICES[name[1:]]({'dauer': need + 0.5, **o, 'saat': o.get('saat', 1) + 1000 * (side or 0)}), 0, None) if name[0] == '@' else source(name, side)
    rate = o.get('rate', 1)
    if loop:  # Dauerklang: so oft aneinander, wie es gebraucht wird
        a, b = int(loop[0] * SR), int(loop[1] * SR)
        body = x[a:b]
        x = np.tile(body, int(np.ceil((need * rate + 1) * SR / len(body))) + 1)[int(o.get('von', 0) * SR):][:int((need * rate + 0.2) * SR)]
    else:
        x = x[start + int(o.get('von', 0) * SR):start + int(o['bis'] * SR) if 'bis' in o else None]
    x = x.copy()
    if o.get('um'):
        x = x[::-1].copy()
    if rate != 1:
        x = resample_poly(np.pad(x, (0, 64)), 1000, int(round(rate * 1000)))
    if 'hp' in o: x = filtered(x, o['hp'], 'high')
    if 'tp' in o: x = filtered(x, o['tp'], 'low')
    fade = min(int(o.get('ein', 0.001) * SR), len(x)); x[:fade] *= ramp(fade)
    fade = min(int(o.get('aus', 0.01) * SR), len(x)); x[len(x) - fade:] *= ramp(fade)[::-1]
    return x * 10 ** ((o.get('db', 0) - 16 - loudest(x[None])) / 20)


def answer(decay, low, high, seed):
    """Rauschen mit exponentiellem Abfall, Höhen verklingen schneller"""
    n = int(decay * 1.1 * SR); t = np.arange(n) / SR; noise = np.random.default_rng(seed).standard_normal(n)
    y = filtered(noise, 1800, 'low') * np.exp(-6.91 * t / decay) + filtered(noise, 1800, 'high') * np.exp(-6.91 * t / (decay * 0.6))
    y = filtered(filtered(y, low, 'high'), high, 'low'); y[:int(0.004 * SR)] *= ramp(int(0.004 * SR)); return y / np.sqrt((y ** 2).sum())


def build(r, seed, rate):
    loop = r.get('schleife'); need = loop + 0.8 if loop else r.get('laenge', 6)
    parts = [(layer(n, o, need), o) for n, o in r['schichten']]
    size = int(need * SR) if loop else max(int(o.get('ab', 0) * SR) + len(x) for x, o in parts) + int((r['hall'][0] if 'hall' in r else 0) * SR)
    dry, send = np.zeros(size), np.zeros(size)
    for x, o in parts:
        a = int(o.get('ab', 0) * SR); x = x[:size - a]; dry[a:a + len(x)] += x; send[a:a + len(x)] += x * 10 ** (o.get('hall', 0) / 20)
    if 'druck' in r:
        k = 1 + 5 * r['druck']; top = np.abs(dry).max(); dry = np.tanh(dry / top * k) / np.tanh(k) * top
    if 'hall' in r:
        wet = fftconvolve(send, answer(r['hall'][0], r['hall'][2], r['hall'][3], seed))[:size]; dry = dry + wet * 10 ** (r['hall'][1] / 20)
    dry = filtered(dry, 60, 'high')
    if rate < SR: dry = filtered(dry, 0.42 * rate, 'low')  # was das Spiel nicht dekodiert, soll auch nicht mitgemessen werden
    if loop:
        n, over, edge = int(loop * SR), int(0.4 * SR), int(0.1 * SR); y = dry[:n].copy(); k = np.sqrt(np.linspace(0, 1, over)); y[:over] = dry[:over] * k + dry[n:n + over] * k[::-1]; dry = np.r_[y, y[:edge]]
    else:
        if 'laenge' in r: dry = dry[:int(r['laenge'] * SR)]
        live = np.nonzero(np.abs(dry) > np.abs(dry).max() * 0.003)[0]; dry = dry[live[0]:live[-1] + 1]; f = min(int(r.get('aus', 0.08) * SR), len(dry)); dry[len(dry) - f:] *= ramp(f)[::-1]
    dry *= 10 ** ((-16 - loudest(dry[None])) / 20); over = peak(dry[None]) + 2
    return dry * 10 ** (-max(0, over) / 20)


BED, SEAM = 64, 4


def bed(name, r):
    """Zwei Seiten zu 64 s; die letzten Sekunden laufen unter den Anfang, damit die Schleife keine Naht hat"""
    sides = []
    for side in (0, 1):
        y = np.zeros((BED + SEAM) * SR)
        for n, o in r['schichten']: x = layer(n, {'ein': 0.01, **o}, BED + SEAM, side); x = np.tile(x, int(np.ceil(len(y) / len(x))))[:len(y)]; y += x
        if 'hall' in r: y = y + fftconvolve(y, answer(r['hall'][0], r['hall'][2], r['hall'][3], side + 5))[:len(y)] * 10 ** (r['hall'][1] / 20)
        k = np.sin(np.linspace(0, np.pi / 2, SEAM * SR)); out = y[:BED * SR].copy(); out[:SEAM * SR] = y[:SEAM * SR] * k + y[BED * SR:] * k[::-1]; sides.append(filtered(out, 45, 'high'))
    z = np.array(sides); z *= 10 ** (-22 / 20) / np.sqrt((z ** 2).mean()); z *= min(1, 10 ** (-2 / 20) / np.abs(z).max()); path = os.path.join(AUDIO, 'ambience', name + '.mp3')
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libmp3lame', '-b:a', '96k', path], input=z.T.astype(np.float32).tobytes(), check=True); return f'{name}  Teppich'


def make(job):
    name, i, r = job
    if r.get('bett'): return bed(name, r)
    y = build(r, sum(map(ord, name)) + i, LISTS.get(name, {}).get('rate', SR)); path = os.path.join(SFX, f'{name}_{i + 1}.mp3')
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libmp3lame', '-b:a', '72k', path], input=y.astype(np.float32).tobytes(), check=True)
    z = decode(path); s = np.abs(np.fft.rfft(z[0])) ** 2; f = np.fft.rfftfreq(z.shape[1], 1 / SR); return f'{name}_{i + 1:<3} {z.shape[1] / SR:5.2f} s  {loudest(z):6.1f} LUFS  {peak(z):5.1f} dBTP  Schwerpunkt {(s * f).sum() / s.sum():5.0f} Hz  unter 350 Hz {100 * s[f < 350].sum() / s.sum():3.0f} %'


def main():
    only = sys.argv[sys.argv.index('--nur') + 1] if '--nur' in sys.argv else ''; book = json.load(open(os.path.join(HERE, 'ableitungen.json')))
    jobs = [(n, i, r) for n, takes in book.items() if only in n for i, r in enumerate(takes)]; late = [j for j in jobs if any(l[0][0] != '@' and l[0].rsplit('_', 1)[0] in book for l in j[2]['schichten'])]  # wer auf Abgeleitetem aufbaut, kommt danach
    with ProcessPoolExecutor() as pool:
        for part in ([j for j in jobs if j not in late], late):
            for line in pool.map(make, part): print(line)


if __name__ == '__main__':
    main()
