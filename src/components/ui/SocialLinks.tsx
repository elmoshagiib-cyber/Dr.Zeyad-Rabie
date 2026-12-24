import type { IconType } from "react-icons";
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa";

const SOCIAL: { I: IconType; to: string; l: string }[] = [
  { I: FaFacebookF, to: "https://www.facebook.com/zeyad.rabi3?locale=ar_AR", l: "فيسبوك" },
  { I: FaYoutube, to: "https://www.youtube.com/@zeyadrabie10", l: "يوتيوب" },
  { I: FaInstagram, to: "https://www.instagram.com/zeyad_rabi33/", l: "إنستجرام" },
  { I: FaTiktok, to: "https://www.tiktok.com/@zeyadrabie172?lang=en", l: "تيك توك" },
];

/** أيقونات التواصل + سطر الحقوق — الألوان من الصفحة نفسها */
export function SocialLinks({ iconClass, textClass }: { iconClass: string; textClass: string }) {
  return (
    <>
      <div className="flex justify-center gap-2.5">
        {SOCIAL.map((s) => (
          <a key={s.l} href={s.to} target="_blank" rel="noopener noreferrer" aria-label={s.l} className={`${iconClass} flex h-11 w-11 items-center justify-center rounded-[14px]`}>
            <s.I size={18} />
          </a>
        ))}
      </div>
      <p className={`${textClass} mt-5 text-[12.5px] font-bold`}>منصة الكيميائي · مستر زياد ربيع · {Math.max(2027, new Date().getFullYear())}</p>
    </>
  );
}
