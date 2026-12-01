/* GIA PHẢ HỌ NGUYỄN — Service Worker V57.7
   - index.html, config.js, manifest.json: lấy mạng trước (network-first) để đổi APP_URL/giao diện có hiệu lực ngay;
     chỉ dùng bản lưu khi mất mạng.
   - Icon: lưu sẵn (cache-first).
   - Không lưu trước các tệp lớn không cần cho lớp PWA (icon-1024, SVG trống đồng 408 KB):
     giao diện Apps Script chạy trong iframe khác nguồn nên Service Worker này không phục vụ các tệp đó. */
const CACHE = 'gia-pha-ho-nguyen-v57-7';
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
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then(response => putInCache(request, response))
        .catch(() => caches.match(request).then(cached => cached || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => putInCache(request, response)))
  );
});
