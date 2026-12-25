-- ═══════════════ البث المباشر ═══════════════
-- الفيديو نفسه على يوتيوب. هنا: مواعيد الحصص، التعليقات المؤقتة، الحضور، التصويت، والإشعارات.
-- الطالب مبيقراش أي جدول من دول. بيتعامل مع الدوال بس، وكل دالة بتتأكد من صفّه وحسابه.
-- الملف مابيمسحش ولا بيغيّر أي بيانات موجودة، وينفع يتشغّل أكتر من مرة.

/* ───────── الجداول ───────── */
create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references public.instructors(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 120),
  details text check (char_length(details) <= 1500),
  grade text not null,
  course_id uuid references public.courses(id) on delete set null,
  -- free لكل طلاب الصف، course للمشتركين في الكورس بس (جاهزة لو حبينا نخليها بفلوس بعدين)
  access text not null default 'free' check (access in ('free','course')),
  cover text,
  starts_at timestamptz not null,
  minutes int not null default 90 check (minutes between 10 and 600),
  -- المزوّد: يوتيوب دلوقتي، وأي مزوّد تاني بيتضاف باسمه من غير ما الجداول تتغير
  provider text not null default 'youtube',
  video_ref text,
  auto_status boolean not null default false,
  managed boolean not null default false,
  comments_on boolean not null default true,
  slow_secs int not null default 3 check (slow_secs between 0 and 120),
  notify boolean not null default true,
  hide_after boolean not null default false,
  status text not null default 'scheduled' check (status in ('scheduled','live','ended','canceled')),
  started_at timestamptz,
  ended_at timestamptz,
  feed_key uuid not null default gen_random_uuid(),
  pinned bigint,
  peak int not null default 0,
  views int not null default 0,
  stats jsonb,
  soon_sent timestamptz,
  poke_at timestamptz,
  video_gone boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists live_sessions_grade on public.live_sessions (grade, starts_at desc);
create unique index if not exists live_sessions_key on public.live_sessions (feed_key);

-- الحضور: بيفضل بعد الحصة، وده تقرير المستر
create table if not exists public.live_attendance (
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  first_in timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  here boolean not null default true,
  visits jsonb not null default '[]',
  -- في الغرفة: الصفحة مفتوحة. اتفرج: الفيديو نفسه كان شغال
  room_secs int not null default 0,
  watch_secs int not null default 0,
  comments int not null default 0,
  reacts int not null default 0,
  answers int not null default 0,
  rights int not null default 0,
  hand_at timestamptz,
  muted boolean not null default false,
  comment_at timestamptz,
  react_at timestamptz,
  stars smallint check (stars between 1 and 5),
  stars_note text check (char_length(stars_note) <= 300),
  primary key (session_id, student_id)
);
create index if not exists live_attendance_student on public.live_attendance (student_id);

-- التعليقات والتفاعلات والأصوات: بتتمسح لوحدها أول ما الحصة تخلص
create table if not exists public.live_comments (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  student_id bigint references public.students(id) on delete cascade,
  name text not null,
  pic text,
  body text not null check (char_length(body) between 1 and 400),
  reply_name text,
  reply_body text,
  created_at timestamptz not null default now(),
  gone_at timestamptz
);
create index if not exists live_comments_session on public.live_comments (session_id, id desc);

create table if not exists public.live_reacts (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  kind text not null,
  n smallint not null,
  at timestamptz not null default now()
);
create index if not exists live_reacts_session on public.live_reacts (session_id, at desc);

create table if not exists public.live_polls (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  question text not null check (char_length(btrim(question)) between 2 and 300),
  choices text[] not null check (array_length(choices, 1) between 2 and 6),
  correct smallint,
  is_open boolean not null default true,
  shown boolean not null default false,
  created_at timestamptz not null default now(),
  check (correct is null or correct between 1 and array_length(choices, 1))
);
create index if not exists live_polls_session on public.live_polls (session_id, created_at desc);

create table if not exists public.live_votes (
  poll_id uuid not null references public.live_polls(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  pick smallint not null,
  at timestamptz not null default now(),
  primary key (poll_id, student_id)
);

create table if not exists public.live_files (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  path text not null,
  size bigint not null default 0,
  mime text not null,
  created_at timestamptz not null default now()
);
create index if not exists live_files_session on public.live_files (session_id);

create table if not exists public.live_reminders (
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, student_id)
);

-- نسخة جاهزة من حالة الغرفة بتتعمل مرة كل ثانية بالكتير، وكل الطلاب بيقروها. فألف طالب بيبقوا زي طالب واحد على القاعدة
create unlogged table if not exists public.live_cache (
  session_id uuid primary key references public.live_sessions(id) on delete cascade,
  key uuid not null unique,
  rev bigint not null default 1,
  at timestamptz not null default '-infinity',
  state jsonb not null default '{}',
  nums jsonb not null default '{}',
  comments jsonb not null default '[]',
  gone jsonb not null default '[]',
  reacts jsonb not null default '{}'
);

-- أجهزة الطلاب اللي وافقت على الإشعارات
create table if not exists public.push_subs (
  endpoint text primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subs_student on public.push_subs (student_id);

create table if not exists public.live_push (
  id bigint generated always as identity primary key,
  session_id uuid references public.live_sessions(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null,
  url text not null,
  everyone boolean not null default true,
  created_at timestamptz not null default now(),
  taken_at timestamptz
);

create table if not exists public.live_settings (
  one boolean primary key default true check (one),
  -- عنوان خدمة التوزيع اللحظي لو اتركّبت (live-hub). فاضي = الطلاب بيسألوا القاعدة مباشرة
  hub_url text,
  site_url text not null default 'https://www.zeyadrabie.com',
  channel jsonb
);
insert into public.live_settings default values on conflict do nothing;

-- مفاتيح ربط يوتيوب (متشفّرة). السيرفر بس اللي يوصلها، ولا حتى حساب المستر
create table if not exists public.live_secrets (
  key text primary key,
  val text not null,
  until timestamptz,
  updated_at timestamptz not null default now()
);

/* ───────── الصلاحيات ───────── */
do $$ declare t text; begin
  foreach t in array array['live_sessions','live_attendance','live_comments','live_reacts','live_polls','live_votes','live_files','live_reminders','live_cache','push_subs','live_push','live_settings','live_secrets'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
  foreach t in array array['live_reacts','live_reminders','live_cache','push_subs','live_push','live_secrets'] loop
    execute format('revoke all on public.%I from authenticated', t);
  end loop;
  foreach t in array array['live_sessions','live_attendance','live_comments','live_polls','live_votes','live_files','live_settings'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_teacher', t);
    execute format('create policy %I on public.%I for all to authenticated using ((select is_instructor())) with check ((select is_instructor()))', t || '_teacher', t);
  end loop;
end $$;

/* ───────── أدوات ───────── */
create or replace function public.live_when(p timestamptz) returns text language sql stable set search_path to 'public' as $$
  select (array['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'])[extract(dow from x)::int + 1] || ' ' || extract(day from x)::int || '/' || extract(month from x)::int
    || ' الساعة ' || ltrim(to_char(x, 'HH12:MI'), '0') || case when extract(hour from x) < 12 then ' ص' else ' م' end
  from (select p at time zone 'Africa/Cairo' as x) y
$$;

create or replace function public.live_can(s public.students, l public.live_sessions) returns boolean language sql stable security definer set search_path to 'public' as $$
  select s.id is not null and not coalesce(s.is_blocked, false) and s.grade = l.grade and (l.access = 'free' or exists (
    select 1 from student_courses c where c.student_id = s.id and c.course_id = l.course_id and c.active and (c.expires_at is null or c.expires_at > now())))
$$;

create or replace function public.live_card(l public.live_sessions) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('id', l.id, 'title', l.title, 'details', l.details, 'grade', l.grade, 'cover', l.cover, 'starts_at', l.starts_at, 'minutes', l.minutes, 'status', l.status, 'started_at', l.started_at, 'ended_at', l.ended_at,
    'course', (select title from courses where id = l.course_id), 'course_id', l.course_id,
    'teacher', (select jsonb_build_object('name', full_name, 'pic', avatar) from instructors where id = l.teacher_id))
$$;

/* ───────── الإشعارات: جوه المنصة، وعلى الموبايل لو الطالب موافق ───────── */
create or replace function public.live_announce(l public.live_sessions, p_kind text) returns void language plpgsql security definer set search_path to 'public' as $$
declare v_title text; v_body text; v_id bigint; v_all boolean := l.notify;
begin
  v_title := case p_kind when 'new' then 'بث مباشر جديد' when 'soon' then 'البث المباشر بعد شوية' when 'start' then 'البث المباشر بدأ دلوقتي' when 'moved' then 'ميعاد البث المباشر اتغير' when 'cancel' then 'البث المباشر اتلغى' end;
  v_body := case p_kind
    when 'new' then '«' || l.title || '» يوم ' || live_when(l.starts_at) || '. افتح البث المباشر ودوس ذكرني بالموعد.'
    when 'soon' then '«' || l.title || '» هتبدأ ' || live_when(l.starts_at) || '. جهّز الكشكول والقلم.'
    when 'start' then '«' || l.title || '» شغالة دلوقتي، ادخل على طول.'
    when 'moved' then '«' || l.title || '» بقت يوم ' || live_when(l.starts_at) || '.'
    when 'cancel' then '«' || l.title || '» اتلغت، وهنبلغك بالميعاد الجديد.' end;
  -- الإشعار مقفول؟ التذكير وتغيير الميعاد بيوصلوا بس للي داسوا «ذكرني»
  if not v_all and (p_kind = 'new' or not exists (select 1 from live_reminders where session_id = l.id)) then return; end if;

  insert into notifications (title, content, type, icon, color, target_type, target_value, recipient_count, is_sent, sent_at, is_active)
  values (v_title, v_body, 'live', 'live', '#6323E6', case when v_all then 'grade' else 'group' end, case when v_all then l.grade else 'live' end, 0, true, now(), true) returning id into v_id;
  with r as (
    insert into notification_reads (notification_id, student_id, read_at)
    select v_id, s.id, null from students s where live_can(s, l) and (v_all or exists (select 1 from live_reminders m where m.session_id = l.id and m.student_id = s.id)) returning 1)
  update notifications set recipient_count = (select count(*) from r) where id = v_id;
  insert into live_push (session_id, kind, title, body, url, everyone) values (l.id, p_kind, v_title, v_body, '/dashboard/live/' || l.id, v_all);
end $$;

create or replace function public.live_watch() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'scheduled' and new.starts_at > now() + interval '1 minute' then perform live_announce(new, 'new'); end if;
    return new;
  end if;
  if new.status = 'live' and old.status <> 'live' then perform live_announce(new, 'start');
  elsif new.status = 'canceled' and old.status <> 'canceled' and old.status <> 'ended' then perform live_announce(new, 'cancel');
  elsif new.status = 'scheduled' and (new.starts_at <> old.starts_at or old.status = 'canceled') then perform live_announce(new, 'moved'); end if;
  return new;
end $$;
create or replace function public.live_touch() returns trigger language plpgsql set search_path to 'public' as $$
begin
  new.updated_at := now();
  if new.starts_at <> old.starts_at then new.soon_sent := null; end if;
  -- الغرفة والمفتاح بتوعها ثابتين، والحصة اللي خلصت مابترجعش تشتغل
  new.feed_key := old.feed_key;
  if old.status = 'ended' then new.status := 'ended'; end if;
  return new;
end $$;
drop trigger if exists live_touch on public.live_sessions;
create trigger live_touch before update on public.live_sessions for each row execute function public.live_touch();
drop trigger if exists live_watch on public.live_sessions;
create trigger live_watch after insert or update of status, starts_at on public.live_sessions for each row execute function public.live_watch();

/* ───────── البداية والنهاية ───────── */
create or replace function public.live_begin(p_id uuid, p_at timestamptz default null) returns void language plpgsql security definer set search_path to 'public' as $$
declare l live_sessions%rowtype;
begin
  update live_sessions set status = 'live', started_at = coalesce(p_at, now()) where id = p_id and status = 'scheduled' returning * into l;
  if l.id is null then return; end if;
  insert into live_cache (session_id, key) values (l.id, l.feed_key) on conflict (session_id) do nothing;
end $$;

-- بتقفل الغرفة: الأرقام بتتحفظ، والتعليقات والأصوات والتفاعلات بتتمسح
create or replace function public.live_finish(p_id uuid, p_at timestamptz default null) returns void language plpgsql security definer set search_path to 'public' as $$
declare l live_sessions%rowtype; v_end timestamptz;
begin
  select * into l from live_sessions where id = p_id and status = 'live' for update;
  if l.id is null then return; end if;
  v_end := greatest(coalesce(p_at, now()), l.started_at);

  update live_attendance a set answers = v.n, rights = v.r from (
    select x.student_id, count(*) n, count(*) filter (where x.pick = p.correct) r from live_votes x join live_polls p on p.id = x.poll_id where p.session_id = p_id group by 1) v
  where a.session_id = p_id and a.student_id = v.student_id;
  -- اللي لسه جوه: آخر زيارة بتتقفل على وقت النهاية
  update live_attendance set room_secs = room_secs + greatest(0, least(75, extract(epoch from now() - last_seen)::int)), last_seen = now(), visits = jsonb_set(visits, array[(jsonb_array_length(visits) - 1)::text, '1'], to_jsonb(now()))
  where session_id = p_id and here and last_seen > now() - interval '110 seconds' and jsonb_array_length(visits) > 0;
  update live_attendance set here = false, hand_at = null, comment_at = null, react_at = null where session_id = p_id;

  update live_sessions set status = 'ended', ended_at = v_end, pinned = null, stats = jsonb_build_object(
    'attended', (select count(*) from live_attendance where session_id = p_id),
    'comments', (select coalesce(sum(comments), 0) from live_attendance where session_id = p_id),
    'reacts', (select coalesce(sum(reacts), 0) from live_attendance where session_id = p_id),
    'polls', (select coalesce(jsonb_agg(jsonb_build_object('q', p.question, 'choices', p.choices, 'correct', p.correct, 'counts', (select jsonb_agg((select count(*) from live_votes v where v.poll_id = p.id and v.pick = i) order by i) from generate_series(1, array_length(p.choices, 1)) i)) order by p.created_at), '[]') from live_polls p where p.session_id = p_id))
  where id = p_id;

  delete from live_comments where session_id = p_id;
  delete from live_reacts where session_id = p_id;
  delete from live_polls where session_id = p_id;
  delete from live_reminders where session_id = p_id;
  delete from live_cache where session_id = p_id;
end $$;

-- زراير المستر
create or replace function public.live_set(p_id uuid, p_do text) returns text language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_instructor() then raise exception 'not_allowed'; end if;
  if p_do = 'start' then
    if not exists (select 1 from live_sessions where id = p_id and nullif(btrim(video_ref), '') is not null) then return 'no_video'; end if;
    perform live_begin(p_id);
  elsif p_do = 'end' then perform live_finish(p_id);
  elsif p_do = 'cancel' then update live_sessions set status = 'canceled' where id = p_id and status = 'scheduled';
  elsif p_do = 'restore' then update live_sessions set status = 'scheduled' where id = p_id and status = 'canceled' and starts_at > now();
  else raise exception 'bad'; end if;
  return (select status from live_sessions where id = p_id);
end $$;

/* ───────── الطالب ───────── */
-- كل حصص صفّه. poke معناها إن ده اللي عليه الدور يخلي السيرفر يبص على يوتيوب
create or replace function public.live_home() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s students%rowtype; v jsonb; v_poke boolean := false;
begin
  select * into s from students where auth_id = auth.uid();
  if s.id is null or coalesce(s.is_blocked, false) then return jsonb_build_object('now', now(), 'items', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(live_card(l) || jsonb_build_object('remind', exists (select 1 from live_reminders m where m.session_id = l.id and m.student_id = s.id), 'stars', a.stars, 'came', a.student_id is not null, 'files', (select count(*) from live_files f where f.session_id = l.id)) order by (l.status = 'live') desc, l.starts_at), '[]') into v
  from (select * from live_sessions x where x.grade = s.grade and (x.status in ('scheduled','live') or (x.status = 'canceled' and x.starts_at > now() - interval '3 hours') or (x.status = 'ended' and not x.hide_after and x.ended_at > now() - interval '45 days')) order by x.starts_at desc limit 40) l0
  join live_sessions l on l.id = l0.id left join live_attendance a on a.session_id = l.id and a.student_id = s.id
  where live_can(s, l);
  select exists (select 1 from live_sessions where grade = s.grade and auto_status and status in ('scheduled','live') and starts_at < now() + interval '20 minutes' and starts_at > now() - interval '8 hours' and coalesce(poke_at, '-infinity') < now() - interval '20 seconds') into v_poke;
  return jsonb_build_object('now', now(), 'items', v, 'poke', v_poke);
end $$;

create or replace function public.live_remind(p_id uuid, p_on boolean) returns boolean language plpgsql security definer set search_path to 'public' as $$
declare s students%rowtype; l live_sessions%rowtype;
begin
  select * into s from students where auth_id = auth.uid(); select * into l from live_sessions where id = p_id and status = 'scheduled';
  if l.id is null or not live_can(s, l) then return false; end if;
  if p_on then insert into live_reminders (session_id, student_id) values (p_id, s.id) on conflict do nothing; else delete from live_reminders where session_id = p_id and student_id = s.id; end if;
  return p_on;
end $$;

-- دخول الغرفة. رابط الفيديو مبيطلعش من هنا غير والحصة شغالة
create or replace function public.live_enter(p_id uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s students%rowtype; l live_sessions%rowtype; a live_attendance%rowtype; v jsonb;
begin
  select * into s from students where auth_id = auth.uid(); select * into l from live_sessions where id = p_id;
  if l.id is null or not live_can(s, l) or (l.status = 'ended' and l.hide_after and not exists (select 1 from live_attendance where session_id = p_id and student_id = s.id)) then return jsonb_build_object('error', 'missing'); end if;
  if l.status = 'live' then
    insert into live_attendance as t (session_id, student_id, visits) values (p_id, s.id, jsonb_build_array(jsonb_build_array(now(), now())))
    on conflict (session_id, student_id) do update set here = true, last_seen = now(),
      visits = case when (t.here and t.last_seen > now() - interval '110 seconds') or jsonb_array_length(t.visits) >= 30 then t.visits else t.visits || jsonb_build_array(jsonb_build_array(now(), now())) end
    returning * into a;
  else select * into a from live_attendance where session_id = p_id and student_id = s.id; end if;
  v := live_card(l) || jsonb_build_object('now', now(), 'remind', exists (select 1 from live_reminders where session_id = p_id and student_id = s.id),
    'me', jsonb_build_object('id', s.id, 'came', a.student_id is not null, 'muted', coalesce(a.muted, false), 'hand', a.hand_at is not null, 'stars', a.stars, 'watch', coalesce(a.watch_secs, 0)),
    'files', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'size', f.size, 'mime', f.mime, 'created_at', f.created_at) order by f.created_at), '[]') from live_files f where f.session_id = p_id and l.status in ('live','ended')));
  if l.status = 'live' then
    v := v || jsonb_build_object('key', l.feed_key, 'provider', l.provider, 'video', l.video_ref, 'hub', (select nullif(hub_url, '') from live_settings),
      'votes', (select coalesce(jsonb_object_agg(x.poll_id, x.pick), '{}') from live_votes x join live_polls p on p.id = x.poll_id where p.session_id = p_id and x.student_id = s.id));
  end if;
  return v;
end $$;

-- كل 45 ثانية: «أنا لسه هنا»، ومعاها كام ثانية الفيديو كان شغال فعلًا. السيرفر مبيصدّقش أكتر من الوقت اللي عدّى
create or replace function public.live_beat(p_id uuid, p_secs int default 0) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_s bigint; v_status text; a live_attendance%rowtype;
begin
  select status into v_status from live_sessions where id = p_id;
  if v_status is distinct from 'live' then return jsonb_build_object('status', coalesce(v_status, 'missing')); end if;
  select id into v_s from students where auth_id = auth.uid() and not coalesce(is_blocked, false);
  update live_attendance t set
    room_secs = room_secs + case when here and last_seen > now() - interval '110 seconds' then extract(epoch from now() - last_seen)::int else 0 end,
    watch_secs = watch_secs + case when here and last_seen > now() - interval '110 seconds' then greatest(0, least(coalesce(p_secs, 0), extract(epoch from now() - last_seen)::int + 1)) else 0 end,
    visits = case when here and last_seen > now() - interval '110 seconds' then jsonb_set(visits, array[(jsonb_array_length(visits) - 1)::text, '1'], to_jsonb(now()))
      when jsonb_array_length(visits) >= 30 then visits else visits || jsonb_build_array(jsonb_build_array(now(), now())) end,
    here = true, last_seen = now()
  where session_id = p_id and student_id = v_s returning * into a;
  if a.student_id is null then return jsonb_build_object('status', 'out'); end if;
  return jsonb_build_object('status', 'live', 'muted', a.muted, 'hand', a.hand_at is not null, 'watch', a.watch_secs);
end $$;

create or replace function public.live_leave(p_id uuid, p_secs int default 0) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if (live_beat(p_id, p_secs)->>'status') = 'live' then
    update live_attendance set here = false, hand_at = null where session_id = p_id and student_id = (select id from students where auth_id = auth.uid());
  end if;
end $$;

-- الطالب اللي جوه الغرفة وينفع يتفاعل
create or replace function public.live_seat(p_id uuid) returns public.live_attendance language sql stable security definer set search_path to 'public' as $$
  select a.* from live_attendance a join students s on s.id = a.student_id join live_sessions l on l.id = a.session_id
  where a.session_id = p_id and s.auth_id = auth.uid() and l.status = 'live' and not coalesce(s.is_blocked, false)
$$;

create or replace function public.live_comment(p_id uuid, p_body text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a live_attendance%rowtype; l live_sessions%rowtype; s students%rowtype; v_body text := btrim(regexp_replace(coalesce(p_body, ''), '\s+', ' ', 'g')); v_wait numeric; v_id bigint; v_digits text;
begin
  a := live_seat(p_id); if a.student_id is null then return jsonb_build_object('error', 'out'); end if;
  select * into l from live_sessions where id = p_id;
  if not l.comments_on then return jsonb_build_object('error', 'closed'); end if;
  if a.muted then return jsonb_build_object('error', 'muted'); end if;
  if char_length(v_body) = 0 or char_length(v_body) > 300 then return jsonb_build_object('error', 'long'); end if;
  -- حماية للطلاب: مفيش روابط ولا أرقام موبايل قدام الكل
  v_digits := regexp_replace(translate(v_body, '٠١٢٣٤٥٦٧٨٩', '0123456789'), '[\s\-.]', '', 'g');
  if v_body ~* '(https?:|www\.|\.com|t\.me|wa\.me)' or v_digits ~ '01[0125][0-9]{8}' then return jsonb_build_object('error', 'private'); end if;
  -- القفل على صف الطالب نفسه، فلو بعت مرتين في نفس اللحظة واحدة بس اللي تعدّي
  update live_attendance set comments = comments + 1, comment_at = clock_timestamp() where session_id = p_id and student_id = a.student_id and (comment_at is null or comment_at <= clock_timestamp() - make_interval(secs => greatest(1, l.slow_secs)));
  if not found then
    select ceil(greatest(1, l.slow_secs) - extract(epoch from clock_timestamp() - comment_at)) into v_wait from live_attendance where session_id = p_id and student_id = a.student_id;
    return jsonb_build_object('error', 'slow', 'wait', greatest(1, v_wait));
  end if;
  select * into s from students where id = a.student_id;
  insert into live_comments (session_id, student_id, name, pic, body) values (p_id, s.id, array_to_string((regexp_split_to_array(btrim(s.full_name), '\s+'))[1:2], ' '), s.avatar_url, v_body) returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.live_react(p_id uuid, p_kind text, p_n int default 1) returns boolean language plpgsql security definer set search_path to 'public' as $$
declare a live_attendance%rowtype; v_n int := least(10, greatest(1, coalesce(p_n, 1)));
begin
  if p_kind not in ('clap','heart','fire','laugh','atom','wow') then return false; end if;
  a := live_seat(p_id); if a.student_id is null then return false; end if;
  update live_attendance set reacts = reacts + v_n, react_at = clock_timestamp() where session_id = p_id and student_id = a.student_id and (react_at is null or react_at <= clock_timestamp() - interval '1.5 seconds');
  if not found then return false; end if;
  insert into live_reacts (session_id, kind, n) values (p_id, p_kind, v_n);
  return true;
end $$;

create or replace function public.live_hand(p_id uuid, p_up boolean) returns boolean language plpgsql security definer set search_path to 'public' as $$
declare a live_attendance%rowtype;
begin
  a := live_seat(p_id); if a.student_id is null or (a.muted and p_up) then return false; end if;
  update live_attendance set hand_at = case when p_up then coalesce(hand_at, now()) end where session_id = p_id and student_id = a.student_id;
  return p_up;
end $$;

create or replace function public.live_vote(p_poll uuid, p_pick int) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare p live_polls%rowtype; a live_attendance%rowtype; v int;
begin
  select * into p from live_polls where id = p_poll; if p.id is null then return jsonb_build_object('error', 'closed'); end if;
  a := live_seat(p.session_id); if a.student_id is null then return jsonb_build_object('error', 'out'); end if;
  if not p.is_open then return jsonb_build_object('error', 'closed'); end if;
  if p_pick is null or p_pick not between 1 and array_length(p.choices, 1) then return jsonb_build_object('error', 'bad'); end if;
  insert into live_votes (poll_id, student_id, pick) values (p_poll, a.student_id, p_pick) on conflict do nothing;
  select pick into v from live_votes where poll_id = p_poll and student_id = a.student_id;
  return jsonb_build_object('pick', v);
end $$;

create or replace function public.live_rate(p_id uuid, p_stars int, p_note text default null) returns boolean language plpgsql security definer set search_path to 'public' as $$
begin
  if p_stars not between 1 and 5 then return false; end if;
  update live_attendance a set stars = p_stars, stars_note = nullif(left(btrim(coalesce(p_note, '')), 300), '') from live_sessions l
  where a.session_id = p_id and l.id = p_id and l.status = 'ended' and l.ended_at > now() - interval '7 days' and a.student_id = (select id from students where auth_id = auth.uid());
  return found;
end $$;

/* ───────── حالة الغرفة: بتتقرا بمفتاح الغرفة، والمفتاح مع اللي دخلوا بس ───────── */
create or replace function public.live_build(p_id uuid) returns void language plpgsql security definer set search_path to 'public' as $$
declare l live_sessions%rowtype; p live_polls%rowtype; v_state jsonb; v_nums jsonb; v_on int; v_poll jsonb; v_comments jsonb; v_gone jsonb; v_reacts jsonb; r record;
begin
  select * into l from live_sessions where id = p_id;
  select count(*) into v_on from live_attendance where session_id = p_id and here and last_seen > now() - interval '110 seconds';
  if v_on > l.peak then update live_sessions set peak = v_on where id = p_id and peak < v_on; end if;
  select * into p from live_polls where session_id = p_id order by created_at desc limit 1;
  if p.id is not null and (p.is_open or p.shown) then
    v_poll := jsonb_build_object('id', p.id, 'q', p.question, 'choices', p.choices, 'open', p.is_open, 'shown', p.shown) || case when p.shown then jsonb_build_object('correct', case when not p.is_open then p.correct end,
      'counts', (select jsonb_agg((select count(*) from live_votes v where v.poll_id = p.id and v.pick = i) order by i) from generate_series(1, array_length(p.choices, 1)) i)) else '{}'::jsonb end;
  end if;
  v_state := jsonb_build_object('status', l.status, 'comments_on', l.comments_on, 'slow', l.slow_secs, 'video', l.video_ref, 'title', l.title, 'poll', v_poll,
    'pin', (select jsonb_build_object('id', c.id, 'name', c.name, 'body', c.body, 'teacher', c.student_id is null) from live_comments c where c.id = l.pinned and c.gone_at is null),
    'files', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'size', f.size, 'mime', f.mime, 'created_at', f.created_at) order by f.created_at), '[]') from live_files f where f.session_id = p_id));
  -- التفاعلات بتتجمع في عدّاد وصفوفها بتتمسح أول بأول
  select reacts into v_reacts from live_cache where session_id = p_id;
  for r in with d as (delete from live_reacts where session_id = p_id returning kind, n) select kind, sum(n) as n from d group by kind loop
    v_reacts := v_reacts || jsonb_build_object(r.kind, coalesce((v_reacts->>r.kind)::bigint, 0) + r.n);
  end loop;
  v_nums := jsonb_build_object('on', v_on, 'reacts', v_reacts);
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', c.id, 's', c.student_id, 'n', c.name, 'p', c.pic, 'b', c.body, 'rn', c.reply_name, 'rb', c.reply_body, 'at', c.created_at)) order by c.id), '[]') into v_comments
    from (select * from live_comments where session_id = p_id and gone_at is null order by id desc limit 60) c;
  select coalesce(jsonb_agg(id), '[]') into v_gone from live_comments where session_id = p_id and gone_at > now() - interval '90 seconds';
  update live_cache set at = clock_timestamp(), nums = v_nums, comments = v_comments, gone = v_gone, reacts = v_reacts, rev = case when state is distinct from v_state then rev + 1 else rev end, state = v_state where session_id = p_id;
end $$;

create or replace function public.live_feed(p_key uuid, p_rev bigint default 0, p_after bigint default 0) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare c live_cache%rowtype; v_on int; v_out jsonb;
begin
  select * into c from live_cache where key = p_key;
  if c.session_id is null then
    -- قاعدة البيانات قامت من تاني؟ النسخة الجاهزة بتتعمل من جديد
    insert into live_cache (session_id, key) select id, feed_key from live_sessions where feed_key = p_key and status = 'live' on conflict do nothing;
    if not found then return jsonb_build_object('status', coalesce((select status from live_sessions where feed_key = p_key), 'missing')); end if;
    select * into c from live_cache where key = p_key;
  end if;
  -- اللي ييجي الأول بيجدد النسخة، والباقي بياخدوها جاهزة من غير ما يستنوا
  if c.at < clock_timestamp() - interval '1100 milliseconds' and pg_try_advisory_xact_lock(hashtext('live'), hashtext(c.session_id::text)) then
    perform live_build(c.session_id); select * into c from live_cache where key = p_key;
  end if;
  v_on := coalesce((c.nums->>'on')::int, 0);
  v_out := jsonb_build_object('status', 'live', 'rev', c.rev, 'nums', c.nums, 'next', case when v_on <= 120 then 2500 when v_on <= 300 then 4000 when v_on <= 600 then 7000 else 11000 end);
  if c.rev is distinct from p_rev then v_out := v_out || jsonb_build_object('state', c.state); end if;
  if jsonb_array_length(c.gone) > 0 then v_out := v_out || jsonb_build_object('gone', c.gone); end if;
  if jsonb_array_length(c.comments) > 0 and (c.comments->-1->>'id')::bigint > coalesce(p_after, 0) then
    v_out := v_out || jsonb_build_object('comments', (select jsonb_agg(x order by (x->>'id')::bigint) from jsonb_array_elements(c.comments) x where (x->>'id')::bigint > coalesce(p_after, 0)));
  end if;
  return v_out;
end $$;

/* ───────── غرفة المستر ───────── */
create or replace function public.live_room(p_id uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_instructor() then raise exception 'not_allowed'; end if;
  return jsonb_build_object('now', now(),
    -- أرقام بس عشان الرد يفضل خفيف: رقم الطالب، موجود، رافع إيده، ممنوع، تعليقات، ثواني الغرفة، ثواني المشاهدة
    'seats', (select coalesce(jsonb_agg(jsonb_build_array(student_id, (here and last_seen > now() - interval '110 seconds')::int, coalesce(extract(epoch from hand_at)::bigint, 0), muted::int, comments, room_secs, watch_secs) order by first_in), '[]') from live_attendance where session_id = p_id),
    'polls', (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object('counts', (select jsonb_agg((select count(*) from live_votes v where v.poll_id = p.id and v.pick = i) order by i) from generate_series(1, array_length(p.choices, 1)) i)) order by p.created_at desc), '[]') from live_polls p where p.session_id = p_id));
end $$;

create or replace function public.live_say(p_id uuid, p_body text, p_reply bigint default null) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare v_id bigint; r live_comments%rowtype; t instructors%rowtype;
begin
  if not is_instructor() then raise exception 'not_allowed'; end if;
  if not exists (select 1 from live_sessions where id = p_id and status = 'live') then return null; end if;
  select * into t from instructors where auth_id = auth.uid(); select * into r from live_comments where id = p_reply and session_id = p_id;
  insert into live_comments (session_id, name, pic, body, reply_name, reply_body) values (p_id, coalesce(t.full_name, 'المستر'), t.avatar, left(btrim(p_body), 400), r.name, left(r.body, 140)) returning id into v_id;
  return v_id;
end $$;

-- أرقام كل الحصص مرة واحدة لصفحة البث المباشر
create or replace function public.live_admin() returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_instructor() then raise exception 'not_allowed'; end if;
  return jsonb_build_object('now', now(), 'items', (select coalesce(jsonb_agg(to_jsonb(l) - 'feed_key' || jsonb_build_object(
    'came', (select count(*) from live_attendance a where a.session_id = l.id), 'online', case when l.status = 'live' then (select count(*) from live_attendance a where a.session_id = l.id and a.here and a.last_seen > now() - interval '110 seconds') end,
    'watch', (select round(avg(watch_secs)) from live_attendance a where a.session_id = l.id), 'stars', (select round(avg(stars), 1) from live_attendance a where a.session_id = l.id), 'raters', (select count(stars) from live_attendance a where a.session_id = l.id),
    'reminders', (select count(*) from live_reminders m where m.session_id = l.id), 'files', (select count(*) from live_files f where f.session_id = l.id)) order by l.starts_at desc), '[]') from live_sessions l));
end $$;

/* ───────── السيرفر بس: يوتيوب، والإشعارات اللي على الموبايل، والدقيقة ───────── */
create or replace function public.live_due() returns setof public.live_sessions language sql security definer set search_path to 'public' as $$
  update live_sessions set poke_at = now() where id in (
    select id from live_sessions where auto_status and video_ref is not null and ((status = 'scheduled' and starts_at < now() + interval '30 minutes' and starts_at > now() - interval '8 hours') or status = 'live') and coalesce(poke_at, '-infinity') < now() - interval '20 seconds'
    for update skip locked) returning *
$$;
create or replace function public.live_seen(p_id uuid, p_start timestamptz, p_end timestamptz, p_views int) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if p_views is not null then update live_sessions set views = greatest(views, p_views) where id = p_id and views < p_views; end if;
  if p_start is not null and p_end is null then perform live_begin(p_id, p_start); end if;
  if p_end is not null then perform live_finish(p_id, p_end); end if;
end $$;
create or replace function public.live_pushes() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v jsonb;
begin
  with t as (update live_push set taken_at = now() where id in (select id from live_push where taken_at is null and created_at > now() - interval '30 minutes' order by id limit 5 for update skip locked) returning *)
  select coalesce(jsonb_agg(jsonb_build_object('title', t.title, 'body', t.body, 'url', t.url, 'tag', 'live-' || t.session_id, 'subs', (
    select coalesce(jsonb_agg(p.sub), '[]') from push_subs p join students s on s.id = p.student_id join live_sessions l on l.id = t.session_id where live_can(s, l) and (t.everyone or exists (select 1 from live_reminders m where m.session_id = t.session_id and m.student_id = s.id)))) order by t.id), '[]') into v from t;
  delete from live_push where created_at < now() - interval '2 days';
  return v;
end $$;

-- كل دقيقة: تذكير قبلها بربع ساعة، وقفل أي حصة اتنست مفتوحة، ونداء السيرفر لو فيه شغل ليه
create or replace function public.live_tick() returns void language plpgsql security definer set search_path to 'public' as $$
declare l live_sessions%rowtype; v_url text;
begin
  for l in update live_sessions set soon_sent = now() where status = 'scheduled' and soon_sent is null and starts_at > now() + interval '2 minutes' and starts_at <= now() + interval '15 minutes 30 seconds' and created_at < now() - interval '1 minute' returning * loop perform live_announce(l, 'soon'); end loop;
  for l in select * from live_sessions where status = 'live' and started_at < now() - make_interval(mins => greatest(minutes * 2, minutes + 150)) loop perform live_finish(l.id); end loop;
  if exists (select 1 from live_push where taken_at is null and created_at > now() - interval '30 minutes') or exists (select 1 from live_sessions where auto_status and video_ref is not null and ((status = 'scheduled' and starts_at < now() + interval '30 minutes' and starts_at > now() - interval '8 hours') or status = 'live')) then
    select site_url into v_url from live_settings;
    if exists (select 1 from pg_extension where extname = 'pg_net') and v_url is not null then
      execute 'select net.http_post(url := $1, body := ''{"do":"tick"}''::jsonb, headers := ''{"Content-Type":"application/json"}''::jsonb)' using v_url || '/api/live';
    end if;
  end if;
end $$;

/* ───────── مين يشغّل إيه ───────── */
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('live_when','live_can','live_card','live_announce','live_watch','live_touch','live_begin','live_finish','live_set','live_home','live_remind','live_enter','live_beat','live_leave','live_seat','live_comment','live_react','live_hand','live_vote','live_rate','live_build','live_feed','live_room','live_say','live_admin','live_due','live_seen','live_pushes','live_tick') loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
    execute 'grant execute on function ' || f || ' to service_role';
  end loop;
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('live_set','live_home','live_remind','live_enter','live_beat','live_leave','live_comment','live_react','live_hand','live_vote','live_rate','live_feed','live_room','live_say','live_admin') loop
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
  grant execute on function public.live_feed(uuid, bigint, bigint) to anon;
end $$;

/* ───────── ساعة قاعدة البيانات (مجانية وموجودة في Supabase) ───────── */
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then create extension if not exists pg_net; end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('live-tick', '* * * * *', 'select public.live_tick()');
  end if;
end $$;
