-- ═══════════════ إصلاحات لوحة المستر ═══════════════
-- الملف ده مابيمسحش ولا بيغيّر أي بيانات موجودة. بيصلح دالة، وبيضيف صلاحيتين للمستر بس.

-- 1) تفعيل الكود: الطالب اللي اشتراكه خلص كان بيتقاله «أنت مشترك بالفعل» ومايعرفش يجدد.
--    دلوقتي بيتجدد مكانه. ومدة صفر معناها من غير نهاية، والفاتورة بتتسجل بنوع الطالب الحقيقي.
create or replace function public.redeem_subscription_code(p_code text, p_course_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare s students%rowtype; k subscription_codes%rowtype; v_price numeric; v_end timestamptz; v_row bigint; v_num int; v_amount numeric;
begin
  select * into s from students where auth_id = auth.uid() for update;
  if s.id is null then return jsonb_build_object('success', false, 'error', 'الطالب غير موجود'); end if;
  if coalesce(s.is_blocked, false) then return jsonb_build_object('success', false, 'error', 'الحساب موقوف، كلّم المستر'); end if;

  -- قفل الكود عشان مايتستخدمش مرتين في نفس اللحظة
  select * into k from subscription_codes where code = p_code and status = 'active' for update;
  if k.id is null then return jsonb_build_object('success', false, 'error', 'كود غير صحيح أو مستخدم من قبل'); end if;
  if k.course_id <> p_course_id then return jsonb_build_object('success', false, 'error', 'هذا الكود لا يخص هذا الكورس'); end if;

  if exists (select 1 from student_courses where student_id = s.id and course_id = p_course_id and active and (expires_at is null or expires_at > now())) then
    return jsonb_build_object('success', false, 'error', 'أنت مشترك بالفعل في هذا الكورس');
  end if;

  v_end := case when k.duration_days > 0 then now() + make_interval(days => k.duration_days) end;

  -- اشتراك قديم خلص؟ يتجدد مكانه
  select id into v_row from student_courses where student_id = s.id and course_id = p_course_id order by id desc limit 1;
  if v_row is null then
    insert into student_courses (student_id, course_id, active, subscription_type, expires_at) values (s.id, p_course_id, true, 'كود اشتراك', v_end);
  else
    update student_courses set active = true, subscription_type = 'كود اشتراك', expires_at = v_end where id = v_row;
  end if;

  update subscription_codes set status = 'used', student_id = s.id, used_at = now(), expires_at = v_end where id = k.id;

  -- الفاتورة. لو مانفعتش، الاشتراك يفضل شغال
  select price into v_price from courses where id = p_course_id;
  v_amount := coalesce(k.amount, v_price, 0);
  if v_amount > 0 then
    begin
      perform pg_advisory_xact_lock(hashtext('invoice_number'));
      select coalesce(max(substring(invoice_number from 5)::int), 0) + 1 into v_num from subscription_payments where invoice_number ~ '^INV-[0-9]{1,8}$';
      insert into subscription_payments (student_id, course_id, invoice_number, student_type, subscription_type, amount, payment_method, payment_status, payment_verified_at, subscription_start_date, subscription_end_date, subscription_code, notes)
      values (s.id, p_course_id, 'INV-' || lpad(v_num::text, 5, '0'), case when s.type = 'center' then 'center' else 'online' end, 'monthly', v_amount, 'vodafone_cash', 'verified', now(), current_date, coalesce(v_end::date, current_date + 3650), k.code, 'تم التفعيل تلقائيًا عبر كود الاشتراك');
    exception when others then null;
    end;
  end if;

  return jsonb_build_object('success', true, 'expires_at', v_end);
end $function$;
revoke all on function public.redeem_subscription_code(text, uuid) from public, anon;
grant execute on function public.redeem_subscription_code(text, uuid) to authenticated, service_role;

-- 2) المستر يقدر يعدّل الإشعار أو يوقف الشريط بعد ما يتبعت (كان بيتحفظ شكلًا ومابيتغيرش حاجة)
drop policy if exists notifications_update_instructor on public.notifications;
create policy notifications_update_instructor on public.notifications for update to authenticated using (is_instructor()) with check (is_instructor());

-- 3) المستر يشوف كام طالب فتح الإشعار (قراءة بس)
drop policy if exists notification_reads_select_instructor on public.notification_reads;
create policy notification_reads_select_instructor on public.notification_reads for select to authenticated using (is_instructor());
