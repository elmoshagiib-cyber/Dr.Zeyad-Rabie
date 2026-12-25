# البث المباشر: خطوات التشغيل

الفيديو على يوتيوب، والتعليقات والحضور على قاعدة بيانات المنصة. مفيش أي حاجة هنا بفلوس.

## 1) قاعدة البيانات (لازم)
شغّل `supabase/live.sql` مرة واحدة من SQL Editor في Supabase. مابيمسحش أي حاجة موجودة.

## 2) الربط التلقائي بيوتيوب (اختياري، ومن غيره الرابط بيتحط بالإيد)
1. افتح https://console.cloud.google.com بحساب جوجل، واعمل مشروع جديد. مش محتاج تحط فيزا.
2. من **APIs & Services > Library** فعّل **YouTube Data API v3**.
3. من **OAuth consent screen** (اسمها كمان Google Auth Platform):
   - النوع **External**، واكتب اسم المنصة وإيميلك.
   - في **Data Access** ضيف الصلاحية `https://www.googleapis.com/auth/youtube`.
   - في **Audience** دوس **Publish app** وخليه **In production**. لو فضل Testing الربط بيقع كل 7 أيام. مش محتاج تبعته للمراجعة، بس هتظهر صفحة تحذير وقت الربط: دوس Advanced وبعدها Go to.
4. من **Clients** اعمل **OAuth client ID** نوعه **Web application**، وفي **Authorized redirect URIs** حط بالحرف:
   `https://admin.zeyadrabie.com/api/youtube`
5. في Vercel > المشروع > Settings > Environment Variables ضيف لـ Production:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   وبعدها اعمل Redeploy.
6. من لوحة المستر: **البث المباشر > تجهيز البث > اربط القناة**، بالحساب اللي عليه القناة.

حد يوتيوب المجاني 10,000 نقطة في اليوم. إنشاء الحصة حوالي 150، وساعة بث حوالي 550.

## البداية التلقائية
مع الربط، المنصة هي اللي بتبدأ كل حصة في ميعادها لو OBS بيبعت (أو بزرار «ابدأ الحصة»). يعني المستر يفتح OBS بدري براحته ومحدش بيشوفه، وفتح OBS مابيبدأش حصة تانية بالغلط.

## 3) الموزّع اللحظي (اختياري، للحصص الكبيرة)
غرفة صغيرة على Cloudflare بتوصّل التعليقات لكل الطلاب في نفس اللحظة. مجاني من غير فيزا.
```
cd live-hub
npx wrangler@latest login
npx wrangler@latest deploy
```
هيطلعلك عنوان زي `https://alkemiaei-live.xxxx.workers.dev`. حطه في **تجهيز البث > عنوان الموزّع**.

## عايز مزوّد بث غير يوتيوب بعدين؟
- السيرفر: ملف جديد في `api/_lib` بنفس شكل `Provider` في `provider.ts`، وضيفه في `PROVIDERS`.
- المشغل: ضيفه في `PLAYERS` في `src/features/live/player.tsx`.
- عمود `provider` في الجدول موجود، ومفيش أي جدول محتاج يتغير.
