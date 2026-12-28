/** Nachbesserungen je Figur für nachbessern.mjs. Formen: { fill, box, tone } für offene Ränder, { drop, box } für lose Splitter, { from, to, box, most } für Farben, { box, loose, to: { Knochen: Anteil } } für Kleinteile. Alle Maße in der Grundhaltung (m). */
const up = (lo, hi) => [[-0.6, 0.6], [lo, hi], [-0.6, 0.6]];
export const FIXES = {
  // Wo der Kopf aus dem Bauplan kommt, schnitt das Umwandeln Kragen und Schultern waagrecht auf
  npc_guest_chainforge: [{ fill: true, box: up(1.4, 1.7) }],
  npc_swantje: [{ drop: 120, box: up(1.4, 1.5) }, { fill: true, box: up(1.25, 1.5), tone: '5a8278' }],
  npc_talla: [{ from: 'a0583e', to: '8a6248' }, { box: [[0.13, 0.19], [1.23, 1.33], [0.12, 0.22]], loose: 90, to: { chest: 1 } }, { fill: true, box: [[-0.05, 0.12], [1.47, 1.5], [-0.1, 0.1]], tone: 'dcb192' }, { fill: true, box: up(1.1, 1.6) }],
  npc_maera: [{ fill: true, box: up(1.25, 1.6) }],
  npc_merchant: [{ drop: 8, box: up(1.3, 1.45) }, { fill: true, box: up(1.25, 1.6) }],
  c_hunter: [{ fill: true, box: up(1.5, 1.8) }, { from: '8b9343', to: '6c8052' }, { from: ['94603c', '896c28'], to: '6c8052', box: [[0.05, 0.4], [1.45, 1.63], [-0.3, 0.05]] }],
  npc_guest_bath: [{ fill: true, box: up(1.3, 1.5) }],
  npc_guest_kiln: [{ fill: true, box: up(1.1, 1.3) }],
  npc_guest_lodge: [{ fill: true, box: up(1.5, 1.8) }],
  npc_veyra: [{ fill: true, box: up(1.35, 1.6) }],
  c_arcanist: [{ from: ['a09691', '938e96'], to: '46558a', box: [[-0.4, -0.12], [1.3, 1.6], [-0.2, 0.2]] }, { box: [[-0.15, 0.25], [0.3, 0.62], [0.08, 0.3]], loose: 1200, to: { legL: 1 } }, { fill: true, box: up(1.45, 1.8) }],
  c_healer: [{ fill: true, box: up(1.4, 1.6) }],
  npc_ysolde: [{ fill: true, box: up(1.4, 1.6) }],
  // Farbflecken aus dem Bild der Vorlage
  npc_berta: [{ from: '4c626d', to: '5f7a86', box: up(0, 1.35) }],
  npc_guest_mill: [{ from: '6f666a', to: '75594a', box: up(0.05, 0.8) }, { from: '5e4840', to: '75594a', box: up(0.2, 0.8), most: 0.004 }],
  npc_guest_boathouse: [{ from: '996e22', to: '827658' }],
  npc_mule: [{ from: '6e403f', to: '75645a' }],
  // Dunkle Kehlen unter den Schultern: Seit der Arm starr ist, liegen sie beim Ausholen frei und sähen aus wie ein Loch
  colossus: [{ from: '5c5674', to: '8d88a0', box: [[0.38, 0.95], [1.38, 1.95], [-0.6, 0.6]], dots: true }, { from: '5c5674', to: '8d88a0', box: [[-0.95, -0.38], [1.38, 1.95], [-0.6, 0.6]], dots: true }],
  tomb_guard: [{ from: '4d434b', to: 'a98e68', box: [[-0.8, 0.8], [1.0, 1.95], [-0.5, 0.5]], dots: true }],
  // Ärmelspitzen hingen an den Beinen
  npc_lost_soul: [{ box: [[0.2, 0.3], [0.55, 0.7], [-0.2, -0.08]], loose: 120, to: { foreL: 1 } }, { box: [[-0.3, -0.2], [0.55, 0.7], [-0.2, -0.08]], loose: 120, to: { foreR: 1 } }],
  // Hornspitze stach durch die Frontbahn des Wächters
  a_legs_goad: [{ shorten: 0.108, box: [[-0.2, -0.02], [-0.16, 0], [0, 0.2]] }],
};
