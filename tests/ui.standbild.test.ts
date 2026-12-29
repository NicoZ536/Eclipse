import { describe, expect, it } from 'vitest';
import { figureBox } from '../src/render/still';

describe('Standbild des Helden', () => {
  const W = 40, H = 30, image = (dots: readonly (readonly [number, number])[]) => { const px = new Uint8Array(W * H * 4); for (const [x, y] of dots) px[(y * W + x) * 4 + 3] = 255; return px; };
  it('ist auf die ganze Figur zugeschnitten: Waffe, Kranz und Füße liegen innen', () => {
    const b = figureBox(image([[5, 8], [33, 10], [20, 27]]), W, H); expect(b).toEqual({ x0: 3, y0: 6, x1: 36, y1: 30 });
  });
  it('bleibt am Rand im Bild und lässt ein leeres Bild ganz', () => {
    expect(figureBox(image([[0, 0], [39, 29]]), W, H)).toEqual({ x0: 0, y0: 0, x1: 40, y1: 30 }); expect(figureBox(image([]), W, H)).toEqual({ x0: 0, y0: 0, x1: 40, y1: 30 });
  });
});
