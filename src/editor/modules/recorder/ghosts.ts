import type { Ctx } from '../../core/module';
import { h } from '../../ui/dom';
import { FRAME_EVERY, FRAME_WIDTH, type Tape } from './tape';

const COLOR = (kind: string, team: string) => (kind === 'player' ? '#f2c766' : team === 'heroes' ? '#7fb98a' : '#e0705f');
/** Zeigt den aufgezeichneten Stand zu einem Zeitpunkt, ohne etwas neu zu rechnen: als Ringe im Bild des Spiels und als kleine Karte von oben. */
export function ghosts(ctx: Ctx) {
  const canvas = h<HTMLCanvasElement>('canvas'), el = h('div.rc-map', { title: 'Der aufgezeichnete Stand von oben: Gold = Spieler, Grün = Helfer, Rot = Gegner. Die Linie ist der Weg der letzten Sekunden.' }, canvas); let w = 0, hh = 0, on = false, key = '';
  new ResizeObserver(() => { const r = el.getBoundingClientRect(); w = Math.floor(r.width); hh = Math.floor(r.height); again?.(); }).observe(el); let again: (() => void) | null = null;
  const clearScene = () => { on = false; key = ''; ctx.game.kit?.view.clear('recorder'); };
  /** Dieselbe Karte? Sonst stünden die Ringe irgendwo. */
  const fits = (tape: Tape) => { const s = ctx.game.kit?.world?.state.spec; return !!s && s.regionId === tape.origin.spec.regionId && s.seed === tape.origin.spec.seed && s.quest?.id === tape.origin.spec.quest?.id; };
  const scene = (tape: Tape, t: number) => {
    const kit = ctx.game.kit, f = tape.frameAt(t); if (!kit || !f || !fits(tape)) return clearScene(); const k = `${f.t}/${f.a.length}`; if (on && key === k) return; on = true; key = k; const { THREE } = kit, g = kit.view.layer('recorder'); kit.view.clear('recorder');
    for (let i = 0; i < f.a.length; i += FRAME_WIDTH) { const c = tape.cast[f.a[i]!]; if (!c || f.a[i + 4]! <= 0) continue; const r = Math.max(0.35, c.r), color = COLOR(c.kind, c.team), ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.12, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })), nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(f.a[i + 1]!, 0.06, f.a[i + 2]!); const d = f.a[i + 3]!; nose.position.set(f.a[i + 1]! + Math.sin(d) * (r + 0.4), 0.06, f.a[i + 2]! + Math.cos(d) * (r + 0.4)); nose.rotation.set(Math.PI / 2, 0, -d); g.add(ring, nose); }
  };
  const map = (tape: Tape | null, t: number) => {
    again = () => map(tape, t); const g = canvas.getContext('2d')!, k = devicePixelRatio || 1; if (!w) return; if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(hh * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(hh * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, hh); const f = tape?.frameAt(t); if (!tape || !f) return;
    const me = tape.origin.hero.id; let cx = f.a[1] ?? 0, cz = f.a[2] ?? 0, far = 8; for (let i = 0; i < f.a.length; i += FRAME_WIDTH) if (f.a[i] === me) { cx = f.a[i + 1]!; cz = f.a[i + 2]!; } for (let i = 0; i < f.a.length; i += FRAME_WIDTH) { const d = Math.hypot(f.a[i + 1]! - cx, f.a[i + 2]! - cz); if (d < 24) far = Math.max(far, d + 2); }
    const s = Math.min(w, hh) / 2 / far, X = (x: number) => w / 2 + (x - cx) * s, Z = (z: number) => hh / 2 + (z - cz) * s, m = fits(tape) ? ctx.game.kit!.world!.map : null;
    if (m) { g.fillStyle = '#34303d'; for (let z = Math.floor(cz - far * 2); z < cz + far * 2; z++) for (let x = Math.floor(cx - far * 2); x < cx + far * 2; x++) if (x < 0 || z < 0 || x >= m.w || z >= m.h || m.solid[z * m.w + x]) g.fillRect(X(x), Z(z), s + 0.6, s + 0.6); }
    const at = tape.frames.indexOf(f), from = Math.max(0, at - Math.round(300 / FRAME_EVERY)); g.strokeStyle = '#f2c76688'; g.lineWidth = 1.5; g.beginPath(); let first = true; for (let n = from; n <= at; n++) { const a = tape.frames[n]!.a; for (let i = 0; i < a.length; i += FRAME_WIDTH) if (a[i] === me) { if (first) g.moveTo(X(a[i + 1]!), Z(a[i + 2]!)); else g.lineTo(X(a[i + 1]!), Z(a[i + 2]!)); first = false; } } g.stroke();
    for (let i = 0; i < f.a.length; i += FRAME_WIDTH) { const c = tape.cast[f.a[i]!]; if (!c) continue; const x = X(f.a[i + 1]!), z = Z(f.a[i + 2]!), r = Math.max(3, c.r * s), dead = f.a[i + 4]! <= 0, d = f.a[i + 3]!; g.globalAlpha = dead ? 0.3 : 1; g.fillStyle = g.strokeStyle = COLOR(c.kind, c.team); g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.sin(d) * r * 2, z + Math.cos(d) * r * 2); g.stroke(); } g.globalAlpha = 1;
  };
  return { el, map, scene, clear: clearScene, fits };
}
