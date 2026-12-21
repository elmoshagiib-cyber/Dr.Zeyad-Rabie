import { PlayCircle, Trophy, Sparkles, ShieldCheck, ArrowUpLeft, Lock } from "lucide-react";
import { FaFacebookF, FaInstagram } from "react-icons/fa";

/**
 * صفحة الصيانة — بهوية المنصة:
 * ألوان مسطحة بس (من غير أي تدرجات): أسود المنصة + بنفسجي #5800a9 + أصفر اللوجو #EACD2C
 * صورة مستر زياد بتطلع برا الكارت، وكلمة "استراحة" بنفس ستايل عناوين الموقع (أصفر بظل بنفسجي صريح)
 */

const C = {
  ink: "#09090B",
  card: "#111111",
  line: "#262626",
  text: "#F5F3F7",
  muted: "#A1A1AA",
  purple: "#5800a9",
  purpleHover: "#46007f",
  violet: "#B348FE",
  yellow: "#EACD2C",
};

const notes = [
  { icon: PlayCircle, title: "محاضراتك في أمان", desc: "الفيديوهات والملفات زي ما هي" },
  { icon: Trophy, title: "درجاتك محفوظة", desc: "تقدّمك ونتايجك مش هتتأثر" },
  { icon: Sparkles, title: "راجعين بجديد", desc: "مميزات جديدة للمذاكرة" },
];

export function MaintenanceMode() {
  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[99999] overflow-y-auto overflow-x-hidden"
      style={{ background: C.ink, color: C.text, fontFamily: "'Thmanyah Sans', sans-serif" }}
    >
      <style>{`
        @keyframes mm-up { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        @keyframes mm-ping { 0% { transform: scale(1); opacity: .7; } 80%,100% { transform: scale(2.6); opacity: 0; } }
        @keyframes mm-float { 0%,100% { transform: rotate(-6deg) translateY(0); } 50% { transform: rotate(-6deg) translateY(-6px); } }
        .mm-pop { transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease, background .2s ease; }
        .mm-pop:hover { transform: translate(-3px,-3px); }
        .mm-note:hover .mm-ico { transform: rotate(-8deg) scale(1.06); }
        .mm-ico { transition: transform .25s ease; }
        @keyframes mm-bar { 0%,100% { transform: scaleY(.35); } 50% { transform: scaleY(1); } }
        .mm-up { opacity: 0; animation: mm-up .8s cubic-bezier(.2,.7,.2,1) forwards; }
        @media (prefers-reduced-motion: reduce) { .mm-up, .mm-anim { animation: none !important; opacity: 1 !important; } }
      `}</style>

      <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col px-5 sm:px-8 lg:px-12">
        {/* ===== النافبار ===== */}
        <header className="mm-up sticky top-0 z-20 pt-4 sm:pt-6">
          <div
            className="flex items-center justify-between gap-3 rounded-[22px] py-2 pl-2 pr-2 sm:pr-3"
            style={{
              background: "rgba(17,17,17,0.82)",
              border: `1px solid ${C.line}`,
              backdropFilter: "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
            }}
          >
            {/* البراند */}
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] sm:h-12 sm:w-12"
                style={{ background: "#1A1A1D", border: `1px solid ${C.line}` }}
              >
                <img src="/images/logo.png" alt="مستر زياد ربيع" className="h-8 w-8 object-contain sm:h-9 sm:w-9" />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[15px] font-black sm:text-[16px]">مستر زياد ربيع</div>
                <div className="truncate text-[12px]" style={{ color: C.muted }}>الكيمياء بأسلوب مختلف</div>
              </div>
            </div>

            {/* لينكات الموقع — مقفولة وقت الصيانة */}
            <nav className="hidden items-center gap-1 lg:flex" aria-label="أقسام المنصة (مقفولة مؤقتًا)">
              {["الرئيسية", "الكورسات", "الامتحانات", "لوحة الشرف"].map((l) => (
                <span
                  key={l}
                  className="flex cursor-not-allowed items-center gap-1.5 rounded-xl px-3.5 py-2 text-[14px] font-bold"
                  style={{ color: "#52525B" }}
                  title="مقفول مؤقتًا"
                >
                  <Lock className="h-3.5 w-3.5" strokeWidth={2.4} />
                  {l}
                </span>
              ))}
            </nav>

            {/* الحالة */}
            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden text-[13px] font-bold xl:inline" style={{ color: C.muted }}>
                التحديث شغال دلوقتي
              </span>
              <span
                className="flex items-center gap-2 rounded-[14px] px-3.5 py-2.5 text-[13px] font-black sm:px-4"
                style={{ background: C.yellow, color: C.ink, boxShadow: `3px 3px 0 ${C.purple}` }}
              >
                <span className="flex h-3 items-end gap-[2px]" aria-hidden>
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="mm-anim block h-3 w-[3px] origin-bottom rounded-full"
                      style={{ background: C.ink, animation: `mm-bar 1s ease-in-out ${i * 0.15}s infinite` }}
                    />
                  ))}
                </span>
                <span className="sm:hidden">صيانة</span>
                <span className="hidden sm:inline">جاري الصيانة</span>
              </span>
            </div>
          </div>
        </header>

        {/* ===== المحتوى ===== */}
        <main className="grid flex-1 items-center gap-10 pb-10 pt-4 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-6">
          {/* الكلام */}
          <section className="order-2 text-center lg:order-1 lg:text-right">
            <h1
              className="mm-up font-black"
              style={{ fontSize: "clamp(38px, 6.4vw, 80px)", lineHeight: 1.25, animationDelay: "100ms" }}
            >
              المنـــصة في
              <br />
              <span style={{ color: C.yellow, textShadow: `0 4px 0 ${C.purple}, 0 -1px 0 ${C.purple}` }}>استـــــراحة</span>{" "}
              قصيرة
            </h1>

            <p
              className="mm-up mx-auto mt-6 max-w-xl text-[15px] leading-[1.9] sm:text-[17px] lg:mx-0"
              style={{ color: C.muted, animationDelay: "200ms" }}
            >
              بنعمل شوية تحديثات عشان تجربتك على المنصة تبقى أسرع وأسهل.
              هنرجع خلال وقت قصير — شكرًا على صبرك.
            </p>

            {/* لوحة الطمأنة */}
            <div
              className="mm-up mt-8 overflow-hidden rounded-[24px] text-right"
              style={{ background: C.card, border: `1px solid ${C.line}`, animationDelay: "300ms" }}
            >
              <div
                className="flex items-center gap-2 px-5 py-3.5 text-[13px] font-black"
                style={{ borderBottom: `1px solid ${C.line}` }}
              >
                <ShieldCheck className="h-4 w-4" style={{ color: C.yellow }} strokeWidth={2.4} />
                متقلقش، كل حاجة في أمان
              </div>

              <div className="grid sm:grid-cols-3">
                {notes.map(({ icon: Icon, title, desc }, i) => (
                  <div
                    key={title}
                    className={`mm-note flex items-center gap-4 p-5 sm:flex-col sm:items-start sm:gap-4 ${
                      i > 0 ? "border-t sm:border-t-0 sm:border-r" : ""
                    }`}
                    style={{ borderColor: C.line }}
                  >
                    <div className="flex shrink-0 items-center justify-between sm:w-full">
                      <span
                        className="mm-ico flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"
                        style={{ background: C.yellow, boxShadow: `3px 3px 0 ${C.purple}` }}
                      >
                        <Icon className="h-5 w-5" style={{ color: C.ink }} strokeWidth={2.2} />
                      </span>
                      <span
                        className="hidden text-[12px] font-black tabular-nums sm:block"
                        style={{ color: "#52525B", fontFamily: "'Geist Variable', sans-serif" }}
                      >
                        0{i + 1}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-black">{title}</div>
                      <div className="mt-1 text-[13px] leading-relaxed" style={{ color: C.muted }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* السوشيال */}
            <div className="mm-up mt-8" style={{ animationDelay: "400ms" }}>
              <div className="mb-3 text-[13px] font-bold" style={{ color: C.muted }}>
                تابع آخر الأخبار ومواعيد الرجوع
              </div>
              <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-center lg:justify-start">
                <a
                  href="https://www.facebook.com/mr.zeyadrabie?locale=ar_AR"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mm-pop group flex items-center gap-3 rounded-[18px] p-2.5 sm:min-w-[230px] text-white"
                  style={{ background: C.purple, border: `1px solid ${C.purple}` }}
                  onMouseEnter={(e) => (e.currentTarget.style.boxShadow = `4px 4px 0 ${C.yellow}`)}
                  onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]" style={{ background: "rgba(255,255,255,0.14)" }}>
                    <FaFacebookF className="text-[15px]" />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-[14px] font-black">فيسبوك</span>
                    <span className="block text-[11.5px] opacity-70 sm:hidden">تابعنا</span>
                    <span className="hidden truncate sm:block text-[11.5px] opacity-70" dir="ltr" style={{ textAlign: "right" }}>@mr.zeyadrabie</span>
                  </span>
                  <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full sm:flex" style={{ background: "rgba(255,255,255,0.12)" }}>
                    <ArrowUpLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </a>
                <a
                  href="https://www.instagram.com/mr.zeyadrabie/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mm-pop group flex items-center gap-3 rounded-[18px] p-2.5 sm:min-w-[230px]"
                  style={{ background: C.card, border: `1px solid ${C.line}` }}
                  onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `4px 4px 0 ${C.purple}`; e.currentTarget.style.borderColor = C.violet; }}
                  onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.borderColor = C.line; }}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]" style={{ background: "#1C1C1F" }}>
                    <FaInstagram className="text-[17px]" />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-[14px] font-black">إنستجرام</span>
                    <span className="block text-[11.5px] sm:hidden" style={{ color: C.muted }}>تابعنا</span>
                    <span className="hidden truncate sm:block text-[11.5px]" dir="ltr" style={{ textAlign: "right", color: C.muted }}>@mr.zeyadrabie</span>
                  </span>
                  <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full sm:flex" style={{ background: "#1C1C1F", color: C.muted }}>
                    <ArrowUpLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </a>
              </div>
            </div>
          </section>

          {/* الصورة */}
          <section className="order-1 flex justify-center lg:order-2 lg:justify-end">
            <div className="mm-up relative w-[78%] max-w-[300px] sm:max-w-[340px] lg:w-full lg:max-w-[440px]" style={{ animationDelay: "150ms" }}>
              <img
                src="/images/maintenance-teacher.webp"
                alt="مستر زياد ربيع"
                className="relative block h-auto w-full select-none"
                style={{ maxHeight: "72vh", objectFit: "contain" }}
                draggable={false}
              />

              {/* ستيكر */}
              <div
                className="mm-anim absolute -right-3 bottom-[14%] rounded-2xl px-4 py-2.5 text-[14px] font-black sm:-right-6 sm:px-5 sm:py-3 sm:text-[16px]"
                style={{
                  background: C.yellow,
                  color: C.ink,
                  boxShadow: `4px 4px 0 ${C.purple}`,
                  animation: "mm-float 4s ease-in-out infinite",
                }}
              >
                راجعين قريب!
              </div>
            </div>
          </section>
        </main>

        {/* ===== الفوتر ===== */}
        <footer
          className="flex flex-col items-center justify-between gap-2 py-6 text-[12px] sm:flex-row"
          style={{ borderTop: `1px solid ${C.line}`, color: C.muted }}
        >
          <span>© {new Date().getFullYear()} منصة مستر زياد ربيع — جميع الحقوق محفوظة</span>
          <span>الكيمياء بأسلوب مختلف</span>
        </footer>
      </div>
    </div>
  );
}
