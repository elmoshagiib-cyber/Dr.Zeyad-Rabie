/**
 * شكل المنصة: "web" في المتصفح (موقع عادي حتى لو الطالب مسجّل دخول)، و"app" لو مثبّتة على موبايل أو تابلت.
 * بيتكتب على <html data-ui>، وTailwind بيقراه بـ web: و app:
 */
import { useSyncExternalStore } from "react";
import "./rest";
export type Ui = "web" | "app";

const media = (q: string) => window.matchMedia?.(q);
const alone = media("(display-mode: standalone)"), phone = media("(max-width: 767px)"), touch = media("(pointer: coarse)");
// أول ما نعرف إنه تطبيق بيفضل تطبيق: الفيديو بملء الشاشة بيغيّر display-mode مؤقتًا
let installed = !!alone?.matches || (navigator as { standalone?: boolean }).standalone === true;
// الكمبيوتر بيفضل زي ما هو حتى لو المنصة متثبّتة عليه
let tablet = !!touch?.matches; // ثابتة من أول الفتح، فتوصيل ماوس ميغيّرش الشكل
const read = (): Ui => (installed && (phone?.matches || tablet) ? "app" : "web");
let ui: Ui = read();
const subs = new Set<() => void>();
const root = document.documentElement;
root.dataset.ui = ui;
const sync = () => {
  installed ||= !!alone?.matches;
  tablet ||= !!touch?.matches;
  const next = read();
  if (next === ui) return;
  root.dataset.ui = ui = next;
  subs.forEach((f) => f());
};
[alone, phone, touch].forEach((m) => m?.addEventListener?.("change", sync));

export const isInstalled = () => installed;
export const getUi = () => ui;
export const useUi = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getUi);
