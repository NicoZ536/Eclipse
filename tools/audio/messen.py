#!/usr/bin/env python3
"""
Misst alle Klangdateien, die tools/audio/listen nennt, und schreibt tools/audio/messwerte.json: Datei -> [Dauer s, Lautheit LUFS, Spitze dBTP, Hauptton Hz oder null].
Gebietsstücke zusätzlich als `stueck:<Name>` -> Lautheit von [Bett, Bett + Schlagwerk, alles].
    python3 tools/audio/messen.py [--nur teil-des-namens]        braucht ffmpeg, numpy, scipy
Lautheit K-bewertet: Einzelklänge und Kampfschleifen in den lautesten 100 ms, Weltschleifen und Musik über die ganze Länge, Weltgrund ebenso, aber nur über 350 Hz.
Aus diesem Wert und `rel_db` der Liste rechnet das Spiel die Lautstärke; nach jedem Dateitausch neu messen.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'public', 'audio')
TARGET = os.path.join(HERE, 'messwerte.json')
SR = 48000


def decode(path):
    probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', path], capture_output=True, text=True, check=True).stdout.strip()
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-threads', '1', '-i', path, '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64).reshape(-1, int(probe.split('\n')[0].strip(','))).T


def weighted(x, highpass=None):
    """K-Bewertung im Frequenzbereich, wahlweise zusätzlich mit Hochpass zweiter Ordnung."""
    n = len(x) + SR // 4
    f = np.fft.rfftfreq(n, 1 / SR)
    low, s = (f / 38) ** 2, (f / 1700) ** 2
    h = low / (1 + low) * np.sqrt((1 + s * s * 10 ** 0.4) / (1 + s * s))
    if highpass:
        q = (f / highpass) ** 4
        h = h * q / np.sqrt(1 + q * q)
    return np.fft.irfft(np.fft.rfft(x, n) * h, n)[:len(x)]


def power(x, highpass=None):
    # Mono klingt im Spiel aus beiden Lautsprechern, zählt aber wie bei der Fertigung als ein Kanal
    return sum(weighted(c, highpass) ** 2 for c in x)


def loudest(x, seconds=0.1):
    w = int(seconds * SR)
    c = np.r_[0, np.cumsum(power(np.pad(x, ((0, 0), (0, max(0, w - x.shape[1]))))))]
    return -0.691 + 10 * np.log10(max((c[w:] - c[:-w]).max() / w, 1e-12))


def integrated(x, highpass=None):
    p, w = power(x, highpass), int(0.4 * SR)
    c, i = np.r_[0, np.cumsum(p)], np.arange(0, max(1, len(p) - w), w // 4)
    b = (c[np.minimum(i + w, len(p))] - c[i]) / w
    b = b[b > 1e-7]
    return -0.691 + 10 * np.log10(b[b > b.mean() * 0.1].mean())


def peak(x):
    return max(20 * np.log10(np.abs(resample_poly(c[i:i + SR * 20], 4, 1)).max() + 1e-9) for c in x for i in range(0, len(c), SR * 20))


def tone(x):
    """Stärkster Teilton zwischen 150 und 5000 Hz, zwischen den Stützstellen verfeinert."""
    y = x.mean(0)
    n = 1 << 17
    s = np.abs(np.fft.rfft(y * np.hanning(len(y)), n))
    f = np.fft.rfftfreq(n, 1 / SR)
    ok = np.nonzero((f > 150) & (f < 5000))[0]
    k = ok[np.argmax(s[ok])]
    a, b, c = np.log(s[k - 1:k + 2] + 1e-12)
    return round(float((k + 0.5 * (a - c) / (a - 2 * b + c)) * SR / n), 1)


def lists():
    for name in ('bestand', 'kampf', 'gegner', 'welt', 'abgeleitet', 'akzente', 'zwischengegner'):
        path = os.path.join(HERE, 'listen', f'{name}.json')
        for key, e in json.load(open(path, encoding='utf8')).items():
            for f in e['dateien']:
                kind = 'grund' if e['ladeart'] == 'strom' else 'lang' if e.get('schleife') and name == 'welt' else 'kurz'
                yield f, kind, bool(e.get('ton')) and not e.get('schleife'), None
    for key, e in json.load(open(os.path.join(HERE, 'listen', 'stuecke.json'), encoding='utf8')).items():
        for f in e['dateien']:
            yield f, 'musik', False, e['schleifen']
        if len(e['dateien']) > 1:
            yield f'stueck:{key}', 'schichten', False, (e['dateien'], e['schleifen'][0])


def layers(files, loop):
    """Bett allein, mit Schlagwerk (links), mit allem: So laut wird das Stück in den drei Zuständen."""
    bed, hits = [decode(os.path.join(AUDIO, f))[:, loop[0]:loop[1]] for f in files]
    return [round(float(integrated(bed + add)), 1) for add in (0, hits[0], hits.sum(0))]


def measure(job):
    f, kind, tonal, loops = job
    if kind == 'schichten':
        return f, layers(*loops)
    x = decode(os.path.join(AUDIO, f))
    if kind == 'musik' and loops:  # jeder Abschnitt für sich
        level = [round(float(integrated(x[:, a:b])), 1) for a, b in loops]
        level = level if len(level) > 1 else level[0]
    else:
        level = round(float(loudest(x) if kind == 'kurz' else integrated(x, 350 if kind == 'grund' else None)), 1)
    return f, [round(x.shape[1] / SR, 3), level, round(float(peak(x)), 1), tone(x) if tonal else None]


if __name__ == '__main__':
    only = sys.argv[sys.argv.index('--nur') + 1] if '--nur' in sys.argv else ''
    old = json.load(open(TARGET, encoding='utf8')) if only and os.path.exists(TARGET) else {}
    jobs = [j for j in lists() if only in j[0] or j[1] == 'schichten' and any(only in f for f in j[3][0])]  # Gebiete hängen an ihren Dateien
    with ThreadPoolExecutor(2) as pool:
        old.update(pool.map(measure, jobs))
    known = {j[0] for j in lists()}
    rows = ',\n'.join(f' {json.dumps(k)}: {json.dumps(old[k])}' for k in sorted(old) if k in known)
    open(TARGET, 'w', encoding='utf8').write('{\n' + rows + '\n}\n')
    print(len(jobs), 'Dateien gemessen,', len(old), 'verzeichnet')
