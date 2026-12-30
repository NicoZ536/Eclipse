/**
 * Entwicklerrolle für den Debugging-Modus (docs/debugging/SICHERHEIT.md). Der Name allein genügt nie: Die Rolle hängt an der internen Kennung des Kontos und wird nur auf dem
 * Server vergeben (`eclipse entwickler an`). Beides muss stimmen, sonst gibt es die Seite nicht.
 */
export const DEV_NAME = 'NicoZ536';
/** Teile der Spielseite, die nur der Entwickler bekommt */
export const isDevPath = (path: string): boolean => path === 'editor.html' || path === 'editor-spiel.html' || path.startsWith('editor/');
/** Der Editor ist nur für Rechner gebaut. Die Kennung des Browsers ist kein Schutz, sie hält nur die falsche Oberfläche vom Telefon fern. */
export const isDesk = (device: string): boolean => !/^(iPhone|iPad|Android)/.test(device);
