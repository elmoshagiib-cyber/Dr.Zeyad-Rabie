-- أسئلة الطالب العامة للمستر: صور وفيديو مع الكلام والصوت، والمستر يقدر يرد بصورة متعلّم عليها
-- نفس الجدول ونفس التذاكر (5 في اليوم) بتاعت أسئلة الدروس
alter table public.lesson_questions
  add column if not exists photos text[] not null default '{}' check (cardinality(photos) <= 3),
  add column if not exists video_path text,
  add column if not exists video_seconds smallint check (video_seconds between 0 and 35),
  add column if not exists answer_photos text[] not null default '{}' check (cardinality(answer_photos) <= 3);

-- مكان الصور والفيديوهات: مقفول، وأكبر ملف 8 ميجا
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('question-media', 'question-media', false, 8388608, array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.question_media_bytes() returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata->>'size')::bigint), 0)::bigint from storage.objects o where o.bucket_id = 'question-media'
$$;
-- الطالب: 20 ملف في اليوم (5 أسئلة × 3 صور وفيديو)، ولحد 350 ميجا للكل عشان المساحة المجانية تكفي
create or replace function public.can_add_question_media() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_instructor() or (
    exists (select 1 from public.students s where s.auth_id = auth.uid() and coalesce(s.is_blocked, false) = false)
    and (select count(*) from storage.objects o where o.bucket_id = 'question-media' and (storage.foldername(o.name))[1] = auth.uid()::text and o.created_at > now() - interval '1 day') < 20
    and public.question_media_bytes() < 350 * 1024 * 1024)
$$;
revoke all on function public.question_media_bytes(), public.can_add_question_media() from public, anon;
grant execute on function public.question_media_bytes(), public.can_add_question_media() to authenticated;

drop policy if exists question_media_insert on storage.objects;
create policy question_media_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'question-media' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_instructor()) and public.can_add_question_media());
drop policy if exists question_media_select on storage.objects;
create policy question_media_select on storage.objects for select to authenticated using (
  bucket_id = 'question-media' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_instructor()));
drop policy if exists question_media_delete on storage.objects;
create policy question_media_delete on storage.objects for delete to authenticated using (bucket_id = 'question-media' and public.is_instructor());

-- نفس الحارس القديم، وزاد عليه الصور والفيديو
create or replace function public.lesson_questions_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f text;
begin
  if public.is_instructor() then return new; end if;
  if tg_op = 'INSERT' then
    new.answer := null; new.answer_audio_path := null; new.answer_audio_seconds := null; new.answer_photos := '{}'; new.answered_at := null; new.seen_at := null; new.created_at := now();
    if new.body !~ '\S' and new.audio_path is null and cardinality(new.photos) = 0 and new.video_path is null then raise exception 'question_empty'; end if;
    if new.audio_path is not null and split_part(new.audio_path, '/', 1) <> auth.uid()::text then raise exception 'question_audio'; end if;
    foreach f in array new.photos || new.video_path loop
      if f is not null and split_part(f, '/', 1) <> auth.uid()::text then raise exception 'question_media'; end if;
    end loop;
    perform pg_advisory_xact_lock(hashtext('lesson_questions'), new.student_id::int);
    if (select count(*) from public.lesson_questions q where q.student_id = new.student_id and q.created_at > now() - interval '1 day') >= 5 then raise exception 'question_limit'; end if;
    return new;
  end if;
  -- الطالب مايغيّرش غير إنه شاف الرد
  old.seen_at := case when old.answered_at is not null then now() else old.seen_at end;
  return old;
end $$;
