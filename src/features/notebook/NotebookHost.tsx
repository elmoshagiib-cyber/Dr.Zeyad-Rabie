/** بيفتح النوتة من أي صفحة. كود النوتة نفسه بيتحمّل أول ما تتطلب بس */
import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { useApp } from "@/context/AppContext";
import type { Tab } from "./Notebook";
const load = () => import("./Notebook");
const Notebook = lazy(load);

export function NotebookHost() {
  const { user } = useApp();
  const [open, setOpen] = useState<{ tab?: Tab } | null>(null);
  useEffect(() => {
    const h = (e: Event) => { if (!user?.studentId) return void toast("سجل دخولك الأول عشان تفتح النوتة"); setOpen({ tab: (e as CustomEvent).detail || undefined }); };
    window.addEventListener("open-student-notes", h);
    return () => window.removeEventListener("open-student-notes", h);
  }, [user?.studentId]);
  return createPortal(<AnimatePresence>{open && <Suspense key="nb" fallback={null}><Notebook start={open.tab} onClose={() => setOpen(null)} /></Suspense>}</AnimatePresence>, document.body);
}
