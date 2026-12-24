/**
 * كارنيه الطالب (زي كروت حجز السنتر):
 * الوش: صورة الطالب كبيرة على الشمال + اسم المنصة والاسم والصف ونوع الاشتراك + شريط المستر تحت.
 * الضهر: بيانات الطالب في خانات (الاسم، الكود، الصف، النوع، الموبايل، ولي الأمر) + QR يتعرض في السنتر.
 * الضغط على الكارت بيقلبه.
 */
import { useState } from "react";
import QRCode from "react-qr-code";
import { PiCameraBold, PiArrowsClockwiseBold, PiSealCheckFill, PiGlobeBold } from "react-icons/pi";

type Props = {
  name: string;
  grade?: string;
  studentId?: number | string;
  code?: string;
  type?: string; // center | online
  avatarUrl?: string;
  phone?: string;
  parentPhone?: string;
  governorate?: string;
  uploading?: boolean;
  onChangePhoto?: () => void;
};

const academicYear = () => {
  const d = new Date();
  const y = d.getFullYear();
  return d.getMonth() >= 6 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
};
const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");

export function StudentIdCard({ name, grade, studentId, code, type, avatarUrl, phone, parentPhone, governorate, uploading, onChangePhoto }: Props) {
  const [flipped, setFlipped] = useState(false);
  const isCenter = type === "center";
  const shortGrade = (grade || "").replace("الصف ", "");
  const idText = code || (studentId ? String(studentId).padStart(4, "0") : "—");
  const qrValue = JSON.stringify({ p: "zeyadrabie", id: studentId ?? null, code: code ?? null, name, type: type || "online" });
  const first2 = name.trim().split(/\s+/).slice(0, 2).join(" ");
  const rest = name.trim().split(/\s+/).slice(2).join(" ");

  const rows: [string, string][] = [
    ["اسم الطالب", name || "—"],
    ["الكود", idText],
    ["الصف", shortGrade || "—"],
    ["الاشتراك", isCenter ? "سنتر" : "أونلاين"],
    ["الموبايل", phone || "—"],
    ["ولي الأمر", parentPhone || "—"],
  ];

  return (
    <div className="w-full max-w-[400px] mx-auto">
      <div
        onClick={() => setFlipped((f) => !f)}
        className="relative w-full cursor-pointer select-none"
        style={{ perspective: "1600px", aspectRatio: "1.45 / 1" }}
        role="button"
        aria-label="كارنيه الطالب — اضغط للتقليب"
      >
        <div
          className="relative h-full w-full transition-transform duration-700"
          style={{ transformStyle: "preserve-3d", transform: flipped ? "rotateY(180deg)" : "none", transitionTimingFunction: "cubic-bezier(.2,.8,.2,1)" }}
        >
          {/* ═══ الوش ═══ */}
          <div className="idc idc-front absolute inset-0 overflow-hidden rounded-[22px] text-white" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
            <span className="idc-grid" />

            {/* الصورة الكبيرة على الشمال فوق دايرة صفرا */}
            <span className="idc-sun" />
            <span className="idc-photo">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-white/15 text-[34px] font-black">{initials(name)}</span>
              )}
            </span>

            <div className="relative flex h-full w-[60%] flex-col p-[5.5%] pb-0">
              <img src="/images/brand/alkemiaei-white.svg?v=2" alt="منصة الكيميائي" className="h-6 w-auto self-start" draggable={false} />

              <p className="mt-[6%] text-[11px] font-bold text-[#EACD2C]">كارنيه طالب</p>
              <p className="text-[21px] font-black leading-[1.15]">{first2}</p>
              {rest && <p className="truncate text-[13px] font-black text-white/80">{rest}</p>}

              <div className="mt-[5%] flex flex-wrap items-center gap-1.5">
                <span className={`rounded-full px-2.5 py-[3px] text-[10.5px] font-black ${isCenter ? "bg-[#EACD2C] text-[#1F0A50]" : "bg-white/15"}`}>
                  {isCenter ? "طالب سنتر" : "طالب أونلاين"}
                </span>
                {shortGrade && <span className="rounded-full bg-white/12 px-2.5 py-[3px] text-[10.5px] font-black">{shortGrade}</span>}
              </div>

              <div className="mt-auto mb-[42px] flex items-center gap-2">
                <span className="text-[9.5px] font-bold text-white/55">كود</span>
                <span className="text-[15px] font-black tracking-wider tabular-nums" dir="ltr">{idText}</span>
              </div>
            </div>

            {/* شريط المستر تحت */}
            <div className="idc-strip absolute inset-x-0 bottom-0 flex h-[13%] items-center justify-between px-[5%] text-[9.5px] font-bold text-white/80">
              <span>مستر زياد ربيع · كيمياء</span>
              <span className="flex items-center gap-1" dir="ltr"><PiGlobeBold size={11} /> zeyadrabie.com</span>
            </div>
          </div>

          {/* ═══ الضهر ═══ */}
          <div
            className="idc idc-back absolute inset-0 overflow-hidden rounded-[22px]"
            style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <div className="relative flex h-full gap-[4%] p-[5%]">
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                {rows.map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2">
                    <span className="idc-k w-[56px] shrink-0 text-[10.5px] font-black">{k}</span>
                    <span className="idc-v min-w-0 flex-1 truncate rounded-full px-2.5 py-[3px] text-[11px] font-black" dir={/^[\d+ ]+$/.test(v) ? "ltr" : undefined}>
                      {v}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex w-[30%] flex-col items-center justify-between">
                <img src="/images/brand/alkemiaei-purple.svg?v=3" alt="" className="idc-logo-l h-5 w-auto" draggable={false} />
                <img src="/images/brand/alkemiaei-white.svg?v=2" alt="" className="idc-logo-d h-5 w-auto" draggable={false} />
                <div className="idc-qr rounded-[12px] p-1.5">
                  <QRCode value={qrValue} size={256} level="M" fgColor="#1F0A50" bgColor="#FFFFFF" className="h-auto w-full" />
                </div>
                <p className="idc-k flex items-center gap-1 text-center text-[9.5px] font-black">
                  {isCenter ? <><PiSealCheckFill size={12} className="text-[#16A34A]" /> معتمد</> : "امسح للتحقق"}
                </p>
                <p className="idc-k text-[9px] font-bold opacity-70">{academicYear()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-center gap-2">
        {onChangePhoto && (
          <button
            onClick={onChangePhoto}
            disabled={uploading}
            className="idc-btn flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-black disabled:opacity-60"
          >
            <PiCameraBold size={15} /> {uploading ? "بنرفع الصورة…" : "غيّر الصورة"}
          </button>
        )}
        <button onClick={() => setFlipped((f) => !f)} className="idc-btn flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-black">
          <PiArrowsClockwiseBold size={15} /> {flipped ? "الوش" : "بياناتي"}
        </button>
      </div>

      <style>{`
        .idc { box-shadow: 0 22px 40px -24px rgba(42,10,80,.75), inset 0 1px 0 rgba(255,255,255,.14); }
        .idc-front { background: #6323e6; }
        html.dark .idc-front { background: #290973; box-shadow: inset 0 0 0 1px rgba(123,75,242,.3); }
        .idc-grid { position: absolute; inset: 0; pointer-events: none;
          background-image: linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px);
          background-size: 18px 18px; -webkit-mask-image: linear-gradient(to left, #000 20%, transparent 75%); mask-image: linear-gradient(to left, #000 20%, transparent 75%); }
        .idc-sun { position: absolute; left: 5%; top: 14%; width: 40%; aspect-ratio: 1; border-radius: 50%; background: #EACD2C; }
        .idc-photo { position: absolute; left: 8%; top: 18%; width: 34%; aspect-ratio: 1; border-radius: 50%; overflow: hidden;
          box-shadow: 0 0 0 4px #6323e6, 0 14px 26px -12px rgba(0,0,0,.55); }
        html.dark .idc-photo { box-shadow: 0 0 0 4px #290973, 0 14px 26px -12px rgba(0,0,0,.6); }
        .idc-strip { background: rgba(14,4,28,.55); backdrop-filter: blur(4px); }
        .idc-back { background: #F6F6F7; }
        html.dark .idc-back { background: #160B2C; box-shadow: inset 0 0 0 1px rgba(123,75,242,.25); }
        .idc-k { color: #6323e6; } html.dark .idc-k { color: #CBB8FE; } @media (max-width: 767px) { html.dark .idc-k { color: #A1A1AA; } }
        .idc-v { background: #F2F2F3; color: #1A1033; } html.dark .idc-v { background: rgba(255,255,255,.08); color: #F5F3F7; }
        .idc-qr { background: #FFFFFF; box-shadow: inset 0 0 0 1px #D9D9DC; }
        .idc-logo-d { display: none; } html.dark .idc-logo-l { display: none; } html.dark .idc-logo-d { display: block; }
        .idc-btn { background: #F2F2F3; color: #6323e6; } html.dark .idc-btn { background: #18181C; color: #EACD2C; }
      `}</style>
    </div>
  );
}

export default StudentIdCard;
