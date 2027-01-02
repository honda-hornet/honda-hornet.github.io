// 離線快取（service worker）。安裝時照 sitemap.xml 把整個網站先抓下來，之後分三種處理：
// 1. 頁面：先走網路，斷線才用快取。快取鍵只用路徑，/index.html 和 / 是同一頁。
// 2. 帶 ?v= 的檔案和 jsDelivr 的檔案（內容不會變）：先用快取；存新版時刪掉同路徑的舊版。
// 3. 其他同網域的檔案（照片、圖示）：先回快取，同時在背景更新。
// 這裡不寫版本碼，也不列檔案清單，改網站的檔案不用動這個檔。

const CACHE = "hornet-v1";
const CDN = "https://cdn.jsdelivr.net/";

// ---------- 純函式：從內容找網址、算頁面的快取鍵 ----------
const pageKey = (url) => url.pathname.replace(/\/index\.html$/, "/");

const htmlUrls = (html, base) => {
  const found = [];
  for (const [, tag, attrs] of html.matchAll(/<(link|script|img)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
    // 屬性名稱前面一定要是空白，data-src 才不會被當成 src
    const attr = (name) => attrs.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
    if (tag === "link") {
      if (/^(stylesheet|icon|apple-touch-icon|manifest)$/.test(attr("rel"))) found.push(attr("href"));
    } else {
      found.push(attr("src"));
      if (tag === "img") found.push(...(attr("srcset")?.split(",").map((s) => s.trim().split(/\s+/)[0]) ?? []));
    }
  }
  return found
    .filter(Boolean)
    .map((u) => new URL(u, base))
    .filter((u) => u.origin === new URL(base).origin || u.href.startsWith(CDN))
    .map((u) => u.href);
};

const cssUrls = (css) =>
  [...css.matchAll(/url\("(https:\/\/cdn\.jsdelivr\.net\/[^"]+)"\)/g)].map((m) => m[1]);

// 3D 模型是 app.js 自己載的，HTML 裡找不到
const sceneUrls = (js, base) =>
  [...js.matchAll(/scene\.js\?v=[0-9a-f]+/g)].map((m) => new URL(m[0], base).href);

// ---------- 快取 ----------
const save = async (cache, key, res) => {
  await cache.put(key, res);
  const url = new URL(key, self.location.href);
  if (url.origin !== self.location.origin || !url.searchParams.has("v")) return;
  for (const req of await cache.keys()) {
    const old = new URL(req.url);
    if (old.origin === url.origin && old.pathname === url.pathname && old.search !== url.search) await cache.delete(req);
  }
};

// 抓一個網址存起來，再接著抓它裡面用到的檔案
const grab = async (cache, url, find, seen) => {
  if (seen.has(url)) return;
  seen.add(url);
  const res = await fetch(url, { mode: "cors" });
  if (!res.ok) return;
  const urls = find ? find(await res.clone().text(), url) : [];
  await save(cache, find === htmlUrls ? pageKey(new URL(url)) : url, res);
  await Promise.allSettled(
    urls.map((u) => {
      const { pathname } = new URL(u);
      const next = pathname.endsWith(".css") ? cssUrls : pathname.endsWith("/dist/app.js") ? sceneUrls : null;
      return grab(cache, u, next, seen);
    }),
  );
};

const precache = async () => {
  const cache = await caches.open(CACHE);
  const xml = await (await fetch("sitemap.xml")).text();
  const seen = new Set();
  await Promise.allSettled(
    // 只用路徑的部分，本機測試的網域不一樣
    [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
      grab(cache, new URL(new URL(m[1]).pathname, self.location.href).href, htmlUrls, seen),
    ),
  );
};

// ---------- 事件 ----------
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(precache());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  const same = url.origin === self.location.origin;
  if (request.method !== "GET" || (!same && !url.href.startsWith(CDN))) return;

  const page = request.mode === "navigate";
  const key = page ? pageKey(url) : url.href;
  const cached = () => caches.match(key, { cacheName: CACHE }).catch(() => undefined);
  const network = async () => {
    const res = await fetch(request);
    if (res.ok) {
      const copy = res.clone();
      // 存不進去（例如空間不夠）不影響這次的回應
      e.waitUntil(caches.open(CACHE).then((c) => save(c, key, copy)).catch(() => {}));
    }
    return res;
  };

  e.respondWith(
    (async () => {
      if (page) {
        try {
          return await network();
        } catch (err) {
          const hit = await cached();
          if (hit) return hit;
          throw err;
        }
      }
      const hit = await cached();
      if (!hit) return network();
      if (same && !url.searchParams.has("v")) e.waitUntil(network().catch(() => {}));
      return hit;
    })(),
  );
});
