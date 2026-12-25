/**
 * إشعارات الموبايل: بتوصل والمنصة مقفولة والشاشة مقفولة. الجهاز بيتسجّل باسم الطالب على السيرفر (api/live).
 * الآيفون بيسمح بيها بس لو المنصة متضافة على الشاشة الرئيسية، وده شرط من آبل.
 */
import { supabase } from "@/lib/supabase";
import { isInstalled } from "@/lib/ui";

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
const SENT = "push-sent";
export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const can = () => !!KEY && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** on شغالة، ask لسه ماتسألش، blocked رفضها قبل كده، ios محتاج يضيف المنصة للشاشة الرئيسية، none الجهاز مابيدعمش */
export type PushState = "on" | "ask" | "blocked" | "ios" | "none";
export function pushState(): PushState {
  if (!can()) return KEY && isIos() && !isInstalled() ? "ios" : "none";
  const p = Notification.permission;
  return p === "granted" ? "on" : p === "denied" ? "blocked" : "ask";
}

const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error("sw")), 8000))]);
async function register() {
  const reg = await ready(), raw = atob((KEY! + "===".slice((KEY!.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)) }));
  const { data: { session } } = await supabase.auth.getSession(); if (!session) throw new Error("login");
  const r = await fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ do: "push", sub: sub.toJSON() }) });
  if (!r.ok) throw new Error("server");
  try { localStorage.setItem(SENT, JSON.stringify([session.user.id, sub.endpoint, Date.now()])); } catch { /* مش مهم */ }
}
/** لازم تتنده من دوسة الطالب نفسها. off = رفض، none = الجهاز مابيدعمش أو التسجيل فشل */
export async function askPush(): Promise<"on" | "off" | "none"> {
  if (!can()) return "none";
  if ((await Notification.requestPermission()) !== "granted") return "off";
  // النت ممكن يتهز في نفس اللحظة، فبنجرب 3 مرات. ولو فشلت كلها syncPush بيكمّلها لوحده مع أول فتح
  for (let i = 0; i < 3; i++) { try { await register(); return "on"; } catch { await new Promise((r) => setTimeout(r, 1200 * (i + 1))); } }
  return "none";
}
/** المتصفح ساعات بيغيّر عنوان الجهاز لوحده، أو طالب تاني بيدخل من نفس الموبايل. فبنتأكد مع كل فتح، ومابنبعتش للسيرفر غير لو فيه جديد */
export async function syncPush(uid: string) {
  if (!can() || Notification.permission !== "granted") return;
  try {
    const [who, end, at] = JSON.parse(localStorage.getItem(SENT) || "[]"), sub = await (await ready()).pushManager.getSubscription();
    if (sub && who === uid && end === sub.endpoint && Date.now() - at < 7 * 864e5) return;
    await register();
  } catch { /* المرة الجاية */ }
}
/** خرج من حسابه؟ الجهاز ده مايوصلوش إشعارات الحساب تاني */
export async function dropPush() {
  try { localStorage.removeItem(SENT); if (!("serviceWorker" in navigator)) return; const reg = await navigator.serviceWorker.getRegistration(); await (await reg?.pushManager?.getSubscription())?.unsubscribe(); } catch { /* مش مهم */ }
}

/** إشعار تجربة بيوصل بعد 12 ثانية، عشان يلحق يقفل المنصة. false = ماتبعتش */
export async function testPush(): Promise<boolean> {
  try {
    await register();
    const { data: { session } } = await supabase.auth.getSession(); if (!session) return false;
    // keepalive: الطلب بيكمّل حتى لو قفل المنصة
    fetch("/api/live", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ do: "test" }) }).catch(() => {});
    return true;
  } catch { return false; }
}
/** آخر إشعار وصل متأخر أكتر من 3 دقايق؟ غالبًا توفير البطارية قافل المتصفح */
export async function pushLate(): Promise<boolean> {
  try { const r = await (await caches.open("push-log")).match("/push-log"); if (!r) return false; const { sent, got } = await r.json(); return got - sent > 180_000 && Date.now() - got < 3 * 864e5; } catch { return false; }
}

/* ───────── الكاميرا: لطلاب السنتر، عشان كود الحضور ───────── */
const CAM = "cam-ok";
export async function camState(): Promise<"on" | "ask" | "blocked" | "none"> {
  if (!navigator.mediaDevices?.getUserMedia) return "none";
  try { const s = (await navigator.permissions.query({ name: "camera" as PermissionName })).state; return s === "granted" ? "on" : s === "denied" ? "blocked" : "ask"; }
  catch { return localStorage.getItem(CAM) ? "on" : "ask"; }
}
export async function askCam(): Promise<boolean> {
  try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); s.getTracks().forEach((t) => t.stop()); localStorage.setItem(CAM, "1"); return true; } catch { return false; }
}
