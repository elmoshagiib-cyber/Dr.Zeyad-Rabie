-- ═══════════════ محفظة الطالب ═══════════════
-- الرصيد مبيتغيرش غير من الدوال اللي تحت. الطالب يقدر يشوف محفظته بس، والمدرس هو اللي يشحن.

alter table public.courses add column if not exists center_price numeric check (center_price > 0);
comment on column public.courses.center_price is 'سعر طالب السنتر. فاضي = لسه متحددش';

create table if not exists public.wallets (
  student_id bigint primary key references public.students(id) on delete cascade,
  number text not null unique,
  balance numeric(10,2) not null default 0 check (balance >= 0),
  center_ok boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.wallet_moves (
  id bigint generated always as identity primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  kind text not null check (kind in ('charge','take','buy')),
  amount numeric(10,2) not null check (amount <> 0),
  balance_after numeric(10,2) not null,
  method text,
  note text,
  course_id uuid references public.courses(id) on delete set null,
  course_title text,
  key uuid unique,
  created_at timestamptz not null default now()
);
create index if not exists wallet_moves_student on public.wallet_moves (student_id, id desc);

alter table public.wallets enable row level security;
alter table public.wallet_moves enable row level security;
revoke all on public.wallets, public.wallet_moves from anon, authenticated;
grant select on public.wallets, public.wallet_moves to authenticated;

drop policy if exists wallets_read on public.wallets;
create policy wallets_read on public.wallets for select to authenticated
  using ((select public.is_instructor()) or student_id = (select public.get_current_student_id_auth()));
drop policy if exists wallet_moves_read on public.wallet_moves;
create policy wallet_moves_read on public.wallet_moves for select to authenticated
  using ((select public.is_instructor()) or student_id = (select public.get_current_student_id_auth()));

-- رقم من 6 أرقام لكل طالب، سهل يتقال في التليفون
create or replace function public.wallet_open(p_student bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  while not exists (select 1 from wallets where student_id = p_student) loop
    insert into wallets (student_id, number)
    values (p_student, (100000 + floor(random() * 900000))::int::text)
    on conflict do nothing;
  end loop;
end $$;

create or replace function public.wallet_on_student() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform wallet_open(new.id);
  return new;
exception when others then
  return new; -- التسجيل ميقفش عشان المحفظة، my_wallet بتفتحها بعدين
end $$;
drop trigger if exists wallet_on_student on public.students;
create trigger wallet_on_student after insert on public.students for each row execute function public.wallet_on_student();

create or replace function public.my_wallet() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v jsonb;
begin
  select id into v_id from students where auth_id = auth.uid();
  if v_id is null then return null; end if;
  perform wallet_open(v_id);
  select jsonb_build_object('number', number, 'balance', balance, 'center_ok', center_ok) into v from wallets where student_id = v_id;
  return v;
end $$;

-- شحن (موجب) أو خصم (سالب) من المدرس. p_key بيمنع الشحن مرتين لو النت قطع
create or replace function public.wallet_charge(p_student bigint, p_amount numeric, p_method text, p_note text, p_key uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_amount numeric := round(p_amount, 2); v_old numeric; v_new numeric; v_done numeric;
begin
  if not is_instructor() then return jsonb_build_object('success', false, 'error', 'not_allowed'); end if;
  if v_amount is null or v_amount = 0 or abs(v_amount) > 20000 or p_key is null then return jsonb_build_object('success', false, 'error', 'bad_amount'); end if;
  if v_amount < 0 and coalesce(trim(p_note), '') = '' then return jsonb_build_object('success', false, 'error', 'need_note'); end if;
  if not exists (select 1 from students where id = p_student) then return jsonb_build_object('success', false, 'error', 'no_student'); end if;
  perform wallet_open(p_student);
  select balance into v_old from wallets where student_id = p_student for update;
  select balance_after into v_done from wallet_moves where key = p_key;
  if found then return jsonb_build_object('success', true, 'balance', v_done, 'repeat', true); end if;
  v_new := v_old + v_amount;
  if v_new < 0 then return jsonb_build_object('success', false, 'error', 'not_enough', 'balance', v_old); end if;
  update wallets set balance = v_new where student_id = p_student;
  insert into wallet_moves (student_id, kind, amount, balance_after, method, note, key)
  values (p_student, case when v_amount > 0 then 'charge' else 'take' end, v_amount, v_new, left(p_method, 40), nullif(left(trim(p_note), 200), ''), p_key);
  return jsonb_build_object('success', true, 'balance', v_new);
end $$;

-- المدرس شاف وصل السنتر واتأكد إنه طالب سنتر
create or replace function public.wallet_center(p_student bigint, p_ok boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not is_instructor() then return false; end if;
  perform wallet_open(p_student);
  update wallets set center_ok = coalesce(p_ok, false) where student_id = p_student;
  return true;
end $$;

-- الطالب بيشترك من رصيده. p_price السعر اللي شافه: لو اتغيّر مبنخصمش
create or replace function public.wallet_pay(p_course uuid, p_price numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s students%rowtype; c courses%rowtype; w wallets%rowtype; v_price numeric; v_end timestamptz := now() + interval '30 days'; v_new numeric; v_row bigint; v_num int;
begin
  select * into s from students where auth_id = auth.uid();
  if s.id is null or coalesce(s.is_blocked, false) then return jsonb_build_object('success', false, 'error', 'not_allowed'); end if;
  perform wallet_open(s.id);
  select * into w from wallets where student_id = s.id for update;

  select * into c from courses where id = p_course and is_published and not coalesce(is_hidden, false);
  if c.id is null or coalesce(c.is_free, false) then return jsonb_build_object('success', false, 'error', 'no_course'); end if;
  if exists (select 1 from student_courses where student_id = s.id and course_id = c.id and active and (expires_at is null or expires_at > now())) then
    return jsonb_build_object('success', false, 'error', 'owned');
  end if;

  if s.type = 'center' then
    if not w.center_ok then return jsonb_build_object('success', false, 'error', 'center_check'); end if;
    if c.center_price is null then return jsonb_build_object('success', false, 'error', 'no_price'); end if;
    v_price := c.center_price;
  else
    v_price := c.price;
  end if;
  if coalesce(v_price, 0) <= 0 then return jsonb_build_object('success', false, 'error', 'no_price'); end if;
  if p_price is distinct from v_price then return jsonb_build_object('success', false, 'error', 'price_changed'); end if;
  if w.balance < v_price then return jsonb_build_object('success', false, 'error', 'not_enough', 'balance', w.balance); end if;

  v_new := w.balance - v_price;
  update wallets set balance = v_new where student_id = s.id;
  insert into wallet_moves (student_id, kind, amount, balance_after, course_id, course_title) values (s.id, 'buy', -v_price, v_new, c.id, trim(c.title));

  -- اشتراك قديم خلص؟ يتجدد مكانه
  select id into v_row from student_courses where student_id = s.id and course_id = c.id order by id desc limit 1;
  if v_row is null then
    insert into student_courses (student_id, course_id, active, subscription_type, expires_at) values (s.id, c.id, true, 'محفظة', v_end);
  else
    update student_courses set active = true, subscription_type = 'محفظة', expires_at = v_end where id = v_row;
  end if;

  perform pg_advisory_xact_lock(hashtext('invoice_number'));
  select coalesce(max(substring(invoice_number from 5)::int), 0) + 1 into v_num from subscription_payments where invoice_number ~ '^INV-[0-9]{1,8}$';
  insert into subscription_payments (student_id, course_id, invoice_number, student_type, subscription_type, amount, payment_method, payment_status, payment_verified_at, subscription_start_date, subscription_end_date, notes)
  values (s.id, c.id, 'INV-' || lpad(v_num::text, 5, '0'), s.type, 'monthly', v_price, 'wallet', 'verified', now(), current_date, v_end::date, 'اتدفع من المحفظة');

  return jsonb_build_object('success', true, 'balance', v_new, 'expires_at', v_end);
end $$;

alter table public.subscription_payments drop constraint if exists subscription_payments_payment_method_check;
alter table public.subscription_payments add constraint subscription_payments_payment_method_check check (payment_method in ('vodafone_cash','instapay','wallet'));

revoke all on function public.wallet_open(bigint), public.wallet_on_student() from public, anon, authenticated;
revoke all on function public.my_wallet(), public.wallet_charge(bigint,numeric,text,text,uuid), public.wallet_center(bigint,boolean), public.wallet_pay(uuid,numeric) from public, anon;
grant execute on function public.my_wallet(), public.wallet_charge(bigint,numeric,text,text,uuid), public.wallet_center(bigint,boolean), public.wallet_pay(uuid,numeric) to authenticated;

-- محفظة لكل الطلاب المسجلين
select public.wallet_open(id) from public.students;
