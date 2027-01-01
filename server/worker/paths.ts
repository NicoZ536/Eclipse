import { join } from 'node:path';

/** Wo im Ordner des Dienstes was liegt. Eigene Datei: Wer nur die Pfade braucht, soll nicht alle Aufträge samt Kartenbau laden. */
export const paths = (home: string) => ({ db: join(home, 'daten', 'spiel.db'), backups: join(home, 'sicherungen'), log: join(home, 'logs', 'dienst.log'), socket: join(home, 'lauf', 'steuerung.sock'), /** Dateien veröffentlichter Fassungen */ files: join(home, 'daten', 'inhalt'), /** Ergebnis der Selbstprüfung vor einem Programm-Update (steuerung.ts, `probe`) */ checked: join(home, 'lauf', 'inhalt-geprueft.json') });
