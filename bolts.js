/* Hornet 250 螺絲規格：資料、等比例圖示、搜尋與篩選、動畫。
   動畫依 kittenjam Motion Library 的提示詞，用 GSAP 3.13 自己重寫（編號寫在各段註解）。
   GSAP 沒載到，或使用者要求減少動態時，所有內容直接顯示，功能不受影響。 */
(() => {
  "use strict";

  // ---------- 資料：照原文順序逐行轉寫，數字不改 ----------
  const b = (m, len, qty, o) => ({ k: "b", m, len, qty, ...o }); // 螺絲：牙徑、長度、數量
  const n = (m, qty, o) => ({ k: "n", m, qty, ...o }); // 螺帽
  const w = (m, qty, name, o) => ({ k: "w", m, qty, name, ...o }); // 華司、墊片
  const s = (d, len, m, tl, qty, o) => ({ k: "s", d, len, m, tl, qty, ...o }); // 光桿螺栓：光桿直徑、總長、牙徑、牙長
  const t = (name, note) => ({ k: "t", name, note }); // 只有文字，不畫圖
  const P = { p: "1.25" };

  // [代號, 段名, 段的說明, [[部位, [規格...], 原文位置的補充]...]]
  const DATA = [
    [
      "A",
      "全車各部",
      "照原文的順序",
      [
        ["前剎車油渠蓋", [b(4, 12, 2, { flat: 1, note: "皿頭" })]],
        [
          "頂柱螺帽",
          [n(24, 0, { p: "1.0", note: "牙深 12 up" })],
          "原文列在「三角台」標題下",
        ],
        ["三角台冠座", [b(8, 35, 4)]],
        ["上三角台迫緊", [b(8, 30, 2)]],
        ["下三角台迫緊", [b(10, 35, 2, P)]],
        ["左把手開關", [b(5, 35, 1), b(5, 45, 1), w(5, 2, "彈簧華司")]],
        ["右把手開關", [b(5, 30, 1), b(5, 25, 1), w(5, 2, "彈簧華司")]],
        ["副車台中軸", [n(14, 1, { p: "1.5" })]],
        ["下固定點（右）", [b(10, 45, 1, P)], "原文接在「副車台中軸」之後"],
        ["下固定點（左）", [b(10, 30, 1, P)], "原文接在「副車台中軸」之後"],
        ["前煞車總磅油管上固定", [b(6, 15)]],
        [
          "左保桿固定螺絲",
          [
            t("套筒", "內徑 10、長度 49 mm"),
            b(10, 90, 1, P),
            b(10, 50, 1, P),
            n(10, 2, P),
          ],
        ],
        [
          "右保桿固定螺絲",
          [
            t("套筒", "內徑 10、長度 20.5 mm"),
            b(10, 80, 1, P),
            b(10, 50, 1, P),
            n(10, 2, P),
          ],
        ],
        ["邊柱固定螺帽", [n(10, 0, P)]],
        ["尾殼固定", [b(6, 15, 4), w(6, 4, "尼龍 or 橡膠墊片")]],
        ["後座鎖頭固定", [b(6, 15, 1)]],
        ["後把手", [b(8, 35, 2), b(8, 75, 2)]],
        [
          "油箱固定",
          [
            s(8, 93, 6, 12, 0, {
              note: "光桿圓徑 8 mm、總長 93 mm、牙長 12 mm",
            }),
          ],
        ],
        ["前叉輪軸迫緊", [b(8, 50, 1)]],
        ["儀表支架", [b(6, 15, 2)]],
        ["儀表內仁支架固定", [n(6, 3)]],
        ["儀表外蓋固定", [b(4, 15, 6, { note: "自攻粗牙（5+1）" })]],
        ["喇叭固定座", [b(6, 15, 1)]],
        ["左右後視鏡座", [b(6, 20, 4)]],
        ["方向燈固定", [b(6, 12, 4, { note: "先端定位" })]],
        ["方向燈蓋迫緊", [b(4, 16, 4, { note: "自攻牙（一般 M4 可替代）" })]],
        ["腳踏連結座", [b(8, 20, 4)]],
        ["打擋連結桿迫緊", [b(6, 20)]],
        ["後腳煞油渠座", [b(6, 20, 2)]],
        ["鍊條蓋", [b(6, 12, 2, { note: "定位螺絲" })]],
        ["內土除", [b(6, 13, 2), b(6, 25, 2)], "原文寫在「鍊條蓋」的括號裡"],
        [
          "鏈條調整器",
          [n(8, 2, { note: "外六 14 mm" }), n(8, 2, { note: "外六 13 mm" })],
        ],
        ["前碟盤", [b(8, 24, 6)]],
        ["前卡鉗固定螺絲", [b(8, 35, 2)]],
        ["前卡鉗本體", [b(8, 45, 4)]],
        ["後煞車油杯固定", [b(6, 15, 1)]],
        ["後卡鉗固定螺絲", [b(8, 50, 1)]],
        [
          "特規定位螺絲",
          [b(12, 0, 0, { p: "1.25", note: "頭端牙長 14.5" })],
          "原文接在「後卡鉗固定螺絲」之後",
        ],
        ["煞車油管長度", [t("長度", "前 700、後 550")]],
        ["原廠卡鉗洩油螺絲", [b(8, 0, 2)]],
        [
          "原廠油管螺絲規格",
          [
            b(10, 0, 4, { p: "1.25", note: "全車" }),
            w(10, 8, "銅墊片", { note: "全車" }),
          ],
        ],
        ["後碟盤", [b(8, 24, 4, { note: "定位型" })]],
        [
          "齒盤座",
          [
            b(8, 32, 6, { note: "先端定位型" }),
            n(8, 6, { name: "防鬆螺帽、迫緊華司" }),
          ],
        ],
        ["啟動馬達", [b(4, 10, 2)]],
        ["缸頭二次外蓋", [b(5, 12, 6)]],
        ["整流器", [b(6, 15, 2)]],
        [
          "1、4 號汽缸 真空管封口",
          [b(5, 12, 2), w(5, 2, "銅墊片", { note: "5 mm" })],
        ],
        ["水箱護蓋", [b(6, 15, 4)]],
        ["前輪軸螺帽", [n(12, 0, P)]],
        ["後輪軸螺帽", [n(16, 0, { p: "1.5" })]],
        ["碼錶線定位", [b(5, 20, 1, { flat: 1, note: "皿頭" })]],
        ["時速齒座", [b(6, 12, 2)]],
        ["時速齒座蓋", [b(6, 45, 3)]],
        ["側蓋", [b(5, 20, 4, { note: "定位型" })]],
        ["坐墊勾固定螺帽", [n(6, 2)]],
        ["頭燈固定", [b(8, 20, 2)]],
        ["頭燈前電鍍圈", [b(5, 13, 3)]],
        ["前鎖頭", [b(8, 25, 2)]],
        ["水箱座", [b(6, 25, 0, { note: "＋定位套筒" })]],
        ["水箱風扇", [b(6, 15, 3)]],
        ["水龜固定", [b(6, 20, 1)]],
        ["水箱幫浦", [b(6, 25, 2), b(6, 60, 2)]],
        ["副水箱固定", [b(6, 20, 0, { note: "先端定位型" })]],
        ["後沙版", [b(6, 15, 2)]],
        ["泄水螺絲", [b(6, 10, 1), w(6, 1, "銅墊片")]],
        ["牌照", [b([8, 6], 18, 2), n(null, 2), w(null, 4, "墊片")]],
        ["離合器外蓋", [b(6, 35, 4), b(6, 30, 9)]],
        ["變速箱外蓋", [b(6, 35, 6)]],
        ["打擋齒外蓋", [b(6, 35, 1), b(6, 30, 1)]],
        ["點火線圈固定", [b(6, 85, 2), n(6, 2)]],
      ],
    ],
    [
      "B",
      "化油器部分",
      "原文的小標題",
      [
        ["化油器連結桿", [n(6, 2), n(5, 2)]],
        ["TPS 座", [b(4, 6, 1), b(5, 10, 2)]],
        ["感知", [b(4, 10, 1)], "原文接在「tps座」之後"],
        ["負壓膜外蓋", [b(4, 15, 12), w(4, 12, "彈簧墊片")]],
        ["進氣漏斗蓋", [b(4, 12, 16), w(4, 16, "彈簧華司")]],
        ["油底殼外蓋", [b(5, 15, 12), w(5, 12, "彈簧華司")]],
        ["阻風門座", [b(4, 5, 2), b(4, 8, 1)]],
        ["化油器進氣岐管束環迫緊", [b(5, 25, 8)]],
        ["空濾箱外蓋", [b(5, 25, 3, { note: "自攻牙" })]],
        ["空濾進氣接口束環", [b(4, 30, 4)]],
        ["空濾箱固定", [b(6, 20, 0, { note: "先端定位型" })]],
      ],
    ],
    [
      "C",
      "其他",
      "原文接在化油器部分之後",
      [
        ["前土除固定", [b(6, 16, 2, { note: "定位型" }), b(6, 25, 2)]],
        ["排氣管前段", [n(6, 8, { p: "1.0", name: "迫緊螺帽" })]],
        ["排氣管上固定點", [b(8, 35, 1)]],
        [
          "排氣管下吊耳",
          [
            s(8, 30, 6, 12, 0, { note: "圓徑 8 mm、長 30 mm、牙長 12 mm" }),
            n(6, 1),
          ],
        ],
        ["正時記號檢修蓋", [b(14, 12)]],
        ["正時調整檢修蓋", [b(30, 12)]],
        [
          "離合器拉桿栓、煞車拉桿栓",
          [
            s(7.9, 35, 6, 12.7, 0, {
              hw: 11,
              name: "拉桿栓",
              note: "頭寬 11、光桿外徑 7.9、長度 22.3、光桿＋牙長 35 mm",
            }),
          ],
        ],
        [
          "避震器固定",
          [b(10, 55, 2, { p: "1.25/1.5" }), n(10, 2, { note: "防鬆" })],
        ],
      ],
    ],
  ];

  // ---------- 文字 ----------
  const sizesOf = (f) => [].concat(f.m ?? []);
  const kindOf = (f) => f.name || { n: "螺帽", s: "螺栓" }[f.k] || "";

  function specHTML(f) {
    if (f.k === "t")
      return `<b class="kd">${f.name}</b><span class="nt">${f.note}</span>`;
    const size =
      sizesOf(f)
        .map((m) => "M" + m)
        .join("/") + (f.k === "b" && f.len ? ` × ${f.len}` : "");
    const kind = kindOf(f);
    const note = [f.note, f.k === "b" && !f.len ? "長度未記錄" : ""]
      .filter(Boolean)
      .join("，");
    return (
      (size ? `<b>${size}</b>` : "") +
      (kind ? `<span class="kd">${kind}</span>` : "") +
      (f.p ? `<span class="p">P${f.p}</span>` : "") +
      (f.qty ? `<span class="q">×${f.qty}</span>` : "") +
      (note ? `<span class="nt">${note}</span>` : "")
    );
  }

  // 搜尋用：小寫、去空白，× 和 * 都當成 x，所以「M6×15」「m6 15」「6*15」都找得到
  const norm = (v) =>
    String(v)
      .toLowerCase()
      .replace(/[×＊*]/g, "x")
      .replace(/\s+/g, "");
  const hayOf = (name, fs, ctx) =>
    [
      name,
      ctx,
      ...fs.flatMap((f) => [
        ...sizesOf(f).map(
          (m) => `m${m}` + (f.k === "b" && f.len ? `x${f.len}` : ""),
        ),
        f.len && `${f.len}mm`,
        kindOf(f) || (f.k === "b" && "螺絲"),
        f.p && `p${f.p}`,
        f.qty && `x${f.qty}`,
        f.note,
      ]),
    ]
      .filter(Boolean)
      .map(norm)
      .join("|");

  // ---------- 圖示：單位是 mm，依直徑與長度等比例；頭型和螺紋只是示意 ----------
  const R = (v) => +v.toFixed(2);
  const hex = (cx, r) =>
    "M" +
    [0, 60, 120, 180, 240, 300]
      .map(
        (a) =>
          `${R(cx + r * Math.cos((a * Math.PI) / 180))} ${R(r * Math.sin((a * Math.PI) / 180))}`,
      )
      .join("L") +
    "Z";
  const ring = (cx, r) =>
    `M${R(cx - r)} 0a${R(r)} ${R(r)} 0 1 0 ${R(2 * r)} 0a${R(r)} ${R(r)} 0 1 0 ${R(-2 * r)} 0Z`;
  function threads(x0, x1, d) {
    const step = Math.max(1.1, d * 0.17);
    let p = "";
    for (let x = x0 + step; x < x1; x += step)
      p += `M${R(x)} ${R(-d / 2)}l${R(-step * 0.4)} ${R(d)}`;
    return p;
  }

  function drawSVG(f) {
    if (f.k === "t" || typeof f.m !== "number") return "";
    const d = f.m,
      L = f.len,
      c = d * 0.12; // c：螺絲尾端的倒角
    let x0 = 0,
      wd,
      ht,
      out,
      thin = "";
    if (f.k === "w") {
      // 華司：正面兩個圓
      out = ring(d, d) + ring(d, d * 0.52 + 0.2);
      wd = ht = 2 * d;
    } else if (f.k === "n" || !L) {
      // 螺帽，或沒記長度的螺絲：只畫正面的六角
      const r = 0.866 * d;
      out = hex(r, r) + (f.k === "n" ? ring(r, d / 2) : "");
      if (f.k !== "n") thin = ring(r, d * 0.66);
      wd = 2 * r;
      ht = 1.5 * d;
    } else if (f.k === "s") {
      // 光桿螺栓：光桿粗、尾端一段牙
      const D = f.d,
        a = L - f.tl,
        hw = f.hw || 1.5 * D,
        hh = 0.65 * D;
      out = `M${R(-hh)} ${R(-hw / 2)}H0V${R(-D / 2)}H${R(a)}V${R(-d / 2)}H${R(L - c)}L${L} ${R(-d / 2 + c)}V${R(d / 2 - c)}L${R(L - c)} ${R(d / 2)}H${R(a)}V${R(D / 2)}H0V${R(hw / 2)}H${R(-hh)}Z`;
      thin = threads(a, L - c, d);
      x0 = -hh;
      wd = hh + L;
      ht = hw;
    } else if (f.flat) {
      // 皿頭：頭算在長度裡
      const fh = d * 0.5;
      out = `M0 ${-d}L${R(fh)} ${R(-d / 2)}H${R(L - c)}L${L} ${R(-d / 2 + c)}V${R(d / 2 - c)}L${R(L - c)} ${R(d / 2)}H${R(fh)}L0 ${d}Z`;
      thin = threads(fh, L - c, d);
      wd = L;
      ht = 2 * d;
    } else {
      // 一般螺絲：頭在長度起點的左邊
      const hw = 1.5 * d,
        hh = 0.65 * d;
      out = `M${R(-hh)} ${R(-hw / 2)}H0V${R(-d / 2)}H${R(L - c)}L${L} ${R(-d / 2 + c)}V${R(d / 2 - c)}L${R(L - c)} ${R(d / 2)}H0V${R(hw / 2)}H${R(-hh)}Z`;
      thin =
        `M${R(-hh)} ${R(-hw / 4)}H0M${R(-hh)} ${R(hw / 4)}H0` +
        threads(0, L - c, d);
      x0 = -hh;
      wd = hh + L;
      ht = hw;
    }
    const pad = 0.6,
      vb = [x0 - pad, -ht / 2 - pad, wd + 2 * pad, ht + 2 * pad].map(R);
    return (
      `<svg viewBox="${vb.join(" ")}" style="--w:${vb[2]};--h:${vb[3]};--x:${vb[0]}" aria-hidden="true">` +
      `<path class="fl" d="${out}"/><path class="s" d="${out}"/>${thin ? `<path class="s th" d="${thin}"/>` : ""}</svg>`
    );
  }

  // ---------- 畫出清單 ----------
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement,
    list = $("list"),
    rail = $("rail"),
    socks = $("socks");
  const ruler =
    '<div class="ruler" aria-hidden="true">' +
    [0, 10, 20, 30, 40, 50, 60, 70, 80, 90]
      .map((v) => `<span style="--at:${v}">${v}</span>`)
      .join("") +
    '<span style="--at:98">mm</span></div>';

  let no = 0;
  list.innerHTML = DATA.map(
    ([code, title, sub, rows]) =>
      `<div class="sec"><div class="sec-head"><div class="tag"><span class="tab">${code}</span>` +
      `<span class="names"><span class="zh">${title}</span><span class="sub">${sub}</span></span></div>${ruler}</div><ol class="rows">` +
      rows
        .map(
          ([name, fs, ctx]) =>
            `<li class="e"><span class="no">${String(++no).padStart(2, "0")}</span>` +
            `<div class="nm"><h3>${name}</h3>${ctx ? `<p class="ctx">${ctx}</p>` : ""}</div><ul class="fs">` +
            fs
              .map(
                (f) =>
                  `<li class="f"><p class="sp">${specHTML(f)}</p><div class="dw">${drawSVG(f)}</div></li>`,
              )
              .join("") +
            "</ul></li>",
        )
        .join("") +
      "</ol></div>",
  ).join("");

  // 把資料和畫出來的元素對起來
  const secs = DATA.map(([, , , rows], i) => {
    const el = list.children[i],
      rowsEl = el.lastElementChild;
    return {
      head: el.firstElementChild,
      rows: rowsEl,
      ents: rows.map(([name, fs, ctx], j) => {
        const li = rowsEl.children[j],
          fEls = li.querySelectorAll(".f");
        return {
          el: li,
          hay: hayOf(name, fs, ctx),
          ms: new Set(fs.flatMap(sizesOf)),
          fs: fs.map((f, x) => ({ el: fEls[x], ms: sizesOf(f) })),
        };
      }),
    };
  });
  const ents = secs.flatMap((sec) => sec.ents),
    total = ents.length;
  const movers = [...secs.map((sec) => sec.head), ...ents.map((e) => e.el)];
  $("total").textContent = total;

  // ---------- 套筒列：每個牙徑一顆，全部在最前面 ----------
  const HEX =
    '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="98,50 74,91.6 26,91.6 2,50 26,8.4 74,8.4"/></svg>';
  const sizes = [...new Set(ents.flatMap((e) => [...e.ms]))].sort(
    (x, y) => x - y,
  );
  socks.innerHTML =
    `<span class="nut">${HEX}</span>` +
    [0, ...sizes]
      .map(
        (m) =>
          `<button class="sock" type="button" data-m="${m}" aria-pressed="false" style="--s:${m ? R(2.15 + (m - 4) * 0.055) : 2.6}rem">` +
          `<span class="hex">${HEX}<span class="lab">${m ? "M" + m : "全部"}</span></span>` +
          `<span class="cnt">${m ? ents.filter((e) => e.ms.has(m)).length : total}<span class="sr"> 個部位</span></span></button>`,
      )
      .join("");
  const nut = socks.firstElementChild,
    sockEls = [...socks.querySelectorAll(".sock")];

  // ---------- 動畫的開關 ----------
  const motion =
    !!(window.gsap && window.Flip && window.DrawSVGPlugin) &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (motion) {
    gsap.registerPlugin(Flip, DrawSVGPlugin);
    root.classList.add("anim");
  }

  // ---------- 狀態：牙徑 M 與搜尋字 Q，記在網址上 ----------
  const params = new URLSearchParams(location.search),
    q = $("q"),
    none = $("none");
  let M = sizes.includes(+params.get("m")) ? +params.get("m") : 0;
  let Q = (q.value = params.get("q") || "");

  // #84 數字累加：筆數從舊的滾到新的，下面的進度條同步
  const count = { v: 0 },
    nEl = $("n"),
    fill = $("fill");
  function meter(shown) {
    $("live").textContent = `符合的有 ${shown} 個部位`;
    if (!motion) {
      nEl.textContent = shown;
      fill.style.transform = `scaleX(${shown / total})`;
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
    gsap.to(fill, {
      scaleX: shown / total,
      duration: 0.9,
      ease: "power3.out",
      overwrite: true,
    });
  }

  // #242 分段控制器：實心滑塊帶回彈滑到新選項並改變大小。這裡的滑塊是一顆黃色螺帽，用滾的過去
  let turn = 0;
  function rollNut(animate) {
    const btn = sockEls.find((el) => +el.dataset.m === M),
      hx = btn.firstElementChild;
    const x = btn.offsetLeft + hx.offsetLeft,
      y = btn.offsetTop + hx.offsetTop,
      size = hx.offsetWidth;
    sockEls.forEach((el) => el.setAttribute("aria-pressed", el === btn));
    if (!motion) {
      nut.style.cssText = `width:${size}px;height:${size}px;transform:translate(${x}px,${y}px)`;
      return;
    }
    if (animate) {
      const sixths = Math.round(
        ((x - gsap.getProperty(nut, "x")) / (Math.PI * size)) * 6,
      ); // 走多遠轉多少，停在六角對齊的角度
      turn += Math.max(-12, Math.min(12, sixths)) * 60;
      btn.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    gsap.to(nut, {
      x,
      y,
      width: size,
      height: size,
      rotation: turn,
      duration: animate ? 0.45 : 0,
      ease: "back.out(1.5)",
      overwrite: true,
    });
  }

  // #208 作品篩選重排：不符合的縮小淡出，符合的滑到新位置補上，重新出現的從小放大淡入
  function apply(animate) {
    const toks = Q.split(/\s+/).map(norm).filter(Boolean);
    let state;
    if (motion && animate) {
      Flip.killFlipsOf(movers);
      const top =
        list.getBoundingClientRect().top + scrollY - rail.offsetHeight - 12;
      if (scrollY > top) scrollTo(0, top); // 捲到後面才篩選的話，先回到清單開頭
      state = Flip.getState(movers);
    }
    let shown = 0;
    for (const sec of secs) {
      let any = false;
      for (const e of sec.ents) {
        const ok =
          (!M || e.ms.has(M)) && toks.every((tk) => e.hay.includes(tk));
        e.el.classList.toggle("gone", !ok);
        if (!ok) continue;
        any = true;
        shown++;
        for (const f of e.fs)
          f.el.classList.toggle("off", !!M && !f.ms.includes(M)); // 同部位裡不是這個牙徑的，調淡
      }
      sec.head.classList.toggle("gone", !any);
      sec.rows.classList.toggle("empty", !any);
    }
    none.hidden = shown > 0;
    meter(shown);
    const sp = new URLSearchParams();
    if (M) sp.set("m", M);
    if (Q.trim()) sp.set("q", Q.trim());
    history.replaceState(
      null,
      "",
      sp.toString() ? "?" + sp : location.pathname,
    );
    if (state)
      Flip.from(state, {
        duration: 0.6,
        ease: "power2.inOut",
        absoluteOnLeave: true,
        prune: true,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { opacity: 0, scale: 0.92 },
            { opacity: 1, scale: 1, duration: 0.45, overwrite: true },
          ),
        onLeave: (els) =>
          gsap.to(els, {
            opacity: 0,
            scale: 0.92,
            duration: 0.3,
            overwrite: true,
          }),
      });
  }

  socks.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".sock");
    if (!btn || +btn.dataset.m === M) return;
    M = +btn.dataset.m;
    rollNut(true);
    apply(true);
  });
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
    M = 0;
    Q = q.value = "";
    rollNut(true);
    apply(true);
  });
  addEventListener("resize", () => rollNut(false));

  rollNut(false);
  apply(false);

  if (!motion) {
    root.classList.remove("pre");
    return;
  }

  // #135 線條插畫逐筆描繪：先外形、再螺紋，畫完補一層淡淡的填色。清單裡的每支螺絲捲到才畫，節奏比提示詞快
  const io = new IntersectionObserver(
    (batch) => {
      let i = 0;
      for (const en of batch) {
        if (!en.isIntersecting) continue;
        io.unobserve(en.target);
        en.target.classList.add("in");
        const svg = en.target.querySelector("svg");
        if (!svg) continue;
        const delay = Math.min(i++, 14) * 0.03;
        gsap.from(svg.querySelectorAll(".s"), {
          drawSVG: "0%",
          duration: 0.5,
          stagger: 0.16,
          delay,
          ease: "power1.inOut",
        });
        gsap.from(svg.querySelector(".fl"), {
          opacity: 0,
          duration: 0.4,
          delay: delay + 0.5,
        });
      }
    },
    { rootMargin: "0px 0px -5% 0px" },
  );
  list.querySelectorAll(".f").forEach((el) => io.observe(el));

  // 標題區的進場只在一開始播；GSAP 太晚才載到、內容已經顯示的話就不補播
  if (root.classList.contains("pre")) {
    gsap
      .timeline()
      // #125 柔和上浮：由上到下，每個從下方 18px 淡入，間隔 0.14 秒
      .from(".pitch > *", {
        y: 18,
        opacity: 0,
        duration: 0.9,
        stagger: 0.14,
        ease: "power2.out",
      })
      .from(".how", { opacity: 0, duration: 0.5 }, 0.2)
      // #135 線條插畫逐筆描繪：每筆約 0.9 秒、間隔 0.32 秒，畫完補填色，標註線輕輕浮動一次
      .from(
        ".how .s",
        { drawSVG: "0%", duration: 0.9, stagger: 0.32, ease: "power1.inOut" },
        0.4,
      )
      .from(".how text", { opacity: 0, duration: 0.5, stagger: 0.32 }, 1.5)
      .from(".how .fl", { opacity: 0, duration: 0.8 }, 2.2)
      .to(
        ".how .dim, .how text",
        { y: -3, duration: 0.45, yoyo: true, repeat: 1, ease: "sine.inOut" },
        2.7,
      )
      // #88 手繪圈重點：先圈起重點，再畫底線
      .from(
        ".hl .ring",
        { drawSVG: "0%", duration: 0.7, ease: "power2.inOut" },
        0.9,
      )
      .from(
        ".hl .line",
        { drawSVG: "0%", duration: 0.4, ease: "power2.out" },
        1.6,
      )
      // #43 印章：從 2.4 倍大斜斜蓋下，略微回縮後停住，兩枚依序
      .from(
        ".stamp",
        {
          scale: 2.4,
          rotation: "-=16",
          opacity: 0,
          duration: 0.2,
          ease: "power4.in",
          stagger: 0.45,
        },
        1.9,
      )
      .to(
        ".stamp",
        { scale: 0.95, duration: 0.07, yoyo: true, repeat: 1, stagger: 0.45 },
        2.1,
      );
  }
  root.classList.remove("pre");
})();
