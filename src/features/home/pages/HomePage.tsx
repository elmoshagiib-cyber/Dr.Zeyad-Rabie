import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FaWhatsapp } from "react-icons/fa";
import WebHome from "@/features/web/WebHome";
import WebStudent from "@/features/web/WebStudent";
import HomeFeed from "@/features/home/components/HomeFeed";
import GuestHome from "@/features/home/components/GuestHome";
import { useIsPhone } from "@/features/auth/components/AuthKit";
import toast from "react-hot-toast";
import { ChevronRight } from "lucide-react";

import InstallToast from "@/components/ui/InstallToast";
import { ParentAccessModal } from "@/components/layout/navbar/ParentAccessModal";
import { OPEN_NOTES_EVENT } from "@/components/layout/StudentDrawer";

import { NotebookPen, X as CloseIcon, Loader2, Save, Plus, Trash2, ListChecks, StickyNote } from "lucide-react";

export function HomePage() {
    
  
const { user, loading: authLoading } = useApp();
  // الموبايل من غير حساب ليه رئيسية لوحده
  const guestPhone = useIsPhone() && !user;
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

    const [courses, setCourses] = useState<any[]>([]);
const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
const [showParentModal, setShowParentModal] = useState(false);
const [showIOSInstallModal, setShowIOSInstallModal] = useState(false);

const [showNotesModal, setShowNotesModal] = useState(false);
const [noteContent, setNoteContent] = useState("");
const [noteLoading, setNoteLoading] = useState(false);
const [noteSaving, setNoteSaving] = useState(false);
const [noteSavedAt, setNoteSavedAt] = useState<string | null>(null);

const [activeNotebookTab, setActiveNotebookTab] = useState<"notes" | "tasks">("notes");
const [tasks, setTasks] = useState<any[]>([]);
const [tasksLoading, setTasksLoading] = useState(false);
const [newTaskText, setNewTaskText] = useState("");
const [newTaskPriority, setNewTaskPriority] = useState<"normal" | "important" | "urgent">("normal");
const [newTaskDueDate, setNewTaskDueDate] = useState("");
const [addingTask, setAddingTask] = useState(false);
const [taskSearch, setTaskSearch] = useState("");
const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
const [editingTaskText, setEditingTaskText] = useState("");

useEffect(() => {
  loadCourses();
  if (user) loadTasks();
}, [user]);

useEffect(() => {
const handler = (e: any) => {
  

  e.preventDefault();

  setDeferredPrompt(e);
};

  window.addEventListener("beforeinstallprompt", handler);

  return () => {
    window.removeEventListener("beforeinstallprompt", handler);
  };
}, []);

const loadCourses = async () => {
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("is_published", true)
    .eq("is_hidden", false)
    .eq("is_featured", true)
    .order("created_at", { ascending: false });

  if (!error) {
    setCourses(data || []);
  }
};

const isIOS = () => {
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
};

const isInStandaloneMode = () =>
  "standalone" in window.navigator && (window.navigator as any).standalone;

const installApp = async () => {
  if (!deferredPrompt && !isIOS()) {
    toast(window.innerWidth < 768 ? "من قايمة المتصفح (التلات نقط) اختار «إضافة إلى الشاشة الرئيسية»." : "جاري تجهيز خاصية التثبيت، حاول تاني بعد لحظة.");
    return;
  }

  if (isIOS()) {
    if (isInStandaloneMode()) {
      toast("التطبيق مثبت بالفعل على جهازك.");
      return;
    }
    setShowIOSInstallModal(true);
    return;
  }

  toast.custom(<InstallToast type="loading" />, {
    id: "install",
    duration: Infinity,
  });

  deferredPrompt.prompt();

  const { outcome } = await deferredPrompt.userChoice;

  if (outcome === "accepted") {
    toast.custom(<InstallToast type="success" />, {
      id: "install",
      duration: 4000,
    });
  } else {
    toast.dismiss("install");
  }

  setDeferredPrompt(null);
};


const FEATURES = [
  {
    image: "/images/features/feature-1.png",
    number: "01",
    title: "شرح تفصيلي مبسط",
    description:
      "فيديوهات لكل درس بأسلوب سهل تقدر تراجعه في أي وقت.",
  },
  {
    image: "/images/features/feature-2.png",
    number: "02",
    title: "معمل الكيميائي الافتراضي",
    description:
      "تجرّب بنفسك وتشوف التفاعل بين العناصر لحظة بلحظة.",
  },
  {
    image: "/images/features/feature-3.png",
    number: "03",
    title: "نتائج امتحانات فورية",
    description:
      "اختبر نفسك بعد كل درس وشوف نتيجتك على طول.",
  },
  {
    image: "/images/features/feature-4.png",
    number: "04",
    title: "راجع أخطائك بسهولة",
    description:
      "كل أسئلتك الغلط بتتجمع في مكان واحد عشان تراجعها.",
  },
  {
    image: "/images/features/feature-5.png",
    number: "05",
    title: "أبطال المنصة والمسابقات",
    description:
      "نافس زمايلك أسبوعيًا وادخل تصنيف الأبطال.",
  },
  {
    image: "/images/features/feature-6.png",
    number: "06",
    title: "دعم فني وتعليمي مستمر",
    description:
      "فريق الدعم موجود يرد عليك في أي وقت.",
  },
];



const openNotesModal = async () => {
  if (!user) {
    toast("سجل دخولك الأول عشان تقدر تستخدم النوتة");
    return;
  }
setShowNotesModal(true);
  setActiveNotebookTab("notes");
  setNoteLoading(true);
  loadTasks();

  const { data, error } = await supabase
    .from("student_notes")
    .select("content, updated_at")
    .eq("student_id", user.studentId)
    .maybeSingle();

  if (!error && data) {
    setNoteContent(data.content ?? "");
    setNoteSavedAt(data.updated_at ?? null);
  } else {
    setNoteContent("");
    setNoteSavedAt(null);
  }

  setNoteLoading(false);
};

// القايمة الجانبية على الموبايل بتفتح النوتة من هنا
useEffect(() => {
  const h = () => openNotesModal();
  window.addEventListener(OPEN_NOTES_EVENT, h);
  return () => window.removeEventListener(OPEN_NOTES_EVENT, h);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [user]);

const loadTasks = async () => {
  if (!user) return;
  setTasksLoading(true);

const { data, error } = await supabase
    .from("student_tasks")
    .select("*")
    .eq("student_id", user.studentId)
    .order("position", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });

  if (!error) {
    setTasks(data || []);
  }

  setTasksLoading(false);
};

const addTask = async () => {
  if (!user || !newTaskText.trim()) return;
  setAddingTask(true);

const { data, error } = await supabase
    .from("student_tasks")
    .insert({
      student_id: user.studentId,
      content: newTaskText.trim(),
priority: newTaskPriority,
      due_date: newTaskDueDate || null,
      position: tasks.length,
    })

    .select()
    .single();

  if (error) {
    toast.error("حصل خطأ أثناء إضافة المهمة");
  } else {
    setTasks((prev) => [...prev, data]);
    setNewTaskText("");
    setNewTaskPriority("normal");
    setNewTaskDueDate("");
  }

  setAddingTask(false);
};

const toggleTask = async (taskId: number, current: boolean) => {
  setTasks((prev) =>
    prev.map((t) => (t.id === taskId ? { ...t, is_done: !current } : t))
  );

  const { error } = await supabase
    .from("student_tasks")
    .update({ is_done: !current })
    .eq("id", taskId);

  if (error) {
    toast.error("حصل خطأ أثناء تحديث المهمة");
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, is_done: current } : t))
    );
  }
};

const clearCompletedTasks = async () => {
  const completedIds = tasks.filter((t) => t.is_done).map((t) => t.id);
  if (completedIds.length === 0) return;

  const prevTasks = tasks;
  setTasks((prev) => prev.filter((t) => !t.is_done));

  const { error } = await supabase
    .from("student_tasks")
    .delete()
    .in("id", completedIds);

  if (error) {
    toast.error("حصل خطأ أثناء مسح المهام المكتملة");
    setTasks(prevTasks);
  }
};

const priorityOrder: Record<string, number> = {
  urgent: 0,
  important: 1,
  normal: 2,
};

const sortedTasks = [...tasks]
  .filter((t) =>
    taskSearch.trim() ? t.content.toLowerCase().includes(taskSearch.trim().toLowerCase()) : true
  )
  .sort((a, b) => {
    if (a.is_done !== b.is_done) return a.is_done ? 1 : -1;
    const pa = priorityOrder[a.priority ?? "normal"] ?? 2;
    const pb = priorityOrder[b.priority ?? "normal"] ?? 2;
    if (pa !== pb) return pa - pb;
    return 0;
  });

const startEditTask = (task: any) => {
  setEditingTaskId(task.id);
  setEditingTaskText(task.content);
};

const cancelEditTask = () => {
  setEditingTaskId(null);
  setEditingTaskText("");
};

const saveEditTask = async (taskId: number) => {
  if (!editingTaskText.trim()) return;

  const prevTasks = tasks;
  setTasks((prev) =>
    prev.map((t) => (t.id === taskId ? { ...t, content: editingTaskText.trim() } : t))
  );
  setEditingTaskId(null);

  const { error } = await supabase
    .from("student_tasks")
    .update({ content: editingTaskText.trim() })
    .eq("id", taskId);

  if (error) {
    toast.error("حصل خطأ أثناء تعديل المهمة");
    setTasks(prevTasks);
  }
};

const moveTask = async (taskId: number, direction: "up" | "down") => {
  const idx = tasks.findIndex((t) => t.id === taskId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= tasks.length) return;

  const newTasks = [...tasks];
  [newTasks[idx], newTasks[swapIdx]] = [newTasks[swapIdx], newTasks[idx]];
  setTasks(newTasks);

  const updates = [
    { id: newTasks[idx].id, position: idx },
    { id: newTasks[swapIdx].id, position: swapIdx },
  ];

  for (const u of updates) {
    await supabase.from("student_tasks").update({ position: u.position }).eq("id", u.id);
  }
};

const exportTasksAsText = () => {
  const lines = tasks.map((t) => {
    const status = t.is_done ? "[تم]" : "[لسه]";
    const due = t.due_date ? ` - ${t.due_date}` : "";
    return `${status} ${t.content}${due}`;
  });
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "مهامي.txt";
  a.click();
  URL.revokeObjectURL(url);
};

const deleteTask = async (taskId: number) => {
  const prevTasks = tasks;
  setTasks((prev) => prev.filter((t) => t.id !== taskId));

  const { error } = await supabase
    .from("student_tasks")
    .delete()
    .eq("id", taskId);

  if (error) {
    toast.error("حصل خطأ أثناء حذف المهمة");
    setTasks(prevTasks);
  }
};

const saveNote = async () => {
  if (!user) return;
  setNoteSaving(true);

  const { data, error } = await supabase
    .from("student_notes")
    .upsert(
      {
        student_id: user.studentId,
        content: noteContent,
      },
      { onConflict: "student_id" }
    )
    .select("updated_at")
    .single();

  if (error) {
    toast.error("حصل خطأ أثناء حفظ النوتة");
  } else {
    setNoteSavedAt(data?.updated_at ?? new Date().toISOString());
    toast.success("تم حفظ النوتة");
  }

  setNoteSaving(false);
};



return (
    <motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{ duration: .5 }}
  className={`min-h-screen bg-white dark:bg-black ${user ? "page-doodles" : ""}`}
  dir="rtl"
>
     <Navbar />

      {guestPhone && !authLoading && (
        <GuestHome courses={courses} features={FEATURES} onParent={() => setShowParentModal(true)} onInstall={installApp} />
      )}

      {!guestPhone && !authLoading && (
        !user ? <WebHome courses={courses} features={FEATURES} onParent={() => setShowParentModal(true)} onInstall={installApp} />
        : wide ? <WebStudent />
        : <section id="courses" className="scroll-mt-24 px-4 pb-20 pt-[88px] sm:px-6 md:pt-[110px]"><div className="mx-auto max-w-[1150px]"><HomeFeed /></div></section>
      )}

{/* نوتة الطالب */}
{user && !wide && <button
  onClick={openNotesModal}
  className="
    fixed
    max-md:hidden
    bottom-[178px]
    lg:bottom-[112px]
    left-4
    sm:left-6
    z-[95]
    w-14
    h-14
    sm:w-16
    sm:h-16
    rounded-full
    bg-[#6323e6]
    dark:bg-[#6323e6]
    flex
    items-center
    justify-center
    hover:scale-110
    transition-all
    duration-300
  "
  aria-label="نوتة الطالب"
>
  <NotebookPen className="text-white w-6 h-6 sm:w-7 sm:h-7" />
  {tasks.filter((t) => !t.is_done).length > 0 && (
    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
      {tasks.filter((t) => !t.is_done).length}
    </span>
  )}
</button>}


<div
  className="
    fixed
    max-md:hidden
    bottom-[104px]
    lg:bottom-6
    left-4
    sm:left-6
    z-[95]
    flex
    items-center
    gap-2
  "
>

  {/* WhatsApp - the only clickable part */}
  <a
    href="https://wa.me/201109414585"
    target="_blank"
    rel="noopener noreferrer"
    className="
      group
      w-14
      h-14
      sm:w-16
      sm:h-16
      rounded-full
      bg-[#25D366]
      flex
      items-center
      justify-center
      transition-all
      duration-300
      hover:scale-110
    "
  >
    <FaWhatsapp className="text-white text-[28px] sm:text-[34px]" />
  </a>

</div>

{showNotesModal && (
  <div
    className="
      fixed inset-0 z-[10000]
      flex items-center justify-center
      bg-black/60 backdrop-blur-sm
      p-4 max-md:items-end max-md:p-0
    "
    onClick={() => setShowNotesModal(false)}
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      onClick={(e) => e.stopPropagation()}
      dir="rtl"
className="
        zn
        w-full
        max-w-[92%]
        sm:max-w-xl
        md:max-w-4xl
        lg:max-w-5xl
        h-[560px]
        sm:h-[600px]
        max-h-[85vh]
        rounded-[24px]
        bg-white
        dark:bg-[#111111]
        border
        border-gray-200
        dark:border-[#262626]
        flex
        flex-col
        md:flex-row
        overflow-hidden
      "
    >
      {/* Side Image - fixed, always visible */}
     <div
        className="
          hidden
          md:block
          w-[320px]
          lg:w-[380px]
          flex-shrink-0
          relative
          overflow-hidden
        "
      >
        <img
     src="/images/notebook-teacher.png"
     alt="مستر زياد ربيع"
          className="
            absolute inset-0
            w-full h-full
            object-cover
            object-top
          "
        />
      </div>

      {/* Right Panel: header + tabs + body + footer */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
      <span className="zn-grab md:hidden mx-auto mt-2.5 block h-1.5 w-11 rounded-full" />

      {/* Header */}
<div className="zn-head flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-100 dark:border-[#262626] flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="zn-hico w-10 h-10 rounded-xl bg-[#6323E6]/10 flex items-center justify-center">
            <NotebookPen className="text-[#7B4BF2] w-5 h-5" />
          </div>
          <div>
            <h3 className="zn-title font-black text-[16px] sm:text-[18px] text-slate-900 dark:text-white">
              <span className="max-md:hidden">نوتة</span><span className="md:hidden">نوتتي</span>
            </h3>
            {noteSavedAt && (
              <p className="text-[11px] text-gray-400">
                آخر حفظ:{" "}
                {new Date(noteSavedAt).toLocaleString("ar-EG-u-nu-latn", {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "numeric",
                  month: "short",
                })}
              </p>
            )}
          </div>
        </div>

        <button
          onClick={() => setShowNotesModal(false)}
          className="zn-x w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-[#232323] hover:text-red-500 transition-all"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      {/* Tabs */}
      <div className="zn-tabs flex items-center gap-2 px-5 sm:px-6 pt-3">
        <button
          onClick={() => setActiveNotebookTab("notes")}
          className={`
            zn-tab ${activeNotebookTab === "notes" ? "zn-on" : ""}
            flex-1 flex items-center justify-center gap-1.5
            py-2.5 rounded-xl text-[13px] sm:text-sm font-bold
            transition-all duration-200
            ${activeNotebookTab === "notes"
              ? "bg-[#6323E6] text-white"
              : "bg-gray-100 dark:bg-[#1c1c1c] text-gray-500 dark:text-gray-400"
            }
          `}
        >
          <StickyNote className="w-4 h-4" />
          نوتتي
        </button>
        <button
          onClick={() => setActiveNotebookTab("tasks")}
          className={`
            zn-tab ${activeNotebookTab === "tasks" ? "zn-on" : ""}
            flex-1 flex items-center justify-center gap-1.5
            py-2.5 rounded-xl text-[13px] sm:text-sm font-bold
            transition-all duration-200
            ${activeNotebookTab === "tasks"
              ? "bg-[#6323E6] text-white"
              : "bg-gray-100 dark:bg-[#1c1c1c] text-gray-500 dark:text-gray-400"
            }
          `}
        >
          <ListChecks className="w-4 h-4" />
          مهامي
          {tasks.filter((t) => !t.is_done).length > 0 && (
            <span className="bg-white/25 text-[10px] px-1.5 py-0.5 rounded-full">
              {tasks.filter((t) => !t.is_done).length}
            </span>
          )}
        </button>
      </div>

     {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4">
        {activeNotebookTab === "notes" ? (
  noteLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-[#7B4BF2] animate-spin" />
          </div>
        ) : (
          <textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="اكتب ملاحظاتك هنا... (مراجعة، تذكيرات، أفكار)"
            className="
              zn-paper
              w-full
              min-h-[220px]
              sm:min-h-[280px]
              resize-none
              rounded-2xl
              border
              border-gray-200
              dark:border-[#262626]
              bg-gray-50
              dark:bg-[#0b0b0b]
              text-slate-800
              dark:text-white
              placeholder-gray-400
              p-4
              text-sm
              sm:text-[15px]
              leading-7
              outline-none
              focus:border-[#6323E6]
              transition-colors
            "
/>
  )
) : (
  
          <div className="flex flex-col gap-3">
            {/* Add task input */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTask();
                  }
                }}
                placeholder="مثال: مراجعة الفصل الثالث بكرا"
                className="
                  zn-in
                  flex-1 min-w-0
                  rounded-xl
                  border border-gray-200 dark:border-[#262626]
                  bg-gray-50 dark:bg-[#0b0b0b]
                  text-slate-800 dark:text-white
                  placeholder-gray-400
                  px-3.5 py-2.5
                  text-sm
                  outline-none
                  focus:border-[#6323E6]
                  transition-colors
                "
              />
              <button
                onClick={addTask}
                disabled={addingTask || !newTaskText.trim()}
                className="
                  zn-add
                  w-10 h-10 flex-shrink-0 rounded-xl
                  bg-[#6323E6] hover:bg-[#8453F5]
                  text-white flex items-center justify-center
                  disabled:opacity-50
                  transition-all
                "
              >
                {addingTask ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-5 h-5" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as any)}
                className="
                  zn-in
                  rounded-xl
                  border border-gray-200 dark:border-[#262626]
                  bg-gray-50 dark:bg-[#0b0b0b]
                  text-slate-700 dark:text-gray-200
                  px-3 py-2
                  text-xs
                  outline-none
                  focus:border-[#6323E6]
                "
              >
                <option value="normal">عادي</option>
                <option value="important">مهم</option>
                <option value="urgent">عاجل</option>
              </select>

              <input
                type="date"
                value={newTaskDueDate}
                onChange={(e) => setNewTaskDueDate(e.target.value)}
                className="
                  zn-in
                  flex-1
                  rounded-xl
                  border border-gray-200 dark:border-[#262626]
                  bg-gray-50 dark:bg-[#0b0b0b]
                  text-slate-700 dark:text-gray-200
                  px-3 py-2
                  text-xs
                  outline-none
                  focus:border-[#6323E6]
                "
              />
            </div>

            {/* Tasks list */}
            {tasksLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-[#7B4BF2] animate-spin" />
              </div>
            ) : tasks.length === 0 ? (
              <div className="text-center py-10">
                <ListChecks className="w-9 h-9 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-400">
                  مفيش مهام لسه، ضيف أول مهمة ليك
                </p>
              </div>
            ) : (
             <>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  placeholder="ابحث في مهامك..."
                  className="
                    zn-in
                    flex-1 min-w-0
                    rounded-xl
                    border border-gray-200 dark:border-[#262626]
                    bg-gray-50 dark:bg-[#0b0b0b]
                    text-slate-700 dark:text-gray-200
                    placeholder-gray-400
                    px-3 py-2
                    text-xs
                    outline-none
                    focus:border-[#6323E6]
                  "
                />
                <button
                  onClick={exportTasksAsText}
                  className="text-[11px] font-bold text-gray-400 hover:text-[#7B4BF2] transition-colors whitespace-nowrap"
                >
                  تصدير
                </button>
              </div>

              {tasks.some((t) => t.is_done) && (
                <div className="flex justify-end">
                  <button
                    onClick={clearCompletedTasks}
                    className="text-[11px] font-bold text-gray-400 hover:text-red-500 transition-colors"
                  >
                    مسح المكتمل
                  </button>
                </div>
              )}
              <div className="flex flex-col gap-2 max-h-[260px] sm:max-h-[320px] overflow-y-auto pr-0.5">
                {sortedTasks.map((task) => {
                  const isOverdue =
                    task.due_date &&
                    !task.is_done &&
                    new Date(task.due_date) < new Date(new Date().toDateString());

                 return (
                  <div
                    key={task.id}
                    className={`
                      zn-task ${isOverdue ? "zn-late" : ""}
                      flex items-center gap-2
                      rounded-xl border
                      bg-gray-50 dark:bg-[#0b0b0b]
                      px-3.5 py-2.5
                      ${isOverdue
                        ? "border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/20"
                        : "border-gray-200 dark:border-[#262626]"
                      }
                    `}
                  >
                    <div className="flex flex-col gap-0.5 flex-shrink-0">
                      <button
                        onClick={() => moveTask(task.id, "up")}
                        className="text-gray-300 hover:text-[#7B4BF2] transition-colors"
                      >
                        <ChevronRight className="w-3.5 h-3.5 rotate-90" />
                      </button>
                      <button
                        onClick={() => moveTask(task.id, "down")}
                        className="text-gray-300 hover:text-[#7B4BF2] transition-colors"
                      >
                        <ChevronRight className="w-3.5 h-3.5 -rotate-90" />
                      </button>
                    </div>

                    <button
                      onClick={() => toggleTask(task.id, task.is_done)}
                      className={`
                        zn-chk ${task.is_done ? "zn-chk-on" : ""}
                        w-5 h-5 flex-shrink-0 rounded-md border-2
                        flex items-center justify-center
                        transition-all duration-200
                        ${task.is_done
                          ? "bg-[#6323E6] border-[#6323E6]"
                          : "border-gray-300 dark:border-gray-600"
                        }
                      `}
                    >
                      {task.is_done && (
                        <svg width="11" height="9" viewBox="0 0 12 10" fill="none">
                          <path d="M1 5L4.5 8.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      {editingTaskId === task.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingTaskText}
                            onChange={(e) => setEditingTaskText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveEditTask(task.id);
                              if (e.key === "Escape") cancelEditTask();
                            }}
                            autoFocus
                            className="
                              flex-1 min-w-0 text-sm
                              rounded-lg border border-[#6323E6]
                              bg-white dark:bg-[#111111]
                              text-slate-800 dark:text-white
                              px-2 py-1
                              outline-none
                            "
                          />
                          <button onClick={() => saveEditTask(task.id)} className="text-[#7B4BF2]">
                            <Save className="w-4 h-4" />
                          </button>
                          <button onClick={cancelEditTask} className="text-gray-400">
                            <CloseIcon className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span
                          onClick={() => startEditTask(task)}
                          className={`
                            text-sm leading-6 cursor-text
                            ${task.is_done
                              ? "line-through text-gray-400"
                              : "text-slate-700 dark:text-gray-200"
                            }
                          `}
                        >
                          {task.content}
                        </span>
                      )}

                      <div className="flex items-center gap-2 mt-1">
                        {task.priority === "urgent" && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500 text-white">
                            عاجل
                          </span>
                        )}
                        {task.priority === "important" && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#F6AC08] text-white">
                            مهم
                          </span>
                        )}
                        {task.due_date && (
                          <span className={`text-[10px] ${isOverdue ? "text-red-500 font-bold" : "text-gray-400"}`}>
                            {isOverdue && "متأخرة • "}
                            {new Date(task.due_date).toLocaleDateString("ar-EG-u-nu-latn", {
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => deleteTask(task.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  );
                })}
              </div>
              </>
            )}

          </div>
        )}
      </div>

{/* Footer */}
      {activeNotebookTab === "notes" && (
      <div className="zn-foot px-5 sm:px-6 py-4 border-t border-gray-100 dark:border-[#262626] flex-shrink-0">
        <button

          onClick={saveNote}
          disabled={noteSaving || noteLoading}
          className="
            zn-save
            w-full
            py-3
            rounded-xl
            bg-[#6323E6]
            hover:bg-[#8453F5]
            text-white
            font-bold
            text-sm
            sm:text-base
            flex items-center justify-center gap-2
            disabled:opacity-70
            transition-all
            duration-300
          "
        >
          {noteSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              جاري الحفظ...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              حفظ النوتة
            </>
          )}
        </button>
      </div>
)}
       </div>
    </motion.div>
  </div>
)}
<style>{`
  @media (max-width: 767px) {
    .zn { max-width: 100% !important; height: 90vh !important; max-height: 90vh !important; border-radius: 28px 28px 0 0 !important; border: 0 !important; background: #FFFFFF !important; }
    html.dark .zn { background: #0E0E11 !important; }
    .zn-grab { background: #D9D9DC; } html.dark .zn-grab { background: #2A2A30; }
    .zn-head { border-bottom: 0 !important; padding-top: 10px !important; padding-bottom: 6px !important; }
    .zn-hico { width: 44px !important; height: 44px !important; border-radius: 15px !important; background: #6323e6 !important; }
    .zn .zn-hico svg.lucide { color: #fff !important; }
    html.dark .zn-hico { background: #EACD2C !important; } html.dark .zn .zn-hico svg.lucide { color: #1A1033 !important; }
    .zn-title { font-size: 19px !important; color: #6323e6 !important; } html.dark .zn-title { color: #F5F5F7 !important; }
    .zn-x { background: #FFFFFF !important; box-shadow: inset 0 0 0 1px #EAEAEC; color: #6323e6 !important; } html.dark .zn-x { background: #1A1A1F !important; box-shadow: none; color: #E4E4E7 !important; }
    .zn-tabs { margin: 6px 20px 0; padding: 4px !important; gap: 4px !important; border-radius: 16px; background: #F6F6F7; } html.dark .zn-tabs { background: #18181C; }
    .zn-tab { background: transparent !important; color: #6B6B73 !important; border-radius: 12px !important; height: 42px; font-weight: 900 !important; }
    html.dark .zn-tab { color: #8E8E98 !important; }
    .zn-tab.zn-on { background: #FFFFFF !important; color: #6323e6 !important; box-shadow: 0 1px 0 rgba(0,0,0,.04), inset 0 0 0 1px #EAEAEC; }
    html.dark .zn-tab.zn-on { background: #EACD2C !important; color: #1A1033 !important; box-shadow: none; }
    .zn-paper { min-height: calc(90vh - 250px) !important; border: 0 !important; border-radius: 22px !important; background-color: #FFFDF7 !important; box-shadow: inset 0 0 0 1px #EFE7D2;
      background-image: linear-gradient(to left, transparent 30px, rgba(225,29,72,.18) 30px, rgba(225,29,72,.18) 31.5px, transparent 31.5px), repeating-linear-gradient(to bottom, transparent 0 31px, rgba(99,35,230,.09) 31px 32px) !important;
      background-attachment: local; line-height: 32px !important; padding: 8px 44px 16px 16px !important; font-size: 15px !important; font-weight: 700; color: #2A2140 !important; }
    html.dark .zn-paper { background-color: #141417 !important; box-shadow: inset 0 0 0 1px #232327; color: #EDEDF1 !important;
      background-image: linear-gradient(to left, transparent 30px, rgba(234,205,44,.22) 30px, rgba(234,205,44,.22) 31.5px, transparent 31.5px), repeating-linear-gradient(to bottom, transparent 0 31px, rgba(255,255,255,.06) 31px 32px) !important; }
    .zn-in { background: #FFFFFF !important; border: 0 !important; box-shadow: inset 0 0 0 1px #EAEAEC; border-radius: 14px !important; min-height: 44px; }
    html.dark .zn-in { background: #141417 !important; box-shadow: inset 0 0 0 1px #232327; }
    .zn-add { width: 44px !important; height: 44px !important; border-radius: 14px !important; background: #6323e6 !important; }
    html.dark .zn-add { background: #EACD2C !important; color: #1A1033 !important; }
    .zn-task { background: #FFFFFF !important; border: 0 !important; box-shadow: inset 0 0 0 1px #EAEAEC; border-radius: 16px !important; padding: 12px !important; }
    html.dark .zn-task { background: #141417 !important; box-shadow: inset 0 0 0 1px #232327; }
    .zn-task.zn-late { box-shadow: inset 0 0 0 1.5px rgba(225,29,72,.45); }
    .zn-chk { width: 22px !important; height: 22px !important; border-radius: 999px !important; border-color: #D9D9DC !important; }
    .zn-chk.zn-chk-on { background: #6323e6 !important; border-color: #6323e6 !important; }
    html.dark .zn-chk.zn-chk-on { background: #EACD2C !important; border-color: #EACD2C !important; } html.dark .zn-chk.zn-chk-on path { stroke: #1A1033; }
    .zn-foot { border-top: 0 !important; padding-bottom: max(16px, env(safe-area-inset-bottom)) !important; }
    .zn-save { height: 52px; border-radius: 16px !important; font-weight: 900 !important; background: #6323e6 !important; }
  }
`}</style>
<Footer />

<ParentAccessModal open={showParentModal} onClose={() => setShowParentModal(false)} />

{showIOSInstallModal && (
  <div
    className="
      fixed inset-0 z-[10000]
      flex items-center justify-center
      bg-black/60 backdrop-blur-sm
      p-4
    "
    onClick={() => setShowIOSInstallModal(false)}
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      onClick={(e) => e.stopPropagation()}
      dir="rtl"
      className="
        w-full
        max-w-[92%]
        sm:max-w-md
        rounded-[24px]
        bg-white
        dark:bg-[#111111]
        border
        border-gray-200
        dark:border-[#262626]
        shadow-[0_25px_70px_rgba(15,23,42,.25)]
        p-6
      "
    >
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-black text-[18px] text-slate-900 dark:text-white">
          تثبيت التطبيق على آيفون
        </h3>
        <button
          onClick={() => setShowIOSInstallModal(false)}
          className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-[#232323] hover:text-red-500 transition-all"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      <div className="flex flex-col gap-4">

        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6323E6] text-white text-sm font-bold flex items-center justify-center">
            1
          </span>
          <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            افتح المنصة من متصفح <span className="font-bold text-slate-900 dark:text-white">Safari</span> (لازم يكون Safari مش أي متصفح تاني).
          </p>
        </div>

        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6323E6] text-white text-sm font-bold flex items-center justify-center">
            2
          </span>
          <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            دوس على زرار <span className="font-bold text-slate-900 dark:text-white">المشاركة</span> (المربع وعليه سهم لفوق) في شريط الأدوات.
          </p>
        </div>

        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6323E6] text-white text-sm font-bold flex items-center justify-center">
            3
          </span>
          <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            انزل في القائمة ودوس على <span className="font-bold text-slate-900 dark:text-white">"إضافة إلى الشاشة الرئيسية"</span> (Add to Home Screen).
          </p>
        </div>

        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6323E6] text-white text-sm font-bold flex items-center justify-center">
            4
          </span>
          <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            دوس <span className="font-bold text-slate-900 dark:text-white">"إضافة"</span> وهتلاقي أيقونة المنصة على شاشتك الرئيسية زي أي تطبيق عادي.
          </p>
        </div>

      </div>

      <button
        onClick={() => setShowIOSInstallModal(false)}
        className="
          w-full
          mt-6
          py-3
          rounded-xl
          bg-[#6323E6]
          hover:bg-[#8453F5]
          text-white
          font-bold
          text-sm
          sm:text-base
          transition-all
          duration-300
        "
      >
        تمام، فهمت
      </button>

    </motion.div>
  </div>
)}
</motion.div>
);
}