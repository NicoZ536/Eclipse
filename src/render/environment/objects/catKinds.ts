/** Kuschel und Gizmo in der Zuflucht. Was sie tun, sagt die Simulation (sim/world/cats.ts); hier kommen Blick, Schnurren und der weiche Gang dazu. */
import * as THREE from 'three';
import type { Actor, Interactable, InteractableKind } from '../../../contracts/sim';
import { angleDiff, clamp, damp } from '../../../core/math';
import { moodOf, type CatAct, type CatPose } from '../../figures/models/cats_mood';
import { idleActor, npcFigure } from './npc';
import type { Rig, Spec } from './kinds';
import { closeUp } from '../../closeup';
import { BED_Y, bedTop } from './catModels';
import type { CatAngel, Perch } from './catAngel';
import { Late } from '../../../core/late';

/** Flügel und Schein erscheinen nur unter dem Schild: ein eigenes Stück, gleich nach der Welt geholt, damit es vor dem Aufbau der Zuflucht da ist */
const angels = new Late('Flügel', () => import('./catAngel')); if (typeof window !== 'undefined') angels.fetch();

/** Wen sie ansehen, wenn er so nah ist (m) */ const NOTICE = 5.5, /** so weit erkennen sie im Laufen jemanden, m */ SIGHT = 8, /** Augenhöhe der Kater und eines hockenden Helden */ EYE = 0.5, KNEEL = 0.95, STANDING = 1.6, /** unter dem Holzschild sehen sie in die Kamera, die so weit davor steht */ LENS = 2.2, /** von den Gelenken der Schulterblätter bis aufs Fell: Kuschel, Gizmo */ SKIN = [0.055, 0.07];
/** Der nächste Held, den der Kater ohne Verrenkung ansehen kann */
function seen(l: readonly Actor[], i: Interactable, within = NOTICE): Actor | null { let best: Actor | null = null, bd = within; for (const a of l) if (a.kind === 'player' && !a.dead) { const d = Math.hypot(a.x - i.x, a.z - i.z); if (d < bd) { bd = d; best = a; } } return best; }

/** Auf der Decke stehen sie auf ihr, nicht in ihr */
function lift(l: readonly Interactable[], x: number, z: number): number { const b = l.find((i) => i.kind === 'cat' && i.data?.bed); if (!b) return 0; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot); return bedTop(dx * c - dz * s, dx * s + dz * c); }

export const CAT_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  cat(r, i) {
    if (i.data?.bed) { const bed = r.part('cat_bed', 0, r.solid()); bed.castShadow = bed.receiveShadow = false; /* die breite Schattenschraffur verschluckte aus der Ferne das Fell */ bed.position.y = BED_Y; return { tint: '#ffe2a8', ring: 0, usable: () => false, draw() {} }; }
    const kuschel = i.data?.cat !== 'gizmo', id = kuschel ? 'cat_kuschel' : 'cat_gizmo', fig = npcFigure(id, r.ctx.q), act = idleActor(id), mood = moodOf(act), at = { x: i.x, z: i.z }; let turn = i.rot, pet = 0; mood.mate = kuschel ? 1 : -1; mood.seed = kuschel ? 0 : 1; if (fig) r.root.add(fig.root);
    let angel: CatAngel | null = null; const wear = () => { const made = angels.fetch(); if (!angel && made) r.root.add((angel = new made.CatAngel(kuschel ? { wing: 1.45, halo: 0.082, over: 0.245, mate: 1 } : { wing: 1.45, halo: 0.086, over: 0.228, mate: -1 }, r.ctx.theme.exposure)).root); return angel; };
    const perch: Perch = { back: new THREE.Vector3(), head: new THREE.Vector3(), turn: 0, lean: 0 }, right = new THREE.Vector3(), rump = new THREE.Vector3(); wear();
    return { tint: '#ffe2a8', ring: 0, usable: () => false, dispose() { fig?.dispose?.(); angel?.dispose(); }, draw(q, dt, _t, s) {
      if (!fig) return; const d = q.data ?? {}, patted = Array.isArray(d.pat) && d.pat.length > 0;
      // Die Figur misst ihren Gang am eigenen Weg: Sie steht darum in Weltkoordinaten und läuft den Schritten der Simulation weich nach
      const k = 1 - Math.exp(-dt * 14); if (Math.abs(q.x - at.x) + Math.abs(q.z - at.z) > 4) { at.x = q.x; at.z = q.z; turn = q.rot; } at.x += (q.x - at.x) * k; at.z += (q.z - at.z) * k; turn += angleDiff(turn, q.rot) * k; r.root.rotation.y = 0; r.root.position.set(0, r.ctx.field.heightAt(at.x, at.z) + lift(s?.state?.interactables ?? [], at.x, at.z), 0); r.root.visible = true;
      fig.root.position.set(at.x, 0, at.z); fig.root.rotation.y = turn; act.anim.t += dt; act.x = act.px = at.x; act.z = act.pz = at.z; act.facing = act.pf = turn;
      mood.pose = (d.pose ?? 'sit') as CatPose; mood.act = (d.act ?? '') as CatAct; mood.cry = Number(d.cry) || 0.8; mood.drowsy = Number(d.doze) || 0;
      // Die Hand braucht einen Augenblick, bis sie da ist; danach klingt das Behagen langsam aus
      pet = patted ? Math.min(1, pet + dt / 0.75) : 0; mood.pet = pet >= 1 || (!patted && pet > 0) ? 1 : 0;
      const lens = !!(d.wings || d.rest) && closeUp.read > 0.4, pal = d.nose ? s?.state?.interactables.find((o) => o.kind === 'cat' && o.data?.cat && o.id !== q.id) : undefined, who = pal ?? (lens ? { x: closeUp.x + closeUp.dx * LENS, z: closeUp.z + closeUp.dz * LENS } : mood.drowsy > 0.7 ? null : seen(s?.state?.actors ?? [], q)), off = who ? angleDiff(turn, Math.atan2(who.x - at.x, who.z - at.z)) : 9;
      const known = seen(s?.state?.actors ?? [], q, SIGHT); mood.glad = known && Math.abs(angleDiff(turn, Math.atan2(known.x - at.x, known.z - at.z))) < 2 ? 1 : 0;
      if (who && Math.abs(off) < 2) { const far = Math.max(0.5, Math.hypot(who.x - at.x, who.z - at.z)); mood.gaze = 1; mood.yaw = clamp(off, -1.15, 1.15); mood.pitch = pal ? 0 : clamp(Math.atan2((patted ? KNEEL : lens ? KNEEL - 0.1 : STANDING) - EYE, far), -0.2, 0.55); } else { mood.gaze = 0; mood.yaw = damp(mood.yaw, 0, 2, dt); mood.pitch = damp(mood.pitch, 0, 2, dt); }
      if (closeUp.k > 0) fig.prepare?.(true); fig.update(act, dt, s); fig.soften?.(0.16 + 0.1 * closeUp.k, 0.5 - 0.2 * closeUp.k);
      const own = angel ?? wear(); if (own?.wants(!!d.wings) && fig.bone?.('x_bladeL', perch.back) && fig.bone('x_bladeR', right) && fig.bone('hips', rump) && fig.bone('head', perch.head)) {
        // Die Flügel sitzen außen auf den Schulterblättern: von deren Mitte aus senkrecht zum Rücken bis aufs Fell
        perch.back.add(right).multiplyScalar(0.5); const fx = Math.sin(turn), fz = Math.cos(turn), run = (perch.back.x - rump.x) * fx + (perch.back.z - rump.z) * fz, rise = perch.back.y - rump.y, len = Math.hypot(run, rise) || 1, out = SKIN[kuschel ? 0 : 1]; perch.back.x -= (fx * rise * out) / len; perch.back.z -= (fz * rise * out) / len; perch.back.y += (run * out) / len; perch.lean = 0.45 * Math.atan2(run, Math.max(0.01, rise));
        perch.back.sub(r.root.position); perch.head.sub(r.root.position); perch.turn = turn; own.update(!!d.wings, perch, dt); }
    } };
  },
};
