/* ============================================================
   مونس — الصوت
   طريقتين للنطق:
   1) Web Speech API (لو المتصفح عنده صوت عربي) — أسرع وأفضل.
   2) لو مفيش صوت عربي على الجهاز: بنستخدم رابط TTS مجاني
      بيرجّع ملف صوتي عربي، وبنشغّله في <audio>.
   ============================================================ */

(function () {
  const synth = window.speechSynthesis || null;
  let voices = [];
  let currentAudio = null;

  function loadVoices() {
    if (!synth) return;
    voices = synth.getVoices() || [];
  }

  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }

  /** أفضل صوت عربي متاح على الجهاز */
  function pickVoice() {
    if (!voices.length) loadVoices();
    const arabic = voices.filter((v) => /^ar/i.test(v.lang || ""));
    if (!arabic.length) return null;
    return (
      arabic.find((v) => /ar[-_]EG/i.test(v.lang)) ||
      arabic.find((v) => /ar[-_]SA/i.test(v.lang)) ||
      arabic[0]
    );
  }

  function clean(text) {
    return String(text)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
      .replace(/[*_#`>]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /** تقسيم النص لأجزاء صغيرة (خدمة الصوت الأونلاين بتحب النص القصير) */
  function chunk(text, size) {
    const words = text.split(" ");
    const out = [];
    let line = "";
    words.forEach((w) => {
      if ((line + " " + w).trim().length > size) {
        if (line) out.push(line.trim());
        line = w;
      } else {
        line = (line + " " + w).trim();
      }
    });
    if (line) out.push(line.trim());
    return out;
  }

  function stop() {
    if (synth) synth.cancel();
    if (currentAudio) {
      try {
        currentAudio.pause();
      } catch (e) {}
      currentAudio = null;
    }
  }

  /** تشغيل قائمة ملفات صوتية ورا بعض */
  function playChunks(urls, opts, index) {
    index = index || 0;
    if (index >= urls.length) {
      if (opts.onend) opts.onend();
      return;
    }
    const audio = new Audio(urls[index]);
    currentAudio = audio;
    audio.playbackRate = Math.min(1.4, Math.max(0.7, opts.rate || 1));
    if (index === 0 && opts.onstart) audio.onplaying = opts.onstart;
    audio.onended = () => playChunks(urls, opts, index + 1);
    audio.onerror = () => {
      if (opts.onend) opts.onend();
    };
    const p = audio.play();
    if (p && p.catch) p.catch(() => {
      if (opts.onend) opts.onend();
    });
  }

  /**
   * نطق نص بصوت الشخصية.
   * @param {string} text
   * @param {{rate?:number, pitch?:number, onstart?:Function, onend?:Function}} opts
   */
  function speak(text, opts) {
    opts = opts || {};
    const body = clean(text);
    if (!body) {
      if (opts.onend) opts.onend();
      return false;
    }

    const v = pickVoice();

    // المسار الأول: صوت عربي من الجهاز
    if (synth && v) {
      try {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(body);
        u.voice = v;
        u.lang = v.lang;
        u.rate = opts.rate || 1;
        u.pitch = opts.pitch || 1;
        if (opts.onstart) u.onstart = opts.onstart;
        u.onend = opts.onend || null;
        u.onerror = opts.onend || null;
        synth.speak(u);
        return true;
      } catch (e) {
        // نكمّل للمسار التاني
      }
    }

    // المسار التاني: صوت أونلاين مجاني (مش محتاج مفتاح)
    const parts = chunk(body.slice(0, 500), 170);
    if (!parts.length) {
      if (opts.onend) opts.onend();
      return false;
    }
    const urls = parts.map(
      (p) =>
        "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&q=" +
        encodeURIComponent(p)
    );
    playChunks(urls, opts, 0);
    return true;
  }

  function available() {
    return true; // فيه دايمًا مسار صوتي
  }

  function hasArabic() {
    return !!pickVoice();
  }

  window.MunisVoice = { speak, stop, available, hasArabic, clean };
})();
