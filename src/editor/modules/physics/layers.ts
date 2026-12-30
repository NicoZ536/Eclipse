/** Ebenen im Bild: gemeinsam für Legende (außen) und Zeichnung (innen) */
export const LAYERS = [
  { id: 'warn', title: 'Warnflächen', color: '#ff9f43', hint: 'Wo ein Angriff gleich trifft. Die Füllung wächst, bis er trifft.' },
  { id: 'hit', title: 'Treffer', color: '#ff4d4d', hint: 'Hitboxen im Augenblick des Treffers, wirkende Flächen am Boden und wer getroffen wurde' },
  { id: 'hurt', title: 'Trefferkörper', color: '#58c7f3', hint: 'Hurtboxen: Hier ist eine Figur zu treffen. Grau = gerade unverwundbar, Bogen = Deckung' },
  { id: 'body', title: 'Stoßkörper', color: '#8be28b', hint: 'Damit stoßen Figuren aneinander und an Wände. Gestrichelt = weich, voll = unverrückbar' },
  { id: 'walls', title: 'Wände und Tore', color: '#c9b8ff', hint: 'Feste Zellen der Karte, geschlossene Tore, niedrige Bögen. Blau = Wasser und Leere, da fliegen Geschosse hinüber' },
  { id: 'props', title: 'Requisiten', color: '#e0c060', hint: 'Körper von Bäumen, Steinen, Mauern. Gestrichelt = hält keine Geschosse auf' },
  { id: 'trigger', title: 'Auslöser', color: '#ff7ad9', hint: 'Reichweite von Truhen, Hebeln, Bewohnern und Räumen' },
  { id: 'reach', title: 'Reichweiten', color: '#f2f26a', hint: 'Einsatzreichweite der Fähigkeiten der gewählten Figur' },
  { id: 'shots', title: 'Geschossbahnen', color: '#ffd9a0', hint: 'Wohin jedes Geschoss noch fliegt, bis es trifft oder verlischt' },
  { id: 'speed', title: 'Geschwindigkeit', color: '#5fffd0', hint: 'Pfeil = Weg in einer halben Sekunde' },
  { id: 'force', title: 'Stöße', color: '#ff66ff', hint: 'Rückstoß und Sog. Der Pfeil endet, wo die Figur zum Stehen kommt' },
  { id: 'contact', title: 'Kontakte', color: '#ffffff', hint: 'Berührungen in diesem Augenblick, mit Richtung' },
  { id: 'cloth', title: 'Stoff und Haar', color: '#9fb8ff', hint: 'Ketten, aus denen Umhänge, Röcke und Haar gerechnet werden' },
] as const;
export type LayerId = (typeof LAYERS)[number]['id'];
export const LAYER_IDS: readonly LayerId[] = LAYERS.map((l) => l.id);
export const colorOf = (id: LayerId): string => LAYERS.find((l) => l.id === id)!.color;
/** Zusammenstellungen für die häufigsten Fragen */
export const SETS: Record<string, { title: string; layers: readonly LayerId[] }> = {
  fight: { title: 'Kampf', layers: ['warn', 'hit', 'hurt', 'shots'] }, bodies: { title: 'Körper', layers: ['body', 'walls', 'props', 'contact'] }, motion: { title: 'Bewegung', layers: ['body', 'speed', 'force', 'contact'] }, all: { title: 'Alles', layers: LAYER_IDS },
};
