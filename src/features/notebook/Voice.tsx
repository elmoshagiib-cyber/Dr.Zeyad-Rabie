/** تسجيل صوت قصير وتشغيله. الجودة واطية على قد الكلام عشان الملف يبقى صغير */
import { useCallback, useEffect, useRef, useState } from "react";
import { PiMicrophoneFill, PiPauseFill, PiPlayFill, PiStopFill, PiTrashBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { supabase } from "@/lib/supabase";
import { MAX_SEC, VOICE, type Voice } from "./questions";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const canRecord = () => typeof window !== "undefined" && "MediaRecorder" in window && !!navigator.mediaDevices?.getUserMedia;
const BARS = 26;

/** بوكس التسجيل: زرار، موجة حقيقية من الصوت، وسمّعه قبل ما تبعت */
export function Recorder({ value, onChange, label = "سجّل بصوتك", tone = "dark" }: { value: Voice | null; onChange: (v: Voice | null) => void; label?: string; tone?: "dark" | "soft" }) {
  const [on, setOn] = useState(false), [sec, setSec] = useState(0), [bars, setBars] = useState<number[]>([]);
  const stop = useRef<(() => void) | null>(null), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop.current?.(); }; }, []);
  const start = async () => {
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }); }
    catch { toast.error("اسمح للموقع يستخدم المايك وجرّب تاني"); return; }
    if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return; }
    const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24000 });
    const parts: Blob[] = [], from = performance.now();
    const ctx = new AudioContext(), an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize);
    const tick = window.setInterval(() => {
      const s = (performance.now() - from) / 1000; setSec(s);
      an.getByteTimeDomainData(buf); let m = 0; for (const x of buf) m = Math.max(m, Math.abs(x - 128)); setBars((b) => [...b.slice(1 - BARS), Math.min(1, m / 70)]);
      if (s >= MAX_SEC) stop.current?.();
    }, 90);
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = () => { const s = (performance.now() - from) / 1000; if (alive.current) { setOn(false); if (s > 0.7) onChange({ blob: new Blob(parts, { type: rec.mimeType || "audio/webm" }), sec: Math.min(MAX_SEC, s) }); } };
    stop.current = () => { stop.current = null; clearInterval(tick); if (rec.state !== "inactive") rec.stop(); stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); };
    setBars([]); setSec(0); setOn(true); rec.start();
  };
  if (!canRecord()) return null;
  if (value) return <div className={`vo vo-${tone} flex items-center gap-2`}><VoicePlay blob={value.blob} sec={value.sec} tone={tone} /><button type="button" aria-label="امسح التسجيل" onClick={() => onChange(null)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiTrashBold size={20} /></button><VoiceStyle /></div>;
  return (
    <div className={`vo vo-${tone}`}>
      {on ? (
        <div className="vo-box flex h-[54px] items-center gap-3 rounded-full pl-2 pr-4">
          <i className="vo-rec block h-3 w-3 shrink-0 rounded-full bg-[#E5484D]" /><b className="w-[38px] shrink-0 text-[15px] font-black tabular-nums"><bdi>{mmss(sec)}</bdi></b>
          <span aria-hidden className="flex h-8 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden">{bars.map((b, i) => <i key={i} className="vo-bar block w-[3.5px] shrink-0 rounded-full" style={{ height: `${14 + b * 86}%` }} />)}</span>
          <button type="button" aria-label="وقّف التسجيل" onClick={() => stop.current?.()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5484D] text-white"><PiStopFill size={17} /></button>
        </div>
      ) : <button type="button" onClick={start} className="vo-box flex h-[46px] items-center gap-2 rounded-full px-4 text-[14.5px] font-black"><PiMicrophoneFill size={20} /> {label}</button>}
      <VoiceStyle />
    </div>
  );
}

let playing: HTMLAudioElement | null = null;
/** الملف بيتحمّل لما يدوس تشغيل بس، عشان مانسحبش من باقة قاعدة البيانات على الفاضي */
export function VoicePlay({ path, blob, sec, tone = "soft" }: { path?: string | null; blob?: Blob; sec: number | null; tone?: "dark" | "soft" }) {
  const [on, setOn] = useState(false), [p, setP] = useState(0), [busy, setBusy] = useState(false);
  const a = useRef<HTMLAudioElement | null>(null), len = Math.max(1, sec || 1);
  useEffect(() => () => { a.current?.pause(); if (a.current?.src.startsWith("blob:")) URL.revokeObjectURL(a.current.src); a.current = null; }, [path, blob]);
  const toggle = useCallback(async () => {
    if (a.current) { if (a.current.paused) { playing?.pause(); playing = a.current; a.current.play().catch(() => {}); } else a.current.pause(); return; }
    setBusy(true);
    try {
      const file = blob || (path ? (await supabase.storage.from(VOICE).download(path)).data : null);
      if (!file) { toast.error("التسجيل مش موجود"); return; }
      const el = new Audio(URL.createObjectURL(file)); a.current = el;
      el.onplay = () => setOn(true); el.onpause = () => setOn(false); el.onended = () => { setOn(false); setP(0); }; el.ontimeupdate = () => setP(Math.min(1, el.currentTime / len));
      playing?.pause(); playing = el; await el.play();
    } catch { toast.error("التسجيل ماشتغلش"); } finally { setBusy(false); }
  }, [blob, path, len]);
  return (
    <span className={`vo vo-${tone} inline-flex min-w-0 flex-1`}><span className="vo-box flex h-[46px] w-full max-w-[320px] items-center gap-3 rounded-full pl-4 pr-1.5">
      <button type="button" onClick={toggle} disabled={busy} aria-label={on ? "وقّف" : "اسمع"} className="vo-go flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full disabled:opacity-50">{on ? <PiPauseFill size={17} /> : <PiPlayFill size={16} />}</button>
      <span className="vo-line relative block h-[5px] min-w-0 flex-1 rounded-full"><i className="vo-fill absolute inset-y-0 right-0 block rounded-full" style={{ width: `${p * 100}%` }} /></span>
      <b className="shrink-0 text-[13.5px] font-extrabold tabular-nums"><bdi>{mmss(sec || 0)}</bdi></b>
    </span><VoiceStyle /></span>
  );
}
const VoiceStyle = () => <style>{`
  .vo-dark .vo-box { background: #332B4D; color: #FFFFFF; } .vo-dark .vo-bar, .vo-dark .vo-fill { background: #EACD2C; } .vo-dark .vo-line { background: #544A75; } .vo-dark .vo-go { background: #EACD2C; color: #17112B; }
  .vo-soft .vo-box { background: #E9E9EC; color: #17112B; } .vo-soft .vo-bar, .vo-soft .vo-fill { background: #6323E6; } .vo-soft .vo-line { background: #CFCFD6; } .vo-soft .vo-go { background: #6323E6; color: #FFFFFF; }
  html.dark .vo-soft .vo-box { background: #2A2A30; color: #F5F5F7; } html.dark .vo-soft :is(.vo-bar, .vo-fill, .vo-go) { background: #EACD2C; } html.dark .vo-soft .vo-go { color: #17112B; } html.dark .vo-soft .vo-line { background: #4A4A53; }
  @media (prefers-reduced-motion: no-preference) { .vo-rec { animation: vo-rec 1.1s ease-in-out infinite; } } @keyframes vo-rec { 50% { opacity: .25; } }
`}</style>;
