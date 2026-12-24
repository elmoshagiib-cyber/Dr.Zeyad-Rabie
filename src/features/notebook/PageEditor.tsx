/** صفحة النوتة: كتابة ورسم على نفس الورقة. القلم الإلكتروني بيتعرف عليه لوحده وبيرسم حتى وانت بتكتب */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject, type PointerEvent as PE, type TouchEvent as TE } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PiArrowUUpLeftBold, PiCaretLeftBold, PiCaretRightBold, PiEraserFill, PiExportBold, PiFlaskFill, PiGridFourBold, PiHighlighterFill, PiPencilFill, PiPlusBold, PiTextTBold, PiTrashBold } from "react-icons/pi";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { edit, editPage, newPage, removePage, useBook, type NotePage, type Paper, type Stroke } from "./store";
import { useTheme } from "@/context/ThemeContext";
import { drawStroke, hits, inkColor, pageImage, STAMPS } from "./ink";

type Mode = "text" | "pen" | "mark" | "erase" | "stamp";
const COLORS = ["#17112B", "#6323E6", "#DC2626", "#15803D", "#2563EB"];
const MARKS = ["#EACD2C", "#8BE08B", "#F9A8D4", "#8EC9FF"];
const WIDTHS = [4, 8, 14];
const SYMBOLS = ["→", "⇌", "₂", "₃", "₄", "⁺", "⁻", "²⁺", "³⁺", "Δ", "↑", "↓", "°", "×10", "H₂O", "CO₂", "NaOH", "HCl"];
const LINE = 64;
const PAPERS: Paper[] = ["lines", "grid", "plain"];

type ToolSet = { mode: Mode; color: string; mark: string; width: number; stamp: string };
type Shared = { undo: MutableRefObject<[string, Stroke[]][]>; pen: MutableRefObject<boolean>; areas: MutableRefObject<Record<string, HTMLTextAreaElement | null>>; scroll: MutableRefObject<HTMLDivElement | null> };

/** ورقة واحدة */
function Sheet({ page, n, room, tool, shared, active, onTouch, onPen }: { page: NotePage; n: number; room: number; tool: ToolSet; shared: Shared; active: boolean; onTouch: () => void; onPen: () => void }) {
  const { isDark } = useTheme();
  const { mode, color, mark, width, stamp } = tool;
  const { undo, pen, areas, scroll } = shared;
  const [w, setW] = useState(0);
  const [grow, setGrow] = useState(0);
  const sheet = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), ta = useRef<HTMLTextAreaElement | null>(null), base = useRef<HTMLCanvasElement | null>(null);
  const live = useRef<Stroke | null>(null), was = useRef<Stroke[] | null>(null);
  const k = w / 1000;
  const low = page.ink.reduce((m, s) => { for (let q = 1; q < s.p.length; q += s.k === "stamp" ? 99 : 2) m = Math.max(m, s.p[q]); return m; }, 0);
  const H = Math.ceil(Math.max(1536, grow, low + 200, k ? room / k : 0) / LINE) * LINE;

  useLayoutEffect(() => {
    const el = sheet.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    const t = ta.current; if (!t || !k) return;
    t.style.height = "0px"; const need = t.scrollHeight / k; t.style.height = "100%"; setGrow(need);
  }, [page.text, k]);

  // اللي اترسم خلاص بيتحفظ صورة، فالقلم يفضل سريع مهما الصفحة اتملت
  const flash = useCallback(() => {
    const el = cv.current, c = el?.getContext("2d"); if (!el || !c || !k || !base.current) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); if (el.width && el.height) c.drawImage(base.current, 0, 0);
    if (live.current) { const d = el.width / w; c.setTransform(d, 0, 0, d, 0, 0); drawStroke(c, live.current, k, isDark); }
  }, [k, w, isDark]);
  useLayoutEffect(() => {
    const el = cv.current; if (!el || !k) return;
    const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), hh = Math.round(H * k * d);
    if (el.width !== W || el.height !== hh) { el.width = W; el.height = hh; }
    const b = (base.current ||= document.createElement("canvas")); b.width = W; b.height = hh;
    const c = b.getContext("2d"); if (!c) return;
    c.setTransform(d, 0, 0, d, 0, 0); page.ink.forEach((s) => drawStroke(c, s, k, isDark)); flash();
  }, [page.ink, k, w, H, isDark, flash]);

  const remember = (ink: Stroke[]) => { undo.current.push([page.id, ink]); if (undo.current.length > 60) undo.current.shift(); };
  const pos = (e: { clientX: number; clientY: number }) => { const r = cv.current!.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / k), Math.round((e.clientY - r.top) / k)]; };
  const rub = (x: number, y: number) => editPage(page.id, (p) => { const ink = p.ink.filter((s) => !hits(s, x, y)); return ink.length === p.ink.length ? p : { ...p, ink }; });
  const down = (e: PE) => {
    onTouch();
    if (e.pointerType === "pen") pen.current = true;
    // كف الإيد: لو بيستخدم قلم، اللمس بيحرّك الصفحة بس
    if (pen.current && e.pointerType === "touch") return;
    if (e.button > 0 || !e.isPrimary) return;
    const [x, y] = pos(e); e.preventDefault(); (e.target as Element).setPointerCapture?.(e.pointerId);
    if (mode === "stamp") { remember(page.ink); editPage(page.id, (p) => ({ ...p, ink: [...p.ink, { k: "stamp", s: stamp, c: color, w: 5, p: [x, y, 170] }] })); return; }
    was.current = page.ink;
    if (mode === "erase") { rub(x, y); return; }
    const m = mode === "mark";
    live.current = { k: m ? "mark" : "pen", c: m ? mark : color, w: m ? 34 : width, p: [x, y] }; flash();
  };
  const move = (e: PE) => {
    if (!was.current) return;
    if (mode === "erase") { const [x, y] = pos(e); rub(x, y); return; }
    const s = live.current; if (!s) return;
    const ev = e.nativeEvent as PointerEvent, all = ev.getCoalescedEvents?.() || [];
    for (const q of all.length ? all : [ev]) { const [x, y] = pos(q), l = s.p.length; if (Math.hypot(x - s.p[l - 2], y - s.p[l - 1]) > 3.5) s.p.push(x, y); }
    flash();
  };
  const up = () => {
    const before = was.current; was.current = null; if (!before) return;
    const s = live.current; live.current = null;
    if (s) { remember(before); editPage(page.id, (p) => ({ ...p, ink: [...p.ink, s] })); } else if (mode === "erase" && before !== page.ink) remember(before);
  };
  // صباعين = تحريك الصفحة وهو بيرسم
  const pan = useRef(0);
  const mid = (e: TE) => (e.touches[0].clientY + e.touches[1].clientY) / 2;
  const two = (e: TE) => { if (e.touches.length === 2) { live.current = null; was.current = null; pan.current = mid(e); flash(); } };
  const slide = (e: TE) => { if (e.touches.length === 2 && scroll.current) { const y = mid(e); scroll.current.scrollTop += pan.current - y; pan.current = y; } };

  return (
    <div ref={sheet} className={`nb-paper nb-${page.paper} relative min-w-0 flex-1`} style={{ height: H * k || "100%", ["--u" as string]: `${k * LINE}px` }}>
      <textarea ref={(el) => { ta.current = el; areas.current[page.id] = el; }} dir="auto" value={page.text} aria-label={`الصفحة ${n}`} readOnly={mode !== "text"} onFocus={onTouch} onChange={(e) => editPage(page.id, (p) => ({ ...p, text: e.target.value }))} placeholder={n === 1 && !page.ink.length ? "اكتب هنا، أو اختار القلم وارسم بإيدك" : ""}
        onPointerDown={(e) => { if (e.pointerType === "pen") { pen.current = true; onPen(); } }}
        className="absolute inset-0 block h-full w-full resize-none overflow-hidden bg-transparent font-bold outline-none" style={{ fontSize: Math.max(16, 46 * k), lineHeight: `${LINE * k}px`, padding: `0 ${60 * k}px` }} />
      <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onTouchStart={two} onTouchMove={slide} className="absolute inset-0 h-full w-full" style={{ pointerEvents: mode === "text" ? "none" : "auto", touchAction: pen.current ? "pan-y" : "none", cursor: mode === "erase" ? "cell" : "crosshair" }} />
      <b aria-hidden className={`pointer-events-none absolute bottom-3 left-4 text-[14px] font-black tabular-nums ${active ? "nb-h" : "nb-m"}`}>{n}</b>
    </div>
  );
}

/** slot: مكان الأدوات جنب الورق على الشاشات العريضة. undefined = الأدوات تحت الورقة */
export default function PageEditor({ slot }: { slot?: HTMLElement | null }) {
  const wide = slot !== undefined;
  const { book } = useBook();
  const { isDark } = useTheme();
  const [area, setArea] = useState<[number, number]>([0, 0]);
  const [i, setI] = useState(() => Math.max(0, book.pages.length - 1));
  const [act, setAct] = useState<string | null>(null);
  const [dir, setDir] = useState(1);
  const [mode, setMode] = useState<Mode>("text");
  const [color, setColor] = useState(COLORS[0]);
  const [mark, setMark] = useState(MARKS[0]);
  const [width, setWidth] = useState(WIDTHS[0]);
  const [stamp, setStamp] = useState("benzene");
  const scroll = useRef<HTMLDivElement | null>(null), undo = useRef<[string, Stroke[]][]>([]), pen = useRef(false), areas = useRef<Record<string, HTMLTextAreaElement | null>>({});
  useLayoutEffect(() => {
    const el = scroll.current; if (!el) return;
    const f = () => setArea([el.clientWidth, el.clientHeight]); f();
    const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);

  // العرض الكبير: صفحتين جنب بعض زي النوتة المفتوحة
  const step = area[0] >= 760 && wide ? 2 : 1, total = book.pages.length;
  const cur = Math.min(i, total - 1), at = step === 2 ? cur - (cur % 2) : cur;
  const shown = book.pages.slice(at, at + step);
  const page = shown.find((p) => p.id === act) || shown.find((p) => p.id === book.pages[cur].id) || shown[0];
  const H = Math.max(1536, ...(page.ink.length ? page.ink.map((s) => (s.p[1] || 0) + 220) : [0]), page.text.split("\n").length * LINE + LINE);

  const back = () => { const u = undo.current.pop(); if (u) editPage(u[0], (p) => ({ ...p, ink: u[1] })); };
  const go = (n: number) => { const t = Math.max(0, Math.min(n, book.pages.length)); setDir(t > at ? 1 : -1); setI(t); setAct(null); scroll.current?.scrollTo({ top: 0 }); };
  const add = () => { const p = newPage(); p.paper = page.paper; edit((b) => ({ ...b, pages: [...b.pages, p] })); setDir(1); setI(total); setAct(p.id); scroll.current?.scrollTo({ top: 0 }); };
  const del = () => { if ((page.text.trim() || page.ink.length) && !window.confirm("تمسح الصفحة دي باللي فيها؟")) return; removePage(page.id); setDir(-1); setAct(null); setI(Math.max(0, cur - 1)); };
  const insert = (s: string) => {
    const t = areas.current[page.id]; if (!t) return;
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
  useEffect(() => { if (i > total - 1) setI(total - 1); }, [total, i]);

  const T = ({ m, I, t }: { m: Mode; I: typeof PiPencilFill; t: string }) => (
    <button type="button" aria-pressed={mode === m} aria-label={t} title={t} onClick={() => { setMode(m); if (m !== "text") (document.activeElement as HTMLElement)?.blur?.(); }} className={`relative flex items-center justify-center ${wide ? "h-[68px] flex-col gap-1 rounded-[18px]" : "h-11 flex-1 rounded-[14px]"} ${mode === m ? "nb-on" : wide ? "nb-key" : "nb-t"}`}><I size={wide ? 24 : 22} />{wide && <span className="text-[13px] font-extrabold leading-[1.4]">{t}</span>}</button>
  );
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
            <button type="button" onClick={() => go(at - step)} disabled={at === 0} aria-label="الصفحة اللي قبلها" className="nb-t flex h-10 w-10 items-center justify-center disabled:opacity-30"><PiCaretRightBold size={18} /></button>
            <b className="min-w-[52px] text-center text-[14.5px] font-black tabular-nums"><bdi>{shown.length > 1 ? `${at + 1}-${at + 2}` : at + 1} / {total}</bdi></b>
            <button type="button" onClick={() => go(at + step)} disabled={at + step >= total} aria-label="الصفحة اللي بعدها" className="nb-t flex h-10 w-10 items-center justify-center disabled:opacity-30"><PiCaretLeftBold size={18} /></button>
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
      <div ref={scroll} className="nb-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ perspective: 1800 }}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={`${shown[0].id}-${step}`} custom={dir} variants={{ from: (d: number) => (d > 0 ? { opacity: 1 } : { rotateX: 95, opacity: 1 }), on: { rotateX: 0, opacity: 1 }, off: (d: number) => (d > 0 ? { rotateX: 95, opacity: 1, zIndex: 2 } : { opacity: 1, zIndex: 0 }) }}
            initial="from" animate="on" exit="off" transition={{ duration: 0.45, ease: [0.45, 0, 0.15, 1] }} className="nb-spread flex w-full origin-top items-stretch">
            {shown.map((p, q) => <Sheet key={p.id} page={p} n={at + q + 1} room={area[1]} tool={{ mode, color, mark, width, stamp }} shared={{ undo, pen, areas, scroll }} active={step === 1 || p.id === page.id} onTouch={() => setAct(p.id)} onPen={() => setMode("pen")} />)}
            {step === 2 && shown.length === 1 && <button type="button" onClick={add} style={{ ["--u" as string]: `${(area[0] / 2000) * LINE}px` }} className="nb-m nb-paper nb-lines flex min-w-0 flex-1 flex-col items-center gap-3 pt-[24vh] text-[17px] font-black"><span className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiPlusBold size={28} /></span><span className="nb-newp rounded-full px-4 leading-[1.9]">صفحة جديدة</span></button>}
          </motion.div>
        </AnimatePresence>
      </div>

      {wide ? slot && createPortal(bar, slot) : bar}
    </div>
  );
}
