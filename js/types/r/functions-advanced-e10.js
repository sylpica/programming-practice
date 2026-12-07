// 高度モード EXP2-X5：R 行列値モデル＋未項目化パッケージの純粋関数。
// ハンドラ契約は docs/audit/ADV-B4-SPEC.md 第4章。
// 行列は実 R どおり「ベクトル＋dim 属性」で表す（index.js の isMat／
// matOf が正本）。意味論は実 R 4.3.3（r-base-core 4.3.3-2build2＋
// recommended パッケージ）の実測プローブで裁定した（報告書
// docs/audit/EXP2-X5.md に根拠を記録）。
// 線形代数は LAPACK の完全再現ではなく、部分ピボット付き LU／
// コレスキー分解など実 R の結果と一致する範囲だけを実装する。
// 特異値分解・固有値分解・QR 分解（分解オブジェクトを返すもの）は
// 値モデルで表せないため、参照側で未対応のまま名指ししている。
import {
  R_COLORS,
  R_DEFAULT_PALETTE,
  R_PALETTE_SETS,
  R_HCL_PARAMS,
} from "./r-color-data.js";

const isDf = (v) => v?.kind === "data.frame";

function fail(ctx, msg) {
  ctx.api.fail(msg, ctx.node);
}
function warn(ctx, text) {
  if (typeof ctx.api.note === "function")
    ctx.api.note(ctx.s, ctx.node, text, "warning");
}

// ---- 引数照合（functions-advanced-data.js の bindArgs を複製。
// SPEC 第4章：完全名→部分一致→位置）
function bindArgs(ctx, formals, opts = {}) {
  const { args, vals, api, node, H } = ctx;
  const dots = !!opts.dots;
  const nameOnly = new Set(opts.nameOnly ?? []);
  const positionalFormals = formals.filter((f) => !nameOnly.has(f));
  const showV = (v) => H.show(v);
  // FIX58-R（R15-05 付随）：未使用引数が複数ある場合は実 R 4.3.3
  // どおり全件を列挙する（unused arguments (1, .__bogus__ = 1)。
  // palette.pals で実測）。従来は最初の1件だけで停止していた
  // ため、収集してから最後に判定する。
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

function asLogicalScalar(ctx, v, errMsg) {
  const H = ctx.H;
  if (v === null || v === undefined) fail(ctx, "argument is of length zero");
  const els = H.vec(v);
  if (!els.length) fail(ctx, "argument is of length zero");
  const el = els[0];
  if (H.isNA(el) || H.isNaNVal(el))
    fail(ctx, "missing value where TRUE/FALSE needed");
  if (typeof el === "boolean") return el;
  if (typeof el === "number") return el !== 0;
  fail(ctx, errMsg ?? "argument is not interpretable as logical");
}

// 数値ベクトル化（logical は数値化、character はエラー）
function numEls(ctx, v, msg = "non-numeric argument to mathematical function") {
  const H = ctx.H;
  if (isDf(v)) fail(ctx, msg);
  if (v === null) return [];
  return H.vec(v).map((el) => {
    if (H.isNA(el)) return H.NA;
    if (typeof el === "number") return el;
    if (typeof el === "boolean") return el ? 1 : 0;
    fail(ctx, msg);
  });
}

// 非負整数スカラー（nrow／ncol 等）
function countArg(ctx, v, label) {
  const H = ctx.H;
  const els = v === null || v === undefined ? [] : H.vec(v);
  const el = els[0];
  if (
    els.length !== 1 ||
    typeof el !== "number" ||
    Number.isNaN(el) ||
    el < 0 ||
    !Number.isFinite(el)
  )
    fail(ctx, `invalid '${label}' argument`);
  return Math.trunc(el);
}

// dimnames 引数（index.js が list(...) を {kind:"r-list", items} へ
// 畳んだ値）の解釈。実 R の matrix／array の検証文言に合わせる。
function dimnamesArg(ctx, v, nr, nc) {
  const H = ctx.H;
  if (v === null || v === undefined) return null;
  if (v?.kind !== "r-list") fail(ctx, "'dimnames' must be a list");
  const items = v.items;
  if (items.length > 2) fail(ctx, "'dimnames' must be a list");
  const side = (item, extent, which) => {
    if (item === null || item === undefined) return null;
    const els = H.vec(item).map((el) =>
      H.isNA(el)
        ? H.NA
        : typeof el === "string"
          ? el
          : typeof el === "boolean"
            ? el
              ? "TRUE"
              : "FALSE"
            : H.formatRNum(el),
    );
    if (els.length !== extent)
      fail(ctx, `length of 'dimnames' [${which}] not equal to array extent`);
    return els;
  };
  const rows = items.length > 0 ? side(items[0], nr, 1) : null;
  const cols = items.length > 1 ? side(items[1], nc, 2) : null;
  return rows || cols ? [rows, cols] : null;
}

// データの再利用（matrix／array 共通）。警告条件と文言は実 R の
// matrix() の実測：総要素数で割り切れない場合に rows／columns 版。
function recycleData(ctx, dataEls, total, nr, nc, nrowGiven) {
  const H = ctx.H;
  if (!dataEls.length) return Array.from({ length: total }, () => H.NA);
  if (total % dataEls.length !== 0)
    warn(
      ctx,
      `data length [${dataEls.length}] is not a sub-multiple or multiple of the number of ${nrowGiven ? "rows" : "columns"} [${nrowGiven ? nr : nc}]`,
    );
  return Array.from({ length: total }, (_, i) => dataEls[i % dataEls.length]);
}

// as.matrix の値変換（as.matrix／t／solve／crossprod 等で共用）。
function asMatrixValue(ctx, x) {
  const H = ctx.H;
  if (H.isMat(x)) return x;
  if (isDf(x)) {
    const keys = Object.keys(x.columns);
    const nr = H.dfNrow(x);
    const joined = [];
    for (const k of keys) joined.push(...x.columns[k]);
    const coerced = H.coerce(joined);
    const flat = [];
    keys.forEach((k, j) => {
      for (let i = 0; i < nr; i++) flat.push(coerced[j * nr + i]);
    });
    const rn = Array.isArray(x.rowNames) ? [...x.rowNames] : null;
    return H.matOf(
      flat,
      [nr, keys.length],
      rn || keys.length ? [rn, keys.length ? [...keys] : null] : null,
    );
  }
  if (x === null) fail(ctx, "'data' must be of a vector type, was 'NULL'");
  if (typeof x === "object" && !Array.isArray(x) && !H.isNA(x))
    fail(ctx, "as.matrix: この値を行列へ変換できません");
  const els = H.vec(x);
  const nm = H.namesOf(x);
  return H.matOf([...els], [els.length, 1], nm ? [[...nm], null] : null);
}

function transposeValue(ctx, m) {
  const H = ctx.H;
  const [nr, nc] = m.dim;
  const out = new Array(m.length);
  for (let j = 0; j < nc; j++)
    for (let i = 0; i < nr; i++) out[i * nc + j] = m[j * nr + i];
  const [rn, cn] = H.matDimnames(m);
  return H.matOf(out, [nc, nr], rn || cn ? [cn, rn] : null);
}

// ================= 構築 =================
function matrixFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["data", "nrow", "ncol", "byrow", "dimnames"]);
  const data = b.has("data") ? b.val("data") : H.NA;
  // FIX53-R（D-R10-7c）：matrix(NULL) は実 R 4.3.3 どおり型エラー。
  if (data === null)
    fail(ctx, "'data' must be of a vector type, was 'NULL'");
  if (isDf(data))
    fail(ctx, "matrix: データフレームはリスト行列になるため未対応です");
  if (
    data !== null &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    !H.isNA(data)
  )
    fail(ctx, "'data' must be of a vector type");
  const dataEls = data === null ? [] : [...H.vec(data)];
  const hasNrow = b.has("nrow"),
    hasNcol = b.has("ncol");
  let nr = hasNrow ? countArg(ctx, b.val("nrow"), "nrow") : null;
  let nc = hasNcol ? countArg(ctx, b.val("ncol"), "ncol") : null;
  if (nr === null && nc === null) {
    nr = Math.max(dataEls.length, 1);
    nc = 1;
  } else if (nr === null) {
    nr = dataEls.length ? Math.ceil(dataEls.length / Math.max(nc, 1)) : 1;
    if (nc === 0) nr = 0;
  } else if (nc === null) {
    nc = dataEls.length ? Math.ceil(dataEls.length / Math.max(nr, 1)) : 1;
    if (nr === 0) nc = 0;
  }
  const total = nr * nc;
  const byrow = b.has("byrow") ? asLogicalScalar(ctx, b.val("byrow")) : false;
  let src = recycleData(ctx, H.coerce(dataEls), total, nr, nc, hasNrow);
  let flat = src;
  if (byrow && total) {
    flat = new Array(total);
    for (let j = 0; j < nc; j++)
      for (let i = 0; i < nr; i++) flat[j * nr + i] = src[i * nc + j];
  }
  const dn = b.has("dimnames")
    ? dimnamesArg(ctx, b.val("dimnames"), nr, nc)
    : null;
  // バッチ75（R-MATCHARG-R32-01）：要素数0の行列でもデータの型を
  // 保持する（実 R 4.3.3：matrix(character(0), 0, 2) は character、
  // matrix(logical(0), 0, 2) は logical、matrix("a", 0, 2) も
  // character、matrix(NA, 0, 2) は logical）。型はリサイクル前の
  // データ要素と、長さ0データの .ctype マーカーから決める。
  if (total === 0) {
    let ct = null;
    if (dataEls.some((e) => typeof e === "string")) ct = "character";
    else if (dataEls.some((e) => H.isCxEl(e))) ct = "complex";
    else if (dataEls.some((e) => typeof e === "boolean")) ct = "logical";
    else if (dataEls.length && dataEls.every((e) => H.isNA(e)))
      ct = Array.isArray(data) && data.ctype ? data.ctype : "logical";
    else if (!dataEls.length) {
      if (Array.isArray(data) && data.ctype) ct = data.ctype;
      else if (H.isNA(data)) ct = "logical";
    }
    if (ct) flat.ctype = ct;
  }
  return H.matOf(flat, [nr, nc], dn);
}

function arrayFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["data", "dim", "dimnames"]);
  const data = b.has("data") ? b.val("data") : H.NA;
  if (isDf(data))
    fail(ctx, "array: データフレームはリスト配列になるため未対応です");
  // バッチ61（R18-04）：NULL は長さ0とは別物で、実 R 4.3.3 は
  // "'data' must be of a vector type, was 'NULL'" で停止する
  // （実測。numeric(0) は従来どおり長さ0の配列を返す）。
  if (b.has("data") && data === null)
    fail(ctx, "'data' must be of a vector type, was 'NULL'");
  const dataEls = data === null ? [] : [...H.vec(data)];
  // FIX58-R（R15-03／UC-R15-02 決着）：実 R 4.3.3 の array は
  // dim の既定値が length(data) であり、array() は NA の1次元
  // 配列、array(1:3) は長さ3の1次元配列を返す（従来は dim の
  // missing で虚偽停止）。1次元配列は値モデルで表現できる
  // （asplit のスライスと同じ dim 長1の形）ため、dim 長1も
  // 実装する。3次元以上は従来どおり未対応宣言。
  const dimEls = b.has("dim")
    ? numEls(ctx, b.val("dim")).map((v) =>
        typeof v === "number" ? Math.trunc(v) : v,
      )
    : [dataEls.length];
  if (dimEls.some((v) => typeof v !== "number" || Number.isNaN(v) || v < 0))
    fail(ctx, "invalid 'dim' argument");
  if (dimEls.length === 1) {
    const n = dimEls[0];
    const flat = recycleData(ctx, H.coerce(dataEls), n, n, 1, true);
    let dn = null;
    if (b.has("dimnames")) {
      const dv = b.val("dimnames");
      if (dv !== null && dv !== undefined) {
        if (!H.isList(dv)) fail(ctx, "'dimnames' must be a list");
        const first = dv.items[0];
        if (first !== null && first !== undefined) {
          const names = H.vec(first).map((el) =>
            H.isNA(el) ? H.NA : typeof el === "string" ? el : String(el),
          );
          if (names.length !== n)
            fail(ctx, "length of 'dimnames' [1] not equal to array extent");
          dn = [names];
        }
      }
    }
    return H.matOf(flat, [n], dn);
  }
  if (dimEls.length !== 2)
    fail(ctx, "array: 3次元以上の配列は値モデルで表せないため未対応です");
  const [nr, nc] = dimEls;
  const flat = recycleData(ctx, H.coerce(dataEls), nr * nc, nr, nc, true);
  const dn = b.has("dimnames")
    ? dimnamesArg(ctx, b.val("dimnames"), nr, nc)
    : null;
  return H.matOf(flat, [nr, nc], dn);
}

function asMatrixFn(ctx) {
  const b = bindArgs(ctx, ["x"], { dots: true });
  return asMatrixValue(ctx, b.req("x"));
}

function asArrayFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"], { dots: true });
  const x = b.req("x");
  if (H.isMat(x)) return x;
  if (isDf(x)) fail(ctx, "as.array: データフレームは未対応です");
  // FIX58-R（UC-R15-02 決着）：実 R 4.3.3 の as.array(1) は
  // dim=1 の1次元配列を返す。1次元配列は値モデルで表現できる
  // （asplit のスライスと同じ dim 長1の形）ため、原子ベクトルは
  // その形で返す。NULL は実 R どおり属性設定エラー、リストは
  // 従来どおり未対応宣言（リスト配列の表示形が無いため）。
  if (x === null) fail(ctx, "attempt to set an attribute on NULL");
  if (H.isList(x))
    fail(ctx, "as.array: リストの1次元配列は値モデルで表せないため未対応です");
  const els = [...H.vec(x)];
  const nm = H.namesOf(x);
  // 実 R では元の名前は1次元配列の dimnames になる（names 属性
  // としては残らない）。
  const out = H.matOf(els, [els.length], nm ? [[...nm]] : null);
  if (x?.ctype) out.ctype = x.ctype;
  return out;
}

function tFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  if (H.isMat(x)) return transposeValue(ctx, x);
  if (isDf(x)) return transposeValue(ctx, asMatrixValue(ctx, x));
  if (x === null) fail(ctx, "argument is not a matrix");
  const els = H.vec(x);
  const nm = H.namesOf(x);
  return H.matOf([...els], [1, els.length], nm ? [null, [...nm]] : null);
}

function diagFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "nrow", "ncol", "names"]);
  // 実 R：x を省略すると nrow／ncol から単位行列を作る（diag(nrow=2) 等）
  if (!b.has("x")) {
    // FIX58-R（R15-02）：diag() は実 R 4.3.3 では本体が nrow を
    // 強制するため "argument \"nrow\" is missing" で停止する
    // （従来は1×1単位行列を捏造していた）。ncol だけの指定でも
    // 同じく nrow が名指される（diag 本体の n <- nrow）。
    if (!b.has("nrow"))
      fail(ctx, 'argument "nrow" is missing, with no default');
    const nr = b.has("nrow") ? countArg(ctx, b.val("nrow"), "nrow") : 1;
    const nc = b.has("ncol") ? countArg(ctx, b.val("ncol"), "ncol") : nr;
    const flat = new Array(nr * nc).fill(0);
    for (let i = 0; i < Math.min(nr, nc); i++) flat[i * nr + i] = 1;
    return H.matOf(flat, [nr, nc], null);
  }
  const x = b.req("x");
  if (H.isMat(x)) {
    const [nr, nc] = x.dim;
    const k = Math.min(nr, nc);
    const out = Array.from({ length: k }, (_, i) => x[i * nr + i]);
    const [rn, cn] = H.matDimnames(x);
    if (rn && cn && rn.length === cn.length && rn.every((v, i) => v === cn[i]))
      return H.withNames(out, [...rn]);
    return out;
  }
  if (isDf(x)) fail(ctx, "diag: データフレームは未対応です");
  if (x === null) fail(ctx, "diag: 'x' が NULL の形は未対応です");
  const els = H.vec(x);
  const hasNrow = b.has("nrow"),
    hasNcol = b.has("ncol");
  // 対角要素の数値化（文字列は as.numeric 相当＋強制警告。実 R 実測）
  let diagVals = els;
  if (els.some((e) => typeof e === "string")) {
    let coercedNA = false;
    diagVals = els.map((e) => {
      if (H.isNA(e)) return H.NA;
      if (typeof e === "number") return e;
      if (typeof e === "boolean") return e ? 1 : 0;
      const t = String(e).trim();
      const n = t === "" ? NaN : Number(t);
      if (Number.isNaN(n)) {
        coercedNA = true;
        return H.NA;
      }
      return n;
    });
    if (coercedNA) warn(ctx, "NAs introduced by coercion");
  } else {
    diagVals = els.map((e) =>
      H.isNA(e) ? H.NA : typeof e === "boolean" ? (e ? 1 : 0) : e,
    );
  }
  if (!hasNrow && !hasNcol && els.length === 1) {
    // バッチ60（R17-09）：長さ1の x は nrow として解釈される。実 R
    // 4.3.3 は NA／数値化できない文字列／Inf を "invalid 'nrow' value
    // (too large or NA)" で停止する（diag(NA)、diag('a')、diag(Inf)
    // で実測。従来は 1×1 行列を捏造していた）。数値文字列は実 R
    // どおり n として受理される（diag('2') は 2×2 単位行列）。
    // 論理値は従来経路（TRUE は 1×1 の 1、FALSE は 1×1 の 0）に残す。
    const el = els[0];
    if (typeof el !== "boolean") {
      if (H.isNA(el) || H.isNaNVal(el))
        fail(ctx, "invalid 'nrow' value (too large or NA)");
      const nv = typeof el === "number" ? el : diagVals[0];
      if (typeof nv !== "number" || H.isNA(nv) || !Number.isFinite(nv))
        fail(ctx, "invalid 'nrow' value (too large or NA)");
      const n = Math.trunc(nv);
      if (n < 0) fail(ctx, "invalid 'x' argument");
      const flat = new Array(n * n).fill(0);
      for (let i = 0; i < n; i++) flat[i * n + i] = 1;
      return H.matOf(flat, [n, n], null);
    }
  }
  const nr = hasNrow
    ? countArg(ctx, b.val("nrow"), "nrow")
    : diagVals.length;
  const nc = hasNcol ? countArg(ctx, b.val("ncol"), "ncol") : nr;
  const flat = new Array(nr * nc).fill(0);
  const k = Math.min(nr, nc);
  for (let i = 0; i < k; i++)
    flat[i * nr + i] = diagVals.length ? diagVals[i % diagVals.length] : H.NA;
  return H.matOf(flat, [nr, nc], null);
}

// ================= 線形代数 =================
// 部分ピボット付き LU 分解（列優先の平坦配列・正方前提）。
// 完全な特異（ピボット列が全て0）のときだけ singularAt を返す
// （実 R の solve が LAPACK dgesv で停止する条件に対応）。
function luDecomp(flat, n) {
  const lu = [...flat];
  const piv = [];
  let sign = 1;
  let singularAt = -1;
  for (let k = 0; k < n; k++) {
    let p = k,
      best = Math.abs(lu[k + k * n]);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(lu[i + k * n]);
      if (v > best) {
        best = v;
        p = i;
      }
    }
    piv.push(p);
    if (best === 0) {
      singularAt = k;
      break;
    }
    if (p !== k) {
      sign = -sign;
      for (let j = 0; j < n; j++) {
        const tmp = lu[k + j * n];
        lu[k + j * n] = lu[p + j * n];
        lu[p + j * n] = tmp;
      }
    }
    const pivVal = lu[k + k * n];
    for (let i = k + 1; i < n; i++) {
      lu[i + k * n] /= pivVal;
      const lik = lu[i + k * n];
      if (lik !== 0)
        for (let j = k + 1; j < n; j++) lu[i + j * n] -= lik * lu[k + j * n];
    }
  }
  return { lu, piv, sign, singularAt };
}

function luSolve(lu, piv, n, bFlat, bCols) {
  const x = [...bFlat];
  for (let k = 0; k < n; k++) {
    const p = piv[k];
    if (p !== k)
      for (let j = 0; j < bCols; j++) {
        const tmp = x[k + j * n];
        x[k + j * n] = x[p + j * n];
        x[p + j * n] = tmp;
      }
  }
  // 前進代入（単位下三角）
  for (let j = 0; j < bCols; j++)
    for (let i = 1; i < n; i++) {
      let s = x[i + j * n];
      for (let k = 0; k < i; k++) s -= lu[i + k * n] * x[k + j * n];
      x[i + j * n] = s;
    }
  // 後退代入（上三角）
  for (let j = 0; j < bCols; j++)
    for (let i = n - 1; i >= 0; i--) {
      let s = x[i + j * n];
      for (let k = i + 1; k < n; k++) s -= lu[i + k * n] * x[k + j * n];
      x[i + j * n] = s / lu[i + i * n];
    }
  return x;
}

// 数値行列の平坦要素（文字列があれば fail）。NA は NA のまま通す。
function numericFlat(ctx, m, msg) {
  return numEls(ctx, [...m], msg);
}

function solveFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["a", "b"], { dots: true });
  const A = asMatrixValue(ctx, b.req("a"));
  const [nr, nc] = A.dim;
  if (nr !== nc) fail(ctx, `'a' (${nr} x ${nc}) must be square`);
  const aFlat = numericFlat(ctx, A, "requires numeric/complex matrix/vector arguments");
  const { lu, piv, singularAt } = luDecomp(aFlat, nr);
  if (singularAt >= 0)
    fail(
      ctx,
      `Lapack routine dgesv: system is exactly singular: U[${singularAt + 1},${singularAt + 1}] = 0`,
    );
  // バッチ59（UC-R16-01 裁定・修正）：実 R 4.3.3 の solve は第3引数
  // （tol、既定 .Machine$double.eps）を取り、相互条件数
  // rcond < tol で "system is computationally singular" と停止する
  // （solve(1, 2, 3)／solve(1, tol = 3) で実測）。従来は dots を
  // 無言で呑み込み解を返していた。rcond は 1-ノルム条件数の逆数
  // 1 / (||A||_1 * ||A^{-1}||_1) で求める（LAPACK の推定値とは
  // 境界付近で差がありうる）。
  let tol = 2.220446049250313e-16;
  const tolDot =
    b.dots.find((d) => d.name === "tol") ?? b.dots.find((d) => !d.name);
  if (tolDot) tol = numEls(ctx, tolDot.value)[0];
  if (typeof tol === "number" && tol > 0 && nr > 0) {
    const eye = new Array(nr * nr).fill(0);
    for (let i = 0; i < nr; i++) eye[i * nr + i] = 1;
    const inv = luSolve(lu, piv, nr, eye, nr);
    const colNorm1 = (flat) => {
      let mx = 0;
      for (let j = 0; j < nr; j++) {
        let s = 0;
        for (let i = 0; i < nr; i++) s += Math.abs(flat[j * nr + i]);
        if (s > mx) mx = s;
      }
      return mx;
    };
    const rcond = 1 / (colNorm1(aFlat) * colNorm1(inv));
    if (rcond < tol)
      fail(
        ctx,
        `system is computationally singular: reciprocal condition number = ${fmtG(rcond)}`,
      );
  }
  const [arn, acn] = H.matDimnames(A);
  if (!b.has("b")) {
    const eye = new Array(nr * nr).fill(0);
    for (let i = 0; i < nr; i++) eye[i * nr + i] = 1;
    const inv = luSolve(lu, piv, nr, eye, nr);
    return H.matOf(inv, [nr, nr], acn || arn ? [acn, arn] : null);
  }
  const bv = b.val("b");
  if (H.isMat(bv)) {
    if (bv.dim[0] !== nr) fail(ctx, "non-conformable arguments");
    const bFlat = numericFlat(ctx, bv, "requires numeric/complex matrix/vector arguments");
    const out = luSolve(lu, piv, nr, bFlat, bv.dim[1]);
    const bcn = H.matDimnames(bv)[1];
    return H.matOf(out, [nr, bv.dim[1]], acn || bcn ? [acn, bcn] : null);
  }
  const bEls = numEls(ctx, bv, "requires numeric/complex matrix/vector arguments");
  if (bEls.length !== nr) fail(ctx, "non-conformable arguments");
  const out = luSolve(lu, piv, nr, bEls, 1);
  return acn ? H.withNames(out, [...acn]) : out;
}

// FIX58-R（R15-01）：det は determinant(x, logarithm = TRUE) の
// ラッパであり、2次元行列でない x は実 R 4.3.3 では determinant
// のディスパッチエラーになる。従来は asMatrixValue が長さ1
// ベクトルを1×1行列に読み替えて値を捏造していた。クラス表記は
// e11 の determinantFn と同じ規則（UseMethod の暗黙クラス）。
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

function detFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"], { dots: true });
  const xRaw = b.req("x");
  if (!(H.isMat(xRaw) && xRaw.dim.length === 2))
    fail(
      ctx,
      `no applicable method for 'determinant' applied to an object of class ${detDispatchClass(ctx, xRaw)}`,
    );
  const X = asMatrixValue(ctx, xRaw);
  const [nr, nc] = X.dim;
  if (nr !== nc) fail(ctx, "'x' must be a square matrix");
  if ([...X].some((e) => H.isNA(e))) return H.NA;
  // 実 R の det は文字行列を数値へ強制する（変換できない要素は NA＋警告）
  let flat;
  if ([...X].some((e) => typeof e === "string")) {
    let bad = false;
    flat = [...X].map((e) => {
      if (typeof e === "number") return e;
      if (typeof e === "boolean") return e ? 1 : 0;
      const t = String(e).trim();
      const v = t === "" ? NaN : Number(t);
      if (Number.isNaN(v)) bad = true;
      return v;
    });
    if (bad) {
      warn(ctx, "NAs introduced by coercion");
      return H.NA;
    }
  } else {
    flat = numericFlat(ctx, X, "non-numeric argument to mathematical function");
  }
  const { lu, sign, singularAt } = luDecomp(flat, nr);
  if (singularAt >= 0) return 0;
  let d = sign;
  for (let i = 0; i < nr; i++) d *= lu[i + i * nr];
  return d;
}

function cholFn(ctx) {
  const H = ctx.H;
  // FIX55-R（R-R12-01(c)）：実 R の chol は ... を持ち、未知名前付き
  // 引数は ... へ呑み込まれる（chol(.__bogus__ = 1) は x の missing）。
  const b = bindArgs(ctx, ["x", "pivot", "LINPACK"], { dots: true });
  if (b.has("pivot") && asLogicalScalar(ctx, b.val("pivot")))
    fail(ctx, "chol: pivot = TRUE は属性（pivot／rank）を伴うため未対応です");
  const X = asMatrixValue(ctx, b.req("x"));
  const [nr, nc] = X.dim;
  if (nr !== nc) fail(ctx, "'a' must be a square matrix");
  const a = numericFlat(ctx, X, "non-numeric argument to mathematical function");
  const R = new Array(nr * nr).fill(0);
  const at = (arr, i, j) => arr[j * nr + i];
  for (let j = 0; j < nr; j++) {
    for (let i = 0; i <= j; i++) {
      let s = at(a, i, j);
      for (let k = 0; k < i; k++) s -= at(R, k, i) * at(R, k, j);
      if (i < j) {
        R[j * nr + i] = s / at(R, i, i);
      } else {
        if (!(s > 0))
          fail(
            ctx,
            `the leading minor of order ${j + 1} is not positive`,
          );
        R[j * nr + j] = Math.sqrt(s);
      }
    }
  }
  const [rn, cn] = H.matDimnames(X);
  return H.matOf(R, [nr, nr], rn || cn ? [rn, cn] : null);
}

function chol2invFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "size"]);
  // バッチ60（UC-R17-01 個別裁定）：実 R 4.3.3 の chol2inv は
  // NA／文字列の x を "'a' must be a numeric matrix" で停止する
  // （実測。数値ベクトルは as.matrix 経由で受理される従来規則は
  // 維持：chol2inv(2) や chol2inv(c(1, 2)) は実 R でも値を返す）。
  const xRaw = b.req("x");
  if (
    H.isNA(xRaw) ||
    (!H.isMat(xRaw) &&
      !isDf(xRaw) &&
      xRaw !== null &&
      (H.vec(xRaw).some((e) => typeof e === "string") ||
        (H.vec(xRaw).length === 1 && H.isNA(H.vec(xRaw)[0]))))
  )
    fail(ctx, "'a' must be a numeric matrix");
  const X = asMatrixValue(ctx, xRaw);
  const [nr, nc] = X.dim;
  if (nr !== nc) fail(ctx, "'x' must be a square matrix");
  // 実 R：size を与えると左上の size x size 部分だけを使う
  const sz = b.has("size") ? countArg(ctx, b.val("size"), "size") : nc;
  if (sz < 1 || sz > nc) fail(ctx, "invalid 'size' argument");
  const Xflat = numericFlat(ctx, X, "non-numeric argument to mathematical function");
  const R = [];
  for (let j = 0; j < sz; j++)
    for (let i = 0; i < sz; i++) R.push(Xflat[j * nr + i]);
  const n = sz;
  // 上三角逆行列（後退代入で単位行列の各列を解く）
  const Rinv = new Array(n * n).fill(0);
  for (let j = 0; j < n; j++) {
    for (let i = j; i >= 0; i--) {
      let s = i === j ? 1 : 0;
      for (let k = i + 1; k <= j; k++) s -= R[k * n + i] * Rinv[j * n + k];
      Rinv[j * n + i] = s / R[i * n + i];
    }
  }
  // (R'R)^{-1} = R^{-1} (R^{-1})'
  const out = new Array(n * n).fill(0);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = Math.max(i, j); k < n; k++)
        s += Rinv[k * n + i] * Rinv[k * n + j];
      out[j * n + i] = s;
    }
  return H.matOf(out, [n, n], null);
}

function triSolveFn(upperDefault, firstName = "r") {
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-06）：実 R 4.3.3 の forwardsolve の第1仮引数
    // は l（backsolve は r）。従来は forwardsolve も r で照合し、
    // 引数なしで "r" の missing を名指していた（実 R は "l"）。
    // forwardsolve(l = ...) の名前指定も実 R どおり受理される。
    const b = bindArgs(ctx, [firstName, "x", "k", "upper.tri", "transpose"]);
    let R = asMatrixValue(ctx, b.req(firstName));
    let upper = upperDefault;
    if (b.has("upper.tri"))
      upper = asLogicalScalar(ctx, b.val("upper.tri"));
    if (b.has("transpose") && asLogicalScalar(ctx, b.val("transpose"))) {
      R = transposeValue(ctx, R);
      upper = !upper;
    }
    const [nr, nc] = R.dim;
    const k = b.has("k") ? countArg(ctx, b.val("k"), "k") : nc;
    if (k > nc) fail(ctx, "invalid 'k' argument");
    const rFlat = numericFlat(ctx, R, "non-numeric argument to mathematical function");
    const rat = (i, j) => rFlat[j * nr + i];
    const solveCols = (bFlat, bCols) => {
      const y = [...bFlat];
      if (upper) {
        for (let j = 0; j < bCols; j++)
          for (let i = k - 1; i >= 0; i--) {
            let s = y[i + j * k];
            for (let q = i + 1; q < k; q++) s -= rat(i, q) * y[q + j * k];
            y[i + j * k] = s / rat(i, i);
          }
      } else {
        for (let j = 0; j < bCols; j++)
          for (let i = 0; i < k; i++) {
            let s = y[i + j * k];
            for (let q = 0; q < i; q++) s -= rat(i, q) * y[q + j * k];
            y[i + j * k] = s / rat(i, i);
          }
      }
      return y;
    };
    // 実 R 4.3.3 実測：x は必須引数（省略時は "argument \"x\" is missing"）
    b.req("x");
    const xv = b.val("x");
    if (H.isMat(xv)) {
      if (xv.dim[0] < k) fail(ctx, "non-conformable arguments");
      const xFlat = numericFlat(ctx, xv, "non-conformable arguments");
      // x の行数が k より大きい場合は先頭 k 行だけを使う（?backsolve）
      const trimmed = [];
      for (let j = 0; j < xv.dim[1]; j++)
        for (let i = 0; i < k; i++) trimmed.push(xFlat[j * xv.dim[0] + i]);
      return H.matOf(solveCols(trimmed, xv.dim[1]), [k, xv.dim[1]], null);
    }
    const xEls = numEls(ctx, xv, "non-conformable arguments");
    if (xEls.length < k) fail(ctx, "non-conformable arguments");
    return solveCols(xEls.slice(0, k), 1);
  };
}

function crossprodFn(tFirst) {
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, ["x", "y"]);
    const asOperand = (v) => {
      if (H.isMat(v) || isDf(v)) return asMatrixValue(ctx, v);
      const els = H.vec(v);
      const nm = H.namesOf(v);
      return H.matOf([...els], [els.length, 1], nm ? [[...nm], null] : null);
    };
    // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり型エラー。
    if (b.req("x") === null || (b.has("y") && b.val("y") === null))
      fail(ctx, "requires numeric/complex matrix/vector arguments");
    const X = asOperand(b.req("x"));
    const Y = b.has("y") ? asOperand(b.val("y")) : X;
    const A = tFirst ? transposeValue(ctx, X) : X;
    const B = tFirst ? Y : transposeValue(ctx, Y);
    return H.matMulValues((msg) => fail(ctx, msg), A, B);
  };
}

function outerFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["X", "Y", "FUN"], { dots: true });
  const X = b.req("X"),
    Y = b.req("Y");
  if (H.isMat(X) || H.isMat(Y) || isDf(X) || isDf(Y))
    fail(ctx, "outer: 行列引数は3次元以上の配列を返すため未対応です");
  const fun = b.has("FUN") ? H.vec(b.val("FUN"))[0] : "*";
  const OPS = ["*", "+", "-", "/", "^", "%%", "%/%", "==", "!=", "<", ">", "<=", ">=", "&", "|"];
  if (typeof fun !== "string" || !OPS.includes(fun))
    fail(ctx, "outer: FUN として使えるのは演算子文字列のみです");
  return H.outerValues((msg) => fail(ctx, msg), X, Y, fun);
}

function kroneckerFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["X", "Y", "FUN", "make.dimnames"], { dots: true });
  const fun = b.has("FUN") ? H.vec(b.val("FUN"))[0] : "*";
  const OPS = ["*", "+", "-", "/", "^", "%%", "%/%", "==", "!=", "<", ">", "<=", ">=", "&", "|"];
  if (typeof fun !== "string" || !OPS.includes(fun))
    fail(ctx, "kronecker: FUN として使えるのは演算子文字列のみです");
  const md = b.has("make.dimnames")
    ? asLogicalScalar(ctx, b.val("make.dimnames"))
    : false;
  return H.kroneckerValues(
    (msg) => fail(ctx, msg),
    b.req("X"),
    b.req("Y"),
    fun,
    md,
  );
}

function triFn(upper) {
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, ["x", "diag"]);
    const X = asMatrixValue(ctx, b.req("x"));
    const dg = b.has("diag") ? asLogicalScalar(ctx, b.val("diag")) : false;
    const [nr, nc] = X.dim;
    const out = X.map((_, idx) => {
      const i = idx % nr,
        j = Math.floor(idx / nr);
      return upper ? j > i || (dg && j === i) : i > j || (dg && i === j);
    });
    return H.matOf(out, [nr, nc], null);
  };
}

function rowColFn(isRow) {
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, ["x", "as.factor"]);
    if (b.has("as.factor") && asLogicalScalar(ctx, b.val("as.factor")))
      fail(
        ctx,
        `${isRow ? "row" : "col"}: as.factor = TRUE は因子を返すため未対応です`,
      );
    const x = b.req("x");
    let dims = null;
    if (H.isMat(x)) dims = x.dim;
    else if (isDf(x)) dims = [H.dfNrow(x), Object.keys(x.columns).length];
    else
      fail(
        ctx,
        `a matrix-like object is required as argument to '${isRow ? "row" : "col"}'`,
      );
    const [nr, nc] = dims;
    const out = Array.from({ length: nr * nc }, (_, idx) =>
      isRow ? (idx % nr) + 1 : Math.floor(idx / nr) + 1,
    );
    return H.matOf(out, [nr, nc], null);
  };
}

function normFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "type"]);
  const x = b.req("x");
  if (!H.isMat(x)) fail(ctx, "'A' must be a numeric matrix");
  if ([...x].some((e) => typeof e === "string"))
    fail(ctx, "'A' must be a numeric matrix");
  // FIX70-R（R-R27-01／02、UC-R-R27-01）：type の検証は実 R 4.3.3 の
  // norm 本体＋.Internal(La_dlange) の規律そのもの（実走で全形確定）。
  // 従来は String() 化＋先頭1文字への切り捨て照合で、長さ>1 の文字列
  // （'One'／'oX'／'OO'／'F2'）と数値 1 を黙って受理して値を捏造し、
  // NA／list 形では内部表現 "[object Object]" を含む文言で停止していた。
  // 実 R の規律：(1) type が文字ベクトルでなければ
  // "'type' must be a character string"（数値・論理・NULL・list・
  // data.frame が該当）。(2) type[1] が長さ1文字列でなければ
  // "argument type[1]='<値>' must be a character string of string
  // length 1"（長さ0ベクトルと NA_character_ は値表示が 'NA'）。
  // (3) 長さ1でも受理集合 M／1／O／I／F／E（大小不問）になければ
  // "argument type[1]='<値>' must be one of 'M','1','O','I','F' or 'E'"。
  // '2' は本体の identical("2", type) 分岐でのみ受理される（長さ1
  // ベクトルの単独 '2' のみ。c('2','F') は .Internal 側で (3) の停止）
  // ため、検証順序もこの形に揃える。'E'／'e' は .Internal が受理し
  // Frobenius ノルムと同値を返す（実走で確定したため UC-R-R27-01 は
  // 是正範囲に含め、F と同じ計算で受理する）。
  let type = "O";
  if (b.has("type")) {
    const v = b.val("type");
    const els = isDf(v) || v?.kind === "r-list" ? null : H.vec(v);
    // 長さ0ベクトルは値モデル上で型を保持しない（character(0) と
    // numeric(0) が共に空の double 配列になる）ため、matchArgCanonical
    // と同じく長さ0は文字側に倒して type[1] の長さ検査で裁定する。
    // NULL は JS の null として区別できるため対象外。
    const isCharVec =
      els !== null &&
      v !== null &&
      v !== undefined &&
      (v?.ctype === "character" ||
        els.length === 0 ||
        (els.some((e) => typeof e === "string") &&
          els.every((e) => typeof e === "string" || H.isNA(e))));
    if (!isCharVec) fail(ctx, "'type' must be a character string");
    const first = els[0];
    if (
      first === undefined ||
      H.isNA(first) ||
      typeof first !== "string" ||
      [...first].length !== 1
    ) {
      const disp =
        first === undefined || H.isNA(first) ? "NA" : String(first);
      fail(
        ctx,
        `argument type[1]='${disp}' must be a character string of string length 1`,
      );
    }
    if (els.length === 1 && first === "2") type = "2";
    else {
      const up = first.toUpperCase();
      if (!["M", "1", "O", "I", "F", "E"].includes(up))
        fail(
          ctx,
          `argument type[1]='${first}' must be one of 'M','1','O','I','F' or 'E'`,
        );
      type = up;
    }
  }
  if ([...x].some((e) => H.isNA(e))) return H.NA;
  if (type === "2")
    fail(ctx, "norm: type = \"2\"（スペクトルノルム）は特異値分解を前提とするため未対応です");
  const [nr, nc] = x.dim;
  const absAt = (i, j) => Math.abs(Number(x[j * nr + i]));
  if (type === "M") {
    let m = 0;
    for (const e of x) m = Math.max(m, Math.abs(Number(e)));
    return m;
  }
  if (type === "F" || type === "E") {
    // 'E' は LAPACK dlange の Frobenius ノルム（'F' と同値。実 R 実走で確定）
    let s = 0;
    for (const e of x) s += Number(e) * Number(e);
    return Math.sqrt(s);
  }
  if (type === "O" || type === "1") {
    let m = 0;
    for (let j = 0; j < nc; j++) {
      let s = 0;
      for (let i = 0; i < nr; i++) s += absAt(i, j);
      m = Math.max(m, s);
    }
    return m;
  }
  let m = 0;
  for (let i = 0; i < nr; i++) {
    let s = 0;
    for (let j = 0; j < nc; j++) s += absAt(i, j);
    m = Math.max(m, s);
  }
  return m;
}

function apermFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["a", "perm", "resize"], { dots: true });
  const a = b.req("a");
  if (!H.isMat(a)) fail(ctx, "aperm: 行列（2次元）以外は未対応です");
  const perm = b.has("perm")
    ? numEls(ctx, b.val("perm")).map((v) => Math.trunc(v))
    : [2, 1];
  if (perm.length !== 2)
    fail(ctx, "aperm: 3次元以上の順列は未対応です");
  if (perm[0] === 1 && perm[1] === 2)
    return H.matOf([...a], a.dim, H.matDimnames(a));
  if (perm[0] === 2 && perm[1] === 1) return transposeValue(ctx, a);
  fail(ctx, "value of 'perm' is not a permutation");
}

function classIndFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["cl"]);
  const cl = b.req("cl");
  if (isDf(cl)) fail(ctx, "class.ind: データフレームは未対応です");
  const els = H.vec(cl);
  const labelOf = (e) =>
    typeof e === "string"
      ? e
      : typeof e === "boolean"
        ? e
          ? "TRUE"
          : "FALSE"
        : H.formatRNum(e);
  const present = els.filter((e) => !H.isNA(e));
  const allNum = present.every((e) => typeof e === "number");
  const distinct = [...new Set(present.map((e) => labelOf(e)))];
  const levels = allNum
    ? [...new Set(present)].sort((p, q) => p - q).map((e) => labelOf(e))
    : distinct.sort();
  const idxOf = new Map(levels.map((l, i) => [l, i]));
  const nr = els.length,
    nc = levels.length;
  const out = new Array(nr * nc).fill(0);
  els.forEach((e, i) => {
    if (H.isNA(e)) return;
    out[idxOf.get(labelOf(e)) * nr + i] = 1;
  });
  const nm = H.namesOf(cl);
  // FIX53-R（D-R10-9）：水準が無いとき列名は c() ではなく NULL
  // （実 R 4.3.3 実測：dimnames = list(NULL, NULL)）。
  return H.matOf(out, [nr, nc], [nm ? [...nm] : null, levels.length ? levels : null]);
}

function nnzeroFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"], { dots: true });
  // バッチ56（R-R13-01(b)）：Matrix::nnzero も実 R 4.3.3 では未知
  // 名前付き引数が x の missing より先に unused argument になる。
  const badNn = b.dots.find((d) => d.name);
  if (badNn) fail(ctx, `unused argument (${badNn.name} = ${H.show(badNn.value)})`);
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "nnzero: データフレームは未対応です");
  const els = H.vec(x);
  if (els.some((e) => H.isNA(e))) return H.NA;
  if (els.some((e) => typeof e === "string"))
    fail(ctx, "nnzero: 文字列は未対応です");
  return els.filter((e) => e !== 0 && e !== false).length;
}

// mahalanobis は既存ハンドラ（statsmisc）が正本。EXP2-X5 ではそちらへ
// 行列 x／cov の分岐を足したため、ここでは登録しない（二重登録で
// 監査済み挙動を shadow しない）。

// ================= 色（grDevices） =================
const COLOR_BY_NAME = new Map(R_COLORS.map(([n, r, g, b]) => [n, [r, g, b]]));
const hex2 = (n) => n.toString(16).toUpperCase().padStart(2, "0");
const byteOf = (v01) => Math.min(255, Math.max(0, Math.floor(v01 * 255 + 0.5)));
function hexColor(r, g, b, a) {
  let s = "#" + hex2(r) + hex2(g) + hex2(b);
  if (a !== null && a !== undefined) s += hex2(a);
  return s;
}
// 色指定（名前／#16進／パレット番号）を [r,g,b,a]（各0-255、a は
// 指定なしなら 255）へ。col2rgb／adjustcolor 共用。
function parseColor(ctx, el) {
  const H = ctx.H;
  if (H.isNA(el)) return [H.NA, H.NA, H.NA, H.NA];
  if (typeof el === "number") {
    // 実 R 4.3.3 実測（col2rgb）：0 は "must be positive"、負数は
    // "must be >= 0, found <値>" で停止する（パレット番号は1始まり）
    if (!Number.isFinite(el)) fail(ctx, "invalid color specification");
    if (el === 0) fail(ctx, "numerical color values must be positive");
    if (el < 0)
      fail(ctx, `numerical color values must be >= 0, found ${el}`);
    const idx = Math.trunc(el);
    const name = R_DEFAULT_PALETTE[(idx - 1) % R_DEFAULT_PALETTE.length];
    const [r, g, b] = COLOR_BY_NAME.get(name) ?? parseHexColor(ctx, name);
    return [r, g, b, 255];
  }
  if (typeof el !== "string") fail(ctx, "invalid color specification");
  if (el.startsWith("#")) return parseHexColor(ctx, el);
  // 数値文字列（"2"、"2.5" 等）はパレット番号として解釈される（実 R 実測）
  if (el.trim() !== "" && !Number.isNaN(Number(el)))
    return parseColor(ctx, Number(el));
  // "transparent" は colors() に含まれない特殊色（白＋alpha 0）
  if (el === "transparent") return [255, 255, 255, 0];
  const hit = COLOR_BY_NAME.get(el);
  if (hit) return [hit[0], hit[1], hit[2], 255];
  fail(ctx, `invalid color name '${el}'`);
}
function parseHexColor(ctx, el) {
  const body = el.slice(1);
  if (!/^[0-9A-Fa-f]+$/.test(body) || ![3, 4, 6, 8].includes(body.length))
    fail(ctx, `invalid RGB specification '${el}'`);
  const step = body.length <= 4 ? 1 : 2;
  const parts = [];
  for (let i = 0; i < body.length; i += step) {
    let p = body.slice(i, i + step);
    if (step === 1) p = p + p;
    parts.push(parseInt(p, 16));
  }
  while (parts.length < 4) parts.push(255);
  return parts;
}
// HSV（h,s,v は [0,1]、h は循環）→ [r,g,b] バイト
function hsvBytes(h, s, v) {
  // 実 R の hsv は fmod で正規化する（(h %% 1) の精度を保つ）
  h = h % 1;
  if (h < 0) h += 1;
  if (s === 0) {
    const g = byteOf(v);
    return [g, g, g];
  }
  const i = Math.floor(h * 6) % 6,
    f = h * 6 - Math.floor(h * 6);
  const p = v * (1 - s),
    q = v * (1 - s * f),
    t = v * (1 - s * (1 - f));
  const rgb = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q],
  ][i];
  return rgb.map(byteOf);
}
// 引数の再利用（色関数の共通処理）：複数ベクトルを最長へそろえる
function recycleCols(ctx, vecs) {
  // バッチ60（R17-05）：実 R 4.3.3 の色関数は長さ0の引数をエラーに
  // せず、結果も長さ0（character(0)）になる（gray(numeric(0))、
  // hsv(numeric(0), 0.5, 0.5)、hcl(numeric(0)) 等で実測）。従来の
  // 「色の引数の長さが0です」は実 R に無い検証だった。
  if (vecs.some((v) => !v.length)) return vecs.map(() => []);
  const n = Math.max(...vecs.map((v) => v.length));
  return vecs.map((v) =>
    Array.from({ length: n }, (_, i) => v[i % v.length]),
  );
}
function optNumVec(ctx, b, name) {
  return b.has(name) ? numEls(ctx, b.val(name)) : null;
}

// バッチ59（R16-02）：色関数の範囲検証ヘルパ。実 R 4.3.3（grDevices
// の C 実装）の検証と文言を実測で再現する。NA はアプリの値モデルの
// 規約どおり NA 伝播に任せ、検証は NA でない数値の範囲外だけを対象に
// する（±Inf は実 R でも範囲外として停止する）。
function fmtG(v) {
  if (Number.isNaN(v)) return "NA";
  if (!Number.isFinite(v)) return v > 0 ? "Inf" : "-Inf";
  return String(Number(v.toPrecision(6)));
}
function outOf01(H, v) {
  return (
    typeof v === "number" &&
    !H.isNA(v) &&
    (v < 0 || v > 1 || !Number.isFinite(v))
  );
}

function rgbFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["red", "green", "blue", "alpha", "names", "maxColorValue"]);
  const mc = b.has("maxColorValue")
    ? numEls(ctx, b.val("maxColorValue"))[0]
    : null;
  let vecs = [b.req("red"), b.req("green"), b.req("blue")].map((v) =>
    numEls(ctx, v),
  );
  const alphaV = optNumVec(ctx, b, "alpha");
  // バッチ59（R16-02）：maxColorValue の既定は実 R どおり 1。従来の
  // 「最大成分が 1 を超えたら 255 とみなす」推測は rgb(1, 2, 3) を
  // "#010203" と捏造する根だったため廃止する（参照側の syntax も
  // maxColorValue = 1 が正本）。
  const maxColorValue = mc ?? 1;
  if (alphaV) vecs.push(alphaV);
  const cols = recycleCols(ctx, vecs);
  // 実 R の do_rgb の検証順序（実測）：alpha を先に全要素、次に要素
  // ごとに blue／green／red の順で最初の範囲外を報告する。
  // maxColorValue = 255 のときだけ生値と "0:255" 形、それ以外は
  // maxColorValue で割った値と "[0,1]" 形で報告する（実測）。
  const offense = (v, kind) => {
    // バッチ60（R17-04）：実 R 4.3.3 の rgb は NA／NaN の成分も範囲
    // 検証で停止する（rgb(NA, 0, 0) は "color intensity NA, not in
    // [0,1]"、alpha も同様。NaN は小文字 "nan" で報告される）。
    // NA センチネルは number でないため、型チェックより先に見る。
    if (H.isNA(v) || H.isNaNVal(v)) {
      const lv = H.isNaNVal(v) ? "nan" : "NA";
      return maxColorValue === 255
        ? `${kind} ${lv}, not in 0:255`
        : `${kind} ${lv}, not in [0,1]`;
    }
    if (typeof v !== "number") return null;
    if (maxColorValue === 255) {
      if (v < 0 || v > 255 || !Number.isFinite(v))
        return `${kind} ${fmtG(v)}, not in 0:255`;
    } else {
      const s = v / maxColorValue;
      if (s < 0 || s > 1 || !Number.isFinite(s))
        return `${kind} ${fmtG(s)}, not in [0,1]`;
    }
    return null;
  };
  if (alphaV) {
    for (const av of cols[3]) {
      const m = offense(av, "alpha level");
      if (m) fail(ctx, m);
    }
  }
  for (let i = 0; i < cols[0].length; i++) {
    for (const ci of [2, 1, 0]) {
      const m = offense(cols[ci][i], "color intensity");
      if (m) fail(ctx, m);
    }
  }
  const out = cols[0].map((_, i) => {
    const ch = [cols[0][i], cols[1][i], cols[2][i]];
    if (ch.some((v) => H.isNA(v))) return H.NA;
    const bytes = ch.map((v) => byteOf(v / maxColorValue));
    let a = null;
    if (alphaV) {
      const av = cols[3][i];
      if (H.isNA(av)) return H.NA;
      a = byteOf(av / maxColorValue);
    }
    return hexColor(bytes[0], bytes[1], bytes[2], a);
  });
  if (b.has("names")) {
    const nm = H.vec(b.val("names")).map((e) => String(e));
    return H.withNames(out, nm);
  }
  return out;
}

function col2rgbFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["col", "alpha"]);
  const col = b.req("col");
  const withAlpha =
    b.has("alpha") && asLogicalScalar(ctx, b.val("alpha"));
  const els = H.vec(col);
  const parsed = els.map((el) => parseColor(ctx, el));
  const rows = withAlpha ? 4 : 3;
  const out = [];
  for (let j = 0; j < els.length; j++)
    for (let i = 0; i < rows; i++) out.push(parsed[j][i]);
  const rn = withAlpha
    ? ["red", "green", "blue", "alpha"]
    : ["red", "green", "blue"];
  // 実 R の col2rgb は列名を持たない（dimnames は行名のみ）
  return H.matOf(out, [rows, els.length], [rn, null]);
}

function rgb2hsvFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["r", "g", "b", "gamma", "maxColorValue"]);
  let triples;
  if (b.has("g") || b.has("b")) {
    const vecs = recycleCols(ctx, [
      numEls(ctx, b.req("r")),
      numEls(ctx, b.req("g")),
      numEls(ctx, b.req("b")),
    ]);
    triples = vecs[0].map((_, i) => [vecs[0][i], vecs[1][i], vecs[2][i]]);
  } else {
    const m = b.req("r");
    if (!H.isMat(m)) fail(ctx, "rgb2hsv: 'r' は行列か数値ベクトルで指定してください");
    const [nr, nc] = m.dim;
    if (nr < 3) fail(ctx, "rgb2hsv: 行列は3行（r／g／b）が必要です");
    triples = Array.from({ length: nc }, (_, j) => [
      m[j * nr],
      m[j * nr + 1],
      m[j * nr + 2],
    ]);
  }
  const mc = b.has("maxColorValue")
    ? numEls(ctx, b.val("maxColorValue"))[0]
    : 255;
  // バッチ59（R16-02 横断）：実 R 4.3.3 は範囲外の成分を停止する
  // （rgb2hsv(300, 0, 0) で実測）。NA は NA 行の規約に任せる。
  for (const [r0, g0, bl0] of triples)
    for (const v of [r0, g0, bl0])
      if (
        typeof v === "number" &&
        !H.isNA(v) &&
        (v < 0 || v > mc || !Number.isFinite(v))
      )
        fail(ctx, "rgb values must be in [0, maxColorValue]");
  const gamma = b.has("gamma") ? numEls(ctx, b.val("gamma"))[0] : null;
  const hs = [],
    ss = [],
    vs = [];
  for (const [r0, g0, bl0] of triples) {
    if ([r0, g0, bl0].some((v) => H.isNA(v))) {
      hs.push(H.NA);
      ss.push(H.NA);
      vs.push(H.NA);
      continue;
    }
    let [r, g, bl] = [r0 / mc, g0 / mc, bl0 / mc];
    if (gamma !== null && gamma !== 1) {
      r = Math.pow(r, gamma);
      g = Math.pow(g, gamma);
      bl = Math.pow(bl, gamma);
    }
    const mx = Math.max(r, g, bl),
      mn = Math.min(r, g, bl),
      d = mx - mn;
    let h = 0;
    if (d !== 0) {
      if (mx === r) h = ((g - bl) / d) % 6;
      else if (mx === g) h = (bl - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
      if (h < 0) h += 1;
    }
    const s = mx === 0 ? 0 : d / mx;
    hs.push(h);
    ss.push(s);
    vs.push(mx);
  }
  return H.matOf(
    [...hs, ...ss, ...vs],
    [3, triples.length],
    [["h", "s", "v"], null],
  );
}

function hsvFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["h", "s", "v", "alpha"]);
  // FIX53-R（D-R10-5）：既定値 h = 1, s = 1, v = 1（実 R 4.3.3 の
  // grDevices::hsv の formals）。従来は全て必須扱いでエラーだった。
  const vecs = ["h", "s", "v"].map((nm) =>
    b.has(nm) ? numEls(ctx, b.val(nm)) : [1],
  );
  const alphaV = optNumVec(ctx, b, "alpha");
  if (alphaV) vecs.push(alphaV);
  const cols = recycleCols(ctx, vecs);
  // バッチ60（R17-04）：実 R 4.3.3 の hsv は h／s／v の NA／NaN を
  // "inputs must be finite" で、alpha の NA を "alpha level NA, not
  // in [0,1]" で停止する（実測）。NA は [0,1] 比較では素通りする
  // ため、範囲検証の前に欠損を別途検証する。
  for (let ci = 0; ci < 3; ci++)
    for (const v of cols[ci])
      if (H.isNA(v) || H.isNaNVal(v)) fail(ctx, "inputs must be finite");
  if (alphaV)
    for (const v of cols[3])
      if (H.isNA(v) || H.isNaNVal(v))
        fail(ctx, "alpha level NA, not in [0,1]");
  // バッチ59（R16-02）：実 R 4.3.3 の hsv は h／s／v／alpha の全てに
  // ついて [0,1] を検証し、範囲外は "invalid hsv color" で停止する
  // （hsv(1, 2, 3)、hsv(2, 0.5, 0.5) 等で実測。従来は h の循環と
  // byteOf のクランプで色を捏造していた）。
  for (const col of cols)
    for (const v of col) if (outOf01(H, v)) fail(ctx, "invalid hsv color");
  return cols[0].map((_, i) => {
    const [h, s, v] = [cols[0][i], cols[1][i], cols[2][i]];
    if ([h, s, v].some((e) => H.isNA(e))) return H.NA;
    const [r, g, bl] = hsvBytes(h, s, v);
    let a = null;
    if (alphaV) {
      const av = cols[3][i];
      if (H.isNA(av)) return H.NA;
      a = byteOf(av);
    }
    return hexColor(r, g, bl, a);
  });
}

function grayFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["level", "alpha"]);
  const levels = numEls(ctx, b.req("level"));
  const alphaV = optNumVec(ctx, b, "alpha");
  // バッチ59（R16-02）：実 R 4.3.3 の gray／grey は level を先に、
  // 次に alpha を検証する（gray(1, 2)／gray(2)／gray(0.5, -0.1) で
  // 実測。従来は byteOf のクランプで範囲外を色に化かしていた）。
  // バッチ60（R17-04）：NA／NaN の level は実 R 4.3.3 では範囲外と
  // 同じ文言で、alpha の NA は "alpha level NA, not in [0,1]" で
  // 停止する（実測）。outOf01 は NA を比較で素通しするため先に見る。
  for (const lv of levels)
    if (H.isNA(lv) || H.isNaNVal(lv) || outOf01(H, lv))
      fail(ctx, "invalid gray level, must be in [0,1].");
  if (alphaV)
    for (const av of alphaV) {
      if (H.isNA(av) || H.isNaNVal(av))
        fail(ctx, "alpha level NA, not in [0,1]");
      if (outOf01(H, av)) fail(ctx, `alpha level ${fmtG(av)}, not in [0,1]`);
    }
  const vecs = alphaV ? [levels, alphaV] : [levels];
  const cols = recycleCols(ctx, vecs);
  return cols[0].map((lv, i) => {
    if (H.isNA(lv)) return H.NA;
    const g = byteOf(lv);
    let a = null;
    if (alphaV) {
      if (H.isNA(cols[1][i])) return H.NA;
      a = byteOf(cols[1][i]);
    }
    return hexColor(g, g, g, a);
  });
}

// HCL（極座標 CIELUV）→ sRGB バイト。白色点 D65、ガマット外は
// fixup=TRUE のとき彩度を落として収める（grDevices の C 実装の規則）。
function hclBytes(h, c, l, fixup) {
  let hd = h % 360;
  if (hd < 0) hd += 360;
  const hr = hd * (Math.PI / 180);
  const u = c * Math.cos(hr),
    v = c * Math.sin(hr);
  const Xn = 0.95047, Yn = 1.0, Zn = 1.08883;
  const denom = Xn + 15 * Yn + 3 * Zn;
  const un = (4 * Xn) / denom,
    vn = (9 * Yn) / denom;
  const convert = (cc) => {
    if (l === 0) return [0, 0, 0];
    const uu = cc * Math.cos(hr),
      vv = cc * Math.sin(hr);
    const up = uu / (13 * l) + un,
      vp = vv / (13 * l) + vn;
    const Y = l > 7.9996 ? Yn * Math.pow((l + 16) / 116, 3) : (Yn * l) / 903.3;
    const X = (Y * 9 * up) / (4 * vp),
      Z = (Y * (12 - 3 * up - 20 * vp)) / (4 * vp);
    const lin = [
      3.240479 * X - 1.53715 * Y - 0.498535 * Z,
      -0.969256 * X + 1.875992 * Y + 0.041556 * Z,
      0.055648 * X - 0.203991 * Y + 1.056998 * Z,
    ];
    return lin.map((w) =>
      w <= 0.0031308 ? 12.92 * w : 1.055 * Math.pow(w, 1 / 2.4) - 0.055,
    );
  };
  let rgb = convert(c);
  // 実 R 4.3.3 実測：fixup は彩度を落とすのではなく、色域外の
  // チャンネルを [0,1] へ切り取る（c を変えても境界色が入力 c に
  // 依存して動き続けることで確認）。fixup=FALSE では色域外は NA。
  if (rgb.some((w) => w < -1e-9 || w > 1 + 1e-9)) {
    if (!fixup) return null;
    rgb = rgb.map((w) => Math.min(1, Math.max(0, w)));
  }
  return rgb.map((w) => byteOf(Math.min(1, Math.max(0, w))));
}

function hclFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["h", "c", "l", "alpha", "fixup"]);
  // FIX53-R（D-R10-5）：既定値 h = 0, c = 35, l = 85
  // （grDevices::hcl の formals、実 R 4.3.3 実測）。
  const hclDefaults = { h: 0, c: 35, l: 85 };
  const vecs = ["h", "c", "l"].map((nm) =>
    b.has(nm) ? numEls(ctx, b.val(nm)) : [hclDefaults[nm]],
  );
  const alphaV = optNumVec(ctx, b, "alpha");
  if (alphaV) vecs.push(alphaV);
  const cols = recycleCols(ctx, vecs);
  // バッチ59（R16-02 横断）：実 R 4.3.3 の hcl は c < 0、l の
  // [0, 100] 範囲外、alpha の [0,1] 範囲外を "invalid hcl color"
  // で停止する（実測。従来は alpha をクランプして色を返していた）。
  for (const v of cols[1])
    if (typeof v === "number" && !H.isNA(v) && (v < 0 || !Number.isFinite(v)))
      fail(ctx, "invalid hcl color");
  for (const v of cols[2])
    if (
      typeof v === "number" &&
      !H.isNA(v) &&
      (v < 0 || v > 100 || !Number.isFinite(v))
    )
      fail(ctx, "invalid hcl color");
  if (alphaV)
    for (const v of cols[3]) if (outOf01(H, v)) fail(ctx, "invalid hcl color");
  const fixup = b.has("fixup") ? asLogicalScalar(ctx, b.val("fixup")) : true;
  return cols[0].map((_, i) => {
    const [h, c, l] = [cols[0][i], cols[1][i], cols[2][i]];
    if ([h, c, l].some((e) => H.isNA(e))) return H.NA;
    const bytes = hclBytes(h, c, l, fixup);
    if (bytes === null) return H.NA;
    const [r, g, bl] = bytes;
    let a = null;
    if (alphaV) {
      if (H.isNA(cols[3][i])) return H.NA;
      a = byteOf(cols[3][i]);
    }
    return hexColor(r, g, bl, a);
  });
}

function paletteSeq(ctx, n, alphaV, rev, maker) {
  const H = ctx.H;
  // バッチ59（R16-02）：パレット系（rainbow／heat.colors 等）は実 R
  // では hsv 経由で生成され、alpha の範囲外は "invalid hsv color"
  // で停止する（rainbow(3, alpha = 2) 等で実測）。
  if (alphaV)
    for (const av of alphaV) {
      // バッチ60（R17-04）：alpha の NA は実 R 4.3.3 では
      // "alpha level NA, not in [0,1]" で停止する（heat.colors 等で
      // 実測。従来は NA 色や壊れた16進文字列を捏造していた）。
      if (H.isNA(av) || H.isNaNVal(av))
        fail(ctx, "alpha level NA, not in [0,1]");
      if (outOf01(H, av)) fail(ctx, "invalid hsv color");
    }
  const out = [];
  for (let i = 0; i < n; i++) {
    let a = null;
    if (alphaV) {
      const av = alphaV[i % alphaV.length];
      if (H.isNA(av)) {
        out.push(H.NA);
        continue;
      }
      a = byteOf(av);
    }
    const [r, g, b] = maker(i);
    out.push(hexColor(r, g, b, a));
  }
  return rev ? out.reverse() : out;
}
function countN(ctx, b) {
  // FIX53-R（D-R10-7c）：n = NULL は実 R 4.3.3 どおり長さ 0 エラー
  // （rainbow(NULL) 等。palette.colors の n = NULL 既定は呼び出し側で
  // 除外してから使う）。
  if (b.req("n") === null) fail(ctx, "argument is of length zero");
  const els = numEls(ctx, b.req("n"));
  // バッチ60（R17-04）：n = NA／長さ0 は実 R 4.3.3 では
  // "missing value where TRUE/FALSE needed" で停止する
  // （rainbow(NA)、palette.colors(numeric(0)) 等で実測。従来は
  // 空ベクトルを返して捏造していた）。
  if (!els.length || ctx.H.isNA(els[0]) || ctx.H.isNaNVal(els[0]))
    fail(ctx, "missing value where TRUE/FALSE needed");
  return Math.max(0, Math.trunc(els[0] ?? 0));
}
function revAlpha(ctx, b) {
  return {
    alphaV: optNumVec(ctx, b, "alpha"),
    rev: b.has("rev") ? asLogicalScalar(ctx, b.val("rev")) : false,
  };
}

function rainbowFn(ctx) {
  const b = bindArgs(ctx, ["n", "s", "v", "start", "end", "alpha", "rev"]);
  const n = countN(ctx, b);
  if (!n) return [];
  const s = b.has("s") ? numEls(ctx, b.val("s"))[0] : 1;
  const v = b.has("v") ? numEls(ctx, b.val("v"))[0] : 1;
  // バッチ60（R17-04）：s／v の NA は実 R 4.3.3 では hsv 経由で
  // "inputs must be finite"、start／end の NA は seq の比較で
  // "missing value where TRUE/FALSE needed" になる（実測）。
  if (
    ctx.H.isNA(s) || ctx.H.isNaNVal(s) ||
    ctx.H.isNA(v) || ctx.H.isNaNVal(v)
  )
    fail(ctx, "inputs must be finite");
  // バッチ59（R16-02）：rainbow の s／v は実 R では hsv に渡り、
  // 範囲外は "invalid hsv color" で停止する（rainbow(1, 2, 3) で実測）。
  if (outOf01(ctx.H, s) || outOf01(ctx.H, v)) fail(ctx, "invalid hsv color");
  const start = b.has("start") ? numEls(ctx, b.val("start"))[0] : 0;
  const end = b.has("end")
    ? numEls(ctx, b.val("end"))[0]
    : Math.max(1, n - 1) / n;
  if (
    ctx.H.isNA(start) || ctx.H.isNaNVal(start) ||
    ctx.H.isNA(end) || ctx.H.isNaNVal(end)
  )
    fail(ctx, "missing value where TRUE/FALSE needed");
  if (start === end || start < 0 || start > 1 || end < 0 || end > 1)
    fail(ctx, "'start' and 'end' must be distinct and in [0, 1].");
  const { alphaV, rev } = revAlpha(ctx, b);
  // 実 R は seq.int(start, (start > end) + end, length.out = n) %% 1
  const huesR = Array.from({ length: n }, (_, i) => {
    const to = (start > end ? 1 : 0) + end;
    const t = n === 1 ? start : start + ((to - start) * i) / (n - 1);
    return t % 1;
  });
  return paletteSeq(ctx, n, alphaV, rev, (i) => hsvBytes(huesR[i], s, v));
}

function heatColorsFn(ctx) {
  const b = bindArgs(ctx, ["n", "alpha", "rev"]);
  const n = countN(ctx, b);
  if (!n) return [];
  const { alphaV, rev } = revAlpha(ctx, b);
  const j = Math.floor(n / 4),
    i = n - j;
  const seq = (from, to, len, idx) =>
    len === 1 ? from : from + ((to - from) * idx) / (len - 1);
  return paletteSeq(ctx, n, alphaV, rev, (idx) => {
    if (idx < i) return hsvBytes(seq(0, 1 / 6, i, idx), 1, 1);
    // hsv(h = 1/6, s = seq.int(1 - 1/(2j), 1/(2j), length.out = j), v = 1)
    return hsvBytes(1 / 6, seq(1 - 1 / (2 * j), 1 / (2 * j), j, idx - i), 1);
  });
}

function terrainColorsFn(ctx) {
  const b = bindArgs(ctx, ["n", "alpha", "rev"]);
  const n = countN(ctx, b);
  if (!n) return [];
  const { alphaV, rev } = revAlpha(ctx, b);
  const k = Math.floor(n / 2);
  const seq = (from, to, len, idx) =>
    len === 1 ? from : from + ((to - from) * idx) / (len - 1);
  return paletteSeq(ctx, n, alphaV, rev, (idx) => {
    if (idx < k)
      return hsvBytes(
        seq(4 / 12, 2 / 12, k, idx),
        seq(1, 1, k, idx),
        seq(0.65, 0.9, k, idx),
      );
    const j = idx - k + 1; // [-1L] で先頭を落とした2区間の j 番目（1始まり）
    return hsvBytes(
      seq(2 / 12, 0, n - k + 1, j),
      seq(1, 0, n - k + 1, j),
      seq(0.9, 0.95, n - k + 1, j),
    );
  });
}

function topoColorsFn(ctx) {
  const b = bindArgs(ctx, ["n", "alpha", "rev"]);
  const n = countN(ctx, b);
  if (!n) return [];
  const { alphaV, rev } = revAlpha(ctx, b);
  const j = Math.floor(n / 3),
    k = Math.floor(n / 3),
    i = n - j - k;
  const seq = (from, to, len, idx) =>
    len === 1 ? from : from + ((to - from) * idx) / (len - 1);
  return paletteSeq(ctx, n, alphaV, rev, (idx) => {
    if (idx < i) return hsvBytes(seq(43 / 60, 31 / 60, i, idx), 1, 1);
    if (idx < i + j)
      return hsvBytes(seq(23 / 60, 11 / 60, j, idx - i), 1, 1);
    const q = idx - i - j;
    return hsvBytes(seq(10 / 60, 6 / 60, k, q), seq(1, 0.3, k, q), 1);
  });
}

function cmColorsFn(ctx) {
  const b = bindArgs(ctx, ["n", "alpha", "rev"]);
  const n = countN(ctx, b);
  if (!n) return [];
  const { alphaV, rev } = revAlpha(ctx, b);
  const even = n % 2 === 0;
  const k = Math.floor(n / 2);
  const l1 = k + 1 - (even ? 1 : 0),
    l2 = n - k + (even ? 1 : 0);
  const seq = (from, to, len, idx) =>
    len === 1 ? from : from + ((to - from) * idx) / (len - 1);
  return paletteSeq(ctx, n, alphaV, rev, (idx) => {
    if (idx < l1) {
      const s = seq(0.5, even ? 0.5 / k : 0, l1, idx);
      return hsvBytes(6 / 12, s, 1);
    }
    const j = idx - l1 + 1;
    const s = seq(0, 0.5, l2, j);
    return hsvBytes(10 / 12, s, 1);
  });
}

function adjustcolorFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["col", "alpha.f", "red.f", "green.f", "blue.f", "offset", "transform"]);
  const els = H.vec(b.req("col"));
  const parsed = els.map((el) => parseColor(ctx, el));
  const f = (name, dflt) =>
    b.has(name) ? numEls(ctx, b.val(name))[0] : dflt;
  let transform = null;
  if (b.has("transform")) {
    const t = b.val("transform");
    if (!H.isMat(t) || t.dim[0] !== 4 || (t.dim[1] !== 4 && t.dim[1] !== 3))
      fail(ctx, "adjustcolor: transform は 4x4 または 4x3 行列で指定してください");
    transform = t;
  } else {
    const d = [f("red.f", 1), f("green.f", 1), f("blue.f", 1), f("alpha.f", 1)];
    // バッチ60（R17-04）：実 R 4.3.3 の adjustcolor は係数の NA を
    // rgb 経由の検証で停止する（alpha.f は "alpha level NA, not in
    // [0,1]"、red.f／green.f／blue.f は "color intensity NA, not in
    // [0,1]"。実測。従来は "#FF0000NAN" 等の壊れた色を捏造した）。
    if (H.isNA(d[3]) || H.isNaNVal(d[3]))
      fail(ctx, "alpha level NA, not in [0,1]");
    if (d.slice(0, 3).some((v) => H.isNA(v) || H.isNaNVal(v)))
      fail(ctx, "color intensity NA, not in [0,1]");
    transform = H.matOf(
      [
        d[0], 0, 0, 0,
        0, d[1], 0, 0,
        0, 0, d[2], 0,
        0, 0, 0, d[3],
      ],
      [4, 4],
      null,
    );
  }
  let offset = [0, 0, 0, 0];
  if (b.has("offset")) {
    const o = numEls(ctx, b.val("offset"));
    // バッチ60（R17-04 横断）：実 R 4.3.3 の adjustcolor は offset の
    // 長さが4の倍数でないと停止し、NA 成分は rgb 経由で検証される
    // （offset = NA／c(0, 0, 0, NA) 等で実測）。
    if (!o.length || o.length % 4 !== 0)
      fail(ctx, "length(offset)%%4L == 0L is not TRUE");
    offset = Array.from({ length: 4 }, (_, i) => o[i % o.length]);
    if (H.isNA(offset[3]) || H.isNaNVal(offset[3]))
      fail(ctx, "alpha level NA, not in [0,1]");
    if (offset.slice(0, 3).some((v) => H.isNA(v) || H.isNaNVal(v)))
      fail(ctx, "color intensity NA, not in [0,1]");
  }
  const tAt = (i, j) => {
    // 4x3 の transform は alpha 行が (0,0,0,1) とみなされる
    if (transform.dim[1] === 3 && j === 3) return i === 3 ? 1 : 0;
    return Number(transform[j * 4 + i]);
  };
  return parsed.map((rgba) => {
    if (rgba.some((v) => H.isNA(v))) return H.NA;
    const v01 = rgba.map((v) => v / 255);
    const out = [0, 1, 2, 3].map((i) => {
      let s = offset[i];
      for (let j = 0; j < 4; j++) s += tAt(i, j) * v01[j];
      return Math.min(1, Math.max(0, s));
    });
    const bytes = out.map(byteOf);
    // 実 R の adjustcolor は常に alpha 付きで返す（col2rgb(alpha=TRUE) 経由）
    return hexColor(bytes[0], bytes[1], bytes[2], bytes[3]);
  });
}

function colorsFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["dist"]);
  const distinct =
    b.has("dist") && asLogicalScalar(ctx, b.val("dist"));
  if (!distinct) return R_COLORS.map(([n]) => n);
  const seen = new Set();
  const out = [];
  for (const [n, r, g, bl] of R_COLORS) {
    const key = `${r},${g},${bl}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(n);
  }
  void H;
  return out;
}

function extendrangeFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "r", "f"]);
  b.req("x");
  let r;
  if (b.has("r")) {
    r = numEls(ctx, b.val("r"));
    // バッチ59（R16-03）：実 R 4.3.3 は r の長さが 2 でなければ停止
    // する。従来は r[1] が undefined になり NaN の組を捏造していた
    // （extendrange(1, 2) 等）。
    if (r.length !== 2)
      fail(ctx, "'r' must be a \"range\", hence of length 2");
  } else {
    const xs = numEls(ctx, b.req("x")).filter(
      (v) => !H.isNA(v) && Number.isFinite(v),
    );
    // バッチ60（UC-R17-02 個別裁定）：実 R 4.3.3 の extendrange は
    // 有限値が無い入力（numeric(0)、NA、NULL）でも range の既定値
    // のまま c(Inf, -Inf) を返す（警告付きで実測）。従来の停止は
    // バッチ59是正の過剰検証だったため、実 R どおり返す。
    if (!xs.length) return [Infinity, -Infinity];
    r = [Math.min(...xs), Math.max(...xs)];
  }
  const f = b.has("f") ? numEls(ctx, b.val("f"))[0] : 0.05;
  const d = r[1] - r[0];
  return [r[0] - f * d, r[1] + f * d];
}

// 量子化（type 7）と IQR／signif（nclass.FD 用）
function quantile7(sorted, p) {
  const n = sorted.length;
  if (!n) return NaN;
  const h = (n - 1) * p;
  const lo = Math.floor(h);
  return sorted[lo] + (h - lo) * (sorted[Math.min(lo + 1, n - 1)] - sorted[lo]);
}
function signifR(x, digits) {
  if (x === 0) return 0;
  const d = Math.ceil(Math.log10(Math.abs(x)));
  const power = digits - d;
  const factor = Math.pow(10, power);
  return Math.round(x * factor) / factor;
}
function nclassCommon(ctx, b) {
  const H = ctx.H;
  const xs = numEls(ctx, b.req("x")).filter((v) => !H.isNA(v));
  return { H, xs };
}
function nclassSturgesFn(ctx) {
  const b = bindArgs(ctx, ["x"]);
  const { xs } = nclassCommon(ctx, b);
  return Math.ceil(Math.log2(xs.length)) + 1;
}
function nclassScottFn(ctx) {
  const b = bindArgs(ctx, ["x"]);
  // FIX53-R（D-R10-7c）：NULL は "'x' is NULL"、長さ1以下は sd が
  // NA になり実 R 4.3.3 どおり "missing value where TRUE/FALSE
  // needed"（従来は 1 を捏造していた）。
  if (b.req("x") === null) fail(ctx, "'x' is NULL");
  const { xs } = nclassCommon(ctx, b);
  const n = xs.length;
  if (n <= 1) fail(ctx, "missing value where TRUE/FALSE needed");
  const mean = xs.reduce((a, c) => a + c, 0) / n;
  const variance = xs.reduce((a, c) => a + (c - mean) ** 2, 0) / (n - 1 || 1);
  const h = 3.5 * Math.sqrt(variance) * Math.pow(n, -1 / 3);
  if (!(h > 0)) return 1;
  const range = Math.max(...xs) - Math.min(...xs);
  return Math.max(1, Math.ceil(range / h));
}
function nclassFDFn(ctx) {
  const H = ctx.H;
  // バッチ61（R18-01）：バッチ60の是正は機構の誤認だった。実 R 4.3.3
  // の formals(nclass.FD) は (x, digits = 5) で ... は存在しない
  // （実測で再裁定）。nclass.FD(c(1, 2, 3), 2) が 2 を返すのは
  // digits=2 の計算結果が偶然 2 になるためであり、第3引数は
  // unused argument、digits の NA は na.rm エラー、文字列は数学
  // 関数の型エラーで停止する（全て実 R 4.3.3 実測）。
  const b = bindArgs(ctx, ["x", "digits"]);
  // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり数学関数の型エラー、
  // 長さ1以下は "missing value where TRUE/FALSE needed"。
  if (b.req("x") === null)
    fail(ctx, "non-numeric argument to mathematical function");
  // digits の検証（実 R の signif(x, digits) の意味論。実測：
  // NULL／長さ0 は "invalid second argument of length 0"、NA／NaN
  // は "missing values and NaN's not allowed if 'na.rm' is FALSE"、
  // 文字列は数学関数の型エラー。数値は整数化され 1 未満は 1 と
  // 同じ扱い、ベクトルは先頭要素のみ、論理値は 1／0）。
  let digits = 5;
  if (b.has("digits")) {
    const dv = b.val("digits");
    const els = dv === null || dv === undefined ? [] : H.vec(dv);
    if (!els.length) fail(ctx, "invalid second argument of length 0");
    const el = els[0];
    if (H.isNA(el) || (typeof el === "number" && Number.isNaN(el)))
      fail(ctx, "missing values and NaN's not allowed if 'na.rm' is FALSE");
    if (typeof el === "string")
      fail(ctx, "non-numeric argument to mathematical function");
    if (typeof el === "boolean") digits = el ? 1 : 0;
    else if (typeof el === "number") digits = el;
    else fail(ctx, "non-numeric argument to mathematical function");
    if (Number.isFinite(digits)) digits = Math.max(1, Math.trunc(digits));
  }
  const { xs } = nclassCommon(ctx, b);
  const n = xs.length;
  if (n <= 1) fail(ctx, "missing value where TRUE/FALSE needed");
  const sig = xs
    .map((v) => (Number.isFinite(digits) ? signifR(v, digits) : v))
    .sort((p, q) => p - q);
  const iqr = quantile7(sig, 0.75) - quantile7(sig, 0.25);
  let h = 2 * iqr;
  if (h === 0) {
    let al = 1 / 4;
    const alMin = 1 / 512;
    while (h === 0 && (al = al / 2) >= alMin)
      h =
        (quantile7(sig, 1 - al) - quantile7(sig, al)) / (1 - 2 * al);
  }
  if (h === 0) {
    const mean = sig.reduce((a, c) => a + c, 0) / n;
    const variance = sig.reduce((a, c) => a + (c - mean) ** 2, 0) / (n - 1 || 1);
    h = 3.5 * Math.sqrt(variance);
  }
  if (!(h > 0)) return 1;
  const range = Math.max(...xs) - Math.min(...xs);
  return Math.ceil((range / h) * Math.pow(n, 1 / 3));
}

function paletteColorsFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["n", "palette", "alpha", "recycle"]);
  const palName = b.has("palette")
    ? String(H.vec(b.val("palette"))[0])
    : "Okabe-Ito";
  const fx = (s) => s.toLowerCase().replace(/[-,_() .]/g, "");
  const key = Object.keys(R_PALETTE_SETS).find((k) => fx(k) === fx(palName));
  if (!key) fail(ctx, "'palette' does not match any given palette");
  const full = R_PALETTE_SETS[key];
  const nc = full.length;
  // FIX53-R（D-R10-5）：n = NULL は公式の既定値そのもので、全色を
  // 返す（従来は長さ 0 を返していた）。
  const nGiven = b.has("n") && b.val("n") !== null;
  let n = nGiven ? countN(ctx, b) : nc;
  if (nGiven && n < 1) return [];
  let picked;
  if (n > nc) {
    const recycle = b.has("recycle") && asLogicalScalar(ctx, b.val("recycle"));
    if (recycle) {
      picked = Array.from({ length: n }, (_, i) => full[i % nc]);
    } else {
      ctx.warn(
        `'n' set to ${nc}, the maximum available for ${palName} palette`,
      );
      n = nc;
      picked = full.slice();
    }
  } else {
    picked = full.slice(0, n);
  }
  const alphaV = optNumVec(ctx, b, "alpha");
  const out = picked.map(([, hex], i) => {
    if (!alphaV) return hex.toUpperCase();
    const av = alphaV[i % alphaV.length];
    if (H.isNA(av)) return H.NA;
    // 実 R は format(as.hexmode(round(alpha * 255 + 1e-04)), width = 2)
    const ab = Math.min(255, Math.max(0, Math.round(av * 255 + 1e-4)));
    return hex.toUpperCase() + hex2(ab);
  });
  const names = picked.map(([nm]) => (nm === "" ? H.NA : nm));
  return names.some((nm) => !H.isNA(nm)) ? H.withNames(out, names) : out;
}

// バッチ69（R-R26-02／05）：match.arg の canonical 規律（バッチ65〜68で
// 他系統へ適用された是正規律と同一。実 R 4.3.3 の match.arg 本体で裁定）。
// NULL は第1候補、型検査先行、長さ>1 は全集合完全一致のみ第1候補、
// それ以外は長さ文言、長さ0・文字型 NA・空文字列・無一致・曖昧な
// 前方一致は should be one of 文言で停止する。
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
function hclColorsFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["n", "palette", "alpha", "rev", "fixup"]);
  const n = countN(ctx, b);
  if (n < 1) return [];
  const fx = (s) => s.toLowerCase().replace(/[-,_() .]/g, "");
  // バッチ69（R-R26-02）：実 R の hcl.colors 本体は palette を
  // charmatch(fx(palette), fx(パレット名)) で照合する（実 R 4.3.3
  // 実走で全形確定）。従来は完全一致のみで、一意前方一致 'Vir' を
  // 過剰拒否し、長さ>1 を先頭要素で黙認していた。charmatch 規律：
  // NULL／長さ0 は "argument is of length zero"、長さ>1 は
  // "the condition has length > 1"、完全一致が優先し、一意の前方一致は
  // 受理、曖昧は "'palette' is ambiguous"、無一致・NA は
  // "'palette' does not match any given palette"。数値・論理は
  // charmatch の強制どおり文字列化してから照合する。list／
  // data.frame は要素を平坦化して長さを数える（pmatchUse と同型）。
  const resolvePaletteRow = () => {
    if (!b.has("palette")) return R_HCL_PARAMS.find((r) => fx(r[0]) === "viridis");
    const raw = b.val("palette");
    if (raw === null || raw === undefined)
      fail(ctx, "argument is of length zero");
    const flatten = (v) => {
      if (isDf(v)) return Object.values(v.columns).flatMap((c) => [...c]);
      if (v?.kind === "r-list") return v.items.flatMap(flatten);
      if (v === null || v === undefined) return [v];
      return [...H.vec(v)];
    };
    const els = flatten(raw);
    if (!els.length) fail(ctx, "argument is of length zero");
    if (els.length > 1) fail(ctx, "the condition has length > 1");
    const el = els[0];
    if (el === null || el === undefined || H.isNA(el))
      fail(ctx, "'palette' does not match any given palette");
    const palName =
      typeof el === "string"
        ? el
        : typeof el === "boolean"
          ? el
            ? "TRUE"
            : "FALSE"
          : typeof el === "number"
            ? H.formatRNum(el)
            : String(el);
    const target = fx(palName);
    const exact = R_HCL_PARAMS.find((r) => fx(r[0]) === target);
    if (exact) return exact;
    const cand = R_HCL_PARAMS.filter((r) => fx(r[0]).startsWith(target));
    if (cand.length === 1) return cand[0];
    if (cand.length > 1) fail(ctx, "'palette' is ambiguous");
    fail(ctx, "'palette' does not match any given palette");
  };
  const row = resolvePaletteRow();
  const [, type, h1, h2, h3, c1, c2, c3, l1, l2, l3, p1, p2, p3, p4, cmax1, cmax2] =
    row.map((v) => (v === null ? NaN : v));
  void [h3, c3, l3, p3, p4, cmax2];
  const alphaV = optNumVec(ctx, b, "alpha");
  const rev = b.has("rev") ? asLogicalScalar(ctx, b.val("rev")) : false;
  const fixup = b.has("fixup") ? asLogicalScalar(ctx, b.val("fixup")) : true;
  const lintrj = (i, a, bb) => bb - (bb - a) * i;
  const tritrj = (i, j, a, bb, pm) =>
    i <= j ? bb - ((bb - pm) * i) / j : pm - (pm - a) * Math.abs((i - j) / (1 - j));
  const seqhcl = (i, hh1, hh2, cc1, cc2, ll1, ll2, pp1, pp2, cmax) => {
    let j = 1 / (1 + Math.abs(cmax - cc1) / Math.abs(cmax - cc2));
    if (!Number.isNaN(j) && (j <= 0 || 1 <= j)) j = NaN;
    const c = Number.isNaN(j)
      ? lintrj(Math.pow(i, pp1), cc1, cc2)
      : tritrj(Math.pow(i, pp1), j, cc1, cc2, cmax);
    return [lintrj(i, hh1, hh2), c, lintrj(Math.pow(i, pp2), ll1, ll2)];
  };
  let triples = [];
  if (type === "qualitative") {
    const hh2 = Number.isNaN(h2) ? h1 + (360 * (n - 1)) / n : h2;
    for (let t = 0; t < n; t++) {
      const i = n === 1 ? 1 : 1 - t / (n - 1);
      triples.push([lintrj(i, h1, hh2), c1, l1]);
    }
  } else if (type === "sequential") {
    const hh2 = Number.isNaN(h2) ? h1 : h2;
    const cc2 = Number.isNaN(c2) ? 0 : c2;
    const pp2 = Number.isNaN(p2) ? p1 : p2;
    for (let t = 0; t < n; t++) {
      const i = n === 1 ? 1 : 1 - t / (n - 1);
      triples.push(seqhcl(i, h1, hh2, c1, cc2, l1, l2, p1, pp2, cmax1));
    }
  } else if (type === "diverging" || type === "divergingx") {
    const pp2 = Number.isNaN(p2) ? p1 : p2;
    const n2 = Math.ceil(n / 2);
    const iseq =
      n === 1 ? [0] : Array.from({ length: n2 }, (_, t) => 1 - (2 * t) / (n - 1));
    const left = iseq.map((i) =>
      type === "diverging"
        ? seqhcl(i, h1, h1, c1, 0, l1, l2, p1, pp2, cmax1)
        : seqhcl(i, h1, Number.isNaN(h2) ? h1 : h2, c1, c2, l1, l2, p1, pp2, cmax1),
    );
    const right = iseq.map((i) =>
      type === "diverging"
        ? seqhcl(i, h2, h2, c1, 0, l1, l2, p1, pp2, cmax1)
        : seqhcl(
            i,
            h3,
            Number.isNaN(h2) ? h3 : h2,
            c3,
            c2,
            l3,
            l2,
            p3,
            Number.isNaN(p4) ? pp2 : p4,
            cmax2,
          ),
    );
    triples = [...left, ...right.reverse()];
    // 実 R の col[-n2]（1 始まりで n2 番目＝左半の最後）を落とす
    if (Math.floor(n / 2) < n2) triples.splice(n2 - 1, 1);
  } else {
    fail(ctx, `hcl.colors: palette type "${type}" は未対応です`);
  }
  const out = triples.map(([h, c, l], idx) => {
    const bytes = hclBytes(h, c, l, fixup);
    if (bytes === null) return H.NA;
    const [r, g, bl] = bytes;
    let a = null;
    if (alphaV) {
      const av = alphaV[idx % alphaV.length];
      if (H.isNA(av)) return H.NA;
      a = byteOf(av);
    }
    return hexColor(r, g, bl, a);
  });
  return rev ? out.reverse() : out;
}

// ================= 拡張フリップ（行列モデルで開く純粋関数） =================
function maxColFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["m", "ties.method"]);
  let M = b.req("m");
  if (isDf(M)) M = asMatrixValue(ctx, M);
  if (!H.isMat(M)) fail(ctx, "'m' must be numeric");
  // バッチ69（R-R26-05）：実 R の max.col 本体は ties.method を
  // match.arg で照合する（canonical 化）。従来は完全一致のみで、
  // 実 R に無い日本語文言で停止していた。
  const ties = b.has("ties.method")
    ? matchArgCanonical(ctx, b.val("ties.method"), ["random", "first", "last"])
    : "random";
  const [nr, nc] = M.dim;
  const out = [];
  for (let i = 0; i < nr; i++) {
    const row = Array.from({ length: nc }, (_, j) => M[j * nr + i]);
    if (row.some((e) => typeof e === "string")) fail(ctx, "'m' must be numeric");
    if (row.some((e) => H.isNA(e))) {
      out.push(H.NA);
      continue;
    }
    const nums = row.map((e) => (typeof e === "boolean" ? (e ? 1 : 0) : e));
    const mx = Math.max(...nums);
    const cand = nums.flatMap((v, j) => (v === mx ? [j + 1] : []));
    out.push(
      ties === "first"
        ? cand[0]
        : ties === "last"
          ? cand[cand.length - 1]
          : cand[Math.floor(Math.random() * cand.length)],
    );
  }
  const rn = H.matDimnames(M)[0];
  void rn;
  // 実 R の max.col は行名を引き継がない（無名の整数ベクトルを返す）
  return out;
}

function isSymmetricFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["object", "tol", "check.attributes"], { dots: true });
  const x = b.req("object");
  if (!H.isMat(x))
    fail(ctx, "isSymmetric: 'object' は行列で指定してください（実 R でも行列以外はメソッドがなくエラーになります）");
  const [nr, nc] = x.dim;
  if (nr !== nc) return false;
  const checkAttr = b.has("check.attributes")
    ? asLogicalScalar(ctx, b.val("check.attributes"))
    : true;
  if (checkAttr) {
    const [rn, cn] = H.matDimnames(x);
    if (rn || cn) {
      if (!rn || !cn || rn.length !== cn.length) return false;
      for (let i = 0; i < rn.length; i++) {
        const u = rn[i], v = cn[i];
        if (H.isNA(u) || H.isNA(v)) {
          if (!(H.isNA(u) && H.isNA(v))) return false;
        } else if (u !== v) return false;
      }
    }
  }
  const tol = b.has("tol")
    ? numEls(ctx, b.val("tol"))[0]
    : 2.220446049250313e-14; // 100 * .Machine$double.eps（実 R 4.3.3 実測）
  const els = [...x];
  if (els.some((e) => typeof e === "string")) {
    for (let i = 0; i < nr; i++)
      for (let j = 0; j < nc; j++) {
        const u = x[j * nr + i], v = x[i * nr + j];
        if (H.isNA(u) || H.isNA(v)) {
          if (!(H.isNA(u) && H.isNA(v))) return false;
        } else if (u !== v) return false;
      }
    return true;
  }
  const nums = els.map((e) =>
    H.isNA(e) ? H.NA : typeof e === "boolean" ? (e ? 1 : 0) : e,
  );
  const meanAbs =
    nums.reduce((s, e) => s + (H.isNA(e) ? 0 : Math.abs(e)), 0) /
    Math.max(1, nums.filter((e) => !H.isNA(e)).length);
  for (let i = 0; i < nr; i++)
    for (let j = 0; j < nc; j++) {
      const u = nums[j * nr + i], v = nums[i * nr + j];
      if (H.isNA(u) || H.isNA(v)) {
        if (!(H.isNA(u) && H.isNA(v))) return false;
        continue;
      }
      if (Math.abs(u - v) > tol * meanAbs) return false;
    }
  return true;
}

// data.matrix 用：列を数値コード化（文字は水準コード、実 R 実測）
function dataMatrixColumns(ctx, cols) {
  const H = ctx.H;
  return cols.map((col) => {
    if (col.some((e) => typeof e === "string")) {
      const levels = [...new Set(col.filter((e) => typeof e === "string"))].sort();
      return col.map((e) => {
        if (H.isNA(e)) return H.NA;
        if (typeof e === "string") return levels.indexOf(e) + 1;
        return typeof e === "boolean" ? (e ? 1 : 0) : e;
      });
    }
    return col.map((e) =>
      H.isNA(e) ? H.NA : typeof e === "boolean" ? (e ? 1 : 0) : e,
    );
  });
}
function dataMatrixFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["frame"]);
  const x = b.req("frame");
  if (isDf(x)) {
    const keys = Object.keys(x.columns);
    if (!keys.length) return H.matOf([], [0, 0], null);
    const coded = dataMatrixColumns(ctx, keys.map((k) => [...x.columns[k]]));
    const flat = [];
    for (const col of coded) for (const v of col) flat.push(v);
    const rn = Array.isArray(x.rowNames) ? [...x.rowNames] : null;
    return H.matOf(flat, [coded[0].length, keys.length], [rn, keys]);
  }
  // 実 R 実測：data.matrix が数値化するのはデータフレームだけ。
  // 行列・ベクトルは型を保ったまま（論理は論理、文字は文字）列行列化する。
  if (H.isMat(x)) return x;
  if (x === null) fail(ctx, "data.matrix: NULL は未対応です");
  const els = [...H.vec(x)];
  const nm = H.namesOf(x);
  return H.matOf(els, [els.length, 1], [nm ? [...nm] : null, null]);
}

function matOrVecFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["nr", "nc"]);
  // FIX58-R（R15-06）：実 R 4.3.3 の mat.or.vec 本体は nc を
  // nr より先に強制する（mat.or.vec()／mat.or.vec(1) とも
  // "nc" の missing。nc 指定時は nr が名指される）。
  const nc = countArg(ctx, b.req("nc"), "nc");
  const nr = countArg(ctx, b.req("nr"), "nr");
  // 実 R の規則：nc == 1 なら数値ベクトル、それ以外は行列
  if (nc === 1) return new Array(nr).fill(0);
  return H.matOf(new Array(nr * nc).fill(0), [nr, nc], null);
}

function toeplitzFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  if (H.isMat(x) || isDf(x)) fail(ctx, "toeplitz: 'x' はベクトルで指定してください");
  const els = H.vec(x);
  const n = els.length;
  if (!n) fail(ctx, "toeplitz: 'x' の長さが0です");
  const out = new Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) out[j * n + i] = els[Math.abs(i - j)];
  return H.matOf(out, [n, n], null);
}

function cov2corFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["V"]);
  // FIX53-R（D-R10-7c）：行列でない NA／NULL は実 R 4.3.3 どおり
  // "'V' is not a square numeric matrix"。
  const rawV = b.req("V");
  if (
    rawV === null ||
    (!Array.isArray(rawV) && H.isNA(rawV)) ||
    (!H.isMat(rawV) && !isDf(rawV) && Array.isArray(rawV) &&
      rawV.length === 1 && H.isNA(rawV[0]) && typeof rawV[0] !== "number")
  )
    fail(ctx, "'V' is not a square numeric matrix");
  const V = asMatrixValue(ctx, rawV);
  const [nr, nc] = V.dim;
  if (nr !== nc) fail(ctx, "'V' must be a square matrix");
  const flat = numericFlat(ctx, V, "non-numeric argument to mathematical function");
  const d = Array.from({ length: nr }, (_, i) => flat[i * nr + i]);
  const out = flat.map((v, idx) => {
    const i = idx % nr, j = Math.floor(idx / nr);
    if (H.isNA(v) || H.isNA(d[i]) || H.isNA(d[j])) return H.NA;
    return v / Math.sqrt(d[i] * d[j]);
  });
  const [rn, cn] = H.matDimnames(V);
  return H.matOf(out, [nr, nc], [rn, cn]);
}

function embedFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "dimension"]);
  const x = b.req("x");
  if (H.isMat(x) || isDf(x)) fail(ctx, "embed: ベクトルの埋め込みのみ対応しています");
  const els = H.vec(x);
  // FIX53-R（D-R10-5）：dimension の既定値は 1（stats::embed の
  // formals、実 R 4.3.3 実測）。
  const d = b.has("dimension")
    ? countArg(ctx, b.val("dimension"), "dimension")
    : 1;
  const n = els.length;
  if (d < 1 || d > n) fail(ctx, "wrong embedding dimension");
  const rows = n - d + 1;
  const out = new Array(rows * d);
  for (let j = 0; j < d; j++)
    for (let i = 0; i < rows; i++) out[j * rows + i] = els[i + (d - 1 - j)];
  return H.matOf(out, [rows, d], null);
}

function contrLevels(ctx, nVal) {
  const H = ctx.H;
  if (typeof nVal === "number") {
    const n = Math.trunc(nVal);
    return Array.from({ length: n }, (_, i) => String(i + 1));
  }
  const els = H.vec(nVal);
  if (els.length === 1 && typeof els[0] === "number") {
    const n = Math.trunc(els[0]);
    return Array.from({ length: n }, (_, i) => String(i + 1));
  }
  return els.map((e) => String(e));
}
function contrTreatmentFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["n", "base", "contrasts"]);
  const levels = contrLevels(ctx, b.req("n"));
  const n = levels.length;
  // FIX53-R（D-R10-1）：水準 0 は "invalid 'times' value"、水準 1 は
  // 自由度不足エラー（実 R 4.3.3 実測）。従来は不可能次元行列を捏造。
  if (n === 0) fail(ctx, "invalid 'times' value");
  if (n === 1) fail(ctx, "not enough degrees of freedom to define contrasts");
  const base = b.has("base") ? countArg(ctx, b.val("base"), "base") : 1;
  const contrasts = b.has("contrasts")
    ? asLogicalScalar(ctx, b.val("contrasts"))
    : true;
  if (!contrasts) {
    const out = new Array(n * n).fill(0);
    for (let i = 0; i < n; i++) out[i * n + i] = 1;
    return H.matOf(out, [n, n], [[...levels], [...levels]]);
  }
  const colsIdx = levels.map((_, i) => i + 1).filter((i) => i !== base);
  const nc = colsIdx.length;
  const out = new Array(n * nc).fill(0);
  colsIdx.forEach((lvl, j) => {
    out[j * n + (lvl - 1)] = 1;
  });
  return H.matOf(out, [n, nc], [[...levels], colsIdx.map((i) => levels[i - 1])]);
}
function contrSumFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["n", "contrasts"]);
  const levels = contrLevels(ctx, b.req("n"));
  const n = levels.length;
  // FIX53-R（D-R10-1）：水準 2 未満は自由度不足エラー（実 R 実測）。
  if (n < 2) fail(ctx, "not enough degrees of freedom to define contrasts");
  const contrasts = b.has("contrasts")
    ? asLogicalScalar(ctx, b.val("contrasts"))
    : true;
  if (!contrasts)
    fail(ctx, "contr.sum: contrasts = FALSE の形は未対応です");
  const nc = n - 1;
  const out = new Array(n * nc).fill(0);
  for (let j = 0; j < nc; j++) {
    out[j * n + j] = 1;
    out[j * n + (n - 1)] = -1;
  }
  return H.matOf(out, [n, nc], [[...levels], null]);
}
function contrHelmertFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["n", "contrasts"]);
  const levels = contrLevels(ctx, b.req("n"));
  const n = levels.length;
  // FIX53-R（D-R10-1）：水準 2 未満は自由度不足エラー（実 R 実測）。
  if (n < 2) fail(ctx, "not enough degrees of freedom to define contrasts");
  const contrasts = b.has("contrasts")
    ? asLogicalScalar(ctx, b.val("contrasts"))
    : true;
  if (!contrasts)
    fail(ctx, "contr.helmert: contrasts = FALSE の形は未対応です");
  const nc = n - 1;
  const out = new Array(n * nc).fill(0);
  for (let j = 0; j < nc; j++)
    for (let i = 0; i < n; i++)
      out[j * n + i] = i < j + 1 ? -1 : i === j + 1 ? j + 1 : 0;
  return H.matOf(out, [n, nc], [[...levels], null]);
}

function marginSumsImpl(ctx, x, margin) {
  const H = ctx.H;
  const sumEls = (els) =>
    els.some((e) => H.isNA(e))
      ? H.NA
      : els.reduce((s, e) => s + (typeof e === "boolean" ? (e ? 1 : 0) : e), 0);
  if (H.isMat(x)) {
    const [nr, nc] = x.dim;
    const [rn, cn] = H.matDimnames(x);
    if (margin === null || margin === undefined) return sumEls([...x]);
    if (margin === 1) {
      const out = Array.from({ length: nr }, (_, i) =>
        sumEls(Array.from({ length: nc }, (_, j) => x[j * nr + i])),
      );
      return rn ? H.withNames(out, [...rn]) : out;
    }
    if (margin === 2) {
      const out = Array.from({ length: nc }, (_, j) =>
        sumEls(Array.from({ length: nr }, (_, i) => x[j * nr + i])),
      );
      return cn ? H.withNames(out, [...cn]) : out;
    }
    fail(ctx, "margin: 1 または 2 で指定してください");
  }
  const els = H.vec(x);
  if (margin !== null && margin !== undefined && margin !== 1)
    fail(ctx, "margin: ベクトルでは 1 のみ指定できます");
  return sumEls(els);
}
function marginTableFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "margin"]);
  const x = b.req("x");
  // FIX53-R（D-R10-7c）：NA／NULL は配列ではない（実 R 実測）。
  if (x === null || (!Array.isArray(x) && H.isNA(x)) || (Array.isArray(x) && !H.isMat(x) && x.length === 1 && H.isNA(x[0]) && typeof x[0] !== "number"))
    fail(ctx, "'x' is not an array");
  if (isDf(x)) fail(ctx, "margin.table: データフレームは未対応です");
  if ([...H.vec(x)].some((e) => typeof e === "string"))
    fail(ctx, "margin.table: 数値行列のみ対応しています");
  const margin = b.has("margin") ? numEls(ctx, b.val("margin"))[0] : null;
  return marginSumsImpl(ctx, x, margin);
}
function marginSumsFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "margin"]);
  const x = b.req("x");
  if (x === null || (!Array.isArray(x) && H.isNA(x)) || (Array.isArray(x) && !H.isMat(x) && x.length === 1 && H.isNA(x[0]) && typeof x[0] !== "number"))
    fail(ctx, "'x' is not an array");
  if (isDf(x)) fail(ctx, "marginSums: データフレームは未対応です");
  if ([...H.vec(x)].some((e) => typeof e === "string"))
    fail(ctx, "marginSums: 数値行列のみ対応しています");
  const margin = b.has("margin") ? numEls(ctx, b.val("margin"))[0] : null;
  return marginSumsImpl(ctx, x, margin);
}

function sliceIndexFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "MARGIN"]);
  const x = b.req("x");
  const margin = countArg(ctx, b.req("MARGIN"), "MARGIN");
  if (H.isMat(x)) {
    const [nr, nc] = x.dim;
    const out = new Array(nr * nc);
    for (let j = 0; j < nc; j++)
      for (let i = 0; i < nr; i++)
        out[j * nr + i] = margin === 1 ? i + 1 : j + 1;
    const [rn, cn] = H.matDimnames(x);
    return H.matOf(out, [nr, nc], [rn, cn]);
  }
  if (margin !== 1) fail(ctx, "slice.index: ベクトルでは MARGIN = 1 のみ対応しています");
  return H.vec(x).map((_, i) => i + 1);
}

function addmarginsFn(ctx) {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い（dots を付けると
  // 未知引数が呑み込まれ missing が先に出て文言がずれる）。
  const b = bindArgs(ctx, ["A", "margin", "FUN", "quiet"]);
  let A = b.req("A");
  if (isDf(A)) A = asMatrixValue(ctx, A);
  if (!H.isMat(A)) fail(ctx, "addmargins: 行列のみ対応しています");
  if (b.has("FUN")) {
    const f = H.vec(b.val("FUN"))[0];
    if (f !== "sum") fail(ctx, "addmargins: FUN は \"sum\" のみ対応しています");
  }
  const margins = b.has("margin")
    ? numEls(ctx, b.val("margin")).map((v) => Math.trunc(v))
    : [1, 2];
  const sumEls = (els) =>
    els.some((e) => H.isNA(e))
      ? H.NA
      : els.reduce((s, e) => s + (typeof e === "boolean" ? (e ? 1 : 0) : Number(e)), 0);
  let cur = A;
  for (const mg of margins) {
    const [nr, nc] = cur.dim;
    const [rn, cn] = H.matDimnames(cur);
    if (mg === 1) {
      const sums = Array.from({ length: nc }, (_, j) =>
        sumEls(Array.from({ length: nr }, (_, i) => cur[j * nr + i])),
      );
      const out = new Array((nr + 1) * nc);
      for (let j = 0; j < nc; j++) {
        for (let i = 0; i < nr; i++) out[j * (nr + 1) + i] = cur[j * nr + i];
        out[j * (nr + 1) + nr] = sums[j];
      }
      const newRn = [...(rn ?? Array.from({ length: nr }, () => "")), "Sum"];
      cur = H.matOf(out, [nr + 1, nc], [newRn, cn]);
    } else if (mg === 2) {
      const sums = Array.from({ length: nr }, (_, i) =>
        sumEls(Array.from({ length: nc }, (_, j) => cur[j * nr + i])),
      );
      const out = new Array(nr * (nc + 1));
      for (let j = 0; j < nc; j++)
        for (let i = 0; i < nr; i++) out[j * nr + i] = cur[j * nr + i];
      for (let i = 0; i < nr; i++) out[nc * nr + i] = sums[i];
      const newCn = [...(cn ?? Array.from({ length: nc }, () => "")), "Sum"];
      cur = H.matOf(out, [nr, nc + 1], [rn, newCn]);
    } else {
      fail(ctx, "addmargins: margin は 1／2 のみ対応しています");
    }
  }
  return cur;
}

function array2DFFn(ctx) {
  const H = ctx.H;
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い。
  const b = bindArgs(ctx, ["x", "responseName", "sep", "base", "stringsAsFactors"]);
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "array2DF: データフレームは未対応です");
  const responseName = b.has("responseName")
    ? String(H.vec(b.val("responseName"))[0])
    : "Value";
  const LETTERS26 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  if (H.isMat(x)) {
    const [nr, nc] = x.dim;
    const [rn, cn] = H.matDimnames(x);
    const rLab = rn ?? Array.from({ length: nr }, (_, i) => LETTERS26[i % 26]);
    const cLab = cn ?? Array.from({ length: nc }, (_, j) => LETTERS26[j % 26]);
    const Var1 = [], Var2 = [], Value = [];
    for (let j = 0; j < nc; j++)
      for (let i = 0; i < nr; i++) {
        Var1.push(rLab[i]);
        Var2.push(cLab[j]);
        Value.push(x[j * nr + i]);
      }
    return { kind: "data.frame", columns: { Var1, Var2, [responseName]: Value } };
  }
  const els = H.vec(x);
  void els;
  // 実 R では素のベクトルは配列ではないためこのエラーになる（1次元配列は値モデル外）
  fail(ctx, "'dimnames' applied to non-array");
}

function adistFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "y", "costs", "counts", "fixed", "partial", "ignore.case", "useBytes"]);
  const xs = H.vec(b.req("x")).map((e) => (H.isNA(e) ? H.NA : String(e)));
  const ys = b.has("y")
    ? H.vec(b.val("y")).map((e) => (H.isNA(e) ? H.NA : String(e)))
    : xs;
  if (b.has("counts") && asLogicalScalar(ctx, b.val("counts")))
    fail(ctx, "adist: counts = TRUE は変換回数の配列属性を伴うため未対応です");
  if (b.has("fixed") && !asLogicalScalar(ctx, b.val("fixed")))
    fail(ctx, "adist: fixed = FALSE（パターン解釈）は未対応です");
  if (b.has("useBytes") && asLogicalScalar(ctx, b.val("useBytes")))
    fail(ctx, "adist: useBytes = TRUE は未対応です");
  const partial = b.has("partial") && asLogicalScalar(ctx, b.val("partial"));
  const icase = b.has("ignore.case") && asLogicalScalar(ctx, b.val("ignore.case"));
  let cost = { ins: 1, del: 1, sub: 1 };
  if (b.has("costs")) {
    const cv = b.val("costs");
    const cEls = numEls(ctx, cv);
    const cNames = H.namesOf(cv);
    if (cNames) {
      const pick = (full) => {
        const at = cNames.findIndex(
          (n) => n === full || (n && full.startsWith(n)),
        );
        return at >= 0 ? cEls[at] : 1;
      };
      cost = { ins: pick("insertions"), del: pick("deletions"), sub: pick("substitutions") };
    } else if (cEls.length === 1) {
      cost = { ins: cEls[0], del: cEls[0], sub: cEls[0] };
    } else if (cEls.length >= 3) {
      cost = { ins: cEls[0], del: cEls[1], sub: cEls[2] };
    }
  }
  const dist = (a0, b0) => {
    const a = icase ? a0.toLowerCase() : a0;
    const bb = icase ? b0.toLowerCase() : b0;
    const A = [...a], B = [...bb];
    const m = A.length, n = B.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => (partial ? 0 : j * cost.ins));
    for (let i = 1; i <= m; i++) {
      const cur = new Array(n + 1);
      cur[0] = i * cost.del;
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(
          prev[j] + cost.del,
          cur[j - 1] + cost.ins,
          prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : cost.sub),
        );
      }
      prev = cur;
    }
    return partial ? Math.min(...prev) : prev[n];
  };
  const out = new Array(xs.length * ys.length);
  for (let j = 0; j < ys.length; j++)
    for (let i = 0; i < xs.length; i++)
      out[j * xs.length + i] =
        H.isNA(xs[i]) || H.isNA(ys[j]) ? H.NA : dist(xs[i], ys[j]);
  return H.matOf(out, [xs.length, ys.length], null);
}

function acf2ARFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["acf"]);
  const a = numEls(ctx, b.req("acf"));
  const p = a.length - 1;
  if (p < 1) fail(ctx, "acf2AR: 'acf' は長さ2以上で指定してください");
  const out = new Array(p * p).fill(0);
  for (let k = 1; k <= p; k++) {
    const T = new Array(k * k);
    for (let j = 0; j < k; j++)
      for (let i = 0; i < k; i++) T[j * k + i] = a[Math.abs(i - j)];
    const rhs = a.slice(1, k + 1);
    const { lu, piv, singularAt } = luDecomp(T, k);
    if (singularAt >= 0)
      fail(ctx, `Lapack routine dgesv: system is exactly singular: U[${singularAt + 1},${singularAt + 1}] = 0`);
    const phi = luSolve(lu, piv, k, rhs, 1);
    for (let j = 0; j < k; j++) out[j * p + (k - 1)] = phi[j];
  }
  const rn = Array.from({ length: p }, (_, i) => `ar(${i + 1})`);
  const cn = Array.from({ length: p }, (_, i) => String(i + 1));
  return H.matOf(out, [p, p], [rn, cn]);
}

function makeUniqueNames(names, sep) {
  const used = new Set();
  const counts = new Map();
  return names.map((nm) => {
    if (!used.has(nm)) {
      used.add(nm);
      counts.set(nm, 1);
      return nm;
    }
    let k = (counts.get(nm) ?? 1) + 1;
    let cand = `${nm}${sep}${k - 1}`;
    while (used.has(cand)) {
      k++;
      cand = `${nm}${sep}${k - 1}`;
    }
    counts.set(nm, k);
    used.add(cand);
    return cand;
  });
}
// ---- arrayInd（線形添字→次元添字。実 R 4.3.3 実測） ----
function arrayIndFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["ind", ".dim", ".dimnames", "useNames"]);
  const ind = numEls(ctx, b.req("ind"));
  const dims = numEls(ctx, b.req(".dim"));
  if (dims.length !== 2)
    fail(ctx, "arrayInd: 3次元以上の配列は未対応です（2次元のみ）");
  const rows = dims[0];
  const useNames = b.has("useNames") ? asLogicalScalar(ctx, b.val("useNames")) : false;
  const pairs = ind.map((i) => {
    if (H.isMissing(i)) return [H.NA, H.NA];
    const z = i - 1;
    return [(z % rows) + 1, Math.floor(z / rows) + 1];
  });
  let dimnames = null;
  if (useNames) {
    // 実 R 4.3.3 実測：useNames=TRUE では結果の行名に .dimnames の
    // 該当ラベルが入り、列名は .dimnames リストの名前（無ければ
    // "row"/"col"）。リスト要素の名前は内部表現に保持しないため、
    // 列名は "row"/"col" 固定（項目の caution に明記）。
    const dn = b.has(".dimnames") ? b.val(".dimnames") : null;
    let rownames = null;
    if (dn?.kind === "r-list" && dn.items[0] !== null && dn.items[0] !== undefined) {
      const labels = H.vec(dn.items[0]);
      rownames = pairs.map((p) =>
        H.isMissing(p[0]) ? H.NA : (labels[p[0] - 1] ?? H.NA),
      );
    }
    dimnames = [rownames, ["row", "col"]];
  }
  const flat = [];
  for (let c = 0; c < 2; c++) for (const p of pairs) flat.push(p[c]);
  return H.matOf(flat, [ind.length, 2], dimnames);
}
// ---- toeplitz2（非対称 Toeplitz。T[i,j] = x[i-j+ncol]。実 R 実測） ----
function toeplitz2Fn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "nrow", "ncol"]);
  const xv = b.req("x");
  if (H.isMat(xv) || isDf(xv)) fail(ctx, "toeplitz2: 'x' must be a vector");
  const els = [...H.vec(xv)];
  const hasR = b.has("nrow"), hasC = b.has("ncol");
  if (!hasR && !hasC)
    fail(ctx, "toeplitz2: 'nrow' か 'ncol' のどちらかが必要です（実 R では既定値同士の再帰参照でエラーになります）");
  let nr = hasR ? countArg(ctx, b.val("nrow"), "nrow") : null;
  let nc = hasC ? countArg(ctx, b.val("ncol"), "ncol") : null;
  if (nr === null) nr = els.length + 1 - nc;
  if (nc === null) nc = els.length + 1 - nr;
  if (els.length !== nr + nc - 1)
    fail(ctx, "toeplitz2: length(x) は nrow + ncol - 1 でなければなりません");
  const flat = [];
  for (let j = 0; j < nc; j++)
    for (let i = 0; i < nr; i++) flat.push(els[i - j + nc - 1]);
  return H.matOf(flat, [nr, nc], null);
}
// ---- contr.SAS（最終水準を基準とする対比。実 R 4.3.3 実測） ----
function contrSASFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["n", "contrasts"]);
  const levels = contrLevels(ctx, b.req("n"));
  const n = levels.length;
  // FIX53-R（D-R10-1）：水準 0 は "invalid 'times' value"（実 R 実測）。
  if (n === 0) fail(ctx, "invalid 'times' value");
  if (n === 1) fail(ctx, "not enough degrees of freedom to define contrasts");
  const contrasts = b.has("contrasts") ? asLogicalScalar(ctx, b.val("contrasts")) : true;
  if (!contrasts) {
    const out = new Array(n * n).fill(0);
    for (let i = 0; i < n; i++) out[i * n + i] = 1;
    return H.matOf(out, [n, n], [[...levels], [...levels]]);
  }
  const nc = n - 1, flat = [];
  for (let c = 0; c < nc; c++) for (let r = 0; r < n; r++) flat.push(r === c ? 1 : 0);
  return H.matOf(flat, [n, nc], [levels, levels.slice(0, nc)]);
}
function provideDimnamesFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "sep", "base", "unique"]);
  const x = b.req("x");
  // FIX53-R（D-R10-7c）：NULL への属性設定は実 R 4.3.3 どおりエラー。
  if (x === null) fail(ctx, "attempt to set an attribute on NULL");
  // バッチ59（UC-R16-01 裁定・修正）：実 R 4.3.3 の provideDimnames
  // は dim を持たない入力を "'dimnames' applied to non-array" で
  // 停止する（provideDimnames(1, 2)／provideDimnames(c(1, 2)) で
  // 実測。従来は素通しで x をそのまま返していた）。
  if (!H.isMat(x) && !isDf(x)) fail(ctx, "'dimnames' applied to non-array");
  const sep = b.has("sep") ? String(H.vec(b.val("sep"))[0]) : "";
  const unique = b.has("unique") ? asLogicalScalar(ctx, b.val("unique")) : true;
  let baseSets = ["ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];
  if (b.has("base")) {
    const bv = b.val("base");
    if (bv?.kind === "r-list")
      baseSets = bv.items.map((it) => H.vec(it).map((e) => String(e)));
    else if (Array.isArray(bv)) baseSets = [bv.map((e) => String(e))];
  }
  const genFor = (sideIdx, len) => {
    const set = baseSets[sideIdx % baseSets.length];
    const raw = Array.from({ length: len }, (_, ss) => set[ss % set.length]);
    return unique ? makeUniqueNames(raw, sep) : raw;
  };
  if (H.isMat(x)) {
    const [nr, nc] = x.dim;
    const [rn, cn] = H.matDimnames(x);
    if (rn && cn) return x;
    return H.matOf([...x], [nr, nc], [rn ?? genFor(0, nr), cn ?? genFor(1, nc)]);
  }
  if (isDf(x)) {
    if (Array.isArray(x.rowNames)) return x;
    const n = H.dfNrow(x);
    return { ...x, rowNames: genFor(0, n) };
  }
  return x;
}

function palettePalsFn(ctx) {
  // FIX53-R（D-R10-7a）：引数は無いため、与えられた引数は実 R
  // 4.3.3 どおり unused argument で停止する。
  bindArgs(ctx, []);
  // 実 R 4.3.3 実測の順序（palette.pals() の返り値そのまま）
  return [
    "R3", "R4", "ggplot2", "Okabe-Ito", "Accent", "Dark 2", "Paired",
    "Pastel 1", "Pastel 2", "Set 1", "Set 2", "Set 3", "Tableau 10",
    "Classic Tableau", "Polychrome 36", "Alphabet",
  ];
}
const HCL_PALS_BY_TYPE = {
  qualitative: ["Pastel 1", "Dark 2", "Dark 3", "Set 2", "Set 3", "Warm", "Cold", "Harmonic", "Dynamic"],
  sequential: ["Grays", "Light Grays", "Blues 2", "Blues 3", "Purples 2", "Purples 3", "Reds 2", "Reds 3", "Greens 2", "Greens 3", "Oslo", "Purple-Blue", "Red-Purple", "Red-Blue", "Purple-Orange", "Purple-Yellow", "Blue-Yellow", "Green-Yellow", "Red-Yellow", "Heat", "Heat 2", "Terrain", "Terrain 2", "Viridis", "Plasma", "Inferno", "Rocket", "Mako", "Dark Mint", "Mint", "BluGrn", "Teal", "TealGrn", "Emrld", "BluYl", "ag_GrnYl", "Peach", "PinkYl", "Burg", "BurgYl", "RedOr", "OrYel", "Purp", "PurpOr", "Sunset", "Magenta", "SunsetDark", "ag_Sunset", "BrwnYl", "YlOrRd", "YlOrBr", "OrRd", "Oranges", "YlGn", "YlGnBu", "Reds", "RdPu", "PuRd", "Purples", "PuBuGn", "PuBu", "Greens", "BuGn", "GnBu", "BuPu", "Blues", "Lajolla", "Turku", "Hawaii", "Batlow"],
  diverging: ["Blue-Red", "Blue-Red 2", "Blue-Red 3", "Red-Green", "Purple-Green", "Purple-Brown", "Green-Brown", "Blue-Yellow 2", "Blue-Yellow 3", "Green-Orange", "Cyan-Magenta", "Tropic", "Broc", "Cork", "Vik", "Berlin", "Lisbon", "Tofino"],
  divergingx: ["ArmyRose", "Earth", "Fall", "Geyser", "TealRose", "Temps", "PuOr", "RdBu", "RdGy", "PiYG", "PRGn", "BrBG", "RdYlBu", "RdYlGn", "Spectral", "Zissou 1", "Cividis", "Roma"],
};
function hclPalsFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["type"]);
  if (!b.has("type") || b.val("type") === null)
    return [
      ...HCL_PALS_BY_TYPE.qualitative,
      ...HCL_PALS_BY_TYPE.sequential,
      ...HCL_PALS_BY_TYPE.diverging,
      ...HCL_PALS_BY_TYPE.divergingx,
    ];
  // バッチ68（R-R25-01）：実 R 4.3.3 の hcl.pals 本体は
  // `type <- match.arg(tolower(type), levels(.hcl_colors_parameters$type))`
  // であり、tolower が先に強制変換する。したがって数値・論理・
  // list／data.frame も文字列化されてから照合され、型検査文言
  // （"'arg' must be NULL or a character vector"）にはならず、
  // should be／長さ文言へ落ちる（実 R 4.3.3 実走で全形確認）。
  // 従来は先頭要素だけを大文字小文字を区別して前方一致させ、
  // 失敗時は実 R に無い日本語文言で停止していた（列挙漏れの
  // 残存模倣ヘルパー）。canonical 化規律（tolower のうえで
  // match.arg 規律：長さ検査・全集合完全一致のみ第1候補）を適用する。
  const choices = Object.keys(HCL_PALS_BY_TYPE);
  const raw = b.val("type");
  const flatten = (v) => {
    if (isDf(v)) return Object.values(v.columns).flatMap((c) => [...c]);
    if (v?.kind === "r-list") return v.items.flatMap(flatten);
    if (v === null || v === undefined) return [v];
    return [...H.vec(v)];
  };
  const lowered = flatten(raw).map((el) => {
    if (el === null || el === undefined || H.isNA(el)) return H.NA;
    if (typeof el === "string") return el.toLowerCase();
    if (typeof el === "boolean") return el ? "true" : "false";
    if (typeof el === "number") return H.formatRNum(el).toLowerCase();
    return String(el).toLowerCase();
  });
  const shouldBe = `'arg' should be one of "qualitative", "sequential", "diverging", "divergingx"`;
  if (!lowered.length) fail(ctx, shouldBe);
  if (lowered.length > 1) {
    if (
      lowered.length === choices.length &&
      lowered.every((e, i) => e === choices[i])
    )
      return [...HCL_PALS_BY_TYPE[choices[0]]];
    fail(ctx, "'arg' must be of length 1");
  }
  const el = lowered[0];
  if (typeof el === "string") {
    if (choices.includes(el)) return [...HCL_PALS_BY_TYPE[el]];
    const cand = choices.filter((c) => c.length > el.length && c.startsWith(el));
    if (cand.length === 1) return [...HCL_PALS_BY_TYPE[cand[0]]];
  }
  fail(ctx, shouldBe);
}

// ================= tools =================
function fileExtFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"]);
  return H.vec(b.req("x")).map((el) => {
    if (H.isNA(el)) return H.NA;
    const s = String(el);
    const m = /\.([A-Za-z0-9]+)$/.exec(s);
    return m ? m[1] : "";
  });
}
function filePathSansExtFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "compression"]);
  const compression = b.has("compression")
    ? asLogicalScalar(ctx, b.val("compression"))
    : false;
  return H.vec(b.req("x")).map((el) => {
    if (H.isNA(el)) return H.NA;
    let s = String(el);
    if (compression) s = s.replace(/\.(gz|bz2|xz)$/, "");
    return s.replace(/([^.]+)\.[A-Za-z0-9]+$/, "$1");
  });
}

// ================= 登録 =================
export const builtins = new Map([
  ["matrix", matrixFn],
  ["array", arrayFn],
  ["as.matrix", asMatrixFn],
  ["as.array", asArrayFn],
  ["t", tFn],
  ["diag", diagFn],
  ["solve", solveFn],
  ["det", detFn],
  ["chol", cholFn],
  ["chol2inv", chol2invFn],
  ["backsolve", triSolveFn(true)],
  ["forwardsolve", triSolveFn(false, "l")],
  ["crossprod", crossprodFn(true)],
  ["tcrossprod", crossprodFn(false)],
  ["outer", outerFn],
  ["kronecker", kroneckerFn],
  ["lower.tri", triFn(false)],
  ["upper.tri", triFn(true)],
  ["row", rowColFn(true)],
  ["col", rowColFn(false)],
  ["norm", normFn],
  ["aperm", apermFn],
  ["class.ind", classIndFn],
  ["nnzero", nnzeroFn],
  // 拡張フリップ（行列モデルで開く純粋関数群）
  ["max.col", maxColFn],
  ["isSymmetric", isSymmetricFn],
  ["data.matrix", dataMatrixFn],
  ["mat.or.vec", matOrVecFn],
  ["toeplitz", toeplitzFn],
  ["cov2cor", cov2corFn],
  ["embed", embedFn],
  ["arrayInd", arrayIndFn],
  ["toeplitz2", toeplitz2Fn],
  ["contr.SAS", contrSASFn],
  ["contr.treatment", contrTreatmentFn],
  ["contr.sum", contrSumFn],
  ["contr.helmert", contrHelmertFn],
  ["margin.table", marginTableFn],
  ["marginSums", marginSumsFn],
  ["slice.index", sliceIndexFn],
  ["addmargins", addmarginsFn],
  ["array2DF", array2DFFn],
  ["adist", adistFn],
  ["acf2AR", acf2ARFn],
  ["provideDimnames", provideDimnamesFn],
  // rowsum／prop.table／proportions は既存ハンドラ（data.js）に
  // 行列分岐を追加して対応（重複登録で覆わない）。
  // grDevices 色
  ["rgb", rgbFn],
  ["col2rgb", col2rgbFn],
  ["rgb2hsv", rgb2hsvFn],
  ["hsv", hsvFn],
  ["gray", grayFn],
  ["grey", grayFn],
  ["hcl", hclFn],
  ["rainbow", rainbowFn],
  ["heat.colors", heatColorsFn],
  ["terrain.colors", terrainColorsFn],
  ["topo.colors", topoColorsFn],
  ["cm.colors", cmColorsFn],
  ["adjustcolor", adjustcolorFn],
  ["colors", colorsFn],
  ["colours", colorsFn],
  ["palette.pals", palettePalsFn],
  ["hcl.pals", hclPalsFn],
  ["palette.colors", paletteColorsFn],
  ["hcl.colors", hclColorsFn],
  ["extendrange", extendrangeFn],
  ["nclass.Sturges", nclassSturgesFn],
  ["nclass.scott", nclassScottFn],
  ["nclass.FD", nclassFDFn],
  // tools
  ["file_ext", fileExtFn],
  ["file_path_sans_ext", filePathSansExtFn],
]);
