#!/usr/bin/env python3
"""
Bereitet die Aufnahmen von Kuschel und Gizmo auf: Rumpeln weg, Ränder weich, Schleifen mit Übergang, mono, 48 kHz, 96 kbit/s, ohne Metadaten.
    python3 tools/audio/kater.py <Ordner mit den WAV-Aufnahmen>        braucht ffmpeg, numpy
Der Klang selbst bleibt unangetastet: kein Umstimmen, kein Filtern, keine Verdichtung. Wie laut wer ist, steht als `rel_db` in listen/welt.json und in src/audio/cats.ts.
Danach: messen.py --nur cat_, node tools/audiomanifest.mjs.
"""
import os, subprocess, sys, wave
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'public', 'audio', 'sfx')
SR, LEAD, TAIL, PEAK = 48000, 0.05, 0.15, -3.0
SINGLE = {'cat_meow_kuschel_1': 'kuschel_miau_01', 'cat_meow_kuschel_2': 'kuschel_miau_02', 'cat_meow_kuschel_3': 'kuschel_miau_03', 'cat_meow_gizmo_1': 'gizmo_miau_01', 'cat_meow_gizmo_2': 'gizmo_miau_02',
          'cat_mew_gizmo_1': 'gizmo_miau_03', 'cat_hum_kuschel_1': 'kuschel_schnurren_kurz', 'cat_hum_gizmo_1': 'gizmo_schnurren_kurz'}
# `_small`: hellere Fassung für kleine Lautsprecher, die unter 200 Hz kaum etwas wiedergeben
LOOP = {'cat_purr_kuschel_1': 'kuschel_schnurren_loop', 'cat_purr_kuschel_small_1': 'kuschel_schnurren_loop_heller', 'cat_purr_gizmo_1': 'gizmo_schnurren_loop_natur'}


def read(path):
    with wave.open(path) as w:
        assert (w.getnchannels(), w.getsampwidth(), w.getframerate()) == (1, 2, SR), path
        return np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768


def highpass(x, hz, wrap):
    """Nullphasig im Frequenzbereich, zweite Ordnung; Schleifen bleiben dabei geschlossen."""
    n = len(x) if wrap else len(x) + SR // 2
    f = (np.fft.rfftfreq(n, 1 / SR) / hz) ** 4
    return np.fft.irfft(np.fft.rfft(x, n) * f / (1 + f), n)[:len(x)]


def edges(x, start, end):
    a, b = int(start * SR), int(end * SR)
    x = x.copy()
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


def write(name, x):
    x = x * 10 ** (PEAK / 20) / np.abs(x).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-id3v2_version', '0', '-b:a', '96k', os.path.join(OUT, f'{name}.mp3')],
                   input=x.astype('<f4').tobytes(), check=True)


if __name__ == '__main__':
    raw = sys.argv[1]
    for name, src in SINGLE.items():
        x = highpass(read(os.path.join(raw, f'{src}.wav')), 45, False)
        write(name, edges(x, 0.003, 0.03))
    for name, src in LOOP.items():
        x = highpass(read(os.path.join(raw, f'{src}.wav')), 45, True)
        write(name, np.r_[x[-int(LEAD * SR):], x, x[:int(TAIL * SR)]])
        print(name, 'Schleife', [LEAD, round(LEAD + len(x) / SR, 5)])
