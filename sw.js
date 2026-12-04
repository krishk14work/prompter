/* Prompter service worker: makes the app work fully offline and receives "Share to Prompter" from Android. */
const VERSION = 'prompter-1.1.0';
const SHELL = [
  './', 'index.html', 'app.css', 'app.js', 'docx.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  'icons/favicon-32.png', 'icons/logo.png',
];
const INBOX = 'tp-inbox';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION && k !== INBOX) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

async function handleShare(req) {
  try {
    const fd = await req.formData();
    const c = await caches.open(INBOX);
    const base = new URL('__inbox/', self.registration.scope).href;
    const files = [];
    let i = 0;
    for (const f of fd.getAll('file')) {
      if (f && typeof f === 'object' && f.size) {
        const key = base + 'f' + (i++);
        await c.put(key, new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream' } }));
        files.push({ key, name: f.name || 'shared-' + i, type: f.type || '' });
      }
    }
    const meta = { title: fd.get('title') || '', text: fd.get('text') || '', url: fd.get('url') || '', files, at: Date.now() };
    await c.put(base + 'meta', new Response(JSON.stringify(meta), { headers: { 'content-type': 'application/json' } }));
  } catch (err) { /* fall through to the app */ }
  return Response.redirect(new URL('./?share=1', self.registration.scope).href, 303);
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.method === 'POST' && url.pathname.endsWith('/share')) { e.respondWith(handleShare(req)); return; }
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('index.html', { cacheName: VERSION }).then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true, cacheName: VERSION }).then(r => r || fetch(req)));
});
