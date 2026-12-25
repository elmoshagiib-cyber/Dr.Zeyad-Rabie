/** البث المباشر: كلام الواجهة مع قاعدة البيانات والسيرفر. حالة الغرفة بتيجي من الموزّع اللحظي لو متركّب، ومن القاعدة لو لأ */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { readCache, writeCache } from "@/lib/cached";

export type Status = "scheduled" | "live" | "ended" | "canceled";
export type Card = { id: string; title: string; details: string | null; grade: string; cover: string | null; starts_at: string; minutes: number; status: Status; started_at: string | null; ended_at: string | null; course: string | null; course_id: string | null; teacher: { name: string; pic: string | null } | null; remind?: boolean; stars?: number | null; came?: boolean; files?: number };
export type LiveFile = { id: string; name: string; size: number; mime: string; created_at: string };
export type Poll = { id: string; q: string; choices: string[]; open: boolean; shown: boolean; counts?: number[]; correct?: number | null };
export type Note = { id: number; s?: number; n: string; p?: string; b: string; rn?: string; rb?: string; at: string };
export type State = { status: Status; comments_on: boolean; slow: number; video: string | null; title: string; poll: Poll | null; pin: { id: number; name: string; body: string; teacher: boolean } | null; files: LiveFile[] };
export type Nums = { on: number; reacts: Record<string, number> };
export type Enter = Omit<Card, "files"> & { error?: string; now: string; me: { id: number; came: boolean; muted: boolean; hand: boolean; stars: number | null; watch: number }; files: LiveFile[]; key?: string; provider?: string; video?: string | null; hub?: string | null; votes?: Record<string, number> };
export const REACTS: [string, string, string][] = [["clap", "👏", "تصفيق"], ["heart", "❤️", "قلب"], ["fire", "🔥", "نار"], ["laugh", "😂", "ضحك"], ["atom", "⚛️", "ذرة"], ["wow", "😮", "انبهار"]];

const R2 = import.meta.env.VITE_R2_PUBLIC_URL;
export const pic = (t?: string | null) => (t ? (/^(https?:|blob:|data:)/i.test(t) ? t : `${R2}/${t}`) : "");

export async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data as T;
}
/** طلب لسيرفر المنصة. الكود بيتترجم لكلام في say */
export class ApiError extends Error { constructor(public code: string) { super(code); } }
export async function api<T = any>(path: "live" | "youtube", body: object): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  const r = await fetch(`/api/${path}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify(body) }).catch(() => null);
  if (!r) throw new ApiError("offline");
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new ApiError(j?.error || "server");
  return j;
}
const SAY: Record<string, string> = {
  offline: "النت مقطوع. جرّب تاني", login: "سجّل دخول تاني وجرّب", not_configured: "الربط التلقائي لسه محتاج مفاتيح جوجل. الخطوات في «تجهيز البث»", not_connected: "اربط قناة يوتيوب الأول من «تجهيز البث»", reconnect: "ربط يوتيوب انتهى. اربط القناة تاني من «تجهيز البث»",
  live_off: "البث المباشر لسه مش متفعّل على القناة. فعّله من يوتيوب واستنى 24 ساعة", quota: "يوتيوب وقّف الطلبات لحد بكرة. حط رابط البث بإيدك دلوقتي", bad_time: "يوتيوب رفض الميعاد. اختار ميعاد بعد دلوقتي", no_signal: "OBS لسه مبيبعتش. دوس Start Streaming الأول", gone: "الفيديو ده مش موجود على يوتيوب", scope: "الصلاحيات ناقصة. اربط القناة تاني ووافق على كل حاجة", no_channel: "الحساب ده مفيش عليه قناة يوتيوب", youtube: "يوتيوب ماردش. جرّب تاني بعد شوية", forbidden: "مش متاح لحسابك", missing: "مش موجود، ممكن يكون اتمسح", live_now: "الحصة شغالة دلوقتي. انهيها الأول",
};
export const say = (e: unknown) => SAY[(e as ApiError)?.code] || "حصلت مشكلة. جرّب تاني";
/** بنصحّي السيرفر يبعت الإشعارات ويبص على يوتيوب. مش مهم لو فشلت، ساعة قاعدة البيانات هتعملها */
export const tick = () => { fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"do":"tick"}' }).catch(() => {}); };
/** الصفحة الجديدة بتتفتح مع الدوسة نفسها، لأن الآيفون بيمنعها لو استنينا الرابط الأول */
export async function openFile(id: string) { const tab = window.open("", "_blank"); try { const { url } = await api<{ url: string }>("live", { do: "file", id }); if (tab) { tab.opener = null; tab.location.replace(url); } else window.location.assign(url); } catch (e) { tab?.close(); throw e; } }

/* ───────── الوقت ───────── */
/** فرق ساعة الجهاز عن السيرفر، فالعد التنازلي مظبوط حتى لو ساعة الموبايل غلط */
let skew = 0;
export const sync = (now?: string) => { if (now) skew = +new Date(now) - Date.now(); };
export const now = () => Date.now() + skew;
export function useNow(ms = 1000) { const [t, set] = useState(now); useEffect(() => { set(now()); const i = setInterval(() => set(now()), ms); return () => clearInterval(i); }, [ms]); return t; }
const L = "ar-EG-u-nu-latn";
export const clock = (s: string) => new Date(s).toLocaleTimeString(L, { hour: "numeric", minute: "2-digit" });
export function dayOf(s: string) { const d = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), n = Math.round((d(new Date(s)) - d(new Date(now()))) / 864e5); return n === 0 ? "النهارده" : n === 1 ? "بكرة" : n === -1 ? "امبارح" : new Date(s).toLocaleDateString(L, { weekday: "long", day: "numeric", month: "long" }); }
export const hms = (secs: number) => { const s = Math.max(0, Math.floor(secs)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), p = (n: number) => String(n).padStart(2, "0"); return h ? `${h}:${p(m)}:${p(s % 60)}` : `${p(m)}:${p(s % 60)}`; };
const few = (n: number, a: string, b: string, c: string, d: string) => (n === 1 ? a : n === 2 ? b : n >= 3 && n <= 10 ? `${n} ${c}` : `${n} ${d}`);
export const mins = (n: number) => { const h = Math.floor(n / 60), m = Math.round(n % 60); return h ? `${few(h, "ساعة", "ساعتين", "ساعات", "ساعة")}${m === 30 ? " ونص" : m === 15 ? " وربع" : m ? ` و${m} دقيقة` : ""}` : few(m, "دقيقة", "دقيقتين", "دقايق", "دقيقة"); };
export const people = (n: number) => (n === 0 ? "لسه محدش" : few(n, "طالب واحد", "طالبين", "طلاب", "طالب"));

/* ───────── حصص الطالب: نسخة واحدة لكل الصفحات ───────── */
let items: Card[] | null = null, at = 0, who = "", busy = false, timer = 0;
const subs = new Set<() => void>(), tell = () => subs.forEach((f) => f());
async function load(sid: string) {
  if (busy) return; busy = true;
  try {
    const r = await rpc<{ now: string; items: Card[]; poke?: boolean }>("live_home");
    sync(r.now); at = Date.now(); const v = r.items || [];
    if (JSON.stringify(v) !== JSON.stringify(items)) { items = v; writeCache(`live:${sid}`, v); tell(); }
    if (r.poke) tick();
  } catch { at = Date.now(); if (!items) { items = []; tell(); } } finally { busy = false; }
}
/** قريب من الميعاد بنسأل كل نص دقيقة، وفي العادي كل 5 دقايق. والرقم مختلف شوية من طالب للتاني عشان ميسألوش في نفس اللحظة */
function plan(sid: string) {
  clearTimeout(timer); if (!subs.size) return;
  const near = items?.some((x) => x.status === "live" || (x.status === "scheduled" && +new Date(x.starts_at) - now() < 30 * 60000 && +new Date(x.starts_at) - now() > -4 * 36e5));
  timer = window.setTimeout(async () => { if (!document.hidden) await load(sid); plan(sid); }, (near ? 26000 : 300000) * (0.8 + Math.random() * 0.4));
}
export function useLives(sid?: number | string | null) {
  const key = sid ? String(sid) : "";
  if (key !== who) { who = key; items = key ? readCache<Card[]>(`live:${key}`) ?? null : null; at = 0; }
  useEffect(() => {
    if (!key) return;
    const go = () => { if (!document.hidden && Date.now() - at > 25000) load(key).then(() => plan(key)); };
    go(); plan(key); document.addEventListener("visibilitychange", go);
    return () => document.removeEventListener("visibilitychange", go);
  }, [key]);
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); if (!subs.size) clearTimeout(timer); }; }, () => items);
}
export const reloadLives = () => (who ? load(who) : Promise.resolve());
export function patchLive(id: string, v: Partial<Card>) { items = (items || []).map((x) => (x.id === id ? { ...x, ...v } : x)); if (who) writeCache(`live:${who}`, items); tell(); }
/** اللي يستاهل يظهر في الرئيسية: الشغالة دلوقتي، وبعدها أقرب واحدة خلال أسبوع */
export function pickLive(list: Card[] | null) {
  const on = list?.find((x) => x.status === "live"); if (on) return on;
  return list?.filter((x) => x.status === "scheduled" && +new Date(x.starts_at) > now() - 3 * 36e5 && +new Date(x.starts_at) < now() + 7 * 864e5).sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at))[0];
}

/* ───────── إشعارات الموبايل ───────── */
const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
export async function askPush(): Promise<"on" | "off" | "none"> {
  if (!KEY || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "none";
  if ((await Notification.requestPermission()) !== "granted") return "off";
  try {
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error("sw")), 6000))]);
    const raw = atob((KEY + "===".slice((KEY.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)) }));
    await api("live", { do: "push", sub: sub.toJSON() }); return "on";
  } catch { return "none"; }
}

/* ───────── الغرفة لحظة بلحظة ───────── */
type Feed = { status: Status | "missing"; rev?: number; next?: number; state?: State; nums?: Nums; comments?: Note[]; gone?: number[] };
export type Room = { state: State | null; nums: Nums; notes: Note[]; over: boolean; lost: boolean };
const EMPTY: Room = { state: null, nums: { on: 0, reacts: {} }, notes: [], over: false, lost: false };
/** key = null: لسه مادخلش. fast للمستر: بيسأل بسرعة مهما كان عدد الطلاب */
export function useRoom(key: string | null, hub?: string | null, fast = false) {
  const [room, set] = useState<Room>(EMPTY), rev = useRef(0), last = useRef(0), poke = useRef<() => void>(() => {});
  useEffect(() => {
    if (!key) return;
    let alive = true, t = 0, ping = 0, ws: WebSocket | null = null, tries = 0, miss = 0, over = false;
    set(EMPTY); rev.current = 0; last.current = 0;
    const take = (f: Feed) => {
      if (!alive) return;
      if (f.status !== "live") { over = true; set((r) => ({ ...r, over: true })); return; }
      miss = 0; if (f.rev) rev.current = f.rev; if (f.comments?.length) last.current = Math.max(last.current, f.comments[f.comments.length - 1].id);
      set((r) => {
        let notes = r.notes;
        if (f.gone?.length) { const g = new Set(f.gone); if (notes.some((n) => g.has(n.id))) notes = notes.filter((n) => !g.has(n.id)); }
        if (f.comments?.length) { const have = new Set(notes.map((n) => n.id)), add = f.comments.filter((n) => !have.has(n.id)); if (add.length) notes = [...notes, ...add].slice(-250); }
        return { state: f.state || r.state, nums: f.nums || r.nums, notes, over: false, lost: false };
      });
    };
    const poll = async () => {
      clearTimeout(t); if (!alive || over) return;
      let wait = 3000;
      try { const f = await rpc<Feed>("live_feed", { p_key: key, p_rev: rev.current, p_after: last.current }); wait = f.next || 3000; take(f); }
      catch { if (++miss >= 4) set((r) => ({ ...r, lost: true })); wait = Math.min(15000, 2000 * miss); }
      if (alive && !over && !ws) t = window.setTimeout(poll, document.hidden ? 30000 : fast ? 2000 : wait * (0.85 + Math.random() * 0.3));
    };
    /** الموزّع: اتصال واحد مفتوح. لو وقع بنرجع نسأل القاعدة لحد ما يقوم */
    const wire = () => {
      if (!alive || over || !hub) return;
      let w: WebSocket; try { w = new WebSocket(`${hub.replace(/^http/, "ws").replace(/\/+$/, "")}/room/${key}`); } catch { return; }
      const slow = window.setTimeout(() => w.close(), 8000);
      w.onmessage = (e) => { if (e.data === ".") return; clearTimeout(slow); if (!ws) { ws = w; tries = 0; clearTimeout(t); ping = window.setInterval(() => { try { w.send("."); } catch { /* هيتقفل لوحده */ } }, 30000); } try { take(JSON.parse(e.data)); } catch { /* رسالة مش مفهومة */ } };
      w.onclose = () => { clearTimeout(slow); clearInterval(ping); const was = ws === w; if (was) ws = null; if (!alive || over) return; if (was) poll(); window.setTimeout(wire, Math.min(60000, 3000 * 2 ** tries++)); };
    };
    poke.current = () => { if (ws) { try { ws.send("p"); } catch { /* هيتقفل لوحده */ } } else { clearTimeout(t); t = window.setTimeout(poll, 250); } };
    poll(); wire();
    const back = () => { if (!document.hidden && !ws) poll(); };
    document.addEventListener("visibilitychange", back); window.addEventListener("online", back);
    return () => { alive = false; clearTimeout(t); clearInterval(ping); ws?.close(); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); };
  }, [key, hub, fast]);
  return { ...room, poke: useCallback(() => poke.current(), []) };
}
