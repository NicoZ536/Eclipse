import { MUSIC } from './music';

/**
 * Verzeichnis vorhandener Audiodateien unter public/audio. Fehlt ein Klang (`sfx`), übernimmt synth.ts; Musik, Ambiente und Sprache bleiben ohne Datei still.
 * `sfx`: Name -> Dateien (zufällige Variante); `ab_<Fähigkeits-ID>` ersetzt den allgemeinen Klang einer Fähigkeit, auch bei Ultimates. `music`/`ambience`: eine Datei. `voice`: Text-Hash (voiceKey) -> Datei.
 */
export interface AudioManifest { sfx: Record<string, string[]>; music: Record<string, string>; ambience: Record<string, string>; voice: Record<string, string> }
export const MANIFEST: AudioManifest = { sfx: {}, music: MUSIC, ambience: {}, voice: {} };
