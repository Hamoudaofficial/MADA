# الزجاج السائل في MADA — بحث وتنفيذ (2026-12-17)

المرجع: Liquid Glass في iOS 26 على iPhone. هذه أقرب محاكاة ويب ممكنة، وليست
تطابقًا كاملًا مع محرك iOS الأصلي (لا يوجد على الويب انكسار فيزيائي حقيقي
متكيف مع المحتوى والحركة كما في النظام).

## خلاصة البحث والمصادر

- Apple HIG — Materials: الزجاج السائل طبقة تحكم/تنقل عائمة فوق المحتوى،
  لا يُستخدم في طبقة المحتوى، ويُستخدم باعتدال في أهم العناصر فقط. نوعان:
  Regular (يموّه ويضبط الإضاءة لضمان وضوح النص) وClear (شفاف جدًا فوق
  وسائط غنية مع طبقة تعتيم). يحترم تقليل الشفافية وزيادة التباين.
  https://developer.apple.com/design/human-interface-guidelines/materials
- Apple — Liquid Glass overview وWWDC25 Meet Liquid Glass: مادة ديناميكية
  تجمع بصريات الزجاج والسيولة؛ Lensing ينحني به الضوء عند الحواف، لمعان
  specular، ظلال متكيفة، وانثناء مرن عند اللمس؛ تقليل الحركة يلغي المرونة.
  https://developer.apple.com/documentation/technologyoverviews/liquid-glass
  https://developer.apple.com/videos/play/wwdc2025/219
- تقنية الويب: الأساس العابر للمتصفحات هو tint + `backdrop-filter:
  blur() saturate()` + حافة مضيئة inset + لمعان قطري. الانكسار الحقيقي
  يحتاج SVG `feDisplacementMap` داخل `backdrop-filter: url(#…)`، وهو عمليًا
  Chromium فقط؛ Safari/Firefox يرجعان للزجاج المموّه. `@supports` لا يكفي
  لإثبات رسم الانكسار.
  https://dev.to/vitalbadjo/liquid-glass-css-the-apple-liquid-glass-effect-with-css-only-plus-svg-refraction-1hkd
  https://horizonx.so/blog/liquid-glass-css
- الأداء: كل عنصر backdrop-filter قراءة خلفية وطبقة تركيب مستقلة؛ المساحة
  والعدد والمحتوى المتحرك تحت الزجاج هي التكلفة. القاعدة العملية: سطحان
  أو ثلاثة مموّهة ظاهرة معًا، وشريط زجاجي واحد خلف الأيقونات لا تمويه لكل
  أيقونة. `backdrop-filter` Baseline منذ سبتمبر 2024 (Chrome 76+،
  Firefox 103+، Safari 18+، وقبلها `-webkit-`).
  https://liquidglassdesign.com/blog/liquid-glass-web-performance-fallbacks

## عيوب التنفيذ القديم (بالأدلة)

1. تعارض طبقات: 11-glass-2026 ثم 12 ثم 13 ثم 15-glass-off ثم 16-ios26 ثم
   27-design-system؛ طبقة 16 أعادت تعريف الرموز برمادي iOS فألغت هوية
   MADA السماوية/البنفسجية، وجعلت `.post` مصمتة.
2. الانكسار شبه غائب: كان مقصورًا على Chrome بسطح مكتب ومؤشر دقيق
   (`hover:hover and pointer:fine`)، فلا يظهر على الجوال أصلًا، وبضوضاء
   turbulence مموّجة على السطح كله لا عدسة حواف.
3. تمويه منتشر: 83 تصريح backdrop-filter في ملفات الأنماط، منها كل زر
   أيقونة `.ib`؛ قراءات خلفية كثيرة أثناء التمرير تضر السرعة.
4. لا لمعان specular متحرك مع الإصبع/المؤشر، ولا تشتت لوني عند الحواف.
5. الضغط كان scale بسيطًا بلا مرونة spring واضحة.

## التنفيذ الجديد

- `src/styles/28-liquid-glass.css` طبقة أخيرة موحّدة تتغلب على التعارضات
  دون حذف الملفات القديمة (قابلة للتراجع بحذف سطر الربط).
- تمويه حقيقي محصور في الأسطح العائمة: الشريط السفلي، التبويبات، النوافذ
  `.sh`/`.sb-sh`، التنبيه، ومنتقي الضغط المطوّل (~6 أسطح كحد أقصى ظاهر).
- البطاقات والمنشورات وبطاقات الاشتراكات: مادة مضيئة بتدرج وحافة وspecular
  دون backdrop blur، وفق قاعدة Apple ولحماية أداء التمرير.
- انكسار SVG في Chromium (بما فيه الجوال) على الشريط والتبويبات والتنبيه،
  مع رجوع نظيف للتمويه في Safari/Firefox.
- `src/js/17-liquid-glass.js`: لمعان specular يتبع المؤشر/الإصبع بمتغيرات
  CSS وrAF واحد، ويتوقف مع تقليل الحركة أو إيقاف الزجاج.
- ضغط مرن spring بانضغاط وتمدد، كبسولات عائمة، حواف بتشتت سماوي/بنفسجي.
- احترام `prefers-reduced-motion` و`prefers-reduced-transparency` و
  `prefers-contrast` و`forced-colors`، وfallback مصمت عند غياب الدعم.
- قسم الاشتراكات: hero مضيء بتدرج الهوية وبطاقات زجاجية وأزرار بلمعان علوي.

## التحقق

- `npm run smoke` يثبت ترتيب التحميل (28 أخيرًا) ووجود ملف اللمعان وحدّ
  التمويه في الطبقة الجديدة. الأثر الأدائي تقديري: إلغاء تمويه كل `.ib`
  والبطاقات يقلل قراءات الخلفية من عشرات إلى أسطح عائمة قليلة؛ يلزم قياس
  بصري على Preview قبل الدمج إلى main.
