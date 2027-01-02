/* Hornet 250 保養整備：搜尋、段落導覽、列印小抄、扭力刻度、動畫。
   數字都寫在 service.html 的表格裡，這裡不放任何規格數字，要用就讀表格。
   搜尋和導覽的行為和規格頁（specs.js）相同，只是多了一層大段（.part）。
   動畫依 kittenjam Motion Library 的提示詞，用 GSAP 3.13 自己重寫（編號寫在各段註解，秒數和規格頁相同）。
   GSAP 沒載到，或使用者要求減少動態時，所有內容直接顯示，功能不受影響。 */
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

  // ---------- 扭力刻度：長度是「這一列 ÷ 最大的那一列」，兩個數字都讀表格；沒有數字的那一格不畫 ----------
  const ticks = [
    ...sheet.querySelectorAll(
      '.t-std td[data-f="nm"], .t-torque td[data-f="nm"]',
    ),
  ].filter((td) => parseFloat(td.textContent) > 0);
  const tightest = Math.max(...ticks.map((td) => parseFloat(td.textContent)));
  for (const td of ticks) {
    td.classList.add("tick");
    td.style.setProperty("--len", parseFloat(td.textContent) / tightest);
  }

  // ---------- 動畫的開關 ----------
  const motion =
    !!window.gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (motion) root.classList.add("anim");

  // ---------- 狀態：搜尋字 Q，記在網址上 ----------
  // 網址沒有帶搜尋字時，留著使用者已經打的字（程式比較晚載到時，字不會被清掉）
  let Q = (q.value =
    new URLSearchParams(location.search).get("q") || q.value);

  // #84 數字累加：筆數從舊的滾到新的
  const count = { v: 0 },
    nEl = $("n");
  function meter(shown) {
    $("live").textContent = `符合的有 ${shown} 項`;
    if (!motion) {
      nEl.textContent = shown;
      return;
    }
    gsap.to(count, {
      v: shown,
      duration: 0.9,
      ease: "power3.out",
      overwrite: true,
      onUpdate: () => {
        nEl.textContent = Math.round(count.v);
      },
    });
  }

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
    meter(shown);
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
  // #207 分頁標籤切換：底線滑到新的標籤並調整成它的寬度，約 0.45 秒
  function mark(a, animate) {
    if (cur) cur.classList.remove("on");
    cur = a;
    a.classList.add("on");
    const to = { x: a.offsetLeft, width: a.offsetWidth };
    if (motion)
      gsap.to(ink, {
        ...to,
        duration: animate ? 0.45 : 0,
        ease: "power2.out",
        overwrite: true,
      });
    else {
      ink.style.transform = `translateX(${to.x}px)`;
      ink.style.width = to.width + "px";
    }
    chips.scrollTo({ left: to.x - (chips.clientWidth - to.width) / 2 }); // 手機上標籤排不下，讓目前這個留在中間
  }
  // #101 捲動導覽點：畫面正中間那條線落在哪一段，就標哪一段
  const spy = new IntersectionObserver(
    (batch) => {
      if (performance.now() < hold) return; // 剛點過標籤，捲動途中經過的段落不算
      const hit = batch.find((en) => en.isIntersecting);
      if (hit) mark(links.find((a) => target(a) === hit.target), true);
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  links.forEach((a) => spy.observe(target(a)));
  // 段落標籤和海報的目錄卡都是跳段連結，點下去做的事一樣
  const tiles = document.querySelector(".tiles");
  const jumpTo = (ev) => {
    const a = ev.target.closest("a");
    if (!a) return;
    if (Q.trim()) {
      Q = q.value = ""; // 要跳去的那一段可能被搜尋收起來了，先清掉搜尋
      apply(false);
    }
    hold = performance.now() + 900;
    mark(
      links.find((l) => l.hash === a.hash),
      true,
    );
  };
  chips.addEventListener("click", jumpTo);
  tiles.addEventListener("click", jumpTo);
  addEventListener("resize", () => cur && mark(cur, false));

  // #289 表格十字高亮：指到定期檢查的哪一格，那一列和那一欄一起亮。觸控沒有「移開」，所以不亮
  const schedule = $("schedule");
  let lit = [];
  function cross(cell) {
    for (const [el, c] of lit) el.classList.remove(c);
    lit = [];
    if (!cell) return;
    const add = (el, c) => el && (el.classList.add(c), lit.push([el, c]));
    add(cell.parentNode, "row");
    for (const tr of cell.closest("table").rows)
      add(tr.cells[cell.cellIndex], "col");
    add(cell, "aim");
  }
  schedule.addEventListener("pointerover", (ev) =>
    cross(ev.pointerType === "touch" ? null : ev.target.closest("td")),
  );
  schedule.addEventListener("pointerleave", () => cross(null));

  $("print").addEventListener("click", () => print());

  apply(false);

  const first = root.classList.contains("pre");
  root.classList.remove("pre");
  if (!motion) return;

  // #198 長條圖成長：扭力刻度從左邊長出來並略微回彈，同時進場的依序錯開
  const grow = (td, i) =>
    gsap.fromTo(
      td,
      { "--grow": 0 },
      {
        "--grow": 1,
        duration: 0.7,
        delay: 0.2 + Math.min(i, 12) * 0.05,
        ease: "back.out(1.6)",
      },
    );

  // #104 卡片依序浮現：捲到時從下方 30px、95% 大小、模糊且透明的狀態浮上來，同時進場的依序錯開
  const rise = (el, i) =>
    gsap.from(el, {
      y: 30,
      scale: 0.95,
      transformOrigin: "50% 0%", // 有的表很長，從上緣縮放，開頭才不會位移太多
      opacity: 0,
      filter: "blur(6px)",
      duration: 0.7,
      delay: Math.min(i, 5) * 0.1,
      ease: "power3.out",
      clearProps: "all",
    });

  const io = new IntersectionObserver(
    (batch) => {
      let cards = 0,
        bars = 0;
      for (const en of batch) {
        if (!en.isIntersecting) continue;
        const el = en.target;
        io.unobserve(el);
        el.classList.add("in");
        if (root.classList.contains("q")) continue; // 搜尋中直接顯示，不讓人等動畫
        if (el.matches(".tick")) grow(el, bars++);
        else rise(el, cards++);
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  document
    .querySelectorAll(".set, .part > h2, .sheet section, .tick")
    .forEach((el) => io.observe(el));

  // 海報的進場只在一開始播；GSAP 太晚才載到、內容已經顯示的話就不補播
  if (!first) return;
  const poster = document.querySelector(".poster"),
    run = poster.querySelector(".run"),
    word = run.innerHTML;
  const ghosts = [1, 2, 3, 4].map(() => {
    const g = document.createElement("span");
    g.className = "ghost";
    g.setAttribute("aria-hidden", "true");
    g.innerHTML = word;
    return run.appendChild(g);
  });
  const streaks = [14, 31, 46, 62, 80].map((top) => {
    const s = document.createElement("i");
    s.className = "streak";
    s.style.top = top + "%";
    return poster.appendChild(s);
  });
  const tl = gsap.timeline({
    onComplete: () => [...ghosts, ...streaks].forEach((el) => el.remove()),
  });
  tl
    // #131 柔邊遮罩揭示：羽化的遮罩由左往右掃過，照片同時從 1.08 倍、偏左 8px 慢慢回到定位
    .fromTo(
      ".shot",
      { "--p": "-25%" },
      { "--p": "100%", duration: 2.1, ease: "power2.out" },
      0,
    )
    .fromTo(
      ".shot img",
      { scale: 1.08, x: -8 },
      { scale: 1, x: 0, duration: 2.1, ease: "power2.out" },
      0,
    )
    // #29 殘影疾走：標題從左外側斜著衝進來，後面拖 4 層模糊的殘影，背景閃過速度線。這裡停住就好，不再衝出去
    .fromTo(
      streaks,
      { xPercent: -100, opacity: 0.6 },
      {
        xPercent: 100,
        x: () => innerWidth,
        opacity: 0,
        duration: 0.5,
        ease: "power1.in",
        stagger: 0.06,
      },
      0.2,
    )
    .from(
      run,
      {
        x: -(run.getBoundingClientRect().right + 60),
        skewX: -24,
        duration: 0.55,
        ease: "power4.out",
      },
      0.3,
    )
    .fromTo(
      ghosts,
      {
        x: (i) => -(i + 1) * 60,
        opacity: (i) => 0.4 - i * 0.08,
        filter: (i) => `blur(${(i + 1) * 2}px)`,
      },
      { x: 0, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.05 },
      0.35,
    )
    .from(
      ".eyebrow, .badge, .say",
      { y: 12, opacity: 0, duration: 0.5, stagger: 0.1, ease: "power2.out" },
      0.8,
    )
    // #304 數據儀表卡片：卡片依序從下方浮上（間隔 0.12 秒），大數字從 0 累加，底線由左畫到右，最後補上小字
    .from(
      ".tiles li",
      { y: 30, opacity: 0, duration: 0.6, stagger: 0.12, ease: "power2.out" },
      0.9,
    )
    .fromTo(
      ".tiles li",
      { "--bar": 0 },
      { "--bar": 1, duration: 0.7, stagger: 0.12, ease: "power2.inOut" },
      1.2,
    )
    .from(
      ".tiles .at",
      { x: -10, opacity: 0, duration: 0.4, stagger: 0.12 },
      1.6,
    );
  poster.querySelectorAll(".tiles b").forEach((b, i) => {
    const end = b.textContent,
      o = { v: 0 };
    tl.to(
      o,
      {
        v: +end,
        duration: 1.1,
        ease: "power2.out",
        onUpdate: () => {
          b.textContent = Math.round(o.v);
        },
        onComplete: () => {
          b.textContent = end; // 最後寫回原本的字
        },
      },
      0.9 + i * 0.12,
    );
  });
})();

