import type { ReactNode } from "react";
import { kashida } from "@/components/ui/KTitle";

/* قطع لصفحات "المميزات" على الموبايل (الأبطال / المسابقة / أخطائي) */

/** كارت رئيسي: أيقونة جوه هالة + شارة + عنوان + وصف */
export function MFeatureHero({ art, badge, title, text, children }: { art: ReactNode; badge?: string; title: string; text?: string; children?: ReactNode }) {
  return (
    <section className="mf-hero relative overflow-hidden rounded-[28px] px-5 pb-5 pt-7 text-center">
      <div className="relative mx-auto flex w-fit items-center justify-center">{art}</div>
      {badge && <span className="mf-badge relative mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-black">{badge}</span>}
      <h2 className="mf-title relative mt-2.5 text-[22px] font-black leading-[1.6]">{kashida(title, 2)}</h2>
      {text && <p className="mf-text relative mx-auto mt-1.5 max-w-[310px] text-[13.5px] font-bold leading-[1.9]">{text}</p>}
      {children && <div className="relative mt-5">{children}</div>}
    </section>
  );
}

/** أيقونة الصفحة */
export function MArt({ children, c = "#6323e6" }: { children: ReactNode; c?: string }) {
  return <span className="mf-art-core flex h-[76px] w-[76px] items-center justify-center rounded-[24px]" style={{ ["--c" as any]: c }}>{children}</span>;
}

export type MRow = { icon: ReactNode; title: string; sub: string; c: string };

/** صفوف مميزات جوه كارت واحد */
export function MFeatureList({ title, items }: { title?: string; items: MRow[] }) {
  return (
    <section>
      {title && <h3 className="ms-sec mb-2.5 px-1 text-[17px] font-black leading-[1.6]">{kashida(title, 2)}</h3>}
      <div className="mf-list overflow-hidden rounded-[22px]">
        {items.map((it, i) => (
          <div key={i} className={`relative flex items-center gap-3 px-3.5 py-3.5 ${i ? "mf-sep" : ""}`} style={{ ["--c" as any]: it.c }}>
            <span className="mf-ico flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]">{it.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="mf-row-t block text-[14.5px] font-black">{it.title}</span>
              <span className="mf-row-s mt-0.5 block text-[12px] font-bold leading-5">{it.sub}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
