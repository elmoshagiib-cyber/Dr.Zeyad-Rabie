/** صفحة النوتة: كتابة ورسم على نفس الورقة. القلم الإلكتروني بيتعرف عليه لوحده وبيرسم حتى وانت بتكتب */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as PE, type TouchEvent as TE } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PiArrowUUpLeftBold, PiCaretLeftBold, PiCaretRightBold, PiEraserFill, PiExportBold, PiFlaskFill, PiGridFourBold, PiHighlighterFill, PiPencilFill, PiPlusBold, PiTextTBold, PiTrashBold } from "react-icons/pi";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { edit, editPage, newPage, removePage, useBook, type Paper, type Stroke } from "./store";
import { useTheme } from "@/context/ThemeContext";
import { drawStroke, hits, inkColor, pageImage, STAMPS } from "./ink";

type Mode = "text" | "pen" | "mark" | "erase" | "stamp";
const COLORS = ["#17112B", "#6323E6", "#DC2626", "#15803D", "#2563EB"];
const MARKS = ["#EACD2C", "#8BE08B", "#F9A8D4", "#8EC9FF"];
const WIDTHS = [4, 8, 14];
const SYMBOLS = ["→", "⇌", "₂", "₃", "₄", "⁺", "⁻", "²⁺", "³⁺", "Δ", "↑", "↓", "°", "×10", "H₂O", "CO₂", "NaOH", "HCl"];
const LINE = 64;
const PAPERS: Paper[] = ["lines", "grid", "plain"];

/** slot: مكان الأدوات جنب الورقة على اللاب. undefined = الأدوات تحت الورقة */
export default function PageEditor({ slot }: { slot?: HTMLElement | null }) {
  const wide = slot !== undefined;
  const { book } = useBook();
  const { isDark } = useTheme();
  const [i, setI] = useState(() => Math.max(0, book.pages.length - 1));
  const [dir, setDir] = useState(1);
  const page = book.pages[Math.min(i, book.pages.length - 1)];
  const [mode, setMode] = useState<Mode>("text");
  const [color, setColor] = useState(COLORS[0]);
  const [mark, setMark] = useState(MARKS[0]);
  const [width, setWidth] = useState(WIDTHS[0]);
  const [stamp, setStamp] = useState("benzene");
  const [w, setW] = useState(0);
  const [grow, setGrow] = useState(0);
  const sheet = useRef<HTMLDivElement>(null), scroll = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), ta = useRef<HTMLTextAreaElement>(null);
  const undo = useRef<Record<string, Stroke[][]>>({});
  const live = useRef<Stroke | null>(null), pen = useRef(false), was = useRef<Stroke[] | null>(null);
  const k = w / 1000;
  const low = page.ink.reduce((m, s) => { for (let q = 1; q < s.p.length; q += s.k === "stamp" ? 99 : 2) m = Math.max(m, s.p[q]); return m; }, 0);
  const H = Math.max(1536, Math.ceil(Math.max(grow, low + 200) / LINE) * LINE);

  useLayoutEffect(() => {
    const el = sheet.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth);
    return () => ro.disconnect();
  }, [page.id]);
  useLayoutEffect(() => {
    const t = ta.current; if (!t || !k) return;
    t.style.height = "0px"; const need = t.scrollHeight / k; t.style.height = "100%"; setGrow(need);
  }, [page.text, k, page.id]);

  const paint = useCallback(() => {
    const c = cv.current?.getContext("2d"); if (!c || !k) return;
    const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), hh = Math.round(H * k * d);
    if (cv.current!.width !== W || cv.current!.height !== hh) { cv.current!.width = W; cv.current!.height = hh; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, hh); c.setTransform(d, 0, 0, d, 0, 0);
    page.ink.forEach((s) => drawStroke(c, s, k, isDark)); if (live.current) drawStroke(c, live.current, k, isDark);
  }, [page.ink, k, w, H, isDark]);
  useLayoutEffect(paint, [paint]);

  const remember = () => { const u = (undo.current[page.id] ||= []); u.push(page.ink); if (u.length > 40) u.shift(); };
  const pos = (e: { clientX: number; clientY: number }) => { const r = cv.current!.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / k), Math.round((e.clientY - r.top) / k)]; };
  const down = (e: PE) => {
    if (e.pointerType === "pen") pen.current = true;
    // كف الإيد: لو بيستخدم قلم، اللمس بيحرّك الصفحة بس
    if (pen.current && e.pointerType === "touch") return;
    if (e.button > 0 || !e.isPrimary) return;
    const [x, y] = pos(e); e.preventDefault(); (e.target as Element).setPointerCapture?.(e.pointerId);
    if (mode === "stamp") { remember(); editPage(page.id, (p) => ({ ...p, ink: [...p.ink, { k: "stamp", s: stamp, c: color, w: 5, p: [x, y, 170] }] })); return; }
    was.current = page.ink;
    if (mode === "erase") { rub(x, y); return; }
    const m = mode === "mark";
    live.current = { k: m ? "mark" : "pen", c: m ? mark : color, w: m ? 34 : width, p: [x, y] }; paint();
  };
  const rub = (x: number, y: number) => editPage(page.id, (p) => { const ink = p.ink.filter((s) => !hits(s, x, y)); return ink.length === p.ink.length ? p : { ...p, ink }; });
  const move = (e: PE) => {
    if (!was.current) return;
    if (mode === "erase") { const [x, y] = pos(e); rub(x, y); return; }
    const s = live.current; if (!s) return;
    const n = e.nativeEvent as PointerEvent;
    for (const q of n.getCoalescedEvents?.().length ? n.getCoalescedEvents() : [n]) { const [x, y] = pos(q), l = s.p.length; if (Math.hypot(x - s.p[l - 2], y - s.p[l - 1]) > 3.5) s.p.push(x, y); }
    paint();
  };
  const up = () => {
    const before = was.current; was.current = null; if (!before) return;
    const s = live.current; live.current = null;
    if (s) { remember(); editPage(page.id, (p) => ({ ...p, ink: [...p.ink, s] })); } else if (mode === "erase") (undo.current[page.id] ||= []).push(before);
  };
  // صباعين = تحريك الصفحة وهو بيرسم
  const pan = useRef(0);
  const mid = (e: TE) => (e.touches[0].clientY + e.touches[1].clientY) / 2;
  const two = (e: TE) => { if (e.touches.length === 2) { live.current = null; was.current = null; pan.current = mid(e); paint(); } };
  const slide = (e: TE) => { if (e.touches.length === 2 && scroll.current) { const y = mid(e); scroll.current.scrollTop += pan.current - y; pan.current = y; } };
  const back = () => { const u = undo.current[page.id]?.pop(); if (u) editPage(page.id, (p) => ({ ...p, ink: u })); };
  const go = (n: number) => { setDir(n > i ? 1 : -1); setI(n); scroll.current?.scrollTo({ top: 0 }); };
  const add = () => { const p = newPage(); p.paper = page.paper; const at = Math.min(i, book.pages.length - 1) + 1; edit((b) => ({ ...b, pages: [...b.pages.slice(0, at), p, ...b.pages.slice(at)] })); go(at); };
  const del = () => { if ((page.text.trim() || page.ink.length) && !window.confirm("تمسح الصفحة دي باللي فيها؟")) return; removePage(page.id); setDir(-1); setI(Math.max(0, i - 1)); };
  const insert = (s: string) => {
    const t = ta.current; if (!t) return;
    const a = t.selectionStart ?? page.text.length, z = t.selectionEnd ?? a;
    editPage(page.id, (p) => ({ ...p, text: p.text.slice(0, a) + s + p.text.slice(z) }));
    requestAnimationFrame(() => { t.focus({ preventScroll: true }); t.setSelectionRange(a + s.length, a + s.length); });
  };
  const share = async () => {
    const b = await pageImage(page, H, getComputedStyle(document.body).fontFamily); if (!b) return;
    const f = new File([b], "صفحة من نوتتي.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }).catch(() => {}); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast.success("الصفحة اتحفظت صورة");
  };
  useEffect(() => { if (i > book.pages.length - 1) setI(book.pages.length - 1); }, [book.pages.length, i]);

  const T = ({ m, I, t }: { m: Mode; I: typeof PiPencilFill; t: string }) => (
    <button type="button" aria-pressed={mode === m} aria-label={t} title={t} onClick={() => { setMode(m); if (m !== "text") ta.current?.blur(); }} className={`relative flex items-center justify-center ${wide ? "h-[68px] flex-col gap-1 rounded-[18px]" : "h-11 flex-1 rounded-[14px]"} ${mode === m ? "nb-on" : wide ? "nb-key" : "nb-t"}`}><I size={wide ? 24 : 22} />{wide && <span className="text-[13px] font-extrabold leading-[1.4]">{t}</span>}</button>
  );
  const at = Math.min(i, book.pages.length - 1);
  const bar = (
    <div className={wide ? "flex flex-1 flex-col" : "nb-bar shrink-0 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2"}>
        <div className={wide ? "order-2 mt-4 flex flex-wrap items-center gap-2" : "no-scrollbar flex h-11 items-center gap-2 overflow-x-auto"}>
          {mode === "text" ? SYMBOLS.map((s) => <button key={s} type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => insert(s)} dir="ltr" className={`nb-key h-9 min-w-[38px] shrink-0 rounded-[11px] px-2 font-extrabold ${s.length < 3 ? "text-[21px]" : "text-[15.5px]"}`}>{s}</button>)
            : mode === "stamp" ? Object.entries(STAMPS).map(([id, s]) => <button key={id} type="button" aria-pressed={stamp === id} aria-label={s.t} title={s.t} onClick={() => setStamp(id)} className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-[12px] ${stamp === id ? "nb-on" : "nb-key"}`}><svg viewBox="0 0 100 100" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">{s.l.map((l, q) => <polyline key={q} points={l.map((p) => p.join(",")).join(" ")} />)}</svg></button>)
            : mode === "erase" ? <span className="nb-m px-1 text-[14.5px] font-bold">عدّي على أي خط يتمسح</span>
            : (
              <>
                {(mode === "mark" ? MARKS : COLORS).map((c) => { const on = (mode === "mark" ? mark : color) === c; return <button key={c} type="button" aria-label="لون" aria-pressed={on} onClick={() => (mode === "mark" ? setMark(c) : setColor(c))} className={`h-8 w-8 shrink-0 rounded-full ${on ? "nb-ring" : ""}`} style={{ background: inkColor(c, isDark) }} />; })}
                {mode === "pen" && <span className="mr-auto flex gap-1">{WIDTHS.map((x) => <button key={x} type="button" aria-label="سُمك الخط" aria-pressed={width === x} onClick={() => setWidth(x)} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${width === x ? "nb-key" : ""}`}><i className="block rounded-full bg-current" style={{ width: 4 + x, height: 4 + x }} /></button>)}</span>}
              </>
            )}
        </div>
        <div className={wide ? "order-1 grid grid-cols-3 gap-2" : "nb-tools mt-1.5 flex items-center gap-0.5 rounded-[18px] p-1"}>
          <T m="text" I={PiTextTBold} t="كتابة" /><T m="pen" I={PiPencilFill} t="قلم" /><T m="mark" I={PiHighlighterFill} t="هايلايتر" /><T m="erase" I={PiEraserFill} t="ممحاة" /><T m="stamp" I={PiFlaskFill} t={wide ? "رسومات" : "رسومات الكيميا"} />
          <button type="button" onClick={back} aria-label="تراجع" title="تراجع" className={wide ? "nb-key flex h-[68px] flex-col items-center justify-center gap-1 rounded-[18px]" : "nb-t flex h-11 flex-1 items-center justify-center rounded-[14px]"}><PiArrowUUpLeftBold size={wide ? 24 : 21} />{wide && <span className="text-[13px] font-extrabold leading-[1.4]">تراجع</span>}</button>
        </div>
        <div className={wide ? "order-3 mt-auto flex flex-wrap items-center justify-between gap-y-2 pt-5" : "mt-1.5 flex items-center justify-between"}>
          <span className="flex items-center">
            <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="الصفحة اللي قبلها" className="nb-t flex h-10 w-10 items-center justify-center disabled:opacity-30"><PiCaretRightBold size={18} /></button>
            <b className="min-w-[52px] text-center text-[14.5px] font-black tabular-nums"><bdi>{at + 1} / {book.pages.length}</bdi></b>
            <button type="button" onClick={() => go(at + 1)} disabled={at >= book.pages.length - 1} aria-label="الصفحة اللي بعدها" className="nb-t flex h-10 w-10 items-center justify-center disabled:opacity-30"><PiCaretLeftBold size={18} /></button>
          </span>
          <span className="flex items-center">
            <button type="button" onClick={() => editPage(page.id, (p) => ({ ...p, paper: PAPERS[(PAPERS.indexOf(p.paper) + 1) % 3] }))} aria-label="شكل الورق" title="شكل الورق" className="nb-t flex h-10 w-10 items-center justify-center"><PiGridFourBold size={20} /></button>
            <button type="button" onClick={share} aria-label="ابعت الصفحة صورة" title="ابعت الصفحة صورة" className="nb-t flex h-10 w-10 items-center justify-center"><PiExportBold size={20} /></button>
            <button type="button" onClick={del} aria-label="امسح الصفحة" title="امسح الصفحة" className="nb-t flex h-10 w-10 items-center justify-center"><PiTrashBold size={20} /></button>
            <button type="button" onClick={add} className="mr-1 flex h-10 items-center gap-1.5 rounded-[13px] bg-[#EACD2C] px-3.5 text-[14.5px] font-black text-[#17112B]"><PiPlusBold size={16} /> صفحة</button>
          </span>
        </div>
      </div>
  );
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scroll} className="nb-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ perspective: 1400 }}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={page.id} ref={sheet} custom={dir} variants={{ from: (d: number) => (d > 0 ? { opacity: 1 } : { rotateX: 95, opacity: 1 }), on: { rotateX: 0, opacity: 1 }, off: (d: number) => (d > 0 ? { rotateX: 95, opacity: 1, zIndex: 2 } : { opacity: 1, zIndex: 0 }) }}
            initial="from" animate="on" exit="off" transition={{ duration: 0.45, ease: [0.45, 0, 0.15, 1] }} className={`nb-paper nb-${page.paper} relative w-full origin-top`} style={{ height: H * k || "100%", ["--u" as string]: `${k * LINE}px` }}>
            <textarea ref={ta} dir="auto" value={page.text} aria-label={`الصفحة ${at + 1}`} readOnly={mode !== "text"} onChange={(e) => editPage(page.id, (p) => ({ ...p, text: e.target.value }))} placeholder={at === 0 && !page.ink.length ? "اكتب هنا، أو اختار القلم وارسم بصباعك" : ""}
              onPointerDown={(e) => { if (e.pointerType === "pen") { pen.current = true; setMode("pen"); } }}
              className="absolute inset-0 block h-full w-full resize-none overflow-hidden bg-transparent font-bold outline-none" style={{ fontSize: Math.max(16, 46 * k), lineHeight: `${LINE * k}px`, padding: `0 ${60 * k}px` }} />
            <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onTouchStart={two} onTouchMove={slide} className="absolute inset-0 h-full w-full" style={{ pointerEvents: mode === "text" ? "none" : "auto", touchAction: pen.current ? "pan-y" : "none", cursor: mode === "erase" ? "cell" : "crosshair" }} />
          </motion.div>
        </AnimatePresence>
      </div>

      {wide ? slot && createPortal(bar, slot) : bar}
    </div>
  );
}
