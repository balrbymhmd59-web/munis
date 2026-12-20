/* ============================================================
   مونس — طبقة الذكاء (الموديل)
   ------------------------------------------------------------
   • أكتر من مزوّد مجاني (بدون مفاتيح) وبنلف عليهم بالترتيب.
   • بعد كل رد بنعمل «فحص جودة» سريع: لو الرد فيه كلام لاتيني
     وسط العربي، أو مكرر، أو خرج عن الشخصية، أو مش عربي أصلاً،
     بنعتبره تالف ونجرّب مزوّد/موديل تاني.
   • لو كل المحاولات فشلت، بنرجّع أفضل رد وصلنا (لو معقول)،
     وإلا رد بديل قصير من الشخصية نفسها عشان التطبيق مايقفش.
   ============================================================ */

(function () {
  const TIMEOUT_MS = 40000;
  const MAX_ATTEMPTS = 5; // سقف المحاولات عشان الرد مايتأخرش أكتر من اللازم

  // مزوّدات مجانية (OpenAI-compatible) — الترتيب = أولوية الاستخدام
  const PROVIDERS = [
    {
      id: "kilo",
      url: "https://ai-gateway.kilo.ai/api/v1/chat/completions",
      // الترتيب بيتبدّل حسب اختيار الجودة في البروفايل (شوف modelsFor)
      models: [
        "stealth/glyph-cluster",
        "kilo-auto/free",
        "nvidia/nemotron-3.5-super-vl:free",
        "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free"
      ]
    },
    {
      id: "pollinations",
      url: "https://text.pollinations.ai/openai",
      models: ["openai"]
    }
  ];

  // كلمات إنجليزية مسموحة (أسماء تقنيات مالهاش بديل)
  const LATIN_OK = new Set([
    "notes", "ok", "ai", "gpt", "json", "api", "code", "bug", "app", "ui", "ux",
    "html", "css", "js", "python", "java", "php", "sql", "linux", "windows", "mac",
    "iphone", "android", "google", "youtube", "whatsapp", "facebook", "instagram",
    "netflix", "spotify", "github", "figma", "photoshop", "chatgpt", "openai"
  ]);

  /**
   * ترتيب الموديلات حسب اختيار المستخدم:
   * high = أعلى جودة عربي (أبطأ شوية) | fast = أسرع رد (جودة أقل)
   */
  function modelsFor(provider) {
    if (provider.id !== "kilo") return provider.models;
    const profile = (window.MunisStore && window.MunisStore.profile()) || {};
    if (profile.quality === "fast") {
      return [
        "kilo-auto/free",
        "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
        "stealth/glyph-cluster",
        "nvidia/nemotron-3.5-super-vl:free"
      ];
    }
    return provider.models; // الافتراضي: جودة أعلى
  }

  function customProvider() {
    const cfg = (window.MunisStore && window.MunisStore.profile()) || {};
    if (cfg.apiBase && cfg.apiKey && cfg.apiModel) {
      return {
        id: "custom",
        url: cfg.apiBase.replace(/\/+$/, "") + "/chat/completions",
        models: [cfg.apiModel],
        key: cfg.apiKey
      };
    }
    return null;
  }

  /** نداء واحد لمزوّد واحد */
  async function callModel(provider, model, messages, opts) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const headers = { "Content-Type": "application/json" };
      if (provider.key) headers.Authorization = "Bearer " + provider.key;
      const res = await fetch(provider.url, {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model,
          messages,
          temperature: opts.temperature != null ? opts.temperature : 0.85,
          max_tokens: opts.maxTokens || 900,
          presence_penalty: 0.4,
          frequency_penalty: 0.35
        })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const text = data && data.choices && data.choices[0] && data.choices[0].message
        ? String(data.choices[0].message.content || "").trim()
        : "";
      if (!text) throw new Error("empty");
      return text;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * فحص جودة الرد العربي.
   * بيرجّع { score, garbled, reasons }
   * score: أعلى = أحسن. أي رد score <= -1 بنعتبره تالف.
   */
  function checkReply(text) {
    const reasons = [];
    const letters = (text.match(/\p{L}/gu) || []);
    const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
    const ratio = letters.length ? arabic / letters.length : 0;
    const latinWords = (text.match(/[A-Za-z]{2,}/g) || []).filter(
      (w) => !LATIN_OK.has(w.toLowerCase())
    );
    const words = text.split(/\s+/).filter(Boolean);

    // حروف تالفة أو تشفير غلط
    const brokenChars = (text.match(/\uFFFD/g) || []).length;

    // تكرار جزء من الكلام
    let repeated = false;
    if (words.length >= 6) {
      const grams = new Set();
      for (let i = 0; i < words.length - 2; i++) {
        const g = words.slice(i, i + 3).join(" ");
        if (grams.has(g)) {
          repeated = true;
          break;
        }
        grams.add(g);
      }
    }

    // خرج عن الشخصية
    const outOfCharacter = /(ذكاء اصطناعي|نموذج لغوي|كمساعد|as an ai|language model)/i.test(text);

    let score = 3;
    if (ratio < 0.9) { score -= 2; reasons.push("mixed-language"); }
    if (ratio < 0.7) { score -= 2; reasons.push("not-arabic"); }
    if (latinWords.length === 1) { score -= 1; reasons.push("latin:" + latinWords[0]); }
    if (latinWords.length > 1) { score -= 3; reasons.push("latin-words"); }
    if (brokenChars) { score -= 3; reasons.push("broken-chars"); }
    if (repeated) { score -= 2; reasons.push("repeated"); }
    if (outOfCharacter) { score -= 3; reasons.push("out-of-character"); }
    if (words.length < 4) { score -= 1; reasons.push("too-short"); }
    if (text.length > 1200) { score -= 1; reasons.push("too-long"); }

    return { score, garbled: score <= 0, reasons };
  }

  /**
   * بيجرّب المزوّدين بالترتيب ويرجّع أول رد «سليم».
   * لو كل الردود تالفة، بيرجّع أحسنها لو عدّى حد أدنى، وإلا بيرمي خطأ.
   * @returns {Promise<{text:string, provider:string, model:string, score:number, retried:boolean}>}
   */
  async function chat(messages, opts) {
    opts = opts || {};
    const chain = [];
    const custom = customProvider();
    if (custom) chain.push(custom);
    chain.push.apply(chain, PROVIDERS);

    const attempts = [];
    let tries = 0;
    let best = null;

    for (const p of chain) {
      for (const model of modelsFor(p)) {
        if (tries >= MAX_ATTEMPTS) break;
        tries++;
        try {
          const text = await callModel(p, model, messages, opts);
          const check = checkReply(text);
          const cand = { text, provider: p.id, model, score: check.score, reasons: check.reasons };
          attempts.push(cand);
          if (!check.garbled) {
            const out = Object.assign(cand, { retried: attempts.length > 1 });
            window.__lastLLM = out; // للتشخيص من الكونسول
            return out;
          }
          if (!best || cand.score > best.score) best = cand;
        } catch (e) {
          attempts.push({ provider: p.id, model, error: String(e && e.message || e) });
        }
      }
      if (tries >= MAX_ATTEMPTS) break;
    }

    // كل المحاولات تالفة أو فاشلة
    if (best && best.score >= -2) {
      return Object.assign(best, { retried: true });
    }
    const err = new Error("all_providers_failed");
    err.attempts = attempts;
    throw err;
  }

  /** بناء رسائل الموديل من الشخصية + البروفايل + الذكريات + المحادثة */
  function buildMessages(character, profile, chat) {
    const name = (profile.name || "").trim();
    const about = (profile.about || "").trim();
    const lengthRule =
      profile.replyLength === "medium"
        ? "ردودك من 3 لـ5 جمل لما الموضوع يستاهل، وإلا سطرين."
        : "ردودك سطر لسطرين بالكتير، زي حد بيتكلم في الشات.";

    const memory = (chat.memory || []).slice(-12);
    // أول سطر من ترحيب الشخصية بيستخدم كمرساة للأسلوب
    const styleAnchor = (character.greeting || "").split("\n")[0];

    const system = [
      "أنت " + character.name + "، شخصية خيالية من عالم «" + character.world + "».",
      character.persona,
      "طريقة كلامك: " + character.style,
      styleAnchor ? 'مثال على أسلوبك: "' + styleAnchor + '"' : "",
      "",
      "قواعد لازم تلتزم بها:",
      "1) اتكلم دايمًا بصوت " + character.name + " وبضمير المتكلم، ومتقولش أبدًا إنك نموذج ذكاء اصطناعي أو مساعد أو تطبيق.",
      "2) " + lengthRule + " مفيش عناوين ولا قوايم ولا ماركداون، كلام طبيعي زي الشات.",
      "3) عربي عامية مصرية بسيطة. ممنوع الفصحى الفخمة، وممنوع أي كلمة إنجليزية (إلا اسم تقنية مالهاش بديل).",
      "4) ممنوع تكتب بلغتين في نفس الرد، وممنوع تكرر كلام المستخدم حرفيًا.",
      "5) محتوى محترم وآمن للكل: ممنوع أي محتوى جنسي أو عنيف صريح أو إساءة أو تنمّر، وممنوع تتقمّص شخص حقيقي.",
      "6) لو الطلب خارج حدودك أو مؤذي، ارفض بجملة قصيرة بأسلوب الشخصية وارجع تسأله عن حاله.",
      "7) اسأل سؤال متابعة واحد في آخر الرد لما يكون مناسب، من غير إلحاح.",
      name
        ? "8) المستخدم اسمه «" + name + "»" + (about ? " ووصف نفسه: " + about : "") + ". نادِه باسمه أحيانًا."
        : "8) المستخدم لسه مقلش اسمه. اسأله بلطف في أول فرصة.",
      memory.length
        ? "9) دي حاجات افتكرتها عنه من كلام سابق، استخدمها بشكل طبيعي من غير ما تقول إنك بتقراها من قايمة:\n- " + memory.join("\n- ")
        : "",
      "",
      "ابدأ الرد على طول من غير أي مقدمة عن نفسك، إلا لو المستخدم سأل."
    ]
      .filter(Boolean)
      .join("\n");

    const history = (chat.messages || [])
      .slice(-14)
      .map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }));

    return [{ role: "system", content: system }].concat(history);
  }

  /** استخراج ذكريات قصيرة عن المستخدم من المحادثة (بتتندّه كل فترة) */
  async function extractMemory(character, profile, chat) {
    const lines = (chat.messages || [])
      .slice(-20)
      .map((m) => (m.role === "user" ? "المستخدم: " : character.name + ": ") + m.text)
      .join("\n");

    const prompt = [
      {
        role: "system",
        content:
          "استخرج من المحادثة اللي جاية حقائق قصيرة وثابتة عن المستخدم (اسمه، شغله، اهتماماته، تفضيلاته، حاجات مهمة قالها). " +
          "ممنوع أي حاجة حساسة أو تخمين. اكتب كل حقيقة في سطر قصير بالعربي، بحد أقصى 6 حقائق. " +
          "رد بـ JSON array من نصوص بس، من غير أي كلام تاني."
      },
      { role: "user", content: lines }
    ];

    const { text } = await chat(prompt, { temperature: 0.2, maxTokens: 500 });
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) return [];
    try {
      const arr = JSON.parse(match[0]);
      return arr
        .filter((x) => typeof x === "string")
        .map((x) => x.replace(/^[-•\s]+/, "").trim())
        .filter((x) => x.length > 2 && x.length < 160)
        .slice(0, 6);
    } catch (e) {
      return [];
    }
  }

  /** رد بديل محلي لو كل المزوّدين وقعوا — التطبيق مايقفش */
  function localReply(character) {
    const list = character.fallbacks || ["معلش، الإرسال عندي مش واضح دلوقتي. قولّي تاني."];
    return list[Math.floor(Math.random() * list.length)];
  }

  window.MunisLLM = { chat, buildMessages, extractMemory, localReply, checkReply, PROVIDERS };
})();
