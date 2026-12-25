/**
 * ماكينة الدفع: فوق المبلغ، وفي النص شاشة فيها المحفظة أو خانات الكود، وتحت المجرى اللي الفاتورة بتطلع منه بعد الدفع.
 * جنبها الكورس، ولو هيدفع بكود ولسه معندوش بتظهر رسالة واتساب الجاهزة.
 */
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PiKeyFill, PiWalletFill, PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { Flask } from "@/components/ui/ChemDoodles";
import { img } from "@/features/home/components/HomeFeed";
import { chargeLink, money, pay, pretty, type Wallet } from "@/features/wallet/store";
import { Art, CodeBox, EASE } from "./kit";
import { message, redeem, waLink, type Order } from "./parts";

type Way = "wallet" | "code";

/** رصيده كشريط: الجزء الأصفر بيروح للكورس، والبنفسجي بيفضل معاه، والمقطّع ناقص */
function Balance({ has, due }: { has: number; due: number }) {
  const short = has < due, all = Math.max(has, due), part = (n: number) => `${Math.max(n > 0 ? 16 : 0, (n / all) * 100)}%`;
  const piece = "flex min-w-0 flex-col items-center justify-center overflow-hidden whitespace-nowrap px-2 text-center";
  return (
    <div className="pm-track flex h-[86px] gap-1.5 rounded-[24px] p-1.5" role="img" aria-label={short ? `معاك ${money(has)} جنيه وناقصك ${money(due - has)}` : `هيتدفع ${money(due)} جنيه ويفضل معاك ${money(has - due)}`}>
      {(short ? [[has, "معاك", "pm-left"], [due - has, "ناقصك", "pm-miss"]] : [[due, "للكورس", "bg-[#EACD2C] text-[#17112B]"], [has - due, "هيفضل معاك", "pm-left"]] as const).filter((x) => Number(x[0]) > 0).map(([n, t, c]) => (
        <motion.span key={t as string} initial={{ width: "50%" }} animate={{ width: part(n as number), flexGrow: 1 }} transition={{ duration: 0.8, ease: EASE }} className={`${piece} rounded-[19px] ${c}`}><b className="text-[25px] font-black leading-[1.25] tabular-nums">{money(n as number)}</b><span className="text-[15px] font-extrabold leading-[1.4]">{t}</span></motion.span>))}
    </div>
  );
}

function CourseCard({ o, big }: { o: Order; big: boolean }) {
  const src = img(o.course.thumbnail) || img(o.course.cover_image);
  return (
    <div className={`ck-paper flex items-center gap-4 rounded-[28px] p-3 lg:rounded-[34px] ${big ? "lg:flex-col lg:items-stretch lg:gap-0 lg:p-4" : ""}`}>
      <span className={`ck-img relative block aspect-[16/10] w-[34%] max-w-[190px] shrink-0 overflow-hidden rounded-[18px] ${big ? "lg:w-full lg:max-w-none lg:rounded-[22px]" : ""}`}><span aria-hidden className="absolute inset-0 m-auto h-12 w-12"><Flask /></span>{src && <img src={src} alt="" className="relative h-full w-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}</span>
      <div className={`min-w-0 flex-1 ${big ? "lg:px-2 lg:pb-3 lg:pt-4" : ""}`}><b className={`ck-t block text-[18.500px] font-black leading-[1.55] ${big ? "lg:text-[25px]" : ""}`}>{o.course.title}</b><span className={`ck-m block text-[15px] font-bold leading-[1.65] ${big ? "lg:text-[17px]" : ""}`}>كل الدروس والامتحانات والواجبات، لمدة 30 يوم</span></div>
    </div>
  );
}

/** لسه هيشتري الكود من واتساب */
function Ask({ o }: { o: Order }) {
  const lines = message(o).split("\n").filter(Boolean), { center } = o.student;
  return (
    <motion.section initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.42, ease: EASE }} className="ck-paper flex flex-col rounded-[34px] p-5 md:p-7">
      <h2 className="ck-t text-[25px] font-black leading-[1.5]">لسه {kashida("معندكش", 1)} كود؟</h2>
      <p className="ck-m text-[16px] font-bold leading-[1.75]">{center ? "ابعت الرسالة دي ومعاها صورة وصل السنتر، عشان تاخد السعر الرمزي." : "ابعت الرسالة دي، والتيم هيكمّل معاك الدفع ويبعتلك الكود."}</p>
      <div className="pm-s my-4 rounded-[22px] rounded-tr-[6px] px-4 py-3">{lines.map((l, i) => { const [k, ...r] = l.split(": "); return <p key={i} className={`break-words text-[15.500px] leading-[1.75] ${i ? "font-bold" : "font-black"}`}>{r.length && i ? <><span className="ck-m">{k}: </span><b className="font-black"><bdi>{r.join(": ")}</bdi></b></> : l}</p>; })}</div>
      <a href={waLink(o)} target="_blank" rel="noopener noreferrer" className="ck-btn ck-on mt-auto flex h-[60px] w-full items-center justify-center gap-3 rounded-full text-[18px] font-black"><PiWhatsappLogoFill size={26} /> {center ? "ابعتها ومعاها الوصل" : "اشتري الكود من واتساب"}</a>
    </motion.section>
  );
}

export function Pay({ o, w, onDone }: { o: Order; w: Wallet | undefined; onDone: () => void }) {
  const navigate = useNavigate();
  const { due, student } = o;
  const [picked, setWay] = useState<Way>(() => (w && w.balance > 0 ? "wallet" : "code")), way: Way = w ? picked : "code";
  const [v, setV] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const check = !!w && student.center && !w.center_ok, short = w && due !== null ? Math.max(0, due - w.balance) : 0;
  const swap = (k: Way) => { if (busy) return; setWay(k); setErr(""); };
  const send = async () => {
    if (busy) return;
    if (way === "code" && v.length < 8) return setErr("الكود 8 حروف وأرقام. كمّله الأول.");
    if (way === "wallet" && due === null) return;
    setBusy(true); setErr("");
    const e = way === "code" ? await redeem(`${v.slice(0, 4)}-${v.slice(4)}`, o.course.id) : await pay(o.course.id, due!);
    setBusy(false);
    if (e) setErr(e); else onDone();
  };
  const key = (k: Way, I: typeof PiKeyFill, t: string) => <button key={k} type="button" role="radio" aria-checked={way === k} onClick={() => swap(k)} className="relative flex h-14 flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-full text-[18px] font-black md:h-[60px] md:text-[20px]">{way === k && <motion.i layoutId="pm-key" className="absolute inset-0 block rounded-full bg-[#EACD2C]" transition={{ type: "spring", stiffness: 400, damping: 36 }} />}<span className={`relative flex items-center gap-2.5 transition-colors ${way === k ? "text-[#17112B]" : "text-white"}`}><I size={25} />{t}</span></button>;
  const go = "ck-btn flex h-[66px] w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#EACD2C] text-[19.500px] font-black text-[#17112B]";
  const wa = w && chargeLink({ name: student.name, grade: student.grade, center: student.center, ok: w.center_ok, number: w.number });
  const say = (h: string, t: ReactNode) => <div className="py-1"><b className="block text-[21px] font-black leading-[1.6] md:text-[24px]">{h}</b><p className="ck-m text-[16.500px] font-bold leading-[1.75]">{t}</p></div>;

  return (
    <div className="mt-5 grid items-start gap-4 md:mt-7 lg:grid-cols-[minmax(0,1fr)_390px] lg:gap-6">
      <div className="lg:order-2"><CourseCard o={o} big={way === "wallet"} />{way === "code" && <div className="mt-4 max-lg:hidden"><Ask o={o} /></div>}</div>
      <motion.form noValidate onSubmit={(e) => { e.preventDefault(); send(); }} initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE }} className="pm relative overflow-hidden rounded-[36px] p-4 pb-0 text-white md:p-7 md:pb-0 lg:order-1 lg:rounded-[44px]">
        <Art />
        <div className="relative">
          <div className="flex items-end justify-between gap-4 px-2 pt-1"><h1 className="pb-1.5 text-[20px] font-extrabold leading-[1.5] md:text-[24px]">{student.center && due !== null ? "سعر السنتر" : "المطلوب"}</h1>
            {due === null ? <b className="text-[clamp(38px,4.600vw,60px)] font-black leading-[1.3]">سعر {kashida("رمزي", 1)}</b> : <b className="whitespace-nowrap text-[clamp(56px,6.400vw,86px)] font-black leading-[1.05] tabular-nums">{money(due)}<small className="mr-2.5 text-[21px] font-black">جنيه</small></b>}</div>
          {w && <div role="radiogroup" aria-label="تدفع إزاي؟" className="pm-d mt-4 flex gap-1 rounded-full p-1.5">{key("wallet", PiWalletFill, "المحفظة")}{key("code", PiKeyFill, "كود")}</div>}
          {/* الشاشة */}
          <div className="pm-s mt-3 overflow-hidden rounded-[28px] p-4 md:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={way} initial={{ opacity: 0, x: way === "wallet" ? 22 : -22 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="flex min-h-[168px] flex-col justify-center">
                {way === "code" ? <>
                  <b className="block text-[21px] font-black leading-[1.6] md:text-[24px]">اكتب الكود هنا</b>
                  <div className="mx-auto mt-3 w-full max-w-[540px]"><CodeBox value={v} onChange={(x) => { setV(x); setErr(""); }} bad={!!err} disabled={busy} /></div>
                </> : check ? say("نأكد إنك طالب سنتر الأول", "ابعت صورة وصل السنتر على واتساب مرة واحدة بس، وبعدها هتدفع بالسعر الرمزي من محفظتك على طول.")
                  : due === null ? say("سعر السنتر لسه متحددش", "كلّم التيم على واتساب، وأول ما السعر يتحدد هتقدر تدفع من هنا.")
                  : <><div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3"><b className="whitespace-nowrap text-[21px] font-black leading-[1.6] md:text-[24px]">رصيدك {money(w!.balance)} جنيه</b><span className="ck-m whitespace-nowrap text-[15px] font-bold">محفظة <bdi dir="ltr" className="font-black tabular-nums">{pretty(w!.number)}</bdi></span></div><Balance has={w!.balance} due={due} /></>}
                <p role="alert" className="ck-err mt-3 text-[16px] font-black leading-[1.7] empty:hidden">{err}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="mt-3">
            {way === "wallet" && (check || due === null) ? <a href={wa} target="_blank" rel="noopener noreferrer" className={go}><PiWhatsappLogoFill size={28} /> {check ? "ابعت الوصل" : "كلّم التيم"}</a>
              : way === "wallet" && short > 0 ? <button type="button" onClick={() => navigate(`/dashboard/wallet?need=${short}`)} className={go}><PiWalletFill size={26} /> اشحن {money(short)} جنيه</button>
              : <button type="submit" disabled={busy} className={go}>{busy ? <><i className="block h-5 w-5 animate-spin rounded-full border-[3px] border-current border-t-transparent" /> بنفتح الكورس</> : way === "wallet" ? `ادفع ${money(due!)} جنيه` : "افتح الكورس"}</button>}
          </div>
          {/* مجرى الفاتورة */}
          <div aria-hidden className="relative mx-auto mt-5 h-[50px] w-[74%] max-w-[380px]"><i className="pm-slot absolute inset-x-0 top-0 block h-[14px] rounded-full" /><svg viewBox="0 0 240 26" preserveAspectRatio="none" className="absolute inset-x-[7%] top-[7px] h-[26px] w-[86%]"><path fill="#FFFFFF" d={`M0 0H240V20${Array.from({ length: 20 }, (_, i) => `L${234 - i * 12} 26L${228 - i * 12} 20`).join("")}Z`} /></svg></div>
        </div>
      </motion.form>
      {way === "code" && <div className="lg:hidden"><Ask o={o} /></div>}
    </div>
  );
}
