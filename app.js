(function () {
  var NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (v, d) { return v == null ? "—" : v.toFixed(d).replace(".", ","); };
  var ORDER = ["-20", "16", "72"];
  var COLORS = { "-20": "var(--c1)", "16": "var(--c2)", "72": "var(--c3)" };
  var MARK = { "-20": "circle", "16": "square", "72": "triangle" };
  var DASH = { "-20": "", "16": "", "72": "6 4" };
  function el(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function add(parent, html, tag) {
    var n = document.createElement(tag || "li"); n.innerHTML = html; parent.appendChild(n); return n;
  }


  // ---- подсказки «?»: формула и расчёт
  var pop = document.createElement("div");
  pop.className = "pop"; pop.setAttribute("role", "dialog"); pop.hidden = true;
  document.body.appendChild(pop);
  var openBtn = null;
  function closePop() {
    if (openBtn) openBtn.setAttribute("aria-expanded", "false");
    openBtn = null; pop.hidden = true;
  }
  function openPop(b, h) {
    if (openBtn) openBtn.setAttribute("aria-expanded", "false");
    openBtn = b; b.setAttribute("aria-expanded", "true");
    pop.innerHTML = (h.f ? "<b>" + h.f + "</b>" : "") + (h.c ? "<pre>" + h.c + "</pre>" : "") + (h.n ? "<p>" + h.n + "</p>" : "");
    pop.hidden = false;
    var r = b.getBoundingClientRect(), w = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    var top = r.bottom + 8;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 8);
    pop.style.left = left + "px"; pop.style.top = top + "px";
  }
  function help(h) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "q"; b.textContent = "?";
    b.setAttribute("aria-label", "Как получено это значение"); b.setAttribute("aria-expanded", "false");
    b.onclick = function (e) { e.stopPropagation(); if (openBtn === b) closePop(); else openPop(b, h); };
    return b;
  }
  document.addEventListener("click", function (e) { if (!pop.contains(e.target)) closePop(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openBtn) { var b = openBtn; closePop(); b.focus(); } });
  window.addEventListener("scroll", closePop, true);
  window.addEventListener("resize", closePop);

  // переключатель темы
  var themeBtn = $("themeBtn"), root = document.documentElement;
  function paintTheme() {
    var light = root.dataset.theme === "light";
    themeBtn.setAttribute("aria-pressed", light ? "true" : "false");
    var label = light ? "Тёмная тема" : "Светлая тема";
    themeBtn.setAttribute("aria-label", label); themeBtn.title = label;
  }
  themeBtn.onclick = function () {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    paintTheme();
  };
  paintTheme();

  // подвал
  (function () {
    var v = DATA.video || {}, box = $("videoFrame");
    if (v.file) {
      var m = document.createElement("video");
      m.controls = true; m.preload = "metadata"; m.playsInline = true;
      if (v.poster) m.poster = v.poster;
      m.addEventListener("error", function () {
        box.textContent = ""; box.classList.add("empty"); box.textContent = "Видео появится здесь";
      }, true);
      m.src = v.file; box.appendChild(m);
    } else if (v.embed) {
      var u = v.embed, id;
      if ((id = u.match(/(?:youtu\.be\/|[?&]v=|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{6,})/))) u = "https://www.youtube.com/embed/" + id[1];
      else if ((id = u.match(/rutube\.ru\/(?:video|play\/embed)\/([\w-]+)/))) u = "https://rutube.ru/play/embed/" + id[1];
      var f = document.createElement("iframe");
      f.src = u; f.title = "Видео проекта"; f.allowFullscreen = true; f.loading = "lazy";
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      box.appendChild(f);
    } else {
      box.classList.add("empty"); box.textContent = "Видео появится здесь";
    }
  })();
  $("people").innerHTML = "Автор: " + DATA.people.author + (DATA.people.advisor ? "<br>Руководитель: " + DATA.people.advisor : "");

  // hero
  var hero = $("heroImg"); hero.src = DATA.wings["16"].img.iso;

  // изменения
  DATA.changes.forEach(function (c) {
    add($("changes"), "<div><b>" + c[0] + "</b><span>" + c[1] + "</span></div>");
  });

  // выбор положения крыла
  var pick = $("pick");
  ORDER.forEach(function (k) {
    var w = DATA.wings[k], b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "radio"); b.dataset.k = k;
    b.innerHTML = '<div class="ph"><img src="' + w.img.top + '" alt="Вид сверху, крыло ' + w.name + '" loading="lazy"></div>' +
      "<b>" + w.name + "</b><small>" + w.short + " · " + w.mode.toLowerCase() + ", " + w.mach + "</small>";
    b.onclick = function () { showWing(k); };
    pick.appendChild(b);
  });

  function runOf(k, a) {
    for (var i = 0; i < DATA.runs.length; i++) if (DATA.runs[i][0] === k && DATA.runs[i][1] === a) return DATA.runs[i];
  }
  function showWing(k) {
    var w = DATA.wings[k];
    Array.prototype.forEach.call(pick.children, function (b) { b.setAttribute("aria-checked", b.dataset.k === k ? "true" : "false"); });
    $("detailImg").src = w.img.iso; $("detailImg").alt = "Рендер самолёта, крыло " + w.name;
    $("sideImg").src = w.img.side; $("sideImg").alt = "Вид сбоку, крыло " + w.name;
    $("detailTitle").textContent = "Крыло " + w.name + ": " + w.short;
    var cond = w.ground ? "Условие расчёта: давление 101 325 Па и температура 293,2 К (20 °C) у земли."
                        : "Стандартная атмосфера на высоте 11 км.";
    var rows = [
      ["По указателю в кабине", w.pointer, { n: "Угол, который показывает указатель в кабине. Задан положением крыла." }],
      ["Геометрическая стреловидность", w.geomText, { n: "Угол передней кромки крыла по модели. Отличается от указателя: во всех трёх положениях разница около 2°40′." }],
      ["Режим расчёта", w.mode, { n: "Выбран автором: крыло поворачивается последовательно с ростом скорости. Не вычисляется." }],
      ["Число Маха", w.mach.replace("M ", ""), { f: "M = v / a, a = √(γ·R·T)", c: "a = √(1,4 × 287,05 × " + w.T.replace(" К", "") + ") = " + w.a + " м/с\nM = " + w.machCalc, n: "γ = 1,4 и R = 287,05 Дж/(кг·К) для воздуха." }],
      ["Скорость", w.speed, { n: "Задана как условие расчёта, число Маха проверяется по ней." }],
      ["Высота", w.alt, { n: "Задана как условие расчёта." }],
      ["Давление", w.p, { n: cond }],
      ["Температура", w.T, { n: cond }],
      ["Скоростной напор q", w.q, { f: "q = ρ·v² / 2, ρ = p / (R·T)", c: "ρ = " + w.p.replace(" Па", "") + " / (287,05 × " + w.T.replace(" К", "") + ") = " + w.rho + " кг/м³\nq = " + w.qCalc }]
    ];
    var dl = $("wingFacts"); dl.innerHTML = "";
    rows.forEach(function (r) { var dt = add(dl, r[0], "dt"); dt.appendChild(help(r[2])); add(dl, r[1], "dd"); });
    var r5 = runOf(k, 5), r10 = runOf(k, 10);
    var mini = $("wingMini"); mini.innerHTML = "";
    [[fmt(r5[8], 2), "Cy при α = 5°", { f: "Cy = Y / (q·S)", c: fmt(r5[6], 1) + " кН / (" + w.q + " × 37,35 м²) = " + fmt(r5[8], 3), n: "Y — подъёмная сила всего самолёта из расчёта, S — опорная площадь." }],
     [fmt(r10[8], 2), "Cy при α = 10°", { f: "Cy = Y / (q·S)", c: fmt(r10[6], 1) + " кН / (" + w.q + " × 37,35 м²) = " + fmt(r10[8], 3), n: "Y — подъёмная сила всего самолёта из расчёта, S — опорная площадь." }],
     [fmt(r5[9], 1), "K при α = 5°", { f: "K = Cy / Cx", c: fmt(r5[8], 3) + " / " + fmt(r5[7], 3) + " = " + fmt(r5[8] / r5[7], 1), n: "Считается по округлённым Cx и Cy из таблицы ниже." }]
    ].forEach(function (m) {
      var d = document.createElement("div"); d.innerHTML = "<b>" + m[0] + "</b>";
      var s = document.createElement("span"); s.textContent = m[1]; s.appendChild(help(m[2])); d.appendChild(s); mini.appendChild(d);
    });
    document.querySelectorAll("#runs tr[data-w]").forEach(function (tr) {
      tr.style.background = tr.dataset.w === k ? "rgba(224,58,46,.10)" : "";
    });
  }

  // таблица
  var tb = $("runs").querySelector("tbody"), prev = null;
  DATA.runs.forEach(function (r) {
    var tr = document.createElement("tr"); tr.dataset.w = r[0];
    if (prev !== null && prev !== r[0]) tr.className = "grp";
    prev = r[0];
    var w = DATA.wings[r[0]];
    [w.name + ", " + w.mach, r[1] + "°", r[2] == null ? "—" : r[2], r[3], r[4], fmt(r[5], 1), fmt(r[6], 1), fmt(r[7], 3), fmt(r[8], 3), fmt(r[9], 1)]
      .forEach(function (c) { var td = document.createElement("td"); td.textContent = c; tr.appendChild(td); });
    tb.appendChild(tr);
  });

  // подсказки в заголовках таблицы продувки
  var TH = {
    "α": { n: "Угол атаки заложен в геометрию: в каждом файле модели самолёт уже повёрнут на этот угол." },
    "X, кН": { n: "Сила вдоль потока (сопротивление) для всего самолёта. Результат расчёта: считалась половина модели с симметрией, итог удвоен." },
    "Y, кН": { n: "Сила вверх (подъёмная) для всего самолёта. Результат расчёта: считалась половина модели с симметрией, итог удвоен." },
    "Cx": { f: "Cx = X / (q·S)", c: "16°, α = 5°: 194,3 кН / (57 475 Па × 37,35 м²) = 0,091", n: "q — скоростной напор режима, S = 37,35 м² — опорная площадь, одна для всех положений." },
    "Cy": { f: "Cy = Y / (q·S)", c: "16°, α = 5°: 931,6 кН / (57 475 Па × 37,35 м²) = 0,434", n: "q — скоростной напор режима, S = 37,35 м² — опорная площадь, одна для всех положений." },
    "K": { f: "K = Cy / Cx", c: "16°, α = 5°: 0,434 / 0,091 = 4,8", n: "Для α = 0° не указан: подъёмная сила там отрицательна." }
  };
  document.querySelectorAll("#runs thead th").forEach(function (th) {
    var key = th.textContent.trim();
    if (TH[key]) th.appendChild(help(TH[key]));
  });

  // графики
  function marker(type, x, y, color) {
    var m;
    if (type === "circle") m = el("circle", { cx: x, cy: y, r: 4 });
    else if (type === "square") m = el("rect", { x: x - 4, y: y - 4, width: 8, height: 8 });
    else m = el("polygon", { points: x + "," + (y - 5) + " " + (x + 5) + "," + (y + 4) + " " + (x - 5) + "," + (y + 4) });
    m.setAttribute("fill", color); return m;
  }
  function chart(svg, o) {
    var W = 420, H = 300, ml = 46, mr = 12, mt = 14, mb = 64;
    var X = function (v) { return ml + (v - o.x0) / (o.x1 - o.x0) * (W - ml - mr); };
    var Y = function (v) { return H - mb - (v - o.y0) / (o.y1 - o.y0) * (H - mt - mb); };
    svg.innerHTML = "";
    o.xt.forEach(function (v) {
      svg.appendChild(el("line", { x1: X(v), x2: X(v), y1: mt, y2: H - mb, class: "grid" }));
      svg.appendChild(el("text", { x: X(v), y: H - mb + 16, "text-anchor": "middle", class: "tick" }, fmt(v, o.xd)));
    });
    o.yt.forEach(function (v) {
      svg.appendChild(el("line", { x1: ml, x2: W - mr, y1: Y(v), y2: Y(v), class: v === 0 ? "axis" : "grid" }));
      svg.appendChild(el("text", { x: ml - 6, y: Y(v) + 4, "text-anchor": "end", class: "tick" }, fmt(v, o.yd)));
    });
    svg.appendChild(el("text", { x: (ml + W - mr) / 2, y: H - mb + 36, "text-anchor": "middle", class: "lbl" }, o.xl));
    svg.appendChild(el("text", { x: 12, y: mt + 4, class: "lbl" }, o.yl));
    ORDER.forEach(function (k) {
      var pts = o.series[k], col = COLORS[k];
      var pl = el("polyline", { points: pts.map(function (p) { return X(p.x) + "," + Y(p.y); }).join(" "), fill: "none", stroke: col, "stroke-width": 2.4 });
      if (DASH[k]) pl.setAttribute("stroke-dasharray", DASH[k]);
      svg.appendChild(pl);
      pts.forEach(function (p) {
        svg.appendChild(marker(MARK[k], X(p.x), Y(p.y), col));
        if (o.labels) svg.appendChild(el("text", { x: X(p.x) + 8, y: Y(p.y) - 6, class: "tick" }, p.a + "°"));
      });
    });
    var lg = el("g", { class: "legend" });
    ORDER.forEach(function (k, i) {
      var x = ml + i * 112, y = H - 12;
      lg.appendChild(marker(MARK[k], x + 5, y - 4, COLORS[k]));
      lg.appendChild(el("text", { x: x + 16, y: y }, "крыло " + DATA.wings[k].name));
    });
    svg.appendChild(lg);
  }
  var S1 = {}, S2 = {};
  DATA.runs.forEach(function (r) {
    (S1[r[0]] = S1[r[0]] || []).push({ x: r[1], y: r[8], a: r[1] });
    (S2[r[0]] = S2[r[0]] || []).push({ x: r[7], y: r[8], a: r[1] });
  });
  chart($("chCy"), { series: S1, x0: 0, x1: 10, y0: -0.1, y1: 0.9, xt: [0, 2, 4, 6, 8, 10], yt: [0, 0.2, 0.4, 0.6, 0.8], xd: 0, yd: 1, xl: "угол атаки α, градусов", yl: "Cy" });
  chart($("chPolar"), { series: S2, labels: true, x0: 0.03, x1: 0.2, y0: -0.1, y1: 0.9, xt: [0.05, 0.1, 0.15, 0.2], yt: [0, 0.2, 0.4, 0.6, 0.8], xd: 2, yd: 1, xl: "Cx", yl: "Cy" });

  // списки
  DATA.findings.forEach(function (t) { add($("findings"), t); });
  DATA.limits.forEach(function (t) { add($("limits"), t); });
  $("ttxSource").textContent = "Источник: " + DATA.ttx_source;
  var tt = $("ttxTable").querySelector("tbody");
  DATA.ttx.forEach(function (r) {
    var tr = document.createElement("tr"), td = add(tr, r[0], "td");
    td.appendChild(help(r[2] || { n: DATA.srcHelp }));
    add(tr, r[1], "td"); tt.appendChild(tr);
  });
  DATA.drawings.forEach(function (d) {
    var a = document.createElement("a");
    a.href = "assets/" + d.file; a.target = "_blank"; a.rel = "noopener"; a.className = "dr";
    a.innerHTML = '<img src="' + d.img + '" alt="Чертёж: ' + d.title + '" loading="lazy" width="1000" height="707">' +
      "<b>" + d.title + "</b><small>" + d.code + " · PDF, A4</small>";
    $("drawingsList").appendChild(a);
  });
  if (DATA.drawings36) $("dr36").innerHTML = '<a href="assets/' + DATA.drawings36.file + '" target="_blank" rel="noopener">' + DATA.drawings36.title + " (PDF)</a>";
  DATA.sources.forEach(function (s) { add($("sources"), "<b>" + s[0] + "</b>: " + s[1]); });

  showWing("16");
})();
