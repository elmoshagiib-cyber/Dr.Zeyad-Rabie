/** محفظة الطالب: رقمها ورصيدها. لو المحفظة لسه مش متفعّلة في قاعدة البيانات بترجع undefined ومحدش بيشوف حاجة */
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { once, readCache, writeCache } from "@/lib/cached";
import { PHONE } from "@/features/checkout/parts";

export type Wallet = { number: string; balance: number; center_ok: boolean };
export type Move = { id: number; kind: "charge" | "take" | "buy"; amount: number; balance_after: number; method: string | null; note: string | null; course_title: string | null; created_at: string };

let now: Wallet | undefined, who = "", at = 0;
const subs = new Set<() => void>(), tell = () => subs.forEach((f) => f());

export async function refreshWallet() {
  const me = who;
  if (!me) return;
  at = Date.now();
  const { data, error } = await once(`wallet:${me}`, async () => await supabase.rpc("my_wallet"), 800);
  if (error || !data || me !== who) return;
  now = { ...data, balance: Number(data.balance) }; writeCache(`wallet:${me}`, now); tell();
}
export function setBalance(balance: number) { if (now) { now = { ...now, balance: Number(balance) }; writeCache(`wallet:${who}`, now); tell(); } }

export function useWallet(): Wallet | undefined {
  const { user } = useApp();
  const id = user?.role === "student" ? String(user.studentId ?? "") : "";
  if (id !== who) { who = id; at = 0; now = id ? readCache<Wallet>(`wallet:${id}`) : undefined; }
  useEffect(() => {
    if (!id) return;
    const f = () => document.visibilityState === "visible" && Date.now() - at > 15000 && refreshWallet();
    f(); document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [id]);
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => now);
}

export async function loadMoves(studentId?: number): Promise<Move[]> {
  const { data, error } = await supabase.from("wallet_moves").select("id, kind, amount, balance_after, method, note, course_title, created_at").eq("student_id", studentId).order("id", { ascending: false }).limit(60);
  if (error) throw error;
  return (data || []) as Move[];
}

const SAY: Record<string, string> = {
  not_enough: "رصيدك مش مكفي. اشحن المحفظة الأول.",
  price_changed: "سعر الكورس اتغيّر. افتح الصفحة من جديد وشوف السعر.",
  no_price: "سعر السنتر للكورس ده لسه متحددش. كلّم التيم على واتساب.",
  center_check: "لازم التيم يتأكد إنك طالب سنتر الأول. ابعتلهم الوصل على واتساب.",
  owned: "انت مشترك في الكورس ده أصلًا.",
  no_course: "الكورس ده مش متاح دلوقتي.",
};
export async function pay(courseId: string, price: number): Promise<string | null> {
  const { data, error } = await supabase.rpc("wallet_pay", { p_course: courseId, p_price: price });
  if (error) return "معرفناش نوصل للمنصة. شوف رصيدك قبل ما تجرّب تاني.";
  if (data?.success) { setBalance(data.balance); return null; }
  refreshWallet();
  return SAY[data?.error] || "حصلت مشكلة. جرّب تاني.";
}

export const pretty = (n: string) => n.replace(/(\d{3})(?=\d)/g, "$1 ");
export const money = (n: number) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
export function chargeLink(a: { name: string; grade?: string; center: boolean; ok?: boolean; number: string; amount?: number }) {
  const t = [
    `السلام عليكم، عايز أشحن محفظتي${a.amount ? ` بمبلغ ${money(a.amount)} جنيه` : ""}`, "",
    `رقم المحفظة: ${a.number}`, `الاسم: ${a.name}`, a.grade && `الصف: ${a.grade}`, `نوع الطالب: ${a.center ? "سنتر" : "أونلاين"}`,
    a.center && !a.ok ? "\nأنا طالب سنتر، وهبعت صورة وصل السنتر هنا عشان تأكدوا حسابي." : "",
  ].filter((x, i) => x || i === 1).join("\n");
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`;
}
