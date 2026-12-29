/**
 * Läuft in einer leeren Hilfsseite und zeichnet eine Figur des Spiels freigestellt: gleiches Licht und gleicher Stich wie in der Figurenvorschau, durchsichtiger Grund.
 * Aufruf nur über `src/ui/dev/portraits.mjs`.
 */
import '../../../render/dev/all';
import * as THREE from 'three';
import type { Actor, FigureLook } from '../../../contracts/sim';
import { IDLE_ACTOR } from '../../../render/figures/figure';
import { createFigure, createNpcFigure, type Figure } from '../../../render/figures';
import { installShadowOnly } from '../../../render/core/shadowOnly';
import { qualityFor } from '../../../render/quality';
import { engraveUniforms } from '../../../render/style/engraving';
import '../../../sim/content';
import { Companions, Enemies } from '../../../sim/registry';

const WEAPON: Record<string, FigureLook['weapon']> = { c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' };
/** Klassen: Waffe und Umhangfarbe des Bildnisses, Kennung `hero_…` */ const HERO: Record<string, [FigureLook['weapon'], string]> = { guardian: ['sword_shield', '#2f5fb0'], shade: ['daggers', '#a03cff'], arcanist: ['staff', '#5a48c0'], soulcaller: ['soulstaff', '#2fa894'] };
/** Blattmaß beim Zeichnen; verkleinert wird danach, das glättet die Linien */ const S = 1600;
const canvas = document.createElement('canvas'), gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.shadowMap.enabled = true; installShadowOnly(gl); gl.setPixelRatio(1); gl.setSize(S, S, false); gl.setClearColor(0, 0); gl.toneMapping = THREE.NeutralToneMapping;
engraveUniforms.uInk.value.set('#160f24'); engraveUniforms.uResolution.value.set(S, S);
const q = { ...qualityFor('high'), outline: 'hull' as const };

export interface Shot { /** Kennung aus den Registern oder `npc_…` */ id: string; /** Drehung zum Betrachter */ yaw: number; /** sichtbarer Anteil der Höhe, vom Scheitel an */ part: number; /** Höhe des fertigen Bilds */ h: number; /** Höhe der Linien im Verhältnis zum fertigen Bild */ line: number }
export const lists = () => ({ /** Zwischengegner haben eigene Bilder in public/gegner */ enemies: Enemies.all().filter((e) => !e.midboss).map((e) => ({ id: e.id as string, boss: !!e.boss })), mates: Companions.all().map((c) => c.id as string), heroes: Object.keys(HERO).map((k) => 'hero_' + k) });

/** Läuft eine Sekunde an und hält dann erst an, wenn die Lider offen sind und Corvins Münze in der Hand liegt: Niemand blinzelt auf seinem Bildnis */
function openEyed(f: Figure, step: () => void) {
  const lid = new THREE.Vector3(), jaw = new THREE.Vector3(), gap = () => (f.bone?.('x_lid', lid) && f.bone('x_jaw', jaw) ? lid.distanceTo(jaw) : 0);
  const flying = () => !!f.bone?.('x_coin', lid) && f.bone('handR', jaw) && lid.distanceTo(jaw) > 0.125;
  let open = 0; for (let i = 0; i < 60; i++) { step(); if (i > 15) open = Math.max(open, gap()); } for (let i = 0; i < 240 && (gap() < open * 0.985 || flying()); i++) step();
}
function figureOf(id: string) {
  if (id.startsWith('npc_')) { const f = createNpcFigure(id.slice(4), q); openEyed(f, () => f.tick?.(1 / 60)); return f; }
  const own = id.startsWith('hero_') ? HERO[id.slice(5)] : undefined, mate = !!own || id.startsWith('c_'), boss = !!Enemies.find(id)?.boss, look = own ? { weapon: own[0], armorTier: 3, weaponTier: 2, tint: own[1] } : mate ? { weapon: WEAPON[id] ?? 'none', armorTier: 2, weaponTier: 2, tint: '#888' } : null;
  const a = { ...IDLE_ACTOR, kind: mate ? 'player' : 'enemy', team: mate ? 'heroes' : 'foes', defId: own ? id.slice(5) : id, look, hp: 100, stats: { maxHp: 100 }, scale: 1, statuses: [], elite: [], shield: id === 'veil_walker' ? 30 : 0 /* mit Leintuch */, boss: boss ? { id, phase: 1, phases: 3, transition: 0 } : null, anim: { clip: 'idle', t: 0, dur: 0, seq: 0 } } as unknown as Actor;
  const f = createFigure(a, q); openEyed(f, () => { a.anim.t += 1 / 60; f.update(a, 1 / 60, null); }); return f;
}
/** Zeilen und Spalten mit Farbe */
function bounds(c: CanvasRenderingContext2D, w: number, h: number) { const d = c.getImageData(0, 0, w, h).data; let l = w, r = 0, t = h, b = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]! > 40) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } return { l, r, t, b }; }

export async function portrait(o: Shot): Promise<string> {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#dfe6ff', 3); sun.position.set(-5, 8, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0008; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -6, far: 40 });
  const warm = new THREE.PointLight('#ff9b52', 10, 14); warm.position.set(3.4, 1.6, 3); scene.add(sun, new THREE.HemisphereLight('#a6b2da', '#5b4a3c', 1.5), warm);
  const f = figureOf(o.id), g = new THREE.Group(); f.root.rotation.y = o.yaw; g.add(f.root); f.root.position.set(0, 0, 0); scene.add(g);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 300), page = document.createElement('canvas'), c = page.getContext('2d', { willReadFrequently: true })!; page.width = page.height = S;
  // Zuerst weit weg, dann so nah, dass der gewünschte Teil das Blatt füllt
  let cy = 3, cx = 0, view = 14; const shoot = (line: number) => { engraveUniforms.uLinePx.value = line * 4.4; engraveUniforms.uOutlinePx.value = line * 1.3; const d = view / 2 / Math.tan((12 * Math.PI) / 180); cam.position.set(cx, cy + d * 0.12, d); cam.lookAt(cx, cy, 0); gl.render(scene, cam); c.clearRect(0, 0, S, S); c.drawImage(canvas, 0, 0); return bounds(c, S, S); };
  for (let i = 0; i < 3; i++) { const b = shoot(1), k = view / S, tall = (b.b - b.t) * k, wide = (b.r - b.l) * k, top = cy + (S / 2 - b.t) * k; if (o.part < 1) { if (i) break; const h = tall * o.part; cx += ((b.l + b.r) / 2 - S / 2) * k; cy = top - h / 2; view = Math.max(h, 0.1) * 1.08; } else { cx += ((b.l + b.r) / 2 - S / 2) * k; cy = top - tall / 2; view = Math.max(tall, wide) * 1.06; } }
  let b = shoot(1); const high = b.b - b.t, scale = high / o.h; b = shoot(Math.max(1, scale * o.line)); if (o.part < 1) b.b = S - 1;
  // In zwei Schritten verkleinern, sonst flimmern die Stichlinien
  const w = b.r - b.l + 1, h = b.b - b.t + 1, out = document.createElement('canvas'); out.height = o.h; out.width = Math.round((w * o.h) / h); const x = out.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(page, b.l, b.t, w, h, 0, 0, out.width, out.height);
  scene.clear(); return out.toDataURL('image/webp', 0.84);
}
