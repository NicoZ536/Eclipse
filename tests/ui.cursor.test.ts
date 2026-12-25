import { describe, expect, it } from 'vitest';
import { cursorImage } from '../src/ui/cursor/standin';

describe('Vertretung für den Mauszeiger', () => {
  it('liest Bild und Spitze aus einfachen und mehrfach aufgelösten Zeigern', () => {
    expect(cursorImage('url("https://a.b/zeiger.png") 2 2, default')).toEqual({ image: 'url("https://a.b/zeiger.png")', x: 2, y: 2 });
    const set = 'image-set(url("https://a.b/zielen.png") 1dppx, url("https://a.b/zielen@2x.png") 2dppx)'; expect(cursorImage(`${set} 16 16, crosshair`)).toEqual({ image: set, x: 16, y: 16 });
  });
  it('zeichnet nichts, wo kein eigener Zeiger gilt', () => { for (const v of ['none', 'text', 'auto', 'progress']) expect(cursorImage(v)).toBeNull(); });
});
