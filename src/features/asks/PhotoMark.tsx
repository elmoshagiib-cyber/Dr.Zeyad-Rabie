/** التعليم على الصورة: قلم وهايلايت وسهم ودايرة، بلون ومقاس، وتراجع ولف. نفس الشاشة للطالب والمستر */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as PE } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { PiArrowClockwiseBold, PiArrowUpLeftBold, PiArrowUUpLeftBold, PiCheckBold, PiCircleBold, PiHighlighterFill, PiPencilSimpleFill, PiXBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { drawStroke, shape } from "@/features/notebook/ink";
import type { Stroke } from "@/features/notebook/store";
import { jpeg, picture } from "./media";

type Mode = "pen" | "mark" | "~arrow" | "~oval";
const TOOLS: [Mode, string, typeof PiCheckBold][] = [["pen", "قلم", PiPencilSimpleFill], ["mark", "هايلايت", PiHighlighterFill], ["~oval", "دايرة", PiCircleBold], ["~arrow", "سهم", PiArrowUpLeftBold]];
const COLORS: [string, string][] = [["#E5342B", "أحمر"], ["#6323E6", "بنفسجي"], ["#EACD2C", "أصفر"], ["#17112B", "أسود"]];

export function PhotoMark({ src, title = "علّم على الصورة", onDone, onClose }: { src: Blob; title?: string; onDone: (b: Blob) => void; onClose: () => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null), [turn, setTurn] = useState(0), [ink, setInk] = useState<Stroke[]>([]), [mode, setMode] = useState<Mode>("pen"), [color, setColor] = useState(COLORS[0][0]), [busy, setBusy] = useState(false), [room, setRoom] = useState<[number, number]>([0, 0]);
  const area = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), live = useRef<Stroke | null>(null), from = useRef<[number, number]>([0, 0]), finger = useRef<number | null>(null);
  useEffect(() => { let on = true, u = ""; picture(src).then((i) => { u = i.src; if (on) setImg(i); else URL.revokeObjectURL(u); }).catch(() => { toast.error("الصورة مافتحتش"); onClose(); }); return () => { on = false; if (u) URL.revokeObjectURL(u); }; }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { const e = area.current; if (!e) return; const f = () => setRoom([e.clientWidth, e.clientHeight]); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); setInk((l) => l.slice(0, -1)); } }; window.addEventListener("keydown", k); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { window.removeEventListener("keydown", k); document.body.style.overflow = o; }; }, [onClose]);

  const side = turn % 2 === 1, iw = img ? (side ? img.naturalHeight : img.naturalWidth) : 1, ih = img ? (side ? img.naturalWidth : img.naturalHeight) : 1;
  const fit = Math.min(room[0] / iw, room[1] / ih) || 0, w = iw * fit, h = ih * fit, k = w / 1000;
  /** الرسم على ورقة عرضها 1000، فنفس الخطوط بتطلع مظبوطة على الشاشة وفي الصورة النهائية */
  const paint = useCallback((c: CanvasRenderingContext2D, W: number, H: number, list: Stroke[]) => {
    if (!img) return;
    c.save(); c.translate(W / 2, H / 2); c.rotate((turn * Math.PI) / 2); if (side) c.drawImage(img, -H / 2, -W / 2, H, W); else c.drawImage(img, -W / 2, -H / 2, W, H); c.restore();
    list.forEach((s) => drawStroke(c, s, W / 1000));
  }, [img, turn, side]);
  const show = useCallback(() => { const e = cv.current, c = e?.getContext("2d"); if (!e || !c || !w) return; const d = Math.min(2, devicePixelRatio || 1); c.setTransform(1, 0, 0, 1, 0, 0); c.scale(d, d); paint(c, w, h, live.current ? [...ink, live.current] : ink); }, [ink, paint, w, h]);
  useLayoutEffect(() => { const e = cv.current; if (!e || !w) return; const d = Math.min(2, devicePixelRatio || 1); e.width = Math.round(w * d); e.height = Math.round(h * d); show(); }, [w, h, show]);

  const at = (e: PE): [number, number] => { const r = cv.current!.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / k), Math.round((e.clientY - r.top) / k)]; };
  const down = (e: PE) => { if (finger.current !== null || !k) return; e.preventDefault(); finger.current = e.pointerId; cv.current!.setPointerCapture(e.pointerId); const p = at(e); from.current = p; live.current = { k: mode === "mark" ? "mark" : "pen", c: color, w: mode === "mark" ? 34 : mode === "pen" ? 8 : 9, p: [...p] }; show(); };
  const move = (e: PE) => { const s = live.current; if (e.pointerId !== finger.current || !s) return; const p = at(e); if (mode === "pen" || mode === "mark") { const n = s.p.length; if (Math.hypot(p[0] - s.p[n - 2], p[1] - s.p[n - 1]) < 4) return; s.p.push(...p); } else s.p = shape(mode, ...from.current, ...p); show(); };
  const up = (e: PE) => { if (e.pointerId !== finger.current) return; finger.current = null; const s = live.current; live.current = null; if (s && (s.p.length > 2 || mode === "pen" || mode === "mark")) setInk((l) => [...l, s]); else show(); };
  /** اللف بيلف الرسم مع الصورة */
  const spin = () => { const H = (1000 * ih) / iw, z = 1000 / H; setInk((l) => l.map((s) => ({ ...s, w: s.w * z, p: s.p.map((_, i) => Math.round((i % 2 ? s.p[i - 1] : H - s.p[i + 1]) * z)) }))); setTurn((t) => (t + 1) % 4); };
  const save = async () => { if (!img || busy) return; setBusy(true); try { const z = Math.min(1, 1600 / Math.max(iw, ih)), c = document.createElement("canvas"); c.width = Math.round(iw * z); c.height = Math.round(ih * z); paint(c.getContext("2d")!, c.width, c.height, ink); onDone(await jpeg(c)); } catch { toast.error("الصورة ماتحفظتش"); setBusy(false); } };
  const b = "flex h-12 shrink-0 cursor-pointer items-center justify-center rounded-full";
  return createPortal(
    <motion.div dir="rtl" role="dialog" aria-modal="true" aria-label={title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }} className="pm fixed inset-0 z-[300] flex flex-col bg-[#0B0B0D] text-white" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="flex items-center gap-2 px-3 py-3 md:px-6"><button type="button" onClick={onClose} aria-label="اقفل" className={`${b} w-12 bg-[#26262B]`}><PiXBold size={20} /></button><b className="min-w-0 flex-1 truncate px-1 text-[21px] font-black"><span className="max-md:hidden">{title}</span></b>
        <button type="button" onClick={() => setInk((l) => l.slice(0, -1))} disabled={!ink.length} aria-label="تراجع" className={`${b} w-12 bg-[#26262B] disabled:opacity-35`}><PiArrowUUpLeftBold size={21} /></button><button type="button" onClick={spin} aria-label="لف الصورة" className={`${b} w-12 bg-[#26262B]`}><PiArrowClockwiseBold size={21} /></button>
        <button type="button" onClick={save} disabled={!img || busy} className={`${b} gap-2 bg-[#EACD2C] px-6 text-[17px] font-black text-[#17112B] disabled:opacity-60`}><PiCheckBold size={18} /> تمام</button></div>
      <div ref={area} className="relative mx-3 min-h-0 flex-1 md:mx-6">{img ? <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="absolute inset-0 m-auto rounded-[14px]" style={{ width: w, height: h, touchAction: "none", cursor: "crosshair" }} /> : <span className="absolute inset-0 m-auto h-24 w-24 animate-pulse rounded-[28px] bg-[#26262B]" />}</div>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 px-3 py-3.5 md:py-5">
        <div role="radiogroup" aria-label="الأداة" className="flex gap-1 rounded-full bg-[#1C1C20] p-1">{TOOLS.map(([m, t, I]) => <button key={m} type="button" role="radio" aria-checked={mode === m} aria-label={t} title={t} onClick={() => { setMode(m); if (m === "mark" && color === "#17112B") setColor("#EACD2C"); }} className={`${b} gap-2 px-4 text-[15.5px] font-black ${mode === m ? "bg-white text-[#17112B]" : ""}`}><I size={21} /><span className={mode === m ? "" : "max-md:hidden"}>{t}</span></button>)}</div>
        <div role="radiogroup" aria-label="اللون" className="flex gap-3">{COLORS.map(([c, t]) => <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={t} title={t} onClick={() => setColor(c)} className="h-11 w-11 cursor-pointer rounded-full border-[3px] border-[#0B0B0D]" style={{ background: c, boxShadow: `0 0 0 ${color === c ? "3px #FFFFFF" : "1.5px #55555E"}` }} />)}</div>
      </div>
      <style>{`.pm button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 3px; } .pm button { -webkit-tap-highlight-color: transparent; }`}</style>
    </motion.div>, document.body);
}
