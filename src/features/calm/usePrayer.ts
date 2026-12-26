/** الصلاة اللي وقتها دخل ولسه الطالب ماشافش تذكيرها. وتقدر تتقفل خالص من نفس التذكير */
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { cairoDay, prayerNow, type Prayer } from "@/features/prayer/times";

const EV = "calm-change";
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* مش مهم */ } window.dispatchEvent(new Event(EV)); };
const id = (p: Prayer) => `${cairoDay(p.at)}:${p.k}`;
export function usePrayer(on = true) {
  const { user } = useApp(), gov = user?.governorate, [p, setP] = useState<Prayer | null>(null);
  useEffect(() => {
    if (!on) { setP(null); return; }
    const f = () => { const x = get("pray-off") ? null : prayerNow(gov); setP((o) => { const n = x && get("pray-seen") !== id(x) ? x : null; return o && n && o.k === n.k ? o : n; }); };
    f(); const t = setInterval(f, 15_000); window.addEventListener(EV, f); document.addEventListener("visibilitychange", f);
    return () => { clearInterval(t); window.removeEventListener(EV, f); document.removeEventListener("visibilitychange", f); };
  }, [gov, on]);
  const seen = useCallback(() => { if (p) put("pray-seen", id(p)); }, [p]), off = useCallback(() => put("pray-off", "1"), []);
  return { p, seen, off };
}
