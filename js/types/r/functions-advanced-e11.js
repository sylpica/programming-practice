// EXP3-Y1：R リスト／data.frame 値モデル＋複素数値モデルで開く関数群。
// リストを返す関数（qr 系・determinant・split 等）、属性系（attr／
// attributes／structure 等）、splines の属性付き基底、MASS の
// fractions／kde2d、制御リスト、最小二乗フィッタ（lm.fit 等）を扱う。
// 意味論は実 R 4.3.3 の実測と一次資料（R 本体の Fortran ソース
// dqrdc2／dqrsl、qr.R）で裁定した。照合根拠は docs/audit/EXP3-Y1.md。
// 本ファイルは r/index.js を import しない（循環回避）。共有は H 経由。

import { builtins as mathBuiltins } from "./functions-advanced-math.js";

const isDf = (v) => v?.kind === "data.frame";

function fail(ctx, msg) {
  ctx.api.fail(msg, ctx.node);
}
function warn(ctx, text) {
  if (typeof ctx.api.note === "function")
    ctx.api.note(ctx.s, ctx.node, text, "warning");
}

// ---- 引数照合（functions-advanced-data.js の bindArgs を複製）
function bindArgs(ctx, formals, opts = {}) {
  const { args, vals, api, node, H } = ctx;
  const dots = !!opts.dots;
  const nameOnly = new Set(opts.nameOnly ?? []);
  const positionalFormals = formals.filter((f) => !nameOnly.has(f));
  const showV = (v) => H.show(v);
  // FIX58-R（R15-05 付随）：未使用引数が複数ある場合は実 R 4.3.3
  // どおり全件を列挙する（unused arguments (a, b = 1)）。従来は
  // 最初の1件だけで停止していたため、収集してから最後に判定する。
  const unusedList = [];
  const unusedFail = (a, v) => {
    unusedList.push([a, v]);
  };
  const flushUnused = () => {
    if (!unusedList.length) return;
    const show1 = ([a, v]) =>
      a.argName ? `${a.argName} = ${showV(v)}` : `${showV(v)}`;
    if (unusedList.length === 1)
      api.fail(`unused argument (${show1(unusedList[0])})`, node);
    api.fail(`unused arguments (${unusedList.map(show1).join(", ")})`, node);
  };
  const seenExact = new Set();
  for (const a of args) {
    if (a.argName && formals.includes(a.argName)) {
      if (seenExact.has(a.argName))
        api.fail(
          `formal argument "${a.argName}" matched by multiple actual arguments`,
          node,
        );
      seenExact.add(a.argName);
    }
  }
  const result = new Map();
  const dotList = [];
  const used = new Set();
  args.forEach((a, i) => {
    if (a.argName && formals.includes(a.argName)) {
      result.set(a.argName, { present: true, value: vals[i], node: a });
      used.add(i);
    }
  });
  args.forEach((a, i) => {
    if (!a.argName || used.has(i)) return;
    const cand = formals.filter(
      (f) => f.startsWith(a.argName) && !result.has(f),
    );
    if (cand.length === 1 && !nameOnly.has(cand[0])) {
      result.set(cand[0], { present: true, value: vals[i], node: a });
      used.add(i);
    } else if (cand.length > 1)
      api.fail(`argument ${i + 1} matches multiple formal arguments`, node);
  });
  let fi = 0;
  args.forEach((a, i) => {
    if (a.argName || used.has(i)) return;
    while (fi < positionalFormals.length && result.has(positionalFormals[fi]))
      fi++;
    if (fi < positionalFormals.length) {
      result.set(positionalFormals[fi], {
        present: true,
        value: vals[i],
        node: a,
      });
      used.add(i);
      fi++;
    }
  });
  args.forEach((a, i) => {
    if (used.has(i)) return;
    if (dots) dotList.push({ name: a.argName ?? null, value: vals[i], node: a });
    else unusedFail(a, vals[i]);
  });
  flushUnused();
  return {
    has: (n) => result.has(n),
    val: (n) => result.get(n)?.value,
    nodeOf: (n) => result.get(n)?.node,
    req: (n) => {
      if (!result.has(n))
        api.fail(`argument "${n}" is missing, with no default`, node);
      return result.get(n).value;
    },
    dots: dotList,
  };
}

// ---- 小物
const isMat = (ctx, v) => ctx.H.isMat(v);
// 行列・ベクトル入力を {a（列優先）, n, p, isMat} に正規化する
function asMatInput(ctx, v) {
  const H = ctx.H;
  if (isDf(v)) fail(ctx, "データフレームは対象外です");
  if (H.isMat(v)) return { a: [...v], n: v.dim[0], p: v.dim[1], mat: v };
  const els = H.vec(v);
  return { a: [...els], n: els.length, p: 1, mat: null };
}
function scalarNum(ctx, v, what) {
  const H = ctx.H;
  const els = H.vec(v);
  if (els.length !== 1 || typeof els[0] !== "number" || H.isNA(els[0]))
    fail(ctx, `${what} は長さ1の数値でなければなりません`);
  return els[0];
}
function asLogical(ctx, v) {
  const H = ctx.H;
  const els = H.vec(v);
  if (!els.length) return null;
  const el = els[0];
  if (H.isNA(el)) return H.NA;
  if (typeof el === "boolean") return el;
  if (typeof el === "number") return el !== 0;
  fail(ctx, "argument is not interpretable as logical");
}

// ================= QR（LINPACK dqrdc2／dqrsl の忠実移植） =================
// 一次資料：R 本体 src/appl/dqrdc2.f（Ross Ihaka／BDR 改訂版）と
// dqrsl（LINPACK）、ラッパーは src/library/base/R/qr.R。
// 行列は列優先平坦配列（要素 (i,j) は a[j*n+i]、0 始まり）で扱う。
function dnrm2(n, x, off = 0) {
  if (n <= 0) return 0;
  if (n === 1) return Math.abs(x[off]);
  let scale = 0,
    ssq = 1;
  for (let ix = 0; ix < n; ix++) {
    const ax = Math.abs(x[off + ix]);
    if (ax !== 0) {
      if (scale < ax) {
        const r = scale / ax;
        ssq = 1 + ssq * r * r;
        scale = ax;
      } else {
        const r = ax / scale;
        ssq += r * r;
      }
    }
  }
  return scale * Math.sqrt(ssq);
}
const ddot = (n, x, xoff, y, yoff) => {
  let s = 0;
  for (let i = 0; i < n; i++) s += x[xoff + i] * y[yoff + i];
  return s;
};
const daxpy = (n, a, x, xoff, y, yoff) => {
  for (let i = 0; i < n; i++) y[yoff + i] += a * x[xoff + i];
};

function dqrdc2(input, n, p, tol) {
  const x = [...input];
  const qraux = new Array(p).fill(0);
  const jpvt = Array.from({ length: p }, (_, j) => j + 1);
  const w1 = new Array(p).fill(0),
    w2 = new Array(p).fill(0);
  const at = (i, j) => x[j * n + i];
  const set = (i, j, v) => (x[j * n + i] = v);
  if (n > 0) {
    for (let j = 0; j < p; j++) {
      qraux[j] = dnrm2(n, x, j * n);
      w1[j] = qraux[j];
      w2[j] = qraux[j];
      if (w2[j] === 0) w2[j] = 1;
    }
  }
  const lup = Math.min(n, p);
  let k = p + 1;
  for (let l = 1; l <= lup; l++) {
    // ノルムが tol×（元のノルム）未満に落ちた列を右端へ回転させる
    for (;;) {
      if (l >= k || qraux[l - 1] >= w2[l - 1] * tol) break;
      for (let i = 0; i < n; i++) {
        const t = at(i, l - 1);
        for (let j = l + 1; j <= p; j++) set(i, j - 2, at(i, j - 1));
        set(i, p - 1, t);
      }
      const i0 = jpvt[l - 1],
        t = qraux[l - 1],
        tt = w1[l - 1],
        ttt = w2[l - 1];
      for (let j = l + 1; j <= p; j++) {
        jpvt[j - 2] = jpvt[j - 1];
        qraux[j - 2] = qraux[j - 1];
        w1[j - 2] = w1[j - 1];
        w2[j - 2] = w2[j - 1];
      }
      jpvt[p - 1] = i0;
      qraux[p - 1] = t;
      w1[p - 1] = tt;
      w2[p - 1] = ttt;
      k = k - 1;
    }
    if (l !== n) {
      let nrmxl = dnrm2(n - l + 1, x, (l - 1) * n + (l - 1));
      if (nrmxl !== 0) {
        if (at(l - 1, l - 1) !== 0)
          nrmxl = Math.sign(at(l - 1, l - 1)) * nrmxl;
        for (let i = l - 1; i < n; i++)
          set(i, l - 1, at(i, l - 1) / nrmxl);
        set(l - 1, l - 1, 1 + at(l - 1, l - 1));
        if (p >= l + 1) {
          for (let j = l + 1; j <= p; j++) {
            const t =
              -ddot(
                n - l + 1,
                x,
                (l - 1) * n + (l - 1),
                x,
                (j - 1) * n + (l - 1),
              ) / at(l - 1, l - 1);
            daxpy(
              n - l + 1,
              t,
              x,
              (l - 1) * n + (l - 1),
              x,
              (j - 1) * n + (l - 1),
            );
            if (qraux[j - 1] !== 0) {
              let tt2 = 1 - (Math.abs(at(l - 1, j - 1)) / qraux[j - 1]) ** 2;
              tt2 = Math.max(tt2, 0);
              if (Math.abs(tt2) >= 1e-6) {
                qraux[j - 1] = qraux[j - 1] * Math.sqrt(tt2);
              } else {
                qraux[j - 1] = dnrm2(n - l, x, (j - 1) * n + l);
                w1[j - 1] = qraux[j - 1];
              }
            }
          }
        }
        qraux[l - 1] = at(l - 1, l - 1);
        set(l - 1, l - 1, -nrmxl);
      }
    }
  }
  k = Math.min(k - 1, n);
  return { qr: x, rank: k, qraux, pivot: jpvt };
}

// dqrsl：job の10進桁で計算対象を決める（LINPACK 原典どおり）。
// x は呼び出しごとにコピーされた qr 行列（n 行 p 列、列優先）。
function dqrsl(x, n, k, qraux, y, job) {
  const cqy = Math.floor(job / 10000) !== 0;
  const cqty = job % 10000 !== 0;
  const cb = Math.floor((job % 1000) / 100) !== 0;
  const cr = Math.floor((job % 100) / 10) !== 0;
  const cxb = job % 10 !== 0;
  let info = 0;
  const ju = Math.min(k, n - 1);
  const out = {};
  const applyH = (j, v) => {
    const diag = x[j * n + j];
    x[j * n + j] = qraux[j];
    const t = -ddot(n - j, x, j * n + j, v, j) / x[j * n + j];
    daxpy(n - j, t, x, j * n + j, v, j);
    x[j * n + j] = diag;
  };
  if (ju === 0) {
    if (cqy) out.qy = [...y];
    if (cqty) out.qty = [...y];
    if (cxb) out.xb = [...y];
    if (cb) {
      if (x[0] === 0) info = 1;
      else out.b = [y[0] / x[0]];
    }
    if (cr) out.rsd = y.map((v, i) => (i === 0 ? 0 : v));
    out.info = info;
    return out;
  }
  let qty;
  if (cqy) out.qy = [...y];
  if (cqty || cb || cr || cxb) qty = [...y];
  if (cqy)
    for (let jj = 1; jj <= ju; jj++) {
      const j = ju - jj;
      if (qraux[j] !== 0) applyH(j, out.qy);
    }
  if (qty) {
    for (let j = 0; j < ju; j++) if (qraux[j] !== 0) applyH(j, qty);
    if (cqty) out.qty = qty;
  }
  let b, rsd, xb;
  if (cb) b = qty.slice(0, k);
  if (cxb) {
    xb = new Array(n).fill(0);
    for (let i = 0; i < k; i++) xb[i] = qty[i];
  }
  if (cr) {
    rsd = new Array(n).fill(0);
    for (let i = k; i < n; i++) rsd[i] = qty[i];
  }
  if (cb) {
    for (let jj = 1; jj <= k; jj++) {
      const j = k - jj;
      if (x[j * n + j] === 0) {
        info = j + 1;
        break;
      }
      b[j] = b[j] / x[j * n + j];
      if (j !== 0) daxpy(j, -b[j], x, j * n, b, 0);
    }
    out.b = b;
  }
  if (cr || cxb) {
    for (let jj = 1; jj <= ju; jj++) {
      const j = ju - jj;
      if (qraux[j] === 0) continue;
      if (cr) applyH(j, rsd);
      if (cxb) applyH(j, xb);
    }
    if (cr) out.rsd = rsd;
    if (cxb) out.xb = xb;
  }
  out.info = info;
  return out;
}

// qr オブジェクト（r-list）→ 内部表現 {qr, rank, qraux, pivot, n, p}
function qrParts(ctx, v) {
  const H = ctx.H;
  if (!H.isList(v) || !H.classOf(v)?.includes("qr"))
    fail(ctx, "first argument must be a QR decomposition");
  const get = (nm) => {
    const nmArr = H.listNames(v);
    const at = nmArr ? nmArr.indexOf(nm) : -1;
    return at >= 0 ? v.items[at] : undefined;
  };
  const qrMat = get("qr");
  if (!H.isMat(qrMat)) fail(ctx, "first argument must be a QR decomposition");
  return {
    qr: [...qrMat],
    rank: H.vec(get("rank"))[0],
    qraux: [...H.vec(get("qraux"))],
    pivot: H.vec(get("pivot")).map((x) => Math.trunc(x)),
    n: qrMat.dim[0],
    p: qrMat.dim[1],
    mat: qrMat,
  };
}
function isQrObj(ctx, v) {
  const H = ctx.H;
  return H.isList(v) && (H.classOf(v)?.includes("qr") ?? false);
}
// y 引数（ベクトルまたは行列）を列ごとに dqrsl へ通す
function dqrApply(ctx, q, y, job, key, kOverride) {
  const H = ctx.H;
  const k = kOverride ?? q.rank;
  const yIsMat = H.isMat(y);
  const ny = yIsMat ? y.dim[1] : 1;
  const cols = [];
  for (let c = 0; c < ny; c++) {
    const col = yIsMat
      ? y.slice(c * q.n, (c + 1) * q.n)
      : [...H.vec(y)];
    if (col.length !== q.n)
      fail(ctx, "'qr' and 'y' must have the same number of rows");
    const r = dqrsl([...q.qr], q.n, k, q.qraux, col, job);
    cols.push(r[key]);
  }
  if (yIsMat) {
    const out = cols.flat();
    const dn = H.matDimnames(y);
    return H.matOf(out, [q.n, ny], dn[0] || dn[1] ? dn : null);
  }
  return cols[0];
}

// parallel::splitIndices（実 R 4.3.3 のソースどおり：fuzz つき breaks で
// cut して split。結果リストの名前は NULL に落とされる）
const splitIndicesFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["nx", "ncl"]);
  const nx = Math.trunc(scalarNum(ctx, b.req("nx"), "'nx'"));
  const ncl = Math.trunc(scalarNum(ctx, b.req("ncl"), "'ncl'"));
  const idx = Array.from({ length: Math.max(nx, 0) }, (_, k) => k + 1);
  if (ncl === 0) return H.listOf([], null);
  if (ncl === 1 || nx === 1) return H.listOf([idx], null);
  const fuzz = Math.min((nx - 1) / 1000, (0.4 * nx) / ncl);
  const from = 1 - fuzz,
    to = nx + fuzz;
  const breaks = Array.from(
    { length: ncl + 1 },
    (_, k) => from + ((to - from) * k) / ncl,
  );
  const bins = Array.from({ length: ncl }, () => []);
  for (const v of idx) {
    for (let k = 0; k < ncl; k++) {
      if (v > breaks[k] && v <= breaks[k + 1]) {
        bins[k].push(v);
        break;
      }
    }
  }
  return H.listOf(bins, null);
};
const qrFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "tol", "LAPACK"], { dots: true });
  const x = b.req("x");
  // FIX53-R（D-R10-7c）：qr(NULL) は実 R 4.3.3 どおり型エラー。
  if (x === null) fail(ctx, "'data' must be of a vector type, was 'NULL'");
  if (H.isCxVec(x)) fail(ctx, "複素数行列の QR 分解（LAPACK 経路）は未対応です");
  if (isDf(x)) fail(ctx, "'x' must be a matrix");
  const m = asMatInput(ctx, x);
  if (m.a.some((v) => typeof v !== "number" && typeof v !== "boolean"))
    fail(ctx, "'x' must be a numeric matrix");
  const tol = b.has("tol") ? scalarNum(ctx, b.val("tol"), "'tol'") : 1e-7;
  if (b.has("LAPACK") && asLogical(ctx, b.val("LAPACK")) === true)
    fail(ctx, "LAPACK = TRUE の QR 分解は未対応です（LINPACK 経路のみ対応）");
  const z = dqrdc2(
    m.a.map((v) => (typeof v === "boolean" ? Number(v) : v)),
    m.n,
    m.p,
    tol,
  );
  // qr.default：結果行列の列名は元の列名を pivot で並べ替えたもの、
  // 行名はそのまま（qr.R の一次資料どおり）。
  const dn = m.mat ? H.matDimnames(m.mat) : [null, null];
  const cn = dn[1] ? z.pivot.map((pi) => dn[1][pi - 1]) : null;
  const qrMat = H.matOf(z.qr, [m.n, m.p], [dn[0], cn]);
  return H.listOf(
    [qrMat, z.rank, z.qraux, z.pivot],
    ["qr", "rank", "qraux", "pivot"],
    ["qr"],
  );
};
const isQrFn = (ctx) => {
  const b = bindArgs(ctx, ["x"]);
  return isQrObj(ctx, b.req("x"));
};
function qrCoefImpl(ctx, q, y) {
  const H = ctx.H;
  const p = q.p,
    k = q.rank;
  const yIsMat = H.isMat(y);
  const ny = yIsMat ? y.dim[1] : 1;
  const coef = new Array(p * ny).fill(H.NA);
  if (k > 0) {
    for (let c = 0; c < ny; c++) {
      const col = yIsMat
        ? y.slice(c * q.n, (c + 1) * q.n)
        : [...H.vec(y)];
      if (col.length !== q.n)
        fail(ctx, "'qr' and 'y' must have the same number of rows");
      const r = dqrsl([...q.qr], q.n, k, q.qraux, col, 100);
      if (r.info) fail(ctx, "exact singularity in 'qr.coef'");
      if (k < p) {
        for (let j = 0; j < k; j++) coef[c * p + (q.pivot[j] - 1)] = r.b[j];
      } else {
        for (let j = 0; j < p; j++) coef[c * p + j] = r.b[j];
      }
    }
  }
  if (yIsMat) {
    // 係数行列の行名は qr 行列の列名（pivot 済み）を元の並びへ戻したもの
    const qdn = H.matDimnames(q.mat);
    let rowNames = null;
    if (qdn[1]) {
      rowNames = new Array(p);
      const pivotted = k < p || q.pivot.some((v, i) => v !== i + 1);
      if (pivotted) q.pivot.forEach((pi, j) => (rowNames[pi - 1] = qdn[1][j]));
      else rowNames = [...qdn[1]];
    }
    const ydn = H.matDimnames(y);
    return H.matOf(coef, [p, ny], [rowNames, ydn[1]]);
  }
  const qdn = H.matDimnames(q.mat);
  if (qdn[1]) {
    const names = new Array(p).fill(null);
    const pivotted = k < p || q.pivot.some((v, i) => v !== i + 1);
    if (pivotted) q.pivot.forEach((pi, j) => (names[pi - 1] = qdn[1][j]));
    else qdn[1].forEach((nm, j) => (names[j] = nm));
    return H.withNames(coef, names);
  }
  return coef;
}
const qrCoefFn = (ctx) => {
  const b = bindArgs(ctx, ["qr", "y"]);
  const q = qrParts(ctx, b.req("qr"));
  return qrCoefImpl(ctx, q, b.req("y"));
};
const qrQtyFn = (ctx) => {
  const b = bindArgs(ctx, ["qr", "y"]);
  const q = qrParts(ctx, b.req("qr"));
  return dqrApply(ctx, q, b.req("y"), 1000, "qty");
};
const qrQyFn = (ctx) => {
  const b = bindArgs(ctx, ["qr", "y"]);
  const q = qrParts(ctx, b.req("qr"));
  return dqrApply(ctx, q, b.req("y"), 10000, "qy");
};
const qrResidFn = (ctx) => {
  const b = bindArgs(ctx, ["qr", "y"]);
  const q = qrParts(ctx, b.req("qr"));
  const y = b.req("y");
  if (q.rank === 0) return y;
  return dqrApply(ctx, q, y, 10, "rsd");
};
const qrFittedFn = (ctx) => {
  const b = bindArgs(ctx, ["qr", "y", "k"]);
  const q = qrParts(ctx, b.req("qr"));
  const k = b.has("k") ? scalarNum(ctx, b.val("k"), "'k'") : q.rank;
  if (k > q.rank) fail(ctx, "'k' is too large");
  return dqrApply(ctx, q, b.req("y"), 1, "xb", k);
};
const qrRFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["qr", "complete"]);
  const q = qrParts(ctx, b.req("qr"));
  const complete = b.has("complete")
    ? asLogical(ctx, b.val("complete")) === true
    : false;
  const rows = complete ? q.n : Math.min(q.n, q.p);
  const a = new Array(rows * q.p).fill(0);
  for (let j = 0; j < q.p; j++)
    for (let i = 0; i < rows; i++)
      a[j * rows + i] = i <= j ? q.qr[j * q.n + i] : 0;
  const dn = H.matDimnames(q.mat);
  return H.matOf(a, [rows, q.p], [
    dn[0] ? dn[0].slice(0, rows) : null,
    dn[1],
  ]);
};
const qrQFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["qr", "complete", "Dvec"]);
  const q = qrParts(ctx, b.req("qr"));
  const complete = b.has("complete")
    ? asLogical(ctx, b.val("complete")) === true
    : false;
  const ncols = complete ? q.n : Math.min(q.n, q.p);
  let dvec = Array.from({ length: ncols }, () => 1);
  if (b.has("Dvec")) {
    const dv = H.vec(b.val("Dvec"));
    dvec = Array.from({ length: ncols }, (_, i) => dv[i % dv.length]);
  }
  const D = new Array(q.n * ncols).fill(0);
  for (let j = 0; j < ncols; j++) D[j * q.n + j] = dvec[j];
  const Dm = H.matOf(D, [q.n, ncols]);
  return dqrApply(ctx, q, Dm, 10000, "qy");
};
const qrXFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["qr", "complete", "ncol"]);
  const q = qrParts(ctx, b.req("qr"));
  const complete = b.has("complete")
    ? asLogical(ctx, b.val("complete")) === true
    : false;
  // qr.R(complete = TRUE)
  const Rfull = (() => {
    const a = new Array(q.n * q.p).fill(0);
    for (let j = 0; j < q.p; j++)
      for (let i = 0; i < q.n; i++)
        a[j * q.n + i] = i <= j ? q.qr[j * q.n + i] : 0;
    const dn = H.matDimnames(q.mat);
    return H.matOf(a, [q.n, q.p], dn);
  })();
  let ncol = b.has("ncol")
    ? scalarNum(ctx, b.val("ncol"), "'ncol'")
    : complete
      ? q.n
      : Math.min(q.n, q.p);
  const pivoted = q.pivot.some((v, i) => v !== i + 1);
  if (pivoted && ncol < q.pivot.length)
    fail(ctx, "need larger value of 'ncol' as pivoting occurred");
  let Rm = Rfull;
  if (ncol < q.p) {
    Rm = H.matOf(Rfull.slice(0, ncol * q.n), [q.n, ncol], [
      H.matDimnames(Rfull)[0],
      H.matDimnames(Rfull)[1]?.slice(0, ncol) ?? null,
    ]);
  } else if (ncol > q.p) {
    const a = new Array(q.n * ncol).fill(0);
    for (let j = 0; j < q.p; j++)
      for (let i = 0; i < q.n; i++) a[j * q.n + i] = Rfull[j * q.n + i];
    for (let j = q.p; j < ncol; j++) a[j * q.n + j] = 1;
    Rm = H.matOf(a, [q.n, ncol]);
  }
  let res = dqrApply(ctx, q, Rm, 10000, "qy");
  if (pivoted) {
    const a = [...res];
    const dn = H.matDimnames(res);
    const cn = dn[1] ? [...dn[1]] : null;
    q.pivot.forEach((pi, j) => {
      for (let i = 0; i < q.n; i++) a[(pi - 1) * q.n + i] = res[j * q.n + i];
      if (cn) cn[pi - 1] = dn[1][j];
    });
    res = H.matOf(a, [q.n, res.dim[1]], [dn[0], cn]);
  }
  return res;
};
function solveQrCore(ctx, qrObj, rhs) {
  const q = qrParts(ctx, qrObj);
  if (q.n !== q.p) fail(ctx, "only square matrices can be inverted");
  if (q.rank < q.n) fail(ctx, "singular matrix 'a' in 'solve'");
  if (rhs === null || rhs === undefined) {
    const I = new Array(q.n * q.n).fill(0);
    for (let j = 0; j < q.n; j++) I[j * q.n + j] = 1;
    return qrCoefImpl(ctx, q, ctx.H.matOf(I, [q.n, q.n]));
  }
  return qrCoefImpl(ctx, q, rhs);
}
const solveQrFn = (ctx) => {
  const b = bindArgs(ctx, ["a", "b"], { dots: true });
  return solveQrCore(ctx, b.req("a"), b.has("b") ? b.val("b") : null);
};

// ================= determinant（LAPACK dgetrf 相当の LU） =================
function luDeterminant(ctx, m, logarithm) {
  const n = m.n;
  const a = [...m.a];
  const at = (i, j) => a[j * n + i];
  const set = (i, j, v) => (a[j * n + i] = v);
  let sign = 1;
  for (let k = 0; k < n; k++) {
    let piv = k,
      max = Math.abs(at(k, k));
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(at(i, k));
      if (v > max) {
        max = v;
        piv = i;
      }
    }
    if (piv !== k) {
      for (let j = 0; j < n; j++) {
        const t = at(k, j);
        set(k, j, at(piv, j));
        set(piv, j, t);
      }
      sign = -sign;
    }
    const d = at(k, k);
    if (d !== 0)
      for (let i = k + 1; i < n; i++) {
        const f = at(i, k) / d;
        set(i, k, f);
        for (let j = k + 1; j < n; j++) set(i, j, at(i, j) - f * at(k, j));
      }
  }
  let logabs = 0,
    s = sign,
    zero = false;
  for (let i = 0; i < n; i++) {
    const d = at(i, i);
    if (d === 0) zero = true;
    if (d < 0) s = -s;
    logabs += Math.log(Math.abs(d));
  }
  // 実 R 実測：特異行列では sign は +1、modulus は log で -Inf／線形で 0。
  if (zero) return { modulus: logarithm ? -Infinity : 0, sign: 1 };
  return { modulus: logarithm ? logabs : Math.exp(logabs), sign: s };
}
// FIX58-R（R15-01）：determinant は UseMethod ディスパッチであり、
// 2次元行列でない x にはメソッドが無く、実 R 4.3.3 は
// "no applicable method for 'determinant' applied to an object of
// class ..." で停止する。従来は asMatInput がベクトルを n×1 行列に
// 読み替えて長さ1数値に値（行列式1）を捏造していた。ディスパッチ
// エラーのクラス表記は UseMethod の暗黙クラス（数値ベクトルは
// c('double', 'numeric')、1次元配列は 'array' を前置）で組み立てる。
function detDispatchClass(ctx, v) {
  const H = ctx.H;
  const fmt = (parts) =>
    parts.length === 1
      ? `"${parts[0]}"`
      : `"c(${parts.map((s) => `'${s}'`).join(", ")})"`;
  if (v === null || v === undefined) return '"NULL"';
  if (Array.isArray(v.cls) && v.cls.length) return fmt(v.cls);
  if (isDf(v)) return '"data.frame"';
  if (H.isList(v)) return '"list"';
  let base;
  if (H.isCxVec(v) || (Array.isArray(v) && v.some((e) => H.isCxEl(e))))
    base = ["complex"];
  else if (Array.isArray(v)) {
    if (v.length === 0)
      base =
        v.ctype === "character"
          ? ["character"]
          : v.ctype === "logical"
            ? ["logical"]
            : ["double", "numeric"];
    else if (v.some((e) => typeof e === "string")) base = ["character"];
    else if (v.some((e) => typeof e === "number")) base = ["double", "numeric"];
    else base = ["logical"];
  } else if (H.isNA(v)) base = ["logical"];
  else if (typeof v === "string") base = ["character"];
  else if (typeof v === "number") base = ["double", "numeric"];
  else if (typeof v === "boolean") base = ["logical"];
  else base = ["double", "numeric"];
  if (H.isMat(v) && v.dim.length === 1) base = ["array", ...base];
  return fmt(base);
}
const determinantFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "logarithm"], { dots: true });
  const x = b.req("x");
  if (!(H.isMat(x) && x.dim.length === 2))
    fail(
      ctx,
      `no applicable method for 'determinant' applied to an object of class ${detDispatchClass(ctx, x)}`,
    );
  const m = asMatInput(ctx, x);
  if (m.n !== m.p) fail(ctx, "'x' must be a square matrix");
  if (m.a.some((v) => typeof v !== "number" && typeof v !== "boolean"))
    fail(ctx, "'x' must be a numeric matrix");
  const logarithm = b.has("logarithm")
    ? asLogical(ctx, b.val("logarithm")) === true
    : true;
  const det = luDeterminant(
    ctx,
    { a: m.a.map((v) => (typeof v === "boolean" ? Number(v) : v)), n: m.n },
    logarithm,
  );
  const modulus = [det.modulus];
  modulus.attrs = { logarithm };
  return H.listOf([modulus, det.sign], ["modulus", "sign"], ["det"]);
};

// ================= 複素数 =================
// as.complex の文字列パース（実 R の書式：a+bi／a-bi／bi／a、空白なし）
function parseCxString(ctx, s) {
  const H = ctx.H;
  const t = s.trim();
  if (t === "NA" || t === "NA_complex_") return H.NA;
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)?(?:([+-])(?:(\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)?i)?$/.exec(t);
  if (!m || (m[1] === undefined && m[2] === undefined)) return undefined;
  if (m[2] === undefined) {
    // 実数だけ、または "3i" の形（m[1] に係数が入り i が末尾）
    if (t.endsWith("i")) {
      const coef = t.slice(0, -1);
      const v = coef === "" || coef === "+" ? 1 : coef === "-" ? -1 : Number(coef);
      return Number.isNaN(v) ? undefined : H.cxOf(0, v);
    }
    const v = Number(m[1]);
    return Number.isNaN(v) ? undefined : H.cxOf(v, 0);
  }
  const re = Number(m[1] ?? 0);
  const im = (m[2] === "-" ? -1 : 1) * (m[3] === undefined ? 1 : Number(m[3]));
  if (Number.isNaN(re) || Number.isNaN(im)) return undefined;
  return H.cxOf(re, im);
}
function toCxVec(ctx, x, who) {
  const H = ctx.H;
  if (isDf(x))
    fail(ctx, `'list' object cannot be coerced to type 'complex'`);
  // CONV-R8-R：as.complex も他の as.* と同じくリスト入力を要素
  // 展開する（実 R 4.3.3 実測：as.complex(list(1)) は 1+0i、
  // as.complex(list()) は complex(0)）。従来はリスト入力を一律
  // 変換不能として停止していた（第6試行の要素展開の兄弟表面）。
  let els;
  if (H.isList(x)) {
    els = H.listScalarEls(x);
    if (els === null)
      fail(ctx, `'list' object cannot be coerced to type 'complex'`);
  } else els = H.vec(x);
  let coerced = false;
  const out = els.map((el) => {
    if (H.isNA(el)) return H.NA;
    if (H.isCxEl(el)) return el;
    if (typeof el === "number") return H.cxOf(el, 0);
    if (typeof el === "boolean") return H.cxOf(Number(el), 0);
    if (typeof el === "string") {
      const z = parseCxString(ctx, el);
      if (z === undefined || z === H.NA) {
        coerced = true;
        return H.NA;
      }
      return z;
    }
    fail(ctx, `${who}: 変換できない要素があります`);
  });
  if (coerced) warn(ctx, "NAs introduced by coercion");
  out.ctype = "complex";
  const nm = H.namesOf(x);
  return nm ? H.withNames(out, [...nm]) : out;
}
// FIX55-R（R-R12-01(a)）：primitive 系の関数は、第一仮引数が束縛
// されていない状態で未知の名前付き引数が来ると、実 R 4.3.3 では
// supplied argument name エラーになる（unused／missing ではない）。
// 第一仮引数が束縛済みの場合は従来の照合に委ねる。
function suppliedCheck(ctx, formal) {
  const bound = ctx.args.some((a) => !a.argName || a.argName === formal);
  if (bound) return;
  const bad = ctx.args.find((a) => a.argName && a.argName !== formal);
  if (bad)
    fail(ctx, `supplied argument name '${bad.argName}' does not match '${formal}'`);
}
const asComplexFn = (ctx) => {
  suppliedCheck(ctx, "x");
  const b = bindArgs(ctx, ["x"], { dots: true });
  // FIX58-R（R15-03）：実 R 4.3.3 の as.complex() は x に既定値
  // （complex(0)）があり、引数なしでも空の複素数ベクトルを返す
  // （兄弟の as.double() と同じ扱い。従来は missing で虚偽停止）。
  if (!b.has("x")) {
    const out = [];
    out.ctype = "complex";
    return out;
  }
  return toCxVec(ctx, b.req("x"), "as.complex");
};
const complexFn = (ctx) => {
  const H = ctx.H;
  // FIX53-R（D-R10-7a）：complex に ... は無く、未知引数は unused
  // argument で停止する（従来は黙殺していた）。
  const b = bindArgs(ctx, ["length.out", "real", "imaginary", "modulus", "argument"]);
  const has = (n) => b.has(n);
  // modulus/argument 形式（極形式）
  if (has("modulus") || has("argument")) {
    const mod = has("modulus") ? H.vec(b.val("modulus")) : [1];
    const arg = has("argument") ? H.vec(b.val("argument")) : [0];
    const n = has("length.out")
      ? scalarNum(ctx, b.val("length.out"), "'length.out'")
      : Math.max(mod.length, arg.length);
    const out = Array.from({ length: n }, (_, i) => {
      const m = mod[i % mod.length],
        a = arg[i % arg.length];
      if (H.isNA(m) || H.isNA(a)) return H.NA;
      return H.cxOf(m * Math.cos(a), m * Math.sin(a));
    });
    out.ctype = "complex";
    return out;
  }
  const re = has("real") ? H.vec(b.val("real")) : [0];
  const im = has("imaginary") ? H.vec(b.val("imaginary")) : [0];
  const n = has("length.out")
    ? scalarNum(ctx, b.val("length.out"), "'length.out'")
    : Math.max(re.length, im.length);
  const out = Array.from({ length: n }, (_, i) => {
    const r = re[i % re.length],
      m = im[i % im.length];
    if (H.isNA(r) || H.isNA(m)) return H.NA;
    if (H.isCxEl(r) || H.isCxEl(m)) fail(ctx, "invalid 'real'/'imaginary' argument");
    return H.cxOf(Number(r), Number(m));
  });
  out.ctype = "complex";
  return out;
};
// Re/Im/Mod/Arg/Conj：数値入力にも実 R どおり働く（Re(1:3) はそのまま等）
function cxPartFn(kind) {
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-05）：primitive の引数個数検査が最優先（実 R
    // 4.3.3：Re(1, 2) は arity 文言、Re(.__bogus__ = 1) は
    // supplied argument name）。
    if (ctx.args.length !== 1)
      fail(ctx, `${ctx.args.length} arguments passed to '${ctx.name}' which requires 1`);
    // FIX55-R（R-R12-01(a)）：Arg／Conj／Im／Mod／Re は primitive で
    // 仮引数名は z。supplied argument name エラーが実 R の文言。
    suppliedCheck(ctx, "z");
    const b = bindArgs(ctx, ["z"]);
    const z = b.req("z");
    // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり型エラー。
    if (z === null) fail(ctx, "non-numeric argument to function");
    if (isDf(z) || H.isList(z)) fail(ctx, "non-numeric argument to function");
    const els = H.vec(z);
    const nm = H.namesOf(z);
    const finish = (out) => (nm ? H.withNames(out, [...nm]) : out);
    if (kind === "conj") {
      const out = els.map((el) =>
        H.isNA(el)
          ? H.NA
          : H.isCxEl(el)
            ? H.cxOf(el.re, -el.im)
            : typeof el === "string"
              ? fail(ctx, "non-numeric argument to function")
              : el,
      );
      if (H.isCxVec(z)) out.ctype = "complex";
      return finish(out);
    }
    const out = els.map((el) => {
      if (H.isNA(el)) {
        // FIX53-R（D-R10-6）：Im は実数・論理ベクトルの NA でも 0
        // （虚部は常に 0）。NA になるのは NA_complex_ のみ。
        if (kind === "im") return H.isCxVec(z) ? H.NA : 0;
        return H.NA;
      }
      if (typeof el === "string") fail(ctx, "non-numeric argument to function");
      const re = H.isCxEl(el) ? el.re : Number(el),
        im = H.isCxEl(el) ? el.im : 0;
      switch (kind) {
        case "re":
          return re;
        case "im":
          return im;
        case "mod":
          return Math.hypot(re, im);
        case "arg":
          return Math.atan2(im, re);
      }
    });
    return finish(out);
  };
}
// ---- 数学関数の複素数経路（非複素数入力は math 班の実装へ委譲）
// R complex.c の z_acos（acos の中核。acosh = z_acos(z) * I のため共有する）
function cxAcosCore(H, z) {
  const w = cxSqrt(H, z2(H, 1 - (z.re * z.re - z.im * z.im), -2 * z.re * z.im));
  const l = cxLog(H, z2(H, z.re - w.im, z.im + w.re));
  return z2(H, l.im, -l.re);
}
function cxMath1(name, fn, realOut = false) {
  const orig = mathBuiltins.get(name);
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-05）：Math 群の primitive は引数個数を先に検査し、
    // 実 R 4.3.3 の arity 文言で停止する（複素数経路でも同じ）。
    if (ctx.args.length !== 1)
      fail(ctx, `${ctx.args.length} arguments passed to '${name}' which requires 1`);
    const xv = ctx.vals[ctx.args.findIndex((a) => !a.argName || a.argName === "x")];
    if (!H.isCxVec(xv)) return orig(ctx);
    const b = bindArgs(ctx, ["x"]);
    const x = b.req("x");
    const out = H.vec(x).map((el) => (H.isNA(el) ? H.NA : fn(H, el)));
    if (!realOut) out.ctype = "complex";
    const nm = H.namesOf(x);
    return nm ? H.withNames(out, [...nm]) : out;
  };
}
const cxAdd = (H, a, b2) => H.cxOf(a.re + b2.re, a.im + b2.im);
const cxMul = (H, a, b2) =>
  H.cxOf(a.re * b2.re - a.im * b2.im, a.re * b2.im + a.im * b2.re);
const cxLog = (H, z) =>
  H.cxOf(Math.log(Math.hypot(z.re, z.im)), Math.atan2(z.im, z.re));
const cxSqrt = (H, z) => {
  // C99／glibc の csqrt 算法（極形式より境界で厳密：sqrt(-1+0i) = 0+1i）
  const { re, im } = z;
  if (re === 0 && im === 0) return H.cxOf(0, im);
  if (im === 0) {
    if (re < 0) return H.cxOf(0, Math.sqrt(-re) * (Object.is(im, -0) ? -1 : 1));
    return H.cxOf(Math.sqrt(re), im);
  }
  if (re === 0) {
    const r = Math.sqrt(0.5 * Math.abs(im));
    return H.cxOf(r, Math.sign(im) * r);
  }
  const d = Math.hypot(re, im);
  if (re > 0) {
    const w = Math.sqrt(0.5 * (d + re));
    return H.cxOf(w, im / (2 * w));
  }
  const w = Math.sqrt(0.5 * (d - re));
  return H.cxOf(Math.abs(im) / (2 * w), Math.sign(im) * w);
};
const cxExp = (H, z) => {
  const m = Math.exp(z.re);
  return H.cxOf(m * Math.cos(z.im), m * Math.sin(z.im));
};
const logCxFn = (ctx) => {
  const H = ctx.H;
  const xv = ctx.vals[0];
  if (!H.isCxVec(xv)) return mathBuiltins.get("log")(ctx);
  const b = bindArgs(ctx, ["x", "base"]);
  const x = b.req("x");
  const base = b.has("base") ? scalarNum(ctx, b.val("base"), "'base'") : Math.E;
  const lb = Math.log(base);
  const out = H.vec(x).map((el) => {
    if (H.isNA(el)) return H.NA;
    const l = cxLog(H, el);
    return base === Math.E ? l : H.cxOf(l.re / lb, l.im / lb);
  });
  out.ctype = "complex";
  const nm = H.namesOf(x);
  return nm ? H.withNames(out, [...nm]) : out;
};
// round／signif の複素数経路（実部・虚部を R の fround で個別に丸める）
function rint(v) {
  if (!Number.isFinite(v)) return v;
  const f = Math.floor(v);
  const d = v - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}
function logbOf(v) {
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, Math.abs(v));
  const expBits = (buf.getUint32(0) >>> 20) & 0x7ff;
  if (expBits === 0) return Math.floor(Math.log2(Math.abs(v)));
  return expBits - 1023;
}
function roundCore(v, digitsRaw) {
  if (Number.isNaN(v) || Number.isNaN(digitsRaw)) return NaN;
  if (!Number.isFinite(v)) return v;
  if (digitsRaw > 323 || v === 0) return v;
  if (digitsRaw < -308) return 0;
  if (digitsRaw === 0) return rint(v);
  const dig = Math.floor(digitsRaw + 0.5);
  let sgn = 1;
  let x = v;
  if (x < 0) {
    sgn = -1;
    x = -x;
  }
  const l10x = 0.3010299956639812 * (0.5 + logbOf(x));
  if (l10x + dig > 15) return v;
  let pow10, x10, i10, xd, xu;
  if (dig <= 308) {
    pow10 = 10 ** dig;
    x10 = x * pow10;
    i10 = Math.floor(x10);
    xd = i10 / pow10;
    xu = Math.ceil(x10) / pow10;
  } else {
    const e10 = dig - 308;
    const p10 = 10 ** e10;
    pow10 = 10 ** 308;
    x10 = x * pow10 * p10;
    i10 = Math.floor(x10);
    xd = i10 / pow10 / p10;
    xu = Math.ceil(x10) / pow10 / p10;
  }
  const du = xu - x;
  const dd = x - xd;
  return sgn * (du < dd || (i10 % 2 === 1 && du === dd) ? xu : xd);
}
function signifCore(v, d) {
  if (v === 0 || !Number.isFinite(v) || Number.isNaN(v)) return v;
  const m = /^(-?)(\d)\.(\d{14})e([+-]\d+)$/.exec(v.toExponential(14));
  if (!m) return v;
  const sign = m[1] === "-" ? -1 : 1;
  let digits = (m[2] + m[3]).split("").map(Number);
  const exp10 = parseInt(m[4], 10);
  if (d < digits.length) {
    const rest = digits.slice(d);
    const head = digits.slice(0, d);
    let up = false;
    if (rest[0] > 5) up = true;
    else if (rest[0] === 5) {
      if (rest.slice(1).some((x) => x !== 0)) up = true;
      else up = head[d - 1] % 2 === 1;
    }
    if (up) {
      let i = d - 1;
      while (i >= 0 && head[i] === 9) {
        head[i] = 0;
        i--;
      }
      if (i < 0) {
        head.unshift(1);
        head.length = d;
        return sign * Number(head.join("") + "e" + (exp10 - d + 2));
      }
      head[i]++;
    }
    digits = head;
  }
  return sign * Number(digits.join("") + "e" + (exp10 - d + 1));
}
// バッチ74（R-PMATCH-R31-02）：実 R 4.3.3 の複素数 signif は
// complex.c の z_prec_r が正本。実部・虚部の大きい方の桁に合わせた
// 共通の小数位 dig = clamp(floor(digits+0.5), 1, 22) - floor(log10(m))
// - 1（m = 有限な成分の絶対値の最大。0 なら無変換）で両成分を
// fround する。成分ごとの独立した有効数字丸めは実 R と異なる。
// digits が非有限の場合：正の無限大は無変換、負の無限大と NaN は
// 両成分 0（実 R 4.3.3 実測：signif(1+1i, digits=NA) は 0+0i）。
function zPrecR(re, im, digits) {
  let m = 0;
  const m1 = Math.abs(re), m2 = Math.abs(im);
  if (Number.isFinite(m1)) m = m1;
  if (Number.isFinite(m2) && m2 > m) m = m2;
  if (m === 0) return [re, im];
  if (!Number.isFinite(digits)) {
    if (digits > 0) return [re, im];
    return [0, 0];
  }
  let dig = Math.floor(digits + 0.5);
  if (dig > 22) return [re, im];
  if (dig < 1) dig = 1;
  const mag = Math.floor(Math.log10(m));
  dig = dig - mag - 1;
  if (dig > 306) {
    const pow10 = 1e4;
    const dd = dig - 4;
    return [roundCore(pow10 * re, dd) / pow10, roundCore(pow10 * im, dd) / pow10];
  }
  return [roundCore(re, dig), roundCore(im, dig)];
}
function cxRoundFn(signifMode) {
  const orig = mathBuiltins.get(signifMode ? "signif" : "round");
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-05）：round／signif は primitive の個数検査が
    // 最優先（実 R 4.3.3：1〜2引数）。
    if (ctx.args.length < 1 || ctx.args.length > 2)
      fail(
        ctx,
        `${ctx.args.length} arguments passed to '${signifMode ? "signif" : "round"}' which requires 1 or 2 arguments`,
      );
    const xv = ctx.vals[0];
    if (!H.isCxVec(xv)) return orig(ctx);
    const b = bindArgs(ctx, ["x", "digits"]);
    const x = b.req("x");
    // バッチ73（R-PMATCH-R30-04 の同型確認）：複素数パスでは実 R
    // 4.3.3 が digits の list 包みを受理する（round(1.234+2i,
    // digits=list(2)) は 1.23+2i）。非複素数パス（roundHandler の
    // digitsVec）は実 R どおり停止するため、ここでは平坦化して
    // 受理する。従来は Number(list) が NaN 化して黙って NA を
    // 返していた。
    const digRaw = b.has("digits") ? b.val("digits") : null;
    const digFlat =
      digRaw !== null && (isDf(digRaw) || digRaw?.kind === "r-list")
        ? isDf(digRaw)
          ? Object.values(digRaw.columns).flatMap((c) => [...c])
          : digRaw.items.flatMap((it) => (Array.isArray(it) ? [...it] : [it]))
        : null;
    const digs = b.has("digits")
      ? (digFlat ?? H.vec(digRaw)).map((el) => Number(el))
      : [signifMode ? 6 : 0];
    // バッチ74（R31-01 隣接形・実 R 4.3.3 実測）：digits の長さ0は
    // 複素数パスでも "invalid second argument of length 0" で停止
    // する（従来は undefined な digits で不定な結果になっていた）。
    if (b.has("digits") && digs.length === 0)
      fail(ctx, "invalid second argument of length 0");
    const xEls = H.vec(x);
    // バッチ74（R-PMATCH-R31-01）：数値パスと同様、結果の長さは
    // x と digits の長い方（両者を再利用）。名前も長い方から取る
    // （実 R 4.3.3 実測：round(1.234+2i, digits=c(x=2,y=1)) は
    // 名前 x／y を持つ長さ2、c(a=1.234+2i) に digits 長2では
    // 名前なし）。長さ0の x は complex(0) のまま。
    if (!xEls.length) {
      const empty = [];
      empty.ctype = "complex";
      const nm0 = H.namesOf(x);
      return nm0 ? H.withNames(empty, [...nm0]) : empty;
    }
    const n = Math.max(xEls.length, digs.length);
    const out = Array.from({ length: n }, (_, i) => {
      const el = xEls[i % xEls.length];
      if (H.isNA(el)) return H.NA;
      const d = digs[i % digs.length];
      if (signifMode) {
        // z_prec_r は digits=NaN を両成分 0 として扱う（上記）。
        const [re, im] = zPrecR(el.re, el.im, d);
        return H.cxOf(re, im);
      }
      if (Number.isNaN(d)) return H.NA;
      return H.cxOf(roundCore(el.re, d), roundCore(el.im, d));
    });
    out.ctype = "complex";
    const nm =
      digs.length > xEls.length && Array.isArray(digRaw)
        ? H.namesOf(digRaw)
        : H.namesOf(x);
    return nm ? H.withNames(out, [...nm]) : out;
  };
}
const prodCxFn = (ctx) => {
  const H = ctx.H;
  const anyCx = ctx.vals.some((v) => H.isCxVec(v));
  if (!anyCx) return mathBuiltins.get("prod")(ctx);
  const b = bindArgs(ctx, [], { dots: true, nameOnly: ["na.rm"] });
  const naRm = b.has("na.rm") ? asLogical(ctx, b.val("na.rm")) === true : false;
  let pool = [];
  for (const d of b.dots) pool = pool.concat(H.vec(d.value));
  if (pool.some((v) => typeof v === "string"))
    fail(ctx, "invalid 'type' (character) of argument");
  if (!naRm) {
    if (pool.some((v) => H.isNA(v))) return H.NA;
  } else
    pool = pool.filter(
      (v) =>
        !H.isNA(v) &&
        !(H.isCxEl(v) && (Number.isNaN(v.re) || Number.isNaN(v.im))),
    );
  let acc = H.cxOf(1, 0);
  for (const el of pool) {
    const z = H.isCxEl(el) ? el : H.cxOf(Number(el), 0);
    acc = cxMul(H, acc, z);
  }
  return acc;
};
function cumCxFn(kind) {
  const orig = mathBuiltins.get(kind);
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-05）：cumsum／cumprod も primitive の個数検査が
    // 最優先（実 R 4.3.3）。個数1の未知名前付き引数の呑み込みは
    // 保持 U-R12-01 の範囲であり、ここでは触らない。
    if (ctx.args.length !== 1)
      fail(ctx, `${ctx.args.length} arguments passed to '${kind}' which requires 1`);
    const xv = ctx.vals[0];
    if (!H.isCxVec(xv)) return orig(ctx);
    const b = bindArgs(ctx, ["x"]);
    const x = b.req("x");
    const out = [];
    let acc = kind === "cumprod" ? H.cxOf(1, 0) : H.cxOf(0, 0);
    let missing = null;
    for (const el of H.vec(x)) {
      if (H.isNA(el)) missing = "NA";
      else if (
        H.isCxEl(el) &&
        (Number.isNaN(el.re) || Number.isNaN(el.im)) &&
        missing !== "NA"
      )
        missing = "NaN";
      if (missing === "NA") {
        out.push(H.NA);
        continue;
      }
      if (missing === "NaN") {
        out.push(H.cxOf(NaN, NaN));
        continue;
      }
      acc = kind === "cumprod" ? cxMul(H, acc, el) : cxAdd(H, acc, el);
      out.push(acc);
    }
    out.ctype = "complex";
    const nm = H.namesOf(x);
    return nm ? H.withNames(out, [...nm]) : out;
  };
}
const diffCxFn = (ctx) => {
  const H = ctx.H;
  const xv = ctx.vals[0];
  if (!H.isCxVec(xv)) return mathBuiltins.get("diff")(ctx);
  const b = bindArgs(ctx, ["x", "lag", "differences"]);
  const x = b.req("x");
  const lag = b.has("lag") ? scalarNum(ctx, b.val("lag"), "'lag'") : 1;
  const differences = b.has("differences")
    ? scalarNum(ctx, b.val("differences"), "'differences'")
    : 1;
  if (!Number.isInteger(lag) || lag < 1)
    fail(ctx, "'lag' must be a non-negative integer");
  if (!Number.isInteger(differences) || differences < 1)
    fail(ctx, "'differences' must be a non-negative integer");
  let cur = [...H.vec(x)];
  let names = H.namesOf(x);
  for (let d = 0; d < differences; d++) {
    const nxt = [];
    for (let i = lag; i < cur.length; i++) {
      const u = cur[i],
        w = cur[i - lag];
      nxt.push(
        H.isNA(u) || H.isNA(w)
          ? H.NA
          : H.cxOf(
              (H.isCxEl(u) ? u.re : Number(u)) - (H.isCxEl(w) ? w.re : Number(w)),
              (H.isCxEl(u) ? u.im : 0) - (H.isCxEl(w) ? w.im : 0),
            ),
      );
    }
    cur = nxt;
    if (names) names = names.slice(lag);
  }
  cur.ctype = "complex";
  return names ? H.withNames(cur, [...names]) : cur;
};

// ================= リスト中核 =================
const asListFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"], { dots: true });
  const x = b.req("x");
  if (isDf(x))
    return H.listOf(
      Object.values(x.columns).map((c) => [...c]),
      Object.keys(x.columns),
    );
  if (H.isList(x)) return x;
  if (x === null) return H.listOf([]);
  const els = H.vec(x);
  // as.list は行列を要素ごとのリストにする（列優先）
  return H.listOf(
    els.map((e) => e),
    H.namesOf(x) ? [...H.namesOf(x)] : null,
  );
};
const list2DFFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "nrow"]);
  // FIX58-R（R15-03）：実 R 4.3.3 の list2DF は x の既定値 list()
  // があり、引数なしでは0列0行のデータフレームを返す（従来は
  // missing で虚偽停止していた）。
  const x = b.has("x") ? b.val("x") : H.listOf([]);
  // FIX53-R（D-R10-6）：データフレームはリストの一種であり、実 R
  // 4.3.3 の list2DF はそのまま返す（is.list(df) は TRUE）。
  if (isDf(x)) return x;
  if (!H.isList(x)) fail(ctx, "'x' must be a list");
  const cols = {};
  const names = H.listNames(x);
  x.items.forEach((el, i) => {
    if (el === null) fail(ctx, "list element must not be NULL");
    cols[names?.[i] ?? ""] = Array.isArray(el) ? [...el] : [el];
  });
  // 実 R の list2DF は長さ1の要素もリサイクルしない（全て同長が必須）
  const lens = Object.values(cols).map((c) => c.length);
  const n = b.has("nrow") ? scalarNum(ctx, b.val("nrow"), "'nrow'") : lens[0] ?? 0;
  if (lens.some((l) => l !== n))
    fail(ctx, "all variables should have the same length");
  return { kind: "data.frame", columns: cols };
};
// split のグループ化（f はベクトル、または因子相当ベクトルのリスト）
// nx = データ長。f は実 R どおり nx へリサイクルされる
function splitGroups(ctx, f, nx) {
  const H = ctx.H;
  // f がリストなら各要素を因子相当として interaction を作る
  const factors = H.isList(f) ? f.items : [f];
  const facVecs = factors.map((fv) => {
    if (isDf(fv)) fail(ctx, "split: 'f' が不正です");
    const raw = H.vec(fv);
    if (!raw.length) {
      if (nx > 0) fail(ctx, "group length is 0 but data length > 0");
      return raw;
    }
    if (nx % raw.length !== 0)
      warn(ctx, "data length is not a multiple of split variable");
    return Array.from({ length: nx }, (_, i) => raw[i % raw.length]);
  });
  const n = nx;
  const levelsPer = facVecs.map((fv) => {
    const seen = [];
    for (const v of fv) {
      const key = H.isNA(v) ? " NA" : typeof v + ":" + String(v);
      if (!seen.some((s) => s.key === key)) seen.push({ key, v });
    }
    // 水準は因子の規則（数値は数値順、文字列は辞書順）で整列
    seen.sort((a, b2) => {
      if (typeof a.v === "number" && typeof b2.v === "number")
        return a.v - b2.v;
      const sa = String(a.v),
        sb = String(b2.v);
      return sa < sb ? -1 : sa > sb ? 1 : 0;
    });
    return seen.map((s) => s.v);
  });
  // 組み合わせ（interaction の水準順：最初の因子が最も速く変わる）
  let combos = [[]];
  for (const lv of levelsPer) {
    const next = [];
    for (const v of lv) for (const c of combos) next.push([...c, v]);
    combos = next;
  }
  // 表示名は as.character した水準を "." で結ぶ
  const label = (v) =>
    H.isNA(v) ? NA_LABEL : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : typeof v === "number" ? H.formatRNum(v) : String(v);
  const groups = combos.map((combo) => ({
    name: combo.map(label).join("."),
    idx: [],
  }));
  const findCombo = (vals) => {
    for (let ci = 0; ci < combos.length; ci++) {
      const combo = combos[ci];
      let ok = true;
      for (let fi = 0; fi < combo.length; fi++) {
        const a = combo[fi],
          bv = vals[fi];
        if (H.isNA(a) && H.isNA(bv)) continue;
        if (a !== bv) {
          ok = false;
          break;
        }
      }
      if (ok) return ci;
    }
    return -1;
  };
  for (let i = 0; i < n; i++) {
    const vals = facVecs.map((fv) => fv[i]);
    if (vals.some((v) => H.isNA(v))) continue; // NA のグループは作らない
    const ci = findCombo(vals);
    if (ci >= 0) groups[ci].idx.push(i);
  }
  // リスト形の f では interaction の規則で出現しない組み合わせは落ちる（実 R 実測）
  if (factors.length > 1) return groups.filter((g) => g.idx.length);
  return groups;
}
const NA_LABEL = "NA";
const splitFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実 R 4.3.3 では split(.__bogus__ = 1) は
  // unused argument で停止する。dots へ呑み込むと missing が先に
  // 出て文言がずれるため、dots を外して照合順序を実 R に揃える
  // （本グループ共通：実仮引数に ... の無い関数は dots を付けない）。
  const b = bindArgs(ctx, ["x", "f", "drop"]);
  // FIX58-R（R15-06）：実 R 4.3.3 の split 本体は f を x より先に
  // 強制する（split()／split(1) とも "f" の missing が名指される。
  // split(f = 1) では x が名指されるため、検査順は f→x）。
  const f = b.req("f");
  const x = b.req("x");
  const drop = b.has("drop") ? asLogical(ctx, b.val("drop")) === true : false;
  const nx = isDf(x) ? H.dfNrow(x) : H.isList(x) ? x.items.length : H.vec(x).length;
  const groups = splitGroups(ctx, f, nx);
  const use = drop ? groups.filter((g) => g.idx.length) : groups;
  if (isDf(x)) {
    // 行名は元の行ラベルを保持する（暗黙の連番も実体化する。実 R 実測）
    const effRn =
      x.rowNames ??
      Array.from({ length: H.dfNrow(x) }, (_, i) => String(i + 1));
    const items = use.map((g) => {
      const cols = {};
      for (const [k, col] of Object.entries(x.columns)) {
        const sub = g.idx.map((i) => col[i]);
        if (col.ctype) sub.ctype = col.ctype;
        cols[k] = sub;
      }
      return {
        kind: "data.frame",
        columns: cols,
        rowNames: g.idx.map((i) => effRn[i]),
      };
    });
    return H.listOf(items, use.map((g) => g.name));
  }
  if (H.isList(x)) {
    const items = use.map((g) => {
      const sub = g.idx.map((i) => x.items[i]);
      const nm = H.listNames(x);
      return H.listOf(sub, nm ? g.idx.map((i) => nm[i]) : null, x.cls ?? null);
    });
    return H.listOf(items, use.map((g) => g.name));
  }
  const els = H.vec(x);
  const nm = H.namesOf(x);
  const items = use.map((g) => {
    const sub = g.idx.map((i) => els[i]);
    return nm ? H.withNames(sub, g.idx.map((i) => nm[i])) : sub;
  });
  return H.listOf(items, use.map((g) => g.name));
};
const unsplitFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数は value／f／drop で ... は無い。
  const b = bindArgs(ctx, ["value", "f", "drop"]);
  // FIX58-R（R15-06）：unsplit も実 R 4.3.3 では f が先に強制
  // される（unsplit() は "f"、unsplit(f = 1) は "value"）。
  const f = b.req("f");
  const value = b.req("value");
  if (!H.isList(value)) fail(ctx, "unsplit: 'value' はリストでなければなりません");
  const n = H.isList(f)
    ? H.vec(f.items[0]).length
    : H.vec(f).length;
  const groups = splitGroups(ctx, f, n);
  // 要素の型に応じて再構成（ベクトル要素ならベクトル、df 要素なら df）
  const first = value.items.find((el) => el !== null);
  if (first && isDf(first)) {
    const cols = {};
    for (const k of Object.keys(first.columns)) {
      const col = new Array(n).fill(H.NA);
      value.items.forEach((df, gi) => {
        if (!df) return;
        groups[gi].idx.forEach((rowI, j) => (col[rowI] = df.columns[k][j]));
      });
      cols[k] = col;
    }
    return { kind: "data.frame", columns: cols };
  }
  const out = new Array(n).fill(H.NA); // f が NA の位置は NA になる（実 R 実測）
  const outNames = new Array(n).fill(null);
  let anyName = false;
  value.items.forEach((el, gi) => {
    if (el === null || !groups[gi]) return;
    const els = H.vec(el);
    const nm = H.namesOf(el);
    groups[gi].idx.forEach((rowI, j) => {
      out[rowI] = els[j];
      if (nm) {
        outNames[rowI] = nm[j];
        anyName = true;
      }
    });
  });
  const coerced = H.coerce(out);
  return anyName ? H.withNames(coerced, outNames) : coerced;
};
const asplitFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数は x／MARGIN のみで ... は無い。
  const b = bindArgs(ctx, ["x", "MARGIN"]);
  const x = b.req("x");
  const margin = scalarNum(ctx, b.val("MARGIN"), "'MARGIN'");
  if (!H.isMat(x)) fail(ctx, "dim(x) must have a positive length");
  const [nr, nc] = x.dim;
  const [rn, cn] = H.matDimnames(x);
  const items = [];
  const names = [];
  // asplit の要素は1次元配列（dim つき。他辺の dimnames があればそれも付く。
  // 実 R 4.3.3 の str で確認）。結果リスト自体も dim 属性（＋該当する
  // dimnames 属性）を持つ
  const slice = (arr, otherNames) => {
    const out = otherNames ? H.withNames(arr, [...otherNames]) : arr;
    out.dim = [arr.length];
    if (otherNames) out.dimnames = [[...otherNames]];
    if (x.ctype) out.ctype = x.ctype;
    return out;
  };
  if (margin === 1) {
    for (let i = 0; i < nr; i++) {
      const row = [];
      for (let j = 0; j < nc; j++) row.push(x[j * nr + i]);
      items.push(slice(row, cn));
      names.push(rn ? rn[i] : null);
    }
  } else if (margin === 2) {
    for (let j = 0; j < nc; j++) {
      const col = x.slice(j * nr, (j + 1) * nr);
      items.push(slice(col, rn));
      names.push(cn ? cn[j] : null);
    }
  } else fail(ctx, "'MARGIN' must be 1 or 2 for a matrix");
  const marginNames = margin === 1 ? rn : cn;
  const attrs = { dim: [items.length] };
  if (marginNames) attrs.dimnames = H.listOf([[...marginNames]], null);
  return H.listOf(items, marginNames ? names : null, null, attrs);
};
const simplify2arrayFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "higher"]);
  const x = b.req("x");
  if (!H.isList(x)) return x;
  const higher = b.has("higher")
    ? asLogical(ctx, b.val("higher")) === true
    : true;
  const items = x.items;
  if (!items.length) return x;
  if (items.some((el) => el === null || H.isList(el) || isDf(el))) return x;
  if (items.some((el) => H.isMat(el))) {
    if (!higher) return x;
    fail(ctx, "simplify2array: 行列要素の3次元配列化は値モデルで表せないため未対応です");
  }
  const lens = items.map((el) => H.vec(el).length);
  if (!lens.every((l) => l === lens[0])) return x;
  const L = lens[0];
  const listNames = H.listNames(x);
  if (L === 1) {
    const out = H.coerce(items.map((el) => H.vec(el)[0]));
    return listNames ? H.withNames(out, [...listNames]) : out;
  }
  // 共通の要素内名があれば行名にする
  const inner = items.map((el) => H.namesOf(el));
  const rowNames =
    inner[0] && inner.every((nm) => nm && nm.join("") === inner[0].join(""))
      ? [...inner[0]]
      : null;
  const flat = [];
  for (const el of items) flat.push(...H.vec(el));
  const coerced = H.coerce(flat);
  return H.matOf(coerced, [L, items.length], [rowNames, listNames]);
};
const isPairlistFn = (ctx) => {
  // FIX58-R（R15-02／R15-05）：is.pairlist は primitive で、引数
  // なしは実 R 4.3.3 の arity 文言で停止する（従来は x の欠落を
  // FALSE と捏造していた）。個数1の未知名前付き引数は従来どおり
  // supplied argument name（実 R 実測）。
  if (ctx.args.length !== 1)
    fail(ctx, `${ctx.args.length} arguments passed to 'is.pairlist' which requires 1`);
  suppliedCheck(ctx, "x");
  const b = bindArgs(ctx, ["x"]);
  // FIX53-R（D-R10-6）：NULL は空のペアリストであり、実 R 4.3.3 の
  // is.pairlist(NULL) は TRUE（?pairlist 明記）。それ以外は値モデルに
  // ペアリストが存在しないため FALSE。
  return b.has("x") && b.val("x") === null;
};
const rleFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  // FIX53-R（D-R10-7c）：rle(NULL) は実 R 4.3.3 どおり型エラー。
  if (x === null) fail(ctx, "'x' must be a vector of an atomic type");
  if (isDf(x) || H.isList(x)) fail(ctx, "rle: 'x' はベクトルでなければなりません");
  const els = H.vec(x);
  const lengths = [];
  const values = [];
  const ends = []; // 各 run の終端位置（0始まり）
  els.forEach((el, i) => {
    const last = values.length - 1;
    // NA は NA 同士でも等しくない（実 R の rle の規則：NA ごとに run が切れる）
    if (
      last >= 0 &&
      !H.isNA(el) &&
      !H.isNA(values[last]) &&
      el === values[last]
    ) {
      lengths[last]++;
      ends[last] = i;
    } else {
      lengths.push(1);
      values.push(el);
      ends.push(i);
    }
  });
  const vals = H.coerce(values);
  const nm = H.namesOf(x);
  if (nm) {
    // 実 R の rle は values に run 終端の名前を残し、lengths には
    // 「次の run の先頭の名前（最終 run は ""）」が付く（内部添字規則の帰結）
    H.withNames(vals, ends.map((e) => nm[e]));
    const lenNames = ends.map((e, k) =>
      k < ends.length - 1 ? (nm[e + 1] ?? "") : "",
    );
    H.withNames(lengths, lenNames);
  }
  return H.listOf([lengths, vals], ["lengths", "values"], ["rle"]);
};
const inverseRleFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"], { dots: true });
  const x = b.req("x");
  if (!H.isList(x)) fail(ctx, "inverse.rle: 'x' は rle オブジェクトでなければなりません");
  const get = (nm) => {
    const nmArr = H.listNames(x);
    const at = nmArr ? nmArr.indexOf(nm) : -1;
    return at >= 0 ? x.items[at] : undefined;
  };
  const lengths = H.vec(get("lengths"));
  const values = H.vec(get("values"));
  const out = [];
  lengths.forEach((len, i) => {
    for (let j = 0; j < len; j++) out.push(values[i]);
  });
  return H.coerce(out);
};

// ================= 属性系 =================
const attrFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "which", "exact"]);
  // FIX58-R（R15-05）：attr は primitive で、照合済み引数が2未満
  // のとき実 R 4.3.3 は "either 2 or 3 arguments are required"
  // で停止する（attr()／attr(1)／attr(x = 1) で実測。未知名前付き
  // 引数だけの形は bindArgs の unused が先に出る＝実 R どおり）。
  if (!b.has("x") || !b.has("which"))
    fail(ctx, "either 2 or 3 arguments are required");
  const x = b.req("x");
  // バッチ59（UC-R16-01 裁定・修正）：実 R 4.3.3 の attr は which の
  // 型と個数を検証する（attr(1, 2) は "'which' must be of mode
  // character"、attr(1, c("a", "b")) は "exactly one attribute
  // 'which' must be given"。型検査が先。従来は String() で強制変換
  // して NULL を返していた）。
  const whichEls = H.vec(b.req("which"));
  if (whichEls.some((e) => typeof e !== "string"))
    fail(ctx, "'which' must be of mode character");
  if (whichEls.length !== 1)
    fail(ctx, "exactly one attribute 'which' must be given");
  const which = whichEls[0];
  const exact = b.has("exact") ? asLogical(ctx, b.val("exact")) === true : false;
  const direct = H.attrOf(x, which);
  if (direct !== null || exact) return direct;
  // exact = FALSE：属性名の一意な接頭辞一致を許す
  const attrs = H.attrsOf(x);
  if (!attrs) return null;
  const keys = H.listNames(attrs);
  const cand = keys.filter((k) => k && k.startsWith(which));
  if (cand.length === 1) return H.attrOf(x, cand[0]);
  return null;
};
const attributesFn = (ctx) => {
  const H = ctx.H;
  // FIX58-R（R15-05）：primitive の個数検査が最優先（実 R 4.3.3）。
  if (ctx.args.length !== 1)
    fail(ctx, `${ctx.args.length} arguments passed to 'attributes' which requires 1`);
  // FIX55-R（R-R12-01(a)）：実 R の attributes の仮引数名は x
  // （attributes(obj = ...) は supplied argument name エラー）。
  suppliedCheck(ctx, "x");
  const b = bindArgs(ctx, ["x"]);
  return H.attrsOf(b.req("x"));
};
const dimnamesFn = (ctx) => {
  const H = ctx.H;
  // FIX58-R（R15-05）：primitive の個数検査が最優先（実 R 4.3.3）。
  if (ctx.args.length !== 1)
    fail(ctx, `${ctx.args.length} arguments passed to 'dimnames' which requires 1`);
  suppliedCheck(ctx, "x");
  const b = bindArgs(ctx, ["x"]);
  return H.attrOf(b.req("x"), "dimnames");
};
const unclassFn = (ctx) => {
  const H = ctx.H;
  // FIX58-R（R15-05）：primitive の個数検査が最優先（実 R 4.3.3）。
  if (ctx.args.length !== 1)
    fail(ctx, `${ctx.args.length} arguments passed to 'unclass' which requires 1`);
  suppliedCheck(ctx, "x");
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  if (isDf(x)) {
    const attrs = {};
    if (x.rowNames) attrs["row.names"] = [...x.rowNames];
    return H.listOf(
      Object.values(x.columns).map((c) => [...c]),
      Object.keys(x.columns),
      null,
      Object.keys(attrs).length ? attrs : null,
    );
  }
  if (H.isList(x)) {
    const o = H.listOf(
      [...x.items],
      H.listNames(x) ? [...H.listNames(x)] : null,
      null,
      x.attrs ? { ...x.attrs } : null,
    );
    return o;
  }
  if (Array.isArray(x)) {
    const copy = [...x];
    if (x.names) copy.names = [...x.names];
    if (x.dim) {
      copy.dim = [...x.dim];
      if (x.dimnames) copy.dimnames = x.dimnames.map((d) => (d ? [...d] : null));
    }
    if (x.attrs) copy.attrs = { ...x.attrs };
    if (x.ctype) copy.ctype = x.ctype;
    return copy;
  }
  return x;
};
const inheritsFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "what", "which"]);
  const x = b.req("x");
  // バッチ59（UC-R16-01 裁定・修正）：実 R 4.3.3 の inherits は
  // what が文字ベクトルでなければ停止する（inherits(1, 2) で実測。
  // 従来は String() で強制変換して FALSE を返していた）。
  const whatEls = H.vec(b.req("what"));
  if (whatEls.some((v) => typeof v !== "string"))
    fail(
      ctx,
      "'what' must be a character vector or an object with a nameOfClass() method",
    );
  const what = whatEls;
  const which = b.has("which") ? asLogical(ctx, b.val("which")) === true : false;
  const cls = H.classOf(x) ?? [];
  if (which) return what.map((w) => cls.indexOf(w) + 1);
  return what.some((w) => cls.includes(w));
};
const structureFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, [".Data"], { dots: true });
  const x = b.req(".Data");
  // 値のコピー（配列は属性プロパティごと、リストは浅く複製）
  let out;
  if (H.isList(x))
    out = H.listOf(
      [...x.items],
      H.listNames(x) ? [...H.listNames(x)] : null,
      x.cls ? [...x.cls] : null,
      x.attrs ? { ...x.attrs } : null,
    );
  else if (Array.isArray(x)) {
    out = [...x];
    if (x.names) out.names = [...x.names];
    if (x.dim) out.dim = [...x.dim];
    if (x.dimnames) out.dimnames = x.dimnames.map((d) => (d ? [...d] : null));
    if (x.cls) out.cls = [...x.cls];
    if (x.attrs) out.attrs = { ...x.attrs };
    if (x.ctype) out.ctype = x.ctype;
  } else if (isDf(x)) {
    out = {
      kind: "data.frame",
      columns: Object.fromEntries(
        Object.entries(x.columns).map(([k, c]) => [k, [...c]]),
      ),
      ...(x.rowNames ? { rowNames: [...x.rowNames] } : {}),
    };
  } else out = x;
  // バッチ73（R-PMATCH-R30-02）：長さ1スカラー（数値・文字・論理・
  // NA・複素数）は値モデルでプリミティブとして保持されるため、属性を
  // 付ける分岐が「リスト／配列のみ」を条件にしていると属性が黙って
  // 落ちていた（実 R 4.3.3 は structure(1, foo=2) の属性を保持し
  // attr() が 2 を返す）。属性を実際に設定するときだけ長さ1ベクトル
  // へ包み直し、.names／.cls／.attrs の既存の保持機構に乗せる。
  const vecWrap = () => {
    if (H.isList(out) || Array.isArray(out) || isDf(out)) return;
    const wasCx = out?.kind === "complex";
    out = [out];
    if (wasCx) out.ctype = "complex";
  };
  const setAttr = (name, value) => {
    if (name === "names") {
      const nm = value === null ? null : H.vec(value).map((v) => (H.isNA(v) ? null : String(v)));
      if (nm !== null) vecWrap();
      if (H.isList(out)) {
        if (nm === null) delete out.names;
        else {
          if (nm.length !== out.items.length)
            fail(ctx, `'names' attribute [${nm.length}] must be the same length as the vector [${out.items.length}]`);
          out.names = nm;
        }
      } else if (Array.isArray(out)) {
        if (nm === null) delete out.names;
        else {
          if (nm.length !== out.length)
            fail(ctx, `'names' attribute [${nm.length}] must be the same length as the vector [${out.length}]`);
          out.names = nm;
        }
      } else if (isDf(out)) {
        fail(ctx, "structure: データフレームの names 設定は未対応です");
      }
      return;
    }
    if (name === "class") {
      const cls = value === null ? null : H.vec(value).map((v) => String(v));
      if (cls !== null) vecWrap();
      if (H.isList(out) || Array.isArray(out) || isDf(out)) {
        if (cls === null) {
          if (H.isList(out)) delete out.cls;
          else if (Array.isArray(out)) delete out.cls;
        } else if (H.isList(out)) out.cls = cls;
        else if (Array.isArray(out)) out.cls = cls;
        else fail(ctx, "structure: データフレームの class 設定は未対応です");
      }
      return;
    }
    if (name === "dim") {
      if (!Array.isArray(out) || H.isList(out))
        fail(ctx, "structure: dim の設定はベクトルに対してのみ対応します");
      const dims = H.vec(value).map((v) => Math.trunc(Number(v)));
      const prod = dims.reduce((a, c) => a * c, 1);
      if (prod !== out.length)
        fail(ctx, `dims [${dims.join(" ")}] do not match the length of object [${out.length}]`);
      if (dims.length !== 2)
        fail(ctx, "structure: 3次元以上の dim は値モデルで表せないため未対応です");
      out.dim = dims;
      delete out.dimnames;
      return;
    }
    if (name === "dimnames") {
      if (!Array.isArray(out) || !out.dim)
        fail(ctx, "structure: dimnames は dim を持つ値にのみ設定できます");
      if (value === null) {
        delete out.dimnames;
        return;
      }
      if (!H.isList(value)) fail(ctx, "structure: dimnames はリストでなければなりません");
      const rn = value.items[0] ? H.vec(value.items[0]).map((v) => (H.isNA(v) ? null : String(v))) : null;
      const cn = value.items[1] ? H.vec(value.items[1]).map((v) => (H.isNA(v) ? null : String(v))) : null;
      if (rn && rn.length !== out.dim[0])
        fail(ctx, "length of 'dimnames' [1] not equal to array extent");
      if (cn && cn.length !== out.dim[1])
        fail(ctx, "length of 'dimnames' [2] not equal to array extent");
      if (rn || cn) out.dimnames = [rn, cn];
      return;
    }
    // その他の属性は .attrs へ
    if (value !== null) vecWrap();
    if (H.isList(out) || Array.isArray(out) || isDf(out)) {
      // バッチ73（R-PMATCH-R30-02 の同型確認）：データフレームへの
      // カスタム属性も実 R 4.3.3 は保持する（実測）。従来は対象外で
      // 黙って落ちていた。attrsOf の df 分岐は v.attrs を読むため、
      // 書く側を揃えるだけでよい。
      out.attrs = out.attrs ?? {};
      if (value === null) delete out.attrs[name];
      else out.attrs[name] = value;
    }
  };
  for (const d of b.dots) {
    if (!d.name) fail(ctx, "structure: 属性名が必要です");
    setAttr(d.name, d.value);
  }
  return out;
};

// ================= 制御パラメータのリスト =================
function ctrlList(ctx, specs, order, opts = {}) {
  const H = ctx.H;
  const b = bindArgs(ctx, order, { dots: true });
  // formals に無い引数は実 R でもエラー（未使用引数）
  // FIX55-R（R-R12-01(d)）：glm.control／nls.control は実 R 4.3.3 で
  // 値つきの `unused argument (name = value)` 形式になるため、対象の
  // 2関数だけ第4引数で形式を切り替える（rpart.control／loess.control
  // は実 R では ... で呑み込む別系統＝U-R12-01 保持のため対象外）。
  for (const d of b.dots)
    fail(
      ctx,
      opts.unusedWithValue && d.name
        ? `unused argument (${d.name} = ${H.show(d.value)})`
        : `unused argument (${d.name ?? "…"})`,
    );
  const out = {};
  for (const name of order) {
    const spec = specs[name];
    if (b.has(name)) {
      out[name] = spec.check ? spec.check(ctx, b.val(name)) : b.val(name);
    } else out[name] = typeof spec.def === "function" ? spec.def(out) : spec.def;
  }
  return H.listOf(
    order.map((n) => out[n]),
    order,
  );
}
const glmControlFn = (ctx) =>
  ctrlList(
    ctx,
    {
      epsilon: {
        def: 1e-8,
        check: (c, v) => {
          const n = scalarNum(c, v, "'epsilon'");
          if (n <= 0) fail(c, "value of 'epsilon' must be > 0");
          return n;
        },
      },
      maxit: {
        def: 25,
        check: (c, v) => {
          const n = scalarNum(c, v, "'maxit'");
          if (n <= 0) fail(c, "maximum number of iterations must be > 0");
          return n;
        },
      },
      trace: { def: false, check: (c, v) => asLogical(c, v) },
    },
    ["epsilon", "maxit", "trace"],
    { unusedWithValue: true },
  );
const nlsControlFn = (ctx) =>
  ctrlList(
    ctx,
    {
      maxiter: {
        def: 50,
        check: (c, v) => {
          const n = scalarNum(c, v, "'maxiter'");
          if (n <= 0) fail(c, "'maxiter' must be positive");
          return n;
        },
      },
      tol: {
        def: 1e-5,
        check: (c, v) => {
          const n = scalarNum(c, v, "'tol'");
          if (n <= 0) fail(c, "'tol' must be strictly positive");
          return n;
        },
      },
      minFactor: { def: 1 / 1024, check: (c, v) => scalarNum(c, v, "'minFactor'") },
      printEval: { def: false, check: (c, v) => asLogical(c, v) },
      warnOnly: { def: false, check: (c, v) => asLogical(c, v) },
      scaleOffset: { def: 0, check: (c, v) => scalarNum(c, v, "'scaleOffset'") },
      nDcentral: { def: false, check: (c, v) => asLogical(c, v) },
    },
    ["maxiter", "tol", "minFactor", "printEval", "warnOnly", "scaleOffset", "nDcentral"],
    { unusedWithValue: true },
  );
const loessControlFn = (ctx) => {
  // match.arg 系は文字列ベクトルの先頭一致で検証する
  const matchArg = (c, v, choices, argName) => {
    // FIX53-R（D-R10-5）：match.arg(NULL) は先頭候補を採用する
    // （実 R 4.3.3 実測：loess.control(NULL) は既定リストを返す）。
    // バッチ65（R-R22-01(h)）：バッチ63／64の是正規律（型検査先行・
    // 長さ検査・ctype 分類）を適用する。従来は String() で強制変換
    // していたため、数値・NA が選択肢照合の失敗文言になり、長さ>1 は
    // 先頭で黙って採用していた（実 R 4.3.3 は型検査文言／長さ文言で
    // 停止し、全集合と完全一致のときだけ先頭を返す）。保持 U-R12-01
    // 家族としての loess.control の分類自体は変えず、本表面は
    // match.arg の検証順序のみを是正する。
    if (v === null || v === undefined) return choices[0];
    const H = ctx.H;
    if (isDf(v) || v?.kind === "r-list")
      fail(c, "'arg' must be NULL or a character vector");
    const els = H.vec(v);
    const shouldBe = `'arg' should be one of ${choices.map((ch) => `"${ch}"`).join(", ")}`;
    const isCharVec =
      v?.ctype === "character" ||
      els.length === 0 ||
      (els.some((el) => typeof el === "string") &&
        els.every((el) => typeof el === "string" || H.isNA(el)));
    if (!isCharVec) fail(c, "'arg' must be NULL or a character vector");
    if (els.length > 1) {
      if (
        els.length === choices.length &&
        els.every((e, i) => e === choices[i])
      )
        return choices[0];
      fail(c, "'arg' must be of length 1");
    }
    if (!els.length) fail(c, shouldBe);
    const s = els[0];
    if (typeof s === "string") {
      if (choices.includes(s)) return s;
      const hit = choices.filter((ch) => ch.length > s.length && ch.startsWith(s));
      if (hit.length === 1) return hit[0];
    }
    fail(c, shouldBe);
  };
  return ctrlList(
    ctx,
    {
      surface: {
        def: "interpolate",
        check: (c, v) => matchArg(c, v, ["interpolate", "direct"], "surface"),
      },
      statistics: {
        def: "approximate",
        check: (c, v) => matchArg(c, v, ["approximate", "exact", "none"], "statistics"),
      },
      "trace.hat": {
        def: "exact",
        check: (c, v) => matchArg(c, v, ["exact", "approximate"], "trace.hat"),
      },
      cell: { def: 0.2, check: (c, v) => scalarNum(c, v, "'cell'") },
      iterations: {
        def: 4,
        check: (c, v) => {
          const n = scalarNum(c, v, "'iterations'");
          if (n < 1) fail(c, "invalid number of iterations");
          return n;
        },
      },
      iterTrace: { def: false, check: (c, v) => asLogical(c, v) },
    },
    ["surface", "statistics", "trace.hat", "cell", "iterations", "iterTrace"],
  );
};
const rpartControlFn = (ctx) =>
  ctrlList(
    ctx,
    {
      minsplit: { def: 20, check: (c, v) => scalarNum(c, v, "'minsplit'") },
      minbucket: {
        def: (soFar) => Math.round((soFar.minsplit ?? 20) / 3),
        check: (c, v) => scalarNum(c, v, "'minbucket'"),
      },
      cp: {
        def: 0.01,
        check: (c, v) => {
          const n = scalarNum(c, v, "'cp'");
          if (n < 0 || n > 1) fail(c, "cp must be in [0, 1]");
          return n;
        },
      },
      maxcompete: { def: 4, check: (c, v) => scalarNum(c, v, "'maxcompete'") },
      maxsurrogate: { def: 5, check: (c, v) => scalarNum(c, v, "'maxsurrogate'") },
      usesurrogate: {
        def: 2,
        check: (c, v) => {
          const n = scalarNum(c, v, "'usesurrogate'");
          if (![0, 1, 2].includes(n)) fail(c, "'usesurrogate' must be 0, 1 or 2");
          return n;
        },
      },
      surrogatestyle: {
        def: 0,
        check: (c, v) => {
          const n = scalarNum(c, v, "'surrogatestyle'");
          if (![0, 1].includes(n)) fail(c, "'surrogatestyle' must be 0 or 1");
          return n;
        },
      },
      maxdepth: {
        def: 30,
        check: (c, v) => {
          const n = scalarNum(c, v, "'maxdepth'");
          if (n < 1 || n > 30) fail(c, "'maxdepth' must be between 1 and 30");
          return n;
        },
      },
      xval: { def: 10, check: (c, v) => scalarNum(c, v, "'xval'") },
    },
    ["minsplit", "minbucket", "cp", "maxcompete", "maxsurrogate", "usesurrogate", "surrogatestyle", "maxdepth", "xval"],
  );

// ================= approx／spline =================
// バッチ61（R18-06）：x／y の数値化は as.double 相当の強制変換で
// 行い、NA は NA のまま保持する。従来の Number() 一括変換は NA
// センチネルを NaN に潰し、regularize の NA 除外が効かず補間を
// 捏造していた。数値文字列は数値化され、変換できない文字列は
// NA 化＋警告 "NAs introduced by coercion"（実 R 4.3.3 実測）。
function interpNumVec(ctx, v) {
  const H = ctx.H;
  let coerced = false;
  const out = H.vec(v).map((el) => {
    if (H.isNA(el)) return H.NA;
    if (typeof el === "number") return el;
    if (typeof el === "boolean") return el ? 1 : 0;
    if (typeof el === "string") {
      const t = el.trim();
      const n = t === "" ? NaN : Number(t);
      if (Number.isNaN(n) && t !== "NaN") {
        coerced = true;
        return H.NA;
      }
      return n;
    }
    return NaN;
  });
  if (coerced) warn(ctx, "NAs introduced by coercion");
  return out;
}
// 重複 x を平均で畳む（ties = mean の既定。実 R の regularize.values 相当）
function regularize(ctx, xs, ys) {
  const H = ctx.H;
  const pairs = xs
    .map((x, i) => [x, ys[i]])
    .filter(([x, y]) => !H.isNA(x) && !H.isNA(y));
  pairs.sort((a, b2) => a[0] - b2[0]);
  const ux = [];
  const uy = [];
  let dup = false;
  for (const [x, y] of pairs) {
    if (ux.length && ux[ux.length - 1] === x) {
      dup = true;
      uy[uy.length - 1].push(y);
    } else {
      ux.push(x);
      uy.push([y]);
    }
  }
  if (dup) warn(ctx, "collapsing to unique 'x' values");
  return [ux, uy.map((g) => g.reduce((a, c) => a + c, 0) / g.length)];
}
// バッチ69（再列挙で検出・R-R26-08 として処置）：match.arg の
// canonical 規律（バッチ65〜68で他系統へ適用された是正規律と同一。
// 実 R 4.3.3 の match.arg 本体で裁定）。NULL は第1候補、型検査先行、
// 長さ>1 は全集合完全一致のみ第1候補、それ以外は長さ文言、長さ0・
// 文字型 NA・空文字列・無一致・曖昧な前方一致は should be one of 文言。
function matchArgCanonical(ctx, v, choices) {
  const H = ctx.H;
  if (v === null || v === undefined) return choices[0];
  if (isDf(v) || v?.kind === "r-list")
    fail(ctx, "'arg' must be NULL or a character vector");
  const els = H.vec(v);
  const shouldBe = `'arg' should be one of ${choices.map((c) => `"${c}"`).join(", ")}`;
  const isCharVec =
    v?.ctype === "character" ||
    els.length === 0 ||
    (els.some((el) => typeof el === "string") &&
      els.every((el) => typeof el === "string" || H.isNA(el)));
  if (!isCharVec) fail(ctx, "'arg' must be NULL or a character vector");
  if (els.length > 1) {
    if (
      els.length === choices.length &&
      els.every((e, i) => e === choices[i])
    )
      return choices[0];
    fail(ctx, "'arg' must be of length 1");
  }
  if (!els.length) fail(ctx, shouldBe);
  const el = els[0];
  if (typeof el === "string") {
    if (choices.includes(el)) return el;
    const cand = choices.filter((c) => c.length > el.length && c.startsWith(el));
    if (cand.length === 1) return cand[0];
  }
  fail(ctx, shouldBe);
}
// バッチ69（R-R26-01／07）：pmatch の canonical 規律（バッチ67の
// pmatchUse と同一の実測規律を、停止文言だけ関数別に差し替えたもの。
// 実 R 4.3.3 の approx／spline 本体は `method <- pmatch(method, choices)`
// とし、is.na(method) で関数別の文言で停止する）：
// - NULL／長さ0ベクトルは "argument is of length zero"（match.arg の
//   ような NULL 受理は無い）。
// - 長さ>1 は is.na の長さ>1 により "the condition has length > 1"
//   （match.arg の全集合完全一致の例外は pmatch には無い）。
// - list／data.frame は pmatch の強制で要素が取り出され、長さ1の
//   文字要素なら受理される（approx(method = list("linear")) は実 R
//   でも受理されることを実走で確認）。
// - 長さ1でも型違い（1／TRUE／NA）・空文字列・無一致・曖昧な前方一致は
//   invalidMsg で停止する。一意の前方一致は canonical 名を返す。
function pmatchEnum(ctx, raw, choices, invalidMsg) {
  const H = ctx.H;
  if (raw === null || raw === undefined)
    fail(ctx, "argument is of length zero");
  let els;
  if (isDf(raw)) {
    const cols = Object.values(raw.columns);
    if (cols.length > 1) fail(ctx, "the condition has length > 1");
    if (!cols.length) fail(ctx, "argument is of length zero");
    els = cols[0];
    if (els.length !== 1) fail(ctx, invalidMsg);
  } else if (raw?.kind === "r-list") {
    if (!raw.items.length) fail(ctx, "argument is of length zero");
    if (raw.items.length > 1) fail(ctx, "the condition has length > 1");
    const item = raw.items[0];
    if (item === null || item === undefined || item?.kind === "r-list" || isDf(item))
      fail(ctx, invalidMsg);
    els = H.vec(item);
    if (els.length !== 1) fail(ctx, invalidMsg);
  } else {
    els = H.vec(raw);
    if (els.length > 1) fail(ctx, "the condition has length > 1");
    if (!els.length) fail(ctx, "argument is of length zero");
  }
  const el = els[0];
  if (typeof el !== "string" || el === "") fail(ctx, invalidMsg);
  if (choices.includes(el)) return el;
  const cand = choices.filter((c) => c.startsWith(el));
  if (cand.length === 1) return cand[0];
  fail(ctx, invalidMsg);
}
const approxFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い（na.rm を追加）。
  const b = bindArgs(ctx, ["x", "y", "xout", "method", "n", "yleft", "yright", "rule", "f", "ties", "na.rm"]);
  let xv = b.req("x");
  let yv = b.has("y") ? b.val("y") : null;
  // approx(y) の形（y がリストなら x/y 成分、単独ベクトルなら y で x は連番）
  if (H.isList(xv)) {
    const nm = H.listNames(xv);
    const gi = (k) => (nm ? nm.indexOf(k) : -1);
    yv = xv.items[gi("y")];
    xv = xv.items[gi("x")];
  }
  if (yv === null || yv === undefined) {
    yv = xv;
    xv = Array.from({ length: H.vec(yv).length }, (_, i) => i + 1);
  }
  const xs = interpNumVec(ctx, xv);
  const ys = interpNumVec(ctx, yv);
  // バッチ69（R-R26-01）：実 R の approx 本体は冒頭で method を pmatch
  // 照合する（x／y の検査より先）。従来は検証なしで値側 startsWith を
  // 使っていたため 'c' で線形補間の誤値を返し、不正な形で黙って
  // 線形補間を捏造していた。pmatch canonical 規律へ是正する。
  const method = b.has("method")
    ? pmatchEnum(ctx, b.val("method"), ["linear", "constant"], "invalid interpolation method")
    : "linear";
  // バッチ60（R17-02）：実 R 4.3.3 の approx は x と y の長さが
  // 異なれば "'x' and 'y' lengths differ" で停止する（実測。従来は
  // regularize が短い y を黙って扱い補間結果を捏造していた）。
  if (xs.length !== ys.length) fail(ctx, "'x' and 'y' lengths differ");
  const rule = b.has("rule") ? scalarNum(ctx, b.val("rule"), "'rule'") : 1;
  const f = b.has("f") ? scalarNum(ctx, b.val("f"), "'f'") : 0;
  const [ux, uy] = regularize(ctx, xs, ys);
  if (ux.length < 2) fail(ctx, "need at least two non-NA values to interpolate");
  let xout;
  if (b.has("xout")) xout = H.vec(b.val("xout")).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  else {
    const n = b.has("n") ? scalarNum(ctx, b.val("n"), "'n'") : 50;
    const lo = ux[0],
      hi = ux[ux.length - 1];
    xout = Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
  }
  const yleft = b.has("yleft") ? scalarNum(ctx, b.val("yleft"), "'yleft'") : null;
  const yright = b.has("yright") ? scalarNum(ctx, b.val("yright"), "'yright'") : null;
  const interp = (t) => {
    if (H.isNA(t)) return H.NA;
    const m = ux.length;
    if (t < ux[0]) return rule === 2 ? (yleft ?? uy[0]) : H.NA;
    if (t > ux[m - 1]) return rule === 2 ? (yright ?? uy[m - 1]) : H.NA;
    // 節点にちょうど一致する場合はその点の値（constant の f でも同じ。実 R 実測）
    const exact = ux.indexOf(t);
    if (exact >= 0) return uy[exact];
    // 区間 [ux[i], ux[i+1]) を探す（右端は最後の区間に含める）
    let i = 0;
    while (i < m - 2 && t >= ux[i + 1]) i++;
    if (method === "constant") {
      if (t === ux[m - 1]) return uy[m - 1];
      if (f === 0) return uy[i];
      return uy[i + 1];
    }
    const w = (t - ux[i]) / (ux[i + 1] - ux[i]);
    return uy[i] + w * (uy[i + 1] - uy[i]);
  };
  const yout = xout.map(interp);
  return H.listOf([xout, yout], ["x", "y"]);
};
// 4点 (i0..i3) の第3差分商（補間三次式の3階微分 = 6·a3）
function thirdDivDiff(xs, ys, i0) {
  const f01 = (ys[i0 + 1] - ys[i0]) / (xs[i0 + 1] - xs[i0]);
  const f12 = (ys[i0 + 2] - ys[i0 + 1]) / (xs[i0 + 2] - xs[i0 + 1]);
  const f23 = (ys[i0 + 3] - ys[i0 + 2]) / (xs[i0 + 3] - xs[i0 + 2]);
  const f012 = (f12 - f01) / (xs[i0 + 2] - xs[i0]);
  const f123 = (f23 - f12) / (xs[i0 + 3] - xs[i0 + 1]);
  return (f123 - f012) / (xs[i0 + 3] - xs[i0]);
}
// 三次スプラインの2階微分 M を端条件つきで解く
function splineSecondDerivs(xs, ys, method) {
  const n = xs.length;
  const h = [];
  for (let i = 0; i < n - 1; i++) h.push(xs[i + 1] - xs[i]);
  if (n === 2) return [0, 0];
  // 連立一次方程式 A M = rhs（密行列のガウス消去。練習規模では十分）
  const A = Array.from({ length: n }, () => new Array(n).fill(0));
  const rhs = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    A[i][i - 1] = h[i - 1];
    A[i][i] = 2 * (h[i - 1] + h[i]);
    A[i][i + 1] = h[i];
    rhs[i] =
      6 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1]);
  }
  if (method === "natural") {
    A[0][0] = 1;
    A[n - 1][n - 1] = 1;
  } else {
    // fmm（Forsythe–Malcolm–Moler）：最初／最後の区間におけるスプラインの
    // 3階微分 (M[1]-M[0])/h[0] を、最初／最後の4点を通る補間三次式の
    // 3階微分 6·a3 に一致させる（実 R 4.3.3 の splinefun deriv=2 の
    // 値から逆算して確定。n=3 では a3 が存在せず M は定数＝放物線）。
    if (n >= 4) {
      A[0][0] = -1;
      A[0][1] = 1;
      rhs[0] = 6 * thirdDivDiff(xs, ys, 0) * h[0];
      A[n - 1][n - 2] = -1;
      A[n - 1][n - 1] = 1;
      rhs[n - 1] = 6 * thirdDivDiff(xs, ys, n - 4) * h[n - 2];
    } else {
      A[0][0] = -1;
      A[0][1] = 1;
      A[n - 1][n - 2] = -1;
      A[n - 1][n - 1] = 1;
    }
  }
  // ガウス消去（部分ピボット）
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++)
      if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    if (piv !== col) {
      [A[piv], A[col]] = [A[col], A[piv]];
      [rhs[piv], rhs[col]] = [rhs[col], rhs[piv]];
    }
    const d = A[col][col];
    for (let r = col + 1; r < n; r++) {
      const fct = A[r][col] / d;
      if (fct === 0) continue;
      for (let c = col; c < n; c++) A[r][c] -= fct * A[col][c];
      rhs[r] -= fct * rhs[col];
    }
  }
  const M = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = rhs[i];
    for (let c = i + 1; c < n; c++) s -= A[i][c] * M[c];
    M[i] = s / A[i][i];
  }
  return M;
}
function splineEval(xs, ys, M, t) {
  const n = xs.length;
  if (t <= xs[0]) {
    // 左端の区間で外挿（実 R の spline は区間外も端の多項式で評価する）
    const i = 0;
    const h = xs[1] - xs[0];
    const a = (xs[1] - t) / h,
      b2 = (t - xs[0]) / h;
    return a * ys[0] + b2 * ys[1] + ((a ** 3 - a) * M[0] + (b2 ** 3 - b2) * M[1]) * (h * h) / 6;
  }
  if (t >= xs[n - 1]) {
    const i = n - 2;
    const h = xs[n - 1] - xs[n - 2];
    const a = (xs[n - 1] - t) / h,
      b2 = (t - xs[n - 2]) / h;
    return a * ys[n - 2] + b2 * ys[n - 1] + ((a ** 3 - a) * M[n - 2] + (b2 ** 3 - b2) * M[n - 1]) * (h * h) / 6;
  }
  let i = 0;
  while (i < n - 2 && t >= xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i];
  const a = (xs[i + 1] - t) / h,
    b2 = (t - xs[i]) / h;
  return a * ys[i] + b2 * ys[i + 1] + ((a ** 3 - a) * M[i] + (b2 ** 3 - b2) * M[i + 1]) * (h * h) / 6;
}
const splineFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い。
  const b = bindArgs(ctx, ["x", "y", "n", "method", "xmin", "xmax", "xout", "ties"]);
  let xv = b.req("x");
  let yv = b.has("y") ? b.val("y") : null;
  if (H.isList(xv)) {
    const nm = H.listNames(xv);
    const gi = (k) => (nm ? nm.indexOf(k) : -1);
    yv = xv.items[gi("y")];
    xv = xv.items[gi("x")];
  }
  if (yv === null || yv === undefined) {
    yv = xv;
    xv = Array.from({ length: H.vec(yv).length }, (_, i) => i + 1);
  }
  const xs0 = interpNumVec(ctx, xv);
  const ys0 = interpNumVec(ctx, yv);
  // バッチ69（R-R26-07）：実 R の spline 本体は method を
  // pmatch(method, c("periodic", "natural", "fmm", "hyman")) で照合する
  // （実 R 4.3.3 実走で確定。monoH.FC は spline の候補に無い）。
  // 従来は完全一致のみで、実装済みの natural／fmm の前方一致形
  // 'n'／'f' まで「未検証のため未対応」という虚偽の理由で停止して
  // いた。pmatch canonical 化し、受理したうえで未実装手法
  // （periodic／hyman）の canonical 名を名指しする正直な停止は維持する。
  const method = b.has("method")
    ? pmatchEnum(ctx, b.val("method"), ["periodic", "natural", "fmm", "hyman"], "invalid interpolation method")
    : "fmm";
  if (!["fmm", "natural"].includes(method))
    fail(ctx, `spline: method "${method}" は値の再現が未検証のため未対応です`);
  // バッチ60（R17-02）：spline も approx と同根（実 R 4.3.3 は
  // "'x' and 'y' lengths differ" で停止する。実測）。実 R 本体では
  // pmatch 照合が regularize.values より先のため、method 照合の後に置く。
  if (xs0.length !== ys0.length) fail(ctx, "'x' and 'y' lengths differ");
  const [xs, ys] = regularize(ctx, xs0, ys0);
  // バッチ61（R18-06）：非 NA 点が0個の場合は実 R 4.3.3 どおり
  // "zero non-NA points" で停止する（実測。1点だけ残る形は
  // 従来の単発記録どおり下の停止を維持する）。
  if (xs.length === 0) fail(ctx, "zero non-NA points");
  if (xs.length < 2) fail(ctx, "spline: 補間に使える点が2つ未満です");
  let xout;
  if (b.has("xout")) xout = H.vec(b.val("xout")).map((v) => Number(v));
  else {
    const npts = b.has("n") ? scalarNum(ctx, b.val("n"), "'n'") : 3 * xs.length;
    const lo = b.has("xmin") ? scalarNum(ctx, b.val("xmin"), "'xmin'") : xs[0];
    const hi = b.has("xmax") ? scalarNum(ctx, b.val("xmax"), "'xmax'") : xs[xs.length - 1];
    xout = Array.from({ length: npts }, (_, i) => lo + ((hi - lo) * i) / (npts - 1));
  }
  const M = splineSecondDerivs(xs, ys, method);
  const yout = xout.map((t) => splineEval(xs, ys, M, t));
  return H.listOf([xout, yout], ["x", "y"]);
};

// ================= lm.fit／lsfit 系（dqrls 相当） =================
// x: 列優先の平坦配列＋[n, p]、colNames、y: ベクトル。tol で dqrls を回す
function dqrls(ctx, flat, n, p, colNames, y, tol) {
  const H = ctx.H;
  const z = dqrdc2(flat, n, p, tol);
  const q = {
    qr: z.qr,
    rank: z.rank,
    qraux: z.qraux,
    pivot: z.pivot,
    n,
    p,
    mat: null,
  };
  const coefP = dqrApply(ctx, q, y, 100, "b");
  const rsd = dqrApply(ctx, q, y, 10, "rsd");
  const qty = dqrApply(ctx, q, y, 1000, "qty");
  const coefficients = new Array(p).fill(H.NA);
  for (let k = 0; k < z.rank; k++) coefficients[z.pivot[k] - 1] = coefP[k];
  const coefVec = colNames
    ? H.withNames(coefficients, [...colNames])
    : coefficients;
  const fitted = y.map((v, i) => (H.isNA(v) || H.isNA(rsd[i]) ? H.NA : v - rsd[i]));
  return { z, coefficients: coefVec, residuals: rsd, effects: qty, fitted };
}
function qrObjLm(ctx, z, n, p, colNames, rowNames, tol) {
  const H = ctx.H;
  const pivNames = colNames ? z.pivot.map((pi) => colNames[pi - 1]) : null;
  const qrMat = H.matOf([...z.qr], [n, p], [rowNames, pivNames]);
  const items = [qrMat, [...z.qraux], [...z.pivot], tol, z.rank];
  return H.listOf(items, ["qr", "qraux", "pivot", "tol", "rank"], ["qr"]);
}
function matInputXY(ctx, b, allowVector = false, xName = "x", yName = "y") {
  const H = ctx.H;
  const xv = b.req(xName);
  const yv = b.req(yName);
  let flat, n, p, colNames, rowNames;
  if (H.isMat(xv)) {
    n = xv.dim[0];
    p = xv.dim[1];
    flat = [...xv];
    [rowNames, colNames] = H.matDimnames(xv);
  } else if (allowVector && Array.isArray(xv)) {
    flat = [...xv];
    n = flat.length;
    p = 1;
    colNames = null;
    rowNames = H.namesOf(xv);
  } else fail(ctx, "'x' must be a matrix");
  const y = H.vec(yv).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  if (y.length !== n)
    fail(ctx, `variable lengths differ (found for '${yName}')`);
  return { flat, n, p, colNames, rowNames, y, yNames: H.namesOf(yv) };
}
function lmFitImpl(ctx, weighted) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "y", "w", "offset", "tol", "singular.ok"], { dots: true });
  const { flat, n, p, colNames: colNamesIn, rowNames, y, yNames } = matInputXY(ctx, b);
  // lm.fit／lm.wfit は列名が無い行列に x1..xp の名前を付ける（実 R 4.3.3 実測）
  const colNames = colNamesIn ?? Array.from({ length: p }, (_, i) => `x${i + 1}`);
  const tol = b.has("tol") ? scalarNum(ctx, b.val("tol"), "'tol'") : 1e-7;
  const offset = b.has("offset") && b.val("offset") !== null
    ? H.vec(b.val("offset")).map((v) => Number(v))
    : new Array(n).fill(0);
  const yAdj = y.map((v, i) => v - offset[i]);
  let xw = flat,
    yw = yAdj;
  let wSqrt = null;
  let wVals = null;
  if (weighted) {
    const wv = b.req("w");
    const w = H.vec(wv).map((v) => Number(v));
    wVals = w;
    if (w.length !== n) fail(ctx, "negative weights or weights length mismatch");
    if (w.some((v) => v < 0)) fail(ctx, "negative weights not allowed");
    wSqrt = w.map((v) => Math.sqrt(v));
    xw = flat.map((v, idx) => v * wSqrt[idx % n]);
    yw = yAdj.map((v, i) => v * wSqrt[i]);
  }
  const fit = dqrls(ctx, xw, n, p, colNames, yw, tol);
  const rank = fit.z.rank;
  const singularOk = b.has("singular.ok")
    ? asLogical(ctx, b.val("singular.ok")) !== false
    : true;
  if (!singularOk && rank < p) fail(ctx, "singular fit encountered");
  // 残差・適合値は元の尺度に戻す（offset を戻し入れる）
  const fitted = Array.from({ length: n }, (_, i) => {
    let s = offset[i];
    for (let j = 0; j < p; j++) {
      const cj = fit.coefficients[j];
      if (H.isNA(cj)) continue;
      s += flat[j * n + i] * cj;
    }
    return s;
  });
  const residuals = y.map((v, i) => v - fitted[i]);
  const effNames = colNames
    ? [
        ...fit.z.pivot.slice(0, rank).map((pi) => colNames[pi - 1]),
        ...new Array(n - rank).fill(""),
      ]
    : null;
  const effects = effNames
    ? H.withNames([...fit.effects], effNames)
    : [...fit.effects];
  const withRow = (v) => (yNames ? H.withNames(v, [...yNames]) : v);
  // CONV-R5-RJS：lm.wfit の返却リストは lm.fit と成分も順序も異なる
  // （実 R 4.3.3 実測：lm.wfit は fitted.values／effects の順で
  // weights を含む9成分、lm.fit は effects／rank／fitted.values の
  // 順の8成分）。従来は lm.wfit でも lm.fit と同じ8成分を返し、
  // weights が欠落していた。
  if (weighted)
    return H.listOf(
      [
        fit.coefficients,
        withRow(residuals),
        withRow(fitted),
        effects,
        wVals,
        rank,
        null,
        qrObjLm(ctx, fit.z, n, p, colNames, rowNames, tol),
        n - rank,
      ],
      ["coefficients", "residuals", "fitted.values", "effects", "weights", "rank", "assign", "qr", "df.residual"],
    );
  return H.listOf(
    [
      fit.coefficients,
      withRow(residuals),
      effects,
      rank,
      withRow(fitted),
      null,
      qrObjLm(ctx, fit.z, n, p, colNames, rowNames, tol),
      n - rank,
    ],
    ["coefficients", "residuals", "effects", "rank", "fitted.values", "assign", "qr", "df.residual"],
  );
}
const lmFitFn = (ctx) => lmFitImpl(ctx, false);
const lmWfitFn = (ctx) => lmFitImpl(ctx, true);
const lsfitFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い。
  const b = bindArgs(ctx, ["x", "y", "wt", "intercept", "tolerance", "yname"]);
  const { flat, n, p, colNames, rowNames, y } = matInputXY(ctx, b, true);
  const intercept = b.has("intercept")
    ? asLogical(ctx, b.val("intercept")) !== false
    : true;
  const tol = b.has("tolerance") ? scalarNum(ctx, b.val("tolerance"), "'tolerance'") : 1e-7;
  let xFlat = flat,
    xNames = colNames,
    pp = p;
  // lsfit の無名列の命名：1列なら "X"、複数列なら "X1".."Xp"（実 R 4.3.3 実測）
  const genNames =
    colNames ??
    (p === 1 ? ["X"] : Array.from({ length: p }, (_, i) => `X${i + 1}`));
  if (intercept) {
    xFlat = [...Array(n).fill(1), ...flat];
    xNames = ["Intercept", ...genNames];
    pp = p + 1;
  } else if (!xNames) xNames = genNames;
  let xw = xFlat,
    yw = y;
  if (b.has("wt")) {
    const w = H.vec(b.val("wt")).map((v) => Number(v));
    const ws = w.map((v) => Math.sqrt(v));
    xw = xFlat.map((v, idx) => v * ws[idx % n]);
    yw = y.map((v, i) => v * ws[i]);
  }
  const fit = dqrls(ctx, xw, n, pp, xNames, yw, tol);
  const fitted = Array.from({ length: n }, (_, i) => {
    let s = 0;
    for (let j = 0; j < pp; j++) {
      const cj = fit.coefficients[j];
      if (H.isNA(cj)) continue;
      s += xFlat[j * n + i] * cj;
    }
    return s;
  });
  const residuals = y.map((v, i) => v - fitted[i]);
  // lsfit の qr は lm.fit 型と異なり qt（= Q'y）を含む6成分（実 R 4.3.3 の str で確認）
  const lsParts = {
    qr: fit.z.qr,
    qraux: fit.z.qraux,
    pivot: fit.z.pivot,
    rank: fit.z.rank,
    n,
    p: pp,
    mat: null,
  };
  const qt = dqrApply(ctx, lsParts, yw, 1000, "qty");
  const qrObjLs = H.listOf(
    [
      qt,
      H.matOf([...fit.z.qr], [n, pp], [rowNames, xNames]),
      [...fit.z.qraux],
      fit.z.rank,
      [...fit.z.pivot],
      tol,
    ],
    ["qt", "qr", "qraux", "rank", "pivot", "tol"],
    ["qr"],
  );
  return H.listOf(
    [fit.coefficients, residuals, intercept, qrObjLs],
    ["coefficients", "residuals", "intercept", "qr"],
  );
};
const lsDiagFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["ls.out"]);
  const ls = b.req("ls.out");
  if (!H.isList(ls)) fail(ctx, "ls.diag: 'ls.out' は lsfit の結果でなければなりません");
  const nm = H.listNames(ls);
  const get = (k) => ls.items[nm ? nm.indexOf(k) : -1];
  const qrPartsObj = qrParts(ctx, get("qr"));
  const res = H.vec(get("residuals")).map((v) => Number(v));
  const n = qrPartsObj.n,
    p = qrPartsObj.rank;
  const df = n - p;
  const rss = res.reduce((a, v) => a + v * v, 0);
  const stdDev = Math.sqrt(rss / df);
  // hat = qr.Q（完全形）の先頭 rank 列の行ノルム二乗
  const Q = (() => {
    const { n: nn, rank } = qrPartsObj;
    const ident = Array.from({ length: nn * nn }, (_, idx) =>
      idx % (nn + 1) === 0 ? 1 : 0,
    );
    const identMat = H.matOf(ident, [nn, nn]);
    const full = dqrApply(ctx, qrPartsObj, identMat, 10000, "qy");
    const cols = [];
    for (let j = 0; j < nn; j++) cols.push(full.slice(j * nn, (j + 1) * nn));
    return cols.slice(0, rank);
  })();
  const hat = Array.from({ length: n }, (_, i) =>
    Q.reduce((a, col) => a + col[i] * col[i], 0),
  );
  const stdRes = res.map((r, i) => r / (stdDev * Math.sqrt(1 - hat[i])));
  const studRes = res.map((r, i) => {
    // 実 R 4.3.3 実測：削除時分散がちょうど 0 になるケース（残りの点が
    // 完全適合）では stud.res は ±Inf になる。浮動小数の打ち消しで
    // s2 が微小な負値になると sqrt が NaN を返すため、0 でクランプする。
    const s2 = Math.max(
      0,
      (df * stdDev * stdDev - (r * r) / (1 - hat[i])) / (df - 1),
    );
    return r / (Math.sqrt(s2) * Math.sqrt(1 - hat[i]));
  });
  const cooks = stdRes.map(
    (sr, i) => ((sr * sr) / p) * (hat[i] / (1 - hat[i])),
  );
  const dfits = studRes.map((sr, i) => sr * Math.sqrt(hat[i] / (1 - hat[i])));
  // cov.unscaled = (R^{-1})(R^{-1})' をピボット逆順で元順序へ
  const { p: pp, rank, pivot, qr: qrFlat } = qrPartsObj;
  const Rinv = new Array(pp * pp).fill(0);
  for (let col = 0; col < rank; col++) {
    const e = new Array(pp).fill(0);
    e[col] = 1;
    const sol = new Array(pp).fill(0);
    for (let i = col; i >= 0; i--) {
      let s = e[i];
      for (let j = i + 1; j <= col; j++) s -= qrFlat[j * qrPartsObj.n + i] * sol[j];
      sol[i] = s / qrFlat[i * qrPartsObj.n + i];
    }
    for (let i = 0; i <= col; i++) Rinv[col * pp + i] = sol[i];
  }
  const covPiv = new Array(pp * pp).fill(0);
  for (let i = 0; i < pp; i++)
    for (let j = 0; j < pp; j++) {
      let s = 0;
      for (let k = 0; k < pp; k++) s += Rinv[k * pp + i] * Rinv[k * pp + j];
      covPiv[j * pp + i] = s;
    }
  const covUnscaled = new Array(pp * pp).fill(0);
  for (let i = 0; i < pp; i++)
    for (let j = 0; j < pp; j++)
      covUnscaled[(pivot[j] - 1) * pp + (pivot[i] - 1)] = covPiv[j * pp + i];
  const coefNames = H.namesOf(get("coefficients"));
  const dn = coefNames ? [coefNames, coefNames] : null;
  const covScaled = covUnscaled.map((v) => v * stdDev * stdDev);
  const diagSd = Array.from({ length: pp }, (_, i) => Math.sqrt(covScaled[i * pp + i]));
  const correlation = covScaled.map(
    (v, idx) => v / (diagSd[idx % pp] * diagSd[Math.floor(idx / pp)]),
  );
  const stdErr = H.matOf(diagSd, [pp, 1], [coefNames, null]);
  return H.listOf(
    [
      stdDev,
      hat,
      stdRes,
      studRes,
      cooks,
      dfits,
      H.matOf(correlation, [pp, pp], dn),
      stdErr,
      H.matOf(covScaled, [pp, pp], dn),
      H.matOf(covUnscaled, [pp, pp], dn),
    ],
    ["std.dev", "hat", "std.res", "stud.res", "cooks", "dfits", "correlation", "std.err", "cov.scaled", "cov.unscaled"],
  );
};

// ================= cov.wt =================
const covWtFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い。
  const b = bindArgs(ctx, ["x", "wt", "cor", "center", "method"]);
  const xv = b.req("x");
  let cols, n, p, colNames = null;
  if (isDf(xv)) {
    colNames = Object.keys(xv.columns);
    cols = Object.values(xv.columns).map((c) => c.map((v) => Number(v)));
    n = H.dfNrow(xv);
    p = cols.length;
  } else if (H.isMat(xv)) {
    n = xv.dim[0];
    p = xv.dim[1];
    [, colNames] = H.matDimnames(xv);
    cols = Array.from({ length: p }, (_, j) => xv.slice(j * n, (j + 1) * n).map(Number));
  } else if (Array.isArray(xv)) {
    // FIX53-R（D-R10-7c）：ベクトル入力は実 R 4.3.3 どおり
    // "'x' must be a matrix or a data frame"（従来は共分散リストを
    // 捏造していた）。
    fail(ctx, "'x' must be a matrix or a data frame");
  } else fail(ctx, "cov.wt: 'x' が不正です");
  const hasWt = b.has("wt");
  let w = hasWt
    ? H.vec(b.val("wt")).map((v) => Number(v))
    : Array(n).fill(1);
  const wsum = w.reduce((a, c) => a + c, 0);
  const wn = w.map((v) => v / wsum);
  let center;
  const centerVal = b.has("center") ? b.val("center") : null;
  const centerIsLogical =
    Array.isArray(centerVal) &&
    centerVal.length === 1 &&
    typeof centerVal[0] === "boolean";
  if (!b.has("center") || (centerIsLogical && centerVal[0] === true)) {
    center = cols.map((col) => col.reduce((a, v, i) => a + wn[i] * v, 0));
  } else if (centerIsLogical && centerVal[0] === false)
    center = new Array(p).fill(0);
  else center = H.vec(centerVal).map((v) => Number(v));
  // バッチ69（R-R26-08・再列挙方法Bで検出した第23系統）：実 R の
  // cov.wt 本体は method を switch(match.arg(method), ...) で照合する
  // （候補 "unbiased"／"ML"、実 R 4.3.3 実走で全形確定）。従来は
  // 先頭要素を検証なしで使い "ML" 以外を全て unbiased に落として
  // いたため、'M' で unbiased の誤値を返し、'foo'／''／1／長さ>1 で
  // 黙って値を捏造していた。match.arg canonical 規律へ是正する。
  const method = b.has("method")
    ? matchArgCanonical(ctx, b.val("method"), ["unbiased", "ML"])
    : "unbiased";
  const denom =
    method === "ML" ? 1 : 1 - wn.reduce((a, v) => a + v * v, 0);
  const covFlat = new Array(p * p).fill(0);
  for (let a = 0; a < p; a++)
    for (let bb = 0; bb < p; bb++) {
      let s = 0;
      for (let i = 0; i < n; i++)
        s += wn[i] * (cols[a][i] - center[a]) * (cols[bb][i] - center[bb]);
      covFlat[bb * p + a] = s / denom;
    }
  const dn = colNames ? [colNames, colNames] : null;
  const items = [H.matOf(covFlat, [p, p], dn), center, n];
  const names = ["cov", "center", "n.obs"];
  if (hasWt) {
    items.push(wn);
    names.push("wt");
  }
  if (b.has("cor") && asLogical(ctx, b.val("cor")) === true) {
    const sd = Array.from({ length: p }, (_, i) => Math.sqrt(covFlat[i * p + i]));
    const corFlat = covFlat.map((v, idx) => v / (sd[idx % p] * sd[Math.floor(idx / p)]));
    items.push(H.matOf(corFlat, [p, p], dn));
    names.push("cor");
  }
  return H.listOf(items, names);
};

// ================= ksmooth =================
const ksmoothFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い。
  const b = bindArgs(ctx, ["x", "y", "kernel", "bandwidth", "range.x", "n.points", "x.points"]);
  const xs0 = H.vec(b.req("x")).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  const ys0 = H.vec(b.req("y")).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  const pairs = xs0
    .map((x, i) => [x, ys0[i]])
    .filter(([x, y]) => !H.isNA(x) && !H.isNA(y));
  const xs = pairs.map((pr) => pr[0]);
  const ys = pairs.map((pr) => pr[1]);
  // バッチ59（UC-R16-01 裁定・修正）：実 R 4.3.3 の ksmooth は
  // kernel を match.arg で検証する（ksmooth(1, 2, 3) は "'arg' must
  // be NULL or a character vector"、"bogus" は "'arg' should be one
  // of ..."）。従来は String() で強制変換し数値カーネルでも平滑化
  // 結果を捏造していた。部分一致は実 R どおり受理する。
  let kernel = "box";
  if (b.has("kernel")) {
    // バッチ65（R-R22-01(e)）：バッチ63／64の是正規律（型検査先行・
    // 長さ検査・ctype 分類）を適用する。従来は先頭要素だけで照合して
    // いたため、長さ>1（全集合と完全一致でない形）で平滑化結果を
    // 捏造して返し、文字型 NA を型検査文言で誤分類していた（実 R
    // 4.3.3 は長さ文言／選択肢照合の失敗で停止する。NULL・全集合
    // 完全一致は第1候補を返す）。
    const kv = b.val("kernel");
    if (kv !== null && kv !== undefined) {
      if (isDf(kv) || kv?.kind === "r-list")
        fail(ctx, "'arg' must be NULL or a character vector");
      const els = H.vec(kv);
      const isCharVec =
        kv?.ctype === "character" ||
        els.length === 0 ||
        (els.some((el) => typeof el === "string") &&
          els.every((el) => typeof el === "string" || H.isNA(el)));
      if (!isCharVec) fail(ctx, "'arg' must be NULL or a character vector");
      const shouldBe = "'arg' should be one of \"box\", \"normal\"";
      if (els.length > 1) {
        if (els.length === 2 && els[0] === "box" && els[1] === "normal") {
          kernel = "box";
        } else fail(ctx, "'arg' must be of length 1");
      } else if (!els.length) fail(ctx, shouldBe);
      else {
        const el = els[0];
        if (typeof el === "string") {
          if (el === "box" || el === "normal") kernel = el;
          else {
            const hits = ["box", "normal"].filter(
              (c) => c.length > el.length && c.startsWith(el),
            );
            if (hits.length !== 1) fail(ctx, shouldBe);
            kernel = hits[0];
          }
        } else fail(ctx, shouldBe);
      }
    }
  }
  const bw = b.has("bandwidth") ? scalarNum(ctx, b.val("bandwidth"), "'bandwidth'") : 0.5;
  let xpts;
  if (b.has("x.points")) xpts = H.vec(b.val("x.points")).map((v) => Number(v));
  else {
    const npts = b.has("n.points")
      ? scalarNum(ctx, b.val("n.points"), "'n.points'")
      : Math.max(100, xs.length);
    let lo, hi;
    if (b.has("range.x")) {
      const r = H.vec(b.val("range.x")).map(Number);
      [lo, hi] = [r[0], r[1]];
    } else {
      lo = Math.min(...xs);
      hi = Math.max(...xs);
    }
    xpts = Array.from({ length: npts }, (_, i) => lo + ((hi - lo) * i) / (npts - 1));
  }
  const sdN = 0.3706506; // 正規核のスケール（ksmooth.c のリテラル定数）
  const yout = xpts.map((t) => {
    let sw = 0,
      sy = 0;
    xs.forEach((x, i) => {
      const d = (x - t) / bw;
      let wgt;
      if (kernel === "normal")
        // 正規核は |d| <= 4σ で打ち切られる（実 R 4.3.3 実測：4σ=1.4826 が境目）
        wgt = Math.abs(d) <= 4 * sdN ? Math.exp(-0.5 * (d / sdN) ** 2) : 0;
      else wgt = Math.abs(d) <= 0.5 ? 1 : 0;
      sw += wgt;
      sy += wgt * ys[i];
    });
    return sw > 0 ? sy / sw : H.NA;
  });
  return H.listOf([xpts, yout], ["x", "y"]);
};

// ================= splineDesign／bs／ns =================
// R splines.c の spline_basis（set_cursor／basis_funcs／evaluate）の忠実移植
function splineBasisAt(knots, ord, x, deriv) {
  const nk = knots.length,
    ordm1 = ord - 1;
  let curs = -1,
    boundary = 0;
  for (let i = 0; i < nk; i++) {
    if (knots[i] >= x) curs = i;
    if (knots[i] > x) break;
  }
  if (curs > nk - ord) {
    const lastLegit = nk - ord;
    if (x === knots[lastLegit]) {
      boundary = 1;
      curs = lastLegit;
    }
  }
  const offset = curs - ord;
  const rdel = new Array(ordm1).fill(0),
    ldel = new Array(ordm1).fill(0);
  const diffTable = (ndiff) => {
    for (let i = 0; i < ndiff; i++) {
      rdel[i] = knots[curs + i] - x;
      ldel[i] = x - knots[curs - i - 1];
    }
  };
  if (deriv === 0) {
    diffTable(ordm1);
    const b = new Array(ord).fill(0);
    b[0] = 1;
    for (let j = 1; j <= ordm1; j++) {
      let saved = 0;
      for (let r = 0; r < j; r++) {
        const den = rdel[r] + ldel[j - 1 - r];
        if (den !== 0) {
          const term = b[r] / den;
          b[r] = saved + rdel[r] * term;
          saved = ldel[j - 1 - r] * term;
        } else {
          if (r !== 0 || rdel[r] !== 0) b[r] = saved;
          saved = 0;
        }
      }
      b[j] = saved;
    }
    return { offset, vals: b };
  }
  const vals = new Array(ord).fill(0);
  for (let ii = 0; ii < ord; ii++) {
    const a = new Array(ord).fill(0);
    a[ii] = 1;
    vals[ii] = evaluateBasis(knots, curs, boundary, x, deriv, a, ord);
  }
  return { offset, vals };
}
function evaluateBasis(knots, curs, boundary, x, nder, a, ord) {
  let outer = ord - 1;
  if (boundary && nder === outer) return 0;
  let nd = nder;
  while (nd-- > 0) {
    for (let apt = 0; apt < outer; apt++) {
      a[apt] =
        (outer * (a[apt + 1] - a[apt])) /
        (knots[curs + apt] - knots[curs - outer + apt]);
    }
    outer--;
  }
  const rdel = [],
    ldel = [];
  for (let i = 0; i < outer; i++) {
    rdel[i] = knots[curs + i] - x;
    ldel[i] = x - knots[curs - i - 1];
  }
  while (outer-- > 0) {
    for (let s = 0; s <= outer; s++) {
      a[s] =
        (a[s + 1] * ldel[outer - s] + a[s] * rdel[s]) /
        (rdel[s] + ldel[outer - s]);
    }
  }
  return a[0];
}
// splineDesign の中核：knots はソート済みの完全な節点列。戻り値は行優先の2次元配列
function splineDesignCore(knotsIn, xs, ord, derivsArr, outerOk, ctx) {
  let knots = [...knotsIn];
  const nk = knots.length;
  const degree = ord - 1;
  const ncoef = nk - ord;
  const lo = knots[ord - 1],
    hi = knots[nk - ord];
  const needOuter = xs.some((x) => x < lo || x > hi);
  let useX = xs;
  let keep = xs.map((_, i) => i);
  if (needOuter) {
    if (!outerOk)
      fail(
        ctx,
        `the 'x' data must be in the range ${lo} to ${hi} unless you set 'outer.ok = TRUE'`,
      );
    // [knots[1], knots[nk]] の外は行ごとゼロ（ラッパーの規約）
    keep = [];
    useX = [];
    xs.forEach((x, i) => {
      if (knots[0] <= x && x <= knots[nk - 1]) {
        keep.push(i);
        useX.push(x);
      }
    });
    // 節点列を拡張して境界 span で評価できるようにする
    const dkn = [];
    for (let i = nk - 2; i >= 0; i--) dkn.push(knots[i + 1] - knots[i]);
    let extra = 0;
    for (let i = 0; i < dkn.length; i++)
      if (dkn[i] > 0) {
        extra = Math.max(0, ord - (i + 1));
        break;
      }
    knots = [
      ...new Array(degree).fill(knots[0]),
      ...knots,
      ...new Array(extra).fill(knots[nk - 1]),
    ];
  }
  const shift = needOuter ? degree : 0;
  const rows = Array.from({ length: xs.length }, () =>
    new Array(ncoef).fill(0),
  );
  useX.forEach((x, ui) => {
    const i = keep[ui];
    const d = derivsArr[i % derivsArr.length];
    if (d >= ord)
      fail(ctx, `derivs = ${d} >= ord = ${ord}, but should be in {0,.. ,ord-1}`);
    const { offset, vals } = splineBasisAt(knots, ord, x, d);
    for (let j = 0; j < ord; j++) {
      const col = offset + j - shift;
      if (col >= 0 && col < ncoef) rows[i][col] = vals[j];
    }
  });
  return rows;
}
function rowsToMat(ctx, rows, rowNames = null, colNames = null) {
  const H = ctx.H;
  const nr = rows.length;
  const nc = rows[0]?.length ?? 0;
  const flat = new Array(nr * nc);
  rows.forEach((row, i) => row.forEach((v, j) => (flat[j * nr + i] = v)));
  return H.matOf(flat, [nr, nc], [rowNames, colNames]);
}
const splineDesignFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["knots", "x", "ord", "derivs", "outer.ok", "sparse"]);
  const knots = H.vec(b.req("knots")).map((v) => Number(v));
  if (!knots.length) fail(ctx, "must have at least 'ord' knots");
  const sorted = [...knots].sort((a, c) => a - c);
  const x = H.vec(b.req("x")).map((v) => Number(v));
  const ord = b.has("ord") ? Math.trunc(scalarNum(ctx, b.val("ord"), "'ord'")) : 4;
  if (ord > sorted.length || ord < 1)
    fail(ctx, "'ord' must be positive integer, at most the number of knots");
  const derivs = b.has("derivs")
    ? H.vec(b.val("derivs")).map((v) => Math.trunc(Number(v)))
    : [0];
  if (derivs.length > x.length)
    fail(ctx, "length of 'derivs' is larger than length of 'x'");
  if (!derivs.length) fail(ctx, "empty 'derivs'");
  const outerOk = b.has("outer.ok") ? asLogical(ctx, b.val("outer.ok")) === true : false;
  if (b.has("sparse") && asLogical(ctx, b.val("sparse")) === true)
    fail(ctx, "splineDesign: sparse=TRUE（疎行列）は値モデルで表せないため未対応です");
  if (!outerOk && sorted.length < 2 * ord - 1)
    fail(ctx, `need at least 2*ord -1 (=${2 * ord - 1}) knots`);
  const rows = splineDesignCore(sorted, x, ord, derivs, outerOk, ctx);
  return rowsToMat(ctx, rows);
};
const splineDesFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["knots", "x", "ord", "derivs", "outer.ok", "sparse"]);
  const knotsRaw = H.vec(b.req("knots")).map((v) => Number(v));
  const knots = [...knotsRaw].sort((a, c) => a - c);
  const x = H.vec(b.req("x")).map((v) => Number(v));
  const ord = b.has("ord") ? Math.trunc(scalarNum(ctx, b.val("ord"), "'ord'")) : 4;
  const derivs = b.has("derivs")
    ? H.vec(b.val("derivs")).map((v) => Math.trunc(Number(v)))
    : new Array(x.length).fill(0);
  const outerOk = b.has("outer.ok") ? asLogical(ctx, b.val("outer.ok")) === true : false;
  if (b.has("sparse") && asLogical(ctx, b.val("sparse")) === true)
    fail(ctx, "spline.des: sparse=TRUE（疎行列）は値モデルで表せないため未対応です");
  const rows = splineDesignCore(knots, x, ord, derivs.length ? derivs : [0], outerOk, ctx);
  return H.listOf(
    [knots, ord, derivs.length === x.length ? derivs : x.map((_, i) => derivs[i % derivs.length]), rowsToMat(ctx, rows)],
    ["knots", "order", "derivs", "design"],
  );
};
// 分位点（type 7）
function quantile7(sortedXs, prob) {
  const n = sortedXs.length;
  if (n === 1) return sortedXs[0];
  const h = (n - 1) * prob;
  const lo = Math.floor(h);
  if (lo >= n - 1) return sortedXs[n - 1];
  return sortedXs[lo] + (h - lo) * (sortedXs[lo + 1] - sortedXs[lo]);
}
function makeKnots(ctx, xsInside, df, ord, intercept) {
  const nIknots = df - ord + (1 - (intercept ? 1 : 0));
  if (nIknots < 0) {
    warn(ctx, `'df' was too small; have used ${ord - (1 - (intercept ? 1 : 0))}`);
    return [];
  }
  if (nIknots === 0) return [];
  const sorted = [...xsInside].sort((a, c) => a - c);
  const out = [];
  for (let i = 1; i <= nIknots; i++) out.push(quantile7(sorted, i / (nIknots + 1)));
  return out;
}
function basisAttrsMat(ctx, mat, clsName, attrs) {
  mat.cls = [clsName, "basis", "matrix"];
  mat.attrs = attrs;
  return mat;
}
function bsImpl(ctx, xsRaw, xNames, opts) {
  const H = ctx.H;
  const { degree, intercept } = opts;
  const ord = degree + 1;
  const boundary = [...opts.boundary].sort((a, c) => a - c);
  const naMask = xsRaw.map((v) => H.isNA(v));
  const xs = xsRaw.filter((_, i) => !naMask[i]);
  const outside = xs.map((v) => v < boundary[0] || v > boundary[1]);
  let knots = opts.knots;
  if (knots === null) {
    if (opts.df === null || opts.df === undefined) knots = [];
    else {
      const inside = xs.filter((_, i) => !outside[i]);
      knots = makeKnots(ctx, inside, opts.df, ord, intercept);
    }
  }
  if (!knots.every(Number.isFinite)) fail(ctx, "non-finite knots");
  const Aknots = [
    ...new Array(ord).fill(boundary[0]),
    ...knots,
    ...new Array(ord).fill(boundary[1]),
  ].sort((a, c) => a - c);
  const ncolFull = Aknots.length - ord;
  const rows = Array.from({ length: xs.length }, () =>
    new Array(ncolFull).fill(0),
  );
  const insideIdx = [];
  xs.forEach((v, i) => {
    if (!outside[i]) insideIdx.push(i);
  });
  if (insideIdx.length) {
    const sub = splineDesignCore(
      Aknots,
      insideIdx.map((i) => xs[i]),
      ord,
      [0],
      false,
      ctx,
    );
    insideIdx.forEach((xi, k) => (rows[xi] = sub[k]));
  }
  // 境界外はピボット点での Taylor 外挿（bs の原実装の規約）
  const gamma = [1, 1, 2, 6, 24, 120, 720];
  const extrapolate = (idxList, pivot) => {
    if (!idxList.length) return;
    const tt = splineDesignCore(
      Aknots,
      new Array(ord).fill(pivot),
      ord,
      Array.from({ length: ord }, (_, d) => d),
      false,
      ctx,
    );
    for (const i of idxList) {
      const dx = xs[i] - pivot;
      const powers = Array.from({ length: ord }, (_, d) => dx ** d);
      for (let j = 0; j < ncolFull; j++) {
        let s = 0;
        for (let d = 0; d < ord; d++) s += powers[d] * (tt[d][j] / gamma[d]);
        rows[i][j] = s;
      }
    }
  };
  const ol = xs.map((v, i) => i).filter((i) => xs[i] < boundary[0]);
  const orr = xs.map((v, i) => i).filter((i) => xs[i] > boundary[1]);
  if (ol.length || orr.length) {
    if (opts.warnOutside !== false)
      warn(ctx, "some 'x' values beyond boundary knots may cause ill-conditioned bases");
    if (ol.length) {
      const e = 1 / 4;
      const pivot = (1 - e) * boundary[0] + e * Aknots[ord];
      extrapolate(ol, pivot);
    }
    if (orr.length) {
      const e = 1 / 4;
      const pivot = (1 - e) * boundary[1] + e * Aknots[Aknots.length - ord - 1];
      extrapolate(orr, pivot);
    }
  }
  const useRows = intercept ? rows : rows.map((r) => r.slice(1));
  const ncol = ncolFull - (intercept ? 0 : 1);
  // NA の x には NA 行を戻す
  const full = [];
  let ptr = 0;
  xsRaw.forEach((_, i) => {
    if (naMask[i]) full.push(new Array(ncol).fill(H.NA));
    else full.push(useRows[ptr++]);
  });
  const mat = rowsToMat(
    ctx,
    full,
    xNames,
    Array.from({ length: ncol }, (_, i) => String(i + 1)),
  );
  return basisAttrsMat(ctx, mat, "bs", {
    degree: [degree],
    knots: [...knots],
    "Boundary.knots": boundary,
    intercept: [intercept],
  });
}
const bsFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "df", "knots", "degree", "intercept", "Boundary.knots", "warn.outside"], { dots: true });
  // バッチ56（R-R13-01(b)）：実 R 4.3.3（splines::bs）では未知名前付き
  // 引数の検出が必須引数 x の missing より先に来る（unused argument）。
  const badBs = b.dots.find((d) => d.name);
  if (badBs) fail(ctx, `unused argument (${badBs.name} = ${H.show(badBs.value)})`);
  const xv = b.req("x");
  if (isDf(xv) || H.isList(xv)) fail(ctx, "bs: 'x' が不正です");
  // バッチ60（R17-07）：文字列の x は実 R 4.3.3（splines::bs）では
  // 数値化で NA になり "missing value where TRUE/FALSE needed" で
  // 停止する（bs('a') で実測、強制変換の警告付き）。従来は NaN の
  // まま基底計算に進みゼロ行列を捏造していた。
  if (H.vec(xv).some((v) => typeof v === "string")) {
    warn(ctx, "NAs introduced by coercion");
    fail(ctx, "missing value where TRUE/FALSE needed");
  }
  const xs = H.vec(xv).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  const degree = b.has("degree") ? Math.trunc(scalarNum(ctx, b.val("degree"), "'degree'")) : 3;
  if (degree < 1) fail(ctx, "'degree' must be integer >= 1");
  const intercept = b.has("intercept") ? asLogical(ctx, b.val("intercept")) === true : false;
  const finite = xs.filter((v) => !H.isNA(v));
  // FIX53-R（D-R10-1）：空入力は実 R 4.3.3 どおり splineDesign の
  // エラーで停止する（従来は内部で未捕捉 JS 例外／矛盾行列を返した）。
  if (!finite.length)
    fail(ctx, "length of 'derivs' is larger than length of 'x'");
  const boundary = b.has("Boundary.knots")
    ? H.vec(b.val("Boundary.knots")).map((v) => Number(v))
    : [Math.min(...finite), Math.max(...finite)];
  const knots = b.has("knots") && b.val("knots") !== null
    ? H.vec(b.val("knots")).map((v) => Number(v))
    : null;
  const df = b.has("df") && b.val("df") !== null ? scalarNum(ctx, b.val("df"), "'df'") : null;
  return bsImpl(ctx, xs, H.namesOf(xv), {
    degree,
    intercept,
    boundary,
    knots,
    df,
    warnOutside: b.has("warn.outside") ? asLogical(ctx, b.val("warn.outside")) === true : true,
  });
};
function nsImpl(ctx, xsRaw, xNames, opts) {
  const H = ctx.H;
  const { intercept } = opts;
  const boundary = [...opts.boundary].sort((a, c) => a - c);
  const naMask = xsRaw.map((v) => H.isNA(v));
  const xs = xsRaw.filter((_, i) => !naMask[i]);
  const outside = xs.map((v) => v < boundary[0] || v > boundary[1]);
  let knots = opts.knots;
  const derivedKnots =
    opts.knots === null && opts.df !== null && opts.df !== undefined;
  if (knots === null) {
    if (opts.df === null || opts.df === undefined) knots = [];
    else {
      const inside = xs.filter((_, i) => !outside[i]);
      const nIknots = Math.max(0, opts.df - 1 - (intercept ? 1 : 0));
      if (opts.df - 1 - (intercept ? 1 : 0) < 0)
        warn(ctx, `'df' was too small; have used ${1 + (intercept ? 1 : 0)}`);
      const sorted = [...inside].sort((a, c) => a - c);
      knots = [];
      for (let i = 1; i <= nIknots; i++)
        knots.push(quantile7(sorted, i / (nIknots + 1)));
    }
  }
  if (!knots.every(Number.isFinite)) fail(ctx, "non-finite knots");
  // バッチ59（R16-03）：splines::ns の原実装にある境界一致の処理。
  // df 由来の節点が境界節点と一致したら、全て一致する側は停止し、
  // 一部一致は内側へずらして警告する（実 R 4.3.3 実測：
  // ns(c(1, 1), 2) は "all interior knots match left boundary knot"、
  // ns(c(1, 2, 2), 2) は right 側、ns(c(1, 1, 2, 3), 3) は警告）。
  // 従来は退化した節点列のまま計算し NaN 行列等を捏造していた。
  if (derivedKnots && knots.length) {
    let shoved = false;
    if (knots.some((k) => k === boundary[0])) {
      if (knots.every((k) => k === boundary[0]))
        fail(ctx, "all interior knots match left boundary knot");
      const piv = boundary[0];
      const nxt = Math.min(...knots.filter((k) => k > piv));
      knots = knots.map((k) => (k === piv ? k + (nxt - piv) / 8 : k));
      shoved = true;
    }
    if (knots.some((k) => k === boundary[1])) {
      if (knots.every((k) => k === boundary[1]))
        fail(ctx, "all interior knots match right boundary knot");
      const piv = boundary[1];
      const prv = Math.max(...knots.filter((k) => k < piv));
      knots = knots.map((k) => (k === piv ? k - (piv - prv) / 8 : k));
      shoved = true;
    }
    if (shoved)
      warn(ctx, "shoving 'interior' knots matching boundary knots to inside");
  }
  // 節点が右境界を超えると実 R は splineDesign の .Call が
  // "NA/NaN/Inf in foreign function call (arg 1)" で停止する
  // （ns(1, 2, 3)、ns(c(1, 2), knots = 5) 等で実測。左境界未満の
  // 節点は実 R でも正常に計算されるため対象にしない）。
  if (knots.some((k) => k > boundary[1]))
    fail(ctx, "NA/NaN/Inf in foreign function call (arg 1)");
  const Aknots = [
    ...new Array(4).fill(boundary[0]),
    ...knots,
    ...new Array(4).fill(boundary[1]),
  ].sort((a, c) => a - c);
  const m = Aknots.length - 4;
  const rows = Array.from({ length: xs.length }, () => new Array(m).fill(0));
  const insideIdx = xs.map((_, i) => i).filter((i) => !outside[i]);
  if (insideIdx.length) {
    const sub = splineDesignCore(Aknots, insideIdx.map((i) => xs[i]), 4, [0], false, ctx);
    insideIdx.forEach((xi, k) => (rows[xi] = sub[k]));
  }
  // 境界外は線形外挿（ns の原実装の規約）
  const extrapolateLin = (idxList, pivot) => {
    if (!idxList.length) return;
    const tt = splineDesignCore(Aknots, [pivot, pivot], 4, [0, 1], false, ctx);
    for (const i of idxList) {
      const dx = xs[i] - pivot;
      for (let j = 0; j < m; j++) rows[i][j] = tt[0][j] + dx * tt[1][j];
    }
  };
  extrapolateLin(xs.map((_, i) => i).filter((i) => xs[i] < boundary[0]), boundary[0]);
  extrapolateLin(xs.map((_, i) => i).filter((i) => xs[i] > boundary[1]), boundary[1]);
  // 自然スプライン制約：境界での2階微分を0にする方向を qr.qty で除去
  const constRows = splineDesignCore(Aknots, [...boundary], 4, [2, 2], false, ctx);
  let basisRows = rows;
  let constMat = constRows;
  if (!intercept) {
    basisRows = rows.map((r) => r.slice(1));
    constMat = constRows.map((r) => r.slice(1));
  }
  const mm = basisRows[0].length;
  // t(const) は mm×2 行列（列優先）。dqrdc2 で QR し Q' を t(basis) に適用
  const constFlat = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < mm; i++) constFlat.push(constMat[j][i]);
  const z = dqrdc2(constFlat, mm, 2, 1e-7);
  const parts = { qr: z.qr, qraux: z.qraux, pivot: z.pivot, n: mm, p: 2, mat: null };
  // t(basis): mm × nx（列＝各 x 点）
  const nx = xs.length;
  const tBasisFlat = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < mm; j++) tBasisFlat.push(basisRows[i][j]);
  const qty = dqrApply(ctx, parts, H.matOf(tBasisFlat, [mm, nx]), 1000, "qty", 2);
  // 先頭2行を除き転置して戻す（qty は列優先：要素 (j, i) は qty[i * mm + j]）
  const outRows = Array.from({ length: nx }, (_, i) => {
    const row = [];
    for (let j = 2; j < mm; j++) row.push(qty[i * mm + j]);
    return row;
  });
  const ncol = mm - 2;
  const full = [];
  let ptr = 0;
  xsRaw.forEach((_, i) => {
    if (naMask[i]) full.push(new Array(ncol).fill(H.NA));
    else full.push(outRows[ptr++]);
  });
  // バッチ59（R16-03）安全網：非 NA の入力行に NaN が残る退化形
  // （退化した境界と境界外の点の組など）は、実 R では splineDesign
  // の .Call が同じ文言で停止する経路に対応する。
  for (let i = 0; i < full.length; i++)
    if (
      !naMask[i] &&
      full[i].some((v) => typeof v === "number" && Number.isNaN(v))
    )
      fail(ctx, "NA/NaN/Inf in foreign function call (arg 1)");
  const mat = rowsToMat(
    ctx,
    full,
    xNames,
    Array.from({ length: ncol }, (_, i) => String(i + 1)),
  );
  return basisAttrsMat(ctx, mat, "ns", {
    degree: [3],
    knots: [...knots],
    "Boundary.knots": boundary,
    intercept: [intercept],
  });
}
const nsFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "df", "knots", "intercept", "Boundary.knots"], { dots: true });
  // バッチ56（R-R13-01(b)）：bs と同根（splines::ns も実 R 4.3.3 では
  // 未知名前付き引数が x の missing より先に unused argument）。
  const badNs = b.dots.find((d) => d.name);
  if (badNs) fail(ctx, `unused argument (${badNs.name} = ${H.show(badNs.value)})`);
  const xv = b.req("x");
  if (isDf(xv) || H.isList(xv)) fail(ctx, "ns: 'x' が不正です");
  // バッチ60（R17-07）：文字列の x は実 R 4.3.3（splines::ns）では
  // "non-numeric argument to binary operator" で停止する
  // （ns('a') で実測。bs と同族の x 型検証欠如）。
  if (H.vec(xv).some((v) => typeof v === "string"))
    fail(ctx, "non-numeric argument to binary operator");
  const xs = H.vec(xv).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  const intercept = b.has("intercept") ? asLogical(ctx, b.val("intercept")) === true : false;
  const finite = xs.filter((v) => !H.isNA(v));
  // FIX53-R（D-R10-1）：空入力は実 R 4.3.3 どおり停止する。
  if (!finite.length)
    fail(ctx, "length of 'derivs' is larger than length of 'x'");
  // バッチ59（R16-03）：実 R の ns は Boundary.knots が欠けた長さ1の
  // x に対して境界を x * c(7, 9) / 8 に広げる（splines::ns の原実装）。
  // 従来は [x, x] の退化境界で計算し NaN 行列を捏造していた
  // （ns(1, 2) 等）。
  const boundary = b.has("Boundary.knots")
    ? H.vec(b.val("Boundary.knots")).map((v) => Number(v))
    : finite.length === 1
      ? [finite[0] * (7 / 8), finite[0] * (9 / 8)].sort((a, c) => a - c)
      : [Math.min(...finite), Math.max(...finite)];
  const knots = b.has("knots") && b.val("knots") !== null
    ? H.vec(b.val("knots")).map((v) => Number(v))
    : null;
  const df = b.has("df") && b.val("df") !== null ? scalarNum(ctx, b.val("df"), "'df'") : null;
  return nsImpl(ctx, xs, H.namesOf(xv), { intercept, boundary, knots, df });
};
function predictBasisFn(kind) {
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, ["object", "newx"], { dots: true });
    const object = b.req("object");
    if (!b.has("newx") || b.val("newx") === undefined) return object;
    const newx = H.vec(b.val("newx")).map((v) => (H.isNA(v) ? H.NA : Number(v)));
    const knotsAttr = H.attrOf(object, "knots");
    const boundaryAttr = H.attrOf(object, "Boundary.knots");
    const interceptAttr = H.attrOf(object, "intercept");
    const knots = knotsAttr === null ? [] : H.vec(knotsAttr).map(Number);
    const boundary = H.vec(boundaryAttr).map(Number);
    const intercept = interceptAttr ? H.vec(interceptAttr)[0] === true : false;
    if (kind === "bs") {
      const degreeAttr = H.attrOf(object, "degree");
      const degree = degreeAttr ? Math.trunc(Number(H.vec(degreeAttr)[0])) : 3;
      return bsImpl(ctx, newx, H.namesOf(b.val("newx")), {
        degree,
        intercept,
        boundary,
        knots,
        df: null,
        warnOutside: true,
      });
    }
    return nsImpl(ctx, newx, H.namesOf(b.val("newx")), {
      intercept,
      boundary,
      knots,
      df: null,
    });
  };
}

// ================= poly／contr.poly =================
// stats::poly の直交多項式行列（qr 分解経由の原実装どおりに構成する）
function orthoPolyCore(ctx, xs, degree) {
  const H = ctx.H;
  const n = xs.length;
  const xbar = xs.reduce((a, c) => a + c, 0) / n;
  const xc = xs.map((v) => v - xbar);
  const p = degree + 1;
  const flat = [];
  for (let j = 0; j < p; j++) for (let i = 0; i < n; i++) flat.push(xc[i] ** j);
  const zd = dqrdc2(flat, n, p, 1e-7);
  if (zd.rank < degree) fail(ctx, "'degree' must be less than number of unique points");
  const z = new Array(n * p).fill(0);
  for (let i = 0; i < p; i++) z[i * n + i] = zd.qr[i * n + i];
  const parts = { qr: zd.qr, qraux: zd.qraux, pivot: zd.pivot, rank: zd.rank, n, p, mat: null };
  const Zflat = dqrApply(ctx, parts, H.matOf(z, [n, p]), 10000, "qy");
  const norm2 = [];
  for (let j = 0; j < p; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Zflat[j * n + i] ** 2;
    norm2.push(s);
  }
  const alpha = [];
  for (let j = 0; j < degree; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += xc[i] * Zflat[j * n + i] ** 2;
    alpha.push(s / norm2[j] + xbar);
  }
  const norm2Ext = [1, ...norm2];
  // 列を sqrt(norm2) で割って正規化し、先頭列（定数）を落とす
  const rows = Array.from({ length: n }, (_, i) => {
    const row = [];
    for (let j = 1; j < p; j++) row.push(Zflat[j * n + i] / Math.sqrt(norm2[j]));
    return row;
  });
  return { rows, alpha, norm2Ext };
}
function polyCoefsRows(ctx, xs, degree, alpha, norm2Ext) {
  // coefs から再帰で構成する（predict.poly の経路）
  const n = xs.length;
  const Z = Array.from({ length: n }, () => new Array(degree + 1).fill(1));
  for (let i = 0; i < n; i++) Z[i][1] = xs[i] - alpha[0];
  for (let deg = 2; deg <= degree; deg++)
    for (let i = 0; i < n; i++)
      Z[i][deg] =
        (xs[i] - alpha[deg - 1]) * Z[i][deg - 1] -
        (norm2Ext[deg] / norm2Ext[deg - 1]) * Z[i][deg - 2];
  return Z.map((row) =>
    row.slice(1).map((v, j) => v / Math.sqrt(norm2Ext[j + 2])),
  );
}
const polyFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "degree", "coefs", "raw", "simple"], { dots: true });
  const xv = b.req("x");
  if (H.isMat(xv)) fail(ctx, "poly: 行列入力（polym）は未対応です");
  if (isDf(xv) || H.isList(xv)) fail(ctx, "poly: 'x' が不正です");
  const xs = H.vec(xv).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  const degree = b.has("degree") ? Math.trunc(scalarNum(ctx, b.val("degree"), "'degree'")) : 1;
  if (degree < 1) fail(ctx, "'degree' must be at least 1");
  const raw = b.has("raw") ? asLogical(ctx, b.val("raw")) === true : false;
  const simple = b.has("simple") ? asLogical(ctx, b.val("simple")) === true : false;
  const colNames = Array.from({ length: degree }, (_, i) => String(i + 1));
  if (raw) {
    const rows = xs.map((v) =>
      Array.from({ length: degree }, (_, j) => (H.isNA(v) ? H.NA : v ** (j + 1))),
    );
    const mat = rowsToMat(ctx, rows, null, colNames);
    if (simple) return mat;
    mat.cls = ["poly", "matrix"];
    mat.attrs = { degree: Array.from({ length: degree }, (_, i) => i + 1) };
    return mat;
  }
  if (xs.some((v) => H.isNA(v))) fail(ctx, "missing values are not allowed in 'poly'");
  if (b.has("coefs") && b.val("coefs") !== null) {
    const coefs = b.val("coefs");
    if (!H.isList(coefs)) fail(ctx, "poly: 'coefs' が不正です");
    const nm = H.listNames(coefs);
    const alpha = H.vec(coefs.items[nm.indexOf("alpha")]).map(Number);
    const norm2 = H.vec(coefs.items[nm.indexOf("norm2")]).map(Number);
    const rows = polyCoefsRows(ctx, xs, degree, alpha, norm2);
    const mat = rowsToMat(ctx, rows, null, colNames);
    if (simple) return mat;
    mat.cls = ["poly", "matrix"];
    mat.attrs = {
      coefs: H.listOf([alpha, norm2], ["alpha", "norm2"]),
      degree: Array.from({ length: degree }, (_, i) => i + 1),
    };
    return mat;
  }
  const uniq = new Set(xs);
  if (degree >= uniq.size)
    fail(ctx, "'degree' must be less than number of unique points");
  const { rows, alpha, norm2Ext } = orthoPolyCore(ctx, xs, degree);
  const mat = rowsToMat(ctx, rows, null, colNames);
  if (simple) return mat;
  mat.cls = ["poly", "matrix"];
  mat.attrs = {
    coefs: H.listOf([alpha, norm2Ext], ["alpha", "norm2"]),
    degree: Array.from({ length: degree }, (_, i) => i + 1),
  };
  return mat;
};
const predictPolyFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["object", "newdata"], { dots: true });
  const object = b.req("object");
  if (!b.has("newdata") || b.val("newdata") === undefined) return object;
  const xs = H.vec(b.val("newdata")).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  const degreeAttr = H.attrOf(object, "degree");
  const degree = Math.max(...H.vec(degreeAttr).map((v) => Math.trunc(Number(v))));
  const colNames = Array.from({ length: degree }, (_, i) => String(i + 1));
  const coefs = H.attrOf(object, "coefs");
  if (coefs === null) {
    const rows = xs.map((v) =>
      Array.from({ length: degree }, (_, j) => (H.isNA(v) ? H.NA : v ** (j + 1))),
    );
    return rowsToMat(ctx, rows, null, colNames);
  }
  const nm = H.listNames(coefs);
  const alpha = H.vec(coefs.items[nm.indexOf("alpha")]).map(Number);
  const norm2 = H.vec(coefs.items[nm.indexOf("norm2")]).map(Number);
  const rows = polyCoefsRows(ctx, xs, degree, alpha, norm2);
  return rowsToMat(ctx, rows, null, colNames);
};
const contrPolyFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["n", "scores", "contrasts", "sparse"]);
  const nv = b.req("n");
  let levs, n;
  const nvec = H.vec(nv);
  if (!H.isMat(nv) && nvec.length === 1 && typeof nvec[0] === "number") {
    n = Math.trunc(nvec[0]);
    levs = Array.from({ length: n }, (_, i) => i + 1);
  } else {
    levs = nvec;
    n = levs.length;
  }
  if (n < 2) fail(ctx, `contrasts not defined for ${n - 1} degrees of freedom`);
  if (n > 95)
    fail(ctx, `orthogonal polynomials cannot be represented accurately enough for ${n - 1} degrees of freedom`);
  const scores = b.has("scores")
    ? H.vec(b.val("scores")).map((v) => Number(v))
    : Array.from({ length: n }, (_, i) => i + 1);
  if (scores.length !== n) fail(ctx, "'scores' argument is of the wrong length");
  if (new Set(scores).size !== n) fail(ctx, "'scores' must all be different numbers");
  if (b.has("sparse") && asLogical(ctx, b.val("sparse")) === true)
    fail(ctx, "contr.poly: sparse=TRUE（疎行列）は値モデルで表せないため未対応です");
  const contrasts = b.has("contrasts") ? asLogical(ctx, b.val("contrasts")) !== false : true;
  const mean = scores.reduce((a, c) => a + c, 0) / n;
  const y = scores.map((v) => v - mean);
  const flat = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) flat.push(y[i] ** j);
  const zd = dqrdc2(flat, n, n, 1e-7);
  const z = new Array(n * n).fill(0);
  for (let i = 0; i < n; i++) z[i * n + i] = zd.qr[i * n + i];
  const parts = { qr: zd.qr, qraux: zd.qraux, pivot: zd.pivot, rank: n, n, p: n, mat: null };
  const Zflat = dqrApply(ctx, parts, H.matOf(z, [n, n]), 10000, "qy");
  const rows = Array.from({ length: n }, (_, i) => {
    const row = [];
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let ii = 0; ii < n; ii++) s += Zflat[j * n + ii] ** 2;
      row.push(Zflat[j * n + i] / Math.sqrt(s));
    }
    return row;
  });
  let colNames = Array.from({ length: n }, (_, j) => `^${j}`);
  if (contrasts) {
    const repl = [".L", ".Q", ".C"];
    for (let k = 0; k < Math.min(3, n - 1); k++) colNames[k + 1] = repl[k];
    const sub = rows.map((r) => r.slice(1));
    return rowsToMat(ctx, sub, null, colNames.slice(1));
  }
  rows.forEach((r) => (r[0] = 1));
  return rowsToMat(ctx, rows, null, colNames);
};

// ================= kde2d（MASS） =================
function bandwidthNrd(ctx, xs) {
  const H = ctx.H;
  const sorted = [...xs].sort((a, c) => a - c);
  const iqr = quantile7(sorted, 0.75) - quantile7(sorted, 0.25);
  const mean = xs.reduce((a, c) => a + c, 0) / xs.length;
  const variance =
    xs.reduce((a, c) => a + (c - mean) ** 2, 0) / (xs.length - 1);
  return 4 * 1.06 * Math.min(Math.sqrt(variance), iqr / 1.34) * xs.length ** (-1 / 5);
}
const kde2dFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "y", "h", "n", "lims"], { dots: true });
  // バッチ56（R-R13-01(b)）：MASS::kde2d も実 R 4.3.3 では未知名前付き
  // 引数が必須引数の missing より先に unused argument になる。
  const badKde = b.dots.find((d) => d.name);
  if (badKde) fail(ctx, `unused argument (${badKde.name} = ${H.show(badKde.value)})`);
  const xs = H.vec(b.req("x")).map((v) => Number(v));
  const ys = H.vec(b.req("y")).map((v) => Number(v));
  if (xs.length !== ys.length) fail(ctx, "data vectors must be the same length");
  if (xs.some((v) => !Number.isFinite(v)) || ys.some((v) => !Number.isFinite(v)))
    fail(ctx, "missing or infinite values in the data are not allowed");
  const nArg = b.has("n") ? H.vec(b.val("n")).map((v) => Math.trunc(Number(v))) : [25];
  const n1 = nArg[0],
    n2 = nArg.length > 1 ? nArg[1] : nArg[0];
  const lims = b.has("lims")
    ? H.vec(b.val("lims")).map((v) => Number(v))
    : [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  if (lims.some((v) => !Number.isFinite(v)))
    fail(ctx, "only finite values are allowed in 'lims'");
  let h = b.has("h")
    ? H.vec(b.val("h")).map((v) => Number(v))
    : [bandwidthNrd(ctx, xs), bandwidthNrd(ctx, ys)];
  if (h.length === 1) h = [h[0], h[0]];
  // バッチ59（R16-03）：長さ1データでは bandwidth.nrd が NA を返し、
  // 実 R は any(h <= 0) の判定が NA になって "missing value where
  // TRUE/FALSE needed" で停止する。従来は NaN の帯域幅のまま格子を
  // 計算し NaN だらけの結果を捏造していた（kde2d(1, 2)）。
  if (h.some((v) => Number.isNaN(v)))
    fail(ctx, "missing value where TRUE/FALSE needed");
  if (h.some((v) => v <= 0)) fail(ctx, "bandwidths must be strictly positive");
  h = [h[0] / 4, h[1] / 4];
  const gx = Array.from({ length: n1 }, (_, i) => lims[0] + ((lims[1] - lims[0]) * i) / (n1 - 1));
  const gy = Array.from({ length: n2 }, (_, i) => lims[2] + ((lims[3] - lims[2]) * i) / (n2 - 1));
  const nx = xs.length;
  const dnorm = (v) => Math.exp(-0.5 * v * v) / Math.sqrt(2 * Math.PI);
  const rows = gy.map((gyi) =>
    gx.map((gxi) => {
      let s = 0;
      for (let k = 0; k < nx; k++)
        s += dnorm((gxi - xs[k]) / h[0]) * dnorm((gyi - ys[k]) / h[1]);
      return s / (nx * h[0] * h[1]);
    }),
  );
  // z の行は gx、列は gy（kde2d の z は length(gx) × length(gy)）
  const zRows = gx.map((_, i) => gy.map((_, j) => rows[j][i]));
  return H.listOf([gx, gy, rowsToMat(ctx, zRows)], ["x", "y", "z"]);
};

// ================= fractions（MASS） =================
function ratApprox(xs, cycles, maxDen) {
  const n = xs.length;
  const fin = xs.map((v) => typeof v === "number" && Number.isFinite(v));
  const Acols = [new Array(n).fill(1)];
  const Bcols = [xs.map((v) => (typeof v === "number" ? Math.floor(v) : NaN))];
  let r = xs.map((v, i) => (typeof v === "number" ? v - Bcols[0][i] : NaN));
  let len = 0;
  for (;;) {
    const which = xs.map((_, i) => fin[i] && r[i] > 1 / maxDen);
    if (!which.some(Boolean)) break;
    len += 1;
    if (len > cycles) break;
    const a = new Array(n).fill(0);
    const bcol = new Array(n).fill(1);
    for (let i = 0; i < n; i++) {
      if (!which[i]) continue;
      a[i] = 1;
      r[i] = 1 / r[i];
      bcol[i] = Math.floor(r[i]);
      r[i] = r[i] - bcol[i];
    }
    Acols.push(a);
    Bcols.push(bcol);
  }
  let pq1 = [new Array(n).fill(1), new Array(n).fill(0)];
  let pq = [Bcols[0], new Array(n).fill(1)];
  const ncolB = Bcols.length;
  for (let l = 2; l <= ncolB; l++) {
    const pq0 = pq1;
    pq1 = pq;
    pq = [
      pq1[0].map((v, i) => Bcols[l - 1][i] * v + Acols[l - 1][i] * pq0[0][i]),
      pq1[1].map((v, i) => Bcols[l - 1][i] * v + Acols[l - 1][i] * pq0[1][i]),
    ];
  }
  const num = pq[0].map((v, i) => (fin[i] ? v : xs[i]));
  return [num, pq[1]];
}
function fmtRatInt(ctx, v) {
  const H = ctx.H;
  if (H.isNA(v)) return H.NA;
  if (!Number.isFinite(v)) return String(v);
  if (Number.isInteger(v) && Math.abs(v) < 1e15) return String(v);
  return H.formatRNum(v);
}
const fractionsFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "cycles", "max.denominator"], { dots: true });
  const x = b.req("x");
  // FIX53-R（D-R10-1）：NULL は実 R 4.3.3 どおり数学関数の型エラー
  // （従来は未捕捉 JS 例外の文面が漏出していた）。
  if (x === null) fail(ctx, "non-numeric argument to mathematical function");
  if (isDf(x) || H.isList(x)) fail(ctx, "fractions: 'x' が不正です");
  // バッチ61（R18-05）：文字列要素は実 R 4.3.3 では数学関数の型
  // エラーで停止する（fractions('a')／('')／('1')／c(1, 'a') を
  // 実測）。従来は Number() 変換で '' が 0 に、'a' が NaN に
  // 化けて値を捏造していた。複素数要素は実 R の
  // "unimplemented complex function" で停止する（実測）。
  // 論理値・NA・NaN・Inf は従来どおり受理される。
  for (const el of H.vec(x)) {
    if (typeof el === "string")
      fail(ctx, "non-numeric argument to mathematical function");
    if (H.isCxEl(el)) fail(ctx, "unimplemented complex function");
  }
  const cycles = b.has("cycles") ? scalarNum(ctx, b.val("cycles"), "'cycles'") : 10;
  const maxDen = b.has("max.denominator")
    ? scalarNum(ctx, b.val("max.denominator"), "'max.denominator'")
    : 2000;
  const els = H.vec(x).map((v) => (H.isNA(v) ? H.NA : Number(v)));
  const [num, den] = ratApprox(
    els.map((v) => (H.isNA(v) ? NaN : v)),
    cycles,
    maxDen,
  );
  const fracs = els.map((_, i) => {
    if (H.isNA(els[i])) return H.NA;
    return den[i] === 1 ? fmtRatInt(ctx, num[i]) : `${fmtRatInt(ctx, num[i])}/${fmtRatInt(ctx, den[i])}`;
  });
  const out = [...els];
  if (x.names) out.names = [...x.names];
  if (x.dim) {
    out.dim = [...x.dim];
    if (x.dimnames) out.dimnames = x.dimnames.map((d) => (d ? [...d] : null));
  }
  out.cls = ["fractions", ...(H.classOf(x) ?? [])];
  out.attrs = { ...(x.attrs ?? {}), fracs };
  return out;
};
const asFractionsFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  if ((H.classOf(x) ?? []).includes("fractions")) return x;
  return fractionsFn(ctx);
};
const isFractionsFn = (ctx) => {
  const H = ctx.H;
  const b = bindArgs(ctx, ["f"]);
  return (H.classOf(b.req("f")) ?? []).includes("fractions");
};

// ================= 複素数の sort／order／rev =================
function cxKeyCompare(H, a, b2) {
  const an = H.isNA(a),
    bn = H.isNA(b2);
  if (an && bn) return 0;
  if (an) return 1;
  if (bn) return -1;
  const ar = H.isCxEl(a) ? a.re : Number(a),
    ai = H.isCxEl(a) ? a.im : 0;
  const br = H.isCxEl(b2) ? b2.re : Number(b2),
    bi = H.isCxEl(b2) ? b2.im : 0;
  if (ar !== br) return ar < br ? -1 : 1;
  if (ai !== bi) return ai < bi ? -1 : 1;
  return 0;
}
const sortCxFn = (ctx) => {
  const H = ctx.H;
  const xv = ctx.vals[0];
  if (!H.isCxVec(xv)) return mathBuiltins.get(ctx.name)(ctx);
  const b = bindArgs(ctx, ["x", "decreasing", "na.last", "index.return"], { dots: true });
  const x = b.req("x");
  const decreasing = b.has("decreasing") ? asLogical(ctx, b.val("decreasing")) === true : false;
  const naLast = b.has("na.last") ? asLogical(ctx, b.val("na.last")) : H.NA;
  const indexReturn = b.has("index.return") ? asLogical(ctx, b.val("index.return")) === true : false;
  const els = H.vec(x);
  const nm = H.namesOf(x);
  let idx = els.map((_, i) => i);
  const nas = idx.filter((i) => H.isNA(els[i]));
  idx = idx.filter((i) => !H.isNA(els[i]));
  idx.sort((i, j) => {
    const c = cxKeyCompare(H, els[i], els[j]);
    return decreasing ? -c : c;
  });
  if (naLast === true) idx = idx.concat(nas);
  else if (naLast === false) idx = nas.concat(idx);
  const out = idx.map((i) => els[i]);
  out.ctype = "complex";
  const named = nm ? H.withNames(out, idx.map((i) => nm[i])) : out;
  if (indexReturn)
    return H.listOf([named, idx.map((i) => i + 1)], ["x", "ix"]);
  return named;
};
const orderCxFn = (ctx) => {
  const H = ctx.H;
  const anyCx = ctx.vals.some((v) => H.isCxVec(v));
  if (!anyCx) return mathBuiltins.get("order")(ctx);
  const b = bindArgs(ctx, [], { dots: true, nameOnly: ["na.last", "decreasing", "method"] });
  const vecs = b.dots.map((d) => H.vec(d.value));
  const naLast = b.has("na.last") ? asLogical(ctx, b.val("na.last")) !== false : true;
  const decreasing = b.has("decreasing") ? asLogical(ctx, b.val("decreasing")) === true : false;
  const n = vecs[0].length;
  const idx = Array.from({ length: n }, (_, i) => i);
  idx.sort((i, j) => {
    for (const v of vecs) {
      const a = v[i % v.length],
        bv = v[j % v.length];
      const an = H.isNA(a),
        bn = H.isNA(bv);
      if (an && bn) continue;
      if (an) return naLast ? 1 : -1;
      if (bn) return naLast ? -1 : 1;
      let c;
      if (H.isCxEl(a) || H.isCxEl(bv)) c = cxKeyCompare(H, a, bv);
      else if (typeof a === "string" || typeof bv === "string")
        c = String(a) < String(bv) ? -1 : String(a) > String(bv) ? 1 : 0;
      else c = Number(a) - Number(bv);
      if (c !== 0) return decreasing ? -c : c;
    }
    return i - j;
  });
  return idx.map((i) => i + 1);
};
const revCxFn = (ctx) => {
  const H = ctx.H;
  const xv = ctx.vals[0];
  if (!H.isCxVec(xv)) return mathBuiltins.get("rev")(ctx);
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  const out = [...H.vec(x)].reverse();
  out.ctype = "complex";
  const nm = H.namesOf(x);
  return nm ? H.withNames(out, [...nm].reverse()) : out;
};
function cxUnimplFn(name) {
  const orig = mathBuiltins.get(name);
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-05）：floor／ceiling の個数検査（実 R 4.3.3）。
    // trunc は Math グループの汎用関数で追加引数を受理する
    // （実 R 実測：trunc(1, 2) は 1）ため個数検査の対象外。
    if (name !== "trunc" && ctx.args.length !== 1)
      fail(ctx, `${ctx.args.length} arguments passed to '${name}' which requires 1`);
    if (H.isCxVec(ctx.vals[0])) fail(ctx, "unimplemented complex function");
    return orig(ctx);
  };
}
const cxDiv = (H, a, b2) => {
  if (Math.abs(b2.re) >= Math.abs(b2.im)) {
    const r = b2.im / b2.re;
    const d = b2.re + r * b2.im;
    return H.cxOf((a.re + r * a.im) / d, (a.im - r * a.re) / d);
  }
  const r = b2.re / b2.im;
  const d = b2.im + r * b2.re;
  return H.cxOf((r * a.re + a.im) / d, (r * a.im - a.re) / d);
};

// qr.solve(a, b)：a の QR 分解経由で a %*% x = b を解く
const qrSolveFn = (ctx) => {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い。
  const b = bindArgs(ctx, ["a", "b", "tol"]);
  const a = b.req("a");
  if (!H.isMat(a)) fail(ctx, "'a' is not a matrix");
  const qrObj = qrFn({
    ...ctx,
    args: [{ argName: "x" }],
    vals: [a],
    named: {},
    pos: [a],
  });
  return solveQrCore(ctx, qrObj, b.has("b") ? b.val("b") : null);
};

// ================= 登録 =================
const z2 = (H, re, im) => H.cxOf(re, im);
// min／max／range は複素数に対して実 R どおりエラーにする（非複素数は
// 従来の math ハンドラへ委譲。集約順で勝者だったのは math であり、
// statsdesc には min／max／range の登録は無い）
const extremeCxGuard = (name) => (ctx) => {
  const H = ctx.H;
  const hasCx = ctx.vals.some(
    (v) => Array.isArray(v) && H.vec(v).some((e) => H.isCxEl(e)),
  );
  if (hasCx) fail(ctx, "invalid 'type' (complex) of argument");
  return mathBuiltins.get(name)(ctx);
};
export const e11Builtins = new Map([
  ["min", extremeCxGuard("min")],
  ["max", extremeCxGuard("max")],
  ["range", extremeCxGuard("range")],
  ["qr", qrFn],
  ["qr.default", qrFn],
  ["splitIndices", splitIndicesFn],
  ["is.qr", isQrFn],
  ["qr.coef", qrCoefFn],
  ["qr.qty", qrQtyFn],
  ["qr.qy", qrQyFn],
  ["qr.resid", qrResidFn],
  ["qr.fitted", qrFittedFn],
  ["qr.R", qrRFn],
  ["qr.Q", qrQFn],
  ["qr.X", qrXFn],
  ["solve.qr", solveQrFn],
  ["qr.solve", qrSolveFn],
  ["determinant", determinantFn],
  // 複素数
  ["complex", complexFn],
  ["as.complex", asComplexFn],
  ["Re", cxPartFn("re")],
  ["Im", cxPartFn("im")],
  ["Mod", cxPartFn("mod")],
  ["Arg", cxPartFn("arg")],
  ["Conj", cxPartFn("conj")],
  ["abs", cxMath1("abs", (H, z) => Math.hypot(z.re, z.im), true)],
  ["sqrt", cxMath1("sqrt", (H, z) => cxSqrt(H, z))],
  ["exp", cxMath1("exp", (H, z) => cxExp(H, z))],
  ["expm1", cxMath1("expm1", (H, z) => { const e = cxExp(H, z); return z2(H, e.re - 1, e.im); })],
  ["log1p", cxMath1("log1p", (H, z) => cxLog(H, z2(H, 1 + z.re, z.im)))],
  ["log", logCxFn],
  ["log10", cxMath1("log10", (H, z) => { const l = cxLog(H, z); return z2(H, l.re / Math.log(10), l.im / Math.log(10)); })],
  ["log2", cxMath1("log2", (H, z) => { const l = cxLog(H, z); return z2(H, l.re / Math.log(2), l.im / Math.log(2)); })],
  ["sin", cxMath1("sin", (H, z) => z2(H, Math.sin(z.re) * Math.cosh(z.im), Math.cos(z.re) * Math.sinh(z.im)))],
  ["cos", cxMath1("cos", (H, z) => z2(H, Math.cos(z.re) * Math.cosh(z.im), -Math.sin(z.re) * Math.sinh(z.im)))],
  ["tan", cxMath1("tan", (H, z) => cxDiv(H, z2(H, Math.sin(z.re) * Math.cosh(z.im), Math.cos(z.re) * Math.sinh(z.im)), z2(H, Math.cos(z.re) * Math.cosh(z.im), -Math.sin(z.re) * Math.sinh(z.im))))],
  ["asin", cxMath1("asin", (H, z) => {
    const w = cxSqrt(H, z2(H, 1 - (z.re * z.re - z.im * z.im), -2 * z.re * z.im));
    const l = cxLog(H, z2(H, w.re - z.im, w.im + z.re));
    return z2(H, l.im, -l.re);
  })],
  ["acos", cxMath1("acos", (H, z) => cxAcosCore(H, z))],
  ["atan", cxMath1("atan", (H, z) => {
    const a = cxLog(H, z2(H, 1 + z.im, -z.re));
    const bq = cxLog(H, z2(H, 1 - z.im, z.re));
    return z2(H, -(a.im - bq.im) / 2, (a.re - bq.re) / 2);
  })],
  ["sinh", cxMath1("sinh", (H, z) => z2(H, Math.sinh(z.re) * Math.cos(z.im), Math.cosh(z.re) * Math.sin(z.im)))],
  ["cosh", cxMath1("cosh", (H, z) => z2(H, Math.cosh(z.re) * Math.cos(z.im), Math.sinh(z.re) * Math.sin(z.im)))],
  ["tanh", cxMath1("tanh", (H, z) => cxDiv(H, z2(H, Math.sinh(z.re) * Math.cos(z.im), Math.cosh(z.re) * Math.sin(z.im)), z2(H, Math.cosh(z.re) * Math.cos(z.im), Math.sinh(z.re) * Math.sin(z.im))))],
  ["asinh", cxMath1("asinh", (H, z) => {
    const w = cxSqrt(H, z2(H, z.re * z.re - z.im * z.im + 1, 2 * z.re * z.im));
    return cxLog(H, z2(H, z.re + w.re, z.im + w.im));
  })],
  ["acosh", cxMath1("acosh", (H, z) => {
    // R complex.c の z_acosh：acosh(z) = z_acos(z) * I（OS の cacosh の
    // 主値とは分枝が異なる。実 R 4.3.3 実測＋一次資料で確定）
    const a = cxAcosCore(H, z);
    return z2(H, -a.im, a.re);
  })],
  ["atanh", cxMath1("atanh", (H, z) => {
    const a = cxLog(H, z2(H, 1 + z.re, z.im));
    const bq = cxLog(H, z2(H, 1 - z.re, -z.im));
    return z2(H, (a.re - bq.re) / 2, (a.im - bq.im) / 2);
  })],
  ["prod", prodCxFn],
  ["cumsum", cumCxFn("cumsum")],
  ["cumprod", cumCxFn("cumprod")],
  ["diff", diffCxFn],
  ["round", cxRoundFn(false)],
  ["signif", cxRoundFn(true)],
  ["floor", cxUnimplFn("floor")],
  ["ceiling", cxUnimplFn("ceiling")],
  ["trunc", cxUnimplFn("trunc")],
  ["sort", sortCxFn],
  ["sort.int", sortCxFn],
  ["order", orderCxFn],
  ["rev", revCxFn],
  // リスト中核
  ["as.list", asListFn],
  ["list2DF", list2DFFn],
  ["split", splitFn],
  ["unsplit", unsplitFn],
  ["asplit", asplitFn],
  ["simplify2array", simplify2arrayFn],
  ["is.pairlist", isPairlistFn],
  ["rle", rleFn],
  ["inverse.rle", inverseRleFn],
  // 属性系
  ["attr", attrFn],
  ["attributes", attributesFn],
  ["dimnames", dimnamesFn],
  ["unclass", unclassFn],
  ["inherits", inheritsFn],
  ["structure", structureFn],
  // 制御リスト
  ["glm.control", glmControlFn],
  ["nls.control", nlsControlFn],
  ["loess.control", loessControlFn],
  ["rpart.control", rpartControlFn],
  // 補間
  ["approx", approxFn],
  ["spline", splineFn],
  // 線形回帰の作業関数
  ["lm.fit", lmFitFn],
  ["lm.wfit", lmWfitFn],
  ["lsfit", lsfitFn],
  ["ls.diag", lsDiagFn],
  ["cov.wt", covWtFn],
  ["ksmooth", ksmoothFn],
  // splines
  ["splineDesign", splineDesignFn],
  ["spline.des", splineDesFn],
  ["bs", bsFn],
  ["ns", nsFn],
  ["predict.bs", predictBasisFn("bs")],
  ["predict.ns", predictBasisFn("ns")],
  ["poly", polyFn],
  ["predict.poly", predictPolyFn],
  ["contr.poly", contrPolyFn],
  // MASS
  ["kde2d", kde2dFn],
  ["fractions", fractionsFn],
  ["as.fractions", asFractionsFn],
  ["is.fractions", isFractionsFn],
]);
