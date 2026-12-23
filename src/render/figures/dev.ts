/**
 * Figurenvorschau (nur Entwicklung): figures.html?id=guardian&weapon=sword_shield&tier=2&wt=2&clip=attack1&view=close|game|back|side|top
 * Bilderbogen: &sheet=<clip,clip,…>&n=<Bilder je Clip> · Aufstellung: &lineup=id,id,… · &status=burn,freeze&elite=volatile&phase=2&bg=light|none (none = freigestellt)
 * Eigene Bewegungen: @<Fähigkeit> statt eines Clips, z. B. &id=chain_smith&sheet=@intro,@cs_hammer,@stagger,death
 */
import * as THREE from 'three';
import { installShadowOnly } from '../core/shadowOnly';
import type { AnimClip, StatusId, EliteModId } from '../../contracts/ids';
import { MIDBOSS_IDS, type MidbossId } from '../../contracts/ids';
import type { Actor, FigureLook } from '../../contracts/sim';
import { Abilities } from '../../sim/registry';
import '../../sim/content';
import { qualityFor, type Tier } from '../quality';
import { engraveUniforms, engravedMaterial } from '../style/engraving';
import { IDLE_ACTOR, RiggedFigure } from './figure';
import { createFigure, type Figure } from './index';
import { HERO_MODELS, MODELS } from './models';

const Q = new URLSearchParams(location.search), get = (k: string, d: string) => Q.get(k) ?? d, list = (k: string) => get(k, '').split(',').filter(Boolean);
const canvas = document.getElementById('c') as HTMLCanvasElement, gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: get('bg', '') === 'none' }); gl.shadowMap.enabled = true; installShadowOnly(gl); gl.setPixelRatio(+get('dpr', '1')); gl.setSize(innerWidth, innerHeight, false); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = +get('exp', '1');
const light = get('bg', 'dark') === 'light', scene = new THREE.Scene(); scene.background = new THREE.Color(light ? '#d9ccb0' : '#0e1424'); const cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 300);
const sun = new THREE.DirectionalLight('#d4e2ff', 2.9); sun.position.set(-5, 8.45, -5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0008; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 40 }); scene.add(sun, new THREE.HemisphereLight('#94a4d0', '#4c3f34', 1.35)); const warm = new THREE.PointLight('#ff9b52', light ? 0 : 14, 12); warm.position.set(3, 2.2, 2.5); scene.add(warm); if (get('soft', '')) { sun.position.set(-1.6, 4, 7); sun.color.set('#fff0dc'); sun.intensity = 2.4; warm.intensity = 0; } // soft=1: weiches Licht von vorn wie im Gespräch
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), engravedMaterial({ color: light ? '#cfc09c' : '#8f8a78', vertexColors: false }, { space: 'world', hatch: 0.5 })); floor.receiveShadow = true; scene.add(floor); if (get('bg', '') === 'none') { floor.visible = false; scene.background = null; gl.setClearColor(0, 0); }

{ const r = +get('dpr', '1'), set = () => { engraveUniforms.uResolution.value.set(innerWidth * r, innerHeight * r); }; engraveUniforms.uInk.value.set('#160f24'); engraveUniforms.uLinePx.value = Math.max(4.4, 4.6 * r); engraveUniforms.uOutlinePx.value = Math.max(1.1, 1.25 * r); set(); addEventListener('resize', set); } // wie Renderer.resize
if (get('mag', '')) Object.assign(canvas.style, { transform: `scale(${get('mag', '1')})`, imageRendering: 'pixelated' }); // Bildmitte pixelgenau vergrößern
const q = { ...qualityFor(get('q', 'high') as Tier), outline: get('outline', 'hull') as 'hull' | 'depth' }; let seq = 1;
export function makeActor(id: string, o: Partial<Actor> = {}): Actor {
  const hero = id in HERO_MODELS, boss = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'].includes(id), look: FigureLook = { weapon: get('weapon', hero ? { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff', c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' }[id] ?? 'none' : 'none') as FigureLook['weapon'], armorTier: +get('tier', '2'), weaponTier: +get('wt', '2'), tint: get('tint', { guardian: '#2f5fb0', shade: '#a03cff', arcanist: '#5a48c0', soulcaller: '#2fa894', c_guardian: '#4a6a9c', c_arcanist: '#4a7fd0', c_hunter: '#5c7a45', c_healer: '#3fae8c' }[id] ?? '#5a3fa0') };
  return { ...IDLE_ACTOR, kind: hero ? 'player' : 'enemy', team: hero || id.startsWith('c_') ? 'heroes' : 'foes', defId: id, look: hero ? look : null, hp: 100, stats: { maxHp: 100 }, scale: +get('scale', '1'), statuses: list('status').map((s) => ({ id: s as StatusId, t: 9, dur: 9, stacks: 1, srcId: 0, value: 0 })), elite: list('elite') as EliteModId[], shield: +get('shield', '0'), boss: boss ? { id, phase: +get('phase', '1'), phases: 3, transition: 0 } : null, ...(MIDBOSS_IDS.includes(id as MidbossId) ? { midboss: { id: id as MidbossId, phase: +get('phase', '1'), phases: 2, transition: 0 } } : {}), anim: { clip: 'idle', t: 0, dur: 0, seq: 0 }, ...o } as unknown as Actor;
}
const PH: [number, number, number] = get('timing', '0.3,0.18,0.42').split(',').map(Number) as [number, number, number], PHASED = new Set<string>(['attack1', 'attack2', 'attack3', 'heavy', 'thrust', 'sweep', 'slam', 'spin', 'leap', 'dash', 'cast', 'castUp', 'castGround', 'channel', 'summon', 'throw', 'bow', 'shout', 'roar', 'parry']), DUR: Record<string, number> = { dodge: 0.42, hit: 0.35, stagger: 1.1, death: 1.2, revive: 0.8, spawn: 0.9 }, SPEED: Record<string, number> = { walk: 1.7, run: 4.6, sprint: 7 };
/** Zeiten einer Aktion `@id`: Fähigkeit oder Zustand eines Bosses */
const STATE: Record<string, number> = { intro: 2.6, turn: 2.2, phase: 3.2, stagger: 2 };
const actOf = (c: string) => { const d = Abilities.find(c.slice(1)); return d ? { id: d.id, clip: d.anim, w: d.windup, a: d.active, r: d.recover } : { id: c.slice(1), clip: c === '@stagger' ? 'stagger' : 'roar', w: 0, a: 0, r: STATE[c.slice(1)] ?? 2 }; };
export const clipLength = (c: string) => (c[0] === '@' ? actOf(c).w + actOf(c).a + actOf(c).r : PHASED.has(c) ? PH[0] + PH[1] + PH[2] : DUR[c] ?? (c in SPEED ? 0.8 : 2));
/** Setzt den Clip so, wie die Simulation es täte. */
export function setClip(a: Actor, c: string) {
  if (c[0] === '@') { const o = actOf(c); a.anim = { clip: o.clip as AnimClip, t: 0, dur: o.w + o.a + o.r, seq: ++seq }; a.action = { id: o.id, phase: 'windup', t: 0, windup: o.w, active: o.a, recover: o.r, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 }; return; }
  a.dead = c === 'death'; a.deadT = 0; a.downed = c === 'downed'; a.guarding = c === 'guard'; a.anim = { clip: c as AnimClip, t: 0, dur: PHASED.has(c) ? PH[0] + PH[1] + PH[2] : DUR[c] ?? 0, seq: ++seq }; a.action = PHASED.has(c) ? { id: 'dev', phase: 'windup', t: 0, windup: PH[0], active: PH[1], recover: PH[2], aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } : null; }
interface Unit { f: Figure; a: Actor; x: number; z: number; yaw: number; clip: string }
const units: Unit[] = []; const treadmill = get('move', '0') === '0';
function advance(n: Unit, dt: number) {
  const { a, f } = n; a.anim.t += dt; if (a.action) { a.action.t += dt; if (a.action.t > a.action.windup + a.action.active + a.action.recover) a.action = null; } if (a.dead) a.deadT += dt; const sp = SPEED[n.clip] ?? 0, strafe = get('dir', 'f'); f.root.rotation.y = n.yaw; const dir = n.yaw + ({ l: Math.PI / 2, r: -Math.PI / 2, b: Math.PI }[strafe] ?? 0);
  if (sp) { f.root.position.x += Math.sin(dir) * sp * dt * a.scale; f.root.position.z += Math.cos(dir) * sp * dt * a.scale; } f.update(a, dt, null);
}
/** Laufband: Figur nach dem Bewegen zurücksetzen, ohne die Geschwindigkeitsmessung zu stören, geschieht über Verschieben der Kamera nicht möglich → Darstellung in eigener Gruppe. */
function place(id: string, x: number, z: number, yaw: number, clip = 'idle'): Unit { const a = makeActor(id), f = createFigure(a, q), g = new THREE.Group(), net = get('net', ''); if (net && f instanceof RiggedFigure) { const m = f.model; if (m.far) Object.assign(m, { geometry: net === 'far' ? m.far : net === 'near' ? m.geometry : m.solid, far: undefined }); f.mesh.geometry = m.geometry; } // net=full|near|far: Netzstufen vergleichen; ohne Angabe wählt die Größe im Bild
  g.add(f.root); scene.add(g); g.position.set(x, 0, z); { const m = get('mien', ''); if (m && f instanceof RiggedFigure) (f as unknown as { xc: { mien: unknown } }).xc.mien = Object.fromEntries(m.split(',').map((e) => { const [k, v] = e.split(':'); return [k, k === 'look' ? v!.split('/').map(Number) : +v!]; })); } // mien=smile:1,talk:0.3 hält den Ausdruck fest
  const n: Unit = { f, a, x, z, yaw, clip }; setClip(a, clip); units.push(n); return n; }
const settle = (n: Unit) => { if (!treadmill) return; const p = n.f.root.position; n.f.root.parent!.position.set(n.x - p.x, 0, n.z - p.z); };
const sheet = list('sheet'), lineup = list('lineup'), id = get('id', 'guardian'), view = get('view', 'close'), cx = new THREE.Vector3(0, 0.95, 0); let radius = 3.6;
const YAW: Record<string, number> = { front: 0, close: 0.6, side: Math.PI / 2, back: Math.PI - 0.5, left: -Math.PI / 2, game: 0.7, top: 0 };
function frameCam(w: number, h: number, zoom: number) { const el = view === 'game' ? 0.96 : view === 'top' ? 1.35 : +get('el', '0.22'); const fov = (35 * Math.PI) / 360, d = view === 'game' && !sheet.length && !Q.get('fit') ? 26 : Math.max(h / 2 / Math.tan(fov), w / 2 / Math.tan(fov) / cam.aspect) * 1.12 * zoom; cam.position.set(cx.x, cx.y + Math.sin(el) * d, cx.z + Math.cos(el) * d); cam.lookAt(cx); }
const H = +get('h', '2.1'), zoom = +get('zoom', '1'), face = +get('yaw', String(YAW[view] ?? 0.6));
if (sheet.length) { // Zeilen = Clips, Spalten = Zeitpunkte
  const n = +get('n', '8'), sp = +get('gap', String(H * 0.8)), rowH = H * 1.18; cx.set(((n - 1) * sp) / 2, (-(sheet.length - 1) * rowH) / 2 + H * 0.48, 0); floor.visible = false; warm.visible = false; scene.background = new THREE.Color('#cbbd9c');
  sheet.forEach((c, r) => { const L = clipLength(c); for (let i = 0; i < n; i++) { const u = place(id, i * sp, 0, face, 'idle'); u.f.root.parent!.position.y = -r * rowH; for (let k = 0; k < 20; k++) advance(u, 1 / 60); u.clip = c; const loop = c in SPEED; setClip(u.a, c); const T = loop ? 1.2 + (i / n) * L : (L * (i + 0.5)) / n; if (loop) (u.f as unknown as { loco: { phase: number } }).loco && ((u.f as unknown as { loco: { phase: number } }).loco.phase = 0); for (let t = 0; t < T; t += 1 / 60) advance(u, 1 / 60); const p = u.f.root.position; u.f.root.parent!.position.set(u.x - p.x, -r * rowH - u.a.y, -p.z); } });
  frameCam(n * sp + 0.3, sheet.length * rowH, zoom); Object.assign(window, { __ready: true }); gl.render(scene, cam);
} else {
  const ids = lineup.length ? lineup : [id], gap = +get('gap', '1.5'); ids.forEach((k, i) => place(k, (i - (ids.length - 1) / 2) * gap, 0, face, get('clip', 'idle'))); cx.y = view === 'game' ? 0.8 : +get('cy', String(H * 0.46)); radius = ids.length * gap; frameCam(ids.length > 1 ? radius + 0.5 : H * 0.9, H, zoom);
  const until = +get('t', '-1'), bar = document.getElementById('bar')!; if (until >= 0) { for (let t = 0; t <= until; t += 1 / 60) for (const u of units) advance(u, 1 / 60); units.forEach(settle); gl.render(scene, cam); Object.assign(window, { __ready: true, /* Flimmermessung: Bild um Bruchteile eines Pixels verschieben bzw. Zeit fortschreiben */ __frame: (dx: number, dt = 0) => { if (dt) for (const u of units) { advance(u, dt); settle(u); } cam.setViewOffset(innerWidth, innerHeight, dx, 0, innerWidth, innerHeight); gl.render(scene, cam); return canvas.toDataURL(); }, __engrave: engraveUniforms, __info: { calls: gl.info.render.calls, all: gl.info.render.triangles, tris: units.map((u) => [u.a.defId, ((u.f.root.children[0] as THREE.Mesh).geometry.userData.body / 3) | 0]) } }); }
  else { const sel = (name: string, opts: string[], cur: string) => { const e = document.createElement('select'); for (const o of opts) e.add(new Option(o, o, false, o === cur)); e.onchange = () => { Q.set(name, e.value); location.search = Q.toString(); }; bar.append(e); }; sel('id', [...Object.keys(HERO_MODELS), ...Object.keys(MODELS)], id); sel('clip', ['idle', 'walk', 'run', 'sprint', 'dodge', ...PHASED, 'guard', 'hit', 'stagger', 'stun', 'downed', 'death', 'revive', 'interact', 'spawn', 'victory'], get('clip', 'idle')); sel('view', Object.keys(YAW), view); sel('tier', ['0', '1', '2', '3', '4', '5'], get('tier', '2')); sel('wt', ['0', '1', '2', '3', '4', '5'], get('wt', '2'));
    let last = performance.now(); const loop = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; for (const u of units) { advance(u, dt); settle(u); const L = clipLength(u.clip); if (!(u.clip in SPEED) && u.clip !== 'idle' && u.a.anim.t > L + 0.8) setClip(u.a, u.clip); } gl.render(scene, cam); document.getElementById('info')!.textContent = `${gl.info.render.calls} Aufrufe · ${gl.info.render.triangles} Dreiecke`; requestAnimationFrame(loop); }; requestAnimationFrame(loop); Object.assign(window, { __ready: true }); }
  addEventListener('resize', () => { gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
}
