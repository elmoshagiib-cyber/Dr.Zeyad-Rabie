/**
 * الدفع: بطاقة المحفظة وكوبون الكود فوق بعض على ترابيزة كحلي، يختار واحدة فتطلع قدام.
 * لما يدفع بتنزل في مجرى الماكينة، ولو حصلت مشكلة بترجعله ومعاها السبب.
 */
import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useSpring } from "framer-motion";
import { PiKeyFill, PiWalletFill, PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { Chem } from "@/components/ui/Chem";
import { useApp } from "@/context/AppContext";
import { chargeLink, money, pay, type Wallet } from "@/features/wallet/store";
import { WalletCard } from "@/features/wallet/WalletCard";
import { wake } from "@/features/receipt/sound";
import { CodeBox, EASE } from "./kit";
import { InvoiceSide } from "./InvoiceCard";
import { redeem, waLink, type Order } from "./parts";

type Way = "wallet" | "code";
/** قد إيه من البطاقة اللي ورا باين فوق */
const PEEK = 58;

/** الحسبة على سطر واحد: رصيدك، ناقص الكورس، يساوي الباقي */
function Sum({ has, due }: { has: number; due: number }) {
  const short = has < due, cell = (t: string, v: string, c = "") => <div className="min-w-0 flex-1 text-center"><dt className="text-[15px] font-bold leading-[1.6]">{t}</dt><dd dir="ltr" className={`text-[clamp(24px,6.600vw,30px)] font-black leading-[1.35] lg:text-[23px] tabular-nums ${c}`}>{v}</dd></div>;
  return <dl className="pd-sum flex items-center rounded-[24px] px-1.5 py-3">{cell("رصيدك", money(has))}<i className="pd-v" />{cell("الكورس", `−${money(due)}`)}<i className="pd-v" />{short ? cell("ناقصك", money(due - has), "text-[#FFB3A6]") : cell("هيفضل", money(has - due), "text-[#EACD2C]")}</dl>;
}

/** كوبون الكود: الخانات عليه نفسه، وخط تقطيع زي التذاكر */
const Coupon = ({ children }: { children: ReactNode }) => (
  <div className="cp relative flex aspect-[1.62] w-full flex-col overflow-hidden rounded-[26px] bg-[#EACD2C] text-[#17112B]">
    <Chem color="#17112B" o={0.15} k={1.15} />
    <div className="relative flex h-[33%] items-center justify-between px-[clamp(16px,4.800vw,24px)]"><b className="text-[clamp(17px,4.700vw,21px)] font-black leading-[1.4]">كود الاشتراك</b><PiKeyFill className="h-[clamp(24px,6.400vw,30px)] w-auto" /></div>
    <i aria-hidden className="cp-cut relative block"><i className="cp-n -right-[13px]" /><i className="cp-n -left-[13px]" /></i>
    <div className="relative flex flex-1 flex-col justify-center px-[clamp(16px,4.800vw,24px)]">{children}</div>
  </div>
);

/** البطاقة بتميل مع الماوس على الكمبيوتر */
function Tilt({ on, children }: { on: boolean; children: ReactNode }) {
  const x = useSpring(0, { stiffness: 220, damping: 22 }), y = useSpring(0, { stiffness: 220, damping: 22 });
  const move = (e: React.PointerEvent<HTMLDivElement>) => { if (!on || e.pointerType !== "mouse") return; const b = e.currentTarget.getBoundingClientRect(); y.set(((e.clientX - b.left) / b.width - 0.5) * 13); x.set(((e.clientY - b.top) / b.height - 0.5) * -11); };
  return <div style={{ perspective: 1000 }} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }}><motion.div style={{ rotateX: x, rotateY: y }}>{children}</motion.div></div>;
}

export function Pay({ o, w, onDone }: { o: Order; w: Wallet | undefined; onDone: () => void }) {
  const navigate = useNavigate(), { user } = useApp();
  const { due, student } = o;
  const [picked, setWay] = useState<Way>(() => (w && w.balance > 0 ? "wallet" : "code")), way: Way = w ? picked : "code";
  const [v, setV] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const check = !!w && student.center && !w.center_ok, short = w && due !== null ? Math.max(0, due - w.balance) : 0, stuck = way === "wallet" && (check || due === null || short > 0);
  // الرصيد بيتغيّر لحظة الدفع، والأنبوبة بتفضل على اللي كان معاه
  const was = useRef(w?.balance || 0); if (!busy && w) was.current = w.balance;
  const swap = (k: Way) => { if (busy || k === way) return; setWay(k); setErr(""); };
  const send = async () => {
    if (busy || stuck) return;
    if (way === "code" && v.length < 8) return setErr("الكود 8 حروف وأرقام. كمّله الأول.");
    wake(); setBusy(true); setErr("");
    // البطاقة بتاخد وقتها وهي بتنزل، حتى لو الرد جه بسرعة
    const [e] = await Promise.all([way === "code" ? redeem(`${v.slice(0, 4)}-${v.slice(4)}`, o.course.id) : pay(o.course.id, due!), new Promise((z) => setTimeout(z, 900))]);
    if (e) { setBusy(false); setErr(e); } else onDone();
  };
  const card = (k: Way, name: string, body: ReactNode) => { const on = way === k; return (
    <motion.div key={k} initial={false} animate={on ? { y: busy ? "62%" : w ? PEEK : 0, scale: 1, rotate: 0 } : { y: 0, scale: 0.93, rotate: 0 }} transition={on && busy ? { duration: 0.85, ease: [0.6, 0, 0.3, 1] } : { type: "spring", stiffness: 260, damping: 27 }} style={{ zIndex: on ? 2 : 1, transformOrigin: "50% 0%" }} className="absolute inset-x-0 top-0">
      <div className={on ? "" : "pointer-events-none"} inert={!on}><Tilt on={on && !busy}>{body}</Tilt></div>
      {!on && <button type="button" onClick={() => swap(k)} className="absolute inset-0 cursor-pointer rounded-[26px]"><span className="sr-only">ادفع بـ{name}</span></button>}
    </motion.div>); };
  const go = "ck-btn flex h-[66px] w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#EACD2C] text-[20px] font-black text-[#17112B]";
  const wa = w && chargeLink({ name: student.name, grade: student.grade, center: student.center, ok: w.center_ok, number: w.number });
  const say = (h: string, t: string) => <div><b className="block text-[21px] font-black leading-[1.6]">{h}</b><p className="text-[16.500px] font-bold leading-[1.75]">{t}</p></div>;

  return (
    <div className="mt-5 grid items-start gap-5 md:mt-7 xl:grid-cols-[minmax(0,1fr)_340px]">
      <motion.form noValidate onSubmit={(e) => { e.preventDefault(); send(); }} initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE }} className="pd relative overflow-hidden rounded-[36px] px-4 pb-4 pt-5 text-white md:px-9 md:pb-9 md:pt-8 lg:rounded-[44px]">
        <Chem o={0.1} k={1.5} />
        <div className="relative flex items-center justify-between gap-4 px-1"><h1 className="text-[clamp(25px,3.400vw,40px)] font-black leading-[1.5]">هتدفع {kashida("بإيه؟", 1)}</h1>{due === null ? <b className="text-[24px] font-black md:text-[32px]">سعر رمزي</b> : <b className="whitespace-nowrap text-[clamp(36px,4.600vw,56px)] font-black leading-[1.2] text-[#EACD2C] tabular-nums">{money(due)}<small className="mr-2 text-[17px] text-white">جنيه</small></b>}</div>
        {w && <div role="radiogroup" aria-label="طريقة الدفع" className="pd-seg relative mt-4 flex rounded-full p-1.5 md:mt-5 lg:max-w-[430px]">{([["wallet", "المحفظة", PiWalletFill], ["code", "كود", PiKeyFill]] as const).map(([k, t, I]) => <button key={k} type="button" role="radio" aria-checked={way === k} disabled={busy} onClick={() => swap(k)} className="relative flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-full text-[17.500px] font-black">{way === k && <motion.i layoutId="pd-seg" className="absolute inset-0 block rounded-full bg-[#FFFFFF]" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}<span className={`relative flex items-center gap-2 transition-colors ${way === k ? "text-[#17112B]" : "text-white"}`}><I size={22} />{t}</span></button>)}</div>}
        <div className="relative mx-auto mt-4 grid w-full max-w-[430px] md:mt-5 lg:max-w-none lg:grid-cols-[minmax(0,1.38fr)_minmax(0,1fr)] lg:items-center lg:gap-x-10">
          <div className="mx-auto w-full max-w-[430px]">
          {/* البطاقات */}
          <div className="pd-win relative" style={{ paddingTop: w ? PEEK : 0 }}>
            <div aria-hidden className="aspect-[1.62] w-full" />
            {w && card("wallet", "المحفظة", <WalletCard w={w} name={user?.name || student.name} />)}
            {card("code", "كود", <Coupon><CodeBox value={v} onChange={(x) => { setV(x); setErr(""); }} bad={!!err && way === "code"} disabled={busy} /></Coupon>)}
          </div>
          {/* مجرى الماكينة */}
          <div aria-hidden className="relative z-10 -mx-3 h-[14px]"><i className="pd-slot absolute inset-0 block rounded-full" /><i className={`absolute left-1/2 top-[5px] block h-1 w-10 -translate-x-1/2 rounded-full ${busy ? "pd-led bg-[#EACD2C]" : "bg-[#3B3353]"}`} /></div>
          </div>
          <div className="max-lg:contents">
          <div className="mt-5 flex flex-col gap-3 lg:mt-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={way} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className={`flex flex-col justify-center ${w ? "min-h-[84px]" : "mt-2"}`}>
                {way === "code" ? <a href={waLink(o)} target="_blank" rel="noopener noreferrer" className="pd-wa flex items-center gap-3.5 rounded-[24px] p-3.5"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#FFFFFF] text-[#157A4C]"><PiWhatsappLogoFill size={29} /></span><span className="min-w-0"><b className="block text-[18px] font-black leading-[1.55]">لسه معندكش كود؟ اشتريه</b><span className="block text-[15px] font-bold leading-[1.6]">{student.center ? "الرسالة جاهزة، وابعت معاها صورة وصل السنتر" : "الرسالة جاهزة باسمك وصفك والكورس"}</span></span></a>
                  : check ? say("نأكد إنك طالب سنتر الأول", "ابعت صورة وصل السنتر على واتساب مرة واحدة بس، وبعدها تدفع بالسعر الرمزي من محفظتك على طول.")
                  : due === null ? say("سعر السنتر لسه متحددش", "كلّم التيم على واتساب، وأول ما السعر يتحدد هتقدر تدفع من هنا.")
                  : <Sum has={was.current} due={due} />}
              </motion.div>
            </AnimatePresence>
            {err && <p role="alert" className="rounded-[18px] bg-[#FBE0DB] px-4 py-2.5 text-[16px] font-black leading-[1.7] text-[#8F1D10]">{err}</p>}
            {way === "wallet" && (check || due === null) ? <a href={wa} target="_blank" rel="noopener noreferrer" className={go}><PiWhatsappLogoFill size={28} /> {check ? "ابعت الوصل" : "كلّم التيم"}</a>
              : way === "wallet" && short > 0 ? <button type="button" onClick={() => navigate(`/dashboard/wallet?need=${short}`)} className={go}><PiWalletFill size={26} /> اشحن {money(short)} جنيه</button>
              : <button type="submit" disabled={busy} className={go}>{busy ? <><i className="block h-5 w-5 animate-spin rounded-full border-[3px] border-current border-t-transparent" /> بنفتح الكورس</> : way === "wallet" ? `ادفع ${money(due!)} جنيه` : "افتح الكورس"}</button>}
          </div>
          </div>
        </div>
      </motion.form>
      <div className="max-xl:hidden"><InvoiceSide o={o} /></div>
    </div>
  );
}
