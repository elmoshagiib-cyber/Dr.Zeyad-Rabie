/** تثبيت المنصة كتطبيق من أي مكان في الموقع */
import toast from "react-hot-toast";
import { isInstalled } from "@/lib/ui";
type Evt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let evt: Evt | null = null;
window.addEventListener("beforeinstallprompt", (e) => { evt = e as Evt; });
window.addEventListener("appinstalled", () => { evt = null; });
const iOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** الموبايل والتابلت بس، ولو مش مثبّتة */
export const offerInstall = () => !isInstalled() && !!window.matchMedia?.("(pointer: coarse)").matches;
export async function installApp() {
  if (evt) { const e = evt; await e.prompt(); await e.userChoice.catch(() => null); evt = null; return; }
  toast(iOS() ? "افتح المنصة من Safari، ودوس زرار المشاركة، واختار «إضافة إلى الشاشة الرئيسية»." : "من قايمة المتصفح (التلات نقط) اختار «إضافة إلى الشاشة الرئيسية».", { duration: 6000 });
}
