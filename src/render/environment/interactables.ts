import * as THREE from 'three';
import type { Actor, Interactable, LightPlacement } from '../../contracts/sim';
import { damp } from '../../core/math';
import { spotsOf } from '../../data/doors/layout';
import type { LiveLight } from '../core/lights';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';
import { huntSamples } from './objects/huntKinds';
import { seaSamples } from './objects/seaKinds';
import { morningSamples } from './objects/morningKinds';
import { underSamples } from './objects/underKinds';
import { fetchPlans, planSteps, plansOf } from '../props/plans';
import { npcReady } from './objects/npc';
import { createView, resourceOf, type View } from './objects/kinds';
import { Stock } from './objects/stock';
import { createMaterials } from './objects/materials';
import type { EnvCtx, EnvModule } from './types';
import { finishSteps, type Steps } from '../figures/core/tables';

const RANGE = 40, /** ab hier steht jeder, auch außerhalb des Bilds */ SEEN = 28, /** so weit vor dem Bildrand ebenso: Schatten und Lichtschein reichen hinein */ EDGE = 8, HINT = 7, RINGS = 8, /** so viele Schritte wartet ein vorab Gebautes darauf, dass die Welt es hinstellt */ EARLY = 30;
const PV = new THREE.Matrix4(), FR = new THREE.Frustum(), BALL = new THREE.Sphere();
/** Wärmekreis um ein Feuer: Koronagold ins Bernstein, nie gefüllt und ohne Pulsschlag */ const HEAT = new THREE.Color('#ffc873');
/** Bodenring jedes nutzbaren Objekts: Koronagold. Rot am Boden gehört allein den gegnerischen Angriffen. */
const RING = new THREE.Color('#ffd58a');
/** Grundlicht je Art für die Lichtkarte: Höhe, Farbe, Stärke, Reichweite, Flackern */
const LIGHT: Partial<Record<Interactable['kind'], [number, string, number, number, number]>> = { landing: [2.1, 'warm', 9, 8, 0.2], signal_fire: [3, 'warm', 70, 24, 0.35], campfire: [0.9, 'warm', 24, 12, 0.5], shrine: [1.6, '#7cc6ff', 6, 7, 0.08], cursed_shrine: [1.5, '#b04bff', 9, 7, 0.25], blood_altar: [1.2, 'warm', 4, 5, 0.35], exit_portal: [2, '#a884ff', 16, 10, 0.15], merchant: [1.8, 'warm', 12, 8, 0.15], lost_soul: [1.2, '#5fe8d8', 7, 6, 0.1], lore: [1.2, '#ffb648', 2, 4, 0.05], firebowl: [1.5, 'warm', 26, 12, 0.5], ice_door: [1.4, '#ffbe62', 26, 9, 0.2] };
/** Feuerschalen und vereiste Türen: Licht folgt dem Zustand */ const LIVE = new Set<Interactable['kind']>(['firebowl', 'ice_door', 'signal_fire']);
const RES_LIGHT: Record<string, string> = { moonwood: '#8fdcff', valtherite: '#a85bff', tidepearl: '#5ff0d0', emberglass: '#ff7a24', voidcore: '#b04bff', wintersilver: '#a6dcff', sunglass: '#ffd88a', seaamber: '#ffc774', dawnamber: '#ffc45e', bellbrass: '#ffc46a' };

/**
 * Bodenring als gestochener Strahlenkranz: Doppellinie, wandernde Marken, kurze Striche nach innen.
 * Deckung über 1 = Wärmekreis (`warm`): ruhende feine Doppellinie mit wenigen Kerben; als schmaler Reif gezeichnet, damit er kaum Bildpunkte kostet.
 */
function hintRings(ctx: EnvCtx) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uTime: ctx.u.uTime, uLinePx: engraveUniforms.uLinePx }, vertexShader: 'attribute vec4 aTint; varying vec4 vT; varying vec2 vQ; varying float vR; void main(){ vQ=position.xz; vT=aTint; vR=length(instanceMatrix[0].xyz); vec4 v=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; if(aTint.w>1.){ /* über kleine Unebenheiten hinweg */ vec4 q=projectionMatrix*vec4(v.xy,v.z+.22,1.); gl_Position.z=q.z/q.w*gl_Position.w; } }',
    fragmentShader: `varying vec4 vT; varying vec2 vQ; varying float vR; uniform float uTime,uLinePx; ${ENGRAVE_GLSL}
void main(){ float r=length(vQ)*vR,a=atan(vQ.y,vQ.x),e=vR-.06; float fw=fwidth(r)+.002;
 if(vT.a>1.){ float d=vR*.97-r,l=1.-smoothstep(.02,.02+fw,abs(d)); l=max(l,(1.-smoothstep(.008,.008+fw,abs(d-.1)))*.7); float u=abs(fract(a*3.8197)-.5)*6.2831853*r/24.; l=max(l,(1.-smoothstep(.0,.05,u-.05*(1.-clamp((d-.1)/.13,0.,1.))))*step(.1,d)*step(d,.23)*.8); float al=l*(vT.a-1.)*.8; if(al<.01) discard; gl_FragColor=vec4(vT.rgb*1.15,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 return; }
 float pulse=.5+.5*sin(uTime*2.4); float l=1.-smoothstep(.016,.016+fw,abs(r-e+.05)); float seg=step(.16,abs(fract(a*.95493+uTime*.06)-.5)*2.); l*=seg; l=max(l,(1.-smoothstep(.009,.009+fw,abs(r-e+.15)))*.8);
 float n=floor(vR*22.),u=fract(a*n/6.2831853+.5)-.5,len=.1+.16*step(.5,fract(floor(a*n/6.2831853+.5)*.5))+.06*pulse; float w=.2*(1.-clamp((e-.2-r)/len,0.,1.)); float t=(1.-smoothstep(w-.08,w+.08,abs(u)))*step(e-.2-len,r)*step(r,e-.2); l=max(l,t*.85); float al=l*vT.a*(.75+.25*pulse); if(al<.01) discard; gl_FragColor=vec4(vT.rgb*1.25+.12,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  const heat = new THREE.RingGeometry(0.915, 1, 72, 1).rotateX(-Math.PI / 2); heat.deleteAttribute('normal'); g.deleteAttribute('normal');
  const M = new THREE.Matrix4(), make = (g: THREE.BufferGeometry) => {
    const tint = new THREE.InstancedBufferAttribute(new Float32Array(RINGS * 4), 4); tint.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTint', tint); const mesh = new THREE.InstancedMesh(g, m, RINGS); mesh.name = 'Bodenringe'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.count = 0; ctx.root.add(mesh);
    return { begin() { mesh.count = 0; }, add(x: number, y: number, z: number, r: number, c: THREE.Color, a: number) { const n = mesh.count; if (n >= RINGS) return; mesh.setMatrixAt(n, M.makeScale(r, 1, r).setPosition(x, y, z)); tint.setXYZW(n, c.r, c.g, c.b, a); mesh.count = n + 1; }, end() { if ((mesh.visible = mesh.count > 0)) mesh.instanceMatrix.needsUpdate = tint.needsUpdate = true; }, free() { mesh.dispose(); g.dispose(); } };
  };
  const hint = make(g), warm = make(heat); return { hint, warm, begin() { hint.begin(); warm.begin(); }, end() { hint.end(); warm.end(); }, dispose() { hint.free(); warm.free(); m.dispose(); } };
}
interface Entry { v: View | null; kind: string; stamp: number; /** steht schon, ehe die Welt es kennt (`GameSession.soon`), höchstens bis zu diesem Schritt */ early?: number; /** Licht, das dem Zustand folgt */ fire?: LiveLight }
/** Zeichnet alle Interaktionsobjekte des Zustands; Liste darf sich jederzeit ändern (Zuordnung über id). */
export const createInteractables = (ctx: EnvCtx, ahead?: boolean): EnvModule => finishSteps(interactableSteps(ctx, ahead));
export function* interactableSteps(ctx: EnvCtx, ahead = ctx.map.regionId !== 'hub'): Steps<EnvModule> {
  const M = createMaterials(ctx), rings = hintRings(ctx), views = new Map<number, Entry>(), fires: LiveLight[] = [], group = new THREE.Group(); let t = 0, stamp = 0; ctx.root.add(group, M.warm);
  // Ohne Vorlauf (Zuflucht) sind die Modelle beim Laden noch unbekannt, dort zeichnet jedes Objekt sich selbst
  const stock = ahead ? new Stock(ctx, group) : null, leave = (v: View) => { stock?.remove(v.parts); group.remove(v.root); v.dispose(); };
  for (const i of ctx.map.interactables) { const l = LIGHT[i.kind], res = i.kind === 'resource' ? RES_LIGHT[resourceOf(i, ctx.theme.id)] : undefined, p: LightPlacement | null = l ? { x: i.x, z: i.z, y: l[0], color: l[1] === 'warm' ? ctx.theme.warm : l[1], intensity: l[2], range: l[3], flicker: l[4] } : res ? { x: i.x, z: i.z, y: 0.8, color: res, intensity: 4, range: 6, flicker: 0.06 } : null;
    // Feuerschalen gehen im Spiel an und aus: Ihr Licht steht mit wechselnder Stärke auf der Karte (LiveLights)
    if (p && LIVE.has(i.kind)) { const l: LiveLight = { ...p, full: p.intensity, intensity: i.state === 1 ? p.intensity : 0 }; fires.push(l); ctx.light(l); continue; }
    if (p && !ctx.map.lights.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.5)) ctx.light(p); }
  // Die Lampen des Archivs stellt erst die Regel des Ortes hin; ihr Licht muss beim Laden schon auf der Karte stehen
  const den = ctx.map.rooms.find((r) => r.tags.includes('door:archive')); if (den) for (const q of spotsOf('archive', 'lamps', den)) if (!fires.some((l) => Math.abs(l.x - q.x) + Math.abs(l.z - q.z) < 0.5)) { const l: LiveLight = { x: q.x, z: q.z, y: 1.5, color: ctx.theme.warm, intensity: 0, full: 24, range: 9, flicker: 0.3 }; fires.push(l); ctx.light(l); }
  // Jede Art einmal beim Laden bauen, statt beim ersten Näherkommen das Bild anzuhalten: alles auf der Karte (Kennungen vergibt die Welt der Reihe nach ab 1, sie bestimmen die Spielart) und was die Regie später hinstellt.
  // Die Muster stehen bis zum ersten echten Bild da, damit auch ihre Programme gezeichnet sind. Die Zuflucht steht ohnehin vom ersten Bild an im Blick.
  const caged = ctx.map.interactables.some((i) => i.kind === 'quest' && i.data.look === 'cage') ? [0, 1, 2].map((n) => ({ kind: 'npc' as const, data: { npc: 'woodcutter', n } })) : [];
  const later = ([['exit_portal', {}], ['chest', { tier: 1 }], ['chest', { tier: 2 }], ['chest', { tier: 3 }], ['chest', { tier: 4 }]] as const).map(([kind, data]) => ({ kind, data })), blank = { x: 0, z: 0, rot: 0, radius: 1, state: 0, prompt: '', hold: 0, roomId: -1, progress: 0 };
  let samples: View[] = [], n = 0; if (ahead) for (const i of [...ctx.map.interactables, ...later, ...caged, /* Spuren, Lager und Funde stellt die Jagd erst kurz nach dem Start hin */ ...(ctx.map.interactables.some((i) => i.data.shovel) ? ['sled', 'sledge'].map((look) => ({ kind: 'quest' as const, data: { sled: true, look, heat: 10, wood: 4 } })) : []), ...(ctx.map.interactables.some((i) => i.data.folk === 'cellar') ? [{ kind: 'quest' as const, data: { bell: true, look: 'handbell' } }] : []), ...huntSamples(ctx.map.regionId), ...seaSamples(ctx.map), ...morningSamples(ctx.map), ...underSamples(ctx.map.regionId)]) { const v = createView(ctx, M, { ...blank, ...i, id: ++n } as Interactable); if (v) { samples.push(v); stock?.learn(v.parts, v.spare); } yield; } for (const v of samples) { group.add(v.root); /* gezeichnet wird aus dem Stapel: Die Einzelnetze müssen dafür nicht auf die Grafikkarte */ if (stock) for (const p of v.parts) p.mesh.layers.disable(0); }
  // Mit Stapel stehen die Lagen schon vor dem Bild fest. Three.js rechnete sie beim Zeichnen für alle Teile ein zweites Mal
  const settle = () => THREE.Group.prototype.updateMatrixWorld.call(group); if (stock) { settle(); group.updateMatrixWorld = () => {}; }
  stock?.open(); yield; const clear = () => { for (const v of samples) leave(v); samples = []; };
  /** Ding, das neu in Sicht kommt; null, solange sein Bauplan fehlt */
  const bring = (i: Interactable) => { if (!fetchPlans(plansOf([i])) /* erst im Lauf hingestellt: gleich */) return null; const e: Entry = { v: createView(ctx, M, i), kind: i.kind, stamp, fire: LIVE.has(i.kind) ? fires.find((l) => Math.abs(l.x - i.x) + Math.abs(l.z - i.z) < 0.5) : undefined }; views.set(i.id, e); if (e.v) { group.add(e.v.root); stock?.add(e.v.parts); } return e; };
  /** Im Bild oder dicht daneben. Für Gefährten und den Leuchtturm öffnet sich der Ausschnitt über `SEEN` hinaus */
  const near = (i: Interactable) => { BALL.center.set(i.x, ctx.field.heightAt(i.x, i.z) + 1, i.z); BALL.radius = EDGE; return FR.intersectsSphere(BALL); };
  const reach = (i: Interactable, f: THREE.Vector3) => Math.sqrt((i.x - f.x) ** 2 + (i.z - f.z) ** 2);
  return {
    *arrive(f, s) { clear(); for (const i of ctx.loot?.(s) ?? []) { if (ctx.files) yield* ctx.files([{ kind: String(i.data.look), variant: 0, x: 0, z: 0, rot: 0 }]); /* sonst entstünde es aus dem Bauplan und später noch einmal aus der Datei */ createView(ctx, M, { ...blank, ...i, id: 1 } as Interactable)?.dispose(); yield; } /* nur gebaut, damit sein Modell im Vorrat liegt, wenn der Dieb damit losläuft */ for (const i of s.state.interactables) if (!views.has(i.id) && reach(i, f) <= RANGE) { bring(i); yield; }
      if (s.soon?.length) { yield* planSteps(plansOf(s.soon)); for (const i of s.soon) if (!views.has(i.id) && reach(i, f) <= RANGE) { const e = bring(i); if (e) e.early = s.state.tick + EARLY; yield; } } },
    update(dt, f, s, cam) {
      if (!s) return; let fresh = 0; if (samples.length) clear(); if (ahead) FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); t += dt; stamp++; rings.begin(); let live = 0; const hero = ctx.u.uHero.value;
      for (const i of s.state.interactables) {
        let e = views.get(i.id); if (e && e.kind !== i.kind) { if (e.v) leave(e.v); views.delete(i.id); e = undefined; }
        const d = reach(i, f); if (!e) { if (d > RANGE || (ahead && d > SEEN && !npcReady(i, ctx.map.interactables, ctx.q) && !near(i)) /* noch nicht im Bild: Die Bühne baut ihn in Scheiben, am Stück hielte es 30 bis 45 ms an */ || (fresh && stamp > 1) /* eines je Bild: Stellt ein Ablauf mehreres zugleich hin, kostet sonst alles dasselbe Bild */) continue; fresh++; e = bring(i) ?? undefined; if (!e) continue; }
        e.stamp = stamp; e.early = undefined; live++; const v = e.v; if (!v) continue; v.root.visible = d < RANGE; if (d >= RANGE) continue;
        const h = Math.sqrt((i.x - hero.x) ** 2 + (i.z - hero.z) ** 2), want = i.data?.call ? 1 /* hierher mit der Last: von Weitem zu sehen */ : v.usable(i) && h < HINT ? Math.min(1, (HINT - h) / 1.5) : 0; v.near = damp(v.near, want, 5, dt); if (v.near < 0.005) v.near = 0; const back = i.data?.back as number | undefined, holder = back ?? (i.state === 1 ? i.data?.by : 0), by = holder ? s.state.actors.find((o) => o.id === holder) : undefined; if (by) carry(v.root, by, s.alpha, back ? HOLD.behind : HOLD.ahead); else { v.root.position.x = i.x; v.root.position.z = i.z; } if (by || v.up) { const g = (v.up = Math.min(1, Math.max(0, (v.up ?? 0) + (by ? dt : -dt) / HOLD.time))), e = g * g * (3 - 2 * g); v.root.position.y = ctx.field.heightAt(v.root.position.x, v.root.position.z) - 0.02 + e * HOLD.up; v.root.scale.setScalar(1 - (1 - HOLD.size) * e); } v.draw(i, dt, t, s, cam);
        if (v.heat) { if (e.fire) e.fire.intensity = e.fire.full * v.heat.k; if (v.heat.ring > 0.01) rings.warm.add(i.x, v.root.position.y + 0.08, i.z, v.heat.r * (0.7 + 0.3 * v.heat.ring), HEAT, 1 + v.heat.ring); }
        if (v.ring && v.near > 0) rings.hint.add(i.x, v.root.position.y + 0.075, i.z, v.ring * (0.86 + 0.14 * v.near), v.hue ?? RING, v.near);
      }
      rings.end(); if (live < views.size) for (const [id, e] of views) if (e.stamp !== stamp && !(e.early! > s.state.tick) && !s.state.interactables.some((i) => i.id === id)) { if (e.v) leave(e.v); views.delete(id); }
      if (stock) { settle(); stock.pull(cam); }
    },
    dispose() { stock?.dispose(); clear(); for (const e of views.values()) e.v?.dispose(); views.clear(); M.dispose(); rings.dispose(); ctx.root.remove(group, M.warm); },
  };
}
/** Getragenes liegt vor der Brust in beiden Händen (Haltung `load` in figures/anim/folk.ts), auf den Zwischenpositionen der Figur: Sonst ruckelt es bei Mitspielern hinterher. */
function carry(root: THREE.Object3D, a: Actor, k: number, ahead: number) { const f = a.pf + Math.atan2(Math.sin(a.facing - a.pf), Math.cos(a.facing - a.pf)) * k; root.position.x = a.px + (a.x - a.px) * k + Math.sin(f) * ahead; root.position.z = a.pz + (a.z - a.pz) * k + Math.cos(f) * ahead; root.rotation.y = f; }
/** Lage der Last: Abstand vor dem Leib oder, beim Dieb, auf dem Rücken, Höhe über dem Boden (m), Größe; so lange dauert Aufheben und Absetzen (s) */
const HOLD = { ahead: 0.6, behind: -0.4, up: 0.8, size: 0.66, time: 0.3 };
