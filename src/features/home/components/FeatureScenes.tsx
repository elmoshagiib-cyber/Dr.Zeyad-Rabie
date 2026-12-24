/**
 * مشاهد "ليه تختار مستر زياد": كل ميزة متصوّرة زي ما الطالب بيشوفها جوه المنصة، مش رسمة رمزية.
 * المشهد مقاسه 30 × 25 وحدة، والوحدة بتكبر وتصغر مع المكان، فنفس المشهد شغال على الفون والكمبيوتر.
 * الحركة بتشتغل للكارت الظاهر بس (fa-live).
 */
import type { CSSProperties, ReactNode } from "react";
import { PiArrowUpBold, PiCheckBold, PiCheckCircleFill, PiCornersOutBold, PiCrownSimpleFill, PiPauseFill, PiPlayFill, PiSpeakerHighFill, PiXBold } from "react-icons/pi";

const at = (x: number, y: number, w: number, h?: number): CSSProperties => ({ left: `${x}em`, top: `${y}em`, width: `${w}em`, height: h ? `${h}em` : undefined });
const Scene = ({ children }: { children: ReactNode }) => (
  <div aria-hidden className="fx absolute inset-0"><div className="fx-in" dir="rtl">{children}</div></div>
);
/** كلام بمقاس من وحدات المشهد: المقاس بيتكتب جوه عشان الأماكن ما تتأثرش */
const T = ({ s, children, className = "" }: { s: number; children: ReactNode; className?: string }) => <span className={className} style={{ fontSize: `${s}em` }}>{children}</span>;

/* 1: مشغّل الفيديو وقايمة الدروس */
const Video = () => (
  <Scene>
    <div className="fx-ink fx-up absolute overflow-hidden" style={{ ...at(4, 0.5, 25.5, 16.4), borderRadius: "1.6em" }}>
      <T s={1.25} className="absolute right-[1.2em] top-[.85em] font-black text-white">حلقة البنزين</T>
      <svg viewBox="0 0 255 164" className="absolute inset-0 h-full w-full" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ direction: "ltr" }}>
        <g stroke="#FFFFFF" strokeWidth="3.4">
          <path className="fx-draw" pathLength={1} d="M84 42L113 59V93L84 110L55 93V59Z" />
          <path className="fx-draw fx-d2" pathLength={1} d="M84 51L105 63.500M105 89L84 101M63 63.500V88.500" stroke="#EACD2C" />
        </g>
        <g fill="#FFFFFF" fontFamily="Geist Variable, Arial" fontWeight="700" fontSize="12" textAnchor="middle">
          <text x="84" y="33">H</text><text x="125" y="56">H</text><text x="125" y="105">H</text><text x="84" y="127">H</text><text x="43" y="105">H</text><text x="43" y="56">H</text>
        </g>
        <text className="fx-in2" x="189" y="88" fill="#EACD2C" fontFamily="Geist Variable, Arial" fontWeight="800" fontSize="30" textAnchor="middle">C<tspan dy="7" fontSize="18">6</tspan><tspan dy="-7">H</tspan><tspan dy="7" fontSize="18">6</tspan></text>
      </svg>
      <span className="absolute inset-x-[1.3em] bottom-[2.75em] block h-[.32em] rounded-full bg-[#4A4459]" dir="ltr"><i className="fx-play block h-full w-[46%] origin-left rounded-full bg-[#EACD2C]" /></span>
      <span dir="ltr" className="absolute inset-x-[1.3em] bottom-[.75em] flex items-center gap-[.9em] text-white">
        <PiPauseFill style={{ fontSize: "1.45em" }} /><PiSpeakerHighFill style={{ fontSize: "1.35em" }} />
        <T s={0.92} className="font-bold tabular-nums">12:40 / 27:15</T><i className="flex-1" /><T s={0.92} className="font-extrabold">1.5x</T><PiCornersOutBold style={{ fontSize: "1.35em" }} />
      </span>
    </div>
    <div className="fx-w fx-up fx-t1 absolute" style={{ ...at(0.5, 13.6, 17.6), borderRadius: "1.6em", padding: ".7em" }}>
      {[["التهجين", 0], ["حلقة البنزين", 1], ["تفاعلات الإحلال", 2]].map(([t, s]) => (
        <span key={t} className={`flex items-center gap-[.75em] rounded-[1em] px-[.8em] py-[.5em] ${s === 1 ? "bg-[#6323E6] text-white" : ""}`}>
          <i className={`flex h-[1.9em] w-[1.9em] shrink-0 items-center justify-center rounded-full not-italic ${s === 0 ? "bg-[#6323E6] text-white" : s === 1 ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#EFEFF1] text-[#63636B]"}`}>{s === 0 ? <PiCheckBold /> : <PiPlayFill style={{ fontSize: ".85em" }} />}</i>
          <T s={1.18} className="flex-1 font-extrabold leading-[1.6]">{t}</T><T s={0.92} className={`font-bold tabular-nums ${s === 1 ? "" : "text-[#63636B]"}`}>{["18:20", "27:15", "31:05"][s as number]}</T>
        </span>
      ))}
    </div>
  </Scene>
);

/* 2: المعمل: عنصرين من الجدول، والناتج في الكاس */
const El = ({ n, s, name, style, y, className = "" }: { n: number; s: string; name: string; style: CSSProperties; y?: boolean; className?: string }) => (
  <span className={`absolute flex flex-col items-center justify-center ${y ? "bg-[#6323E6] text-white" : "fx-w"} ${className}`} style={{ ...style, borderRadius: "1.7em" }}>
    <T s={1.1} className="absolute left-[.8em] top-[.6em] font-bold tabular-nums">{n}</T>
    <b dir="ltr" className="font-extrabold leading-none" style={{ fontSize: "3.6em", fontFamily: "'Geist Variable', Arial, sans-serif" }}>{s}</b>
    <T s={1.1} className="mt-[.45em] font-extrabold leading-[1.5]">{name}</T>
  </span>
);
const Lab = () => (
  <Scene>
    <El n={11} s="Na" name="صوديوم" y style={at(20.6, 1, 8.8, 9.6)} className="fx-up" />
    <T s={2.7} className="absolute left-[6.78em] top-[1.25em] font-black leading-[1.4]">+</T>
    <El n={17} s="Cl" name="كلور" style={at(9.2, 1, 8.8, 9.6)} className="fx-up fx-t1" />
    <svg viewBox="0 0 300 250" className="absolute inset-0 h-full w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ direction: "ltr" }}>
      <path d="M250 118C250 142 236 154 212 154" stroke="#17112B" strokeWidth="4" className="fx-draw" pathLength={1} /><path d="M221 145L211 154L221 163" stroke="#17112B" strokeWidth="4" className="fx-in2" />
      <path d="M66 118V146L22 220A14 14 0 0 0 34 240H142A14 14 0 0 0 154 220L110 146V118Z" fill="#FFFFFF" />
      <path className="fx-fill" d="M46 180Q67 172 88 180T130 180L154 220A14 14 0 0 1 142 240H34A14 14 0 0 1 22 220Z" fill="#6323E6" />
      {[[62, 226, 5], [88, 219, 7], [112, 228, 4.5]].map(([x, y, r], i) => <circle key={x} cx={x} cy={y} r={r} fill="#EACD2C" className="fx-bub" style={{ animationDelay: `${i * 0.7}s` }} />)}
      <path d="M66 118V146L22 220A14 14 0 0 0 34 240H142A14 14 0 0 0 154 220L110 146V118M56 118H120" stroke="#17112B" strokeWidth="5.500" />
      <path d="M55 205H68M63 192H73" stroke="#FFFFFF" strokeWidth="4" />
    </svg>
    <span className="fx-ink fx-up fx-t2 absolute flex flex-col justify-center text-white" style={{ ...at(16.6, 18, 12.8, 6.2), borderRadius: "1.7em", padding: "0 1.3em" }}>
      <b dir="ltr" className="block text-right font-extrabold leading-[1.3] text-[#EACD2C]" style={{ fontSize: "2.2em", fontFamily: "'Geist Variable', Arial, sans-serif" }}>NaCl</b><T s={1.2} className="font-extrabold leading-[1.6]">ملح الطعام</T>
    </span>
  </Scene>
);

/* 3: سؤال الامتحان والنتيجة */
const Exam = () => (
  <Scene>
    <div className="fx-w fx-up absolute" style={{ ...at(5.5, 0.6, 24), borderRadius: "1.9em", padding: "1.5em 1.6em 1.6em" }}>
      <T s={1.05} className="block font-bold leading-[1.6] text-[#6323E6]">سؤال 10 من 10</T>
      <T s={1.55} className="mt-[.15em] block font-black leading-[1.6]">كام إلكترون في مستوى الطاقة الأخير للكلور؟</T>
      <span className="mt-[1.1em] grid grid-cols-2 gap-[.7em]">
        {[["5", 0], ["7", 1], ["8", 0], ["17", 0]].map(([v, ok]) => (
          <span key={v} className={`flex h-[3.7em] items-center justify-between rounded-[1.15em] px-[1.1em] ${ok ? "bg-[#6323E6] text-white" : "bg-[#F2F2F3]"}`}><T s={1.6} className="font-black tabular-nums">{v}</T>{ok ? <PiCheckCircleFill className="fx-pop text-[#EACD2C]" style={{ fontSize: "1.9em" }} /> : null}</span>
        ))}
      </span>
    </div>
    <div className="fx-y fx-up fx-t2 absolute flex items-center gap-[1.1em]" style={{ ...at(0.4, 17.6, 19.4, 7), borderRadius: "1.9em", padding: "0 1.3em" }}>
      <span className="relative block h-[4.7em] w-[4.7em] shrink-0">
        <svg viewBox="0 0 60 60" className="h-full w-full -rotate-90" fill="none"><circle cx="30" cy="30" r="25" stroke="#CDB11B" strokeWidth="7" /><circle cx="30" cy="30" r="25" stroke="#17112B" strokeWidth="7" strokeLinecap="round" pathLength={1} strokeDasharray="0.9 1" className="fx-ring" /></svg>
        <T s={1.5} className="absolute inset-0 flex items-center justify-center font-black tabular-nums leading-none">9</T>
      </span>
      <span><T s={1.65} className="block font-black leading-[1.5]">9 من 10</T><T s={1.1} className="block font-bold leading-[1.6]">نتيجتك ظهرت في ساعتها</T></span>
    </div>
  </Scene>
);

/* 4: دفتر الأخطاء */
const Mistakes = () => (
  <Scene>
    <span className="fx-up absolute block bg-[#CFB114]" style={{ ...at(6.6, 0.3, 21, 20), borderRadius: "1.9em", rotate: "4deg" }} />
    <div className="fx-w fx-up fx-t1 absolute" style={{ ...at(2.4, 1.8, 25.6), borderRadius: "1.9em", padding: "1.5em 1.6em 1.6em" }}>
      <span className="flex items-center justify-between"><T s={1.6} className="font-black leading-[1.5]">أسئلتي الغلط</T><T s={1.1} className="font-bold text-[#63636B]">باقي 3</T></span>
      <T s={1.35} className="mt-[.9em] block font-extrabold leading-[1.6]">الصيغة الكيميائية لحمض الكبريتيك؟</T>
      <span className="mt-[1em] flex h-[4.5em] items-center gap-[.9em] rounded-[1.25em] bg-[#F2F2F3] px-[1em]">
        <i className="flex h-[2.3em] w-[2.3em] items-center justify-center rounded-full bg-[#DC2626] text-white"><PiXBold style={{ fontSize: "1.25em" }} /></i>
        <T s={1.15} className="flex-1 font-bold text-[#63636B]">إجابتك</T><b dir="ltr" className="relative font-extrabold text-[#63636B]" style={{ fontSize: "1.75em", fontFamily: "'Geist Variable', Arial, sans-serif" }}>H<sub>2</sub>SO<sub>3</sub><i className="absolute -inset-x-[.15em] top-[52%] block h-[.11em] -rotate-[8deg] rounded-full bg-[#DC2626]" /></b>
      </span>
      <span className="fx-up fx-t3 mt-[.7em] flex h-[4.5em] items-center gap-[.9em] rounded-[1.25em] bg-[#6323E6] px-[1em] text-white">
        <i className="fx-pop flex h-[2.3em] w-[2.3em] items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiCheckBold style={{ fontSize: "1.25em" }} /></i>
        <T s={1.15} className="flex-1 font-bold">الصح</T><b dir="ltr" className="font-extrabold" style={{ fontSize: "1.75em", fontFamily: "'Geist Variable', Arial, sans-serif" }}>H<sub>2</sub>SO<sub>4</sub></b>
      </span>
    </div>
  </Scene>
);

/* 5: ترتيب الأسبوع */
const RANKS: [number, string, number, boolean?][] = [[1, "مريم", 980], [2, "يوسف", 945], [3, "انت", 930, true], [4, "ملك", 890]];
const Champs = () => (
  <Scene>
    <div className="fx-w fx-up absolute" style={{ ...at(2.2, 0.8, 25.6), borderRadius: "1.9em", padding: "1.4em 1.1em 1.1em" }}>
      <span className="mb-[.8em] flex items-center justify-between px-[.6em]"><T s={1.65} className="font-black leading-[1.5]">أبطال الأسبوع</T><PiCrownSimpleFill className="text-[#CFB114]" style={{ fontSize: "2.3em" }} /></span>
      {RANKS.map(([n, name, p, me], i) => (
        <span key={n} className={`fx-up flex h-[4.1em] items-center gap-[1em] rounded-[1.25em] px-[1em] ${me ? "bg-[#6323E6] text-white" : ""}`} style={{ animationDelay: `${0.15 + i * 0.1}s` }}>
          <T s={1.6} className="w-[1em] text-center font-black tabular-nums">{n}</T>
          <i className={`flex h-[2.8em] w-[2.8em] items-center justify-center rounded-full not-italic ${me ? "bg-[#EACD2C] text-[#17112B]" : n === 1 ? "bg-[#17112B] text-[#EACD2C]" : "bg-[#EFEFF1]"}`}><T s={1.25} className="font-black leading-none">{me ? <PiArrowUpBold /> : name[0]}</T></i>
          <T s={1.4} className="flex-1 font-extrabold">{name}</T><T s={1.3} className="font-extrabold tabular-nums">{p}</T>
        </span>
      ))}
    </div>
  </Scene>
);

/* 6: محادثة الدعم */
const Support = () => (
  <Scene>
    <div className="fx-up absolute bg-[#6323E6] text-white" style={{ ...at(8.6, 1, 20.6), borderRadius: "2em 2em .5em 2em", padding: "1.2em 1.6em" }}><T s={1.5} className="block font-extrabold leading-[1.75]">يا مستر، المول ده يعني إيه بالظبط؟</T></div>
    <div className="fx-w fx-up fx-t1 absolute" style={{ ...at(0.8, 9.2, 23), borderRadius: "2em 2em 2em .5em", padding: "1.2em 1.6em" }}><T s={1.5} className="block font-extrabold leading-[1.75]">زي الدستة كده، بس بدل 12 بيبقى <b dir="ltr" className="inline-block font-extrabold text-[#6323E6]" style={{ fontFamily: "'Geist Variable', Arial, sans-serif" }}>6.02 × 10<sup>23</sup></b> جسيم</T></div>
    <div className="fx-ink fx-up fx-t2 absolute flex items-center gap-[1em] text-white" style={{ ...at(0.8, 18.8, 18.5, 5), borderRadius: "2em 2em 2em .5em", padding: "0 1.1em" }} dir="ltr">
      <i className="flex h-[3em] w-[3em] shrink-0 items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiPlayFill style={{ fontSize: "1.4em" }} /></i>
      <span className="flex h-[2.6em] flex-1 items-center justify-between">{[4, 9, 6, 13, 18, 11, 22, 16, 8, 14, 20, 10, 6, 12, 7].map((h, i) => <i key={i} className={`fx-bar block w-[.32em] rounded-full ${i < 7 ? "bg-[#EACD2C]" : "bg-[#6B6580]"}`} style={{ height: `${h / 9}em`, animationDelay: `${i * 0.09}s` }} />)}</span>
      <T s={1.05} className="font-bold tabular-nums">0:42</T>
    </div>
  </Scene>
);

export const FEATURE_SCENES = [Video, Lab, Exam, Mistakes, Champs, Support];

export const FeatureSceneStyles = () => (
  <style>{`
    .fx { container-type: size; } .fx-in { position: absolute; left: 50%; top: 50%; width: 30em; height: 25em; margin: -12.5em -15em; font-size: min(3.333cqw, 4cqh); color: #17112B; }
    .fx-w { background: #FFFFFF; color: #17112B; } .fx-ink { background: #17112B; } .fx-y { background: #EACD2C; color: #17112B; }
    .fx sub, .fx sup { font-size: .62em; }
    @media (prefers-reduced-motion: no-preference) {
      .fa-live .fx-up { animation: fx-up .7s cubic-bezier(.22,.8,.24,1) both; } .fa-live .fx-t1 { animation-delay: .14s; } .fa-live .fx-t2 { animation-delay: .32s; } .fa-live .fx-t3 { animation-delay: .5s; }
      .fa-live .fx-draw { stroke-dasharray: 1; animation: fx-draw 1.3s .25s cubic-bezier(.45,0,.2,1) both; } .fa-live .fx-d2 { animation-delay: 1s; } .fa-live .fx-in2 { animation: fx-fade .5s 1.3s both; }
      .fa-live .fx-play { animation: fx-play 1.6s .4s cubic-bezier(.22,.8,.24,1) both; } .fa-live .fx-ring { animation: fx-ring 1.3s .6s cubic-bezier(.45,0,.2,1) both; }
      .fa-live .fx-pop { animation: fx-pop .5s .7s cubic-bezier(.34,1.56,.64,1) both; }
      .fa-live .fx-fill { animation: fx-fill 1.1s .5s cubic-bezier(.22,.8,.24,1) both; } .fa-live .fx-bub { animation: fx-bub 2.4s ease-out infinite; }
      .fa-live .fx-bar { animation: fx-bar 1.4s ease-in-out infinite; }
    }
    @keyframes fx-up { from { transform: translateY(2.4em); opacity: 0; } } @keyframes fx-fade { from { opacity: 0; } } @keyframes fx-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes fx-play { from { transform: scaleX(.1); } } @keyframes fx-ring { from { stroke-dasharray: 0 1; } } @keyframes fx-pop { from { transform: scale(0); } }
    @keyframes fx-fill { from { transform: translateY(34px); opacity: 0; } } @keyframes fx-bub { 0% { transform: translateY(6px); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-30px); opacity: 0; } } @keyframes fx-bar { 50% { transform: scaleY(.55); } }
  `}</style>
);
