/** „Wann läuft der Film?“ als ein Satz mit Auswahlfeldern. */
import { type UseDoc, isOwn, readLandCut } from '../../../../pack/shape/cutscenes';
import { selectInput } from '../../../ui/controls';
import { button, clear, h } from '../../../ui/dom';
import type { Editor } from '../editor';
import './story.css';

const WAYS: { value: UseDoc['on']; label: string }[] = [{ value: 'call', label: 'nie von allein' }, { value: 'enter', label: 'beim Betreten von' }, { value: 'near', label: 'an einer Stelle in' }, { value: 'win', label: 'nach dem Sieg in' }, { value: 'after', label: 'nach dem Film' }, { value: 'replace', label: 'statt des Films' }];
const pick = (options: { value: string; label: string }[], value: string, set: (v: string) => void, label: string) => selectInput(options, () => value, set, label).el;
/** Alle Gebiete mit Namen. Eigene stehen auch dabei, wenn das Spiel sie noch nicht übernommen hat. */
export function regionsOf(ed: Editor) { const own = ed.ctx.project.raw<{ own?: Record<string, { name: string }> }>('regions').own ?? {}, known = ed.part?.regions() ?? []; return [...Object.entries(own).map(([id, r]) => ({ value: id, label: r.name })), { value: 'hub', label: 'Zuflucht' }, ...known.filter((r) => !own[r.id]).map((r) => ({ value: r.id, label: r.name }))]; }
interface Room { x: number; z: number; r: number; name: string; type: string }
/** Räume einer gezeichneten Karte; gewürfelte haben jedes Mal andere */
const roomsOf = (ed: Editor, region: string): Room[] => ed.ctx.project.raw<{ own?: Record<string, { hand?: { rooms: Room[] } }> }>('regions').own?.[region]?.hand?.rooms ?? [];
/** Wo der Film gedreht ist, soll er am ehesten laufen: Gebiet und Raum der ersten Einstellung in einem eigenen Gebiet */
const shotIn = (ed: Editor): { region: string; room?: Room } | null => { for (const c of ed.doc?.reel.cuts ?? []) { const l = c.film === 'stage' ? readLandCut(c.cut) : null; if (l) return { region: l.region, room: roomsOf(ed, l.region)[l.room] }; } return null; };
const spotOf = (r: Room) => ({ x: r.x, z: r.z, r: Math.round(Math.min(20, Math.max(2, r.r))) });
/** Der Satz als Text, etwa für Listen */
export function whenText(ed: Editor, id: string): string { if (!isOwn(id)) return `Läuft im Spiel: ${ed.info(id)?.when || 'an seiner Stelle'}.`; const u = ed.section.data.films[id]?.use ?? { on: 'call' as const }, way = WAYS.find((w) => w.value === u.on)!.label; if (u.on === 'call') return 'Der Film läuft nie von allein.'; if ('film' in u) return `Der Film läuft ${way} „${ed.name(u.film)}“.`; return `Der Film läuft ${way} „${regionsOf(ed).find((r) => r.value === u.region)?.label ?? u.region}“, ${u.once ? 'nur beim ersten Mal' : 'jedes Mal'}.`; }

export function mountWhen(ed: Editor, host: HTMLElement, tools: { go(f: () => unknown): void }): { draw(): void } {
  const box = h('div.sf-when'); host.append(box); let key = '';
  const set = (u: UseDoc) => tools.go(() => { try { ed.use(u); } finally { key = ''; draw(); } });
  function draw() {
    const id = ed.id, p = ed.part, u = ed.doc?.use ?? ({ on: 'call' } as UseDoc), now = JSON.stringify([id, u, !!p, ed.name()]); if (now === key) return; key = now; if (!id || !p) { clear(box); return; }
    if (!isOwn(id)) { clear(box, h('p', whenText(ed, id)), h('p.ed-dim', 'Deine Änderungen gelten dort mit. Für einen eigenen Zeitpunkt leg eine Kopie an.')); return; }
    const here = p.here(), way = pick(WAYS, u.on, (v) => { const shot = shotIn(ed), region = 'region' in u ? u.region : shot?.region ?? here?.region ?? 'woods', once = 'once' in u ? u.once : true, room = (shot?.region === region ? shot.room : undefined) ?? roomsOf(ed, region)[0]; set(v === 'enter' || v === 'win' ? { on: v, region, once } : v === 'near' ? (room ? { on: 'near', region, ...spotOf(room), once } : { on: 'near', region: here?.region ?? region, x: here?.x ?? 0, z: here?.z ?? 0, r: 5, once }) : v === 'after' || v === 'replace' ? { on: v, film: 'film' in u ? u.film : 'laterne' } : { on: 'call' }); }, 'Wann der Film läuft');
    const line = h('p.sf-line', 'Der Film läuft ', way), more: HTMLElement[] = [];
    if ('film' in u) line.append(' ', pick(p.films().map((f) => ({ value: f.id, label: ed.name(f.id) })), u.film, (film) => set({ ...u, film }), 'Welcher Film'));
    if ('region' in u) { line.append(' ', pick(regionsOf(ed), u.region, (region) => { const room = roomsOf(ed, region)[0]; set(u.on === 'near' && room ? { ...u, region, ...spotOf(room) } : { ...u, region }); }, 'Welches Gebiet'));
      if (u.on === 'near') { const rooms = roomsOf(ed, u.region), at = rooms.findIndex((r) => Math.hypot(r.x - u.x, r.z - u.z) < 0.5); if (rooms.length) line.append(' beim Raum ', pick([...rooms.map((r, i) => ({ value: String(i), label: r.name || `Raum ${i + 1}` })), ...(at < 0 ? [{ value: '', label: 'eigene Stelle' }] : [])], at < 0 ? '' : String(at), (v) => { const r = rooms[Number(v)]; if (v && r) set({ ...u, ...spotOf(r) }); }, 'Welcher Raum')); }
      if (u.on === 'near') line.append(' im Umkreis von ', pick([...new Set([2, 5, 10, 20, u.r])].sort((a, b) => a - b).map((r) => ({ value: String(r), label: `${String(r).replace('.', ',')} Metern` })), String(u.r), (v) => set({ ...u, r: Number(v) }), 'Umkreis')); line.append(', ', pick([{ value: '1', label: 'nur beim ersten Mal' }, { value: '', label: 'jedes Mal' }], u.once ? '1' : '', (v) => set({ ...u, once: !!v }), 'Wie oft')); }
    line.append('.'); if (u.on === 'call') more.push(h('p.ed-dim', 'Du siehst ihn nur hier im Editor oder wenn ihn ein Auftrag, ein Gespräch oder eine Blaupause zeigt.')); else more.push(h('p.ed-dim', u.on === 'enter' ? 'Allein läuft er nach der Ankunft. Zu zweit seht ihr ihn gemeinsam, kurz bevor ihr dort ankommt.' : u.on === 'replace' ? 'Er läuft dann überall dort, wo sonst der des Spiels liefe, auch zu zweit.' : 'Zu mehreren seht ihr ihn gemeinsam: Die Welt hält so lange an, und niemand wird verletzt. Übersprungen wird nur, wenn alle es wollen.'));
    if (u.on === 'near') more.unshift(h('div.ed-row', button('Stelle des Helden nehmen', () => tools.go(() => { const w = p.here(); if (!w) throw new Error('Starte zuerst eine Szene und stell den Helden an die gewünschte Stelle.'); set({ ...u, region: w.region, x: w.x, z: w.z }); }), { icon: 'person', disabled: !here, title: here ? 'Der Film läuft dann dort, wo der Held jetzt steht' : 'Dafür muss oben eine Szene laufen' })), h('p.ed-dim', here ? 'Der Film startet, sobald jemand diese Stelle erreicht.' : roomsOf(ed, u.region).length ? 'Ganz genau geht es auch: Starte eine Szene und stell den Helden an die Stelle.' : 'Um die Stelle zu wählen, starte eine Szene und stell den Helden dorthin.')); clear(box, line, ...more);
  }
  draw(); return { draw };
}
/** Der Satz in einem eigenen Fenster; jede Wahl gilt sofort */
export const askWhen = (ed: Editor): Promise<void> => ed.ctx.dialogs.show('Wann läuft der Film?', (close) => { const box = h('div'), bad = h('p.ed-bad', { role: 'alert' }); mountWhen(ed, box, { go(f) { bad.textContent = ''; try { f(); } catch (e) { bad.textContent = e instanceof Error ? e.message : String(e); } } }); return [box, bad, h('div.ed-row.end', button('Fertig', close, { primary: true }))]; });
