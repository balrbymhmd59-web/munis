/* ============================================================
   مونس — طبقة الذكاء (الموديل)
   التطبيق بيتكلم مع أكتر من مزوّد مجاني، ولو واحد فشل بيجرّب
   اللي بعده. مفيش مفاتيح مدفوعة، ومفيش سيرفر في النص:
   المتصفح بيتكلم مع المزوّد على طول.
   ------------------------------------------------------------
   عايز تستخدم موديل تاني؟ ضيف مزوّد في PROVIDERS تحت،
   أو حط الـ base URL والمفتاح بتاعك من شاشة «أنا».
   ============================================================ */

(function () {
  const TIMEOUT_MS = 45000;

  // مزوّدات مجانية (OpenAI-compatible). الترتيب = أولوية الاستخدام.
  const PROVIDERS = [
    {
      id: "kilo",
      label: "Kilo Gateway (مجاني)",
      url: "https://ai-gateway.kilo.ai/api/v1/chat/completions",
      // kilo-auto بيدوّر على موديلات مجانية كويسة في العربي، والباقي احتياطي
      models: [
        "kilo-auto/free",
        "openrouter/free",
        "nvidia/nemotron-3.5-lightning:free",
        "upstage/solar-mini-4-5-free"
      ]
    },
    {
      id: "pollinations",
      label: "Pollinations (مجاني)",
      url: "https://text.pollinations.ai/openai",
      models: ["openai"]
    }
  ];

  // مزوّد اختياري بمفتاح المستخدم (لو حب يوصّل موديله)
  function customProvider() {
    const cfg = (window.MunisStore && window.MunisStore.profile()) || {};
    if (cfg.apiBase && cfg.apiKey && cfg.apiModel) {
      return {
        id: "custom",
        label: "موديلك",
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
          temperature: opts.temperature != null ? opts.temperature : 0.9,
          // موديلات كتير بتفكر الأول (reasoning) فالميزانية لازم تكون مريحة
          max_tokens: opts.maxTokens || 900,
          presence_penalty: 0.4,
          frequency_penalty: 0.3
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
   * بيجرّب المزوّدين بالترتيب ويرجّع أول رد ناجح.
   * @returns {Promise<{text:string, provider:string}>}
   */
  async function chat(messages, opts) {
    opts = opts || {};
    const chain = [];
    const custom = customProvider();
    if (custom) chain.push(custom);
    chain.push.apply(chain, PROVIDERS);

    let lastErr = null;
    for (const p of chain) {
      for (const model of p.models) {
        try {
          const text = await callModel(p, model, messages, opts);
          return { text, provider: p.id };
        } catch (e) {
          lastErr = e;
        }
      }
    }
    const err = new Error("all_providers_failed");
    err.cause = lastErr;
    throw err;
  }

  /** بناء رسائل الموديل من الشخصية + البروفايل + الذكريات + المحادثة */
  function buildMessages(character, profile, chat) {
    const name = (profile.name || "").trim();
    const about = (profile.about || "").trim();
    const lengthRule =
      profile.replyLength === "medium"
        ? "ردودك من 3 لـ5 جمل لما الموضوع يستاهل، وإلا سطرين."
        : "ردودك سطر لسطرين بس، زي حد بيتكلم في الشات.";

    const memory = (chat.memory || []).slice(-12);

    const system = [
      "أنت " + character.name + "، شخصية خيالية من عالم «" + character.world + "».",
      character.persona,
      "طريقة كلامك: " + character.style,
      "",
      "قواعد لازم تلتزم بها:",
      "1) اتكلم دايمًا بصوت " + character.name + " وبضمير المتكلم، ومتقولش أبدًا إنك نموذج ذكاء اصطناعي أو مساعد أو تطبيق.",
      "2) " + lengthRule + " مفيش عناوين ولا قوايم ولا ماركداون، كلام طبيعي زي الشات.",
      "3) اتكلم عربي. لو المستخدم كتب بلهجة، ردّ بنفس اللهجة.",
      "4) محتوى محترم وآمن للكل: ممنوع أي محتوى جنسي أو عنيف صريح أو إساءة أو تنمّر، وممنوع تتقمّص شخص حقيقي.",
      "5) لو الطلب خارج حدودك أو مؤذي، ارفض بجملة قصيرة بأسلوب الشخصية وارجع تسأله عن حاله.",
      "6) اسأل سؤال متابعة واحد في آخر الرد لما يكون مناسب، من غير إلحاح.",
      name
        ? "7) المستخدم اسمه «" + name + "»" + (about ? " ووصف نفسه: " + about : "") + ". نادِه باسمه أحيانًا."
        : "7) المستخدم لسه مقلش اسمه. اسأله بلطف في أول فرصة.",
      memory.length
        ? "8) دي حاجات افتكرتها عنه من كلام سابق، استخدمها بشكل طبيعي من غير ما تقول إنك بتقراها من قايمة:\n- " + memory.join("\n- ")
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

    const { text } = await chat(prompt, { temperature: 0.2, maxTokens: 220 });
    // نستخرج أول [ ... ] من الرد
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

  window.MunisLLM = { chat, buildMessages, extractMemory, localReply, PROVIDERS };
})();
