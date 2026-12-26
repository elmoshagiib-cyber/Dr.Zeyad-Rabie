/** بيفتح النوتة من أي صفحة. كود النوتة نفسه بيتحمّل أول ما تتطلب بس */
import { openNotebook } from "./open";
import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useApp } from "@/context/AppContext";
import { TeacherFace } from "@/components/ui/TeacherFace";
import { loadQuestions, useQuestions } from "./askStore";
import type { Tab } from "./Notebook";
const load = () => import("./Notebook");
const Notebook = lazy(load);

export function NotebookHost() {
  const { user } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState<{ tab?: Tab } | null>(null);
  useEffect(() => {
    const h = (e: Event) => { if (!user?.studentId) return void toast("سجل دخولك الأول عشان تفتح النوتة"); setOpen({ tab: (e as CustomEvent).detail || undefined }); };
    window.addEventListener("open-student-notes", h);
    return () => window.removeEventListener("open-student-notes", h);
  }, [user?.studentId]);
  // المستر رد: تنبيه مرة واحدة لكل رد
  const asks = useQuestions(), sid = user?.studentId;
  useEffect(() => { if (!sid) return; const t = setTimeout(() => loadQuestions(sid), 2500); return () => clearTimeout(t); }, [sid]);
  useEffect(() => {
    const q = (asks || []).find((x) => x.answered_at && !x.seen_at); if (!q || open || document.querySelector(".vn") || location.pathname === "/dashboard/questions") return;
    const k = `ask-told:${q.id}:${q.answered_at}`; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, "1"); } catch { return; }
    toast((t) => <button type="button" onClick={() => { toast.dismiss(t.id); if (q.lesson_id) openNotebook("asks"); else navigate("/dashboard/questions"); }} className="flex items-center gap-3 text-right text-[15px] font-black"><TeacherFace size={38} /><span>المستر رد على سؤالك</span><span className="rounded-full bg-[#EACD2C] px-3 leading-[2] text-[#17112B]">شوفه</span></button>, { duration: 8000, id: "ask" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asks, open]);
  return createPortal(<AnimatePresence>{open && <Suspense key="nb" fallback={null}><Notebook start={open.tab} onClose={() => setOpen(null)} /></Suspense>}</AnimatePresence>, document.body);
}
