-- سؤال في دقيقة: المستر يحط سؤال ليوم معين (لصف أو للكل)، والإجابة الصح مابتوصلش للطالب غير بعد ما يجاوب
create table if not exists public.daily_questions (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  grade text,
  title text not null check (char_length(btrim(title)) between 3 and 300),
  choices text[] not null check (cardinality(choices) between 2 and 4),
  correct smallint not null check (correct between 1 and 4),
  note text check (char_length(note) <= 400),
  created_at timestamptz not null default now(),
  check (correct <= cardinality(choices))
);
create unique index if not exists daily_questions_day on public.daily_questions (day, coalesce(grade, ''));

create table if not exists public.daily_answers (
  question_id uuid not null references public.daily_questions(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  pick smallint not null, -- صفر = الوقت خلص
  ok boolean not null,
  at timestamptz not null default now(),
  primary key (question_id, student_id)
);
create index if not exists daily_answers_student on public.daily_answers (student_id);

alter table public.daily_questions enable row level security;
alter table public.daily_answers enable row level security;
revoke all on public.daily_questions, public.daily_answers from anon, authenticated;
grant select, insert, update, delete on public.daily_questions to authenticated;
grant select on public.daily_answers to authenticated;
drop policy if exists daily_questions_teacher on public.daily_questions;
create policy daily_questions_teacher on public.daily_questions for all to authenticated using ((select public.is_instructor())) with check ((select public.is_instructor()));
drop policy if exists daily_answers_teacher on public.daily_answers;
create policy daily_answers_teacher on public.daily_answers for select to authenticated using ((select public.is_instructor()));

/* سؤال النهارده بتوقيت القاهرة: سؤال الصف الأول، ولو مفيش يبقى سؤال الكل. فاضي = المنصة تعرض سؤالها الجاهز */
create or replace function public.daily_question() returns jsonb
language sql stable security definer set search_path = public as $$
  with m as (select id, grade from duel_me()),
       q as (select d.* from daily_questions d, m where m.id is not null and d.day = (now() at time zone 'Africa/Cairo')::date and (d.grade is null or d.grade = m.grade) order by d.grade nulls last limit 1)
  select jsonb_build_object('id', q.id, 'title', q.title, 'choices', to_jsonb(q.choices))
      || case when a.pick is null then '{}'::jsonb else jsonb_build_object('pick', a.pick, 'correct', q.correct, 'note', q.note) end
  from q left join m on true left join daily_answers a on a.question_id = q.id and a.student_id = m.id $$;

/* أول إجابة بس هي اللي بتتحسب */
create or replace function public.daily_answer(p_id uuid, p_pick int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m students; q daily_questions; v smallint;
begin
  m := duel_me();
  if m.id is null then raise exception 'not_allowed'; end if;
  select * into q from daily_questions where id = p_id and day = (now() at time zone 'Africa/Cairo')::date and (grade is null or grade = m.grade);
  if q.id is null or p_pick is null or p_pick < 0 or p_pick > cardinality(q.choices) then raise exception 'missing'; end if;
  insert into daily_answers (question_id, student_id, pick, ok) values (q.id, m.id, p_pick, p_pick = q.correct) on conflict do nothing;
  select pick into v from daily_answers where question_id = q.id and student_id = m.id;
  return jsonb_build_object('pick', v, 'correct', q.correct, 'note', q.note);
end $$;

/* للمستر: كام طالب جاوب على كل سؤال، وكام واحد صح، وكل اختيار اختاره كام */
create or replace function public.daily_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_instructor() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_object_agg(s.question_id, jsonb_build_object('n', s.n, 'ok', s.k, 'picks', s.p)) from (
    select question_id, count(*) n, count(*) filter (where ok) k, jsonb_build_array(count(*) filter (where pick = 1), count(*) filter (where pick = 2), count(*) filter (where pick = 3), count(*) filter (where pick = 4)) p
    from daily_answers group by question_id) s), '{}'::jsonb);
end $$;

revoke all on function public.daily_question(), public.daily_answer(uuid, int), public.daily_stats() from public, anon;
grant execute on function public.daily_question(), public.daily_answer(uuid, int), public.daily_stats() to authenticated;
