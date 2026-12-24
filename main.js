// Solar Duo — application de bureau (Electron)
// © Jacques Branas — licence GPL v3
const { app, BrowserWindow, Menu, shell, dialog, net, ipcMain } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const REPO = "Deltapassion/Solar-Duo";
const SITE = "https://deltapassion.github.io/Solar-Duo/";
const NOTICE = SITE + "notice/";

let win = null;
let pendingFile = null;
let pageReady = false;

// ---------- Textes du menu (fr / en / es, selon la langue du système)
const L = (() => {
  const l = (app.getLocale ? app.getLocale() : "fr").slice(0, 2);
  const T = {
    fr: { file: "Fichier", quit: "Quitter", edit: "Édition", view: "Affichage", help: "Aide",
          notice: "Notice", site: "Site de Solar Duo", settings: "Réglages…", helpWin: "Aide de Solar Duo", upd: "Rechercher une mise à jour",
          upToDate: "Solar Duo est à jour (version {v}).", newer: "Une nouvelle version est disponible : {v}.",
          dl: "Télécharger", later: "Plus tard", ok: "OK", offline: "Impossible de joindre GitHub. Vérifiez la connexion Internet.",
          about: "À propos de Solar Duo", aboutTxt: "Solar Duo {v}\nDimensionnement d'installations photovoltaïques.\n© Jacques Branas — licence GPL v3" },
    en: { file: "File", quit: "Quit", edit: "Edit", view: "View", help: "Help",
          notice: "User guide", site: "Solar Duo website", settings: "Settings…", helpWin: "Solar Duo help", upd: "Check for updates",
          upToDate: "Solar Duo is up to date (version {v}).", newer: "A new version is available: {v}.",
          dl: "Download", later: "Later", ok: "OK", offline: "Cannot reach GitHub. Check your Internet connection.",
          about: "About Solar Duo", aboutTxt: "Solar Duo {v}\nPhotovoltaic system sizing.\n© Jacques Branas — GPL v3 licence" },
    es: { file: "Archivo", quit: "Salir", edit: "Edición", view: "Ver", help: "Ayuda",
          notice: "Manual", site: "Sitio de Solar Duo", settings: "Ajustes…", helpWin: "Ayuda de Solar Duo", upd: "Buscar actualizaciones",
          upToDate: "Solar Duo está actualizado (versión {v}).", newer: "Hay una nueva versión disponible: {v}.",
          dl: "Descargar", later: "Más tarde", ok: "Aceptar", offline: "No se puede conectar con GitHub. Compruebe la conexión a Internet.",
          about: "Acerca de Solar Duo", aboutTxt: "Solar Duo {v}\nDimensionamiento de instalaciones fotovoltaicas.\n© Jacques Branas — licencia GPL v3" },
  };
  return T[l] || T.fr;
})();
const langParam = () => { const l = app.getLocale().slice(0, 2); return ["fr", "en", "es", "pt", "de", "it", "el", "zh", "ru", "uk", "ar", "sq"].includes(l) ? "?lang=" + l : ""; };

// ---------- Fichier .solarduo passé en argument (double-clic)
function fileFromArgs(argv) {
  return argv.slice(1).find(a => /\.(solarduo|json)$/i.test(a) && fs.existsSync(a)) || null;
}
function openProject(file) {
  if (!file) return;
  if (!win || !pageReady) { pendingFile = file; return; }
  try { win.webContents.send("open-project", fs.readFileSync(file, "utf8")); } catch (_) {}
}

// ---------- Mise à jour : la page demande la recherche au démarrage (si l'option est cochée),
// affiche la fenêtre « Mise à jour disponible » et propose d'installer la nouvelle version.
const newer = (a, b) => {
  const pa = a.split(".").map(n => parseInt(n, 10) || 0), pb = b.split(".").map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
};
let lastRelease = null;
// fichier de la version qui convient à cet ordinateur et à la façon dont Solar Duo a été installé
function installKind() {
  if (process.platform === "win32") {
    const dir = path.dirname(process.execPath);
    const installed = fs.readdirSync(dir).some(f => /^Uninstall .*\.exe$/i.test(f));
    return installed ? { kind: "win-setup", name: "Solar-Duo-Windows-Setup.exe" } : { kind: "win-zip", name: "Solar-Duo-Windows.zip" };
  }
  if (process.platform === "darwin") return { kind: "mac", name: process.arch === "arm64" ? "Solar-Duo-macOS-AppleSilicon.zip" : "Solar-Duo-macOS-Intel.zip" };
  if (process.platform === "linux" && process.arch === "x64") {
    if (process.env.APPIMAGE) return { kind: "appimage", name: "Solar-Duo-x86_64.AppImage" };
    if (process.execPath.startsWith("/opt/")) return { kind: "deb", name: "solar-duo_amd64.deb" };
    return { kind: "targz", name: "Solar-Duo-Linux-x86_64.tar.gz" };
  }
  return null;
}
async function latestRelease() {
  const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { "User-Agent": "Solar-Duo", Accept: "application/vnd.github+json" } });
  if (!r.ok) throw new Error("GitHub " + r.status);
  return r.json();
}
ipcMain.handle("sd:check", async () => {
  const j = await latestRelease();
  const latest = String(j.tag_name || "").replace(/^v/i, "");
  const k = app.isPackaged ? installKind() : null; // lancé avec « npm start » : pas d'installation automatique
  const asset = k && (j.assets || []).find(a => a.name === k.name && /^https:\/\/github\.com\/Deltapassion\/Solar-Duo\/releases\/download\//i.test(a.browser_download_url));
  lastRelease = asset && newer(latest, app.getVersion()) ? { latest, kind: k.kind, name: asset.name, size: asset.size, url: asset.browser_download_url } : null;
  return { current: app.getVersion(), latest, notes: String(j.body || "").slice(0, 4000), url: SITE + "#telecharger",
           asset: lastRelease ? { name: lastRelease.name, size: lastRelease.size } : null };
});
// téléchargement avec progression, puis lancement de l'installeur selon le système
ipcMain.handle("sd:install", async (e) => {
  const R = lastRelease;
  if (!R) throw new Error("aucune mise à jour");
  const dir = R.kind === "mac" || R.kind === "deb" || R.kind === "targz" || R.kind === "win-zip" ? app.getPath("downloads") : path.join(app.getPath("temp"), "solar-duo-maj");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, R.name), part = file + ".part";
  const res = await net.fetch(R.url, { headers: { "User-Agent": "Solar-Duo" } });
  if (!res.ok || !res.body) throw new Error("téléchargement " + res.status);
  const total = Number(res.headers.get("content-length")) || R.size || 0;
  const out = fs.createWriteStream(part);
  const reader = res.body.getReader();
  let received = 0, last = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.length;
      if (!out.write(Buffer.from(value))) await new Promise(r => out.once("drain", r));
      const now = Date.now();
      if (now - last > 120) { last = now; e.sender.send("sd:progress", { received, total }); }
    }
  } finally { await new Promise(r => out.end(r)); }
  if (total && received < total) { fs.rmSync(part, { force: true }); throw new Error("fichier incomplet"); }
  fs.renameSync(part, file);
  e.sender.send("sd:progress", { received, total: total || received });

  if (R.kind === "win-setup") {           // Windows installé : on lance l'installeur et on ferme
    spawn(file, [], { detached: true, stdio: "ignore" }).unref();
    setTimeout(() => app.quit(), 1500);
    return { done: "launch" };
  }
  if (R.kind === "appimage") {            // AppImage : la nouvelle remplace l'ancienne, puis redémarre
    const cur = process.env.APPIMAGE, tmp = cur + ".new";
    try {
      fs.copyFileSync(file, tmp); fs.chmodSync(tmp, 0o755); fs.renameSync(tmp, cur); fs.rmSync(file, { force: true });
    } catch (_) {                          // dossier protégé en écriture : on laisse le fichier dans Téléchargements
      const dl = path.join(app.getPath("downloads"), R.name);
      fs.copyFileSync(file, dl); fs.chmodSync(dl, 0o755); shell.showItemInFolder(dl);
      return { done: "opened" };
    }
    spawn(cur, [], { detached: true, stdio: "ignore" }).unref();
    setTimeout(() => app.quit(), 1500);
    return { done: "launch" };
  }
  if (R.kind === "mac") {                 // Mac : l'archive s'ouvre dans les Téléchargements
    await shell.openPath(file); shell.showItemInFolder(file);
    return { done: "mac" };
  }
  if (R.kind === "deb") { await shell.openPath(file); return { done: "opened" }; } // Logithèque
  shell.showItemInFolder(file);           // archive .zip (Windows portable) ou .tar.gz
  return { done: "opened" };
});

// ---------- Menu
function menuToPage(what) { if (win && pageReady) win.webContents.send("sd:menu", what); }
function buildMenu() {
  const isMac = process.platform === "darwin";
  const tpl = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    { label: L.file, submenu: [isMac ? { role: "close" } : { role: "quit", label: L.quit }] },
    { label: L.edit, role: "editMenu" },
    { label: L.view, submenu: [{ label: L.settings, accelerator: "CmdOrCtrl+,", click: () => menuToPage("settings") }, { type: "separator" }, { role: "reload" }, { type: "separator" }, { role: "resetZoom" }, { role: "zoomIn" }, { role: "zoomOut" }, { type: "separator" }, { role: "togglefullscreen" }] },
    { label: L.help, role: "help", submenu: [
      { label: L.helpWin, accelerator: "F1", click: () => menuToPage("help") },
      { label: L.notice, click: () => shell.openExternal(NOTICE + langParam()) },
      { label: L.site, click: () => shell.openExternal(SITE + langParam()) },
      { type: "separator" },
      { label: L.upd, click: () => menuToPage("check") },
      ...(isMac ? [] : [{ label: L.about, click: () => dialog.showMessageBox(win, { type: "info", buttons: [L.ok], title: L.about, message: L.aboutTxt.replace("{v}", app.getVersion()) }) }]),
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

// ---------- Fenêtre
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 900, minHeight: 600,
    title: "Solar Duo",
    icon: path.join(__dirname, "build", "icon.png"),
    backgroundColor: "#0e2a47",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, "src", "solar-duo.html"));

  // liens externes (fiches techniques, site) dans le navigateur
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (/^https?:/i.test(url)) { e.preventDefault(); shell.openExternal(url); } });

  win.webContents.on("did-start-loading", () => { pageReady = false; });
  win.webContents.on("did-finish-load", () => {
    pageReady = true;
    if (pendingFile) { const f = pendingFile; pendingFile = null; openProject(f); }
  });
  win.on("closed", () => { win = null; });
}

// ---------- Démarrage
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", (_e, argv) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
    openProject(fileFromArgs(argv));
  });
  app.on("open-file", (e, file) => { e.preventDefault(); openProject(file); }); // macOS
  pendingFile = fileFromArgs(process.argv);
  app.whenReady().then(() => {
    buildMenu();
    createWindow();
    app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
}
