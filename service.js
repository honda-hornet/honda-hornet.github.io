/* Hornet 250 保養整備：搜尋、段落導覽、列印小抄。
   數字都寫在 service.html 的表格裡，這裡不放任何數字。
   搜尋和導覽的行為和規格頁（specs.js）相同，只是多了一層大段（.part）；這一頁沒有動畫。 */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement,
    rail = $("rail"),
    sheet = document.querySelector(".sheet"),
    q = $("q"),
    none = $("none");

  // ---------- 搜尋用的文字：每一列加上大段和分組的標題，打標題就能列出整段 ----------
  const norm = (v) =>
    String(v)
      .normalize("NFKC") // 全形、半形的英數與括號當成同一個字
      .toLowerCase()
      .replace(/[×＊*]/g, "x")
      .replace(/(\d),(?=\d)/g, "$1") // 1,600 和 1600 都找得到
      .replace(/\s+/g, "");
  const parts = [...sheet.querySelectorAll(".part")].map((el) => ({
    el,
    secs: [...el.querySelectorAll("section")].map((sec) => {
      const titles = [el.querySelector("h2"), sec.querySelector("h3")]
        .filter(Boolean)
        .map((h) => h.textContent);
      return {
        el: sec,
        rows: [...sec.querySelectorAll("tbody tr")].map((tr) => ({
          tr,
          // 每一格用換行隔開：搜尋字裡不會有換行，就不會把相鄰兩格的數字接起來誤中
          hay: [...titles, ...[...tr.cells].map((c) => c.textContent)]
            .map(norm)
            .join("\n"),
        })),
      };
    }),
  }));
  $("total").textContent = sheet.querySelectorAll("tbody tr").length;

  // ---------- 狀態：搜尋字 Q，記在網址上 ----------
  // 網址沒有帶搜尋字時，留著使用者已經打的字（程式比較晚載到時，字不會被清掉）
  let Q = (q.value =
    new URLSearchParams(location.search).get("q") || q.value);

  function apply(jump) {
    const toks = Q.split(/\s+/).map(norm).filter(Boolean);
    let shown = 0;
    for (const p of parts) {
      const before = shown;
      for (const s of p.secs) {
        const start = shown;
        for (const r of s.rows) {
          const ok = toks.every((tk) => r.hay.includes(tk));
          r.tr.classList.toggle("gone", !ok);
          if (ok) shown++;
        }
        s.el.classList.toggle("gone", shown === start);
      }
      p.el.classList.toggle("gone", shown === before); // 整個大段都沒有，連同說明一起收起來
    }
    root.classList.toggle("q", toks.length > 0); // 搜尋時收起小抄，只留符合的列
    none.hidden = shown > 0;
    $("n").textContent = shown;
    $("live").textContent = `符合的有 ${shown} 項`;
    history.replaceState(
      null,
      "",
      (Q.trim()
        ? "?" + new URLSearchParams({ q: Q.trim() })
        : location.pathname) + location.hash, // #段落 要留著，從外面連進來才跳得到
    );
    if (jump)
      scrollTo(
        0,
        sheet.getBoundingClientRect().top + scrollY - rail.offsetHeight,
      ); // 結果從搜尋列正下方開始
  }

  let timer;
  const typed = (e) => {
    if (e.isComposing) return; // 注音還在組字，等選好字再搜尋
    clearTimeout(timer);
    timer = setTimeout(() => {
      Q = q.value;
      apply(true);
    }, 140);
  };
  q.addEventListener("input", typed);
  q.addEventListener("compositionend", typed);
  $("clear").addEventListener("click", () => {
    Q = q.value = "";
    apply(true);
    q.focus(); // 按鈕會跟著「找不到」一起收起來，焦點交回搜尋框
  });

  // ---------- 段落導覽 ----------
  const chips = $("chips"),
    ink = chips.querySelector(".ink"),
    links = [...chips.querySelectorAll("a")],
    target = (a) => $(a.hash.slice(1));
  let cur = null,
    hold = 0;
  function mark(a) {
    if (cur) cur.classList.remove("on");
    cur = a;
    a.classList.add("on");
    ink.style.transform = `translateX(${a.offsetLeft}px)`;
    ink.style.width = a.offsetWidth + "px";
    chips.scrollTo({
      left: a.offsetLeft - (chips.clientWidth - a.offsetWidth) / 2,
    }); // 手機上標籤排不下，讓目前這個留在中間
  }
  // 畫面正中間那條線落在哪一段，就標哪一段
  const spy = new IntersectionObserver(
    (batch) => {
      if (performance.now() < hold) return; // 剛點過標籤，捲動途中經過的段落不算
      const hit = batch.find((en) => en.isIntersecting);
      if (hit) mark(links.find((a) => target(a) === hit.target));
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  links.forEach((a) => spy.observe(target(a)));
  chips.addEventListener("click", (ev) => {
    const a = ev.target.closest("a");
    if (!a) return;
    if (Q.trim()) {
      Q = q.value = ""; // 要跳去的那一段可能被搜尋收起來了，先清掉搜尋
      apply(false);
    }
    hold = performance.now() + 900;
    mark(a);
  });
  addEventListener("resize", () => cur && mark(cur));

  $("print").addEventListener("click", () => print());

  apply(false);
})();
