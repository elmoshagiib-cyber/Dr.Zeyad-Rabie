/** ملفات المستر: يعمل فولدر (كتب، مذكرات…)، ويرمي فيه الملفات، والطلاب بيشوفوها في «الملفات» */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowClockwiseBold, PiArrowRightBold, PiCheckBold, PiEyeFill, PiLockSimpleFill, PiPencilSimpleFill, PiPlusBold, PiTrashFill, PiUploadSimpleBold, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { uploadToR2 } from "@/lib/r2";
import { ask } from "@/features/instructor/ui/kit";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { Folder, FolderStyle } from "@/features/files/Folder";
import { DocStyle, Sheet } from "@/features/files/DocLine";
import { ago, count, kind, loadBoxes, openDoc, removeBox, removeDoc, size, TONES, type Box, type Doc, type Tone } from "@/features/files/store";

const GRADES = ["الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي", "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي"];
const NAMES = ["كتب", "مذكرات", "مراجعات", "امتحانات سابقة"], HUE: Record<Tone, [string, string]> = { purple: ["بنفسجي", "#6323E6"], yellow: ["أصفر", "#EACD2C"], ink: ["كحلي", "#2A2342"], white: ["أبيض", "#FFFFFF"] };
const TYPES: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" }, MAX = 300 * 1048576;
const shortG = (g: string | null) => (g ? g.replace("الصف ", "") : "كل الصفوف");
const err = (e: unknown) => toast.error((e as Error)?.message || "حصلت مشكلة. جرّب تاني");

type Draft = { id?: string; name: string; color: Tone; grade: string | null; only_subs: boolean };
type Up = { key: string; box: string; name: string; size: number; pct: number; state: "up" | "save" | "bad"; file: File; path?: string; type: string };

function Editor({ first, files, onClose, onDone }: { first: Draft; files: number; onClose: () => void; onDone: (id: string) => void }) {
  const [d, setD] = useState(first), [busy, setBusy] = useState(false), name = d.name.trim();
  const save = async () => {
    if (!name || busy) return;
    setBusy(true);
    const row = { name, color: d.color, grade: d.grade, only_subs: d.only_subs };
    const { data, error } = await (d.id ? supabase.from("file_folders").update(row).eq("id", d.id) : supabase.from("file_folders").insert(row)).select("id").maybeSingle();
    setBusy(false);
    if (error || !data) return void toast.error("الفولدر ماتحفظش. جرّب تاني");
    onDone(data.id);
  };
  const chip = (on: boolean, t: ReactNode, go: () => void, key?: string) => <button key={key} type="button" aria-pressed={on} onClick={go} className={`h-12 rounded-full px-5 text-[16.500px] font-extrabold ${on ? "if-on" : "if-in"}`}>{t}</button>;
  return (
    <motion.form initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }} onSubmit={(e) => { e.preventDefault(); save(); }} className="if-card mb-7 grid grid-cols-[minmax(0,1fr)] items-center gap-7 rounded-[32px] p-5 md:p-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4"><h2 className="text-[24px] font-black leading-[1.5]">{d.id ? "تعديل الفولدر" : "فولدر جديد"}</h2><button type="button" onClick={onClose} aria-label="اقفل" className="if-in flex h-11 w-11 items-center justify-center rounded-full"><PiXBold size={17} /></button></div>
        <div><input autoFocus value={d.name} maxLength={60} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="اسم الفولدر" aria-label="اسم الفولدر" className="is-raw if-in h-[60px] w-full rounded-[20px] px-5 text-[19px] font-black outline-none" />{!d.id && <div className="mt-2.5 flex flex-wrap gap-2">{NAMES.map((n) => chip(name === n, n, () => setD({ ...d, name: n }), n))}</div>}</div>
        <fieldset><legend className="is-m mb-2 text-[15.500px] font-bold">مين يشوفه</legend><div className="flex flex-wrap gap-2">{[null, ...GRADES].map((g) => chip(d.grade === g, shortG(g), () => setD({ ...d, grade: g }), g || "all"))}</div></fieldset>
        <div className="flex flex-wrap items-end gap-x-9 gap-y-5">
          <fieldset><legend className="is-m mb-2 text-[15.500px] font-bold">بيتفتح لـ</legend><div className="flex gap-2">{chip(!d.only_subs, "كل الطلاب", () => setD({ ...d, only_subs: false }))}{chip(d.only_subs, "المشتركين بس", () => setD({ ...d, only_subs: true }))}</div></fieldset>
          <fieldset><legend className="is-m mb-2 text-[15.500px] font-bold">اللون</legend><div className="flex gap-2.5">{TONES.map((t) => <button key={t} type="button" aria-label={HUE[t][0]} aria-pressed={d.color === t} onClick={() => setD({ ...d, color: t })} className={`if-hue flex h-12 w-12 items-center justify-center rounded-full ${d.color === t ? "if-hue--on" : ""}`} style={{ background: HUE[t][1], color: t === "yellow" || t === "white" ? "#17112B" : "#FFFFFF" }}>{d.color === t && <PiCheckBold size={20} />}</button>)}</div></fieldset>
        </div>
        <button type="submit" disabled={!name || busy} className={`h-[58px] rounded-full text-[18.500px] font-black md:max-w-[280px] ${name ? "bg-[#6323E6] text-white" : "if-in is-m"}`}>{busy ? "ثانية واحدة" : d.id ? "احفظ التعديل" : "اعمل الفولدر"}</button>
      </div>
      <div className="mx-auto w-full max-w-[290px] max-lg:hidden" aria-hidden><Folder name={name || "اسم الفولدر"} tone={d.color} files={files || 3} lock={d.only_subs} open /></div>
    </motion.form>
  );
}

function Line({ d, onGone, onName }: { d: Doc; onGone: () => void; onName: (n: string) => void }) {
  const [edit, setEdit] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const rename = async () => {
    const n = (edit || "").trim(); if (!n || n === d.name) return setEdit(null);
    const { data, error } = await supabase.from("folder_files").update({ name: n }).eq("id", d.id).select("id");
    if (error || !data?.length) return void toast.error("الاسم ماتحفظش");
    onName(n); setEdit(null);
  };
  const drop = async () => { if (!(await ask({ t: `تمسح «${d.name}»؟`, s: "هيختفي من عند الطلاب ومش هيرجع تاني.", yes: "امسحه", bad: true }))) return; setBusy(true); try { await removeDoc(d.id); onGone(); toast.success("الملف اتمسح"); } catch (e) { err(e); setBusy(false); } };
  const b = "if-in flex h-11 w-11 shrink-0 items-center justify-center rounded-full";
  return (
    <li className={`dl flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5 ${busy ? "opacity-40" : ""}`}><Sheet mime={d.mime} />
      {edit !== null ? <form onSubmit={(e) => { e.preventDefault(); rename(); }} className="flex min-w-[200px] flex-1 gap-2"><input autoFocus value={edit} maxLength={160} onChange={(e) => setEdit(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setEdit(null)} aria-label="اسم الملف" className="is-raw if-in h-12 min-w-0 flex-1 rounded-[16px] px-4 text-[17px] font-bold outline-none" /><button type="submit" aria-label="احفظ الاسم" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#6323E6] text-white"><PiCheckBold size={19} /></button></form>
        : <span className="min-w-[150px] flex-1"><b className="line-clamp-2 text-[17.500px] font-black leading-[1.6]">{d.name}</b><span className="is-m block text-[15px] font-bold leading-[1.6]">{kind(d.mime)} {size(d.size)}، {ago(d.created_at)}</span></span>}
      <span className="flex gap-2"><button type="button" onClick={() => openDoc(d.id).catch(err)} aria-label="افتحه" title="افتحه" className={b}><PiEyeFill size={20} /></button><button type="button" onClick={() => setEdit(edit === null ? d.name : null)} aria-label="غيّر الاسم" title="غيّر الاسم" className={b}><PiPencilSimpleFill size={19} /></button><button type="button" disabled={busy} onClick={drop} aria-label="امسحه" title="امسحه" className={`${b} if-del`}><PiTrashFill size={19} /></button></span>
    </li>
  );
}

export default function InstructorFiles() {
  const [boxes, setBoxes] = useState<Box[] | null>(null), [off, setOff] = useState(false), [q, setQ] = useSearchParams();
  const [edit, setEdit] = useState<Draft | null>(null), [ups, setUps] = useState<Up[]>([]), [over, setOver] = useState(false), pick = useRef<HTMLInputElement>(null);
  const load = useCallback(() => loadBoxes().then((b) => { setBoxes(b); setOff(false); }, () => setOff(true)), []);
  useEffect(() => { load(); }, [load]);
  const box = boxes?.find((b) => b.id === q.get("folder")), live = ups.some((u) => u.state !== "bad");
  useEffect(() => { if (!live) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [live]);

  const patch = (key: string, p: Partial<Up>) => setUps((x) => x.map((u) => (u.key === key ? { ...u, ...p } : u)));
  const send = async (u: Up) => {
    let path = u.path;
    try {
      if (!path) { patch(u.key, { state: "up", pct: 0 }); path = (await uploadToR2(u.file, `library/${u.box}`, (a, b) => patch(u.key, { pct: Math.round((a / b) * 100) }))).key; }
      patch(u.key, { state: "save", path });
      const { error } = await supabase.from("folder_files").insert({ folder_id: u.box, name: u.name, path, size: u.size, mime: u.type });
      if (error) throw error;
      setUps((x) => x.filter((y) => y.key !== u.key)); await load();
    } catch { patch(u.key, { state: "bad", path }); }
  };
  const add = async (list: FileList | null) => {
    if (!list?.length || !box) return;
    const ok: Up[] = [];
    [...list].forEach((f, i) => {
      const ext = f.name.split(".").pop()?.toLowerCase() || "", type = TYPES[ext];
      if (!type) return void toast.error(`«${f.name}» مش PDF ولا صورة`);
      if (f.size > MAX) return void toast.error(`«${f.name}» أكبر من 300 ميجا`);
      ok.push({ key: `${Date.now()}-${i}`, box: box.id, name: f.name.slice(0, -(ext.length + 1)).replace(/_+/g, " ").trim().slice(0, 160) || "ملف", size: f.size, pct: 0, state: "up", type, file: new File([f], f.name, { type }) });
    });
    if (pick.current) pick.current.value = "";
    setUps((x) => [...x, ...ok]);
    for (const u of ok) await send(u); // واحد ورا واحد عشان النت الضعيف
  };
  const dropBox = async (b: Box) => { if (!(await ask({ t: `تمسح فولدر «${b.name}»؟`, s: b.files.length ? `ومعاه ${count(b.files.length)} جواه، ومش هيرجعوا تاني.` : undefined, yes: "امسحه", bad: true }))) return; try { await removeBox(b.id); setQ({}); await load(); toast.success("الفولدر اتمسح"); } catch (e) { err(e); } };
  const fresh: Draft = { name: "", color: TONES[(boxes?.length || 0) % 4], grade: null, only_subs: false };
  const mine = ups.filter((u) => u.box === box?.id), here = (id: string, f: (b: Box) => Box) => setBoxes((x) => (x || []).map((b) => (b.id === id ? f(b) : b)));

  return (
    <DashboardLayout type="instructor" sidebarOpen={false} setSidebarOpen={() => {}}>
      <div className="if">
        {off ? <><h1 className="mb-5 ip-h text-[clamp(27px,2.700vw,38px)] font-black leading-[1.5]">الملفات</h1><div className="if-card rounded-[30px] px-6 py-16 text-center text-[20px] font-black leading-[1.8]">الملفات لسه مش متفعّلة في قاعدة البيانات<button type="button" onClick={load} className="if-on mx-auto mt-4 block h-12 rounded-full px-7 text-[16px]">جرّب تاني</button></div></> : <>
          <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="flex min-w-0 items-center gap-4">{box && <button type="button" onClick={() => { setQ({}); setEdit(null); }} aria-label="كل الفولدرات" className="if-card flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full"><PiArrowRightBold size={21} /></button>}<div className="min-w-0"><h1 className="ip-h text-[clamp(27px,2.700vw,38px)] font-black leading-[1.5]">{box ? box.name : "الملفات"}</h1>{box && <p className="is-m text-[16.500px] font-bold leading-[1.6]">{shortG(box.grade)}، {box.only_subs ? "للمشتركين بس" : "كل الطلاب"}</p>}</div></div>
            {box ? <div className="flex gap-2"><button type="button" onClick={() => setEdit(edit ? null : box)} className="if-card flex h-[52px] items-center gap-2 rounded-full px-5 text-[16.500px] font-black"><PiPencilSimpleFill size={19} /> عدّل</button><button type="button" onClick={() => dropBox(box)} className="if-del if-card flex h-[52px] items-center gap-2 rounded-full px-5 text-[16.500px] font-black"><PiTrashFill size={19} /> امسح</button></div>
              : boxes && !edit && <button type="button" onClick={() => setEdit(fresh)} className="flex h-[56px] items-center gap-2.5 rounded-full bg-[#6323E6] px-7 text-[17.500px] font-black text-white"><PiPlusBold size={19} /> فولدر جديد</button>}
          </header>
          <AnimatePresence initial={false}>{edit && <Editor key={edit.id || "new"} first={edit} files={box?.files.length || 0} onClose={() => setEdit(null)} onDone={async (id) => { await load(); if (!edit.id) setQ({ folder: id }); setEdit(null); }} />}</AnimatePresence>
          {!boxes ? <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">{[0, 1, 2].map((i) => <i key={i} className="if-card block aspect-[320/262] animate-pulse rounded-[30px]" />)}</div>
            : box ? <>
              <input ref={pick} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => add(e.target.files)} />
              <button type="button" onClick={() => pick.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }} className={`if-drop flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-3 rounded-[32px] px-6 py-9 text-center md:py-11 ${over ? "if-drop--on" : ""}`}><span className="flex h-[66px] w-[66px] items-center justify-center rounded-[23px] bg-[#EACD2C] text-[#17112B]"><PiUploadSimpleBold size={31} /></span><span className="md:text-right"><b className="block text-[21px] font-black leading-[1.6]">ارمي الملفات هنا، أو دوس واختارها</b><span className="is-m block text-[16px] font-bold leading-[1.6]">PDF أو صور، وكذا ملف مرة واحدة</span></span></button>
              {mine.length > 0 && <ul className="if-card mt-4 rounded-[32px] px-4 py-1.5 md:px-6" aria-live="polite">{mine.map((u) => <li key={u.key} className="dl flex items-center gap-4 py-3.5"><Sheet mime={u.type} /><span className="min-w-0 flex-1"><b className="line-clamp-1 text-[17px] font-black leading-[1.6]">{u.name}</b>{u.state === "bad" ? <span className="if-bad block text-[15.500px] font-black">ماترفعش</span> : <span className="if-in mt-1.5 block h-2.5 overflow-hidden rounded-full"><i className="block h-full rounded-full bg-[#6323E6] transition-[width] duration-300" style={{ width: `${u.pct}%` }} /></span>}</span>{u.state === "bad" ? <span className="flex gap-2"><button type="button" onClick={() => send(u)} className="if-on flex h-11 items-center gap-2 rounded-full px-4 text-[15.500px] font-black"><PiArrowClockwiseBold size={17} /> تاني</button><button type="button" onClick={() => setUps(ups.filter((x) => x.key !== u.key))} aria-label="شيله" className="if-in flex h-11 w-11 items-center justify-center rounded-full"><PiXBold size={16} /></button></span> : <bdi dir="ltr" className="w-[52px] shrink-0 text-[17px] font-black tabular-nums">{u.pct}%</bdi>}</li>)}</ul>}
              {box.files.length > 0 ? <ul className="if-card mt-4 rounded-[32px] px-4 py-1.5 md:px-6">{box.files.map((d) => <Line key={d.id} d={d} onGone={() => here(box.id, (b) => ({ ...b, files: b.files.filter((x) => x.id !== d.id) }))} onName={(n) => here(box.id, (b) => ({ ...b, files: b.files.map((x) => (x.id === d.id ? { ...x, name: n } : x)) }))} />)}</ul> : !mine.length && <p className="is-m py-10 text-center text-[17.500px] font-bold">الفولدر فاضي، ارفع أول ملف</p>}
            </>
            : !boxes.length ? !edit && <div className="if-card flex flex-col items-center rounded-[36px] px-6 pb-12 pt-9 text-center"><span className="block w-[230px]"><Folder name="" tone="purple" files={3} open /></span><p className="mt-6 text-[22px] font-black leading-[1.7]">اعمل أول فولدر</p><p className="is-m text-[17px] font-bold leading-[1.75]">فولدر للكتب وفولدر للمذكرات، والطلاب هيلاقوهم في صفحة «الملفات»</p></div>
            : <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-7 xl:grid-cols-4">{boxes.map((b) => <li key={b.id}><button type="button" onClick={() => { setQ({ folder: b.id }); setEdit(null); }} aria-label={`${b.name}، ${count(b.files.length)}`} className="block w-full rounded-[28px]"><Folder name={b.name} tone={b.color} files={b.files.length} /></button><p className="is-m mt-2.5 flex items-center justify-center gap-1.5 text-center text-[15.500px] font-bold leading-[1.6]">{b.only_subs && <PiLockSimpleFill size={16} className="shrink-0" aria-label="للمشتركين بس" />}{shortG(b.grade)}</p></li>)}</ul>}
        </>}
      </div>
      <FolderStyle /><DocStyle />
      <style>{`
        .if-card { background: var(--card); } .if-in { background: var(--in); } .if-on { background: #17112B; color: #FFFFFF; } html.dark .if-on { background: #EACD2C; color: #17112B; } .if input:focus-visible { outline: none !important; box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .if input:focus-visible { box-shadow: inset 0 0 0 2.5px #EACD2C; } .if input::placeholder { color: var(--m); }
        .if-del, .if-bad { color: #B3261E; } html.dark :is(.if-del, .if-bad) { color: #FF9C8C; } .if-hue { box-shadow: inset 0 0 0 1.5px rgba(127,127,140,.45); transition: transform .2s; } .if-hue--on { box-shadow: 0 0 0 3px var(--card), 0 0 0 6px #6323E6; } html.dark .if-hue--on { box-shadow: 0 0 0 3px var(--card), 0 0 0 6px #EACD2C; }
        .if-drop { background: var(--card); border: 2.5px dashed #B9B9C3; transition: border-color .2s, background-color .2s; } html.dark .if-drop { border-color: #4A4A54; } .if-drop:hover, .if-drop--on { border-color: #6323E6; background: var(--hov); } html.dark :is(.if-drop:hover, .if-drop--on) { border-color: #EACD2C; }
      `}</style>
    </DashboardLayout>
  );
}
