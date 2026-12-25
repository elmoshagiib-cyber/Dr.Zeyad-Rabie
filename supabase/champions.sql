-- ═══════════════ البطولة والأبطال ═══════════════
-- البطولة: 5 أسئلة بين طالبين من نفس الصف. كل حاجة بتتحسب هنا (الوقت والإجابة والنقط)، فمحدش يقدر يغش من المتصفح.
-- الطالب مبيقراش أي جدول من دول. بيتعامل مع الدوال بس، والإجابة الصح مبتوصلوش غير بعد ما السؤال يقفل.

create table if not exists public.duel_questions (
  id uuid primary key default gen_random_uuid(),
  grade text not null,
  title text not null check (char_length(btrim(title)) between 3 and 300),
  choices text[] not null check (array_length(choices, 1) between 2 and 4),
  correct smallint not null default 1,
  note text check (char_length(note) <= 300),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (correct between 1 and array_length(choices, 1))
);
create index if not exists duel_questions_grade on public.duel_questions (grade) where is_active;

create table if not exists public.duel_settings (
  one boolean primary key default true check (one),
  is_open boolean not null default true
);
insert into public.duel_settings default values on conflict do nothing;

create table if not exists public.duels (
  id uuid primary key default gen_random_uuid(),
  grade text not null,
  kind text not null default 'live' check (kind in ('live','ghost','solo')),
  status text not null default 'waiting' check (status in ('waiting','live','done','gone')),
  qs uuid[] not null default '{}',
  p1 bigint not null references public.students(id) on delete cascade,
  p2 bigint references public.students(id) on delete cascade,
  ghost_duel uuid references public.duels(id) on delete set null,
  ghost_of bigint references public.students(id) on delete set null,
  round smallint not null default 0,
  round_at timestamptz,
  seen1 timestamptz not null default now(),
  seen2 timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists duels_p1 on public.duels (p1, created_at desc);
create index if not exists duels_p2 on public.duels (p2, created_at desc);
create index if not exists duels_wait on public.duels (grade) where status = 'waiting';

create table if not exists public.duel_answers (
  duel_id uuid not null references public.duels(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  n smallint not null,
  question_id uuid references public.duel_questions(id) on delete set null,
  pick smallint not null,
  ok boolean not null,
  ms int not null,
  pts smallint not null,
  at timestamptz not null default now(),
  primary key (duel_id, student_id, n)
);
create index if not exists duel_answers_student on public.duel_answers (student_id, question_id);

create table if not exists public.duel_results (
  duel_id uuid not null references public.duels(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  opp_id bigint references public.students(id) on delete set null,
  kind text not null,
  score smallint not null,
  opp_score smallint not null,
  correct smallint not null,
  outcome text not null check (outcome in ('win','loss','draw','solo')),
  pts smallint not null,
  created_at timestamptz not null default now(),
  primary key (duel_id, student_id)
);
create index if not exists duel_results_student on public.duel_results (student_id, created_at desc);

-- نقط المستر بيديها بإيده، وطلاب مخفيين من اللوحة
create table if not exists public.champ_bonus (
  id bigint generated always as identity primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  points int not null check (points between 1 and 500),
  reason text check (char_length(reason) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists champ_bonus_student on public.champ_bonus (student_id);
create table if not exists public.champ_hidden (
  student_id bigint primary key references public.students(id) on delete cascade,
  created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['duel_questions','duel_settings','duels','duel_answers','duel_results','champ_bonus','champ_hidden'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_teacher', t);
  end loop;
  foreach t in array array['duels','duel_answers','duel_results'] loop
    execute format('create policy %I on public.%I for select to authenticated using ((select public.is_instructor()))', t || '_teacher', t);
  end loop;
  foreach t in array array['duel_questions','duel_settings','champ_bonus','champ_hidden'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for all to authenticated using ((select public.is_instructor())) with check ((select public.is_instructor()))', t || '_teacher', t);
  end loop;
end $$;

-- ───── أدوات داخلية ─────
create or replace function public.duel_me() returns public.students
language sql stable security definer set search_path = public as $$
  select * from students where auth_id = auth.uid() and coalesce(is_blocked, false) = false limit 1 $$;

/* ترتيب الاختيارات: متلخبط لكل نزال، وواحد للاتنين */
create or replace function public.duel_order(p_duel uuid, p_q uuid, p_n int) returns int[]
language sql immutable set search_path = public as $$
  select array_agg(i order by md5(p_duel::text || p_q::text || i)) from generate_series(1, p_n) i $$;

create or replace function public.duel_name(p text) returns text
language sql immutable set search_path = public as $$
  select array_to_string((regexp_split_to_array(btrim(coalesce(p, 'طالب')), '\s+'))[1:2], ' ') $$;

create or replace function public.duel_pick(p_grade text, a bigint, b bigint) returns uuid[]
language sql volatile security definer set search_path = public as $$
  select array_agg(id) from (
    select q.id from duel_questions q
    left join lateral (select max(at) m from duel_answers x where x.question_id = q.id and x.student_id in (a, b)) s on true
    where q.grade = p_grade and q.is_active
    order by s.m nulls first, random() limit 5) z $$;

create or replace function public.duel_finish(d public.duels) returns void
language plpgsql security definer set search_path = public as $$
declare s1 int; s2 int; c1 int; c2 int; who bigint; opp bigint; me int; ot int; ok int; o text; k int; p int;
begin
  select coalesce(sum(pts),0), count(*) filter (where duel_answers.ok) into s1, c1 from duel_answers where duel_id = d.id and student_id = d.p1;
  if d.kind = 'ghost' then select coalesce(sum(pts),0), count(*) filter (where duel_answers.ok) into s2, c2 from duel_answers where duel_id = d.ghost_duel and student_id = d.ghost_of;
  else select coalesce(sum(pts),0), count(*) filter (where duel_answers.ok) into s2, c2 from duel_answers where duel_id = d.id and student_id = d.p2; end if;
  update duels set status = 'done' where id = d.id;
  for k in 1..(case when d.kind = 'live' then 2 else 1 end) loop
    if k = 1 then who := d.p1; opp := coalesce(d.p2, d.ghost_of); me := s1; ot := s2; ok := c1; else who := d.p2; opp := d.p1; me := s2; ot := s1; ok := c2; end if;
    o := case when d.kind = 'solo' then 'solo' when me > ot then 'win' when me < ot then 'loss' else 'draw' end;
    p := me + case o when 'win' then 20 when 'draw' then 10 else 0 end;
    -- أول 10 نزالات في اليوم بس هي اللي بتتحسب نقط
    if (select count(*) from duel_results r where r.student_id = who and r.pts > 0 and r.created_at > date_trunc('day', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo') >= 10 then p := 0; end if;
    insert into duel_results (duel_id, student_id, opp_id, kind, score, opp_score, correct, outcome, pts)
    values (d.id, who, opp, d.kind, me, ot, ok, o, p) on conflict do nothing;
  end loop;
end $$;

/* بيمشّي النزال على حسب الساعة: السؤال بيقفل لما الاتنين يجاوبوا أو بعد 15 ثانية، وبعد 3 ثواني ييجي اللي بعده */
create or replace function public.duel_tick(p_id uuid) returns public.duels
language plpgsql security definer set search_path = public as $$
declare d duels; a1 timestamptz; a2 timestamptz; shut timestamptz; i int; g int;
begin
  select * into d from duels where id = p_id for update;
  for i in 1..8 loop
    exit when d.status <> 'live' or d.round_at > now();
    a1 := null; a2 := null; g := null;
    select at into a1 from duel_answers where duel_id = d.id and student_id = d.p1 and n = d.round;
    if d.kind = 'live' then select at into a2 from duel_answers where duel_id = d.id and student_id = d.p2 and n = d.round;
    elsif d.kind = 'ghost' then select ms into g from duel_answers where duel_id = d.ghost_duel and student_id = d.ghost_of and n = d.round;
      a2 := case when g is null then null else d.round_at + g * interval '1 millisecond' end;
    else a2 := a1; end if;
    shut := case when a1 is not null and a2 is not null then greatest(a1, a2) else d.round_at + interval '15 seconds' end;
    shut := least(shut, d.round_at + interval '15 seconds');
    exit when now() < shut + interval '3 seconds';
    if d.round + 1 >= array_length(d.qs, 1) then perform duel_finish(d); d.status := 'done';
    else
      -- لو محدش كان فاتح الصفحة خالص، السؤال اللي بعده بيستنى رجوعهم شوية بدل ما الأسئلة كلها تضيع
      update duels set round = round + 1, round_at = greatest(shut + interval '3 seconds', now() - interval '1 second') where id = d.id returning * into d;
    end if;
  end loop;
  return d;
end $$;

-- ───── اللي الطالب بينده عليه ─────
create or replace function public.duel_state(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d duels; m students; o students; q duel_questions; ord int[]; one boolean; mine duel_answers; his duel_answers; hs uuid; hw bigint; hd boolean; shut boolean; res duel_results; t int;
begin
  m := duel_me(); if m.id is null then raise exception 'سجّل دخولك الأول'; end if;
  select * into d from duels where id = p_id and m.id in (p1, p2); if d.id is null then return null; end if;
  one := d.p1 = m.id;
  if one then update duels set seen1 = now() where id = d.id; else update duels set seen2 = now() where id = d.id; end if;
  if d.status = 'waiting' then return jsonb_build_object('id', d.id, 'status', 'waiting', 'wait', extract(epoch from now() - d.created_at)); end if;
  if d.status = 'gone' then return jsonb_build_object('id', d.id, 'status', 'gone'); end if;
  d := duel_tick(d.id);
  select * into o from students where id = case when d.kind = 'ghost' then d.ghost_of when one then d.p2 else d.p1 end;
  hs := case when d.kind = 'ghost' then d.ghost_duel else d.id end; hw := o.id;
  select * into q from duel_questions where id = d.qs[d.round + 1];
  select * into mine from duel_answers where duel_id = d.id and student_id = m.id and n = d.round;
  select * into his from duel_answers where duel_id = hs and student_id = hw and n = d.round;
  t := greatest(0, extract(epoch from now() - d.round_at) * 1000)::int;
  hd := case d.kind when 'solo' then true when 'ghost' then his.n is not null and his.ms <= t else his.n is not null end;
  shut := d.status = 'done' or t >= 15000 or (mine.n is not null and hd);
  if q.id is not null then ord := duel_order(d.id, q.id, array_length(q.choices, 1)); end if;
  select * into res from duel_results where duel_id = d.id and student_id = m.id;
  return jsonb_build_object(
    'id', d.id, 'status', d.status, 'kind', d.kind, 'round', d.round, 'total', array_length(d.qs, 1),
    'starts', greatest(0, extract(epoch from d.round_at - now()) * 1000)::int, 'left', greatest(0, 15000 - t), 'shut', shut,
    'q', case when q.id is null or d.round_at > now() + interval '200 milliseconds' then null else jsonb_build_object('title', q.title, 'choices', (select jsonb_agg(q.choices[x] order by i) from unnest(ord) with ordinality z(x, i))) end,
    'mine', mine.pick, 'oppDone', hd and d.kind <> 'solo',
    'right', case when shut and q.id is not null then array_position(ord, q.correct::int) end, 'note', case when shut then q.note end,
    'oppPick', case when shut and hd and d.kind = 'live' then his.pick end, 'oppOk', case when shut and d.kind <> 'solo' then coalesce(his.ok, false) end,
    'me', jsonb_build_object('name', duel_name(m.full_name), 'pic', m.avatar_url, 'marks', (select jsonb_agg(case when i > d.round or (i = d.round and not shut) then null else coalesce((select pts from duel_answers where duel_id = d.id and student_id = m.id and n = i), 0) end order by i) from generate_series(0, array_length(d.qs, 1) - 1) i)),
    'opp', case when d.kind = 'solo' then null else jsonb_build_object('name', duel_name(o.full_name), 'pic', o.avatar_url, 'marks', (select jsonb_agg(case when i > d.round or (i = d.round and not shut) then null else coalesce((select pts from duel_answers where duel_id = hs and student_id = hw and n = i), 0) end order by i) from generate_series(0, array_length(d.qs, 1) - 1) i)) end,
    'result', case when d.status = 'done' then jsonb_build_object('outcome', res.outcome, 'pts', res.pts, 'score', res.score, 'opp', res.opp_score, 'correct', res.correct) end);
end $$;

create or replace function public.duel_join() returns jsonb
language plpgsql security definer set search_path = public as $$
declare m students; d duels; w duels; qs uuid[];
begin
  m := duel_me(); if m.id is null then raise exception 'سجّل دخولك الأول'; end if;
  if not (select is_open from duel_settings) then return jsonb_build_object('error', 'closed'); end if;
  if (select count(*) from duel_questions where grade = m.grade and is_active) < 5 then return jsonb_build_object('error', 'empty'); end if;
  perform pg_advisory_xact_lock(hashtext('duel' || m.grade));
  -- نزال مفتوح ليه من شوية: يكمله
  select * into d from duels where m.id in (p1, p2) and status = 'live' and created_at > now() - interval '4 minutes' order by created_at desc limit 1;
  if d.id is not null then d := duel_tick(d.id); if d.status = 'live' then return duel_state(d.id); end if; end if;
  update duels set status = 'gone' where status = 'waiting' and (p1 = m.id or seen1 < now() - interval '7 seconds') and grade = m.grade;
  select * into w from duels where status = 'waiting' and grade = m.grade and p1 <> m.id order by created_at limit 1;
  if w.id is not null then
    update duels set p2 = m.id, seen2 = now(), status = 'live', qs = duel_pick(m.grade, w.p1, m.id), round_at = now() + interval '4500 milliseconds' where id = w.id;
    return duel_state(w.id);
  end if;
  insert into duels (grade, p1) values (m.grade, m.id) returning * into d;
  return duel_state(d.id);
end $$;

/* مفيش حد أونلاين: قدام آخر لعب لزميل حقيقي، ولو مفيش يبقى تحدي مع الوقت */
create or replace function public.duel_solo(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m students; d duels; r duel_results; g duels;
begin
  m := duel_me();
  perform pg_advisory_xact_lock(hashtext('duel' || m.grade));
  select * into d from duels where id = p_id and p1 = m.id and status = 'waiting' for update;
  if d.id is null then return duel_state(p_id); end if;
  select x.* into r from duel_results x join duels y on y.id = x.duel_id join students s on s.id = x.student_id
   where y.grade = m.grade and x.student_id <> m.id and x.correct > 0 and coalesce(s.is_blocked, false) = false
     and not exists (select 1 from champ_hidden h where h.student_id = x.student_id)
     and not exists (select 1 from duel_answers a where a.student_id = m.id and a.question_id = any (y.qs) and a.at > now() - interval '3 days')
     and not exists (select 1 from unnest(y.qs) z where not exists (select 1 from duel_questions q where q.id = z and q.is_active))
   order by random() limit 1;
  if r.duel_id is not null then
    select * into g from duels where id = r.duel_id;
    update duels set kind = 'ghost', status = 'live', qs = g.qs, ghost_duel = g.id, ghost_of = r.student_id, round_at = now() + interval '4500 milliseconds' where id = d.id;
  else update duels set kind = 'solo', status = 'live', qs = duel_pick(m.grade, m.id, m.id), round_at = now() + interval '4500 milliseconds' where id = d.id; end if;
  return duel_state(d.id);
end $$;

create or replace function public.duel_answer(p_id uuid, p_round int, p_pick int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m students; d duels; q duel_questions; t int; ord int[]; good boolean;
begin
  m := duel_me();
  if not exists (select 1 from duels where id = p_id and m.id in (p1, p2)) then return null; end if;
  d := duel_tick(p_id);
  if d.status = 'live' and d.round = p_round and d.round_at <= now() then
    t := (extract(epoch from now() - d.round_at) * 1000)::int;
    select * into q from duel_questions where id = d.qs[d.round + 1];
    if t < 15000 and p_pick between 1 and array_length(q.choices, 1) then
      ord := duel_order(d.id, q.id, array_length(q.choices, 1)); good := ord[p_pick] = q.correct;
      insert into duel_answers (duel_id, student_id, n, question_id, pick, ok, ms, pts)
      values (d.id, m.id, d.round, q.id, p_pick, good, t, case when good then 10 + ceil(5 * (1 - least(t, 10000) / 10000.0)) else 0 end)
      on conflict do nothing;
    end if;
  end if;
  return duel_state(p_id);
end $$;

create or replace function public.duel_leave(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update duels set status = 'gone' where id = p_id and status = 'waiting' and p1 = (duel_me()).id $$;

-- ───── النقط ─────
create or replace function public.champ_points(p_from timestamptz) returns table (student_id bigint, lessons int, exams int, homework int, duels int, attend int, bonus int, total int)
language sql stable security definer set search_path = public as $$
  with x as (
    select l.student_id sid, 1 k, 20 p from lesson_progress l where l.is_completed and coalesce(l.updated_at, l.created_at) >= p_from
    union all
    select e.student_id, 2, max(round(least(100, greatest(0, coalesce(e.percentage, 0))) / 2))::int from exam_results e where coalesce(e.submitted_at, e.created_at) >= p_from group by e.student_id, e.exam_id
    union all
    select h.student_id::bigint, 3, case when h.grade is not null and coalesce(w.total_score, 0) > 0 then least(30, round(30.0 * h.grade / w.total_score))::int
        when coalesce(h.total_auto_questions, 0) > 0 then round(30.0 * coalesce(h.correct_count, 0) / h.total_auto_questions)::int else 10 end
      from homework_submissions h join homeworks w on w.id = h.homework_id where h.submitted_at >= p_from
    union all
    select r.student_id, 4, r.pts::int from duel_results r where r.created_at >= p_from
    union all
    select a.student_id, 5, case a.status when 'late' then 5 else 10 end from attendance_records a where a.scanned_at >= p_from and a.status in ('present', 'late')
    union all
    select b.student_id, 6, b.points from champ_bonus b where b.created_at >= p_from)
  select sid, coalesce(sum(p) filter (where k = 1), 0)::int, coalesce(sum(p) filter (where k = 2), 0)::int, coalesce(sum(p) filter (where k = 3), 0)::int,
    coalesce(sum(p) filter (where k = 4), 0)::int, coalesce(sum(p) filter (where k = 5), 0)::int, coalesce(sum(p) filter (where k = 6), 0)::int, sum(p)::int
  from x where sid is not null group by sid $$;

create or replace function public.champ_month() returns timestamptz
language sql stable set search_path = public as $$ select date_trunc('month', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo' $$;

/* لوحة الأبطال: أول 50 في صف الطالب، ومكانه هو حتى لو بعدهم */
create or replace function public.champs(p_all boolean default false) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m students;
begin
  m := duel_me(); if m.id is null then return null; end if;
  return (with ever as (select * from champ_points('-infinity')), now_ as (select * from champ_points(case when p_all then '-infinity' else champ_month() end)),
    r as (select s.id, duel_name(s.full_name) nm, s.avatar_url pic, n.total pts, e.total life, row_number() over (order by n.total desc, e.total desc, s.id) rk
      from now_ n join ever e using (student_id) join students s on s.id = n.student_id
      where s.grade = m.grade and coalesce(s.is_blocked, false) = false and n.total > 0 and not exists (select 1 from champ_hidden h where h.student_id = s.id))
    select jsonb_build_object('rows', coalesce((select jsonb_agg(jsonb_build_object('rank', rk, 'name', nm, 'pic', pic, 'pts', pts, 'life', life, 'me', id = m.id) order by rk) from r where rk <= 50), '[]'::jsonb),
      'count', (select count(*) from r), 'me', (select jsonb_build_object('rank', rk, 'pts', pts, 'life', life) from r where id = m.id),
      'next', (select jsonb_build_object('name', b.nm, 'gap', b.pts - a.pts + 1) from r a join r b on b.rk = a.rk - 1 where a.id = m.id)));
end $$;

/* أرقامي كلها: منها المستوى والشارات */
create or replace function public.champ_me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m students; p record; mo record;
begin
  m := duel_me(); if m.id is null then return null; end if;
  select * into p from champ_points('-infinity') c where c.student_id = m.id;
  select * into mo from champ_points(champ_month()) c where c.student_id = m.id;
  return jsonb_build_object('life', coalesce(p.total, 0), 'month', coalesce(mo.total, 0),
    'parts', jsonb_build_object('lessons', coalesce(mo.lessons, 0), 'exams', coalesce(mo.exams, 0), 'homework', coalesce(mo.homework, 0), 'duels', coalesce(mo.duels, 0), 'attend', coalesce(mo.attend, 0), 'bonus', coalesce(mo.bonus, 0)),
    'lessons', (select count(*) from lesson_progress l where l.student_id = m.id and l.is_completed),
    'full', (select count(distinct e.exam_id) from exam_results e where e.student_id = m.id and e.percentage >= 100),
    'exams', (select count(distinct e.exam_id) from exam_results e where e.student_id = m.id),
    'homework', (select count(*) from homework_submissions h where h.student_id = m.id),
    'attend', (select count(*) from attendance_records a where a.student_id = m.id and a.status in ('present', 'late')),
    'played', (select count(*) from duel_results r where r.student_id = m.id),
    'wins', (select count(*) from duel_results r where r.student_id = m.id and r.outcome = 'win'),
    'perfect', (select count(*) from duel_results r where r.student_id = m.id and r.correct >= 5),
    'fast', (select count(*) from duel_answers a where a.student_id = m.id and a.ok and a.ms <= 3000),
    'streak', coalesce((select max(c) from (select count(*) c from (select outcome, row_number() over (order by created_at) - row_number() over (partition by outcome order by created_at) g from duel_results r where r.student_id = m.id and r.outcome <> 'solo') z where outcome = 'win' group by g) y), 0),
    'bonus', (select coalesce(jsonb_agg(jsonb_build_object('points', points, 'reason', reason) order by id desc), '[]'::jsonb) from (select * from champ_bonus b where b.student_id = m.id order by id desc limit 3) b));
end $$;

/* صفحة البطولة قبل ما يبدأ */
create or replace function public.duel_home() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m students;
begin
  m := duel_me(); if m.id is null then return null; end if;
  return jsonb_build_object('open', (select is_open from duel_settings), 'questions', (select count(*) from duel_questions where grade = m.grade and is_active),
    'today', (select count(*) from duel_results r where r.student_id = m.id and r.pts > 0 and r.created_at > date_trunc('day', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo'),
    'waiting', exists (select 1 from duels d where d.status = 'waiting' and d.grade = m.grade and d.p1 <> m.id and d.seen1 > now() - interval '7 seconds'),
    'played', (select count(*) from duel_results r where r.student_id = m.id), 'wins', (select count(*) from duel_results r where r.student_id = m.id and r.outcome = 'win'),
    'last', (select coalesce(jsonb_agg(jsonb_build_object('opp', duel_name(s.full_name), 'pic', s.avatar_url, 'kind', r.kind, 'score', r.score, 'os', r.opp_score, 'outcome', r.outcome, 'pts', r.pts, 'at', r.created_at) order by r.created_at desc), '[]'::jsonb)
      from (select * from duel_results where student_id = m.id order by created_at desc limit 6) r left join students s on s.id = r.opp_id),
    'top', (select coalesce(jsonb_agg(t order by (t->>'wins')::int desc, (t->>'pts')::int desc), '[]'::jsonb) from (
      select jsonb_build_object('name', duel_name(s.full_name), 'pic', s.avatar_url, 'wins', count(*) filter (where r.outcome = 'win'), 'pts', sum(r.pts), 'me', s.id = m.id) t
      from duel_results r join students s on s.id = r.student_id where s.grade = m.grade and r.created_at >= champ_month() and not exists (select 1 from champ_hidden h where h.student_id = s.id)
      group by s.id having count(*) filter (where r.outcome = 'win') > 0 order by count(*) filter (where r.outcome = 'win') desc, sum(r.pts) desc limit 5) z));
end $$;

-- ───── لوحة المستر ─────
create or replace function public.champs_admin(p_grade text, p_all boolean default false) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_instructor() then raise exception 'للمستر بس'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.full_name, 'pic', s.avatar_url, 'phone', s.phone, 'pts', n.total, 'life', e.total,
      'lessons', n.lessons, 'exams', n.exams, 'homework', n.homework, 'duels', n.duels, 'attend', n.attend, 'bonus', n.bonus, 'hidden', h.student_id is not null) order by n.total desc, e.total desc, s.id), '[]'::jsonb)
    from champ_points(case when p_all then '-infinity' else champ_month() end) n join champ_points('-infinity') e using (student_id) join students s on s.id = n.student_id left join champ_hidden h on h.student_id = s.id
    where s.grade = p_grade and n.total > 0);
end $$;

create or replace function public.duel_admin() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_instructor() then raise exception 'للمستر بس'; end if;
  return jsonb_build_object('open', (select is_open from duel_settings),
    'today', (select count(distinct duel_id) from duel_results where created_at > date_trunc('day', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo'),
    'month', (select count(distinct duel_id) from duel_results where created_at >= champ_month()),
    'players', (select count(distinct student_id) from duel_results where created_at >= champ_month()),
    'hard', (select coalesce(jsonb_object_agg(question_id, jsonb_build_object('n', n, 'ok', ok)), '{}'::jsonb) from (select question_id, count(*) n, count(*) filter (where duel_answers.ok) ok from duel_answers where question_id is not null group by 1) z),
    'last', (select coalesce(jsonb_agg(jsonb_build_object('a', duel_name(s.full_name), 'b', duel_name(o.full_name), 'grade', s.grade, 'kind', r.kind, 'sa', r.score, 'sb', r.opp_score, 'at', r.created_at) order by r.created_at desc), '[]'::jsonb)
      from (select r.* from duel_results r join duels d on d.id = r.duel_id and d.p1 = r.student_id order by r.created_at desc limit 12) r join students s on s.id = r.student_id left join students o on o.id = r.opp_id));
end $$;

-- الصلاحيات: الداخلي مقفول، واللي الطالب والمستر محتاجينه للمسجّلين بس
do $$ declare f text; begin
  foreach f in array array['duel_me()','duel_order(uuid,uuid,int)','duel_name(text)','duel_pick(text,bigint,bigint)','duel_finish(public.duels)','duel_tick(uuid)','champ_points(timestamptz)','champ_month()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['duel_state(uuid)','duel_join()','duel_solo(uuid)','duel_answer(uuid,int,int)','duel_leave(uuid)','champs(boolean)','champ_me()','duel_home()','champs_admin(text,boolean)','duel_admin()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
