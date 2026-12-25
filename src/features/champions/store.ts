/** البطولة والأبطال: الكلام مع قاعدة البيانات، والمستويات، والشارات */
import { supabase } from "@/lib/supabase";
import type { IconType } from "react-icons";
import { PiBooksFill, PiBookOpenTextFill, PiCalendarCheckFill, PiExamFill, PiFireFill, PiLightningFill, PiNotePencilFill, PiShieldCheckFill, PiSparkleFill, PiSwordFill, PiTargetFill, PiTrophyFill } from "react-icons/pi";

export type Side = { name: string; pic: string | null; marks: (number | null)[] };
export type Outcome = "win" | "loss" | "draw" | "solo";
export type DuelState = {
  id: string; status: "waiting" | "live" | "done" | "gone"; kind: "live" | "ghost" | "solo"; round: number; total: number; starts: number; left: number; shut: boolean;
  q: { title: string; choices: string[] } | null; mine: number | null; oppDone: boolean; right: number | null; note: string | null; oppPick: number | null; oppOk: boolean | null;
  me: Side; opp: Side | null; result: { outcome: Outcome; pts: number; score: number; opp: number; correct: number } | null; error?: "closed" | "empty";
};
export type DuelHome = { open: boolean; questions: number; today: number; waiting: boolean; played: number; wins: number; last: { opp: string; pic: string | null; kind: string; score: number; os: number; outcome: Outcome; pts: number; at: string }[]; top: { name: string; pic: string | null; wins: number; pts: number; me: boolean }[] };
export type Parts = { lessons: number; exams: number; homework: number; duels: number; attend: number; bonus: number };
export type ChampMe = { life: number; month: number; parts: Parts; lessons: number; full: number; exams: number; homework: number; attend: number; played: number; wins: number; perfect: number; fast: number; streak: number; bonus: { points: number; reason: string | null }[] };
export type Champ = { rank: number; name: string; pic: string | null; pts: number; life: number; me: boolean };
export type Board = { rows: Champ[]; count: number; me: { rank: number; pts: number; life: number } | null; next: { name: string; gap: number } | null };
export type AdminChamp = Parts & { id: number; name: string; pic: string | null; phone: string; pts: number; life: number; hidden: boolean };
export type Question = { id: string; grade: string; title: string; choices: string[]; correct: number; note: string | null; is_active: boolean };
export type DuelAdmin = { open: boolean; today: number; month: number; players: number; hard: Record<string, { n: number; ok: number }>; last: { a: string; b: string | null; grade: string; kind: string; sa: number; sb: number; at: string }[] };

/** لو الدوال لسه مش على قاعدة البيانات بيرجّع "off" والصفحة بتعرض «قريب» */
export async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) throw Object.assign(new Error(error.message), { off: error.code === "PGRST202" || error.code === "42883" });
  return data as T;
}
export const isOff = (e: unknown) => !!(e as { off?: boolean })?.off;

/* ───── المستويات: عناصر بتغلى ───── */
export type Level = { k: string; name: string; sym: string; n: number; from: number; c: [string, string, string]; ink: string };
export const LEVELS: Level[] = [
  { k: "cu", name: "نحاسي", sym: "Cu", n: 29, from: 0, c: ["#E9A473", "#CB7A44", "#9C5427"], ink: "#3D1D08" },
  { k: "ag", name: "فضي", sym: "Ag", n: 47, from: 200, c: ["#F4F6FA", "#CBD1DB", "#98A1B0"], ink: "#252B36" },
  { k: "au", name: "ذهبي", sym: "Au", n: 79, from: 600, c: ["#FBE67A", "#EACD2C", "#BD9C0C"], ink: "#3A2E00" },
  { k: "pt", name: "بلاتيني", sym: "Pt", n: 78, from: 1500, c: ["#D9C8FF", "#9B78F0", "#6B3FD6"], ink: "#1E0A52" },
  { k: "c", name: "ماسي", sym: "C", n: 6, from: 3500, c: ["#DDFBFF", "#7FDDF0", "#38A9C8"], ink: "#06313D" },
];
export const levelOf = (life: number) => [...LEVELS].reverse().find((l) => life >= l.from) || LEVELS[0];
export const nextLevel = (life: number) => LEVELS.find((l) => l.from > life) || null;

/* ───── الشارات ───── */
export type BadgeDef = { k: string; t: string; d: string; I: IconType; goal: number; get: (m: ChampMe) => number };
export const BADGES: BadgeDef[] = [
  { k: "first", t: "أول نزال", d: "العب نزال واحد", I: PiSwordFill, goal: 1, get: (m) => m.played },
  { k: "wins5", t: "مقاتل", d: "اكسب 5 نزالات", I: PiShieldCheckFill, goal: 5, get: (m) => m.wins },
  { k: "streak", t: "محدش يوقفه", d: "اكسب 3 ورا بعض", I: PiFireFill, goal: 3, get: (m) => m.streak },
  { k: "perfect", t: "خمسة من خمسة", d: "جاوب النزال كله صح", I: PiTargetFill, goal: 1, get: (m) => m.perfect },
  { k: "fast", t: "إيد سريعة", d: "10 إجابات صح في أقل من 3 ثواني", I: PiLightningFill, goal: 10, get: (m) => m.fast },
  { k: "wins25", t: "سيد الساحة", d: "اكسب 25 نزال", I: PiTrophyFill, goal: 25, get: (m) => m.wins },
  { k: "less10", t: "مذاكر", d: "كمّل 10 دروس", I: PiBookOpenTextFill, goal: 10, get: (m) => m.lessons },
  { k: "less50", t: "موسوعة", d: "كمّل 50 درس", I: PiBooksFill, goal: 50, get: (m) => m.lessons },
  { k: "full", t: "الدرجة النهائية", d: "امتحان 100%", I: PiExamFill, goal: 1, get: (m) => m.full },
  { k: "hw", t: "ملتزم", d: "سلّم 5 واجبات", I: PiNotePencilFill, goal: 5, get: (m) => m.homework },
  { k: "att", t: "مبيغيبش", d: "احضر 10 حصص", I: PiCalendarCheckFill, goal: 10, get: (m) => m.attend },
  { k: "life", t: "ألف نقطة", d: "اجمع 1000 نقطة", I: PiSparkleFill, goal: 1000, get: (m) => m.life },
];
export const PART_NAMES: [keyof Parts, string, string][] = [["lessons", "الدروس", "20 نقطة للدرس"], ["exams", "الامتحانات", "لحد 50 للامتحان"], ["homework", "الواجبات", "لحد 30 للواجب"], ["duels", "النزالات", "لحد 95 للنزال"], ["attend", "الحضور", "10 للحصة"], ["bonus", "من المستر", "هدية"]];
export const points = (n: number) => (n === 1 ? "نقطة" : n === 2 ? "نقطتين" : n >= 3 && n <= 10 ? `${n} نقط` : `${n.toLocaleString("en")} نقطة`);
export const sum = (m: (number | null)[]) => m.reduce<number>((a, x) => a + (x || 0), 0);
