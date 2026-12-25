import { DeskAttend } from "@/features/student/desk/Pages";
/**
 * حضوري: ملخص حضور طالب السنتر (حضر / اتأخر / غاب) وكل حصة بحالتها.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, ScanLine, CheckCircle2, Clock3, XCircle, Radio, CalendarClock, Wifi } from "lucide-react";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { KTitle } from "@/components/ui/KTitle";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";

type Row = { id: string; title: string; opens_at: string; closes_at: string; scanned_at: string | null; status: "present" | "late" | "absent" | "open" | "upcoming" };
type Data = { center: boolean; sessions?: Row[]; present?: number; late?: number; absent?: number };

const STATUS: Record<Row["status"], { label: string; c: string; icon: typeof CheckCircle2 }> = {
  present: { label: "حاضر", c: "#16A34A", icon: CheckCircle2 },
  late: { label: "متأخر", c: "#D97706", icon: Clock3 },
  absent: { label: "غايب", c: "#DC2626", icon: XCircle },
  open: { label: "مفتوح دلوقتي", c: "#6323e6", icon: Radio },
  upcoming: { label: "قادمة", c: "#64748B", icon: CalendarClock },
};

const FILTERS = [
  { key: "all", label: "الكل" },
  { key: "present", label: "حضرت" },
  { key: "late", label: "اتأخرت" },
  { key: "absent", label: "غبت" },
] as const;

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" });

export default function MyAttendancePage() {
  const navigate = useNavigate();
  const { user } = useApp();
  const [data, setData] = useState<Data | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");

  useEffect(() => {
    let alive = true;
    supabase.rpc("my_attendance").then(({ data: d }) => {
      if (alive) setData((d as Data) || { center: false });
    });
    return () => {
      alive = false;
    };
  }, [user?.studentId]);

  const sessions = data?.sessions || [];
  const p = data?.present || 0;
  const l = data?.late || 0;
  const a = data?.absent || 0;
  const total = p + l + a;
  const pct = total ? Math.round(((p + l) / total) * 100) : 0;
  const open = sessions.find((s) => s.status === "open");
  const shown = useMemo(() => (filter === "all" ? sessions : sessions.filter((s) => s.status === filter)), [sessions, filter]);
  const isCenter = data ? data.center : user?.studyType === "center";

  const R = 34;
  const C = 2 * Math.PI * R;
  const ringColor = pct >= 85 ? "#16A34A" : pct >= 65 ? "#D97706" : "#DC2626";

  return (
    <StudentLayout title="حضوري">
      <DeskAttend list={sessions as any} p={p} l={l} a={a} center={!!isCenter} ready={!!data} />
      <div className="web:hidden md:hidden">
      <main className="flex-1 md:overflow-y-auto">
        <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-8">
          <div className="page-band relative mb-6 flex items-center justify-between gap-4 overflow-hidden rounded-2xl bg-[#6323e6] px-4 py-5 sm:mb-8 sm:rounded-3xl sm:px-6 sm:py-6 md:px-8 md:py-7">
            <div className="relative z-10 text-right">
              <h1 className="mb-1 text-lg font-black text-white sm:text-2xl md:text-3xl lg:text-4xl"><span className="pb-k md:hidden">حضـــوري</span></h1>
              <p className="text-[11px] text-white sm:text-sm lg:text-base">حضورك وغيابك في حصص السنتر</p>
            </div>
            <div data-sym="At" data-num="85" className="page-band-icon relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 sm:h-11 sm:w-11 sm:rounded-2xl">
              <CalendarCheck className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </div>
          </div>

          {!data ? (
            <div className="page-band-overlap space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="ma-card h-24 animate-pulse rounded-[22px]" />
              ))}
            </div>
          ) : !isCenter ? (
            <div className="page-band-overlap ma-card mx-auto max-w-lg rounded-[24px] px-6 py-8 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EEFB] text-[#6323e6] dark:bg-white/8 dark:text-[#E2D5FF]">
                <Wifi size={26} />
              </span>
              <p className="ma-val mt-4 text-[17px] font-black">حسابك أونلاين</p>
              <p className="ma-muted mt-1.5 text-[13px] font-bold leading-relaxed">تسجيل الحضور بالـ QR لطلاب السنتر بس. متابعتك بتتحسب من مشاهدتك للدروس وحلّك للامتحانات.</p>
            </div>
          ) : (
            <div className="page-band-overlap mx-auto max-w-3xl space-y-3">
              {/* الملخص */}
              <section className="ma-card rounded-[24px] p-4 sm:p-5">
                <div className="flex items-center gap-4">
                  <span className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center">
                    <svg viewBox="0 0 84 84" className="absolute inset-0 -rotate-90">
                      <circle cx="42" cy="42" r={R} fill="none" className="ma-ring-bg" strokeWidth="8" />
                      <circle
                        cx="42" cy="42" r={R} fill="none" stroke={total ? ringColor : "transparent"} strokeWidth="8" strokeLinecap="round"
                        strokeDasharray={C} strokeDashoffset={C - (C * pct) / 100}
                        style={{ transition: "stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)" }}
                      />
                    </svg>
                    <span className="ma-val text-[20px] font-black tabular-nums">{total ? `${pct}%` : "—"}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="ma-val text-[17px] font-black"><KTitle text="نسبة حضورك" /></p>
                    <p className="ma-muted mt-0.5 text-[12.5px] font-bold">
                      {total ? `حضرت ${p + l} من ${total} حصة` : "لسه مفيش حصص خلصت"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { k: "present", n: p, label: "حضرت" },
                    { k: "late", n: l, label: "اتأخرت" },
                    { k: "absent", n: a, label: "غبت" },
                  ].map((t) => (
                    <div key={t.k} className="ma-stat rounded-[16px] px-2 py-3 text-center" style={{ ["--c" as string]: STATUS[t.k as Row["status"]].c }}>
                      <p className="ma-stat-n text-[22px] font-black leading-none tabular-nums">{t.n}</p>
                      <p className="ma-muted mt-1.5 text-[11.5px] font-black">{t.label}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* زرار التسجيل */}
              <button
                onClick={() => navigate("/attendance/scan")}
                className={`flex w-full items-center gap-3 rounded-[22px] p-4 text-right text-white active:scale-[.99] transition-transform ${open ? "ma-live" : "bg-[#6323e6] dark:bg-[#290A70]"}`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-white/15">
                  <ScanLine size={24} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15.5px] font-black">{open ? `الحضور مفتوح: ${open.title}` : "سجّل حضورك"}</span>
                  <span className="block text-[12px] font-bold text-white/75">
                    {open ? `بيقفل الساعة ${fmtTime(open.closes_at)} — امسح الكود دلوقتي` : "افتح الكاميرا وامسح كود الحصة في السنتر"}
                  </span>
                </span>
              </button>

              {/* السجل */}
              <section className="ma-card rounded-[24px] p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="ma-val text-[17px] font-black"><KTitle text="سجل الحصص" /></h3>
                  <span className="ma-muted text-[12px] font-bold">{sessions.length} حصة</span>
                </div>
                <div className="no-scrollbar -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1">
                  {FILTERS.map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setFilter(f.key)}
                      className={`h-9 shrink-0 rounded-full px-4 text-[12.5px] font-black transition-colors ${filter === f.key ? "bg-[#6323e6] text-white" : "ma-chip"}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {shown.length === 0 ? (
                  <p className="ma-muted py-8 text-center text-[13px] font-bold">
                    {sessions.length ? "مفيش حصص هنا" : "لسه مفيش حصص — أول ما المدرس يفتح حصة هتظهر هنا"}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {shown.map((s) => {
                      const st = STATUS[s.status];
                      const Icon = st.icon;
                      return (
                        <li key={s.id} className="ma-row flex items-center gap-3 rounded-[18px] p-3">
                          <span className="ma-ico flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]" style={{ ["--c" as string]: st.c }}>
                            <Icon size={20} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="ma-val block truncate text-[14px] font-black">{s.title}</span>
                            <span className="ma-muted block truncate text-[11.5px] font-bold">
                              {fmtDay(s.opens_at)} · {s.scanned_at ? `سجّلت ${fmtTime(s.scanned_at)}` : `${fmtTime(s.opens_at)} – ${fmtTime(s.closes_at)}`}
                            </span>
                          </span>
                          <span className="ma-badge shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black" style={{ ["--c" as string]: st.c }}>
                            {st.label}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      </main>

      <style>{`
        .ma-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; }
        html.dark .ma-card { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
        .ma-val { color: #1A1033; } html.dark .ma-val { color: #F5F3F7; }
        .ma-muted { color: #74747C; } html.dark .ma-muted { color: #8E8E98; }
        .ma-ring-bg { stroke: #F2F2F3; } html.dark .ma-ring-bg { stroke: #24222B; }
        .ma-stat { background: #F6F6F7; } html.dark .ma-stat { background: #1D1D21; }
        .ma-stat-n { color: var(--c); } html.dark .ma-stat-n { color: color-mix(in srgb, var(--c) 65%, white); }
        .ma-chip { background: #F2F2F3; color: #6323e6; } html.dark .ma-chip { background: #1F1F24; color: #D4D4DC; }
        .ma-row { background: #F6F6F7; } html.dark .ma-row { background: #1A1A1E; }
        .ma-ico { color: var(--c); background: #FFFFFF; }
        html.dark .ma-ico { color: color-mix(in srgb, var(--c) 60%, white); background: #26262B; }
        .ma-badge { color: var(--c); background: transparent; }
        html.dark .ma-badge { color: color-mix(in srgb, var(--c) 60%, white); }
        .ma-live { background: #15803D; }
      `}</style>
      </div>
    </StudentLayout>
  );
}
