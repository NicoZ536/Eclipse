/** Helfer von `props.ts`: baut die Requisiten einer fertigen Karte und verschickt sie in Paketen. Die Karte kommt vom Kartenhelfer, der Kartenbau selbst ist hier nicht dabei. Was schon einmal entstand, holt er aus dem Vorrat (./propStore). */
import { propTasks, type FileSide } from '../render/environment/propsOf';
import type { Steps } from '../render/figures/core/tables';
import { proven } from '../render/imported/proven';
import { shelf } from '../render/props';
import { adoptProps, packedProps, PropsPacker } from '../render/props/pack';
import { plansFor, wholePlans } from '../render/props/plans';
import '../sim/world/gen/outlineData'; // Die Ränder weichen den Umrissen der Modelle aus
import { unpackMap } from './mapPack';
import { PropStore, type Stored } from './propStore';
import { areaOf, type PropsJob, type PropsNote, type PropsSoon } from './propsJob';

/** Modelle je Paket */ const PARCEL = 24; /** Pause (ms), wenn eine Datei noch fehlt */ const NAP = 4; /** Ab so vielen fertigen Modellen lohnt es, auf den Helfer zu warten */ const RICH = 60;
const port = self as unknown as { onmessage: ((e: MessageEvent<PropsJob | PropsSoon>) => void) | null; postMessage(m: unknown, hand?: ArrayBuffer[]): void }, say = (note: PropsNote) => port.postMessage(note);
let opening: Promise<PropStore | null> | null = null; const stock = new Map<string, Promise<Map<string, Stored>>>();
/** Holt das Fach aus dem Vorrat, einmal */
const fetchStock = (area: string) => { let s = stock.get(area); if (!s) stock.set(area, (s = (opening ??= PropStore.open()).then((o) => o?.read(area) ?? new Map<string, Stored>()))); return s; };
async function through(steps: Steps): Promise<void> { for (;;) { const r = steps.next(); if (r.done) return; if (r.value === 'wait') await new Promise((ok) => setTimeout(ok, NAP)); } }

async function build({ map: pack, q, files: read, spec, keep }: PropsJob): Promise<void> {
  const map = unpackMap(pack), packer = new PropsPacker(), send = (note: PropsNote) => { const { props, buffers } = packer.next(); say(note); port.postMessage(props, buffers); };
  const area = keep ? areaOf(spec, q) : '', stored = keep ? await fetchStock(area) : new Map<string, Stored>(), files: FileSide | null = read ? await import('../render/environment/propsFiles') : null; let n = 0;
  if (keep) say(stored.size >= RICH ? 'vorrat' : 'leer');
  for (const [key, s] of stored) if (s.keeps !== undefined) proven.set(key.slice(key.indexOf('#') + 1), s.keeps);
  /** aus dem Vorrat genommen, mit wie vielen Nebenmodellen */ const used = new Map<string, number>(); shelf.take = (key) => { const s = stored.get(key); if (!s) return null; const p = s.get(); used.set(key, p.more.length); return adoptProps([p])!; };
  const whole = await wholePlans(plansFor(map)); if (!whole) { send('schluss'); return; } // Kommt ein Bauplan nicht, baut die Seite selbst
  const { tasks, rest } = propTasks(map, q, files, () => { if (++n % PARCEL === 0) send('teil'); }), inStock = new Set([...stored.keys()].map((k) => k.slice(k.indexOf('#') + 1)));
  files?.askFor(tasks.flatMap((t) => t.names)); for (const t of tasks) { if (t.names.length) await through(files!.readFiles(t.names, (name) => !inStock.has(name))); t.build(); } rest();
  const all = packedProps(), store = keep ? await opening : null, fresh = all.filter((p) => used.get(p.key) !== p.more.length); if (!store || !fresh.length) { send('schluss'); return; }
  send('ablage'); try { await store.write(area, fresh, all, stored.size); say('fertig'); } catch { say('voll'); }
}
port.onmessage = ({ data }) => { if ('soon' in data) { void fetchStock(data.soon); return; } void build(data).catch((e: unknown) => { setTimeout(() => { throw e; }); }); }; // als Fehler des Helfers melden, ein bloß abgelehntes Versprechen käme dort nie an
