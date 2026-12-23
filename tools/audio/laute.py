#!/usr/bin/env python3
"""
Schneidet die Laute der Personen und Bosse aus den Rohaufnahmen und legt sie als public/audio/voice/<person>/<stimmung>_<n>.mp3 ab.
    python3 tools/audio/laute.py --roh <ordner> [--nur person,person]    schneiden, färben, angleichen, messen
    python3 tools/audio/laute.py --messen                                nur messen
tools/audio/laute.json nennt je Person Stimme, Regie, Färbung und Schnittmarken (Anfang in s, wahlweise [Anfang, Ende]) in <raw>.mp3; zwei Markenlisten werden einsatzgleich verschmolzen.
Messwerte stehen in tools/audio/laute.messwerte.json: Datei -> [Dauer s, Lautheit LUFS, Spitze dBTP, Stille am Anfang ms]. Braucht ffmpeg und numpy.
Lautheit K-bewertet in den lautesten 250 ms: So lange sammelt das Ohr, darum klingen kurze und lange Laute gleich laut. Alle Dateien liegen auf LEVEL, die Stimmung wiegt erst das Spiel (src/audio/utter.ts).
"""
import glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'public', 'audio', 'voice')
TARGET = os.path.join(HERE, 'laute.messwerte.json')
SR, LEVEL, PEAK = 44100, -18.0, -2.8
SHORT, LONG, LONG_BOSS = 0.34, 1.2, 1.6


def run(args, data=None):
    return subprocess.run(args, input=data, capture_output=True, check=True).stdout


def load(path):
    return np.frombuffer(run(['ffmpeg', '-nostdin', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).astype(float)


def color(x, chain):
    return np.frombuffer(run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', chain + f',aresample={SR}', '-f', 'f32le', '-ac', '1', '-'], np.r_[x, np.zeros(SR // 4)].astype('f4').tobytes()), np.float32).astype(float)


def env(x, w=441, h=110):
    c = np.r_[0, np.cumsum(np.r_[x, np.zeros(w)] ** 2)]
    i = np.arange(0, max(1, len(x)), h)
    return 10 * np.log10((c[i + w] - c[i]) / w + 1e-10)


def bounds(x, below):
    """Erster und letzter Abtastwert, der höchstens `below` dB unter dem lautesten liegt"""
    e = env(x)
    on = np.nonzero(e > e.max() - below)[0]
    return on[0] * 110, min(len(x), on[-1] * 110 + 441)


def loudness(x):
    n = len(x) + SR // 2
    f = np.fft.rfftfreq(n, 1 / SR)
    low, s = (f / 38) ** 2, (f / 1700) ** 2
    y = np.fft.irfft(np.fft.rfft(x, n) * low / (1 + low) * np.sqrt((1 + s * s * 10 ** 0.4) / (1 + s * s)), n)
    w = SR // 4
    c = np.r_[0, np.cumsum(y ** 2)]
    return -0.691 + 10 * np.log10(max((c[w:] - c[:-w]).max() / w, 1e-12))


def peak(x):
    n = len(x)
    return 20 * np.log10(np.abs(np.fft.irfft(np.fft.rfft(x), 4 * n) * 4).max() + 1e-9)


def limit(x):
    """Weiche Grenze: senkt nur die Umgebung zu hoher Spitzen"""
    top = 10 ** ((PEAK - 0.3) / 20)
    w = 221
    a = np.abs(np.pad(x, w))
    m = np.lib.stride_tricks.sliding_window_view(a, 2 * w + 1).max(1)
    g = np.convolve(np.pad(np.minimum(1, top / np.maximum(m, 1e-9)), w, mode='edge'), np.hanning(2 * w + 1) / np.hanning(2 * w + 1).sum(), 'valid')
    return x * g[:len(x)]


def cut(x, mark):
    if isinstance(mark, list):
        a, b = mark
    else:  # bis zur nächsten Lücke von 0,13 s
        e = env(x)
        t = max(e.max() - 38, -62)
        i = int(mark * SR / 110)
        a, gap, b = mark, 0, i
        while b < len(e) and gap < 52:
            gap = 0 if e[b] > t else gap + 1
            b += 1
        b = (b - gap) * 110 / SR + 0.03
    y = x[max(0, int((a - 0.03) * SR)):int((b + 0.02) * SR)]
    i, j = bounds(y, 32)
    return y[max(0, i - 130):j + 441]


def finish(y, boss):
    longest = LONG_BOSS if boss else LONG
    i, j = bounds(y, 34)
    y = y[max(0, i - 90):j]
    if len(y) / SR < SHORT:  # sehr kurze ziehen; das Ausklingen frisst wieder etwas davon
        y = color(y, f'rubberband=tempo={max(0.6, len(y) / SR / (SHORT + 0.08)):.3f}')
        i, j = bounds(y, 34)
        y = y[max(0, i - 90):j]
    loud = np.nonzero(np.abs(y) > np.abs(y).max() * 10 ** (-36 / 20))[0][0]  # der Laut setzt sofort ein
    y = y[max(0, loud - 176):][:int(longest * SR)].copy()
    out = min(len(y) // 4, int(0.12 * SR) if len(y) >= int(longest * SR) - 1 else int(0.04 * SR))
    y[:88] *= np.linspace(0, 1, 88)
    y[-out:] *= np.cos(np.linspace(0, np.pi / 2, out)) ** 2
    for _ in range(4):
        y = limit(y * 10 ** ((LEVEL - loudness(y)) / 20))
    return y


def build(name, p, raw):
    boss, chain = p.get('boss', False), ','.join(c for c in ([f"rubberband=pitch={p['pitch']}"] if p.get('pitch') else []) + [p.get('fx', '')] if c)
    a, b = load(os.path.join(raw, p['raw'] + '.mp3')), load(os.path.join(raw, p['raw2'] + '.mp3')) if 'raw2' in p else None
    folder = os.path.join(OUT, name)
    os.makedirs(folder, exist_ok=True)
    for f in glob.glob(folder + '/*.mp3'):
        os.remove(f)
    for tone, marks in p['cuts'].items():
        for i, mark in enumerate(marks):
            y = cut(a, mark)
            if b is not None:  # beide gleich laut, zugleich eingesetzt; der Längere klingt aus
                z = cut(b, p['cuts2'][tone][i])
                y, z = (v * 10 ** ((LEVEL - loudness(v)) / 20) for v in (y, z))
                n = max(len(y), len(z))
                y = np.pad(y, (0, n - len(y))) + np.pad(z, (0, n - len(z)))
            y = finish(color(y, chain) if chain else y, boss)
            run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', '-id3v2_version', '0', f'{folder}/{tone}_{i + 1}.mp3'], y.astype('f4').tobytes())


def measure(path):
    x = load(path)
    first = np.nonzero(np.abs(x) > np.abs(x).max() * 10 ** (-40 / 20))[0][0]
    return [round(len(x) / SR, 3), round(float(loudness(x)), 1), round(float(peak(x)), 1), round(first / SR * 1000, 1)]


if __name__ == '__main__':
    arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else ''
    people = json.load(open(os.path.join(HERE, 'laute.json'), encoding='utf8'))
    if '--messen' not in sys.argv:
        with ThreadPoolExecutor(3) as pool:
            list(pool.map(lambda k: build(k, people[k], arg('--roh')), [k for k in people if not arg('--nur') or k in arg('--nur').split(',')]))
    rows = {os.path.relpath(f, OUT)[:-4]: measure(f) for f in sorted(glob.glob(OUT + '/*/*.mp3'))}
    open(TARGET, 'w', encoding='utf8').write('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(v)}' for k, v in rows.items()) + '\n}\n')
    v = np.array(list(rows.values()))
    print(len(rows), 'Laute; Dauer', v[:, 0].min(), v[:, 0].max(), '; LUFS', v[:, 1].min(), v[:, 1].max(), '; Spitze', v[:, 2].max(), '; Vorlauf ms', v[:, 3].max())
