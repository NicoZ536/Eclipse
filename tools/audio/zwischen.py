#!/usr/bin/env python3
"""
Baut die Laute und Klänge der fünf Zwischengegner aus vorhandenen Aufnahmen (public/audio/sfx) und errechneten Stimmbändern. Kein Dienst, kein Zufall: Jeder Lauf ergibt dasselbe.
    python3 tools/audio/zwischen.py        schreibt public/audio/sfx/mb_*.mp3 und tools/audio/listen/zwischengegner.json; braucht ffmpeg und numpy
Danach: messen.py --nur mb_ und node tools/audiomanifest.mjs.
Jede Figur hat einen eigenen Stoff statt einer Kehle: Rabenjäger krächzt aus gedehnten Rabenrufen, die Hauptfrau ruft im Helm, der Oberpriester ist ein Chor unter Wasser,
der Schmied keucht mit Blasebalg, beim Kettenmeister formen rasselnde Ketten die Silben.
"""
import json, os, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SFX = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'public', 'audio', 'sfx')
LIST = os.path.join(HERE, 'listen', 'zwischengegner.json')
SR, LEVEL, PEAK = 48000, -16.5, -2.0
FFT, HOP = 1024, 256
# Hohlräume des Munds in Hz
VOWEL = {'a': (730, 1090, 2440), 'o': (570, 840, 2410), 'u': (300, 870, 2240), 'e': (530, 1840, 2480), 'i': (270, 2290, 3010), 'ö': (430, 1500, 2300)}
rng = np.random.default_rng(1)


# ------------------------------------------------------------ Werkzeug
def load(name):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(SFX, name + '.mp3'), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    return x / (np.abs(x).max() + 1e-9)


def speed(x, k):
    """Schneller und höher (k > 1) oder langsamer und tiefer"""
    return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)


def fit(x, n):
    """Auf n Werte bringen: kürzen oder mit Überblendung wiederholen"""
    while len(x) < n:
        w = min(len(x) // 3, 2400)
        r = np.linspace(0, 1, w)
        x = np.r_[x[:-w], x[-w:] * (1 - r) + x[:w] * r, x[w:]]
    return x[:n]


def band(x, lo=None, hi=None, order=3):
    s, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR)
    if lo:
        q = (f / lo) ** (2 * order)
        s = s * np.sqrt(q / (1 + q))
    if hi:
        s = s / np.sqrt(1 + (f / hi) ** (2 * order))
    return np.fft.irfft(s, len(x))


def shape(n, attack, release, curve=1.6):
    a, r = int(attack * SR), int(release * SR)
    e = np.ones(n)
    a, r = min(a, n // 2), min(r, n - 1)
    e[:a] *= np.linspace(0, 1, a) ** 0.7
    e[-r:] *= np.linspace(1, 0, r) ** curve
    return e


def comb(x, ms, feed, wet=0.6):
    """Kurzes Echo in einem Hohlkörper: Helm, Röhre, Becken"""
    d = int(ms * SR / 1000)
    y = np.r_[x, np.zeros(int(0.12 * SR))]
    out = y.copy()
    for i in range(d, len(y), d):
        j = min(d, len(y) - i)
        out[i:i + j] += feed * out[i - d:i - d + j]
    return y * (1 - wet) + out * wet


def lay(parts):
    """Schichten: (Einsatz in s, Pegel, Klang)"""
    n = max(int(t * SR) + len(x) for t, _, x in parts)
    y = np.zeros(n)
    for t, g, x in parts:
        i = int(t * SR)
        y[i:i + len(x)] += g * x / (np.abs(x).max() + 1e-9)
    return y


def cords(f0, n, rough, sub=0.0):
    """Stimmbänder: Impulse mit Zittern, `sub` = jeder zweite Schlag schwächer (Knarren)"""
    f = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(f0)), f0)
    slow = np.interp(np.arange(n), np.arange(0, n + 480, 480), rng.normal(0, 1, n // 480 + 2)[: len(np.arange(0, n + 480, 480))])
    ph = np.cumsum(f * (1 + rough * slow) / SR)
    saw = 2 * (ph % 1) - 1
    return np.diff(saw ** 3, prepend=0) * 0.6 + saw * 0.35 * (1 - sub * (np.floor(ph) % 2))


def mouth(x, vowels, size, width=1.0, air=0.05):
    """Formt aus einem beliebigen Klang Silben: Der Klang ist die Kehle, `vowels` wandern über seine Länge. size > 1 = kleiner Kopf."""
    n = len(x)
    y = np.pad(x, FFT)
    f, win = np.fft.rfftfreq(FFT, 1 / SR), np.hanning(FFT)
    spots = np.array([VOWEL[v] for v in vowels], float) * size
    out, norm = np.zeros(len(y) + FFT), np.zeros(len(y) + FFT)
    for i in range(0, len(y) - FFT, HOP):
        u = min(1, max(0, (i - FFT / 2) / n)) * (len(spots) - 1)
        k = min(int(u), max(0, len(spots) - 2))
        p = spots[k] if len(spots) == 1 else spots[k] * (1 - (u - k)) + spots[k + 1] * (u - k)
        g = air + sum(a * np.exp(-0.5 * ((f - c) / (w * width)) ** 2) for c, w, a in zip(p, (90, 130, 220), (1, 0.75, 0.45)))
        out[i:i + FFT] += np.fft.irfft(np.fft.rfft(y[i:i + FFT] * win) * g) * win
        norm[i:i + FFT] += win ** 2
    return (out / np.maximum(norm, 1e-3))[FFT:FFT + n]


def weighted(x):
    n = len(x) + SR // 4
    f = np.fft.rfftfreq(n, 1 / SR)
    low, s = (f / 38) ** 2, (f / 1700) ** 2
    return np.fft.irfft(np.fft.rfft(x, n) * low / (1 + low) * np.sqrt((1 + s * s * 10 ** 0.4) / (1 + s * s)), n)[:len(x)]


def loudness(x):
    w = SR // 10
    c = np.r_[0, np.cumsum(weighted(np.pad(x, (0, max(0, w - len(x))))) ** 2)]
    return -0.691 + 10 * np.log10(max((c[w:] - c[:-w]).max() / w, 1e-12))


def limit(x):
    top, w = 10 ** ((PEAK - 0.8) / 20), 240
    m = np.lib.stride_tricks.sliding_window_view(np.abs(np.pad(x, w)), 2 * w + 1).max(1)
    win = np.hanning(2 * w + 1)
    return x * np.convolve(np.pad(np.minimum(1, top / np.maximum(m, 1e-9)), w, mode='edge'), win / win.sum(), 'valid')[:len(x)]


def finish(x):
    x = band(x, 45)
    on = np.nonzero(np.abs(x) > np.abs(x).max() * 10 ** (-38 / 20))[0]
    x = x[max(0, on[0] - 96):on[-1] + 1].copy()
    x[:96] *= np.linspace(0, 1, 96)
    tail = min(len(x) // 4, int(0.06 * SR))
    x[-tail:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
    for _ in range(4):
        x = limit(x * 10 ** ((LEVEL - loudness(x)) / 20))
    return x


# ------------------------------------------------------------ Kehlen: (Dauer, Tonlage von/bis, Silbe) -> Klang
def raven(dur, f0, vowels):
    n = int(dur * SR)
    caw = fit(speed(CAW[raven.i % len(CAW)], 0.8 * f0[0] / 90), n)
    raven.i += 1
    rattle = 0.45 + 0.55 * (np.sin(2 * np.pi * np.cumsum(np.linspace(44, 30, n)) / SR) > -0.2)
    x = mouth(cords([f * 1.45 for f in f0], n, 0.07, 0.8) + 0.9 * caw, vowels, 1.42, 1.1) * rattle
    return lay([(0, 0.5, band(rng.normal(0, 1, 900), 1800) * np.linspace(1, 0, 900)), (0.012, 1, np.tanh(2 * x / np.abs(x).max()) * shape(n, 0.012, dur * 0.5)), (0, 0.6, band(caw, 900) * shape(n, 0.02, dur * 0.6))])


raven.i = 0


def captain(dur, f0, vowels):
    n = int(dur * SR)
    x = mouth(cords(f0, n, 0.012) + 0.1 * rng.normal(0, 1, n), vowels, 1.17) * shape(n, 0.014, dur * 0.4)
    x = band(np.tanh(2.2 * x / np.abs(x).max()), 380, 4200)
    return comb(comb(x, 2.3, 0.62, 0.7), 5.1, 0.5, 0.5)


def priest(dur, f0, vowels):
    n = int(dur * SR)
    f = np.array(f0)
    choir = sum(g * cords(f * k, n, 0.008) for k, g in ((1, 1), (1.004, 0.8), (1.4983, 0.7), (2.006, 0.5)))
    x = mouth(choir, vowels, 0.95, 1.2, 0.02) * (0.72 + 0.28 * np.sin(2 * np.pi * 5.3 * np.arange(n) / SR))
    bubbles = fit(speed(GURGLE, 0.8), n)
    wobble = np.abs(np.convolve(np.abs(bubbles), np.ones(960) / 960, 'same'))
    x = x / np.abs(x).max() * (0.45 + 0.8 * wobble / wobble.max())
    return comb(band(lay([(0, 1, x), (0, 0.5, bubbles)])[:n] * shape(n, min(0.09, dur / 4), dur * 0.45), 70, 1900, 2), 23, 0.45, 0.5)


def smith(dur, f0, vowels):
    n = int(dur * SR)
    growl = fit(speed(GIANT[smith.i % len(GIANT)], 0.72), n)
    smith.i += 1
    x = mouth(cords(f0, n, 0.025, 0.5) + 0.4 * growl, vowels, 0.72, 0.8, 0.01)
    wheeze = band(fit(BELLOWS[int(0.1 * SR):], n), 900, 5200)
    return lay([(0, 1, np.tanh(2 * x / np.abs(x).max()) * shape(n, 0.03, dur * 0.5)), (0, 0.2, wheeze * shape(n, 0.02, dur * 0.7)), (0, 0.5, band(growl, None, 220) * shape(n, 0.02, dur * 0.5))])


smith.i = 0


def master(dur, f0, vowels):
    n = int(dur * SR)
    i = int(master.at * SR) % (len(CHAIN) - n - 1)
    master.at += 0.77
    c = CHAIN[i:i + n]
    level = np.sqrt(np.convolve(c ** 2, np.ones(1200) / 1200, 'same')) + 0.02
    flat = np.diff(c / level, prepend=0)  # gleichmäßiges Rasseln, damit die Silbe die Lautstärke bestimmt
    flat /= flat.std()
    x = mouth(flat + 0.5 * cords(f0, n, 0.02) / 0.3, vowels, 1.0, 0.75, 0.015)
    return comb(x * shape(n, 0.02, dur * 0.35), 1.31, 0.72, 0.5)


master.at = 0.4


def say(throat, syllables, extra=()):
    """syllables: (Einsatz, Dauer, [Tonlage…], Selbstlaute, Pegel)"""
    return lay([(t, g, throat(d, f, v)) for t, d, f, v, g in syllables] + [(t, g, x) for t, g, x in extra])


CAW = [load(f'sig_ravens_{i}') for i in (1,)]
CAW = [CAW[0][int(a * SR):int(a * SR) + int(0.42 * SR)] for a in (0.02, 0.42, 0.86)]
GURGLE, BELLOWS, CHAIN = load('do_gurgle_1'), load('at_bellows_1'), load('em_chain_1')
GIANT = [load(f'en_giant_hurt_{i}') for i in (1, 2)]
BREAK, CLANK, HAMMER, THROW, SLAB = load('chain_break_1'), load('hit_metal_1'), load('forge_hammer_1'), load('sp_throw_1'), load('fg_slab_1')


def wings(seconds, beats, k=1.0):
    """Flügelschläge: tiefer Luftstoß und trockenes Federrascheln je Schlag"""
    parts = []
    for i in range(int(seconds * beats)):
        n = int(0.075 * SR)
        air = rng.normal(0, 1, n) * np.sin(np.linspace(0, np.pi, n)) ** 2
        parts += [(i / beats + rng.uniform(0, 0.012), 0.9 * rng.uniform(0.7, 1), band(air, 140 * k, 720 * k)), (i / beats + 0.02, 0.28, band(air, 2600, 7000))]
    return lay(parts)


def links(times, base=1.0):
    """Einzelne Kettenglieder schlagen aneinander"""
    return lay([(t, rng.uniform(0.5, 1), band(speed(CLANK, base * rng.uniform(1.3, 2.1))[:int(0.09 * SR)], 900) * shape(int(min(0.09 * SR, len(speed(CLANK, base * 2.1)))), 0.001, 0.07)[:int(0.09 * SR)]) for t in times])


def spring():
    """Feder des Fangeisens: angerissener Stahl, der schnell absackt"""
    n = int(0.34 * SR)
    t = np.arange(n) / SR
    f = 210 + 900 * np.exp(-t * 38)
    return sum(g * np.sin(2 * np.pi * np.cumsum(f * k) / SR) for k, g in ((1, 1), (2.76, 0.6), (5.4, 0.35))) * np.exp(-t * 13)


def sounds():
    h = lambda *p: list(p)
    yield 'mb_raven_intro', 'Rabenjäger tritt auf', 3, [say(raven, h((0, 0.3, [92, 80], 'ao', 0.8), (0.36, 0.26, [98, 84], 'ao', 0.8), (0.72, 0.62, [104, 62], 'aoö', 1)), [(0.1, 0.35, wings(1.2, 9))])]
    yield 'mb_raven_attack', 'Rabenjäger greift an', -2, [say(raven, h((0, 0.3, [100, 124], 'öa', 1))), say(raven, h((0, 0.16, [96, 100], 'a', 0.7), (0.19, 0.27, [112, 88], 'ao', 1))), say(raven, h((0, 0.38, [84, 116, 90], 'oao', 1)))]
    yield 'mb_raven_hurt', 'Rabenjäger wird schwer getroffen', -4, [say(raven, h((0, 0.28, [130, 92], 'ao', 1))), say(raven, h((0, 0.3, [138, 78], 'aö', 1)))]
    yield 'mb_raven_turn', 'Rabenjäger: Wendung', 4, [say(raven, h((0, 0.3, [90, 112], 'oa', 0.8), (0.3, 0.32, [108, 128], 'a', 0.9), (0.64, 0.8, [136, 74], 'aaö', 1)), [(0, 0.55, wings(1.6, 13))])]
    yield 'mb_raven_death', 'Rabenjäger fällt', 3, [say(raven, h((0, 0.5, [112, 66], 'ao', 1), (0.62, 0.42, [74, 52], 'oö', 0.6), (1.14, 0.5, [58, 38], 'öu', 0.4)), [(0.5, 0.3, wings(1.2, 7))])]

    yield 'mb_captain_intro', 'Mauerhauptfrau tritt auf', 3, [say(captain, h((0, 0.24, [262, 250], 'a', 1), (0.34, 0.52, [330, 286], 'ae', 1)), [(0.0, 0.3, speed(CLANK, 0.62)), (0.34, 0.35, speed(SLAB, 0.8)[:SR // 2])])]
    yield 'mb_captain_attack', 'Mauerhauptfrau greift an', -2, [say(captain, h((0, 0.22, [290, 330], 'ea', 1))), say(captain, h((0, 0.3, [262, 312], 'öa', 1))), say(captain, h((0, 0.13, [300, 310], 'e', 0.8), (0.16, 0.2, [342, 300], 'a', 1)))]
    yield 'mb_captain_hurt', 'Mauerhauptfrau wird schwer getroffen', -4, [say(captain, h((0, 0.22, [370, 290], 'ea', 1))), say(captain, h((0, 0.27, [350, 250], 'aö', 1)))]
    yield 'mb_captain_turn', 'Mauerhauptfrau: Wendung', 4, [say(captain, h((0, 0.18, [294, 300], 'a', 0.9), (0.24, 0.18, [294, 300], 'a', 0.9), (0.48, 0.74, [350, 440, 392], 'aea', 1)), [(0, 0.35, speed(CLANK, 0.55)), (0.48, 0.4, speed(CLANK, 0.48))])]
    yield 'mb_captain_death', 'Mauerhauptfrau fällt', 3, [say(captain, h((0, 0.36, [330, 240], 'aö', 1), (0.5, 0.7, [290, 210], 'aea', 0.6)), [(0.9, 0.4, speed(CLANK, 0.5)), (0.98, 0.35, speed(SLAB, 0.7)[:SR // 2])])]

    yield 'mb_priest_intro', 'Oberpriester tritt auf', 3, [say(priest, h((0, 1.5, [98, 110, 98], 'uou', 1)))]
    yield 'mb_priest_attack', 'Oberpriester greift an', -2, [say(priest, h((0, 0.46, [110, 124], 'uo', 1))), say(priest, h((0, 0.52, [98, 131], 'oa', 1))), say(priest, h((0, 0.5, [124, 104], 'ou', 1)))]
    yield 'mb_priest_hurt', 'Oberpriester wird schwer getroffen', -4, [say(priest, h((0, 0.34, [165, 110], 'ou', 1))), say(priest, h((0, 0.4, [147, 92], 'au', 1)))]
    yield 'mb_priest_turn', 'Oberpriester: Wendung', 4, [say(priest, h((0, 0.7, [98, 110], 'uo', 0.7), (0.5, 1.2, [131, 165, 147], 'oao', 1)), [(0.45, 0.5, speed(GURGLE, 0.55))])]
    yield 'mb_priest_death', 'Oberpriester fällt', 3, [say(priest, h((0, 0.9, [131, 98], 'ao', 1), (0.8, 1.1, [92, 55], 'ouu', 0.7)), [(0.9, 0.6, speed(GURGLE, 0.7))])]

    yield 'mb_smith_intro', 'Kettenschmied tritt auf', 3, [say(smith, h((0, 0.46, [54, 62], 'uo', 0.6), (0.56, 0.86, [74, 52], 'oa', 1)), [(0, 0.4, speed(BELLOWS, 1.5)[:SR // 2]), (0.56, 0.4, speed(HAMMER, 0.7))])]
    yield 'mb_smith_attack', 'Kettenschmied greift an', -2, [say(smith, h((0, 0.4, [60, 84], 'oa', 1))), say(smith, h((0, 0.46, [54, 76], 'ao', 1))), say(smith, h((0, 0.16, [66, 70], 'o', 0.6), (0.2, 0.36, [82, 58], 'ao', 1)))]
    yield 'mb_smith_hurt', 'Kettenschmied wird schwer getroffen', -4, [say(smith, h((0, 0.36, [92, 58], 'ao', 1))), say(smith, h((0, 0.42, [80, 50], 'ao', 1)))]
    yield 'mb_smith_turn', 'Kettenschmied: Wendung', 4, [say(smith, h((0, 0.5, [54, 72], 'uo', 0.7), (0.46, 1.1, [80, 98, 70], 'oao', 1)), [(0.0, 0.45, speed(HAMMER, 0.62)), (0.46, 0.5, speed(HAMMER, 0.5))])]
    yield 'mb_smith_death', 'Kettenschmied fällt', 3, [say(smith, h((0, 0.7, [84, 54], 'ao', 1), (0.84, 0.9, [54, 36], 'ouu', 0.6)), [(0.8, 0.5, speed(BELLOWS, 0.8)[:SR]), (1.3, 0.35, speed(HAMMER, 0.45))])]

    yield 'mb_master_intro', 'Kettenmeister tritt auf', 3, [say(master, h((0, 0.2, [88, 88], 'i', 0.7), (0.24, 0.2, [88, 86], 'e', 0.8), (0.48, 0.2, [84, 84], 'i', 0.8), (0.74, 0.62, [92, 74], 'eaö', 1)))]
    yield 'mb_master_attack', 'Kettenmeister greift an', -2, [say(master, h((0, 0.3, [92, 110], 'ia', 1))), say(master, h((0, 0.14, [88, 88], 'e', 0.7), (0.17, 0.26, [100, 88], 'ae', 1))), say(master, h((0, 0.36, [80, 104], 'öi', 1)))]
    yield 'mb_master_hurt', 'Kettenmeister wird schwer getroffen', -4, [say(master, h((0, 0.24, [140, 92], 'ie', 1))), say(master, h((0, 0.3, [124, 80], 'ei', 1)))]
    yield 'mb_master_turn', 'Kettenmeister: Wendung', 4, [say(master, h((0, 0.18, [88, 92], 'i', 0.7), (0.2, 0.18, [94, 98], 'i', 0.8), (0.4, 0.18, [100, 104], 'e', 0.9), (0.6, 0.86, [116, 124, 82], 'eie', 1)), [(0.6, 0.5, speed(BREAK, 0.62))])]
    yield 'mb_master_death', 'Kettenmeister fällt', 3, [say(master, h((0, 0.42, [104, 80], 'ae', 1), (0.5, 0.36, [80, 66], 'eö', 0.7), (0.94, 0.7, [66, 44], 'öu', 0.5)), [(0.9, 0.55, speed(BREAK, 0.72))])]

    yield 'mb_snare_set', 'Fangeisen klappt auf und rastet ein', -3, [lay([(0, 0.5, band(speed(CLANK, 0.9)[:int(0.12 * SR)], 500)), (0.05, 0.4, spring()[:int(0.1 * SR)][::-1]), (0.15, 1, speed(CLANK, 1.45)[:int(0.14 * SR)])]), lay([(0, 0.5, band(speed(CLANK, 1.05)[:int(0.12 * SR)], 500)), (0.17, 1, speed(CLANK, 1.6)[:int(0.14 * SR)])])]
    yield 'mb_snare_snap', 'Fangeisen schnappt zu', 4, [lay([(0, 0.7, spring()), (0.028, 1, speed(CLANK, 0.72)), (0.034, 0.9, speed(CLANK, 1.17)), (0.03, 0.7, band(speed(SLAB, 1.3)[:int(0.2 * SR)], None, 500))]), lay([(0, 0.7, spring()), (0.022, 1, speed(CLANK, 0.66)), (0.03, 0.9, speed(CLANK, 1.08)), (0.026, 0.7, band(speed(SLAB, 1.2)[:int(0.2 * SR)], None, 500))])]
    flight = lambda k, order: lay([(0, 0.8, wings(0.8, 15, k)), (0.02, 0.5, wings(0.76, 12.4, k * 1.3)), *((0.05 + i * 0.17, 0.5 - i * 0.1, band(speed(CAW[j], 1.05 + 0.12 * i)[:int(0.22 * SR)], 600) * shape(int(min(0.22 * SR, len(speed(CAW[j], 1.05 + 0.12 * i)))), 0.01, 0.12)[:int(0.22 * SR)]) for i, j in enumerate(order))])
    yield 'mb_ravens_dive', 'Raben stürzen eine Bahn entlang', 1, [flight(1.0, (0, 2, 1)), flight(1.12, (1, 0, 2))]
    yield 'mb_chain_hit', 'Kette schlägt auf den Boden', 2, [lay([(0, 1, band(speed(SLAB, s)[:int(0.3 * SR)], None, 420)), (0.004, 0.8, speed(BREAK, k)[:int(0.4 * SR)] * shape(int(0.4 * SR), 0.001, 0.32)), (0.05, 0.45, links(np.cumsum(rng.uniform(0.022, 0.05, 9))))]) for s, k in ((0.9, 0.86), (1.0, 0.95), (0.8, 0.78))]
    rush = np.cumsum(np.linspace(0.05, 0.016, 13))
    yield 'mb_hook_throw', 'Haken fliegt an der Kette hinaus und reißt zurück', 3, [lay([(0, 0.9, band(speed(THROW, 0.62), 160)), (0.03, 0.7, links(rush, b)), (rush[-1] + 0.05, 1, speed(CLANK, c)), (rush[-1] + 0.05, 0.6, speed(BREAK, 1.3)[:int(0.25 * SR)] * shape(int(0.25 * SR), 0.001, 0.2))]) for b, c in ((1.0, 0.8), (0.92, 0.72))]


if __name__ == '__main__':
    out = {}
    for name, use, level, takes in sounds():
        files = []
        for i, x in enumerate(takes):
            f = f'{name}_{i + 1}.mp3'
            x = finish(x)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', '-id3v2_version', '0', os.path.join(SFX, f)], input=x.astype('f4').tobytes(), check=True)
            files.append('sfx/' + f)
        who = name.split('_')[1]
        owner = {'raven': 'raven_hunter', 'captain': 'wall_captain', 'priest': 'high_priest', 'smith': 'chain_smith', 'master': 'chain_master', 'snare': 'raven_hunter', 'ravens': 'raven_hunter', 'chain': 'chain_master', 'hook': 'chain_smith'}[who]
        out[name] = {'zweck': use, 'ausloeser': 'src/audio/midbosses.ts', 'block': 'B', 'paket': f'fam:{owner}', 'ladeart': 'bedarf', 'rate': 32000, 'rel_db': level, 'bau': 'tools/audio/zwischen.py', 'dateien': files}
    with open(LIST, 'w', encoding='utf8') as f:
        f.write('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in out.items()) + '\n}\n')
    print(len(out), 'Klänge,', sum(len(v['dateien']) for v in out.values()), 'Dateien')
