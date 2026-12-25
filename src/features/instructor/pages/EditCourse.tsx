import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "@/lib/supabase";
import { uploadToR2 } from "@/lib/r2";
import { AnimatePresence, motion } from "framer-motion";
import { PiArrowDownBold, PiArrowSquareOutBold, PiArrowUpBold, PiCaretDownBold, PiCheckBold, PiCopySimpleBold, PiExamFill, PiEyeBold, PiEyeSlashBold, PiFilePdfFill, PiFilmSlateFill, PiFloppyDiskFill, PiGearSixBold, PiImageBold, PiLinkBold, PiListPlusBold, PiNotePencilFill, PiPlusBold, PiTrashBold, PiXBold } from "react-icons/pi";
import { Drop } from "@/features/instructor/ui/Drop";
import { COURSE_CATEGORIES } from "@/lib/courseCategories";
import { reloadCore } from "@/features/instructor/ui/data";
import { parseBulk } from "@/features/instructor/pages/InstructorForum";
import { ask, guard, Bar, Bones, Btn, Card, Chips, EASE, Empty, Fail, few, Field, GRADES, Menu, num, Page, Pick, Sheet, shortG, Stats, Switch, Tag } from "@/features/instructor/ui/kit";
// ============================================================
// TYPES & INTERFACES
// ============================================================

type ItemType = "video" | "pdf" | "quiz" | "homework" | "link";

interface VideoItem {
  type: "video";
  id: string;
  visible?: boolean;
  title: string;
  description: string;
  fileName: string;
  fileSize: number;
  duration: string;
  freePreview: boolean;
  allowDownload: boolean;
  uploadProgress: number;
  uploadedBytes: number;
  totalBytes: number;
  status: "idle" | "uploading" | "done" | "error";
  videoUrl: string;
thumbnailUrl: string;
thumbnailPath?: string;
storagePath: string;
chapters: { title: string; time: number }[];
thumbnailUploadProgress?: number;
thumbnailUploading?: boolean;
file?: File;
}

export interface PdfItem {
  type: "pdf";
  id: string;
  visible?: boolean;
  title: string;
  description: string;
  fileName: string;
  fileSize: number;
  allowDownload: boolean;
  uploadProgress: number;
  uploadedBytes: number;
  totalBytes: number;
  status: "idle" | "uploading" | "done" | "error";
  pdfUrl: string;
storagePath: string;
file?: File;
}

export interface LinkItem {
  type: "link";
  id: string;
  visible?: boolean;
  title: string;
  description: string;
  url: string;
}

interface Question {
  id: string;
  title: string;
  questionType: "multiple_choice" | "true_false" | "essay";
  choices: string[];
  correctAnswer: number;
  correctText?: string;
  points: number;
  imageUrl?: string;
  explanation?: string;
}

interface QuizItem {
  type: "quiz";
  id: string;
  visible?: boolean;
  title: string;
  description: string;
  duration: number;
  passingScore: number;
  attempts: number;
  visibility: "public" | "private";
  published: boolean;
  questions: Question[];
}

interface HomeworkItem {
  type: "homework";
  id: string;
  visible?: boolean;
  title: string;
  description: string;
  dueDate: string;
  totalScore: number;
  allowLateSubmission: boolean;
  instructionsFile: string;
  instructionsFileName: string;
  submissionTypes: ("text" | "pdf" | "image" | "multiple_files")[];
  visibility: "public" | "private";
  published: boolean;
  attachmentFile?: File;
  questions: Question[];
}

type CourseItem = VideoItem | PdfItem | QuizItem | HomeworkItem | LinkItem;

interface Section {
  id: string;
  title: string;
  collapsed: boolean;
  items: CourseItem[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  isFree: boolean;
  thumbnailUrl: string;
  grade: string;
  category: string;
  published: boolean;
  hidden: boolean;
  sections: Section[];

  contentStatus: "draft" | "published" | "archived";
  watermarkEnabled: boolean;
  sequentialViewingEnabled: boolean;
  allowAttachmentDownload: boolean;
  minWatchPercentage: number;
}

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

function generateId(): string {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}



export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 بايت";
  const k = 1024;
  const sizes = ["بايت", "كيلوبايت", "ميغابايت", "غيغابايت"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function parseTimeToSeconds(time: string): number {
  const parts = time.split(":").map((p) => parseInt(p, 10) || 0);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] || 0;
}

function formatSecondsToTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getVideoDuration(file: File): Promise<string> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";

    video.onloadedmetadata = () => {
      window.URL.revokeObjectURL(video.src);

      const totalSeconds = Math.floor(video.duration);
      resolve(formatSecondsToTime(totalSeconds));
    };

    video.onerror = () => {
      resolve("");
    };

    video.src = URL.createObjectURL(file);
  });
}

function createDefaultVideo(): VideoItem {
  return {
    type: "video",
    id: generateId(),
    title: "",
    description: "",
    fileName: "",
    fileSize: 0,
    duration: "",
    freePreview: false,
    allowDownload: false,
    uploadProgress: 0,
    uploadedBytes: 0,
    totalBytes: 0,
    status: "idle",
    videoUrl: "",
thumbnailUrl: "",
storagePath: "",
    chapters: [],
  };
}

function createDefaultPdf(): PdfItem {
  return {
    type: "pdf",
    id: generateId(),
    title: "",
    description: "",
    fileName: "",
    fileSize: 0,
    allowDownload: true,
    uploadProgress: 0,
    uploadedBytes: 0,
    totalBytes: 0,
    status: "idle",
    pdfUrl: "",
storagePath: "",
  };
}

function createDefaultLink(): LinkItem {
  return {
    type: "link",
    id: generateId(),
    title: "",
    description: "",
    url: "",
  };
}

function createDefaultQuestion(): Question {
  return {
    id: generateId(),
    title: "",
    questionType: "multiple_choice",
    choices: ["", "", "", ""],
    correctAnswer: 0,
    points: 1,
    imageUrl: "",
    explanation: "",
  };
}

function createDefaultQuiz(): QuizItem {
  return {
    type: "quiz",
    id: generateId(),
    title: "",
    description: "",
    duration: 30,
    passingScore: 60,
    attempts: 3,
    visibility: "public",
    published: true,
    questions: [createDefaultQuestion()],
  };
}

function createDefaultHomework(): HomeworkItem {
  return {
    type: "homework",
    id: generateId(),
    title: "",
    description: "",
    dueDate: "",
    totalScore: 10,
    allowLateSubmission: false,
    instructionsFile: "",
    instructionsFileName: "",
    submissionTypes: ["text"],
    visibility: "public",
    published: true,
    questions: [],
  };
}

/** صورة من اللي بيتحفظ بس (من غير حالة الرفع والفتح والقفل) عشان نعرف فيه تعديل ولا لأ */
const pack = (c: Course) => c.thumbnailUrl + JSON.stringify(c, (k, v) => (["thumbnailUrl", "uploadProgress", "uploadedBytes", "totalBytes", "status", "file", "fileName", "collapsed", "thumbnailUploading", "thumbnailUploadProgress"].includes(k) ? undefined : v));

/**
 * الأسئلة بتتعدّل في مكانها. قبل كده كانت بتتمسح وتتعمل من جديد مع كل حفظ،
 * فإجابات الطلاب القديمة كانت بتبقى على أسئلة مش موجودة.
 */
async function saveQuestions(kind: "exam" | "homework", parent: number, list: Question[]) {
  const Q = kind === "exam" ? "exam_questions" : "homework_questions", C = kind === "exam" ? "question_choices" : "homework_question_choices", fk = kind === "exam" ? "exam_id" : "homework_id";
  const { data: old, error } = await supabase.from(Q).select("id").eq(fk, parent);
  if (error) throw error;
  const had = new Set(((old || []) as { id: string | number }[]).map((x) => String(x.id))), keep = new Set(list.map((q) => q.id)), gone = [...had].filter((x) => !keep.has(x));
  if (gone.length) { const { error: e } = await supabase.from(Q).delete().in("id", gone); if (e) throw e; }
  const mine = [...had].filter((x) => keep.has(x)), { data: ch, error: e1 } = mine.length ? await supabase.from(C).select("*").in("question_id", mine).order("sort_order") : { data: [], error: null };
  if (e1) throw e1;
  for (let i = 0; i < list.length; i++) {
    const q = list[i], essay = q.questionType === "essay";
    const row = { [fk]: parent, title: q.title, type: q.questionType, points: Number(q.points) || 1, sort_order: i + 1, image_url: q.imageUrl || null, explanation: q.explanation || null, ...(kind === "exam" ? { correct_answer: essay ? q.correctText || "" : q.correctAnswer } : { correct_answer: essay ? null : q.correctAnswer, correct_text: essay ? q.correctText || "" : null }) } as any; // eslint-disable-line @typescript-eslint/no-explicit-any
    const { data, error: e2 } = had.has(q.id) ? await supabase.from(Q).update(row).eq("id", q.id).select("id").single() : await supabase.from(Q).insert(row).select("id").single();
    if (e2 || !data) throw e2 || new Error("السؤال ماتحفظش");
    q.id = String(data.id);
    const now = ((ch || []) as { id: string | number; question_id: string | number; text: string; is_correct?: boolean }[]).filter((c) => String(c.question_id) === q.id), want = essay ? [] : q.choices;
    for (let c = 0; c < want.length; c++) {
      const v = { text: want[c], sort_order: c + 1, ...(kind === "exam" ? { is_correct: c === q.correctAnswer } : {}) }, o = now[c];
      if (o && o.text === want[c] && (kind !== "exam" || !!o.is_correct === (c === q.correctAnswer))) continue;
      const { error: e3 } = o ? await supabase.from(C).update(v).eq("id", o.id) : await supabase.from(C).insert({ question_id: data.id, ...v });
      if (e3) throw e3;
    }
    if (now.length > want.length) { const { error: e4 } = await supabase.from(C).delete().in("id", now.slice(want.length).map((x) => x.id)); if (e4) throw e4; }
  }
}

// ============================================================
// EXPORT COMPONENT
// ============================================================

export function EditCourse() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // ── State ────────────────────────────────────────────────
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(() => new URLSearchParams(window.location.search).has("settings"));
  const [deletingCourse, setDeletingCourse] = useState(false);
const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
const [thumbnailPreview, setThumbnailPreview] = useState<string>("");
const [thumbnailUploading, setThumbnailUploading] = useState(false);
const [thumbnailUploadProgress, setThumbnailUploadProgress] = useState(0);
const uploadControllersRef = useRef<Record<string, AbortController>>({});
const snap = useRef(""), isDirty = !!course && !!snap.current && pack(course) !== snap.current;
const [openItem, setOpenItem] = useState(""), [bulk, setBulk] = useState<{ s: string; i: CourseItem } | null>(null);
  // ── Load Course ──────────────────────────────────────────
  async function loadCourse() {
    if (!id) return;
    snap.current = "";
    setLoading(true);
    setError(null);
    try {
      const { data, error: supabaseError } = await supabase
        .from("courses")
        .select("*")
        .eq("id", id)
        .single();

      if (supabaseError) throw supabaseError;


      // تحميل الأقسام
const { data: sectionsData, error: sectionsError } = await supabase
  .from("course_sections")
  .select("*")
  .eq("course_id", id)
  .order("sort_order", { ascending: true });

if (sectionsError) throw sectionsError;

// تحميل عناصر الأقسام
const sectionIds = (sectionsData || []).map((section) => section.id);

const { data: itemsData, error: itemsError } = await supabase
  .from("course_items")
  .select("*")
  .in("section_id", sectionIds.length ? sectionIds : ["00000000-0000-0000-0000-000000000000"])
  .order("sort_order", { ascending: true });

if (itemsError) throw itemsError;

const { data: examsData, error: examsError } = await supabase
  .from("exams")
  .select("*");

if (examsError) throw examsError;

const { data: questionsData, error: questionsError } = await supabase
  .from("exam_questions")
  .select("*");

if (questionsError) throw questionsError;

const { data: choicesData, error: choicesError } = await supabase
  .from("question_choices")
  .select("*");

if (choicesError) throw choicesError;

const { data: homeworksData, error: homeworksError } = await supabase
  .from("homeworks")
  .select("*");

if (homeworksError) throw homeworksError;

const { data: hwQuestionsData, error: hwQuestionsError } = await supabase
  .from("homework_questions")
  .select("*");

if (hwQuestionsError) throw hwQuestionsError;

const { data: hwChoicesData, error: hwChoicesError } = await supabase
  .from("homework_question_choices")
  .select("*");

if (hwChoicesError) throw hwChoicesError;

const loadedCourse: Course = {
  id: data.id,
  title: data.title || "",
  description: data.description || "",
  price: data.price || 0,
  isFree: data.is_free || false,

  thumbnailUrl: data.thumbnail || "",

  grade: data.grade || "",
  category: data.category || "",
  published: data.is_published || false,
  hidden: data.is_hidden || false,

  contentStatus: data.content_status || "draft",
  watermarkEnabled: data.watermark_enabled || false,
  sequentialViewingEnabled: data.sequential_viewing_enabled || false,
  allowAttachmentDownload: data.allow_attachment_download ?? true,
  minWatchPercentage: data.min_watch_percentage || 0,

  sections: (sectionsData || []).map((section) => ({
    id: section.id,
    title: section.title,
    collapsed: false,
    items: (itemsData || [])
      .filter((item) => item.section_id === section.id)
      .map((item): CourseItem | null => {
        switch (item.type) {
case "video":
  return {
    type: "video",
    id: item.id,
    visible: item.is_visible !== false,
    title: item.title || "",
    description: item.description || "",
    fileName: "",
    fileSize: item.file_size || 0,
    duration: item.duration ? formatSecondsToTime(Number(item.duration)) : "",
    freePreview: item.is_preview || false,
    allowDownload: item.allow_download || false,
    uploadProgress: 100,
    uploadedBytes: item.file_size || 0,
    totalBytes: item.file_size || 0,
    status: "done",
videoUrl: item.url || "",
thumbnailUrl: "",
thumbnailPath: item.thumbnail || "",
storagePath: item.storage_path || "",
    chapters: item.chapters || [],
  } as VideoItem;

case "pdf":
  return {
    type: "pdf",
    id: item.id,
    visible: item.is_visible !== false,
    title: item.title || "",
    description: item.description || "",
    fileName: "",
    fileSize: item.file_size || 0,
    allowDownload: item.allow_download || false,
    uploadProgress: 100,
    uploadedBytes: item.file_size || 0,
    totalBytes: item.file_size || 0,
    status: "done",
    pdfUrl: item.url || "",
    storagePath: item.storage_path || "",
  } as PdfItem;

case "link":
  return {
    type: "link",
    id: item.id,
    visible: item.is_visible !== false,
    title: item.title || "",
    description: item.description || "",
    url: item.url || "",
  } as LinkItem;

  case "quiz": {
    const exam = (examsData || []).find(
      (e) => e.course_item_id === item.id
    );

    const questions = (questionsData || [])
      .filter((q) => q.exam_id === exam?.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => ({
        id: String(q.id),
        title: q.title || "",
        questionType:
          q.type === "true_false"
            ? "true_false"
            : "multiple_choice",
        correctAnswer: Number(q.correct_answer || 0),
        points: q.points || 1,
        imageUrl: q.image_url || "",
        explanation: q.explanation || "",
        choices: (choicesData || [])
          .filter((c) => c.question_id === q.id)
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((c) => c.text),
      }));

    return {
      type: "quiz",
      id: item.id,
      visible: item.is_visible !== false,
      title: item.title,
      description: exam?.description || "",
      duration: exam?.duration || 30,
      passingScore: exam?.passing_grade || 60,
      attempts: exam?.max_attempts || 1,
      visibility: exam?.is_visible ? "public" : "private",
      published: exam?.is_published || false,
      questions,
    } as QuizItem;
  }

  case "homework": {
    const hw = (homeworksData || []).find(
      (h) => h.course_item_id === item.id
    );

    const hwQuestions = (hwQuestionsData || [])
      .filter((q) => q.homework_id === hw?.id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => ({
        id: String(q.id),
        title: q.title || "",
        questionType:
          q.type === "essay"
            ? "essay"
            : q.type === "true_false"
            ? "true_false"
            : "multiple_choice",
        correctAnswer: Number(q.correct_answer || 0),
        correctText: q.correct_text || "",
        points: q.points || 1,
        imageUrl: q.image_url || "",
        explanation: q.explanation || "",
        choices: (hwChoicesData || [])
          .filter((c) => c.question_id === q.id)
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((c) => c.text),
      }));

    return {
      type: "homework",
      id: item.id,
      visible: item.is_visible !== false,
      title: item.title,
      description: hw?.description || "",
      dueDate: hw?.due_date || "",
      totalScore: hw?.total_score || 100,
      allowLateSubmission: hw?.allow_late_submission || false,
      instructionsFile: hw?.attachment_pdf || "",
      instructionsFileName: hw?.attachment_pdf ? "ملف التعليمات الحالي" : "",
      submissionTypes: hw?.allowed_types || ["text"],
      visibility: "public",
      published: hw?.is_published || false,
      questions: hwQuestions,
    } as HomeworkItem;
  }

  default:
    return null;
}
  

    })
    .filter((item): item is CourseItem => item !== null),
})),
      };
                  
setCourse(loadedCourse); snap.current = pack(loadedCourse);

if (data.thumbnail) {
  setThumbnailPreview(/^https?:/.test(data.thumbnail) ? data.thumbnail : `${import.meta.env.VITE_R2_PUBLIC_URL}/${data.thumbnail}`);
}

// ==========================================
// تحميل Signed URLs لصور أغلفة الفيديوهات
// ==========================================

for (const section of loadedCourse.sections) {
  for (const item of section.items) {
    if (
      item.type === "video" &&
      item.thumbnailPath
    ) {
      updateItem(section.id, item.id, {
        thumbnailUrl: `${import.meta.env.VITE_R2_PUBLIC_URL}/${item.thumbnailPath}`,
      } as Partial<VideoItem>);
    }
  }
}
    } catch {
      setError("حدث خطأ أثناء تحميل بيانات الدورة. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCourse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => { guard.on = isDirty; return () => { guard.on = false; }; }, [isDirty]);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // ── Save Course ──────────────────────────────────────────
async function saveCourse() {
  if (!course) return;

  const stillUploading = course.sections.some((s) =>
    s.items.some((i) => (i.type === "video" || i.type === "pdf") && i.status === "uploading")
  );
  if (stillUploading) {
    toast.error("فيه ملف لسه بيترفع، استنى يخلص وبعدها احفظ");
    return;
  }

  setSaving(true);
  setSaveSuccess(false);

  try {
    const { error } =
await supabase
  .from("courses")
  .update({
  title: course.title,
  description: course.description,
  price: course.isFree ? 0 : course.price,
  is_free: course.isFree,
  grade: course.grade,
  ...(course.category ? { category: course.category } : {}),

  thumbnail: course.thumbnailUrl,

  is_published: course.published,
  is_hidden: course.hidden,

  content_status: course.contentStatus,
  watermark_enabled: course.watermarkEnabled,
  sequential_viewing_enabled: course.sequentialViewingEnabled,
  allow_attachment_download: course.allowAttachmentDownload,
  min_watch_percentage: course.minWatchPercentage,

  updated_at: new Date().toISOString(),
})

      .eq("id", course.id);

    if (error) throw error;

    // =============================
// Save Sections
// =============================
for (let i = 0; i < course.sections.length; i++) {
  const section = course.sections[i];

  // Section جديدة
  if (section.id.length < 30) {
    const { data: newSection, error } = await supabase
      .from("course_sections")
      .insert({
        course_id: course.id,
        title: section.title,
        sort_order: i + 1,
      })
      .select()
      .single();

    if (error) throw error;

    // تحديث الـ id داخل الـ state
    section.id = newSection.id;
  }

  // Section موجودة
  else {
    const { error } = await supabase
      .from("course_sections")
      .update({
        title: section.title,
        sort_order: i + 1,
      })
      .eq("id", section.id);

    if (error) throw error;
  }
}


// =============================
// Delete Removed Sections
// =============================
const { data: dbSections, error: sectionsError } = await supabase
  .from("course_sections")
  .select("id")
  .eq("course_id", course.id);

if (sectionsError) throw sectionsError;

const currentIds = course.sections.map((s) => s.id);

const deletedIds =
  (dbSections || [])
    .filter((s) => !currentIds.includes(s.id))
    .map((s) => s.id);

if (deletedIds.length) {
  const { error } = await supabase
    .from("course_sections")
    .delete()
    .in("id", deletedIds);

  if (error) throw error;
}

// =============================
// Save Course Items
// =============================
for (const section of course.sections) {
  for (let i = 0; i < section.items.length; i++) {
    const item = section.items[i];

    const payload: any = {
      section_id: section.id,
      type: item.type,
      title: item.title,
      sort_order: i + 1,
      is_visible: item.visible !== false,
    };

    // ==========================
    // Video
    // ==========================
    if (item.type === "video") {
Object.assign(payload,{
    description: item.description || "",

    url: item.videoUrl || "",
    storage_path: item.storagePath || "",
    thumbnail: item.thumbnailPath || "",

    duration: parseTimeToSeconds(item.duration) || 0,
    file_size: item.fileSize || 0,

    is_preview: item.freePreview,
    allow_download: item.allowDownload,
    chapters: item.chapters || [],
});
    }

    // ==========================
    // PDF
    // ==========================
   if (item.type === "pdf") {

      Object.assign(payload, {
        description: item.description || "",
        url: item.pdfUrl || "",
        storage_path: item.storagePath || "",
        file_size: item.fileSize || 0,
        allow_download: item.allowDownload,
      });
    }

    // ==========================
    // Link
    // ==========================
    if (item.type === "link") {
      Object.assign(payload, {
        description: item.description || "",
        url: item.url || "",
      });
    }

    // ==========================
    // Save Course Item
    // ==========================
    if (item.id.length < 30) {
      const { data: newItem, error } = await supabase
        .from("course_items")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;

      item.id = newItem.id;
    } else {
      const { error } = await supabase
        .from("course_items")
        .update(payload)
        .eq("id", item.id);

      if (error) throw error;
    }

       // ==========================
    // Quiz
    // ==========================
    if (item.type === "quiz") {
      const examPayload = {
        title: item.title,
        description: item.description || "",
        duration: Number(item.duration) || 30,
        passing_grade: Number(item.passingScore) || 60,
        max_attempts: Number(item.attempts) || 1,
        total_score: item.questions.reduce(
          (sum, q) => sum + (Number(q.points) || 0),
          0
        ),
        is_visible: item.visible !== false,
        is_published: item.published,
        course_item_id: item.id,
      };

      let examId: number;

      const { data: existingExam } = await supabase
        .from("exams")
        .select("id")
        .eq("course_item_id", item.id)
        .maybeSingle();

      if (!existingExam) {
        const { data: newExam, error } = await supabase
          .from("exams")
          .insert(examPayload)
          .select()
          .single();

        if (error) throw error;

        examId = newExam.id;
      } else {
        examId = existingExam.id;

        const { error } = await supabase
          .from("exams")
          .update(examPayload)
          .eq("id", examId);

        if (error) throw error;
      }

      await saveQuestions("exam", examId, item.questions);
    }

   // ==========================
    // Homework
    // ==========================
    if (item.type === "homework") {
      const homeworkPayload = {
        title: item.title,
        description: item.description || "",
        course_id: course.id,
        section_id: section.id,
        due_date: item.dueDate || null,
        total_score: Number(item.totalScore) || 100,
        allow_late_submission: item.allowLateSubmission,
        is_published: item.published,
        attachment_pdf: item.instructionsFile || null,
        attachment_image: null,
        allowed_types: item.submissionTypes,
        sort_order: i + 1,
        course_item_id: item.id,
      };

      let homeworkId: number;

      const { data: existingHomework } = await supabase
        .from("homeworks")
        .select("id")
        .eq("course_item_id", item.id)
        .maybeSingle();

      if (!existingHomework) {
        const { data: newHomework, error } = await supabase
          .from("homeworks")
          .insert(homeworkPayload)
          .select()
          .single();

        if (error) throw error;

        homeworkId = newHomework.id;
      } else {
        homeworkId = existingHomework.id;

        const { error } = await supabase
          .from("homeworks")
          .update(homeworkPayload)
          .eq("id", homeworkId);

        if (error) throw error;
      }

      await saveQuestions("homework", homeworkId, item.questions);
    }
  }
}


// =============================
// Delete Removed Course Items
// =============================
const { data: dbItems, error: itemsError } = await supabase
  .from("course_items")
  .select("id")
  .in(
    "section_id",
    course.sections.map((s) => s.id)
  );

if (itemsError) throw itemsError;

  
const currentItemIds = course.sections.flatMap((section) =>
  section.items
    .filter((item) => item.id.length >= 30) // العناصر المحفوظة فقط
    .map((item) => item.id)
);

const deletedItemIds = (dbItems || [])
  .filter((item) => !currentItemIds.includes(item.id))
  .map((item) => item.id);

if (deletedItemIds.length > 0) {
  // حذف بيانات الامتحان المرتبط (لو العنصر المحذوف كان اختبار)
  const { data: examsToDelete } = await supabase
    .from("exams")
    .select("id")
    .in("course_item_id", deletedItemIds);

  const examIdsToDelete = (examsToDelete || []).map((e) => e.id);

  if (examIdsToDelete.length > 0) {
    const { data: questionsToDelete } = await supabase
      .from("exam_questions")
      .select("id")
      .in("exam_id", examIdsToDelete);

    const questionIdsToDelete = (questionsToDelete || []).map((q) => q.id);

    if (questionIdsToDelete.length > 0) {
      await supabase
        .from("question_choices")
        .delete()
        .in("question_id", questionIdsToDelete);

      await supabase
        .from("exam_questions")
        .delete()
        .in("id", questionIdsToDelete);
    }

    await supabase
      .from("exam_results")
      .delete()
      .in("exam_id", examIdsToDelete);

    await supabase
      .from("exams")
      .delete()
      .in("id", examIdsToDelete);
  }

  // حذف بيانات الواجب المرتبط (لو العنصر المحذوف كان واجب)
  await supabase
    .from("homeworks")
    .delete()
    .in("course_item_id", deletedItemIds);

  const { error } = await supabase
    .from("course_items")
    .delete()
    .in("id", deletedItemIds);

  if (error) throw error;
}

    setSaveSuccess(true);
    snap.current = pack(course);
    toast.success("كل التعديلات اتحفظت"); reloadCore();
    setTimeout(() => setSaveSuccess(false), 3000);
  } catch (err: any) {


  console.error(err); toast.error("الحفظ ماكملش. اتأكد من النت ودوس احفظ تاني");
} finally {
    setSaving(false);
  }
}



  // ── Delete Course ────────────────────────────────────────
  async function deleteCourse() {
    if (!course) return;
    setDeletingCourse(true);
    try {
      const { error } = await supabase.from("courses").delete().eq("id", course.id);
      if (error) throw error;
      navigate("/instructor/courses");
    } catch (err: any) {
      console.error(err); toast.error("المسح مانفعش");
    } finally {
      setDeletingCourse(false);
    }
  }

  // ── Course Field Updates ─────────────────────────────────
  function updateCourseField(field: keyof Course, value: any) {
    setCourse((prev) => (prev ? { ...prev, [field]: value } : prev));
  }

  // ── Thumbnail ────────────────────────────────────────────
async function handleThumbnailChange(
  e: React.ChangeEvent<HTMLInputElement>
) {
  const file = e.target.files?.[0];
  if (!file || !course) return;

  // ==========================================
  // 1. عرض الصورة فورًا من الجهاز
  // ==========================================
  const localPreviewUrl = URL.createObjectURL(file);

  setThumbnailFile(file);
  setThumbnailPreview(localPreviewUrl);

  // ==========================================
  // 2. تشغيل حالة الرفع
  // ==========================================
  setThumbnailUploading(true);
  setThumbnailUploadProgress(0);

  try {
    // ==========================================
    // 3. رفع الصورة إلى R2 مع Progress
    // ==========================================
    const data = await uploadToR2(
      file,
      "course-thumbnails",
      (loadedBytes, totalBytes) => {
        const percent = Math.round(
          (loadedBytes / totalBytes) * 100
        );

        setThumbnailUploadProgress(percent);
      }
    );

    // ==========================================
    // 4. حفظ R2 Key في الحقل الفعلي اللي بيتبعت للداتابيز
    // ==========================================
    updateCourseField("thumbnailUrl", data.key);
    setThumbnailPreview(`${import.meta.env.VITE_R2_PUBLIC_URL}/${data.key}`);

    // ==========================================
    // 6. الرفع خلص
    // ==========================================
    setThumbnailUploading(false);
    setThumbnailUploadProgress(100);
    URL.revokeObjectURL(localPreviewUrl);

  } catch (err) {
    console.error("Course thumbnail upload error:", err);

    // ==========================================
    // 7. لو الرفع فشل
    // ==========================================
    setThumbnailUploading(false);
    setThumbnailUploadProgress(0);

    URL.revokeObjectURL(localPreviewUrl);

    setThumbnailPreview("");
    setThumbnailFile(null);

    toast.error("الصورة ماترفعتش");
  }
}

  // ── Sections ─────────────────────────────────────────────
  function addSection() {
    const newSection: Section = {
      id: generateId(),
      title: "",
      collapsed: false,
      items: [],
    };
    setCourse((prev) =>
      prev ? { ...prev, sections: [...prev.sections, newSection] } : prev
    );
  }

  function duplicateSection(sectionId: string) {
    setCourse((prev) => {
      if (!prev) return prev;
      const section = prev.sections.find((s) => s.id === sectionId);
      if (!section) return prev;
      const newSection: Section = {
        id: generateId(),
        title: `${section.title} (نسخة)`,
        collapsed: false,
        items: section.items.map((item) => ({ ...item, id: generateId() } as CourseItem)),
      };
      const index = prev.sections.findIndex((s) => s.id === sectionId);
      const sections = [...prev.sections];
      sections.splice(index + 1, 0, newSection);
      return { ...prev, sections };
    });
  }

  async function removeSection(sectionId: string) {
    const section = course?.sections.find((s) => s.id === sectionId);
    const itemsCount = section?.items.length || 0;
    if (!(await ask({ t: `تمسح «${section?.title}»؟`, s: itemsCount ? `فيه ${few(itemsCount, "حاجة واحدة", "حاجتين", "حاجات", "حاجة")} جواه هتتمسح معاه أول ما تحفظ.` : undefined, yes: "امسحه", bad: true }))) return;
    setCourse((prev) =>
      prev
        ? { ...prev, sections: prev.sections.filter((s) => s.id !== sectionId) }
        : prev
    );
  }

  function renameSection(sectionId: string, newTitle: string) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId ? { ...s, title: newTitle } : s
            ),
          }
        : prev
    );
  }

  function toggleCollapseSection(sectionId: string) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId ? { ...s, collapsed: !s.collapsed } : s
            ),
          }
        : prev
    );
  }

  function moveSectionUp(index: number) {
    if (index === 0) return;
    setCourse((prev) => {
      if (!prev) return prev;
      const sections = [...prev.sections];
      [sections[index - 1], sections[index]] = [sections[index], sections[index - 1]];
      return { ...prev, sections };
    });
  }

  function moveSectionDown(index: number) {
    setCourse((prev) => {
      if (!prev) return prev;
      if (index === prev.sections.length - 1) return prev;
      const sections = [...prev.sections];
      [sections[index], sections[index + 1]] = [sections[index + 1], sections[index]];
      return { ...prev, sections };
    });
  }

  // ── Items ────────────────────────────────────────────────
  function addItem(sectionId: string, itemType: ItemType) {
    let newItem: CourseItem;
    switch (itemType) {
      case "video":
        newItem = createDefaultVideo();
        break;
      case "pdf":
        newItem = createDefaultPdf();
        break;
      case "quiz":
        newItem = createDefaultQuiz();
        break;
      case "homework":
        newItem = createDefaultHomework();
        break;
      case "link":
        newItem = createDefaultLink();
        break;
    }
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId ? { ...s, items: [...s.items, newItem] } : s
            ),
          }
        : prev
    );
    setOpenItem(newItem.id);
  }

  async function removeItem(sectionId: string, itemId: string) {
    if (!(await ask({ t: "تمسحه من الكورس؟", s: "هيختفي من عند الطلاب أول ما تحفظ، ومعاه الدرجات لو كان امتحان أو واجب.", yes: "امسحه", bad: true }))) return;
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? { ...s, items: s.items.filter((i) => i.id !== itemId) }
                : s
            ),
          }
        : prev
    );
  }

  function moveItem(sectionId: string, itemIndex: number, direction: "up" | "down") {
    setCourse((prev) => {
      if (!prev) return prev;
      const sections = prev.sections.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [...s.items];
        if (direction === "up" && itemIndex > 0) {
          [items[itemIndex - 1], items[itemIndex]] = [items[itemIndex], items[itemIndex - 1]];
        } else if (direction === "down" && itemIndex < items.length - 1) {
          [items[itemIndex], items[itemIndex + 1]] = [items[itemIndex + 1], items[itemIndex]];
        }
        return { ...s, items };
      });
      return { ...prev, sections };
    });
  }


  function updateItem(sectionId: string, itemId: string, updates: Partial<CourseItem>) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === itemId ? ({ ...item, ...updates } as CourseItem) : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  // ── Chapter Helpers ──────────────────────────────────────
  function addChapter(sectionId: string, itemId: string) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === itemId && item.type === "video"
                        ? { ...item, chapters: [...item.chapters, { title: "", time: 0 }] }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  function removeChapter(sectionId: string, itemId: string, chapterIndex: number) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === itemId && item.type === "video"
                        ? { ...item, chapters: item.chapters.filter((_, i) => i !== chapterIndex) }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  function updateChapter(
    sectionId: string,
    itemId: string,
    chapterIndex: number,
    updates: Partial<{ title: string; time: number }>
  ) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === itemId && item.type === "video"
                        ? {
                            ...item,
                            chapters: item.chapters.map((c, i) =>
                              i === chapterIndex ? { ...c, ...updates } : c
                            ),
                          }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

// ── Video Upload ─────────────────────────────────────────
async function uploadVideo(
  sectionId: string,
  itemId: string,
  file: File
) {
  if (!course) return;

  // ── حساب مدة الفيديو تلقائيًا من الملف نفسه ──
  const autoDuration = await getVideoDuration(file);

  const controller = new AbortController();
  uploadControllersRef.current[itemId] = controller;

setCourse((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      sections: prev.sections.map((section) => ({
        ...section,
        items: section.items.map((item) => {
          if (item.id !== itemId || item.type !== "video") return item;

          return {
            ...item,
            fileName: file.name,
            fileSize: file.size,
            duration: autoDuration || item.duration,
            status: "uploading",
            uploadProgress: 0,
            uploadedBytes: 0,
            totalBytes: file.size,
          } as VideoItem;
        }),
      })),
    };
  });

  try {
    const data = await uploadToR2(
      file,
      `course-videos/${course.id}/${sectionId}`,
      (loadedBytes, totalBytes) => {
        const percent = Math.round((loadedBytes / totalBytes) * 100);

        setCourse((prev) => {
          if (!prev) return prev;

          return {
            ...prev,
            sections: prev.sections.map((section) => ({
              ...section,
              items: section.items.map((item) => {
                if (item.id !== itemId || item.type !== "video") return item;

                return {
                  ...item,
                  uploadProgress: percent,
                  uploadedBytes: loadedBytes,
                  totalBytes: totalBytes,
                };
              }),
            })),
          };
        });
      },
      controller.signal
    );

    setCourse((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        sections: prev.sections.map((section) => ({
          ...section,
          items: section.items.map((item) => {
            if (item.id !== itemId) return item;

            return {
              ...item,
              videoUrl: data.url,
              storagePath: data.key,
              fileName: file.name,
              fileSize: file.size,
              uploadProgress: 100,
              uploadedBytes: file.size,
              totalBytes: file.size,
              status: "done",
            };
          }),
        })),
      };
    });
  } catch (err: any) {
    // لو كان إلغاء متعمد من المستخدم، متعملش أي حاجة هنا — cancelVideoUpload بيتكفل بتصفير الحالة
    if (err?.name === "UploadCancelledError") return;

    setCourse((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        sections: prev.sections.map((section) => ({
          ...section,
          items: section.items.map((item) => {
            if (item.id !== itemId) return item;

            return {
              ...item,
              status: "error",
              uploadProgress: 0,
              uploadedBytes: 0,
            };
          }),
        })),
      };
    });

    console.error("Video Upload Error:", err);
    toast.error("الفيديو ماترفعش: " + (err?.message || "النت فصل"));
  } finally {
    delete uploadControllersRef.current[itemId];
  }
}

  // ── Cancel Video Upload ──────────────────────────────────
function cancelVideoUpload(sectionId: string, itemId: string) {
  const controller = uploadControllersRef.current[itemId];
  if (controller) {
    controller.abort();
    delete uploadControllersRef.current[itemId];
  }

  setCourse((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      sections: prev.sections.map((section) => ({
        ...section,
        items: section.items.map((item) => {
          if (item.id !== itemId || item.type !== "video") return item;

          return {
            ...item,
            status: "idle",
            uploadProgress: 0,
            uploadedBytes: 0,
            totalBytes: 0,
            fileName: "",
          } as VideoItem;
        }),
      })),
    };
  });
}

// ── PDF Upload ───────────────────────────────────────────
async function uploadPdf(
  sectionId: string,
  itemId: string,
  file: File
) {
  if (!course) return;

  setCourse((prev) => {
    if (!prev) return prev;

    return {
      ...prev,
      sections: prev.sections.map((section) => ({
        ...section,
        items: section.items.map((item) => {
          if (item.id !== itemId) return item;

          return {
            ...item,
            fileName: file.name,
            fileSize: file.size,
            status: "uploading",
            uploadProgress: 0,
            uploadedBytes: 0,
            totalBytes: file.size,
          };
        }),
      })),
    };
  });

  try {
    const data = await uploadToR2(
      file,
      `course-videos/${course.id}/${sectionId}`,
      (loadedBytes, totalBytes) => {
        const percent = Math.round((loadedBytes / totalBytes) * 100);

        setCourse((prev) => {
          if (!prev) return prev;

          return {
            ...prev,
            sections: prev.sections.map((section) => ({
              ...section,
              items: section.items.map((item) => {
                if (item.id !== itemId || item.type !== "pdf") return item;

                return {
                  ...item,
                  uploadProgress: percent,
                  uploadedBytes: loadedBytes,
                  totalBytes: totalBytes,
                };
              }),
            })),
          };
        });
      }
    );

    setCourse((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        sections: prev.sections.map((section) => ({
          ...section,
          items: section.items.map((item) => {
            if (item.id !== itemId) return item;

            return {
              ...item,
              pdfUrl: data.url,
              storagePath: data.key,
              fileName: file.name,
              fileSize: file.size,
              uploadProgress: 100,
              uploadedBytes: file.size,
              totalBytes: file.size,
              status: "done",
            };
          }),
        })),
      };
    });
  } catch (err: any) {
    setCourse((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        sections: prev.sections.map((section) => ({
          ...section,
          items: section.items.map((item) => {
            if (item.id !== itemId) return item;

            return {
              ...item,
              status: "error",
              uploadProgress: 0,
              uploadedBytes: 0,
            };
          }),
        })),
      };
    });

    console.error("PDF Upload Error:", err);
    toast.error("الملف ماترفعش: " + (err?.message || "النت فصل"));
  }
}
// ── Get Signed Thumbnail URL ─────────────────────────────
async function getThumbnailSignedUrl(key: string): Promise<string> {
  if (!key) return "";

  const { data: { session } } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Authentication required");
  }

  const response = await fetch("/api/thumbnail-url", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({
      key,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.error || "Failed to generate thumbnail URL"
    );
  }

  const data = await response.json();

  if (!data.url) {
    throw new Error("Invalid thumbnail URL response");
  }

  return data.url;
}

// ── Video Thumbnail Upload ────────────────────────────────
async function uploadVideoThumbnail(
  sectionId: string,
  itemId: string,
  file: File
) {
  if (!course) return;

  // ==========================================
  // 1. عرض الصورة فورًا Preview
  // ==========================================

  const previewUrl = URL.createObjectURL(file);

  updateItem(sectionId, itemId, {
    thumbnailUrl: previewUrl,
    thumbnailUploading: true,
    thumbnailUploadProgress: 0,
  } as Partial<VideoItem>);

  try {
    // ==========================================
    // 2. رفع الصورة إلى R2
    // ==========================================

    const data = await uploadToR2(
      file,
      `video-thumbnails/${course.id}/${sectionId}`,
      (loadedBytes, totalBytes) => {
        const percent = Math.round(
          (loadedBytes / totalBytes) * 100
        );

        updateItem(sectionId, itemId, {
          thumbnailUploadProgress: percent,
        } as Partial<VideoItem>);
      }
    );

    // ==========================================
    // 3. بناء الرابط العام مباشرة (video-thumbnails بقت public)
    // ==========================================

    const publicThumbnailUrl = `${import.meta.env.VITE_R2_PUBLIC_URL}/${data.key}`;

    // ==========================================
    // 4. حفظ الـ key + عرض الرابط العام
    // ==========================================

    updateItem(sectionId, itemId, {
      thumbnailUrl: publicThumbnailUrl,
      thumbnailPath: data.key,
      thumbnailUploading: false,
      thumbnailUploadProgress: 0,
    } as Partial<VideoItem>);

    // ==========================================
    // 5. حذف الـ blob من الذاكرة
    // ==========================================

    URL.revokeObjectURL(previewUrl);

  } catch (err: any) {
    console.error("Video Thumbnail Upload Error:", err);

    URL.revokeObjectURL(previewUrl);

    toast.error("صورة الفيديو ماترفعتش");

    updateItem(sectionId, itemId, {
      thumbnailUrl: "",
      thumbnailPath: "",
      thumbnailUploading: false,
      thumbnailUploadProgress: 0,
    } as Partial<VideoItem>);
  }
}

// ── Homework Instructions Upload ─────────────────────────
async function uploadHomeworkInstructions(
  sectionId: string,
  itemId: string,
  file: File
) {
  if (!course) return;

  try {
    const data = await uploadToR2(
      file,
      `homework-instructions/${course.id}/${sectionId}`
    );

    setCourse((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        sections: prev.sections.map((section) => ({
          ...section,
          items: section.items.map((item) => {
            if (item.id !== itemId || item.type !== "homework") return item;

            return {
              ...item,
              instructionsFile: data.url,
              instructionsFileName: file.name,
            };
          }),
        })),
      };
    });
  } catch (err: any) {
    console.error("Homework Instructions Upload Error:", err);
    toast.error("الملف ماترفعش");
  }
}

  // ── Question Image Upload ────────────────────────────────
  async function uploadQuestionImage(
    sectionId: string,
    quizId: string,
    questionId: string,
    file: File
  ) {
    if (!course) return;

    try {
      const data = await uploadToR2(
        file,
        `question-images/${course.id}/${sectionId}`
      );

      updateQuestion(sectionId, quizId, questionId, { imageUrl: data.url });
    } catch (err: any) {
      console.error("Question Image Upload Error:", err);
      toast.error("الصورة ماترفعتش");
    }
  }

  // ── Quiz Helpers ─────────────────────────────────────────
  function addQuestion(sectionId: string, quizId: string) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === quizId && item.type === "quiz"
                        ? {
                            ...item,
                            questions: [...item.questions, createDefaultQuestion()],
                          }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  function removeQuestion(sectionId: string, quizId: string, questionId: string) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === quizId && item.type === "quiz"
                        ? {
                            ...item,
                            questions: item.questions.filter((q) => q.id !== questionId),
                          }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  function updateQuestion(
    sectionId: string,
    quizId: string,
    questionId: string,
    updates: Partial<Question>
  ) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === quizId && item.type === "quiz"
                        ? {
                            ...item,
                            questions: item.questions.map((q) =>
                              q.id === questionId ? { ...q, ...updates } : q
                            ),
                          }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  function moveQuestion(
    sectionId: string,
    quizId: string,
    qIndex: number,
    direction: "up" | "down"
  ) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) => {
                      if (item.id !== quizId || item.type !== "quiz") return item;
                      const questions = [...item.questions];
                      if (direction === "up" && qIndex > 0) {
                        [questions[qIndex - 1], questions[qIndex]] = [
                          questions[qIndex],
                          questions[qIndex - 1],
                        ];
                      } else if (direction === "down" && qIndex < questions.length - 1) {
                        [questions[qIndex], questions[qIndex + 1]] = [
                          questions[qIndex + 1],
                          questions[qIndex],
                        ];
                      }
                      return { ...item, questions };
                    }),
                  }
                : s
            ),
          }
        : prev
    );
  }

 // ── Homework Question Helpers ───────────────────────────
  function addHomeworkQuestion(sectionId: string, hwId: string) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === hwId && item.type === "homework"
                        ? { ...item, questions: [...item.questions, createDefaultQuestion()] }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  function removeHomeworkQuestion(sectionId: string, hwId: string, questionId: string) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === hwId && item.type === "homework"
                        ? { ...item, questions: item.questions.filter((q) => q.id !== questionId) }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  function updateHomeworkQuestion(
    sectionId: string,
    hwId: string,
    questionId: string,
    updates: Partial<Question>
  ) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) =>
                      item.id === hwId && item.type === "homework"
                        ? {
                            ...item,
                            questions: item.questions.map((q) =>
                              q.id === questionId ? { ...q, ...updates } : q
                            ),
                          }
                        : item
                    ),
                  }
                : s
            ),
          }
        : prev
    );
  }

  function moveHomeworkQuestion(
    sectionId: string,
    hwId: string,
    qIndex: number,
    direction: "up" | "down"
  ) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) => {
                      if (item.id !== hwId || item.type !== "homework") return item;
                      const questions = [...item.questions];
                      if (direction === "up" && qIndex > 0) {
                        [questions[qIndex - 1], questions[qIndex]] = [questions[qIndex], questions[qIndex - 1]];
                      } else if (direction === "down" && qIndex < questions.length - 1) {
                        [questions[qIndex], questions[qIndex + 1]] = [questions[qIndex + 1], questions[qIndex]];
                      }
                      return { ...item, questions };
                    }),
                  }
                : s
            ),
          }
        : prev
    );
  }

  async function uploadHomeworkQuestionImage(
    sectionId: string,
    hwId: string,
    questionId: string,
    file: File
  ) {
    if (!course) return;
    try {
      const data = await uploadToR2(file, `homework-question-images/${course.id}/${sectionId}`);
      updateHomeworkQuestion(sectionId, hwId, questionId, { imageUrl: data.url });
    } catch (err: any) {
      console.error("Homework Question Image Upload Error:", err);
      toast.error("الصورة ماترفعتش");
    }
  }

  // ── Homework helpers ────────────────────────────────────
  function toggleSubmissionType(
        sectionId: string,
    hwId: string,
    type: HomeworkItem["submissionTypes"][number]
  ) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    items: s.items.map((item) => {
                      if (item.id !== hwId || item.type !== "homework") return item;
                      const exists = item.submissionTypes.includes(type);
                      const submissionTypes = exists
                        ? item.submissionTypes.filter((t) => t !== type)
                        : [...item.submissionTypes, type];
                      return { ...item, submissionTypes };
                    }),
                  }
                : s
            ),
          }
        : prev
    );
  }

  // ── العرض ───────────────────────────────────────────────
  if (loading) return <Page title="محتوى الكورس"><Card><Bones n={5} h={84} /></Card></Page>;
  if (error || !course) return <Page title="محتوى الكورس"><Card>{error ? <Fail again={loadCourse} /> : <Empty t="الكورس ده مش موجود"><Btn tone="pri" onClick={() => navigate("/instructor/courses")}>كل الكورسات</Btn></Empty>}</Card></Page>;

  const every = course.sections.flatMap((x) => x.items), count = (t: ItemType) => every.filter((i) => i.type === t).length, set = (sid: string, i: CourseItem, v: Record<string, unknown>) => updateItem(sid, i.id, v as Partial<CourseItem>);
  const add = (sid: string, t: ItemType) => { setCourse((c) => c && { ...c, sections: c.sections.map((x) => (x.id === sid ? { ...x, collapsed: false } : x)) }); addItem(sid, t); };
  const holes = every.filter((i) => !i.title.trim() || (i.type === "video" && !i.videoUrl && !i.storagePath && i.status !== "uploading") || (i.type === "quiz" && !i.questions.length)).length;
  const save = () => { const bad = course.sections.flatMap((x) => x.items).find((i) => !i.title.trim()), q = course.sections.flatMap((x) => x.items).find((i) => (i.type === "quiz" || i.type === "homework") && i.questions.some((y) => !y.title.trim() && !y.imageUrl)); if (bad) { setOpenItem(bad.id); return void toast.error("فيه حاجة من غير اسم"); } if (q) { setOpenItem(q.id); return void toast.error("فيه سؤال فاضي، اكتبه أو امسحه"); } if (course.sections.some((x) => !x.title.trim())) return void toast.error("فيه قسم من غير اسم"); saveCourse(); };

  return (
    <Page title={course.title.trim() || "كورس"} n={0} sub={`${shortG(course.grade)}، ${course.isFree ? "مجاني" : `${num(course.price)} جنيه`}`} side={<><Btn tone="pri" I={saveSuccess ? PiCheckBold : PiFloppyDiskFill} disabled={saving || !isDirty} onClick={save}>{saving ? "بنحفظ" : isDirty ? "احفظ" : "محفوظ"}</Btn><Btn I={PiGearSixBold} onClick={() => setShowSettingsModal(true)}>الإعدادات</Btn><Btn I={PiArrowSquareOutBold} label="شوفه زي الطالب" href={`/courses/${course.id}`} /></>}>
      <Stats items={[{ k: "فيديوهات", v: num(count("video")) }, { k: "امتحانات", v: num(count("quiz")) }, { k: "واجبات", v: num(count("homework")) }, { k: "ملفات وروابط", v: num(count("pdf") + count("link")) }, { k: "عند الطلاب", v: <span className="mt-1.5 flex items-center gap-3 text-[18px]"><Switch label="منشور" on={course.published} set={(v) => updateCourseField("published", v)} />{course.published ? "منشور" : "مخفي"}</span> }]} />
      {holes > 0 && <p className="ip-card flex items-center gap-2 rounded-[22px] px-5 py-3.5 text-[16px] font-extrabold">{few(holes, "فيه حاجة واحدة ناقصة", "فيه حاجتين ناقصين", "حاجات ناقصة", "حاجة ناقصة")}: اسم أو فيديو أو أسئلة</p>}
      {course.sections.map((sec, si) => (
        <section key={sec.id} className="ip-card rounded-[28px] p-3 md:p-4">
          <div className="flex items-center gap-2 md:gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#6323E6] text-[18px] font-black tabular-nums text-white">{si + 1}</span>
            <input data-raw="" value={sec.title} onChange={(e) => renameSection(sec.id, e.target.value)} placeholder="اسم القسم، مثلًا: الباب الأول" aria-label="اسم القسم" className="is-raw ec-sec h-12 min-w-0 flex-1 rounded-[15px] bg-transparent px-3 text-[20px] font-black outline-none" />
            <span className="is-m shrink-0 text-[15px] font-bold max-sm:hidden">{sec.items.length ? few(sec.items.length, "حاجة واحدة", "حاجتين", "حاجات", "حاجة") : "فاضي"}</span>
            <Menu label="خيارات القسم" items={[...(si ? [{ t: "طلّعه لفوق", I: PiArrowUpBold, go: () => moveSectionUp(si) }] : []), ...(si < course.sections.length - 1 ? [{ t: "نزّله لتحت", I: PiArrowDownBold, go: () => moveSectionDown(si) }] : []), { t: "اعمل نسخة", I: PiCopySimpleBold, go: () => duplicateSection(sec.id) }, { t: "امسح القسم", I: PiTrashBold, bad: true, go: () => removeSection(sec.id) }]} />
            <button type="button" aria-expanded={!sec.collapsed} aria-label={sec.collapsed ? "افتح القسم" : "اقفل القسم"} onClick={() => toggleCollapseSection(sec.id)} className="ip-in flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiCaretDownBold size={18} className={`transition-transform duration-300 ${sec.collapsed ? "" : "rotate-180"}`} /></button>
          </div>
          {!sec.collapsed && <div className="mt-3 space-y-1.5">
            {sec.items.map((i, ii) => { const on = openItem === i.id, K = KIND[i.type]; return (
              <article key={i.id} className={`ip-in rounded-[22px] ${on ? "ec-open" : ""} ${i.visible === false ? "ec-off" : ""}`}>
                <div className="flex items-center gap-2 p-2.5 pl-2">
                  <button type="button" aria-expanded={on} onClick={() => setOpenItem(on ? "" : i.id)} className="flex min-w-0 flex-1 items-center gap-3 text-right"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#EACD2C] text-[#17112B]"><K.I size={23} /></span><span className="min-w-0 flex-1"><b className={`block truncate text-[17px] font-black leading-[1.55] ${i.title.trim() ? "" : "is-m"}`}>{i.title.trim() || `${K.t} من غير اسم`}</b><span className="is-m block truncate text-[14.500px] font-bold leading-[1.55]">{about(i)}</span></span>{i.visible === false && <Tag>مخفي</Tag>}{(i.type === "video" || i.type === "pdf") && i.status === "uploading" && <Tag tone="warn">{`\u200E${i.uploadProgress}%`}</Tag>}<PiCaretDownBold size={17} className={`shrink-0 transition-transform duration-300 ${on ? "rotate-180" : ""}`} /></button>
                  <Menu items={[{ t: i.visible === false ? "أظهره للطلاب" : "اخفيه عن الطلاب", I: i.visible === false ? PiEyeBold : PiEyeSlashBold, go: () => set(sec.id, i, { visible: i.visible === false }) }, ...(ii ? [{ t: "طلّعه لفوق", I: PiArrowUpBold, go: () => moveItem(sec.id, ii, "up" as const) }] : []), ...(ii < sec.items.length - 1 ? [{ t: "نزّله لتحت", I: PiArrowDownBold, go: () => moveItem(sec.id, ii, "down" as const) }] : []), { t: "امسحه", I: PiTrashBold, bad: true, go: () => removeItem(sec.id, i.id) }]} />
                </div>
                <AnimatePresence initial={false}>{on && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden"><div className="ip-line mx-3 space-y-5 px-1 pb-5 pt-4 md:mx-4">{editor(sec.id, i)}</div></motion.div>}</AnimatePresence>
              </article>); })}
            <div className="ec-add flex flex-wrap items-center gap-2 rounded-[22px] p-2.5"><b className="px-2 text-[15.500px] font-black">ضيف</b>{(Object.keys(KIND) as ItemType[]).map((t) => { const K = KIND[t]; return <button key={t} type="button" onClick={() => add(sec.id, t)} className="ip-in flex h-11 items-center gap-2 rounded-full px-4 text-[15.500px] font-black"><K.I size={19} className="ip-pri" /> {K.t}</button>; })}</div>
          </div>}
        </section>))}
      <button type="button" onClick={addSection} className="ec-add flex h-[66px] w-full items-center justify-center gap-2.5 rounded-[28px] text-[18px] font-black"><PiPlusBold size={20} /> قسم جديد</button>

      <AnimatePresence>{isDirty && <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 32 }} className="sticky bottom-0 z-30 mx-auto w-full max-w-[560px]"><div className="ip-ink flex items-center justify-between gap-3 rounded-full p-2 pr-6 text-white shadow-[0_18px_44px_-16px_rgba(0,0,0,.6)]"><b className="text-[16px] font-black">فيه تعديلات لسه ماتحفظتش</b><Btn tone="yel" I={PiFloppyDiskFill} disabled={saving} onClick={save}>{saving ? "بنحفظ" : "احفظ"}</Btn></div></motion.div>}</AnimatePresence>
      <AnimatePresence>
        {showSettingsModal && <Sheet key="s" wide title="إعدادات الكورس" onClose={() => setShowSettingsModal(false)} foot={<><Btn tone="pri" className="flex-1" disabled={saving || thumbnailUploading || !isDirty} onClick={async () => { await saveCourse(); setShowSettingsModal(false); }}>{thumbnailUploading ? "الصورة بتترفع" : saving ? "بنحفظ" : isDirty ? "احفظ" : "مفيش تعديل"}</Btn><Btn tone="bad" I={PiTrashBold} disabled={deletingCourse} onClick={async () => { if (await ask({ t: "تمسح الكورس كله؟", s: "هيتمسح بكل فيديوهاته وامتحاناته واشتراكات الطلاب فيه، ومش هيرجع. لو عايز توقفه بس، اخفيه.", yes: "امسحه", bad: true })) { guard.on = false; deleteCourse(); } }}>امسحه</Btn></>}>{settings()}</Sheet>}
        {bulk && <Bulk key="b" onClose={() => setBulk(null)} onAdd={(q) => { const i = bulk.i as QuizItem | HomeworkItem, cur = (course.sections.flatMap((x) => x.items).find((x) => x.id === i.id) as QuizItem).questions.filter((x) => x.title.trim() || x.imageUrl); set(bulk.s, i, { questions: [...cur, ...q] }); setBulk(null); }} />}
      </AnimatePresence>
      <style>{`
        .ec-sec:hover, .ec-sec:focus { background: var(--in); } .ec-add { background: transparent; box-shadow: inset 0 0 0 2px var(--line); } button.ec-add:hover { background: var(--card); } .ec-off > div:first-child > button { opacity: .55; } .ec-open { box-shadow: 0 0 0 2.5px #6323E6; } html.dark .ec-open { box-shadow: 0 0 0 2.5px #EACD2C; }
        .ec-in, .ip-card .ip-in .ip-inp, .ip-card .ip-in .ip-field { background: var(--card) !important; } .ip-in .ip-chip, .ip-in .ip-btn--soft, .ip-in .ip-tag--mute { background: var(--card); } html.dark .ip-in .ip-tag--mute, html.dark .ip-in .ip-dots:hover { background: #33333A; }
        .ec-right { box-shadow: inset 0 0 0 2.5px #1E9A64; }
      `}</style>
    </Page>
  );

  /* ───────── محرر كل نوع ───────── */
  function editor(sid: string, i: CourseItem) {
    const name = <Field label="الاسم"><input value={i.title} maxLength={120} onChange={(e) => set(sid, i, { title: e.target.value })} placeholder={KIND[i.type].ph} className="ip-inp" /></Field>, desc = <Field label="وصف قصير"><textarea rows={2} value={i.description} onChange={(e) => set(sid, i, { description: e.target.value })} placeholder="مش لازم" className="ip-inp" /></Field>;
    // لو لسه مكتبش اسم بناخد اسم الملف
    const named = (f: File) => { if (!i.title.trim()) set(sid, i, { title: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() }); };
    if (i.type === "video") { const has = !!(i.videoUrl || i.storagePath); return <>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><div className="space-y-5">{name}
        <div><Lab>الفيديو</Lab>{i.status === "uploading" ? <div className="ec-in rounded-[20px] p-4"><div className="mb-2 flex items-center justify-between gap-3"><b className="min-w-0 truncate text-[16px] font-black">{i.fileName || "بيترفع"}</b><span className="shrink-0 text-[15px] font-bold"><bdi dir="ltr">{formatFileSize(i.uploadedBytes)} / {formatFileSize(i.totalBytes)}</bdi></span></div><Bar v={i.uploadProgress} /><div className="mt-3 flex items-center justify-between"><span className="is-m text-[14.500px] font-bold">متقفلش الصفحة لحد ما يخلص</span><Btn small onClick={() => cancelVideoUpload(sid, i.id)}>وقّف الرفع</Btn></div></div>
          : <Drop accept="video/*" done={has} t={has ? "الفيديو مرفوع" : i.status === "error" ? "الرفع ماكملش، جرّب تاني" : "ارفع الفيديو"} s={has ? [i.duration, i.fileSize ? formatFileSize(i.fileSize) : ""].filter(Boolean).join("، ") || "دوس عشان تغيّره" : "اسحبه هنا أو دوس واختاره"} go={(f) => { named(f); uploadVideo(sid, i.id, f); }} />}</div>{desc}</div>
        <div className="space-y-5"><div><Lab>صورة الغلاف</Lab><Drop image accept="image/*" pic={i.thumbnailUrl} busy={i.thumbnailUploading ? i.thumbnailUploadProgress || 0 : undefined} t="ارفع صورة" s="بتظهر قبل ما الفيديو يشتغل" go={(f) => uploadVideoThumbnail(sid, i.id, f)} clear={i.thumbnailPath ? () => set(sid, i, { thumbnailUrl: "", thumbnailPath: "" }) : undefined} /></div><Field label="المدة" hint="بتتحسب لوحدها مع الرفع"><input dir="ltr" value={i.duration} onChange={(e) => set(sid, i, { duration: e.target.value })} placeholder="45:00" className="ip-inp text-right" /></Field><Row t="معاينة مجانية" s="أي طالب يشوفها من غير اشتراك" on={i.freePreview} set={(v) => set(sid, i, { freePreview: v })} /></div></div>
      <div><div className="mb-2 flex items-center justify-between gap-3"><Lab>أجزاء الحصة</Lab><Btn small I={PiPlusBold} onClick={() => addChapter(sid, i.id)}>جزء</Btn></div>{i.chapters.length ? <ul className="space-y-1.5">{i.chapters.map((c, n) => <li key={n} className="flex items-center gap-2"><TimeIn v={c.time} set={(time) => updateChapter(sid, i.id, n, { time })} /><input value={c.title} onChange={(e) => updateChapter(sid, i.id, n, { title: e.target.value })} placeholder="اسم الجزء" aria-label="اسم الجزء" className="ip-inp min-w-0 flex-1" /><Btn small I={PiXBold} label="امسح الجزء" onClick={() => removeChapter(sid, i.id, n)} /></li>)}</ul> : <p className="is-m text-[15px] font-bold leading-[1.8]">قسّم الحصة لأجزاء، والطالب ينط للجزء اللي عايزه على طول</p>}</div>
    </>; }
    if (i.type === "pdf") return <>{name}<div><Lab>الملف</Lab>{i.status === "uploading" ? <div className="ec-in rounded-[20px] p-4"><b className="mb-2 block text-[16px] font-black">{i.fileName}</b><Bar v={i.uploadProgress} /></div> : <Drop accept=".pdf,application/pdf" done={!!(i.pdfUrl || i.storagePath)} t={i.pdfUrl || i.storagePath ? "الملف مرفوع" : "ارفع الملف"} s={i.fileSize ? formatFileSize(i.fileSize) : "PDF"} go={(f) => { named(f); uploadPdf(sid, i.id, f); }} />}</div>{desc}<Row t="الطالب يقدر ينزّله" on={i.allowDownload} set={(v) => set(sid, i, { allowDownload: v })} /></>;
    if (i.type === "link") return <>{name}<Field label="الرابط" bad={i.url && !/^https?:\/\/\S+\.\S+/.test(i.url) ? "الرابط لازم يبدأ بـ https://" : ""}><input dir="ltr" value={i.url} onChange={(e) => set(sid, i, { url: e.target.value.trim() })} placeholder="https://" className="ip-inp text-left" /></Field>{desc}</>;
    const quiz = i.type === "quiz", total = i.questions.reduce((n, q) => n + (Number(q.points) || 0), 0), upd = (qid: string, v: Partial<Question>) => (quiz ? updateQuestion : updateHomeworkQuestion)(sid, i.id, qid, v), rem = quiz ? removeQuestion : removeHomeworkQuestion, move = quiz ? moveQuestion : moveHomeworkQuestion, pic = quiz ? uploadQuestionImage : uploadHomeworkQuestionImage;
    return <>
      {name}{desc}
      {quiz ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Num label="المدة بالدقيقة" v={i.duration} set={(v) => set(sid, i, { duration: v })} /><Num label="كام محاولة" v={i.attempts} set={(v) => set(sid, i, { attempts: v })} /><Num label="النجاح من %" v={i.passingScore} max={100} set={(v) => set(sid, i, { passingScore: v })} /><div><Lab>مجموع الدرجات</Lab><b className="ec-in flex h-[50px] items-center rounded-[17px] px-4 text-[18px] font-black tabular-nums">{total}</b></div></div>
        : <><div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Num label="الدرجة الكلية" v={i.totalScore} set={(v) => set(sid, i, { totalScore: v })} hint={i.questions.length && total !== Number(i.totalScore) ? <button type="button" onClick={() => set(sid, i, { totalScore: total })} className="font-extrabold underline underline-offset-4">مجموع الأسئلة {total}، خلّيها كده</button> : undefined} /><Field label="آخر ميعاد للتسليم"><input type="datetime-local" value={local(i.dueDate)} onChange={(e) => set(sid, i, { dueDate: e.target.value ? new Date(e.target.value).toISOString() : "" })} className="ip-inp" /></Field></div><Row t="يسلّم حتى بعد الميعاد" on={i.allowLateSubmission} set={(v) => set(sid, i, { allowLateSubmission: v })} /></>}
      <div><div className="mb-2 flex flex-wrap items-center justify-between gap-3"><Lab>الأسئلة{i.questions.length ? ` (${i.questions.length})` : ""}</Lab><span className="flex gap-2"><Btn small I={PiListPlusBold} onClick={() => setBulk({ s: sid, i })}>أسئلة كتير</Btn><Btn small tone="pri" I={PiPlusBold} onClick={() => (quiz ? addQuestion : addHomeworkQuestion)(sid, i.id)}>سؤال</Btn></span></div>
        {!i.questions.length ? <p className="is-m py-3 text-[15.500px] font-bold">لسه مفيش أسئلة</p> : <ol className="space-y-2">{i.questions.map((q, n) => <Quest key={q.id} q={q} n={n} last={n === i.questions.length - 1} essay={!quiz} upd={(v) => upd(q.id, v)} rem={() => rem(sid, i.id, q.id)} move={(d) => move(sid, i.id, n, d)} pic={(f) => pic(sid, i.id, q.id, f)} />)}</ol>}</div>
    </>;
  }
  function settings() {
    const c = course!, free = (v: boolean) => { updateCourseField("isFree", v); if (v) updateCourseField("category", "free"); else if (c.category === "free") updateCourseField("category", "term1"); };
    return <div className="grid gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"><div className="space-y-5">
      <Field label="اسم الكورس"><input value={c.title} maxLength={80} onChange={(e) => updateCourseField("title", e.target.value)} className="ip-inp" /></Field>
      <Field label="الوصف"><textarea rows={4} maxLength={600} value={c.description} onChange={(e) => updateCourseField("description", e.target.value)} className="ip-inp" /></Field>
      <Field label="الصف"><Pick label="الصف" value={c.grade} onChange={(v) => updateCourseField("grade", v)} items={GRADES.map((g) => [g, shortG(g)])} className="ec-pk w-full !rounded-[17px]" /></Field>
      <Field label="بيظهر في قسم" hint="القسم اللي الكورس هيبقى تحته في صفحة الصف"><Pick label="القسم" value={c.category} onChange={(v) => { updateCourseField("category", v); if ((v === "free") !== c.isFree) updateCourseField("isFree", v === "free"); }} items={COURSE_CATEGORIES.map((x) => [x.value, x.label])} className="ec-pk w-full !rounded-[17px]" /></Field>
      {!c.isFree && <Field label="السعر أونلاين" hint="سعر السنتر بيتحدد من صفحة المحافظ"><input inputMode="numeric" value={c.price || ""} onChange={(e) => updateCourseField("price", Number(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").slice(0, 5)) || 0)} className="ip-inp" /></Field>}
    </div><div className="space-y-4">
      <div><Lab>صورة الكورس</Lab><Drop image accept="image/*" pic={thumbnailPreview} busy={thumbnailUploading ? thumbnailUploadProgress : undefined} t="ارفع صورة" s="بالعرض، 16:9" go={(f) => { if (f.size > 5 * 1048576) return void toast.error("الصورة أكبر من 5 ميجا"); handleThumbnailChange({ target: { files: [f] } } as unknown as React.ChangeEvent<HTMLInputElement>); }} /></div>
      <Row soft t="منشور" s="الطلاب شايفينه ويقدروا يشتركوا" on={c.published} set={(v) => updateCourseField("published", v)} /><Row soft t="مجاني" on={c.isFree} set={free} /><Row soft t="بالترتيب" s="الحصة بتتفتح لما اللي قبلها يخلص" on={c.sequentialViewingEnabled} set={(v) => updateCourseField("sequentialViewingEnabled", v)} />
      {c.sequentialViewingEnabled && <div><Lab>الحصة تتحسب خلصت بعد</Lab><Chips value={String(c.minWatchPercentage || 90)} onChange={(v) => updateCourseField("minWatchPercentage", Number(v))} items={[...new Set([60, 70, 80, 90, 100, c.minWatchPercentage || 90])].sort((a, b) => a - b).map((x) => [String(x), `\u200E${x}%`] as [string, string])} className="flex-wrap" /></div>}
    </div><style>{`.ec-pk.ip-pick--on { background: var(--card) !important; color: var(--t) !important; } html.dark .ec-pk.ip-pick--on { background: #26262C !important; }`}</style></div>;
  }
}

const KIND: Record<ItemType, { t: string; I: typeof PiPlusBold; ph: string }> = { video: { t: "فيديو", I: PiFilmSlateFill, ph: "مثلًا: الحصة الأولى، العناصر الانتقالية" }, quiz: { t: "امتحان", I: PiExamFill, ph: "مثلًا: امتحان على الحصة الأولى" }, homework: { t: "واجب", I: PiNotePencilFill, ph: "مثلًا: واجب الحصة الأولى" }, pdf: { t: "ملف", I: PiFilePdfFill, ph: "مثلًا: مذكرة الباب الأول" }, link: { t: "رابط", I: PiLinkBold, ph: "مثلًا: تجربة على يوتيوب" } };
const local = (s: string) => { if (!s) return ""; const d = new Date(s); return Number.isNaN(+d) ? "" : new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const qs = (n: number) => few(n, "سؤال واحد", "سؤالين", "أسئلة", "سؤال");
function about(i: CourseItem) {
  if (i.type === "video") return i.status === "uploading" ? "بيترفع دلوقتي" : !i.videoUrl && !i.storagePath ? "لسه من غير فيديو" : ["فيديو", i.duration, i.chapters.length ? few(i.chapters.length, "جزء واحد", "جزئين", "أجزاء", "جزء") : "", i.freePreview ? "معاينة مجانية" : ""].filter(Boolean).join("، ");
  if (i.type === "quiz") return i.questions.length ? `امتحان، ${qs(i.questions.length)}، ${few(Number(i.duration) || 0, "دقيقة", "دقيقتين", "دقايق", "دقيقة")}` : "امتحان من غير أسئلة";
  if (i.type === "homework") return `واجب${i.questions.length ? `، ${qs(i.questions.length)}` : ""}${i.dueDate ? `، لحد ${new Date(i.dueDate).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" })}` : ""}`;
  return i.type === "pdf" ? (i.pdfUrl || i.storagePath ? `ملف${i.fileSize ? `، ${formatFileSize(i.fileSize)}` : ""}` : "لسه من غير ملف") : i.url || "لسه من غير رابط";
}
const Lab = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[15.500px] font-extrabold leading-[1.6]">{children}</span>;
const Row = ({ t, s, on, set, soft }: { t: string; s?: string; on: boolean; set: (v: boolean) => void; soft?: boolean }) => <div className={`flex items-center justify-between gap-3 rounded-[20px] p-4 ${soft ? "" : "ec-in"}`} style={soft ? { background: "var(--card)" } : undefined}><span><b className="block text-[16px] font-black leading-[1.6]">{t}</b>{s && <span className="is-m block text-[14.500px] font-bold leading-[1.6]">{s}</span>}</span><Switch label={t} on={on} set={set} /></div>;
const Num = ({ label, v, set, max = 9999, hint }: { label: string; v: number; set: (v: number) => void; max?: number; hint?: React.ReactNode }) => <Field label={label} hint={hint}><input inputMode="numeric" value={v || ""} onChange={(e) => set(Math.min(max, Number(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "")) || 0))} className="ip-inp" /></Field>;
/** وقت الجزء: بيتكتب زي ما هو وبيتحسب لما تخرج من الخانة */
function TimeIn({ v, set }: { v: number; set: (n: number) => void }) { const [t, setT] = useState(formatSecondsToTime(v) || "00:00"); return <input dir="ltr" value={t} onChange={(e) => setT(e.target.value)} onBlur={() => { const n = parseTimeToSeconds(t) || 0; set(n); setT(formatSecondsToTime(n) || "00:00"); }} aria-label="بيبدأ عند" placeholder="00:00" className="ip-inp !w-[104px] shrink-0 text-center" />; }
function Quest({ q, n, last, essay, upd, rem, move, pic }: { q: Question; n: number; last: boolean; essay: boolean; upd: (v: Partial<Question>) => void; rem: () => void; move: (d: "up" | "down") => void; pic: (f: File) => void }) {
  const [open, setOpen] = useState(!q.title.trim()), file = useRef<HTMLInputElement>(null), type = q.questionType;
  const kind = (t: Question["questionType"]) => upd({ questionType: t, correctAnswer: 0, choices: t === "true_false" ? ["صح", "غلط"] : t === "essay" ? [] : q.choices.length > 2 ? q.choices : ["", "", "", ""] });
  return <li className="ec-in rounded-[20px]"><div className="flex items-center gap-2 p-2 pr-3"><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-w-0 flex-1 items-center gap-3 text-right"><b className="ip-in flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] font-black tabular-nums">{n + 1}</b><b className={`min-w-0 flex-1 truncate text-[16px] font-black ${q.title.trim() ? "" : "is-m"}`}>{q.title.trim() || "سؤال فاضي"}</b><span className="is-m shrink-0 text-[14.500px] font-bold max-sm:hidden">{type === "essay" ? "مقالي" : type === "true_false" ? "صح وغلط" : "اختيارات"}، {few(Number(q.points) || 0, "درجة", "درجتين", "درجات", "درجة")}</span><PiCaretDownBold size={15} className={`shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`} /></button><Menu items={[...(n ? [{ t: "طلّعه لفوق", I: PiArrowUpBold, go: () => move("up") }] : []), ...(last ? [] : [{ t: "نزّله لتحت", I: PiArrowDownBold, go: () => move("down") }]), { t: "امسحه", I: PiTrashBold, bad: true, go: rem }]} /></div>
    {open && <div className="space-y-3 px-3 pb-4 pt-1">
      <textarea rows={2} value={q.title} onChange={(e) => upd({ title: e.target.value })} placeholder="اكتب السؤال" aria-label="السؤال" className="ip-inp ec-w" />
      <div className="flex flex-wrap items-center gap-2"><Chips value={type} onChange={kind} items={[["multiple_choice", "اختيارات"], ["true_false", "صح وغلط"], ...(essay ? [["essay", "مقالي"] as [Question["questionType"], string]] : [])]} /><label className="ip-in flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-black">الدرجة <input data-raw="" inputMode="numeric" value={q.points || ""} onChange={(e) => upd({ points: Number(e.target.value.replace(/\D/g, "").slice(0, 3)) || 0 })} aria-label="الدرجة" className="is-raw w-9 bg-transparent text-center text-[16px] font-black outline-none" /></label><button type="button" onClick={() => file.current?.click()} className="ip-in flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-black"><PiImageBold size={19} /> {q.imageUrl ? "غيّر الصورة" : "صورة"}</button><input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pic(f); }} /></div>
      {q.imageUrl && <span className="relative inline-block"><img src={q.imageUrl} alt="" className="max-h-[190px] rounded-[16px]" /><button type="button" onClick={() => upd({ imageUrl: "" })} aria-label="شيل الصورة" className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#17112B] text-white"><PiXBold size={15} /></button></span>}
      {type === "essay" ? <textarea rows={2} value={q.correctText || ""} onChange={(e) => upd({ correctText: e.target.value })} placeholder="الإجابة النموذجية، بتظهرلك وإنت بتصحح" aria-label="الإجابة النموذجية" className="ip-inp ec-w" />
        : <><div className="grid gap-2 md:grid-cols-2">{q.choices.map((c, k) => { const on = q.correctAnswer === k; return <span key={k} className={`ip-in flex h-[52px] items-center gap-2 rounded-[17px] pl-2 pr-1.5 ${on ? "ec-right" : ""}`}><button type="button" role="radio" aria-checked={on} aria-label={`الاختيار ${k + 1} هو الصح`} onClick={() => upd({ correctAnswer: k })} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] ${on ? "bg-[#1E9A64] text-white" : "ec-in is-m"}`}><PiCheckBold size={18} /></button><input data-raw="" value={c} readOnly={type === "true_false"} onChange={(e) => upd({ choices: q.choices.map((x, y) => (y === k ? e.target.value : x)) })} placeholder={`اختيار ${k + 1}`} aria-label={`اختيار ${k + 1}`} className="is-raw h-full min-w-0 flex-1 bg-transparent text-[16.500px] font-bold outline-none" />{type !== "true_false" && q.choices.length > 2 && <button type="button" aria-label="شيل الاختيار" onClick={() => upd({ choices: q.choices.filter((_, y) => y !== k), correctAnswer: q.correctAnswer > k ? q.correctAnswer - 1 : q.correctAnswer === k ? 0 : q.correctAnswer })} className="is-m flex h-9 w-9 items-center justify-center"><PiXBold size={14} /></button>}</span>; })}</div>{type !== "true_false" && q.choices.length < 6 && <button type="button" onClick={() => upd({ choices: [...q.choices, ""] })} className="is-m flex h-9 items-center gap-1.5 text-[15px] font-black"><PiPlusBold size={14} /> اختيار كمان</button>}</>}
      <input value={q.explanation || ""} onChange={(e) => upd({ explanation: e.target.value })} placeholder="ليه دي الإجابة؟ بتظهر للطالب بعد التسليم" aria-label="توضيح الإجابة" className="ip-inp ec-w" />
      <style>{`.ip-card .ip-in .ec-in .ip-inp.ec-w { background: var(--in) !important; } .ec-in .ip-chip { background: var(--in) !important; }`}</style>
    </div>}</li>;
}
function Bulk({ onClose, onAdd }: { onClose: () => void; onAdd: (q: Question[]) => void }) {
  const [t, setT] = useState(""), all = parseBulk(t), good = all.filter((x) => x.ok), bad = all.length - good.length;
  // أول اختيار هو الصح في اللي بيتلصق، وبنغيّر مكانه عشان مايبقاش دايمًا الأول
  const go = () => onAdd(good.map((x) => { const right = x.choices[0], c = [...x.choices]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return { ...createDefaultQuestion(), title: x.title, choices: c, correctAnswer: c.indexOf(right) }; }));
  return <Sheet title="أسئلة كتير مرة واحدة" onClose={onClose} form={() => good.length && go()} foot={<Btn tone="pri" type="submit" disabled={!good.length} className="flex-1">{good.length ? `ضيف ${qs(good.length)}` : "ضيفهم"}</Btn>}><p className="is-m mb-3 text-[16px] font-bold leading-[1.9]">كل سؤال في سطر، وبين كل حاجة والتانية علامة | وأول اختيار هو الصح. أو الزقهم من الإكسل على طول.</p><textarea data-first="" rows={9} value={t} onChange={(e) => setT(e.target.value)} placeholder={"رمز الحديد؟ | Fe | F | Fr | Ir\nأعلى حالة تأكسد للمنجنيز؟ | +7 | +2 | +4"} className="ip-inp" />{bad > 0 && <p className="ip-hot mt-2 text-[15px] font-extrabold">{few(bad, "سطر ناقص", "سطرين ناقصين", "سطور ناقصة", "سطر ناقص")}: لازم سؤال واختيارين على الأقل</p>}</Sheet>;
}
