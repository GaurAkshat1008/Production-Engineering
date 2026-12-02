/* Production Engineering Handbook: progress, XP, quizzes, scenarios, puzzles and simulators. No dependencies. */
(function () {
  "use strict";
  var KEY = "peh:v1";
  var PAGE = document.body.dataset.page || "page";
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { S = {}; }
  S.xp = S.xp || 0; S.awards = S.awards || {}; S.done = S.done || {}; S.grade = S.grade || {}; S.days = S.days || []; S.ans = S.ans || {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function streak() {
    var set = {}; S.days.forEach(function (d) { set[d] = 1; });
    var n = 0, d = new Date();
    if (!set[today()]) d.setDate(d.getDate() - 1);
    for (;;) {
      var k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      if (!set[k]) break; n++; d.setDate(d.getDate() - 1);
    }
    return n;
  }
  var RANKS = [[0, "Intern"], [100, "Junior Engineer"], [300, "SDE-2"], [700, "Senior Engineer"], [1300, "Staff Engineer"], [2200, "Principal Engineer"]];
  function rank(xp) { var r = RANKS[0]; RANKS.forEach(function (x) { if (xp >= x[0]) r = x; }); var i = RANKS.indexOf(r); return { name: r[1], next: RANKS[i + 1] ? RANKS[i + 1][0] : null }; }
  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove("on"); }, 1800);
  }
  function award(id, pts, why) {
    var k = PAGE + ":" + id;
    if (S.awards[k]) return false;
    S.awards[k] = pts; S.xp += pts;
    if (S.days.indexOf(today()) < 0) S.days.push(today());
    if (S.days.length > 400) S.days = S.days.slice(-400);
    save(); renderXP(); toast("+" + pts + " XP · " + why);
    return true;
  }
  function renderXP() {
    var el = document.getElementById("xpbar"); if (!el) return;
    var r = rank(S.xp);
    el.innerHTML = '<span class="rank">' + r.name + '</span><span>' + S.xp + ' XP' + (r.next ? ' / ' + r.next : '') + '</span><span>🔥 ' + streak() + ' day streak</span>';
  }
  window.PEH = { state: S, save: save, award: award, rank: rank, streak: streak, toast: toast };

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function hash(s) { var x = 5381; for (var i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); }
  function tag(label, pts) { return h("div", { class: "ix-tag" }, [h("span", { text: label }), pts ? h("span", { class: "pts", text: pts }) : null]); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- section progress ---------- */
  var boxes = Array.prototype.slice.call(document.querySelectorAll(".done-mark input"));
  S.done[PAGE] = S.done[PAGE] || {};
  function renderDone() {
    var done = 0;
    boxes.forEach(function (b) {
      var on = !!S.done[PAGE][b.dataset.sec]; b.checked = on; if (on) done++;
      var l = document.querySelector('.toc a[data-sec="' + b.dataset.sec + '"]'); if (l) l.classList.toggle("done", on);
    });
    var pb = document.getElementById("pbar"), pt = document.getElementById("ptext");
    if (pb) pb.style.width = (boxes.length ? Math.round(done / boxes.length * 100) : 0) + "%";
    if (pt) pt.textContent = done + " of " + boxes.length + " chapters understood";
    S.total = S.total || {}; S.total[PAGE] = boxes.length; save();
  }
  boxes.forEach(function (b) {
    b.addEventListener("change", function () {
      S.done[PAGE][b.dataset.sec] = b.checked; save(); renderDone();
      if (b.checked) award("sec-" + b.dataset.sec, 20, "chapter understood");
    });
  });
  renderDone();

  /* ---------- quiz ---------- */
  document.querySelectorAll(".quiz").forEach(function (q, qi) {
    var id = q.dataset.id || "q" + hash(q.textContent.slice(0, 120));
    var ol = q.querySelector("ol"); if (!ol) return;
    q.classList.add("ix"); q.insertBefore(tag("Quick check", "+10 XP"), q.firstChild);
    ol.className = "opts";
    var lis = Array.prototype.slice.call(ol.children);
    var letters = "ABCDEFG";
    var btns = lis.map(function (li, i) {
      var b = h("button", { class: "opt", type: "button" }, [h("span", { class: "k", text: letters[i] })]);
      var t = h("span"); while (li.firstChild) t.appendChild(li.firstChild); b.appendChild(t);
      b._ok = li.hasAttribute("data-correct"); li.appendChild(b); return b;
    });
    var why = q.querySelector(".why"); if (why) { why.classList.add("fb"); q.appendChild(why); }
    var tries = 0;
    function finish(firstTry) {
      q.classList.add("answered"); btns.forEach(function (b) { b.disabled = true; if (b._ok) b.classList.add("right"); });
      if (why) why.classList.add(firstTry ? "ok" : "bad");
    }
    var prev = S.ans[PAGE + ":" + id];
    if (prev != null) finish(prev === 1);
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        tries++;
        if (b._ok) {
          finish(tries === 1); S.ans[PAGE + ":" + id] = tries === 1 ? 1 : 0; save();
          if (tries === 1) award("quiz-" + id, 10, "correct first try"); else toast("Got there. No XP on a second try.");
        } else { b.classList.add("wrong"); b.disabled = true; }
      });
    });
  });

  /* ---------- flashcards ---------- */
  document.querySelectorAll(".flash .fc").forEach(function (c) {
    var f = c.children[0], bk = c.children[1]; if (!f || !bk) return;
    var fr = h("div", { class: "f" }), ba = h("div", { class: "b" });
    while (f.firstChild) fr.appendChild(f.firstChild); while (bk.firstChild) ba.appendChild(bk.firstChild);
    c.innerHTML = ""; c.appendChild(h("div", { class: "in" }, [fr, ba]));
    c.tabIndex = 0; c.setAttribute("role", "button"); c.setAttribute("aria-label", "Flashcard: " + fr.textContent + ". Press to flip.");
    function flip() { c.classList.toggle("flip"); }
    c.addEventListener("click", flip);
    c.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
  });

  /* ---------- interview questions with self-grade ---------- */
  document.querySelectorAll("details.q").forEach(function (d) {
    var sm = d.querySelector("summary"), a = d.querySelector(".a"); if (!sm || !a) return;
    var id = PAGE + ":iq-" + hash(sm.textContent);
    var g = S.grade[id];
    if (g) d.classList.add(g.v === 1 ? "got" : "again");
    var row = h("div", { class: "selfgrade" }, [h("span", { text: "How did you do?" })]);
    function set(v) {
      S.grade[id] = { v: v, q: sm.textContent.trim(), page: PAGE, title: document.title, t: Date.now() }; save();
      d.classList.toggle("got", v === 1); d.classList.toggle("again", v === 0);
      if (v === 1) award("iq-" + hash(sm.textContent), 5, "interview answer"); else toast("Added to your review queue on the home page");
    }
    row.appendChild(h("button", { class: "btn", type: "button", text: "✓ Nailed it", onclick: function () { set(1); } }));
    row.appendChild(h("button", { class: "btn", type: "button", text: "↻ Review later", onclick: function () { set(0); } }));
    a.appendChild(row);
  });

  /* ---------- branching scenario ---------- */
  document.querySelectorAll(".scenario").forEach(function (sc) {
    var id = sc.dataset.id || "sc" + hash(sc.textContent.slice(0, 120));
    sc.classList.add("ix");
    sc.insertBefore(tag(sc.dataset.title ? "Scenario · " + sc.dataset.title : "Scenario: what would you do?", "+15 XP for the best path"), sc.firstChild);
    var steps = {}, first = null, trail = [];
    sc.querySelectorAll(".step").forEach(function (st) {
      steps[st.dataset.step] = st; if (!first) first = st.dataset.step;
      var bs = Array.prototype.slice.call(st.querySelectorAll(":scope > button[data-go]"));
      if (bs.length) {
        var box = h("div", { class: "choices" }); bs.forEach(function (b) { b.className = "btn"; b.type = "button"; box.appendChild(b); }); st.appendChild(box);
        bs.forEach(function (b) { b.addEventListener("click", function () { trail.push(b.textContent.trim()); go(b.dataset.go); }); });
      }
      if (st.dataset.end) {
        st.classList.add("end-" + st.dataset.end);
        var lab = { good: "✅ Best outcome", meh: "⚠️ Works, with a cost", bad: "❌ This makes it worse" }[st.dataset.end];
        st.insertBefore(h("p", { class: "pill " + ({ good: "good", meh: "mid", bad: "bad" }[st.dataset.end]), text: lab }), st.firstChild);
        st.appendChild(h("div", { class: "row" }, [h("button", { class: "btn", type: "button", text: "↺ Try another path", onclick: function () { trail = []; go(first); } })]));
      }
    });
    var tr = h("div", { class: "trail" }); sc.appendChild(tr);
    function go(k) {
      Object.keys(steps).forEach(function (x) { steps[x].classList.toggle("on", x === k); });
      tr.textContent = trail.length ? "Your path: " + trail.join(" → ") : "";
      if (steps[k] && steps[k].dataset.end === "good") award("sc-" + id, 15, "scenario solved");
    }
    go(first);
  });

  /* ---------- order puzzle ---------- */
  document.querySelectorAll(".order").forEach(function (o) {
    var id = o.dataset.id || "or" + hash(o.textContent.slice(0, 120));
    var ol = o.querySelector("ol"); if (!ol) return;
    o.classList.add("ix"); o.insertBefore(tag(o.dataset.title ? "Put in order · " + o.dataset.title : "Put these in order", "+10 XP"), o.firstChild);
    ol.className = "items";
    var items = Array.prototype.slice.call(ol.children).map(function (li, i) {
      var t = h("span", { class: "t" }); while (li.firstChild) t.appendChild(li.firstChild); li.appendChild(t); li._i = i;
      var up = h("button", { type: "button", "aria-label": "Move up", text: "↑" }), dn = h("button", { type: "button", "aria-label": "Move down", text: "↓" });
      up.addEventListener("click", function () { if (li.previousElementSibling) ol.insertBefore(li, li.previousElementSibling); clear(); up.focus(); });
      dn.addEventListener("click", function () { if (li.nextElementSibling) ol.insertBefore(li.nextElementSibling, li); clear(); dn.focus(); });
      li.appendChild(h("span", { class: "mv" }, [up, dn])); return li;
    });
    var tries = 0;
    do { shuffle(items); } while (items.length > 2 && items.every(function (x, i) { return x._i === i; }));
    items.forEach(function (li) { ol.appendChild(li); });
    var why = o.querySelector(".why"); if (why) { why.classList.add("fb", "ok"); why.style.display = "none"; }
    var msg = h("span", { class: "v" });
    function clear() { items.forEach(function (li) { li.classList.remove("ok", "no"); }); msg.textContent = ""; }
    var check = h("button", { class: "btn primary", type: "button", text: "Check order", onclick: function () {
      tries++; var all = true;
      Array.prototype.slice.call(ol.children).forEach(function (li, i) { var ok = li._i === i; li.classList.add(ok ? "ok" : "no"); if (!ok) all = false; });
      if (all) { msg.textContent = "Correct."; if (why) { why.style.display = ""; o.appendChild(why); } if (tries <= 2) award("or-" + id, 10, "ordered correctly"); }
      else msg.textContent = "Green ones are in the right place. Keep moving the red ones.";
    } });
    o.insertBefore(h("div", { class: "row" }, [check, msg]), why || null);
  });

  /* ---------- sort into bins ---------- */
  document.querySelectorAll(".sort").forEach(function (o) {
    var id = o.dataset.id || "so" + hash(o.textContent.slice(0, 120));
    var bins = (o.dataset.bins || "").split("|").map(function (s) { return s.trim(); }).filter(Boolean);
    var ul = o.querySelector("ul"); if (!ul || !bins.length) return;
    o.classList.add("ix"); o.insertBefore(tag(o.dataset.title ? "Sort it · " + o.dataset.title : "Sort each item", "+10 XP"), o.firstChild);
    ul.className = "items";
    var lis = Array.prototype.slice.call(ul.children);
    lis.forEach(function (li) {
      var note = li.querySelector(".note"); if (note) li.removeChild(note);
      var t = h("span", { class: "t" }); while (li.firstChild) t.appendChild(li.firstChild); li.appendChild(t);
      var bx = h("span", { class: "bins" });
      bins.forEach(function (b) {
        bx.appendChild(h("button", { type: "button", text: b, onclick: function () {
          li._pick = b; bx.querySelectorAll("button").forEach(function (x) { x.classList.toggle("sel", x.textContent === b); }); li.classList.remove("ok", "no");
        } }));
      });
      li.appendChild(bx); if (note) li.appendChild(note);
    });
    shuffle(lis).forEach(function (li) { ul.appendChild(li); });
    var tries = 0, msg = h("span", { class: "v" });
    o.appendChild(h("div", { class: "row" }, [h("button", { class: "btn primary", type: "button", text: "Check", onclick: function () {
      tries++; var right = 0;
      lis.forEach(function (li) { var ok = li._pick === li.dataset.bin; li.classList.toggle("ok", ok); li.classList.toggle("no", !ok); if (ok) right++; });
      o.classList.add("checked");
      msg.textContent = right + " of " + lis.length + " right" + (right === lis.length ? ". Nice." : ". Read the notes, then fix the red ones.");
      if (right === lis.length && tries <= 2) award("so-" + id, 10, "sorted correctly");
    } }), msg]));
  });

  /* ---------- widgets ---------- */
  function fmtNum(n, d) {
    if (!isFinite(n)) return "∞";
    var a = Math.abs(n), u = ["", "K", "M", "B", "T"], i = 0;
    while (a >= 1000 && i < u.length - 1) { a /= 1000; n /= 1000; i++; }
    return (Math.round(n * Math.pow(10, d == null ? 1 : d)) / Math.pow(10, d == null ? 1 : d)) + u[i];
  }
  function fmtBytes(b) { var u = ["B", "KB", "MB", "GB", "TB", "PB", "EB"], i = 0; while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; } return (Math.round(b * 10) / 10) + " " + u[i]; }
  function fmtDur(sec) {
    if (!isFinite(sec)) return "∞";
    if (sec < 1e-6) return Math.round(sec * 1e9) + " ns";
    if (sec < 1e-3) return Math.round(sec * 1e6) + " µs";
    if (sec < 1) return (Math.round(sec * 1e4) / 10) + " ms";
    if (sec < 120) return (Math.round(sec * 10) / 10) + " s";
    if (sec < 7200) return (Math.round(sec / 6) / 10) + " min";
    if (sec < 172800) return (Math.round(sec / 360) / 10) + " h";
    if (sec < 86400 * 365 * 2) return (Math.round(sec / 8640) / 10) + " days";
    return (Math.round(sec / 3153600) / 10) + " years";
  }
  function slider(label, min, max, step, val, fmt) {
    var inp = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label });
    var out = h("output");
    var el = h("label", { class: "f" }, [h("span", { text: label }), inp, out]);
    function upd() { out.textContent = fmt ? fmt(+inp.value) : inp.value; }
    inp.addEventListener("input", upd); upd();
    return { el: el, inp: inp, get: function () { return +inp.value; }, set: function (v) { inp.value = v; upd(); } };
  }
  function select(label, opts, val) {
    var s = h("select", { "aria-label": label });
    opts.forEach(function (o) { var op = h("option", { value: o[0], text: o[1] }); if (o[0] === val) op.selected = true; s.appendChild(op); });
    return { el: h("label", { class: "f" }, [h("span", { text: label }), s, h("span")]), inp: s, get: function () { return s.value; } };
  }
  function stat(label, cls) { var b = h("b", { text: "–" }); var e = h("div", { class: "stat" + (cls ? " " + cls : "") }, [b, h("small", { text: label })]); return { el: e, set: function (v, c) { b.textContent = v; e.className = "stat" + (c ? " " + c : ""); } }; }
  function bars(rows) {
    var box = h("div", { class: "bars" }), items = {};
    rows.forEach(function (r) { var i = h("i"); var v = h("span", { text: "" }); box.appendChild(h("div", { class: "br" }, [h("span", { text: r }), h("div", { class: "track" }, [i]), v])); items[r] = { i: i, v: v }; });
    return { el: box, set: function (r, pct, label, cls) { var it = items[r]; if (!it) return; it.i.style.width = Math.max(0, Math.min(100, pct)) + "%"; it.i.className = cls || ""; it.v.textContent = label; } };
  }
  function onAll(list, fn) { list.forEach(function (x) { (x.inp || x).addEventListener("input", fn); (x.inp || x).addEventListener("change", fn); }); }
  function svg(w, hgt) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 " + w + " " + hgt); s.setAttribute("class", "viz"); s.setAttribute("role", "img"); return s; }
  function sv(tagn, attrs, txt) { var e = document.createElementNS("http://www.w3.org/2000/svg", tagn); Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (txt != null) e.textContent = txt; return e; }
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function zipf(n, s) { var w = [], t = 0; for (var i = 1; i <= n; i++) { var x = 1 / Math.pow(i, s); w.push(x); t += x; } var c = 0; return w.map(function (x) { c += x / t; return c; }); }
  function pick(cdf) { var r = Math.random(), lo = 0, hi = cdf.length - 1; while (lo < hi) { var m = (lo + hi) >> 1; if (cdf[m] < r) lo = m + 1; else hi = m; } return lo; }
  function pct(arr, p) { if (!arr.length) return 0; var a = arr.slice().sort(function (x, y) { return x - y; }); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; }

  var W = {};

  W.latency = function (el) {
    var rows = [
      ["L1 cache reference", 1e-9], ["Branch mispredict", 3e-9], ["L2 cache reference", 4e-9], ["Mutex lock/unlock", 17e-9],
      ["Main memory reference", 100e-9], ["Compress 1 KB (fast codec)", 2e-6], ["Read 1 MB sequentially from memory", 10e-6],
      ["Redis GET in the same zone", 300e-6], ["Read 4 KB randomly from SSD", 20e-6], ["Round trip within a data centre", 500e-6],
      ["Read 1 MB sequentially from SSD", 200e-6], ["Simple indexed DB query", 2e-3], ["Disk seek (spinning disk)", 4e-3],
      ["Read 1 MB sequentially from disk", 5e-3], ["Round trip, same continent", 40e-3], ["Round trip, US ⇄ Europe", 90e-3],
      ["Round trip, US ⇄ Australia", 180e-3], ["New TLS connection across the world", 500e-3]
    ];
    rows.sort(function (a, b) { return a[1] - b[1]; });
    var mode = select("Show as", [["real", "Real time"], ["human", "If 1 ns were 1 second"]], "real");
    var tb = h("tbody");
    var t = h("div", { class: "tbl" }, [h("table", null, [h("thead", { html: "<tr><th>Operation</th><th>Time</th><th>Scale</th></tr>" }), tb])]);
    function draw() {
      tb.innerHTML = "";
      rows.forEach(function (r) {
        var v = mode.get() === "real" ? fmtDur(r[1]) : fmtDur(r[1] * 1e9);
        var w = Math.max(2, (Math.log10(r[1]) + 9.2) / 9.2 * 100);
        tb.appendChild(h("tr", null, [h("td", { text: r[0] }), h("td", { class: "num", text: v }), h("td", { style: "width:35%" }, [h("div", { class: "bars" }, [h("div", { class: "track", style: "height:10px;background:var(--bg);border:1px solid var(--line);border-radius:3px;overflow:hidden" }, [h("i", { style: "display:block;height:100%;background:var(--accent);width:" + w + "%" })])])])]));
      });
    }
    onAll([mode], draw); draw();
    el.append(mode.el, t, h("p", { class: "v", style: "text-align:left;font-size:.8rem;color:var(--muted)", text: "Bars use a log scale. Values are rough orders of magnitude; measure your own system." }));
  };

  W.estimator = function (el) {
    var dau = slider("Daily active users", 0.1, 500, 0.1, +(el.dataset.dau || 10), function (v) { return v + "M"; });
    var rpu = slider("Requests per user per day", 1, 500, 1, +(el.dataset.rpu || 20));
    var rw = slider("Reads per write", 1, 1000, 1, +(el.dataset.rw || 10), function (v) { return v + " : 1"; });
    var peak = slider("Peak ÷ average", 1, 10, 0.5, 3, function (v) { return v + "×"; });
    var size = slider("Bytes stored per write", 100, 5000000, 100, +(el.dataset.size || 2000), fmtBytes);
    var yrs = slider("Retention (years)", 1, 10, 1, 3);
    var rep = slider("Replication factor", 1, 5, 1, 3, function (v) { return v + "×"; });
    var cap = slider("QPS one server handles", 100, 20000, 100, 2000);
    var st = ["Average QPS", "Peak QPS", "Write QPS (avg)", "New data per day", "Total storage", "Servers at peak (+30% headroom)"].map(function (l) { return stat(l); });
    function draw() {
      var req = dau.get() * 1e6 * rpu.get(), avg = req / 86400, pk = avg * peak.get(), wq = avg / (rw.get() + 1);
      var perDay = wq * 86400 * size.get();
      st[0].set(fmtNum(avg)); st[1].set(fmtNum(pk)); st[2].set(fmtNum(wq));
      st[3].set(fmtBytes(perDay)); st[4].set(fmtBytes(perDay * 365 * yrs.get() * rep.get()));
      st[5].set(String(Math.max(1, Math.ceil(pk * 1.3 / cap.get()))));
    }
    onAll([dau, rpu, rw, peak, size, yrs, rep, cap], draw);
    el.append(dau.el, rpu.el, rw.el, peak.el, size.el, yrs.el, rep.el, cap.el, h("div", { class: "stats" }, st.map(function (s) { return s.el; })),
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Rule of thumb: 1M requests/day ≈ 12 QPS on average. A day has about 86,400 (≈ 10⁵) seconds." }));
    draw();
  };

  W.nines = function (el) {
    var levels = [99, 99.5, 99.9, 99.95, 99.99, 99.999];
    var lv = slider("Availability target", 0, 5, 1, 2, function (i) { return levels[i] + "%"; });
    var deps = slider("Hard dependencies in series", 1, 10, 1, 1);
    var err = slider("Current error rate", 0, 20, 0.01, 0.5, function (v) { return v + "%"; });
    var st = ["Downtime / year", "Downtime / 30 days", "Downtime / week", "Combined availability", "Burn rate", "Month's budget gone in"].map(function (l) { return stat(l); });
    function draw() {
      var a = levels[lv.get()] / 100, bad = 1 - a;
      st[0].set(fmtDur(bad * 365 * 86400)); st[1].set(fmtDur(bad * 30 * 86400)); st[2].set(fmtDur(bad * 7 * 86400));
      var comb = Math.pow(a, deps.get()); st[3].set((Math.round(comb * 1e5) / 1e3) + "%", deps.get() > 1 ? "mid" : "");
      var br = (err.get() / 100) / bad; st[4].set((Math.round(br * 10) / 10) + "×", br > 14.4 ? "bad" : br > 1 ? "mid" : "good");
      st[5].set(br > 0 ? fmtDur(30 * 86400 / br) : "never", br > 14.4 ? "bad" : br > 1 ? "mid" : "good");
    }
    onAll([lv, deps, err], draw);
    el.append(lv.el, deps.el, err.el, h("div", { class: "stats" }, st.map(function (s) { return s.el; })),
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Burn rate 1× spends the budget exactly over 30 days. A common fast-burn page fires at 14.4× sustained for 1 hour (2% of the monthly budget)." }));
    draw();
  };

  W.lb = function (el) {
    var algo = select("Algorithm", [["rr", "Round robin"], ["random", "Random"], ["least", "Least connections"], ["p2c", "Power of two choices"]], "rr");
    var slow = slider("Server C slowness", 1, 10, 1, 5, function (v) { return v + "× slower"; });
    var load = slider("Load (% of capacity)", 10, 95, 5, 70, function (v) { return v + "%"; });
    var names = ["A", "B", "C", "D"], b = bars(names.map(function (n) { return "Server " + n; }));
    var st = [stat("Requests sent"), stat("p50 latency"), stat("p99 latency")];
    function run() {
      var base = 20, svc = [base, base, base * slow.get(), base];
      var capacity = svc.reduce(function (s, x) { return s + 1 / x; }, 0);
      var gap = 1 / (capacity * load.get() / 100);
      var free = [0, 0, 0, 0], queue = [[], [], [], []], cnt = [0, 0, 0, 0], lat = [], rr = 0, t = 0;
      for (var i = 0; i < 3000; i++) {
        t += -Math.log(1 - Math.random()) * gap;
        var inflight = queue.map(function (q) { while (q.length && q[0] <= t) q.shift(); return q.length; });
        var k, a = algo.get();
        if (a === "rr") k = rr++ % 4;
        else if (a === "random") k = Math.floor(Math.random() * 4);
        else if (a === "least") { k = 0; for (var j = 1; j < 4; j++) if (inflight[j] < inflight[k]) k = j; }
        else { var x = Math.floor(Math.random() * 4), y = (x + 1 + Math.floor(Math.random() * 3)) % 4; k = inflight[x] <= inflight[y] ? x : y; }
        var s = Math.max(t, free[k]), dur = svc[k] * (0.5 + Math.random()), end = s + dur;
        free[k] = end; queue[k].push(end); cnt[k]++; lat.push(end - t);
      }
      names.forEach(function (n, j) { b.set("Server " + n, cnt[j] / 3000 * 100, Math.round(cnt[j] / 30) + "%", j === 2 ? "w" : ""); });
      st[0].set("3000"); var p50 = pct(lat, 0.5), p99 = pct(lat, 0.99);
      st[1].set(fmtDur(p50 / 1000)); st[2].set(fmtDur(p99 / 1000), p99 > 400 ? "bad" : p99 > 150 ? "mid" : "good");
    }
    onAll([algo, slow, load], run);
    el.append(algo.el, slow.el, load.el, h("p", { style: "font-size:.85rem;color:var(--muted);margin:.4rem 0 0", text: "Share of requests each server received (C is the slow one):" }), b.el, h("div", { class: "stats" }, st.map(function (s) { return s.el; })),
      h("div", { class: "row" }, [h("button", { class: "btn", type: "button", text: "↻ Run again", onclick: run })]));
    run();
  };

  W.cache = function (el) {
    var cap = slider("Cache size (of 1,000 keys)", 10, 500, 10, 100);
    var skew = slider("Traffic skew (Zipf s)", 0, 2, 0.1, 1, function (v) { return v === 0 ? "uniform" : v; });
    var scan = h("input", { type: "checkbox" });
    var b = bars(["LRU", "LFU", "FIFO"]), lane = h("div", { class: "lane", "aria-label": "Last 80 requests under LRU: green hit, red miss" });
    function sim(policy, reqs, c) {
      var map = new Map(), freq = new Map(), hits = 0, trace = [];
      reqs.forEach(function (k, i) {
        if (map.has(k)) { hits++; trace.push(1); if (policy === "LRU") { map.delete(k); map.set(k, 1); } freq.set(k, (freq.get(k) || 0) + 1); return; }
        trace.push(0);
        if (map.size >= c) {
          if (policy === "LFU") { var mk = null, mf = Infinity; map.forEach(function (_, kk) { var f = freq.get(kk) || 0; if (f < mf) { mf = f; mk = kk; } }); map.delete(mk); }
          else map.delete(map.keys().next().value);
        }
        map.set(k, 1); freq.set(k, (freq.get(k) || 0) + 1);
      });
      return { ratio: hits / reqs.length, trace: trace };
    }
    function run() {
      var cdf = zipf(1000, skew.get() || 0.0001), reqs = [];
      for (var i = 0; i < 6000; i++) {
        if (scan.checked && i >= 3000 && i < 3600) reqs.push(1000 + i); else reqs.push(pick(cdf));
      }
      var best = 0, res = {};
      ["LRU", "LFU", "FIFO"].forEach(function (p) { res[p] = sim(p, reqs, cap.get()); best = Math.max(best, res[p].ratio); });
      ["LRU", "LFU", "FIFO"].forEach(function (p) { var r = res[p].ratio; b.set(p, r * 100, Math.round(r * 1000) / 10 + "% hits", r === best ? "k" : ""); });
      lane.innerHTML = ""; res.LRU.trace.slice(-80).forEach(function (x) { lane.appendChild(h("i", { class: x ? "hit" : "miss" })); });
    }
    onAll([cap, skew, scan], run);
    el.append(cap.el, skew.el, h("label", { class: "row", style: "font-size:.9rem" }, [scan, " Inject a one-off scan of 600 new keys mid-run (like a batch job)"]), b.el,
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:.4rem 0 0", text: "Last 80 requests under LRU (green hit, red miss):" }), lane,
      h("div", { class: "row" }, [h("button", { class: "btn", type: "button", text: "↻ New random run", onclick: run })]));
    run();
  };

  W.consumers = function (el) {
    var parts = slider("Partitions", 1, 12, 1, 6), cons = slider("Consumers in the group", 1, 12, 1, 3);
    var rate = slider("Produced msgs/s (total)", 100, 20000, 100, 6000), per = slider("One consumer handles msgs/s", 100, 5000, 100, 1500);
    var grid = h("div", { style: "display:flex;gap:.4rem;flex-wrap:wrap;margin:.6rem 0" });
    var st = [stat("Active consumers"), stat("Idle consumers"), stat("Max consumer load"), stat("Lag growth")];
    var palette = ["--accent", "--key", "--info", "--tip", "--warn"];
    function draw() {
      var P = parts.get(), C = cons.get(), r = rate.get() / P, p = per.get(), assign = [], load = {};
      var base = Math.floor(P / C), extra = P % C, idx = 0;
      for (var c = 0; c < C; c++) { var n = base + (c < extra ? 1 : 0); for (var k = 0; k < n; k++) assign[idx++] = c; }
      grid.innerHTML = "";
      for (var i = 0; i < P; i++) {
        var col = css(palette[assign[i] % palette.length]);
        load[assign[i]] = (load[assign[i]] || 0) + r;
        grid.appendChild(h("div", { style: "border:2px solid " + col + ";border-radius:6px;padding:.3rem .5rem;font-family:var(--f-mono);font-size:.75rem;min-width:4.2rem;text-align:center" }, [h("div", { text: "P" + i }), h("div", { style: "color:" + col, text: "C" + assign[i] })]));
      }
      var active = Math.min(P, C), mx = 0, lag = 0;
      Object.keys(load).forEach(function (k) { mx = Math.max(mx, load[k]); lag += Math.max(0, load[k] - p); });
      st[0].set(String(active)); st[1].set(String(C - active), C > P ? "mid" : "");
      st[2].set(fmtNum(mx) + "/s", mx > p ? "bad" : "good");
      st[3].set(lag > 0 ? "+" + fmtNum(lag) + " msgs/s" : "none", lag > 0 ? "bad" : "good");
    }
    onAll([parts, cons, rate, per], draw);
    el.append(parts.el, cons.el, rate.el, per.el, grid, h("div", { class: "stats" }, st.map(function (s) { return s.el; })),
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "A partition is read by at most one consumer in a group, so consumers beyond the partition count sit idle. Add partitions before you need them." }));
    draw();
  };

  W.ratelimit = function (el) {
    var algo = select("Algorithm", [["token", "Token bucket"], ["fixed", "Fixed window"], ["sliding", "Sliding window log"]], "token");
    var limit = slider("Limit (requests / window or bucket size)", 1, 20, 1, 5);
    var win = slider("Window or refill period", 1, 10, 1, 5, function (v) { return v + " s"; });
    var tokens = stat("Tokens / slots left"), okS = stat("Accepted", "good"), noS = stat("Rejected (429)", "bad");
    var lane = h("div", { class: "lane" }), ok = 0, no = 0, timer = null;
    var st = { tokens: limit.get(), last: performance.now(), wstart: performance.now(), wcount: 0, logs: [] };
    function reset() { st = { tokens: limit.get(), last: performance.now(), wstart: performance.now(), wcount: 0, logs: [] }; ok = 0; no = 0; lane.innerHTML = ""; show(); }
    function now() { return performance.now(); }
    function left() {
      var t = now(), L = limit.get(), Wm = win.get() * 1000;
      if (algo.get() === "token") { st.tokens = Math.min(L, st.tokens + (t - st.last) * L / Wm); st.last = t; return Math.floor(st.tokens); }
      if (algo.get() === "fixed") { if (t - st.wstart >= Wm) { st.wstart = t - ((t - st.wstart) % Wm); st.wcount = 0; } return L - st.wcount; }
      st.logs = st.logs.filter(function (x) { return t - x < Wm; }); return L - st.logs.length;
    }
    function hit() {
      var l = left(), accept = l > 0;
      if (accept) { if (algo.get() === "token") st.tokens -= 1; else if (algo.get() === "fixed") st.wcount++; else st.logs.push(now()); ok++; } else no++;
      lane.appendChild(h("i", { class: accept ? "ok" : "rej", title: accept ? "accepted" : "rejected" }));
      while (lane.children.length > 60) lane.removeChild(lane.firstChild);
      show();
    }
    function show() { tokens.set(String(Math.max(0, left()))); okS.set(String(ok), "good"); noS.set(String(no), "bad"); }
    var auto = h("button", { class: "btn", type: "button", text: "▶ Steady traffic (3/s)" });
    auto.addEventListener("click", function () {
      if (timer) { clearInterval(timer); timer = null; auto.textContent = "▶ Steady traffic (3/s)"; }
      else { timer = setInterval(hit, 333); auto.textContent = "⏸ Stop traffic"; }
    });
    setInterval(show, 250);
    onAll([algo, limit, win], reset);
    el.append(algo.el, limit.el, win.el,
      h("div", { class: "row" }, [h("button", { class: "btn primary", type: "button", text: "Send 1 request", onclick: hit }), h("button", { class: "btn", type: "button", text: "Burst 10", onclick: function () { for (var i = 0; i < 10; i++) hit(); } }), auto, h("button", { class: "btn", type: "button", text: "Reset", onclick: reset })]),
      lane, h("div", { class: "stats" }, [tokens.el, okS.el, noS.el]),
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Try this with a fixed window: wait until a window is about to roll over, burst, then burst again right after. You get double the limit in a moment. Sliding windows and token buckets don't allow that." }));
    reset();
  };

  W.backoff = function (el) {
    var n = slider("Clients", 10, 1000, 10, 800);
    var strat = select("Retry strategy", [["immediate", "Retry immediately"], ["fixed", "Fixed 1 s delay"], ["exp", "Exponential backoff"], ["jitter", "Exponential + full jitter"]], "exp");
    var outage = slider("Outage length", 1, 10, 1, 3, function (v) { return v + " s"; });
    var capS = slider("Server capacity / 100 ms", 10, 300, 10, 40);
    var box = h("div"), st = [stat("Peak load after recovery"), stat("Time over capacity"), stat("All clients done by")];
    function run() {
      var N = n.get(), out = outage.get() * 1000, cap = capS.get(), s = strat.get(), B = 200, horizon = 60000, buckets = new Array(horizon / 100).fill(0);
      var pending = [];
      for (var i = 0; i < N; i++) pending.push({ t: Math.random() * 1000, a: 0 });
      var done = 0, lastDone = 0, guard = 0;
      while (pending.length && guard++ < 200000) {
        pending.sort(function (x, y) { return x.t - y.t; });
        var r = pending.shift(); if (r.t >= horizon) { continue; }
        var bk = Math.floor(r.t / 100); buckets[bk]++;
        var fail = r.t < out || buckets[bk] > cap;
        if (!fail) { done++; lastDone = Math.max(lastDone, r.t); continue; }
        if (r.a >= 10) continue;
        var d = s === "immediate" ? 50 : s === "fixed" ? 1000 : s === "exp" ? B * Math.pow(2, r.a) : Math.random() * B * Math.pow(2, r.a);
        pending.push({ t: r.t + d, a: r.a + 1 });
      }
      var post = buckets.slice(Math.ceil(out / 100)), mx = Math.max.apply(null, post), over = post.filter(function (x) { return x > cap; }).length, allMx = Math.max.apply(null, buckets.slice(0, 120));
      st[0].set(String(mx), mx > cap * 1.5 ? "bad" : mx > cap ? "mid" : "good");
      st[1].set((over / 10) + " s", over > 5 ? "bad" : over ? "mid" : "good");
      st[2].set(done === N ? (Math.round(lastDone / 100) / 10) + " s" : (N - done) + " gave up", done === N ? "" : "bad");
      var Wd = 600, H = 150, s2 = svg(Wd, H + 20), top = Math.max(allMx, cap) * 1.1, bw = Wd / 120;
      for (var j = 0; j < 120; j++) {
        var v = buckets[j], hh = v / top * H;
        s2.appendChild(sv("rect", { x: j * bw, y: H - hh, width: bw - 1, height: hh, fill: css(v > cap ? "--warn" : "--accent") }));
      }
      var cy = H - cap / top * H;
      s2.appendChild(sv("line", { x1: 0, x2: Wd, y1: cy, y2: cy, stroke: css("--key"), "stroke-dasharray": "4 3" }));
      s2.appendChild(sv("text", { x: 4, y: cy - 4 }, "capacity"));
      s2.appendChild(sv("rect", { x: 0, y: H, width: out / 100 * bw, height: 4, fill: css("--warn") }));
      for (var x = 0; x <= 12; x += 2) s2.appendChild(sv("text", { x: x * 10 * bw + 2, y: H + 16 }, x + "s"));
      box.innerHTML = ""; box.appendChild(s2);
    }
    onAll([n, strat, outage, capS], run);
    el.append(n.el, strat.el, outage.el, capS.el, box, h("div", { class: "stats" }, st.map(function (s) { return s.el; })),
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Requests per 100 ms over the first 12 s. The red strip on the axis is the outage. Red bars are over capacity, so those requests fail and retry again. Compare the peak after recovery: without jitter, every client comes back at the same moment." }));
    run();
  };

  W.breaker = function (el) {
    var th = slider("Failures to open", 1, 10, 1, 3), cool = slider("Open cooldown", 1, 10, 1, 4, function (v) { return v + " s"; });
    var state = "CLOSED", fails = 0, openedAt = 0, down = false, timer = null, saved = 0, calls = 0;
    var pill = h("span", { class: "pill good", text: "CLOSED" }), log = h("div", { class: "log", "aria-live": "polite" });
    var st = [stat("Calls to dependency"), stat("Calls short-circuited"), stat("Consecutive failures")];
    function L(m) { log.textContent = new Date().toLocaleTimeString() + "  " + m + "\n" + log.textContent; }
    function setState(s) { state = s; pill.textContent = s; pill.className = "pill " + (s === "CLOSED" ? "good" : s === "OPEN" ? "bad" : "mid"); }
    function req(forceOk) {
      if (state === "OPEN") {
        if (Date.now() - openedAt >= cool.get() * 1000) { setState("HALF-OPEN"); L("Cooldown over → HALF-OPEN: letting one trial request through"); }
        else { saved++; L("OPEN: failed fast without calling the dependency"); upd(); return; }
      }
      calls++;
      var ok = forceOk != null ? forceOk : !down;
      if (ok) {
        if (state === "HALF-OPEN") { setState("CLOSED"); L("Trial succeeded → CLOSED"); } else L("Success");
        fails = 0;
      } else {
        fails++; L("Failure (" + fails + ")");
        if (state === "HALF-OPEN" || fails >= th.get()) { setState("OPEN"); openedAt = Date.now(); L("→ OPEN for " + cool.get() + " s"); }
      }
      upd();
    }
    function upd() { st[0].set(String(calls)); st[1].set(String(saved), saved ? "good" : ""); st[2].set(String(fails), fails ? "mid" : ""); }
    var dbtn = h("button", { class: "btn", type: "button", text: "💥 Break the dependency" });
    dbtn.addEventListener("click", function () { down = !down; dbtn.textContent = down ? "🩹 Heal the dependency" : "💥 Break the dependency"; L(down ? "Dependency is now DOWN" : "Dependency is now healthy"); });
    var abtn = h("button", { class: "btn", type: "button", text: "▶ Auto traffic" });
    abtn.addEventListener("click", function () { if (timer) { clearInterval(timer); timer = null; abtn.textContent = "▶ Auto traffic"; } else { timer = setInterval(function () { req(); }, 500); abtn.textContent = "⏸ Stop traffic"; } });
    el.append(th.el, cool.el, h("div", { class: "row" }, [h("strong", { text: "State: " }), pill]),
      h("div", { class: "row" }, [h("button", { class: "btn primary", type: "button", text: "Send request", onclick: function () { req(); } }), dbtn, abtn]),
      h("div", { class: "stats" }, st.map(function (s) { return s.el; })), log);
    upd();
  };

  W.hashring = function (el) {
    var nodes = slider("Nodes", 2, 12, 1, 4), vn = slider("Virtual nodes per node", 1, 200, 1, 1);
    var box = h("div"), b = h("div"), st = [stat("Keys moved: consistent hashing"), stat("Keys moved: hash mod N"), stat("Busiest node ÷ average")];
    var K = 2000;
    function hsh(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0) / 4294967296; }
    function ring(n, v) { var r = []; for (var i = 0; i < n; i++) for (var j = 0; j < v; j++) r.push([hsh("node" + i + "#" + j), i]); r.sort(function (a, c) { return a[0] - c[0]; }); return r; }
    function owner(r, x) { for (var i = 0; i < r.length; i++) if (r[i][0] >= x) return r[i][1]; return r[0][1]; }
    function draw() {
      var n = nodes.get(), v = vn.get(), r1 = ring(n, v), r2 = ring(n + 1, v), moved = 0, movedMod = 0, cnt = new Array(n).fill(0);
      for (var k = 0; k < K; k++) {
        var x = hsh("key" + k), a = owner(r1, x), c = owner(r2, x); cnt[a]++; if (a !== c) moved++;
        var hv = Math.floor(x * 4294967296); if (hv % n !== hv % (n + 1)) movedMod++;
      }
      st[0].set(Math.round(moved / K * 100) + "%", "good"); st[1].set(Math.round(movedMod / K * 100) + "%", "bad");
      var mx = Math.max.apply(null, cnt), ratio = mx / (K / n); st[2].set((Math.round(ratio * 100) / 100) + "×", ratio > 1.5 ? "bad" : ratio > 1.2 ? "mid" : "good");
      var S2 = svg(300, 300), cx = 150, cy = 150, R = 115;
      S2.appendChild(sv("circle", { cx: cx, cy: cy, r: R, fill: "none", stroke: css("--line"), "stroke-width": 8 }));
      var pal = ["--accent", "--key", "--info", "--tip", "--warn"];
      r1.forEach(function (p) { var ang = p[0] * 2 * Math.PI - Math.PI / 2; S2.appendChild(sv("circle", { cx: cx + R * Math.cos(ang), cy: cy + R * Math.sin(ang), r: v > 20 ? 2.5 : 6, fill: css(pal[p[1] % pal.length]), opacity: p[1] >= 5 ? 0.55 : 1 })); });
      S2.appendChild(sv("text", { x: cx, y: cy, "text-anchor": "middle" }, n + " nodes × " + v + " vnodes"));
      box.innerHTML = ""; box.style.maxWidth = "300px"; box.style.margin = "0 auto"; box.appendChild(S2);
      b.innerHTML = ""; var bb = bars(cnt.map(function (_, i) { return "Node " + i; })); cnt.forEach(function (c2, i) { bb.set("Node " + i, c2 / mx * 100, c2 + " keys"); }); b.appendChild(bb.el);
    }
    onAll([nodes, vn], draw);
    el.append(nodes.el, vn.el, box, h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "\"Keys moved\" is what happens when you add one more node. Raise virtual nodes to smooth out the load." }), h("div", { class: "stats" }, st.map(function (s) { return s.el; })), b);
    draw();
  };

  W.queueing = function (el) {
    var lam = slider("Arrivals (requests/s)", 1, 2000, 1, +(el.dataset.rate || 400));
    var svc = slider("Service time per request", 1, 500, 1, +(el.dataset.svc || 20), function (v) { return v + " ms"; });
    var c = slider("Workers (threads / pods)", 1, 64, 1, +(el.dataset.workers || 10));
    var st = [stat("Utilisation ρ"), stat("Avg wait in queue"), stat("Avg response time"), stat("In system (Little's L)")];
    var box = h("div");
    function erlangC(cc, a) {
      var sum = 0, term = 1; for (var k = 0; k < cc; k++) { if (k > 0) term *= a / k; sum += term; }
      var last = term * a / cc; var pc = last / (1 - a / cc); return pc / (sum + pc);
    }
    function resp(l, s, cc) { var mu = 1000 / s, a = l / mu; if (a >= cc) return Infinity; return (erlangC(cc, a) / (cc * mu - l)) * 1000 + s; }
    function draw() {
      var l = lam.get(), s = svc.get(), cc = c.get(), rho = l * s / 1000 / cc, R = resp(l, s, cc);
      st[0].set(Math.round(rho * 100) + "%", rho >= 1 ? "bad" : rho > 0.8 ? "mid" : "good");
      st[1].set(isFinite(R) ? Math.round((R - s) * 10) / 10 + " ms" : "grows forever", rho >= 1 ? "bad" : "");
      st[2].set(isFinite(R) ? Math.round(R * 10) / 10 + " ms" : "∞", rho >= 1 ? "bad" : rho > 0.8 ? "mid" : "good");
      st[3].set(isFinite(R) ? String(Math.round(l * R / 1000 * 10) / 10) : "∞");
      var Wd = 600, H = 160, sg = svg(Wd, H + 22), pts = [], maxR = s * 8;
      for (var u = 0.01; u < 0.99; u += 0.01) { var rr = resp(u * cc * 1000 / s, s, cc); pts.push([u * Wd, H - Math.min(rr, maxR) / maxR * H]); }
      sg.appendChild(sv("polyline", { points: pts.map(function (p) { return p.join(","); }).join(" "), fill: "none", stroke: css("--accent"), "stroke-width": 2 }));
      if (rho < 1) { var y = H - Math.min(R, maxR) / maxR * H; sg.appendChild(sv("circle", { cx: rho * Wd, cy: y, r: 5, fill: css("--warn") })); }
      [0, 25, 50, 75, 100].forEach(function (p) { sg.appendChild(sv("text", { x: p / 100 * Wd - (p === 100 ? 30 : 0), y: H + 16 }, p + "%")); });
      sg.appendChild(sv("text", { x: 4, y: 12 }, "response time (cap " + maxR + " ms)"));
      box.innerHTML = ""; box.appendChild(sg);
    }
    onAll([lam, svc, c], draw);
    el.append(lam.el, svc.el, c.el, h("div", { class: "stats" }, st.map(function (s) { return s.el; })), box,
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Response time against utilisation (M/M/c model). The curve is flat, then shoots up past about 80%. That knee is why you keep headroom." }));
    draw();
  };

  W.quorum = function (el) {
    var N = slider("Replicas (N)", 1, 7, 1, 3), Wr = slider("Write quorum (W)", 1, 7, 1, 2), R = slider("Read quorum (R)", 1, 7, 1, 2);
    var nodes = h("div", { class: "row" }), st = [stat("R + W > N?"), stat("Writes survive node loss"), stat("Reads survive node loss")];
    function draw() {
      var n = N.get(); if (Wr.get() > n) Wr.set(n); if (R.get() > n) R.set(n);
      var w = Wr.get(), r = R.get();
      st[0].set(r + w > n ? "Yes: reads see the latest write" : "No: reads can be stale", r + w > n ? "good" : "bad");
      st[1].set(String(n - w), n - w ? "good" : "bad"); st[2].set(String(n - r), n - r ? "good" : "bad");
      nodes.innerHTML = "";
      for (var i = 0; i < n; i++) {
        var inW = i < w, inR = i >= n - r;
        nodes.appendChild(h("div", { style: "border:1px solid var(--line);border-radius:8px;padding:.4rem .6rem;font-family:var(--f-mono);font-size:.75rem;text-align:center;background:" + (inW && inR ? "var(--key-soft)" : "var(--bg)") }, [h("div", { text: "node " + (i + 1) }), h("div", { text: (inW ? "W" : "·") + " " + (inR ? "R" : "·") })]));
      }
    }
    onAll([N, Wr, R], draw);
    el.append(N.el, Wr.el, R.el, nodes, h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Green nodes are in both the write set and the read set. If R + W > N, at least one node always overlaps, so a read always touches a node that has the latest write." }), h("div", { class: "stats" }, st.map(function (s) { return s.el; })));
    draw();
  };

  W.jwt = function (el) {
    function b64u(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }
    var now = Math.floor(Date.now() / 1000);
    var sample = b64u({ alg: "RS256", typ: "JWT", kid: "2026-key-1" }) + "." + b64u({ sub: "user_8231", iss: "https://auth.example.com", aud: "orders-api", scope: "orders:read", iat: now - 300, exp: now + 600, tenant: "acme" }) + ".c2lnbmF0dXJlLW5vdC1yZWFs";
    var ta = h("textarea", { "aria-label": "JWT", spellcheck: "false" }); ta.value = sample;
    var out = h("div");
    var notes = { sub: "Subject: who the token is about", iss: "Issuer: who signed it. Must match the one you expect.", aud: "Audience: which API it's for. Reject tokens meant for another service.", exp: "Expiry", iat: "Issued at", nbf: "Not valid before", scope: "Permissions granted", jti: "Unique token ID (lets you denylist it)", tenant: "Custom claim. Never trust it unless the signature is verified." };
    function dec(p) { p = p.replace(/-/g, "+").replace(/_/g, "/"); while (p.length % 4) p += "="; return JSON.parse(decodeURIComponent(escape(atob(p)))); }
    function draw() {
      out.innerHTML = "";
      var parts = ta.value.trim().split(".");
      try {
        var hd = dec(parts[0]), pl = dec(parts[1] || "");
        var warn = [];
        if (!hd.alg || String(hd.alg).toLowerCase() === "none") warn.push("alg is \"none\". Never accept unsigned tokens.");
        if (/^HS/.test(hd.alg)) warn.push("HS* means a shared secret. Every service that verifies the token can also mint one.");
        if (!pl.exp) warn.push("There's no exp claim, so this token never expires.");
        else if (pl.exp < Date.now() / 1000) warn.push("This token has expired.");
        if (!pl.aud) warn.push("There's no aud claim, so a token issued for one API could be replayed against another.");
        out.appendChild(h("p", { html: "<strong>Header</strong>: <code>" + JSON.stringify(hd).replace(/</g, "&lt;") + "</code>" }));
        var tb = h("tbody");
        Object.keys(pl).forEach(function (k) {
          var v = pl[k]; var vs = (k === "exp" || k === "iat" || k === "nbf") && typeof v === "number" ? new Date(v * 1000).toLocaleString() + " (" + (v > Date.now() / 1000 ? "in " : "") + fmtDur(Math.abs(v - Date.now() / 1000)) + (v > Date.now() / 1000 ? "" : " ago") + ")" : JSON.stringify(v);
          tb.appendChild(h("tr", null, [h("td", null, [h("code", { text: k })]), h("td", { text: vs }), h("td", { text: notes[k] || "" })]));
        });
        out.appendChild(h("div", { class: "tbl" }, [h("table", null, [h("thead", { html: "<tr><th>Claim</th><th>Value</th><th>Meaning</th></tr>" }), tb])]));
        out.appendChild(h("div", { class: "fb " + (warn.length ? "bad" : "ok") }, [h("p", { text: warn.length ? "⚠ " + warn.join(" ⚠ ") : "No obvious red flags. You still have to verify the signature, iss, aud and exp on the server." })]));
      } catch (e) { out.appendChild(h("p", { class: "pill bad", text: "That isn't a decodable JWT (header.payload.signature)" })); }
    }
    ta.addEventListener("input", draw);
    el.append(ta, h("p", { style: "font-size:.85rem;color:var(--muted);margin:.3rem 0", text: "This decodes in your browser and nothing is sent anywhere. Decoding is not verifying: anyone can read a JWT, so never put secrets in it. Don't paste real production tokens into any web page." }), out);
    draw();
  };

  W.canary = function (el) {
    var stages = [1, 5, 25, 50, 100];
    var base = slider("Baseline error rate", 0, 5, 0.1, 0.5, function (v) { return v + "%"; });
    var bad = slider("New version error rate", 0, 30, 0.1, 4, function (v) { return v + "%"; });
    var gate = slider("Rollback if canary errors exceed", 0.5, 10, 0.5, 2, function (v) { return v + "%"; });
    var rps = slider("Traffic (requests/s)", 100, 20000, 100, 2000);
    var b = bars(stages.map(function (s) { return s + "% stage"; })), log = h("div", { class: "log" }), st = [stat("Outcome"), stat("Users hit by new errors"), stat("Same push as big-bang")];
    var running = false;
    function run() {
      if (running) return; running = true; log.textContent = "";
      stages.forEach(function (s) { b.set(s + "% stage", 0, ""); });
      var hurt = 0, i = 0, stepSec = 300;
      function step() {
        var s = stages[i], err = bad.get(), obs = err * (0.85 + Math.random() * 0.3);
        b.set(s + "% stage", 100, (Math.round(obs * 10) / 10) + "% errors", obs > gate.get() ? "w" : "k");
        hurt += rps.get() * s / 100 * stepSec * Math.max(0, err - base.get()) / 100;
        log.textContent += "Stage " + s + "%: canary error rate " + (Math.round(obs * 10) / 10) + "% vs gate " + gate.get() + "%\n";
        if (obs > gate.get()) { log.textContent += "→ Gate failed: automatic rollback.\n"; fin("Rolled back at " + s + "%", "good"); return; }
        i++; if (i >= stages.length) { fin(err > base.get() + 0.5 ? "Shipped a regression to 100%" : "Rolled out to 100%", err > base.get() + 0.5 ? "bad" : "good"); return; }
        setTimeout(step, 550);
      }
      function fin(m, c) {
        running = false; st[0].set(m, c); st[1].set(fmtNum(hurt, 0), hurt > 1000 ? "bad" : "good");
        st[2].set(fmtNum(rps.get() * stepSec * Math.max(0, bad.get() - base.get()) / 100, 0) + " in 5 min", "bad");
      }
      step();
    }
    el.append(base.el, bad.el, gate.el, rps.el, h("div", { class: "row" }, [h("button", { class: "btn primary", type: "button", text: "▶ Start rollout", onclick: run })]), b.el, log, h("div", { class: "stats" }, st.map(function (s) { return s.el; })),
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Each stage bakes for 5 simulated minutes. Set the new version's error rate just under the gate to see how a subtle regression slips through: this is why you gate on latency and business metrics too, not only on errors." }));
  };

  W.dr = function (el) {
    var opts = [1, 5, 15, 60, 240, 720, 1440, 4320];
    function lab(i) { var m = opts[i]; return m < 60 ? m + " min" : m < 1440 ? m / 60 + " h" : m / 1440 + " days"; }
    var rto = slider("RTO: max acceptable downtime", 0, 7, 1, 4, lab), rpo = slider("RPO: max acceptable data loss", 0, 7, 1, 3, lab);
    var rows = [
      ["Backup & restore", "Hours to a day", "Hours (last backup)", "$", 720, 240],
      ["Pilot light", "Tens of minutes to hours", "Minutes (replicated data)", "$$", 60, 5],
      ["Warm standby", "Minutes", "Seconds to minutes", "$$$", 15, 1],
      ["Multi-site active-active", "Near zero", "Near zero", "$$$$", 1, 1]
    ];
    var tb = h("tbody"), pickS = stat("Cheapest strategy that fits");
    function draw() {
      var T = opts[rto.get()], P = opts[rpo.get()], chosen = -1;
      for (var i = 0; i < rows.length; i++) if (rows[i][4] <= T && rows[i][5] <= P) { chosen = i; break; }
      if (chosen < 0) chosen = 3;
      tb.innerHTML = "";
      rows.forEach(function (r, i) {
        var tr = h("tr", { style: i === chosen ? "background:var(--key-soft);font-weight:500" : (r[4] > T || r[5] > P ? "opacity:.55" : "") }, [h("td", { text: (i === chosen ? "▶ " : "") + r[0] }), h("td", { text: r[1] }), h("td", { text: r[2] }), h("td", { class: "num", text: r[3] })]);
        tb.appendChild(tr);
      });
      pickS.set(rows[chosen][0], "good");
    }
    onAll([rto, rpo], draw);
    el.append(rto.el, rpo.el, h("div", { class: "stats" }, [pickS.el]), h("div", { class: "tbl" }, [h("table", null, [h("thead", { html: "<tr><th>Strategy</th><th>Typical RTO</th><th>Typical RPO</th><th>Cost</th></tr>" }), tb])]),
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Strategies that can't meet your targets are faded. Tighter targets cost a lot more, so set them per service, not one for the whole company." }));
    draw();
  };

  W.saga = function (el) {
    var steps = (el.dataset.steps || "Create order|Reserve inventory|Charge payment|Schedule shipping").split("|");
    var comp = (el.dataset.comp || "Cancel order|Release inventory|Refund payment|Cancel shipment").split("|");
    var f = slider("Step that fails", 0, steps.length, 1, 2, function (v) { return v === 0 ? "none" : steps[v - 1]; });
    var lane = h("div", { style: "display:grid;gap:.3rem;margin:.6rem 0" }), running = false;
    function run() {
      if (running) return; running = true; lane.innerHTML = "";
      var fail = f.get(), seq = [];
      for (var i = 0; i < steps.length; i++) {
        if (fail === i + 1) { seq.push(["✗ " + steps[i] + " failed", "bad"]); for (var j = i - 1; j >= 0; j--) seq.push(["↩ " + comp[j] + " (compensation)", "mid"]); seq.push(["Saga ended: rolled back, the order is marked failed", "mid"]); break; }
        seq.push(["✓ " + steps[i], "good"]);
        if (i === steps.length - 1) seq.push(["Saga complete", "good"]);
      }
      var k = 0; (function nx() { if (k >= seq.length) { running = false; return; } lane.appendChild(h("div", { class: "pill " + seq[k][1], style: "border-radius:6px", text: seq[k][0] })); k++; setTimeout(nx, 420); })();
    }
    el.append(f.el, h("div", { class: "row" }, [h("button", { class: "btn primary", type: "button", text: "▶ Run saga", onclick: run })]), lane,
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "There is no global rollback. Each completed local transaction is undone by its own compensating action, in reverse order. Every step and every compensation must be idempotent, because they can be retried." }));
  };

  W.shard = function (el) {
    var n = slider("Shards", 2, 12, 1, 4);
    var strat = select("Shard key strategy", [["range", "Range on created_at / sequential ID"], ["hash", "Hash of the key"], ["tenant", "By tenant (one tenant is huge)"], ["hashsalt", "Hash, with the huge tenant split across shards"]], "range");
    var b = h("div"), st = [stat("Hottest shard's share"), stat("Write hotspot?")];
    function draw() {
      var N = n.get(), s = strat.get(), load = new Array(N).fill(0), total = 10000;
      for (var i = 0; i < total; i++) {
        var k;
        if (s === "range") { var recent = Math.random() < 0.8; var id = recent ? 0.9 + Math.random() * 0.1 : Math.random(); k = Math.min(N - 1, Math.floor(id * N)); }
        else if (s === "hash") k = Math.floor(Math.random() * N);
        else { var big = Math.random() < 0.4; var tenant = big ? 0 : 1 + Math.floor(Math.random() * 200); k = s === "tenant" ? tenant % N : (big ? Math.floor(Math.random() * N) : tenant % N); }
        load[k]++;
      }
      var mx = Math.max.apply(null, load); var bb = bars(load.map(function (_, i) { return "Shard " + i; }));
      load.forEach(function (x, i) { bb.set("Shard " + i, x / mx * 100, Math.round(x / total * 100) + "%", x === mx && x / total > 1.6 / N ? "w" : ""); });
      b.innerHTML = ""; b.appendChild(bb.el);
      var share = mx / total; st[0].set(Math.round(share * 100) + "% (fair: " + Math.round(100 / N) + "%)", share > 1.6 / N ? "bad" : "good");
      st[1].set(share > 1.6 / N ? "Yes" : "No", share > 1.6 / N ? "bad" : "good");
    }
    onAll([n, strat], draw);
    el.append(n.el, strat.el, b, h("div", { class: "stats" }, st.map(function (s) { return s.el; })),
      h("p", { style: "font-size:.85rem;color:var(--muted);margin:0", text: "Range on a time-ordered key sends all new writes to the last shard. Hashing spreads them, but range queries then have to fan out to every shard." }));
    draw();
  };

  W.cap = function (el) {
    var mode = select("When partitioned, this system is", [["CP", "CP: refuse rather than be wrong"], ["AP", "AP: answer, maybe stale"]], "CP");
    var part = h("input", { type: "checkbox" });
    var val = { A: 100, B: 100 }, log = h("div", { class: "log" });
    var na = h("div", { class: "stat" }), nb = h("div", { class: "stat" }), link = h("span", { class: "pill good", text: "⇄ replicating" });
    function L(m) { log.textContent = m + "\n" + log.textContent; }
    function show() { na.innerHTML = "<b>" + val.A + "</b><small>Node A balance</small>"; nb.innerHTML = "<b>" + val.B + "</b><small>Node B balance</small>"; link.textContent = part.checked ? "✂ partitioned" : "⇄ replicating"; link.className = "pill " + (part.checked ? "bad" : "good"); }
    part.addEventListener("change", function () {
      if (!part.checked) { if (val.A !== val.B) { L("Partition healed: B catches up from A (" + val.B + " → " + val.A + ")"); val.B = val.A; } else L("Partition healed"); }
      else L("Network partition! A and B can't talk to each other.");
      show();
    });
    function write() {
      if (part.checked && mode.get() === "CP") { L("WRITE −30 at A → rejected (503): can't reach a majority. Consistent, but unavailable."); return; }
      val.A -= 30; if (!part.checked) val.B = val.A; L("WRITE −30 at A → ok" + (part.checked ? " (B doesn't know about it yet)" : ", replicated to B")); show();
    }
    function read() {
      if (part.checked && mode.get() === "CP") { L("READ at B → rejected (503): B can't confirm it's up to date."); return; }
      L("READ at B → " + val.B + (val.B !== val.A ? "  ⚠ stale! A says " + val.A : "  ✓ latest"));
    }
    el.append(mode.el, h("label", { class: "row", style: "font-size:.9rem" }, [part, " Cut the network between A and B"]),
      h("div", { class: "stats" }, [na, h("div", { style: "display:flex;align-items:center;justify-content:center" }, [link]), nb]),
      h("div", { class: "row" }, [h("button", { class: "btn primary", type: "button", text: "Write −30 at node A", onclick: write }), h("button", { class: "btn", type: "button", text: "Read at node B", onclick: read })]), log);
    show();
  };

  document.querySelectorAll(".widget[data-widget]").forEach(function (el) {
    var fn = W[el.dataset.widget]; if (!fn) { el.textContent = "Unknown widget: " + el.dataset.widget; return; }
    var titles = { latency: "Latency ladder", estimator: "Back-of-envelope estimator", nines: "Nines and error budgets", lb: "Load balancer simulator", cache: "Cache eviction simulator", consumers: "Partitions and consumer groups", ratelimit: "Rate limiter playground", backoff: "Retry storm simulator", breaker: "Circuit breaker", hashring: "Consistent hashing ring", queueing: "Queueing and Little's Law", quorum: "Quorum calculator", jwt: "JWT inspector", canary: "Canary rollout simulator", dr: "DR strategy picker", saga: "Saga runner", shard: "Shard key simulator", cap: "Partition playground (CAP)" };
    el.classList.add("ix");
    var intro = el.innerHTML.trim(); el.innerHTML = "";
    el.appendChild(tag("Try it · " + (el.dataset.title || titles[el.dataset.widget] || "Simulator")));
    if (intro) el.appendChild(h("div", { html: intro }));
    try { fn(el); } catch (e) { el.appendChild(h("p", { text: "This widget failed to load: " + e.message })); }
    var seen = function () { award("w-" + el.dataset.widget + "-" + (el.dataset.title || ""), 5, "explored a simulator"); el.removeEventListener("input", seen, true); el.removeEventListener("click", seen, true); };
    el.addEventListener("input", seen, true); el.addEventListener("click", seen, true);
  });

  /* ---------- toc ---------- */
  if (window.matchMedia("(max-width: 900px)").matches) { var d = document.getElementById("toc-details"); if (d) d.open = false; }
  var links = {};
  document.querySelectorAll(".toc a[data-sec]").forEach(function (a) { links[a.dataset.sec] = a; });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { Object.keys(links).forEach(function (k) { links[k].classList.remove("active"); }); var l = links[e.target.id]; if (l) l.classList.add("active"); } }); }, { rootMargin: "-10% 0px -80% 0px" });
    document.querySelectorAll("article > section[id]").forEach(function (s) { io.observe(s); });
  }
  renderXP();
  if (typeof window.PEH_INDEX === "function") window.PEH_INDEX();
})();
