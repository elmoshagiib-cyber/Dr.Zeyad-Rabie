import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { PiExamDuotone, PiNotePencilDuotone } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { dueLabel, type WorkItem } from "@/lib/studentWork";

/* قطع صغيرة مشتركة لصفحات الطالب على الموبايل (كورساتي / الامتحانات / الواجبات) */

export type MStat = { label: string; value: ReactNode; icon?: ReactNode; c?: string };

/** شريط أرقام: كارت واحد هادي بفواصل */
export function MSummary({ stats }: { stats: MStat[] }) {
  return (
    <section className="ms-strip grid rounded-[20px] py-4" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0,1fr))` }}>
      {stats.map((s, i) => (
        <div key={i} className="px-2 text-center">
          <span className="ms-strip-n block text-[24px] font-black leading-none tabular-nums">{s.value}</span>
          <span className="ms-strip-l mt-2 block truncate text-[12px] font-bold">{s.label}</span>
        </div>
      ))}
    </section>
  );
}

/** سطر "عليك": واجب أو امتحان بميعاده */
export function MWorkRow({ item, first }: { item: WorkItem; first?: boolean }) {
  const navigate = useNavigate();
  const due = dueLabel(item.due);
  return (
    <button onClick={() => navigate(item.to)} className={`mw-row flex w-full items-center gap-3 px-3.5 py-3.5 text-right ${first ? "" : "mw-sep"}`}>
      <span className="mw-ico flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]">
        {item.kind === "exam" ? <PiExamDuotone size={23} /> : <PiNotePencilDuotone size={23} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="pb-title line-clamp-1 block text-[14.5px] font-black">{item.title}</span>
        <span className="pb-muted mt-0.5 line-clamp-1 block text-[12px] font-bold">
          {[item.kind === "exam" ? "امتحان" : "واجب", item.minutes ? `${item.minutes} دقيقة` : "", item.course].filter(Boolean).join(" · ")}
        </span>
        {due && <span className={`mw-due mw-due--${due.tone} mt-1 block text-[12px] font-black`}>{due.text}</span>}
      </span>
      <span className="ms-cta flex h-9 shrink-0 items-center rounded-[12px] px-3.5 text-[12.5px] font-black text-white">{item.kind === "exam" ? "ابدأ" : "حلّه"}</span>
    </button>
  );
}

export function MWorkList({ items }: { items: WorkItem[] }) {
  return <div className="pb-card overflow-hidden rounded-[20px]">{items.map((it, i) => <MWorkRow key={it.key} item={it} first={!i} />)}</div>;
}

/** عنوان قسم: كاشيدة + عدّاد صغير + رابط اختياري */
export function MSecTitle({ text, count, action }: { text: string; count?: number; action?: ReactNode }) {
  return (
    <div className="mb-2.5 mt-1 flex items-end justify-between px-1">
      <h2 className="ms-sec flex items-center gap-2 text-[17px] font-black leading-[1.6]">
        {kashida(text, 2)}
        {typeof count === "number" && <span className="ms-count rounded-full px-2 py-0.5 text-[11px] font-black leading-none tabular-nums">{count}</span>}
      </h2>
      {action}
    </div>
  );
}

/** دايرة نسبة صغيرة */
export function MRing({ value, size = 50, label }: { value: number | null; size?: number; label?: ReactNode }) {
  const v = value == null ? 0 : Math.max(0, Math.min(100, value));
  const r = (size - 6) / 2, c = 2 * Math.PI * r;
  const tone = value == null ? "ms-ring--na" : v >= 85 ? "ms-ring--hi" : v >= 50 ? "ms-ring--mid" : "ms-ring--lo";
  return (
    <span className={`ms-ring ${tone} relative inline-flex shrink-0 items-center justify-center`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="5" className="ms-ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="5" strokeLinecap="round" className="ms-ring-fg"
          strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset .8s ease" }} />
      </svg>
      <span className="ms-ring-txt absolute text-[12.5px] font-black tabular-nums">{label ?? (value == null ? "—" : `${v}%`)}</span>
    </span>
  );
}

/** حالة فاضية بشكل محترم + زرار */
export function MEmpty({ icon, title, text, cta, to }: { icon: ReactNode; title: string; text?: string; cta?: string; to?: string }) {
  const navigate = useNavigate();
  return (
    <div className="pb-card flex flex-col items-center rounded-[24px] px-5 py-9 text-center">
      <span className="ms-empty-ico mb-4 flex h-16 w-16 items-center justify-center rounded-[22px]">{icon}</span>
      <p className="pb-title text-[16px] font-black">{title}</p>
      {text && <p className="pb-muted mt-1.5 max-w-[260px] text-[12.5px] font-bold leading-6">{text}</p>}
      {cta && to && (
        <button onClick={() => navigate(to)} className="ms-cta mt-5 h-11 rounded-[14px] px-6 text-[13.5px] font-black text-white">
          {cta}
        </button>
      )}
    </div>
  );
}

/** تابات فلترة صغيرة */
export function MTabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { v: T; label: string; n?: number }[] }) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
      {items.map((it) => (
        <button key={it.v} onClick={() => onChange(it.v)}
          className={`ms-tab flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-black ${value === it.v ? "ms-tab--on" : ""}`}>
          {it.label}
          {typeof it.n === "number" && <span className="ms-tab-n rounded-full px-1.5 text-[10.5px] tabular-nums">{it.n}</span>}
        </button>
      ))}
    </div>
  );
}
