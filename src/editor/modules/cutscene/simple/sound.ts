/** Karte „Klang“: Musik, Umgebung und Geräusche, mit Anhören, Lautstärke und „von wo bis wo“. Vorschläge zuerst, die ganze Sammlung dahinter. */
import type { BedDoc, CueDoc, Reel, ScoreDoc } from '../../../../pack/shape/cutscenes';
import { selectInput } from '../../../ui/controls';
import { button, clear, h, iconButton } from '../../../ui/dom';
import { type SoundPick, type SoundUse, chooseSound, hearSound } from '../../audio/choose';
import type { Editor } from '../editor';
import { round } from '../model';
import type { Card } from './contract';
import { type Range, lay } from './spans';
import { spanOf } from './lines';
import './story.css';

/** Umgebung und Geräusche, die man am häufigsten braucht, in Alltagsworten. Musik heißt wie im Spiel. */
const BEDS: [string, string][] = [['bed_woods', 'Wald'], ['em_fire', 'Feuer'], ['wx_rain_stone', 'Regen'], ['bed_frostcrown', 'Winterwind'], ['bed_lightsands', 'Wüstenwind'], ['bed_mistsea', 'Meer'], ['bed_sanctum', 'Tropfendes Wasser'], ['bed_undercity', 'Keller']];
const CUES: [string, string][] = [['wx_thunder_far', 'Donner'], ['wx_gust', 'Windstoß'], ['bell_tower', 'Turmglocke'], ['un_door', 'Schwere Tür'], ['slam', 'Wuchtiger Schlag'], ['qu_fire_up', 'Feuer schlägt hoch'], ['chain_break', 'Kette bricht'], ['cat_meow_kuschel', 'Kuschel ruft']];
const TRACKS = ['hub', 'woods', 'title', 'sanctum', 'valtheris', 'boss_fallen_guardian', 'boss_ash_tyrant', 'victory'];
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}${Math.round((t % 1) * 10) % 10 ? `,${Math.round((t % 1) * 10) % 10}` : ''}`;
type Row = 'score' | 'beds' | 'cues'; const USE: Record<Row, SoundUse> = { score: 'score', beds: 'bed', cues: 'cue' }, WORD: Record<Row, string> = { score: 'Musik', beds: 'Umgebung', cues: 'Geräusch' };
const nameIn = (row: Row, x: ScoreDoc | BedDoc | CueDoc) => (row === 'score' ? (x as ScoreDoc).track : (x as BedDoc).snd);
/** Nimmt eine Umgebung den Platz einer anderen ein? Von den Grundstimmungen klingt immer nur eine, Feuer und Regen liegen darüber. */
const base = (id: string) => id.startsWith('bed_');

export const soundCard: Card = { id: 'sound', title: 'Klang', icon: 'audio', mount(ed: Editor, host, tools) {
  const box = h('div.st-card'); host.append(box); let key = ''; const heard = { id: '' };
  const allowed = (row: Row) => { const p = ed.need(); return row === 'score' ? p.tracks() : row === 'beds' ? p.beds() : p.sounds(); }, label = (row: Row, id: string) => [...BEDS, ...CUES].find(([x]) => x === id)?.[1] ?? ed.names.sound(USE[row], id);
  const rowId = (row: Row, id: string) => (id.startsWith('asset:') ? id : row === 'score' ? `musik/${id}` : id), sounding = (row: Row, id: string) => ed.hub.part?.preview()?.id === rowId(row, id);
  const listen = (row: Row, id: string) => tools.go(() => { if (sounding(row, id)) ed.hub.part!.stop(); else { ed.need().play(false); hearSound(ed.hub, USE[row], id); } });
  /** Setzt einen Klang ein: Musik und Umgebung ab dieser Einstellung bis zum Ende, ein Geräusch dort, wo der Film gerade steht */
  const put = (row: Row, n: SoundPick) => tools.go(() => {
    const at = round(Math.min(ed.t, ed.now().dur - 0.05)), s = spanOf(ed.now(), ed.cut!.id)!, loud = n.lufs === undefined ? {} : { lufs: n.lufs }, name = label(row, n.id);
    ed.edit(`${WORD[row]}: ${name}`, (r) => { const empty = row !== 'cues' && !r[row].length, w: Range = { at: empty ? 0 : s.at, to: r.dur }; if (row === 'cues') r.cues.push({ at, snd: n.id, gain: 0.6, ...loud }); else if (row === 'score') r.score = lay<ScoreDoc>(r.score, w, { ...w, track: n.id, gain: 0.7, fade: 1, out: 1.4, ...loud }); else r.beds = lay<BedDoc>(r.beds, w, { ...w, snd: n.id, gain: 0.35, fade: 0.8, ...loud }, (x) => (base(n.id) ? base(x.snd) : x.snd === n.id)); });
  });
  const search = (row: Row, i?: number) => tools.go(async () => { const list = i === undefined ? null : ed.now()[row][i], n = await chooseSound(ed.hub, USE[row], { allowed: allowed(row), ...(list ? { value: nameIn(row, list) } : {}) }); if (!n) return; if (i === undefined) return put(row, n); ed.edit(`${WORD[row]}: ${label(row, n.id)}`, (r) => { const x = r[row][i]!; if (row === 'score') (x as ScoreDoc).track = n.id; else (x as BedDoc).snd = n.id; if (n.lufs === undefined) delete x.lufs; else x.lufs = n.lufs; }); });
  const volume = (row: Row, i: number) => { const el = h<HTMLInputElement>('input', { type: 'range', min: '0', max: '1.6', step: '0.05', 'aria-label': 'Lautstärke' }), set = (r: Reel) => { const x = r[row][i]; if (x) x.gain = Number(el.value); }; el.value = String(ed.now()[row][i]!.gain ?? 1); el.oninput = () => tools.go(() => ed.live(set)); el.onchange = () => tools.go(() => ed.edit(`${WORD[row]}: Lautstärke`, set)); return h('label.st-slide', h('span', 'leise'), el, h('span', 'laut')); };
  /** Von wo bis wo ein Klang läuft, in Worten */
  const reach = (row: 'score' | 'beds', i: number, s: Range) => {
    const x = ed.now()[row][i]!, dur = ed.now().dur, near = (a: number, b: number) => Math.abs(a - b) < 0.06, t = round(ed.t), change = (what: string, fn: (y: Range) => void) => tools.go(() => ed.edit(`${WORD[row]}: ${what}`, (r) => fn(r[row][i]!)));
    const from = near(x.at, 0) ? 'film' : near(x.at, s.at) ? 'cut' : 'own', to = x.to >= dur - 0.06 ? 'film' : near(x.to, s.to) ? 'cut' : 'own';
    return h('div.st-reach', 'Ab ', selectInput([{ value: 'film', label: 'Anfang des Films' }, ...(near(s.at, 0) ? [] : [{ value: 'cut', label: 'Anfang dieser Einstellung' }]), ...(from === 'own' ? [{ value: 'own', label: clock(x.at) }] : []), { value: 'here', label: `hier (${clock(t)})` }], () => from, (v) => change('Anfang', (y) => { y.at = Math.min(v === 'film' ? 0 : v === 'cut' ? s.at : v === 'here' ? round(ed.t) : y.at, y.to - 0.2); }), 'Beginnt').el, ' bis ', selectInput([{ value: 'film', label: 'Ende des Films' }, ...(near(s.to, dur) ? [] : [{ value: 'cut', label: 'Ende dieser Einstellung' }]), ...(to === 'own' ? [{ value: 'own', label: clock(x.to) }] : []), { value: 'here', label: `hier (${clock(t)})` }], () => to, (v) => change('Ende', (y) => { y.to = Math.max(v === 'film' ? dur : v === 'cut' ? s.to : v === 'here' ? round(ed.t) : y.to, y.at + 0.2); }), 'Endet').el);
  };
  const entry = (row: Row, i: number, s: Range) => { const x = ed.now()[row][i]!, id = nameIn(row, x); return h('div.st-entry', h('div.st-head', h('b', { title: label(row, id) }, label(row, id)), iconButton(sounding(row, id) ? 'stop' : 'play', sounding(row, id) ? 'Anhalten' : 'Anhören', () => listen(row, id)), iconButton('close', `${label(row, id)} entfernen`, () => tools.go(() => ed.edit(`${WORD[row]} entfernen`, (r) => { (r[row] as unknown[]).splice(i, 1); })))), row === 'cues' ? h('div.st-reach', `bei ${clock(x.at)} `, button('Hierher verschieben', () => tools.go(() => { const t = round(ed.t); ed.edit('Geräusch verschieben', (r) => { r.cues[i]!.at = t; }); }), { title: 'An die Stelle, an der der Film gerade steht' })) : reach(row, i, s), volume(row, i), h('button.st-more', { type: 'button', onclick: () => search(row, i) }, 'Gegen einen anderen tauschen …')); };
  const suggest = (row: Row, list: [string, string][]) => h('div.st-picks', ...list.map(([id, name]) => h('span', iconButton(sounding(row, id) ? 'stop' : 'play', `${name} anhören`, () => listen(row, id)), h('button', { type: 'button', title: row === 'cues' ? `${name} an dieser Stelle einfügen` : `${name} einsetzen`, onclick: () => put(row, { id }) }, name))));
  function draw() {
    const r = ed.reel, cut = ed.cut, s = r && cut && spanOf(r, cut.id); if (!r || !cut || !s || !ed.part) { clear(box); key = ''; return; } const w: Range = { at: s.at, to: s.last ? Math.max(s.end, r.dur) : s.end }, stripped = (l: object[]) => l.map((x) => ({ ...x, gain: 0 })), now = JSON.stringify([cut.id, w, r.dur, stripped(r.score), stripped(r.beds), stripped(r.cues), ed.hub.part?.preview()?.id, ed.hub.rows.length]); if (now === key || box.querySelector('input[type=range]:active')) return; key = now; heard.id = ed.hub.part?.preview()?.id ?? '';
    const spans = (row: 'score' | 'beds') => r[row].flatMap((x, i) => (x.to > w.at + 0.02 && x.at < w.to - 0.02 ? [entry(row, i, w)] : [])), cues = r.cues.map((c, i) => [c, i] as const).filter(([c]) => c.at >= w.at - 1e-3 && c.at < w.to).sort((a, b) => a[0].at - b[0].at), have = new Set(ed.part.tracks()), tracks = TRACKS.filter((t) => have.has(t)).map((t): [string, string] => [t, label('score', t)]);
    const part = (row: Row, title: string, list: HTMLElement[], none: string, picks: [string, string][], more: string) => h('section', h('h4', title), ...(list.length ? list : [h('p.ed-dim', none)]), h('details.st-add', { open: !list.length }, h('summary', row === 'cues' ? 'Geräusch hinzufügen' : list.length ? 'Andere wählen' : 'Vorschläge'), row === 'cues' ? h('p.ed-dim', 'Es erklingt dort, wo der Film gerade steht.') : null, suggest(row, picks), button(more, () => search(row), { icon: 'search' })));
    const steps = cues.filter(([c]) => /^(foot|step|heavy)_/.test(c.snd)), rest = cues.filter(([c]) => !/^(foot|step|heavy)_/.test(c.snd));
    clear(box, part('score', 'Musik', spans('score'), 'Hier spielt keine Musik.', tracks, 'Alle Musik durchsuchen …'), part('beds', 'Umgebung', spans('beds'), 'Hier ist nichts zu hören.', BEDS, 'Alle Umgebungen durchsuchen …'), part('cues', 'Geräusche', [...rest.map(([, i]) => entry('cues', i, w)), ...(steps.length ? [h('div.st-entry', h('div.st-head', h('b', `Schritte (${steps.length})`), iconButton('close', 'Schritte entfernen', () => tools.go(() => { const gone = new Set(steps.map(([, i]) => i)); ed.edit('Schritte entfernen', (x) => { x.cues = x.cues.filter((_, i) => !gone.has(i)); }); }))))] : [])], 'In dieser Einstellung gibt es kein Geräusch.', CUES, 'Alle Geräusche durchsuchen …'));
  }
  const off = ed.ctx.game.on('frame', () => { if ((ed.hub.part?.preview()?.id ?? '') !== heard.id) draw(); }); draw(); return { draw, dispose() { off(); ed.hub.part?.stop(); } };
} };
