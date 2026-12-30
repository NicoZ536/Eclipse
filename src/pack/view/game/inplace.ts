/** Verbindung zwischen Tasten (../controls) und eigenen Fenstern (../menus) in Eclipse */
export const inPlace: { /** eine eigene Aktion wurde ausgelöst; `true` = sie öffnet oder schließt ein Fenster */ action: (id: string) => boolean; /** Steht gerade ein eigenes Fenster offen? */ covered: () => boolean } = { action: () => false, covered: () => false };
