/**
 * الاشتراك في كورس مدفوع، خطوتين:
 *   /checkout/:id        الفاتورة (تذكرة ليها كعب أصفر فيه الإجمالي وزرار الدفع)
 *   /checkout/:id/code   ماكينة الدفع: من المحفظة أو بكود، وبعدها الفاتورة بتتطبع منها (Print)
 * طالب السنتر ليه سعر رمزي، فبنطلب منه وصل السنتر في الرسالة.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { PiArrowLeftBold, PiArrowRightBold, PiCheckBold, PiKeyFill, PiReceiptFill, PiWalletFill } from "react-icons/pi";
import { Navbar } from "@/components/layout/Navbar";
import { kashida } from "@/components/ui/KTitle";
import { Flask } from "@/components/ui/ChemDoodles";
import { img } from "@/features/home/components/HomeFeed";
import { useApp } from "@/context/AppContext";
import { refreshWallet, useWallet } from "@/features/wallet/store";
import { Art, EASE, PayStyle } from "./kit";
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

const Row = ({ k, children }: { k: string; children: ReactNode }) => <div className="min-w-0"><dt className="text-[14.500px] font-bold leading-[1.6] text-white">{k}</dt><dd className="truncate text-[17px] font-black leading-[1.6] md:text-[18.500px]">{children}</dd></div>;

function Invoice({ o, wallet, onPay }: { o: Order; wallet: boolean; onPay: () => void }) {
  const { course, student } = o, src = img(course.thumbnail) || img(course.cover_image), price = o.due;
  return (
    <motion.article initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.55, ease: EASE }} className="ck-tk mt-6 grid md:mt-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      {/* الفاتورة */}
      <div className="ck-paper rounded-t-[34px] p-3 lg:rounded-[40px] lg:rounded-l-none lg:p-4">
        <div className="ck-slab relative overflow-hidden rounded-[26px] px-5 py-6 text-white md:px-8 md:py-7 lg:rounded-[28px]">
          <Art />
          <div className="relative">
            <div className="flex items-center justify-between gap-4"><span className="text-[16px] font-bold leading-[1.6]">فاتورة باسم</span><span className="shrink-0 rounded-full bg-[#EACD2C] px-4 text-[14.500px] font-black leading-[2.2] text-[#17112B]">لسه متدفعتش</span></div>
            <h1 className="mt-1 text-[clamp(25px,3.1vw,38px)] font-black leading-[1.5] text-balance">{student.name}</h1>
            <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-4">
              <Row k="الصف">{student.grade.replace("الصف ", "") || "—"}</Row>
              <Row k="نوع الطالب">{student.center ? "سنتر" : "أونلاين"}</Row>
              <Row k="التاريخ">{new Date().toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" })}</Row>
              <Row k="رقم الطلب"><bdi dir="ltr" className="tabular-nums">{o.no}</bdi></Row>
            </dl>
          </div>
        </div>
        <div className="flex items-center gap-4 px-2 pb-4 pt-5 md:gap-6 md:px-4 md:pb-5 md:pt-6">
          <span className="ck-img relative block aspect-[16/10] w-[38%] max-w-[230px] shrink-0 overflow-hidden rounded-[18px] md:rounded-[22px]"><span aria-hidden className="absolute inset-0 m-auto h-14 w-14"><Flask /></span>{src && <img src={src} alt="" className="relative h-full w-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}</span>
          <span className="min-w-0 flex-1"><b className="ck-t block text-[clamp(20px,2.500vw,30px)] font-black leading-[1.5]">{course.title}</b><span className="ck-m block text-[15.500px] font-bold leading-[1.7] md:text-[17px]">كل الدروس والامتحانات والواجبات</span></span>
        </div>
      </div>
      {/* الكعب: الإجمالي والدفع */}
      <div className="ck-stub relative flex flex-col justify-between overflow-visible rounded-b-[34px] bg-[#EACD2C] px-6 pb-6 pt-8 text-[#17112B] md:px-9 lg:rounded-[40px] lg:rounded-r-none lg:px-8 lg:py-8">
        <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[inherit]"><Art color="#17112B" o={0.3} /></span>
        <i aria-hidden className="ck-cut absolute block" /><i aria-hidden className="ck-hole ck-h1 absolute block rounded-full" /><i aria-hidden className="ck-hole ck-h2 absolute block rounded-full" />
        <div className="relative max-lg:flex max-lg:flex-wrap max-lg:items-end max-lg:justify-between max-lg:gap-x-6">
          <div>
            <span className="block text-[17px] font-extrabold leading-[1.6]">الإجمالي</span>
            {price === null ? <b className="block text-[clamp(40px,4.200vw,54px)] font-black leading-[1.35]">سعر {kashida("رمزي", 1)}</b> : <b className="block whitespace-nowrap text-[clamp(60px,6.200vw,84px)] font-black leading-[1.15] tabular-nums">{price}<small className="mr-2 text-[21px] font-black">جنيه</small></b>}
          </div>
          <p className="text-[16.500px] font-bold leading-[1.75] max-lg:w-full lg:mt-3">{price === null ? "عشان انت طالب سنتر. التيم هيقولك المبلغ بعد ما يشوف وصل السنتر." : student.center ? "ده السعر الرمزي لطلاب السنتر." : wallet ? "من محفظتك، أو بكود الاشتراك." : "بتدفع مع التيم على واتساب، وبيوصلك كود يفتح الكورس."}</p>
        </div>
        <button type="button" onClick={onPay} className="ck-btn relative mt-6 flex h-[66px] w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#6323E6] text-[20px] font-black text-white">{price === null ? "كمّل الاشتراك" : `ادفع ${price} جنيه`} <PiArrowLeftBold size={20} /></button>
      </div>
    </motion.article>
  );
}

export default function CheckoutPage() {
  const { id = "" } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useApp();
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
            : <Invoice o={o} wallet={!!w} onPay={() => navigate(`/checkout/${id}/code`)} />}
        </main>
        <PayStyle />
        <style>{`
          .ck { background: #FFFFFF; --pg: #FFFFFF; } html.dark .ck { background: #000000; --pg: #000000; }
          .ck-t { color: #14101F; } html.dark .ck-t { color: #F5F5F7; } .ck-m { color: #5F5F67; } html.dark .ck-m { color: #A0A0AA; } .ck-h { color: #6323E6; } html.dark .ck-h { color: #FFFFFF; } .ck-err { color: #C2321F; } html.dark .ck-err { color: #F87171; }
          .ck-paper { background: #F4F4F5; } html.dark .ck-paper { background: #17171B; } .ck-slab { background: #6323E6; } html.dark .ck-slab { background: #4E18BF; } .ck-img { background: #E4E4E7; color: #BDBDC6; } html.dark .ck-img { background: #26262B; color: #45454E; }
          .ck-on { background: #6323E6; color: #FFFFFF; } html.dark .ck-on { background: #EACD2C; color: #17112B; } .ck-off { background: #E9E9EC; } html.dark .ck-off { background: #26262B; } .ck-line { background: #E4E4E8; } html.dark .ck-line { background: #2B2B31; }
          .ck-cell { background: #FFFFFF; color: #14101F; box-shadow: inset 0 0 0 2px #DEDEE3; transition: box-shadow .2s; } html.dark .ck-cell { background: #0C0C0E; color: #F5F5F7; box-shadow: inset 0 0 0 2px #34343B; } .ck-now { box-shadow: inset 0 0 0 3px #6323E6 !important; } html.dark .ck-now { box-shadow: inset 0 0 0 3px #EACD2C !important; } .ck-bad { box-shadow: inset 0 0 0 3px #C2321F !important; } html.dark .ck-bad { box-shadow: inset 0 0 0 3px #F87171 !important; } .ck-dash { background: #B9B9C1; } html.dark .ck-dash { background: #55555F; }
          .ck-btn { transition: transform .35s cubic-bezier(.34,1.56,.64,1), background-color .25s; -webkit-tap-highlight-color: transparent; } .ck-btn:active { transform: scale(.97); } @media (hover: hover) { .ck-btn:hover { transform: translateY(-3px); } } .ck :is(button, a):focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; } .ck .bg-\\[\\#EACD2C\\]:focus-visible { outline-color: #FFFFFF; }
          /* خط التقطيع: بالعرض على الموبايل، وبالطول على الكمبيوتر */
          .ck-cut { left: 26px; right: 26px; top: -2px; border-top: 4px dotted var(--pg); } .ck-hole { width: 34px; height: 34px; background: var(--pg); top: -17px; } .ck-h1 { right: -17px; } .ck-h2 { left: -17px; }
          @media (min-width: 1024px) { .ck-cut { left: auto; right: -2px; top: 30px; bottom: 30px; border-top: 0; border-right: 4px dotted var(--pg); } .ck-hole { width: 40px; height: 40px; right: -20px; left: auto; } .ck-h1 { top: -20px; } .ck-h2 { top: auto; bottom: -20px; } }
          @media (prefers-reduced-motion: no-preference) { .ck-rc { animation: ck-rc 3.6s ease-in-out infinite; } } @keyframes ck-rc { 50% { transform: rotate(-6deg) translateY(-3px); } }
        `}</style>
      </div>
    </MotionConfig>
  );
}
