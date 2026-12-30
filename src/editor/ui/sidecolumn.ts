/**
 * Seitenfeld eines Fensters mit Zeitleiste: eine eigene Spalte, die man schließen kann. Sie macht die Mitte schmaler, statt sie zu verdecken.
 * Klassen an `root`: `slim` unter 860 Punkten, `tight` unter 700 (offenes Seitenfeld verdrängt dort die Liste), `narrow` unter 560 (nur dort liegt es als Schublade darüber).
 */
export interface SideColumn { readonly open: boolean; toggle(on?: boolean): void; /** Knopf für die Liste: holt sie zurück, wo sie gerade weichen musste */ list(): void; fit(width: number): void }
export function sideColumn(root: HTMLElement, main: HTMLElement): SideColumn {
  let wish: boolean | null = null, width = 1000; const open = () => wish ?? width >= 700;
  const apply = () => { root.classList.toggle('narrow', width < 560); root.classList.toggle('tight', width < 700); root.classList.toggle('slim', width < 860); root.classList.toggle('showside', open()); root.querySelector('.ed-toside')?.setAttribute('aria-pressed', String(open())); };
  main.addEventListener('pointerdown', () => { root.classList.remove('showlist'); if (width < 560 && open()) { wish = null; apply(); } });
  return { get open() { return open(); }, toggle(on = !open()) { wish = on; apply(); }, list() { if (width >= 560 && width < 700) { wish = false; apply(); } else root.classList.toggle('showlist'); }, fit(w) { /* Fällt das Fenster unter die Schubladenbreite, klappt das Feld zu, sonst läge es ungefragt über der Zeitleiste */ if (w < 560 && width >= 560) wish = null; width = w; apply(); } };
}
