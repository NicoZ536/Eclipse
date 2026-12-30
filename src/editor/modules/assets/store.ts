import { ASSET_MAX, type AssetDoc, type AssetEntry, type AssetInfo, type AssetKind, type AssetsData, joinAsset, neededFiles, shape, splitAsset } from '../../../pack/shape/assets';
import type { Section } from '../../core/project';
import { Bus } from '../../core/bus';
import type { DocHead } from '../../core/docs';
import type { Ctx } from '../../core/module';
import { refuse, plainName, sniff, svgFault } from './check';
import { fmt } from './directory';
import type { AssetPart } from './game';
import { decode, waveOf } from './waves';

export class ImportFault extends Error { constructor(m: string) { super(m); this.name = 'ImportFault'; } }
export const MAX_IMAGE = 4096, MAX_SECONDS = 900;

/** Schriften als `data:`: Die Inhaltsrichtlinie des Servers erlaubt sie nicht als `blob:`. */
function dataUrl(b: Uint8Array, mime: string): string { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return `data:${mime};base64,${btoa(s)}`; }
/** Eingeführte Dateien: prüfen, als Dokumente ablegen, dem Spiel ihre Adressen geben. Ein Speicher je Editor, geteilt von Audio und Asset Browser. */
export class AssetStore {
  readonly section: Section<AssetsData>; readonly bus = new Bus<{ change: void }>(); /** nicht auffindbar: Kennung → Grund */ readonly lost = new Map<string, string>(); private blobs = new Map<string, { url: string; bytes: Uint8Array<ArrayBuffer> }>(); private running = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();
  constructor(private ctx: Ctx) { this.section = ctx.project.section<AssetsData>(shape); this.section.watch(() => { this.provide(); this.bus.emit('change', undefined); }); ctx.game.bus.on('ready', () => this.provide()); }
  get files(): Readonly<Record<string, AssetEntry>> { return this.section.data.files; }
  /** Adresse im Browser, sobald die Bytes da sind */ url(id: string): string | undefined { return this.blobs.get(id)?.url; }
  bytesNow(id: string) { return this.blobs.get(id)?.bytes; }
  private keep(id: string, bytes: Uint8Array<ArrayBuffer>, mime: string) { const old = this.blobs.get(id); if (old) return; this.blobs.set(id, { bytes, url: mime === 'font/woff2' ? dataUrl(bytes, mime) : URL.createObjectURL(new Blob([bytes], { type: mime })) }); this.lost.delete(id); }
  private part() { return this.ctx.game.kit?.part<AssetPart>('assets'); }
  /** Reicht dem laufenden Spiel die Adressen aller Dateien des Projekts. */
  private provide() { for (const [id, e] of Object.entries(this.files)) { const url = this.url(id); if (url) this.part()?.provide(id, url); else this.bytes(id, e).then(() => { this.part()?.provide(id, this.url(id)!); this.bus.emit('change', undefined); }, (x) => { if (this.lost.has(id)) return; this.lost.set(id, x.message); this.ctx.log('warn', `Die Datei „${e.name}“ ist nicht auffindbar: ${x.message}`); this.bus.emit('change', undefined); }); } }
  /** Bytes einer Datei, notfalls aus der Ablage */
  bytes(id: string, entry: AssetEntry | undefined = this.files[id]): Promise<Uint8Array<ArrayBuffer>> {
    const b = this.blobs.get(id); if (b) return Promise.resolve(b.bytes); let p = this.running.get(id); if (p) return p; if (!entry) return Promise.reject(new Error('Diese Datei gehört nicht zum Projekt.'));
    p = (async () => { const docs: AssetDoc[] = []; for (const d of entry.parts) { const r = await this.ctx.docs.read<AssetDoc>(d); if (!r) throw new Error('Das Dokument fehlt in der Ablage.'); docs.push(r.body); } const bytes = joinAsset(docs); if (entry.bytes && bytes.length !== entry.bytes) throw new Error('Die Datei ist unvollständig.'); this.keep(id, bytes, entry.mime); return bytes; })().finally(() => this.running.delete(id)); this.running.set(id, p); return p;
  }

  /** Prüft eine Datei und nennt, was sie ist. Wirft `ImportFault` mit einer Meldung, die weiterhilft. */
  async inspect(name: string, bytes: Uint8Array<ArrayBuffer>, want?: AssetKind): Promise<{ kind: AssetKind; ext: string; mime: string; info: AssetInfo }> {
    const k = sniff(bytes); if (!k || (k.ext === 'bin' && k.kind !== 'model')) throw new ImportFault(refuse(name, bytes)); if (want && k.kind !== want) throw new ImportFault(`Hier passt nur ${{ image: 'ein Bild', sound: 'ein Klang', model: 'ein Modell', font: 'eine Schrift' }[want]}, „${name}“ ist ${{ image: 'ein Bild', sound: 'ein Klang', model: 'ein Modell', font: 'eine Schrift' }[k.kind]}.`); if (bytes.length > ASSET_MAX) throw new ImportFault(`„${name}“ ist mit ${fmt.bytes(bytes.length)} zu groß. Höchstens ${fmt.bytes(ASSET_MAX)} sind möglich.`); const info: AssetInfo = {};
    if (k.kind === 'image') {
      if (k.ext === 'svg') { const bad = svgFault(new TextDecoder().decode(bytes)); if (bad) throw new ImportFault(`„${name}“ ${bad}. Speichere die Zeichnung ohne das als einfaches SVG.`); }
      const url = URL.createObjectURL(new Blob([bytes], { type: k.mime })), img = new Image(); img.src = url; try { await img.decode(); } catch { throw new ImportFault(`„${name}“ lässt sich nicht als Bild lesen.`); } finally { URL.revokeObjectURL(url); } info.w = img.naturalWidth; info.h = img.naturalHeight; if (info.w > MAX_IMAGE || info.h > MAX_IMAGE) throw new ImportFault(`„${name}“ misst ${info.w} × ${info.h} Punkte. Höchstens ${MAX_IMAGE} je Seite sind möglich.`);
    } else if (k.kind === 'sound') {
      let w; try { w = waveOf(await decode(bytes.slice().buffer)); } catch { throw new ImportFault(`„${name}“ lässt sich nicht als Klang lesen. Speichere ihn als WAV oder MP3.`); } if (w.dur < 0.01 || w.peak < -80) throw new ImportFault(`„${name}“ ist leer oder stumm.`); if (w.dur > MAX_SECONDS) throw new ImportFault(`„${name}“ dauert ${fmt.seconds(w.dur)}. Höchstens ${MAX_SECONDS / 60} Minuten sind möglich.`); Object.assign(info, { dur: round(w.dur, 3), lufs: round(w.lufs, 1), peak: round(w.peak, 1), channels: w.channels });
    } else if (k.kind === 'font') { try { await new FontFace('pruefschrift', bytes.slice().buffer).load(); } catch { throw new ImportFault(`„${name}“ ist keine lesbare Schrift.`); } } else { const part = this.part(); if (!part) throw new ImportFault('Das Spiel lädt noch. Versuche es gleich noch einmal.'); try { Object.assign(info, await part.readModel(bytes)); } catch (e) { throw new ImportFault(`„${name}“: ${e instanceof Error ? e.message : e}`); } }
    return { kind: k.kind, ext: k.ext, mime: k.mime, info };
  }
  /** Führt Bytes ein und legt sie ab. Der Eintrag im Projekt ist ein Schritt im Verlauf; das Dokument selbst bleibt in der Ablage. */
  async add(name: string, bytes: Uint8Array<ArrayBuffer>, o: { want?: AssetKind; from?: string; info?: AssetInfo } = {}): Promise<string> { const s = await this.stow(name, bytes, o); s.keep(); return s.id; }
  /** Wie `add`, trägt die Datei aber erst mit `keep` ins Projekt ein: So wird sie Teil eines größeren Schritts. */
  async stow(name: string, bytes: Uint8Array<ArrayBuffer>, o: { want?: AssetKind; from?: string; info?: AssetInfo } = {}): Promise<{ id: string; keep(): void }> {
    const k = await this.inspect(name, bytes, o.want), same = await this.find(bytes); if (same) return { id: same, keep: () => {} }; const id = `asset-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, { entry, docs } = splitAsset(id, bytes, { name: plainName(name), kind: k.kind, ext: k.ext, mime: k.mime, info: { ...k.info, ...o.info }, ...(o.from ? { from: o.from } : {}) });
    this.keep(id, bytes, k.mime); let far = true; for (const d of docs) { try { await this.ctx.docs.save(d.id, 'asset', entry.name.slice(0, 80), d.body); } catch (e) { far = false; this.ctx.log('warn', `„${entry.name}“ liegt nur auf diesem Rechner: ${e instanceof Error ? e.message : e}`); } } void far;
    return { id, keep: () => this.section.edit(`„${entry.name}“ einführen`, (d) => { d.files[id] = entry; }) };
  }
  async addFile(f: File, want?: AssetKind): Promise<string> { if (f.size > ASSET_MAX) throw new ImportFault(`„${f.name}“ ist mit ${fmt.bytes(f.size)} zu groß. Höchstens ${fmt.bytes(ASSET_MAX)} sind möglich.`); return this.add(f.name, new Uint8Array(await f.arrayBuffer()), { want }); }
  /** Dieselbe Datei zweimal einzuführen ergibt keinen zweiten Eintrag. */
  private async find(bytes: Uint8Array): Promise<string | null> { for (const [id, e] of Object.entries(this.files)) { if (e.bytes !== bytes.length) continue; const have = this.blobs.get(id)?.bytes; if (have && have.every((v, i) => v === bytes[i])) return id; } return null; }

  /** Wer im Projekt eine eingeführte Datei benutzt */
  usedBy(id: string): string[] { const all: Record<string, unknown> = {}; for (const s of this.ctx.project.ids) all[s] = this.ctx.project.raw(s); const own = neededFiles(all).files.find((f) => f.id === id)?.usedBy ?? []; return [...own, ...Object.values(this.files).filter((e) => e.from === id).map((e) => `umgerechnet: ${e.name}`)]; }
  remove(id: string) { const e = this.files[id]; if (e) this.section.edit(`„${e.name}“ aus dem Projekt nehmen`, (d) => { delete d.files[id]; for (const [p, to] of Object.entries(d.swaps)) if (to === `asset:${id}`) delete d.swaps[p]; }); }
  rename(id: string, name: string) { this.section.edit('Datei umbenennen', (d) => { if (d.files[id]) d.files[id]!.name = name.slice(0, 80); }); }
  /** Alles in der Ablage, auch aus anderen Projekten */ async shelf(): Promise<DocHead[]> { return (await this.ctx.docs.list('asset')).filter((d) => !/-\d+$/.test(d.id)); }
  /** Nimmt eine Datei aus der Ablage in dieses Projekt. */
  async adopt(id: string): Promise<void> { const r = await this.ctx.docs.read<AssetDoc>(id), e = r?.body.entry; if (!e) throw new Error('Diese Datei ist nicht mehr lesbar.'); this.section.edit(`„${e.name}“ aus der Ablage holen`, (d) => { d.files[id] = e; }); }
  /** Löscht die Bytes endgültig, hier und auf dem Server. */
  async purge(id: string): Promise<void> { const r = await this.ctx.docs.read<AssetDoc>(id).catch(() => null); for (const p of r?.body.entry?.parts ?? [id]) await this.ctx.docs.remove(p); this.bus.emit('change', undefined); }
}
const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
const stores = new WeakMap<Ctx, AssetStore>();
export function assetStore(ctx: Ctx): AssetStore { let s = stores.get(ctx); if (!s) stores.set(ctx, (s = new AssetStore(ctx))); return s; }
