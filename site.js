// 三頁共用的小程式。目前只做一件事：註冊 sw.js，讓看過的頁面沒網路也能開。
// 本機預覽預設不註冊（不然改了檔案卻看到快取的舊檔），網址加上 ?sw=1 才註冊，用來測試。
if ("serviceWorker" in navigator) {
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  // specs.js、bolts.js 會先改寫網址（?sw=1 就不見了），所以看開頁面時的網址
  const opened = new URL(performance.getEntriesByType("navigation")[0]?.name || location.href);
  if (!local || opened.searchParams.has("sw")) {
    navigator.serviceWorker.register("sw.js");
  } else {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
    if (window.caches) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k)));
  }
}
