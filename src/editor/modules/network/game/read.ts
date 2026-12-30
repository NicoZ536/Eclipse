import { BTN } from '../../../../contracts/sim';
import { clipName, decodeInputs } from '../../../../net/protocol';
import { type Snapshot, decodeSnapshot } from '../../../../net/replicate';
import type { Msg } from '../line';

const KEYS: Record<string, string> = { attack: 'Angriff', heavy: 'schwer', dodge: 'Rolle', sprint: 'Sprint', a1: 'Fähigkeit 1', a2: 'Fähigkeit 2', a3: 'Fähigkeit 3', a4: 'Fähigkeit 4', ult: 'Ultimative', interact: 'Benutzen', potion: 'Trank', special: 'Spezial', guard: 'Deckung' };
export const buttonNames = (b: number) => Object.entries(BTN).filter(([, v]) => b & v).map(([k]) => KEYS[k] ?? k);
/** Liest eine Nachricht so, wie das Spiel sie liest; null = nicht lesbar */
export function decode(d: string | Uint8Array): unknown {
  try {
    if (typeof d === 'string') { const o = JSON.parse(d) as unknown; return o && typeof o === 'object' ? o : null; } if (d[0] === 3) { const i = decodeInputs(d); return i && { sitzung: i.session, 'gesehener Schritt': i.seen, eingaben: i.list.map((x) => ({ nr: x.seq, 'Richtung x': x.mx, 'Richtung z': x.mz, 'Ziel x': x.aimX, 'Ziel z': x.aimZ, tasten: buttonNames(x.buttons), ziel: x.targetId })) }; }
    const s = decodeSnapshot(d); return s && { sitzung: s.session, schritt: s.tick, zeit: s.time, laufzeit: s.runTime, 'bestätigte Eingabe': s.ack, 'eigener Ort': { x: s.x, z: s.z }, figuren: [...s.actors.values()].map((a) => ({ ...a, clip: clipName(a.clip) })), geschosse: [...s.projectiles.values()] };
  } catch { return null; }
}
const list = (o: Record<string, unknown[]> | undefined, verb: string) => Object.entries(o ?? {}).filter(([, v]) => v.length).map(([k, v]) => `${v.length} ${NAMES[k] ?? k} ${verb}`), NAMES: Record<string, string> = { actors: 'Wesen', projectiles: 'Geschosse', zones: 'Zonen', pickups: 'Fundstücke', interactables: 'Objekte', gates: 'Tore' };
type Patch = { set?: Record<string, unknown[]>; del?: Record<string, unknown[]>; run?: unknown; loot?: unknown; mood?: unknown; full?: boolean } | null;
/** Eine Zeile, die sagt, was drinsteht */
export function brief(m: Msg): string {
  const o = decode(m.data) as Record<string, never> | null; if (!o) return m.error ? `unlesbar: ${m.error}` : 'unlesbar';
  if (m.kind === 'snapshot') { const s = decodeSnapshot(m.data as Uint8Array) as Snapshot; return `Schritt ${s.tick}: ${s.actors.size} Figuren${s.projectiles.size ? `, ${s.projectiles.size} Geschosse` : ''}, bestätigt Eingabe ${s.ack}`; }
  if (m.kind === 'input') { const l = decodeInputs(m.data as Uint8Array)!.list, z = l[l.length - 1]; if (!z) return 'leer'; const keys = buttonNames(z.buttons); return `${l.length} Eingaben bis Nr. ${z.seq}: ${Math.hypot(z.mx, z.mz) > 0.05 ? 'läuft' : 'steht'}${keys.length ? `, ${keys.join(', ')}` : ''}`; }
  const j = o as unknown as { t: string; tick?: number; all?: Patch; patch?: Patch; ev?: { type: string }[]; at?: number; c?: { cmd: string }; spec?: { regionId: string }; seated?: boolean; code?: string; message?: string; text?: string };
  switch (j.t) {
    case 'tick': { const parts = [...(j.all?.full ? ['vollständiger Stand'] : []), ...list(j.all?.set, 'geändert'), ...list(j.all?.del, 'fort'), ...(j.all?.run ? ['Lauf'] : []), ...(j.all?.mood ? ['Stimmung'] : []), ...(j.patch ? ['Eigenes'] : [])], ev = new Map<string, number>(); for (const e of j.ev ?? []) ev.set(e.type, (ev.get(e.type) ?? 0) + 1); if (ev.size) parts.push(`Ereignisse: ${[...ev].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ')}`); return `Schritt ${j.tick}: ${parts.join(', ') || 'nichts Neues'}`; }
    case 'ping': return 'Bist du da?'; case 'pong': return 'Ja, bin da'; case 'hello': return 'Mitspieler meldet sich'; case 'welcome': return j.seated ? 'Willkommen zurück, der Platz ist noch frei' : 'Willkommen'; case 'start': return `Welt beginnt: ${j.spec?.regionId}`; case 'entered': return 'Mitspieler hat die Welt betreten'; case 'cmd': return j.c?.cmd === 'ping' ? 'Zeigt auf eine Stelle' : `Befehl ${j.c?.cmd}`; case 'end': return 'Abschluss des Laufs'; case 'left': return j.message ?? 'Platz beendet'; case 'leave': return 'Mitspieler geht'; default: return j.message ?? j.text ?? j.code ?? j.t ?? '';
  }
}
