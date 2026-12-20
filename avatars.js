/* ============================================================
   مونس — رسّام الصور الرمزية (SVG)
   كل شخصية ليها صورة متولّدة من بياناتها، مش صورة خارجية.
   ده بيخلي التطبيق خفيف وسريع، وكل شخصية أصلية 100%.
   لو عايز تغيّر شكل شخصية: عدّل باراميترات avatar في characters.js
   ============================================================ */

(function () {
  const NS = "http://www.w3.org/2000/svg";

  // دالة صغيرة تبني عنصر SVG بسهولة
  function el(name, attrs) {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  // ضوء خفيف فوق الراس عشان الصورة تبان أعمق
  function glow(cx, cy, r, color) {
    return el("circle", { cx, cy, r, fill: color, opacity: "0.18" });
  }

  // ---------- الشعر: أشكال مختلفة ----------
  function hairBack(a) {
    const g = el("g", {});
    switch (a.hairStyle) {
      case "long":
        g.appendChild(el("path", {
          d: "M78 96c0-34 18-54 42-54s42 20 42 54c0 22 6 46 10 62h-28c-6-16-8-38-8-52-4 8-10 12-16 12s-12-4-16-12c0 14-2 36-8 52H68c4-16 10-40 10-62z",
          fill: a.hair
        }));
        break;
      case "bob":
        g.appendChild(el("path", {
          d: "M76 100c0-36 20-58 44-58s44 22 44 58c0 14 2 26 4 34-8 4-18 6-26 4 2-14 0-30-2-40-6 8-12 12-20 12s-14-4-20-12c-2 10-4 26-2 40-8 2-18 0-26-4 2-8 4-20 4-34z",
          fill: a.hair
        }));
        break;
      case "wrap":
        // طرحة: غطاء واسع حوالين الراس والرقبة
        g.appendChild(el("path", {
          d: "M120 40c-30 0-52 24-52 58 0 20 2 34 2 50 0 12-2 22-6 30 16 8 34 10 56 10s40-2 56-10c-4-8-6-18-6-30 0-16 2-30 2-50 0-34-22-58-52-58z",
          fill: a.wrapColor || a.hair
        }));
        break;
      case "bun":
        g.appendChild(el("circle", { cx: 120, cy: 44, r: 18, fill: a.hair }));
        g.appendChild(el("path", {
          d: "M80 104c0-32 18-52 40-52s40 20 40 52c0 10 2 18 4 24-8 2-16 2-22 0 2-10 0-22-2-30-6 8-12 10-20 10s-14-2-20-10c-2 8-4 20-2 30-6 2-14 2-22 0 2-6 4-14 4-24z",
          fill: a.hair
        }));
        break;
      case "curly":
        g.appendChild(el("path", { d: "M78 100c0-34 18-56 42-56s42 22 42 56v18H78z", fill: a.hair }));
        [[86, 62], [104, 50], [124, 48], [144, 56], [156, 74], [82, 82], [158, 92]].forEach(([x, y]) =>
          g.appendChild(el("circle", { cx: x, cy: y, r: 12, fill: a.hair }))
        );
        break;
      case "short":
        g.appendChild(el("path", { d: "M84 98c0-30 16-50 36-50s36 20 36 50c0 6 0 12-2 16H86c-2-4-2-10-2-16z", fill: a.hair }));
        break;
      case "none":
      default:
        break;
    }
    return g;
  }

  // ---------- الشعر الأمامي (الغرة) ----------
  function hairFront(a) {
    if (["long", "bob", "bun", "curly", "short"].indexOf(a.hairStyle) === -1) return el("g", {});
    const g = el("g", {});
    const shape = {
      long: "M88 92c4-18 16-28 32-28s28 10 32 28c-8-8-18-12-32-12s-24 4-32 12z",
      bob: "M88 92c4-18 16-28 32-28s28 10 32 28c-8-8-18-12-32-12s-24 4-32 12z",
      bun: "M92 92c4-16 14-26 28-26s24 10 28 26c-8-8-16-12-28-12s-20 4-28 12z",
      curly: "M90 90c6-16 18-24 30-24s24 8 30 24c-10-6-20-8-30-8s-20 2-30 8z",
      short: "M92 90c6-14 16-22 28-22s22 8 28 22c-8-6-18-8-28-8s-20 2-28 8z"
    }[a.hairStyle];
    g.appendChild(el("path", { d: shape, fill: a.hair, opacity: "0.92" }));
    return g;
  }

  // ---------- الإكسسوارات ----------
  function accessory(a) {
    const g = el("g", {});
    switch (a.accessory) {
      case "glasses":
        g.appendChild(el("rect", { x: 92, y: 108, width: 22, height: 17, rx: 7, fill: "none", stroke: "#1a1726", "stroke-width": 2.5, opacity: "0.85" }));
        g.appendChild(el("rect", { x: 126, y: 108, width: 22, height: 17, rx: 7, fill: "none", stroke: "#1a1726", "stroke-width": 2.5, opacity: "0.85" }));
        g.appendChild(el("path", { d: "M114 116h12", stroke: "#1a1726", "stroke-width": 2.5, opacity: "0.85" }));
        break;
      case "headphones":
        g.appendChild(el("path", { d: "M84 106c0-22 16-38 36-38s36 16 36 38", fill: "none", stroke: a.accent, "stroke-width": 6, "stroke-linecap": "round" }));
        g.appendChild(el("rect", { x: 74, y: 100, width: 14, height: 26, rx: 7, fill: a.accent }));
        g.appendChild(el("rect", { x: 152, y: 100, width: 14, height: 26, rx: 7, fill: a.accent }));
        break;
      case "earrings":
        g.appendChild(el("circle", { cx: 88, cy: 128, r: 4.5, fill: a.accent }));
        g.appendChild(el("circle", { cx: 152, cy: 128, r: 4.5, fill: a.accent }));
        break;
      case "scarf":
        g.appendChild(el("path", { d: "M96 152c8 8 16 11 24 11s16-3 24-11c4 6 6 12 6 18-10 8-20 11-30 11s-20-3-30-11c0-6 2-12 6-18z", fill: a.accent, opacity: "0.9" }));
        break;
      default:
        break;
    }
    return g;
  }

  // ---------- زوائد خيالية ----------
  function extras(a) {
    const g = el("g", {});
    if (a.extras === "antenna") {
      g.appendChild(el("path", { d: "M120 58v-14", stroke: a.accent, "stroke-width": 3, "stroke-linecap": "round" }));
      g.appendChild(el("circle", { cx: 120, cy: 40, r: 5, fill: a.accent }));
    }
    if (a.extras === "catEars") {
      g.appendChild(el("path", { d: "M92 66l-6-24 26 10z", fill: a.hair }));
      g.appendChild(el("path", { d: "M148 66l6-24-26 10z", fill: a.hair }));
    }
    if (a.extras === "horns") {
      g.appendChild(el("path", { d: "M100 60c-6-8-8-16-6-22 8 4 14 10 16 18z", fill: a.accent }));
      g.appendChild(el("path", { d: "M140 60c6-8 8-16 6-22-8 4-14 10-16 18z", fill: a.accent }));
    }
    return g;
  }

  // ---------- الوجه ----------
  function face(a) {
    const g = el("g", {});
    if (a.type === "robot") {
      // راس مربّع بحواف دايرية + شاشة عيون
      g.appendChild(el("rect", { x: 84, y: 66, width: 72, height: 76, rx: 24, fill: a.skin }));
      g.appendChild(el("rect", { x: 94, y: 88, width: 52, height: 30, rx: 15, fill: "#161222", opacity: "0.9" }));
      g.appendChild(el("circle", { cx: 110, cy: 103, r: 5, fill: a.accent }));
      g.appendChild(el("circle", { cx: 130, cy: 103, r: 5, fill: a.accent }));
      g.appendChild(el("path", { d: "M108 128q12 8 24 0", stroke: "#161222", "stroke-width": 3, fill: "none", "stroke-linecap": "round", opacity: "0.75" }));
      g.appendChild(el("circle", { cx: 84, cy: 104, r: 6, fill: a.accent, opacity: "0.55" }));
      g.appendChild(el("circle", { cx: 156, cy: 104, r: 6, fill: a.accent, opacity: "0.55" }));
      return g;
    }
    // راس إنسان
    g.appendChild(el("ellipse", { cx: 120, cy: 112, rx: 38, ry: 44, fill: a.skin }));
    // ودان
    g.appendChild(el("ellipse", { cx: 83, cy: 116, rx: 6, ry: 9, fill: a.skin }));
    g.appendChild(el("ellipse", { cx: 157, cy: 116, rx: 6, ry: 9, fill: a.skin }));
    // خدود
    g.appendChild(el("circle", { cx: 100, cy: 128, r: 8, fill: "#ff8f8f", opacity: "0.22" }));
    g.appendChild(el("circle", { cx: 140, cy: 128, r: 8, fill: "#ff8f8f", opacity: "0.22" }));
    // عيون
    [104, 136].forEach((x) => {
      g.appendChild(el("ellipse", { cx: x, cy: 116, rx: 6.5, ry: 7.5, fill: a.eyes || "#241a2e" }));
      g.appendChild(el("circle", { cx: x + 2, cy: 113, r: 2.2, fill: "#ffffff", opacity: "0.9" }));
    });
    // حواجب
    g.appendChild(el("path", { d: "M97 103q7-5 14-1", stroke: a.hair, "stroke-width": 3, fill: "none", "stroke-linecap": "round", opacity: "0.85" }));
    g.appendChild(el("path", { d: "M129 102q7-4 14 1", stroke: a.hair, "stroke-width": 3, fill: "none", "stroke-linecap": "round", opacity: "0.85" }));
    // مناخير وبوز
    g.appendChild(el("path", { d: "M120 122v6", stroke: "#00000022", "stroke-width": 2.5, "stroke-linecap": "round" }));
    g.appendChild(el("path", { d: "M110 136q10 9 20 0", stroke: a.eyes || "#241a2e", "stroke-width": 3, fill: "none", "stroke-linecap": "round", opacity: "0.8" }));
    return g;
  }

  // ---------- الجسم ----------
  function body(a) {
    const g = el("g", {});
    g.appendChild(el("path", { d: "M120 168c-26 0-48 12-56 30-3 7-5 14-6 22h124c-1-8-3-15-6-22-8-18-30-30-56-30z", fill: a.cloth }));
    // ياقة
    g.appendChild(el("path", { d: "M108 170q12 12 24 0", stroke: a.accent, "stroke-width": 4, fill: "none", "stroke-linecap": "round", opacity: "0.75" }));
    return g;
  }

  /**
   * توليد صورة SVG كاملة لشخصية.
   * @param {Object} a باراميترات الصورة
   * @param {string} id معرّف فريد للتدرّج
   */
  function avatar(a, id) {
    const svg = el("svg", { viewBox: "0 0 240 240", xmlns: NS, role: "img", "aria-hidden": "true" });
    const gid = "bg-" + (id || Math.random().toString(36).slice(2));

    const defs = el("defs", {});
    const grad = el("linearGradient", { id: gid, x1: "0", y1: "0", x2: "1", y2: "1" });
    grad.appendChild(el("stop", { offset: "0%", "stop-color": a.bg[0] }));
    grad.appendChild(el("stop", { offset: "100%", "stop-color": a.bg[1] }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    svg.appendChild(el("rect", { width: 240, height: 240, fill: `url(#${gid})` }));
    svg.appendChild(glow(120, 110, 86, a.accent));
    // نجوم خفيفة في الخلفية
    [[40, 44, 2.4], [196, 60, 2], [58, 186, 1.8], [190, 172, 2.2]].forEach(([x, y, r]) =>
      svg.appendChild(el("circle", { cx: x, cy: y, r, fill: "#ffffff", opacity: "0.22" }))
    );

    svg.appendChild(hairBack(a));
    svg.appendChild(extras(a));
    svg.appendChild(body(a));
    svg.appendChild(face(a));
    svg.appendChild(hairFront(a));
    svg.appendChild(accessory(a));
    return svg;
  }

  /** نفس الصورة لكن كنص SVG (للاستخدام في <img> أو التخزين) */
  function avatarMarkup(a, id) {
    return avatar(a, id).outerHTML;
  }

  window.MunisAvatar = { avatar, avatarMarkup };
})();
