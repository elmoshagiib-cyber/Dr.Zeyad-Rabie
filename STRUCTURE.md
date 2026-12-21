# هيكل المشروع — منصة مستر زياد ربيع

كل جزء في المنصة ليه فولدر لوحده جوه `src/features`، وجواه صفحاته والكومبوننتس الخاصة بيه.
اللي بيتستخدم في أكتر من جزء بيفضل في `src/components` و `src/lib`.

```
src/
├── main.tsx                  ← نقطة البداية
├── App.tsx                   ← كل الـ Routes + زرار وضع الصيانة (MAINTENANCE_MODE)
├── index.css
│
├── features/                 ← كل جزء من المنصة في مكان واحد
│   ├── maintenance/          ← صفحة الصيانة / قريبًا
│   ├── home/pages/           ← الصفحة الرئيسية، المراحل، الكورسات، تفاصيل الكورس
│   ├── auth/
│   │   ├── pages/            ← تسجيل الدخول، التسجيل، دخول الستاف، استرجاع الباسورد
│   │   └── components/       ← HeroSection (صورة صفحات الدخول)
│   ├── student/
│   │   ├── pages/            ← كل صفحات داش بورد الطالب
│   │   └── layout/           ← سايدبار ولاي آوت الطالب
│   ├── instructor/           ← داش بورد المدرس
│   │   ├── pages/            ← كل صفحات المدرس (الكورسات، الطلاب، التقارير، الأكواد...)
│   │   ├── layout/           ← سايدبار ولاي آوت المدرس
│   │   └── components/edit-course/  ← أجزاء صفحة تعديل الكورس
│   ├── parent/pages/         ← داش بورد ولي الأمر
│   └── leaderboard/          ← لوحة الشرف (الصفحة + الكارت)
│
├── components/               ← حاجات مشتركة بين كل الأجزاء
│   ├── ui/                   ← Button, Card, Input, Badge, Avatar...
│   └── layout/               ← Navbar, Footer, ScrollReveal + navbar/
│
├── context/                  ← AppContext, ThemeContext, PageTransitionContext
├── hooks/                    ← useVisitTracker
├── lib/                      ← supabase, r2, cn, utils, courseCategories
├── data/                     ← mockData
│
└── _unused/                  ← ملفات مش مستخدمة في أي مكان في المنصة
                                (course-builder القديم وغيره) — اتنقلت هنا بدل ما تتمسح.
                                لو اتأكدت إنك مش محتاجها امسح الفولدر كله.

api/                          ← Vercel functions (روابط الفيديو والـ PDF + إشعارات الافتتاح)
public/                       ← الصور والخطوط والأيقونات + push-sw.js
supabase/                     ← ملفات SQL
```

## قواعد بسيطة عشان الترتيب يفضل كده

- **الـ imports** كلها بقت بالشكل `@/...` بدل `../../..`
  مثال: `import { Button } from "@/components/ui/Button";`
  فلو نقلت ملف، مش هتحتاج تعدّل مسارات نسبية معقدة.
- **صفحة جديدة للمدرس؟** → `src/features/instructor/pages/` وضيفها في `App.tsx`.
- **كومبوننت بيستخدمه جزء واحد بس؟** → جوه فولدر الجزء ده (`features/<الجزء>/components/`).
- **كومبوننت بيستخدمه أكتر من جزء؟** → `src/components/`.
