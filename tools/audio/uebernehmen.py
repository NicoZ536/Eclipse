#!/usr/bin/env python3
"""
Übernimmt fertige Klänge aus einem Werkstattordner ins Spiel und schreibt die Klanglisten unter tools/audio/listen neu.
    python3 tools/audio/uebernehmen.py <Werkstatt>        braucht nur Python
Der Werkstattordner enthält kampf/gegner/welt/musik.json (Bestellung), dieselben als .done.json (Fertigung), voice.done.json und out/.
    python3 tools/audio/uebernehmen.py <Werkstatt> --musik <Satz>
Nur einzelne Musikstücke und Akzente aus <Satz>.done.json und out/<Satz>/ (samt uebergaenge.json); alles andere bleibt, Raten vorhandener Akzente auch.
Danach: messen.py (Pegel aller Dateien), node tools/audiomanifest.mjs (Verzeichnis für das Spiel).
"""
import json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'public', 'audio')
BOSSES = ('hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart')

# Kein Zufall in der Tonhöhe: Diese Klänge haben einen Ton, den man wiedererkennt oder der zur Musik passen muss.
TONAL = {'pr_gold', 'pr_hit', 'pd_chime', 'tl_kill', 'drop_rare', 'drop_epic', 'drop_legendary', 'drop_mythic', 'ult_ready', 'sy_coop', 'low_hp', 'eh_beat', 'expose_in'}
# Höhenreiche Klänge: Mit der bestellten Rate gingen beim Abspielen hörbar Höhen verloren (gemessen mit e2e/audio.mjs pegel)
RATE = {'coin_up': 48000, 'chest_burst': 48000, 'hs_hoof_w': 48000, 'cs_arcanist': 32000, 'bd_low': 32000, 'sc_citadel_near': 48000, **{f'sc_{g}_near': 32000 for g in ('hub', 'woods', 'valtheris', 'sanctum', 'ashlands')}}
# Akzente mit hellen Anteilen, die 16 kHz hörbar beschneiden würde
ACCENT_RATE = {'ak_elite': 24000, 'ak_geraeumt': 32000, 'ak_hinterhalt': 32000, 'ak_welle': 32000}
# Ein Puls folgt dem Tempo seines Gebiets: Zwei Gebiete in einer Tonart haben je einen eigenen
REGION_KEY = {'sanctum': 'g', 'valtheris': 'g'}
# Zerlegung der Arbeit (docs/SOUNDDESIGN.md, 11): wer den Klang auslöst
BLOCK = {'kampf': 'B', 'gegner': 'B', 'welt': 'C', 'musik': 'D'}


def load(shop, name):
    with open(os.path.join(shop, name), encoding='utf8') as f:
        return json.load(f)


def write(path, data):
    """Je Klang eine Zeile: So bleibt ein Unterschied in der Versionsverwaltung lesbar."""
    rows = ',\n'.join(f' {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in data.items())
    with open(path, 'w', encoding='utf8') as f:
        f.write('{\n' + rows + '\n}\n')


def copy(src, rel):
    dst = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(src, dst)
    return rel


def entry(order, block, files, **extra):
    level = order.get('zielpegel')
    e = {'zweck': order.get('zweck'), 'ausloeser': order.get('ausloeser'), 'block': block, 'paket': order['paket'], 'ladeart': order['ladeart'],
         'rate': RATE.get(order['name']) or order.get('dekodierrate_hz') or 48000, 'rel_db': level['rel_db'] if isinstance(level, dict) else level}
    if order.get('loop'):
        e['schleife'] = True
    if order['name'] in TONAL or order['name'].startswith(('ui_', 'ak_')):
        e['ton'] = True
    if order.get('prompt'):
        e['prompt'] = order['prompt']
    e.update({k: v for k, v in extra.items() if v})
    e['dateien'] = files
    return e


def takes(done):
    """Dateien eines Klangs, wie die drei Fertigungen sie verzeichnen."""
    return done.get('dateien') or done.get('fassungen') or []


def effects(shop, area):
    orders, done, out = load(shop, f'{area}.json')['klaenge'], load(shop, f'{area}.done.json')['klaenge'], {}
    for o in orders:
        files, loops = [], []
        for t in takes(done[o['name']]):
            base = os.path.basename(t['datei'])
            files.append(copy(os.path.join(shop, 'out', area, base), ('ambience/' if o['ladeart'] == 'strom' else 'sfx/') + base))
            seam, d = t.get('schleife') or t, done[o['name']]  # Gegner: eigenes Feld · Welt: an der Datei · Kampf: am Klang
            loops.append([seam.get('loopStart', d.get('loopStart_s')), round(seam.get('loopEnd', d.get('loopEnd_s', 0)), 5)] if o.get('loop') else None)
        if o.get('loop') and not all(b for _, b in loops):
            sys.exit(f"Schleifenpunkte fehlen: {o['name']}")
        out[o['name']] = entry(o, BLOCK[area], files, vorlaeufig=d.get('status') == 'vorlaeufig' or d.get('neuaufnahme_offen') or None, schleifen=loops if o.get('loop') else None)
    return out


def reworked(shop):
    """Nachbearbeitete Dateien des Bestands behalten ihren Namen."""
    n = 0
    for area in ('kampf', 'gegner/bestand', 'welt'):
        folder = os.path.join(shop, 'out', area)
        for f in sorted(os.listdir(folder)):
            if f.endswith('.mp3') and os.path.exists(os.path.join(OUT, 'sfx', f)):
                copy(os.path.join(folder, f), f'sfx/{f}')
                n += 1
    return n


def music(shop, batch='musik'):
    orders = {o['name']: o for o in load(shop, 'musik.json')['klaenge']}
    done, grid, out, pieces = load(shop, f'{batch}.done.json'), load(shop, f'out/{batch}/uebergaenge.json'), {}, {}
    for name, d in done.items():
        if name in ('uebergaenge', 'wartet_auf_freigabe', 'zuordnung'):
            continue
        for t in d['dateien']:
            base = os.path.basename(t['datei'])
            rel = copy(os.path.join(shop, 'out', batch, base), f'music/{base}')
            if name.startswith('ak_'):  # je Tonart oder je Boss ein eigener Name
                key = base[:-4]
                boss = next((b for b in BOSSES if b in key), None)
                out[key] = entry({**orders[name], 'name': key, 'paket': f'boss:{boss}' if boss else f"ton:{REGION_KEY.get(key.split('_')[-1], key[-1])}"}, 'D', [rel], schleifen=[[round(x / 48000, 6) for x in t['schleife']]] if t.get('schleife') else None, eins_s=t.get('eins_s'))
        if name.startswith('ak_'):
            continue
        m, g = d['messung'], grid.get(name, {})
        parts = g.get('phasen') or [g]
        beats, bars = [sum((p.get(k, []) for p in parts), []) for k in ('schlaege', 'einsen')]
        pieces[name] = {'dateien': [f"music/{os.path.basename(t['datei'])}" for t in d['dateien']], 'schleifen': m.get('abschnitte') or ([m['schleife']] if m.get('schleife') else []),
                        'schlaege': beats, 'einsen': [beats.index(b) for b in bars],
                        'stand': d.get('stand'), 'gemessen': m.get('pegel')}
    return out, pieces


def voices(shop):
    """Nur Zeilen, deren Text im Spiel steht: Der Dateiname ist der Hash des Textes."""
    rows, sends, skipped = load(shop, 'voice.done.json')['zeilen'], {}, []
    for key, z in rows.items():
        rel = f'voice/{key}.mp3'
        if not os.path.exists(os.path.join(OUT, rel)):
            skipped.append(key)
            continue
        if z['neu']:
            copy(os.path.join(shop, 'out', 'voice', f'{key}.mp3'), rel)
        sends.setdefault(str(z['hall']['zubringer_db']), []).append(key)
    return sends, skipped


def merge(shop, batch):
    """Trägt einen Satz Musik in die vorhandenen Listen ein."""
    paths = [os.path.join(HERE, 'listen', f'{n}.json') for n in ('akzente', 'stuecke')]
    for path, fresh in zip(paths, music(shop, batch)):
        rows = json.load(open(path, encoding='utf8'))
        for name, e in fresh.items():
            if name.startswith('ak_'):
                e['rate'] = rows[name]['rate'] if name in rows else ACCENT_RATE.get(name.rsplit('_', 1)[0], 16000)
            rows[name] = e
        write(path, dict(sorted(rows.items())) if 'akzente' in path else rows)
        print(os.path.basename(path), len(fresh), 'eingetragen')


if __name__ == '__main__':
    if len(sys.argv) == 4 and sys.argv[2] == '--musik':
        sys.exit(merge(sys.argv[1], sys.argv[3]))
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    shop = sys.argv[1]
    print('nachbearbeiteter Bestand:', reworked(shop))
    for area in ('kampf', 'gegner', 'welt'):
        rows = effects(shop, area)
        write(os.path.join(HERE, 'listen', f'{area}.json'), rows)
        print(area, len(rows), 'Klänge,', sum(len(e['dateien']) for e in rows.values()), 'Dateien')
    accents, pieces = music(shop)
    write(os.path.join(HERE, 'listen', 'akzente.json'), accents)
    write(os.path.join(HERE, 'listen', 'stuecke.json'), pieces)
    sends, skipped = voices(shop)
    write(os.path.join(HERE, 'listen', 'stimme.json'), sends)
    print('Musik', len(pieces), 'Stücke,', len(accents), 'Akzente; Stimmen', {k: len(v) for k, v in sends.items()}, 'ohne Text im Spiel:', skipped)
