/* ============================================================
   مونس — التخزين المحلي
   كل حاجة بتتحفظ في المتصفح بتاع المستخدم (localStorage):
   البروفايل، المحادثات، وذكريات كل شخصية.
   مفيش سيرفر ومفيش حساب — الخصوصية هنا بالتصميم.
   ============================================================ */

(function () {
  const NS = "munis.v1";

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(NS + "." + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(NS + "." + key, JSON.stringify(value));
    } catch (e) {
      // لو التخزين اتملى، التطبيق بيكمل شغال في الذاكرة
    }
  }

  // البروفايل: اسم المستخدم، وصفه، طول الرد، والصوت
  const defaultProfile = {
    name: "",
    about: "",
    replyLength: "short", // short | medium
    voice: true,
    rate: 1,
    onboarded: false
  };

  const Store = {
    profile() {
      return Object.assign({}, defaultProfile, read("profile", {}));
    },
    saveProfile(patch) {
      const next = Object.assign(this.profile(), patch);
      write("profile", next);
      return next;
    },

    /** كل المحادثات: { charId: { messages: [...], memory: [...], memoryUpTo: n, updated: ts } } */
    chats() {
      return read("chats", {});
    },
    chat(charId) {
      const all = this.chats();
      return all[charId] || { messages: [], memory: [], memoryUpTo: 0, updated: 0 };
    },
    saveChat(charId, chat) {
      const all = this.chats();
      all[charId] = chat;
      write("chats", all);
      return chat;
    },
    clearChat(charId) {
      const all = this.chats();
      delete all[charId];
      write("chats", all);
    },
    /** المحادثات مرتبة بالأحدث */
    recentChats() {
      const all = this.chats();
      return Object.keys(all)
        .map((id) => Object.assign({ id }, all[id]))
        .filter((c) => (c.messages || []).length > 0)
        .sort((a, b) => (b.updated || 0) - (a.updated || 0));
    },

    reset() {
      try {
        Object.keys(localStorage)
          .filter((k) => k.indexOf(NS) === 0)
          .forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    }
  };

  window.MunisStore = Store;
})();
