/* =====================================================
   إعدادات يمكنك تعديلها
   ===================================================== */
const CONFIG = {
  // المنطقة الزمنية للساعة (ليبيا)
  timezone: "Africa/Tripoli",

  // تصحيح التاريخ الهجري بالأيام: 0 = بدون تغيير، 1 = يوم أكثر، -1 = يوم أقل
  // (التقويم الهجري قد يختلف يوماً حسب رؤية الهلال، عدّل هذه القيمة لتطابق تقويم بلدك)
  hijriOffset: 0,

  // اسم مساحة عدّاد الزيارات (لا تغيّره بعد النشر وإلا بدأ العدّ من الصفر)
  counterNamespace: "H07-2026",
  counterKey: "visits",
};

const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* =====================================================
   1) أنيميشن دخول البطاقة والشريط عند فتح الصفحة
   ===================================================== */
(function entrance() {
  const go = () => requestAnimationFrame(() =>
    requestAnimationFrame(() => document.body.classList.remove("preload")));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
})();

/* =====================================================
   2) خطوط دارة تركوازية تملأ الخلفية كلها + تيار كهربائي يمرّ عليها
   - الخطوط تُولَّد بالكود بنفس الشكل في كل مرة (بدون صورة)
   - تُرسم مرة واحدة على طبقة ثابتة، ثم تمرّ فوقها نبضات ضوء متحركة
   ===================================================== */
(function circuit() {
  const lineCv = $("circuitLines");
  const pulseCv = $("circuit");
  if (!lineCv || !pulseCv) return;
  const lctx = lineCv.getContext("2d");
  const pctx = pulseCv.getContext("2d");

  // أجهزة ضعيفة: نقلل عدد النبضات لتبقى الصفحة خفيفة
  const weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
  const COUNT = weak ? 5 : 10;   // عدد النبضات في نفس الوقت
  const FPS = 30;                // نرسم 30 إطاراً في الثانية فقط (أخف من 60)

  let W = 0, H = 0, cell = 56, TRAIL = 220;
  let N = [], adj = [], flash = new Float32Array(0), pulses = [];

  const rnd = (a, b) => a + Math.random() * (b - a);

  // مولّد أرقام عشوائية ثابت: يعطي نفس شكل الدارة في كل مرة
  function seeded(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // بناء الدارة: مسارات تمشي على شبكة وتنعطف بزاوية قائمة، حتى تمتلئ الشاشة كلها
  function build() {
    const rand = seeded(20260707);
    cell = Math.max(44, Math.min(64, Math.round(Math.min(W, H) / 11)));
    TRAIL = cell * 4;
    const cols = Math.ceil(W / cell) + 2, rows = Math.ceil(H / cell) + 2;
    const M = cols * rows;
    const id = (c, r) => r * cols + c;
    const edges = new Set();
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const target = Math.round(M * 0.6);              // كثافة الخطوط (زِد الرقم لخطوط أكثر)

    // نقسّم الشاشة إلى مناطق (4×3) ونبدأ كل مسار جديد من المنطقة الأقل خطوطاً
    // حتى تمتلئ الشاشة كلها بالتساوي ولا تتجمع الخطوط في جهة واحدة
    const BX = 4, BY = 3;
    const counts = new Array(BX * BY).fill(0);
    const blockOf = (c, r) =>
      Math.min(BY - 1, Math.floor((r / rows) * BY)) * BX + Math.min(BX - 1, Math.floor((c / cols) * BX));

    for (let guard = 0; edges.size < target && guard < 5000; guard++) {
      const min = Math.min(...counts);
      const pool = [];
      counts.forEach((v, i) => { if (v === min) pool.push(i); });
      const blk = pool[Math.floor(rand() * pool.length)];
      const bx = blk % BX, by = Math.floor(blk / BX);
      const c0 = Math.floor((bx * cols) / BX), c1 = Math.max(c0 + 1, Math.floor(((bx + 1) * cols) / BX));
      const r0 = Math.floor((by * rows) / BY), r1 = Math.max(r0 + 1, Math.floor(((by + 1) * rows) / BY));
      let c = c0 + Math.floor(rand() * (c1 - c0));
      let r = r0 + Math.floor(rand() * (r1 - r0));
      let d = Math.floor(rand() * 4);
      counts[blk] += 0.01;                           // يمنع التعلق إن لم يُضَف شيء

      const segs = 2 + Math.floor(rand() * 4);
      for (let s = 0; s < segs; s++) {
        const len = 2 + Math.floor(rand() * 6);
        for (let k = 0; k < len; k++) {
          const nc = c + dirs[d][0], nr = r + dirs[d][1];
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) break;
          let a = id(c, r), b = id(nc, nr);
          if (a > b) { const t = a; a = b; b = t; }
          if (!edges.has(a * M + b)) { edges.add(a * M + b); counts[blockOf(c, r)]++; }
          c = nc; r = nr;
        }
        d = d < 2 ? 2 + Math.floor(rand() * 2) : Math.floor(rand() * 2);   // انعطاف 90 درجة
      }
    }

    const ox0 = (W - Math.floor(W / cell) * cell) / 2;
    const oy0 = (H - Math.floor(H / cell) * cell) / 2;
    const idx = new Map();
    N = []; adj = [];
    const node = (g) => {
      let i = idx.get(g);
      if (i === undefined) {
        i = N.length; idx.set(g, i);
        N.push([(g % cols - 1) * cell + ox0, (Math.floor(g / cols) - 1) * cell + oy0]);
        adj.push([]);
      }
      return i;
    };
    const E = [];
    edges.forEach((k) => {
      const i = node(Math.floor(k / M)), j = node(k % M);
      adj[i].push(j); adj[j].push(i); E.push([i, j]);
    });
    flash = new Float32Array(N.length);
    return E;
  }

  // رسم الخطوط الثابتة (مرة واحدة فقط عند تغيّر المقاس)
  function drawStatic(E) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    lineCv.width = Math.round(W * dpr);
    lineCv.height = Math.round(H * dpr);
    lineCv.style.width = W + "px";
    lineCv.style.height = H + "px";
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lctx.clearRect(0, 0, W, H);

    lctx.strokeStyle = "rgba(64,224,208,0.26)";      // لون الخطوط (تركوازي)
    lctx.lineWidth = 1.2;
    lctx.lineCap = "round";
    lctx.beginPath();
    E.forEach(([a, b]) => { lctx.moveTo(N[a][0], N[a][1]); lctx.lineTo(N[b][0], N[b][1]); });
    lctx.stroke();

    // نقاط التوصيل: حلقة عند نهاية كل مسار، ونقطة صغيرة عند التفرعات
    lctx.strokeStyle = "rgba(64,224,208,0.5)";
    lctx.fillStyle = "rgba(64,224,208,0.7)";
    lctx.lineWidth = 1.2;
    N.forEach((p, i) => {
      const dg = adj[i].length;
      if (dg === 1) {
        lctx.beginPath(); lctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2); lctx.stroke();
        lctx.beginPath(); lctx.arc(p[0], p[1], 1.6, 0, Math.PI * 2); lctx.fill();
      } else if (dg >= 3) {
        lctx.beginPath(); lctx.arc(p[0], p[1], 1.8, 0, Math.PI * 2); lctx.fill();
      }
    });
  }

  const dist = (a, b) => Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]);

  function spawn(ageNow) {
    let a;
    do { a = Math.floor(Math.random() * N.length); } while (!adj[a].length);
    const b = adj[a][Math.floor(Math.random() * adj[a].length)];
    const life = rnd(5, 9);
    return {
      a, b, d: 0, len: dist(a, b), speed: rnd(150, 260),
      pts: [[N[a][0], N[a][1]]], hx: N[a][0], hy: N[a][1],
      life, age: ageNow ? rnd(0, life * 0.6) : 0,
    };
  }

  // تحريك النبضة على الخط. عند العقدة تميل لمتابعة الاتجاه نفسه، وأحياناً تنعطف
  function step(p, dt) {
    p.age += dt;
    p.d += p.speed * dt;
    while (p.d >= p.len) {
      p.d -= p.len;
      flash[p.b] = 1;
      const options = adj[p.b].filter((n) => n !== p.a);
      let next;
      if (!options.length) next = p.a;               // نهاية مسدودة: ترجع
      else {
        const dx = N[p.b][0] - N[p.a][0], dy = N[p.b][1] - N[p.a][1];
        const straight = options.find((n) =>
          Math.abs(N[n][0] - N[p.b][0] - dx) < 1 && Math.abs(N[n][1] - N[p.b][1] - dy) < 1);
        next = (straight !== undefined && Math.random() < 0.8)
          ? straight : options[Math.floor(Math.random() * options.length)];
      }
      p.pts.push([N[p.b][0], N[p.b][1]]);
      p.a = p.b; p.b = next; p.len = dist(p.a, p.b);
    }
    const t = p.d / p.len;
    p.hx = N[p.a][0] + (N[p.b][0] - N[p.a][0]) * t;
    p.hy = N[p.a][1] + (N[p.b][1] - N[p.a][1]) * t;
  }

  // الذيل: من رأس النبضة إلى الخلف بطول TRAIL فقط
  function trail(p) {
    const out = [[p.hx, p.hy]];
    let rem = TRAIL, px = p.hx, py = p.hy, keepFrom = 0;
    for (let i = p.pts.length - 1; i >= 0; i--) {
      const q = p.pts[i];
      const seg = Math.hypot(q[0] - px, q[1] - py);
      if (seg >= rem) {
        const k = rem / seg;
        out.push([px + (q[0] - px) * k, py + (q[1] - py) * k]);
        keepFrom = i; rem = 0;
        break;
      }
      out.push(q); rem -= seg; px = q[0]; py = q[1];
    }
    if (rem === 0 && keepFrom > 0) p.pts = p.pts.slice(keepFrom);
    return out;
  }

  function draw(p, alpha) {
    const pts = trail(p);
    let acc = 0;
    pctx.lineCap = "round";
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const L = Math.hypot(x2 - x1, y2 - y1);
      const a0 = alpha * Math.pow(Math.max(0, 1 - acc / TRAIL), 1.6);
      const a1 = alpha * Math.pow(Math.max(0, 1 - (acc + L) / TRAIL), 1.6);
      acc += L;
      const g = pctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, `rgba(64,224,208,${a0 * 0.32})`);
      g.addColorStop(1, `rgba(64,224,208,${a1 * 0.32})`);
      pctx.strokeStyle = g;                          // توهج تركوازي
      pctx.lineWidth = 6;
      pctx.beginPath(); pctx.moveTo(x1, y1); pctx.lineTo(x2, y2); pctx.stroke();
      const g2 = pctx.createLinearGradient(x1, y1, x2, y2);
      g2.addColorStop(0, `rgba(215,255,250,${a0})`);
      g2.addColorStop(1, `rgba(215,255,250,${a1})`);
      pctx.strokeStyle = g2;                         // قلب النبضة الساطع
      pctx.lineWidth = 2.2;
      pctx.beginPath(); pctx.moveTo(x1, y1); pctx.lineTo(x2, y2); pctx.stroke();
    }
    // رأس النبضة
    const r = 17;
    const rg = pctx.createRadialGradient(p.hx, p.hy, 0, p.hx, p.hy, r);
    rg.addColorStop(0, `rgba(240,255,253,${0.95 * alpha})`);
    rg.addColorStop(0.35, `rgba(64,224,208,${0.4 * alpha})`);
    rg.addColorStop(1, "rgba(64,224,208,0)");
    pctx.fillStyle = rg;
    pctx.beginPath(); pctx.arc(p.hx, p.hy, r, 0, Math.PI * 2); pctx.fill();
  }

  let last = 0, running = false;

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = (now - last) / 1000;
    if (dt < 1 / FPS - 0.003) return;                // تحديد المعدل بـ 30 إطاراً
    last = now;
    const stepDt = Math.min(dt, 0.1);

    pctx.clearRect(0, 0, W, H);
    pctx.globalCompositeOperation = "lighter";       // الضوء يتجمع فوق الخطوط

    for (let i = 0; i < pulses.length; i++) {
      if (pulses[i].age > pulses[i].life) pulses[i] = spawn(false);
      const p = pulses[i];
      step(p, stepDt);
      draw(p, Math.max(0, Math.min(1, p.age / 0.6, (p.life - p.age) / 0.8)));
    }

    // وميض العقد عند مرور التيار
    pctx.lineWidth = 1.5;
    for (let i = 0; i < N.length; i++) {
      if (flash[i] < 0.03) { flash[i] = 0; continue; }
      pctx.strokeStyle = `rgba(150,255,243,${flash[i] * 0.7})`;
      pctx.beginPath();
      pctx.arc(N[i][0], N[i][1], 6 + (1 - flash[i]) * 10, 0, Math.PI * 2);
      pctx.stroke();
      flash[i] *= 0.9;
    }
  }

  // الحجم: نبني الدارة من جديد فقط عند تغيّر العرض أو زيادة الارتفاع كثيراً
  // (حتى لا تتغير الخطوط عند ظهور واختفاء شريط المتصفح في الجوال)
  function setup(force) {
    const w = document.documentElement.clientWidth;
    const h = Math.max(document.documentElement.clientHeight, window.innerHeight);
    if (!force && w === W && h <= H && H - h < 180) return;
    W = w; H = h;
    const E = build();
    drawStatic(E);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    pulseCv.width = Math.round(W * dpr);
    pulseCv.height = Math.round(H * dpr);
    pulseCv.style.width = W + "px";
    pulseCv.style.height = H + "px";
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pulses = reduceMotion ? [] : Array.from({ length: COUNT }, () => spawn(true));
  }

  let timer = 0;
  window.addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(() => setup(false), 150); });
  setup(true);
  if (!reduceMotion && !running) { running = true; requestAnimationFrame(frame); }
})();

/* =====================================================
   3) الساعة (24 ساعة) والتاريخ الميلادي والهجري
   ===================================================== */
(function clock() {
  const h = $("clkH"), m = $("clkM"), s = $("clkS");
  if (!h) return;

  let fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: CONFIG.timezone,
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hourCycle: "h23",
    });
  } catch (e) {
    fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    });
  }

  const gEl = $("dateG"), hEl = $("dateH");
  let gFmt = null, hFmt = null;
  try {
    gFmt = new Intl.DateTimeFormat("ar-LY-u-ca-gregory-nu-latn", {
      timeZone: CONFIG.timezone, weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
  } catch (e) {}
  try {
    hFmt = new Intl.DateTimeFormat("ar-LY-u-ca-islamic-umalqura-nu-latn", {
      timeZone: CONFIG.timezone, day: "numeric", month: "long", year: "numeric",
    });
  } catch (e) {}

  let lastDay = "";
  function updateDates(now) {
    if (!gFmt || !gEl) return;
    const g = gFmt.format(now);
    if (g === lastDay) return;          // لا نعيد الحساب إلا عند تغيّر اليوم
    lastDay = g;
    gEl.textContent = g;
    if (hFmt && hEl) {
      hEl.textContent = hFmt.format(new Date(now.getTime() + CONFIG.hijriOffset * 86400000));
    }
  }

  function tick() {
    if (document.hidden) return;
    const now = new Date();
    const parts = fmt.formatToParts(now);
    const get = (t) => parts.find((p) => p.type === t).value;
    h.textContent = get("hour");
    m.textContent = get("minute");
    s.textContent = get("second");
    updateDates(now);
  }

  tick();
  (function loop() {
    tick();
    setTimeout(loop, 1000 - (Date.now() % 1000) + 5);   // نحدّث مع بداية كل ثانية
  })();
  document.addEventListener("visibilitychange", tick);
})();

/* =====================================================
   4) عدد الزيارات (مرة واحدة لكل متصفح)
   ===================================================== */
(function views() {
  const out = $("viewCount");
  if (!out) return;
  const base = "https://abacus.jasoncameron.dev";
  const path = `${CONFIG.counterNamespace}/${CONFIG.counterKey}`;
  const FLAG = "hussein07_visited";

  let seen = false;
  try { seen = localStorage.getItem(FLAG) === "1"; } catch (e) {}

  async function call(op) {
    const res = await fetch(`${base}/${op}/${path}`);
    if (!res.ok) throw new Error(res.status);
    return (await res.json()).value;
  }

  (async () => {
    try {
      let value;
      if (seen) {
        try { value = await call("get"); } catch (e) { value = await call("hit"); }
      } else {
        value = await call("hit");
        try { localStorage.setItem(FLAG, "1"); } catch (e) {}
      }
      out.textContent = Number(value).toLocaleString("en");
    } catch (e) {
      out.textContent = "—";
    }
  })();
})();

/* =====================================================
   5) شريط التنقل (تمييز القسم الحالي أثناء التمرير)
   ===================================================== */
(function nav() {
  const tabs = [...document.querySelectorAll(".tab")];
  if (!tabs.length) return;

  function setActive(id) {
    document.body.dataset.section = id;
    tabs.forEach((t) => {
      const on = t.dataset.target === id;
      t.classList.toggle("active", on);
      if (on) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    });
  }

  tabs.forEach((t) => t.addEventListener("click", () => setActive(t.dataset.target)));

  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }),
    { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
  );
  tabs.forEach((t) => {
    const sec = document.getElementById(t.dataset.target);
    if (sec) io.observe(sec);
  });
})();

/* =====================================================
   6) ظهور الأقسام تدريجياً عند التمرير
   ===================================================== */
(function reveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.2 });
  items.forEach((el) => io.observe(el));
})();

/* =====================================================
   7) قفل التمرير على الحاسوب (التنقل من الشريط فقط)
   ===================================================== */
(function lockDesktop() {
  const root = document.documentElement;
  const mq = window.matchMedia("(hover: hover) and (pointer: fine)");

  function apply() { root.classList.toggle("lock", mq.matches); }
  if (mq.addEventListener) mq.addEventListener("change", apply);
  apply();

  // عند تغيير حجم النافذة نعيد القسم الحالي إلى موضعه حتى لا ينزلق بين قسمين
  window.addEventListener("resize", () => {
    if (!root.classList.contains("lock")) return;
    const sec = document.getElementById(document.body.dataset.section);
    if (sec) sec.scrollIntoView({ behavior: "instant", block: "start" });
  });
})();

/* =====================================================
   8) بطاقة الرئيسية بمقاس يناسب الشاشة
   تُصغَّر تلقائياً إذا كانت الشاشة قصيرة، فلا تنزل الصفحة إلى أسفل
   ===================================================== */
(function fitHome() {
  const home = $("home");
  const card = $("card");
  if (!home || !card) return;

  const OVERHANG = 62;   // ارتفاع صورة البروفايل البارزة فوق البطاقة
  const MIN_ZOOM = 0.62; // لا نصغّر أكثر من هذا حتى تبقى القراءة ممكنة
  let queued = false;

  function fit() {
    queued = false;
    card.style.zoom = "1";                          // نقيس بالحجم الطبيعي
    const natural = card.offsetHeight + OVERHANG;
    const cs = getComputedStyle(home);
    const viewH = Math.min(window.innerHeight, document.documentElement.clientHeight);
    const avail = viewH - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const z = Math.max(MIN_ZOOM, Math.min(1, avail / natural));
    card.style.zoom = z < 0.999 ? String(z) : "1";
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(fit);
  }

  window.addEventListener("resize", queue);
  window.addEventListener("orientationchange", queue);
  new ResizeObserver(queue).observe(card);
  queue();
})();