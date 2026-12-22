/**
 * Pfad innerhalb des Spiels, ohne führenden Schrägstrich. Ein vorgeschalteter Webserver darf den Unterpfad mitgeben oder abschneiden, beides kommt richtig an.
 * null = der Unterpfad ohne Schrägstrich am Ende: Dorthin gehört eine Weiterleitung, sonst zeigen alle relativen Adressen ins Leere.
 */
export function innerPath(base: string, pathname: string): string | null {
  const root = base.toLowerCase(), p = pathname.toLowerCase(); if (root !== '/' && p === root.slice(0, -1)) return null;
  return p.startsWith(root) ? pathname.slice(base.length) : pathname.replace(/^\/+/, '');
}
