/* Hornet 250 車輛規格：搜尋、段落導覽、變速比圖、動畫。
   規格數字都寫在 specs.html 的表格裡，這裡不放任何數字，要用就讀表格。
   動畫依 kittenjam Motion Library 的提示詞，用 GSAP 3.13 自己重寫（編號寫在各段註解）。
   GSAP 沒載到，或使用者要求減少動態時，所有內容直接顯示，功能不受影響。 */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement,
    rail = $("rail"),
    sheet = document.querySelector(".sheet"),
    q = $("q"),
    none = $("none");

  // ---------- 搜尋用的文字：每一列加上所在段落的標題，打段落名稱就能列出整段 ----------
  const norm = (v) =>
    String(v)
      .normalize("NFKC") // 全形、半形的英數與括號當成同一個字
      .toLowerCase()
      .replace(/[×＊*]/g, "x")
      .replace(/(\d),(?=\d)/g, "$1") // 2,035 和 2035 都找得到
      .replace(/\s+/g, "");
  const secs = [...sheet.querySelectorAll("section")]
    .filter((el) => el.querySelector("tbody"))
    .map((el) => {
      const title = norm(el.querySelector("h2").textContent);
      return {
        el,
        rows: [...el.querySelectorAll("tbody tr")].map((tr) => ({
          tr,
          // 每一格用換行隔開：搜尋字裡不會有換行，就不會把相鄰兩格的數字接起來誤中
          hay: [title, ...[...tr.cells].map((c) => norm(c.textContent))].join(
            "\n",
          ),
        })),
      };
    });
  const total = secs.reduce((sum, s) => sum + s.rows.length, 0);
  $("total").textContent = total;

  // ---------- 變速比的長條圖：數字直接讀表格，高度是「這一檔 ÷ 1 檔」 ----------
  const gears = $("gears");
  const ratios = [...$("drive").querySelectorAll("tbody tr")]
    .map((tr) => ({
      g: tr.cells[0].textContent.match(/^變速比 (\d) 檔/),
      v: tr.cells[1].textContent,
    }))
    .filter((r) => r.g);
  const low = Math.max(...ratios.map((r) => +r.v));
  gears.innerHTML = ratios
    .map(
      (r) =>
        `<div style="--h:${(r.v / low).toFixed(3)}"><b>${r.v}</b><i></i><span>${r.g[1]} 檔</span></div>`,
    )
    .join("");

  // ---------- 動畫的開關 ----------
  const motion =
    !!(window.gsap && window.ScrollTrigger && window.DrawSVGPlugin) &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (motion) {
    gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);
    root.classList.add("anim");
  }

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
    for (const s of secs) {
      let any = false;
      for (const r of s.rows) {
        const ok = toks.every((tk) => r.hay.includes(tk));
        r.tr.classList.toggle("gone", !ok);
        if (!ok) continue;
        any = true;
        shown++;
      }
      s.el.classList.toggle("gone", !any);
    }
    root.classList.toggle("q", toks.length > 0); // 搜尋時收起照片，只留符合的列
    none.hidden = shown > 0;
    meter(shown);
    history.replaceState(
      null,
      "",
      (Q.trim()
        ? "?" + new URLSearchParams({ q: Q.trim() })
        : location.pathname) + location.hash, // #段落 要留著，從外面連進來才跳得到
    );
    if (motion) ScrollTrigger.refresh(); // 要排在捲動前面：它會把頁面拉回原位，排後面會把跳轉取消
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
  // #207 分頁標籤切換：底線滑到新的標籤並調整成它的寬度，約 0.45 秒。這一頁沒有要換的內容區，只做底線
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
  // #101 捲動導覽點：畫面正中間那條線落在哪一段，就標哪一段。兩段並排時取比較晚開始的那一段
  const seen = new Set();
  const spy = new IntersectionObserver(
    (batch) => {
      for (const en of batch)
        seen[en.isIntersecting ? "add" : "delete"](en.target);
      if (performance.now() < hold) return; // 剛點過標籤，捲動途中經過的段落不算
      const top = (a) => target(a).getBoundingClientRect().top;
      const hit = links.filter((a) => seen.has(target(a)));
      if (hit.length)
        mark(
          hit.reduce((p, a) => (top(a) > top(p) + 1 ? a : p)),
          true,
        );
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
    mark(a, true);
  });
  addEventListener("resize", () => cur && mark(cur, false));

  // #289 表格十字高亮：指到年式表的哪一格，那一列和那一欄一起亮
  const years = sheet.querySelector(".years");
  let lit = [];
  function cross(cell) {
    for (const [el, c] of lit) el.classList.remove(c);
    lit = [];
    if (!cell) return;
    const add = (el, c) => el && (el.classList.add(c), lit.push([el, c]));
    add(cell.parentNode, "row");
    for (const tr of years.rows) add(tr.cells[cell.cellIndex], "col");
    add(cell, "hit");
  }
  years.addEventListener("pointerover", (ev) => cross(ev.target.closest("td")));
  years.addEventListener("pointerleave", () => cross(null));

  // #261 滑過放大檢視：放大的中心跟著游標走，放大本身寫在 CSS
  for (const z of sheet.querySelectorAll(".zoom"))
    z.addEventListener("mousemove", (ev) => {
      const img = z.firstElementChild,
        r = z.getBoundingClientRect();
      img.style.transformOrigin = `${((ev.clientX - r.left) / z.clientWidth) * 100}% ${Math.min(100, ((ev.clientY - r.top) / img.offsetHeight) * 100)}%`;
    });

  apply(false);

  const first = root.classList.contains("pre");
  root.classList.remove("pre");
  if (!motion) return;

  // #158 圖框內視差：橫幅照片在框裡以較慢的速度反向移動。提示詞是 ±12%，這裡只用 -2% 到 3%，再多車子就會被框切到
  gsap.fromTo(
    ".banner img",
    { yPercent: -2 },
    {
      yPercent: 3,
      ease: "none",
      scrollTrigger: {
        trigger: ".banner",
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    },
  );

  // #135 線條插畫逐筆描繪：尺寸線一條一條畫出來（每筆約 0.9 秒、間隔 0.32 秒），再補上標籤，標籤輕輕浮動一次
  function drawDims(fig) {
    const pins = fig.querySelectorAll(".pin");
    gsap
      .timeline({ delay: 0.3 })
      .from(fig.querySelectorAll(".s"), {
        drawSVG: "0%",
        duration: 0.9,
        stagger: 0.32,
        ease: "power1.inOut",
      })
      .from(fig.querySelector(".x"), { opacity: 0, duration: 0.8 }, 0.2)
      .from(pins, { opacity: 0, duration: 0.4, stagger: 0.32 }, 0.6)
      .to(pins, {
        y: -3,
        duration: 0.45,
        yoyo: true,
        repeat: 1,
        ease: "sine.inOut",
      });
  }

  // #198 長條圖成長：每根依序從底線長出來並略微回彈，頂端的數字同時從 0 累加
  function grow(el) {
    [...el.children].forEach((col, i) => {
      const b = col.firstElementChild,
        end = b.textContent,
        o = { v: 0 };
      gsap.from(col.children[1], {
        scaleY: 0,
        transformOrigin: "50% 100%",
        duration: 0.7,
        delay: i * 0.1,
        ease: "back.out(1.6)",
      });
      gsap.to(o, {
        v: +end,
        duration: 0.7,
        delay: i * 0.1,
        ease: "power2.out",
        onUpdate: () => {
          b.textContent = o.v.toFixed(3);
        },
        onComplete: () => {
          b.textContent = end; // 最後寫回表格原本的字，不留四捨五入的誤差
        },
      });
    });
  }

  // #104 卡片依序浮現：每一段捲到時從下方 30px、95% 大小、模糊且透明的狀態浮上來，同時進場的依序錯開
  const io = new IntersectionObserver(
    (batch) => {
      let i = 0;
      for (const en of batch) {
        if (!en.isIntersecting) continue;
        const el = en.target;
        io.unobserve(el);
        el.classList.add("in");
        if (el.matches(".dimfig")) drawDims(el);
        else if (el === gears) grow(el);
        else
          gsap.from(el, {
            y: 30,
            scale: 0.95,
            opacity: 0,
            filter: "blur(6px)",
            duration: 0.7,
            delay: Math.min(i++, 5) * 0.1,
            ease: "power3.out",
            clearProps: "all",
          });
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  sheet
    .querySelectorAll("section, .banner, .dimfig, .gears")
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
    )
    // 轉速條：像轉速表一樣掃到最大馬力的轉速，再標出兩個轉速
    .from(".rev", { opacity: 0, duration: 0.4 }, 1.5)
    .from(".sweep", { scaleX: 0, duration: 1.3, ease: "power3.inOut" }, 1.6)
    .from(".mk", { y: 6, opacity: 0, duration: 0.4, stagger: 0.25 }, 2.4);
  poster.querySelectorAll(".tiles b").forEach((b, i) => {
    const end = b.textContent,
      dp = (end.split(".")[1] || "").length,
      o = { v: 0 };
    tl.to(
      o,
      {
        v: +end,
        duration: 1.1,
        ease: "power2.out",
        onUpdate: () => {
          b.textContent = o.v.toFixed(dp);
        },
        onComplete: () => {
          b.textContent = end;
        },
      },
      0.9 + i * 0.12,
    );
  });
})();
