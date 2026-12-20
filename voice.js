/* ============================================================
   مونس — الصوت
   بنستخدم Web Speech API (موجود في المتصفح مجانًا).
   بندوّر على صوت عربي، ولو مفيش بنستخدم أقرب صوت متاح.
   ============================================================ */

(function () {
  const synth = window.speechSynthesis || null;
  let voices = [];
  let ready = false;

  function loadVoices() {
    if (!synth) return;
    voices = synth.getVoices() || [];
    ready = voices.length > 0;
  }

  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }

  /** اختيار أفضل صوت عربي متاح */
  function pickVoice() {
    if (!voices.length) loadVoices();
    const arabic = voices.filter((v) => /^ar/i.test(v.lang || ""));
    if (!arabic.length) return null;
    // نفضّل مصري، بعدها سعودي، بعدها أي عربي
    return (
      arabic.find((v) => /ar[-_]EG/i.test(v.lang)) ||
      arabic.find((v) => /ar[-_]SA/i.test(v.lang)) ||
      arabic[0]
    );
  }

  /** تنضيف النص قبل النطق: نشيل الإيموجي والرموز */
  function clean(text) {
    return String(text)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
      .replace(/[*_#`>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 600);
  }

  /**
   * نطق نص بصوت الشخصية.
   * @param {string} text
   * @param {{rate?:number, pitch?:number, onstart?:Function, onend?:Function}} opts
   */
  function speak(text, opts) {
    opts = opts || {};
    if (!synth) {
      if (opts.onend) opts.onend();
      return false;
    }
    const body = clean(text);
    if (!body) {
      if (opts.onend) opts.onend();
      return false;
    }
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(body);
      const v = pickVoice();
      if (v) u.voice = v;
      u.lang = v ? v.lang : "ar-EG";
      u.rate = opts.rate || 1;
      u.pitch = opts.pitch || 1;
      if (opts.onstart) u.onstart = opts.onstart;
      u.onend = opts.onend || null;
      u.onerror = opts.onend || null;
      synth.speak(u);
      return true;
    } catch (e) {
      if (opts.onend) opts.onend();
      return false;
    }
  }

  function stop() {
    if (synth) synth.cancel();
  }

  function available() {
    return !!synth && voices.length > 0;
  }

  function hasArabic() {
    return !!pickVoice();
  }

  window.MunisVoice = { speak, stop, available, hasArabic, clean };
})();
