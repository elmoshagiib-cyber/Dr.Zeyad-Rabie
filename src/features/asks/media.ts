/** صور وفيديوهات الأسئلة: بتتصغّر على جهاز الطالب قبل ما تترفع، عشان تبعت بسرعة والمساحة المجانية تكفي */
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

export const MEDIA = "question-media", MAX_PHOTOS = 3, MAX_CLIP = 30;
const EDGE = 1600, SMALL = 6 * 1048576, LIMIT = 8 * 1048576;
export type Clip = { blob: Blob; sec: number };

/* الأعمدة والمكان متفعّلين في قاعدة البيانات؟ لحد ما يتأكد، الزراير بتستخبى والكتابة والصوت شغالين */
let ready = false, asked = false; const subs = new Set<() => void>();
export function checkMedia() {
  if (asked) return; asked = true;
  supabase.from("lesson_questions").select("photos").limit(1).then(({ error }) => { if (error) { asked = false; return; } ready = true; subs.forEach((f) => f()); }, () => { asked = false; });
}
export const useMedia = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ready);

const jpeg = (c: HTMLCanvasElement) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("photo"))), "image/jpeg", 0.84));
export function picture(src: Blob): Promise<HTMLImageElement> {
  return new Promise((ok, no) => { const u = URL.createObjectURL(src), i = new Image(); i.onload = () => ok(i); i.onerror = () => { URL.revokeObjectURL(u); no(new Error("photo")); }; i.src = u; });
}
/** أكبر ضلع 1600، وده بيخلي كلام المذكرة مقروء والصورة حوالي ربع ميجا */
export async function shrink(f: Blob): Promise<Blob> {
  const i = await picture(f), k = Math.min(1, EDGE / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
  const x = c.getContext("2d")!; x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(i.src);
  return jpeg(c);
}
export { jpeg };

const base = (t: string) => (t || "").split(";")[0].toLowerCase();
/** الفيديو: لو صغير بيتبعت زي ما هو، ولو كبير بيتسجّل من جديد بحجم أصغر وأول 30 ثانية بس */
export async function shrinkClip(f: Blob, onStep: (p: number) => void, stop: { off: boolean }): Promise<Clip> {
  const u = URL.createObjectURL(f), v = document.createElement("video"); v.playsInline = true; v.preload = "auto"; v.src = u;
  let ctx: AudioContext | null = null, raf = 0;
  try {
    await new Promise<void>((ok, no) => { v.onloadedmetadata = () => ok(); v.onerror = () => no(new Error("clip")); setTimeout(() => no(new Error("clip")), 15000); });
    const len = Number.isFinite(v.duration) ? v.duration : MAX_CLIP, sec = Math.max(1, Math.min(MAX_CLIP, Math.round(len))), okType = ["video/mp4", "video/webm", "video/quicktime"].includes(base(f.type));
    if (okType && f.size <= SMALL && len <= MAX_CLIP + 1) return { blob: f, sec };
    const mime = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"].find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
    const c = document.createElement("canvas"); if (!mime || !c.captureStream) throw new Error("big");
    const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight, 1)); c.width = Math.max(2, Math.round((v.videoWidth * k) / 2) * 2); c.height = Math.max(2, Math.round((v.videoHeight * k) / 2) * 2);
    const x = c.getContext("2d")!, out = c.captureStream(24);
    try { ctx = new AudioContext(); const d = ctx.createMediaStreamDestination(); ctx.createMediaElementSource(v).connect(d); d.stream.getAudioTracks().forEach((t) => out.addTrack(t)); await ctx.resume(); } catch { v.muted = true; }
    const rec = new MediaRecorder(out, { mimeType: mime, videoBitsPerSecond: 1_100_000, audioBitsPerSecond: 48_000 }), bits: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
    const done = new Promise<void>((ok) => { rec.onstop = () => ok(); });
    await v.play(); rec.start(1000);
    await new Promise<void>((ok) => {
      const t0 = performance.now();
      const step = () => { if (stop.off || v.ended || v.currentTime >= MAX_CLIP || performance.now() - t0 > (MAX_CLIP + 20) * 1000) return ok(); x.drawImage(v, 0, 0, c.width, c.height); onStep(Math.min(1, v.currentTime / sec)); raf = requestAnimationFrame(step); };
      step();
    });
    v.pause(); if (rec.state !== "inactive") rec.stop(); await done; out.getTracks().forEach((t) => t.stop());
    if (stop.off) throw new Error("off");
    const blob = new Blob(bits, { type: base(rec.mimeType || mime) }); if (!blob.size || blob.size > LIMIT) throw new Error("big");
    return { blob, sec };
  } finally { cancelAnimationFrame(raf); ctx?.close().catch(() => {}); URL.revokeObjectURL(u); v.removeAttribute("src"); }
}

export async function uploadMedia(b: Blob, owner: string, prefix = "q"): Promise<string> {
  const t = base(b.type) || "image/jpeg", ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" } as Record<string, string>)[t]; if (!ext) throw new Error("media");
  const path = `${owner}/${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA).upload(path, b.slice(0, b.size, t), { contentType: t, cacheControl: "31536000" });
  if (error) throw new Error("media");
  return path;
}
/** الملف بيتحمّل مرة واحدة ويفضل معانا لحد ما الصفحة تتقفل */
const got = new Map<string, Promise<string>>();
export function mediaUrl(path: string): Promise<string> {
  let p = got.get(path);
  if (!p) { p = supabase.storage.from(MEDIA).download(path).then(({ data, error }) => { if (error || !data) throw new Error("media"); return URL.createObjectURL(data); }); p.catch(() => got.delete(path)); got.set(path, p); }
  return p;
}
