/** localStorage wrapper that never throws: the site must work when storage is unavailable. */
const PREFIX = "qk.";
let memory = new Map<string, string>();

function ls(): Storage | null {
  try {
    const s = window.localStorage;
    const k = `${PREFIX}__probe`;
    s.setItem(k, "1");
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}

export const storage = {
  available(): boolean { return ls() !== null; },
  get(key: string): string | null {
    try { return ls()?.getItem(PREFIX + key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; }
  },
  set(key: string, value: string): void {
    memory.set(key, value);
    try { ls()?.setItem(PREFIX + key, value); } catch { /* keep in memory only */ }
  },
  remove(key: string): void {
    memory.delete(key);
    try { ls()?.removeItem(PREFIX + key); } catch { /* ignore */ }
  },
  /** For tests. */
  _reset(): void { memory = new Map(); },
};
