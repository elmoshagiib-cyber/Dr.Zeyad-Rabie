/** الاشتراكات: مين مشترك في إيه وبيخلص إمتى، والتجديد والوقف من نفس المكان */
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { PiArrowsClockwiseBold, PiDownloadSimpleBold, PiPauseBold, PiPlayBold, PiPlusBold, PiUserBold, PiWhatsappLogoBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { match, useStudents, type Stu } from "@/features/instructor/layout/students";
import { daysLeft, leftText, live, paid, useCore, type Course, type Sub } from "@/features/instructor/ui/data";
import { ask, Btn, Card, dmy, Empty, Fail, GRADES, num, Page, Pick, saveCsv, Search, shortG, Stats, Table, Tag, wa, Who } from "@/features/instructor/ui/kit";
import { stopSub, SubSheet } from "@/features/instructor/ui/SubSheet";

type P = { student_id: number; course_id: string; amount: number; payment_method: string; subscription_code: string | null; created_at: string; notes: string | null };
type Row = Sub & { s: Stu; c?: Course; p?: P; left: number; cash: boolean };
type F = "live" | "ending" | "over" | "free" | "off";
export const wayName = (m?: string | null, code?: string | null) => (code ? "كود" : m === "wallet" ? "المحفظة" : m === "instapay" ? "إنستاباي" : m === "vodafone_cash" ? "فودافون كاش" : "");

export function InstructorSubscriptions() {
  const go = useNavigate(), [url, setUrl] = useSearchParams(), all = useStudents(), { d, bad } = useCore();
  const [pays, setPays] = useState<P[] | null>(null), [q, setQ] = useState(""), [add, setAdd] = useState<true | Row | null>(null), [n, setN] = useState(0);
  const f = (url.get("f") || "live") as F, course = url.get("c") || "", grade = url.get("g") || "";
  const put = (k: string, v: string) => { const p = new URLSearchParams(url); if (v) p.set(k, v); else p.delete(k); setUrl(p, { replace: true }); };
  useEffect(() => { supabase.from("subscription_payments").select("id, student_id, course_id, amount, payment_method, subscription_code, created_at, notes").eq("payment_status", "verified").order("id", { ascending: false }).limit(1000).then(({ data }) => setPays((data || []) as P[])); }, [n]);
  const rows = useMemo<Row[]>(() => {
    if (!d || !all) return [];
    const s = new Map(all.map((x) => [x.id, x])), c = new Map(d.courses.map((x) => [x.id, x])), p = new Map<string, P>();
    (pays || []).forEach((x) => { const k = `${x.student_id}:${x.course_id}`; if (!p.has(k)) p.set(k, x); });
    return d.subs.filter((x) => s.has(x.student_id)).map((x) => ({ ...x, s: s.get(x.student_id)!, c: c.get(x.course_id), p: p.get(`${x.student_id}:${x.course_id}`), left: daysLeft(x), cash: paid(x, c.get(x.course_id)) }));
  }, [d, all, pays]);
  const is: Record<F, (r: Row) => boolean> = { live: (r) => r.cash && live(r), ending: (r) => r.cash && r.active && r.left >= 0 && r.left <= 7, over: (r) => r.cash && r.active && r.left < 0, free: (r) => !r.cash && live(r), off: (r) => !r.active };
  const base = rows.filter((r) => (!course || r.course_id === course) && (!grade || r.s.grade === grade)), show = base.filter((r) => is[f](r) && (!q.trim() || match(r.s, q) || (r.p?.subscription_code || "").toLowerCase().includes(q.trim().toLowerCase())));
  const stat = (k: F, t: string, s: string, hot?: boolean) => { const v = base.filter(is[k]).length; return { k: t, v: num(v), s, on: f === k, go: () => put("f", k), hot: hot && v > 0 && f !== k }; };
  const say = (r: Row) => window.open(wa(r.s.phone, r.left < 0 ? `السلام عليكم ${r.s.full_name.split(" ")[0]}، اشتراكك في «${r.c?.title}» خلص. تحب تجدد؟` : r.left <= 7 ? `السلام عليكم ${r.s.full_name.split(" ")[0]}، اشتراكك في «${r.c?.title}» قرب يخلص. تحب تجدد؟` : ""), "_blank");
  if (bad) return <Page title="الاشتراكات"><Card><Fail again={() => location.reload()} /></Card></Page>;
  return (
    <Page title="الاشتراكات" side={<><Btn tone="pri" I={PiPlusBold} onClick={() => setAdd(true)}>اشتراك لطالب</Btn><Btn I={PiDownloadSimpleBold} disabled={!show.length} onClick={() => saveCsv("الاشتراكات", ["الطالب", "الموبايل", "الصف", "الكورس", "بدأ", "بيخلص", "دفع", "الطريقة", "الكود"], show.map((r) => [r.s.full_name, r.s.phone, r.s.grade, r.c?.title || "", dmy(r.created_at, true), r.expires_at ? dmy(r.expires_at, true) : "مفتوح", r.p?.amount || 0, wayName(r.p?.payment_method, r.p?.subscription_code), r.p?.subscription_code || ""]))}>إكسل</Btn></>}>
      <Stats busy={!d || !all} items={[stat("live", "شغالة", "بفلوس"), stat("ending", "بتخلص", "الأسبوع ده", true), stat("over", "خلصت", "ولسه ماجددوش", true), stat("free", "المجاني", "كل اللي فيه"), stat("off", "موقوفة", "وقفتها بإيدك")]} />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2.5"><Search value={q} onChange={setQ} ph="الطالب أو الموبايل أو الكود" className="min-w-[220px] flex-1 max-md:basis-full" /><Pick label="الكورس" value={course} onChange={(v) => put("c", v)} items={[["", "كل الكورسات"], ...(d?.courses || []).map((c) => [c.id, c.title] as [string, string])]} className="max-w-[220px] max-md:max-w-none max-md:flex-1" /><Pick label="الصف" value={grade} onChange={(v) => put("g", v)} items={[["", "كل الصفوف"], ...GRADES.map((g) => [g, shortG(g)] as [string, string])]} className="max-md:flex-1" /></div>
        <Table busy={!d || !all} rows={show} id={(r) => r.id} go={(r) => go(`/instructor/students/${r.student_id}`)} first={f === "ending" ? { i: 3, up: true } : undefined}
          empty={<Empty t={q || course || grade ? "مفيش اشتراك كده" : f === "ending" ? "مفيش اشتراك هيخلص الأسبوع ده" : f === "over" ? "مفيش اشتراك خلصان" : "مفيش اشتراكات هنا"} />}
          cols={[
            { h: "الطالب", w: "minmax(170px,1.5fr)", by: (r) => r.s.full_name, cell: (r) => <Who name={r.s.full_name} pic={r.s.avatar_url} sub={<bdi dir="ltr">{r.s.phone}</bdi>} /> },
            { h: "الكورس", w: "minmax(120px,1.3fr)", sm: "bit", by: (r) => r.c?.title || "", cell: (r) => <span className="block truncate">{r.c?.title || "كورس اتمسح"}</span> },
            { h: "بدأ", w: "minmax(90px,.8fr)", min: "xl", sm: "hide", by: (r) => +new Date(r.created_at), cell: (r) => <span className="is-m">{dmy(r.created_at)}</span> },
            { h: "بيخلص", w: "minmax(100px,.9fr)", sm: "bit", by: (r) => (r.left === Infinity ? 1e9 : r.left), cell: (r) => (!r.active ? <Tag>موقوف</Tag> : <Tag tone={r.left < 0 ? "bad" : r.left <= 7 ? "warn" : "good"}>{r.left < 0 ? `خلص ${dmy(r.expires_at)}` : leftText(r.left)}</Tag>) },
            { h: "دفع", w: "minmax(100px,.9fr)", min: "lg", sm: "bit", by: (r) => Number(r.p?.amount || 0), cell: (r) => (r.cash && r.p ? <span><b className="font-black tabular-nums">{num(Number(r.p.amount))}</b> جنيه<span className="is-m block text-[14px] max-md:inline max-md:mr-2">{wayName(r.p.payment_method, r.p.subscription_code)}</span></span> : <span className="is-m">{r.cash ? "من غير فاتورة" : "مجاني"}</span>) },
          ]}
          acts={[{ t: "جدّد", I: PiArrowsClockwiseBold, if: (r) => r.cash, go: (r) => setAdd(r) }, { t: "كلّمه على واتساب", I: PiWhatsappLogoBold, go: say }, { t: "افتح ملفه", I: PiUserBold, go: (r) => go(`/instructor/students/${r.student_id}`) }, { t: "وقّف الاشتراك", I: PiPauseBold, bad: true, if: (r) => r.active, go: async (r) => { if (await ask({ t: "توقف الاشتراك؟", s: `${r.s.full_name} مش هيقدر يفتح «${r.c?.title}» لحد ما ترجّعه.`, yes: "وقّفه", bad: true })) stopSub(r.id, false); } }, { t: "رجّعه يشتغل", I: PiPlayBold, if: (r) => !r.active, go: (r) => stopSub(r.id, true) }]} />
      </Card>
      <AnimatePresence>{add && <SubSheet student={add === true ? undefined : add.s} course={add === true ? undefined : add.course_id} onClose={() => setAdd(null)} onDone={() => setN((x) => x + 1)} />}</AnimatePresence>
    </Page>
  );
}
