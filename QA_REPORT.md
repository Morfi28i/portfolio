# QA Report: البورتفوليو (Morfi)

- **اتعمل:** 2026-12-12، على commit `b655ab4` (فيه كارت معمل الفيزياء).
- **اتختبر على:** localhost:5318 + الموقع اللايف https://morfi28i.github.io/portfolio/
- **مش داخل في الفحص:** `web-designs.html` و `assets/web/hd/`، لأنهم ملفات محلية مش مترفعة.
- **الأدوات:** Playwright (Chromium) و axe-core 4 و Lighthouse 12.

---

## ✅ بعد التصليح (2026-12-12)

**QA: ‏35 ✓ / 0 ✗ / 2 تحذير / 1 مش متختبر**، بعد ما كانت 25 / 7 / 5 / 1. **Lighthouse mobile (لوكال): Perf ‏79** (كانت 65 لايف)، و CLS ‏0.016، و Best practices و SEO ‏100.

- **F‑01:** فيه قفل 2 ثانية بعد الإرسال، فالدوسة التانية مش بتفتح واتساب تاني.
- **F‑02:** `maxlength=1000`. اللينك بقى أقل من حوالي 6 آلاف حرف حتى لو كله عربي.
- **F‑03:** `aria-invalid` + `aria-describedby="formNote"`، والـ note بقت `role=status` وبتقول الخانات الناقصة بلغة الصفحة (كلمة مترجمة `form.missing` × 3 لغات).
- **F‑04:** أزرار الفيديو وصور المواقع بقوا من غير aria-label. الاسم هو النص الظاهر، وقبله «Play:» أو اسم الموقع كنص مخفي.
- **F‑05:** contrast في الوضع الفاتح لـ `.clip-cat` و `.clip-desc` و `.bx-cat`.
- **F‑06:** canonical و og:url و twitter card و JSON-LD (Person)، و `robots.txt` و `sitemap.xml`. ملحوظة: جوجل بيقرا robots.txt من جذر الدومين بس، فالـ sitemap يتضاف يدوي في Search Console.
- **F‑07:** WebP + `srcset` لصور المواقع وصورتك (أصغر 3–4 مرات)، ونسخ 360px لكروت الفيديو. الـ JPG فضلت fallback، وفضلت كمان لـ og:image.
- **F‑08:** خطوط Google بقت مش بتوقف الرسم. و `main.js` بيستنى الخطوط فعلًا (`fontsReady`) قبل ما يقيس الحروف بتاعة الـ wordmark والـ ruler.
- **F‑09:** أزرار اللغة 44×44 (و 30×48 على الشاشات اللي أقل من 380px عشان زرار القائمة مايخرجش برا).
- **F‑11 و F‑12:** التست بقى يفرّق: overflow اليوزر مايقدرش يعمل له scroll مش بيتحسب، والـ underline الملوّن بيتحسب focus.
- **أهداف اللمس (جولة تانية):** على الموبايل بالتاتش، لينكات الفوتر والسوشيال والـ chips وزرار الـ grade بقوا 44px، وأزرار اللغة 44px من 341px وطالع. بقى 0 عنصر أقل من 44px، ما عدا لينك «Morfi» جوه جملة الكريدت (مستثنى). ومع الماوس، أقل حاجة 24px.
- **QA النهائي: ‏36 ✓ / 0 ✗.**
- **اللي فاضل:** فيسبوك بيرجّع 400 للبوت (افتحه بإيدك تتأكد)، ولينك «Morfi» جوه جملة الكريدت (مستثنى في WCAG لأنه inline)، و Firefox/WebKit.

---

## 1) الخلاصة (التقرير الأصلي قبل التصليح)

**التقييم: 8 / 10. Go.** مفيش ولا مشكلة Critical أو High.

الموقع ثابت:
- مفيش JavaScript errors.
- اللغات التلاتة كاملة: 194 مفتاح ترجمة موجودين في EN و AR و ES.
- العربي بيتحوّل RTL صح، واختيار اللغة بيتحفظ.
- الـ theme بيتحفظ.
- الفورم بيرفض الخانات الفاضية، وبيوصّل العربي والإيموجي سليمين لرسالة الواتساب.
- مفيش كود شغّال على الفاضي في الخلفية، وكل لينك برا فيه `noopener`.

**أخطر 5:**
1. **F‑01:** دوسة مرتين على «إرسال» بتفتح الواتساب مرتين.
2. **F‑07 / F‑08:** الصور تقيلة وأكبر من مقاسها، والخطوط بتوقف الرسم. على الموبايل: Perf 65 و LCP 4.9s.
3. **F‑03:** أخطاء الفورم مش بتتقال للـ screen reader.
4. **F‑04:** أزرار الفيديوهات اسمها المسموع مش زي اللي مكتوب عليها.
5. **F‑05:** contrast ضعيف لتصنيفات الفيديو في الوضع الفاتح.

## 2) Scorecard

| Phase | الحالة | Score | مشاكل |
|---|---|---|---|
| 0 Recon | ✅ | — | صفحة واحدة static، و `main.js` و `i18n.js` من غير build |
| 1 Build & static | ✅ | 9 | 0 |
| 2 Functional | ✅ | 9 | 0 |
| 3 Forms | ⚠️ | 7 | 2 (دوسة مرتين، رسالة طويلة) |
| 4 Auth | N/A | — | مفيش حسابات |
| 5 Security | ✅ | 9 | 0 (الفورم مش بيحط حاجة في HTML، والرسالة بتروح في URL بس) |
| 6 API | N/A | — | مفيش backend، الفورم بيفتح wa.me |
| 7 UI | ✅ | 9 | 0 |
| 8 Responsive | ✅ | 8 | 1 (tap targets) + Firefox/WebKit متختبروش |
| 9 Accessibility | ⚠️ | 7 | 3 |
| 10 i18n / RTL | ✅ | 10 | 0 |
| 11 Performance | ⚠️ | 6 | 2 |
| 12 Resilience | ✅ | 9 | 0 |
| 13 SEO & sharing | ⚠️ | 7 | 1 |
| 14 Data | ✅ | 10 | 0 |
| 16 Regression | ✅ | — | `tests/qa-audit/` |

## 3) Findings

| ID | المشكلة | Phase | Severity | المكان | إزاي تتكرر | المتوقع / اللي حصل | الدليل | التصليح | Effort |
|---|---|---|---|---|---|---|---|---|---|
| **F‑01** | دوسة مرتين على «إرسال» = تابين واتساب | 3 | Medium | `main.js:565-609` (مفيش حاجة بتمنع الإرسال وهو شغّال) | املا الفورم ← دوس إرسال مرتين بسرعة | المتوقع: تاب واحد. اللي حصل: اتفتحوا 2 | `tests/qa-audit/results-portfolio/run.log` | `if (form.classList.contains('rendering')) return;` في أول الـ handler، أو `disabled` للزرار لمدة 1.6 ثانية | S |
| **F‑02** | رسالة طويلة جدًا بتعمل لينك wa.me طوله 66 ألف حرف | 3 | Low | `textarea[name=message]` مفيهاش `maxlength` | الصق نص طويل ← إرسال | الموبايلات وواتساب بيقصّوا اللينكات الطويلة، فالرسالة ممكن متوصلش | run.log | `maxlength="1500"` + عدّاد حروف | S |
| **F‑03** | أخطاء الفورم مش بتتقال للـ screen reader | 9 | Medium | `main.js:570-575` (بيضيف class `invalid` بس) | Tab ← إرسال وهو فاضي | المتوقع: «الاسم مطلوب» تتقال. اللي حصل: الـ focus بيروح للخانة من غير ما يقول السبب | run.log (9-a11y) | `aria-invalid="true"` + رسالة جنب الخانة بـ `aria-describedby`، و `role="alert"` على `.form-note` | S |
| **F‑04** | `label-content-name-mismatch` في 9 أزرار فيديو | 9 | Medium | `button[data-video]` | axe | اللي بيستخدم التحكم بالصوت بيقول اللي شايفه ومش بيشتغل | `results-portfolio/results.json` | خلّي الـ `aria-label` يبدأ بعنوان الفيديو الظاهر | S |
| **F‑05** | contrast ضعيف في الوضع الفاتح لتصنيفات الفيديو (6 عناصر) | 9 | Medium | `span[data-i18n="videos.v*.cat"]` | axe، theme فاتح | المتوقع: 4.5:1 | results.json | غمّق لونهم في `[data-theme=light]` | S |
| **F‑06** | ناقص canonical و og:url و twitter:card و JSON-LD، و robots.txt و sitemap.xml مش موجودين (404) | 13 | Low | `index.html` `<head>` | curl | اللينك على واتساب وتويتر بيظهر بس من غير بيانات كاملة، والبحث مالوش sitemap | run.log | ضيف التاجات والملفين (زي اللي اتعمل في معمل الفيزياء) | S |
| **F‑07** | صور تقيلة: JPG أكبر من مقاس العرض | 11 | Medium | `assets/web/capital-page.jpg`، `assets/work/*.jpg` | Lighthouse | توفير متوقع 430–570KB؛ الصفحة كلها 946KB | `results-portfolio/lh-live-*.json` | نسخ WebP/AVIF بـ `srcset` على مقاسات العرض | M |
| **F‑08** | Google Fonts CSS بيوقف الرسم | 11 | Medium | `index.html` `<link>` الخطوط | Lighthouse mobile | تقدير ~2.9s على الموبايل؛ LCP 4.9s | lh json | `preload` للـ CSS + `media=print onload` أو استضافة الخطوط | S |
| **F‑09** | أهداف لمس ضيقة | 8 | Low | أزرار اللغة EN/ع/ES ‏(21×48)، ومربعات اختيار الفورم | 375px | المطلوب 24 كحد أدنى والأحسن 44 | run.log | `min-width: 44px` للأزرار | S |
| F‑10 | لينك فيسبوك بيرجّع 400 للفحص الآلي | 13 | Info (**UNVERIFIED**) | footer / contact | — | فيسبوك بيقفل البوتات؛ افتحه بإيدك تتأكد | run.log | — | — |
| F‑11 | الـ reel أعرض من الشاشة بـ 6px على الموبايل | 8 | Info | `.reel-track` | — | الصفحة نفسها مش بتعمل scroll ‏(`body{overflow:clip}`، و scrollX فضل 0)، فمش مشكلة | فحص يدوي | — | — |
| F‑12 | خانة الاسم مش ظاهر عليها focus ring | 9 | Info | `.ffield input:focus` | Tab | فيه خط ملوّن تحتها بدل الـ outline، وده كفاية | `styles.css:637` | — | — |

## 4) Quick wins

F‑01، F‑02، F‑03، F‑04، F‑05، F‑06، F‑08، F‑09.

## 5) ترتيب التصليح

1. **F‑01:** دوسة مرتين، دقيقة واحدة.
2. **F‑03 + F‑04 + F‑05:** accessibility.
3. **F‑07 + F‑08:** السرعة. الصور هي الفرق الأكبر.
4. **F‑06:** SEO والمشاركة.
5. **F‑02 + F‑09.**

## 6) اللي ماتختبرش

- **Firefox و WebKit (Safari):** مش متسطبين، مستني موافقتك.
- **إرسال حقيقي للواتساب:** اتعمل اعتراض لـ `window.open` في التست، فمفيش رسالة اتبعتت.
- **Screen reader حقيقي وموبايل فعلي.**
- **فيديوهات الـ embeds** (YouTube): متختبرش تشغيلها.

## 7) إعادة التشغيل

```bash
node tests/qa-audit/portfolio.mjs       # 38 check على localhost:5318، النتايج في tests/qa-audit/results-portfolio/
```

تفاصيل الإعداد في `tests/qa-audit/README.md`.
