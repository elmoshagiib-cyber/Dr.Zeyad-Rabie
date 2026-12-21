-- جدول اشتراكات إشعار افتتاح المنصة
-- شغّله مرة واحدة من Supabase → SQL Editor

create table if not exists public.launch_subscribers (
  id           uuid primary key default gen_random_uuid(),
  endpoint     text not null unique,
  subscription jsonb not null,
  user_agent   text,
  created_at   timestamptz not null default now()
);

-- RLS مفعّل ومفيش policies: محدش يقدر يقرا أو يكتب من المتصفح.
-- الـ API (api/launch-subscribe و api/send-launch-notification) بتستخدم service role key.
alter table public.launch_subscribers enable row level security;
