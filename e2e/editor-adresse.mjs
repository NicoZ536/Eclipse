// Adresse des Editors für alle Browserläufe, änderbar über URL=. `RUHIG` öffnet ohne Startseite, gleich ob URL= das `?ruhig` nennt; `MIT_START` öffnet wie beim Benutzer.
export const MIT_START = (process.env.URL ?? 'http://127.0.0.1:5173/editor.html').split('?')[0];
export const RUHIG = `${MIT_START}?ruhig`;
