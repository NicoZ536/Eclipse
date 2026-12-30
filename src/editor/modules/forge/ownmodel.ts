/** Eigenes Modell einsetzen: Datei wählen, an Knochen oder Griff eines Vorbilds anpassen, ansehen, übernehmen. */
import type { Field } from '../../core/fields';
import type { AssetPart } from '../assets/game';
import { assetStore } from '../assets/store';
import { selectInput } from '../../ui/controls';
import { button, chooseFile, h, iconButton } from '../../ui/dom';
import { openPicker } from '../../ui/picker';
import { type Form, ownFiles } from './fields';

const MADE = /\(Werkbank\)$/;
/** `frame` nennt die Figur oder das Stück, nach dem sich das Modell richtet */
export function modelField(f: Form, kind: 'creature' | 'item', frame: () => string, hint: string): Field {
  const { ctx } = f.desk, get = () => (f.card().model as string | undefined) ?? '', nameOf = (ref: string) => assetStore(ctx).files[ref.slice(6)]?.name.replace(MADE, '').trim() ?? 'fehlt im Projekt';
  async function fit(id: string): Promise<void> {
    const store = assetStore(ctx), file = store.files[id]; if (!file) throw new Error('Diese Datei gehört nicht mehr zum Projekt.'); const path = f.part.frameFile(kind, frame()); if (!path) throw new Error('Zu diesem Vorbild gibt es keine Modelldatei. Wähle eine andere Figur oder einen anderen Bauplan.');
    const part = ctx.game.need().part<AssetPart>('assets'), at = part.address(path), answer = at ? await fetch(at) : null; if (!answer?.ok) throw new Error('Das Vorbild ließ sich nicht laden.'); const old = await answer.arrayBuffer(), src = await store.bytes(id), o = { turn: 0, ownSize: false }; let made: Uint8Array<ArrayBuffer> | null = null, taken = false, url = '', nr = 0;
    const canvas = h<HTMLCanvasElement>('canvas.as-stage'), viewer = part.viewer(canvas), state = h('p.ed-dim', 'Rechnet um …'), ok = button('Einsetzen', () => { /* siehe unten */ }, { primary: true, disabled: true });
    const make = async () => { const n = ++nr; ok.disabled = true; state.textContent = 'Rechnet um …'; state.className = 'ed-dim'; try { const b = await part.convert(id, src, old, o); if (n !== nr) return; made = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([b])); const s = await viewer.show({ type: 'bin', url }); if (n !== nr) return; state.textContent = `${(s?.tris ?? 0).toLocaleString('de-DE')} Dreiecke${s?.bones.length ? `, hängt an ${s.bones.length} Knochen` : ''}`; ok.disabled = false; } catch (x) { if (n === nr) { state.textContent = x instanceof Error ? x.message : String(x); state.className = 'ed-bad'; } } };
    canvas.addEventListener('pointerdown', (d) => { let x = d.clientX, y = d.clientY; canvas.setPointerCapture(d.pointerId); canvas.onpointermove = (p) => { viewer.turn(p.clientX - x, p.clientY - y); x = p.clientX; y = p.clientY; }; canvas.onpointerup = () => { canvas.onpointermove = null; }; });
    await ctx.dialogs.show(`„${file.name}“ anpassen`, (close) => { ok.onclick = () => { taken = true; close(); }; setTimeout(() => void make()); return [h('div.as-preview.fit', canvas), state, h('div.ed-row', h('span.ed-dim', 'Drehen'), selectInput([['0', 'wie in der Datei'], ['1', 'Viertel nach links'], ['2', 'halb herum'], ['3', 'Viertel nach rechts']].map(([value, label]) => ({ value: value!, label: label! })), () => String(o.turn), (v) => { o.turn = Number(v); void make(); }, 'Drehen').el), h('p.ed-dim', kind === 'creature' ? 'Die Figur übernimmt Knochen und Bewegungen des Vorbilds. Am besten steht sie in derselben Haltung wie es.' : 'Größe und Griff richten sich nach einem Stück derselben Art.'), h('div.ed-row.end', button('Abbrechen', close), ok)]; });
    viewer.dispose(); if (url) setTimeout(() => URL.revokeObjectURL(url), 2000); if (!taken || !made) return; const bin = await store.add(`${file.name} (Werkbank)`, made, { from: id }); f.write('Eigenes Modell', (c) => { c.model = `asset:${bin}`; });
  }
  const guard = (work: Promise<void>) => work.catch((e) => { ctx.log('error', e instanceof Error ? e.message : String(e)); ctx.dialogs.toast(e instanceof Error ? e.message : String(e), 'bad'); });
  const choose = (e: MouseEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(), mine = ownFiles(f.desk, 'model').filter((x) => assetStore(ctx).files[x.value.slice(6)]?.ext === 'glb'); openPicker({ x: r.left, y: r.bottom + 2 }, [{ value: '+', label: 'Datei vom Rechner …', icon: 'import' }, ...mine], (v) => void guard((async () => { if (v !== '+') return fit(v.slice(6)); const file = await chooseFile('.glb'); if (file) await fit(await assetStore(ctx).addFile(file, 'model')); })()), { placeholder: 'Modell suchen …' }); };
  return { kind: 'custom', key: `${kind}.model`, label: 'Eigenes Modell', group: f.group, hint, make: () => { const b = button('', choose, { icon: 'cube', disabled: f.ro }), text = h('span'), off = iconButton('close', 'Wieder das Vorbild zeigen', () => f.write('Eigenes Modell entfernen', (c) => { delete c.model; }), { cls: 'small' }), refresh = () => { text.textContent = get() ? nameOf(get()) : 'einsetzen …'; off.hidden = !get() || f.ro; }; b.append(text); refresh(); return { el: h('span.ed-row', b, off), refresh }; } };
}
