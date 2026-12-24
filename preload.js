// Passerelle entre Electron et la page : fichier ouvert par double-clic, menu, mise à jour
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("solarDuoDesktop", {
  onOpen: cb => ipcRenderer.on("open-project", (_e, text) => cb(String(text))),
  onMenu: cb => ipcRenderer.on("sd:menu", (_e, what) => cb(String(what))),
  lang: l => ipcRenderer.send("sd:lang", String(l)),
  // ensoleillement, recherche de ville, traduction
  json: url => ipcRenderer.invoke("sd:json", String(url)),
  // recherche de la dernière version publiée sur GitHub
  check: () => ipcRenderer.invoke("sd:check"),
  // téléchargement et installation de la nouvelle version
  install: () => ipcRenderer.invoke("sd:install"),
  onProgress: cb => { const f = (_e, p) => cb({ received: +p.received || 0, total: +p.total || 0 }); ipcRenderer.on("sd:progress", f); return () => ipcRenderer.removeListener("sd:progress", f); },
});
