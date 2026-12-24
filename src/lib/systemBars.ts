/**
 * لون حواف الشاشة على الموبايل (شريط الساعة فوق وشريط الرجوع تحت): أبيض في الفاتح وأسود في الداكن.
 * اللي فوق بييجي من theme-color وبيتغير في لحظتها. اللي تحت الأندرويد بياخده من ملف المانيفست
 * وقت التثبيت، فبنديله الملف المناسب وهو بيحدّثه لوحده بعدها.
 */
export function syncSystemBars(isDark: boolean) {
  if (!window.matchMedia("(max-width: 767px)").matches) return;
  // صفحة الصيانة غامقة دايمًا مهما كان الوضع
  const forced = document.documentElement.dataset.bars;
  const dark = isDark || !!forced;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", forced || (dark ? "#000000" : "#FFFFFF"));
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const href = dark ? "/manifest-dark.json" : "/manifest.json";
  if (link && link.getAttribute("href") !== href) link.setAttribute("href", href);
}
