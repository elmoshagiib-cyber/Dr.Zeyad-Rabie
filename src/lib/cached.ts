/**
 * آخر نسخة من البيانات بتظهر فورًا، والجديد بييجي في الخلفية ويحل مكانها.
 * ده اللي بيخلي الرئيسية تفتح كاملة بدل ما كل جزء يستنى قاعدة البيانات لوحده.
 */
import { useEffect, useState } from "react";

const mem = new Map<string, unknown>();
export function readCache<T>(key: string): T | undefined {
  if (mem.has(key)) return mem.get(key) as T;
  try { const s = localStorage.getItem(`c:${key}`); if (s) { const v = JSON.parse(s) as T; mem.set(key, v); return v; } } catch { /* مش مهم */ }
  return undefined;
}
export function writeCache(key: string, v: unknown) {
  mem.set(key, v);
  try { localStorage.setItem(`c:${key}`, JSON.stringify(v)); } catch { /* المساحة خلصت */ }
}
/** key = null لحد ما الطالب يتعرف */
export function useCached<T>(key: string | null, load: () => Promise<T | undefined>): T | undefined {
  const [state, set] = useState<{ k: string | null; v?: T }>(() => ({ k: key, v: key ? readCache<T>(key) : undefined }));
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const old = readCache<T>(key);
    if (old !== undefined) set({ k: key, v: old });
    let n = 0, wait: ReturnType<typeof setTimeout> | undefined;
    // الطلب وقع؟ بنجرّب تاني لوحدنا بدل ما المكان يفضل يحمّل على طول
    const go = () => {
      load().then((v) => {
        if (!alive) return;
        if (v === undefined) return again();
        if (JSON.stringify(v) !== JSON.stringify(old)) set({ k: key, v });
        writeCache(key, v);
      }).catch(() => again());
    };
    const again = () => { if (alive && n < 4) wait = setTimeout(go, 1500 * 2 ** n++); };
    go();
    return () => { alive = false; clearTimeout(wait); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.k === key ? state.v : key ? readCache<T>(key) : undefined;
}
/** نفس الطلب من كذا مكان في نفس اللحظة بيتبعت مرة واحدة */
const running = new Map<string, { at: number; p: Promise<unknown> }>();
export function once<T>(key: string, load: () => Promise<T>, ms = 4000): Promise<T> {
  const r = running.get(key);
  if (r && Date.now() - r.at < ms) return r.p as Promise<T>;
  const p = load();
  running.set(key, { at: Date.now(), p });
  p.catch(() => running.delete(key));
  return p;
}
