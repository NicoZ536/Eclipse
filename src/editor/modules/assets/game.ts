import { packFiles } from '../../../pack/files';
import { addressOfPath, rebuildLevel } from '../../../pack/view/assets';
import { GROUND, type PropKind, type RegionId } from '../../../contracts/ids';
import type { SimEvent } from '../../../contracts/sim';
import { ITEM_BASES } from '../../../data/items';
import { SCRIPTS } from '../../../film/script';
import { hasFigure, PACKS } from '../../../render/figures/packs';
import { HERO_MODELS, MODELS } from '../../../render/figures/models';
import { decodeModel, type MeshData } from '../../../render/imported/format';
import { importedIds, importedName, type ImportedKind } from '../../../render/imported/table';
import { SPR } from '../../../render/fx/types';
import { hasRecipe } from '../../../render/fx/recipes/named';
import type { BakedTextures } from '../../../render/core/textures';
import { GLYPHS } from '../../../ui/icons/glyphs';
import { iconSvg } from '../../../ui/icons/icon';
import type { Kit } from '../../game/kit';
import { boxOf, convertGlb, type FitOptions, readGlb, type Soup } from './game/convert';
import { propKinds } from './game/props';
import { CLIPS, type Subject, thumbnail, Viewer } from './game/viewer';

export type { Subject, Shown, Looks, Viewer } from './game/viewer';
export type AssetPart = ReturnType<typeof create>;
export interface ModelUse { /** Datei ohne Endung */ file: string; kind: ImportedKind; ids: string[]; names: string[] }
export interface MapUse { what: string; n: number }

/** Spielteil des Asset Browsers: Bestandslisten aus den Registern des Spiels, Vorschau, Umrechnen von Modellen, Platzieren in der laufenden Szene. */
function create(kit: Kit) {
  const names = new Map<string, string>(); let named = false;
  const nameOf = (id: string): string | undefined => { if (!named) { named = true; const c = kit.catalog; for (const l of [c.classes, c.enemies, c.companions, c.summons, c.regions]) for (const x of l) names.set(x.id, x.name); for (const b of ITEM_BASES) names.set(b.id, b.name); } return names.get(id) ?? kit.registry.Abilities.find(id)?.name ?? (id.startsWith('npc_') ? kit.folk(id.slice(4)) : undefined); };
  const models = (): ModelUse[] => { const by = new Map<string, ModelUse>(); for (const kind of ['figures', 'items', 'props'] as const) for (const id of importedIds(kind)) { const file = importedName(kind, id); if (!file) continue; let u = by.get(file); if (!u) by.set(file, (u = { file, kind, ids: [], names: [] })); u.ids.push(id); const n = nameOf(id.replace(/[#@].*$/, '')); if (n && !u.names.includes(n)) u.names.push(n); } return [...by.values()]; };
  const figures = (): { id: string; name?: string; file: string }[] => { const ids = new Set([...Object.keys(HERO_MODELS), ...Object.keys(MODELS), ...Object.values(PACKS).flatMap((p) => p.ids.split(' '))]); return [...ids].filter(hasFigure).map((id) => ({ id, name: nameOf(id), file: importedName('figures', id) })); };
  const props = () => propKinds().map((p) => ({ ...p, file: importedName('props', p.id) }));
  /** Wie oft die laufende Karte eine Figur oder Requisite zeigt */
  const onMap = (ids: readonly string[]): MapUse[] => { const w = kit.world; if (!w) return []; const out: MapUse[] = [], bare = new Set(ids.map((i) => i.split(/[/#@]/).find((p) => !kit.catalog.regions.some((r) => r.id === p) && p !== 'hub') ?? i)), p = w.map.props.filter((x) => bare.has(x.kind)).length, a = w.state.actors.filter((x) => bare.has(x.defId)).length, i = w.state.interactables.filter((x) => bare.has(String(x.data.look ?? '')) || bare.has(`npc_${x.data.npc}`)).length; if (p) out.push({ what: 'Requisiten', n: p }); if (a) out.push({ what: 'Figuren', n: a }); if (i) out.push({ what: 'Objekte', n: i }); return out; };
  /** Filme, die einen Klang, ein Stück oder eine Aufnahme benutzen; soweit ihr Drehbuch geladen ist */
  const inFilms = (name: string): string[] => Object.values(SCRIPTS).filter((s) => s.voice.some((v) => v.name === name) || s.cues.some((c) => c.snd === name) || s.beds.some((b) => b.snd === name) || s.score.some((x) => x.track === name)).map((s) => s.id);

  // ---- Texturen, die das Spiel auf der Grafikkarte erzeugt
  const baked = () => kit.parts.tex as BakedTextures, GROUNDS = Object.keys(GROUND);
  const textures = () => [{ id: 'detail', w: 512, h: 512, name: 'Oberflächenrauschen', note: 'Rauheit, Risse, Maserung, Flecken in vier Kanälen' }, { id: 'sprites', w: baked().sprites.width, h: baked().sprites.height, name: 'Partikelbilder', note: 'Alle Partikelformen auf einem Blatt' }, ...GROUNDS.slice(0, baked().ground.depth).map((g) => ({ id: `ground/${g}`, w: 512, h: 512, name: `Boden: ${g}`, note: 'Höhe, Maske und Ton eines Bodens' }))];
  const read = (id: string): ImageData => { const t = baked(), gl = kit.parts.gl, layer = id.startsWith('ground/') ? GROUNDS.indexOf(id.slice(7)) : 0, rt = id === 'detail' ? t.detail : id === 'sprites' ? t.sprites : t.ground, { width: w, height: h } = rt, buf = new Uint8Array(w * h * 4), was = gl.getRenderTarget(), wasLayer = gl.getActiveCubeFace(); gl.setRenderTarget(rt, layer); const c = gl.getContext() as WebGL2RenderingContext; c.readPixels(0, 0, w, h, c.RGBA, c.UNSIGNED_BYTE, buf); gl.setRenderTarget(was, wasLayer); const out = new ImageData(w, h); for (let y = 0; y < h; y++) out.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); return out; };
  /** Bild einer Textur; `channel` 0..3 zeigt einen Kanal, sonst eine lesbare Mischung */
  const drawTexture = (id: string, c: HTMLCanvasElement, channel = -1) => { const d = read(id), p = d.data; for (let i = 0; i < p.length; i += 4) { if (channel >= 0) { const v = p[i + channel]!; p[i] = p[i + 1] = p[i + 2] = v; } p[i + 3] = 255; } c.width = d.width; c.height = d.height; c.getContext('2d')!.putImageData(d, 0, 0); };
  const ROWS = 6, cellOf = (n: number) => (n > 19 ? n - 4 : n); let sheet: ImageData | null = null;
  /** Ein Partikelbild so, wie es im Spiel wirkt: Form, Tusche und Glut in einer Farbe */
  const drawSprite = (id: string, c: HTMLCanvasElement, colour: [number, number, number] = [255, 184, 90]) => { sheet ??= read('sprites'); const n = cellOf((SPR as Record<string, number>)[id]!), s = Math.floor(sheet.width / 4), x0 = (n % 4) * s, y0 = (ROWS - 1 - Math.floor(n / 4)) * s, out = new ImageData(s, s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = ((y0 + y) * sheet.width + x0 + x) * 4, o = (y * s + x) * 4, core = sheet.data[i]! / 255, ink = sheet.data[i + 1]! / 255, a = sheet.data[i + 3]!; for (let k = 0; k < 3; k++) out.data[o + k] = (colour[k]! + (255 - colour[k]!) * core * 0.8) * (1 - ink) + [22, 15, 36][k]! * ink; out.data[o + 3] = a; } c.width = c.height = s; c.getContext('2d')!.putImageData(out, 0, 0); };

  // ---- Modelle einführen
  const soups = new Map<string, Promise<Soup>>(), glb = (key: string, b: Uint8Array) => { let p = soups.get(key); if (!p) { if (soups.size > 4) soups.delete(soups.keys().next().value!); soups.set(key, (p = readGlb(b))); p.catch(() => soups.delete(key)); } return p; };
  const readModel = async (b: Uint8Array): Promise<{ tris: number; bones: number; height: number }> => { if (b[0] === 0x52) { const d = decodeModel(b.slice().buffer), x = boxOf(d.position); return { tris: d.lists[0].length / 3, bones: d.bones?.length ?? 0, height: r2(x.max[1] - x.min[1]) }; } const s = await readGlb(b), x = boxOf(s.position); return { tris: s.position.length / 9, bones: s.bones, height: r2(x.max[1] - x.min[1]) }; };
  /** Rechnet eine GLB für die Stelle einer Modelldatei um; `original` sind deren unveränderte Bytes */
  const convert = async (key: string, bytes: Uint8Array, original: ArrayBuffer, o: FitOptions) => convertGlb(await glb(key, bytes), decodeModel(original) as MeshData, o);

  // ---- In der laufenden Szene zeigen
  const need = () => { const w = kit.world; if (!w) throw new Error('Dafür muss eine Szene laufen. Starte oben eine.'); return w; };
  /** Stellt eine Requisite in die laufende Karte; der Rückgabewert nimmt sie wieder fort. Gilt, bis die Szene neu beginnt. */
  const putProp = (kind: string, x: number, z: number, variant = 0) => { const w = need(), p = { kind: kind as PropKind, x, z, rot: 0, scale: 1, variant, collide: 0 }; const add = async () => { if (kit.world !== w) throw new Error('Diese Szene läuft nicht mehr.'); w.map.props.push(p); await rebuildLevel(kit); }; return { add, take: async () => { const i = w.map.props.indexOf(p); if (i >= 0) w.map.props.splice(i, 1); if (kit.world === w) await rebuildLevel(kit); } }; };
  /** Stellt eine Figur in die Welt: Gegner und Begleiter leben, andere gibt es nur als Vorschau */
  const canSpawn = (id: string) => !!kit.registry.Enemies.find(id) || !!kit.registry.Companions.find(id); const putFigure = (id: string, x: number, z: number): number => { const w = need(), me = w.state.actors.find((a) => a.id === kit.session!.localId); if (kit.registry.Enemies.find(id)) return w.spawnEnemy(id as never, x, z, { level: me?.level ?? 1 }).id; const a = w.addCompanion(kit.session!.localId, id as never, me?.level ?? 1); a.x = a.px = x; a.z = a.pz = z; return a.id; };
  const playFx = (id: string, at?: { x: number; z: number }) => { const w = need(), me = w.state.actors.find((a) => a.id === kit.session!.localId), p = at ?? { x: (me?.x ?? 0) + 2.5, z: me?.z ?? 0 }; const e = { type: 'fx', fx: id, x: p.x, z: p.z, r: 2, element: 'arcane', dir: 0 } as SimEvent; kit.render.handle(e as never, kit.session as never); kit.emit('sim', e); };
  const { THREE } = kit; let ring: InstanceType<typeof THREE.LineLoop> | null = null; /** Kreis unter dem Zeiger beim Ziehen ins Bild */ const aim = (at: { x: number; z: number } | null, r = 0.8) => { if (!at) { kit.view.clear('ablegen'); ring = null; return; } if (!ring) { ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 48 }, (_, i) => new THREE.Vector3(Math.sin((i / 48) * Math.PI * 2), 0, Math.cos((i / 48) * Math.PI * 2)))), new THREE.LineBasicMaterial({ color: 0xf2c766, depthTest: false })); kit.view.layer('ablegen').add(ring); } ring.position.set(at.x, 0.06, at.z); ring.scale.setScalar(r); };
  return {
    provide: (id: string, url: string) => packFiles.set(id, url), /** Adresse einer Projektdatei im gebauten Editor */ address: (path: string) => { const a = addressOfPath(path); return a && new URL(a, document.baseURI).href; }, readModel, convert, models, figures, props, clips: () => [...CLIPS], onMap, inFilms, textures, drawTexture, drawSprite, sprites: () => Object.keys(SPR), effects: (l: readonly string[]) => l.filter(hasRecipe), playFx, nameOf,
    glyphs: () => Object.keys(GLYPHS), glyph: (id: string) => iconSvg(id), viewer: (c: HTMLCanvasElement) => new Viewer(kit, c), thumb: (s: Subject, size: number) => thumbnail(s, size), putProp, putFigure, canSpawn, aim, rebuild: () => rebuildLevel(kit), regions: () => kit.catalog.regions.map((r) => r.id as RegionId),
  };
}
const r2 = (x: number) => Math.round(x * 100) / 100;
export default create;
