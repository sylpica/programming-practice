// グラフ描画（バッチ185）: chart spec を Canvas 2D へ描く。
// chart spec = { source, type:'line'|'scatter'|'bar', title, xlabel, ylabel,
//                series:[{ label, points:[[x,y],...] }], note }
// 純関数 chartCommands(spec, width, height) が描画命令列を返し、
// drawChart(canvas, spec) がそれを Canvas 2D で実行する二段構成。
// テストはピクセルではなく命令列（データ構造）で検証できる。
//
// 命令列の仕様（座標は CSS ピクセル、原点は左上）:
//   { op:"title",    text, x, y }                       タイトル（中央）
//   { op:"axis",     axis:"x"|"y", x1, y1, x2, y2 }     軸線
//   { op:"tick",     axis:"x"|"y", value, text, x, y,   目盛り（線＋ラベル）
//                    x1, y1, x2, y2 }                   x1..y2 は目盛り線
//   { op:"axisLabel", axis:"x"|"y", text, x, y }        軸ラベル
//   { op:"segment",  seriesIndex, label, x1, y1, x2, y2 } 折れ線の線分（line）
//   { op:"point",    seriesIndex, label, x, y, dataX, dataY } 点（line/scatter）
//   { op:"bar",      seriesIndex, label, category, value,
//                    x, y, width, height }              棒（bar、y は上端）
//   { op:"legend",   seriesIndex, label, x, y }         凡例ラベル
// 未知の type は line として扱わず、タイトルと軸だけの空グラフにする
// （黙って別の形に描かない）。非有限の点は系列から除外する。

export const CHART_COLORS = [
  "#197655",
  "#b3541e",
  "#2456a6",
  "#7a3e9d",
  "#a62b4a",
  "#5b6e1e",
];

const MARGIN = { left: 52, right: 16, top: 30, bottom: 38 };
const TICK_COUNT = 5;

function finitePoints(series) {
  const out = [];
  for (const s of series || [])
    for (const p of s?.points || [])
      if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
        out.push(p);
  return out;
}

// 数値範囲を [min, max] に広げる（同値・空は退化として幅を持たせる）。
function expandRange(min, max) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) {
    const lo = min - 1;
    const hi = max + 1;
    // 従来式で実際に広がる（span>0）範囲ではビット同一を守る。片側だけが
    // 丸めで潰れる場合も span>0 で座標は有限になるため従来どおり返す。
    if (lo < hi) return [lo, hi];
    // RG-1673: |v| が 2^53 帯域以上（v-1===v かつ v+1===v）では従来式が
    // [v, v] に潰れて span=0 となり、sx/sy が 0/0=NaN になる。この場合に
    // 限り |v| 比（5%）で広げる。片側が有限最大値を超える場合はその側を
    // v 自身に留める（もう片側が必ず広がるため span>0 は保たれる）。
    const v = min;
    const d = Math.abs(v) * 0.05;
    let plo = v - d;
    let phi = v + d;
    if (!Number.isFinite(plo)) plo = v;
    if (!Number.isFinite(phi)) phi = v;
    if (plo < phi) return [plo, phi];
    // 到達しない想定の保険（v===0 では従来式が広がるためここへ来ない）。
    return v > 0 ? [v / 2, v] : [v, v / 2];
  }
  const pad = (max - min) * 0.05;
  // RG-1671: pad が非有限（(max-min) がオーバーフロー）な場合、パディングを
  // 付けると範囲自体が非有限化して目盛り・座標が壊れるため、付けずに返す。
  if (!Number.isFinite(pad)) return [min, max];
  return [min - pad, max + pad];
}

function formatTick(value) {
  if (Object.is(value, -0)) value = 0;
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toPrecision(6)));
}

function ticksFor(min, max) {
  const out = [];
  const span = max - min;
  for (let i = 0; i < TICK_COUNT; i++) {
    // RG-1671: 有限な値域では従来式とビット同一に保つ。従来式の結果が
    // 非有限になる場合（span 自体がオーバーフローした場合と、span は有限
    // でも span*i がオーバーフローする span > MAX_VALUE/4 の帯域）だけ、
    // その目盛りを重み付き補間 min*(1-t)+max*t に切り替える。
    const v = min + ((max - min) * i) / (TICK_COUNT - 1);
    if (Number.isFinite(v) || !Number.isFinite(min) || !Number.isFinite(max)) {
      out.push(v);
    } else {
      const t = i / (TICK_COUNT - 1);
      out.push(min * (1 - t) + max * t);
    }
  }
  return out;
}

export function chartCommands(spec, width, height) {
  const w = Number.isFinite(width) && width > 0 ? width : 600;
  const h = Number.isFinite(height) && height > 0 ? height : 300;
  const plot = {
    left: MARGIN.left,
    right: w - MARGIN.right,
    top: MARGIN.top,
    bottom: h - MARGIN.bottom,
  };
  if (plot.right <= plot.left) plot.right = plot.left + 1;
  if (plot.bottom <= plot.top) plot.bottom = plot.top + 1;
  const commands = [];
  const type = spec?.type;
  const series = Array.isArray(spec?.series) ? spec.series : [];

  if (spec?.title)
    commands.push({ op: "title", text: String(spec.title), x: w / 2, y: 18 });

  const isBar = type === "bar";
  const known = isBar || type === "line" || type === "scatter";

  // RG-1670: line で系列の全点の x が文字列ならカテゴリ軸モードにする
  // （実 Excel の折れ線はカテゴリ軸で等間隔配置）。有限な y を持つ点が
  // 1つ以上あることが条件。文字列と数値が混在する場合は従来どおり
  // 数値軸として扱い、文字列 x の点は有限フィルタで除外される。
  const isCatLine = (() => {
    if (type !== "line") return false;
    let seen = false;
    let hasFiniteY = false;
    for (const s of series)
      for (const p of s?.points || []) {
        if (!Array.isArray(p)) continue;
        if (typeof p[0] !== "string") return false;
        seen = true;
        if (Number.isFinite(p[1])) hasFiniteY = true;
      }
    return seen && hasFiniteY;
  })();

  // 軸範囲の決定。
  let xMin = 0, xMax = 1, yMin = 0, yMax = 1;
  let categories = [];
  if (known && isBar) {
    for (const s of series)
      for (const p of s?.points || [])
        if (Array.isArray(p) && !categories.includes(p[0]))
          categories.push(p[0]);
    const ys = [];
    for (const s of series)
      for (const p of s?.points || [])
        if (Array.isArray(p) && Number.isFinite(p[1])) ys.push(p[1]);
    const lo = Math.min(0, ...ys);
    const hi = Math.max(0, ...ys);
    [yMin, yMax] = lo === hi ? [lo - 1, hi + 1] : [lo, hi];
    xMin = 0;
    xMax = Math.max(1, categories.length);
  } else if (known && isCatLine) {
    // カテゴリは出現順の一意な文字列。x 範囲はカテゴリインデックスに対する
    // expandRange(0, 件数-1)、y 範囲は有限な y の範囲を expandRange する。
    for (const s of series)
      for (const p of s?.points || [])
        if (Array.isArray(p) && !categories.includes(p[0]))
          categories.push(p[0]);
    const ys = [];
    for (const s of series)
      for (const p of s?.points || [])
        if (Array.isArray(p) && Number.isFinite(p[1])) ys.push(p[1]);
    [xMin, xMax] = expandRange(0, Math.max(0, categories.length - 1));
    [yMin, yMax] = expandRange(Math.min(...ys), Math.max(...ys));
  } else if (known) {
    const pts = finitePoints(series);
    if (pts.length) {
      [xMin, xMax] = expandRange(
        Math.min(...pts.map((p) => p[0])),
        Math.max(...pts.map((p) => p[0])),
      );
      [yMin, yMax] = expandRange(
        Math.min(...pts.map((p) => p[1])),
        Math.max(...pts.map((p) => p[1])),
      );
    }
  }
  // RG-1671: span が有限なら従来式とビット同一。非有限なら半分同士の差で
  // 分数を計算する（v=max で 1、v=min で 0 になる）。
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;
  const sx = (v) =>
    plot.left +
    (Number.isFinite(xSpan)
      ? (v - xMin) / xSpan
      : (v / 2 - xMin / 2) / (xMax / 2 - xMin / 2)) *
      (plot.right - plot.left);
  const sy = (v) =>
    plot.bottom -
    (Number.isFinite(ySpan)
      ? (v - yMin) / ySpan
      : (v / 2 - yMin / 2) / (yMax / 2 - yMin / 2)) *
      (plot.bottom - plot.top);

  commands.push(
    { op: "axis", axis: "x", x1: plot.left, y1: plot.bottom, x2: plot.right, y2: plot.bottom },
    { op: "axis", axis: "y", x1: plot.left, y1: plot.top, x2: plot.left, y2: plot.bottom },
  );

  // 目盛り: y は数値目盛り。x は bar ならカテゴリ、他は数値目盛り。
  for (const v of ticksFor(yMin, yMax)) {
    const y = sy(v);
    commands.push({
      op: "tick", axis: "y", value: v, text: formatTick(v),
      x: plot.left - 6, y, x1: plot.left - 4, y1: y, x2: plot.left, y2: y,
    });
  }
  if (isBar) {
    const band = (plot.right - plot.left) / Math.max(1, categories.length);
    categories.forEach((c, i) => {
      const x = plot.left + band * (i + 0.5);
      commands.push({
        op: "tick", axis: "x", value: c, text: String(c),
        x, y: plot.bottom + 16, x1: x, y1: plot.bottom, x2: x, y2: plot.bottom + 4,
      });
    });
  } else if (isCatLine) {
    // RG-1670: bar と同じ形式の tick 命令で、位置はカテゴリインデックス位置。
    categories.forEach((c, i) => {
      const x = sx(i);
      commands.push({
        op: "tick", axis: "x", value: c, text: String(c),
        x, y: plot.bottom + 16, x1: x, y1: plot.bottom, x2: x, y2: plot.bottom + 4,
      });
    });
  } else {
    for (const v of ticksFor(xMin, xMax)) {
      const x = sx(v);
      commands.push({
        op: "tick", axis: "x", value: v, text: formatTick(v),
        x, y: plot.bottom + 16, x1: x, y1: plot.bottom, x2: x, y2: plot.bottom + 4,
      });
    }
  }

  if (spec?.xlabel)
    commands.push({
      op: "axisLabel", axis: "x", text: String(spec.xlabel),
      x: (plot.left + plot.right) / 2, y: h - 6,
    });
  if (spec?.ylabel)
    commands.push({
      op: "axisLabel", axis: "y", text: String(spec.ylabel),
      x: 14, y: (plot.top + plot.bottom) / 2,
    });

  if (known && isBar) {
    const band = (plot.right - plot.left) / Math.max(1, categories.length);
    const n = Math.max(1, series.length);
    const barW = (band * 0.7) / n;
    series.forEach((s, si) => {
      for (const p of s?.points || []) {
        if (!Array.isArray(p) || !Number.isFinite(p[1])) continue;
        const ci = categories.indexOf(p[0]);
        if (ci < 0) continue;
        const x = plot.left + band * ci + band * 0.15 + barW * si;
        const yTop = sy(Math.max(0, p[1]));
        const yBase = sy(Math.min(0, p[1]));
        commands.push({
          op: "bar", seriesIndex: si, label: s?.label ?? null,
          category: p[0], value: p[1],
          x, y: yTop, width: barW, height: Math.max(0, yBase - yTop),
        });
      }
    });
  } else if (known) {
    series.forEach((s, si) => {
      // RG-1670: カテゴリ line では x をカテゴリインデックス位置に写し、
      // dataX には元のカテゴリ文字列を保持する。数値モードでは従来どおり。
      const entries = [];
      for (const p of s?.points || []) {
        if (!Array.isArray(p) || !Number.isFinite(p[1])) continue;
        if (isCatLine) {
          if (typeof p[0] !== "string") continue;
          entries.push({ xv: categories.indexOf(p[0]), yv: p[1], dataX: p[0] });
        } else {
          if (!Number.isFinite(p[0])) continue;
          entries.push({ xv: p[0], yv: p[1], dataX: p[0] });
        }
      }
      if (type === "line")
        for (let i = 1; i < entries.length; i++)
          commands.push({
            op: "segment", seriesIndex: si, label: s?.label ?? null,
            x1: sx(entries[i - 1].xv), y1: sy(entries[i - 1].yv),
            x2: sx(entries[i].xv), y2: sy(entries[i].yv),
          });
      for (const e of entries)
        commands.push({
          op: "point", seriesIndex: si, label: s?.label ?? null,
          x: sx(e.xv), y: sy(e.yv), dataX: e.dataX, dataY: e.yv,
        });
    });
  }

  // 凡例はラベルを持つ系列が2つ以上あるときだけ出す。
  const labeled = series
    .map((s, si) => ({ s, si }))
    .filter(({ s }) => s?.label != null);
  if (labeled.length >= 2)
    labeled.forEach(({ s, si }, i) =>
      commands.push({
        op: "legend", seriesIndex: si, label: String(s.label),
        x: plot.left + i * 110, y: 18,
      }),
    );

  return commands;
}

export function drawChart(canvas, spec) {
  if (!canvas || typeof canvas.getContext !== "function") return [];
  const dpr =
    typeof globalThis !== "undefined" && globalThis.devicePixelRatio
      ? globalThis.devicePixelRatio
      : 1;
  const cssWidth = canvas.clientWidth || canvas.width || 600;
  const cssHeight = canvas.clientHeight || canvas.height || 300;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  const commands = chartCommands(spec, cssWidth, cssHeight);
  const ctx = canvas.getContext("2d");
  if (!ctx) return commands;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  ctx.font = "11px sans-serif";
  for (const c of commands) {
    const color = CHART_COLORS[(c.seriesIndex ?? 0) % CHART_COLORS.length];
    if (c.op === "title") {
      ctx.fillStyle = "#222";
      ctx.textAlign = "center";
      ctx.fillText(c.text, c.x, c.y);
    } else if (c.op === "axis") {
      ctx.strokeStyle = "#888";
      ctx.beginPath();
      ctx.moveTo(c.x1, c.y1);
      ctx.lineTo(c.x2, c.y2);
      ctx.stroke();
    } else if (c.op === "tick") {
      ctx.strokeStyle = "#888";
      ctx.beginPath();
      ctx.moveTo(c.x1, c.y1);
      ctx.lineTo(c.x2, c.y2);
      ctx.stroke();
      ctx.fillStyle = "#444";
      ctx.textAlign = c.axis === "y" ? "right" : "center";
      ctx.fillText(c.text, c.x, c.axis === "y" ? c.y + 3 : c.y);
    } else if (c.op === "axisLabel") {
      ctx.fillStyle = "#444";
      if (c.axis === "y") {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = "center";
        ctx.fillText(c.text, 0, 0);
        ctx.restore();
      } else {
        ctx.textAlign = "center";
        ctx.fillText(c.text, c.x, c.y);
      }
    } else if (c.op === "segment") {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(c.x1, c.y1);
      ctx.lineTo(c.x2, c.y2);
      ctx.stroke();
    } else if (c.op === "point") {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.op === "bar") {
      ctx.fillStyle = color;
      ctx.fillRect(c.x, c.y, c.width, c.height);
    } else if (c.op === "legend") {
      ctx.fillStyle = color;
      ctx.fillRect(c.x, c.y - 8, 10, 3);
      ctx.fillStyle = "#222";
      ctx.textAlign = "left";
      ctx.fillText(c.label, c.x + 14, c.y);
    }
  }
  return commands;
}
