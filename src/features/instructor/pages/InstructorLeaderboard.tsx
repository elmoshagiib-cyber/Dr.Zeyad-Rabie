/** الأبطال عند المستر: ترتيب كل صف بنقطه ومستواه، ويدّي نقط هدية، ويخفي طالب من اللوحة */
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiEyeFill, PiEyeSlashFill, PiGiftFill, PiMagnifyingGlassBold, PiUserPlusBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { Face, LifeMedal } from "@/features/champions/bits";
import { call, isOff, LEVELS, levelOf, PART_NAMES, points, type AdminChamp } from "@/features/champions/store";
import { GRADES, Off, shortG, Stat, TeacherStyle } from "./InstructorForum";

const GIFTS = [10, 20, 50, 100], WHY = ["إجابة ممتازة في الحصة", "التزام", "مساعدة زمايله", "تحسّن واضح"];
type Kid = { id: number; name: string };
function Gift({ kid, onDone }: { kid: Kid; onDone: (ok: boolean) => void }) {
  const [n, setN] = useState(20), [why, setWhy] = useState(""), [busy, setBusy] = useState(false);
  const send = async () => { if (busy || !n) return; setBusy(true); const { error } = await supabase.from("champ_bonus").insert({ student_id: kid.id, points: Math.min(500, n), reason: why.trim() || null }); setBusy(false); if (error) return void toast.error("النقط ماتبعتتش. جرّب تاني"); toast.success(`${kid.name.split(" ")[0]} خد ${points(n)}`); onDone(true); };
  return (
    <motion.form initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 0.8, 0.24, 1] }} onSubmit={(e) => { e.preventDefault(); send(); }} className="w-full overflow-hidden"><div className="tc-in mt-1 flex flex-col gap-3 rounded-[24px] p-4 md:p-5">
      <span className="flex flex-wrap gap-2">{GIFTS.map((x) => <button key={x} type="button" aria-pressed={n === x} onClick={() => setN(x)} className={`h-12 min-w-[68px] rounded-full px-4 text-[18px] font-black tabular-nums ${n === x ? "tc-on" : "tc-card"}`}>{x}</button>)}<input inputMode="numeric" value={n || ""} onChange={(e) => setN(Math.min(500, Number(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, ""))))} aria-label="عدد النقط" className="is-raw tc-card h-12 w-[96px] rounded-full px-4 text-center text-[18px] font-black outline-none" /></span>
      <span className="flex flex-wrap gap-2">{WHY.map((x) => <button key={x} type="button" aria-pressed={why === x} onClick={() => setWhy(x)} className={`h-11 rounded-full px-4 text-[15.500px] font-extrabold ${why === x ? "tc-on" : "tc-card"}`}>{x}</button>)}</span>
      <span className="flex flex-wrap gap-2"><input value={why} maxLength={120} onChange={(e) => setWhy(e.target.value)} placeholder="السبب، والطالب هيشوفه" aria-label="السبب" className="is-raw tc-card h-[52px] min-w-[200px] flex-1 rounded-full px-5 text-[16.500px] font-bold outline-none" /><button type="submit" disabled={busy || !n} className="h-[52px] rounded-full bg-[#6323E6] px-8 text-[17px] font-black text-white">{busy ? "ثانية" : `ادّيله ${points(n)}`}</button><button type="button" onClick={() => onDone(false)} className="tc-card h-[52px] rounded-full px-6 text-[16.500px] font-black">إلغاء</button></span>
    </div></motion.form>
  );
}

export function InstructorLeaderboard() {
  const [g, setG] = useState(GRADES[0]), [all, setAll] = useState(false), [rows, setRows] = useState<AdminChamp[] | null>(null), [off, setOff] = useState(false), [q, setQ] = useState(""), [gift, setGift] = useState<number | null>(null), [show, setShow] = useState(30), [kids, setKids] = useState<Kid[]>([]);
  const load = useCallback(() => call<AdminChamp[]>("champs_admin", { p_grade: g, p_all: all }).then((x) => { setRows(x || []); setOff(false); }, (e) => (isOff(e) ? setOff(true) : (setRows([]), toast.error("اللوحة ماحمّلتش")))), [g, all]);
  useEffect(() => { setRows(null); setShow(30); setGift(null); load(); }, [load]);
  // طالب لسه معندوش نقط: يتلاقى بالبحث ويتدّيله هدية
  const s = q.trim(), have = useMemo(() => new Set((rows || []).map((r) => r.id)), [rows]);
  useEffect(() => { if (s.length < 2) return setKids([]); const t = setTimeout(() => supabase.from("students").select("id, full_name").eq("grade", g).ilike("full_name", `%${s}%`).limit(12).then(({ data }) => setKids((data || []).map((x) => ({ id: x.id, name: x.full_name })))), 250); return () => clearTimeout(t); }, [s, g]);
  const list = (rows || []).map((r, i) => ({ ...r, rank: i + 1 })).filter((r) => !s || r.name.includes(s) || r.phone?.includes(s)), more = kids.filter((k) => !have.has(k.id) && k.name.includes(s));
  const hide = async (r: AdminChamp) => { setRows((x) => x!.map((y) => (y.id === r.id ? { ...y, hidden: !r.hidden } : y))); const { error } = r.hidden ? await supabase.from("champ_hidden").delete().eq("student_id", r.id) : await supabase.from("champ_hidden").insert({ student_id: r.id }); if (error) { toast.error("ماتحفظش"); load(); } else toast.success(r.hidden ? "رجع يظهر للطلاب" : "اتخفى من اللوحة"); };
  const done = (ok: boolean) => { setGift(null); if (ok) { setQ(""); load(); } }, ib = "tc-in flex h-11 items-center justify-center gap-2 rounded-full text-[15.500px] font-black";
  return (
    <DashboardLayout type="instructor" sidebarOpen={false} setSidebarOpen={() => {}}><div dir="rtl" className="tc">
      {off ? <Off title="لوحة الأبطال" again={load} /> : <>
        <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><h1 className="ip-h text-[clamp(27px,2.700vw,38px)] font-black leading-[1.5]">الأبطال</h1><span role="group" className="tc-card flex rounded-full p-1.5">{([[false, "الشهر ده"], [true, "كل الوقت"]] as const).map(([v, t]) => <button key={t} type="button" aria-pressed={all === v} onClick={() => setAll(v)} className={`h-11 rounded-full px-5 text-[16px] font-black ${all === v ? "tc-on" : ""}`}>{t}</button>)}</span></header>
        <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">{GRADES.map((x) => <button key={x} type="button" aria-pressed={x === g} onClick={() => setG(x)} className={`h-12 shrink-0 rounded-full px-5 text-[16.500px] font-extrabold ${x === g ? "tc-on" : "tc-card"}`}>{shortG(x)}</button>)}</div>
        <div className="mb-5 grid grid-cols-2 gap-2.5 md:grid-cols-6 md:gap-4"><Stat v={rows?.length ?? "…"} t="على اللوحة" />{[...LEVELS].reverse().map((l) => <div key={l.k} className="tc-card flex items-center gap-3 rounded-[26px] px-4 py-3.5 md:rounded-[30px]"><LifeMedal life={l.from} size={46} /><span><b className="block text-[24px] font-black leading-[1.25] tabular-nums">{(rows || []).filter((r) => levelOf(r.life).k === l.k).length}</b><span className="is-m text-[15px] font-bold">{l.name}</span></span></div>)}</div>
        <label className="tc-card mb-4 flex h-[60px] items-center gap-3 rounded-full px-6"><PiMagnifyingGlassBold size={21} className="is-m shrink-0" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر على طالب باسمه أو رقمه" aria-label="دوّر على طالب" className="is-raw h-full min-w-0 flex-1 bg-transparent text-[17.500px] font-bold outline-none" /></label>
        <section className="tc-card rounded-[32px] px-4 py-2 md:px-7 md:py-4">
          {!rows ? <div className="tc-in my-3 h-[260px] animate-pulse rounded-[24px]" /> : !list.length && !more.length ? <p className="is-m py-12 text-center text-[17.500px] font-bold leading-[1.8]">{s ? "مفيش طالب بالاسم ده في الصف" : "لسه محدش جمع نقط الشهر ده. أول درس يكمّلوه أو نزال يلعبوه هيبانوا هنا."}</p> : <ul>
            {list.slice(0, show).map((r) => <li key={r.id} className={`tc-line flex flex-wrap items-center gap-x-4 gap-y-3 py-4 ${r.hidden ? "opacity-50" : ""}`}><b className="is-m w-8 text-center text-[19px] font-black tabular-nums">{r.rank}</b><Face name={r.name} pic={r.pic} size={52} className={r.rank === 1 ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white"} /><span className="min-w-[180px] flex-1"><b className="block text-[18px] font-black leading-[1.6]">{r.name}</b><span className="mt-1 flex flex-wrap gap-1.5">{PART_NAMES.filter(([k]) => r[k] > 0).map(([k, t]) => <span key={k} className="tc-in rounded-full px-3 text-[14.500px] font-bold leading-[2]">{t} <bdi className="font-black tabular-nums">{r[k]}</bdi></span>)}</span></span><LifeMedal life={r.life} size={42} /><b className="min-w-[60px] text-left text-[25px] font-black tabular-nums">{r.pts.toLocaleString("en")}</b><span className="flex gap-2"><button type="button" aria-expanded={gift === r.id} onClick={() => setGift(gift === r.id ? null : r.id)} className={`${ib} px-4`}><PiGiftFill size={20} className="text-[#C9A90B]" /> نقط</button><button type="button" onClick={() => hide(r)} aria-label={r.hidden ? "اظهره" : "اخفيه من اللوحة"} title={r.hidden ? "اظهره" : "اخفيه من اللوحة"} className={`${ib} w-11`}>{r.hidden ? <PiEyeSlashFill size={20} /> : <PiEyeFill size={20} />}</button></span><AnimatePresence initial={false}>{gift === r.id && <Gift key="g" kid={r} onDone={done} />}</AnimatePresence></li>)}
            {more.map((k) => <li key={`k${k.id}`} className="tc-line flex flex-wrap items-center gap-x-4 gap-y-3 py-4"><span className="is-m flex w-8 justify-center"><PiUserPlusBold size={20} /></span><b className="min-w-[180px] flex-1 text-[18px] font-black">{k.name} <span className="is-m text-[15px] font-bold">لسه معندوش نقط</span></b><button type="button" onClick={() => setGift(gift === k.id ? null : k.id)} className={`${ib} px-4`}><PiGiftFill size={20} className="text-[#C9A90B]" /> نقط</button><AnimatePresence initial={false}>{gift === k.id && <Gift key="g" kid={k} onDone={done} />}</AnimatePresence></li>)}</ul>}
          {show < list.length && <button type="button" onClick={() => setShow(show + 50)} className="tc-in my-2 h-[52px] w-full rounded-full text-[17px] font-black">اعرض كمان</button>}
        </section></>}
      <TeacherStyle />
    </div></DashboardLayout>
  );
}
