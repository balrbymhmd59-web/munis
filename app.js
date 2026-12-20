/* ============================================================
   مونس — واجهة التطبيق
   راوتر بسيط بالهاش (#/home، #/c/:id، #/chat/:id، #/chats، #/me)
   كل شاشة دالة render بتبني DOM وتحقنه في #view.
   ============================================================ */

(function () {
  const CHARS = window.CHARACTERS;
  const GENRES = window.GENRES;
  const Store = window.MunisStore;
  const LLM = window.MunisLLM;
  const Voice = window.MunisVoice;
  const Avatar = window.MunisAvatar;

  const view = document.getElementById("view");
  const tabbar = document.getElementById("tabbar");
  const toastEl = document.getElementById("toast");
  const sheetEl = document.getElementById("sheet");
  const sheetTitle = document.getElementById("sheet-title");
  const sheetBody = document.getElementById("sheet-body");

  const ui = { genre: "الكل", query: "", busy: false };

  // ---------- أدوات صغيرة ----------
  const byId = (id) => CHARS.find((c) => c.id === id);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function el(tag, className, html) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function avatarHTML(character) {
    return Avatar.avatarMarkup(character.avatar, character.id);
  }

  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.hidden = true), 2600);
  }

  function openSheet(title, node) {
    sheetTitle.textContent = title;
    sheetBody.innerHTML = "";
    sheetBody.appendChild(node);
    sheetEl.hidden = false;
  }
  function closeSheet() {
    sheetEl.hidden = true;
  }
  sheetEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-sheet]")) closeSheet();
  });

  function timeLabel(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  }

  // مستوى الودّ بيزيد مع عدد رسايل المستخدم
  function bond(count) {
    if (count >= 40) return { label: "مقرّب جدًا", pct: 100 };
    if (count >= 20) return { label: "صاحب", pct: 72 };
    if (count >= 8) return { label: "معارف", pct: 42 };
    return { label: "لسه بنتعرف", pct: 12 };
  }

  // ---------- الراوتر ----------
  function route() {
    const hash = location.hash || "#/home";
    const parts = hash.replace(/^#\//, "").split("/");
    const name = parts[0] || "home";

    Voice.stop();

    if (name === "c" && parts[1]) return renderCharacter(parts[1]);
    if (name === "chat" && parts[1]) return renderChat(parts[1]);
    if (name === "chats") return renderChats();
    if (name === "me") return renderMe();
    return renderHome();
  }

  function setTab(active) {
    tabbar.style.display = active ? "" : "none";
    tabbar.querySelectorAll(".tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.tab === active);
    });
  }

  // ---------- الرئيسية ----------
  function renderHome() {
    setTab("home");
    view.innerHTML = "";

    const top = el("header", "topbar");
    top.appendChild(el("div", "brand", `<div class="brand-mark">م</div>
      <div><h1>مونس</h1><small>شخصيات ليها عالم وحكاية</small></div>`));
    const spacer = el("div");
    spacer.style.flex = "1";
    top.appendChild(spacer);
    const meBtn = el("button", "icon-btn", "⚙️");
    meBtn.setAttribute("aria-label", "الإعدادات");
    meBtn.onclick = () => (location.hash = "#/me");
    top.appendChild(meBtn);
    view.appendChild(top);

    // ترحيب أول مرة: يسأل عن الاسم
    const profile = Store.profile();
    if (!profile.name) {
      const card = el("div", "panel");
      card.style.margin = "4px 0 14px";
      card.innerHTML = `<h4>قبل ما نبدأ</h4>
        <p style="margin-bottom:10px">اسمك إيه؟ الشخصيات هتكلّمك بيه، وهتفضل فاكرة اللي تحبه.</p>`;
      const row = el("div");
      row.style.display = "flex";
      row.style.gap = "8px";
      const input = el("input");
      input.placeholder = "اسمك";
      input.style.cssText = "flex:1;padding:12px 13px;border-radius:13px;background:#12101f;border:1px solid rgba(255,255,255,.1);color:#f3f1fb;font-size:14px;outline:none";
      const btn = el("button", "icon-btn", "يلا");
      btn.style.cssText = "width:auto;min-width:64px;padding:0 14px;background:linear-gradient(120deg,#8b7bff,#5b45e0);border:0;font-weight:800;font-size:13px;white-space:nowrap";
      btn.onclick = () => {
        const v = input.value.trim();
        if (!v) return toast("اكتب اسمك الأول");
        Store.saveProfile({ name: v, onboarded: true });
        renderHome();
      };
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") btn.click();
      });
      row.appendChild(input);
      row.appendChild(btn);
      card.appendChild(row);
      view.appendChild(card);
    }

    // البحث
    const search = el("div", "search");
    search.innerHTML = `<svg viewBox="0 0 24 24"><path d="M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0-2a8 8 0 1 0 4.9 14.3l4.4 4.4 1.4-1.4-4.4-4.4A8 8 0 0 0 10 2z"/></svg>`;
    const searchInput = el("input");
    searchInput.placeholder = "دوّر على شخصية…";
    searchInput.value = ui.query;
    searchInput.oninput = () => {
      ui.query = searchInput.value;
      paintGrid(gridWrap);
    };
    search.appendChild(searchInput);
    view.appendChild(search);

    // فلاتر
    const chips = el("div", "chips");
    GENRES.forEach((g) => {
      const c = el("button", "chip" + (ui.genre === g ? " active" : ""), g);
      c.onclick = () => {
        ui.genre = g;
        chips.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x.textContent === g));
        paintGrid(gridWrap);
      };
      chips.appendChild(c);
    });
    view.appendChild(chips);

    // عنوان القسم + الشبكة
    const head = el("div", "section-title", `<h2>الشخصيات</h2><span id="count-label"></span>`);
    view.appendChild(head);

    const gridWrap = el("div", "grid");
    view.appendChild(gridWrap);

    function paintGrid(wrap) {
      const q = ui.query.trim().toLowerCase();
      const list = CHARS.filter((c) => {
        const inGenre = ui.genre === "الكل" || c.genre === ui.genre;
        const inQuery =
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.world.toLowerCase().includes(q) ||
          c.tagline.toLowerCase().includes(q);
        return inGenre && inQuery;
      });

      wrap.innerHTML = "";
      if (!list.length) {
        wrap.innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>مفيش نتيجة</h3><p>جرّب كلمة تانية أو فلتر مختلف.</p></div>`;
      }
      list.forEach((c) => {
        const chats = Store.chats();
        const hasChat = chats[c.id] && (chats[c.id].messages || []).length > 0;
        const card = el("a", "char-card");
        card.href = "#/c/" + c.id;
        card.innerHTML = `
          <div class="art">${avatarHTML(c)}</div>
          ${hasChat ? '<span class="badge live">محادثة</span>' : `<span class="badge">${esc(c.genre)}</span>`}
          <div class="meta"><h3>${esc(c.name)}</h3><p>${esc(c.tagline)}</p></div>`;
        wrap.appendChild(card);
      });
      const label = document.getElementById("count-label");
      if (label) label.textContent = list.length + " شخصية";
    }

    paintGrid(gridWrap);
  }

  // ---------- صفحة الشخصية ----------
  function renderCharacter(id) {
    const c = byId(id);
    if (!c) return (location.hash = "#/home");
    setTab("home");
    view.innerHTML = "";

    const chat = Store.chat(c.id);
    const userCount = chat.messages.filter((m) => m.role === "user").length;
    const b = bond(userCount);

    const hero = el("div", "hero", avatarHTML(c));
    const back = el("button", "icon-btn hero-back", "→");
    back.setAttribute("aria-label", "رجوع");
    back.onclick = () => (location.hash = "#/home");
    hero.appendChild(back);
    view.appendChild(hero);

    const head = el("div", "char-head");
    head.innerHTML = `
      <h2>${esc(c.name)}</h2>
      <div class="world">${esc(c.world)}</div>
      <div class="tagline">${esc(c.tagline)}</div>`;
    view.appendChild(head);

    const traits = el("div", "trait-row");
    c.traits.forEach((t) => traits.appendChild(el("span", "trait", esc(t))));
    view.appendChild(traits);

    const bio = el("div", "panel", `<h4>الحكاية</h4><p>${esc(c.bio)}</p>`);
    view.appendChild(bio);

    // علاقة + ذكريات
    const rel = el("div", "panel");
    rel.innerHTML = `<h4>علاقتكم</h4>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span style="font-size:13px;font-weight:700">${esc(b.label)}</span>
        <span style="font-size:11px;color:#a49fbe">${userCount} رسالة منك</span>
      </div>
      <div class="meter"><i style="width:${b.pct}%"></i></div>`;
    view.appendChild(rel);

    const memCount = (chat.memory || []).length;
    const mem = el("div", "panel");
    mem.innerHTML = `<h4>الذكريات</h4>
      <p style="font-size:13px;color:#a49fbe">${memCount ? `${c.name} فاكرة ${memCount} حاجة عنك.` : "لسه مفيش حاجة. كل ما تتكلموا، هتفضل فاكرة اللي يهم."}</p>`;
    const memBtn = el("button", "btn-ghost", memCount ? "شوف اللي فاكره" : "إزاي بتفتكر؟");
    memBtn.style.marginTop = "10px";
    memBtn.onclick = () => showMemory(c);
    mem.appendChild(memBtn);
    view.appendChild(mem);

    // زر المحادثة
    const cta = el("div", "sticky-cta");
    const start = el("a", "btn-primary", chat.messages.length ? `كمّل مع ${esc(c.name)}` : `ابدأ محادثة مع ${esc(c.name)}`);
    start.href = "#/chat/" + c.id;
    cta.appendChild(start);
    view.appendChild(cta);
  }

  function showMemory(c) {
    const chat = Store.chat(c.id);
    const wrap = el("div");
    if (!(chat.memory || []).length) {
      wrap.innerHTML = `<p class="hint">${esc(c.name)} بتحفظ ملخّص بسيط عن اللي قلته بعد كل كام رسالة (اسمك، شغلك، اهتماماتك). الملخّص ده بيتحفظ على جهازك بس.</p>`;
    } else {
      chat.memory.forEach((m) => {
        wrap.appendChild(el("div", "mem-item", `<span>•</span><span>${esc(m)}</span>`));
      });
      const clear = el("button", "btn-ghost", "امسح الذكريات دي");
      clear.style.marginTop = "12px";
      clear.onclick = () => {
        chat.memory = [];
        chat.memoryUpTo = chat.messages.length;
        Store.saveChat(c.id, chat);
        closeSheet();
        toast("مسحت الذكريات");
      };
      wrap.appendChild(clear);
    }
    openSheet("اللي " + c.name + " فاكراه", wrap);
  }

  // ---------- الشات ----------
  let activeChat = null; // { charId, character }

  function renderChat(id) {
    const c = byId(id);
    if (!c) return (location.hash = "#/home");
    setTab(null);

    const profile = Store.profile();
    let chat = Store.chat(c.id);

    // أول مرة: نحفظ رسالة الترحيب عشان تفضل في التاريخ
    if (!chat.messages.length) {
      chat.messages.push({ role: "assistant", text: c.greeting, ts: Date.now() });
      chat.updated = Date.now();
      Store.saveChat(c.id, chat);
    }

    activeChat = { charId: c.id, character: c };

    view.innerHTML = "";
    const wrap = el("div", "chat-wrap");

    // هيدر
    const top = el("div", "chat-top");
    const back = el("button", "icon-btn", "→");
    back.setAttribute("aria-label", "رجوع");
    back.onclick = () => (location.hash = "#/c/" + c.id);
    const ava = el("div", "ava", avatarHTML(c));
    const who = el("div", "who", `<b>${esc(c.name)}</b><span id="chat-status">${esc(c.world)}</span>`);
    const voiceBtn = el("button", "icon-btn" + (profile.voice ? " on" : ""), profile.voice ? "🔊" : "🔇");
    voiceBtn.setAttribute("aria-label", "الصوت");
    voiceBtn.onclick = () => {
      const next = !Store.profile().voice;
      Store.saveProfile({ voice: next });
      voiceBtn.classList.toggle("on", next);
      voiceBtn.textContent = next ? "🔊" : "🔇";
      if (!next) Voice.stop();
      toast(next ? "الصوت شغال" : "الصوت مقفول");
    };
    const menu = el("button", "icon-btn", "⋯");
    menu.setAttribute("aria-label", "خيارات");
    menu.onclick = () => openChatMenu(c);
    top.appendChild(back);
    top.appendChild(ava);
    top.appendChild(who);
    top.appendChild(voiceBtn);
    top.appendChild(menu);
    wrap.appendChild(top);

    // الرسايل
    const list = el("div", "messages");
    list.id = "messages";
    wrap.appendChild(list);

    // اقتراحات
    const suggest = el("div", "suggest");
    suggest.id = "suggest";
    wrap.appendChild(suggest);

    // مربع الكتابة
    const composer = el("div", "composer");
    const input = el("textarea");
    input.rows = 1;
    input.placeholder = "اكتب لـ" + c.name + "…";
    input.id = "composer-input";
    const send = el("button", "send-btn", `<svg viewBox="0 0 24 24"><path d="M3 20.5 21 12 3 3.5v6l12 2.5-12 2.5z"/></svg>`);
    send.setAttribute("aria-label", "إرسال");
    send.onclick = () => submit();
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    });
    input.addEventListener("input", () => {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 132) + "px";
    });
    composer.appendChild(input);
    composer.appendChild(send);
    wrap.appendChild(composer);

    view.appendChild(wrap);

    function submit() {
      const text = input.value.trim();
      if (!text || ui.busy) return;
      input.value = "";
      input.style.height = "auto";
      sendMessage(c, text);
    }

    paintMessages(c);
    paintSuggestions(c, suggest);
    scrollBottom();
  }

  function paintMessages(c) {
    const list = document.getElementById("messages");
    if (!list) return;
    list.innerHTML = "";
    const chat = Store.chat(c.id);
    chat.messages.forEach((m) => list.appendChild(bubbleFor(c, m)));
  }

  function bubbleFor(c, msg) {
    const isMe = msg.role === "user";
    const row = el("div", "msg " + (isMe ? "me" : "them"));
    if (!isMe) {
      const a = el("div", "ava", avatarHTML(c));
      row.appendChild(a);
    }
    const col = el("div");
    const bubble = el("div", "bubble");
    bubble.textContent = msg.text;
    col.appendChild(bubble);

    if (!isMe) {
      const tools = el("div", "msg-tools");
      const listen = el("button", "mini-btn", "🔊 اسمع");
      listen.onclick = () => speakText(c, msg.text);
      tools.appendChild(listen);
      col.appendChild(tools);
    }
    row.appendChild(col);
    return row;
  }

  function paintSuggestions(c, host) {
    const chat = Store.chat(c.id);
    const userCount = chat.messages.filter((m) => m.role === "user").length;
    host.innerHTML = "";
    if (userCount > 4) return; // بعد أول كام رسالة، الاقتراحات مش لازمة
    c.openers.forEach((o) => {
      const b = el("button", null, esc(o));
      b.onclick = () => {
        if (ui.busy) return;
        const input = document.getElementById("composer-input");
        if (input) input.value = "";
        sendMessage(c, o);
      };
      host.appendChild(b);
    });
  }

  function scrollBottom() {
    const list = document.getElementById("messages");
    if (list) list.scrollIntoView({ block: "end", behavior: "smooth" });
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }

  function setStatus(text, live) {
    const s = document.getElementById("chat-status");
    if (!s) return;
    s.textContent = text;
    s.classList.toggle("live", !!live);
  }

  function showTyping(c) {
    const list = document.getElementById("messages");
    if (!list || document.getElementById("typing-row")) return;
    const row = el("div", "typing");
    row.id = "typing-row";
    row.innerHTML = `<div class="ava" style="width:28px;height:28px;border-radius:50%;overflow:hidden">${avatarHTML(c)}</div>
      <div class="dots"><i></i><i></i><i></i></div>
      <div class="label">${esc(c.name)} بيكتب…</div>`;
    list.appendChild(row);
    setStatus("بيكتب…", true);
    scrollBottom();
  }

  function hideTyping() {
    const row = document.getElementById("typing-row");
    if (row) row.remove();
  }

  /** كتابة الرد حرف حرف (بتتقفل لو المستخدم طالب تقليل الحركة) */
  function typewriter(c, text, done) {
    const list = document.getElementById("messages");
    if (!list) return done && done();
    const row = bubbleFor(c, { role: "assistant", text: "" });
    list.appendChild(row);
    const bubble = row.querySelector(".bubble");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      bubble.textContent = text;
      scrollBottom();
      return done && done();
    }
    let i = 0;
    const step = Math.max(2, Math.round(text.length / 70));
    const tick = () => {
      i = Math.min(text.length, i + step);
      bubble.textContent = text.slice(0, i);
      scrollBottom();
      if (i < text.length) requestAnimationFrame(tick);
      else if (done) done();
    };
    requestAnimationFrame(tick);
  }

  function speakText(c, text) {
    if (!Voice.available()) {
      toast("الصوت مش متاح في المتصفح ده");
      return;
    }
    const v = c.voice || {};
    Voice.speak(text, { rate: v.rate, pitch: v.pitch, onstart: () => setStatus("بتتكلم…", true), onend: () => setStatus(c.world, false) });
  }

  async function sendMessage(c, text) {
    if (ui.busy) return;
    ui.busy = true;

    const chat = Store.chat(c.id);
    chat.messages.push({ role: "user", text, ts: Date.now() });
    chat.updated = Date.now();
    Store.saveChat(c.id, chat);

    paintMessages(c);
    const suggest = document.getElementById("suggest");
    if (suggest) paintSuggestions(c, suggest);
    scrollBottom();
    showTyping(c);

    const profile = Store.profile();
    const messages = LLM.buildMessages(c, profile, chat);

    let reply = "";
    try {
      const res = await LLM.chat(messages, { temperature: 0.92, maxTokens: profile.replyLength === "medium" ? 1100 : 900 });
      reply = res.text;
    } catch (e) {
      reply = LLM.localReply(c);
      toast("الشبكة اتأخرت — جرّب تاني بعد شوية");
    }

    hideTyping();
    setStatus(c.world, false);
    ui.busy = false;

    const after = Store.chat(c.id);
    after.messages.push({ role: "assistant", text: reply, ts: Date.now() });
    after.updated = Date.now();
    Store.saveChat(c.id, after);

    typewriter(c, reply, () => {
      if (Store.profile().voice) speakText(c, reply);
      maybeUpdateMemory(c);
    });
  }

  /** كل 8 رسايل: نلخّص حقائق جديدة عن المستخدم */
  async function maybeUpdateMemory(c) {
    const chat = Store.chat(c.id);
    if (chat.messages.length - (chat.memoryUpTo || 0) < 8) return;
    try {
      const facts = await LLM.extractMemory(c, Store.profile(), chat);
      if (!facts.length) return;
      const merged = (chat.memory || []).slice();
      facts.forEach((f) => {
        if (!merged.includes(f)) merged.push(f);
      });
      chat.memory = merged.slice(-20);
      chat.memoryUpTo = chat.messages.length;
      Store.saveChat(c.id, chat);
    } catch (e) {
      // لو فشل، بنحاول تاني في المرة الجاية
    }
  }

  function openChatMenu(c) {
    const wrap = el("div");
    const chat = Store.chat(c.id);

    const speakAll = el("button", "btn-ghost", "🔊 اسمع آخر رد");
    speakAll.style.marginBottom = "10px";
    speakAll.onclick = () => {
      const last = [...chat.messages].reverse().find((m) => m.role === "assistant");
      if (last) speakText(c, last.text);
      closeSheet();
    };
    wrap.appendChild(speakAll);

    const memBtn = el("button", "btn-ghost", "🧠 الذكريات");
    memBtn.style.marginBottom = "10px";
    memBtn.onclick = () => showMemory(c);
    wrap.appendChild(memBtn);

    const profileBtn = el("button", "btn-ghost", "👤 بياناتي");
    profileBtn.style.marginBottom = "10px";
    profileBtn.onclick = () => {
      closeSheet();
      location.hash = "#/me";
    };
    wrap.appendChild(profileBtn);

    const clear = el("button", "btn-ghost", "🗑️ امسح المحادثة");
    clear.style.color = "#ff6b6b";
    clear.onclick = () => {
      Store.clearChat(c.id);
      closeSheet();
      toast("مسحت المحادثة");
      location.hash = "#/c/" + c.id;
    };
    wrap.appendChild(clear);

    openSheet(c.name, wrap);
  }

  // ---------- محادثاتي ----------
  function renderChats() {
    setTab("chats");
    view.innerHTML = "";

    const top = el("header", "topbar");
    top.appendChild(el("div", "brand", `<div class="brand-mark">💬</div><div><h1>محادثاتي</h1><small>كل اللي بدأته</small></div>`));
    view.appendChild(top);

    const recent = Store.recentChats();
    if (!recent.length) {
      const empty = el("div", "empty", `<h3>لسه مفيش محادثات</h3><p>اختار شخصية من الرئيسية وابدأ الكلام.<br>كل حاجة بتتحفظ على جهازك.</p>`);
      const btn = el("button", "btn-primary", "اختار شخصية");
      btn.style.marginTop = "18px";
      btn.onclick = () => (location.hash = "#/home");
      empty.appendChild(btn);
      view.appendChild(empty);
      return;
    }

    recent.forEach((ch) => {
      const c = byId(ch.id);
      if (!c) return;
      const last = ch.messages[ch.messages.length - 1] || {};
      const row = el("a", "chat-row");
      row.href = "#/chat/" + c.id;
      row.innerHTML = `
        <div class="ava">${avatarHTML(c)}</div>
        <div class="txt">
          <b>${esc(c.name)}</b>
          <p>${esc((last.role === "user" ? "إنت: " : "") + (last.text || ""))}</p>
        </div>
        <div class="time">${timeLabel(ch.updated)}</div>`;
      view.appendChild(row);
    });
  }

  // ---------- أنا ----------
  function renderMe() {
    setTab("me");
    view.innerHTML = "";

    const top = el("header", "topbar");
    top.appendChild(el("div", "brand", `<div class="brand-mark">👤</div><div><h1>أنا</h1><small>بياناتك وتفضيلاتك</small></div>`));
    view.appendChild(top);

    const p = Store.profile();
    const form = el("div", "panel");

    const nameField = el("div", "field");
    nameField.innerHTML = `<label for="me-name">اسمك</label>`;
    const nameInput = el("input");
    nameInput.id = "me-name";
    nameInput.value = p.name || "";
    nameInput.placeholder = "اسمك";
    nameField.appendChild(nameInput);
    form.appendChild(nameField);

    const aboutField = el("div", "field");
    aboutField.innerHTML = `<label for="me-about">عنك (اختياري)</label>`;
    const aboutInput = el("textarea");
    aboutInput.id = "me-about";
    aboutInput.value = p.about || "";
    aboutInput.placeholder = "مثال: مبرمج بحب الألعاب والقهوة، وبحب الكلام المباشر.";
    aboutField.appendChild(aboutInput);
    aboutField.appendChild(el("div", "hint", "الشخصيات بتستخدم ده عشان تعرفك أحسن، وبيتحفظ على جهازك بس."));
    form.appendChild(aboutField);

    const lenField = el("div", "field");
    lenField.innerHTML = `<label for="me-len">طول الردود</label>`;
    const lenSelect = el("select");
    lenSelect.id = "me-len";
    lenSelect.innerHTML = `<option value="short">قصير — سطر أو سطرين</option>
      <option value="medium">متوسط — من ٣ لـ٥ جمل</option>`;
    lenSelect.value = p.replyLength || "short";
    lenField.appendChild(lenSelect);
    form.appendChild(lenField);

    const qualityField = el("div", "field");
    qualityField.innerHTML = `<label for="me-quality">جودة الردود</label>`;
    const qualitySelect = el("select");
    qualitySelect.id = "me-quality";
    qualitySelect.innerHTML = `<option value="high">أعلى جودة عربي (أبطأ شوية)</option>
      <option value="fast">أسرع رد</option>`;
    qualitySelect.value = p.quality === "fast" ? "fast" : "high";
    qualityField.appendChild(qualitySelect);
    qualityField.appendChild(el("div", "hint", "«أعلى جودة» بياخد وقت أطول شوية في الرد، و«أسرع» بيرد بسرعة بجودة أقل."));
    form.appendChild(qualityField);

    const saveBtn = el("button", "btn-primary", "احفظ");
    saveBtn.onclick = () => {
      Store.saveProfile({
        name: nameInput.value.trim(),
        about: aboutInput.value.trim(),
        replyLength: lenSelect.value,
        quality: qualitySelect.value
      });
      toast("اتحفظ ✓");
    };
    form.appendChild(saveBtn);
    view.appendChild(form);

    // الصوت
    const sound = el("div", "panel");
    const row = el("div", "switch-row");
    row.style.borderTop = "0";
    row.innerHTML = `<div class="lbl"><b>صوت الشخصيات</b><span>لو الجهاز فيه صوت عربي بنستخدمه، وإلا بنشغّل صوت عربي أونلاين</span></div>`;
    const sw = el("button", "switch" + (p.voice ? " on" : ""));
    sw.setAttribute("aria-label", "تشغيل الصوت");
    sw.onclick = () => {
      const next = !Store.profile().voice;
      Store.saveProfile({ voice: next });
      sw.classList.toggle("on", next);
    };
    row.appendChild(sw);
    sound.appendChild(row);

    const testBtn = el("button", "btn-ghost", "🎧 جرّب الصوت");
    testBtn.style.marginTop = "10px";
    testBtn.onclick = () => {
      toast(Voice.hasArabic() ? "بنستخدم صوت جهازك" : "الجهاز ماعندوش صوت عربي — بنشغّل صوت أونلاين");
      Voice.speak("أهلاً بيك في مونس، أنا هنا ومستنيك.", { rate: 1, pitch: 1.05 });
    };
    sound.appendChild(testBtn);
    view.appendChild(sound);

    // بيانات المتصفح
    const data = el("div", "panel");
    data.innerHTML = `<h4>البيانات</h4>
      <p style="font-size:13px;color:#a49fbe;line-height:1.7">محادثاتك وذكرياتك محفوظة في المتصفح ده بس — مفيش سيرفر ومفيش حساب. لو مسحت بيانات المتصفح، بيروح معاها.</p>`;
    const reset = el("button", "btn-ghost", "امسح كل البيانات");
    reset.style.cssText += ";color:#ff6b6b;margin-top:10px";
    reset.onclick = () => {
      if (!confirm("هتمسح كل المحادثات والذكريات. متأكد؟")) return;
      Store.reset();
      toast("اتمسح");
      location.hash = "#/home";
    };
    data.appendChild(reset);
    view.appendChild(data);

    // إعدادات متقدمة
    const adv = el("details", "panel");
    adv.innerHTML = `<summary style="cursor:pointer;font-weight:800;font-size:13px">متقدم: وصّل موديلك</summary>
      <div class="hint" style="margin:8px 0 10px">التطبيق بيشتغل بمزوّدين مجانيين افتراضيًا. لو عندك مفتاح OpenAI-compatible، تقدر تحطه هنا وبيتحفظ على جهازك.</div>`;
    const baseField = el("div", "field");
    baseField.innerHTML = `<label>Base URL</label>`;
    const baseInput = el("input");
    baseInput.placeholder = "https://api.openai.com/v1";
    baseInput.value = p.apiBase || "";
    baseField.appendChild(baseInput);
    adv.appendChild(baseField);

    const keyField = el("div", "field");
    keyField.innerHTML = `<label>API key</label>`;
    const keyInput = el("input");
    keyInput.type = "password";
    keyInput.placeholder = "sk-…";
    keyInput.value = p.apiKey || "";
    keyField.appendChild(keyInput);
    adv.appendChild(keyField);

    const modelField = el("div", "field");
    modelField.innerHTML = `<label>الموديل</label>`;
    const modelInput = el("input");
    modelInput.placeholder = "gpt-4o-mini";
    modelInput.value = p.apiModel || "";
    modelField.appendChild(modelInput);
    adv.appendChild(modelField);

    const saveAdv = el("button", "btn-ghost", "احفظ الموديل");
    saveAdv.onclick = () => {
      Store.saveProfile({
        apiBase: baseInput.value.trim(),
        apiKey: keyInput.value.trim(),
        apiModel: modelInput.value.trim()
      });
      toast("اتحفظ ✓");
    };
    adv.appendChild(saveAdv);
    view.appendChild(adv);

    const about = el("div", "panel");
    about.innerHTML = `<h4>عن مونس</h4>
      <p style="font-size:12.5px;color:#a49fbe;line-height:1.8">نسخة ١٫٠ — شخصيات خيالية أصلية، مفيش أي شخصيات أو صور منقولة من مكان تاني.<br>الردود بتتولّد لحظيًا، وممكن تحصل أخطاء في المعلومات أو التطابق مع الشخصية.<br>الصوت: لو جهازك فيه صوت عربي بنستخدمه، وإلا نص الرد بيتبعت لخدمة تحويل نص لكلام مجانية عشان يتنطق.</p>`;
    view.appendChild(about);
  }

  // ---------- تشغيل ----------
  window.addEventListener("hashchange", route);
  window.addEventListener("DOMContentLoaded", route);
  if (document.readyState !== "loading") route();
})();
