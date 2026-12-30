/** Karte „Text“: Wer sagt was? Text eintippen, Sprecher wählen, fertig. Lage und Dauer der Untertitel ergeben sich von selbst. */
import { type VoiceDoc, isUtter } from '../../../../pack/shape/cutscenes';
import { selectInput } from '../../../ui/controls';
import { button, clear, h, iconButton } from '../../../ui/dom';
import { openMenu } from '../../../ui/menu';
import { chooseSound } from '../../audio/choose';
import type { Editor } from '../editor';
import type { Card } from './contract';
import * as L from './lines';
import type { Tone } from './templates';
import { TONE_NAMES, personOf, toneOf, utterOf } from './voices';
import './story.css';

interface Speaker { value: string; label: string; role?: string; who?: string; ref: string }
export const speakCard: Card = { id: 'speak', title: 'Text', icon: 'tag', mount(ed: Editor, host, tools) {
  let key = '', shown = '', stretch = true, typing: ReturnType<typeof setTimeout> | undefined; const box = h('div.sf-card'); host.append(box);
  /** Solange jemand tippt, bleibt die Karte bei seiner Einstellung, auch wenn der Film weiterläuft */ const busy = () => !!shown && document.activeElement instanceof HTMLTextAreaElement && box.contains(document.activeElement) && !!ed.reel?.cuts.some((c) => c.id === shown), cutId = () => (busy() ? shown : ed.cut?.id ?? '');
  /** Wer in dieser Einstellung zu sehen ist */
  function speakers(): Speaker[] {
    const s = L.spanOf(ed.now(), cutId()), out: Speaker[] = []; if (!s) return out; for (const r of ed.now().roles) if (!r.mute && r.at < s.end - 0.02 && r.to > s.at + 0.02 && (r.kind === 'figure' || (r.kind === 'part' && /\|p\d+$/.test(r.ref)))) { const party = r.ref === 'hero' || r.ref === 'mate'; out.push({ value: `r:${r.id}`, label: r.name, role: r.kind === 'part' ? r.ref : r.id, ...(party ? {} : { who: r.name }), ref: party ? '' : ed.figure(r) }); }
    if (ed.cut?.id === cutId() && ed.cut.bare === undefined) { let parts: ReturnType<NonNullable<Editor['part']>['parts']> = []; try { parts = ed.part?.parts() ?? []; } catch { /* Menschenmengen eines Schauplatzes lassen sich nicht vermessen; dann stehen nur die eigenen Figuren zur Wahl */ } for (const p of parts) if (p.figure && !out.some((x) => x.role === p.ref)) out.push({ value: `r:${p.ref}`, label: p.name, role: p.ref, who: p.name, ref: p.figure }); } return out;
  }
  const valueOf = (c: { role?: string; who?: string }, l: Speaker[]) => l.find((s) => (c.role ? s.role === c.role : !!c.who && s.who === c.who))?.value ?? (c.who ? 'own' : c.role ? 'gone' : '');
  const said = (l: L.Line): L.Said => ({ text: l.cap.text, ...(l.cap.role ? { role: l.cap.role } : {}), ...(l.cap.who ? { who: l.cap.who } : {}) }), num = (cut: string, l: L.Line) => L.linesOf(ed.now(), cut).findIndex((x) => x.i === l.i) + 1;
  /** Jetziger Stand eines Satzes: Die gezeigte Zeile bleibt beim Tippen stehen und kennt nur den von vorhin */ const fresh = (cut: string, l: L.Line) => L.linesOf(ed.now(), cut).find((x) => x.i === l.i) ?? l;
  function setSpeaker(cut: string, old_: L.Line, v: string, list: Speaker[]) {
    const l = fresh(cut, old_);
    if (v === 'other') return tools.go(async () => { const who = await ed.ctx.dialogs.prompt({ title: 'Wer spricht?', label: 'Name im Untertitel', value: l.cap.who ?? '' }); key = ''; if (who) ed.edit(`Sprecher: ${who}`, (r) => L.setLine(r, cut, l.i, { text: l.cap.text, who: who.slice(0, 60) }, false)); else draw(); });
    const s = list.find((x) => x.value === v), old = l.voice; tools.go(async () => { const utter = old && isUtter(old.name) ? (s?.ref ? await utterOf(ed, s.ref, toneOf(old.name)) : null) : undefined; ed.edit(`Sprecher: ${s?.label ?? 'Erzähler'}`, (r) => { L.setLine(r, cut, l.i, { text: l.cap.text, ...(s?.role ? { role: s.role } : {}), ...(s?.who ? { who: s.who } : {}) }, stretch); if (utter !== undefined) L.setVoice(r, cut, l.i, utter, l.cap.id ?? ed.newId(), stretch); }); });
  }
  const voiceTo = (cut: string, l: L.Line, v: Omit<VoiceDoc, 'at' | 'line'> | null, label: string) => ed.edit(label, (r) => L.setVoice(r, cut, l.i, v, l.cap.id ?? ed.newId(), stretch));
  function setKind(cut: string, old_: L.Line, kind: string, s: Speaker | undefined) {
    const l = fresh(cut, old_);
    tools.go(async () => { if (kind === 'none') return voiceTo(cut, l, null, 'Nur Untertitel'); if (kind === 'utter') { const u = s?.ref ? await utterOf(ed, s.ref, 'neutral') : null; if (!u) throw new Error('Diese Figur hat keine Laute.'); voiceTo(cut, l, u, 'Kurzer Laut'); ed.need().hear('voice', u.name); return; } const n = await chooseSound(ed.hub, 'voice', l.voice ? { value: l.voice.name } : {}); key = ''; if (!n) return draw(); const dur = n.dur ?? (await ed.need().voiceLength(n.id)); voiceTo(cut, l, { name: n.id, dur, ...(n.lufs === undefined ? {} : { lufs: n.lufs }) }, 'Stimme wählen'); });
  }
  function line(cut: string, l: L.Line, list: Speaker[], first: boolean, last: boolean): HTMLElement {
    const now = valueOf(l.cap, list), s = list.find((x) => x.value === now), v = l.voice, kind = !v ? 'none' : isUtter(v.name) ? 'utter' : 'take', can = !!s?.ref && !!personOf(ed, s.ref), { i } = l;
    const text = h<HTMLTextAreaElement>('textarea.ed-in', { rows: 2, placeholder: 'Was wird gesagt?', 'aria-label': `Satz ${num(cut, l)}`, maxlength: '400', 'data-line': String(i) }), write = () => (r: Parameters<Parameters<Editor['live']>[0]>[0]) => L.setLine(r, cut, i, { ...said(fresh(cut, l)), text: text.value.replace(/\s*\n\s*/g, ' ') }, stretch); text.value = l.cap.text;
    text.oninput = () => { clearTimeout(typing); typing = setTimeout(() => tools.go(() => ed.live(write())), 180); }; text.onchange = () => { clearTimeout(typing); tools.go(() => ed.edit('Text ändern', write())); }; text.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); text.blur(); } e.stopPropagation(); };
    const who = selectInput([{ value: '', label: 'Erzähler, ohne Namen' }, ...list.map((x) => ({ value: x.value, label: x.label })), ...(now === 'own' ? [{ value: 'own', label: l.cap.who! }] : []), ...(now === 'gone' ? [{ value: 'gone', label: 'nicht mehr im Bild' }] : []), { value: 'other', label: 'Anderer Name …' }], () => now, (x) => setSpeaker(cut, l, x, list), 'Wer spricht?').el;
    const sound = selectInput([{ value: 'none', label: 'Nur Untertitel' }, ...(can || kind === 'utter' ? [{ value: 'utter', label: 'Kurzer Laut' }] : []), ...(kind === 'take' ? [{ value: 'take', label: `Stimme: ${ed.names.sound('voice', v!.name)}` }] : []), { value: 'pick', label: kind === 'take' ? 'Andere Stimme …' : 'Stimme aus dem Spiel oder eigene Datei …' }], () => kind, (x) => setKind(cut, l, x, s), 'Stimme').el;
    const tone = kind === 'utter' ? selectInput(TONE_NAMES, () => toneOf(v!.name), (t) => tools.go(async () => { const u = await utterOf(ed, s?.ref ?? '', t as Tone); if (u) { voiceTo(cut, l, u, 'Stimmung des Lauts'); ed.need().hear('voice', u.name); } }), 'Wie klingt es?').el : null;
    const menu = (e: MouseEvent) => { const { cap } = fresh(cut, l); openMenu([{ label: 'Nach oben', disabled: first, run: () => tools.go(() => ed.edit('Satz nach oben', (r) => { L.swapLine(r, cut, i, -1); })) }, { label: 'Nach unten', disabled: last, run: () => tools.go(() => ed.edit('Satz nach unten', (r) => { L.swapLine(r, cut, i, 1); })) }, ...(s ? [{ label: 'Namen im Untertitel zeigen', checked: !!l.cap.who, run: () => tools.go(() => ed.edit('Name im Untertitel', (r) => L.setLine(r, cut, i, { text: cap.text, ...(cap.role ? { role: cap.role } : {}), ...(cap.who ? {} : { who: s.label }) }, false))) }] : [])], e.clientX, e.clientY); };
    return h('div.sf-entry.sf-said', h('div.sf-head', who, iconButton('more', 'Reihenfolge und Name', menu), iconButton('close', 'Satz entfernen', () => tools.go(() => ed.edit('Satz entfernen', (r) => L.removeLine(r, cut, i))))), text, h('div.sf-head', sound, tone, v ? iconButton('play', 'Anhören', () => tools.go(() => ed.need().hear('voice', v.name))) : null));
  }
  function add() { tools.go(async () => {
    const cut = cutId(), list = speakers(), have = L.linesOf(ed.now(), cut), last = have.at(-1), from = last ? list.findIndex((s) => s.value === valueOf(last.cap, list)) : -1, s = list.length ? list[(from + 1) % list.length] : undefined, utter = s?.ref ? await utterOf(ed, s.ref, 'neutral') : null; ed.edit('Satz hinzufügen', (r) => L.addLine(r, cut, { text: '', ...(s?.role ? { role: s.role } : {}), ...(s?.who ? { who: s.who } : {}) }, ed.newId(), utter, stretch)); key = ''; draw(); [...box.querySelectorAll('textarea')].at(-1)?.focus();
  }); }
  const grows = h<HTMLInputElement>('input', { type: 'checkbox' }); grows.checked = stretch; grows.onchange = () => { stretch = grows.checked; if (stretch && L.missing(ed.now(), cutId()) > 0) lengthen(); };
  const lengthen = () => tools.go(() => { const cut = cutId(); ed.edit('Einstellung an den Text anpassen', (r) => L.fit(r, cut)); });
  function draw() {
    const r = ed.reel; if (!r || !ed.cut || !ed.part) { clear(box); key = ''; return; } const cut = cutId(), lines = L.linesOf(r, cut), short = L.missing(r, cut), list = speakers(), note = box.querySelector<HTMLElement>('.sf-short'); if (note) { note.hidden = !short; note.querySelector('span')!.textContent = `Der Text braucht ${String(short).replace('.', ',')} s mehr, als die Einstellung dauert.`; }
    const now = JSON.stringify([cut, lines.map((l) => [l.i, l.cap.role, l.cap.who, l.voice?.name]), list.map((s) => [s.value, s.label]), ed.hub.rows.length]); if (now === key) { for (const l of lines) { const t = box.querySelector<HTMLTextAreaElement>(`textarea[data-line="${l.i}"]`); if (t && t !== document.activeElement && t.value !== l.cap.text) t.value = l.cap.text; } return; } if (busy() && document.activeElement instanceof HTMLTextAreaElement && key && lines.length === box.querySelectorAll('textarea').length) return; key = now; shown = cut;
    const warn = h('div.sf-short', { role: 'status', hidden: !short }, h('span', `Der Text braucht ${String(short).replace('.', ',')} s mehr, als die Einstellung dauert.`), button('Passend verlängern', lengthen)); clear(box, lines.length ? null : h('p.ed-dim', 'In dieser Einstellung sagt noch niemand etwas.'), ...lines.map((l, n) => line(cut, l, list, !n, n === lines.length - 1)), warn, button('Satz hinzufügen', add, { icon: 'plus', primary: !lines.length }), h('label.sf-check', grows, 'Einstellung wird passend länger'));
  }
  draw(); return { draw, dispose: () => clearTimeout(typing) };
} };
