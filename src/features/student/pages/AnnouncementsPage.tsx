import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { MEmpty, MTabs, MSecTitle } from "@/components/mobile/MKit";
import { PiBellRingingDuotone, PiExamDuotone, PiNotePencilDuotone, PiPlayCircleDuotone, PiMegaphoneDuotone, PiPushPinFill, PiChecksBold, PiBellSlashDuotone } from "react-icons/pi";

export function AnnouncementsPage() {
  const { user } = useApp();
  const [loading, setLoading] = useState(true);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [mf, setMf] = useState<"all" | "new" | "pinned">("all");
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const loadAnnouncements = async () => {
      if (!user) {
        setAnnouncements([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      const { data, error } = await supabase
        .from("notification_reads")
        .select(`
          id,
          read_at,
          notifications (
            id,
            title,
            content,
            type,
            icon,
            color,
            is_pinned,
            created_at
          )
        `)
        .eq("student_id", user.studentId)
        .order("created_at", { ascending: false, foreignTable: "notifications" });

      if (!error && data) {
        setAnnouncements(data);
      } else {
        setAnnouncements([]);
      }

      setLoading(false);
    };

    loadAnnouncements();
  }, [user]);

  const markAllRead = async () => {
    const ids = announcements.filter((a) => !a.read_at).map((a) => a.id);
    if (!ids.length) return;
    const now = new Date().toISOString();
    setAnnouncements((list) => list.map((a) => (a.read_at ? a : { ...a, read_at: now })));
    await supabase.from("notification_reads").update({ read_at: now }).in("id", ids).is("read_at", null);
  };

  const markAsRead = async (readRowId: number) => {
    setAnnouncements((list) => list.map((a) => (a.id === readRowId && !a.read_at ? { ...a, read_at: new Date().toISOString() } : a)));
    await supabase
      .from("notification_reads")
      .update({ read_at: new Date().toISOString() })
      .eq("id", readRowId)
      .is("read_at", null);
  };

  return (
    <StudentLayout>
      <main className="flex-1 md:overflow-y-auto">
        {/* ═══ الموبايل ═══ */}
        {(() => {
          const rows = announcements.filter((a) => a.notifications);
          const unread = rows.filter((a) => !a.read_at).length;
          const pinned = rows.filter((a) => a.notifications.is_pinned).length;
          const list = rows
            .filter((a) => mf === "all" || (mf === "new" ? !a.read_at : a.notifications.is_pinned))
            .sort((a, b) => Number(!!b.notifications.is_pinned) - Number(!!a.notifications.is_pinned) || new Date(b.notifications.created_at).getTime() - new Date(a.notifications.created_at).getTime());
          const kind = (n: any) => {
            const t = `${n.type || ""} ${n.title || ""}`;
            if (/exam|quiz|امتحان/i.test(t)) return { I: PiExamDuotone, c: "#0891B2" };
            if (/homework|واجب/i.test(t)) return { I: PiNotePencilDuotone, c: "#D97706" };
            if (/lesson|video|درس|فيديو|محاضر/i.test(t)) return { I: PiPlayCircleDuotone, c: "#7C3AED" };
            if (/announce|إعلان|اعلان/i.test(t)) return { I: PiMegaphoneDuotone, c: "#E11D48" };
            return { I: PiBellRingingDuotone, c: "#5800a9" };
          };
          const bucket = (iso: string) => {
            const d = new Date(iso), now = new Date();
            const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
            const diff = Math.round((day(now) - day(d)) / 864e5);
            return diff <= 0 ? "النهارده" : diff === 1 ? "إمبارح" : diff < 7 ? "الأسبوع ده" : "أقدم";
          };
          const ago = (iso: string) => {
            const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
            if (m < 60) return `من ${Math.max(1, m)} د`;
            if (m < 1440) return `من ${Math.round(m / 60)} س`;
            return new Date(iso).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" });
          };
          const groups: { k: string; items: any[] }[] = [];
          list.forEach((a) => {
            const k = a.notifications.is_pinned ? "المثبّتة" : bucket(a.notifications.created_at);
            const g = groups.find((x) => x.k === k);
            g ? g.items.push(a) : groups.push({ k, items: [a] });
          });
          return (
            <div className="flex flex-col gap-3 md:hidden">
              {loading ? (
                [0, 1, 2, 3].map((i) => <div key={i} className="pb-card h-[84px] animate-pulse rounded-[22px]" />)
              ) : rows.length === 0 ? (
                <MEmpty icon={<PiBellSlashDuotone size={32} />} title="مفيش إشعارات لسه" text="أول ما المستر ينزّل إعلان أو درس أو امتحان أو واجب جديد هتلاقيه هنا" />
              ) : (
                <>
                  <div className="an-head flex items-center gap-3 rounded-[22px] p-3.5">
                    <span className="an-head-ico relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px]">
                      <PiBellRingingDuotone size={26} />
                      {unread > 0 && <span className="an-badge absolute -left-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10.5px] font-black tabular-nums">{unread}</span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="pb-title block text-[15px] font-black">{unread ? `عندك ${unread} ${unread === 1 ? "إشعار جديد" : "إشعارات جديدة"}` : "قريت كل حاجة"}</span>
                      <span className="pb-muted block text-[12px] font-bold">{rows.length} إشعار من المستر</span>
                    </span>
                    {unread > 0 && (
                      <button onClick={markAllRead} className="an-all flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-black">
                        <PiChecksBold size={15} /> اقرا الكل
                      </button>
                    )}
                  </div>
                  <MTabs value={mf} onChange={setMf} items={[{ v: "all", label: "الكل", n: rows.length }, { v: "new", label: "جديد", n: unread }, { v: "pinned", label: "مثبّت", n: pinned }]} />
                  {list.length === 0 && <p className="pb-muted py-10 text-center text-[13px] font-bold">مفيش إشعارات هنا</p>}
                  {groups.map((g) => (
                    <div key={g.k} className="mt-1">
                      <MSecTitle text={g.k} count={g.items.length} />
                      <div className="an-list overflow-hidden rounded-[22px]">
                        {g.items.map((item, i) => {
                          const n = item.notifications;
                          const k = kind(n);
                          const isUnread = !item.read_at;
                          const expanded = open === item.id;
                          return (
                            <button
                              key={item.id}
                              onClick={() => { setOpen(expanded ? null : item.id); if (isUnread) markAsRead(item.id); }}
                              className={`an-row relative flex w-full items-start gap-3 px-3.5 py-3.5 text-right ${i ? "an-sep" : ""} ${isUnread ? "an-row--new" : ""}`}
                              style={{ ["--c" as any]: k.c }}
                            >
                              <span className="an-ico flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"><k.I size={23} /></span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-start justify-between gap-2">
                                  <span className={`pb-title text-[14.5px] leading-[1.55] ${isUnread ? "font-black" : "font-bold"} ${expanded ? "" : "line-clamp-2"}`}>{n.title}</span>
                                  <span className="pb-muted mt-0.5 flex shrink-0 items-center gap-1 text-[11px] font-bold">
                                    {isUnread && <span className="an-dot h-2 w-2 rounded-full" />}
                                    {n.is_pinned && <PiPushPinFill size={12} className="an-pin" />}
                                    {ago(n.created_at)}
                                  </span>
                                </span>
                                {n.content && n.content !== n.title && (
                                  <span className={`an-body mt-1 block whitespace-pre-line text-[12.5px] font-bold leading-6 ${expanded ? "" : "line-clamp-2"}`}>{n.content}</span>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </>
              )}
              <style>{`
                .an-head { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .an-head { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
                .an-head-ico { color: #5800a9; background: #F2F2F3; }
                html.dark .an-head-ico { color: #EACD2C; background: #1D1D21; }
                .an-badge { background: #E11D48; color: #fff; box-shadow: 0 0 0 2px #FFFFFF; } html.dark .an-badge { box-shadow: 0 0 0 2px #141417; }
                .an-all { background: #F2F2F3; color: #5800a9; } html.dark .an-all { background: rgba(234,205,44,.12); color: #EACD2C; }
                .an-list { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .an-list { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
                .an-sep::before { content: ""; position: absolute; top: 0; left: 14px; right: 70px; height: 1px; background: #EAEAEC; } html.dark .an-sep::before { background: #222227; }
                
                .an-ico { color: #5800a9; background: #F2F2F3; }
                html.dark .an-ico { color: #EACD2C; background: #1D1D21; }
                .an-body { color: #5F5F66; } html.dark .an-body { color: #9A9AA4; }
                .an-dot { background: #5800a9; } html.dark .an-dot { background: #EACD2C; }
                .an-pin { color: #5800a9; } html.dark .an-pin { color: #EACD2C; }
              `}</style>
            </div>
          );
        })()}

        {/* Header */}
        <div className="max-md:hidden px-4 sm:px-6 lg:px-10 pt-4 sm:pt-6">
          <div
            className="page-band 
              relative overflow-hidden
              max-w-5xl mx-auto
              rounded-2xl sm:rounded-3xl
              px-4 sm:px-6 md:px-8
              py-5 sm:py-6 md:py-7
              flex items-center justify-between gap-4
              bg-[#5800a9] dark:bg-[#b600d7]
            "
          >
            <div className="relative z-10 text-right min-w-0">
              <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl font-black text-white mb-1 sm:mb-1.5">
                <span className="max-md:hidden">الإشعارات</span><span className="pb-k md:hidden">الإشعـــارات</span>
              </h1>
              <p className="text-white/80 text-[11px] xs:text-xs sm:text-sm">
                جميع إشعارات المستر ستظهر هنا
              </p>
            </div>

            <div data-sym="Ne" data-num="10"
              className="
                page-band-icon relative z-10 flex-shrink-0
                w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11
                rounded-xl sm:rounded-2xl
                bg-white/15
                flex items-center justify-center
              "
            >
              <Bell className="text-white w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
        </div>

        <div className="max-md:hidden px-4 sm:px-6 lg:px-10 py-5 sm:py-6 lg:py-8">
          <div className="max-w-5xl mx-auto">
            {loading ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] p-4 sm:p-5 lg:p-6 animate-pulse"
                  >
                    <div className="h-4 w-1/3 rounded bg-gray-200 dark:bg-[#2A2A2A] mb-3" />
                    <div className="h-3 w-full rounded bg-gray-100 dark:bg-[#1D1D1D] mb-2" />
                    <div className="h-3 w-2/3 rounded bg-gray-100 dark:bg-[#1D1D1D]" />
                  </div>
                ))}
              </div>
            ) : announcements.length === 0 ? (
              <div className="bg-white dark:bg-[#111111] rounded-2xl sm:rounded-3xl p-6 sm:p-10 md:p-12 lg:p-16 text-center shadow-sm border border-gray-100 dark:border-[#2A2A2A]">
                <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-2xl bg-[#F6EEFF] dark:bg-[#2B103D] flex items-center justify-center mx-auto mb-4 sm:mb-6">
                  <Bell className="text-[#B348FE] w-6 h-6 sm:w-7 sm:h-7 md:w-9 md:h-9" />
                </div>

                <h2 className="text-base sm:text-xl md:text-2xl lg:text-3xl font-black text-[#5800a9] dark:text-white mb-2.5 sm:mb-4">
                  لا توجد إشعارات حالياً
                </h2>

                <p className="text-gray-500 dark:text-gray-400 leading-6 sm:leading-7 md:leading-8 max-w-xl mx-auto text-xs sm:text-sm md:text-base px-2 sm:px-0">
                  عند قيام المستر بنشر إعلان جديد أو إضافة درس أو امتحان أو واجب،
                  سيظهر هنا مباشرة.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                {announcements.map((item) => {
                  const notif = item.notifications;
                  if (!notif) return null;
                  const isUnread = !item.read_at;

                  return (
                    <div
                      key={item.id}
                      onClick={() => isUnread && markAsRead(item.id)}
                      className={`
                        relative bg-white dark:bg-[#111111] border rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 lg:p-6 shadow-sm
                        hover:shadow-lg hover:-translate-y-0.5 hover:border-[#B348FE] transition-all duration-300 cursor-pointer
                        ${isUnread ? "border-[#B348FE]/40 bg-[#FBF6FF] dark:bg-[#170A20]" : "border-gray-100 dark:border-[#2A2A2A]"}
                      `}
                    >
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <h3 className="font-black text-[#5800a9] dark:text-white text-sm sm:text-base lg:text-lg flex items-center gap-2 flex-1 min-w-0">
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-red-500 inline-block shrink-0" />
                          )}
                          <span className="break-words">{notif.title}</span>
                        </h3>
                        {notif.is_pinned && (
                          <Badge variant="purple">مثبت</Badge>
                        )}
                      </div>

                      {notif.content && notif.content !== notif.title && (
                        <p className="text-gray-500 dark:text-gray-400 mt-2 text-xs sm:text-sm leading-6 sm:leading-7 whitespace-pre-line break-words line-clamp-4">
                          {notif.content}
                        </p>
                      )}

                      <p className="text-[11px] sm:text-xs text-gray-400 mt-3 sm:mt-4">
                        {new Date(notif.created_at).toLocaleDateString("ar-EG-u-nu-latn", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </StudentLayout>
  );
}