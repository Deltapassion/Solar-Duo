/* Solar Duo — ensoleillement : villes intégrées et calcul sur plan incliné.
   Ce fichier est copié dans l'application par tools/build.py ; « node tools/soleil.js » affiche la table calculée. */

/* Rayonnement sur un plan incliné vers l'équateur à partir du rayonnement horizontal mensuel moyen (kWh/m²/jour) :
   méthode de Liu-Jordan et Klein, part diffuse selon Erbs (Duffie et Beckman, Solar Engineering of Thermal Processes, chap. 2). */
const MID_DAY = [17,47,75,105,135,162,198,228,258,288,318,344];
function monthlyH0(lat, m){ // rayonnement hors atmosphère sur l'horizontale
  const n = MID_DAY[m], r = Math.PI/180, d = 23.45*Math.sin(r*360*(284+n)/365)*r, p = lat*r;
  const ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(p)*Math.tan(d))));
  return 24/Math.PI*1.367*(1+0.033*Math.cos(r*360*n/365))*(Math.cos(p)*Math.cos(d)*Math.sin(ws)+ws*Math.sin(p)*Math.sin(d));
}
function tiltedMonth(lat, m, H, tilt){
  const r = Math.PI/180, n = MID_DAY[m], d = 23.45*Math.sin(r*360*(284+n)/365)*r, s = lat<0 ? -1 : 1;
  const p = Math.abs(lat)*r, dd = d*s, b = tilt*r, H0 = monthlyH0(lat, m);
  if (H0 < 0.05 || H <= 0) return Math.max(0, H);
  const kt = Math.max(0.1, Math.min(0.8, H/H0)), k = Math.max(0.3, kt);
  const ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(p)*Math.tan(dd))));
  let fd = ws <= 81.4*r ? 1.391-3.560*k+4.189*k*k-2.137*k*k*k : 1.311-3.022*k+3.427*k*k-1.821*k*k*k;
  fd = Math.max(0.1, Math.min(1, fd));
  const wt = Math.min(ws, Math.acos(Math.max(-1, Math.min(1, -Math.tan(p-b)*Math.tan(dd)))));
  const den = Math.cos(p)*Math.cos(dd)*Math.sin(ws)+ws*Math.sin(p)*Math.sin(dd);
  const rb = Math.min(10, Math.max(0, (Math.cos(p-b)*Math.cos(dd)*Math.sin(wt)+wt*Math.sin(p-b)*Math.sin(dd))/den));
  return H*((1-fd)*rb + fd*(1+Math.cos(b))/2 + 0.2*(1-Math.cos(b))/2);
}
/* 12 moyennes horizontales → valeurs utiles à l'application, chacune à sa meilleure inclinaison :
   dec : mois le plus défavorable ; sum : pire mois d'avril à septembre ; year : moyenne annuelle */
function solarFromGHI(lat, ghi){
  const best = f => { let v = -1, a = 0; for (let t = 0; t <= 75; t += 5){ const x = f(t); if (x > v+0.004){ v = x; a = t; } } return [v, a]; };
  const all = [0,1,2,3,4,5,6,7,8,9,10,11], DAYS = [31,28.25,31,30,31,30,31,31,30,31,30,31];
  const dec = best(t => Math.min(...all.map(m => tiltedMonth(lat, m, ghi[m], t))));
  const sum = best(t => Math.min(...all.slice(3,9).map(m => tiltedMonth(lat, m, ghi[m], t))));
  const year = best(t => all.reduce((s,m) => s+tiltedMonth(lat, m, ghi[m], t)*DAYS[m], 0)/365.25);
  const r2 = x => Math.round(x*100)/100;
  return { dec:r2(dec[0]), sum:r2(sum[0]), year:r2(year[0]), tilts:[dec[1],sum[1],year[1]] };
}
/* Capitales des pays où l'on parle les 12 langues de l'application : [code, nom, pays, langues, latitude, longitude, rayonnement
   horizontal annuel moyen (kWh/m²/jour), allure saisonnière : indice de clarté relatif hiver, printemps, été, automne (déc-fév, mars-mai, juin-août, sept-nov)].
   Valeurs indicatives (ordre de grandeur) : l'application les remplace par les données satellite dès qu'Internet est disponible. */
const CAPITALS = [
["paris","Paris","FR","fr",48.86,2.35,3.20,[.27,.42,.46,.38]],["bruxelles","Bruxelles / Brussel","BE","fr de",50.85,4.35,2.95,[.24,.41,.43,.35]],
["berne","Bern / Berne","CH","fr de it",46.95,7.45,3.35,[.30,.43,.48,.39]],["luxembourg","Luxembourg","LU","fr de",49.61,6.13,3.05,[.25,.42,.45,.36]],
["monaco","Monaco","MC","fr it",43.74,7.42,4.20,[.50,.52,.59,.51]],["ottawa","Ottawa","CA","fr en",45.42,-75.70,3.75,[.47,.50,.51,.43]],
["portauprince","Port-au-Prince","HT","fr",18.59,-72.31,5.60,[.58,.58,.58,.55]],["dakar","Dakar","SN","fr",14.69,-17.45,5.85,[.60,.66,.55,.57]],
["bamako","Bamako","ML","fr",12.64,-8.00,5.75,[.61,.60,.53,.58]],["ouagadougou","Ouagadougou","BF","fr",12.37,-1.52,5.85,[.62,.61,.54,.59]],
["niamey","Niamey","NE","fr",13.51,2.11,6.00,[.62,.62,.56,.61]],["ndjamena","N'Djaména","TD","fr ar",12.13,15.06,6.05,[.64,.62,.55,.61]],
["conakry","Conakry","GN","fr",9.64,-13.58,5.15,[.58,.56,.41,.49]],["yamoussoukro","Yamoussoukro","CI","fr",6.83,-5.29,4.85,[.53,.51,.42,.48]],
["abidjan","Abidjan","CI","fr",5.36,-4.01,4.80,[.52,.51,.40,.48]],["lome","Lomé","TG","fr",6.13,1.22,4.95,[.53,.52,.43,.50]],["portonovo","Porto-Novo","BJ","fr",6.50,2.60,4.80,[.52,.51,.41,.48]],
["yaounde","Yaoundé","CM","fr",3.85,11.50,4.70,[.52,.47,.40,.44]],["bangui","Bangui","CF","fr",4.39,18.56,5.15,[.57,.52,.46,.49]],["libreville","Libreville","GA","fr",0.42,9.47,4.50,[.45,.46,.41,.41]],
["brazzaville","Brazzaville","CG","fr",-4.26,15.24,4.60,[.45,.46,.44,.44]],["kinshasa","Kinshasa","CD","fr",-4.44,15.27,4.60,[.45,.46,.44,.44]],
["bujumbura","Bujumbura","BI","fr",-3.38,29.36,5.00,[.47,.48,.54,.49]],["kigali","Kigali","RW","fr en",-1.95,30.06,4.95,[.48,.47,.52,.48]],["djibouti","Djibouti","DJ","fr ar",11.59,43.15,6.00,[.60,.63,.56,.62]],
["antananarivo","Antananarivo","MG","fr",-18.88,47.51,5.15,[.48,.53,.57,.56]],["moroni","Moroni","KM","fr ar",-11.70,43.26,5.30,[.48,.53,.57,.57]],["portvila","Port Vila","VU","fr en",-17.73,168.32,4.95,[.51,.51,.50,.54]],
["londres","London","GB","en",51.51,-0.13,2.85,[.25,.40,.42,.35]],["dublin","Dublin","IE","en",53.35,-6.26,2.65,[.25,.40,.39,.35]],["washington","Washington","US","en es",38.90,-77.04,4.20,[.48,.50,.51,.50]],
["canberra","Canberra","AU","en",-35.28,149.13,4.90,[.58,.56,.54,.56]],["wellington","Wellington","NZ","en",-41.29,174.78,3.95,[.51,.47,.43,.47]],["pretoria","Pretoria","ZA","en",-25.75,28.19,5.55,[.54,.58,.68,.59]],
["abuja","Abuja","NG","en",9.06,7.49,5.35,[.62,.56,.45,.53]],["accra","Accra","GH","en",5.60,-0.19,5.00,[.52,.53,.43,.51]],["nairobi","Nairobi","KE","en",-1.29,36.82,5.35,[.57,.52,.45,.53]],
["kampala","Kampala","UG","en",0.35,32.58,5.00,[.51,.48,.48,.48]],["lusaka","Lusaka","ZM","en",-15.39,28.32,5.65,[.46,.57,.66,.61]],["harare","Harare","ZW","en",-17.83,31.05,5.65,[.49,.57,.64,.60]],
["newdelhi","New Delhi","IN","en",28.61,77.21,4.95,[.52,.57,.46,.54]],["kingston","Kingston","JM","en",17.98,-76.79,5.60,[.58,.60,.57,.55]],["singapour","Singapore / 新加坡","SG","en zh",1.35,103.82,4.50,[.43,.45,.46,.43]],
["madrid","Madrid","ES","es",40.42,-3.70,4.65,[.50,.55,.68,.55]],["mexico","Ciudad de México","MX","es",19.43,-99.13,5.35,[.62,.61,.50,.52]],["guatemala","Ciudad de Guatemala","GT","es",14.63,-90.51,5.35,[.62,.59,.50,.52]],
["tegucigalpa","Tegucigalpa","HN","es",14.07,-87.19,5.15,[.56,.57,.51,.51]],["sansalvador","San Salvador","SV","es",13.69,-89.22,5.60,[.64,.60,.54,.54]],["managua","Managua","NI","es",12.11,-86.24,5.50,[.61,.59,.52,.52]],
["sanjose","San José","CR","es",9.93,-84.08,4.85,[.56,.54,.45,.45]],["panama","Ciudad de Panamá","PA","es",8.98,-79.52,4.75,[.56,.51,.42,.43]],["lahabana","La Habana","CU","es",23.11,-82.37,5.10,[.54,.58,.53,.52]],
["santodomingo","Santo Domingo","DO","es",18.49,-69.93,5.25,[.56,.55,.53,.54]],["bogota","Bogotá","CO","es",4.71,-74.07,4.35,[.45,.42,.42,.42]],["caracas","Caracas","VE","es",10.48,-66.90,5.15,[.55,.53,.52,.52]],
["quito","Quito","EC","es",-0.18,-78.47,4.75,[.45,.44,.49,.47]],["lima","Lima","PE","es",-12.05,-77.04,4.60,[.53,.54,.35,.42]],["lapaz","La Paz / Sucre","BO","es",-16.50,-68.15,5.60,[.49,.57,.67,.60]],
["asuncion","Asunción","PY","es",-25.26,-57.58,4.80,[.54,.53,.50,.52]],["santiago","Santiago de Chile","CL","es",-33.45,-70.67,5.10,[.68,.58,.49,.59]],["montevideo","Montevideo","UY","es",-34.90,-56.16,4.60,[.58,.53,.46,.53]],
["buenosaires","Buenos Aires","AR","es",-34.60,-58.38,4.65,[.58,.54,.47,.54]],["malabo","Malabo","GQ","es fr pt",3.75,8.78,4.25,[.48,.43,.34,.38]],
["lisboa","Lisboa","PT","pt",38.72,-9.14,4.70,[.50,.57,.67,.55]],["brasilia","Brasília","BR","pt",-15.79,-47.88,5.35,[.47,.55,.65,.52]],["luanda","Luanda","AO","pt",-8.84,13.29,5.20,[.52,.52,.47,.49]],
["maputo","Maputo","MZ","pt",-25.97,32.57,5.00,[.50,.54,.59,.51]],["praia","Praia","CV","pt",14.93,-23.51,5.90,[.60,.65,.57,.58]],["bissau","Bissau","GW","pt",11.86,-15.60,5.45,[.59,.62,.47,.52]],
["saotome","São Tomé","ST","pt",0.34,6.73,4.50,[.45,.45,.43,.41]],["dili","Dili","TL","pt",-8.56,125.57,5.60,[.48,.56,.60,.60]],
["berlin","Berlin","DE","de",52.52,13.40,2.90,[.23,.42,.45,.35]],["vienne","Wien","AT","de",48.21,16.37,3.25,[.27,.44,.48,.37]],["vaduz","Vaduz","LI","de",47.14,9.52,3.25,[.33,.42,.43,.39]],
["rome","Roma","IT","it",41.90,12.50,4.30,[.45,.52,.62,.50]],["saintmarin","San Marino","SM","it",43.94,12.45,3.95,[.34,.49,.58,.45]],["vatican","Città del Vaticano","VA","it",41.90,12.45,4.30,[.45,.52,.62,.50]],
["athenes","Αθήνα / Athína","GR","el",37.98,23.73,4.75,[.44,.55,.68,.54]],["nicosie","Λευκωσία / Nicosia","CY","el",35.19,33.38,5.30,[.52,.60,.70,.60]],
["pekin","北京 / Beijing","CN","zh",39.90,116.41,4.20,[.52,.53,.45,.51]],["taipei","臺北 / Taipei","TW","zh",25.03,121.57,3.55,[.29,.34,.44,.36]],
["moscou","Москва / Moskva","RU","ru",55.75,37.62,2.80,[.26,.43,.45,.32]],["minsk","Мінск / Минск","BY","ru",53.90,27.57,2.80,[.24,.43,.44,.33]],["astana","Астана / Astana","KZ","ru",51.17,71.43,3.55,[.50,.52,.50,.44]],["bichkek","Бишкек / Bishkek","KG","ru",42.87,74.59,4.20,[.46,.50,.59,.52]],
["kiev","Київ / Kyiv","UA","uk",50.45,30.52,3.15,[.28,.44,.48,.39]],
["alger","الجزائر / Alger","DZ","ar fr",36.75,3.06,4.65,[.46,.54,.62,.52]],["tunis","تونس / Tunis","TN","ar fr",36.81,10.18,4.75,[.46,.55,.65,.53]],["rabat","الرباط / Rabat","MA","ar fr",34.02,-6.84,5.10,[.54,.59,.63,.56]],
["tripoli","طرابلس / Tripoli","LY","ar",32.89,13.19,5.30,[.53,.60,.68,.57]],["lecaire","القاهرة / Cairo","EG","ar",30.04,31.24,5.55,[.55,.62,.69,.62]],["khartoum","الخرطوم / Khartoum","SD","ar",15.50,32.56,6.30,[.65,.67,.60,.63]],
["nouakchott","نواكشوط / Nouakchott","MR","ar fr",18.08,-15.98,6.05,[.60,.67,.60,.60]],["riyad","الرياض / Riyadh","SA","ar",24.71,46.68,6.05,[.57,.60,.69,.66]],["aboudabi","أبوظبي / Abu Dhabi","AE","ar",24.45,54.38,5.95,[.58,.63,.63,.65]],
["doha","الدوحة / Doha","QA","ar",25.29,51.53,5.80,[.57,.60,.64,.64]],["manama","المنامة / Manama","BH","ar",26.23,50.59,5.75,[.55,.60,.66,.64]],["koweit","الكويت / Kuwait","KW","ar",29.38,47.99,5.60,[.54,.58,.68,.61]],
["mascate","مسقط / Muscat","OM","ar",23.59,58.38,5.90,[.60,.64,.60,.65]],["sanaa","صنعاء / Sana'a","YE","ar",15.37,44.19,6.30,[.65,.66,.60,.68]],["bagdad","بغداد / Baghdad","IQ","ar",33.32,44.37,5.25,[.51,.56,.67,.58]],
["damas","دمشق / Damascus","SY","ar",33.51,36.28,5.35,[.51,.59,.70,.61]],["beyrouth","بيروت / Beirut","LB","ar fr",33.89,35.50,5.10,[.47,.57,.68,.58]],["amman","عمّان / Amman","JO","ar",31.95,35.93,5.60,[.54,.61,.71,.63]],
["ramallah","رام الله / Ramallah","PS","ar",31.90,35.20,5.55,[.53,.61,.71,.62]],["mogadiscio","مقديشو / Mogadishu","SO","ar",2.05,45.32,6.00,[.62,.60,.55,.58]],
["tirana","Tiranë","AL","sq",41.33,19.82,4.30,[.43,.50,.63,.49]],["pristina","Prishtinë","XK","sq",42.66,21.17,3.95,[.38,.46,.57,.46]],["skopje","Shkup / Скопје","MK","sq",41.99,21.43,4.05,[.38,.48,.60,.46]]
];
function capitalGHI(c){ // 12 moyennes mensuelles à partir de l'allure saisonnière, calées sur la moyenne annuelle
  const kt = c[7], S = [0,0,1,1,1,2,2,2,3,3,3,0], DAYS = [31,28.25,31,30,31,30,31,31,30,31,30,31];
  // passage progressif d'une saison à l'autre : moyenne avec le mois voisin
  const k = S.map((s,m) => (2*kt[s] + kt[S[(m+11)%12]] + kt[S[(m+1)%12]])/4);
  const g = k.map((x,m) => x*monthlyH0(c[4], m)), avg = g.reduce((s,x,m) => s+x*DAYS[m], 0)/365.25;
  return g.map(x => x*c[6]/avg);
}
if (typeof module !== "undefined" && typeof window === "undefined"){
  module.exports = { solarFromGHI, tiltedMonth, monthlyH0, capitalGHI, CAPITALS };
  if (require.main === module) for (const c of CAPITALS){ const g = capitalGHI(c), s = solarFromGHI(c[4], g); console.log(c[1].padEnd(28), g.map(x => x.toFixed(1)).join(" "), "|", s.dec, s.sum, s.year, s.tilts.join("/")); }
}
