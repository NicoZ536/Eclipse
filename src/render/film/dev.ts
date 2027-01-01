/** Filmvorschau (nur Entwicklung): film.html?film=kette&cls=guardian&q=high. `__still(t)` stellt ein Standbild her, siehe e2e/film.mjs */
import '../dev/all';
import '../../film/morning';
import '../../ui/styles/base.css';
import { Frustum, Matrix4 } from 'three';
import { defaultSettings } from '../../meta/profile';
import type { ClassId } from '../../contracts/ids';
import type { FilmCast, FilmId } from '../../contracts/film';
import type { Backdrop } from '../../contracts/app';
import { makeDeck, theDeck } from '../../film/deck';
import { FILM_PARTS } from '../../film/late';
import { isLate } from '../../film/live';
import { LIFT, type FilmScene } from './film';
import { createRenderer } from '../Renderer';
import { createFilmScreen } from '../../ui/film';
import { remOf } from '../../ui/core/rem';

const Q = new URLSearchParams(location.search), get = (k: string, d: string) => Q.get(k) ?? d, id = get('film', 'kette') as FilmId, cls = get('cls', 'guardian') as ClassId, weapon = { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff' }[cls as string] ?? 'sword_shield';
const cast: FilmCast = { hero: { classId: cls, look: { weapon, armorTier: 1, weaponTier: 1, tint: '#7a3040' } as never }, mate: { defId: cls === 'guardian' ? 'c_arcanist' : 'c_guardian', look: { weapon: cls === 'guardian' ? 'staff' : 'sword_shield', armorTier: 1, weaponTier: 1, tint: '#3a5a8a' } as never } };
// &gruppe=4: volle Gruppe wie im Koop
if (Q.has('gruppe')) { const rest = (['guardian', 'shade', 'arcanist', 'soulcaller'] as const).filter((c) => c !== cls).map((c, i) => ({ classId: c as ClassId, look: { weapon: { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff' }[c], armorTier: 3, weaponTier: 3, tint: ['#3a5a8a', '#3a7a5a', '#8a6a2a'][i]! } as never })); cast.mate = { defId: rest[0]!.classId, look: rest[0]!.look }; cast.more = rest.slice(1, Number(Q.get('gruppe')) - 1); }
// Schriftgröße wie im Spiel (UI.measure), &schrift=1.3 wie in den Einstellungen
{ const w = innerWidth, h = innerHeight, short = Math.min(w, h), phone = short < 500, tall = h > w, base = phone ? Math.max(13.5, Math.min(16, short / 27.5)) : Math.max(13.5, Math.min(20, Math.min(w / (tall ? 52 : 85), h / (tall ? 70 : 48)))); document.documentElement.style.fontSize = `${Math.max(12, remOf(base, Number(get('schrift', '1')), w, h, phone)).toFixed(2)}px`; }
const render = createRenderer(document.getElementById('game') as HTMLCanvasElement) as ReturnType<typeof createRenderer> & { gov: { frame(): string; scale: number }; back: FilmScene; post: { flash?: unknown } };
render.applySettings({ ...defaultSettings(), quality: get('q', 'high') as never }); render.gov.frame = () => 'none'; render.gov.scale = 1; render.resize();
if (isLate(id)) await FILM_PARTS[id].whole();
const deck = makeDeck(id, cast); theDeck.now = deck; const ui = createFilmScreen(document.getElementById('ui')!); ui.open({ subtitles: () => true, onSkip: () => true, votes: () => (Q.has('stimmen') ? { n: Number(Q.get('stimmen')!.split('-')[1]), yes: Number(Q.get('stimmen')!.split('-')[0]), mine: Q.has('meine') } : null) }); const t0 = performance.now(); render.setBackdrop({ kind: 'film', id, cast } as Backdrop); while (!render.back.step(50)) await new Promise((r) => setTimeout(r, 20)); /* in Schritten wie im Spiel: Nur so wartet der Bau auf Modelldateien */ deck.stage = 'ready'; deck.rolling = true; deck.lift = deck.script.handover - LIFT;
Object.assign(window, { __cost: () => { const o: Record<string, number> = {}, cam = render.back.camera, view = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); /* nur, was im Bild liegt */ render.back.scene.traverseVisible((m: any) => { if (!m.isMesh || (m.frustumCulled && !view.intersectsObject(m))) return; const g = m.geometry, n = ((g.index?.count ?? g.attributes.position?.count ?? 0) / 3) * (m.isInstancedMesh ? m.count : 1), k = `${m.name || m.type}${m.isInstancedMesh ? ' x' + m.count : ''} ${m.castShadow ? 'S' : ''} ${Math.round((g.index?.count ?? g.attributes.position?.count ?? 0) / 3)}`; o[k] = (o[k] ?? 0) + n; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k}: ${Math.round(v)}`); }, __ready: Math.round(performance.now() - t0), __deck: deck, __render: render, __still(t: number) { render.back.still(deck, t, innerWidth / innerHeight); render.frame(null, 0); ui.frame(deck, 0); return { calls: render.perf.drawCalls, tris: render.perf.triangles }; } });
