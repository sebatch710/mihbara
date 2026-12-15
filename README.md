# مِحبرة — من صوت المحاضرة إلى ملخص ذكي (واجهة جديدة)

Flask + SQLite + Groq (Whisper large-v3) + Gemini 3.1 Flash-Lite. الواجهة: HTML/CSS/JS عربية RTL بهوية أكاديمية جديدة.

## الجديد في هذه النسخة
- واجهة احترافية مُعاد تصميمها بالكامل (خط IBM Plex Sans Arabic، وضع ليلي/نهاري، تصميم متجاوب للجوال).
- استعادة كلمة مرور الدكتور: رابط «نسيت كلمة السر؟» في صفحة الدخول ← رمز مؤقت من 6 أرقام يُرسل لبريد الحساب المسجّل (صالح 15 دقيقة، 5 محاولات) ← تعيين كلمة مرور جديدة. الرد عام دائماً فلا يُكشف هل البريد مسجّل. الإرسال الفعلي يحتاج إعداد SMTP (انظر .env.example)؛ وبدونه تظهر ملاحظة أن البريد غير مفعّل ولا يُحفظ أي رمز (للتجربة المحلية: MAIL_OUTBOX=local يسجّل في .data/outbox.log).

## بنية المشروع
```
mihbara/
├── app.py            ├── Procfile        ├── runtime.txt
├── requirements.txt  ├── .env.example    ├── .gitignore
├── templates/  base, index, login, register, dashboard, record, summary (.html)
└── static/  css/style.css · js/main.js · js/recorder.js
```

## تشغيل محلي
```
python -m venv venv && source venv/bin/activate      # ويندوز: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env     # ثم ضع المفاتيح
python app.py            # http://localhost:5000  (الميكروفون يعمل على localhost)
```

## المفاتيح المجانية
- **GROQ_API_KEY**: console.groq.com ← سجّل ← API Keys ← Create API Key (يبدأ بـ gsk_).
- **GEMINI_API_KEY**: aistudio.google.com ← Get API key ← Create API key.
- **ASSEMBLYAI_API_KEY** (اختياري): assemblyai.com ← Dashboard. يُستخدم فقط إن فشل Groq.

## النشر على GitHub
```
git init && git add . && git commit -m "Midad"
git branch -M main
git remote add origin https://github.com/USER/mihbara.git
git push -u origin main
```
تأكد أن `.env` غير مرفوع (موجود في .gitignore).

## النشر على Render
1. render.com ← New ← **Web Service** ← اربط مستودع GitHub.
2. Runtime: Python 3 · Build Command: `pip install -r requirements.txt`
3. **Start Command**: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 1 --threads 4 --timeout 180`
4. Environment Variables: `SECRET_KEY` (نص عشوائي طويل)، `GROQ_API_KEY`، `GEMINI_API_KEY`، و`PYTHON_VERSION=3.11.9` لضمان الإصدار.
5. اضغط Deploy، ثم افتح الرابط (HTTPS مطلوب للميكروفون وتوفره Render).

## النشر على noconfig (مجاني، بلا بطاقة، والبيانات تبقى)
1. noconfig.app ← Start building ← قالب Python + Flask (أو استيراد ZIP).
2. انسخ ملفات المشروع، وضع المفاتيح في Secrets (.env): SECRET_KEY وGROQ_API_KEY وGEMINI_API_KEY، واختيارياً REGISTER_CODE لتقييد إنشاء الحسابات. ملف .env لا يظهر للزوار. ولتقييد المعالجة الصوتية (تفريغ/تلخيص) بحسابات محددة: PROCESS_ALLOWED_EMAILS="a@x.com,b@y.com" (فارغة = متاحة للجميع).
3. التطبيق يستمع على PORT تلقائياً. قاعدة البيانات تحفظ في مجلد .data الذي يبقى محفوظاً أثناء نوم التطبيق.
4. التطبيق المجاني ينام بعد 5 دقائق خمول ويصحو في نحو ثانية، وتظهر عليه شارة noconfig صغيرة.

## ملاحظات مهمة
- حدود حماية مدمجة للنسخة المنشورة: حد يومي للتسجيلات لكل حساب (MAX_TRANSCRIBE_PER_USER_DAY، افتراضي 5) وحد عام (MAX_TRANSCRIBE_GLOBAL_DAY، افتراضي 60)، ورمز دعوة اختياري للتسجيل (REGISTER_CODE)، وكبح محاولات تخمين رموز الطلاب (30 محاولة خاطئة/ساعة لكل جهاز).
- المحاضرات الطويلة تُقسَّم تلقائياً إلى مقاطع ≈10 دقائق عند نهاية الجمل (بتوقيت Whisper إن توفر)، ويُلخَّص كل مقطع على حدة ثم يُبنى الملخص النهائي من ملخصات المقاطع، وتظهر ملخصات المقاطع أسفل الملخص للرجوع إليها. التسجيلات القصيرة (أقل من ~60 كلمة) يُعرض نصها كما هو دون تلخيص مضخّم.
- قرص Render المجاني **مؤقت**: ملف SQLite يُمسح عند كل إعادة نشر أو إعادة تشغيل بعد الخمول. للعرض والمناقشة كافٍ؛ للاستمرار أضف Render Disk مدفوعاً أو ضع `DATABASE_URL` لقاعدة PostgreSQL مجانية (يلزم إضافة `psycopg2-binary` للمتطلبات).
- الخطة المجانية تنام بعد خمول، وأول طلب بعدها يتأخر نحو دقيقة.
- حد الملف 25MB (حد Groq). التسجيل مضغوط على 32kbps فيتسع لنحو ساعة ونصف، وإن زاد فسجّل على أجزاء.
- حدود Groq وGemini المجانية تتغير؛ راجع صفحات الحصص في لوحتيهما.
