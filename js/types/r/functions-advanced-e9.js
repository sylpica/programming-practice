// 高度モード E9：R パッケージ追加（base＋stats＋utils の範囲外、高度差分）。
// ハンドラ契約は docs/audit/ADV-B4-SPEC.md 第4章。
// 対象は R 4.3.3 の同梱パッケージ（recommended: MASS 7.3-60 / KernSmooth
// 2.23-22 / boot 1.3-30 / cluster 2.1.6 / spatial 7.3-17 ほか）のうち、
// 原子的ベクトル→原子的ベクトルの純粋計算として値モデルで再現できる
// 26 関数のみ。意味論は実 R 4.3.3（照合用に復旧した r-base-core
// 4.3.3-2build2 と recommended パッケージ）の実測と一次資料
// （MASS/KernSmooth の CRAN ソース、R 4.3.3 本体ソース
// src/library/stats/src/{optimize,zeroin}.c、src/nmath/*.c）で裁定した
// （報告書 docs/audit/EXP-E9-R-PACKAGES.md に根拠を記録）。
// 値モデルの硬い制約（リスト・因子・行列・複素数・raw・関数値・環境なし）
// は従来どおりで、表現できない項目は参照側で未対応に名指ししている。

const isDf = (v) => v?.kind === "data.frame";

function fail(ctx, msg) {
  ctx.api.fail(msg, ctx.node);
}
function warn(ctx, text) {
  if (typeof ctx.api.note === "function")
    ctx.api.note(ctx.s, ctx.node, text, "warning");
}
function msgNote(ctx, text) {
  if (typeof ctx.api.note === "function") ctx.api.note(ctx.s, ctx.node, text);
}

// ---- 引数照合（functions-advanced-e6.js の bindArgs を複製。
// 出典：高度モード B4・R 数値班。SPEC 第4章：完全名→部分一致→位置）
function bindArgs(ctx, formals, opts = {}) {
  const { args, vals, api, node, H } = ctx;
  const dots = !!opts.dots;
  const nameOnly = new Set(opts.nameOnly ?? []);
  const matchFormals = formals.filter((f) => !nameOnly.has(f));
  const showV = (v) => H.show(v);
  const unusedFail = (a, v) =>
    api.fail(
      a.argName
        ? `unused argument (${a.argName} = ${showV(v)})`
        : `unused argument (${showV(v)})`,
      node,
    );
  const seenExact = new Set();
  for (const a of args) {
    if (a.argName && (formals.includes(a.argName) || nameOnly.has(a.argName))) {
      if (seenExact.has(a.argName))
        api.fail(
          `formal argument "${a.argName}" matched by multiple actual arguments`,
          node,
        );
      seenExact.add(a.argName);
    }
  }
  const hasPartial = args.some(
    (a) =>
      a.argName &&
      !formals.includes(a.argName) &&
      formals.some((f) => f.startsWith(a.argName)),
  );
  const hasPositional = args.some((a) => !a.argName);
  const result = new Map();
  const dotList = [];
  if (hasPartial && hasPositional) {
    const used = new Set();
    args.forEach((a, i) => {
      if (a.argName && (formals.includes(a.argName) || nameOnly.has(a.argName))) {
        result.set(a.argName, { value: vals[i], node: a.node });
        used.add(i);
      }
    });
    const restFormals = matchFormals.filter((f) => !result.has(f));
    let fi = 0;
    args.forEach((a, i) => {
      if (used.has(i)) return;
      if (!a.argName) {
        if (fi < restFormals.length) {
          result.set(restFormals[fi++], { value: vals[i], node: a.node });
          used.add(i);
        }
      }
    });
    args.forEach((a, i) => {
      if (used.has(i)) return;
      if (a.argName) {
        const cand = matchFormals.filter(
          (f) => f.startsWith(a.argName) && !result.has(f),
        );
        if (cand.length === 1) {
          result.set(cand[0], { value: vals[i], node: a.node });
          used.add(i);
          return;
        }
        if (cand.length > 1)
          api.fail(`argument ${i + 1} matches multiple formal arguments`, node);
      }
      if (dots) dotList.push({ name: a.argName ?? null, value: vals[i], node: a.node });
      else unusedFail(a, vals[i]);
    });
  } else {
    const used = new Set();
    args.forEach((a, i) => {
      if (a.argName && (formals.includes(a.argName) || nameOnly.has(a.argName))) {
        result.set(a.argName, { value: vals[i], node: a.node });
        used.add(i);
      }
    });
    let fi = 0;
    args.forEach((a, i) => {
      if (used.has(i) || a.argName) return;
      while (fi < matchFormals.length && result.has(matchFormals[fi])) fi++;
      if (fi < matchFormals.length) {
        result.set(matchFormals[fi++], { value: vals[i], node: a.node });
        used.add(i);
      }
    });
    args.forEach((a, i) => {
      if (used.has(i)) return;
      if (a.argName && !formals.includes(a.argName) && !nameOnly.has(a.argName)) {
        const cand = matchFormals.filter(
          (f) => f.startsWith(a.argName) && !result.has(f),
        );
        if (cand.length === 1) {
          result.set(cand[0], { value: vals[i], node: a.node });
          used.add(i);
          return;
        }
        if (cand.length > 1)
          api.fail(`argument ${i + 1} matches multiple formal arguments`, node);
      }
      if (dots) dotList.push({ name: a.argName ?? null, value: vals[i], node: a.node });
      else unusedFail(a, vals[i]);
    });
  }
  return {
    has: (n) => result.has(n),
    val: (n) => result.get(n)?.value,
    req: (n) => {
      if (!result.has(n))
        api.fail(`argument "${n}" is missing, with no default`, node);
      return result.get(n).value;
    },
    dots: dotList,
  };
}

// ---- 基本ヘルパー（E6 の同等物を複製） ----
function numVecE9(ctx, v, msg = "Non-numeric argument to mathematical function") {
  const H = ctx.H;
  if (isDf(v)) fail(ctx, "データフレームはこの関数の対象外です");
  if (v === null) return [];
  return H.vec(v).map((el) => {
    if (H.isNA(el)) return H.NA;
    if (typeof el === "number") return el;
    if (typeof el === "boolean") return el ? 1 : 0;
    fail(ctx, msg);
  });
}
function numScalar(ctx, v, dflt) {
  const H = ctx.H;
  if (v === undefined) return dflt;
  if (v === null) fail(ctx, "argument is of length zero");
  const el = H.vec(v)[0];
  if (H.isNA(el)) return H.NA;
  if (typeof el === "number") return el;
  if (typeof el === "boolean") return el ? 1 : 0;
  fail(ctx, "Non-numeric argument to mathematical function");
}
function logiScalar(ctx, v, dflt) {
  const H = ctx.H;
  if (v === undefined) return dflt;
  if (v === null) fail(ctx, "argument is of length zero");
  const el = H.vec(v)[0];
  if (H.isNA(el)) return H.NA;
  if (typeof el === "boolean") return el;
  if (typeof el === "number") return el !== 0;
  if (typeof el === "string") fail(ctx, "argument is not interpretable as logical");
  return !!H.truth(el);
}
function charScalar(ctx, v) {
  const H = ctx.H;
  if (v === undefined || v === null) return undefined;
  const el = H.vec(v)[0];
  if (H.isNA(el)) return H.NA;
  return typeof el === "string" ? el : H.show(el);
}
// match.arg（実 R の部分一致規則。失敗時は実 R の文言で停止）
// バッチ65（UC-R22-01 の裁定確定に伴う是正）：本ヘルパーの利用箇所は
// width.SJ の method、dpiCommon の scalest（dpih／dpik 共用）、dpik の
// kernel。dpik／dpih は KernSmooth パッケージの関数で、本環境の実 R
// 4.3.3 本体ライブラリには無いため第21試行では候補に分離されていた
// が、推奨パッケージ側ツリー（~/workspace/r433/rec、KernSmooth
// 2.23-22）に実在し、.libPaths へ追加して直接実走できることを本
// バッチで確認した。実走結果は base の match.arg と完全同型（型検査
// 先行・長さ検査・ctype 分類）で、パッケージソースの表示でも dpik
// 本体が match.arg(kernel, ...)／match.arg(scalest, ...) を呼ぶこと
// を確認したため、候補から欠陥へ格上げして是正する。width.SJ も
// 実 R の本体が match.arg(method) を使う同型表面である。
// 従来は charScalar で先頭要素へ強制変換していたため、数値・論理は
// 文字列化されて選択肢照合の失敗になり、長さ>1 は先頭で黙って採用
// していた。
function matchArg(ctx, value, choices) {
  const H = ctx.H;
  if (value === null || value === undefined) return choices[0];
  if (isDf(value) || value?.kind === "r-list")
    fail(ctx, "'arg' must be NULL or a character vector");
  const els = H.vec(value);
  const shouldBe = "'arg' should be one of " + choices.map((c) => `"${c}"`).join(", ");
  const isCharVec =
    value?.ctype === "character" ||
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
  const v = els[0];
  if (typeof v === "string") {
    if (choices.includes(v)) return v;
    const cand = choices.filter((c) => c.length > v.length && c.startsWith(v));
    if (cand.length === 1) return cand[0];
  }
  fail(ctx, shouldBe);
}
// リサイクリング（実 R の規則：最長に合わせ、割り切れない場合は警告）
function recycle(ctx, arrays) {
  const n = Math.max(0, ...arrays.map((a) => a.length));
  if (n === 0) return arrays.map(() => []);
  for (const a of arrays)
    if (a.length > 0 && a.length !== n && n % a.length !== 0)
      warn(ctx, "長いオブジェクトの長さが短いオブジェクトの長さの倍数になっていません（longer object length is not a multiple of shorter object length）");
  return arrays.map((a) => {
    if (a.length === n) return a;
    if (a.length === 0) return new Array(n).fill(ctx.H.NA);
    const out = new Array(n);
    for (let i = 0; i < n; i++) out[i] = a[i % a.length];
    return out;
  });
}
const isNAVal = (H, e) => H.isNA(e) || (typeof e === "number" && Number.isNaN(e));
// 標本分散（na.rm = FALSE 前提：NA/NaN があれば NA を返す）
function varSample(H, xs) {
  if (xs.length < 2) return H.NA;
  let m = 0;
  for (const x of xs) { if (isNAVal(H, x)) return H.NA; m += x; }
  m /= xs.length;
  let s = 0;
  for (const x of xs) s += (x - m) * (x - m);
  return s / (xs.length - 1);
}
function meanOf(H, xs) {
  if (xs.length === 0) return H.NA;
  let m = 0;
  for (const x of xs) { if (isNAVal(H, x)) return H.NA; m += x; }
  return m / xs.length;
}
// quantile type 7（実 R のデフォルト）。xs は NA を含まない前提
function quantile7(xs, p) {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  if (n === 0) return NaN;
  if (n === 1) return s[0];
  const h = (n - 1) * p;
  const j = Math.floor(h);
  const g = h - j;
  return j + 1 < n ? s[j] + g * (s[j + 1] - s[j]) : s[j];
}
function iqr7(xs) {
  return quantile7(xs, 0.75) - quantile7(xs, 0.25);
}
// NA/NaN を含む入力に対する quantile 系の実 R エラー
function guardNoNA(ctx, xs) {
  if (xs.some((x) => isNAVal(ctx.H, x)))
    fail(ctx, "missing values and NaN's not allowed if 'na.rm' is FALSE");
}

// ---- digamma / trigamma（漸近展開＋漸化式。R の dpsifn と等価の数学関数。
// theta.ml のスコア／情報量計算専用に用い、実 R と密グリッドで照合した） ----
function digamma(x) {
  if (Number.isNaN(x)) return NaN;
  if (x === Infinity) return Infinity;
  if (x <= 0) {
    if (Number.isInteger(x)) return NaN; // 極
    return digamma(1 - x) - Math.PI / Math.tan(Math.PI * x);
  }
  let acc = 0;
  while (x < 8) { acc -= 1 / x; x += 1; }
  const x2 = x * x;
  return acc + Math.log(x) - 1 / (2 * x) - 1 / (12 * x2) + 1 / (120 * x2 * x2)
    - 1 / (252 * x2 * x2 * x2) + 1 / (240 * x2 ** 4) - 1 / (132 * x2 ** 5);
}
function trigamma(x) {
  if (Number.isNaN(x)) return NaN;
  if (x === Infinity) return 0;
  if (x <= 0) {
    if (Number.isInteger(x)) return NaN; // 極
    const s = Math.sin(Math.PI * x);
    return Math.PI * Math.PI / (s * s) - trigamma(1 - x);
  }
  let acc = 0;
  while (x < 8) { acc += 1 / (x * x); x += 1; }
  const x2 = x * x;
  return acc + 1 / x + 1 / (2 * x2) + 1 / (6 * x2 * x) - 1 / (30 * x2 * x2 * x)
    + 1 / (42 * x2 ** 3 * x) - 1 / (30 * x2 ** 4 * x);
}

// ---- Brent の fmin（R 4.3.3 src/library/stats/src/optimize.c の
// Brent_fmin の忠実な転写。optimize() の本体） ----
function brentFmin(ax, bx, f, tol) {
  const c = (3 - Math.sqrt(5)) * 0.5;
  let eps = Math.sqrt(2.220446049250313e-16);
  let a = ax, b = bx;
  let v = a + c * (b - a), w = v, x = v;
  let d = 0, e = 0;
  let fx = f(x), fv = fx, fw = fx;
  const tol3 = tol / 3;
  for (;;) {
    const xm = (a + b) * 0.5;
    const tol1 = eps * Math.abs(x) + tol3;
    const t2 = tol1 * 2;
    if (Math.abs(x - xm) <= t2 - (b - a) * 0.5) break;
    let p = 0, q = 0, r = 0;
    if (Math.abs(e) > tol1) {
      r = (x - w) * (fx - fv);
      q = (x - v) * (fx - fw);
      p = (x - v) * q - (x - w) * r;
      q = (q - r) * 2;
      if (q > 0) p = -p; else q = -q;
      r = e; e = d;
    }
    if (Math.abs(p) >= Math.abs(q * 0.5 * r) || p <= q * (a - x) || p >= q * (b - x)) {
      e = x < xm ? b - x : a - x;
      d = c * e;
    } else {
      d = p / q;
      let u = x + d;
      if (u - a < t2 || b - u < t2) {
        d = tol1;
        if (x >= xm) d = -d;
      }
    }
    let u;
    if (Math.abs(d) >= tol1) u = x + d;
    else if (d > 0) u = x + tol1;
    else u = x - tol1;
    const fu = f(u);
    if (fu <= fx) {
      if (u < x) b = x; else a = x;
      v = w; w = x; x = u;
      fv = fw; fw = fx; fx = fu;
    } else {
      if (u < x) a = u; else b = u;
      if (fu <= fw || w === x) { v = w; fv = fw; w = u; fw = fu; }
      else if (fu <= fv || v === x || v === w) { v = u; fv = fu; }
    }
  }
  return x;
}

// ---- zeroin（R 4.3.3 src/library/stats/src/zeroin.c の R_zeroin2 の
// 忠実な転写。uniroot() の本体） ----
function zeroin2(ax, bx, fa, fb, f, tolIn, maxitIn) {
  const EPSILON = 2.220446049250313e-16;
  let a = ax, b = bx, c = a, fc = fa;
  let maxit = maxitIn + 1, tol = tolIn;
  if (fa === 0) return a;
  if (fb === 0) return b;
  while (maxit--) {
    const prevStep = b - a;
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b; b = c; c = a;
      fa = fb; fb = fc; fc = fa;
    }
    const tolAct = 2 * EPSILON * Math.abs(b) + tol / 2;
    let newStep = (c - b) / 2;
    if (Math.abs(newStep) <= tolAct || fb === 0) return b;
    if (Math.abs(prevStep) >= tolAct && Math.abs(fa) > Math.abs(fb)) {
      const cb = c - b;
      let p, q;
      if (a === c) {
        const t1 = fb / fa;
        p = cb * t1;
        q = 1 - t1;
      } else {
        const q1 = fa / fc, t1 = fb / fc, t2 = fb / fa;
        p = t2 * (cb * q1 * (q1 - t1) - (b - a) * (t1 - 1));
        q = (q1 - 1) * (t1 - 1) * (t2 - 1);
      }
      if (p > 0) q = -q; else p = -p;
      if (p < 0.75 * cb * q - Math.abs(tolAct * q) / 2 && p < Math.abs(prevStep * q / 2))
        newStep = p / q;
    }
    if (Math.abs(newStep) < tolAct) newStep = newStep > 0 ? tolAct : -tolAct;
    a = b; fa = fb;
    b += newStep; fb = f(b);
    if ((fb > 0 && fc > 0) || (fb < 0 && fc < 0)) { c = a; fc = fa; }
  }
  return b;
}

// =====================================================================
// MASS：theta 推定（MASS/R/negbin.R の theta.ml/md/mm の転写）
// =====================================================================
const EPS14 = Math.pow(2.220446049250313e-16, 0.25); // .Machine$double.eps^0.25
function thetaPrep(ctx, b, needDfr, limitDefault) {
  const H = ctx.H;
  const y = numVecE9(ctx, b.req("y"));
  const mu = numVecE9(ctx, b.req("mu"));
  const wRaw = b.has("weights") ? numVecE9(ctx, b.val("weights")) : null;
  const parts = recycle(ctx, wRaw ? [y, mu, wRaw] : [y, mu, y.map(() => 1)]);
  const yy = parts[0], mm = parts[1], w = parts[2];
  const limit = numScalar(ctx, b.val("limit"), limitDefault);
  const eps = numScalar(ctx, b.val("eps"), EPS14);
  let n = 0;
  for (const wi of w) n += wi;
  let denom = 0;
  for (let i = 0; i < yy.length; i++) {
    const t = yy[i] / mm[i] - 1;
    denom += w[i] * t * t;
  }
  const t0init = n / denom;
  return { H, y: yy, mu: mm, w, n, limit, eps, t0init, denom, dfr: needDfr ? numScalar(ctx, b.req("dfr"), undefined) : undefined };
}
function thetaFinish(ctx, t0, it, limit, isMl) {
  const H = ctx.H;
  if (typeof t0 === "number" && t0 < 0) {
    t0 = 0;
    warn(ctx, "推定値がゼロで切り捨てられました（estimate truncated at zero）");
  }
  if (isMl && it === limit)
    warn(ctx, "反復の上限に到達しました（iteration limit reached）");
  return t0;
}
function hThetaMl(ctx) {
  const b = bindArgs(ctx, ["y", "mu", "n", "weights", "limit", "eps", "trace"]);
  for (const f of ["y", "mu", "n", "weights"]) if (b.has(f) && ctx.H.isUnknown(b.val(f))) return b.val(f);
  const P = thetaPrep(ctx, b, false, 10);
  const { H, y, mu, w } = P;
  const n = b.has("n") ? numScalar(ctx, b.val("n"), P.n) : P.n;
  const trace = logiScalar(ctx, b.val("trace"), false) === true;
  const score = (th) => {
    let s = 0;
    for (let i = 0; i < y.length; i++)
      s += w[i] * (digamma(th + y[i]) - digamma(th) + Math.log(th) + 1 - Math.log(th + mu[i]) - (y[i] + th) / (mu[i] + th));
    return s;
  };
  const info = (th) => {
    let s = 0;
    for (let i = 0; i < y.length; i++)
      s += w[i] * (-trigamma(th + y[i]) + trigamma(th) - 1 / th + 2 / (mu[i] + th) - (y[i] + th) / (mu[i] + th) ** 2);
    return s;
  };
  let t0 = n / P.denom;
  let it = 0, del = 1, lastInfo = NaN, ran = false;
  const signif6 = (v) => Number(v.toPrecision(6));
  if (trace) msgNote(ctx, `theta.ml: iter 0 'theta = ${signif6(t0).toFixed(6)}'`);
  while ((it = it + 1) < P.limit && Math.abs(del) > P.eps) {
    t0 = Math.abs(t0);
    lastInfo = info(t0);
    ran = true;
    del = score(t0) / lastInfo;
    if (Number.isNaN(del)) fail(ctx, "missing value where TRUE/FALSE needed");
    t0 = t0 + del;
    if (trace) msgNote(ctx, `theta.ml: iter${it} theta =${signif6(t0)}`);
  }
  const out = thetaFinish(ctx, t0, it, P.limit, true);
  // 実 R は末尾で attr(t0, "SE") <- sqrt(1/i) を評価する：ループ未実行なら
  // i が未定義でエラー、最終 info が負なら sqrt が NaN を警告付きで生成する。
  // 属性自体は値モデルで落とすが、警告とエラーは観測可能なので再現する。
  if (!ran) fail(ctx, "object 'i' not found");
  if (lastInfo < 0) warn(ctx, "NaNが生成されました（NaNs produced）");
  return out;
}
function hThetaMd(ctx) {
  const b = bindArgs(ctx, ["y", "mu", "dfr", "weights", "limit", "eps"]);
  for (const f of ["y", "mu", "weights"]) if (b.has(f) && ctx.H.isUnknown(b.val(f))) return b.val(f);
  const P = thetaPrep(ctx, b, true, 20);
  const { y, mu, w } = P;
  let a = -P.dfr;
  for (let i = 0; i < y.length; i++) a += 2 * w[i] * y[i] * Math.log(Math.max(1, y[i]) / mu[i]);
  let t0 = P.t0init, it = 0, del = 1;
  while ((it = it + 1) < P.limit && Math.abs(del) > P.eps) {
    t0 = Math.abs(t0);
    let top = a, bot = 0;
    for (let i = 0; i < y.length; i++) {
      const tmp = Math.log((y[i] + t0) / (mu[i] + t0));
      top -= 2 * w[i] * (y[i] + t0) * tmp;
      bot += 2 * w[i] * ((y[i] - mu[i]) / (mu[i] + t0) - tmp);
    }
    del = top / bot;
    if (Number.isNaN(del)) fail(ctx, "missing value where TRUE/FALSE needed");
    t0 = t0 - del;
  }
  return thetaFinish(ctx, t0, it, P.limit, false);
}
function hThetaMm(ctx) {
  const b = bindArgs(ctx, ["y", "mu", "dfr", "weights", "limit", "eps"]);
  for (const f of ["y", "mu", "weights"]) if (b.has(f) && ctx.H.isUnknown(b.val(f))) return b.val(f);
  const P = thetaPrep(ctx, b, true, 10);
  const { y, mu, w } = P;
  let t0 = P.t0init, it = 0, del = 1;
  while ((it = it + 1) < P.limit && Math.abs(del) > P.eps) {
    t0 = Math.abs(t0);
    let num = -P.dfr, den = 0;
    for (let i = 0; i < y.length; i++) {
      const d2 = (y[i] - mu[i]) ** 2;
      num += w[i] * (d2 / (mu[i] + (mu[i] * mu[i]) / t0));
      den += w[i] * (d2 / (mu[i] + t0) ** 2);
    }
    del = num / den;
    if (Number.isNaN(del)) fail(ctx, "missing value where TRUE/FALSE needed");
    t0 = t0 - del;
  }
  return thetaFinish(ctx, t0, it, P.limit, false);
}

// =====================================================================
// MASS：バンド幅選択（MASS/R/ucv.R と MASS/src/MASS.c の転写）
// =====================================================================
// VR_den_bin： pairwise 距離のビン数え（cnt[k] = 距離が k 番目のビンに入る組数）
function denBin(xs, nb) {
  let xmin = xs[0], xmax = xs[0];
  for (const v of xs) { if (v < xmin) xmin = v; if (v > xmax) xmax = v; }
  const dd = ((xmax - xmin) * 1.01) / nb;
  const cnt = new Array(nb).fill(0);
  for (let i = 1; i < xs.length; i++) {
    const ii = Math.trunc(xs[i] / dd);
    for (let j = 0; j < i; j++) {
      const jj = Math.trunc(xs[j] / dd);
      // バッチ60（R17-06）：実 R 4.3.3 の VR_den_bin（MASS の C 実装、
      // cnt は長さ nb の integer）は、ビン差が nb 以上になる組を
      // 数えない（.C で cnt を直接読んで実測：width.SJ(c(1,2,3),
      // nb = 2) の cnt は c(0, 2) で、差2の組は含まれない）。JS の
      // 配列は範囲外添字で自動拡張してしまうため、その組が phi4／
      // phi6 の和に混入し、小さい nb で fSD が NaN 化して虚偽停止
      // していた。bcv／ucv も同じ den_bin を共有する同根。
      const idx = Math.abs(ii - jj);
      if (idx < nb) cnt[idx]++;
    }
  }
  return { d: dd, cnt };
}
function ucvBin(n, cnt, d, h) {
  const hh = h / 4;
  let sum = 0;
  for (let i = 0; i < cnt.length; i++) {
    let delta = (i * d) / hh;
    delta *= delta;
    if (delta >= 1000) break;
    sum += (Math.exp(-delta / 4) - Math.sqrt(8) * Math.exp(-delta / 2)) * cnt[i];
  }
  return 1 / (2 * n * hh * Math.sqrt(Math.PI)) + sum / (n * n * hh * Math.sqrt(Math.PI));
}
function bcvBin(n, cnt, d, h) {
  const hh = h / 4;
  let sum = 0;
  for (let i = 0; i < cnt.length; i++) {
    let delta = (i * d) / hh;
    delta *= delta;
    if (delta >= 1000) break;
    sum += Math.exp(-delta / 4) * (delta * delta - 12 * delta + 12) * cnt[i];
  }
  return 1 / (2 * n * hh * Math.sqrt(Math.PI)) + sum / (64 * n * n * hh * Math.sqrt(Math.PI));
}
function phi4Bin(n, cnt, d, h) {
  let sum = 0;
  for (let i = 0; i < cnt.length; i++) {
    let delta = (i * d) / h;
    delta *= delta;
    if (delta >= 1000) break;
    sum += Math.exp(-delta / 2) * (delta * delta - 6 * delta + 3) * cnt[i];
  }
  sum = 2 * sum + n * 3;
  return sum / (n * (n - 1) * Math.pow(h, 5) * Math.sqrt(2 * Math.PI));
}
function phi6Bin(n, cnt, d, h) {
  let sum = 0;
  for (let i = 0; i < cnt.length; i++) {
    let delta = (i * d) / h;
    delta *= delta;
    if (delta >= 1000) break;
    sum += Math.exp(-delta / 2) * (delta ** 3 - 15 * delta * delta + 45 * delta - 15) * cnt[i];
  }
  sum = 2 * sum - 15 * n;
  return sum / (n * (n - 1) * Math.pow(h, 7) * Math.sqrt(2 * Math.PI));
}
// バッチ59（R16-01／03 横断）：VR_den_bin の nb 検証（実 R 4.3.3 実測：
// nb = 0 は "NA/NaN/Inf in foreign function call (arg 3)"、負数は
// "invalid 'length' argument"）。bcv／ucv／width.SJ の共有する根。
function guardNb(ctx, nb) {
  // バッチ60（R17-06 横断）：nb = NA は実 R 4.3.3 では
  // "invalid 'length' argument"（width.SJ／bcv で実測）。
  if (ctx.H.isNA(nb) || (typeof nb === "number" && Number.isNaN(nb)))
    fail(ctx, "invalid 'length' argument");
  if (nb < 0) fail(ctx, "invalid 'length' argument");
  if (nb === 0) fail(ctx, "NA/NaN/Inf in foreign function call (arg 3)");
}
function bwCommon(ctx, b) {
  const H = ctx.H;
  const x = numVecE9(ctx, b.req("x"));
  const n = x.length;
  if (!n) fail(ctx, "'x' has length zero");
  if (x.some((v) => isNAVal(H, v) || typeof v !== "number" || !Number.isFinite(v))) return { na: true, x, n };
  const nb = Math.trunc(numScalar(ctx, b.val("nb"), 1000));
  guardNb(ctx, nb);
  const variance = varSample(H, x);
  const hmax = 1.144 * Math.sqrt(variance) * Math.pow(n, -1 / 5) * 4;
  const lower = b.has("lower") ? numScalar(ctx, b.val("lower"), undefined) : 0.1 * hmax;
  const upper = b.has("upper") ? numScalar(ctx, b.val("upper"), undefined) : hmax;
  return { x, n, nb, hmax, lower, upper, variance };
}
function hUcvBcv(ctx, fBin) {
  const b = bindArgs(ctx, ["x", "nb", "lower", "upper"]);
  if (b.has("x") && ctx.H.isUnknown(b.val("x"))) return b.val("x");
  const P = bwCommon(ctx, b);
  if (P.na) fail(ctx, "NA/NaN/Inf in foreign function call (arg 4)");
  // バッチ59（R16-01）：実 R の optimize（fmin）の区間・許容誤差検証を
  // 再現する。長さ1入力では標本分散が NA になり lower／upper が NaN 化
  // して、検証が無いと brentFmin の終了条件が永遠に真にならず無限
  // ループした（実 R 4.3.3：bcv(1, 2) は即座に invalid 'xmin' value）。
  // optimize は区間を min／max で取り直すため lower > upper は受理
  // される（実測：bcv(c(1, 2), lower = 2, upper = 1) は警告のみ）。
  const xmin = Math.min(P.lower, P.upper);
  const xmax = Math.max(P.lower, P.upper);
  if (!Number.isFinite(xmin)) fail(ctx, "invalid 'xmin' value");
  if (!Number.isFinite(xmax)) fail(ctx, "invalid 'xmax' value");
  if (xmin >= xmax) fail(ctx, "'xmin' not less than 'xmax'");
  const tol = 0.1 * P.lower;
  if (!Number.isFinite(tol) || tol <= 0) fail(ctx, "invalid 'tol' value");
  const { d, cnt } = denBin(P.x, P.nb);
  const f = (h) => fBin(P.n, cnt, d, h);
  const h = brentFmin(xmin, xmax, f, tol);
  if (h < 1.1 * P.lower || h > P.upper - 0.1 * P.lower)
    warn(ctx, "最小値が区間の端で発生しました（minimum occurred at one end of the range）");
  return h;
}
function hWidthSJ(ctx) {
  const b = bindArgs(ctx, ["x", "nb", "lower", "upper", "method"]);
  if (b.has("x") && ctx.H.isUnknown(b.val("x"))) return b.val("x");
  const H = ctx.H;
  const method = matchArg(ctx, b.val("method"), ["ste", "dpi"]);
  const x = numVecE9(ctx, b.req("x"));
  const n = x.length;
  if (!n) fail(ctx, "'x' has length zero");
  if (x.some((v) => isNAVal(H, v) || typeof v !== "number" || !Number.isFinite(v)))
    fail(ctx, "NA/NaN/Inf in foreign function call (arg 4)");
  const nb = Math.trunc(numScalar(ctx, b.val("nb"), 1000));
  guardNb(ctx, nb);
  const { d, cnt } = denBin(x, nb);
  const variance = varSample(H, x);
  // バッチ59（R16-03）：分散が NA（長さ1）または 0（定数列）だと
  // scale 由来の量が NaN 化して .C 呼び出しの引数5へ渡り、実 R は
  // "NA/NaN/Inf in foreign function call (arg 5)" で停止する。従来は
  // NaN をそのまま返していた（width.SJ(1, 2) 等）。IQR = 0 でも分散が
  // 正なら実 R は正常に返すため、条件は分散のみに掛ける（実測）。
  if (!(variance > 0)) fail(ctx, "NA/NaN/Inf in foreign function call (arg 5)");
  const hmax = 1.144 * Math.sqrt(variance) * Math.pow(n, -1 / 5);
  const lower = b.has("lower") ? numScalar(ctx, b.val("lower"), undefined) : 0.1 * hmax;
  const upper = b.has("upper") ? numScalar(ctx, b.val("upper"), undefined) : hmax;
  const scale = Math.min(Math.sqrt(variance), iqr7(x) / 1.349);
  const a = 1.24 * scale * Math.pow(n, -1 / 7);
  const bnd = 1.23 * scale * Math.pow(n, -1 / 9);
  const c1 = 1 / (2 * Math.sqrt(Math.PI) * n);
  const TD = -phi6Bin(n, cnt, d, bnd);
  const alph2 = 1.357 * Math.pow(phi4Bin(n, cnt, d, a) / TD, 1 / 7);
  let res;
  if (method === "dpi") {
    res = Math.pow(c1 / phi4Bin(n, cnt, d, Math.pow(2.394 / (n * TD), 1 / 7)), 1 / 5);
  } else {
    const fSD = (h) => Math.pow(c1 / phi4Bin(n, cnt, d, alph2 * Math.pow(h, 5 / 7)), 1 / 5) - h;
    const fl = fSD(lower), fu = fSD(upper);
    // バッチ59（R16-03 横断）：端点の関数値が NaN のとき実 R の uniroot
    // は符号判定が NA になり "missing value where TRUE/FALSE needed"
    // で停止する（実測：width.SJ(c(1, 2), lower = 0)）。
    if (Number.isNaN(fl) || Number.isNaN(fu))
      fail(ctx, "missing value where TRUE/FALSE needed");
    if (fl * fu > 0)
      fail(ctx, "no solution in the specified range of bandwidths");
    res = zeroin2(lower, upper, fl, fu, fSD, 0.1 * lower, 1000);
  }
  return 4 * res;
}

// =====================================================================
// MASS：小物（bandwidth.nrd / nclass.freq / psi 群 / rational / rnegbin）
// =====================================================================
function hBandwidthNrd(ctx) {
  const b = bindArgs(ctx, ["x"]);
  if (b.has("x") && ctx.H.isUnknown(b.val("x"))) return b.val("x");
  // FIX53-R（D-R10-8/7c）：NULL は実 R 4.3.3 どおり "'x' is NULL"、
  // 空ベクトルは NA_real_（従来は NaN を返していた）。
  if (b.req("x") === null) fail(ctx, "'x' is NULL");
  const x = numVecE9(ctx, b.req("x"));
  if (!x.length) return ctx.H.NA;
  guardNoNA(ctx, x);
  const h = iqr7(x) / 1.34;
  return 4 * 1.06 * Math.min(Math.sqrt(varSample(ctx.H, x)), h) * Math.pow(x.length, -1 / 5);
}
function hNclassFreq(ctx) {
  const b = bindArgs(ctx, ["x"]);
  if (b.has("x") && ctx.H.isUnknown(b.val("x"))) return b.val("x");
  // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり "'x' is NULL"。
  if (b.req("x") === null) fail(ctx, "'x' is NULL");
  const H = ctx.H;
  const x = numVecE9(ctx, b.req("x"));
  const h = 2.15 * Math.sqrt(varSample(H, x)) * Math.pow(x.length, -1 / 5);
  let mn = Infinity, mx = -Infinity, hasNA = false;
  for (const v of x) { if (isNAVal(H, v)) { hasNA = true; break; } if (v < mn) mn = v; if (v > mx) mx = v; }
  if (hasNA || x.length === 0) return H.NA;
  const r = (mx - mn) / h;
  return Number.isNaN(r) ? H.NA : Math.ceil(r);
}
function psiCommon(ctx, formals, fn) {
  const b = bindArgs(ctx, formals);
  if (b.has("u") && ctx.H.isUnknown(b.val("u"))) return b.val("u");
  // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり数学関数の型エラー。
  if (b.req("u") === null)
    fail(ctx, "Non-numeric argument to mathematical function");
  const H = ctx.H;
  const u = numVecE9(ctx, b.req("u"));
  const deriv = numScalar(ctx, b.val("deriv"), 0);
  const out = fn(b, u, deriv);
  const names = H.namesOf(b.val("u"));
  return names && out.length === u.length ? H.withNames(out, [...names]) : out;
}
function hPsiHuber(ctx) {
  return psiCommon(ctx, ["u", "k", "deriv"], (b, u, deriv) => {
    const k = numScalar(ctx, b.val("k"), 1.345);
    if (deriv === 0) return u.map((v) => (ctx.H.isNA(v) ? ctx.H.NA : Math.min(1, k / Math.abs(v))));
    return u.map((v) => (ctx.H.isNA(v) ? ctx.H.NA : Math.abs(v) <= k));
  });
}
function hPsiHampel(ctx) {
  return psiCommon(ctx, ["u", "a", "b", "c", "deriv"], (bb, u, deriv) => {
    const a = numScalar(ctx, bb.val("a"), 2);
    const b2 = numScalar(ctx, bb.val("b"), 4);
    const c = numScalar(ctx, bb.val("c"), 8);
    return u.map((v) => {
      if (ctx.H.isNA(v)) return ctx.H.NA;
      const U = Math.min(Math.abs(v) + 1e-50, c);
      if (deriv === 0) return (U <= a ? U : U <= b2 ? a : (a * (c - U)) / (c - b2)) / U;
      return Math.abs(v) <= c ? (U <= a ? 1 : U <= b2 ? 0 : -a / (c - b2)) : 0;
    });
  });
}
function hPsiBisquare(ctx) {
  return psiCommon(ctx, ["u", "c", "deriv"], (b, u, deriv) => {
    const c = numScalar(ctx, b.val("c"), 4.685);
    return u.map((v) => {
      if (ctx.H.isNA(v)) return ctx.H.NA;
      if (deriv === 0) { const t = Math.min(1, Math.abs(v / c)); return (1 - t * t) ** 2; }
      const t = (v / c) ** 2;
      return t < 1 ? (1 - t) * (1 - 5 * t) : 0;
    });
  });
}
// MASS/R/fractions.R の .rat（連分数）の転写
function ratCore(xs, cycles, maxDenominator) {
  const len = xs.length;
  const fin = xs.map((v) => Number.isFinite(v));
  let Acols = [new Array(len).fill(1)];
  let Bcols = [xs.map((v) => Math.floor(v))];
  let r = xs.map((v, i) => v - Bcols[0][i]);
  const a0 = new Array(len).fill(0);
  const b0 = new Array(len).fill(1);
  let l = 0;
  const oneOver = 1 / maxDenominator;
  while (xs.some((_, i) => fin[i] && r[i] > oneOver) && (l = l + 1) <= cycles) {
    const a = [...a0], b = [...b0];
    for (let i = 0; i < len; i++) {
      if (fin[i] && r[i] > oneOver) {
        a[i] = 1;
        r[i] = 1 / r[i];
        b[i] = Math.floor(r[i]);
        r[i] = r[i] - b[i];
      }
    }
    Acols.push(a);
    Bcols.push(b);
  }
  // pq の漸化：pq = B[,len]*pq1 + A[,len]*pq0（列は 2 列行列として保持）
  let pq1 = [b0, a0]; // [col1, col2]
  let pq = [Bcols[0], b0];
  let l2 = 1;
  const ncolB = Bcols.length;
  while ((l2 = l2 + 1) <= ncolB) {
    const pq0 = pq1;
    pq1 = pq;
    const Bc = Bcols[l2 - 1], Ac = Acols[l2 - 1];
    pq = [
      Bc.map((bv, i) => bv * pq1[0][i] + Ac[i] * pq0[0][i]),
      Bc.map((bv, i) => bv * pq1[1][i] + Ac[i] * pq0[1][i]),
    ];
  }
  return xs.map((v, i) => (fin[i] ? pq[0][i] / pq[1][i] : v));
}
function hRational(ctx) {
  const b = bindArgs(ctx, ["x", "cycles", "max.denominator"], { dots: true });
  if (b.has("x") && ctx.H.isUnknown(b.val("x"))) return b.val("x");
  // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり数学関数の型エラー。
  if (b.req("x") === null)
    fail(ctx, "Non-numeric argument to mathematical function");
  const H = ctx.H;
  const x = numVecE9(ctx, b.req("x"));
  const cycles = numScalar(ctx, b.val("cycles"), 10);
  const maxDen = numScalar(ctx, b.val("max.denominator"), 2000);
  const out = ratCore(x, cycles, maxDen);
  const names = H.namesOf(b.val("x"));
  return names ? H.withNames(out, [...names]) : out;
}
function hRnegbin(ctx) {
  const b = bindArgs(ctx, ["n", "mu", "theta"]);
  for (const f of ["n", "mu", "theta"]) if (b.has(f) && ctx.H.isUnknown(b.val(f))) return b.val(f);
  // FIX58-R（R15-06 同根の横断是正）：実 R 4.3.3（MASS）の
  // rnegbin 本体は n を theta 検査より先に強制する（rnegbin()
  // ／rnegbin(theta = 2) とも argument "n" is missing、
  // rnegbin(5) で初めて 'theta' must be specified）。
  const rawN = b.req("n");
  if (!b.has("theta")) fail(ctx, "'theta' must be specified");
  const H = ctx.H;
  const nv = H.vec(rawN);
  // k の決定（実 R：length(n) > 1 なら length(n)、それ以外は n の値）
  if (nv.length <= 1) {
    let el = nv[0];
    if (typeof el === "boolean") el = el ? 1 : 0;
    if (nv.length === 0 || typeof el !== "number" || Number.isNaN(el) || el < 0 || !Number.isFinite(el) || H.isNA(el))
      fail(ctx, "invalid arguments");
  }
  const theta = numVecE9(ctx, b.val("theta"));
  const mu = b.has("mu") ? numVecE9(ctx, b.val("mu")) : numVecE9(ctx, rawN);
  // 警告の再現（実 R 4.3.3 実測：theta < 0 で rgamma と rpois の 2 回、
  // theta == 0 / mu < 0 / NA では rpois 側の 1 回「NAs produced」）
  const thBad = theta.some((t) => !H.isNA(t) && t < 0);
  const anyNA = theta.some((t) => H.isNA(t)) || mu.some((m) => H.isNA(m));
  const lamBad = theta.some((t) => H.isNA(t) || t <= 0) || mu.some((m) => !H.isNA(m) && m < 0) || anyNA;
  if (thBad) warn(ctx, "NAが生成されました（NAs produced）");
  if (lamBad) warn(ctx, "NAが生成されました（NAs produced）");
  return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
}

// =====================================================================
// KernSmooth：linbin（src/linbin.f の転写）/ bkfe / dpih / dpik
// （R/all.R の転写。bkfe の畳み込みは FFT で計算する）
// =====================================================================
// linbin.f の転写：区間端 a, b を直接受ける（R の seq は末端を b そのものに
// するため、生成した格子点の末端から delta を逆算すると 1ulp ずれて右端の
// 観測値の切り捨て判定が反転する。実測で切り分け済み）。
function linbin(xs, a, b, M, truncate) {
  const gcnts = new Array(M).fill(0);
  const delta = (b - a) / (M - 1);
  const trun = truncate ? 1 : 0;
  for (const X of xs) {
    const lxi = (X - a) / delta + 1;
    const li = Math.trunc(lxi);
    const rem = lxi - li;
    if (li >= 1 && li < M) {
      gcnts[li - 1] += 1 - rem;
      gcnts[li] += rem;
    }
    if (li < 1 && trun === 0) gcnts[0] += 1;
    if (li >= M && trun === 0) gcnts[M - 1] += 1;
  }
  return gcnts;
}
// 基数2 FFT（R の fft と同じ非正規化規約：逆変換は長さで割らない）
function fftInPlace(re, im, invert) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((invert ? 1 : -1) * 2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cwr = 1, cwi = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cwr - im[i + k + len / 2] * cwi;
        const vi = re[i + k + len / 2] * cwi + im[i + k + len / 2] * cwr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const nwr = cwr * wr - cwi * wi;
        cwi = cwr * wi + cwi * wr;
        cwr = nwr;
      }
    }
  }
}
function bkfeCore(ctx, x, drv, bandwidth, gridsize, rangeX, binned, truncate) {
  const H = ctx.H;
  let M = gridsize;
  const a = rangeX[0], b = rangeX[1];
  const h = bandwidth;
  let gcounts;
  if (!binned) {
    gcounts = linbin(x, a, b, M, truncate);
  } else {
    gcounts = x;
    M = gcounts.length;
  }
  let n = 0;
  for (const g of gcounts) n += g;
  const delta = (b - a) / (M - 1);
  const tau = 4 + drv;
  const L = Math.min(Math.floor((tau * h) / delta), M);
  if (L === 0)
    warn(ctx, "ビニング格子が現在の（小さい）バンド幅に対して粗すぎます：'gridsize' を増やすことを検討してください（Binning grid too coarse for current (small) bandwidth: consider increasing 'gridsize'）");
  const arg = [];
  for (let i = 0; i <= L; i++) arg.push((i * delta) / h);
  const norm = (t) => Math.exp(-t * t / 2) / Math.sqrt(2 * Math.PI);
  let kappam = arg.map((t) => norm(t) / Math.pow(h, drv + 1));
  let hmold0 = arg.map(() => 1);
  let hmold1 = [...arg];
  let hmnew = arg.map(() => 1);
  if (drv >= 2) {
    for (let i = 2; i <= drv; i++) {
      hmnew = arg.map((t, j) => t * hmold1[j] - (i - 1) * hmold0[j]);
      hmold0 = hmold1;
      hmold1 = hmnew;
    }
  }
  kappam = kappam.map((v, j) => hmnew[j] * v);
  const P = Math.pow(2, Math.ceil(Math.log2(M + L + 1)));
  const kap = new Float64Array(P), gim = new Float64Array(P);
  for (let i = 0; i <= L; i++) kap[i] = kappam[i];
  for (let i = 1; i <= L; i++) kap[P - i] = kappam[i];
  const gre = new Float64Array(P), gim2 = new Float64Array(P);
  for (let i = 0; i < M; i++) gre[i] = gcounts[i];
  fftInPlace(kap, gim, false);
  fftInPlace(gre, gim2, false);
  const pre = new Float64Array(P), pim = new Float64Array(P);
  for (let i = 0; i < P; i++) {
    pre[i] = kap[i] * gre[i] - gim[i] * gim2[i];
    pim[i] = kap[i] * gim2[i] + gim[i] * gre[i];
  }
  fftInPlace(pre, pim, true);
  let s = 0;
  for (let i = 0; i < M; i++) s += gcounts[i] * (pre[i] / P);
  return s / (n * n);
}
function hBkfe(ctx) {
  const b = bindArgs(ctx, ["x", "drv", "bandwidth", "gridsize", "range.x", "binned", "truncate"]);
  for (const f of ["x", "drv", "bandwidth"]) if (b.has(f) && ctx.H.isUnknown(b.val(f))) return b.val(f);
  const H = ctx.H;
  const x = numVecE9(ctx, b.req("x"));
  const drv = numScalar(ctx, b.req("drv"), undefined);
  if (b.has("bandwidth")) {
    const bw = numScalar(ctx, b.val("bandwidth"), undefined);
    if (typeof bw === "number" && bw <= 0) fail(ctx, "'bandwidth' must be strictly positive");
  }
  const bandwidth = numScalar(ctx, b.req("bandwidth"), undefined);
  const gridsize = Math.trunc(numScalar(ctx, b.val("gridsize"), 401));
  const binned = logiScalar(ctx, b.val("binned"), false) === true;
  const truncate = logiScalar(ctx, b.val("truncate"), true) === true;
  let rangeX;
  if (b.has("range.x")) {
    const rx = numVecE9(ctx, b.val("range.x"));
    rangeX = [rx[0], rx[1]];
  } else if (!binned) {
    let mn = Infinity, mx = -Infinity;
    for (const v of x) { if (v < mn) mn = v; if (v > mx) mx = v; }
    rangeX = [mn, mx];
  } else fail(ctx, "argument \"range.x\" is missing, with no default");
  const out = bkfeCore(ctx, x, drv, bandwidth, gridsize, rangeX, binned, truncate);
  // 実 R は NaN をそのまま返す（例：全て同値の x で 0/0 → NaN）。NA 化しない。
  return out;
}
function dpiCommon(ctx, b) {
  const H = ctx.H;
  const x = numVecE9(ctx, b.req("x"));
  // FIX53-R（D-R10-7c）：空／NULL 入力は実 R 4.3.3 どおり
  // "'from' must be a finite number"（従来は NaN を捏造していた）。
  if (!x.length) fail(ctx, "'from' must be a finite number");
  guardNoNA(ctx, x);
  const level = numScalar(ctx, b.val("level"), 2);
  if (typeof level === "number" && level > 5) fail(ctx, "Level should be between 0 and 5");
  const gridsize = Math.trunc(numScalar(ctx, b.val("gridsize"), 401));
  const truncate = logiScalar(ctx, b.val("truncate"), true) === true;
  let rangeX;
  if (b.has("range.x")) {
    const rx = numVecE9(ctx, b.val("range.x"));
    rangeX = [rx[0], rx[1]];
  } else {
    let mn = Infinity, mx = -Infinity;
    for (const v of x) { if (v < mn) mn = v; if (v > mx) mx = v; }
    rangeX = [mn, mx];
  }
  const scalestName = matchArg(ctx, b.val("scalest"), ["minim", "stdev", "iqr"]);
  const sd = Math.sqrt(varSample(H, x));
  const iq = iqr7(x) / 1.349;
  const scalest = scalestName === "stdev" ? sd : scalestName === "iqr" ? iq : Math.min(iq, sd);
  if (scalest === 0) fail(ctx, "scale estimate is zero for input data");
  const mean = meanOf(H, x);
  const sx = x.map((v) => (v - mean) / scalest);
  const sa = (rangeX[0] - mean) / scalest, sb = (rangeX[1] - mean) / scalest;
  const gcounts = linbin(sx, sa, sb, gridsize, truncate);
  return { x, n: x.length, level, scalest, gcounts, rangeStd: [sa, sb] };
}
function hDpih(ctx) {
  const b = bindArgs(ctx, ["x", "scalest", "level", "gridsize", "range.x", "truncate"]);
  if (b.has("x") && ctx.H.isUnknown(b.val("x"))) return b.val("x");
  const P = dpiCommon(ctx, b);
  const { n, level, gcounts, rangeStd } = P;
  const bk = (drv, alpha) => bkfeCore(ctx, gcounts, drv, alpha, gcounts.length, rangeStd, true, true);
  let hpi;
  if (level === 0) hpi = Math.pow((24 * Math.sqrt(Math.PI)) / n, 1 / 3);
  else if (level === 1) {
    const alpha = Math.pow(2 / (3 * n), 1 / 5) * Math.sqrt(2);
    const psi2 = bk(2, alpha);
    hpi = Math.pow(6 / (-psi2 * n), 1 / 3);
  } else if (level === 2) {
    let alpha = Math.pow(2 / (5 * n), 1 / 7) * Math.sqrt(2);
    const psi4 = bk(4, alpha);
    alpha = Math.pow(Math.sqrt(2 / Math.PI) / (psi4 * n), 1 / 5);
    const psi2 = bk(2, alpha);
    hpi = Math.pow(6 / (-psi2 * n), 1 / 3);
  } else if (level === 3) {
    let alpha = Math.pow(2 / (7 * n), 1 / 9) * Math.sqrt(2);
    const psi6 = bk(6, alpha);
    alpha = Math.pow((-3 * Math.sqrt(2 / Math.PI)) / (psi6 * n), 1 / 7);
    const psi4 = bk(4, alpha);
    alpha = Math.pow(Math.sqrt(2 / Math.PI) / (psi4 * n), 1 / 5);
    const psi2 = bk(2, alpha);
    hpi = Math.pow(6 / (-psi2 * n), 1 / 3);
  } else if (level === 4) {
    let alpha = Math.pow(2 / (9 * n), 1 / 11) * Math.sqrt(2);
    const psi8 = bk(8, alpha);
    alpha = Math.pow((15 * Math.sqrt(2 / Math.PI)) / (psi8 * n), 1 / 9);
    const psi6 = bk(6, alpha);
    alpha = Math.pow((-3 * Math.sqrt(2 / Math.PI)) / (psi6 * n), 1 / 7);
    const psi4 = bk(4, alpha);
    alpha = Math.pow(Math.sqrt(2 / Math.PI) / (psi4 * n), 1 / 5);
    const psi2 = bk(2, alpha);
    hpi = Math.pow(6 / (-psi2 * n), 1 / 3);
  } else if (level === 5) {
    let alpha = Math.pow(2 / (11 * n), 1 / 13) * Math.sqrt(2);
    const psi10 = bk(10, alpha);
    alpha = Math.pow((-105 * Math.sqrt(2 / Math.PI)) / (psi10 * n), 1 / 11);
    const psi8 = bk(8, alpha);
    alpha = Math.pow((15 * Math.sqrt(2 / Math.PI)) / (psi8 * n), 1 / 9);
    const psi6 = bk(6, alpha);
    alpha = Math.pow((-3 * Math.sqrt(2 / Math.PI)) / (psi6 * n), 1 / 7);
    const psi4 = bk(4, alpha);
    alpha = Math.pow(Math.sqrt(2 / Math.PI) / (psi4 * n), 1 / 5);
    const psi2 = bk(2, alpha);
    hpi = Math.pow(6 / (-psi2 * n), 1 / 3);
  } else fail(ctx, "object 'hpi' not found");
  return P.scalest * hpi;
}
function hDpik(ctx) {
  const b = bindArgs(ctx, ["x", "scalest", "level", "kernel", "canonical", "gridsize", "range.x", "truncate"]);
  if (b.has("x") && ctx.H.isUnknown(b.val("x"))) return b.val("x");
  const kernel = matchArg(ctx, b.val("kernel"), ["normal", "box", "epanech", "biweight", "triweight"]);
  const canonical = logiScalar(ctx, b.val("canonical"), false) === true;
  const del0 = canonical ? 1 : {
    normal: 1 / Math.pow(4 * Math.PI, 1 / 10),
    box: Math.pow(9 / 2, 1 / 5),
    epanech: Math.pow(15, 1 / 5),
    biweight: Math.pow(35, 1 / 5),
    triweight: Math.pow(9450 / 143, 1 / 5),
  }[kernel];
  const P = dpiCommon(ctx, b);
  const { n, level, gcounts, rangeStd } = P;
  const bk = (drv, alpha) => bkfeCore(ctx, gcounts, drv, alpha, gcounts.length, rangeStd, true, true);
  let psi4;
  if (level === 0) psi4 = 3 / (8 * Math.sqrt(Math.PI));
  else if (level === 1) {
    const alpha = Math.pow((2 * Math.pow(Math.sqrt(2), 7)) / (5 * n), 1 / 7);
    psi4 = bk(4, alpha);
  } else if (level === 2) {
    let alpha = Math.pow((2 * Math.pow(Math.sqrt(2), 9)) / (7 * n), 1 / 9);
    const psi6 = bk(6, alpha);
    alpha = Math.pow((-3 * Math.sqrt(2 / Math.PI)) / (psi6 * n), 1 / 7);
    psi4 = bk(4, alpha);
  } else if (level === 3) {
    let alpha = Math.pow((2 * Math.pow(Math.sqrt(2), 11)) / (9 * n), 1 / 11);
    const psi8 = bk(8, alpha);
    alpha = Math.pow((15 * Math.sqrt(2 / Math.PI)) / (psi8 * n), 1 / 9);
    const psi6 = bk(6, alpha);
    alpha = Math.pow((-3 * Math.sqrt(2 / Math.PI)) / (psi6 * n), 1 / 7);
    psi4 = bk(4, alpha);
  } else if (level === 4) {
    let alpha = Math.pow((2 * Math.pow(Math.sqrt(2), 13)) / (11 * n), 1 / 13);
    const psi10 = bk(10, alpha);
    alpha = Math.pow((-105 * Math.sqrt(2 / Math.PI)) / (psi10 * n), 1 / 11);
    const psi8 = bk(8, alpha);
    alpha = Math.pow((15 * Math.sqrt(2 / Math.PI)) / (psi8 * n), 1 / 9);
    const psi6 = bk(6, alpha);
    alpha = Math.pow((-3 * Math.sqrt(2 / Math.PI)) / (psi6 * n), 1 / 7);
    psi4 = bk(4, alpha);
  } else if (level === 5) {
    let alpha = Math.pow((2 * Math.pow(Math.sqrt(2), 15)) / (13 * n), 1 / 15);
    const psi12 = bk(12, alpha);
    alpha = Math.pow((945 * Math.sqrt(2 / Math.PI)) / (psi12 * n), 1 / 13);
    const psi10 = bk(10, alpha);
    alpha = Math.pow((-105 * Math.sqrt(2 / Math.PI)) / (psi10 * n), 1 / 11);
    const psi8 = bk(8, alpha);
    alpha = Math.pow((15 * Math.sqrt(2 / Math.PI)) / (psi8 * n), 1 / 9);
    const psi6 = bk(6, alpha);
    alpha = Math.pow((-3 * Math.sqrt(2 / Math.PI)) / (psi6 * n), 1 / 7);
    psi4 = bk(4, alpha);
  } else fail(ctx, "object 'psi4hat' not found");
  return P.scalest * del0 * Math.pow(1 / (psi4 * n), 1 / 5);
}

// =====================================================================
// spatial：共分散関数（spatial の R ソースの転写）
// =====================================================================
function covCommon(ctx, formals, fn) {
  const b = bindArgs(ctx, formals);
  if (b.has("r") && ctx.H.isUnknown(b.val("r"))) return b.val("r");
  const H = ctx.H;
  const r = numVecE9(ctx, b.req("r"));
  if (!b.has("d")) fail(ctx, "argument \"d\" is missing, with no default");
  const d = numVecE9(ctx, b.val("d"));
  const alpha = b.has("alpha") ? numVecE9(ctx, b.val("alpha")) : [0];
  const se = b.has("se") ? numVecE9(ctx, b.val("se")) : [1];
  const extra = fn.extra ? fn.extra(ctx, b) : null;
  const [rr, dd, aa, ss] = recycle(ctx, [r, d, alpha, se]);
  const out = rr.map((rv, i) => fn(rv, dd[i], aa[i], ss[i], extra, ctx));
  const names = H.namesOf(b.val("r"));
  return names && out.length === r.length ? H.withNames(out, [...names]) : out;
}
function hExpcov(ctx) {
  return covCommon(ctx, ["r", "d", "alpha", "se"], (r, d, alpha, se) => {
    if (typeof r !== "number" || typeof d !== "number") return ctx.H.NA;
    return se * se * (alpha * (r < d / 10000 ? 1 : 0) + (1 - alpha) * Math.exp(-r / d));
  });
}
function hGaucov(ctx) {
  return covCommon(ctx, ["r", "d", "alpha", "se"], (r, d, alpha, se) => {
    if (typeof r !== "number" || typeof d !== "number") return ctx.H.NA;
    const q = r / d;
    return se * se * (alpha * (r < d / 10000 ? 1 : 0) + (1 - alpha) * Math.exp(-q * q));
  });
}
function hSphercov(ctx) {
  const b = bindArgs(ctx, ["r", "d", "alpha", "se", "D"]);
  if (b.has("r") && ctx.H.isUnknown(b.val("r"))) return b.val("r");
  const H = ctx.H;
  const r = numVecE9(ctx, b.req("r"));
  if (!b.has("d")) fail(ctx, "argument \"d\" is missing, with no default");
  const d = numVecE9(ctx, b.val("d"));
  const alpha = b.has("alpha") ? numVecE9(ctx, b.val("alpha")) : [0];
  const se = b.has("se") ? numVecE9(ctx, b.val("se")) : [1];
  const D = numScalar(ctx, b.val("D"), 2);
  if (H.isNA(D)) fail(ctx, "missing value where TRUE/FALSE needed");
  const [rr0, dd, aa, ss] = recycle(ctx, [r, d, alpha, se]);
  // 実 R 実測：D = 2 では r/d > 1 の要素ごとに sqrt(1 - r^2) と asin(r) の
  // 両方から「NaNs produced」が出る（要素あたり 2 回）
  if (D === 2)
    for (let i = 0; i < rr0.length; i++)
      if (typeof rr0[i] === "number" && typeof dd[i] === "number" && rr0[i] / dd[i] > 1) {
        warn(ctx, "NaNが生成されました（NaNs produced）");
        warn(ctx, "NaNが生成されました（NaNs produced）");
      }
  const out = rr0.map((rv, i) => {
    if (typeof rv !== "number" || typeof dd[i] !== "number") return H.NA;
    const rr = rv / dd[i];
    let t;
    if (D === 2) t = 1 - (2 / Math.PI) * (rr * Math.sqrt(1 - rr * rr) + Math.asin(rr));
    else t = 1 - 1.5 * rr + (rr ** 3) / 2;
    return ss[i] * ss[i] * (aa[i] * (rr < 1 / 10000 ? 1 : 0) + (1 - aa[i]) * (rr < 1 ? t : 0));
  });
  const names = H.namesOf(b.val("r"));
  return names && out.length === r.length ? H.withNames(out, [...names]) : out;
}

// =====================================================================
// boot：logit / inv.logit / corr / var.linear
// =====================================================================
function hLogit(ctx) {
  const b = bindArgs(ctx, ["p"]);
  if (b.has("p") && ctx.H.isUnknown(b.val("p"))) return b.val("p");
  // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり数学関数の型エラー。
  if (b.req("p") === null)
    fail(ctx, "Non-numeric argument to mathematical function");
  const H = ctx.H;
  const p = numVecE9(ctx, b.req("p"));
  let warned = false;
  const out = p.map((v) => {
    if (H.isNA(v)) return H.NA;
    if (Number.isNaN(v)) return NaN;
    if (v < 0 || v > 1) { warned = true; return NaN; }
    if (v === 0) return -Infinity;
    if (v === 1) return Infinity;
    return Math.log(v / (1 - v));
  });
  if (warned) warn(ctx, "NaNが生成されました（NaNs produced）");
  const names = H.namesOf(b.val("p"));
  return names ? H.withNames(out, [...names]) : out;
}
function hInvLogit(ctx) {
  const b = bindArgs(ctx, ["x"]);
  if (b.has("x") && ctx.H.isUnknown(b.val("x"))) return b.val("x");
  // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり数学関数の型エラー。
  if (b.req("x") === null)
    fail(ctx, "Non-numeric argument to mathematical function");
  const H = ctx.H;
  const x = numVecE9(ctx, b.req("x"));
  const out = x.map((v) => {
    if (H.isNA(v)) return H.NA;
    if (Number.isNaN(v)) return NaN;
    if (v === Infinity) return 1;
    if (v === -Infinity) return 0;
    if (v >= 0) return 1 / (1 + Math.exp(-v));
    const e = Math.exp(v);
    return e / (1 + e);
  });
  const names = H.namesOf(b.val("x"));
  return names ? H.withNames(out, [...names]) : out;
}
function hCorr(ctx) {
  const b = bindArgs(ctx, ["d", "w"]);
  if (b.has("d") && ctx.H.isUnknown(b.val("d"))) return b.val("d");
  const H = ctx.H;
  const d = b.req("d");
  if (!isDf(d)) fail(ctx, "invalid 'times' argument");
  const keys = Object.keys(d.columns);
  if (keys.length < 2) fail(ctx, "undefined columns selected");
  const c1 = d.columns[keys[0]], c2 = d.columns[keys[1]];
  const n = c1.length;
  const w = b.has("w") ? numVecE9(ctx, b.val("w")) : new Array(n).fill(1 / n);
  const colNum = (col) => col.map((v) => {
    if (H.isNA(v)) return H.NA;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "string") fail(ctx, "non-numeric argument to binary operator");
    return v;
  });
  const [x1, x2, ww] = recycle(ctx, [colNum(c1), colNum(c2), w]);
  let s = 0, m1 = 0, m2 = 0, sxy = 0, sx2 = 0, sy2 = 0, hasNA = false;
  for (let i = 0; i < x1.length; i++) {
    if (isNAVal(H, x1[i]) || isNAVal(H, x2[i]) || isNAVal(H, ww[i])) { hasNA = true; break; }
    s += ww[i];
    m1 += x1[i] * ww[i];
    m2 += x2[i] * ww[i];
    sxy += x1[i] * x2[i] * ww[i];
    sx2 += x1[i] * x1[i] * ww[i];
    sy2 += x2[i] * x2[i] * ww[i];
  }
  if (hasNA) return H.NA;
  m1 /= s; m2 /= s;
  return (sxy / s - m1 * m2) / Math.sqrt((sx2 / s - m1 * m1) * (sy2 / s - m2 * m2));
}
function hVarLinear(ctx) {
  const b = bindArgs(ctx, ["L", "strata"]);
  if (b.has("L") && ctx.H.isUnknown(b.val("L"))) return b.val("L");
  const H = ctx.H;
  const L = numVecE9(ctx, b.req("L"));
  const n = L.length;
  let groups;
  if (!b.has("strata") || b.val("strata") === null) {
    groups = [L];
  } else {
    const stRaw = b.val("strata");
    const st = H.vec(stRaw);
    // as.numeric(strata)：文字列は NA 化して警告（実 R 実測）
    const nums = st.map((v) => {
      if (H.isNA(v)) return H.NA;
      if (typeof v === "number") return v;
      if (typeof v === "boolean") return v ? 1 : 0;
      return H.NA;
    });
    if (st.some((v) => typeof v === "string"))
      warn(ctx, "変換によりNAが生成されました（NAs introduced by coercion）");
    if (nums.some((v) => H.isNA(v))) return H.NA;
    const [LL, ss] = recycle(ctx, [L, nums]);
    const map = new Map();
    ss.forEach((g, i) => {
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(LL[i]);
    });
    groups = [...map.values()];
  }
  let vL = 0;
  for (const g of groups) {
    // FIX53-R（D-R10-8）：空グループは 0（実 R 4.3.3 実測：
    // var.linear(numeric(0))／var.linear(NULL) は 0。従来は
    // 0/0 の NaN を NA に化けさせていた）。
    if (!g.length) continue;
    let s = 0;
    for (const v of g) s += v * v;
    vL += s / (g.length * g.length);
  }
  return Number.isNaN(vL) ? H.NA : vL;
}

// =====================================================================
// cluster：添字変換と平均絶対偏差
// =====================================================================
function triCheck(ctx, b) {
  const nRaw = numScalar(ctx, b.req("n"), undefined);
  if (ctx.H.isNA(nRaw) || (typeof nRaw === "number" && Number.isNaN(nRaw)))
    fail(ctx, "missing value where TRUE/FALSE needed");
  return nRaw;
}
function hLowerToUpper(ctx) {
  const b = bindArgs(ctx, ["n"]);
  const n = triCheck(ctx, b);
  const n1 = Math.trunc(n - 1);
  if (n1 < 1) fail(ctx, "'n' must be >= 2");
  if (n1 === 1) return [1];
  const repPart = [];
  for (let k = 1; k <= n1; k++) for (let j = 0; j < k; j++) repPart.push(k);
  const offs = [0];
  for (let k = 2; k <= n1; k++) {
    let acc = 0;
    const seq = [];
    for (let v = n - 2; v >= n - k; v--) seq.push(v);
    for (const v of [0, ...seq]) { acc += v; offs.push(acc); }
  }
  return repPart.map((v, i) => v + offs[i]);
}
function hUpperToLower(ctx) {
  const b = bindArgs(ctx, ["n"]);
  const n = triCheck(ctx, b);
  const n2 = Math.trunc(n - 2);
  if (n2 < 0) fail(ctx, "'n' must be >= 2");
  const base = [];
  { let acc = 0; for (let v = 0; v <= n2; v++) { acc += v; base.push(1 + acc); } }
  const repPart = [];
  base.forEach((v, idx) => { const times = n - 1 - idx; for (let j = 0; j < times; j++) repPart.push(v); });
  const offs = [];
  for (let k = 0; k <= n2; k++) { let acc = 0; for (let v = k; v <= n2; v++) { acc += v; offs.push(acc); } }
  return repPart.map((v, i) => v + offs[i]);
}
function hMeanabsdev(ctx) {
  // FIX53-R（D-R10-8）：cluster 2.1.6 の本体
  //   function (y) mean(abs(y - mean(y, na.rm = TRUE)), na.rm = TRUE)
  // を実 R 4.3.3 の評価順どおりに再現する（meanabsdev は同梱推奨
  // パッケージ cluster のエクスポート関数として実在確定済み）。
  // ・y が数値／論理でない（文字列・リスト・データフレーム）場合、
  //   内側の mean が警告付きで NA になり、y - NA が
  //   "non-numeric argument to binary operator" で停止する。
  // ・NULL は内側 mean が警告付き NA、外側は長さ 0 の平均で NaN。
  // ・保持要素が無い（空／全 NA）場合は NaN（従来は NA を返した）。
  // ・Inf を含む場合、mean が Inf になり abs(y - Inf) の NaN 要素は
  //   外側の na.rm = TRUE で除かれるため Inf が返る。
  const b = bindArgs(ctx, ["y"]);
  if (b.has("y") && ctx.H.isUnknown(b.val("y"))) return b.val("y");
  const H = ctx.H;
  const y = b.req("y");
  if (y === null) {
    warn(ctx, "引数が数値でも論理値でもありません：NAを返します（argument is not numeric or logical: returning NA）");
    return NaN;
  }
  if (
    isDf(y) || H.isList(y) ||
    H.vec(y).some((v) => typeof v === "string")
  ) {
    warn(ctx, "引数が数値でも論理値でもありません：NAを返します（argument is not numeric or logical: returning NA）");
    fail(ctx, "non-numeric argument to binary operator");
  }
  const xs = numVecE9(ctx, y, "non-numeric argument to binary operator");
  const kept = xs.filter((v) => !isNAVal(H, v));
  if (kept.length === 0) return NaN;
  let m = 0;
  for (const v of kept) m += v;
  m /= kept.length;
  const devs = xs.map((v) => (isNAVal(H, v) ? H.NA : Math.abs(v - m)));
  const keptDevs = devs.filter((v) => !isNAVal(H, v) && !(typeof v === "number" && Number.isNaN(v)));
  if (!keptDevs.length) return NaN;
  let s = 0;
  for (const v of keptDevs) s += v;
  return s / keptDevs.length;
}

export const builtins = new Map([
  ["theta.ml", hThetaMl],
  ["theta.md", hThetaMd],
  ["theta.mm", hThetaMm],
  ["bcv", (ctx) => hUcvBcv(ctx, bcvBin)],
  ["ucv", (ctx) => hUcvBcv(ctx, ucvBin)],
  ["width.SJ", hWidthSJ],
  ["rnegbin", hRnegbin],
  ["bandwidth.nrd", hBandwidthNrd],
  ["nclass.freq", hNclassFreq],
  ["psi.huber", hPsiHuber],
  ["psi.hampel", hPsiHampel],
  ["psi.bisquare", hPsiBisquare],
  ["rational", hRational],
  ["bkfe", hBkfe],
  ["dpih", hDpih],
  ["dpik", hDpik],
  ["expcov", hExpcov],
  ["gaucov", hGaucov],
  ["sphercov", hSphercov],
  ["logit", hLogit],
  ["inv.logit", hInvLogit],
  ["corr", hCorr],
  ["var.linear", hVarLinear],
  ["lower.to.upper.tri.inds", hLowerToUpper],
  ["upper.to.lower.tri.inds", hUpperToLower],
  ["meanabsdev", hMeanabsdev],
]);
