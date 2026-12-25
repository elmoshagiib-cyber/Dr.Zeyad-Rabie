/**
 * «حسابي» في الموقع (متصفح: كمبيوتر وتابلت وموبايل). التطبيق المتثبّت ليه شكله في ProfilePage.
 * لوحة الطالب فوق بأرقامه، وتحتها بياناته وفواتيره. كل معلومة مكتوبة مرة واحدة بس.
 */
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import QRCode from "react-qr-code";
import { AnimatePresence, motion } from "framer-motion";
import { PiCameraFill, PiCaretDownBold, PiCaretLeftBold, PiCheckBold, PiCircleNotchBold, PiEyeBold, PiEyeSlashBold, PiPlusBold } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { askForCity, CITY_READY } from "@/features/student/components/CityPrompt";
import { money, useWallet } from "@/features/wallet/store";

export type Bill = { id: number; title: string; amount: number; status: string; at: string; until: string | null };
type Props = {
  name: string; avatar?: string; busy: boolean; onPhoto: () => void; grade: string; gradeKey: string; center: boolean; id?: number | string; code: string;
  info: { phone?: string; parent?: string; gov?: string; city?: string | null; ready: boolean };
  stats: { points: number; rank: number | null } | null;
  bills: Bill[]; loading: boolean; onBill: (id: number) => void;
  pass: { a: string; b: string; setA: (v: string) => void; setB: (v: string) => void; save: () => void; busy: boolean; error: string; ok: boolean; level: { label: string; color: string; width: string } | null };
};

const day = (d: string) => new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
const daysWord = (n: number) => (n === 1 ? "يوم واحد" : n === 2 ? "يومين" : n <= 10 ? `${n} أيام` : `${n} يوم`);
const SAY: Record<string, string> = { pending: "بتتراجع", rejected: "اترفضت", cancelled: "اتلغت" };

/** فاتورة صغيرة بسنان القص، لونها من حالتها */
const Slip = ({ live }: { live: boolean }) => (
  <svg aria-hidden viewBox="0 0 44 54" className="h-[54px] w-11 shrink-0"><path d="M5 0H39A5 5 0 0 1 44 5V49L38.500 54L33 49L27.500 54L22 49L16.500 54L11 49L5.500 54L0 49V5A5 5 0 0 1 5 0Z" className="pw-slip" /><path d="M5 0H39A5 5 0 0 1 44 5V17H0V5A5 5 0 0 1 5 0Z" fill={live ? "#6323E6" : "#8C8C96"} /><circle cx="22" cy="17" r="6.500" fill={live ? "#EACD2C" : "#C9C9D0"} /><path d="M10 31H34M16 39H28" className="pw-slip-l" strokeWidth="3" strokeLinecap="round" /></svg>
);

/** سداسي حلقة البنزين بأركان ناعمة، ومنه إطار الصورة والرسمة اللي وراها */
const hex = (cx: number, cy: number, r: number, q: number) => {
  const p = Array.from({ length: 6 }, (_, i) => [cx + r * Math.sin((i * Math.PI) / 3), cy - r * Math.cos((i * Math.PI) / 3)]), at = (i: number, j: number) => { const [x, y] = p[i % 6], [u, v] = p[(j + 6) % 6]; return `${(x + ((u - x) * q) / r).toFixed(1)} ${(y + ((v - y) * q) / r).toFixed(1)}`; };
  return `M${p.map(([x, y], i) => `${at(i, i + 5)}Q${x.toFixed(1)} ${y.toFixed(1)} ${at(i, i + 1)}`).join("L")}Z`;
};
const RIM = hex(100, 104, 98, 24), PHOTO = hex(100, 104, 86, 21);
/** سلسلة حلقات مرتبطة بروابط، مرة واحدة كبيرة بدل نقشة متكررة */
const S3 = Math.sqrt(3), RINGS = [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, -2], [2.5, -1]].map(([x, y]) => [x * S3 * 70 + 90, y * 105 + 190]);
const Chain = () => <svg aria-hidden viewBox="0 0 480 400" preserveAspectRatio="xMidYMid slice" className="pw-chain absolute inset-y-0 left-0 h-full"><g fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{RINGS.map(([x, y], i) => <path key={i} d={hex(x, y, 70, 1)} />)}{[0, 4, 8].map((i) => <circle key={i} cx={RINGS[i][0]} cy={RINGS[i][1]} r="40" />)}</g></svg>;

const Fig = ({ k, to, children }: { k: string; to: string; children: ReactNode }) => (
  <Link to={to} className="pw-fig block min-w-0"><b className="block whitespace-nowrap text-[clamp(23px,6.6vw,28px)] font-black leading-[1.25] md:text-[clamp(34px,2.700vw,42px)] tabular-nums">{children}</b><span className="mt-0.5 flex items-center gap-1.5 text-[15.500px] font-extrabold leading-[1.6] md:text-[17px]">{k}<PiCaretLeftBold size={13} className="pw-ar max-md:hidden" /></span></Link>
);

const Row = ({ k, children }: { k: string; children: ReactNode }) => <div className="pw-row flex min-h-[62px] items-center justify-between gap-5 py-3"><dt className="pw-m shrink-0 text-[16.500px] font-bold">{k}</dt><dd className="text-left text-[17.500px] font-black leading-[1.6] md:text-[18.500px]">{children}</dd></div>;

function Password({ p }: { p: Props["pass"] }) {
  const [open, setOpen] = useState(false), [see, setSee] = useState(false);
  const field = (v: string, set: (v: string) => void, label: string) => <label className="pw-in flex h-[58px] items-center gap-2 rounded-[20px] px-5"><input type={see ? "text" : "password"} value={v} onChange={(e) => set(e.target.value)} placeholder={label} aria-label={label} autoComplete="new-password" dir={v ? "ltr" : "rtl"} className="h-full w-full min-w-0 bg-transparent text-[17px] font-bold outline-none" /></label>;
  return (
    <div className="pw-row">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[62px] w-full cursor-pointer items-center justify-between gap-4 py-3 text-right"><span className="pw-m text-[16.500px] font-bold">كلمة السر</span><span className="pw-link flex items-center gap-2 text-[17.500px] font-black">غيّرها <PiCaretDownBold size={16} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} /></span></button>
      <AnimatePresence initial={false}>{open && (
        <motion.form initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.22, 0.8, 0.24, 1] }} className="overflow-hidden" onSubmit={(e) => { e.preventDefault(); p.save(); }}>
          <div className="flex flex-col gap-2.5 pb-5 pt-1">
            {field(p.a, p.setA, "كلمة السر الجديدة")}
            {p.level && <div className="flex items-center gap-3 px-1"><span className="pw-bar h-2 flex-1 overflow-hidden rounded-full"><i className="block h-full rounded-full transition-[width] duration-300" style={{ width: p.level.width, background: p.level.color }} /></span><span className="w-[88px] shrink-0 text-[15px] font-black">{p.level.label}</span></div>}
            {field(p.b, p.setB, "اكتبها تاني")}
            {p.error && <p role="alert" className="pw-bad px-1 text-[16px] font-black leading-[1.7]">{p.error}</p>}
            {p.ok && <p role="status" className="pw-good flex items-center gap-2 px-1 text-[16px] font-black leading-[1.7]"><PiCheckBold size={18} /> كلمة السر اتغيّرت</p>}
            <div className="flex gap-2.5"><button type="submit" disabled={p.busy || !p.a || !p.b} className="pw-b pw-main flex h-[56px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full text-[18px] font-black disabled:cursor-default disabled:opacity-45">{p.busy ? <PiCircleNotchBold size={21} className="animate-spin" /> : "احفظ"}</button><button type="button" onClick={() => setSee(!see)} aria-label={see ? "اخفي كلمة السر" : "ورّيني كلمة السر"} aria-pressed={see} className="pw-b pw-in flex h-[56px] w-[56px] shrink-0 cursor-pointer items-center justify-center rounded-full">{see ? <PiEyeSlashBold size={22} /> : <PiEyeBold size={22} />}</button></div>
          </div>
        </motion.form>)}</AnimatePresence>
    </div>
  );
}

export function ProfileWeb({ name, avatar, busy, onPhoto, grade, gradeKey, center, id, code, info, stats, bills, loading, onBill, pass }: Props) {
  const w = useWallet(), [all, setAll] = useState(false), [broken, setBroken] = useState("");
  const live = bills.filter((b) => b.status === "verified" && b.until && new Date(b.until) > new Date()), shown = all ? bills : bills.slice(0, 4);
  const num = (v?: string) => (v ? <bdi dir="ltr" className="tabular-nums">{v}</bdi> : "مش متسجّل");
  const qr = JSON.stringify({ p: "zeyadrabie", id: id ?? null, code: code || null, name, type: center ? "center" : "online" });
  const figs = <>
    {w && <Fig k="المحفظة" to="/dashboard/wallet">{money(w.balance)} <small className="text-[13.500px] font-black md:text-[18px]">جنيه</small></Fig>}
    <Fig k="كورساتك" to="/dashboard/courses">{live.length}</Fig>
    <Fig k="نقاطك" to="/dashboard/leaderboard">{Math.round(stats?.points || 0)}</Fig>
    {!!stats?.rank && <Fig k="ترتيبك" to="/dashboard/leaderboard">{stats.rank}</Fig>}
  </>;
  return (
    <div className="dk-in pw">
      {/* كارنيه الطالب: الجزء البنفسجي ليه، والكعب الأبيض للسنتر */}
      <section className="pw-card relative flex flex-col text-white lg:flex-row">
        <div className="pw-top relative min-w-0 flex-1 overflow-hidden rounded-[34px] p-5 md:rounded-[44px] md:p-8 lg:p-10">
          <Chain />
          <div className="relative flex items-center gap-4 md:gap-8 lg:gap-10">
            <div className="relative w-[116px] shrink-0 md:w-[186px] lg:w-[216px]">
              <svg viewBox="0 0 200 208" role="img" aria-label={`صورة ${name}`} className="block h-auto w-full"><defs><clipPath id="pw-hex"><path d={PHOTO} /></clipPath></defs><path d={RIM} fill="#EACD2C" /><path d={PHOTO} fill="#17112B" />{avatar && broken !== avatar ? <image href={avatar} x="14" y="18" width="172" height="172" preserveAspectRatio="xMidYMid slice" clipPath="url(#pw-hex)" onError={() => setBroken(avatar)} /> : <text x="100" y="128" textAnchor="middle" fontSize="80" fontWeight="900" fill="#EACD2C">{name.trim()[0]}</text>}</svg>
              <button type="button" onClick={onPhoto} disabled={busy} aria-label="غيّر صورتك" className="pw-b pw-cam absolute bottom-0 left-0 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white text-[#17112B] md:h-[52px] md:w-[52px]">{busy ? <PiCircleNotchBold size={21} className="animate-spin" /> : <PiCameraFill size={22} />}</button>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-[clamp(23px,3.300vw,48px)] font-black leading-[1.45] [text-wrap:balance]">{name}</h2>
              <p className="mt-1 text-[16px] font-extrabold leading-[1.7] md:mt-1.5 md:text-[20px]">{grade} <span className="whitespace-nowrap text-[#EACD2C] max-md:block md:mr-3">{center ? "طالب سنتر" : "طالب أونلاين"}</span></p>
              <div className="pw-figs mt-7 hidden xl:flex">{figs}</div>
            </div>
          </div>
          <div className="pw-figs relative mt-6 flex md:mt-7 xl:hidden">{figs}</div>
        </div>
        {center ? <figure className="pw-stub flex shrink-0 items-center rounded-[34px] bg-[#EACD2C] text-[#17112B] md:rounded-[44px] lg:flex-col lg:justify-center lg:text-center gap-4 p-4 md:gap-6 md:p-5 lg:w-[250px] lg:gap-3 lg:p-6"><span className="shrink-0 rounded-[22px] bg-white p-3 lg:rounded-[28px] lg:p-4"><QRCode value={qr} size={256} level="M" fgColor="#17112B" className="h-[92px] w-[92px] md:h-[116px] md:w-[116px] lg:h-[152px] lg:w-[152px]" /></span><figcaption className="min-w-0"><span className="block text-[16px] font-black leading-[1.6] md:text-[18px]">كارنيه السنتر</span><bdi dir="ltr" className="block text-right text-[36px] font-black leading-[1.15] tabular-nums md:text-[44px] lg:text-center lg:text-[42px]">{code || "—"}</bdi></figcaption></figure>
          : <div className="pw-stub flex shrink-0 items-center rounded-[34px] bg-[#EACD2C] text-[#17112B] md:rounded-[44px] lg:flex-col lg:justify-center lg:text-center justify-between gap-4 px-6 py-4 md:px-8 lg:w-[220px] lg:p-6"><span className="text-[17px] font-black leading-[1.6] md:text-[19px]">كودك</span><bdi dir="ltr" className="text-[38px] font-black leading-[1.15] tabular-nums md:text-[50px]">{code || "—"}</bdi></div>}
      </section>

      <div className="mt-4 grid items-start gap-4 md:mt-5 md:gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        {/* بياناته */}
        <section className="pw-box rounded-[34px] px-5 pb-2 pt-5 md:rounded-[40px] md:px-8 md:pb-3 md:pt-7">
          <h2 className="pw-h text-[clamp(26px,2.700vw,34px)] font-black leading-[1.5]">{kashida("بياناتك", 1)}</h2>
          <dl className="mt-1.5">
            <Row k="موبايلك">{num(info.phone)}</Row>
            <Row k="ولي الأمر">{num(info.parent)}</Row>
            <Row k="المحافظة">{info.gov || "مش متسجّلة"}</Row>
            {info.city ? <Row k="المدينة">{info.city}</Row> : CITY_READY && info.ready && <Row k="المدينة"><button type="button" onClick={askForCity} className="pw-b pw-add flex h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-[16.500px] font-black"><PiPlusBold size={16} /> ضيفها</button></Row>}
          </dl>
          <Password p={pass} />
        </section>

        {/* الفواتير */}
        <section className="pw-box rounded-[34px] px-5 pb-3 pt-5 md:rounded-[40px] md:px-8 md:pb-4 md:pt-7">
          <h2 className="pw-h text-[clamp(26px,2.700vw,34px)] font-black leading-[1.5]">{kashida("فواتيرك", 1)}</h2>
          {loading ? <div className="mt-3 flex flex-col gap-3 pb-3">{[0, 1, 2].map((i) => <i key={i} className="pw-sk block h-[74px] animate-pulse rounded-[22px]" />)}</div>
            : !bills.length ? <div className="flex flex-col items-center gap-4 pb-6 pt-5 text-center"><Slip live /><p className="text-[19px] font-black leading-[1.7]">لسه مفيش فواتير<span className="pw-m block text-[16.500px] font-bold">أول اشتراك هتلاقي فاتورته هنا</span></p><Link to={gradeKey ? `/grade/${encodeURIComponent(gradeKey)}` : "/#courses"} className="pw-b pw-main flex h-[56px] items-center gap-2.5 rounded-full px-8 text-[18px] font-black">شوف الكورسات <PiCaretLeftBold size={17} /></Link></div>
            : <ul className="mt-1.5">{shown.map((b) => {
              const left = b.until ? Math.ceil((+new Date(b.until) - Date.now()) / 864e5) : 0, on = b.status === "verified" && left > 0;
              return <li key={b.id} className="pw-row"><button type="button" onClick={() => onBill(b.id)} className="pw-bill flex w-full cursor-pointer items-center gap-4 py-4 text-right md:gap-5"><Slip live={on} /><span className="min-w-0 flex-1"><b className="block text-[17.500px] font-black leading-[1.55] md:text-[19px]">{b.title}</b><span className="pw-m block text-[15.500px] font-bold leading-[1.65]">{day(b.at)}</span><span className={`block text-[15.500px] font-black leading-[1.65] ${on ? "pw-link" : "pw-m"}`}>{b.status !== "verified" ? SAY[b.status] || SAY.pending : on ? `فاضل ${daysWord(left)}` : "خلصت مدتها"}</span></span><span className="shrink-0 text-left"><b className="block text-[25px] font-black leading-[1.2] tabular-nums md:text-[29px]">{money(b.amount)}</b><span className="pw-m block text-[15px] font-bold">جنيه</span></span></button></li>;
            })}</ul>}
          {bills.length > 4 && <button type="button" onClick={() => setAll(!all)} className="pw-b pw-in mb-3 mt-2 flex h-[54px] w-full cursor-pointer items-center justify-center rounded-full text-[17px] font-black">{all ? "أقل" : `كل الفواتير، ${bills.length}`}</button>}
        </section>
      </div>
      <style>{`
        .pw-top { background: #6323E6; } html.dark .pw-top { background: #4814B0; } .pw-chain { opacity: .15; }
        .pw-figs { justify-content: space-between; gap: 12px; } @media (min-width: 1280px) { .pw-figs { justify-content: flex-start; gap: clamp(26px, 3.4vw, 62px); } }
        .pw-ar { opacity: .75; transition: transform .25s; } @media (hover: hover) { .pw-fig:hover b { color: #EACD2C; } .pw-fig:hover .pw-ar { transform: translateX(-4px); } .pw-bill:hover b { color: #6323E6; } html.dark .pw-bill:hover b { color: #EACD2C; } }
        /* خط القطع بين الكارنيه وكعبه */
        .pw-stub { position: relative; } .pw-stub::before { content: ""; position: absolute; top: -2px; left: 38px; right: 38px; border-top: 4px dotted #17112B; }
        @media (min-width: 1024px) { .pw-stub::before { top: 48px; bottom: 48px; left: auto; right: -2px; border-top: 0; border-right: 4px dotted #17112B; } }
        .pw-box { background: #F4F4F5; color: #14101F; } html.dark .pw-box { background: #17171B; color: #F5F5F7; } .pw-m { color: #5F5F67; } html.dark .pw-m { color: #A0A0AA; } .pw-h { color: #6323E6; } html.dark .pw-h { color: #FFFFFF; } .pw-link { color: #6323E6; } html.dark .pw-link { color: #EACD2C; }
        .pw-row + .pw-row, dl + .pw-row { border-top: 1.5px solid #E2E2E6; } html.dark :is(.pw-row + .pw-row, dl + .pw-row) { border-color: #2B2B31; } .pw-in, .pw-sk { background: #FFFFFF; } html.dark :is(.pw-in, .pw-sk) { background: #26262B; } .pw-in input::placeholder { color: #65656E; } html.dark .pw-in input::placeholder { color: #A0A0AA; } label.pw-in:focus-within { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark label.pw-in:focus-within { box-shadow: inset 0 0 0 2.5px #EACD2C; } .pw-bar { background: #DCDCE1; } html.dark .pw-bar { background: #33333A; }
        .pw-main { background: #6323E6; color: #FFFFFF; } .pw-add, html.dark .pw-main { background: #EACD2C; color: #17112B; } .pw-bad { color: #C2321F; } html.dark .pw-bad { color: #FF9C8C; } .pw-good { color: #0F7A4A; } html.dark .pw-good { color: #4ADE80; }
        .pw-slip { fill: #FFFFFF; } html.dark .pw-slip { fill: #ECECF0; } .pw-slip-l { stroke: #CFCFD6; } .pw-b { transition: transform .3s cubic-bezier(.34,1.56,.64,1); -webkit-tap-highlight-color: transparent; } .pw-b:not(:disabled):active { transform: scale(.96); } .pw :is(a, button):focus-visible { outline: 3px solid #EACD2C; outline-offset: -3px; }
      `}</style>
    </div>
  );
}
