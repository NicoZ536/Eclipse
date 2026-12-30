/** `localStorage` mit eigenem Namensraum: Wer es benutzt, sieht und ändert nur Schlüssel, die er selbst angelegt hat. `most` begrenzt die Zeichen, denn der Browser gibt der ganzen Adresse nur einen Topf. */
export function scoped(real: Storage, prefix: string, most: number): Storage {
  const own = () => { const keys: string[] = []; for (let i = 0; i < real.length; i++) { const k = real.key(i); if (k?.startsWith(prefix)) keys.push(k.slice(prefix.length)); } return keys; };
  return {
    get length() { return own().length; },
    key: (i: number) => own()[i] ?? null,
    getItem: (k: string) => real.getItem(prefix + k),
    setItem: (k: string, v: string) => {
      const used = own().reduce((n, o) => (o === String(k) ? n : n + o.length + (real.getItem(prefix + o)?.length ?? 0)), 0); if (used + String(k).length + String(v).length > most) throw new DOMException('Der Speicher des Sandkastens ist voll.', 'QuotaExceededError'); real.setItem(prefix + k, v);
    },
    removeItem: (k: string) => real.removeItem(prefix + k),
    clear: () => { for (const k of own()) real.removeItem(prefix + k); },
  } as Storage;
}
