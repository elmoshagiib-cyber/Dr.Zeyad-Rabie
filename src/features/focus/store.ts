/** جلسة التركيز: الوقت والعناصر اللي الطالب جمعها. كله محفوظ على الجهاز نفسه */
import { useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { ELEMENTS, type Elem } from "@/features/student/lab/elements";

/** paused: الباقي بالملي ثانية وقت ما وقف. outs: كام مرة ساب المنصة */
export type Run = { end: number; min: number; what?: string; paused?: number; outs: number };
export type Win = { min: number; got: Elem[]; outs: number };
export type State = { run: Run | null; today: number; total: number; got: number; win: Win | null; snd: Sound };
export const LIST = [...ELEMENTS].sort((a, b) => a.number - b.number);
/** كل 25 دقيقة تقريبًا عنصر */
export const prize = (min: number) => (min >= 60 ? 3 : min >= 45 ? 2 : 1);
const day = () => new Date().toDateString();
const get = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || "null") as T; } catch { return null; } };
const put = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* مش مهم */ } };

const boot = (): State => {
  const r = get<Run>("focus-run"), d = get<{ d: string; min: number }>("focus-day"), b = get<{ got: number; total: number }>("focus-box");
  return { run: r && (r.paused || r.end > Date.now() - 36e5) ? { ...r, outs: r.outs || 0 } : null, today: d?.d === day() ? Number(d.min) || 0 : 0, total: b?.total || 0, got: Math.min(LIST.length, b?.got || 0), win: null, snd: "off" };
};
let s: State = boot(); const subs = new Set<() => void>();
const set = (x: Partial<State>) => { s = { ...s, ...x }; if ("run" in x) put("focus-run", x.run); subs.forEach((f) => f()); sync(); };
export const useFocus = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => s);
export const leftOf = (r: Run) => (r.paused ?? Math.max(0, r.end - Date.now()));
export const begin = (min: number, what?: string) => set({ run: { end: Date.now() + min * 6e4, min, what: what?.trim() || undefined, outs: 0 }, win: null });
export const hold = () => { const r = s.run; if (r) set({ run: r.paused ? { ...r, end: Date.now() + r.paused, paused: undefined } : { ...r, paused: leftOf(r) } }); };
export const name = (w: string) => { if (s.run) set({ run: { ...s.run, what: w.trim() || undefined } }); };
export const stop = () => set({ run: null });
export const out = () => { if (s.run && !s.run.paused) set({ run: { ...s.run, outs: s.run.outs + 1 } }); };
export const closeWin = () => set({ win: null });
/** الوقت خلص: بيتحسب مرة واحدة ويكسب عناصره */
export function finish() {
  const r = s.run; if (!r || r.paused || r.end > Date.now()) return false;
  const n = Math.min(prize(r.min), LIST.length - s.got), got = LIST.slice(s.got, s.got + n), d = get<{ d: string; min: number }>("focus-day"), t = (d?.d === day() ? d.min : 0) + r.min, total = s.total + r.min;
  put("focus-day", { d: day(), min: t }); put("focus-box", { got: s.got + n, total });
  set({ run: null, today: t, total, got: s.got + n, win: { min: r.min, got, outs: r.outs } }); return true;
}

/* ───────── الصوت: تسجيلات حقيقية بتلف من غير ما اللفّة تتسمع (public/sounds) ─────────
 * شغال طول ما الجلسة شغالة، حتى لو الشاشة اتصغّرت أو الطالب راح صفحة تانية. */
export type Sound = "off" | "rain" | "river" | "fire" | "night";
/** نص ثانية زيادة قبل المقطع وبعده، عشان نقطة اللف تبقى ناعمة */
const EDGE = 0.5, LEN: Record<string, number> = { rain: 50, river: 50, fire: 21, night: 44 }, cache = new Map<Sound, Promise<AudioBuffer>>();
let ctx: AudioContext | null = null, end: AudioNode | null = null, now: { g: GainNode; s: AudioBufferSourceNode } | null = null, turn = 0, on: Sound = "off", stopAt: ReturnType<typeof setTimeout> | undefined;
const level = (v: number) => v * v * 4;
function audio() {
  if (!ctx) {
    // الآيفون: يشتغل حتى لو زرار الصامت مقفول
    try { const n = navigator as unknown as { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = "playback"; } catch { /* مش مدعوم */ }
    ctx = new AudioContext();
    // بيمسك العالي فجأة (طرقعة الدفاية) عشان الصوت يفضل هادي
    const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 12; c.attack.value = 0.004; c.release.value = 0.25; c.connect(ctx.destination); end = c;
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  return ctx;
}
const grab = (k: Sound, mode?: RequestCache) => fetch(`/sounds/${k}.snd`, mode ? { cache: mode } : undefined).then((r) => { if (!r.ok) throw new Error("sound"); return r.arrayBuffer(); }).then((b) => audio().decodeAudioData(b));
const fetchSound = (k: Sound) => { let p = cache.get(k); if (!p) { p = grab(k).catch(() => grab(k, "reload")); p.catch(() => cache.delete(k)); cache.set(k, p); } return p; };
export const getVol = () => { const v = get<number>("focus-vol"); return typeof v === "number" ? v : 0.7; };
export const setVol = (v: number) => { put("focus-vol", v); if (now && ctx) now.g.gain.setTargetAtTime(level(v), ctx.currentTime, 0.08); };
export const setSound = (snd: Sound) => { if (snd !== "off") audio(); set({ snd }); };
function sync() {
  const r = s.run, live = !!r && !r.paused && r.end > Date.now(), want = live ? s.snd : "off";
  clearTimeout(stopAt); if (live && want !== "off") stopAt = setTimeout(sync, r.end - Date.now() + 50);
  if (want === on) return; on = want;
  play(want).then((ok) => { if (!ok) { toast.error("الصوت ماحمّلش، اتأكد من النت"); set({ snd: "off" }); } });
}
/** بيدخل ويخرج بالراحة. false = الصوت ماحمّلش */
async function play(k: Sound): Promise<boolean> {
  const me = ++turn;
  if (now && ctx) { const o = now; now = null; o.g.gain.cancelScheduledValues(ctx.currentTime); o.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => { try { o.s.stop(); } catch { /* وقف */ } o.g.disconnect(); }, 2600); }
  if (k === "off") return true;
  try {
    const c = audio(), b = await fetchSound(k); if (me !== turn) return true;
    const g = c.createGain(), n = c.createBufferSource(); n.buffer = b; n.loop = true; n.loopStart = EDGE; n.loopEnd = Math.min(b.duration, EDGE + LEN[k]); g.gain.value = 0; g.gain.setTargetAtTime(level(getVol()), c.currentTime, 0.45); n.connect(g).connect(end!); n.start(0, EDGE); now = { g, s: n }; return true;
  } catch { return me !== turn; }
}
export function chime() { try { const c = audio(); [523, 659, 784, 1047].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.16; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1); }); } catch { /* مش مهم */ } }
