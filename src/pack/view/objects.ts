import type { PropKind } from '../../contracts/ids';
import { forgetFigures } from '../../render/figures';
import type { ImportedModel } from '../../render/imported';
import { lendImported } from '../../render/imported';
import * as make from '../../render/imported/build';
import { IMPORTED } from '../../render/imported/table';
import { ExtraDefs, blends, importedProps, propCache } from '../../render/props';
import { PropDefs } from '../../render/props/kit';
import '../../render/props/imported';
import { packFiles } from '../files';
import { setOwnObjects } from '../motion/parts/own';
import type { BufferGeometry } from 'three';
import type { Theme } from '../../render/environment/theme';
import type { Applier, ViewHost } from '../section';
import { type ObjectDoc, type ObjectsData, isOwnKind, kindOf, shape } from '../shape/objects';
import { rebuildLevel } from './assets';
import { compile, readGeometry, toGeometry } from './objects/build';
import { toData } from './objects/items';
import { LiveParts } from './objects/live';
import { plain, sources, themeFor } from './objects/sources';

/** Zugriff der Werkstatt auf den laufenden Abschnitt */
export interface ObjectsView { /** Solange > 0, wird die Welt hinter der Bühne nicht neu gebaut */ hold(on: boolean): void; /** wartet, bis alles geladen und die Welt nachgezogen ist */ settled(): Promise<void>; /** Zahl der sichtbaren beweglichen Stücke, für Prüfungen */ readonly live: number;
  /** Ganzes Modell in einem Netz, mit beweglichen und bebilderten Teilen in Ruhelage: für Vorschau, Umriss und Anklicken. `null` = das gewöhnliche Modell genügt */ whole(kind: string, variant: number, theme: Theme): BufferGeometry | null }
export const objectsView: { now: ObjectsView | null } = { now: null };

interface Entry { id: string; doc: ObjectDoc; /** Fassung, Teil des Schlüssels im Modellspeicher */ rev: string; ready: boolean }
const revOf = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
/** Nur was das Aussehen betrifft */ const sight = (d: ObjectDoc) => JSON.stringify([d.of, d.region, d.order, d.parts, d.tall]);

/** Gegenstände aus der Werkstatt im Bild: Requisiten und Bauten der Karte, eigene Gegenstände, Ausrüstung in der Hand und am Boden, bewegliche und bebilderte Teile, Klänge. */
export default { shape, view: true, mount(host: ViewHost) {
  let entries = new Map<string, Entry>(), byKind = new Map<string, Entry>(), worn = new Map<string, string>(), held = 0, dirty = false, timer = 0, work: Promise<unknown> = Promise.resolve(); const live = new LiveParts(host, (kind, variant) => entryOf(kind, variant)?.doc ?? null), defs = PropDefs as Record<string, (typeof PropDefs)[PropKind] | undefined>;
  const entryOf = (kind: string, v: number) => { const e = byKind.get(isOwnKind(kind) ? kind : `${kind}/${v}`) ?? (blends[kind]?.as ? byKind.get(`${kind}/${blends[kind]!.as!(v)}`) : undefined); return e?.ready ? e : null; };
  // Requisiten: Das Spiel fragt je Modell nach einer Datei; für geänderte antwortet hier das Rezept
  const usual = importedProps.of; importedProps.of = (kind, variant, t, cold) => {
    const e = plain.on ? null : entryOf(kind, variant), was = usual?.(kind, variant, t, cold) ?? null; if (!e) return was; const { doc } = e, home = themeFor(doc.region);
    return { name: `werk_${e.id}_${e.rev}`, keeps: true, build: (plan) => {
      // Die eigene Vorlage kommt aus dem Modell, das hier wirklich stünde, samt Schnee und Farben dieses Orts; fremde Teile aus dem Vorrat
      let base: ReturnType<typeof sources.get> = null; const mine = doc.of, c = compile(doc, (from, theme, ink, own) => { if (from === mine && !own) return (base ??= readGeometry(was ? was.build(plan) : plan().build())); return sources.get(from, theme, ink); }, t, home, kind in ExtraDefs); return toGeometry(c.mesh);
    } };
  };
  const forgetProps = (ids: Iterable<string>) => { const l = [...ids]; for (const k of [...propCache.keys()]) if (l.some((id) => k.includes(`#werk_${id}_`))) propCache.delete(k); };
  const redraw = () => { live.reset(); if (held) { dirty = true; return; } clearTimeout(timer); timer = window.setTimeout(() => { if (held) { dirty = true; return; } work = work.then(() => (host.world ? rebuildLevel(host) : undefined)).catch((e) => console.error('Gegenstände neu aufstellen', e)); }, 240); };
  /** Lädt alle Vorlagen eines Gegenstands: im Gebiet, in dem er entstand, und im laufenden */
  const fetchAll = async (d: ObjectDoc) => { const homes = [themeFor(d.region), ...(host.world ? [themeFor(host.world.map.regionId)] : [])], from = new Set(Object.values(d.parts).flatMap((p) => (p.src ? [p.src.from] : []))); await Promise.all([...from].flatMap((f) => homes.map((t) => sources.load(f, t)))); };
  const model = (e: Entry): ImportedModel => { const home = themeFor(e.doc.region); return { name: `werk_${e.id}`, data: toData(compile(e.doc, sources.get, home, home, true).mesh), make }; };

  const dress = (e: Entry) => { const id = e.doc.of!.slice(5), name = `werk_${e.id}_${e.rev}`; if (!worn.has(id)) worn.set(id, IMPORTED.items[id] ?? ''); const m = model(e); lendImported(name, async () => m); IMPORTED.items[id] = name; };
  const undress = (id: string) => { const was = worn.get(id); worn.delete(id); if (was) IMPORTED.items[id] = was; else delete IMPORTED.items[id]; };

  const set = (data: Readonly<ObjectsData>) => {
    const next = new Map<string, Entry>(), changed: string[] = [], fresh: Entry[] = [];
    for (const [id, doc] of Object.entries(data.objects)) { const key = sight(doc), old = entries.get(id), rev = revOf(key); if (old && old.rev === rev) { old.doc = doc; next.set(id, old); continue; } const e: Entry = { id, doc, rev, ready: false }; next.set(id, e); fresh.push(e); changed.push(id); }
    const gone = [...entries].filter(([id]) => !next.has(id)), replaced = [...entries.values()].filter((e) => next.get(e.id) !== e); entries = next; byKind = new Map(); for (const e of next.values()) byKind.set(e.doc.of ? e.doc.of.slice(5) : kindOf(e.id), e);
    for (const e of replaced) if (e.doc.of?.startsWith('item:') && next.get(e.id)?.doc.of !== e.doc.of) undress(e.doc.of.slice(5));
    for (const [id, e] of gone) if (!e.doc.of) { const kind = kindOf(id); delete defs[kind]; delete IMPORTED.props[kind]; lendImported(kind, null); }
    for (const e of next.values()) if (!e.doc.of) { const kind = kindOf(e.id); defs[kind] = { n: 1, tall: !!e.doc.tall, build(k) { k.block(0.02, 0.02, 0.02, 0, 0, 0, k.wood()); } }; IMPORTED.props[kind] = kind; }
    forgetProps([...changed, ...gone.map(([id]) => id)]); live.reset(); if (gone.length && !fresh.length) { if (gone.some(([, e]) => e.doc.of?.startsWith('item:'))) forgetFigures(); redraw(); }
    if (fresh.length) {
      const jobs = fresh.map((e) => { const p = fetchAll(e.doc).then(() => { if (entries.get(e.id) !== e) return; if (e.doc.of?.startsWith('item:')) dress(e); e.ready = true; }); /* Beim Betreten wartet der Aufbau der Karte darauf wie auf jede andere Modelldatei */ if (!e.doc.of) lendImported(kindOf(e.id), async () => { await p; return { name: kindOf(e.id), data: EMPTY as never, make }; }); return p.catch((x) => console.warn(`Gegenstand „${e.doc.name}“`, x instanceof Error ? x.message : x)); });
      work = Promise.all([work, Promise.all(jobs)]).then(() => { if (fresh.some((e) => e.doc.of?.startsWith('item:')) || gone.some(([, e]) => e.doc.of?.startsWith('item:'))) forgetFigures(); redraw(); });
    }
  };
  packFiles.on((id) => { const l = [...entries.values()].filter((e) => !e.ready && JSON.stringify(e.doc.parts).includes(`asset:${id}`)); if (!l.length) return; for (const e of l) entries.delete(e.id); set({ objects: Object.fromEntries([...entries.values(), ...l].map((e) => [e.id, e.doc])) }); });
  // In einem neuen Gebiet sehen Vorlagen anders aus: nachladen, ehe die Karte steht
  host.on('world', (w) => { if (w) for (const e of entries.values()) void fetchAll(e.doc).catch(() => {}); });
  const wholes = new Map<string, BufferGeometry>(), whole = (kind: string, variant: number, theme: Theme): BufferGeometry | null => {
    const e = entryOf(kind, variant); if (!e || !e.doc.order.some((k) => { const p = e.doc.parts[k]!; return p.move || p.look?.picture; })) return null; const key = `${e.id}/${e.rev}/${theme.id}`, had = wholes.get(key); if (had) return had;
    const c = compile(e.doc, sources.get, theme, themeFor(e.doc.region), true); if (c.missing.length) return null; const g = toGeometry(c.mesh); for (const [k, old] of wholes) if (k.startsWith(`${e.id}/`) && !k.startsWith(`${e.id}/${e.rev}/`)) { old.dispose(); wholes.delete(k); } wholes.set(key, g); return g;
  };
  objectsView.now = { whole, hold(on) { held = Math.max(0, held + (on ? 1 : -1)); if (!held && dirty) { dirty = false; redraw(); } }, async settled() { for (let was; was !== work; ) { was = work; await was; await new Promise((r) => setTimeout(r, 300)); } }, get live() { return live.count; } };
  return { set(d) { setOwnObjects(d.objects); set(d); } };
} } satisfies Applier<ObjectsData>;
/** Platzhalter einer Datei: Gezeichnet wird das Rezept */ const EMPTY = { kind: 'prop', looks: [], lists: [new Uint32Array(0), new Uint32Array(0), new Uint32Array(0)] };
