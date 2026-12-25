/** الأبطال: منصة أول تلاتة على مخابير بتتملي، ومستوى الطالب ونقطه، وباقي الترتيب، والشارات */
import { useCallback, useEffect, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiCrownFill, PiGiftFill, PiSwordFill } from "react-icons/pi";
import { Chem } from "@/components/ui/Chem";
import { kashida } from "@/components/ui/KTitle";
import { useApp } from "@/context/AppContext";
import { readCache, writeCache } from "@/lib/cached";
import { Badge, ChampStyle, EASE, Face, LifeMedal, Medal, NUM } from "./bits";
import { BADGES, call, isOff, levelOf, LEVELS, nextLevel, PART_NAMES, points, type Board, type Champ, type ChampMe } from "./store";

/** مخبار مدرّج: السائل بيطلع لحد مكانه، والبطل واقف فوقه */
function Tube({ c, place, h, d }: { c?: Champ; place: number; h: number; d: number }) {
  const one = place === 1;
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      {one && <PiCrownFill className="mb-0.5 text-[clamp(30px,4vw,44px)] text-[#EACD2C]" />}
      <span className="relative"><Face name={c?.name} pic={c?.pic} size={one ? 84 : 66} className={one ? "bg-[#EACD2C] text-[#17112B]" : c ? "bg-white text-[#6323E6]" : "bg-white/15 text-white"} />{c && <span className="absolute -bottom-2 -left-2"><LifeMedal life={c.life} size={one ? 38 : 32} /></span>}</span>
      <b className="mt-2.5 block w-full truncate text-center text-[clamp(16px,1.700vw,21px)] font-black leading-[1.5]">{c ? c.name : "مستنيك"}</b>
      <span className="text-[15px] font-extrabold leading-[1.5] tabular-nums md:text-[16.500px]">{c ? points(c.pts) : " "}</span>
      <div className="relative mt-3 w-full max-w-[150px] overflow-hidden rounded-t-[20px] border-[5px] border-b-0 border-white bg-white/10 md:rounded-t-[26px]" style={{ height: h }}>
        <motion.i initial={{ height: 0 }} animate={{ height: c ? "82%" : "12%" }} transition={{ duration: 1, delay: d, ease: EASE }} className={`absolute inset-x-0 bottom-0 block ${one ? "bg-[#EACD2C]" : "bg-[#17112B]"}`} />
        <span aria-hidden className="absolute bottom-3 left-0 top-6 flex w-4 flex-col justify-between">{[0, 1, 2, 3].map((i) => <i key={i} className="block h-[3.500px] rounded-r-full bg-white/80" style={{ width: i % 2 ? 16 : 10 }} />)}</span>
        <b className={`absolute inset-x-0 bottom-2 text-center text-[clamp(38px,5vw,60px)] font-extrabold leading-none ${one ? "text-[#17112B]" : "text-white"}`} style={NUM}>{place}</b>
      </div>
    </div>
  );
}

export function Champs({ soon }: { soon: React.ReactNode }) {
  const { user } = useApp(), navigate = useNavigate(), key = `champs:${user?.studentId}`;
  const [all, setAll] = useState(false), [boards, setBoards] = useState<Record<string, Board>>(() => readCache(key) || {}), [me, setMe] = useState<ChampMe | null>(() => readCache(`${key}:me`) || null), [off, setOff] = useState(false), [bad, setBad] = useState(false);
  const load = useCallback(() => {
    if (!user?.studentId) return;
    setBad(false); const k = all ? "all" : "month", err = (e: unknown) => (isOff(e) ? setOff(true) : setBad(true));
    call<Board>("champs", { p_all: all }).then((b) => { if (b) setBoards((x) => { const n = { ...x, [k]: b }; writeCache(key, n); return n; }); }, err);
    call<ChampMe>("champ_me").then((m) => { if (m) { setMe(m); writeCache(`${key}:me`, m); } }, err);
  }, [all, key, user?.studentId]);
  useEffect(load, [load]);
  if (off) return <>{soon}</>;
  const b = boards[all ? "all" : "month"], rows = b?.rows || [], life = me?.life || 0, lv = levelOf(life), nx = nextLevel(life), got = me ? BADGES.filter((x) => x.get(me) >= x.goal).length : 0;
  const parts = me ? PART_NAMES.filter(([k]) => k !== "bonus" || me.parts.bonus > 0) : [], most = me ? Math.max(1, ...parts.map(([k]) => me.parts[k])) : 1;
  return (
    <MotionConfig reducedMotion="user"><div dir="rtl" className="cb dk-in flex flex-col gap-3 md:gap-5">
      <div className="grid gap-3 md:gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* المنصة */}
        <section className="cb-p relative flex flex-col overflow-hidden rounded-[32px] md:rounded-[44px]">
          <Chem o={0.13} k={1.2} />
          <div className="relative flex flex-wrap items-center justify-between gap-3 px-5 pt-5 md:px-9 md:pt-8"><b className="text-[clamp(21px,2.200vw,30px)] font-black leading-[1.5]">{all ? `أبطال ${kashida("المنصة", 1)}` : `أبطال ${kashida("الشهر", 1)}`}</b>
            <span role="group" className="flex rounded-full bg-black/20 p-1">{([[false, "الشهر ده"], [true, "كل الوقت"]] as const).map(([v, t]) => <button key={t} type="button" aria-pressed={all === v} onClick={() => setAll(v)} className={`h-11 rounded-full px-4 text-[15px] font-black transition-colors md:px-5 md:text-[16px] ${all === v ? "bg-white text-[#17112B]" : "text-white"}`}>{t}</button>)}</span></div>
          <div key={String(all)} className="relative mx-auto mt-6 flex w-full max-w-[600px] flex-1 items-end justify-center gap-2.5 px-4 md:mt-8 md:gap-6">{b || bad ? <><Tube c={rows[1]} place={2} h={112} d={0.15} /><Tube c={rows[0]} place={1} h={168} d={0.3} /><Tube c={rows[2]} place={3} h={82} d={0} /></> : <div className="h-[330px]" />}</div>
        </section>
        {/* مستواي */}
        <section className="cb-card flex flex-col rounded-[32px] p-5 md:rounded-[44px] md:p-8">
          <div className="flex items-center gap-4"><Medal level={lv} size={104} shine /><div className="min-w-0"><span className="cb-m block text-[16px] font-extrabold leading-[1.5]">مستواك</span><b className="cb-t block text-[34px] font-black leading-[1.6]">{kashida(lv.name, 1)}</b><span className="cb-t block text-[17px] font-extrabold leading-[1.5]">{points(life)}</span></div></div>
          <span className="cb-tr mt-4 block h-3 overflow-hidden rounded-full"><motion.i initial={{ width: 0 }} animate={{ width: `${nx ? Math.max(3, ((life - lv.from) / (nx.from - lv.from)) * 100) : 100}%` }} transition={{ duration: 0.9, ease: EASE }} className="cb-bar block h-full rounded-full" /></span>
          <p className="cb-m mt-2 text-[16px] font-bold leading-[1.7]">{nx ? `فاضلك ${points(nx.from - life)} وتبقى ${nx.name}` : "وصلت لأعلى مستوى"}</p>
          <ol aria-label="المستويات" className="my-4 flex items-end justify-between gap-1 md:my-auto md:py-5">{LEVELS.map((l) => { const on = life >= l.from; return <li key={l.k} className="flex flex-col items-center gap-1"><span className={on ? "" : "cb-dim"}><Medal level={l} size={l.k === lv.k ? 54 : 44} /></span><span className={`text-[14px] font-extrabold leading-[1.4] ${l.k === lv.k ? "cb-t" : "cb-m"}`}>{l.name}</span></li>; })}</ol>
          <div className="cb-p flex items-center gap-4 rounded-[26px] px-5 py-4"><b className="text-[38px] font-extrabold leading-none tabular-nums text-[#EACD2C]" style={NUM}>{b?.me ? `#${b.me.rank}` : "؟"}</b><span className="min-w-0"><b className="block text-[17px] font-black leading-[1.5]">{b?.me ? `ترتيبك من ${b.count}` : "لسه مش على اللوحة"}</b><span className="block text-[15px] font-bold leading-[1.6]">{b?.me ? (b.next ? `${points(b.next.gap)} وتعدّي ${b.next.name}` : "انت الأول، حافظ على مكانك") : "كمّل درس أو العب نزال وهتظهر"}</span></span></div>
        </section>
      </div>
      {me && me.bonus.length > 0 && <p className="flex items-center gap-3.5 rounded-[26px] bg-[#EACD2C] px-5 py-4 text-[17px] font-black leading-[1.6] text-[#17112B]"><PiGiftFill size={28} className="shrink-0" />المستر إدّالك {points(me.bonus[0].points)}{me.bonus[0].reason ? `: ${me.bonus[0].reason}` : ""}</p>}
      <div className="grid items-start gap-3 md:gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* الترتيب */}
        <section className="cb-card rounded-[32px] px-4 py-5 md:rounded-[44px] md:px-8 md:py-7"><h2 className="cb-t mb-1 px-1 text-[23px] font-black leading-[1.5] md:text-[27px]">الترتيب</h2>
          {bad && !b ? <p className="cb-m py-8 text-center text-[17px] font-bold">الترتيب ماحمّلش. <button type="button" onClick={load} className="cb-ac font-black underline underline-offset-4">جرّب تاني</button></p>
            : rows.length <= 3 ? <p className="cb-m py-8 text-center text-[17px] font-bold leading-[1.8]">{rows.length ? "باقي الأماكن فاضية ومستنية أبطال" : "المركز الأول لسه فاضي، وأول نقطة بتكسبها هتحطك عليه"}</p>
              : <ul>{rows.slice(3).map((r) => <li key={r.rank} className={`cb-line flex items-center gap-3 py-3 md:gap-4 ${r.me ? "cb-p !border-0 -mx-1 rounded-[22px] px-3" : "px-1"}`}><b className={`w-8 shrink-0 text-center text-[18px] font-extrabold tabular-nums ${r.me ? "" : "cb-m"}`} style={NUM}>{r.rank}</b><Face name={r.name} pic={r.pic} size={46} className={r.me ? "bg-[#EACD2C] text-[#17112B]" : undefined} /><b className={`min-w-0 flex-1 truncate text-[17px] font-black md:text-[18.500px] ${r.me ? "" : "cb-t"}`}>{r.name}</b><LifeMedal life={r.life} size={32} /><b className={`min-w-[52px] text-left text-[18px] font-extrabold tabular-nums ${r.me ? "" : "cb-t"}`} style={NUM}>{r.pts.toLocaleString("en")}</b></li>)}</ul>}
        </section>
        {/* النقط منين */}
        <section className="cb-card rounded-[32px] p-5 md:rounded-[44px] md:p-8"><h2 className="cb-t text-[23px] font-black leading-[1.5] md:text-[27px]">نقطك الشهر ده</h2>
          <ul className="mt-2 flex flex-col gap-3.5">{(parts.length ? parts : PART_NAMES.slice(0, 5)).map(([k, t, d]) => { const v = me?.parts[k] || 0; return <li key={k}><span className="flex items-baseline justify-between gap-3"><b className="cb-t text-[17px] font-black leading-[1.6]">{t} <span className="cb-m mr-1 text-[14.500px] font-bold">{d}</span></b><b className="cb-t text-[18px] font-extrabold tabular-nums" style={NUM}>{v}</b></span><span className="cb-tr mt-1 block h-2 overflow-hidden rounded-full"><i className="cb-bar block h-full rounded-full transition-[width] duration-700" style={{ width: `${(v / most) * 100}%` }} /></span></li>; })}</ul>
          <button type="button" onClick={() => navigate("/dashboard/forum")} className="mt-6 flex h-[58px] w-full items-center justify-center gap-3 rounded-full bg-[#EACD2C] text-[18px] font-black text-[#17112B] transition-transform active:scale-[.97]"><PiSwordFill size={23} /> العب نزال واكسب <PiArrowLeftBold size={17} /></button>
        </section>
      </div>
      {/* الشارات */}
      <section className="cb-card rounded-[32px] px-3 py-6 md:rounded-[44px] md:p-9">
        <div className="mb-6 flex items-baseline justify-between gap-4 px-2"><h2 className="cb-t text-[23px] font-black leading-[1.5] md:text-[30px]">{kashida("شاراتك", 1)}</h2><bdi className="cb-m text-[18px] font-extrabold tabular-nums">{got} / {BADGES.length}</bdi></div>
        <ul className="grid grid-cols-3 gap-x-2 gap-y-7 md:grid-cols-4 lg:grid-cols-6">{BADGES.map((x, i) => <Badge key={x.k} b={x} v={me ? x.get(me) : 0} i={i} />)}</ul>
      </section>
      <ChampStyle /><style>{`.cb-dim { display: block; opacity: .32; filter: grayscale(1); }`}</style>
    </div></MotionConfig>
  );
}
