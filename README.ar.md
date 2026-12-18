<p align="center">
  <img src="docs/branding/masthead.svg" width="100%" alt="Navaar · Event planner">
</p>

<p align="center" dir="rtl">
  <strong>Navaar | برنامج الفعالية وحجوزات الحضور</strong><br>
  <span dir="rtl">خطّط ليومك، واحجز مقعدك، واعرف ما تغيّر قبل أن تصل.</span>
</p>

<p align="center">
  <a href="README.md#features"><img src="docs/branding/badge-app.svg" height="24" alt="app: PWA"></a>
  <a href="README.md"><img src="docs/branding/badge-ui.svg" height="24" alt="ui: AR + EN"></a>
  <a href="docs/ARCHITECTURE.md"><img src="docs/branding/badge-stack.svg" height="24" alt="stack: React 18"></a>
  <a href="README.md#single-sign-on"><img src="docs/branding/badge-auth.svg" height="24" alt="auth: Supabase"></a>
  <a href="LICENSE"><img src="docs/branding/badge-code.svg" height="24" alt="code: MIT"></a>
</p>

<p align="center" dir="rtl"><a href="docs/TOUR.md">جولة مصوّرة</a> · <a href="docs/AUTHENTICATION.md">تسجيل الدخول الموحّد</a> · <a href="docs/GETTING-STARTED.md">دليل الاستضافة</a> · <a href="README.md">English</a></p>

<div dir="rtl">

ينشر المنظّم البرنامج مرة واحدة، ويختار كل مشارك الجلسات التي تناسبه. يمكنك متابعة حجوزاتك، ومعرفة موقع الجلسة التالية، وإبراز رمز الحضور عند الباب. يعمل التطبيق بالعربية والإنجليزية ويمكن تثبيته على شاشة الجوال الرئيسية.

<p align="center" dir="ltr">
  <a href="docs/assets/features/today-ar.png"><img src="docs/assets/features/today-ar.png" alt="جدول يومك" width="248"></a>&ensp;
  <a href="docs/assets/features/schedule-program-ar.png"><img src="docs/assets/features/schedule-program-ar.png" alt="استكشاف البرنامج" width="248"></a>&ensp;
  <a href="docs/assets/features/notifications-ar.png"><img src="docs/assets/features/notifications-ar.png" alt="الإشعارات" width="248"></a>
</p>
<p align="center" dir="rtl"><sub><b>1</b> جدول يومك &nbsp; · &nbsp; <b>2</b> استكشاف البرنامج &nbsp; · &nbsp; <b>3</b> الإشعارات</sub></p>

هذه لقطات من التطبيق في المتصفح بمقاس شاشة الجوال، ببيانات مهرجان طباعة افتراضي. اختر أي صورة لعرضها بالحجم الكامل.

## جرّب الفعالية

تحتاج إلى Node.js 22 وnpm فقط لتشغيل المثال محليًا.

<div dir="ltr">

```sh
git clone https://github.com/wa1939/navaar-events.git
cd navaar-events
npm ci
npm run fixtures
```

</div>

[خطتي](http://127.0.0.1:4721/fixtures.html?at=/home&role=guest&lang=ar) · [البرنامج](http://127.0.0.1:4721/fixtures.html?at=/schedule&role=guest&lang=ar) · [لوحة المنظّم](http://127.0.0.1:4721/fixtures.html?at=/admin&role=admin&lang=ar)

قارن جدولك ببرنامج اليوم كاملًا. افتح ورشة «اطبع مجلتك الأولى» وتحقّق من المكان والوقت والمقاعد. تُعاد البيانات التجريبية إلى حالتها الأولى عند إعادة تحميل الصفحة.

## كيف تصل التنبيهات؟

1. افتح أيقونة الجرس، ثم اختر **السماح بالإشعارات** ووافق على طلب المتصفح. على أجهزة iPhone وiPad بنظام 16.4 أو أحدث، أضف الموقع إلى الشاشة الرئيسية من Safari وافتحه منها أولًا.
2. بعد الاشتراك، اختر **إرسال تنبيه تجريبي** من صندوقك. يصل التنبيه إلى أجهزة حسابك المشتركة فقط.
3. لإبلاغ المشاركين بتغيير القاعة، يكتب المنظّم الإعلان بالعربية والإنجليزية ويحدّد الأولوية. **إرسال للجميع** ينشر الإعلان لجميع المشاركين، فلا تستخدمه للاختبار الشخصي.
4. للتذكير بالجلسات قبل بدايتها بربع ساعة، تفحص خدمة مستقلة الجدول كل دقيقة. تعديل موعد الجلسة وحده لا يرسل إعلانًا.

[إعداد الإشعارات واختبارها](docs/NOTIFICATIONS.md) · [مسودة إعلان لم تُرسل](docs/assets/features/phone-admin-notifications-en.png)

## إبداء الاهتمام لا يحجز مقعدًا

<p align="center" dir="ltr">
  <a href="docs/assets/features/phone-admin-queue.png"><img src="docs/assets/features/phone-admin-queue.png" alt="مقعدان محجوزان وشخص ينتظر" width="248"></a>&ensp;
  <a href="docs/assets/features/waitlist.png"><img src="docs/assets/features/waitlist.png" alt="ورشة مكتملة" width="248"></a>&ensp;
  <a href="docs/assets/features/phone-tracks.png"><img src="docs/assets/features/phone-tracks.png" alt="المركز الثاني في قائمة الانتظار" width="248"></a>
</p>
<p align="center" dir="rtl"><sub><b>1</b> مقعدان محجوزان وشخص ينتظر &nbsp; · &nbsp; <b>2</b> ورشة مكتملة &nbsp; · &nbsp; <b>3</b> المركز الثاني في قائمة الانتظار</sub></p>

إذا كانت المقاعد محدودة، استخدم خيار الحجز وتحقّق من حالته. في المثال، انضم شخص قبلك إلى قائمة الانتظار، لذا يظهر ترتيبك الثاني. تبدأ كل تجربة ببيانات مستقلة. عند تبديل مسارين متزامنين، راجع الحجز الجديد قبل المتابعة.

- **للمشارك:** اطّلع على تعليمات اليوم، والمساحة المخصّصة لك، والتذاكر، وحجوزات الطعام. ابحث عن المشاركين وفريق الدعم، وسجّل في المسابقات وقيّم تجربتك.
- **للمنظّم:** اضبط الجلسات والسعة، وراجع قوائم الحضور والانتظار، وسجّل الحضور بالرمز، ووزّع المستندات والمساحات وتابع التقييمات.

## تسجيل الدخول الموحّد

يدعم التطبيق Google وMicrosoft ومزوّدي OpenID Connect. لا يدعم SAML. يبدأ الحساب الجديد بصفة ضيف، وتُمنح صلاحيات التنظيم على حدة.

<p align="center" dir="ltr">
  <a href="docs/assets/features/login-ar.png"><img src="docs/assets/features/login-ar.png" alt="الدخول بالبريد" width="248"></a>&ensp;
  <a href="docs/assets/features/sso-mixed-ar-360.png"><img src="docs/assets/features/sso-mixed-ar-360.png" alt="خيارات الدخول" width="248"></a>&ensp;
  <a href="docs/assets/features/sso-only-ar-360.png"><img src="docs/assets/features/sso-only-ar-360.png" alt="الدخول بحساب Microsoft فقط" width="248"></a>
</p>
<p align="center" dir="rtl"><sub><b>1</b> الدخول بالبريد &nbsp; · &nbsp; <b>2</b> خيارات الدخول &nbsp; · &nbsp; <b>3</b> الدخول بحساب Microsoft فقط</sub></p>

مثال على تفعيل الدخول بحساب Microsoft مع إبقاء خيار البريد وكلمة المرور:

<div dir="ltr">

```dotenv
VITE_AUTH_PROVIDERS=azure
VITE_AUTH_SCOPES="openid email profile"
VITE_AUTH_PASSWORD_DISABLED=false
```

</div>

فعّل المزوّد في Supabase أولًا، ثم أضف القيم إلى `.env.local` وأعد تشغيل خادم التطوير أو بناء التطبيق. سجّل لدى Microsoft عنوان العودة الذي يعرضه Supabase. وفي إعدادات Supabase، أضف عنوان موقعك متبوعًا بالمسار `/auth/callback` إلى قائمة عناوين العودة المسموح بها.

الصور توضح خيارات الدخول فقط. جرّب الدخول بحساب حقيقي في بيئة اختبار قبل إخفاء نموذج كلمة المرور. لا تضع أسرار المزوّد في متغيرات `VITE_`.

[دليل إعداد تسجيل الدخول الموحّد](docs/AUTHENTICATION.md#compare-sign-in-modes) · [اختبار الدخول](docs/AUTHENTICATION.md#verify-a-sign-in)

## الاستضافة والخصوصية

أنشئ مشروع Supabase مستقلًا، وطبّق ترحيلات قاعدة البيانات، واضبط خدمات الخادم قبل دعوة المستخدمين. انسخ `.env.example` إلى `.env.local`، وضع رابط المشروع والمفتاح المخصّص للنشر في إعدادات المتصفح فقط. احتفظ بمفاتيح الخادم في مخزن الأسرار.

خصّص نسخة مستقلة لكل فعالية. طابق تاريخ البداية وعدد الأيام والمنطقة الزمنية في `event_settings` مع ملف `src/config/app.ts`. جرّب إسناد مستند إلى ضيف واحد قبل مشاركة المستندات.

<div dir="ltr">

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

</div>

انشر محتويات `dist/` عبر HTTPS. [دليل الاستضافة](docs/GETTING-STARTED.md) · [الخصائص](docs/FEATURES.md) · [كل الصور](docs/TOUR.md) · [سياسة الأمان](SECURITY.md)

[المساهمة](CONTRIBUTING.md) · [الترخيص](LICENSE) · [العلامة وتراخيص الخطوط](NOTICES.md) · [English](README.md)

تطوير [Waleed Alhamed](https://walhamed.com/)

</div>
