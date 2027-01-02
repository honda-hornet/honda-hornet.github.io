// 離線快取（service worker）。安裝時照 sitemap.xml 把整個網站先抓下來（預抓）；之後每次有頁面從網路拿到，
// 就在背景再預抓一次（同一次啟動裡 10 分鐘內不重複；被瀏覽器停掉再啟動後會再跑）。一輪裡所有頁面和它們用到的檔案都拿到，才清掉沒人用的舊 ?v= 檔。
// 頁面用到的請求分三種處理：
// 1. 頁面：先走網路。快取裡有這一頁時最多等 4 秒，逾時、斷線或 5xx 就回快取。快取鍵只用路徑，/index.html 和 / 是同一頁。
// 2. 帶 ?v= 的檔案和 jsDelivr 的檔案（內容不會變）：先用快取。?v= 檔沒有快取又斷線時，退回同路徑的其他版本。
// 3. 其他同網域的檔案（照片、圖示）：先回快取，同時在背景更新。
// 這裡不寫版本碼，也不列檔案清單，改網站的檔案不用動這個檔。

const CACHE = "hornet-v1";
const CDN = "https://cdn.jsdelivr.net/";
const REFRESH = 10 * 60 * 1000; // 兩次預抓至少隔多久
const WAIT = 4000; // 快取裡有這一頁時，最多等網路多久

// ---------- 純函式：從內容找網址、算頁面的快取鍵 ----------
const pageKey = (url) => url.pathname.replace(/\/index\.html$/, "/");

// 組不出網址的那一個跳過，不讓整頁抓不成
const resolve = (u, base) => {
  try {
    return new URL(u, base).href;
  } catch {
    return null;
  }
};

const htmlUrls = (html, base) => {
  const found = [];
  for (const [, tag, attrs] of html.matchAll(/<(link|script|img)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
    // 屬性名稱前面一定要是空白，data-src 才不會被當成 src
    const attr = (name) => attrs.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
    if (tag === "link") {
      if (/^(stylesheet|icon|apple-touch-icon|manifest|prefetch)$/.test(attr("rel"))) found.push(attr("href"));
    } else {
      found.push(attr("src"));
      if (tag === "img") found.push(...(attr("srcset")?.split(",").map((s) => s.trim().split(/\s+/)[0]) ?? []));
    }
  }
  return found
    .filter(Boolean)
    .map((u) => resolve(u, base))
    .filter((u) => u && (u.startsWith(new URL(base).origin + "/") || u.startsWith(CDN)));
};

const cssUrls = (css) =>
  [...css.matchAll(/url\("(https:\/\/cdn\.jsdelivr\.net\/[^"]+)"\)/g)].map((m) => m[1]);

// 3D 模型是 app.js 自己載的，HTML 裡找不到
const sceneUrls = (js, base) =>
  [...js.matchAll(/scene\.js\?v=[0-9a-f]+/g)].map((m) => resolve(m[0], base)).filter(Boolean);

// 加到主畫面用的圖示只寫在 manifest 裡
const manifestUrls = (json, base) =>
  (JSON.parse(json).icons ?? []).map((i) => resolve(i.src, base)).filter(Boolean);

// ---------- 預抓 ----------
// 同網域帶 ?v= 的檔案
const versioned = (url) => url.origin === self.location.origin && url.searchParams.has("v");

// 抓一個網址存起來，再接著抓它裡面用到的檔案。回傳它和它用到的檔案是不是全部拿到
const grab = async (cache, url, find, seen) => {
  if (seen.has(url)) return true;
  seen.add(url);
  const page = find === htmlUrls;
  // 內容不會變的檔案快取裡有就不重抓，但還是要讀內容往下找
  let res = url.startsWith(CDN) || versioned(new URL(url)) ? await cache.match(url) : undefined;
  const fresh = !res;
  if (fresh) res = await fetch(url, { mode: "cors", ...(page && { cache: "no-cache" }) });
  if (!res.ok) return false;
  const text = find && (await res.clone().text());
  if (fresh) await cache.put(page ? pageKey(new URL(url)) : url, res);
  const parts = await Promise.allSettled(
    (find ? find(text, url) : []).map((u) => {
      const { pathname } = new URL(u);
      const next = pathname.endsWith(".css")
        ? cssUrls
        : pathname.endsWith("/dist/app.js")
          ? sceneUrls
          : pathname.endsWith(".webmanifest")
            ? manifestUrls
            : null;
      return grab(cache, u, next, seen);
    }),
  );
  return parts.every((r) => r.value);
};

const crawl = async () => {
  const cache = await caches.open(CACHE);
  const map = await fetch("sitemap.xml", { cache: "no-cache" });
  if (!map.ok) return;
  // 只用路徑的部分，本機測試的網域不一樣
  const pages = [...(await map.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(new URL(m[1]).pathname, self.location.href).href,
  );
  const seen = new Set();
  const results = await Promise.allSettled(pages.map((p) => grab(cache, p, htmlUrls, seen)));
  // 有任何一個頁面或檔案沒拿到就什麼都不刪，舊檔可能還要用
  if (!pages.length || !results.every((r) => r.value)) return;
  for (const req of await cache.keys()) {
    if (versioned(new URL(req.url)) && !seen.has(req.url)) await cache.delete(req);
  }
};

// 同一時間只跑一輪
let running = null;
let lastRun = 0;
const precache = () =>
  (running ||= crawl().finally(() => {
    running = null;
    lastRun = Date.now();
  }));
const refresh = () => (Date.now() - lastRun < REFRESH ? undefined : precache());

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
      e.waitUntil(
        caches
          .open(CACHE)
          .then((c) => c.put(key, copy))
          .catch(() => {}) // 存不進去（例如空間不夠）不影響這次的回應
          .then(() => page && refresh())
          .catch(() => {}),
      );
    }
    return res;
  };

  e.respondWith(
    (async () => {
      if (page) {
        const net = network();
        e.waitUntil(net.catch(() => {})); // 比較晚才回來也要更新快取
        const hit = await cached();
        if (!hit) return net;
        return Promise.race([
          net.then((res) => (res.status >= 500 ? hit : res), () => hit),
          new Promise((done) => setTimeout(done, WAIT, hit)),
        ]);
      }
      const hit = await cached();
      if (!hit) {
        return network().catch(async (err) => {
          // 斷線時拿同路徑的其他版本頂著，總比整頁沒有樣式好
          const other = versioned(url) && (await caches.match(url.href, { cacheName: CACHE, ignoreSearch: true }));
          if (other) return other;
          throw err;
        });
      }
      if (same && !url.searchParams.has("v")) e.waitUntil(network().catch(() => {}));
      return hit;
    })(),
  );
});
