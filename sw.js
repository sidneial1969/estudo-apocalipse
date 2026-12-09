// Service worker: deixa o estudo instalável e disponível sem internet.
// Estratégia: rede primeiro (sempre a versão mais nova); sem conexão, usa a cópia guardada.
const CACHE = "apoc-202612090836";
const BASE = ["./", "index.html", "manifest.webmanifest",
  "assets/icones/icone-192.png", "assets/icones/icone-512.png", "assets/icones/apple-touch-icon.png",
  "assets/img/volta-jesus-1600.jpg", "assets/img/volta-jesus-mobile.jpg", "assets/img/ceu-cabecalho.jpg"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(BASE).catch(()=>{});
    // guarda também os scripts e o estilo exatamente como o index.html pede (com ?v=)
    try {
      const html = await (await fetch("index.html", {cache:"no-store"})).text();
      const urls = [...html.matchAll(/(?:src|href)="([^"#:]+\?v=[^"]+)"/g)].map(m => m[1]);
      await c.addAll(urls);
    } catch(e) {}
    self.skipWaiting();
  })());
});

self.addEventListener("message", e => { if (e.data === "atualizar") self.skipWaiting(); });

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                       // envios para a planilha passam direto
  const url = new URL(req.url);
  if (url.hostname.endsWith("script.google.com") || url.hostname.endsWith("googleusercontent.com")) return;
  const guardar = url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!guardar) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      // página e arquivo de versão: sempre confere no servidor (sem usar cópia velha do navegador)
      const semCache = req.mode === "navigate" || url.pathname.endsWith("/versao.json") || url.pathname.endsWith("/lista.json");
      const resp = await fetch(semCache ? new Request(req, {cache:"no-cache"}) : req);
      if (resp && resp.ok && (resp.type === "basic" || resp.type === "cors")) c.put(req, resp.clone());
      return resp;
    } catch (err) {
      const salvo = await c.match(req) || await c.match(req, {ignoreSearch:true});
      if (salvo) return salvo;
      if (req.mode === "navigate") return (await c.match("index.html")) || (await c.match("./"));
      throw err;
    }
  })());
});
