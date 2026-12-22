import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import StudentLayout from "@/features/student/layout/StudentLayout";
import toast from "react-hot-toast";
import { usePageTransition } from "@/context/PageTransitionContext";
import { MFeatureHero, MFeatureList, MArt } from "@/components/mobile/MFeature";
import { MSecTitle } from "@/components/mobile/MKit";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { PiCrownFill, PiTrophyFill, PiStudentDuotone, PiExamDuotone, PiNotePencilDuotone } from "react-icons/pi";

type Row = { student_id: number; full_name: string; avatar_url: string | null; school_name: string | null; points: number; rank_in_grade: number };
const shortName = (n?: string) => (n || "").trim().split(/\s+/).slice(0, 2).join(" ");

function Avatar({ row, size }: { row?: Row; size: number }) {
  return row?.avatar_url ? (
    <img src={row.avatar_url} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="lb-ava flex shrink-0 items-center justify-center rounded-full font-black" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {row ? row.full_name.trim().charAt(0) : "؟"}
    </span>
  );
}

export function LeaderboardPage() {
  const transitionTo = usePageTransition();

  const { user } = useApp();
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    let alive = true;
    let q = supabase.from("leaderboard_view").select("student_id, full_name, avatar_url, school_name, points, rank_in_grade");
    if (user?.grade) q = q.eq("grade", user.grade);
    q.order("points", { ascending: false })
      .limit(100)
      .then(({ data }) => alive && setRows((data as Row[]) || []));
    return () => {
      alive = false;
    };
  }, [user?.grade]);

  const meIdx = rows ? rows.findIndex((r) => String(r.student_id) === String(user?.studentId)) : -1;
  const me = rows && meIdx >= 0 ? rows[meIdx] : null;
  const ahead = rows && meIdx > 0 ? rows[meIdx - 1] : null;

  const showComingSoon = () => {
    toast("الميزة دي هتتاح قريبًا، تابعنا!");
  };

  return (
    <StudentLayout>
      <div dir="rtl" className="p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">

        {/* ═══ الموبايل ═══ */}
        <div className="flex flex-col gap-4 md:hidden">
          {rows === null ? (
            <div className="pb-card h-[300px] animate-pulse rounded-[24px]" />
          ) : rows.length === 0 ? (
            <MFeatureHero
              art={<MArt><PiTrophyFill size={36} /></MArt>}
              title="المركز الأول لسه فاضي"
              text="محدش وصل للوحة في صفّك لسه. اجمع 50 نقطة من الدروس والامتحانات والواجبات وخلّي اسمك أول اسم يظهر"
            >
              <button onClick={() => transitionTo("/dashboard/courses")} className="mf-btn flex h-12 w-full items-center justify-center rounded-[15px] text-[14px] font-black">
                ابدأ مذاكرة
              </button>
            </MFeatureHero>
          ) : (
            <>
              <section className="mf-hero rounded-[24px] px-3 pt-5">
                <div className="flex items-end justify-center gap-2">
                  {[rows[1], rows[0], rows[2]].map((r, i) => {
                    const place = i === 1 ? 1 : i === 0 ? 2 : 3;
                    return (
                      <div key={place} className="flex min-w-0 flex-1 flex-col items-center">
                        {place === 1 && <PiCrownFill size={24} className="lb-crown mb-1" />}
                        <Avatar row={r} size={place === 1 ? 70 : 56} />
                        <span className="pb-title mt-2 block w-full truncate text-center text-[13px] font-black">{r ? shortName(r.full_name) : "مستنيك"}</span>
                        <span className="pb-muted text-[12px] font-bold tabular-nums">{r ? `${Math.round(r.points)} نقطة` : "—"}</span>
                        <span className={`lb-step mt-2.5 flex w-full justify-center rounded-t-[14px] pt-2 text-[22px] font-black ${place === 1 ? "lb-step--1" : ""}`} style={{ height: place === 1 ? 74 : place === 2 ? 54 : 42 }}>{place}</span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {me ? (
                <div className="lb-me flex items-center gap-3 rounded-[20px] p-3.5">
                  <span className="text-[24px] font-black leading-none tabular-nums">#{me.rank_in_grade}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-black">ترتيبك في صفّك</span>
                    <span className="block text-[12.5px] font-bold opacity-80">
                      {ahead ? `فاضلك ${Math.max(1, Math.ceil(ahead.points - me.points))} نقطة وتعدّي ${shortName(ahead.full_name)}` : "انت الأول، حافظ على مكانك"}
                    </span>
                  </span>
                </div>
              ) : (
                <p className="pb-muted px-1 text-[13px] font-bold leading-6">لسه مش على اللوحة. اجمع 50 نقطة من الدروس والامتحانات والواجبات وهتظهر هنا.</p>
              )}

              {rows.length > 3 && (
                <div>
                  <MSecTitle text="باقي الأبطال" />
                  <div className="pb-card overflow-hidden rounded-[20px]">
                    {rows.slice(3, 20).map((r, i) => (
                      <div key={r.student_id} className={`flex items-center gap-3 px-3.5 py-3 ${i ? "mw-sep" : ""} ${me && r.student_id === me.student_id ? "lb-mine" : ""}`}>
                        <span className="pb-muted w-6 text-center text-[14px] font-black tabular-nums">{r.rank_in_grade ?? i + 4}</span>
                        <Avatar row={r} size={40} />
                        <span className="min-w-0 flex-1">
                          <span className="pb-title block truncate text-[14px] font-black">{r.full_name}</span>
                          {r.school_name && <span className="pb-muted block truncate text-[12px] font-bold">{r.school_name}</span>}
                        </span>
                        <span className="pb-title text-[14px] font-black tabular-nums">{Math.round(r.points)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <button onClick={() => transitionTo("/leaderboard")} className="pb-more h-12 rounded-[15px] text-[14px] font-black">لوحة كل الصفوف</button>
            </>
          )}

          <MFeatureList
            title="النقط بتيجي منين؟"
            items={[
              { icon: <PiStudentDuotone size={24} />, title: "الدروس", sub: "كل درس بتكمّله بيرفع نقطك", c: "" },
              { icon: <PiExamDuotone size={24} />, title: "الامتحانات", sub: "متوسط درجاتك بيتحسب لك", c: "" },
              { icon: <PiNotePencilDuotone size={24} />, title: "الواجبات", sub: "سلّم واجباتك أول بأول", c: "" },
            ]}
          />
          <style>{`
            .lb-ava { background: #F2F2F3; color: #5800a9; } html.dark .lb-ava { background: #232328; color: #EACD2C; }
            .lb-step { background: #F2F2F3; color: #5800a9; } html.dark .lb-step { background: #1D1D21; color: #F5F5F7; }
            .lb-step--1 { background: #5800a9; color: #FFFFFF; } html.dark .lb-step--1 { background: #EACD2C; color: #1A1033; }
            .lb-crown { color: #EACD2C; }
            .lb-me { background: #5800a9; color: #FFFFFF; }
            .lb-mine { background: #F6F6F7; } html.dark .lb-mine { background: #1D1D21; }
          `}</style>
        </div>

        {/* Header */}
        <div className="max-md:hidden flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="text-right order-2 sm:order-1">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#5800a9] dark:text-white mb-2">
              أبطال المنصة
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm sm:text-base leading-7 max-w-xl">
              حل امتحاناتك وواجباتك بجد واجمع نقط تاخدك لمركز في اللوحة
            </p>
          </div>

          <button
            onClick={() => transitionTo("/leaderboard")}
            className="
              order-1 sm:order-2
              flex-shrink-0
              inline-flex items-center gap-1.5
              px-4 py-2.5 rounded-xl
              text-sm font-bold
              bg-[#F6EEFF] dark:bg-[#2B103D]
              text-[#5800a9] dark:text-[#c9a6ff]
              hover:bg-[#EAD8FF] dark:hover:bg-[#3A1652]
              transition-all duration-300
            "
          >
            عرض اللوحة كاملة
            <span>←</span>
          </button>
        </div>

        {/* Big colored card */}
        <div
          className="
            max-md:hidden
            relative overflow-hidden
            rounded-2xl sm:rounded-3xl
            p-5 sm:p-8 md:p-10
            bg-[#5800a9] dark:bg-[#b600d7]
          "
        >
          <div className="flex flex-col md:flex-row items-stretch gap-6 md:gap-8">

            {/* Buttons column (left side) */}
            <div className="flex flex-row md:flex-col gap-2.5 md:gap-3 order-2 md:order-2 flex-shrink-0 md:w-52 md:justify-center">
              <button
                onClick={() => transitionTo("/leaderboard")}
                className="
                  flex-1 md:flex-none
                  px-5 py-3 rounded-xl
                  font-black text-sm sm:text-base
                  bg-[#b600d7] text-white
                  hover:opacity-90
                  transition-all duration-300
                "
              >
                شوف اللي وصلوا
              </button>
              <button
                onClick={() => transitionTo("/dashboard/courses")}
                className="
                  flex-1 md:flex-none
                  px-5 py-3 rounded-xl
                  font-black text-sm sm:text-base
                  bg-transparent text-white
                  border-2 border-[#b600d7]
                  hover:bg-[#b600d7]/10
                  transition-all duration-300
                "
              >
                ابدأ مذاكرة النهاردة
              </button>
            </div>

            {/* Content (right side): frame + text */}
            <div className="flex-1 order-1 md:order-1">
              <div className="flex flex-col md:flex-row items-center gap-6">

                {/* Frame image */}
                <div className="flex-shrink-0">
                  <div className="relative w-32 h-32 sm:w-40 sm:h-40 md:w-44 md:h-44">
                    <img
                      src="/images/frames/gold-frame.png"
                      alt="برواز لوحة الشرف"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                {/* Text side */}
                <div className="flex-1 text-center md:text-right">
                  <span
                    className="
                      inline-block mb-3 sm:mb-4
                      px-3.5 py-1.5 rounded-full
                      text-[11px] sm:text-xs font-black
                      bg-[#b600d7] text-white
                    "
                  >
                    المكان ده مستنيك
                  </span>

                  <h2 className="text-lg sm:text-2xl md:text-[26px] font-black text-white mb-3 sm:mb-4">
                    ابدأ تجمع نقطك من دلوقتي!
                  </h2>

                  <p className="text-white text-sm sm:text-base leading-7 sm:leading-8 mb-5 sm:mb-6">
                   كل امتحان وواجب تحله بدرجة حلوة هيجمعلك نقط، ولما نقطك تكفي هتاخد شارة فضية أو ذهبية أو ماسية، وأول 20 طالب هيتحطوا على المنصة 
                  </p>

                  {/* Stats row */}
                  <div className="flex flex-wrap justify-center md:justify-start gap-x-8 gap-y-4">
                    <div className="text-center md:text-right">
                      <p className="text-white font-black text-sm sm:text-base">ذاكر بانتظام</p>
                      <p className="text-white text-xs sm:text-sm mt-1">حضور واستمرار في الحصص</p>
                    </div>
                    <div className="text-center md:text-right">
                      <p className="text-white font-black text-sm sm:text-base">حل الامتحانات</p>
                      <p className="text-white text-xs sm:text-sm mt-1">درجاتك هي تذكرتك للوحة</p>
                    </div>
                    <div className="text-center md:text-right">
                      <p className="text-white font-black text-sm sm:text-base">اتفوق على نفسك</p>
                      <p className="text-white text-xs sm:text-sm mt-1">فضي، ذهبي، ماسي</p>
                    </div>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>

      </div>
    </StudentLayout>
  );
}