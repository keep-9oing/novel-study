// 학습 서재 오프라인 캐시: 앱 화면은 인터넷이 없어도 열리게 한다.
// 번역 데이터는 페이지가 IndexedDB에 따로 보관하므로 여기서는 앱 파일만 다룬다.
const CACHE = 'study-shell-v110';
const SHELL = ['./', './index.html'];
// 아이콘·EPUB 도구는 없어도 앱이 돌아가므로 실패해도 넘어간다 (폰에서 아이콘 파일을 못 올린 경우 등)
const EXTRA = ['./manifest.webmanifest', './icon-192.png', './icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL).then(() => Promise.all(EXTRA.map(u => c.add(u).catch(() => {})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // GitHub / Gemini 요청은 항상 네트워크로 (캐시 금지)
  if (url.hostname === 'api.github.com' || url.hostname.endsWith('googleapis.com')) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/index.html');
  if (isPage) {
    // 화면: 인터넷 되면 최신본, 안 되면 저장본
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copy));
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
