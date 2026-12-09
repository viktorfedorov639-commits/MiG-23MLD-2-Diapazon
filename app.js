(function () {
  var NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (v, d) { return v == null ? "—" : v.toFixed(d).replace(".", ","); };
  var ORDER = ["-20", "16", "72"];
  var COLORS = { "-20": "#e03a2e", "16": "#e8eaec", "72": "#8f989e" };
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

  // подвал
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
    var rows = [["По указателю в кабине", w.pointer], ["Геометрическая стреловидность", w.geomText], ["Режим расчёта", w.mode],
      ["Число Маха", w.mach.replace("M ", "")], ["Скорость", w.speed], ["Высота", w.alt], ["Давление", w.p], ["Температура", w.T]];
    var dl = $("wingFacts"); dl.innerHTML = "";
    rows.forEach(function (r) { add(dl, r[0], "dt"); add(dl, r[1], "dd"); });
    var r5 = runOf(k, 5), r10 = runOf(k, 10);
    $("wingMini").innerHTML = '<div><b>' + fmt(r5[8], 2) + '</b><span>Cy при α = 5°</span></div>' +
      '<div><b>' + fmt(r10[8], 2) + '</b><span>Cy при α = 10°</span></div>' +
      '<div><b>' + fmt(r5[9], 1) + '</b><span>K при α = 5°</span></div>';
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
  DATA.ttx.forEach(function (r) { var tr = document.createElement("tr"); add(tr, r[0], "td"); add(tr, r[1], "td"); tt.appendChild(tr); });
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
