import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiCheckBold, PiMagnifyingGlassBold, PiXBold } from "react-icons/pi";

/* ───────── اختيار المحافظة أو المدينة ───────── */
export function PickSheet({ open, title: t, value: v, list: l, allowOther, onClose, onPick }: { open: boolean; title: string; value: string; list: string[]; /** يقدر يكتب اسم مش في القايمة */ allowOther: boolean; onClose: () => void; onPick: (g: string) => void }) {
  const [q, setQ] = useState("");
  // وهي بتقفل تفضل عارضة نفس القايمة
  const keep = useRef({ title: t, value: v, list: l });
  if (open) keep.current = { title: t, value: v, list: l };
  const { title, value, list } = keep.current;
  const typed = q.trim().replace(/\s+/g, " ");
  useEffect(() => {
    if (!open) return;
    setQ("");
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("keydown", esc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const norm = (s: string) => s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/^ال/, "");
  const shown = list.filter((g) => norm(g).includes(norm(q.trim())));
  return (
    <AnimatePresence>
      {open && (
        <div className="rw fixed inset-0 z-[120]" dir="rtl" role="dialog" aria-modal="true" aria-label={`اختار ${title}`}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} className="absolute inset-0 bg-black/50" />
          <motion.div initial={{ y: "100vh" }} animate={{ y: 0 }} exit={{ y: "100vh" }} transition={{ type: "spring", stiffness: 380, damping: 38 }} className="rw-body absolute inset-x-0 bottom-0 mx-auto flex h-[78dvh] max-w-[520px] flex-col rounded-t-[26px] pt-4 md:inset-0 md:m-auto md:h-[min(640px,80vh)] md:rounded-[34px] md:pt-5">
            <div className="flex items-center justify-between px-5">
              <h2 className="rw-t text-[18px] font-black">{title}</h2>
              <button type="button" onClick={onClose} aria-label="قفل" className="rw-soft flex h-10 w-10 items-center justify-center rounded-full"><PiXBold size={16} /></button>
            </div>
            <div className="relative mx-5 mt-3">
              <PiMagnifyingGlassBold size={18} className="rw-m absolute right-4 top-1/2 -translate-y-1/2" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر" maxLength={40} className="rw-in !pr-11" />
            </div>
            <div className="mt-3 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
              {shown.map((g) => (
                <button key={g} type="button" onClick={() => onPick(g)} aria-pressed={g === value} className={`rw-gov flex h-[52px] w-full items-center justify-between text-right text-[15.5px] ${g === value ? "rw-ac font-black" : "rw-t font-bold"}`}>
                  {g}
                  {g === value && <PiCheckBold size={18} />}
                </button>
              ))}
              {!shown.length && (allowOther && typed.length > 1
                ? <button type="button" onClick={() => onPick(typed)} className="rw-soft mt-3 min-h-[54px] w-full rounded-[16px] px-4 py-2 text-[15px] font-black">اختار "{typed}"</button>
                : <p className="rw-m py-10 text-center text-[14px] font-bold">مفيش نتيجة بالاسم ده</p>)}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
