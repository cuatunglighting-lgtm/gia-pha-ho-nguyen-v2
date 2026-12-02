/* GIA PHẢ HỌ NGUYỄN — Service Worker V58.4
   - index.html, config.js, manifest.json: lấy mạng trước, nhưng chỉ chờ tối đa 1,5 giây;
     mạng chậm thì mở bằng bản đã lưu ngay, bản mới vẫn được tải ngầm cho lần mở sau.
   - Icon: lưu sẵn (cache-first).
   - Không lưu trước các tệp lớn không cần cho lớp PWA (icon-1024, SVG trống đồng 408 KB):
     giao diện Apps Script chạy trong iframe khác nguồn nên Service Worker này không phục vụ các tệp đó. */
const CACHE = 'gia-pha-ho-nguyen-v58-4';
const PRECACHE = [
  './',
  './index.html',
  './config.js',
  './manifest.json',
  './icon-120.png',
  './icon-152.png',
  './icon-167.png',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];
const NETWORK_FIRST = /\/(index\.html|config\.js|manifest\.json)$/;
const NETWORK_WAIT_MS = 1500;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function putInCache(request, response) {
  if (response && response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(request, copy));
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== 'GET') return;
  // Không can thiệp tệp worker của OneSignal (OneSignal tự quản lý phạm vi /onesignal/).
  if (/OneSignalSDK(Updater)?Worker\.js$/.test(url.pathname)) return;

  if (request.mode === 'navigate' || NETWORK_FIRST.test(url.pathname)) {
    const network = fetch(request, { cache: 'no-cache' }).then(response => putInCache(request, response));
    event.waitUntil(network.catch(() => null));
    event.respondWith(new Promise(resolve => {
      let done = false;
      const fallback = () => caches.match(request).then(cached => cached || caches.match('./index.html'));
      const timer = setTimeout(() => {
        fallback().then(cached => { if (!done && cached) { done = true; resolve(cached); } });
      }, NETWORK_WAIT_MS);
      network.then(response => { if (!done) { done = true; clearTimeout(timer); resolve(response); } })
        .catch(() => fallback().then(cached => { if (!done) { done = true; clearTimeout(timer); resolve(cached || Response.error()); } }));
    }));
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => putInCache(request, response)))
  );
});
