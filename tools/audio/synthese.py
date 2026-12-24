"""
Gerechnete Stimmen für ableiten.py: was keine Aufnahme im Spiel hergibt und sich gut rechnen lässt. Jede bekommt die Angaben ihrer Schicht und liefert Mono bei 48 kHz.
Alles ist aus festen Startwerten gewürfelt: Derselbe Aufruf ergibt dieselbe Datei.
"""
import numpy as np
from scipy.signal import butter, sosfiltfilt

SR = 48000
TAU = 2 * np.pi


def rng(o): return np.random.default_rng(int(o.get('saat', 1)))
def clock(sec): return np.arange(int(sec * SR)) / SR
def smooth(x, hz, kind): return sosfiltfilt(butter(2, np.clip(hz, 20, SR * 0.45), kind, fs=SR, output='sos'), x, padlen=min(len(x) - 1, 300))
def attack(n, sec): k = min(n, max(1, int(sec * SR))); e = np.ones(n); e[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2; return e


def slow(r, n, sec):
    """Langsames Schwanken zwischen 0 und 1, alle `sec` ein neuer Wert"""
    k = int(n / SR / sec) + 4; p = r.random(k); at = np.arange(n) / SR / sec; i = at.astype(int); f = (1 - np.cos(np.pi * (at - i))) / 2; return p[i] * (1 - f) + p[i + 1] * f


# Teiltöne: Verhältnis, Stärke, Anteil an der Nachklingzeit
BELLS = {
    'turm': [(0.5, 0.5, 1), (1, 0.9, 0.8), (1.19, 0.8, 0.62), (1.5, 0.5, 0.5), (2, 1.2, 0.5), (2.52, 0.6, 0.34), (3.01, 0.75, 0.3), (4.17, 0.55, 0.22), (5.43, 0.4, 0.15), (6.8, 0.25, 0.1)],
    'hand': [(1, 1, 1), (2.76, 0.45, 0.42), (5.4, 0.28, 0.2), (8.93, 0.13, 0.1)],
    'glas': [(1, 1, 1), (2.32, 0.3, 0.5), (4.25, 0.2, 0.25), (6.63, 0.09, 0.12)],
    'eisen': [(1, 0.8, 1), (1.47, 0.9, 0.7), (2.09, 0.8, 0.55), (2.56, 0.6, 0.45), (3.83, 0.55, 0.3), (5.12, 0.4, 0.2), (7.3, 0.3, 0.12)],
}


def bell(o):
    """hz, klang (s bis −60 dB), art, weich (Anschlag in s), schlag (Anteil des Klöppels)"""
    r, last = rng(o), o.get('klang', 1.5); t = clock(last); y = np.zeros(len(t))
    for ratio, amp, life in BELLS[o.get('art', 'hand')]:
        f = o['hz'] * ratio * (1 + r.normal(0, 0.0015))
        if f > SR * 0.42: continue
        beat = 1 + r.uniform(0.0008, 0.0022)  # zwei fast gleiche Töne: Die Glocke schwebt
        y += amp * np.exp(-6.91 * t / (last * life)) * (np.sin(TAU * f * t + r.uniform(0, TAU)) + 0.6 * np.sin(TAU * f * beat * t + r.uniform(0, TAU)))
    knock = smooth(r.standard_normal(len(t)), min(o['hz'] * 6, 9000), 'low') * np.exp(-t / 0.006); y = y * attack(len(t), o.get('weich', 0.0015)) + knock * o.get('schlag', 0.5) * np.abs(y).max() / max(1e-9, np.abs(knock).max()); return y


def horn(o):
    """hz, dauer: Nebelhorn aus zwei verstimmten Zungen in einem Rohr; setzt an, steht und fällt am Ende ab"""
    r, sec = rng(o), o['dauer']; t = clock(sec); n = len(t); bend = 1 - 0.05 * np.exp(-t / 0.12) - 0.08 * np.clip((t - sec + 0.35) / 0.35, 0, 1) ** 2; y = np.zeros(n)
    for tune in (1, 1.007, 0.5):
        ph = TAU * np.cumsum(o['hz'] * tune * bend * (1 + 0.002 * (slow(r, n, 0.2) - 0.5))) / SR
        for k in range(1, 22): y += (0.5 if tune == 0.5 else 1) * np.sin(k * ph) / k ** 0.6 * (1 / (1 + ((o['hz'] * k - 900) / 700) ** 2) + 0.3)
    air = smooth(smooth(r.standard_normal(n), 300, 'high'), 1500, 'low') * 0.5; return (y + air) * attack(n, 0.14) * attack(n, 0.3)[::-1]


def whistle(o):
    """toene: [[Zeit, Hz] …], dauer: Pfiff mit Luftanteil"""
    r = rng(o); t = clock(o['dauer']); p = np.array(o['toene'], float); f = np.interp(t, p[:, 0], p[:, 1]) * (1 + 0.006 * np.sin(TAU * 6 * t)); ph = TAU * np.cumsum(f) / SR
    y = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph); air = smooth(smooth(r.standard_normal(len(t)), 1800, 'high'), 7000, 'low'); return (y + 0.28 * air / np.abs(air).max()) * attack(len(t), 0.02) * attack(len(t), 0.06)[::-1]


def drum(o):
    """hz, klang: Kesselpauke, Fell mit fallender Stimmung und Schlägel"""
    r, last = rng(o), o.get('klang', 1); t = clock(last); bend = 1 + 0.25 * np.exp(-t / 0.03); y = np.zeros(len(t))
    for ratio, amp, life in ((1, 1, 1), (1.5, 0.7, 0.75), (1.99, 0.5, 0.55), (2.44, 0.35, 0.4), (3.2, 0.2, 0.2), (4.6, 0.12, 0.1)): y += amp * np.sin(TAU * np.cumsum(o['hz'] * ratio * bend) / SR) * np.exp(-6.91 * t / (last * life))
    skin = smooth(r.standard_normal(len(t)), 1600, 'low') * np.exp(-t / 0.018); return y + 0.9 * skin / np.abs(skin).max()


def air(o):
    """hz: [tief, hoch] des Bands, dauer, wog: Stärke 0..1 und takt s des Auf und Ab, zug: [von, bis] verschiebt das Band über die Dauer"""
    r = rng(o); n = int(o['dauer'] * SR); x = r.standard_normal(n); lo, hi = o['hz']; low = smooth(smooth(x, lo, 'high'), (lo * hi) ** 0.5, 'low'); high = smooth(smooth(x, (lo * hi) ** 0.5, 'high'), hi, 'low'); high *= low.std() / max(1e-9, high.std()) * 0.7
    k = slow(r, n, o.get('takt', 3)); a, b = o.get('zug', [0.5, 0.5]); m = np.clip(np.linspace(a, b, n) + 0.5 * (k - 0.5), 0, 1); return (low * (1 - 0.6 * m) + high * m) * (1 - o.get('wog', 0.6) * (1 - k))


def drip(o):
    """hz, anzahl, dauer: Tropfen in stehendes Wasser, jeder mit steigendem Ton"""
    r = rng(o); n = int(o['dauer'] * SR); y = np.zeros(n + SR)
    for i in range(int(o.get('anzahl', 1))):
        a = 0 if o.get('anzahl', 1) == 1 else int(r.uniform(0, max(1, n - SR * 0.2))); t = clock(0.16); f = o['hz'] * r.uniform(0.8, 1.3) * (1 + 1.4 * t / 0.16); y[a:a + len(t)] += r.uniform(0.4, 1) * np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.028) * attack(len(t), 0.002)
    return y[:n]


def bird(o):
    """hz, anzahl, dauer, art amsel|schwirl|fledermaus|moewe: kurze Rufe aus gleitenden Tönen"""
    r, kind = rng(o), o.get('art', 'amsel'); n = int(o['dauer'] * SR); y = np.zeros(n + SR); at = 0.0
    for i in range(int(o.get('anzahl', 5))):
        if kind == 'moewe':
            sec = r.uniform(0.34, 0.5) * (1 if i else 1.5); t = clock(sec); f = o['hz'] * (1 + 0.5 * np.sin(np.pi * np.clip(t / sec, 0, 1) ** 0.6)) * r.uniform(0.95, 1.05); ph = TAU * np.cumsum(f * (1 + 0.02 * slow(r, len(t), 0.02))) / SR; v = sum(np.sin(k * ph) / k ** 0.7 * (0.4 if k == 1 else 1) for k in range(1, 7)); gap = 0.1
        elif kind == 'fledermaus': sec = 0.03; t = clock(sec); v = np.sin(TAU * np.cumsum(np.linspace(o['hz'] * 1.35, o['hz'], len(t))) / SR); gap = r.uniform(0.03, 0.09)
        else:
            sec = r.uniform(0.07, 0.24) if kind == 'amsel' else 0.05; t = clock(sec); a, b = o['hz'] * r.uniform(0.75, 1.35, 2); f = np.linspace(a, b, len(t)) + (o['hz'] * 0.06 * np.sin(TAU * r.uniform(18, 34) * t) if r.random() < 0.4 else 0); ph = TAU * np.cumsum(f) / SR; v = np.sin(ph) + 0.12 * np.sin(2 * ph); gap = r.uniform(0.03, 0.16)
        v = v * attack(len(t), min(0.012, sec / 4)) * attack(len(t), min(0.05, sec / 2))[::-1] * r.uniform(0.5, 1); a = int(at * SR)
        if a + len(v) > n: break
        y[a:a + len(v)] += v; at += sec + gap
    return y[:n]


def ratchet(o):
    """anzahl Zähne über dauer, hz: Klang der Klinke; schneller: am Ende dichter"""
    r = rng(o); n = int(o['dauer'] * SR); y = np.zeros(n + SR); k = int(o['anzahl']); u = np.linspace(0, 1, k, endpoint=False) ** (0.7 if o.get('schneller') else 1)
    for i, a in enumerate((u * n).astype(int)): v = bell({'hz': o['hz'] * r.uniform(0.94, 1.06), 'klang': 0.07, 'art': 'eisen', 'schlag': 1.5, 'saat': i}); y[a:a + len(v)] += v * r.uniform(0.6, 1)
    return y[:n]


def clatter(o):
    """anzahl Glieder über dauer, hz, laut: [Anfang, Ende]: Kette, Schlüssel, Splitter"""
    r = rng(o); n = int(o['dauer'] * SR); y = np.zeros(n + 2 * SR); lo, hi = o.get('laut', [1, 1])
    for i in range(int(o['anzahl'])):
        u = r.random() ** o.get('dicht', 1); v = bell({'hz': o['hz'] * r.uniform(0.7, 1.5), 'klang': r.uniform(0.08, o.get('klang', 0.3)), 'art': 'eisen', 'schlag': 1, 'saat': i + 7}); a = int(u * n); y[a:a + len(v)] += v * (lo + (hi - lo) * u) * r.uniform(0.4, 1)
    return y[:n + int(o.get('klang', 0.3) * SR)]


VOICES = {'glocke': bell, 'horn': horn, 'pfiff': whistle, 'pauke': drum, 'luft': air, 'tropfen': drip, 'vogel': bird, 'ratsche': ratchet, 'klirren': clatter}
