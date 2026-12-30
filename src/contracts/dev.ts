/** Vertrag zwischen Editor (src/editor) und Spielserver. Alles hier verlangt die Entwicklerrolle, siehe docs/debugging/SICHERHEIT.md. */

/** project: Projekt mit allen Änderungen · save: Kopie eines Spielstands · state: Testzustand · recording: Aufzeichnung · test: Prüfung · report: Testbericht · layout: Fensteranordnung · asset: eingeführte Datei · snapshot: benannter Stand eines Projekts */
export const DEV_DOC_KINDS = ['project', 'save', 'state', 'recording', 'test', 'report', 'layout', 'asset', 'snapshot'] as const;
export type DevDocKind = (typeof DEV_DOC_KINDS)[number];
export interface DevDoc { id: string; /** Fassung, ab 1 */ rev: number; kind: DevDocKind; name: string; /** gepackte Größe */ bytes: number; /** ms */ savedAt: number }
export const DEV_LIMITS = { /** ein Dokument, gepackt */ docBytes: 4_000_000, /** alle zusammen samt älteren Fassungen */ totalBytes: 48_000_000, /** aufbewahrte Fassungen je Dokument */ revs: 20, nameMax: 80 } as const;
/** Kennung eines Dokuments */ export const DEV_DOC_ID = /^[a-z0-9][a-z0-9_-]{2,47}$/;
export interface DevInfo { name: string; limits: typeof DEV_LIMITS; /** Bau der Spielseite */ build: string }
