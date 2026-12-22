import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { supabase } from "@/lib/supabase";

/** لينكات الدرس القديمة (/dashboard/lesson/:id) بتفتح نفس الدرس في مشغّل صفحة الكورس */
export default function LessonRedirect() {
  const { id } = useParams();
  const [to, setTo] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: item } = await supabase.from("course_items_public").select("section_id").eq("id", id).maybeSingle();
      const { data: sec } = item ? await supabase.from("course_sections").select("course_id").eq("id", item.section_id).maybeSingle() : { data: null };
      if (alive) setTo(sec?.course_id ? `/courses/${sec.course_id}?lesson=${id}` : "/dashboard/courses");
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  return to ? <Navigate to={to} replace /> : <div className="min-h-screen bg-white dark:bg-black" />;
}
