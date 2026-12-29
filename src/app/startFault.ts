/** Warum das Spiel nicht startet, in Worten für den Spieler. Die technische Meldung (meist englisch) steht in der Konsole. */
export const startFault = (e: unknown): string => (/webgl/i.test(e instanceof Error ? e.message : String(e))
  ? 'Dein Browser zeigt gerade keine 3D-Grafik an, ohne sie läuft das Spiel nicht. Schließe andere Fenster, bringe den Browser auf den neuesten Stand oder nimm einen anderen. Dein Spielstand ist davon nicht betroffen.'
  : 'Das Spiel ließ sich nicht starten. Lade die Seite neu. Dein Spielstand ist davon nicht betroffen.');
