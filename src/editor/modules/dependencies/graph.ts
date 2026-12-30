/** Wer benutzt was: Knoten und gerichtete Kanten, dazu die Fragen an sie. Reine Daten ohne Spiel und ohne Bild. */
export interface Thing { /** `Tabelle/kennung` */ key: string; kind: string; id: string; name: string; note?: string }
/** `from` benutzt `to` */ export interface Edge { from: string; to: string; /** wofür, kurz */ what: string; /** bloße Zuordnung (Fundort, „nur für“): Eine Änderung am Ziel ändert die Quelle nicht */ loose?: boolean }
export interface Kind { title: string; /** Einzahl */ one: string; icon: string; /** Dass niemand ihn benutzt, ist auffällig */ needed?: boolean }
export interface Broken { from: Thing; to: string; what: string }

export class Graph {
  readonly things = new Map<string, Thing>(); private uses_ = new Map<string, Edge[]>(); private users_ = new Map<string, Edge[]>(); readonly broken: Broken[] = [];
  constructor(things: readonly Thing[], edges: readonly Edge[]) {
    for (const t of things) this.things.set(t.key, t); const seen = new Map<string, Edge>(), put = (m: Map<string, Edge[]>, k: string, e: Edge) => { const l = m.get(k); if (l) l.push(e); else m.set(k, [e]); };
    for (const e of edges) { const from = this.things.get(e.from); if (!from) continue; if (!this.things.has(e.to)) { if (!this.broken.some((b) => b.from === from && b.to === e.to)) this.broken.push({ from, to: e.to, what: e.what }); continue; } const k = `${e.from}>${e.to}`, was = seen.get(k); if (was) { if (!was.what.split(', ').includes(e.what)) was.what += `, ${e.what}`; if (!e.loose) delete was.loose; continue; } const own = { ...e }; seen.set(k, own); put(this.uses_, e.from, own); put(this.users_, e.to, own); }
  }
  /** Was benutzt es? */ uses(key: string): readonly Edge[] { return this.uses_.get(key) ?? []; }
  /** Wer benutzt es? */ users(key: string): readonly Edge[] { return this.users_.get(key) ?? []; }
  /** Alles, was über beliebig viele Ecken davon abhängt; bloße Zuordnungen zählen nicht */
  reach(key: string, way: 'uses' | 'users'): Set<string> { const out = new Set<string>(), todo = [key]; while (todo.length) for (const e of this[way](todo.pop()!)) { if (e.loose) continue; const k = way === 'uses' ? e.to : e.from; if (k !== key && !out.has(k)) { out.add(k); todo.push(k); } } return out; }
  /** Einträge der genannten Arten, die niemand benutzt */ unused(kinds: Readonly<Record<string, Kind>>): Thing[] { return [...this.things.values()].filter((t) => kinds[t.kind]?.needed && !this.users_.has(t.key)); }
}

/** Verweise innerhalb des Projekts heißen `regions/x_moor`, ihr Knoten `project/regions/x_moor`. Dieser Schritt führt beide zusammen. `quiet` sind Einträge ohne eigene Verweise: Sie kommen nur dazu, wenn jemand sie benutzt. */
export function joinProject(things: Thing[], edges: Edge[], quiet: ReadonlyMap<string, Thing>): void {
  const known = new Set(things.map((t) => t.key));
  for (const e of edges) { if (known.has(e.to)) continue; const key = e.to.startsWith('project/') ? e.to : `project/${e.to}`, silent = quiet.get(key); if (silent && !known.has(key)) { things.push(silent); known.add(key); } if (known.has(key)) e.to = key; }
}

/** Sucht in beliebigen Projektdaten nach Kennungen des Spiels. Es zählt ein ganzer Text, der so heißt; kurze Wörter nur, wenn der Feldname dazu passt. */
export function mentions(data: unknown, byId: ReadonlyMap<string, readonly Thing[]>): { to: string; what: string }[] {
  const out = new Map<string, string>(), HINT: Record<string, RegExp> = { Enemies: /foe|enemy|def|boss|spawn/i, Abilities: /abilit|skill|cast/i, Regions: /region|area/i, Quests: /quest|mission/i, Sounds: /sound|sfx|cue/i, Music: /music|piece|track/i, Models: /model|mesh|figure/i, Statuses: /status|effect/i, Npcs: /npc|speaker|person|who/i, Items: /item|base|gear/i };
  const walk = (v: unknown, field: string, depth: number) => { if (depth > 12) return; if (typeof v === 'string') { const l = byId.get(v); if (!l) return; const hit = l.find((t) => HINT[t.kind]?.test(field)) ?? (v.includes('_') && l.length === 1 ? l[0] : undefined); if (hit && !out.has(hit.key)) out.set(hit.key, field); } else if (Array.isArray(v)) for (const x of v) walk(x, field, depth + 1); else if (typeof v === 'object' && v !== null) for (const [k, x] of Object.entries(v)) { walk(x, k, depth + 1); if (byId.has(k) && k.includes('_')) walk(k, field, depth + 1); } };
  walk(data, '', 0); return [...out].map(([to, what]) => ({ to, what }));
}
