import { PushRow } from "@/features/student/components/AllowPrompt";
import { DeskNews } from "@/features/student/desk/Pages";
import { useEffect, useState } from "react";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { useNavigate } from "react-router-dom";

export function AnnouncementsPage() {
  const { user } = useApp();
  const navigate = useNavigate();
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
        // وقت الإشعار متسجل بتوقيت جرينتش من غير علامة، فكان بيظهر متأخر ساعتين
        setAnnouncements(data.map((a: any) => (a.notifications?.created_at && !/(Z|[+-]\d\d:?\d\d)$/.test(a.notifications.created_at) ? { ...a, notifications: { ...a.notifications, created_at: `${a.notifications.created_at}Z` } } : a)));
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
    <StudentLayout title="الإشعارات">
      <div className="dk-in"><PushRow className="mb-4 md:mb-6" /></div>
      <DeskNews loading={loading} list={announcements} onRead={markAsRead} onAll={markAllRead} />
    </StudentLayout>
  );
}