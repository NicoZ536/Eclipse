import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { FAULT } from '../fault';

interface Cost { n: number; r: number; p: number }
/** rund 250 ms und 32 MB je Berechnung; steht im Hash, stärkere Werte greifen beim nächsten Anmelden */
export const COST: Cost = { n: 15, r: 8, p: 3 };
const derive = (pw: string, salt: Buffer, c: Cost) => new Promise<Buffer>((ok, no) => scrypt(pw, salt, 32, { N: 2 ** c.n, r: c.r, p: c.p, maxmem: 2 ** c.n * c.r * 128 + 1_000_000 * c.p }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(pw: string, c = COST): Promise<string> { const salt = randomBytes(16); return `scrypt$${c.n}$${c.r}$${c.p}$${salt.toString('base64url')}$${(await derive(pw, salt, c)).toString('base64url')}`; }
const parse = (hash: string) => { const [kind, n, r, p, salt, key] = hash.split('$'); return kind === 'scrypt' && salt && key ? { c: { n: Number(n), r: Number(r), p: Number(p) }, salt: Buffer.from(salt, 'base64url'), key: Buffer.from(key, 'base64url') } : null; };
export async function checkHash(pw: string, hash: string): Promise<boolean> { const h = parse(hash); if (!h) return false; const k = await derive(pw, h.salt, h.c); return k.length === h.key.length && timingSafeEqual(k, h.key); }
export const outdated = (hash: string, c = COST) => { const h = parse(hash)?.c; return !h || h.n !== c.n || h.r !== c.r || h.p !== c.p; };
/** Für unbekannte Namen: gleicher Aufwand, nie ein Treffer */
export const dummyHash = (c = COST) => `scrypt$${c.n}$${c.r}$${c.p}$${randomBytes(16).toString('base64url')}$${randomBytes(32).toString('base64url')}`;

/** Begrenzt teure Berechnungen: eine zugleich, höchstens `waiting` in der Schlange und je Absender nur wenige, damit niemand die Schlange allein füllt. */
export class Gate {
  private active = 0; private queue: (() => void)[] = []; private by = new Map<string, number>();
  constructor(private parallel = 1, private waiting = 20, private perSender = 4) {}
  async run<T>(sender: string, work: () => Promise<T>): Promise<T> {
    const mine = this.by.get(sender) ?? 0; if (mine >= this.perSender || (this.active >= this.parallel && this.queue.length >= this.waiting)) throw FAULT.busy(); this.by.set(sender, mine + 1);
    try {
      if (this.active >= this.parallel) await new Promise<void>((go) => this.queue.push(go)); else this.active++; // der Platz wird übergeben, nie frei
      try { return await work(); } finally { const next = this.queue.shift(); if (next) next(); else this.active--; }
    } finally { const n = this.by.get(sender)! - 1; if (n > 0) this.by.set(sender, n); else this.by.delete(sender); }
  }
}

/** Zählt, was gleichzeitig Speicher hält: insgesamt höchstens `most`, je Absender `perSender`. Wer keinen Platz bekommt, wartet nicht, sondern kommt später wieder. */
export class Slots {
  private all = 0; private by = new Map<string, number>(); constructor(private most: number, private perSender: number) {}
  /** Liefert die Rückgabe; sie wirkt nur einmal. */
  take(sender: string): () => void {
    const mine = this.by.get(sender) ?? 0; if (this.all >= this.most || mine >= this.perSender) throw FAULT.busy(); this.all++; this.by.set(sender, mine + 1); let open = true;
    return () => { if (!open) return; open = false; this.all--; const n = this.by.get(sender)! - 1; if (n > 0) this.by.set(sender, n); else this.by.delete(sender); };
  }
}

// ---------------------------------------------------------------- Sitzungsschlüssel und Wiederherstellungscode
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');
export const TOKEN = /^[A-Za-z0-9_-]{43}$/;
/** 32 Zeichen ohne I, L, O, U: 20 davon sind 100 Bit */
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const newRecoveryCode = () => [...randomBytes(20)].map((b) => LETTERS[b & 31]).join('').replace(/(.{5})(?=.)/g, '$1-');
/** Nimmt den Code ohne Rücksicht auf Leerzeichen, Striche, Groß/Klein und verwechselte Zeichen an. */
export const cleanCode = (raw: unknown) => (typeof raw === 'string' ? raw.slice(0, 80).toUpperCase().replace(/[\s_–—-]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1') : '');
export const recoveryHash = (code: string) => sha256(`wiederherstellung:${cleanCode(code)}`);
