# خصم وحدات MADA AI — التشخيص وخطة التفعيل (2026-12-17)

## سبب عدم الخصم (مثبت من الكود)

نظامان متوازيان لا يلتقيان:

1. **خادم المحادثة** `api/ai/[action].js` يخصم فقط حصة رسائل يومية في Neon
   (`ai_usage.requests`، افتراضي 30/يوم) عبر `takeQuota`، ولا يمس رصيد
   وحدات الخطة إطلاقًا.
2. **رصيد الوحدات** يعيش في Supabase: الخطط `ai_plans`، حزم الشحن
   `ai_topup_packs`، حالة المستخدم عبر RPC `ai_my_state` (تعيد
   `credits/cap/unlimited/plan_id/renews_at`)، والشراء عبر `ai_buy_pack` و
   `ai_subscribe_plan` من `src/js/01c-subscriptions.js`.
3. مقتطف الخصم `docs/ai-route-snippet.js` (استدعاء `ai_consume` بمفتاح
   service role) لم يكن موصّلًا بالخادم، وحزمة `@supabase/supabase-js` غير
   موجودة في `package.json`، ومفتاح `SUPABASE_SERVICE_ROLE_KEY` غير موجود
   في متغيرات Vercel (المفحوصة: anon فقط). النتيجة: الرصيد المدفوع بالنقاط
   لا ينقص أبدًا بالمحادثة.

## ما نُفّذ في الكود (دون قاعدة بيانات أو مفاتيح جديدة)

- `consumeCredits()` في `api/ai/[action].js`: المسار الأساسي Edge Function
  باسم `mada-ai-credit` (`supabase/functions/mada-ai-credit/index.ts`)، حيث
  يحقن Supabase متغيرات `SUPABASE_URL` و`SUPABASE_ANON_KEY` و
  `SUPABASE_SERVICE_ROLE_KEY` تلقائيًا داخل الدالة — المفتاح لا يُنسخ إلى
  Vercel أبدًا. خادم المحادثة يمرّر توكن المستخدم نفسه ومفتاح anon الموجود
  أصلًا، والدالة تتحقق من التوكن وتستخرج الهوية منه وتستدعي
  `ai_consume`/`ai_refund` لهذه الهوية فقط (الجسم لا يسمّي مستخدمًا)، بعدد
  وحدات محدود (1–100). إن وُجد `SUPABASE_SERVICE_ROLE_KEY` في Vercel رغم ذلك
  يُستخدم مسار RPC المباشر القديم. عدد الوحدات من
  `app_settings.subs_config.msg_cost` (كاش 60 ثانية، مسار المفتاح المباشر)
  أو `AI_MSG_COST` أو 1.
- نفاد الرصيد/الاستخدام العادل: رد 402 `insufficient_ai_credits` /
  `fair_use_exceeded` قبل أي نداء لمزوّد، مع ردّ حصة اليوم المحجوزة.
  الواجهة تفتح نافذة الشحن عند `insufficient_ai_credits` (موجود أصلًا).
- فشل المزوّد بعد الخصم: `refundCredits()` يستدعي `ai_refund(p_user,
  p_units)` best-effort، وردّ حصة اليوم كما كان.
- حدث `done` يحمل `credits:{charged,balance,unlimited}`، والواجهة تحدّث
  عدّاد الرصيد بعد كل رد (`madaSubs.refresh()` موجود أصلًا).
- قبل نشر الـEdge Function: الاستدعاء يرد 404 فيُتخطى الخصم بهدوء ولا
  تتعطل المحادثة. بعد نشرها يعمل الخصم فورًا دون أي مفتاح في Vercel.
- يشمل المسارين: المحادثة و`assist`/`psum` (تلخيص/كتابة/شرح...).

## ما ينتظر اعتماد المستخدم (قاعدة بيانات + مفتاح)

1. **التحقق في Supabase** من وجود `ai_consume(p_user uuid, p_units int)`
   وسلوكه: خصم ذري من `user_ai_state.credits`، احترام `unlimited`،
   إعادة شحن `refill`، ورفع خطأ يحتوي `insufficient_ai_credits` عند النفاد.
   وإنشاء `ai_refund(p_user uuid, p_units int)` إن لم يوجد (ردّ بلا تجاوز
   السقف `cap`).
2. **الصلاحيات**: `revoke execute ... from anon, authenticated;`
   و`grant execute ... to service_role;` للدالتين — حتى لا يستطيع أي
   مستخدم مسجّل خصم رصيد غيره بتمرير `p_user` آخر (خطر قائم إن كانت
   الدالة قابلة للتنفيذ من `authenticated` كما حذّر تدقيق Advisors).
3. **Idempotency**: الأفضل إضافة `p_idem text` وسجل
   `ai_credit_ledger(idem unique, user_id, units, kind, created_at)` حتى
   لا يخصم إعادة إرسال الشبكة مرتين؛ يتطلب تعديل توقيع الدالة والكود معًا.
   حتى ذلك الحين الحماية الحالية: طلب واحد متزامن لكل مستخدم في المحادثة
   (`inFlight`)، لكن إعادة المحاولة بعد نجاح الخصم وفشل الشبكة قد تخصم
   مرتين — يجب حسمه قبل الاعتماد التجاري.
4. **النشر**: نشر Edge Function باسم `mada-ai-credit` من لوحة Supabase
   (Edge Functions ← Deploy a new function ← لصق
   `supabase/functions/mada-ai-credit/index.ts`) أو بـSupabase CLI:
   `supabase functions deploy mada-ai-credit`. لا مفتاح يُنقل إلى Vercel؛
   المتغيرات محقونة تلقائيًا داخل الدالة.
5. **قرار منتج**: قيمة `msg_cost` (وحدات لكل رسالة) وهل تختلف للوضع
   العميق/المساعد، وهل تبقى حصة اليوم المجانية بجانب الخصم أم تُستبدل.

## اختبارات القبول بعد التفعيل

- مستخدم برصيد معروف يرسل رسالة: ينقص الرصيد بالمقدار المعلن مرة واحدة،
  والعدّاد في الواجهة يتحدث بعد الرد.
- رصيد صفر: منع قبل نداء المزوّد، رسالة نفاد + فتح الشحن، لا خصم حصة يوم.
- فشل مزوّد بعد الخصم: الرصيد يعود كما كان (`ai_refund`) وحصة اليوم تُرد.
- خطة غير محدودة: لا خصم، مع حد استخدام عادل إن وُجد.
- محاولة خصم رصيد مستخدم آخر من حساب مسجّل: مرفوضة (صلاحيات).
- إعادة إرسال نفس الطلب: خصم واحد فقط (بعد Idempotency).
