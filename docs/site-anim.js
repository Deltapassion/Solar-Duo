/* Solar Duo — page d'accueil animée : diaporama, particules de lumière, titre lettre par lettre,
   texte tournant, apparitions au défilement, compteurs et carrousel des logiciels DUO (comme le portail).
   © Jacques Branas — GNU GPL v3 */
(function () {
  "use strict";
  var S = window.SUITE_DUO || { strings: { fr: {} }, apps: [] };
  var APPS = S.apps, N = APPS.length, lang = document.documentElement.lang || "fr";
  var PORTAL = "https://deltapassion.github.io/", IMG = PORTAL + "img/";
  var REDUCE = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  function t(k) { var d = S.strings[lang] || {}; return d[k] != null ? d[k] : (S.strings.fr[k] != null ? S.strings.fr[k] : ""); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var SELF = "solar";

  /* ---------- barre de progression et menu qui se fige */
  var nav = document.querySelector(".hero nav"), prog = $("prog");
  function onScroll() {
    var y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    if (prog) prog.style.width = (h > 0 ? y / h * 100 : 0) + "%";
    if (nav) nav.classList.toggle("solid", y > 40);
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- diaporama de l'en-tête */
  var slides = [].slice.call(document.querySelectorAll(".slide")), si = 0, sdots = $("sdots"), credit = document.querySelector(".photo-credit"), sTimer;
  slides.forEach(function (s, i) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", String(i + 1)); b.onclick = function () { show(i); }; sdots.appendChild(b); });
  function show(i) {
    si = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle("on", k === si); });
    [].forEach.call(sdots.children, function (b, k) { b.classList.toggle("on", k === si); });
    if (credit) { credit.style.opacity = 0; setTimeout(function () { credit.textContent = slides[si].dataset.c; credit.style.opacity = 1; }, 450); }
    clearTimeout(sTimer); if (!REDUCE) sTimer = setTimeout(function () { show(si + 1); }, 7000);
  }
  if (slides.length) show(0);

  /* ---------- particules de lumière (soleil) */
  (function () {
    var c = $("dust"); if (!c || REDUCE) return;
    var x = c.getContext("2d"), P = [], W, H, dpr = Math.min(2, window.devicePixelRatio || 1);
    function rs() { W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    rs(); addEventListener("resize", rs);
    for (var i = 0; i < 70; i++) P.push({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 2.2, v: .00015 + Math.random() * .0005, a: Math.random() * 6.28, h: Math.random() < .65 ? 45 : Math.random() < .5 ? 200 : 15 });
    var mx = .5, my = .3; addEventListener("mousemove", function (e) { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; });
    function fr() {
      if (document.hidden || c.getBoundingClientRect().bottom < 0) { requestAnimationFrame(fr); return; }
      x.clearRect(0, 0, W, H); x.globalCompositeOperation = "lighter";
      P.forEach(function (p) {
        p.y -= p.v; p.a += .01; if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
        var px = (p.x + Math.sin(p.a) * .01 + (mx - .5) * .02 * p.r) * W, py = (p.y + (my - .5) * .015 * p.r) * H, g = x.createRadialGradient(px, py, 0, px, py, p.r * 6);
        g.addColorStop(0, "hsla(" + p.h + ",100%,80%,.9)"); g.addColorStop(1, "hsla(" + p.h + ",100%,70%,0)"); x.fillStyle = g; x.beginPath(); x.arc(px, py, p.r * 6, 0, 6.3); x.fill();
      });
      requestAnimationFrame(fr);
    }
    requestAnimationFrame(fr);
  })();

  /* ---------- titre lettre par lettre */
  document.querySelectorAll(".hero h1 > span").forEach(function (w, wi) {
    var s = w.textContent; w.textContent = "";
    s.split("").forEach(function (ch, i) { var e = document.createElement("span"); e.className = "ch"; e.textContent = ch; e.style.animationDelay = (0.2 + wi * 0.45 + i * 0.08) + "s"; w.appendChild(e); });
  });

  /* ---------- texte tournant : les étapes du calcul */
  var rotI = 0, rotTimer;
  function words() { return ["c1t", "c2t", "c3t", "c4t", "c5t", "c6t", "c7t", "c8t", "c9t"].map(function (k) { var e = document.querySelector('[data-i="' + k + '"]'); return e ? e.textContent : ""; }).filter(Boolean); }
  function typeRot() {
    clearTimeout(rotTimer);
    var W = words(), el = $("rotT"); if (!W.length || !el) return;
    var w = W[rotI % W.length], i = 0, del = false;
    if (REDUCE) { el.textContent = w; rotTimer = setTimeout(function () { rotI++; typeRot(); }, 3000); return; }
    (function step() {
      if (!del) { i++; el.textContent = w.slice(0, i); if (i >= w.length) { del = true; rotTimer = setTimeout(step, 1700); return; } rotTimer = setTimeout(step, 55); }
      else { i--; el.textContent = w.slice(0, i); if (i <= 0) { rotI++; typeRot(); return; } rotTimer = setTimeout(step, 24); }
    })();
  }

  /* ---------- icônes des logiciels DUO sous le titre */
  var icons = $("heroIcons");
  APPS.forEach(function (a, i) {
    var e = document.createElement("a"); e.href = a.id === SELF ? "#suite" : a.site; e.title = a.name; e.style.animationDelay = (1.4 + i * .08) + "s";
    if (a.id === SELF) e.className = "me";
    e.innerHTML = '<img src="' + IMG + a.id + '-icon.png" alt="' + esc(a.name) + '" loading="lazy">';
    if (a.id !== SELF) { e.target = "_blank"; e.rel = "noopener"; }
    icons.appendChild(e);
  });

  /* ---------- apparitions au défilement et compteurs */
  var RV = ".wrap > h2, .wrap > .sub, #fonctions .card, .step, .use, .shots figure, .vid, .dlhead, .dlc, .support, .st, .c3-under, .apanel";
  document.querySelectorAll(RV).forEach(function (e) { e.classList.add("rv"); });
  function fmt(n) { try { return n.toLocaleString(lang); } catch (e) { return String(n); } }
  function anim(el, to, ms) {
    if (REDUCE || !to) { el.textContent = fmt(to); return; }
    var t0 = null; function f(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(Math.round(to * e)); if (p < 1) requestAnimationFrame(f); } requestAnimationFrame(f);
  }
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, sib = [].slice.call(el.parentElement.children).filter(function (n) { return n.classList.contains("rv"); }), k = Math.max(0, sib.indexOf(el));
      el.style.transitionDelay = (k % 8 * 0.07) + "s"; el.classList.add("in"); io.unobserve(el);
      el.querySelectorAll("[data-n]").forEach(function (b) { anim(b, +b.dataset.n, 1400); });
    });
  }, { threshold: .12 }) : null;
  document.querySelectorAll(".rv").forEach(function (e) { if (io) io.observe(e); else e.classList.add("in"); });

  /* ---------- carrousel façon Compiz (Cover Switch), comme le portail DUO */
  var c3 = $("c3"), ring = $("c3ring"), dotsC = $("c3dots"), cards = [], pos = 0, tgt = 0, CW = 500, drag = null, hover = false, inView = false, front = -1, aTimer = null, raf = 0;
  var G = { gap: 0, step: 0, depth: 0, ang: 62 };
  var start = Math.max(0, APPS.map(function (a) { return a.id; }).indexOf(SELF)); pos = tgt = start;
  APPS.forEach(function (a, i) {
    var f = document.createElement("figure"); f.className = "c3-card" + (a.photo ? " photo" : ""); f.dataset.i = i;
    var face = '<div class="c3-bar"><i></i><i></i><i></i><img src="' + IMG + a.id + '-icon.png" alt=""><span>' + esc(a.name) + '</span></div>'
      + '<div class="c3-shot"><img class="shot" src="' + IMG + a.id + '-1.jpg" alt="" draggable="false" loading="lazy"><span class="c3-badge"><img src="' + IMG + a.id + '-icon.png" alt="">' + esc(a.name) + '</span>'
      + (a.credit ? '<span class="c3-credit">📷 ' + esc(a.credit) + '</span>' : '') + '</div><div class="c3-dim"></div>';
    f.innerHTML = '<div class="c3-face">' + face + '</div><div class="c3-refl" aria-hidden="true">' + face + '</div>';
    ring.appendChild(f); cards.push(f);
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", a.name); b.onclick = function () { go(i); }; dotsC.appendChild(b);
  });
  function layout() {
    var w = c3.clientWidth, small = w < 700; CW = Math.round(Math.max(220, Math.min(560, w * (small ? .6 : .4)))); var CH = Math.round(CW * .62);
    c3.style.setProperty("--cw", CW + "px"); c3.style.setProperty("--ch", CH + "px");
    G.gap = CW * (small ? .62 : .72); G.step = CW * (small ? .16 : .2); G.depth = CW * .55; G.ang = small ? 58 : 62;
    c3.style.perspective = Math.round(CW * (small ? 2.6 : 2.4)) + "px"; paint();
  }
  function rel(i) { var o = i - pos; o = ((o % N) + N) % N; if (o > N / 2) o -= N; return o; }
  function paint() {
    cards.forEach(function (f, i) {
      var o = rel(i), ao = Math.abs(o), s = Math.max(-1, Math.min(1, o)), as = Math.abs(s);
      var x = s * G.gap + (o - s) * G.step, z = -as * G.depth - (ao - as) * CW * .06, r = -s * G.ang;
      f.style.transform = "translateX(" + x.toFixed(1) + "px) translateZ(" + z.toFixed(1) + "px) rotateY(" + r.toFixed(2) + "deg)";
      f.style.zIndex = String(100 - Math.round(ao * 10));
      f.style.opacity = ao > 3.4 ? "0" : ao > 2.6 ? String(((3.4 - ao) / 0.8).toFixed(2)) : "1";
      f.style.pointerEvents = ao > 3 ? "none" : "";
      var dim = Math.min(.55, as * .3 + (ao - as) * .08); f.querySelectorAll(".c3-dim").forEach(function (e) { e.style.opacity = dim.toFixed(3); });
    });
    var fi = ((Math.round(pos) % N) + N) % N; if (fi !== front) { front = fi; panel(); }
  }
  function loop() { raf = 0; if (!drag) { var d = tgt - pos; pos += d * (REDUCE ? 1 : .12); if (Math.abs(d) < .001) pos = tgt; } paint(); if (drag || pos !== tgt) raf = requestAnimationFrame(loop); }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function go(i) { var cur = Math.round(tgt), d = ((i - cur) % N + N) % N; if (d > N / 2) d -= N; tgt = cur + d; kick(); auto(); }
  function step(n) { tgt = Math.round(tgt) + n; kick(); auto(); }
  function auto() { clearTimeout(aTimer); if (REDUCE || hover || drag || !inView || document.hidden) return; aTimer = setTimeout(function () { step(1); }, 5200); }
  $("c3prev").onclick = function (e) { e.stopPropagation(); step(-1); }; $("c3next").onclick = function (e) { e.stopPropagation(); step(1); };
  c3.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { step(1); e.preventDefault(); } else if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); } else if (e.key === "Enter") { zoom(front); } });
  c3.addEventListener("pointerdown", function (e) { if (e.button !== 0 || e.target.closest("button")) return; drag = { x: e.clientX, p: pos, v: 0, lx: e.clientX, lt: performance.now(), moved: false, id: e.pointerId }; clearTimeout(aTimer); });
  c3.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return; var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; c3.classList.add("drag"); try { c3.setPointerCapture(e.pointerId); } catch (_) {} }
    if (!drag.moved) return; var now = performance.now(), k = 1 / (G.gap * .9); pos = drag.p - dx * k; var dt = Math.max(1, now - drag.lt); drag.v = -(e.clientX - drag.lx) * k / dt; drag.lx = e.clientX; drag.lt = now; kick();
  });
  function end(e) {
    if (!drag) return; var d = drag; drag = null; c3.classList.remove("drag");
    if (!d.moved) { var f = e.target.closest && e.target.closest(".c3-card"); if (f) { var i = +f.dataset.i; if (i === front) zoom(i); else go(i); } auto(); return; }
    tgt = Math.round(pos + Math.max(-2, Math.min(2, d.v * 260))); kick(); auto();
  }
  c3.addEventListener("pointerup", end); c3.addEventListener("pointercancel", end);
  c3.addEventListener("mouseenter", function () { hover = true; clearTimeout(aTimer); }); c3.addEventListener("mouseleave", function () { hover = false; auto(); });
  document.addEventListener("visibilitychange", auto);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; auto(); }, { threshold: .35 }).observe(c3);
  addEventListener("resize", layout);
  function zoom(i) { var lb = $("lb"); lb.firstChild.src = IMG + APPS[i].id + "-1.jpg"; lb.firstChild.alt = APPS[i].name; lb.classList.add("on"); }
  $("lb").onclick = function () { this.classList.remove("on"); };
  addEventListener("keydown", function (e) { if (e.key === "Escape") $("lb").classList.remove("on"); });

  /* ---------- panneau du logiciel de face */
  function video(a) { var v = a.video || {}; return v[lang] || v.en || v.fr || null; }
  function panel() {
    var a = APPS[front], p = $("apanel");
    [].forEach.call(dotsC.children, function (b, k) { b.classList.toggle("on", k === front); });
    cards.forEach(function (f, k) { f.classList.toggle("front", k === front); });
    p.classList.add("fade");
    setTimeout(function () {
      p.style.setProperty("--ac", a.color);
      $("apIcon").src = IMG + a.id + "-icon.png"; $("apName").textContent = a.name; $("apFam").textContent = t(a.fam === "dj" ? "fam_dj" : "fam_elec");
      $("apDesc").textContent = t("d_" + a.id);
      var me = a.id === SELF;
      $("apSite").href = me ? "#top" : a.site; $("apSite").target = me ? "" : "_blank";
      $("apDl").href = me ? "#telecharger" : a.site + "#telecharger"; $("apDl").target = me ? "" : "_blank";
      var v = video(a); $("apVideo").hidden = !v; if (v) $("apVideo").href = "https://youtu.be/" + v;
      p.classList.remove("fade");
    }, REDUCE ? 0 : 180);
  }

  /* ---------- liens vers toute la suite (pied de page) */
  $("footApps").innerHTML = APPS.map(function (a) {
    return '<a href="' + esc(a.id === SELF ? "#top" : a.site) + '"><img src="' + IMG + a.id + '-icon.png" alt="" loading="lazy">' + esc(a.name) + '</a>';
  }).join("") + '<a class="all" href="' + PORTAL + '">◎ ' + esc(t("a_h")) + '</a>';

  /* ---------- langue (le reste de la page change dans index.html) */
  function setLang(l) {
    lang = S.strings[l] ? l : "fr";
    document.querySelectorAll("[data-s]").forEach(function (e) { e.textContent = t(e.dataset.s); });
    var fa = document.querySelector("#footApps .all"); if (fa) fa.textContent = "◎ " + t("a_h");
    front = -1; paint(); rotI = 0; typeRot();
  }
  document.addEventListener("sitelang", function (e) { setLang(e.detail); });
  layout(); setLang(document.documentElement.lang || "fr");
})();
