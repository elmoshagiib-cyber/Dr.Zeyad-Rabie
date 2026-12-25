/** محفظتي: الكارت برصيده ورقمه، الشحن برسالة واتساب جاهزة، وكل حركة حصلت */
import { useEffect, useId, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { PiArrowDownBold, PiArrowUpBold, PiCheckBold, PiCopyBold, PiSealCheckFill, PiWhatsappLogoFill } from "react-icons/pi";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { BarPattern } from "@/components/layout/BarArt";
import { kashida } from "@/components/ui/KTitle";
import { useApp } from "@/context/AppContext";
import { chargeLink, loadMoves, money, pretty, refreshWallet, useWallet, type Move } from "./store";
import { Count } from "./WalletPill";

const SUMS = [100, 200, 300, 500];
const when = (d: string) => new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
export const moveName = (m: Move) => m.kind === "buy" ? `اشتراك في ${m.course_title || "كورس"}` : m.kind === "charge" ? "شحن رصيد" : "خصم من المدرس";

export default function WalletPage() {
  const { user } = useApp(), w = useWallet(), art = useId(), [q] = useSearchParams();
  const need = Math.min(20000, Math.max(0, Math.ceil(Number(q.get("need")) || 0)));
  const [sum, setSum] = useState(need ? String(need) : "200"), [ok, setOk] = useState(false);
  const [moves, setMoves] = useState<Move[] | null>(null), [bad, setBad] = useState(false);
  const center = user?.studyType === "center", n = Number(sum) || 0;
  useEffect(() => { refreshWallet(); }, []);
  // الحركات بتتجاب تاني لما الرصيد يتغيّر
  useEffect(() => { let on = true; if (w && user?.studentId) loadMoves(Number(user.studentId)).then((m) => { if (on) { setMoves(m); setBad(false); } }, () => on && setBad(true)); return () => { on = false; }; }, [w?.balance, w?.number, user?.studentId]); // eslint-disable-line react-hooks/exhaustive-deps
  const copy = async () => { try { await navigator.clipboard.writeText(w!.number); setOk(true); setTimeout(() => setOk(false), 1800); } catch { window.prompt("انسخ رقم المحفظة", w!.number); } };
  const chips = [...new Set([...(need ? [need] : []), ...SUMS])].slice(0, 5);

  return (
    <StudentLayout title="محفظتي">
      <div className="dk-in wl">
        {!w ? <div className="wl-box rounded-[34px] px-6 py-16 text-center text-[20px] font-black leading-[1.8]">المحفظة مش متاحة دلوقتي<span className="wl-m block text-[16px] font-bold">جرّب كمان شوية</span></div> : <>
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
            {/* الكارت */}
            <section className="wl-card relative flex min-h-[236px] flex-col justify-between overflow-hidden rounded-[34px] p-6 text-white md:min-h-[290px] md:rounded-[40px] md:p-8">
              <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={art} /></defs><rect width="100%" height="100%" fill={`url(#${art})`} opacity=".55" /></svg>
              <div className="relative"><span className="text-[17px] font-extrabold md:text-[19px]">رصيدك</span><p className="text-[clamp(60px,7vw,92px)] font-black leading-[1.15]"><Count v={w.balance} /><small className="mr-3 text-[24px] font-black">جنيه</small></p></div>
              <div className="relative flex items-end justify-between gap-4">
                <span className="min-w-0"><span className="flex items-center gap-1.5 text-[15.5px] font-bold"><span className="truncate">{user?.name}</span>{center && w.center_ok && <PiSealCheckFill size={18} className="shrink-0 text-[#EACD2C]" aria-label="طالب سنتر متأكد" />}</span><bdi dir="ltr" className="block text-right text-[clamp(26px,3vw,34px)] font-black leading-[1.35] tracking-[.06em] tabular-nums" aria-label={`رقم المحفظة ${w.number}`}>{pretty(w.number)}</bdi></span>
                <button type="button" onClick={copy} className="wl-b flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#EACD2C] px-5 text-[16px] font-black text-[#17112B]">{ok ? <><PiCheckBold size={18} /> اتنسخ</> : <><PiCopyBold size={18} /> انسخ الرقم</>}</button>
              </div>
            </section>
            {/* الشحن */}
            <section className="wl-box flex flex-col rounded-[34px] p-5 md:rounded-[40px] md:p-8">
              <h2 className="wl-h text-[clamp(26px,2.6vw,34px)] font-black leading-[1.5]">{kashida("اشحن", 1)} محفظتك</h2>
              <p className="wl-m text-[16.5px] font-bold leading-[1.75]">{center && !w.center_ok ? "ابعت الرسالة ومعاها صورة وصل السنتر. التيم هيأكد حسابك ويشحنلك." : "اختار المبلغ وابعت الرسالة، والتيم هيشحنلك أول ما يستلم الفلوس."}</p>
              <div className="my-5 flex flex-wrap gap-2">
                {chips.map((c) => <button key={c} type="button" aria-pressed={n === c} onClick={() => setSum(String(c))} className={`wl-b h-14 min-w-[74px] flex-1 cursor-pointer rounded-[20px] text-[19px] font-black tabular-nums ${n === c ? "wl-on" : "wl-chip"}`}>{c}</button>)}
                <label className="wl-chip wl-in flex h-14 min-w-[150px] flex-[2] items-center gap-2 rounded-[20px] px-4"><input inputMode="numeric" value={sum} onChange={(e) => setSum(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").slice(0, 5))} aria-label="مبلغ تاني" placeholder="مبلغ تاني" className="h-full w-full min-w-0 bg-transparent text-[19px] font-black tabular-nums outline-none" /><span className="text-[16px] font-bold">جنيه</span></label>
              </div>
              {n > 0 ? <a href={chargeLink({ name: user?.name || "", grade: user?.gradeLabel || user?.grade, center, ok: w.center_ok, number: w.number, amount: n })} target="_blank" rel="noopener noreferrer" className="wl-b wl-go mt-auto flex h-[62px] items-center justify-center gap-3 rounded-full text-[19px] font-black"><PiWhatsappLogoFill size={27} /> اشحن {money(n)} جنيه</a>
                : <span className="wl-chip mt-auto flex h-[62px] items-center justify-center rounded-full text-[18px] font-black">اكتب المبلغ الأول</span>}
            </section>
          </div>
          {/* الحركات */}
          <section className="mt-9">
            <h2 className="wl-t mb-3 text-[25px] font-black leading-[1.5]">الحركات</h2>
            {bad && !moves ? <p className="wl-box rounded-[30px] px-6 py-10 text-center text-[17px] font-black">الحركات ماحمّلتش، اتأكد من النت.</p>
              : !moves ? <div className="wl-box h-[180px] animate-pulse rounded-[30px]" />
              : !moves.length ? <p className="wl-box rounded-[30px] px-6 py-12 text-center text-[19px] font-black leading-[1.8]">لسه مفيش حركات<span className="wl-m block text-[16px] font-bold">أول شحنة هتظهر هنا</span></p>
              : <ul className="wl-box rounded-[30px] px-4 md:px-7">{moves.map((m, i) => { const up = Number(m.amount) > 0; return (
                <motion.li key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.3 }} className="wl-row flex items-center gap-3.5 py-4 md:gap-5">
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[17px] ${up ? "bg-[#EACD2C] text-[#17112B]" : "wl-chip"}`}>{up ? <PiArrowDownBold size={21} /> : <PiArrowUpBold size={21} />}</span>
                  <span className="min-w-0 flex-1"><b className="wl-t block text-[17px] font-black leading-[1.6] md:text-[18.5px]">{moveName(m)}</b><span className="wl-m block text-[15px] font-bold leading-[1.6]">{when(m.created_at)}{m.note ? `، ${m.note}` : ""}</span></span>
                  <span className="shrink-0 text-left"><bdi dir="ltr" className={`block text-[21px] font-black tabular-nums md:text-[24px] ${up ? "wl-up" : "wl-t"}`}>{up ? "+" : "−"}{money(Math.abs(Number(m.amount)))}</bdi><span className="wl-m block text-[14.5px] font-bold tabular-nums">بقى {money(Number(m.balance_after))}</span></span>
                </motion.li>); })}</ul>}
          </section>
        </>}
        <style>{`
          .wl-card { background: #6323E6; } html.dark .wl-card { background: #4E18BF; } .wl-box { background: #F4F4F5; color: #14101F; } html.dark .wl-box { background: #17171B; color: #F5F5F7; }
          .wl-t { color: #14101F; } html.dark .wl-t { color: #F5F5F7; } .wl-m { color: #5F5F67; } html.dark .wl-m { color: #A0A0AA; } .wl-h { color: #6323E6; } html.dark .wl-h { color: #FFFFFF; } .wl-up { color: #0F7A4A; } html.dark .wl-up { color: #4ADE80; }
          .wl-chip { background: #FFFFFF; color: #14101F; } html.dark .wl-chip { background: #26262B; color: #F5F5F7; } .wl-on { background: #17112B; color: #FFFFFF; } html.dark .wl-on { background: #EACD2C; color: #17112B; } .wl-in input::placeholder { color: #65656E; font-weight: 700; } html.dark .wl-in input::placeholder { color: #A0A0AA; } .wl-in:focus-within { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .wl-in:focus-within { box-shadow: inset 0 0 0 2.5px #EACD2C; }
          .wl-go { background: #6323E6; color: #FFFFFF; } html.dark .wl-go { background: #EACD2C; color: #17112B; } .wl-row + .wl-row { border-top: 1.5px solid #E4E4E8; } html.dark .wl-row + .wl-row { border-color: #2B2B31; }
          .wl-b { transition: transform .3s cubic-bezier(.34,1.56,.64,1), background-color .2s; -webkit-tap-highlight-color: transparent; } .wl-b:active { transform: scale(.97); } @media (hover: hover) { .wl-b:hover { transform: translateY(-2px); } } .wl :is(a, button):focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; }
        `}</style>
      </div>
    </StudentLayout>
  );
}
