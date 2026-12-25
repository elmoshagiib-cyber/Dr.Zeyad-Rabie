import { useEffect } from "react";
import { getUi } from "@/lib/ui";
/**
 * لون حواف الشاشة على الموبايل. فوق (شريط الساعة): بلون النافبار (بنفسجي في الفاتح وغامق في الداكن) عشان يبقوا قطعة واحدة،
 * ومن غير نافبار أبيض في الفاتح وأسود في الداكن. تحت (شريط الرجوع): الأندرويد بياخده من ملف المانيفست
 * وقت التثبيت، فبنديله الملف المناسب وهو بيحدّثه لوحده بعدها.
 */
const BAR = { light: "#6323E6", dark: "#17171B" };
let bars = 0;
export function syncSystemBars(isDark: boolean) {
  if (getUi() !== "app" && !window.matchMedia("(max-width: 767px)").matches) return;
  // صفحة الصيانة غامقة دايمًا مهما كان الوضع
  const forced = document.documentElement.dataset.bars;
  const dark = isDark || !!forced;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", forced || (bars > 0 && getUi() === "app" ? BAR[dark ? "dark" : "light"] : dark ? "#000000" : "#FFFFFF"));
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const href = dark ? "/manifest-dark.json" : "/manifest.json";
  if (link && link.getAttribute("href") !== href) link.setAttribute("href", href);
}

/** النافبار بيقول إنه موجود، فلون شريط الساعة يبقى زيه */
export function useBarColor() {
  useEffect(() => {
    const sync = () => syncSystemBars(document.documentElement.classList.contains("dark"));
    bars++;
    sync();
    return () => { bars--; sync(); };
  }, []);
}
