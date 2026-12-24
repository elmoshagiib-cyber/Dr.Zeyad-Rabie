/** مهام الطالب (جدول student_tasks) */
import { useEffect, useState, type FormEvent } from "react";
import { PiCheckBold, PiFlagFill, PiPlusBold, PiTrashBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { supabase } from "@/lib/supabase";
import { useCached, writeCache } from "@/lib/cached";
import { dueLabel } from "@/lib/studentWork";

type Task = { id: number; content: string; is_done: boolean; priority: string | null; due_date: string | null; position: number | null };
const PR = [["normal", "عادي"], ["important", "مهم"], ["urgent", "عاجل"]] as const;
const RANK: Record<string, number> = { urgent: 0, important: 1, normal: 2 };

export default function Tasks({ sid }: { sid: number | string }) {
  const key = `tasks:${sid}`;
  const loaded = useCached<Task[]>(key, async () => { const { data, error } = await supabase.from("student_tasks").select("id, content, is_done, priority, due_date, position").eq("student_id", sid).order("created_at", { ascending: true }); return error ? undefined : (data as Task[]) || []; });
  const [list, setList] = useState<Task[]>(loaded || []);
  const [text, setText] = useState(""), [pr, setPr] = useState("normal"), [due, setDue] = useState("");
  useEffect(() => { if (loaded) setList(loaded); }, [loaded]);
  const put = (l: Task[]) => { setList(l); writeCache(key, l); };
  const add = async (e: FormEvent) => {
    e.preventDefault(); if (!text.trim()) return;
    const { data, error } = await supabase.from("student_tasks").insert({ student_id: sid, content: text.trim(), priority: pr, due_date: due || null, position: list.length }).select().single();
    if (error) return void toast.error("المهمة ماتضافتش، جرّب تاني");
    put([...list, data as Task]); setText(""); setPr("normal"); setDue("");
  };
  const toggle = async (t: Task) => { const old = list; put(list.map((x) => (x.id === t.id ? { ...x, is_done: !x.is_done } : x))); const { error } = await supabase.from("student_tasks").update({ is_done: !t.is_done }).eq("id", t.id); if (error) { put(old); toast.error("حصلت مشكلة، جرّب تاني"); } };
  const del = async (t: Task) => { const old = list; put(list.filter((x) => x.id !== t.id)); const { error } = await supabase.from("student_tasks").delete().eq("id", t.id); if (error) { put(old); toast.error("حصلت مشكلة، جرّب تاني"); } };
  const shown = [...list].sort((a, b) => Number(a.is_done) - Number(b.is_done) || (RANK[a.priority || "normal"] ?? 2) - (RANK[b.priority || "normal"] ?? 2) || (a.due_date || "9").localeCompare(b.due_date || "9"));
  const left = list.filter((t) => !t.is_done).length;
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-5 pb-8 pt-5"><div className="mx-auto max-w-[760px]">
      <form onSubmit={add} className="nb-card rounded-[22px] p-3">
        <div className="flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="وراك إيه؟" aria-label="مهمة جديدة" className="h-12 min-w-0 flex-1 bg-transparent px-2 text-[17px] font-extrabold outline-none" /><button aria-label="ضيف المهمة" disabled={!text.trim()} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#EACD2C] text-[#17112B] disabled:opacity-40"><PiPlusBold size={20} /></button></div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">{PR.map(([k, t]) => <button key={k} type="button" aria-pressed={pr === k} onClick={() => setPr(k)} className={`h-9 rounded-full px-3.5 text-[14px] font-black ${pr === k ? "nb-on" : "nb-key"}`}>{t}</button>)}<input type="date" aria-label="ميعادها" value={due} onChange={(e) => setDue(e.target.value)} className="nb-key mr-auto h-9 rounded-full px-3 text-[14px] font-extrabold outline-none" /></div>
      </form>
      <p className="nb-m mb-1 mt-5 text-[14.5px] font-bold">{!list.length ? "مفيش مهام لسه. اكتب أول حاجة وراك" : left ? `فاضل ${left} من ${list.length}` : "خلّصت كل مهامك"}</p>
      <ul>
        {shown.map((t) => { const d = dueLabel(t.due_date ? `${t.due_date}T23:59:00` : null); return (
          <li key={t.id} className="nb-row flex items-center gap-3 py-3">
            <button type="button" role="checkbox" aria-checked={t.is_done} aria-label={t.content} onClick={() => toggle(t)} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${t.is_done ? "bg-[#6323E6] text-white" : "nb-check"}`}>{t.is_done && <PiCheckBold size={16} />}</button>
            <span className="min-w-0 flex-1"><b className={`block text-[16px] font-extrabold leading-[1.65] ${t.is_done ? "nb-m line-through" : ""}`}>{t.content}</b>{!t.is_done && d && <span className={`block text-[13.5px] font-bold ${d.tone === "late" ? "text-[#DC2626] dark:text-[#F87171]" : "nb-m"}`}>{d.text}</span>}</span>
            {!t.is_done && t.priority && t.priority !== "normal" && <PiFlagFill size={19} aria-label={t.priority === "urgent" ? "عاجل" : "مهم"} className={t.priority === "urgent" ? "text-[#DC2626]" : "text-[#CFB114]"} />}
            <button type="button" aria-label="امسح المهمة" onClick={() => del(t)} className="nb-m flex h-9 w-9 items-center justify-center"><PiTrashBold size={18} /></button>
          </li>); })}
      </ul>
    </div></div>
  );
}
