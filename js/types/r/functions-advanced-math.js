// 高度モード B4：R 高度関数グループ「数値・数学・集計」（高度差分）。
// ハンドラ契約は docs/audit/ADV-B4-SPEC.md 第4章。
// 意味論は公式ヘルプ（stat.ethz.ch R-manual）と実 R 4.3.3 の実測で裁定した
// （報告書 docs/audit/ADV-B4-r-eng1.md に根拠を記録）。
// 値モデルに無い型（因子・行列・リスト）を返す関数は登録しない。

const isDf = (v) => v?.kind === "data.frame";

function fail(ctx, msg) {
  ctx.api.fail(msg, ctx.node);
}
function warn(ctx, text) {
  if (typeof ctx.api.note === "function")
    ctx.api.note(ctx.s, ctx.node, text, "warning");
}

// ---- 引数照合（SPEC 第4章：matchArgs を正とし、部分一致と余分な引数の
// 名指し停止を補う。nameOnly は `...` の後ろにある仮引数＝名前でのみ指定可）
function bindArgs(ctx, formals, opts = {}) {
  const { args, vals, api, node, H } = ctx;
  const dots = !!opts.dots;
  const nameOnly = new Set(opts.nameOnly ?? []);
  const matchFormals = formals.filter((f) => !nameOnly.has(f));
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
  // 完全名の重複は実 R どおり multiple matched で停止する。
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
  const result = new Map(); // formal -> {present, value}
  const dotList = []; // {name, value}
  if (hasPartial && hasPositional) {
    // 実 R の照合順（完全名→部分一致→位置）を手作業で再現する。
    const used = new Set();
    args.forEach((a, i) => {
      if (a.argName && (formals.includes(a.argName) || nameOnly.has(a.argName))) {
        result.set(a.argName, { present: true, value: vals[i] });
        used.add(i);
      }
    });
    args.forEach((a, i) => {
      if (!a.argName || formals.includes(a.argName) || nameOnly.has(a.argName)) return;
      const cand = formals.filter((f) => f.startsWith(a.argName));
      if (cand.length === 1) {
        if (result.has(cand[0]))
          api.fail(
            `formal argument "${cand[0]}" matched by multiple actual arguments`,
            node,
          );
        result.set(cand[0], { present: true, value: vals[i] });
        used.add(i);
      } else if (cand.length > 1)
        api.fail(`argument ${i + 1} matches multiple formal arguments`, node);
    });
    let fi = 0;
    args.forEach((a, i) => {
      if (a.argName || used.has(i)) return;
      while (fi < matchFormals.length && result.has(matchFormals[fi])) fi++;
      if (fi < matchFormals.length) {
        result.set(matchFormals[fi], { present: true, value: vals[i] });
        used.add(i);
        fi++;
      }
    });
    args.forEach((a, i) => {
      if (used.has(i)) return;
      if (dots) dotList.push({ name: a.argName ?? null, value: vals[i] });
      else unusedFail(a, vals[i]);
    });
  } else {
    const m = ctx.matchArgs(matchFormals);
    for (const f of matchFormals)
      if (m[f]?.present) result.set(f, { present: true, value: m[f].value });
    // nameOnly 仮引数は名前でのみ埋まる。
    args.forEach((a, i) => {
      if (a.argName && nameOnly.has(a.argName))
        result.set(a.argName, { present: true, value: vals[i] });
    });
    const exactFilled = new Set(
      args
        .filter((a) => a.argName && matchFormals.includes(a.argName))
        .map((a) => a.argName),
    );
    let posSeen = 0;
    const posCapacity = matchFormals.length - exactFilled.size;
    args.forEach((a, i) => {
      if (!a.argName) {
        posSeen++;
        if (posSeen > posCapacity) {
          if (dots) dotList.push({ name: null, value: vals[i] });
          else unusedFail(a, vals[i]);
        }
        return;
      }
      if (formals.includes(a.argName) || nameOnly.has(a.argName)) return;
      const cand = formals.filter((f) => f.startsWith(a.argName));
      if (cand.length === 1 && !nameOnly.has(cand[0])) {
        if (result.has(cand[0]))
          api.fail(
            `formal argument "${cand[0]}" matched by multiple actual arguments`,
            node,
          );
        result.set(cand[0], { present: true, value: vals[i] });
      } else if (cand.length > 1)
        api.fail(`argument ${i + 1} matches multiple formal arguments`, node);
      else if (dots) dotList.push({ name: a.argName, value: vals[i] });
      else unusedFail(a, vals[i]);
    });
  }
  flushUnused();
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

// ---- スカラー引数の解釈（基礎層 parseNaRm13 と同じ規則）
function asLogical(ctx, v, label) {
  if (v === null || v === undefined) fail(ctx, "argument is of length zero");
  const els = ctx.H.vec(v);
  if (!els.length) fail(ctx, "argument is of length zero");
  const el = els[0];
  if (ctx.H.isNA(el) || ctx.H.isNaNVal(el))
    fail(ctx, "missing value where TRUE/FALSE needed");
  if (typeof el === "boolean") return el;
  if (typeof el === "number") return el !== 0;
  if (typeof el === "string") {
    if (["TRUE", "T", "True", "true"].includes(el)) return true;
    if (["FALSE", "F", "False", "false"].includes(el)) return false;
  }
  fail(ctx, "argument is not interpretable as logical");
}
function asScalarNum(ctx, v, label) {
  const els = v === null || v === undefined ? [] : ctx.H.vec(v);
  if (els.length !== 1)
    fail(ctx, `'${label}' must be of length 1`);
  const el = els[0];
  if (ctx.H.isNA(el)) return NaN;
  if (typeof el === "number") return el;
  if (typeof el === "boolean") return el ? 1 : 0;
  if (typeof el === "string" && el.trim() !== "" && !Number.isNaN(Number(el)))
    return Number(el);
  fail(ctx, `'${label}' must be a finite number`);
}

// 数値ベクトル化：logical は数値化、character は数学関数ではエラー（実 R の
// "non-numeric argument to mathematical function"）。coerceStrings=true の
// 系（cum 系・which.min 等）は as.numeric 相当の変換＋警告にする。
function numVec(ctx, v, { coerceStrings = false, dfMsg } = {}) {
  const H = ctx.H;
  if (isDf(v)) fail(ctx, dfMsg ?? "データフレームはこの関数の対象外です");
  if (v === null) return { els: [], coercedNA: false };
  let coercedNA = false;
  const els = H.vec(v).map((el) => {
    if (H.isNA(el)) return H.NA;
    if (typeof el === "number") return el;
    if (typeof el === "boolean") return el ? 1 : 0;
    if (typeof el === "string") {
      if (!coerceStrings)
        fail(ctx, "non-numeric argument to mathematical function");
      const t = el.trim();
      const n = t === "" ? NaN : Number(t);
      if (Number.isNaN(n) && t !== "NaN") {
        coercedNA = true;
        return H.NA;
      }
      return n;
    }
    fail(ctx, "non-numeric argument to mathematical function");
  });
  return { els, coercedNA };
}

// 2引数のリサイクリング（基礎層の二項演算と同じ警告文言）。
function recycle2(ctx, a, b) {
  const H = ctx.H;
  const n = Math.max(a.length, b.length);
  if (!a.length || !b.length) return { n: 0, av: [], bv: [] };
  if (n % Math.min(a.length, b.length) !== 0)
    warn(
      ctx,
      "長いオブジェクトの長さが短いオブジェクトの長さの倍数になっていません（longer object length is not a multiple of shorter object length）",
    );
  return {
    n,
    av: Array.from({ length: n }, (_, i) => a[i % a.length]),
    bv: Array.from({ length: n }, (_, i) => b[i % b.length]),
  };
}
function recycleNames(H, a, b, n) {
  if (a.length === n && H.namesOf(a)) return H.namesOf(a);
  if (b.length === n && H.namesOf(b)) return H.namesOf(b);
  return null;
}

// ---- 丸めの核：R 本体 fround.c（R 4.x）のアルゴリズムを double 演算で
// そのまま再現する。digits の整数化は floor(digits + 0.5)、本体は
// x*10^dig の floor／ceil を x との距離で比べ、同点では i10 が奇数の
// ときだけ切り上げる（IEC 60559 の偶数丸め）。実 R 4.3.3 実測と一致：
// round(0.15,1)=0.1、round(2.675,2)=2.67、round(0.05,1)=0、
// round(0.65,1)=0.7、round(123.65,1)=123.7。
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
  const l10x = 0.3010299956639812 * (0.5 + logbOf(x)); // M_LOG10_2 * (0.5 + logb(x))
  if (l10x + dig > 15) return v; // DBL_DIG
  let pow10;
  let x10;
  let i10;
  let xd;
  let xu;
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
// signif は実 R 4.3.3 実測で round と異なり10進表示（15有効桁）に対する
// 偶数丸めになる（signif(0.15,1)=0.2、signif(0.25,1)=0.2）。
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
      else up = head[d - 1] % 2 === 1; // ちょうど半分は偶数へ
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

// ---- gamma 系（Lanczos 近似 g=7。反射公式で負域を扱う。
// 整数・半整数は実 R と一致しやすいよう直接経路で計算する：gamma(5)=24、
// gamma(0.5)=sqrt(pi)、gamma(-0.5)=-2*sqrt(pi) が double まで一致する）
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];
function lgammaAbs(v) {
  // log|gamma(v)|。v は非整数（整数の極は呼び出し側で処理）。
  if (Number.isInteger(v) && v >= 1) {
    if (v <= 171) {
      let p = 1;
      for (let i = 2; i < v; i++) p *= i;
      return Math.log(p);
    }
    let s = 0;
    for (let i = 2; i < v; i++) s += Math.log(i);
    return s;
  }
  if (Number.isInteger(v - 0.5)) {
    // 半整数：gamma(0.5) = sqrt(pi) から漸化（符号は絶対値側で落とす）。
    let s = 0.5 * Math.log(Math.PI);
    let cur = 0.5;
    if (v > 0.5) {
      while (cur < v) {
        s += Math.log(cur);
        cur += 1;
      }
    } else {
      while (cur > v) {
        cur -= 1;
        s -= Math.log(Math.abs(cur));
      }
    }
    return s;
  }
  if (v < 0.5)
    return (
      Math.log(Math.PI) -
      Math.log(Math.abs(Math.sin(Math.PI * v))) -
      lgammaAbs(1 - v)
    );
  const z = v - 1;
  let x = LANCZOS[0];
  for (let i = 1; i < LANCZOS.length; i++) x += LANCZOS[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}
const isNegIntOrZero = (v) => Number.isInteger(v) && v <= 0;
function gammaSign(v) {
  // gamma(v) の符号（v>0 は正、v<0 は sin(pi v) の符号、極では 0）
  if (isNegIntOrZero(v)) return 0;
  if (v > 0) return 1;
  return Math.sign(Math.sin(Math.PI * v));
}
function gammaOne(v, flags) {
  if (Number.isNaN(v)) return NaN;
  if (isNegIntOrZero(v)) {
    flags.nan = true;
    return NaN;
  }
  if (v === Infinity) return Infinity;
  // バッチ100 RR-03：gamma(-Inf) は実 R 4.3.3 でも NaN だが警告
  // 「NaNs produced」を伴う（従来は警告が欠落していた）。
  if (v === -Infinity) {
    flags.nan = true;
    return NaN;
  }
  if (Number.isInteger(v) && v >= 1) {
    if (v >= 172) {
      flags.range = true;
      return Infinity;
    }
    let p = 1;
    for (let i = 2; i < v; i++) p *= i;
    return p;
  }
  if (Number.isInteger(v - 0.5)) {
    // 半整数：sqrt(pi) を種に漸化する。
    let p = Math.sqrt(Math.PI);
    let cur = 0.5;
    if (v > 0.5) {
      while (cur < v) {
        p *= cur;
        cur += 1;
      }
    } else {
      while (cur > v) {
        cur -= 1;
        p /= cur;
      }
    }
    return p;
  }
  const lg = lgammaAbs(v);
  if (lg > 709.78) {
    flags.range = true;
    return Infinity;
  }
  return gammaSign(v) * Math.exp(lg);
}
function lgammaOne(v) {
  if (Number.isNaN(v)) return NaN;
  if (isNegIntOrZero(v)) return Infinity;
  if (v === Infinity) return Infinity;
  // バッチ100 RR-01：lgamma(-Inf) は実 R 4.3.3 で Inf（log|Γ| の極限）。
  // 警告もない。従来は NaN を返していた（誤値）。
  if (v === -Infinity) return Infinity;
  return lgammaAbs(v);
}

// ---- 要素ごとの1引数数学関数
function math1(fn, warnText) {
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-05）：Math 群の primitive は引数個数の検査が
    // 最優先（実 R 4.3.3：abs(1, 2) は supplied でなく個数エラー。
    // abs() も "0 arguments passed to 'abs' which requires 1"）。
    if (ctx.args.length !== 1)
      fail(ctx, `${ctx.args.length} arguments passed to '${ctx.name}' which requires 1`);
    // FIX54-R（R-R11-02）：Math 群の1引数 primitive（exp 等）は実 R
    // 4.3.3 では x に一致しない名前付き引数を supplied argument name
    // エラーで停止する（部分一致もしない。abs／sqrt／sin／floor／
    // expm1／log10 等の同群全関数で実測し同文言を確認）。
    const bad = ctx.args.find((a) => a.argName && a.argName !== "x");
    if (bad)
      fail(ctx, `supplied argument name '${bad.argName}' does not match 'x'`);
    const b = bindArgs(ctx, ["x"]);
    const x = b.req("x");
    // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり数学関数の型エラー
    // （従来は空ベクトルとして無言で受理していた）。
    if (x === null) fail(ctx, "non-numeric argument to mathematical function");
    if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
    const { els } = numVec(ctx, x);
    let produced = false;
    const out = els.map((el) => {
      if (H.isNA(el)) return H.NA;
      const r = fn(el);
      if (Number.isNaN(r) && !Number.isNaN(el)) produced = true;
      return r;
    });
    if (produced) warn(ctx, warnText ?? "NaNが生成されました（NaNs produced）");
    return H.withNames(out, H.namesOf(x));
  };
}
const gammaHandler = (useLog) => (ctx) => {
  const H = ctx.H;
  // FIX58-R（R15-05）：gamma／lgamma も primitive の個数検査が
  // 最優先（実 R 4.3.3）。
  if (ctx.args.length !== 1)
    fail(ctx, `${ctx.args.length} arguments passed to '${ctx.name}' which requires 1`);
  // FIX54-R 兄弟（INTEG-FIX）：gamma／lgamma も math1 群と同じく実 R
  // 4.3.3 では supplied argument name エラー（個別ハンドラのため
  // math1 の是正が届かなかった残部。実 R 4.3.3 実測で再確認）。
  const badG = ctx.args.find((a) => a.argName && a.argName !== "x");
  if (badG)
    fail(ctx, `supplied argument name '${badG.argName}' does not match 'x'`);
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
  // バッチ61（R18-04）：NULL は長さ0とは別物で、実 R 4.3.3 は
  // gamma／lgamma の NULL を数学関数の型エラーで停止する
  // （実測。numeric(0) は従来どおり長さ0を返す）。
  if (x === null) fail(ctx, "non-numeric argument to mathematical function");
  const { els } = numVec(ctx, x);
  const flags = { nan: false, range: false };
  const out = els.map((el) => {
    if (H.isNA(el)) return H.NA;
    return useLog ? lgammaOne(el) : gammaOne(el, flags);
  });
  if (flags.nan) warn(ctx, "NaNが生成されました（NaNs produced）");
  if (flags.range)
    warn(ctx, "値が範囲外です（value out of range in 'gammafn'）");
  return H.withNames(out, H.namesOf(x));
};

// ---- 2引数でリサイクルする要素関数
function math2(formals, fn, warnText) {
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, formals);
    const va = b.req(formals[0]);
    const vb = b.req(formals[1]);
    if (isDf(va) || isDf(vb))
      fail(ctx, "データフレームはこの関数の対象外です");
    const a = numVec(ctx, va).els;
    const c = numVec(ctx, vb).els;
    const { n, av, bv } = recycle2(ctx, a, c);
    let produced = false;
    const out = [];
    for (let i = 0; i < n; i++) {
      const u = av[i];
      const w = bv[i];
      if (H.isNA(u) || H.isNA(w)) {
        out.push(H.NA);
        continue;
      }
      const r = fn(u, w);
      if (Number.isNaN(r) && !Number.isNaN(u) && !Number.isNaN(w))
        produced = true;
      out.push(r);
    }
    if (produced) warn(ctx, warnText ?? "NaNが生成されました（NaNs produced）");
    return H.withNames(out, recycleNames(H, va, vb, n));
  };
}

function logCore(v, base) {
  if (base === 2) return Math.log2(v);
  if (base === 10) return Math.log10(v);
  if (base === Math.E) return Math.log(v);
  return Math.log(v) / Math.log(base);
}
function logHandler(ctx, isLogb = false) {
  const H = ctx.H;
  // FIX55-R（R-R12-01(c)）：実 R 4.3.3 の log は未知名前付き引数だけの
  // 呼び出しでは argument "x" is missing になる（x が束縛されて初めて
  // unused argument）。dots で受けてから順序を付け直す。
  const b = bindArgs(ctx, ["x", "base"], { dots: true });
  // バッチ56（R-R13-01(a)）：logb は実 R 4.3.3 では順序が逆で、未知
  // 名前付き引数が x の missing より先に unused argument になる
  // （実測：logb(.__bogus__ = 1) は unused argument (.__bogus__ = 1)）。
  // log と本体を共有するため、logb のときだけ検出順を入れ替える。
  // バッチ59（R16-04）：名前なしの余分な位置引数も unused argument
  // として報告する。従来は名前付きだけを探していたため、第3位置
  // 引数が無言で呑み込まれていた（log(1, 2, 3) が c(0) を返した）。
  const unusedMsg = (d) =>
    d.name
      ? `unused argument (${d.name} = ${H.show(d.value)})`
      : `unused argument (${H.show(d.value)})`;
  if (isLogb) {
    const badFirst = b.dots[0];
    if (badFirst) fail(ctx, unusedMsg(badFirst));
  }
  if (!b.has("x")) fail(ctx, 'argument "x" is missing, with no default');
  const badLog = b.dots[0];
  if (badLog) fail(ctx, unusedMsg(badLog));
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
  const a = numVec(ctx, x).els;
  const baseRaw = b.has("base") ? b.val("base") : Math.E;
  if (isDf(baseRaw)) fail(ctx, "non-numeric argument to mathematical function");
  const bases = numVec(ctx, baseRaw).els;
  const { n, av, bv } = recycle2(ctx, a, bases);
  let produced = false;
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = av[i];
    const w = bv[i];
    if (H.isNA(u) || H.isNA(w)) {
      out.push(H.NA);
      continue;
    }
    const r = logCore(u, w);
    if (Number.isNaN(r) && !Number.isNaN(u)) produced = true;
    out.push(r);
  }
  if (produced) warn(ctx, "NaNが生成されました（NaNs produced）");
  return H.withNames(out, recycleNames(H, x, baseRaw, n));
}

// ---- Round 系
function digitsVec(ctx, b, def) {
  if (!b.has("digits")) return null;
  const raw = b.val("digits");
  if (raw === null) fail(ctx, "invalid digits");
  // バッチ73（R-PMATCH-R30-04）：digits の list 包み・データフレームは
  // 実 R 4.3.3 が "non-numeric argument to mathematical function" で
  // 停止する。従来は H.vec が list 本体を要素化し Number() が NaN に
  // 化けて、round／signif が黙って NA を返していた（値の捏造）。
  if (isDf(raw) || raw?.kind === "r-list")
    fail(ctx, "non-numeric argument to mathematical function");
  const els = ctx.H.vec(raw);
  if (!els.length) fail(ctx, "invalid digits");
  return els.map((el) => {
    if (ctx.H.isNA(el) || ctx.H.isNaNVal(el)) return NaN;
    if (typeof el === "string")
      fail(ctx, "non-numeric argument to mathematical function");
    // 整数化は roundCore 側（fround の floor(digits + 0.5)）で行う。
    return Number(el);
  });
}
function roundHandler(signifMode) {
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-05）：round／signif は primitive の個数検査が
    // 最優先（実 R 4.3.3：0個・3個とも "… which requires 1 or 2
    // arguments"）。個数1〜2の未知名前付き引数の扱いは従来どおり。
    if (ctx.args.length < 1 || ctx.args.length > 2)
      fail(
        ctx,
        `${ctx.args.length} arguments passed to '${ctx.name}' which requires 1 or 2 arguments`,
      );
    // FIX54-R2（INTEG-FIX 残部）：round／signif は実 R 4.3.3 では
    // 未知名前付き引数だけの呼び出し（x も digits も束縛されない形）
    // が unused argument でなく missing x になる（実測で再確認：
    // round(.__bogus__ = 1) → argument "x" is missing, with no default。
    // 一方 digits が束縛された round(foo = 1, digits = 2) は実 R でも
    // unused argument のため、digits 束縛時は従来経路に委ねる）。
    const hasX = ctx.args.some((a) => !a.argName || a.argName === "x");
    const hasDigits = ctx.args.some((a) => a.argName === "digits");
    if (!hasX && !hasDigits)
      fail(ctx, 'argument "x" is missing, with no default');
    const b = bindArgs(ctx, ["x", "digits"]);
    const x = b.req("x");
    // FIX53-R（D-R10-7c）：NULL は実 R どおり数学関数の型エラー。
    if (x === null) fail(ctx, "non-numeric argument to mathematical function");
    // CONV-R9-R：DF ガードの文言が汎用の "non-numeric argument" に
    // なっており、数値列だけの DF でも「非数値」と虚偽原因になっていた。
    // 家族の標準文言（データフレームはこの関数の対象外です）に統一。
    if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
    const { els } = numVec(ctx, x);
    let digs = digitsVec(ctx, b, signifMode ? 6 : 0);
    if (!digs) digs = [signifMode ? 6 : 0];
    // バッチ74（R-PMATCH-R31-01）：実 R 4.3.3 の Math2 群は x と digits
    // の長い方へ両者を再利用して結果を返す（round(1.234, digits=
    // c(2,1)) は c(1.23, 1.2)）。従来は x の長さで打ち切り、digits の
    // 余り要素の結果を黙って欠落させていた。名前は長い方の引数から
    // 取る（digits が長い場合は digits の名前、x が長い／同長では x
    // の名前。実 R 4.3.3 実測）。長さ0の x は digits が長くても
    // numeric(0) のまま。
    if (!els.length) return H.withNames([], H.namesOf(x));
    const n = Math.max(els.length, digs.length);
    const out = Array.from({ length: n }, (_, i) => {
      const el = els[i % els.length];
      if (H.isNA(el)) return H.NA;
      const d = digs[i % digs.length];
      if (Number.isNaN(d)) return H.NA;
      if (signifMode) {
        const dc = Math.min(22, Math.max(1, Math.trunc(d)));
        return signifCore(el, dc);
      }
      return roundCore(el, d);
    });
    const outNames =
      digs.length > els.length ? H.namesOf(b.val("digits")) : H.namesOf(x);
    return H.withNames(out, outNames);
  };
}
function floorCeilHandler(name, fn) {
  return (ctx) => {
    const H = ctx.H;
    // 実 R 4.3.3 実測：floor(1.5, 2) は
    // "2 arguments passed to 'floor' which requires 1" で停止する。
    // FIX58-R（R15-05）：引数なしも同じ arity 文言（0 arguments）。
    if (ctx.args.length !== 1)
      fail(
        ctx,
        `${ctx.args.length} arguments passed to '${name}' which requires 1`,
      );
    // FIX54-R 兄弟（INTEG-FIX）：floor／ceiling は core でなく本
    // ハンドラ経由で、実 R 4.3.3 では supplied argument name エラー
    // （引数個数チェックの後段に置き、x と併記した形は実 R どおり
    // 個数エラーを優先する。実 R 4.3.3 実測で再確認）。
    const badF = ctx.args.find((a) => a.argName && a.argName !== "x");
    if (badF)
      fail(ctx, `supplied argument name '${badF.argName}' does not match 'x'`);
    const b = bindArgs(ctx, ["x"]);
    const x = b.req("x");
    // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり数学関数の型エラー。
    if (x === null) fail(ctx, "non-numeric argument to mathematical function");
    if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
    const { els } = numVec(ctx, x);
    const out = els.map((el) => (H.isNA(el) ? H.NA : fn(el)));
    return H.withNames(out, H.namesOf(x));
  };
}

// ---- Special 系（beta／choose は2引数）
function betaOne(u, w, flags, useLog) {
  if (Number.isNaN(u) || Number.isNaN(w)) return NaN;
  const pole = (v) => isNegIntOrZero(v);
  if (pole(u) || pole(w) || pole(u + w)) {
    if ((u === 0 && w > 0 && !pole(w)) || (w === 0 && u > 0 && !pole(u)))
      return useLog ? Infinity : Infinity;
    flags.nan = true;
    return NaN;
  }
  const lg = lgammaAbs(u) + lgammaAbs(w) - lgammaAbs(u + w);
  if (useLog) return lg;
  const s = gammaSign(u) * gammaSign(w) * gammaSign(u + w);
  if (lg > 709.78) return s > 0 ? Infinity : -Infinity;
  return s * Math.exp(lg);
}
function chooseOne(u, w, flags, useLog) {
  if (Number.isNaN(u) || Number.isNaN(w)) return NaN;
  let k = w;
  if (!Number.isInteger(k)) {
    const rk = rint(k);
    warn(
      flags.ctx,
      `'k' (${k.toFixed(2)}) must be integer, rounded to ${rk}`,
    );
    k = rk;
  }
  if (k < 0) return useLog ? -Infinity : 0;
  if (Number.isInteger(u)) {
    if (u >= 0 && k > u) return useLog ? -Infinity : 0;
    // 整数 n に対する積形式（負の n の一般化二項係数もこの形で一致する）。
    let p = 1;
    for (let i = 1; i <= k; i++) {
      p *= (u - i + 1) / i;
      if (!Number.isFinite(p) && !useLog) break;
    }
    if (useLog) {
      if (p === 0) return -Infinity;
      if (!Number.isFinite(p)) {
        let s = 0;
        for (let i = 1; i <= k; i++) s += Math.log(Math.abs((u - i + 1) / i));
        return s;
      }
      return Math.log(Math.abs(p));
    }
    return p;
  }
  // 非整数 n は gamma 形式（実 R 4.3.3 実測 choose(2.5,3)=0.3125 と一致）。
  const lc = lgammaAbs(u + 1) - lgammaAbs(k + 1) - lgammaAbs(u - k + 1);
  if (useLog) return lc;
  const s = gammaSign(u + 1) * gammaSign(k + 1) * gammaSign(u - k + 1);
  return s * Math.exp(lc);
}
function special2(kind) {
  return (ctx) => {
    const H = ctx.H;
    const formals = kind === "beta" || kind === "lbeta" ? ["a", "b"] : ["n", "k"];
    const b = bindArgs(ctx, formals);
    const va = b.req(formals[0]);
    const vb = b.req(formals[1]);
    if (isDf(va) || isDf(vb))
      fail(ctx, "データフレームはこの関数の対象外です");
    const a = numVec(ctx, va).els;
    const c = numVec(ctx, vb).els;
    const { n, av, bv } = recycle2(ctx, a, c);
    const flags = { nan: false, ctx };
    const useLog = kind === "lbeta" || kind === "lchoose";
    const out = [];
    for (let i = 0; i < n; i++) {
      const u = av[i];
      const w = bv[i];
      if (H.isNA(u) || H.isNA(w)) {
        out.push(H.NA);
        continue;
      }
      out.push(
        kind === "beta" || kind === "lbeta"
          ? betaOne(u, w, flags, useLog)
          : chooseOne(u, w, flags, useLog),
      );
    }
    if (flags.nan) warn(ctx, "NaNが生成されました（NaNs produced）");
    return H.withNames(out, recycleNames(H, va, vb, n));
  };
}

// ---- Summary 系
function dotsValues(ctx, b, expandLists = false) {
  // `...` の各引数を要素へ展開する（NULL は要素なし）。
  // CONV-R8-R：リスト引数の扱いは実 R で関数群により異なる。
  // Summary 系（sum／prod／min／max）は型名入りのエラー
  // （invalid 'type' (list) of argument）で、従来はリスト全体が
  // 1要素として NaN 等に化けていた。range は要素展開して強制
  // する（実 R 4.3.3 実測：range(list(1)) は c(1, 1)）ため、
  // expandLists のときだけ listScalarEls で展開する。
  const out = [];
  for (const d of b.dots) {
    if (d.value === null) continue;
    if (isDf(d.value))
      fail(ctx, "データフレームはこの関数の対象外です");
    if (ctx.H.isList(d.value)) {
      if (!expandLists) fail(ctx, "invalid 'type' (list) of argument");
      const els = ctx.H.listScalarEls(d.value);
      if (els === null)
        fail(ctx, "'list' object cannot be coerced to type 'double'");
      out.push(...els);
      continue;
    }
    out.push(...ctx.H.vec(d.value));
  }
  return out;
}
function summaryExtreme(kind) {
  // min／max：実 R 4.3.3 実測（NA があれば NA、無ければ NaN があれば NaN、
  // 空集合は min=Inf／max=-Inf＋警告、character は辞書順、logical は数値）。
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, [], { dots: true, nameOnly: ["na.rm"] });
    const naRm = b.has("na.rm") ? asLogical(ctx, b.val("na.rm"), "na.rm") : false;
    const raw = dotsValues(ctx, b);
    const els = H.coerce(raw.slice());
    const isChar = els.some((v) => typeof v === "string");
    let pool = els;
    if (!naRm) {
      if (pool.some((v) => H.isNA(v))) return H.NA;
      if (!isChar && pool.some((v) => H.isNaNVal(v))) return NaN;
    } else pool = pool.filter((v) => !H.isNA(v) && !H.isNaNVal(v));
    if (!pool.length) {
      if (isChar || raw.some((v) => typeof v === "string")) {
        warn(
          ctx,
          `非欠損の引数がありません。NAを返します（no non-missing arguments, returning NA）`,
        );
        return H.NA;
      }
      warn(
        ctx,
        kind === "min"
          ? "非欠損の引数がありません。Infを返します（no non-missing arguments to min; returning Inf）"
          : "非欠損の引数がありません。-Infを返します（no non-missing arguments to max; returning -Inf）",
      );
      return kind === "min" ? Infinity : -Infinity;
    }
    if (isChar) {
      const strs = pool.map((v) => String(v));
      return kind === "min"
        ? strs.reduce((p, q) => (q < p ? q : p))
        : strs.reduce((p, q) => (q > p ? q : p));
    }
    const nums = pool.map((v) => Number(v));
    return kind === "min" ? Math.min(...nums) : Math.max(...nums);
  };
}
function rangeHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, [], {
    dots: true,
    nameOnly: ["na.rm", "finite"],
  });
  const naRm = b.has("na.rm") ? asLogical(ctx, b.val("na.rm"), "na.rm") : false;
  const finite = b.has("finite")
    ? asLogical(ctx, b.val("finite"), "finite")
    : false;
  const raw = dotsValues(ctx, b, true);
  const els = H.coerce(raw.slice());
  const isChar = els.some((v) => typeof v === "string");
  if (isChar) {
    if (els.some((v) => H.isNA(v))) return [H.NA, H.NA];
    const strs = els.map((v) => String(v));
    if (!strs.length) return [H.NA, H.NA];
    return [
      strs.reduce((p, q) => (q < p ? q : p)),
      strs.reduce((p, q) => (q > p ? q : p)),
    ];
  }
  let pool = els.map((v) => (H.isNA(v) ? H.NA : Number(v)));
  if (!naRm) {
    if (pool.some((v) => H.isNA(v))) return [H.NA, H.NA];
    if (pool.some((v) => H.isNaNVal(v))) return [NaN, NaN];
  } else pool = pool.filter((v) => !H.isNA(v) && !H.isNaNVal(v));
  if (finite) pool = pool.filter((v) => Number.isFinite(v));
  if (!pool.length) {
    warn(
      ctx,
      "非欠損の引数がありません。Infを返します（no non-missing arguments to min; returning Inf）",
    );
    warn(
      ctx,
      "非欠損の引数がありません。-Infを返します（no non-missing arguments to max; returning -Inf）",
    );
    return [Infinity, -Infinity];
  }
  return [Math.min(...pool), Math.max(...pool)];
}
function prodHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, [], { dots: true, nameOnly: ["na.rm"] });
  const naRm = b.has("na.rm") ? asLogical(ctx, b.val("na.rm"), "na.rm") : false;
  const raw = dotsValues(ctx, b);
  if (raw.some((v) => typeof v === "string"))
    fail(ctx, "invalid 'type' (character) of argument");
  let pool = raw;
  if (!naRm) {
    if (pool.some((v) => H.isNA(v))) return H.NA;
    if (pool.some((v) => H.isNaNVal(v))) return NaN;
  } else pool = pool.filter((v) => !H.isNA(v) && !H.isNaNVal(v));
  let p = 1;
  for (const v of pool) p *= Number(v);
  return p;
}
function cumHandler(kind) {
  return (ctx) => {
    const H = ctx.H;
    // FIX58-R（R15-05）：cum 群も primitive の個数検査が最優先
    // （実 R 4.3.3）。個数1の未知名前付き引数の呑み込みは保持
    // U-R12-01 の範囲であり、ここでは触らない。
    if (ctx.args.length !== 1)
      fail(ctx, `${ctx.args.length} arguments passed to '${kind}' which requires 1`);
    const b = bindArgs(ctx, ["x"]);
    const x = b.req("x");
    if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
    // CONV-R9-R：リスト入力は実 R では要素ごとに数値化して計算する
    // （実 R 4.3.3 実測：スカラー要素はそのまま変換、長さ1ベクトル
    // 要素はその要素、長さ0ベクトル要素とリスト要素は NA、NULL 要素
    // と長さ2以上のベクトル要素は "'list' object cannot be coerced
    // to type 'double'" で停止）。従来はリスト全体が1要素に包まれて
    // 汎用の "non-numeric argument" で止まっていた。
    let cumInput = x;
    if (H.isList(x)) {
      const flat = [];
      for (const item of x.items) {
        if (H.isList(item) || isDf(item)) {
          flat.push(H.NA);
          continue;
        }
        if (item === null || item === undefined)
          fail(ctx, "'list' object cannot be coerced to type 'double'");
        if (Array.isArray(item)) {
          if (item.length === 0) {
            flat.push(H.NA);
            continue;
          }
          if (item.length > 1)
            fail(ctx, "'list' object cannot be coerced to type 'double'");
          flat.push(item[0]);
          continue;
        }
        flat.push(item);
      }
      cumInput = H.withNames(flat, H.listNames(x));
    }
    const { els, coercedNA } = numVec(ctx, cumInput, { coerceStrings: true });
    if (coercedNA)
      warn(ctx, "変換によりNAが生成されました（NAs introduced by coercion）");
    const out = [];
    let state = kind === "cumsum" || kind === "cumprod" ? null : null;
    let acc = kind === "cumprod" ? 1 : kind === "cumsum" ? 0 : null;
    let missing = null; // null | "NA" | "NaN"（一度欠損したら以降は欠損）
    for (const el of els) {
      if (H.isNA(el)) missing = "NA";
      else if (H.isNaNVal(el) && missing !== "NA") missing = "NaN";
      if (missing === "NA") {
        out.push(H.NA);
        continue;
      }
      if (missing === "NaN") {
        out.push(NaN);
        continue;
      }
      if (kind === "cumsum") acc += el;
      else if (kind === "cumprod") acc *= el;
      else if (kind === "cummax") acc = acc === null ? el : Math.max(acc, el);
      else acc = acc === null ? el : Math.min(acc, el);
      out.push(acc);
    }
    return H.withNames(out, H.namesOf(cumInput));
  };
}
function diffHandler(ctx) {
  const H = ctx.H;
  // FIX55-R（R-R12-01(c)）：実 R の diff は ... を持ち、未知名前付き
  // 引数は ... へ呑み込まれる（diff(1:3, .__bogus__ = 1) は正常）。
  // 従来は unused で停止し、引数だけの呼び出しでも文言がずれていた。
  const b = bindArgs(ctx, ["x", "lag", "differences"], { dots: true });
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
  // CONV-R9-R：diff はリストを変換せず要素同士の引き算で止まるため、
  // 実 R では "non-numeric argument to binary operator"（実 R 4.3.3
  // 実測）。従来は numVec の汎用文言になっていた。
  if (H.isList(x)) fail(ctx, "non-numeric argument to binary operator");
  // FIX53-R（D-R10-3）：diff(NULL) は NULL（実 R 4.3.3 実測）。
  if (x === null) return null;
  const rawEls = H.vec(x);
  if (rawEls.some((v) => typeof v === "string"))
    fail(ctx, "non-numeric argument to binary operator");
  const { els } = numVec(ctx, x);
  const lag = b.has("lag") ? asScalarNum(ctx, b.val("lag"), "lag") : 1;
  const differences = b.has("differences")
    ? asScalarNum(ctx, b.val("differences"), "differences")
    : 1;
  if (!Number.isInteger(lag) || lag < 1)
    fail(ctx, "'lag' must be a non-negative integer");
  if (!Number.isInteger(differences) || differences < 1)
    fail(ctx, "'differences' must be a non-negative integer");
  // FIX53-R（D-R10-3）：行列入力は列ごとに差分を取り、行列のまま返す
  // （実 R 4.3.3 実測：diff(matrix(c(1,10,2,20),2)) は 1x2 行列
  // c(9, 18)）。従来は平坦化して列境界をまたぐ差分を捏造していた。
  if (H.isMat(x) && x.dim.length === 2) {
    const [nr, nc] = x.dim;
    const [rn, cn] = H.matDimnames(x);
    const cols = [];
    let newNr = nr;
    for (let j = 0; j < nc; j++) {
      let col = Array.from({ length: nr }, (_, i) => els[j * nr + i]);
      for (let d = 0; d < differences; d++) {
        const nxt = [];
        for (let i = lag; i < col.length; i++) {
          const u = col[i], w = col[i - lag];
          nxt.push(H.isNA(u) || H.isNA(w) ? H.NA : u - w);
        }
        col = nxt;
      }
      newNr = col.length;
      cols.push(col);
    }
    const flat = [];
    for (const col of cols) flat.push(...col);
    const newRn = rn ? rn.slice(lag * differences) : null;
    return H.matOf(flat, [newNr, nc], [newRn, cn]);
  }
  let cur = els;
  let names = H.namesOf(x);
  for (let d = 0; d < differences; d++) {
    const nxt = [];
    for (let i = lag; i < cur.length; i++) {
      const u = cur[i];
      const w = cur[i - lag];
      nxt.push(H.isNA(u) || H.isNA(w) ? H.NA : u - w);
    }
    cur = nxt;
    if (names) names = names.slice(lag);
  }
  // バッチ74（R-MATCHARG-R31-02）：空結果でも入力の型を保持（diff(character(0)) 等）。
  if (!cur.length && Array.isArray(x) && x.ctype) cur.ctype = x.ctype;
  return H.withNames(cur, names);
}
function pExtreme(kind) {
  // pmax／pmin（.int は名前属性を落とす）。実 R 4.3.3 実測：character も可、
  // 名前は第1引数から、na.rm=TRUE でも全て欠損なら NA。
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, [], { dots: true, nameOnly: ["na.rm"] });
    const naRm = b.has("na.rm") ? asLogical(ctx, b.val("na.rm"), "na.rm") : false;
    // CONV-R8-R：リスト引数がある場合、実 R 4.3.3 の pmax／pmin は
    // リストを返す（要素ごとの勝者を元の要素のまま返す。実測：
    // pmax(list(1, 5), 3) は list(3, 5)、pmin("1",
    // list(numeric(0))) は list("1")）。従来は vec() でリストを
    // 1要素に潰し、NaN 捏造や内部エラーになっていた。規則：
    // ・リスト引数が2つ以上 → "comparison of these types is not
    //   implemented"（実測：pmax(list(1), list(2))）。
    // ・原子側に NA が含まれると同じエラー（実測：pmax(list(1),
    //   NA)、pmax(c(NA, NA), list(1, NA))）。
    // ・長さ2以上の要素 → "'list' object cannot be coerced to
    //   type 'double'"（実測：pmin(list(c(1, 2)), 1)）。
    // ・長さ0の引数があれば空リスト。長さ0の要素は、共通型が
    //   character なら非空の勝者、それ以外では空要素自体が残る
    //   （実測：pmax(list(numeric(0)), 1) は list(numeric(0))、
    //   pmin(list(numeric(0)), "a") は list("a")）。
    // ・NA 要素は [NA] として残る（na.rm=TRUE では候補から除く）。
    const dotVals = b.dots.map((d) => d.value);
    // FIX58-R（R15-02）：実 R 4.3.3 の pmax／pmin 群はデータ引数
    // が1つも無いと "no arguments" で停止する（pmax() および
    // pmax(na.rm = TRUE) で実測。従来は numeric(0) を捏造して
    // いた）。未知名前付き引数は ... のデータとして数える。
    if (!dotVals.length) fail(ctx, "no arguments");
    if (dotVals.some((v) => H.isList(v))) {
      if (dotVals.some((v) => isDf(v)))
        fail(ctx, "データフレームはこの関数の対象外です");
      const listArgs = dotVals.filter((v) => H.isList(v));
      if (listArgs.length >= 2)
        fail(ctx, "comparison of these types is not implemented");
      const elemSets = dotVals.map((v) =>
        v === null
          ? []
          : H.isList(v)
            ? v.items
            : H.vec(v).map((e) => [e]),
      );
      if (elemSets.some((s) => !s.length)) return H.listOf([], null);
      const atomicHasNA = dotVals.some(
        (v) =>
          v !== null &&
          !H.isList(v) &&
          !isDf(v) &&
          H.vec(v).some((e) => H.isNA(e)),
      );
      if (atomicHasNA)
        fail(ctx, "comparison of these types is not implemented");
      const nL = Math.max(...elemSets.map((s) => s.length));
      const scalarOf = (item) => {
        // 比較用スカラー：入れ子リストは先頭要素まで降りる。
        let cur = item;
        for (;;) {
          if (cur === null) return { empty: true };
          if (H.isList(cur)) {
            if (!cur.items.length) return { empty: true };
            cur = cur.items[0];
            continue;
          }
          if (Array.isArray(cur)) {
            if (!cur.length) return { empty: true };
            if (cur.length > 1)
              fail(ctx, "'list' object cannot be coerced to type 'double'");
            cur = cur[0];
            continue;
          }
          return { value: cur };
        }
      };
      const items = [];
      for (let i = 0; i < nL; i++) {
        const cands = elemSets.map((s, ai) => ({
          item: s[i % s.length],
          fromList: H.isList(dotVals[ai]),
        }));
        const sc = cands.map((c) => ({ ...c, sc: scalarOf(c.item) }));
        const emptyCand = sc.find((c) => c.sc.empty);
        if (emptyCand) {
          const nonEmpty = sc.filter((c) => !c.sc.empty);
          const charWin = nonEmpty.some(
            (c) => typeof c.sc.value === "string",
          );
          items.push(charWin ? nonEmpty[0].item : emptyCand.item);
          continue;
        }
        let pool = sc;
        if (naRm)
          pool = sc.filter((c) => !H.isNA(c.sc.value));
        if (!pool.length) {
          items.push([H.NA]);
          continue;
        }
        if (pool.some((c) => H.isNA(c.sc.value))) {
          items.push([H.NA]);
          continue;
        }
        if (pool.some((c) => H.isCxEl(c.sc.value)))
          fail(ctx, "comparison of these types is not implemented");
        const isChar = pool.some((c) => typeof c.sc.value === "string");
        const key = (v) =>
          isChar
            ? typeof v === "string"
              ? v
              : typeof v === "boolean"
                ? v
                  ? "TRUE"
                  : "FALSE"
                : H.formatRNum(v)
            : typeof v === "boolean"
              ? v
                ? 1
                : 0
              : v;
        let best = pool[0];
        for (const c of pool.slice(1)) {
          const better = kind.startsWith("pmax")
            ? key(c.sc.value) > key(best.sc.value)
            : key(c.sc.value) < key(best.sc.value);
          if (better) best = c;
        }
        items.push(best.item);
      }
      return H.listOf(items, null);
    }
    const vecs = [];
    for (const d of b.dots) {
      if (d.value === null) {
        vecs.push([]);
        continue;
      }
      if (isDf(d.value)) fail(ctx, "データフレームはこの関数の対象外です");
      vecs.push(H.vec(d.value));
    }
    if (!vecs.length) return [];
    const n = Math.max(...vecs.map((v) => v.length));
    if (vecs.some((v) => !v.length)) return [];
    for (const v of vecs)
      if (n % v.length !== 0)
        warn(
          ctx,
          "長いオブジェクトの長さが短いオブジェクトの長さの倍数になっていません（longer object length is not a multiple of shorter object length）",
        );
    const flatAll = vecs.flat();
    const isChar = flatAll.some((v) => typeof v === "string");
    const conv = (v) =>
      H.isNA(v)
        ? H.NA
        : isChar
          ? typeof v === "string"
            ? v
            : typeof v === "boolean"
              ? v
                ? "TRUE"
                : "FALSE"
              : H.formatRNum(v)
          : Number(v);
    const out = [];
    for (let i = 0; i < n; i++) {
      const col = vecs.map((v) => conv(v[i % v.length]));
      if (!naRm) {
        if (col.some((v) => H.isNA(v))) {
          out.push(H.NA);
          continue;
        }
        if (!isChar && col.some((v) => H.isNaNVal(v))) {
          out.push(NaN);
          continue;
        }
      }
      const pool = naRm
        ? col.filter((v) => !H.isNA(v) && !H.isNaNVal(v))
        : col;
      if (!pool.length) {
        out.push(col.some((v) => H.isNA(v)) ? H.NA : NaN);
        continue;
      }
      out.push(
        pool.reduce((p, q) =>
          kind.startsWith("pmax") ? (q > p ? q : p) : q < p ? q : p,
        ),
      );
    }
    if (kind.endsWith(".int")) return out;
    const first = b.dots.find((d) => d.value !== null)?.value;
    const fn = first !== undefined ? H.namesOf(first) : null;
    if (fn)
      return H.withNames(
        out,
        Array.from({ length: n }, (_, i) => fn[i % fn.length]),
      );
    return out;
  };
}

// ---- sort／order／rank／rev
function coerceForSort(H, els) {
  return H.coerce(els.slice());
}
function cmpVal(u, w) {
  if (typeof u === "string" && typeof w === "string")
    return u < w ? -1 : u > w ? 1 : 0;
  const a = Number(u);
  const c = Number(w);
  return a < c ? -1 : a > c ? 1 : 0;
}
function parseNaLast(ctx, v, def) {
  if (v === undefined) return def;
  if (v === null) fail(ctx, "argument is of length zero");
  const el = ctx.H.vec(v)[0];
  if (ctx.H.isNA(el)) return null; // NA は「除去」
  return asLogical(ctx, v, "na.last");
}
function sortCore(ctx, x, decreasing, naLast) {
  const H = ctx.H;
  // CONV-A4是正：sort(NULL)／sort.int(NULL) は実 R では NULL を返す
  // （実 R 4.3.3 実測。NULL を空ベクトルに潰すと is.null が FALSE に
  // なり、print も c() と表示されて実 R と食い違う）。
  if (x === null) return null;
  if (isDf(x)) fail(ctx, "cannot xtfrm data frames");
  // CONV-R9-R：リストは実 R では "'x' must be atomic" で停止する。
  // 従来は vec() がリスト全体を1要素として包み、包んだまま返していた
  // （ソートされていない入力がそのまま返る捏造挙動）。
  if (H.isList(x)) fail(ctx, "'x' must be atomic");
  const raw = H.vec(x);
  const els = coerceForSort(H, raw);
  const names = H.namesOf(x);
  const items = els.map((el, i) => ({ el, name: names ? names[i] : null }));
  const missing = items.filter((it) => H.isMissing(it.el));
  const present = items.filter((it) => !H.isMissing(it.el));
  present.sort((p, q) => {
    const c = cmpVal(p.el, q.el);
    return decreasing ? -c : c;
  });
  const ordered =
    naLast === null
      ? present
      : naLast
        ? [...present, ...missing]
        : [...missing, ...present];
  const out = ordered.map((it) => it.el);
  // バッチ73（R-MATCHARG-R30-02）：長さ0の結果でも入力の型を保持
  // する（sort(character(0)) の typeof が "double" に戻っていた）。
  if (!out.length && Array.isArray(x) && x.ctype) out.ctype = x.ctype;
  if (names) return H.withNames(out, ordered.map((it) => it.name));
  return out;
}
// バッチ59（UC-R16-01 裁定・修正）：sort.default の decreasing 検証
// （実 R 4.3.3 実測：論理でない／長さ1でないは "'decreasing' must be
// a length-1 logical vector."、NA は "'decreasing' elements must be
// TRUE or FALSE"）。sort.int は数値を強制変換するが NA と長さ>1 は
// 別の文言で停止する（実測）ため、呼び出し側で文言を切り替える。
function decreasingChecked(ctx, raw, isSortInt) {
  const els = ctx.H.vec(raw);
  if (isSortInt) {
    if (els.length > 1) fail(ctx, "the condition has length > 1");
    if (els.length && ctx.H.isNA(els[0]))
      fail(ctx, "'decreasing' elements must be TRUE or FALSE");
    return asLogical(ctx, raw, "decreasing");
  }
  if (els.length !== 1 || (typeof els[0] !== "boolean" && !ctx.H.isNA(els[0])))
    fail(ctx, "'decreasing' must be a length-1 logical vector.");
  if (ctx.H.isNA(els[0]))
    fail(ctx, "'decreasing' elements must be TRUE or FALSE");
  return els[0];
}
// バッチ69（R-R26-03／04）：match.arg の canonical 規律（バッチ65〜68で
// 他系統へ適用された是正規律と同一。実 R 4.3.3 の match.arg 本体で裁定）：
// (1) NULL は第1候補を返す。(2) 型検査先行：data.frame／list と、
// 文字要素を含まないベクトル（ctype が character の文字型 NA と長さ0は
// 文字型として扱う）は "'arg' must be NULL or a character vector"。
// (3) 長さ>1 は choices 全集合と完全一致（順序どおり）のときだけ第1候補、
// それ以外は "'arg' must be of length 1"。(4) 長さ0・文字型 NA・
// 空文字列・無一致・曖昧な前方一致は "'arg' should be one of ..."。
// 従来の sort 家族／rank の共有イディオムは先頭要素だけを取り
// choices.some(m => m.startsWith(mv)) で検証していたため、NULL を
// 過剰拒否し、長さ>1 を黙認し、rank では空文字列が全候補に一致して
// "average" を捏造していた。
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
function sortHandler(ctx) {
  const b = bindArgs(ctx, ["x", "decreasing"], { dots: true });
  const x = b.req("x");
  const decreasing = b.has("decreasing")
    ? decreasingChecked(ctx, b.val("decreasing"), false)
    : false;
  let naLast = null; // sort の既定は na.last = NA（除去）
  for (const d of b.dots) {
    if (d.name === "na.last") naLast = parseNaLast(ctx, d.value, null);
    else if (d.name === "method") {
      // バッチ69（R-R26-03）：実 R の sort.default は method を match.arg
      // で照合する（canonical 規律へ是正）。
      matchArgCanonical(ctx, d.value, ["auto", "shell", "quick", "radix"]);
    } else if (d.name === null)
      fail(ctx, `unused argument (${ctx.H.show(d.value)})`);
    else fail(ctx, `unused argument (${d.name} = ${ctx.H.show(d.value)})`);
  }
  return sortCore(ctx, x, decreasing, naLast);
}
function sortIntHandler(ctx) {
  const b = bindArgs(ctx, [
    "x",
    "partial",
    "na.last",
    "decreasing",
    "method",
    "index.return",
  ]);
  const x = b.req("x");
  if (b.has("partial") && b.val("partial") !== null)
    fail(
      ctx,
      "sort.int の partial（部分ソート）は説明に対応していません",
    );
  if (
    b.has("index.return") &&
    asLogical(ctx, b.val("index.return"), "index.return")
  )
    fail(
      ctx,
      "sort.int の index.return = TRUE はリストを返すため説明に対応していません",
    );
  if (b.has("method")) {
    // バッチ69（R-R26-03）：sort.int も match.arg 規律（canonical 化）。
    matchArgCanonical(ctx, b.val("method"), ["auto", "shell", "quick", "radix"]);
  }
  const decreasing = b.has("decreasing")
    ? decreasingChecked(ctx, b.val("decreasing"), true)
    : false;
  const naLast = b.has("na.last")
    ? parseNaLast(ctx, b.val("na.last"), null)
    : null;
  return sortCore(ctx, x, decreasing, naLast);
}
function orderCore(ctx, keysRaw, decreasingArr, naLast) {
  const H = ctx.H;
  const keys = keysRaw.map((k) => coerceForSort(H, k));
  const n = keys.length ? keys[0].length : 0;
  const idx = Array.from({ length: n }, (_, i) => i);
  const isMiss = (i) => keys.some((k) => H.isMissing(k[i]));
  const present = idx.filter((i) => !isMiss(i));
  const missing = idx.filter((i) => isMiss(i));
  present.sort((i, j) => {
    for (let k = 0; k < keys.length; k++) {
      const c = cmpVal(keys[k][i], keys[k][j]);
      if (c !== 0) return decreasingArr[k] ? -c : c;
    }
    return 0;
  });
  const ordered =
    naLast === null
      ? present
      : naLast
        ? [...present, ...missing]
        : [...missing, ...present];
  return ordered.map((i) => i + 1);
}
function parseDecreasing(ctx, b, nKeys) {
  if (!b.has("decreasing")) return Array(nKeys).fill(false);
  const raw = b.val("decreasing");
  const els = raw === null ? [] : ctx.H.vec(raw);
  if (!els.length) fail(ctx, "argument is of length zero");
  return Array.from({ length: nKeys }, (_, i) =>
    asLogical(ctx, els[i % els.length], "decreasing"),
  );
}
function orderHandler(isSortList) {
  return (ctx) => {
    const H = ctx.H;
    const b = isSortList
      ? bindArgs(ctx, ["x", "partial", "na.last", "decreasing", "method"])
      : bindArgs(ctx, [], { dots: true, nameOnly: ["na.last", "decreasing", "method"] });
    let keysRaw;
    let naLastRaw;
    let decB = b;
    if (isSortList) {
      if (b.has("partial") && b.val("partial") !== null)
        fail(ctx, "sort.list の partial（部分ソート）は説明に対応していません");
      const x = b.req("x");
      if (isDf(x)) fail(ctx, "cannot xtfrm data frames");
      // CONV-A4是正：sort.list(NULL) は実 R ではエラー
      // （"argument 1 is not a vector"、実 R 4.3.3 実測）。
      if (x === null) fail(ctx, "argument 1 is not a vector");
      // CONV-R9-R：sort.list のリスト入力は実 R の2行文言で停止する
      // （実 R 4.3.3 実測）。従来は包んだリストをそのまま返していた。
      if (H.isList(x))
        fail(
          ctx,
          "'x' must be atomic for 'sort.list', method \"shell\" and \"quick\"\nHave you called 'sort' on a list?",
        );
      keysRaw = [H.vec(x)];
      naLastRaw = b.has("na.last") ? b.val("na.last") : undefined;
    } else {
      keysRaw = b.dots
        .filter((d) => d.name === null || !["na.last", "decreasing", "method"].includes(d.name))
        .map((d, i) => {
          // CONV-A4是正：order のデータ引数が NULL の場合は実 R では
          // エラー（"argument N is not a vector"、N はデータ引数の
          // 位置。実 R 4.3.3 実測）。空ベクトルとして扱うと
          // order(NULL) が無言で空を返し、混在時は誤った
          // "argument lengths differ" になっていた。
          if (d.value === null) fail(ctx, `argument ${i + 1} is not a vector`);
          if (isDf(d.value)) fail(ctx, "cannot xtfrm data frames");
          // CONV-R9-R：order のリストキーは実 R の内部文言で停止する
          // （実 R 4.3.3 実測）。従来は包んだリストを長さ1のキーとして
          // 順序を捏造していた。
          if (H.isList(d.value))
            fail(ctx, "unimplemented type 'list' in 'orderVector1'");
          return H.vec(d.value);
        });
      // 名前付きのデータ引数もキーになる（order(a = ...) の名前は無視される）。
      naLastRaw = b.has("na.last") ? b.val("na.last") : undefined;
    }
    if (b.has("method")) {
      // A4-R是正：method の候補は関数で異なる（実 R 4.3.3 実測＋公式
      // ?sort.list／?order）。sort.list は "quick" を含む4候補
      // （auto／shell／quick／radix）で、order は "quick" を含まない
      // 3候補（order(..., method="quick") は実 R でもエラー）。
      // 従来は共有ハンドラが3候補に統一していたため、sort.list の
      // method="quick"（公式ヘルプの example の形）が誤って止まっていた。
      const choices = isSortList
        ? ["auto", "shell", "quick", "radix"]
        : ["auto", "shell", "radix"];
      // バッチ69（R-R26-03）：order／sort.list も match.arg 規律
      // （canonical 化。候補集合の関数別差異は従来どおり維持）。
      matchArgCanonical(ctx, b.val("method"), choices);
    }
    const lens = keysRaw.map((k) => k.length);
    if (lens.length && !lens.every((l) => l === lens[0]))
      fail(ctx, "argument lengths differ");
    const naLast =
      naLastRaw === undefined
        ? true
        : parseNaLast(ctx, naLastRaw, true);
    const decreasingArr = parseDecreasing(ctx, decB, Math.max(keysRaw.length, 1));
    // CONV-A4是正：order() はデータ引数が無い場合、実 R では NULL を
    // 返す（実 R 4.3.3 実測。空ベクトルではない）。
    if (!keysRaw.length) return null;
    return orderCore(ctx, keysRaw, decreasingArr, naLast);
  };
}
function rankHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "na.last", "ties.method"]);
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "cannot xtfrm data frames");
  // CONV-R9-R：rank のリスト入力は実 R の内部文言で停止する
  // （実 R 4.3.3 実測）。従来は包んだリストに順位1を捏造していた。
  if (H.isList(x)) fail(ctx, "unimplemented type 'list' in 'greater'");
  const raw = x === null ? [] : H.vec(x);
  const els = coerceForSort(H, raw);
  const names = H.namesOf(x);
  let ties = "average";
  if (b.has("ties.method")) {
    // バッチ69（R-R26-04）：rank 本体は ties.method を match.arg で
    // 照合する（canonical 化。従来は空文字列が全候補に前方一致して
    // "average" を捏造し、NULL を過剰拒否していた）。
    ties = matchArgCanonical(ctx, b.val("ties.method"), [
      "average",
      "first",
      "last",
      "random",
      "max",
      "min",
    ]);
    if (ties === "random")
      fail(
        ctx,
        "rank の ties.method = \"random\" は乱数を使うため説明に対応していません",
      );
  }
  let naMode = "true";
  if (b.has("na.last")) {
    const nv = b.val("na.last");
    if (nv !== null && H.vec(nv).length === 1 && H.isNA(H.vec(nv)[0]))
      naMode = "na";
    else if (
      nv !== null &&
      typeof H.vec(nv)[0] === "string" &&
      H.vec(nv)[0] === "keep"
    )
      naMode = "keep";
    else naMode = asLogical(ctx, nv, "na.last") ? "true" : "false";
  }
  const missIdx = [];
  const presIdx = [];
  els.forEach((el, i) => (H.isMissing(el) ? missIdx : presIdx).push(i));
  const sorted = [...presIdx].sort((i, j) => cmpVal(els[i], els[j]));
  const ranks = new Array(els.length).fill(null);
  let p = 0;
  while (p < sorted.length) {
    let q = p;
    while (q + 1 < sorted.length && cmpVal(els[sorted[q + 1]], els[sorted[p]]) === 0)
      q++;
    const group = sorted.slice(p, q + 1);
    if (ties === "average") {
      const avg = (p + 1 + (q + 1)) / 2;
      group.forEach((i) => (ranks[i] = avg));
    } else if (ties === "max") group.forEach((i) => (ranks[i] = q + 1));
    else if (ties === "min") group.forEach((i) => (ranks[i] = p + 1));
    else if (ties === "first")
      group.forEach((idx, j) => (ranks[idx] = p + 1 + j));
    else group.forEach((idx, j) => (ranks[idx] = q + 1 - j)); // last
    p = q + 1;
  }
  const nPres = presIdx.length;
  if (naMode === "false")
    presIdx.forEach((i) => (ranks[i] += missIdx.length));
  if (naMode === "true")
    missIdx.forEach((idx, j) => (ranks[idx] = nPres + j + 1));
  if (naMode === "false")
    missIdx.forEach((idx, j) => (ranks[idx] = j + 1));
  if (naMode === "keep") missIdx.forEach((idx) => (ranks[idx] = H.NA));
  if (naMode === "na") {
    const keepIdx = presIdx;
    const out = keepIdx.map((i) => ranks[i]);
    if (names) return H.withNames(out, keepIdx.map((i) => names[i]));
    return out;
  }
  const out = ranks.map((r) => (r === null ? H.NA : r));
  if (names) return H.withNames(out, names.slice());
  return out;
}
function revHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "rev はデータフレームに対応していません");
  if (x === null) return null;
  // CONV-R9-R：リストは要素を逆順にして返す（実 R の rev.default は
  // リストにも働く）。従来は vec() がリスト全体を1要素として包み、
  // 包んだまま返していた。
  if (H.isList(x)) {
    const items = x.items.slice().reverse();
    const names = H.listNames(x);
    return H.listOf(items, names ? names.slice().reverse() : undefined);
  }
  const els = H.vec(x).slice().reverse();
  // バッチ73（R-MATCHARG-R30-02）：長さ0の結果でも入力の型を保持
  // する（rev(logical(0)) の typeof が "double" に戻っていた）。
  if (!els.length && Array.isArray(x) && x.ctype) els.ctype = x.ctype;
  const names = H.namesOf(x);
  if (names) return H.withNames(els, names.slice().reverse());
  return els;
}

// ---- unique／duplicated（照合キーは基礎層 %in% と同じ規則：NA と NaN は別物）
function matchKey(H, v) {
  if (H.isNA(v)) return " NA";
  if (H.isNaNVal(v)) return " NaN";
  if (typeof v === "string") return "s:" + v;
  if (typeof v === "boolean") return "b:" + v;
  // CONV-R6-RJS：複素数要素のキーが欠落しており、全ての複素数が
  // 同一キー（"n:[object Object]"）に潰れていた（match(TRUE, 0i) が
  // 一致、duplicated(c(1i, 2i)) が重複扱い等の誤照合）。実部・虚部
  // の組で照合する。NaN 部を持つ複素数は部のパターン込みで照合
  // する（実 R 4.3.3 実測：complex(real=NaN, imaginary=0) 同士は
  // 一致し、虚部だけ NaN のものとは一致しない）。
  if (H.isCxEl(v))
    return (
      "x:" +
      (H.isNA(v.re) ? "NA" : v.re) +
      "," +
      (H.isNA(v.im) ? "NA" : v.im)
    );
  return "n:" + v;
}
function incompSet(ctx, b, els) {
  const H = ctx.H;
  if (!b.has("incomparables")) return null;
  const raw = b.val("incomparables");
  if (raw === false) return null;
  if (isDf(raw))
    fail(ctx, "incomparables にデータフレームは指定できません");
  const incEls = raw === null ? [] : H.vec(raw);
  const joined = H.coerce([...els, ...incEls]);
  return new Set(joined.slice(els.length).map((v) => matchKey(H, v)));
}
function dupFlags(ctx, b, x, fromLast) {
  const H = ctx.H;
  if (isDf(x))
    fail(ctx, "データフレームの行単位の重複判定は説明に対応していません");
  // CONV-R6-RJS：リストは要素記述子の厳密キーで判定する（実 R 4.3.3
  // 実測：リスト内の 1 と "1" は型が違うため重複でない。NA 同士・
  // ベクトル要素同士・NULL 要素同士は重複）。従来は vec() がリスト
  // 全体を1要素として扱い、常に長さ1の判定になっていた。
  if (H.isList(x)) {
    const els = H.valueEls(x);
    let inc = null;
    if (b.has("incomparables")) {
      const rawInc = b.val("incomparables");
      if (rawInc !== false && rawInc !== null && rawInc !== undefined)
        inc = new Set(
          H.valueEls(rawInc).map((e) => H.strictKeyOf(e.desc)),
        );
    }
    const keys = els.map((e) => H.strictKeyOf(e.desc));
    const flags = new Array(els.length).fill(false);
    const seen = new Set();
    const order = fromLast ? [...els.keys()].reverse() : [...els.keys()];
    for (const i of order) {
      if (inc && inc.has(keys[i])) continue;
      if (seen.has(keys[i])) flags[i] = true;
      else seen.add(keys[i]);
    }
    return { flags, els, raw: x.items };
  }
  const raw = x === null ? [] : H.vec(x);
  const els = H.coerce(raw.slice());
  const inc = incompSet(ctx, b, els);
  const keys = els.map((v) => matchKey(H, v));
  const flags = new Array(els.length).fill(false);
  const seen = new Set();
  const order = fromLast
    ? [...els.keys()].reverse()
    : [...els.keys()];
  for (const i of order) {
    if (inc && inc.has(keys[i])) continue;
    if (seen.has(keys[i])) flags[i] = true;
    else seen.add(keys[i]);
  }
  return { flags, els, raw };
}
// FIX53-R（D-R10-3）：行列の行キー（unique.matrix／duplicated.matrix の
// 行単位判定用）。要素は matchKey で型込みにキー化する。
function matRowKeys(H, x) {
  const [nr, nc] = x.dim;
  const els = H.coerce(H.vec(x).slice());
  const keys = [];
  for (let i = 0; i < nr; i++) {
    const parts = [];
    for (let j = 0; j < nc; j++) parts.push(matchKey(H, els[j * nr + i]));
    keys.push(parts.join("\u0001"));
  }
  return keys;
}
function uniqueHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "incomparables"], { dots: true });
  const x = b.req("x");
  // CONV-R8-R：unique(NULL) は NULL（実 R 4.3.3 実測）。従来は
  // 空ベクトルを返し、is.null で区別がついていた。
  if (x === null) return null;
  // FIX53-R（D-R10-3）：行列は行単位で重複を除く（unique.matrix）。
  if (H.isMat(x) && x.dim.length === 2) {
    const [nr, nc] = x.dim;
    const [rn, cn] = H.matDimnames(x);
    const keys = matRowKeys(H, x);
    const seen = new Set();
    const keptRows = [];
    keys.forEach((k, i) => { if (!seen.has(k)) { seen.add(k); keptRows.push(i); } });
    const flat = H.vec(x);
    const out = [];
    for (let j = 0; j < nc; j++) for (const i of keptRows) out.push(flat[j * nr + i]);
    return H.matOf(out, [keptRows.length, nc], [rn ? keptRows.map((i) => rn[i]) : null, cn]);
  }
  const { flags, raw } = dupFlags(ctx, b, x, false);
  // CONV-R6-RJS：リストの unique は残した要素のリストを返す。
  if (H.isList(x)) {
    const names = H.listNames(x);
    const out = [];
    const outNames = [];
    raw.forEach((el, i) => {
      if (!flags[i]) {
        out.push(el);
        outNames.push(names ? names[i] : null);
      }
    });
    return H.listOf(out, names ? outNames : null);
  }
  const names = H.namesOf(x);
  const out = [];
  const outNames = [];
  raw.forEach((el, i) => {
    if (!flags[i]) {
      out.push(el);
      outNames.push(names ? names[i] : null);
    }
  });
  // バッチ73（R-MATCHARG-R30-02）：長さ0の結果でも入力の型を保持
  // する（unique(character(0)) の typeof が "double" に戻っていた）。
  if (!out.length && Array.isArray(raw) && raw.ctype) out.ctype = raw.ctype;
  if (names) return H.withNames(out, outNames);
  return out;
}
function duplicatedHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "incomparables", "fromLast"], { dots: true });
  const x = b.req("x");
  const fromLast = b.has("fromLast")
    ? asLogical(ctx, b.val("fromLast"), "fromLast")
    : false;
  // FIX53-R（D-R10-3）：行列は行単位の重複判定（duplicated.matrix）。
  if (H.isMat(x) && x.dim.length === 2) {
    const keys = matRowKeys(H, x);
    const flags = new Array(keys.length).fill(false);
    const seen = new Set();
    const order = fromLast ? [...keys.keys()].reverse() : [...keys.keys()];
    for (const i of order) {
      if (seen.has(keys[i])) flags[i] = true;
      else seen.add(keys[i]);
    }
    // バッチ76（F1-R-MATCHARG-02）：0行の空結果でも logical を保持。
    if (!flags.length) flags.ctype = "logical";
    return flags;
  }
  const { flags } = dupFlags(ctx, b, x, fromLast);
  const names = H.namesOf(x);
  const res = names ? H.withNames(flags, names.slice()) : flags;
  // バッチ76（F1-R-MATCHARG-02）：duplicated の結果は入力型によらず
  // 常に logical（実 R 4.3.3 実測：duplicated(character(0))／
  // duplicated(logical(0))／duplicated(numeric(0)) は全て logical(0)）。
  // 従来は空結果に型マーカーが無く typeof が "double" に落ちていた。
  if (Array.isArray(res) && !res.length) res.ctype = "logical";
  return res;
}
function anyDuplicatedHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "incomparables", "fromLast"], { dots: true });
  const x = b.req("x");
  const fromLast = b.has("fromLast")
    ? asLogical(ctx, b.val("fromLast"), "fromLast")
    : false;
  // FIX53-R（D-R10-3）：行列は行単位（anyDuplicated.matrix）。
  if (H.isMat(x) && x.dim.length === 2) {
    const keys = matRowKeys(H, x);
    const seen = new Set();
    if (!fromLast) {
      for (let i = 0; i < keys.length; i++) {
        if (seen.has(keys[i])) return i + 1;
        seen.add(keys[i]);
      }
      return 0;
    }
    for (let i = keys.length - 1; i >= 0; i--) {
      if (seen.has(keys[i])) return i + 1;
      seen.add(keys[i]);
    }
    return 0;
  }
  const { flags } = dupFlags(ctx, b, x, fromLast);
  if (!fromLast) {
    const i = flags.indexOf(true);
    return i < 0 ? 0 : i + 1;
  }
  for (let i = flags.length - 1; i >= 0; i--) if (flags[i]) return i + 1;
  return 0;
}

// ---- which 系
function whichHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "arr.ind", "useNames"]);
  const x = b.req("x");
  if (
    b.has("arr.ind") &&
    asLogical(ctx, b.val("arr.ind"), "arr.ind")
  )
    fail(
      ctx,
      "which の arr.ind = TRUE は行列の添字を返すため説明に対応していません",
    );
  if (isDf(x)) fail(ctx, "argument to 'which' is not logical");
  // FIX53-R（D-R10-7c）：which(NULL) は実 R 4.3.3 どおり型エラー。
  if (x === null) fail(ctx, "argument to 'which' is not logical");
  const els = H.vec(x);
  const names = H.namesOf(x);
  const out = [];
  const outNames = [];
  els.forEach((el, i) => {
    if (H.isNA(el)) return;
    if (typeof el !== "boolean")
      fail(ctx, "argument to 'which' is not logical");
    if (el) {
      out.push(i + 1);
      outNames.push(names ? names[i] : null);
    }
  });
  // 実 R 4.3.3 実測：useNames=FALSE でも名前は引き継がれた。
  if (names) return H.withNames(out, outNames);
  return out;
}
function whichExtreme(kind) {
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, ["x"]);
    const x = b.req("x");
    if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
    const { els, coercedNA } = numVec(ctx, x, { coerceStrings: true });
    if (coercedNA)
      warn(ctx, "変換によりNAが生成されました（NAs introduced by coercion）");
    let best = -1;
    els.forEach((el, i) => {
      if (H.isNA(el) || H.isNaNVal(el)) return;
      if (
        best < 0 ||
        (kind === "min" ? el < els[best] : el > els[best])
      )
        best = i;
    });
    if (best < 0) return [];
    const names = H.namesOf(x);
    if (names) return H.withNames([best + 1], [names[best]]);
    return best + 1;
  };
}

// ---- match（%in% と同じ照合規則。演算子 %in% は基礎層で実装済み）
function matchHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "table", "nomatch", "incomparables"]);
  const x = b.req("x");
  const table = b.req("table");
  if (isDf(x) || isDf(table))
    fail(ctx, "match はデータフレームに対応していません");
  // CONV-R6-RJS：リストが絡む場合は要素記述子で照合する（規則は
  // index.js の elDescOf のコメント参照。実 R 4.3.3 実測）。従来は
  // vec() がリスト全体を1要素として扱い、全て nomatch になっていた。
  if (H.isList(x) || H.isList(table)) {
    let nomatch = H.NA;
    if (b.has("nomatch")) {
      const nv = b.val("nomatch");
      const els = nv === null ? [] : H.vec(nv);
      if (els.length) nomatch = els[0];
    }
    const tKeys = new Map();
    H.valueEls(table).forEach((t, i) => {
      for (const k of H.matchKeysOf(t.desc))
        if (!tKeys.has(k)) tKeys.set(k, i + 1);
    });
    let incKeys = null;
    if (b.has("incomparables") && b.val("incomparables") !== null) {
      incKeys = new Set();
      for (const e of H.valueEls(b.val("incomparables")))
        for (const k of H.matchKeysOf(e.desc)) incKeys.add(k);
    }
    return H.valueEls(x).map((e) => {
      const ks = H.matchKeysOf(e.desc);
      if (incKeys && ks.some((k) => incKeys.has(k))) return nomatch;
      for (const k of ks) if (tKeys.has(k)) return tKeys.get(k);
      return nomatch;
    });
  }
  const xEls = x === null ? [] : H.vec(x);
  const tEls = table === null ? [] : H.vec(table);
  let nomatch = H.NA;
  if (b.has("nomatch")) {
    const nv = b.val("nomatch");
    const els = nv === null ? [] : H.vec(nv);
    if (els.length) nomatch = els[0];
  }
  let inc = null;
  if (b.has("incomparables") && b.val("incomparables") !== null) {
    const incEls = H.vec(b.val("incomparables"));
    const joined = H.coerce([...xEls, ...tEls, ...incEls]);
    inc = new Set(
      joined.slice(xEls.length + tEls.length).map((v) => matchKey(H, v)),
    );
    const jx = joined.slice(0, xEls.length);
    const jt = joined.slice(xEls.length, xEls.length + tEls.length);
    return matchCore(H, jx, jt, nomatch, inc);
  }
  const joined = H.coerce([...xEls, ...tEls]);
  return matchCore(
    H,
    joined.slice(0, xEls.length),
    joined.slice(xEls.length),
    nomatch,
    inc,
  );
}
function matchCore(H, xEls, tEls, nomatch, inc) {
  const tableMap = new Map();
  tEls.forEach((v, i) => {
    const k = matchKey(H, v);
    if (inc && inc.has(k)) return;
    if (!tableMap.has(k)) tableMap.set(k, i + 1);
  });
  return xEls.map((v) => {
    const k = matchKey(H, v);
    if (inc && inc.has(k)) return nomatch;
    return tableMap.has(k) ? tableMap.get(k) : nomatch;
  });
}

// ---- findInterval
function findIntervalHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, [
    "x",
    "vec",
    "rightmost.closed",
    "all.inside",
    "left.open",
    "checkSorted",
    "checkNA",
  ]);
  // FIX58-R（R15-06）：実 R 4.3.3 の findInterval 本体は vec を
  // x より先に強制する（findInterval()／findInterval(1) とも
  // "vec" の missing。vec 指定時は x が名指される）。
  const vecRaw = b.req("vec");
  const xRaw = b.req("x");
  if (isDf(xRaw) || isDf(vecRaw))
    fail(ctx, "findInterval はデータフレームに対応していません");
  const xc = numVec(ctx, xRaw, { coerceStrings: true });
  const vc = numVec(ctx, vecRaw, { coerceStrings: true });
  if (xc.coercedNA || vc.coercedNA)
    warn(ctx, "変換によりNAが生成されました（NAs introduced by coercion）");
  const xs = xc.els;
  const vs = vc.els;
  const rightmost = b.has("rightmost.closed")
    ? asLogical(ctx, b.val("rightmost.closed"), "rightmost.closed")
    : false;
  const allInside = b.has("all.inside")
    ? asLogical(ctx, b.val("all.inside"), "all.inside")
    : false;
  const leftOpen = b.has("left.open")
    ? asLogical(ctx, b.val("left.open"), "left.open")
    : false;
  const checkSorted = b.has("checkSorted")
    ? asLogical(ctx, b.val("checkSorted"), "checkSorted")
    : true;
  // FIX53-R（D-R10-7a）：checkNA（R 4.4+ 引数）を実際に効かせる。
  // 既定 TRUE では vec の NA を検査して停止し、FALSE では NA を
  // 区間境界として数えない（従来は束縛だけして黙殺していた）。
  const checkNA = b.has("checkNA")
    ? asLogical(ctx, b.val("checkNA"), "checkNA")
    : true;
  // バッチ60（UC-R17-02 個別裁定）：実 R 4.3.3 の findInterval の
  // vec 検査は is.unsorted(vec) の同一性判定で、長さ1以下の vec は
  // NA でも FALSE（＝合格）になる（findInterval(c(1, 2, 3), NA)
  // は c(0, 0, 0)。実測）。長さ2以上で NA を含む場合は従来どおり
  // 停止する（is.unsorted が NA を返すため）。
  if (checkNA && vs.length > 1 && vs.some((v) => H.isNA(v) || H.isNaNVal(v)))
    fail(ctx, "'vec' must be sorted non-decreasingly and not contain NAs");
  if (!checkNA) {
    const kept = vs.filter((v) => !H.isNA(v) && !H.isNaNVal(v));
    vs.length = 0;
    vs.push(...kept);
  }
  if (checkSorted) {
    if (vs.length > 1 && vs.some((v) => H.isNA(v) || H.isNaNVal(v)))
      fail(ctx, "'vec' must be sorted non-decreasingly and not contain NAs");
    for (let i = 1; i < vs.length; i++)
      if (vs[i] < vs[i - 1])
        fail(ctx, "'vec' must be sorted non-decreasingly and not contain NAs");
  }
  if (allInside && vs.length < 2)
    fail(
      ctx,
      "findInterval の all.inside = TRUE は区間が1つ以上ある vec でのみ使えます",
    );
  const N = vs.length;
  const out = xs.map((v) => {
    if (H.isNA(v) || H.isNaNVal(v)) return H.NA;
    let idx;
    if (!leftOpen) {
      idx = vs.filter((t) => t <= v).length;
      if (rightmost && N >= 1 && v === vs[N - 1]) idx = N - 1;
    } else {
      idx = vs.filter((t) => t < v).length;
      if (rightmost && N >= 1 && v === vs[0]) idx = Math.max(idx, 1);
    }
    if (allInside) idx = Math.min(Math.max(idx, 1), N - 1);
    return idx;
  });
  const names = H.namesOf(xRaw);
  if (names) return H.withNames(out, names.slice());
  return out;
}

// ---- seq 系
function seqAlongHandler(ctx) {
  const H = ctx.H;
  // FIX58-R（R15-05）：seq_along も primitive の個数検査が最優先
  // （実 R 4.3.3：seq_along(1, 2) は arity 文言）。
  if (ctx.args.length !== 1)
    fail(ctx, `${ctx.args.length} arguments passed to 'seq_along' which requires 1`);
  // FIX55-R（R-R12-01(a)）：seq_along は primitive で仮引数名は
  // along.with。x という名前は実 R では supplied argument name
  // エラーになる（seq_along(x = 1:3) → does not match 'along.with'）。
  const badSA = ctx.args.find((a) => a.argName && a.argName !== "along.with");
  const boundSA = ctx.args.some((a) => !a.argName || a.argName === "along.with");
  if (badSA && !boundSA)
    fail(ctx, `supplied argument name '${badSA.argName}' does not match 'along.with'`);
  const b = bindArgs(ctx, ["along.with"]);
  const x = b.req("along.with");
  const n =
    x === null
      ? 0
      : isDf(x)
        ? Object.keys(x.columns).length
        : H.vec(x).length;
  return Array.from({ length: n }, (_, i) => i + 1);
}
function sequenceHandler(ctx) {
  const H = ctx.H;
  // FIX55-R（R-R12-01(c)）：実 R の sequence は ... を持ち、未知
  // 名前付き引数は ... へ呑み込まれて nvec の missing が報告される。
  const b = bindArgs(ctx, ["nvec", "from", "by"], { dots: true });
  const nvec = b.req("nvec");
  if (isDf(nvec)) fail(ctx, "sequence はデータフレームに対応していません");
  const lens = (nvec === null ? [] : H.vec(nvec)).map((el) => {
    if (H.isNA(el) || H.isNaNVal(el) || typeof el === "string")
      fail(ctx, "'lengths' must be a vector of non-negative integers");
    const t = Math.trunc(Number(el));
    if (t < 0)
      fail(ctx, "'lengths' must be a vector of non-negative integers");
    return t;
  });
  const fromEls = b.has("from")
    ? numVec(ctx, b.val("from"), { coerceStrings: true }).els
    : [1];
  const byEls = b.has("by") ? numVec(ctx, b.val("by"), { coerceStrings: true }).els : [1];
  // バッチ60（R17-03）：実 R 4.3.3 の sequence は from／by の NA
  // （文字列の強制変換で生じる NA や Inf 由来の NA を含む）を
  // "'from' contains NAs"／"'by' contains NAs" で停止し、長さ0は
  // "'from' has length 0, but not 'lengths'" で停止する（実測）。
  // 従来は NA センチネルが数値演算に混入し "[object Object]" を
  // 含む文字列ベクトルを捏造していた。
  for (const [els, label] of [[fromEls, "from"], [byEls, "by"]]) {
    if (b.has(label)) {
      if (!els.length && lens.length)
        fail(ctx, `'${label}' has length 0, but not 'lengths'`);
      if (els.some((e) => H.isNA(e) || H.isNaNVal(e) || !Number.isFinite(e)))
        fail(ctx, `'${label}' contains NAs`);
    }
  }
  const out = [];
  lens.forEach((len, i) => {
    const f = fromEls.length ? fromEls[i % fromEls.length] : 1;
    const step = byEls.length ? byEls[i % byEls.length] : 1;
    for (let j = 0; j < len; j++) out.push(f + j * step);
  });
  return out;
}
function seqIntHandler(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["from", "to", "by", "length.out", "along.with"], {
    dots: true,
  });
  // seq.int の `...` は実 R でも受理されるため、余分な引数は無視せず
  // 名指しで止める（黙って捨てない）。
  if (b.dots.length) {
    const d = b.dots[0];
    fail(
      ctx,
      d.name
        ? `unused argument (${d.name} = ${H.show(d.value)})`
        : `unused argument (${H.show(d.value)})`,
    );
  }
  const scalar = (entry, label) => {
    const raw = entry;
    const els = raw === null ? [] : H.vec(raw);
    if (els.length !== 1)
      fail(ctx, `'${label}' must be of length 1`);
    const el = els[0];
    if (H.isNA(el) || H.isNaNVal(el))
      fail(ctx, `'${label}' must be a finite number`);
    if (typeof el === "string")
      fail(ctx, "non-numeric argument to mathematical function");
    const num = Number(el);
    if (!Number.isFinite(num)) fail(ctx, `'${label}' must be a finite number`);
    return num;
  };
  const hasFrom = b.has("from");
  const hasTo = b.has("to");
  const hasBy = b.has("by");
  const hasLen = b.has("length.out");
  const hasAlong = b.has("along.with");
  // 引数が from ただ1つの形（実 R 4.3.3 実測 seq.int(5) = 1:5）。
  if (hasFrom && !hasTo && !hasBy && !hasLen && !hasAlong) {
    const v = b.val("from");
    if (v === null) return [];
    const lf = isDf(v) ? Object.keys(v.columns).length : H.vec(v).length;
    if (lf === 1) {
      const el = H.vec(v)[0];
      if (typeof el === "number" && Number.isFinite(el)) {
        const step = el >= 1 ? 1 : -1;
        const cnt = Math.floor(Math.abs(el - 1)) + 1;
        if (cnt > 10000) fail(ctx, "ベクトル長の上限です");
        return Array.from({ length: cnt }, (_, i) => 1 + i * step);
      }
      if (typeof el === "number") fail(ctx, "NA/NaN argument");
    }
    if (lf > 10000) fail(ctx, "ベクトル長の上限です");
    return Array.from({ length: lf }, (_, i) => i + 1);
  }
  let lengthOut;
  if (hasAlong) {
    const aw = b.val("along.with");
    lengthOut =
      aw === null ? 0 : isDf(aw) ? Object.keys(aw.columns).length : H.vec(aw).length;
  } else if (hasLen) {
    const raw = scalar(b.val("length.out"), "length.out");
    lengthOut = Math.ceil(raw);
    if (lengthOut < 0)
      fail(ctx, "'length.out' must be a non-negative number");
  }
  const from = hasFrom ? scalar(b.val("from"), "from") : 1;
  const to = hasTo ? scalar(b.val("to"), "to") : 1;
  const by = hasBy ? scalar(b.val("by"), "by") : undefined;
  if (lengthOut !== undefined) {
    if (lengthOut > 10000) fail(ctx, "ベクトル長の上限です");
    if (lengthOut === 0) return [];
    if (by !== undefined) {
      if (hasFrom && hasTo) fail(ctx, "too many arguments");
      if (hasTo && !hasFrom)
        return Array.from(
          { length: lengthOut },
          (_, i) => to - (lengthOut - 1 - i) * by,
        );
      return Array.from({ length: lengthOut }, (_, i) => from + i * by);
    }
    if (!hasTo)
      return Array.from({ length: lengthOut }, (_, i) => from + i);
    if (!hasFrom) {
      const start = to - (lengthOut - 1);
      return Array.from({ length: lengthOut }, (_, i) => start + i);
    }
    if (lengthOut === 1) return [from];
    const step = (to - from) / (lengthOut - 1);
    return Array.from({ length: lengthOut }, (_, i) => from + i * step);
  }
  if (by === undefined) {
    const step = to >= from ? 1 : -1;
    const n = Math.floor((to - from) / step) + 1;
    if (n > 10000) fail(ctx, "ベクトル長の上限です");
    return Array.from({ length: n }, (_, i) => from + i * step);
  }
  const del = to - from;
  if (del === 0 && to === 0) return [to];
  const ratio = del / by;
  if (!Number.isFinite(ratio)) {
    if (by === 0 && del === 0) return [from];
    fail(ctx, "invalid '(to - from)/by'");
  }
  if (ratio < 0) fail(ctx, "wrong sign in 'by' argument");
  const n = Math.floor(ratio + 1e-10) + 1;
  if (n > 10000) fail(ctx, "ベクトル長の上限です");
  return Array.from({ length: n }, (_, i) => from + i * by);
}

// ---- 登録
export const builtins = new Map([
  // MathFun／Trig／Hyperbolic／Log トピック
  ["abs", math1(Math.abs)],
  ["sqrt", math1(Math.sqrt)],
  ["sin", math1(Math.sin)],
  ["cos", math1(Math.cos)],
  ["tan", math1(Math.tan)],
  ["asin", math1(Math.asin)],
  ["acos", math1(Math.acos)],
  ["atan", math1(Math.atan)],
  ["sinh", math1(Math.sinh)],
  ["cosh", math1(Math.cosh)],
  ["tanh", math1(Math.tanh)],
  ["asinh", math1(Math.asinh)],
  ["acosh", math1(Math.acosh)],
  ["atanh", math1(Math.atanh)],
  ["exp", math1(Math.exp)],
  ["expm1", math1(Math.expm1)],
  ["log1p", math1(Math.log1p)],
  ["log10", math1(Math.log10)],
  ["log2", math1(Math.log2)],
  // CONV-R5-RJS：sinpi／cospi／tanpi は実 R 4.3.3 では半整数・1/4
  // 整数の点で正確な値を返す（cospi(0.5) = 0、tanpi(0.25) = 1、
  // tanpi(0.5) = NaN＋警告）。従来は Math.cos(πx) 等の直接計算で
  // cospi(0.5) = 6.1e-17、tanpi(0.25) = 0.9999999999999999、
  // tanpi(0.5) = Inf になっていた。周期で剰余を取ってから特異点を
  // 正確に返す（tanpi の NaN は math1 が警告を出す）。
  [
    "sinpi",
    math1((v) => {
      const r = ((v % 2) + 2) % 2;
      if (r === 0 || r === 1) return 0;
      if (r === 0.5) return 1;
      if (r === 1.5) return -1;
      return Math.sin(Math.PI * r);
    }),
  ],
  [
    "cospi",
    math1((v) => {
      const r = ((v % 2) + 2) % 2;
      if (r === 0) return 1;
      if (r === 0.5 || r === 1.5) return 0;
      if (r === 1) return -1;
      return Math.cos(Math.PI * r);
    }),
  ],
  [
    "tanpi",
    math1((v) => {
      const r = ((v % 1) + 1) % 1;
      if (r === 0) return 0;
      if (r === 0.25) return 1;
      if (r === 0.5) return NaN;
      if (r === 0.75) return -1;
      return Math.tan(Math.PI * r);
    }),
  ],
  ["gamma", gammaHandler(false)],
  ["lgamma", gammaHandler(true)],
  [
    "factorial",
    (ctx) => {
      const H = ctx.H;
      const b = bindArgs(ctx, ["x"]);
      const x = b.req("x");
      if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
      const { els } = numVec(ctx, x);
      const flags = { nan: false, range: false };
      const out = els.map((el) =>
        H.isNA(el) ? H.NA : gammaOne(el + 1, flags),
      );
      if (flags.nan) warn(ctx, "NaNが生成されました（NaNs produced）");
      if (flags.range)
        warn(ctx, "値が範囲外です（value out of range in 'gammafn'）");
      return H.withNames(out, H.namesOf(x));
    },
  ],
  [
    "lfactorial",
    (ctx) => {
      const H = ctx.H;
      const b = bindArgs(ctx, ["x"]);
      const x = b.req("x");
      if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
      const { els } = numVec(ctx, x);
      const out = els.map((el) => (H.isNA(el) ? H.NA : lgammaOne(el + 1)));
      return H.withNames(out, H.namesOf(x));
    },
  ],
  ["log", logHandler],
  ["logb", (ctx) => logHandler(ctx, true)],
  ["atan2", math2(["y", "x"], Math.atan2)],
  // Round トピック
  ["round", roundHandler(false)],
  ["signif", roundHandler(true)],
  [
    "trunc",
    (ctx) => {
      const H = ctx.H;
      // FIX54-R 兄弟（INTEG-FIX）：trunc は実 R 4.3.3 では
      // trunc(x, ...) の primitive で、x が名前付き未知引数だけで
      // 欠ける場合は supplied argument name エラー（... が未知引数を
      // 呑むため従来は missing になっていた残部。実 R 実測：
      // trunc(.__bogus__ = 1) は supplied、trunc(1.5, .__bogus__ = 1)
      // は ... に入り正常）。x が位置・名前で渡っている場合は対象外。
      const hasX =
        ctx.args.some((a) => !a.argName) ||
        ctx.args.some((a) => a.argName === "x");
      if (!hasX) {
        const badT = ctx.args.find((a) => a.argName && a.argName !== "x");
        if (badT)
          fail(
            ctx,
            `supplied argument name '${badT.argName}' does not match 'x'`,
          );
      }
      const b = bindArgs(ctx, ["x"], { dots: true });
      const x = b.req("x");
      // FIX53-R（D-R10-7c）：NULL は実 R 4.3.3 どおり数学関数の型エラー。
      if (x === null) fail(ctx, "non-numeric argument to mathematical function");
      // CONV-R9-R：round と同じく DF ガードの文言を家族標準に統一。
      if (isDf(x)) fail(ctx, "データフレームはこの関数の対象外です");
      const { els } = numVec(ctx, x);
      return H.withNames(
        els.map((el) => (H.isNA(el) ? H.NA : Math.trunc(el))),
        H.namesOf(x),
      );
    },
  ],
  ["ceiling", floorCeilHandler("ceiling", Math.ceil)],
  ["floor", floorCeilHandler("floor", Math.floor)],
  // Special トピック
  ["beta", special2("beta")],
  ["lbeta", special2("lbeta")],
  ["choose", special2("choose")],
  ["lchoose", special2("lchoose")],
  // Summary／Extremes トピック
  ["prod", prodHandler],
  ["cumsum", cumHandler("cumsum")],
  ["cumprod", cumHandler("cumprod")],
  ["cummax", cumHandler("cummax")],
  ["cummin", cumHandler("cummin")],
  ["diff", diffHandler],
  ["range", rangeHandler],
  ["min", summaryExtreme("min")],
  ["max", summaryExtreme("max")],
  ["pmax", pExtreme("pmax")],
  ["pmin", pExtreme("pmin")],
  ["pmax.int", pExtreme("pmax.int")],
  ["pmin.int", pExtreme("pmin.int")],
  // sort トピック
  ["sort", sortHandler],
  ["sort.int", sortIntHandler],
  ["sort.list", orderHandler(true)],
  ["rev", revHandler],
  ["order", orderHandler(false)],
  ["rank", rankHandler],
  // unique トピック
  ["unique", uniqueHandler],
  ["duplicated", duplicatedHandler],
  ["anyDuplicated", anyDuplicatedHandler],
  // which／match／findInterval／seq 系
  ["which", whichHandler],
  ["which.min", whichExtreme("min")],
  ["which.max", whichExtreme("max")],
  ["match", matchHandler],
  ["findInterval", findIntervalHandler],
  ["seq.int", seqIntHandler],
  ["seq_along", seqAlongHandler],
  ["sequence", sequenceHandler],
]);
