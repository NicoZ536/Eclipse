/**
 * Verzeichnis vorhandener Audiodateien unter public/audio. Fehlt ein Klang, übernimmt synth.ts.
 * `sfx`: Name -> Dateien (zufällige Variante). `music`/`ambience`: eine Datei. `voice`: Text-Hash (voiceKey) -> Datei.
 */
export interface AudioManifest { sfx: Record<string, string[]>; music: Record<string, string>; ambience: Record<string, string>; voice: Record<string, string> }
export const MANIFEST: AudioManifest = { sfx: {}, music: {}, ambience: {}, voice: {} };
