// Service worker: cache básico para o app abrir offline
// Mude a versão sempre que publicar alterações
const VERSAO = 'horizonte-azul-f1-v1';
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.180.0/';

const ESSENCIAIS = [
  './',
  './index.html',
  CDN + 'build/three.module.min.js',
  CDN + 'build/three.core.min.js',   // importado internamente pelo three.module
  CDN + 'examples/jsm/controls/OrbitControls.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSAO)
      .then((cache) => cache.addAll(ESSENCIAIS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes
        .filter((n) => n.startsWith('horizonte-azul-') && n !== VERSAO)
        .map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

async function responder(req) {
  const cache = await caches.open(VERSAO);
  const url = new URL(req.url);
  const local = url.origin === self.location.origin;

  // CDN com versão fixa: cache primeiro
  if (!local) {
    const salvo = await cache.match(req);
    if (salvo) return salvo;
  }
  // Arquivos locais: rede primeiro (facilita atualizar), cache como reserva
  try {
    const resposta = await fetch(req);
    if (resposta.ok) await cache.put(req, resposta.clone()).catch(() => {});
    return resposta;
  } catch (erro) {
    const salvo = await cache.match(req, { ignoreSearch: local });
    if (salvo) return salvo;
    if (req.mode === 'navigate') {
      const pagina = await cache.match('./index.html');
      if (pagina) return pagina;
    }
    throw erro;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin !== self.location.origin && !req.url.startsWith(CDN)) return;
  e.respondWith(responder(req));
});
