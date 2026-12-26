import { DeskAttend } from "@/features/student/desk/Pages";
/**
 * حضوري: ملخص حضور طالب السنتر (حضر / اتأخر / غاب) وكل حصة بحالتها.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, ScanLine, CheckCircle2, Clock3, XCircle, Radio, CalendarClock, Wifi } from "lucide-react";
import StudentLayout from "@/features/student/layout/StudentLayout";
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
    </StudentLayout>
  );
}
