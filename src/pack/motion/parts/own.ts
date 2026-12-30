/** Eigene Gegenstände des Projekts, wie die Werkstatt sie zuletzt gespeichert hat: Vorrat für Teile von Figuren. */
import type { ObjectDoc } from '../../shape/objects';
export const ownObjects: { now: Readonly<Record<string, ObjectDoc>>; /** Stand, ab dem ältere Netze nicht mehr gelten */ rev: number } = { now: {}, rev: 0 };
export function setOwnObjects(next: Readonly<Record<string, ObjectDoc>>): void { if (next === ownObjects.now) return; ownObjects.now = next; ownObjects.rev++; }
