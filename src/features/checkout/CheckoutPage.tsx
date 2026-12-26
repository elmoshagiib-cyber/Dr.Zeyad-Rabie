/**
 * الاشتراك في كورس مدفوع، خطوتين:
 *   /checkout/:id        الفاتورة (InvoiceCard)
 *   /checkout/:id/code   الدفع ببطاقة المحفظة أو بكود (Pay)، وبعدها الفاتورة بتتطبع (Print)
 * طالب السنتر ليه سعر رمزي، فبنطلب منه وصل السنتر في الرسالة.
 */
import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { PiArrowRightBold, PiCheckBold, PiKeyFill, PiReceiptFill, PiWalletFill } from "react-icons/pi";
import { Navbar } from "@/components/layout/Navbar";
import { useApp } from "@/context/AppContext";
import { gradeUrl, useMyGrade } from "@/lib/myGrade";
import { refreshWallet, useWallet } from "@/features/wallet/store";
import { EASE, PayStyle } from "./kit";
import { InvoiceCard } from "./InvoiceCard";
import { Pay } from "./Pay";
import { Print } from "./Print";
import { loadOrder, type Order } from "./parts";

const kept: Record<string, Order> = {};

/** الخطوتين فوق: خط بيتملي بين الفاتورة والكود */
function Steps({ code, wallet, onBack }: { code: boolean; wallet: boolean; onBack: () => void }) {
  const dot = (on: boolean, done: boolean, I: typeof PiKeyFill, t: string) => <span className={`flex items-center gap-2.5 text-[16px] font-black md:text-[18px] ${on || done ? "ck-t" : "ck-m"}`}><span className={`flex h-11 w-11 items-center justify-center rounded-full ${on || done ? "ck-on" : "ck-off"}`}>{done ? <PiCheckBold size={19} /> : <I size={22} />}</span>{t}</span>;
  return (
    <div className="flex items-center gap-3 md:gap-5">
      <button type="button" onClick={onBack} aria-label="رجوع" className="ck-off ck-t flex app:hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full"><PiArrowRightBold size={19} /></button>
      <div className="mr-auto flex items-center gap-3 md:gap-4" role="img" aria-label={code ? "الخطوة التانية من اتنين: الدفع" : "الخطوة الأولى من اتنين: الفاتورة"}>
        {dot(!code, code, PiReceiptFill, "الفاتورة")}
        <span className="ck-line relative block h-[4px] w-9 overflow-hidden rounded-full md:w-20"><motion.i initial={{ width: code ? "0%" : "0%" }} animate={{ width: code ? "100%" : "0%" }} transition={{ duration: 0.7, delay: 0.15, ease: EASE }} className="ck-on absolute inset-y-0 right-0 block rounded-full" /></span>
        {dot(code, false, wallet ? PiWalletFill : PiKeyFill, wallet ? "الدفع" : "الكود")}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const { id = "" } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useApp(), mine = useMyGrade();
  const w = useWallet();
  const code = pathname.endsWith("/code"), key = `${user?.studentId}:${id}`;
  const [o, setO] = useState<Order | null | undefined>(kept[key]);
  const [fail, setFail] = useState(false), [done, setDone] = useState(false), [again, setAgain] = useState(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true; setFail(false);
    if (user) loadOrder(id, user).then((x) => { if (!alive.current) return; setO(x); if (x) kept[key] = x; }, () => alive.current && setFail(true));
    return () => { alive.current = false; };
  }, [key, again]); // eslint-disable-line react-hooks/exhaustive-deps

  if (o && !done && (o.owned || o.course.is_free)) return <Navigate to={`/courses/${id}`} replace />;
  if (o && !done && !o.owned && mine && o.course.grade && o.course.grade !== mine) return <Navigate to={gradeUrl(mine)} replace />;
  const say = (t: string, b: string, f: () => void) => <div className="ck-paper mt-8 rounded-[34px] px-6 py-14 text-center"><p className="ck-t text-[23px] font-black leading-[1.7]">{t}</p><button type="button" onClick={f} className="ck-btn ck-on mt-5 h-[56px] cursor-pointer rounded-full px-9 text-[17px] font-black">{b}</button></div>;
  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="ck min-h-[100dvh]">
        <Navbar />
        <main className="mx-auto w-full max-w-[1120px] px-4 pb-14 pt-[calc(90px+var(--nb-banner,0px))] md:px-7 md:pt-[calc(116px+var(--nb-banner,0px))]">
          {!done && <Steps code={code} wallet={!!w} onBack={() => navigate(code ? `/checkout/${id}` : `/courses/${id}`, { replace: true })} />}
          {done && o ? <Print o={o} onGo={() => navigate(`/courses/${id}`, { replace: true })} />
            : fail && !o ? say("معرفناش نجيب بيانات الكورس. اتأكد من النت.", "جرّب تاني", () => setAgain((n) => n + 1))
            : o === null ? say("الكورس ده مش موجود", "كل الكورسات", () => navigate(user?.grade ? `/grade/${encodeURIComponent(user.grade)}` : "/"))
            : !o ? <div aria-hidden className="mt-8 grid gap-4 lg:grid-cols-[1fr_340px]"><div className="ck-paper h-[400px] animate-pulse rounded-[36px]" /><div className="ck-paper h-[250px] animate-pulse rounded-[36px] lg:h-auto" /></div>
            : code ? <Pay o={o} w={w} onDone={() => { delete kept[key]; setDone(true); refreshWallet(); window.scrollTo({ top: 0 }); }} />
            : <InvoiceCard o={o} wallet={!!w} onPay={() => navigate(`/checkout/${id}/code`)} />}
        </main>
        <PayStyle />
        <style>{`
          .ck { background: #FFFFFF; --pg: #FFFFFF; } html.dark .ck { background: #000000; --pg: #000000; }
          .ck-t { color: #14101F; } html.dark .ck-t { color: #F5F5F7; } .ck-m { color: #5F5F67; } html.dark .ck-m { color: #A0A0AA; } .ck-h { color: #6323E6; } html.dark .ck-h { color: #FFFFFF; } .ck-err { color: #C2321F; } html.dark .ck-err { color: #F87171; }
          .ck-paper { background: #F4F4F5; } html.dark .ck-paper { background: #17171B; } .ck-slab { background: #6323E6; } html.dark .ck-slab { background: #4E18BF; } .ck-img { background: #E4E4E7; color: #BDBDC6; } html.dark .ck-img { background: #26262B; color: #45454E; }
          .ck-on { background: #6323E6; color: #FFFFFF; } html.dark .ck-on { background: #EACD2C; color: #17112B; } .ck-off { background: #E9E9EC; } html.dark .ck-off { background: #26262B; } .ck-line { background: #E4E4E8; } html.dark .ck-line { background: #2B2B31; }
          .ck-cell { background: #FFFFFF; color: #14101F; box-shadow: inset 0 0 0 2px #DEDEE3; transition: box-shadow .2s; } html.dark .ck-cell { background: #0C0C0E; color: #F5F5F7; box-shadow: inset 0 0 0 2px #34343B; } .ck-now { box-shadow: inset 0 0 0 3px #6323E6 !important; } html.dark .ck-now { box-shadow: inset 0 0 0 3px #EACD2C !important; } .ck-bad { box-shadow: inset 0 0 0 3px #C2321F !important; } html.dark .ck-bad { box-shadow: inset 0 0 0 3px #F87171 !important; } .ck-dash { background: #B9B9C1; } html.dark .ck-dash { background: #55555F; }
          .ck-btn { transition: transform .35s cubic-bezier(.34,1.56,.64,1), background-color .25s; -webkit-tap-highlight-color: transparent; } .ck-btn:active { transform: scale(.97); } @media (hover: hover) { .ck-btn:hover { transform: translateY(-3px); } } .ck :is(button, a):focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; } .ck .bg-\\[\\#EACD2C\\]:focus-visible { outline-color: #FFFFFF; }
          .ck-hr { border-top: 1.5px solid #DFDFE4; } html.dark .ck-hr { border-color: #2E2E35; } .ck-li { border-bottom: 1.5px solid #E6E6EA; } html.dark .ck-li { border-color: #26262C; } .ck-li:last-child { border-color: transparent; } @media (min-width: 768px) { .ck-li:nth-last-child(2) { border-color: transparent; } }
        `}</style>
      </div>
    </MotionConfig>
  );
}
