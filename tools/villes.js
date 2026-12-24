/* ---------- Choix de la ville : capitales, villes de France, recherche sur Internet ---------- */
const countryName = cc => { try { return new Intl.DisplayNames([lang === "zh" ? "zh-Hans" : lang], { type:"region" }).of(cc) || cc; } catch(_){ return cc; } };
const CAPS = CAPITALS.map(c => { const s = CAP_FIXED[c[0]] || (x => [x.dec, x.sum, x.year])(solarFromGHI(c[4], capitalGHI(c))); return { id:c[0], n:c[1], cc:c[2], langs:c[3].split(" "), lat:c[4], lon:c[5], v:s, cap:true }; });
let MYCITIES = [], NETCACHE = {}; // villes recherchées et données reçues : gardées sur l'ordinateur pour travailler hors ligne
try { MYCITIES = JSON.parse(localStorage.getItem("solarduo.cities") || "[]").filter(c => c && c.id && isFinite(c.lat) && Array.isArray(c.v)); NETCACHE = JSON.parse(localStorage.getItem("solarduo.sun") || "{}"); } catch(_){}
const saveCities = () => { try { localStorage.setItem("solarduo.cities", JSON.stringify(MYCITIES.slice(-30))); localStorage.setItem("solarduo.sun", JSON.stringify(NETCACHE)); } catch(_){} };
function cityOf(id){
  const f = CITIES.find(c => c[0] === id); if (f && id !== "custom") return { id, n:f[1], lat:f[5], lon:f[6], v:f.slice(2,5) };
  return CAPS.find(c => c.id === id) || MYCITIES.find(c => c.id === id) || null;
}
const cityLabel = c => c.cc ? `${c.n} — ${countryName(c.cc)}` : c.n;
function renderCities(){
  const opt = c => `<option value="${esc(c.id)}">${esc(cityLabel(c))}</option>`, coll = (a,b) => countryName(a.cc).localeCompare(countryName(b.cc), lang) || a.n.localeCompare(b.n);
  const own = CAPS.filter(c => c.langs[0] === lang).concat(CAPS.filter(c => c.langs.indexOf(lang) > 0)), rest = CAPS.filter(c => !own.includes(c)).sort(coll);
  const grp = (l, h) => h ? `<optgroup label="${esc(l)}">${h}</optgroup>` : "";
  const me = LANGS.find(x => x[0] === lang)[1], fr = CITIES.filter(c => c[0] !== "custom" && c[7] !== "x"), oth = CITIES.filter(c => c[7] === "x"), toC = c => cityOf(c[0]);
  let h = `<option value="custom">${esc(t("custom"))}</option>` + grp(t("sun_mine"), MYCITIES.map(opt).join(""));
  const A = grp(countryName("FR"), fr.map(c => opt(toC(c))).join("")), B = grp(`${t("sun_caps")} — ${me}`, own.map(opt).join(""));
  h += lang === "fr" ? A + B : B + A;
  h += grp(t("sun_caps"), rest.map(opt).join("")) + grp(t("sun_others"), oth.map(c => opt(toC(c))).join(""));
  $("city").innerHTML = h;
}
async function getJSON(url){ // bureau : par le programme (pas de blocage du navigateur) ; en ligne : directement
  const d = window.solarDuoDesktop;
  if (d && d.json) return d.json(url);
  const ctl = new AbortController(), h = setTimeout(() => ctl.abort(), 25000);
  try { const r = await fetch(url, { signal:ctl.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(h); }
}
const okGHI = g => g.length === 12 && g.every(x => isFinite(x) && x >= 0 && x < 12) && g.reduce((a,b) => a+b, 0) > 10;
async function fetchGHI(lat, lon){ // rayonnement horizontal moyen de chaque mois (kWh/m²/jour)
  const la = lat.toFixed(3), lo = lon.toFixed(3);
  try {
    const j = await getJSON(`https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN&community=RE&longitude=${lo}&latitude=${la}&format=JSON`);
    const p = j.properties.parameter.ALLSKY_SFC_SW_DWN, u = JSON.stringify(j.parameters || {}), k = /MJ/.test(u) ? 1/3.6 : 1;
    const g = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"].map(m => +p[m]*k);
    if (okGHI(g)) return { g, src:"NASA POWER" };
  } catch(_){}
  // secours : réanalyse ERA5 fournie par Open-Meteo, dix années
  const y = new Date().getFullYear()-1;
  const j = await getJSON(`https://archive-api.open-meteo.com/v1/archive?latitude=${la}&longitude=${lo}&start_date=${y-9}-01-01&end_date=${y}-12-31&daily=shortwave_radiation_sum&timezone=GMT`);
  const s = Array(12).fill(0), n = Array(12).fill(0);
  j.daily.time.forEach((d,i) => { const x = j.daily.shortwave_radiation_sum[i]; if (x != null){ const m = +d.slice(5,7)-1; s[m] += x/3.6; n[m]++; } });
  const g = s.map((x,i) => x/n[i]); if (!okGHI(g)) throw new Error("données");
  return { g, src:"Open-Meteo ERA5" };
}
function setCity(c){ // applique les valeurs d'une ville (données Internet si on les a déjà)
  const n = NETCACHE[c.id], v = n ? n.v : c.v;
  S.city = c.id; S.hDec = v[0]; S.hSum = v[1]; S.hYear = v[2]; S.lat = c.lat; S.src = n ? n.src : "in"; S.tilts = n ? n.tilts : solarTilts(c);
}
const solarTilts = c => { const k = CAPITALS.find(x => x[0] === c.id); return k ? solarFromGHI(k[4], capitalGHI(k)).tilts : null; };
let cityJob = 0;
async function updateCity(id){
  const c = cityOf(id); if (!c || !isFinite(c.lat)) return; const job = ++cityJob; cityMsg("wait");
  try {
    const { g, src } = await fetchGHI(c.lat, c.lon), s = solarFromGHI(c.lat, g);
    NETCACHE[id] = { v:[s.dec, s.sum, s.year], tilts:s.tilts, src }; saveCities();
    if (job === cityJob && S.city === id){ setCity(c); fillInputs(); render(); cityMsg(); }
  } catch(_){ if (job === cityJob) cityMsg("off"); }
}
function cityMsg(st){
  const el = $("cityInfo"), c = S.city === "custom" ? null : cityOf(S.city), out = [];
  if (st === "wait") out.push(`<span class="spin"></span> ${esc(t("sun_wait"))}`); else if (st === "off") out.push(esc(t("sun_off")));
  if (c && st !== "wait"){
    out.push(esc(S.src && S.src !== "in" ? t("sun_src_net", { s:S.src, a:cityLabel(c) }) : t("sun_src_in", { a:cityLabel(c) })));
    const i = S.period === "summer" ? 1 : S.period === "avg" || S.mode === "reseau" ? 2 : 0;
    if (S.tilts) out.push(`<b>${esc(t("sun_tilt"))} : ${S.tilts[i]}°</b>`);
    if (c.lat < 0) out.push(esc(t("sun_south")));
  }
  el.innerHTML = out.map(x => `<span>${x}</span>`).join(" ");
  $("bCityNet").style.display = c && isFinite(c.lat) && st !== "wait" ? "" : "none";
}
async function searchCity(){
  const q = $("cityQ").value.trim(), box = $("cityList"); if (q.length < 2) return;
  box.innerHTML = `<span class="hint"><span class="spin"></span> ${esc(t("sun_wait"))}</span>`; let L = [];
  let fail = 0;
  try { // Open-Meteo (noms GeoNames)
    const g = ["fr","en","es","pt","de","it","ru"].includes(lang) ? lang : "en";
    const j = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=${g}&format=json`);
    L = (j.results || []).map(r => ({ n:r.name, a:r.admin1 || "", cc:r.country_code || "", lat:+r.latitude, lon:+r.longitude }));
  } catch(_){ fail++; }
  if (!L.length) try { // OpenStreetMap : tous les alphabets
    const j = await getJSON(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=jsonv2&limit=6&addressdetails=1&accept-language=${lang}`);
    L = j.map(r => ({ n:r.name || r.display_name.split(",")[0], a:(r.address && (r.address.state || r.address.county)) || "", cc:((r.address && r.address.country_code) || "").toUpperCase(), lat:+r.lat, lon:+r.lon }));
  } catch(_){ fail++; }
  L = L.filter(c => isFinite(c.lat) && isFinite(c.lon) && Math.abs(c.lat) < 67);
  box.innerHTML = L.length ? L.map((c,i) => `<button type="button" class="btn" data-c="${i}">${esc(c.n)}${c.a ? ` <small>${esc(c.a)}</small>` : ""}${c.cc ? ` — ${esc(countryName(c.cc))}` : ""}</button>`).join("") : `<span class="hint">${esc(t(fail === 2 ? "sun_off" : "sun_none"))}</span>`;
  box.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", async () => {
    const c = L[+b.dataset.c], id = `n${c.lat.toFixed(2)}_${c.lon.toFixed(2)}`; box.innerHTML = `<span class="hint"><span class="spin"></span> ${esc(t("sun_wait"))}</span>`;
    try {
      const { g, src } = await fetchGHI(c.lat, c.lon), s = solarFromGHI(c.lat, g), v = [s.dec, s.sum, s.year];
      MYCITIES = MYCITIES.filter(x => x.id !== id).concat({ id, n:c.n, cc:c.cc, lat:c.lat, lon:c.lon, v }); NETCACHE[id] = { v, tilts:s.tilts, src }; saveCities();
      renderCities(); setCity(cityOf(id)); box.innerHTML = ""; $("cityQ").value = ""; fillInputs(); render(); cityMsg();
    } catch(_){ box.innerHTML = `<span class="hint">${esc(t("sun_off"))}</span>`; }
  }));
}
