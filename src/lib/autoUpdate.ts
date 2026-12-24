/**
 * أي نسخة جديدة تتنشر توصل للتطبيق المتثبت لوحدها، من غير ما الطالب يقفله ويفتحه.
 *
 * التطبيق وهو راجع من الخلفية مابيعملش تحميل جديد، فالمتصفح مابيسألش عن تحديث.
 * هنا بنسأل إحنا: أول ما يرجعله، ولما النت يرجع، وكل دقيقة وهو فاتحه.
 */
import { registerSW } from "virtual:pwa-register";

const EVERY = 60_000;
const MIN_GAP = 10_000;

/** وقت مينفعش نعمل فيه تحديث للصفحة: امتحان، أو فيديو شغال، أو بيكتب، أو المدرس في لوحته (ممكن يكون بيرفع ملف) */
function busy() {
  const p = window.location.pathname;
  if (/^\/dashboard\/(exams\/.+|mistakes-review)/.test(p) || p.startsWith("/instructor")) return true;
  if ([...document.querySelectorAll("video")].some((v) => !v.paused && !v.ended)) return true;
  if (document.querySelector('iframe[src*="youtube"], iframe[src*="vimeo"], iframe[src*="player"]')) return true;
  return [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")].some(
    (el) => !["hidden", "checkbox", "radio", "button", "submit", "range"].includes(el.type) && !el.readOnly && el.value !== "" && el.offsetParent !== null
  );
}

export function startAutoUpdate() {
  let waiting: ReturnType<typeof setInterval> | undefined;
  const reload = () => {
    if (waiting) return;
    if (!busy()) return window.location.reload();
    // مشغول: نستنى لحد ما يخلص
    waiting = setInterval(() => {
      if (busy()) return;
      clearInterval(waiting);
      window.location.reload();
    }, 2000);
  };

  registerSW({
    immediate: true,
    onNeedReload: reload,
    onRegisteredSW: (_url, reg) => {
      if (!reg) return;
      let last = Date.now();
      const check = () => {
        if (document.visibilityState !== "visible" || !navigator.onLine || Date.now() - last < MIN_GAP) return;
        last = Date.now();
        reg.update().catch(() => {});
      };
      document.addEventListener("visibilitychange", check);
      window.addEventListener("pageshow", check);
      window.addEventListener("focus", check);
      window.addEventListener("online", check);
      setInterval(check, EVERY);
    },
  });

  // صفحة من النسخة القديمة اتشالت من السيرفر: نحمّل الجديدة بدل ما تطلع شاشة فاضية
  window.addEventListener("vite:preloadError", (e) => {
    try {
      if (Date.now() - Number(sessionStorage.getItem("chunk_reload") || 0) < 15_000) return;
      sessionStorage.setItem("chunk_reload", String(Date.now()));
    } catch {
      return;
    }
    e.preventDefault();
    window.location.reload();
  });
}
