# تسجيل الدخول باستخدام Google في MADA

زر «المتابعة باستخدام Google» موجود في واجهة تسجيل الدخول وإنشاء الحساب، ويستدعي
`supabase.auth.signInWithOAuth({ provider: "google" })` مع `prompt=select_account`
حتى يستطيع المستخدم اختيار حساب Google. تسجيل الدخول بالبريد وكلمة المرور يبقى كما هو.

لن يعمل الزر فعليًا قبل إتمام الإعداد الخارجي التالي مرة واحدة. إذا ضغطه المستخدم قبل
التفعيل، تعرض الواجهة أن دخول Google غير مفعّل وتتركه يكمل بالبريد.

## القيم الخاصة بـMADA

- موقع الإنتاج: `https://mada-control.vercel.app`
- رابط عودة التطبيق الذي يرسله الكود (`redirectTo`): `https://mada-control.vercel.app/`
- رابط Callback الخاص بـSupabase الذي يوضع في Google Cloud:
  `https://zofzvmlnqovhqeymeabo.supabase.co/auth/v1/callback`

لا تخلط بين الرابطين: Google يعود إلى Supabase أولًا، ثم Supabase يعيد المستخدم إلى MADA.

## 1) Google Cloud / Google Auth Platform

1. افتح [Google Cloud Console](https://console.cloud.google.com/) واختر مشروع MADA أو أنشئ مشروعًا له.
2. افتح **Google Auth Platform** وأكمل:
   - **Branding**: اسم التطبيق `MADA` وشعار المنصة وبريد الدعم وروابط الخصوصية والشروط إن طلبتها الشاشة.
   - **Audience**: اختر **External** لعموم المستخدمين. إذا بقي التطبيق في وضع الاختبار، أضف حسابات الاختبار أو انشر التطبيق قبل الإطلاق العام.
   - **Data Access (Scopes)**: أبقِ النطاقات الدنيا فقط: `openid` و`.../auth/userinfo.email` و`.../auth/userinfo.profile`. لا تضف نطاقات حساسة لا تحتاجها المنصة.
3. افتح **Clients** ثم **Create client** واختر **Web application**.
4. في **Authorized JavaScript origins** أضف أصل الموقع فقط، بلا مسار:
   - `https://mada-control.vercel.app`
   - للتطوير المحلي فقط عند الحاجة: `http://localhost:<port>` مع استبدال `<port>` بمنفذ الخادم الفعلي، واحذفه من عميل الإنتاج أو استخدم عميلًا منفصلًا للتطوير.
5. في **Authorized redirect URIs** أضف رابط Supabase Callback حرفيًا:
   - `https://zofzvmlnqovhqeymeabo.supabase.co/auth/v1/callback`
6. اضغط **Create** واحتفظ بـ**Client ID** و**Client Secret** لإدخالهما في Supabase فقط.

## 2) Supabase

1. افتح مشروع MADA في [Supabase Dashboard](https://supabase.com/dashboard/).
2. اذهب إلى **Authentication → Providers → Google**.
3. فعّل **Enable Sign in with Google**.
4. الصق **Client ID** و**Client Secret** القادمين من عميل الويب في Google Cloud، ثم احفظ.
   - لا تضع Client Secret في الكود أو GitHub أو Vercel أو المحادثة؛ مكانه إعداد المزوّد داخل Supabase فقط.
5. اذهب إلى **Authentication → URL Configuration**:
   - **Site URL**: `https://mada-control.vercel.app`
   - **Redirect URLs**: أضف `https://mada-control.vercel.app/`
   - للتطوير المحلي عند الحاجة أضف عنوان الخادم المحلي الكامل الذي تستخدمه فعليًا، مثل `http://localhost:<port>/`.
   - لمعاينات Vercel أضف فقط روابط المعاينة الموثوقة التي تختبرها فعلًا؛ لا تستخدم Wildcard واسعًا في الإنتاج.
6. احفظ الإعدادات وانتظر انتشار إعدادات Google قليلًا إن لم تعمل فورًا.

## 3) اختبار القبول

1. افتح MADA في نافذة خاصة وسجّل الخروج إن لزم.
2. اضغط **المتابعة باستخدام Google** واختر حسابًا.
3. تأكد أن العودة إلى `https://mada-control.vercel.app/` تفتح المنصة مسجلًا دون بقاء خطأ في الرابط.
4. جرّب الإلغاء من شاشة Google: يجب أن تعود رسالة عربية واضحة ويبقى الدخول بالبريد متاحًا.
5. جرّب حساب Google جديدًا على المنصة: يجب أن يُنشأ ملف MADA تلقائيًا من الاسم، مع اسم مستخدم مولّد وصورة Google عند توفرها.
6. جرّب حسابًا موجودًا بالبريد نفسه: تحقق من سلوك ربط الهوية في مشروع Supabase قبل الإعلان، ولا تفترض دمج حسابين منفصلين تلقائيًا إذا ظهر حساب مختلف؛ عندها يلزم قرار/إجراء إداري للدمج.
7. تأكد أن الدخول بالبريد وكلمة المرور وإنشاء الحساب واستعادة كلمة المرور ما زالت تعمل.

## أخطاء شائعة

- **`redirect_uri_mismatch`**: رابط Callback في Google Cloud لا يطابق رابط Supabase حرفيًا، أو وُضع رابط MADA بدل رابط Supabase.
- **العودة إلى Site URL بدل رابط الاختبار**: رابط `redirectTo` غير موجود في **Redirect URLs** داخل Supabase.
- **المزوّد غير مفعّل**: Google غير مفعّل في Supabase أو لم يُحفظ Client ID/Secret.
- **حساب غير مسموح في الاختبار**: جمهور Google ما زال في وضع الاختبار والحساب ليس ضمن Test users.
- **شاشة موافقة تحمل معرّف Supabase**: أكمل Branding/التحقق في Google Auth Platform، أو استخدم نطاقًا مخصصًا لـSupabase لاحقًا.

المرجع الرسمي: [Supabase — Sign in with Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
