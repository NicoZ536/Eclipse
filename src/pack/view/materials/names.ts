import type * as THREE from 'three';
import { sum } from '../../shape/materials';

/** Arten von Materialien, zugleich Vorsatz ihres Namens */
export const KINDS = { figur: 'Figuren', welt: 'Welt', wasser: 'Wasser und Wetter', effekt: 'Effekte', objekt: 'Leuchtende Dinge', menue: 'Menü und Film', bild: 'Bildstil', eigen: 'Eigene Materialien', technik: 'Hilfsflächen', sonst: 'Weitere' } as const;
export type Kind = keyof typeof KINDS;
export interface MatName { key: string; label: string; kind: Kind }

/** Weltmaterialien tragen ihre Machart im Schlüssel (render/core/world.ts): Fassung für Sichtfenster, Gebiet und Beweglichkeit bleibt außen vor, sonst griffe eine Änderung nur manchmal. */
const WORLD: Record<string, string> = { '': 'Kulisse', ground: 'Boden', grass: 'Gras und Bewuchs', stock: 'Requisiten', live: 'Bewegliche Dinge', fxTint: 'Effektkörper', flow: 'Fließender Stoff', film: 'Filmkulisse' };
/**
 * Eigene Shader haben im Spiel keinen Namen. Erkannt werden sie an Bezeichnern, die nur sie benutzen; das hält auch, wenn sich am Text sonst etwas ändert.
 * Reihenfolge zählt: Die erste passende Zeile gewinnt.
 */
const SHADERS: readonly [slug: string, label: string, kind: Kind, test: RegExp][] = [
  ['teilchen', 'Funken, Rauch und Splitter', 'effekt', /\ba5\b[\s\S]*uAtlas|uAtlas[\s\S]*\ba5\b/], ['koerper', 'Geworfene Körper', 'effekt', /attribute vec4 [^;]*\ba4\b/], ['hiebe', 'Klingenspuren', 'effekt', /\bprof\b/], ['spuren', 'Risse und Brandspuren', 'effekt', /\buDangA\b[^;]*;[\s\S]*\bcrater\b/], ['strahlen', 'Strahlen und Blitze', 'effekt', /\bheld\b[\s\S]*\bzig\b|\bzig\b[\s\S]*\bheld\b/],
  ['bosszeichen', 'Zeichen der Bosse', 'effekt', /attribute vec\d iP\b|\biU\b[\s\S]*\biV\b/], ['geschosse', 'Geschosse', 'effekt', /attribute vec4 [^;]*\biDir\b/], ['geschossspur', 'Schweif der Geschosse', 'effekt', /\baTan\b/], ['beutelicht', 'Lichtsäule der Beute', 'effekt', /\biCol\b/], ['herzen', 'Herzen', 'effekt', /\bheart\b/], ['ringe', 'Ringe unter Figuren', 'effekt', /\bvStyle\b/],
  ['warnflaeche', 'Warnflächen der Gegner', 'effekt', /\bfl=vSt\.y\b/], ['zielhilfe', 'Zielhilfe des Spielers', 'effekt', /\boff=vSt\.w\b/], ['bodenwirkung', 'Wirkung am Boden', 'effekt', /\biEx\b[\s\S]*\biShp\b|\biShp\b[\s\S]*\biEx\b/], ['kuppel', 'Kuppeln', 'effekt', /\bndv\b/], ['aufrecht', 'Stehende Flammen und Schilde', 'effekt', /\biSz\b/],
  ['zuendlicht', 'Flammen', 'objekt', /\bflameInk\b[\s\S]*for\(int i=0;i<5/], ['flammenwand', 'Flammenwand', 'objekt', /\bflameInk\b/], ['schleier', 'Schleier', 'objekt', /\bfold\b[\s\S]*\bru1\b/], ['portal', 'Portal', 'objekt', /\bcorona\b[\s\S]*\barms\b|\barms\b[\s\S]*\bcorona\b/], ['strahlenkranz', 'Strahlenkranz', 'objekt', /uK[\s\S]*\bg=smoothstep\(1\.25/], ['sperre', 'Band der Sperren', 'objekt', /uniform vec4 uK\b/],
  ['hinweisring', 'Ringe um Benutzbares', 'objekt', /\baTint\b[\s\S]*uLinePx|uLinePx[\s\S]*\baTint\b/], ['andenken', 'Bilder und Andenken', 'objekt', /\buGone\b/], ['engel', 'Lichtgestalt', 'objekt', /\buTuck\b|\buSoft\b|\buHalo\b/], ['turmlicht', 'Strahl des Leuchtturms', 'objekt', /\buBeamMap\b[\s\S]*\buCol\b/],
  ['blaetter', 'Laub, Asche und Schnee', 'wasser', /\buLeafA\b/], ['niederschlag', 'Niederschlag', 'wasser', /\buInkM\b/], ['meer', 'Meer', 'wasser', /\buSunRef\b/], ['fluessigkeit', 'Wasser und Glut', 'wasser', /\buLayer\b/],
  ['sichtmaske', 'Sichtfenster, Maske', 'technik', /\bsightAt\b[\s\S]*gl_FragColor=vec4\(0\.\)/], ['sichtkontur', 'Sichtfenster, Kontur', 'technik', /\bsightAt\b[\s\S]*gl_FragColor=vec4\(uInk,1\.\)/], ['zustand', 'Zustände auf Figuren', 'figur', /uniform [^;]*\buT\b[\s\S]*\buA\b/],
  ['himmel', 'Himmel der Menüs', 'menue', /\bbillow\b|\buPInv\b[\s\S]*\bcloud/], ['berge', 'Berge der Menüs', 'menue', /\baR\b/], ['nebelbaenke', 'Nebelbänke der Menüs', 'menue', /\baA\b[\s\S]*\baB\b/], ['glutfunken', 'Glutfunken der Menüs', 'menue', /\buEmber\b[\s\S]*\baS\b|\baS\b[\s\S]*\buEmber\b/], ['truemmer', 'Trümmer um die Sonne', 'menue', /\baO\b/], ['menueflamme', 'Lagerfeuer der Menüs', 'menue', /\bvS=o\.x\*3\.1\b/],
];
const attributes = (vertex: string) => [...vertex.matchAll(/\battribute\s+\w+\s+([^;]+);/g)].flatMap((m) => m[1]!.split(',').map((s) => s.trim())).sort();
const NONE = 'onBeforeCompile';

/** Stabiler Name eines Materials: gleich in jedem Gebiet, auf jeder Qualitätsstufe und nach jedem Neuladen. */
export function nameOf(m: THREE.Material, figure?: (id: string) => string | undefined): MatName {
  const made = String(m.customProgramCacheKey()); const s = m as THREE.ShaderMaterial, basic = m as THREE.MeshBasicMaterial;
  if (made.startsWith('fig')) { const who = String(m.userData.figure ?? '').split('|')[0]!; return who ? { key: `figur.${who}`, label: figure?.(who) ?? who, kind: 'figur' } : { key: 'figur.vorlage', label: 'Vorlage zum Vorwärmen', kind: 'technik' }; }
  const world = /* Die Zahl der Schraffur steht immer vor der Machart; ohne sie verlöre „film“ sein f an die Fassung */ /^w\d+(?:hs|h|f)?(?:l)?(?:d)?\d+(?:\.\d+)?([A-Za-z]\w*)?$/.exec(made); if (world) { const what = world[1] ?? ''; return { key: `welt.${what || 'kulisse'}`, label: WORLD[what] ?? `Welt: ${what}`, kind: 'welt' }; }
  if (s.isShaderMaterial) { const text = `${s.vertexShader}\n${s.fragmentShader}`; for (const [slug, label, kind, test] of SHADERS) if (test.test(text)) return { key: `${kind}.${slug}`, label, kind }; const id = sum([...attributes(s.vertexShader), '|', ...Object.keys(s.uniforms).sort()].join()); return { key: `sonst.shader-${id}`, label: `Shader ${id}`, kind: 'sonst' }; }
  if (m.name) return { key: `sonst.${m.name.replace(/[^\p{L}\p{N}_ -]/gu, '-').slice(0, 60)}`, label: m.name, kind: 'sonst' };
  if (made.startsWith('engrave:')) return { key: `welt.stich-${made.slice(8).replace(':', '-')}`, label: 'Gestochene Fläche', kind: 'welt' }; if (made.startsWith('ink:')) return { key: 'figur.umriss', label: 'Tuscherand', kind: 'figur' };
  if (m.colorWrite === false || (basic.isMeshBasicMaterial && (m.userData.shadowOnly || !m.visible))) return { key: 'technik.tiefe', label: 'Nur Tiefe und Schatten', kind: 'technik' };
  const colour = basic.color ? `-${basic.color.getHexString()}` : ''; return { key: `sonst.${m.type}${colour}${made.startsWith(NONE) ? '' : `-${sum(made)}`}`, label: `${m.type.replace(/^Mesh|Material$/g, '')}${colour ? ` #${basic.color.getHexString()}` : ''}`, kind: 'sonst' };
}
