/* ---------- Loupe de traduction (comme dans PDF DUO) : on pointe un texte, il s'affiche dans la langue de l'élève et se lit à voix haute.
   Les textes de Solar Duo sont traduits hors ligne avec les 12 dictionnaires de l'application ; seuls les textes tapés
   dans l'onglet « Écrire » (ou inconnus du dictionnaire) passent par le service en ligne MyMemory. ---------- */
const LENS = { on:false, tab:"point", to:"", auto:false, el:null, src:"", out:"", job:0, cache:{} };
const SPEECH = { fr:"fr-FR", en:"en-GB", es:"es-ES", pt:"pt-PT", de:"de-DE", it:"it-IT", el:"el-GR", zh:"zh-CN", ru:"ru-RU", uk:"uk-UA", ar:"ar", sq:"sq-AL" };
const plain = s => String(s).replace(/[\u2066-\u2069]/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\b([IUC])_([A-Za-z]+)/g, "$1$2").replace(/\s+/g, " ").trim();
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LENS_NAMES = /\b(DualSun|FLASH|Half-?Cut|Glass|TOPCon|Jinko|Solar|Duo|Tiger|Neo|Victron|SmartSolar|BlueSolar|MPPT|Nbre|veille|Phoenix|Smart|Direct|Studer|VarioTrack|Xtender|Legrand|Schneider|Electric|TeSys|Acti9|iDT40|Vigi|Resi9|Vistop|PVGIS|NASA|POWER|GitHub|Wiring|Unlimited|inst|module)\b/g;
let lensDict = null;
function lensBuild(){ // textes de la langue affichée → clés
  if (lensDict && lensDict.lang === lang) return lensDict;
  const d = { lang, exact:new Map(), tpl:[], parts:[] };
  const add = (key, idx, v) => {
    const p = plain(v); if (!p) return;
    if (/\{\w\}/.test(p)){
      const names = []; const rx = reEsc(p).replace(/\\\{(\w)\\\}/g, (_, n) => { names.push(n); return "(.+?)"; });
      d.tpl.push({ rx:new RegExp("^"+rx+"$"), names, key, idx });
    } else {
      if (!d.exact.has(p)) d.exact.set(p, [key, idx]);
      if (p.length > 3 || (lang === "zh" && p.length > 1)) d.parts.push([p, key, idx]);
    }
  };
  for (const k in I18N[lang]){ if (/^(u_|o_|th_|doc_at$|m_file)/.test(k)) continue; const v = I18N[lang][k]; Array.isArray(v) ? v.forEach((x,i) => add(k, i, x)) : add(k, null, v); }
  d.parts.sort((a,b) => b[0].length - a[0].length);
  return lensDict = d;
}
const lensGet = (to, key, idx) => { const v = I18N[to][key]; return plain(idx == null ? v : v[idx]); };
function lensLocal(text, to){ // → { out, full } : full = tout le texte est connu du dictionnaire
  const d = lensBuild(), s = plain(text).replace(/^(\d+|\?)(?=\D)/, m => m.length < 2 && LENS.el && LENS.el.closest("nav") ? "" : m).trim();
  const e = d.exact.get(s); if (e) return { out:lensGet(to, e[0], e[1]), full:true, known:true, hit:1 };
  for (const q of d.tpl){ const m = q.rx.exec(s); if (m){ let o = lensGet(to, q.key, q.idx); q.names.forEach((n,i) => { o = o.replace("{"+n+"}", lensLocal(m[i+1], to).out); }); return { out:o, full:true, hit:1 }; } }
  if (s.includes(" — ") || / [;·] /.test(s)){ const P = s.split(/( — | ; | · )/); if (P.length > 2){ const R = P.map((x,i) => i % 2 ? { out:x, full:true } : x.trim() ? lensLocal(x, to) : { out:"", full:true }); return { out:R.map(r => r.out).join(""), full:R.every(r => r.full), hit:R.some(r => r.hit || r.known) }; } }
  // texte composé (« Section du câble — Panneaux → régulateur : … ») : on remplace chaque morceau connu
  const L = "\\p{L}\\p{M}", cjk = lang === "zh", hold = []; let r = s;
  for (const [p, k, i] of d.parts){
    if (!r.includes(p)) continue;
    r = r.replace(new RegExp(cjk ? reEsc(p) : `(?<![${L}])${reEsc(p)}(?![${L}])`, "gu"), () => { hold.push(lensGet(to, k, i)); return `\u0001${hold.length-1}\u0002`; });
  }
  const rest = (r.replace(/\u0001\d+\u0002/g, " ").replace(LENS_NAMES, " ").match(cjk ? /[\u4e00-\u9fff]+/g : /[\p{L}]{4,}/gu) || []).join("");
  return { out:r.replace(/\u0001(\d+)\u0002/g, (_, n) => hold[+n]), full:rest.length <= 14 || !hold.length && !/[\p{L}]{4,}/u.test(s), hit:hold.length };
}
async function lensNet(text, from, to){ // MyMemory : 500 octets au plus par demande
  const code = l => l === "zh" ? "zh-CN" : l, ck = from+">"+to+">"+text; if (LENS.cache[ck]) return LENS.cache[ck];
  const bytes = s => new TextEncoder().encode(s).length, chunks = [""];
  for (const w of text.split(/(?<=[.!?;:。！？；؟]\s*|\n)/)) { if (bytes(chunks[chunks.length-1]+w) > 440 && chunks[chunks.length-1]) chunks.push(""); chunks[chunks.length-1] += w; }
  const out = [];
  for (const c of chunks){
    if (!c.trim()) continue;
    const j = await getJSON(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(c.trim())}&langpair=${code(from)}|${code(to)}`);
    if (!j || !j.responseData || +j.responseStatus !== 200) throw new Error("traduction");
    const x = document.createElement("textarea"); x.innerHTML = j.responseData.translatedText; out.push(x.value);
  }
  return LENS.cache[ck] = out.join(" ");
}
const lensDir = l => l === "ar" ? "rtl" : "ltr";
function lensShow(src, out, to, state){
  LENS.src = src; LENS.out = out;
  $("lnSrc").textContent = src; $("lnSrc").dir = lensDir(lang);
  const o = $("lnOut"); o.textContent = out || state || ""; o.dir = lensDir(to); o.lang = to; o.classList.toggle("dim", !out);
  $("lnRead").disabled = $("lnCopy").disabled = !out;
}
const LENS_PICK = "option,button,summary,label.f>span,.kpi,.formula,.msg,.hint,.lead,li,th,td,h1,h2,h3,h4,p,a,small,text,figcaption,footer span,.tag,label";
function lensText(el){
  if (el.matches("input,select,textarea")){ if (el.tagName === "SELECT" && el.selectedIndex >= 0) return el.options[el.selectedIndex].textContent; return el.placeholder && !el.value ? el.placeholder : el.value && !/^[\d.,]+$/.test(el.value) ? el.value : ""; }
  const c = el.closest(LENS_PICK); if (!c || c.closest("#lens") || c.querySelector("select,input,table")) return "";
  LENS.box = c; return blockText(c);
}
function blockText(el){ // un bloc (titre d'une formule, valeur, détail) par ligne
  let o = "";
  for (const n of el.childNodes){
    if (n.nodeType === 3) o += n.textContent.replace(/[\u2066-\u2069]/g, "").replace(/\s+/g, " ");
    else if (n.nodeType === 1){ const d = n instanceof HTMLElement ? getComputedStyle(n).display : "inline"; if (d === "none") continue; const x = blockText(n); o += /^(block|flex|grid|list-item|table)/.test(d) ? "\n" + x + "\n" : /\bn\b|\btag\b|\bref\b/.test(n.className) ? " " + x + " " : x; }
  }
  return o.replace(/[ \t]+/g, " ").replace(/ ?\n[\s]*/g, "\n").trim();
}
const lensUnits = (x, to) => lang === to ? x : ["u_d","u_y","u_wc"].reduce((a,k) => a.replace(new RegExp(reEsc(I18N[lang][k]) + "(?![\\p{L}])", "gu"), () => I18N[to][k]), x);
function lensAll(txt, to){ const L = txt.split("\n").map(x => lensLocal(x, to)); return { out:L.map((r,i) => r.full && r.out === plain(txt.split("\n")[i]) || r.hit ? lensUnits(r.out, to) : r.out).join("\n"), full:L.every(r => r.full), hit:L.some(r => r.hit) }; }
async function lensPoint(el){
  if (!LENS.on || LENS.tab !== "point" || !el || !el.closest || el.closest("#lens")) return;
  LENS.box = el; LENS.el = el; const txt = lensText(el);
  if (!txt || txt.length > 1200 || !/\p{L}{2,}/u.test(txt)) return;
  document.querySelectorAll(".lens-hit").forEach(x => x.classList.remove("lens-hit")); LENS.box.classList.add("lens-hit");
  if (txt === LENS.last && LENS.lastTo === LENS.to) return; LENS.last = txt; LENS.lastTo = LENS.to;
  const job = ++LENS.job, to = LENS.to;
  if (to === lang){ lensShow(txt, txt, to); lensAuto(); return; }
  const r = lensAll(txt, to);
  if (r.full){ lensShow(txt, r.out, to); lensAuto(); return; }
  lensShow(txt, "", to, t("tr_busy"));
  try { const o = await lensNet(txt, lang, to); if (job === LENS.job){ lensShow(txt, o, to); lensAuto(); } }
  catch(_){ if (job === LENS.job) lensShow(txt, r.hit ? r.out : "", to, t("tr_err")); }
}
function lensVoice(l){ const v = window.speechSynthesis ? speechSynthesis.getVoices() : []; const c = SPEECH[l].toLowerCase(); return v.find(x => x.lang.replace("_","-").toLowerCase() === c) || v.find(x => x.lang.toLowerCase().startsWith(l)); }
function lensRead(quiet){
  const l = $("lnOut").lang; if (!LENS.out || !window.speechSynthesis) return;
  const v = lensVoice(l); if (!v && speechSynthesis.getVoices().length){ if (!quiet) toast(t("tr_novoice")); return; }
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(LENS.out); u.lang = v ? v.lang : SPEECH[l]; if (v) u.voice = v; u.rate = .92;
  u.onerror = e => { if (!quiet && !/interrupted|canceled/.test(e.error)) toast(t("tr_novoice")); }; speechSynthesis.speak(u);
}
const lensAuto = () => { if (LENS.auto) lensRead(true); };
function lensToggle(on){
  LENS.on = on == null ? !LENS.on : on;
  $("lens").classList.toggle("open", LENS.on); document.body.classList.toggle("lens-on", LENS.on); $("bLens").classList.toggle("on", LENS.on); $("bLens").setAttribute("aria-pressed", LENS.on);
  if (LENS.on) lensTexts(); else { if (window.speechSynthesis) speechSynthesis.cancel(); document.querySelectorAll(".lens-hit").forEach(x => x.classList.remove("lens-hit")); }
}
// onglet Écrire : de la langue de l'élève vers l'autre ; vers le français si l'application est déjà dans sa langue. Le bouton ⇄ inverse.
const lensPair = () => { const o = LENS.to === lang ? (lang === "fr" ? "en" : "fr") : LENS.to, rev = LENS.rev == null ? o === "fr" : LENS.rev; return rev ? [lang, o] : [o, lang]; };
const lensWriteTo = () => lensPair()[1];
function lensTexts(){
  if (!LENS.to) LENS.to = lang === "fr" ? "en" : "fr";
  $("lnTo").innerHTML = LANGS.map(([k,n]) => `<option value="${k}"${k===LENS.to?" selected":""}>${n}</option>`).join("");
  $("lens").querySelectorAll("[data-lt]").forEach(b => b.classList.toggle("on", b.dataset.lt === LENS.tab));
  $("lnAuto").checked = LENS.auto; $("lnW").hidden = LENS.tab !== "write"; $("lnP").hidden = LENS.tab !== "point";
  const [from, dest] = lensPair(); $("lnText").placeholder = I18N[from].tr_ph; $("lnText").dir = lensDir(from); $("lnText").lang = from;
  const n = l => LANGS.find(x => x[0] === l)[1]; $("lnPair").textContent = `${n(from)} → ${n(dest)}`;
  LENS.last = ""; lensShow("", "", LENS.to, t(LENS.tab === "point" ? "tr_wait" : "tr_ph")); if (LENS.tab === "write") lensShow("", "", lensWriteTo(), "…");
}
function lensBind(){
  try { const o = JSON.parse(localStorage.getItem("solarduo.lens") || "{}"); if (I18N[o.to]) LENS.to = o.to; LENS.auto = !!o.auto; } catch(_){}
  const save = () => { try { localStorage.setItem("solarduo.lens", JSON.stringify({ to:LENS.to, auto:LENS.auto })); } catch(_){} };
  $("bLens").addEventListener("click", () => lensToggle()); $("lnX").addEventListener("click", () => lensToggle(false));
  document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "l"){ e.preventDefault(); lensToggle(); } else if (e.key === "Escape" && LENS.on && !document.querySelector(".overlay.open")) lensToggle(false); });
  $("lnTo").addEventListener("change", e => { LENS.to = e.target.value; LENS.rev = null; save(); lensTexts(); });
  $("lnAuto").addEventListener("change", e => { LENS.auto = e.target.checked; save(); });
  $("lens").querySelectorAll("[data-lt]").forEach(b => b.addEventListener("click", () => { LENS.tab = b.dataset.lt; lensTexts(); if (LENS.tab === "write") $("lnText").focus(); }));
  $("lnRead").addEventListener("click", () => lensRead(false));
  $("lnCopy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(LENS.out); } catch(_){ const a = document.createElement("textarea"); a.value = LENS.out; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); } toast(t("tr_copied")); });
  let h; const later = el => { clearTimeout(h); h = setTimeout(() => lensPoint(el), 160); };
  document.addEventListener("mousemove", e => { if (LENS.on) later(e.target); }); document.addEventListener("touchstart", e => { if (LENS.on) later(e.target); }, { passive:true });
  document.addEventListener("focusin", e => { if (LENS.on) later(e.target); });
  $("lnSwap").addEventListener("click", () => { LENS.rev = lensPair()[0] !== lang; lensTexts(); $("lnText").focus(); });
  $("lnGo").addEventListener("click", async () => {
    const x = $("lnText").value.trim(), [from, to] = lensPair(); if (!x) return; const job = ++LENS.job;
    lensShow("", "", to, t("tr_busy"));
    try { const o = await lensNet(x, from, to); if (job === LENS.job){ lensShow("", o, to); lensAuto(); } } catch(_){ if (job === LENS.job) lensShow("", "", to, t("tr_err")); }
  });
  $("lnText").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey){ e.preventDefault(); $("lnGo").click(); } });
  if (window.speechSynthesis) speechSynthesis.getVoices();
  // déplacer la fenêtre par sa barre de titre
  const w = $("lens"), bar = $("lnBar"); let g = null;
  bar.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; const r = w.getBoundingClientRect(); g = { x:e.clientX-r.left, y:e.clientY-r.top }; bar.setPointerCapture(e.pointerId); });
  bar.addEventListener("pointermove", e => { if (!g) return; w.style.left = Math.max(4, Math.min(innerWidth-w.offsetWidth-4, e.clientX-g.x))+"px"; w.style.top = Math.max(4, Math.min(innerHeight-60, e.clientY-g.y))+"px"; w.style.right = w.style.bottom = "auto"; });
  bar.addEventListener("pointerup", () => { g = null; });
}
