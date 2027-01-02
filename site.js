// 四頁共用的小程式，做兩件事：註冊 sw.js，讓看過的頁面沒網路也能開；搜尋時提示其他頁也找得到幾筆。
// 本機預覽預設不註冊（不然改了檔案卻看到快取的舊檔），網址加上 ?sw=1 才註冊，用來測試。
if ("serviceWorker" in navigator) {
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  // specs.js、bolts.js 會先改寫網址（?sw=1 就不見了），所以看開頁面時的網址（只有本機需要）
  if (!local || new URL(performance.getEntriesByType("navigation")[0]?.name || location.href).searchParams.has("sw")) {
    navigator.serviceWorker.register("sw.js");
  } else {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
    if (window.caches) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k)));
  }
}

// ---------- 其他頁也找得到：打字時算出同一個字在其他三頁各有幾筆 ----------
// 索引 search-index.json 由 tests/build_index.py 產生，網址寫在每一頁 <head> 的 #idx
(() => {
  const $ = (id) => document.getElementById(id);
  const also = $("also");
  if (!also) return;
  const q = $("q"),
    rail = $("rail"), // 首頁沒有
    page = also.dataset.page;

  // 每一頁整理關鍵字的規則不同，要照那一頁自己的，筆數才會和到了那一頁看到的相同。
  // 回傳要同時出現的詞；空陣列就是 0 筆
  const words = (v, norm) => v.split(/\s+/).map(norm).filter(Boolean);
  // bolts.js 的 norm（不轉半形）
  const bolts = (v) => v.toLowerCase().replace(/[×＊*]/g, "x").replace(/\s+/g, "");
  // specs.js、service.js 的 norm
  const specs = (v) =>
    v.normalize("NFKC").toLowerCase().replace(/[×＊*]/g, "x").replace(/(\d),(?=\d)/g, "$1").replace(/\s+/g, "");
  // dist/app.js：拿掉注音符號，再做 q()；整串當成一個詞，只有一個英數字不找
  const index = (v) => {
    const s = v
      .replace(/[\u3105-\u312F\u31A0-\u31BF\u02CA\u02C7\u02CB\u02D9]/g, "")
      .normalize("NFKC")
      .toUpperCase()
      .replace(/[\s\-\u2010-\u2015\u2212.,、・/()]/g, "");
    return /^[\0-\x7f]?$/.test(s) ? [] : [s];
  };
  const PAGES = [
    { id: "index", name: "料號查詢", keys: index, max: 30 }, // 首頁最多列 30 筆
    { id: "specs", name: "車輛規格", keys: (v) => words(v, specs) },
    { id: "bolts", name: "螺絲規格", keys: (v) => words(v, bolts) },
    { id: "service", name: "保養整備", keys: (v) => words(v, specs) },
  ].filter((p) => p.id !== page);

  let rows, // 抓過的索引
    pending; // 正在抓的那一次，慢網路時改字也只抓一份
  const load = async () => {
    const res = await fetch($("idx").href);
    if (!res.ok) throw new Error(res.status);
    return res.json();
  };

  const show = (v) => {
    const links = [];
    for (const p of PAGES) {
      const keys = v && rows ? p.keys(v) : [];
      const n = keys.length && rows[p.id].filter((hay) => keys.every((k) => hay.includes(k))).length;
      if (!n) continue;
      const a = document.createElement("a");
      a.href = `${p.id}.html?` + new URLSearchParams({ q: v });
      a.textContent = `${p.name} ${n > p.max ? p.max + "+" : n}`;
      links.push(a);
    }
    also.replaceChildren(...(links.length ? ["其他頁也找得到：", ...links] : []));
    also.hidden = !links.length;
    if (also.hidden || !rail) return;
    // 螺絲頁捲到清單開頭時沒有算進提示的高度，提示剛好被搜尋列蓋住的話，往回捲一點
    const top = rail.getBoundingClientRect().bottom,
      box = also.getBoundingClientRect();
    if (box.top < top && box.bottom > top - 1) scrollBy({ top: box.top - top - 8, behavior: "instant" });
  };

  let last = "",
    timer;
  const update = async () => {
    const v = q.value;
    if (v === last) return;
    last = v;
    if (v.trim() && !rows) {
      try {
        rows = await (pending ||= load());
      } catch {
        pending = last = null; // 抓不到就不提示，下一次重算時再試
        return;
      }
      if (q.value !== v) return; // 等索引時又改了字，交給後面那一次算
    }
    show(v);
  };
  // 提示跟著搜尋框現在的值走。「清除搜尋」和段落標籤是程式直接清空，沒有打字事件，所以點了什麼都看一下
  const later = (e) => {
    if (e?.isComposing) return; // 注音還在組字
    clearTimeout(timer);
    // 清空就馬上收起來：點段落標籤時，要趕在瀏覽器算捲動位置之前，不然會捲過頭
    if (q.value) timer = setTimeout(update, 200);
    else update();
  };
  q.addEventListener("input", later);
  q.addEventListener("compositionend", later);
  document.addEventListener("click", later);

  // ---------- 從提示點過來（網址帶 ?q=） ----------
  const url = new URL(location.href),
    nav = performance.getEntriesByType("navigation")[0]; // bolts.js 改寫網址時會拿掉 #，所以 # 看開頁面時的網址
  if (page === "index" && url.searchParams.has("q")) {
    q.value = url.searchParams.get("q");
    q.dispatchEvent(new Event("input")); // dist/app.js 聽到就會搜尋
    url.searchParams.delete("q"); // 不拿掉的話，每次重新整理都會再搜尋一次
    history.replaceState(history.state, "", url);
  } else if (rail && url.searchParams.get("q") && nav?.type === "navigate" && !new URL(nav.name).hash) {
    rail.scrollIntoView({ behavior: "instant" }); // 搜尋列在海報或小抄下面，捲到最上面才看得到結果
  }
  later();
})();
