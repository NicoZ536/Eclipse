/**
 * Hält zusammen, was beim Umbruch nicht getrennt werden darf: Zahl und Einheit („130 %“, „4 s“), Zahl und Hauptwort („3 Schläge“),
 * „Level 5“ sowie eine einzelne Zahl am Satzende („Würfe übrig: 3.“). Für alle Spieltexte; mehrfaches Anwenden ändert nichts.
 */
export const tie = (text: string): string => text
  .replace(/(\d) (?=%|(?:s|m|h|Min|Std|Sek)(?![\p{L}\d])|\p{Lu}\p{L})/gu, '$1\u00a0')
  .replace(/(?<![\p{L}\d])(Level|Stufe|Rang|Platz) (?=\d)/gu, '$1\u00a0')
  .replace(/: (?=[\d.,]*\d(?:[.!?]|$))/g, ':\u00a0');
