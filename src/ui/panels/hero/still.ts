/** Der wirkliche Held im Fenster: ein Standbild aus der Spielwelt mit angelegter Waffe und Rüstung. Es entsteht einmal je Aussehen und bleibt für die nächsten Male liegen. */
import type { WeaponType } from '../../../contracts/ids';
import type { CharacterSave } from '../../../contracts/meta';
import { lookOf } from '../../../meta/setup';
import { Classes } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import { heroFigure, heroStage, ownCloak, ownTint } from './figure';

/** Größe des Bildes vor dem Zuschnitt, in Bildpunkten: Die Figur selbst wird darin 600 bis 700 hoch, also reicht es für 230 Punkte bei dreifacher Dichte */ const W = 960, H = 880;
/** So viele Aussehen bleiben liegen: genug, um beim Vergleichen hin und her zu wechseln */ const KEEP = 4;
const made = new Map<string, HTMLCanvasElement>(), asked = new Set<string>(); let shown = '', lame = false;
/** Woran ein Bild hängt: am ganzen Aussehen. Kommt dort etwas hinzu, zählt es hier von selbst mit. */
export const stillKey = (c: CharacterSave, tint = 0): string => { const { gear, ...l } = lookOf(c); return `${c.classId}|${tint}|${Object.values(l).join()}|${Object.entries(gear ?? {}).sort().join()}`; };
/** Bühnen, die noch auf ihr Bild warten. Wer es hat, steht nicht hier: Eine Bühne hängt an ihrem ganzen Fenster, und das bliebe nach dem Schließen samt Zuhörern im Speicher. */
const hosts = new Map<HTMLElement, string>();

/** Bestellt das Bild, falls es fehlt. In der Zuflucht im Voraus gerufen, damit es beim ersten Öffnen schon da ist. */
export function readyStill(ui: Ui, c: CharacterSave) {
  const tint = ownTint(ui.app, c), key = stillKey(c, tint); if (made.has(key) || asked.has(key) || lame || !ui.render.still) return; asked.add(key);
  void ui.render.still(c.classId, lookOf(c), W, H, tint).catch(() => { lame = true; return null; }).then((e) => {
    asked.delete(key); if (e) { made.set(key, e); if (made.size > KEEP) made.delete([...made.keys()].find((k) => k !== key && k !== shown)!); e.className = 'still'; }
    for (const [host, k] of hosts) if (!host.isConnected) hosts.delete(host); else if (k === key) { if (e || lame) hosts.delete(host); fill(host, ui, c, true); }
  });
}
function fill(host: HTMLElement, ui: Ui, c: CharacterSave, fresh: boolean) {
  const key = stillKey(c, ownTint(ui.app, c)), now = made.get(key); if (!now) { if (lame) host.replaceChildren(heroFigure(c.classId, lookOf(c).weapon as WeaponType, Classes.get(c.classId).color, ownCloak(ui.app, c))); return; }
  // Beim Umziehen löst das neue Bild das alte ab, statt dass dazwischen niemand steht
  const old = fresh ? host.querySelector<HTMLCanvasElement>('.still') : null; now.classList.remove('leaving', 'coming'); host.replaceChildren(heroStage(c.classId), now);
  if (fresh) { now.classList.add('coming'); if (old && old !== now) { old.classList.remove('coming'); old.classList.add('leaving'); host.append(old); setTimeout(() => { if (old.parentElement === host) old.remove(); }, 420); } } shown = key;
}
/** Bühne mit dem Helden. Fehlt sein Bild noch, steht dort bis dahin das vorige. */
export function heroStill(ui: Ui, c: CharacterSave): HTMLElement {
  if (!ui.render.still || lame) return heroFigure(c.classId, lookOf(c).weapon as WeaponType, Classes.get(c.classId).color, ownCloak(ui.app, c));
  const key = stillKey(c, ownTint(ui.app, c)), host = h('div.figure', { 'aria-hidden': 'true' }), last = made.get(shown), before = shown;
  if (made.has(key)) { const swap = before !== key && !!last && before.startsWith(c.classId + '|'); if (swap) host.append(last!); fill(host, ui, c, swap); } else { hosts.set(host, key); host.append(heroStage(c.classId)); if (last && shown.startsWith(c.classId + '|')) host.append(last); readyStill(ui, c); }
  return host;
}
/** So viele Bühnen warten noch auf ihr Bild (für Prüfungen) */
export const waitingStills = () => hosts.size;
