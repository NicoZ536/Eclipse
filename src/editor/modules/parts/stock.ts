/** Was der Spielteil über Figuren weiß, die nicht im Bild stehen */
export interface PartsShelf { /** größere Teile einer Figur mit Namen, geladen bei Bedarf */ shelfOf(figure: string): Promise<{ id: string; name: string }[]> }
