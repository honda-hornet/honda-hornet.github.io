/* Hornet 250 零件料號（首頁）的動畫。
   清單、搜尋、3D 都在 dist/app.js；這裡只看畫面的變化、補上進場動畫，不碰任何資料與行為。
   動畫依 kittenjam Motion Library 的提示詞，用 GSAP 3.13 自己重寫（編號寫在各段註解）。
   GSAP 沒載到，或使用者要求減少動態時，這支程式什麼都不做，頁面照常使用。 */
(() => {
  "use strict";
  if (!window.gsap || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;

  const $ = (id) => document.getElementById(id);
  const panel = $("panel"),
    hits = $("hits"),
    loading = $("loading3d");

  // 右側面板的內容每次都是整個換掉（分組清單 ↔ 某一組的料號），換完就播一次
  function enter() {
    const head = panel.querySelector(".group-head");
    // #311 推入換頁：進到某一組時新的一頁從右邊推進來，回清單時從左邊回來。舊的一頁已經被換掉，只做進來的這一半
    gsap.from(panel.children, {
      xPercent: head ? 12 : -12,
      opacity: 0,
      duration: 0.4,
      ease: "power3.out",
      clearProps: "all",
    });
    // #104 卡片依序浮現：每一列從下方浮上來，依序錯開。只做最前面的 16 列，長清單才不會拖太久
    gsap.from(
      [...panel.querySelectorAll(".index li, .parts tbody tr")].slice(0, 16),
      {
        y: 14,
        opacity: 0,
        duration: 0.35,
        stagger: 0.025,
        delay: 0.1,
        ease: "power3.out",
        clearProps: "all",
      },
    );
    // #43 印章：分組代號從 2.4 倍大斜斜蓋下，略微回縮後停住
    const tab = head && head.querySelector(".tab");
    if (tab) {
      // 放大又透明的那一瞬間會蓋住上面的「回分組清單」，動畫期間不讓它擋滑鼠（結束時一併清掉）
      tab.style.pointerEvents = "none";
      gsap
        .timeline({ delay: 0.15 })
        .from(tab, {
          scale: 2.4,
          rotation: -16,
          opacity: 0,
          duration: 0.2,
          ease: "power4.in",
        })
        .to(tab, { scale: 0.95, duration: 0.07, yoyo: true, repeat: 1 })
        .set(tab, { clearProps: "all" });
    }
  }
  new MutationObserver(enter).observe(panel, { childList: true });
  // 一開始的清單不補播進場：動畫比清單晚載到，補播的話已經在看的清單會先消失再出現

  // #247 下拉選單展開：搜尋結果從上緣帶點回彈地展開，選項一個接一個往下滑入。只在打開的那一下播，打字途中更新不重播
  let open = !hits.hidden;
  new MutationObserver(() => {
    const now = !hits.hidden;
    if (now && !open) {
      gsap.fromTo(
        hits,
        { scaleY: 0.6, opacity: 0, transformOrigin: "50% 0" },
        {
          scaleY: 1,
          opacity: 1,
          duration: 0.35,
          ease: "back.out(1.6)",
          clearProps: "all",
        },
      );
      gsap.from([...hits.children].slice(0, 12), {
        y: -8,
        opacity: 0,
        duration: 0.25,
        stagger: 0.05,
        clearProps: "all",
      });
    }
    open = now;
  }).observe(hits, { attributes: true, attributeFilter: ["hidden"] });

  // #308 頂部載入進度條：3D 載入時，畫面頂端一條黃線先快跑到 30%，再慢慢爬到 70%；載入完成後衝到 100% 並淡出
  if (!loading.hidden) {
    const bar = document.createElement("i");
    bar.className = "loadbar";
    loading.parentNode.append(bar);
    const creep = gsap
      .timeline()
      .fromTo(
        bar,
        { scaleX: 0 },
        { scaleX: 0.3, duration: 0.5, ease: "power2.out" },
      )
      .to(bar, { scaleX: 0.7, duration: 6, ease: "power1.out" });
    new MutationObserver((_, watch) => {
      if (!loading.hidden) return;
      watch.disconnect();
      creep.kill();
      gsap
        .timeline({ onComplete: () => bar.remove() })
        .to(bar, { scaleX: 1, duration: 0.25, ease: "power2.in" })
        .to(bar, { opacity: 0, duration: 0.3 });
    }).observe(loading, { attributes: true, attributeFilter: ["hidden"] });
  }
})();
