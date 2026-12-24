/**
 * الحضور والغياب (طلاب السنتر): المدرس بيعمل حصة بكود QR (ثابت أو بيتغير كل كام ثانية)،
 * يعرضه على الشاشة، ويتابع الحاضر والمتأخر والغايب ويعدّل يدوي ويصدّر Excel.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import QRCode from "react-qr-code";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";
import {
  CalendarCheck, Plus, QrCode, Users, Pencil, Trash2, X, Maximize2, Minimize2, Loader2, Search,
  CheckCircle2, Clock3, XCircle, Download, Radio, CalendarClock, Ban, RefreshCw,
} from "lucide-react";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { HeaderDoodles } from "@/components/ui/ChemDoodles";
import { supabase } from "@/lib/supabase";

const GRADES = [
  "الصف الثالث الثانوي",
  "الصف الثاني الثانوي",
  "الصف الأول الثانوي",
  "الصف الثالث الإعدادي",
  "الصف الثاني الإعدادي",
  "الصف الأول الإعدادي",
];
const ROTATE_OPTIONS = [
  { v: 0, label: "ثابت" },
  { v: 10, label: "كل 10 ثواني" },
  { v: 15, label: "كل 15 ثانية" },
  { v: 30, label: "كل 30 ثانية" },
  { v: 60, label: "كل دقيقة" },
];
const LATE_OPTIONS = [0, 5, 10, 15, 20, 30, 45];

type Session = {
  id: string;
  title: string;
  grade: string;
  opens_at: string;
  closes_at: string;
  late_after_minutes: number;
  rotate_seconds: number;
  is_cancelled: boolean;
  created_at: string;
};
type ReportRow = {
  student_id: number;
  full_name: string;
  phone: string | null;
  parent_phone: string | null;
  status: "present" | "late" | "absent";
  method: string | null;
  scanned_at: string | null;
};

const pad = (n: number) => String(n).padStart(2, "0");
const toDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" });
const shortGrade = (g: string) => g.replace("الصف ", "");

function phaseOf(s: Session, now = Date.now()) {
  if (s.is_cancelled) return "cancelled" as const;
  if (now < new Date(s.opens_at).getTime()) return "upcoming" as const;
  if (now <= new Date(s.closes_at).getTime()) return "open" as const;
  return "ended" as const;
}
const PHASE = {
  open: { label: "مفتوحة دلوقتي", c: "#16A34A", icon: Radio },
  upcoming: { label: "قادمة", c: "#7C3AED", icon: CalendarClock },
  ended: { label: "انتهت", c: "#64748B", icon: CheckCircle2 },
  cancelled: { label: "ملغية", c: "#DC2626", icon: Ban },
};
const STATUS = {
  present: { label: "حاضر", c: "#16A34A", icon: CheckCircle2 },
  late: { label: "متأخر", c: "#D97706", icon: Clock3 },
  absent: { label: "غايب", c: "#DC2626", icon: XCircle },
};

/* ───────────── نموذج إنشاء / تعديل حصة ───────────── */
function SessionForm({ initial, onClose, onSaved }: { initial: Session | null; onClose: () => void; onSaved: () => void }) {
  const now = new Date();
  const o = initial ? new Date(initial.opens_at) : now;
  const c = initial ? new Date(initial.closes_at) : new Date(now.getTime() + 2 * 3600_000);
  const [title, setTitle] = useState(initial?.title || "");
  const [grade, setGrade] = useState(initial?.grade || GRADES[0]);
  const [date, setDate] = useState(toDate(o));
  const [from, setFrom] = useState(toTime(o));
  const [to, setTo] = useState(toTime(c));
  const [late, setLate] = useState(initial?.late_after_minutes ?? 15);
  const [rotate, setRotate] = useState(initial?.rotate_seconds ?? 15);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const opens = new Date(`${date}T${from}`);
    let closes = new Date(`${date}T${to}`);
    if (closes <= opens) closes = new Date(closes.getTime() + 24 * 3600_000); // حصة بتعدّي نص الليل
    if (!title.trim()) return toast.error("اكتب اسم الحصة");
    if (isNaN(opens.getTime())) return toast.error("المعاد مش مظبوط");
    setSaving(true);
    const row = {
      title: title.trim(),
      grade,
      opens_at: opens.toISOString(),
      closes_at: closes.toISOString(),
      late_after_minutes: late,
      rotate_seconds: rotate,
    };
    const { error } = initial
      ? await supabase.from("attendance_sessions").update(row).eq("id", initial.id)
      : await supabase.from("attendance_sessions").insert(row);
    setSaving(false);
    if (error) return toast.error("حصل خطأ في الحفظ");
    toast.success(initial ? "اتعدّلت الحصة" : "اتعملت الحصة");
    onSaved();
  };

  const field = "h-12 w-full rounded-2xl border border-[#E6E2EE] bg-white px-4 text-[14px] font-bold text-[#1A1033] outline-none focus:border-[#7A45F0] dark:border-[#2A2A30] dark:bg-[#0F0F12] dark:text-white";
  const label = "mb-1.5 block text-[12.5px] font-black text-[#6B6480] dark:text-[#A1A1AA]";

  return (
    <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 sm:max-w-lg sm:rounded-[28px] sm:p-6 dark:bg-[#141417]"
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-[18px] font-black text-[#1A1033] dark:text-white">{initial ? "تعديل الحصة" : "حصة جديدة"}</h3>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-white"><X size={18} /></button>
        </div>

        <div className="space-y-4">
          <div>
            <span className={label}>اسم الحصة</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً: حصة الباب الأول — مجموعة السبت" className={field} />
          </div>
          <div>
            <span className={label}>الصف</span>
            <select value={grade} onChange={(e) => setGrade(e.target.value)} className={field}>
              {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <span className={label}>اليوم</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className={label}>الحضور يفتح</span>
              <input type="time" value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
            </div>
            <div>
              <span className={label}>ويقفل</span>
              <input type="time" value={to} onChange={(e) => setTo(e.target.value)} className={field} />
            </div>
          </div>
          <div>
            <span className={label}>يتحسب متأخر بعد</span>
            <div className="flex flex-wrap gap-1.5">
              {LATE_OPTIONS.map((m) => (
                <button key={m} onClick={() => setLate(m)} className={`h-10 rounded-full px-3.5 text-[12.5px] font-black ${late === m ? "bg-[#6323e6] text-white" : "bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-[#D4D4DC]"}`}>
                  {m === 0 ? "مفيش تأخير" : `${m} دقيقة`}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className={label}>الكود بيتغير</span>
            <div className="flex flex-wrap gap-1.5">
              {ROTATE_OPTIONS.map((r) => (
                <button key={r.v} onClick={() => setRotate(r.v)} className={`h-10 rounded-full px-3.5 text-[12.5px] font-black ${rotate === r.v ? "bg-[#6323e6] text-white" : "bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-[#D4D4DC]"}`}>
                  {r.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11.5px] font-bold text-[#8A8A99]">
              {rotate ? "الكود بيتغير لوحده عشان محدش يصوّره ويبعته لحد مش موجود في السنتر." : "الكود ثابت طول الحصة — ينفع تطبعه، بس ممكن يتبعت لحد برّه."}
            </p>
          </div>
        </div>

        <button onClick={save} disabled={saving} className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#6323e6] text-[15px] font-black text-white disabled:opacity-60">
          {saving && <Loader2 size={18} className="animate-spin" />} {initial ? "حفظ التعديل" : "اعمل الحصة"}
        </button>
      </motion.div>
    </motion.div>
  );
}

/* ───────────── شاشة عرض الكود (للبروجكتور) ───────────── */
function QrScreen({ session, onClose }: { session: Session; onClose: () => void }) {
  const [token, setToken] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const [full, setFull] = useState(false);
  const [now, setNow] = useState(Date.now());
  const boxRef = useRef<HTMLDivElement>(null);
  const phase = phaseOf(session, now);

  const fetchCode = useCallback(async () => {
    const { data, error } = await supabase.rpc("attendance_code", { p_session: session.id });
    if (error || !data) return;
    setToken(data.token);
    setLeft(data.expires_in ?? null);
  }, [session.id]);

  // الكود: بيتجاب أول مرة، وبعدين كل ما الوقت يخلص
  useEffect(() => {
    if (phase !== "open") return;
    fetchCode();
  }, [phase, fetchCode]);
  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      setLeft((l) => (l === null ? null : l - 1));
    }, 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (phase === "open" && left !== null && left <= 0) fetchCode();
  }, [left, phase, fetchCode]);

  // عدد الحاضرين لايف
  useEffect(() => {
    const load = async () => {
      const { count: n } = await supabase.from("attendance_records").select("id", { count: "exact", head: true }).eq("session_id", session.id);
      setCount(n || 0);
    };
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [session.id]);

  const toggleFull = async () => {
    try {
      if (!document.fullscreenElement) {
        await boxRef.current?.requestFullscreen();
        setFull(true);
      } else {
        await document.exitFullscreen();
        setFull(false);
      }
    } catch {
      /* مش مدعوم */
    }
  };
  useEffect(() => {
    const h = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);

  const rot = session.rotate_seconds;
  const ringPct = rot && left !== null ? Math.max(0, Math.min(1, left / rot)) : 1;

  return (
    <motion.div ref={boxRef} dir="rtl" className="fixed inset-0 z-[95] flex flex-col bg-[#0A0612] text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <div className="min-w-0">
          <p className="truncate text-[18px] font-black sm:text-[24px]">{session.title}</p>
          <p className="text-[12.5px] font-bold text-white/55 sm:text-[14px]">
            {session.grade} · {fmtTime(session.opens_at)} – {fmtTime(session.closes_at)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button onClick={toggleFull} className="hidden h-11 w-11 items-center justify-center rounded-full bg-white/10 sm:flex" aria-label="ملء الشاشة">
            {full ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
          </button>
          <button onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10" aria-label="قفل"><X size={20} /></button>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-5 pb-8 lg:flex-row lg:gap-16">
        {phase === "open" ? (
          <>
            <div className="relative rounded-[32px] bg-white p-5 shadow-[0_30px_80px_-30px_rgba(123,75,242,.6)] sm:p-7">
              {token ? (
                <QRCode value={token} size={512} level="M" className="h-[min(78vw,56vh)] w-[min(78vw,56vh)]" fgColor="#0A011E" />
              ) : (
                <div className="flex h-[min(78vw,56vh)] w-[min(78vw,56vh)] items-center justify-center"><Loader2 size={40} className="animate-spin text-[#6323e6]" /></div>
              )}
            </div>
            <div className="flex flex-row items-center gap-8 lg:flex-col lg:items-stretch lg:gap-5">
              <div className="text-center">
                <p className="text-[56px] font-black leading-none tabular-nums text-[#EACD2C] sm:text-[80px]">{count}</p>
                <p className="mt-1 text-[14px] font-black text-white/70">طالب سجّل حضوره</p>
              </div>
              {rot > 0 ? (
                <div className="flex items-center gap-3">
                  <span className="relative flex h-14 w-14 items-center justify-center">
                    <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90">
                      <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="5" />
                      <circle cx="28" cy="28" r="24" fill="none" stroke="#7B4BF2" strokeWidth="5" strokeLinecap="round" strokeDasharray={150.8} strokeDashoffset={150.8 * (1 - ringPct)} style={{ transition: "stroke-dashoffset 1s linear" }} />
                    </svg>
                    <span className="text-[17px] font-black tabular-nums">{Math.max(0, left ?? 0)}</span>
                  </span>
                  <p className="text-[13px] font-bold leading-snug text-white/60">الكود بيتغير<br />كل {rot} ثانية</p>
                </div>
              ) : (
                <p className="flex items-center gap-2 text-[13px] font-bold text-white/60"><QrCode size={16} /> كود ثابت</p>
              )}
              <p className="hidden max-w-[240px] text-[13px] font-bold leading-relaxed text-white/45 lg:block">
                الطالب يفتح المنصة من موبايله ويدوس زرار المسح في النص تحت، ويوجّه الكاميرا على الكود.
              </p>
            </div>
          </>
        ) : (
          <div className="max-w-md text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] bg-white/8">
              {phase === "upcoming" ? <CalendarClock size={36} /> : <CheckCircle2 size={36} />}
            </span>
            <p className="mt-5 text-[24px] font-black">{phase === "upcoming" ? "الحضور لسه مفتحش" : phase === "cancelled" ? "الحصة ملغية" : "الحضور اتقفل"}</p>
            <p className="mt-2 text-[15px] font-bold text-white/60">
              {phase === "upcoming" ? `هيفتح ${fmtDay(session.opens_at)} الساعة ${fmtTime(session.opens_at)} — الكود هيظهر لوحده` : `سجّل ${count} طالب في الحصة دي`}
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ───────────── كشف الحصة ───────────── */
function ReportPanel({ session, onClose }: { session: Session; onClose: () => void }) {
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [tab, setTab] = useState<"all" | "present" | "late" | "absent">("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("attendance_session_report", { p_session: session.id });
    if (error) {
      toast.error("مقدرناش نجيب الكشف");
      setRows([]);
      return;
    }
    setRows((data as ReportRow[]) || []);
  }, [session.id]);
  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const r = rows || [];
    return { all: r.length, present: r.filter((x) => x.status === "present").length, late: r.filter((x) => x.status === "late").length, absent: r.filter((x) => x.status === "absent").length };
  }, [rows]);
  const shown = (rows || []).filter((r) => (tab === "all" || r.status === tab) && (!q.trim() || r.full_name?.includes(q.trim()) || r.phone?.includes(q.trim())));

  const setStatus = async (r: ReportRow, status: ReportRow["status"]) => {
    if (r.status === status) return;
    setBusy(r.student_id);
    const { error } =
      status === "absent"
        ? await supabase.from("attendance_records").delete().eq("session_id", session.id).eq("student_id", r.student_id)
        : await supabase
            .from("attendance_records")
            .upsert({ session_id: session.id, student_id: r.student_id, status, method: "manual", scanned_at: r.scanned_at || new Date().toISOString() }, { onConflict: "session_id,student_id" });
    setBusy(null);
    if (error) return toast.error("مقدرناش نعدّل");
    setRows((prev) => (prev || []).map((x) => (x.student_id === r.student_id ? { ...x, status, method: status === "absent" ? null : "manual", scanned_at: status === "absent" ? null : x.scanned_at || new Date().toISOString() } : x)));
  };

  const exportXlsx = () => {
    const data = (rows || []).map((r, i) => ({
      "#": i + 1,
      "الاسم": r.full_name,
      "التليفون": r.phone || "",
      "تليفون ولي الأمر": r.parent_phone || "",
      "الحالة": STATUS[r.status].label,
      "وقت التسجيل": r.scanned_at ? fmtTime(r.scanned_at) : "",
      "الطريقة": r.method === "manual" ? "يدوي" : r.method === "qr" ? "QR" : "",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    ws["!cols"] = [{ wch: 5 }, { wch: 28 }, { wch: 15 }, { wch: 16 }, { wch: 10 }, { wch: 12 }, { wch: 8 }];
    const wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    XLSX.utils.book_append_sheet(wb, ws, "الحضور");
    XLSX.writeFile(wb, `حضور ${session.title} ${toDate(new Date(session.opens_at))}.xlsx`);
  };

  return (
    <motion.div className="fixed inset-0 z-[90] flex justify-end bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.aside
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 340, damping: 36 }}
        className="flex h-full w-full max-w-xl flex-col bg-white dark:bg-[#0F0F12]"
      >
        <div className="border-b border-[#F0EDF4] p-5 dark:border-[#1F1F24]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[18px] font-black text-[#1A1033] dark:text-white">{session.title}</p>
              <p className="mt-0.5 text-[12.5px] font-bold text-[#8A8A99]">{session.grade} · {fmtDay(session.opens_at)} · {fmtTime(session.opens_at)}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button onClick={load} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-white" aria-label="تحديث"><RefreshCw size={17} /></button>
              <button onClick={exportXlsx} disabled={!rows?.length} className="flex h-10 items-center gap-1.5 rounded-full bg-[#6323e6] px-4 text-[13px] font-black text-white disabled:opacity-50"><Download size={16} /> Excel</button>
              <button onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-white" aria-label="قفل"><X size={18} /></button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-1.5">
            {(["all", "present", "late", "absent"] as const).map((k) => {
              const c = k === "all" ? "#6323e6" : STATUS[k].c;
              const on = tab === k;
              return (
                <button key={k} onClick={() => setTab(k)} className="rounded-2xl px-2 py-2.5 text-center transition-colors" style={{ background: on ? c : `color-mix(in srgb, ${c} 9%, transparent)`, color: on ? "#fff" : c }}>
                  <p className="text-[19px] font-black leading-none tabular-nums">{counts[k]}</p>
                  <p className="mt-1 text-[11px] font-black">{k === "all" ? "الكل" : k === "present" ? "حاضر" : k === "late" ? "متأخر" : "غايب"}</p>
                </button>
              );
            })}
          </div>
          <label className="mt-3 flex h-11 items-center gap-2 rounded-2xl bg-[#F7F5FA] px-4 dark:bg-[#18181C]">
            <Search size={17} className="text-[#8A8A99]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر بالاسم أو التليفون" className="h-full w-full bg-transparent text-[13.5px] font-bold text-[#1A1033] outline-none dark:text-white" />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {!rows ? (
            <div className="flex justify-center py-16"><Loader2 className="animate-spin text-[#6323e6]" /></div>
          ) : shown.length === 0 ? (
            <p className="py-16 text-center text-[13.5px] font-bold text-[#8A8A99]">{rows.length ? "مفيش طلاب هنا" : "مفيش طلاب سنتر في الصف ده"}</p>
          ) : (
            <ul className="space-y-1.5">
              {shown.map((r) => {
                const st = STATUS[r.status];
                return (
                  <li key={r.student_id} className="flex items-center gap-3 rounded-2xl bg-[#FAF8FC] p-3 dark:bg-[#16161A]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ color: st.c, background: `color-mix(in srgb, ${st.c} 12%, transparent)` }}>
                      <st.icon size={19} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-black text-[#1A1033] dark:text-white">{r.full_name}</span>
                      <span className="block truncate text-[11.5px] font-bold text-[#8A8A99]">
                        {r.phone || "—"}
                        {r.scanned_at ? ` · ${fmtTime(r.scanned_at)}${r.method === "manual" ? " (يدوي)" : ""}` : ""}
                      </span>
                    </span>
                    <span className="flex shrink-0 gap-1">
                      {(["present", "late", "absent"] as const).map((k) => (
                        <button
                          key={k}
                          disabled={busy === r.student_id}
                          onClick={() => setStatus(r, k)}
                          title={STATUS[k].label}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[11px] font-black transition-colors disabled:opacity-50"
                          style={r.status === k ? { background: STATUS[k].c, color: "#fff" } : { background: "transparent", color: "#A1A1AA", boxShadow: "inset 0 0 0 1px rgba(161,161,170,.35)" }}
                        >
                          {k === "present" ? "ح" : k === "late" ? "م" : "غ"}
                        </button>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </motion.aside>
    </motion.div>
  );
}

/* ───────────── الصفحة ───────────── */
export function InstructorAttendance() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [centerByGrade, setCenterByGrade] = useState<Record<string, number>>({});
  const [grade, setGrade] = useState("all");
  const [form, setForm] = useState<{ open: boolean; edit: Session | null }>({ open: false, edit: null });
  const [qr, setQr] = useState<Session | null>(null);
  const [report, setReport] = useState<Session | null>(null);
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    const { data } = await supabase.from("attendance_sessions").select("id,title,grade,opens_at,closes_at,late_after_minutes,rotate_seconds,is_cancelled,created_at").order("opens_at", { ascending: false }).limit(200);
    const list = (data as Session[]) || [];
    setSessions(list);
    if (list.length) {
      const { data: recs } = await supabase.from("attendance_records").select("session_id").in("session_id", list.map((s) => s.id));
      const m: Record<string, number> = {};
      (recs || []).forEach((r: any) => (m[r.session_id] = (m[r.session_id] || 0) + 1));
      setCounts(m);
    }
  }, []);

  useEffect(() => {
    load();
    supabase
      .from("students")
      .select("grade")
      .eq("type", "center")
      .then(({ data }) => {
        const m: Record<string, number> = {};
        (data || []).forEach((s: any) => (m[s.grade] = (m[s.grade] || 0) + 1));
        setCenterByGrade(m);
      });
    const t = setInterval(() => tick((x) => x + 1), 30_000); // تحديث حالة الحصص (مفتوحة/انتهت)
    return () => clearInterval(t);
  }, [load]);

  const remove = async (s: Session) => {
    if (!window.confirm(`تمسح "${s.title}"؟ هيتمسح معاها كشف الحضور بتاعها.`)) return;
    const { error } = await supabase.from("attendance_sessions").delete().eq("id", s.id);
    if (error) return toast.error("مقدرناش نمسح");
    toast.success("اتمسحت الحصة");
    load();
  };
  const toggleCancel = async (s: Session) => {
    const { error } = await supabase.from("attendance_sessions").update({ is_cancelled: !s.is_cancelled }).eq("id", s.id);
    if (error) return toast.error("حصل خطأ");
    load();
  };

  const filtered = (sessions || []).filter((s) => grade === "all" || s.grade === grade);
  const openNow = filtered.filter((s) => phaseOf(s) === "open");
  const totalCenter = Object.values(centerByGrade).reduce((a, b) => a + b, 0);

  return (
    <DashboardLayout type="instructor" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>
      <div dir="rtl" className="min-h-screen bg-white pb-16 dark:bg-[#09090B]">
        <div className="relative mx-4 mt-4 overflow-hidden rounded-[24px] bg-gradient-to-r from-[#4E18BF] to-[#7A45F0] px-4 py-5 text-white shadow-lg sm:mx-6 sm:mt-6 sm:rounded-[28px] sm:px-6 sm:py-6 lg:px-8">
          <HeaderDoodles />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 sm:h-12 sm:w-12 sm:rounded-2xl">
                <CalendarCheck size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-black sm:text-2xl lg:text-3xl">الحضور والغياب</h1>
                <p className="mt-0.5 text-xs text-white/70 sm:text-sm">حصص السنتر بكود QR — {totalCenter} طالب سنتر</p>
              </div>
            </div>
            <button onClick={() => setForm({ open: true, edit: null })} className="flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-black text-[#6323e6] shadow-sm active:scale-[.98]">
              <Plus size={18} /> حصة جديدة
            </button>
          </div>
        </div>

        <div className="mx-4 mt-5 sm:mx-6">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {[{ k: "all", l: "كل الصفوف" }, ...GRADES.map((g) => ({ k: g, l: shortGrade(g) }))].map((g) => (
              <button
                key={g.k}
                onClick={() => setGrade(g.k)}
                className={`h-10 shrink-0 rounded-full px-4 text-[13px] font-black transition-colors ${grade === g.k ? "bg-[#6323e6] text-white" : "bg-[#F2EEFB] text-[#6323e6] dark:bg-[#18181C] dark:text-[#D4D4DC]"}`}
              >
                {g.l}
                {g.k !== "all" && centerByGrade[g.k] ? <span className="mr-1.5 opacity-60">{centerByGrade[g.k]}</span> : null}
              </button>
            ))}
          </div>

          {openNow.length > 0 && (
            <div className="mt-4 space-y-2">
              {openNow.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-[22px] bg-[#16A34A] p-4 text-white">
                  <span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70" /><span className="relative inline-flex h-3 w-3 rounded-full bg-white" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-black">مفتوحة دلوقتي: {s.title}</p>
                    <p className="text-[12.5px] font-bold text-white/80">{shortGrade(s.grade)} · سجّل {counts[s.id] || 0} من {centerByGrade[s.grade] || 0} · بتقفل {fmtTime(s.closes_at)}</p>
                  </div>
                  <button onClick={() => setQr(s)} className="flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-black text-[#15803D]"><QrCode size={16} /> اعرض الكود</button>
                </div>
              ))}
            </div>
          )}

          {!sessions ? (
            <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#6323e6]" /></div>
          ) : filtered.length === 0 ? (
            <div className="mt-6 rounded-[24px] border border-dashed border-[#DFDAEC] px-6 py-14 text-center dark:border-[#2A2A30]">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-white"><QrCode size={26} /></span>
              <p className="mt-4 text-[17px] font-black text-[#1A1033] dark:text-white">لسه مفيش حصص</p>
              <p className="mt-1 text-[13px] font-bold text-[#8A8A99]">اعمل حصة، اختار الصف والمعاد، واعرض الكود على شاشة السنتر.</p>
              <button onClick={() => setForm({ open: true, edit: null })} className="mx-auto mt-5 flex h-11 items-center gap-2 rounded-full bg-[#6323e6] px-5 text-[14px] font-black text-white"><Plus size={18} /> حصة جديدة</button>
            </div>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {filtered.map((s) => {
                const ph = phaseOf(s);
                const P = PHASE[ph];
                const n = counts[s.id] || 0;
                const of = centerByGrade[s.grade] || 0;
                const pct = of ? Math.round((n / of) * 100) : 0;
                return (
                  <div key={s.id} className="rounded-[22px] border border-[#EDEAF3] bg-white p-4 dark:border-[#232327] dark:bg-[#141417]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[15.5px] font-black text-[#1A1033] dark:text-white">{s.title}</p>
                        <p className="mt-0.5 text-[12px] font-bold text-[#8A8A99]">{shortGrade(s.grade)} · {fmtDay(s.opens_at)}</p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black" style={{ color: P.c, background: `color-mix(in srgb, ${P.c} 11%, transparent)` }}>
                        <P.icon size={12} /> {P.label}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-3 text-[12px] font-bold text-[#6B6480] dark:text-[#A1A1AA]">
                      <span className="flex items-center gap-1"><Clock3 size={13} /> {fmtTime(s.opens_at)} – {fmtTime(s.closes_at)}</span>
                      <span className="flex items-center gap-1"><RefreshCw size={12} /> {s.rotate_seconds ? `${s.rotate_seconds}ث` : "ثابت"}</span>
                    </div>
                    <div className="mt-3">
                      <div className="mb-1 flex items-center justify-between text-[12px] font-black">
                        <span className="flex items-center gap-1 text-[#1A1033] dark:text-white"><Users size={13} /> حضر {n} من {of}</span>
                        <span className="text-[#6323e6] dark:text-[#BB9FFB]">{pct}%</span>
                      </div>
                      <div className="h-[6px] overflow-hidden rounded-full bg-[#F1ECF7] dark:bg-[#24222B]">
                        <div className="h-full rounded-full bg-[#6323e6] dark:bg-[#6323E6]" style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-1.5">
                      <button onClick={() => setQr(s)} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#6323e6] text-[13px] font-black text-white"><QrCode size={16} /> الكود</button>
                      <button onClick={() => setReport(s)} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F2EEFB] text-[13px] font-black text-[#6323e6] dark:bg-white/8 dark:text-white"><Users size={16} /> الكشف</button>
                      <button onClick={() => setForm({ open: true, edit: s })} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-white" title="تعديل"><Pencil size={15} /></button>
                      <button onClick={() => toggleCancel(s)} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-white" title={s.is_cancelled ? "رجّع الحصة" : "إلغاء الحصة"}><Ban size={15} /></button>
                      <button onClick={() => remove(s)} className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400" title="مسح"><Trash2 size={15} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {form.open && <SessionForm key="form" initial={form.edit} onClose={() => setForm({ open: false, edit: null })} onSaved={() => { setForm({ open: false, edit: null }); load(); }} />}
        {qr && <QrScreen key="qr" session={qr} onClose={() => { setQr(null); load(); }} />}
        {report && <ReportPanel key="rep" session={report} onClose={() => { setReport(null); load(); }} />}
      </AnimatePresence>
    </DashboardLayout>
  );
}

export default InstructorAttendance;
