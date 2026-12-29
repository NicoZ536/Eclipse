/** Gemeinsames der Messskripte: Fenstergrößen und die Verkleidung als iPhone 15 Pro. Aus ihr folgen Schärfe und Bewuchsdichte wie auf dem Gerät. */
export const VIEWS = { handy: { width: 393, height: 760, dpr: 3, q: 'medium' }, quer: { width: 852, height: 393, dpr: 2, q: 'medium' }, iphone: { width: 852, height: 393, dpr: 3, q: 'medium' }, hd: { width: 1920, height: 1080, dpr: 1, q: 'high' }, pc: { width: 1600, height: 900, dpr: 1, q: 'high' } };
/** Vor dem Laden der Seite aufrufen */
export const asPhone = (page) => page.addInitScript(() => {
  Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); Object.defineProperty(screen, 'width', { get: () => 393 }); Object.defineProperty(screen, 'height', { get: () => 852 });
  const get = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (k) { return k === 37446 ? 'Apple GPU' : get.call(this, k); };
});
