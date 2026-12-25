/**
 * شحن المحافظ: يدوّر على الطالب بالاسم أو الموبايل أو رقم المحفظة، يشحنله المبلغ، ويبلّغه على واتساب.
 * وتحت: كل الحركات، وسعر السنتر لكل كورس.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowDownBold, PiArrowUpBold, PiCheckBold, PiMagnifyingGlassBold, PiMinusBold, PiPlusBold, PiSealCheckFill, PiUserFocusBold, PiWhatsappLogoFill, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { match, pages, short, useStudents, type Stu } from "@/features/instructor/layout/students";
import { money, pretty, type Move } from "@/features/wallet/store";
import { moveName } from "@/features/wallet/WalletPage";

type W = { student_id: number; number: string; balance: number; center_ok: boolean };
type M = Move & { student_id: number };
type C = { id: string; title: string; price: number | null; is_free: boolean; center_price: number | null };
const SUMS = [50, 100, 200, 300, 500], WAYS = ["فودافون كاش", "إنستاباي", "كاش في السنتر"];
const ERR: Record<string, string> = { not_enough: "رصيد الطالب أقل من المبلغ ده", need_note: "اكتب سبب الخصم", bad_amount: "المبلغ مش مظبوط", not_allowed: "الحساب ده مش مسموحله يشحن", no_student: "الطالب ده مش موجود" };
const digits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").slice(0, 5);
const when = (d: string) => new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const uid = () => crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));

function Desk({ s, w, onDone, onClose }: { s: Stu; w: W; onDone: (balance: number) => void; onClose: () => void }) {
  const navigate = useNavigate();
  const [sum, setSum] = useState(""), [way, setWay] = useState(WAYS[0]), [note, setNote] = useState(""), [cut, setCut] = useState(false), [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState<{ n: number; now: number } | null>(null), key = useRef(uid());
  const n = Number(sum) || 0, center = s.type === "center", after = w.balance + (cut ? -n : n), first = s.full_name.trim().split(/\s+/)[0];
  const ready = n > 0 && !busy && (!cut || (after >= 0 && !!note.trim()));
  const send = async () => {
    if (!ready) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("wallet_charge", { p_student: s.id, p_amount: cut ? -n : n, p_method: cut ? null : way, p_note: note.trim() || null, p_key: key.current });
    setBusy(false);
    // لو النت قطع بنسيب نفس المفتاح، فلو داس تاني مش هيتشحن مرتين
    if (error) return void toast.error("معرفناش نوصل لقاعدة البيانات. دوس تاني، ومش هيتشحن مرتين.");
    key.current = uid();
    if (!data?.success) return void toast.error(ERR[data?.error] || "الشحن ماتمش");
    setPaid({ n: cut ? -n : n, now: Number(data.balance) }); setSum(""); setNote(""); onDone(Number(data.balance));
  };
  const confirm = async () => {
    const { data, error } = await supabase.rpc("wallet_center", { p_student: s.id, p_ok: !w.center_ok });
    if (error || !data) return void toast.error("ماتحفظتش، جرّب تاني");
    onDone(w.balance);
  };
  const tell = paid && `https://wa.me/2${s.phone.replace(/^\+?2(?=01)/, "")}?text=${encodeURIComponent(`أهلًا ${first}، محفظتك اتشحنت بـ ${money(paid.n)} جنيه.\nرصيدك دلوقتي ${money(paid.now)} جنيه، وتقدر تشترك في أي كورس من المنصة على طول.`)}`;
  return (
    <motion.section key={s.id} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.32, ease: [0.22, 0.8, 0.24, 1] }} className="iw-desk rounded-[28px] p-5 md:p-7" aria-label={`محفظة ${s.full_name}`}>
      <div className="flex items-start gap-3.5">
        <span className="flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-[20px] bg-[#EACD2C] text-[25px] font-black text-[#17112B]">{s.avatar_url ? <img src={s.avatar_url} alt="" className="h-full w-full object-cover" /> : s.full_name.trim()[0]}</span>
        <div className="min-w-0 flex-1"><button type="button" onClick={() => navigate(`/instructor/students/${s.id}`)} className="block max-w-full truncate text-right text-[21px] font-black leading-[1.5] hover:underline">{s.full_name}</button><p className="text-[15.5px] font-bold leading-[1.6]">{short(s.grade)}، {center ? "سنتر" : "أونلاين"}، <bdi dir="ltr" className="tabular-nums">{s.phone}</bdi></p></div>
        <button type="button" onClick={onClose} aria-label="اقفل" className="iw-x flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiXBold size={18} /></button>
      </div>
      <div className="mt-5 flex items-end justify-between gap-4"><span><span className="block text-[15.5px] font-bold">الرصيد</span><b className="block text-[clamp(44px,4vw,58px)] font-black leading-[1.15] tabular-nums">{money(w.balance)}<small className="mr-2 text-[18px]">جنيه</small></b></span><span className="text-left"><span className="block text-[15.5px] font-bold">رقم المحفظة</span><bdi dir="ltr" className="block text-[25px] font-black leading-[1.5] tracking-[.05em] tabular-nums">{pretty(w.number)}</bdi></span></div>
      {center && <button type="button" role="switch" aria-checked={w.center_ok} onClick={confirm} className={`mt-4 flex w-full items-center gap-3 rounded-[20px] p-3.5 text-right ${w.center_ok ? "bg-[#EACD2C] text-[#17112B]" : "iw-x"}`}><PiSealCheckFill size={27} className="shrink-0" /><span className="min-w-0 flex-1"><b className="block text-[16.5px] font-black leading-[1.5]">{w.center_ok ? "متأكدين إنه طالب سنتر" : "شفت وصل السنتر؟"}</b><span className="block text-[14.5px] font-bold leading-[1.6]">{w.center_ok ? "بيشترك بسعر السنتر. دوس لو عايز تلغيها." : "دوس عشان يقدر يشترك بسعر السنتر"}</span></span></button>}

      <div className="mt-5 flex gap-2" role="radiogroup" aria-label="نوع العملية">{([[false, "شحن", PiPlusBold], [true, "خصم", PiMinusBold]] as const).map(([k, t, I]) => <button key={t} type="button" role="radio" aria-checked={cut === k} onClick={() => { setCut(k); setPaid(null); }} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-[16.5px] font-black ${cut === k ? "bg-[#FFFFFF] text-[#17112B]" : "iw-x"}`}><I size={16} />{t}</button>)}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {SUMS.map((x) => <button key={x} type="button" aria-pressed={n === x} onClick={() => { setSum(String(x)); setPaid(null); }} className={`h-[52px] min-w-[58px] flex-1 rounded-[17px] text-[18px] font-black tabular-nums ${n === x ? "bg-[#EACD2C] text-[#17112B]" : "iw-x"}`}>{x}</button>)}
        <label className="iw-x flex h-[52px] min-w-[150px] flex-[3] items-center gap-2 rounded-[17px] px-4"><input inputMode="numeric" value={sum} onChange={(e) => { setSum(digits(e.target.value)); setPaid(null); }} placeholder="مبلغ تاني" aria-label="مبلغ تاني" className="is-raw h-full min-w-0 flex-1 bg-transparent text-[18px] font-black tabular-nums outline-none" /><span className="text-[15.5px] font-bold">جنيه</span></label>
      </div>
      {!cut && <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="دفع إزاي">{WAYS.map((x) => <button key={x} type="button" role="radio" aria-checked={way === x} onClick={() => setWay(x)} className={`h-11 rounded-full px-4 text-[15.5px] font-extrabold ${way === x ? "bg-[#FFFFFF] text-[#17112B]" : "iw-x"}`}>{x}</button>)}</div>}
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={cut ? "سبب الخصم، والطالب هيشوفه" : "ملاحظة لو عايز، والطالب هيشوفها"} aria-label={cut ? "سبب الخصم" : "ملاحظة"} className="is-raw iw-x mt-3 h-[52px] w-full rounded-[17px] px-4 text-[16px] font-bold outline-none" />
      <button type="button" disabled={!ready} onClick={send} className={`mt-4 flex h-[60px] w-full items-center justify-center gap-2 rounded-full text-[18.5px] font-black ${ready ? "bg-[#EACD2C] text-[#17112B]" : "iw-x"}`}>{busy ? "ثانية واحدة" : !n ? "اختار المبلغ" : cut && after < 0 ? "المبلغ أكبر من رصيده" : cut && !note.trim() ? "اكتب سبب الخصم" : <>{cut ? "اخصم" : "اشحن"} {money(n)} جنيه، ويبقى معاه {money(after)}</>}</button>
      <AnimatePresence>{paid && <motion.div role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden"><div className="mt-3 flex flex-wrap items-center gap-3 rounded-[20px] bg-[#FFFFFF] p-3.5 text-[#17112B]"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#157A4C] text-white"><PiCheckBold size={19} /></span><b className="min-w-[130px] flex-1 text-[16.5px] font-black leading-[1.6]">{paid.n > 0 ? `اتشحن ${money(paid.n)} جنيه لـ ${first}` : `اتخصم ${money(-paid.n)} جنيه`}</b>{paid.n > 0 && tell && <a href={tell} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center gap-2 rounded-full bg-[#17112B] px-4 text-[15.5px] font-black text-white"><PiWhatsappLogoFill size={21} /> بلّغه</a>}</div></motion.div>}</AnimatePresence>
    </motion.section>
  );
}

function Prices() {
  const [rows, setRows] = useState<C[] | null>(null), [edit, setEdit] = useState<Record<string, string>>({});
  useEffect(() => { supabase.from("courses").select("id, title, price, is_free, center_price").order("created_at", { ascending: false }).then(({ data }) => setRows(((data || []) as C[]).filter((c) => !c.is_free))); }, []);
  const save = async (c: C) => {
    const v = Number(edit[c.id]) || null;
    const { data, error } = await supabase.from("courses").update({ center_price: v }).eq("id", c.id).select("id");
    if (error || !data?.length) return void toast.error("السعر ماتحفظش");
    setRows((r) => (r || []).map((x) => (x.id === c.id ? { ...x, center_price: v } : x))); setEdit(({ [c.id]: _, ...r }) => r); toast.success("السعر اتحفظ");
  };
  if (!rows?.length) return null;
  return (
    <section className="iw-card rounded-[28px] p-5 md:p-6">
      <h2 className="text-[23px] font-black leading-[1.5]">سعر السنتر</h2><p className="is-m text-[15.5px] font-bold leading-[1.7]">الطالب المتأكدين منه بيدفع السعر ده من محفظته</p>
      <ul className="mt-2">{rows.map((c) => { const v = edit[c.id] ?? (c.center_price ? String(c.center_price) : ""), dirty = edit[c.id] !== undefined && edit[c.id] !== (c.center_price ? String(c.center_price) : ""); return (
        <li key={c.id} className="iw-line flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5"><span className="min-w-[160px] flex-1"><b className="block text-[17px] font-black leading-[1.6]">{c.title}</b><span className="is-m text-[15px] font-bold">أونلاين {money(Number(c.price || 0))} جنيه</span></span>
          <form onSubmit={(e) => { e.preventDefault(); if (dirty) save(c); }} className="flex items-center gap-2"><label className="iw-in flex h-12 w-[164px] items-center gap-2 rounded-[16px] px-3.5"><input inputMode="numeric" value={v} onChange={(e) => setEdit({ ...edit, [c.id]: digits(e.target.value) })} placeholder="مش محدد" aria-label={`سعر السنتر لـ ${c.title}`} className="is-raw h-full w-full min-w-0 bg-transparent text-[17px] font-black tabular-nums outline-none" /><span className="is-m text-[14.5px] font-bold">جنيه</span></label><button type="submit" disabled={!dirty} className={`h-12 rounded-full px-5 text-[16px] font-black ${dirty ? "bg-[#6323E6] text-white" : "iw-off"}`}>احفظ</button></form></li>); })}</ul>
    </section>
  );
}

export default function InstructorWallets() {
  const all = useStudents(), [params, setParams] = useSearchParams();
  const [ws, setWs] = useState<Map<number, W> | null>(null), [moves, setMoves] = useState<M[] | null>(null), [off, setOff] = useState(false);
  const [q, setQ] = useState(""), [only, setOnly] = useState<"all" | "has" | "check">("all"), [kind, setKind] = useState<"" | "charge" | "buy" | "take">(""), [more, setMore] = useState(20);
  const at = Number(params.get("student")) || 0, desk = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => {
    try {
      const w = await pages<W>((a, b) => supabase.from("wallets").select("student_id, number, balance, center_ok").order("student_id").range(a, b));
      setWs(new Map(w.map((x) => [Number(x.student_id), { ...x, balance: Number(x.balance) }]))); setOff(false);
      const { data } = await supabase.from("wallet_moves").select("id, student_id, kind, amount, balance_after, method, note, course_title, created_at").order("id", { ascending: false }).limit(300);
      setMoves((data || []) as M[]);
    } catch { setOff(true); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const open = (id: number) => { setParams(id ? { student: String(id) } : {}, { replace: true }); if (id && window.innerWidth < 1100) setTimeout(() => desk.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };

  const list = useMemo(() => (all || []).filter((s) => { const w = ws?.get(s.id); return (only === "all" || (only === "has" ? (w?.balance || 0) > 0 : s.type === "center" && !w?.center_ok)) && match(s, q, w?.number); }).sort((a, b) => (ws?.get(b.id)?.balance || 0) - (ws?.get(a.id)?.balance || 0) || a.full_name.localeCompare(b.full_name, "ar")), [all, ws, q, only]);
  const names = useMemo(() => new Map((all || []).map((s) => [s.id, s.full_name])), [all]);
  const picked = all?.find((s) => s.id === at), pw = ws?.get(at), log = (moves || []).filter((m) => !kind || m.kind === kind);
  const day = new Date().toDateString(), today = (moves || []).filter((m) => m.kind === "charge" && new Date(m.created_at).toDateString() === day).reduce((n, m) => n + Number(m.amount), 0), total = ws ? [...ws.values()].reduce((n, w) => n + w.balance, 0) : 0;
  const chip = (on: boolean) => `h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-[15.5px] font-extrabold ${on ? "iw-on" : "iw-off"}`;

  return (
    <DashboardLayout type="instructor" sidebarOpen={false} setSidebarOpen={() => {}}>
      <div className="iw">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><h1 className="ip-h text-[clamp(27px,2.700vw,38px)] font-black leading-[1.5]">المحافظ</h1>{ws && <dl className="flex gap-7 md:gap-10">{([["اتشحن النهارده", today], ["في كل المحافظ", total]] as const).map(([k, v]) => <div key={k}><dt className="is-m text-[15px] font-bold">{k}</dt><dd className="text-[27px] font-black leading-[1.35] tabular-nums">{money(v)}<small className="mr-1.5 text-[15px]">جنيه</small></dd></div>)}</dl>}</header>
        {off ? <div className="iw-card rounded-[28px] px-6 py-16 text-center text-[20px] font-black leading-[1.8]">المحافظ لسه مش متفعّلة في قاعدة البيانات<button type="button" onClick={load} className="iw-on mx-auto mt-4 block h-12 rounded-full px-7 text-[16px]">جرّب تاني</button></div> : <>
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,470px)] min-[1100px]:gap-5">
            <section className="iw-card rounded-[28px] p-4 md:p-6">
              <label className="iw-in flex h-[60px] items-center gap-3 rounded-[20px] px-5"><PiMagnifyingGlassBold size={23} className="shrink-0" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="الاسم، الموبايل، أو رقم المحفظة" aria-label="دوّر على طالب" className="is-raw h-full min-w-0 flex-1 bg-transparent text-[18px] font-bold outline-none" />{q && <button type="button" onClick={() => setQ("")} aria-label="امسح"><PiXBold size={17} /></button>}</label>
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">{([["all", "الكل"], ["has", "معاهم رصيد"], ["check", "سنتر مستني تأكيد"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)} className={`${chip(only === k)} ${only === k ? "" : "iw-chip"}`}>{t}</button>)}</div>
              {!all || !ws ? <div aria-hidden className="mt-3 space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="iw-in h-[70px] animate-pulse rounded-[20px]" />)}</div>
                : !list.length ? <p className="py-14 text-center text-[18px] font-black">مفيش طالب مطابق</p>
                : <ul className="mt-2 max-h-[560px] overflow-y-auto max-[1099px]:max-h-[390px]">{list.slice(0, 80).map((s) => { const w = ws.get(s.id), on = s.id === at; return (
                  <li key={s.id}><button type="button" onClick={() => open(s.id)} aria-pressed={on} className={`iw-s flex w-full items-center gap-3 rounded-[20px] p-3 text-right ${on ? "iw-s--on" : ""}`}>
                    <span className="iw-av flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[16px] text-[19px] font-black">{s.avatar_url ? <img src={s.avatar_url} alt="" className="h-full w-full object-cover" /> : s.full_name.trim()[0]}</span>
                    <span className="min-w-0 flex-1"><b className="block truncate text-[17px] font-black leading-[1.6]">{s.full_name}</b><span className="iw-sm block truncate text-[14.5px] font-bold leading-[1.6]">{short(s.grade)}، {s.type === "center" ? "سنتر" : "أونلاين"}{w && <>، <bdi dir="ltr" className="tabular-nums">{pretty(w.number)}</bdi></>}</span></span>
                    <b className="shrink-0 text-[20px] font-black tabular-nums">{money(w?.balance || 0)}</b>
                  </button></li>); })}{list.length > 80 && <li className="is-m py-3 text-center text-[15px] font-bold">و{list.length - 80} كمان، اكتب الاسم عشان توصل أسرع</li>}</ul>}
            </section>
            <div ref={desk} className="scroll-mt-3 min-[1100px]:sticky min-[1100px]:top-2">{picked && pw ? <Desk key={picked.id} s={picked} w={pw} onDone={load} onClose={() => open(0)} /> : <div className="iw-desk flex flex-col items-center rounded-[28px] px-6 py-12 text-center min-[1100px]:py-24"><PiUserFocusBold size={62} className="text-[#EACD2C]" /><p className="mt-4 text-[21px] font-black leading-[1.7]">اختار الطالب اللي هتشحنله</p><p className="text-[16px] font-bold leading-[1.7]">اسمه أو رقم محفظته مكتوبين في رسالة الواتساب</p></div>}</div>
          </div>
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-5 min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,470px)]">
            <section className="iw-card rounded-[28px] p-4 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-[23px] font-black leading-[1.5]">الحركات</h2><div className="no-scrollbar flex gap-2 overflow-x-auto">{([["", "الكل"], ["charge", "شحن"], ["buy", "اشتراكات"], ["take", "خصم"]] as const).map(([k, t]) => <button key={t} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setMore(20); }} className={`${chip(kind === k)} ${kind === k ? "" : "iw-chip"}`}>{t}</button>)}</div></div>
              {moves && !log.length ? <p className="py-12 text-center text-[18px] font-black">لسه مفيش حركات هنا</p> : <ul className="mt-1">{log.slice(0, more).map((m) => { const up = Number(m.amount) > 0; return (
                <li key={m.id} className="iw-line flex items-center gap-3.5 py-3.5"><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] ${up ? "bg-[#EACD2C] text-[#17112B]" : "iw-av"}`}>{up ? <PiArrowDownBold size={19} /> : <PiArrowUpBold size={19} />}</span>
                  <span className="min-w-0 flex-1"><button type="button" onClick={() => { open(Number(m.student_id)); document.querySelector(".is-main")?.scrollTo({ top: 0, behavior: "smooth" }); }} className="block max-w-full truncate text-right text-[16.5px] font-black leading-[1.6] hover:underline">{names.get(Number(m.student_id)) || "طالب اتمسح"}</button><span className="is-m block text-[14.5px] font-bold leading-[1.6]">{moveName(m)}{m.method ? `، ${m.method}` : ""}{m.note ? `، ${m.note}` : ""}</span></span>
                  <span className="shrink-0 text-left"><bdi dir="ltr" className={`block text-[19px] font-black tabular-nums ${up ? "iw-up" : ""}`}>{up ? "+" : "−"}{money(Math.abs(Number(m.amount)))}</bdi><span className="is-m block text-[14px] font-bold">{when(m.created_at)}</span></span></li>); })}</ul>}
              {log.length > more && <button type="button" onClick={() => setMore(more + 30)} className="iw-off iw-chip mt-3 h-12 w-full rounded-full text-[16px] font-black">كمان</button>}
            </section>
            <Prices />
          </div></>}
        <style>{`
          .iw-card { background: var(--card); } .iw-in, .iw-chip, .iw-av { background: var(--in); } .iw-av { color: var(--pri); } html.dark .iw-av { color: #EACD2C; } .iw-in:focus-within { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .iw-in:focus-within { box-shadow: inset 0 0 0 2.5px #EACD2C; } .iw input:focus-visible { outline: none !important; }
          .iw-on { background: #17112B; color: #FFFFFF; } html.dark .iw-on { background: #F5F5F7; color: #17112B; } .iw-off { background: var(--in); color: var(--t); } .iw-off:disabled { color: var(--m); }
          .iw-desk { background: #17112B; color: #FFFFFF; } html.dark .iw-desk { background: #1C1730; } .iw-x { background: #30294A; color: #FFFFFF; } html.dark .iw-x { background: #352E50; } button.iw-x:not(:disabled):hover { background: #423A61; } .iw .iw-desk input::placeholder { color: #D5D1E4 !important; } .iw-x:focus-within { box-shadow: inset 0 0 0 2.5px #EACD2C; }
          .iw-line + .iw-line { border-top: 1.5px solid var(--line); } .iw-s { transition: background-color .15s; } .iw-s:hover { background: var(--hov); } .iw-sm { color: var(--m); } .iw-s--on, .iw-s--on:hover { background: #EACD2C; color: #17112B; } .iw-s--on .iw-sm { color: #17112B; } .iw-s--on .iw-av { background: #FFFFFF; color: #17112B !important; } .iw-up { color: #0F7A4A; } html.dark .iw-up { color: #4ADE80; }
        `}</style>
      </div>
    </DashboardLayout>
  );
}
