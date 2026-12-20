const VERSION_CACHE = 'sw-version-12-19';
const CACHE_NAME = 'sw-static-v1';

// 安装时立即下载的文件：只放一两个关键文件；留空 [] 则安装时 0 下载
const precacheUrls = [
  '/img/donate.jpg', '/js/jquery.min.js', '/img/post-date.svg', '/css/sidebar-bg1@small.jpg', '/img/github.svg',
  '/img/about.svg', '/img/moon.svg', '/img/home.svg', '/img/avatars.png', '/img/favicon.ico', '/img/icon.png'
];

// 按文件路径匹配：只缓存这个精确路径（首次请求到时才下载）
const cachePaths = [
  '/js/autoload.js', '/live2d/waifu.css', '/live2d/waifu-tips.js', '/css/FZKT.woff2', '/img/notbug.gif',
  '/live2d/live2dcubismcore.min.js', '/live2d/chunk/index2.js', '/js/viewer.min.js', '/css/viewer.min.css'
];

const cacheLive2dPath = 'live2d/resources';

// 是否在缓存白名单内：路径精确匹配 或 文件名匹配
const shouldCache = pathname => {
  return precacheUrls.includes(pathname) || cachePaths.includes(pathname) || pathname.includes(cacheLive2dPath)
};

// 安装事件
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.all(precacheUrls.map(url =>
        cache.match(url).then(hit => {
          if (hit) return;
          return fetch(url)
            .then(res => { if (res.ok) return cache.put(url, res); })
            .catch(() => {});
        })
      ))
    )
  );
});

// 激活事件
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME && cacheName !== VERSION_CACHE && cacheName.startsWith('sw-')) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// Fetch事件
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    event.request.headers.has('range')
  ) {
    return;
  }
  const cacheName = shouldCache(url.pathname) ? CACHE_NAME : VERSION_CACHE;
  event.respondWith(
    caches.match(event.request, { cacheName }).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          const clonedResponse = networkResponse.clone();
          caches.open(cacheName).then((cache) => {
            cache.put(event.request, clonedResponse);
          });
        }
        return networkResponse;
      });
    })
  );
});
