/** عرض صور وفيديو السؤال: صور مصغّرة بتفتح كبيرة، والفيديو بيتحمّل لما يدوس عليه بس */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { PiCaretLeftBold, PiCaretRightBold, PiImageBrokenBold, PiPencilSimpleFill, PiPlayFill, PiXBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { mediaUrl } from "./media";

function useUrl(path: string, on: boolean) { const [u, set] = useState<string | null | undefined>(); useEffect(() => { if (!on) return; let live = true; set(undefined); mediaUrl(path).then((x) => live && set(x), () => live && set(null)); return () => { live = false; }; }, [path, on]); return u; }
function Thumb({ path, one, onOpen }: { path: string; one: boolean; onOpen: () => void }) {
  const box = useRef<HTMLButtonElement>(null), [near, setNear] = useState(false), u = useUrl(path, near);
  useEffect(() => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); o.disconnect(); } }, { rootMargin: "300px" }); o.observe(box.current!); return () => o.disconnect(); }, []);
  return <button ref={box} type="button" onClick={onOpen} disabled={!u} aria-label="كبّر الصورة" className={`sh-b relative block cursor-zoom-in overflow-hidden rounded-[18px] ${one ? "min-h-[150px] w-full" : "aspect-square min-w-0 flex-1"} ${u === undefined ? "animate-pulse" : ""}`}>{u ? <img src={u} alt="صورة السؤال" className={one ? "mx-auto block max-h-[340px] w-auto max-w-full object-contain" : "h-full w-full object-cover"} /> : u === null && <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-[14.5px] font-bold"><PiImageBrokenBold size={30} /> الصورة مش موجودة</span>}</button>;
}
function Big({ paths, at, onClose, onMark }: { paths: string[]; at: number; onClose: () => void; onMark?: (path: string) => void }) {
  const [i, setI] = useState(at), [zoom, setZoom] = useState(false), u = useUrl(paths[i], true), many = paths.length > 1, go = (d: number) => { setZoom(false); setI((x) => (x + d + paths.length) % paths.length); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (many && e.key === "ArrowLeft") go(1); if (many && e.key === "ArrowRight") go(-1); }; window.addEventListener("keydown", k); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { window.removeEventListener("keydown", k); document.body.style.overflow = o; }; });
  const b = "flex h-12 cursor-pointer items-center justify-center rounded-full bg-[#26262B] text-white";
  return createPortal(<motion.div dir="rtl" role="dialog" aria-modal="true" aria-label="الصورة" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }} className="fixed inset-0 z-[290] flex flex-col bg-[#0B0B0D]" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
    <div className="flex items-center gap-2.5 p-3 md:px-6"><button type="button" onClick={onClose} aria-label="اقفل" className={`${b} w-12`}><PiXBold size={20} /></button>{many && <bdi className="text-[16px] font-black text-white">{i + 1} / {paths.length}</bdi>}{onMark && u && <button type="button" onClick={() => onMark(paths[i])} className="mr-auto flex h-12 cursor-pointer items-center gap-2.5 rounded-full bg-[#EACD2C] px-6 text-[16.5px] font-black text-[#17112B]"><PiPencilSimpleFill size={20} /> علّم وارجعها للطالب</button>}</div>
    <div className={`min-h-0 flex-1 ${zoom ? "overflow-auto" : "flex items-center justify-center overflow-hidden"} px-3 pb-3`} style={{ touchAction: "pan-x pan-y pinch-zoom" }}>{u && <img src={u} alt="" onClick={() => setZoom(!zoom)} className={zoom ? "w-[230%] max-w-none cursor-zoom-out md:w-[150%]" : "max-h-full max-w-full cursor-zoom-in rounded-[14px] object-contain"} />}</div>
    {many && <div className="flex justify-center gap-3 pb-4"><button type="button" onClick={() => go(-1)} aria-label="اللي قبلها" className={`${b} w-14`}><PiCaretRightBold size={20} /></button><button type="button" onClick={() => go(1)} aria-label="اللي بعدها" className={`${b} w-14`}><PiCaretLeftBold size={20} /></button></div>}
  </motion.div>, document.body);
}
export function Shots({ paths, onMark, className = "" }: { paths?: string[] | null; onMark?: (path: string) => void; className?: string }) {
  const [at, setAt] = useState<number | null>(null); if (!paths?.length) return null;
  return <div className={`flex w-full gap-2 ${className}`}>{paths.map((p, i) => <Thumb key={p} path={p} one={paths.length === 1} onOpen={() => setAt(i)} />)}{at !== null && <Big paths={paths} at={at} onClose={() => setAt(null)} onMark={onMark && ((p) => { setAt(null); onMark(p); })} />}<style>{`.sh-b { background: #E4E4E8; color: #5F5F67; } html.dark .sh-b { background: #303037; color: #C4C4CC; } .sh-b:disabled { cursor: default; }`}</style></div>;
}
export function ClipPlay({ path, sec }: { path: string; sec?: number | null }) {
  const [u, setU] = useState(""), [busy, setBusy] = useState(false);
  const open = async () => { setBusy(true); try { setU(await mediaUrl(path)); } catch { toast.error("الفيديو مش موجود"); } setBusy(false); };
  return u ? <video src={u} controls autoPlay playsInline className="max-h-[380px] w-full rounded-[18px] bg-black" /> : <button type="button" onClick={open} disabled={busy} className="flex h-[132px] w-full cursor-pointer items-center justify-center gap-3.5 rounded-[18px] bg-[#17112B] dark:bg-[#0B0B0D] text-[17px] font-black text-white"><span className={`flex h-14 w-14 items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B] ${busy ? "animate-pulse" : ""}`}><PiPlayFill size={25} className="-mr-0.5" /></span>{busy ? "بيفتح" : `فيديو${sec ? ` ${sec} ثانية` : ""}`}</button>;
}
