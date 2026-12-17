/* Rota Certa — atualização automática e modo offline.
   © 2026 Rota Certa. Todos os direitos reservados.

   AO PUBLICAR UMA MUDANÇA: aumente a VERSAO abaixo (ex.: '1.0.1').
   Todos os aparelhos recebem a nova versão sozinhos, sem reinstalar. */
const VERSAO = '1.3.0';
const CACHE = 'rotacerta-' + VERSAO;
const ARQUIVOS = ['./', 'index.html', 'styles.css', 'regras.js', 'servidor.js', 'gerente.js', 'app.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.ico', 'brasao.png'];
const ESPERA_REDE_MS = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'atualizar') self.skipWaiting();
  if (e.data === 'versao' && e.source) e.source.postMessage({ versao: VERSAO });
});

function guardar(req, res) {
  if (res && (res.ok || res.type === 'opaque')) {
    const copia = res.clone();
    caches.open(CACHE).then(c => c.put(req, copia)).catch(() => {});
  }
  return res;
}

/* Arquivos do app: rede primeiro (sempre a versão mais nova). Se a rede
   falhar ou demorar mais de 4 s, usa a cópia guardada (funciona offline). */
function redePrimeiro(req) {
  const doCache = () => caches.match(req, { ignoreSearch: true })
    .then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  return new Promise(resolve => {
    let resolvido = false;
    const fim = r => { if (!resolvido && r) { resolvido = true; resolve(r); } };
    const t = setTimeout(() => doCache().then(fim), ESPERA_REDE_MS);
    fetch(req).then(res => {
      clearTimeout(t);
      if (res.ok || res.type === 'opaque') return fim(guardar(req, res));
      doCache().then(r => fim(r || res));
    })
      .catch(() => { clearTimeout(t); doCache().then(r => { if (r) fim(r); else if (!resolvido) { resolvido = true; resolve(Response.error()); } }); });
  });
}

/* Arquivos de fora (brasão): cópia guardada primeiro e atualiza em segundo plano. */
function cachePrimeiro(req) {
  return caches.match(req).then(c => {
    const rede = fetch(req).then(res => guardar(req, res)).catch(() => c);
    return c || rede;
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin === location.origin) return e.respondWith(redePrimeiro(req));
  /* só o brasão vem de fora e fica guardado; o servidor Google (dados ao vivo) passa direto */
  if (url.hostname === 'upload.wikimedia.org') e.respondWith(cachePrimeiro(req));
});
