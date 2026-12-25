-- ═══════════════ الملفات: فولدرات كتب ومذكرات ═══════════════
-- المستر بيعمل الفولدر ويرفع، والطالب بيشوف فولدرات صفّه بس.
-- الفتح والتنزيل والمسح من api/files (هي اللي بتتأكد من الاشتراك وبتمسح الملف من التخزين).

create table if not exists public.file_folders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  color text not null default 'purple' check (color in ('purple','yellow','ink','white')),
  grade text,
  only_subs boolean not null default false,
  created_at timestamptz not null default now()
);
comment on column public.file_folders.grade is 'فاضي = كل الصفوف';
comment on column public.file_folders.only_subs is 'للمشتركين في كورس شغال بس';

create table if not exists public.folder_files (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.file_folders(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  path text not null unique,
  size bigint not null default 0 check (size >= 0),
  mime text not null,
  created_at timestamptz not null default now()
);
create index if not exists folder_files_folder on public.folder_files (folder_id, created_at desc);

create or replace function public.my_student_grade() returns text
language sql stable security definer set search_path = public as $$
  select grade from students where auth_id = auth.uid() limit 1;
$$;
revoke all on function public.my_student_grade() from public, anon;
grant execute on function public.my_student_grade() to authenticated;

alter table public.file_folders enable row level security;
alter table public.folder_files enable row level security;
revoke all on public.file_folders, public.folder_files from anon, authenticated;
grant select on public.file_folders to authenticated;
grant insert (name, color, grade, only_subs), update (name, color, grade, only_subs) on public.file_folders to authenticated;
-- مكان الملف (path) مبيتقريش من المتصفح
grant select (id, folder_id, name, size, mime, created_at) on public.folder_files to authenticated;
grant insert (folder_id, name, path, size, mime), update (name) on public.folder_files to authenticated;

drop policy if exists file_folders_read on public.file_folders;
create policy file_folders_read on public.file_folders for select to authenticated
  using ((select public.is_instructor()) or ((select public.get_current_student_id_auth()) is not null and (grade is null or grade = (select public.my_student_grade()))));
drop policy if exists file_folders_add on public.file_folders;
create policy file_folders_add on public.file_folders for insert to authenticated with check ((select public.is_instructor()));
drop policy if exists file_folders_edit on public.file_folders;
create policy file_folders_edit on public.file_folders for update to authenticated using ((select public.is_instructor())) with check ((select public.is_instructor()));

drop policy if exists folder_files_read on public.folder_files;
create policy folder_files_read on public.folder_files for select to authenticated
  using (exists (select 1 from public.file_folders f where f.id = folder_id));
drop policy if exists folder_files_add on public.folder_files;
create policy folder_files_add on public.folder_files for insert to authenticated
  with check ((select public.is_instructor()) and path like 'library/' || folder_id || '/%');
drop policy if exists folder_files_edit on public.folder_files;
create policy folder_files_edit on public.folder_files for update to authenticated using ((select public.is_instructor())) with check ((select public.is_instructor()));
