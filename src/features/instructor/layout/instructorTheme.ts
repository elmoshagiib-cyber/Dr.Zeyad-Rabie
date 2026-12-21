/**
 * الوضع الداكن/الفاتح بتاع لوحة تحكم المدرس — منفصل عن ثيم موقع الطلبة.
 * بيتحفظ في localStorage ("ins-theme") وبيتطبق على <html> بكلاسين:
 *   dark      → عشان كلاسات dark: بتاعت Tailwind تشتغل
 *   ins-dark  → عشان قواعد التحويل اللي في index.css (لصفحات اللوحة اللي ملهاش dark:)
 */
import { useEffect, useSyncExternalStore } from "react";

export type InsTheme = "light" | "dark";

const KEY = "ins-theme";
const EVENT = "ins-theme-change";

function read(): InsTheme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function setInstructorTheme(t: InsTheme) {
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useInstructorTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => "light" as InsTheme);
  return {
    theme,
    isDark: theme === "dark",
    toggle: () => setInstructorTheme(theme === "dark" ? "light" : "dark"),
  };
}

/** بيتنده مرة واحدة في DashboardLayout: بيطبق الثيم على الصفحة، ولما تخرج من اللوحة بيرجع ثيم الموقع العادي */
export function useApplyInstructorTheme(enabled = true) {
  const { isDark: dark } = useInstructorTheme();
  const isDark = enabled && dark;

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.classList.toggle("ins-dark", isDark);
    root.style.colorScheme = isDark ? "dark" : "light";
  }, [isDark, enabled]);

  useEffect(() => {
    if (!enabled) return;
    return () => {
      const root = document.documentElement;
      root.classList.remove("ins-dark");
      root.style.colorScheme = "";
      let siteDark = false;
      try {
        siteDark = localStorage.getItem("theme") === "dark";
      } catch {
        /* ignore */
      }
      // لو رايح صفحة تانية في اللوحة، الصفحة الجديدة هترجّع الكلاس فورًا
      root.classList.toggle("dark", siteDark && !window.location.pathname.startsWith("/instructor"));
    };
  }, [enabled]);
}
