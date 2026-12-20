/* ============================================================
   مونس — رسّام الصور الرمزية (SVG)
   كل شخصية ليها صورة متولّدة من بياناتها، مش صورة خارجية.
   ده بيخلي التطبيق خفيف وسريع، وكل شخصية أصلية 100%.
   عايز تغيّر شكل شخصية؟ عدّل باراميترات avatar في characters.js
   ============================================================ */

(function () {
  const NS = "http://www.w3.org/2000/svg";

  function el(name, attrs) {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  // تفتيح/تغميق لون بسيط (عشان نعمل ظلال من نفس لون البشرة)
  function shade(hex, amt) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // ---------- الشعر (الطبقة الخلفية) ----------
  function hairBack(a) {
    const g = el("g", {});
    const style = a.hairStyle;
    if (style === "long") {
      g.appendChild(el("path", {
        d: "M82 104c0-32 17-52 38-52s38 20 38 52c0 34 5 60 9 78H73c4-18 9-44 9-78z",
        fill: a.hair
      }));
    } else if (style === "bob") {
      g.appendChild(el("path", {
        d: "M82 104c0-32 17-52 38-52s38 20 38 52c0 16 3 30 6 40-9 5-21 7-30 4 3-16 1-34-1-44-4 8-10 12-13 12s-9-4-13-12c-2 10-4 28-1 44-9 3-21 1-30-4 3-10 6-24 6-40z",
        fill: a.hair
      }));
    } else if (style === "bun") {
      g.appendChild(el("circle", { cx: 120, cy: 52, r: 17, fill: a.hair }));
      g.appendChild(el("path", {
        d: "M84 106c0-30 16-50 36-50s36 20 36 50c0 10 2 18 4 24-8 3-17 3-24 1 2-12 1-24-1-32-4 8-9 11-15 11s-11-3-15-11c-2 8-3 20-1 32-7 2-16 2-24-1 2-6 4-14 4-24z",
        fill: a.hair
      }));
    } else if (style === "curly") {
      g.appendChild(el("path", { d: "M80 104c0-32 18-52 40-52s40 20 40 52v22H80z", fill: a.hair }));
      [[86, 70, 13], [104, 56, 13], [124, 52, 13], [144, 60, 13], [158, 78, 12], [82, 90, 11], [160, 96, 11]]
        .forEach(([x, y, r]) => g.appendChild(el("circle", { cx: x, cy: y, r, fill: a.hair })));
    } else if (style === "short") {
      g.appendChild(el("path", { d: "M86 102c0-28 15-46 34-46s34 18 34 46c0 6 0 12-2 16H88c-2-4-2-10-2-16z", fill: a.hair }));
    } else if (style === "wrap") {
      // طرحة: غطاء بيدور حوالين الراس والرقبة
      g.appendChild(el("path", {
        d: "M120 52c-30 0-50 24-50 56 0 20 1 34 1 50 0 14-3 26-8 36 18 9 37 12 57 12s39-3 57-12c-5-10-8-22-8-36 0-16 1-30 1-50 0-32-20-56-50-56z",
        fill: a.wrapColor || a.hair
      }));
      g.appendChild(el("path", {
        d: "M120 52c-30 0-50 24-50 56 0 6 0 12 1 18 6-26 24-44 49-44s43 18 49 44c1-6 1-12 1-18 0-32-20-56-50-56z",
        fill: shade(a.wrapColor || a.hair, 26),
        opacity: "0.55"
      }));
    }
    return g;
  }

  // ---------- الشعر (الطبقة الأمامية: الغرة) ----------
  function hairFront(a) {
    const g = el("g", {});
    const style = a.hairStyle;
    if (["long", "bob", "bun", "curly", "short"].indexOf(style) === -1) return g;
    // غرة متعرجة بسيطة فوق الجبهة
    g.appendChild(el("path", {
      d: "M87 96c2-22 15-38 33-38s31 16 33 38c-3-9-9-15-16-18-5 9-11 13-17 13s-12-4-17-13c-7 3-13 9-16 18z",
      fill: a.hair
    }));
    // لمعة خفيفة في الشعر
    g.appendChild(el("path", {
      d: "M100 74c6-8 14-12 22-12",
      stroke: "#ffffff",
      "stroke-width": 4,
      "stroke-linecap": "round",
      fill: "none",
      opacity: "0.16"
    }));
    return g;
  }

  // ---------- إكسسوارات ----------
  function accessory(a) {
    const g = el("g", {});
    if (a.accessory === "glasses") {
      g.appendChild(el("rect", { x: 90, y: 100, width: 24, height: 19, rx: 8, fill: "none", stroke: "#151221", "stroke-width": 2.6, opacity: "0.8" }));
      g.appendChild(el("rect", { x: 126, y: 100, width: 24, height: 19, rx: 8, fill: "none", stroke: "#151221", "stroke-width": 2.6, opacity: "0.8" }));
      g.appendChild(el("path", { d: "M114 109h12", stroke: "#151221", "stroke-width": 2.6, opacity: "0.8" }));
    } else if (a.accessory === "headphones") {
      g.appendChild(el("path", { d: "M84 100c0-22 16-38 36-38s36 16 36 38", fill: "none", stroke: a.accent, "stroke-width": 6, "stroke-linecap": "round" }));
      g.appendChild(el("rect", { x: 73, y: 94, width: 14, height: 28, rx: 7, fill: a.accent }));
      g.appendChild(el("rect", { x: 153, y: 94, width: 14, height: 28, rx: 7, fill: a.accent }));
    } else if (a.accessory === "earrings") {
      g.appendChild(el("circle", { cx: 84, cy: 122, r: 4.5, fill: a.accent }));
      g.appendChild(el("circle", { cx: 156, cy: 122, r: 4.5, fill: a.accent }));
    } else if (a.accessory === "scarf") {
      g.appendChild(el("path", { d: "M100 150c7 7 13 10 20 10s13-3 20-10c4 5 6 10 6 15-9 7-17 10-26 10s-17-3-26-10c0-5 2-10 6-15z", fill: a.accent, opacity: "0.92" }));
    }
    return g;
  }

  // ---------- زوائد خيالية ----------
  function extras(a) {
    const g = el("g", {});
    if (a.extras === "antenna") {
      g.appendChild(el("path", { d: "M120 56V42", stroke: a.accent, "stroke-width": 3, "stroke-linecap": "round" }));
      g.appendChild(el("circle", { cx: 120, cy: 38, r: 5.5, fill: a.accent }));
    } else if (a.extras === "catEars") {
      g.appendChild(el("path", { d: "M94 66 86 40l26 12z", fill: a.hair }));
      g.appendChild(el("path", { d: "M146 66l8-26-26 12z", fill: a.hair }));
      g.appendChild(el("path", { d: "M97 62l-4-12 12 6z", fill: a.accent, opacity: "0.75" }));
      g.appendChild(el("path", { d: "M143 62l4-12-12 6z", fill: a.accent, opacity: "0.75" }));
    } else if (a.extras === "horns") {
      g.appendChild(el("path", { d: "M104 60c-8-8-10-18-8-24 9 5 15 12 18 21z", fill: a.accent }));
      g.appendChild(el("path", { d: "M136 60c8-8 10-18 8-24-9 5-15 12-18 21z", fill: a.accent }));
    }
    return g;
  }

  // ---------- الوجه ----------
  function face(a) {
    const g = el("g", {});

    if (a.type === "robot") {
      g.appendChild(el("rect", { x: 86, y: 64, width: 68, height: 78, rx: 24, fill: a.skin }));
      g.appendChild(el("rect", { x: 95, y: 88, width: 50, height: 30, rx: 15, fill: "#171326", opacity: "0.92" }));
      g.appendChild(el("circle", { cx: 111, cy: 103, r: 5.5, fill: a.accent }));
      g.appendChild(el("circle", { cx: 129, cy: 103, r: 5.5, fill: a.accent }));
      g.appendChild(el("path", { d: "M108 126q12 9 24 0", stroke: "#171326", "stroke-width": 3.2, fill: "none", "stroke-linecap": "round", opacity: "0.8" }));
      g.appendChild(el("circle", { cx: 86, cy: 104, r: 6, fill: a.accent, opacity: "0.5" }));
      g.appendChild(el("circle", { cx: 154, cy: 104, r: 6, fill: a.accent, opacity: "0.5" }));
      g.appendChild(el("path", { d: "M104 132h32", stroke: a.accent, "stroke-width": 2, opacity: "0.35" }));
      return g;
    }

    // رقبة
    g.appendChild(el("path", { d: "M110 138h20v16c0 4-4 6-10 6s-10-2-10-6z", fill: shade(a.skin, -14) }));
    // راس
    g.appendChild(el("ellipse", { cx: 120, cy: 106, rx: 36, ry: 42, fill: a.skin }));
    // ظل خفيف على جانب الوش
    g.appendChild(el("ellipse", { cx: 104, cy: 112, rx: 20, ry: 30, fill: shade(a.skin, -10), opacity: "0.25" }));
    // ودان
    g.appendChild(el("ellipse", { cx: 84, cy: 112, rx: 6, ry: 9, fill: shade(a.skin, -6) }));
    g.appendChild(el("ellipse", { cx: 156, cy: 112, rx: 6, ry: 9, fill: shade(a.skin, -6) }));
    // خدود
    g.appendChild(el("ellipse", { cx: 101, cy: 122, rx: 8, ry: 5, fill: "#ff8f8f", opacity: "0.28" }));
    g.appendChild(el("ellipse", { cx: 139, cy: 122, rx: 8, ry: 5, fill: "#ff8f8f", opacity: "0.28" }));
    // عيون
    [105, 135].forEach((x) => {
      g.appendChild(el("ellipse", { cx: x, cy: 108, rx: 7, ry: 8.4, fill: "#ffffff", opacity: "0.92" }));
      g.appendChild(el("circle", { cx: x, cy: 109, r: 4.4, fill: a.eyes || "#2a1f36" }));
      g.appendChild(el("circle", { cx: x - 1.6, cy: 106.4, r: 1.7, fill: "#ffffff" }));
      g.appendChild(el("circle", { cx: x + 1.8, cy: 111, r: 1, fill: "#ffffff", opacity: "0.7" }));
      // رمش
      g.appendChild(el("path", { d: `M${x - 8} 100.5q8-4 16 0`, stroke: a.eyes || "#2a1f36", "stroke-width": 2.2, fill: "none", "stroke-linecap": "round", opacity: "0.75" }));
    });
    // حواجب
    g.appendChild(el("path", { d: "M96 94q9-5 17 0", stroke: a.hair, "stroke-width": 3, fill: "none", "stroke-linecap": "round", opacity: "0.9" }));
    g.appendChild(el("path", { d: "M127 94q8-5 17 0", stroke: a.hair, "stroke-width": 3, fill: "none", "stroke-linecap": "round", opacity: "0.9" }));
    // مناخير
    g.appendChild(el("path", { d: "M120 114v6q0 3-3 3", stroke: shade(a.skin, -34), "stroke-width": 2.2, fill: "none", "stroke-linecap": "round", opacity: "0.55" }));
    // بوز
    g.appendChild(el("path", { d: "M111 130q9 8 18 0", stroke: shade(a.skin, -70), "stroke-width": 2.8, fill: "none", "stroke-linecap": "round", opacity: "0.8" }));
    return g;
  }

  // ---------- الجسم ----------
  function body(a) {
    const g = el("g", {});
    g.appendChild(el("path", { d: "M120 156c-28 0-50 14-58 34-3 8-5 16-6 26h128c-1-10-3-18-6-26-8-20-30-34-58-34z", fill: a.cloth }));
    // ياقة
    g.appendChild(el("path", { d: "M106 160q14 14 28 0", stroke: a.accent, "stroke-width": 4.5, fill: "none", "stroke-linecap": "round", opacity: "0.8" }));
    // ظل تحت الرقبة
    g.appendChild(el("path", { d: "M108 158h24v10c-8 6-16 6-24 0z", fill: "#000000", opacity: "0.18" }));
    return g;
  }

  /**
   * صورة SVG كاملة لشخصية.
   * @param {Object} a باراميترات الصورة
   * @param {string} id معرّف فريد للتدرّج
   */
  function avatar(a, id) {
    const svg = el("svg", { viewBox: "0 0 240 240", xmlns: NS, role: "img", "aria-hidden": "true" });
    const gid = "bg-" + (id || Math.random().toString(36).slice(2)).replace(/[^a-z0-9-]/gi, "");

    const defs = el("defs", {});
    const grad = el("linearGradient", { id: gid, x1: "0", y1: "0", x2: "1", y2: "1" });
    grad.appendChild(el("stop", { offset: "0%", "stop-color": a.bg[0] }));
    grad.appendChild(el("stop", { offset: "100%", "stop-color": a.bg[1] }));
    defs.appendChild(grad);
    // هالة ناعمة ورا الراس
    const rad = el("radialGradient", { id: gid + "-glow" });
    rad.appendChild(el("stop", { offset: "0%", "stop-color": a.accent, "stop-opacity": "0.55" }));
    rad.appendChild(el("stop", { offset: "100%", "stop-color": a.accent, "stop-opacity": "0" }));
    defs.appendChild(rad);
    svg.appendChild(defs);

    svg.appendChild(el("rect", { width: 240, height: 240, fill: `url(#${gid})` }));
    svg.appendChild(el("circle", { cx: 120, cy: 110, r: 96, fill: `url(#${gid}-glow)`, opacity: "0.5" }));
    svg.appendChild(el("circle", { cx: 120, cy: 110, r: 78, fill: "none", stroke: a.accent, "stroke-width": 1, opacity: "0.25" }));

    // نجوم
    [[42, 48, 2.4], [198, 62, 2], [56, 190, 1.8], [192, 176, 2.2], [120, 26, 1.6]]
      .forEach(([x, y, r]) => svg.appendChild(el("circle", { cx: x, cy: y, r, fill: "#ffffff", opacity: "0.25" })));

    svg.appendChild(hairBack(a));
    svg.appendChild(extras(a));
    svg.appendChild(body(a));
    svg.appendChild(face(a));
    svg.appendChild(hairFront(a));
    svg.appendChild(accessory(a));
    return svg;
  }

  function avatarMarkup(a, id) {
    return avatar(a, id).outerHTML;
  }

  window.MunisAvatar = { avatar, avatarMarkup };
})();
