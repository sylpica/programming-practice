// 高度モード E6：R 高度関数グループ「未対応の対応化」（base＋stats＋utils、
// 高度差分）。ハンドラ契約は docs/audit/ADV-B4-SPEC.md 第4章。
// 意味論は実 R 4.3.3（apt r-base-core 4.3.3-2build2、照合用に復旧）の
// 実測と R 4.3.3 公式ソース（src/nmath/*.c、src/main/format.c・paste.c・
// printutils.c、src/library/{base,stats}/R/*.R、src/library/stats/src/ks.c）
// で裁定した（報告書 docs/audit/EXP-E6-R.md に根拠を記録）。
// 数値移植は R の C ソースの忠実な転写であり、実 R との密グリッド差分
// 照合で検証した。値モデルの硬い制約（リスト・因子・行列・複素数・raw・
// 関数値・環境なし）は従来どおりで、表現できない入力は名指しで停止する。

const isDf = (v) => v?.kind === "data.frame";
const isNAv = (H, v) => H.isNA(v);

function fail(ctx, msg) {
  ctx.api.fail(msg, ctx.node);
}
function warn(ctx, text) {
  if (typeof ctx.api.note === "function")
    ctx.api.note(ctx.s, ctx.node, text, "warning");
}

// ---- 引数照合（functions-advanced-statsdesc.js の bindArgs を複製。
// 出典：高度モード B4・R 数値班。SPEC 第4章：完全名→部分一致→位置。
// nameOnly は `...` の後ろの仮引数で名前でのみ指定できる）
function bindArgs(ctx, formals, opts = {}) {
  const { args, vals, api, node, H } = ctx;
  const dots = !!opts.dots;
  const nameOnly = new Set(opts.nameOnly ?? []);
  const matchFormals = formals.filter((f) => !nameOnly.has(f));
  const showV = (v) => H.show(v);
  // FIX58-R（R15-05 付随）：未使用引数が複数ある場合は実 R 4.3.3
  // どおり全件を列挙する（unused arguments (1, .__bogus__ = 1)。
  // flush.console で実測）。従来は最初の1件だけで停止していた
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
          api.fail(
            `argument ${i + 1} matches multiple formal arguments`,
            node,
          );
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
          api.fail(
            `argument ${i + 1} matches multiple formal arguments`,
            node,
          );
      }
      if (dots) dotList.push({ name: a.argName ?? null, value: vals[i], node: a.node });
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

// ---- 数値ベクトル化（statsdist の numVecDist を複製）
function numVecE6(ctx, v, msg = "Non-numeric argument to mathematical function") {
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
// 論理スカラー（最初の要素。実 R の asLogical 相当：NA は呼び出し側で扱う）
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

// =====================================================================
// C printf 互換の実数整形（format() の基礎）。
// glibc printf は二進値を正確に丸める（最近傍・偶数）。JS の
// toFixed／toExponential は十進の同点で大きい方へ倒すため、0.140625 の
// ような二進で厳密な値で実 R とずれる。ここでは倍精度数の厳密な十進
// 展開を BigInt で求め、最近傍・偶数丸めで %.*f／%.*e を再現する。
// =====================================================================
// |x| の厳密な十進展開：{digits: "123...", exp10} で x = ±0.digits × 10^exp10
// ではなく、digits を整数文字列として value = digits × 10^(exp10) とする。
function exactDecimal(x) {
  if (x === 0) return { digits: "0", exp: 0 };
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, Math.abs(x));
  const hi = buf.getUint32(0);
  const lo = buf.getUint32(4);
  const expBits = (hi >>> 20) & 0x7ff;
  let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  let e2;
  if (expBits === 0) {
    e2 = -1074;
  } else {
    mant |= 1n << 52n;
    e2 = expBits - 1075;
  }
  // value = mant × 2^e2
  let digits, exp;
  if (e2 >= 0) {
    digits = (mant << BigInt(e2)).toString();
    exp = 0;
  } else {
    digits = (mant * 5n ** BigInt(-e2)).toString();
    exp = e2;
  }
  return { digits, exp };
}
// 厳密展開を有効桁 n 桁へ最近傍・偶数丸めする。戻り値は n 桁の数字文字列
// （繰り上がり時は n+1 桁になり得るので呼び出し側で桁数を再確認する）。
function roundSig(digits, n) {
  if (digits.length <= n) return digits.padEnd(n, "0");
  const keep = digits.slice(0, n);
  const rest = digits.slice(n);
  let up;
  if (rest[0] > "5") up = true;
  else if (rest[0] < "5") up = false;
  else if (/[1-9]/.test(rest.slice(1))) up = true;
  else up = keep.charCodeAt(n - 1) % 2 === 1; // ちょうど半分：偶数へ
  if (!up) return keep;
  const arr = keep.split("");
  let i = n - 1;
  while (i >= 0 && arr[i] === "9") {
    arr[i] = "0";
    i--;
  }
  if (i < 0) return "1" + arr.join("");
  arr[i] = String.fromCharCode(arr[i].charCodeAt(0) + 1);
  return arr.join("");
}
// %w.df（固定小数点、小数 d 桁）相当。w は最小幅（左空白詰め）。
function printfFixed(x, w, d) {
  if (Number.isNaN(x)) return "NaN".padStart(w);
  if (x === Infinity) return "Inf".padStart(w);
  if (x === -Infinity) return "-Inf".padStart(w);
  const sign = x < 0 ? "-" : "";
  const ax = Math.abs(x);
  const { digits, exp } = exactDecimal(ax);
  // value = digits × 10^exp。小数 d 桁への丸めは 10^-(d) 単位：
  // 整数化スケール s = exp + d（digits の右から s 桁が残る側）
  let intStr;
  if (ax === 0) {
    intStr = "0";
  } else {
    const total = digits.length + exp + d; // 丸め後に残る桁数（10^0 の位まで）
    if (total <= 0) {
      // 0.000…x を d 桁へ：total==0 のときだけ先頭桁で判定
      if (total === 0) {
        const first = digits[0];
        let up = false;
        if (first > "5") up = true;
        else if (first === "5" && /[1-9]/.test(digits.slice(1))) up = true;
        intStr = up ? "1" : "0";
      } else intStr = "0";
    } else {
      intStr = roundSig(digits, total);
      // roundSig は total 桁（繰り上がり時 total+1 桁）を返す
      if (intStr.length > total) {
        // 繰り上がり：値は 10^(total) 単位の 1 → そのまま使う
      }
      intStr = intStr.padStart(total, "0");
    }
  }
  let body;
  if (d === 0) {
    body = intStr;
  } else {
    const padded = intStr.padStart(d + 1, "0");
    body = padded.slice(0, padded.length - d) + "." + padded.slice(padded.length - d);
  }
  return (sign + body).padStart(w);
}
// %#w.de／%w.de（科学表記、仮数部の小数 d 桁）。hash=true で小数点を常時付ける。
function printfSci(x, w, d, hash) {
  if (Number.isNaN(x)) return "NaN".padStart(w);
  if (x === Infinity) return "Inf".padStart(w);
  if (x === -Infinity) return "-Inf".padStart(w);
  const sign = x < 0 ? "-" : "";
  const ax = Math.abs(x);
  let mant, exp10;
  if (ax === 0) {
    mant = "0" + (d > 0 || hash ? "." + "0".repeat(d) : "");
    exp10 = 0;
  } else {
    const { digits, exp } = exactDecimal(ax);
    // value = 0.digits × 10^(digits.length + exp) へ正規化
    let e = digits.length + exp;
    let ds = roundSig(digits, d + 1);
    if (ds.length > d + 1) {
      ds = ds.slice(0, d + 1);
      e += 1;
    }
    exp10 = e - 1;
    mant = ds[0] + (d > 0 || hash ? "." + ds.slice(1).padEnd(d, "0") : "");
  }
  const es =
    "e" + (exp10 < 0 ? "-" : "+") + String(Math.abs(exp10)).padStart(2, "0");
  return (sign + mant + es).padStart(w);
}

// =====================================================================
// R の format() 数値ベクトル整形（src/main/format.c formatReal ＋
// paste.c do_format(REALSXP) ＋ printutils.c EncodeReal0 の移植）。
// digits は有効桁数（R_print.digits）。nsmall は固定表記の最小小数桁。
// 戻り値は幅 w に左詰め（右寄せ）された文字列の配列。
// =====================================================================
const DBL_EPS = 2.220446049250313e-16;
// scientific()（format.c）：各要素の (neg, kpower, nsig, roundingwidens)
function fmtScientific(x, digits) {
  if (x === 0) return { neg: 0, kpower: 0, nsig: 1, roundingwidens: false };
  const neg = x < 0 ? 1 : 0;
  const r = Math.abs(x);
  if (digits >= 17) {
    // format_via_sprintf 経路（digits >= DBL_DIG+1 = 16+1）
    const s = printfSci(r, 0, digits - 1, true);
    const m = /^(\d)\.(\d*)e([+-]\d+)$/.exec(s);
    const kpower = parseInt(m[3], 10);
    const digs = (m[1] + m[2]).replace(/0+$/, "");
    return { neg, kpower, nsig: Math.max(digs.length, 1), roundingwidens: false };
  }
  let kp = Math.floor(Math.log10(r)) - digits + 1;
  // r_prec = r / 10^kp を tbl の範囲では厳密な 10^kp で、範囲外は pow で
  let rprec;
  if (Math.abs(kp) <= 22) {
    const t = 10 ** Math.abs(kp);
    rprec = kp > 0 ? r / t : r * t;
  } else {
    rprec = r / 10 ** kp;
  }
  if (rprec < 10 ** (digits - 1)) {
    rprec *= 10;
    kp--;
  }
  // nearbyint（最近傍・偶数）
  const fl = Math.floor(rprec);
  const frac = rprec - fl;
  let alpha;
  if (frac < 0.5) alpha = fl;
  else if (frac > 0.5) alpha = fl + 1;
  else alpha = fl % 2 === 0 ? fl : fl + 1;
  let nsig = digits;
  let a = alpha;
  for (let j = 1; j <= digits; j++) {
    a /= 10;
    if (a === Math.floor(a)) nsig--;
    else break;
  }
  if (nsig === 0 && digits > 0) {
    nsig = 1;
    kp += 1;
  }
  const kpower = kp + digits - 1;
  let rgt = digits - kpower;
  rgt = rgt < 0 ? 0 : rgt > 22 ? 22 : rgt;
  const fuzz = 0.5 / 10 ** rgt;
  const roundingwidens = kpower > 0 && kpower <= 22 && r < 10 ** kpower - fuzz;
  return { neg, kpower, nsig, roundingwidens };
}
// formatReal 本体：ベクトル全体の (w, d, e) を決める
function formatRealVec(xs, digits, nsmall, naflag = false) {
  let nanflag = false, posinf = false, neginf = false;
  let neg = 0;
  let mnl = Infinity, mxl = -Infinity, rgt = -Infinity, mxsl = -Infinity, mxns = -Infinity;
  for (const x of xs) {
    if (typeof x !== "number" || x === null) continue;
    if (Number.isNaN(x)) {
      // NA と NaN の区別は呼び出し側（isNA センチネル）で済ませる前提。
      nanflag = true;
      continue;
    }
    if (!Number.isFinite(x)) {
      if (x > 0) posinf = true;
      else neginf = true;
      continue;
    }
    const { neg: negI, kpower, nsig, roundingwidens } = fmtScientific(x, digits);
    const left = kpower + 1 - (roundingwidens ? 1 : 0);
    const sleft = negI + (left <= 0 ? 1 : left);
    const right = nsig - left;
    if (negI) neg = 1;
    if (right > rgt) rgt = right;
    if (left > mxl) mxl = left;
    if (left < mnl) mnl = left;
    if (sleft > mxsl) mxsl = sleft;
    if (nsig > mxns) mxns = nsig;
  }
  if (digits === 0) rgt = 0;
  if (mxl < 0) mxsl = 1 + neg;
  if (rgt < 0) rgt = 0;
  let wF = mxsl + rgt + (rgt !== 0 ? 1 : 0);
  let e = mxl > 100 || mnl <= -99 ? 2 : 1;
  let d, w;
  if (mxns !== -Infinity) {
    d = mxns - 1;
    w = neg + (d > 0 ? 1 : 0) + d + 4 + e;
    if (wF <= w + 0) {
      // scipen = 0
      e = 0;
      if (nsmall > rgt) {
        rgt = nsmall;
        wF = mxsl + rgt + (rgt !== 0 ? 1 : 0);
      }
      d = rgt;
      w = wF;
    }
  } else {
    w = 0;
    d = 0;
    e = 0;
  }
  if (naflag && w < 2) w = 2; // R_print.na_width = 2（"NA"）
  if (nanflag && w < 3) w = 3;
  if (posinf && w < 3) w = 3;
  if (neginf && w < 4) w = 4;
  return { w, d, e };
}
// format(x, digits, nsmall=0) の数値ベクトル版。要素は number／H.NA／NaN。
// NA は文字列 "NA"（na.encode=TRUE の既定）として幅に合わせて詰める。
// digits の検証は do_format（paste.c）：1..22 の範囲外はエラー。
function formatNumericVec(ctx, xs, digits, nsmall = 0) {
  const H = ctx.H;
  if (H.isNA(digits) || typeof digits !== "number" || Number.isNaN(digits))
    fail(ctx, "invalid value -2147483648 for 'digits' argument");
  digits = Math.trunc(digits);
  if (digits < 1 || digits > 22)
    fail(ctx, `invalid value ${digits} for 'digits' argument`);
  const nums = xs.map((el) => (H.isNA(el) ? null : el));
  const finite = nums.filter((v) => v !== null);
  const { w, d, e } = formatRealVec(
    finite.map((v) => (typeof v === "number" ? v : NaN)),
    digits,
    nsmall,
    nums.some((v) => v === null),
  );
  return nums.map((v) => {
    if (v === null) return "NA".padStart(w);
    if (typeof v !== "number") return String(v).padStart(w);
    if (e) return printfSci(v, w, d, d > 0);
    return printfFixed(v, w, d);
  });
}

// =====================================================================
// 小物関数群
// =====================================================================
// invisible(x)：このエンジンにはトップレベル式の自動表示が無く、出力は
// print／cat のみである。したがって「不可視」は観測可能な差を生まず、
// 実 R の戻り値そのもの（引数、省略時は NULL）を返す恒等関数として
// 忠実に再現できる（B4 の「表示機構に依存する」は本エンジンでは
// 前提が成立しない。根拠は報告書 EXP-E6-R.md）。
function hInvisible(ctx) {
  const vals = ctx.vals;
  // FIX58-R（R15-05）：個数検査が supplied 検査より先（実 R
  // 4.3.3：invisible(1, .__bogus__ = 1) は arity 文言、
  // invisible(.__bogus__ = 1) は supplied argument name）。
  if (vals.length > 1)
    fail(
      ctx,
      `${vals.length} arguments passed to 'invisible' which requires 1`,
    );
  // FIX53-R（D-R10-7a）：x に一致しない名前付き引数は実 R 4.3.3
  // どおり supplied argument name エラー。
  const bad = ctx.args.find((a) => a.argName && a.argName !== "x");
  if (bad)
    fail(ctx, `supplied argument name '${bad.argName}' does not match 'x'`);
  return vals.length === 0 ? null : vals[0];
}
// flush.console()：コンソールを持たない評価モデルでは副作用なし。
// 戻り値は実 R と同じく NULL（不可視性は上記のとおり観測差なし）。
function hFlushConsole(ctx) {
  bindArgs(ctx, []);
  return null;
}
// stop(...)：条件機構は無いが、トップレベルではエラーで停止する点と
// メッセージ（.makeMessage：引数を as.character 化して区切りなし連結）
// が観測可能な意味論であり、そのまま再現する。call.／domain は受理
// するがメッセージには影響しない（domain は翻訳用で既定 NULL）。
function asCharacterForStop(ctx, v) {
  const H = ctx.H;
  if (v === null) return [];
  if (isDf(v)) {
    const out = [];
    for (const col of Object.values(v.columns))
      out.push(...asCharacterForStop(ctx, col));
    return out;
  }
  return H.vec(v).map((el) => {
    if (H.isNA(el)) return "NA";
    if (typeof el === "string") return el;
    if (typeof el === "boolean") return el ? "TRUE" : "FALSE";
    if (typeof el === "number") return H.formatRNum(el);
    return H.show(el);
  });
}
function hStop(ctx) {
  // stop(..., call. = TRUE, domain = NULL)：call.／domain は ... の後ろの
  // 仮引数なので名前でしか結び付かない（位置引数はすべて ... へ入る）。
  const b = bindArgs(ctx, ["call.", "domain"], {
    dots: true,
    nameOnly: ["call.", "domain"],
  });
  let msg = "";
  for (const d of b.dots) msg += asCharacterForStop(ctx, d.value).join("");
  fail(ctx, msg);
}
// jitter(x, factor, amount)：乱数で値を撹拌するため、結果は実行ごとに
// 変わる未確定値になる。高度層の乱数系の確立した規約（引数検証のうえ
// 全体を未知値として返す）に従う。ただし長さ 0 の入力は実 R でも
// そのまま返る（jitter.R：if (length(x) == 0) return(x)）ため、
// 未知化せず入力を返す。検証順序も jitter.R に従う：
//   非数値なら "'x' must be numeric"、factor は最初の要素、
//   amount 指定時は長さ照合（"amount" が先に評価される点に注意）。
function hJitter(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "factor", "amount"]);
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "'x' must be numeric");
  // FIX53-R（D-R10-7c）：裸の NA（論理 NA）は実 R 4.3.3 どおり
  // "'x' must be numeric"（従来は未確定値を返していた）。
  if (!Array.isArray(x) && H.isNA(x)) fail(ctx, "'x' must be numeric");
  const xEls = H.vec(x);
  // jitter.R：長さ 0 は型チェックより先にそのまま返る
  if (xEls.length === 0) return x;
  for (const el of xEls) {
    if (H.isNA(el)) continue;
    if (typeof el !== "number") fail(ctx, "'x' must be numeric");
  }
  let amount = null;
  if (b.has("amount") && b.val("amount") !== null) {
    // jitter.R は amount を単項マイナスで使うため、文字列は実 R では
    // "invalid argument to unary operator" になる（実測）
    if (H.vec(b.val("amount")).some((el) => typeof el === "string"))
      fail(ctx, "invalid argument to unary operator");
    const aEls = numVecE6(ctx, b.val("amount"));
    if (aEls.length === 0) fail(ctx, "argument is of length zero");
    if (aEls.length !== 1) fail(ctx, "the condition has length > 1");
    amount = aEls[0];
    if (H.isNA(amount)) fail(ctx, "missing value where TRUE/FALSE needed");
  }
  // CONV-R1-R：jitter.R で factor が評価されるのは amount 未指定か
  // amount == 0 の経路だけ（amount が 0 でない値に確定すれば factor は
  // 使われない。実測：jitter(x, factor = "a", amount = 5) は正常）。
  // 使われる経路でのみ factor を評価し、文字列なら factor/5 * abs(d)
  // 等の二項演算として "non-numeric argument to binary operator" に
  // なる（実測。従来は汎用ヘルパの文言になっていた）。
  const factorUsed = amount === null || amount === 0;
  let factor = 1;
  if (b.has("factor") && factorUsed) {
    const fEl = H.vec(b.val("factor"))[0];
    if (typeof fEl === "string")
      fail(ctx, "non-numeric argument to binary operator");
    factor = numScalar(ctx, b.val("factor"), H.NA);
  }
  // amount の確定値が 0 になるのは factor == 0 の場合だけ（jitter.R：
  // 既定経路は d>0 が保証され、amount=0 指定時は factor*(z/50) に
  // 置き換わる。z は 0 でないよう正規化される）。その場合は
  // runif(n, 0, 0) = 0 で結果は x そのものになる。
  const zeroNoise =
    amount === null ? factor === 0 : amount === 0 && factor === 0;
  if (zeroNoise) return x;
  // CONV-R1-R：実効 amount が負（amount < 0、または factor 経路で
  // factor < 0）か factor が NA の場合、実 R では
  // runif(n, -amount, amount) の min > max（または NA）により全要素が
  // NaN になり "NAs produced" を警告する（実測：amount = -1、
  // factor = -1、factor = NA のいずれも同挙動。NA 要素は NA のまま）。
  // 決定的な結果なので未知化せず再現する。
  const nanNoise =
    amount !== null && amount < 0
      ? true
      : factorUsed && (H.isNA(factor) || factor < 0);
  if (nanNoise) {
    warn(ctx, "NAが生成されました（NAs produced）");
    return H.withNames(
      xEls.map((el) => (H.isNA(el) ? el : NaN)),
      H.namesOf(x),
    );
  }
  // バッチ51裁定（CONV-R9-XDATA 申し送り）：本ファイルの freshUnknown
  // 呼び出し9箇所が引数順を取り違え、状態オブジェクトを source に渡して
  // いたため、trace に「実行時に決まる：[object Object]」と内部表現が
  // 漏れていた。同層の正しい型（ctx.name + "の実行時の値", ctx.s）に
  // 全箇所を統一した。
  return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
}

// =====================================================================
// strwrap（base R strwrap.R の忠実移植。formatDL の折り返しに必要）
// パラメータは formatDL が使う範囲（indent／exdent／prefix／initial）を
// 一般形で移植する。エンコーディング正規化（enc2utf8 等）はモデルの
// 文字列が常に有効な UTF-8 のため恒等として扱う。NA 要素は実 R と
// 同じく NA を返す。戻り値は要素ごとの行配列（simplify=FALSE 相当）。
// =====================================================================
function strwrapPort(strs, width, indent = 0, exdent = 0, prefix = "", initial = prefix) {
  const indentString = " ".repeat(Math.max(0, Math.trunc(indent)));
  const exdentString = " ".repeat(Math.max(0, Math.trunc(exdent)));
  const result = [];
  for (const s0 of strs) {
    if (s0 === null) {
      result.push(null); // NA
      continue;
    }
    const paras = s0.split(/\n[ \t\n]*\n/);
    // strsplit は末尾の空要素を落とす
    while (paras.length > 0 && paras[paras.length - 1] === "") paras.pop();
    if (paras.length === 0) paras.push("");
    const yi = [];
    let curInitial = initial;
    for (const para of paras) {
      let words = para.split(/[ \t\n]/);
      let nc = words.map((w) => ncharWidth(w));
      if (nc.some((v) => v === 0)) {
        const zLenInd = [];
        for (let i = 0; i < words.length; i++) if (nc[i] === 0) zLenInd.push(i);
        const keep = zLenInd.filter((i) => {
          // 直前の単語が文末（. ? ! ＋任意の ) " '）なら空単語を残す
          const prev = i - 1;
          return prev >= 0 && /[.?!][)"']{0,1}$/.test(words[prev]);
        });
        const drop = new Set(zLenInd.filter((i) => !keep.includes(i)));
        words = words.filter((_, i) => !drop.has(i));
        nc = nc.filter((_, i) => !drop.has(i));
      }
      if (words.length === 0) {
        yi.push("", curInitial);
        continue;
      }
      // 以下、R の 1-based 添字を 0-based に読み替えて転写する
      let currentIndex = 0; // R の currentIndex（処理済み単語数）
      const lowerBlockIndex = [0]; // R の lowerBlockIndex - 1
      const upperBlockIndex = []; // R の upperBlockIndex - 1
      let lens = [];
      {
        let acc = 0;
        lens = nc.map((v) => (acc += v + 1));
      }
      let first = true;
      let maxLength = width - ncharWidth(curInitial) - indent;
      while (lens.length > 0) {
        let k = lens.filter((v) => v <= maxLength).length;
        if (k < 1) k = 1;
        if (first) {
          first = false;
          maxLength = width - ncharWidth(prefix) - exdent;
        }
        currentIndex += k;
        if (nc[currentIndex - 1] === 0) upperBlockIndex.push(currentIndex - 2);
        else upperBlockIndex.push(currentIndex - 1);
        if (lens.length > k) {
          if (nc[currentIndex] === 0) {
            currentIndex += 1;
            k += 1;
          }
          lowerBlockIndex.push(currentIndex); // R: currentIndex + 1 (1-based) → 0-based で currentIndex
        }
        if (lens.length > k) lens = lens.slice(k).map((v) => v - lens[k - 1]);
        else lens = [];
      }
      const nBlocks = upperBlockIndex.length;
      const lines = [];
      for (let blk = 0; blk < nBlocks; blk++) {
        const lo = lowerBlockIndex[blk];
        const hi = upperBlockIndex[blk];
        let blockWords;
        if (lo <= hi) blockWords = words.slice(lo, hi + 1);
        else blockWords = [words[lo], words[hi]]; // R の a:b（降順）相当の癖
        const head =
          (blk === 0 ? curInitial : prefix) +
          (blk === 0 ? indentString : exdentString);
        lines.push(head + blockWords.join(" "));
      }
      yi.push(...lines, prefix);
      curInitial = prefix;
    }
    yi.pop(); // 末尾の prefix 要素を落とす
    result.push(yi);
  }
  return result;
}
// nchar(type = "width") の近似：East Asian Wide／Fullwidth を 2、
// それ以外を 1 とする（実 R のロケール依存幅計算の C ロケール相当）。
function ncharWidth(s) {
  let w = 0;
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    w +=
      (cp >= 0x1100 && cp <= 0x115f) ||
      (cp >= 0x2e80 && cp <= 0xa4cf) ||
      (cp >= 0xac00 && cp <= 0xd7a3) ||
      (cp >= 0xf900 && cp <= 0xfaff) ||
      (cp >= 0xfe30 && cp <= 0xfe4f) ||
      (cp >= 0xff00 && cp <= 0xff60) ||
      (cp >= 0xffe0 && cp <= 0xffe6) ||
      (cp >= 0x20000 && cp <= 0x3fffd)
        ? 2
        : 1;
  }
  return w;
}

// =====================================================================
// formatC の部分集合（formatDL が使う経路：文字ベクトルの width 揃えと
// flag="-" の左寄せ、数値の digits/format="f" 等は formatDL では使わない
// ため、文字列＋width＋flag の範囲に限る）。実 R の formatC.R と
// src/main/util.c do_formatC の意味論に従う。
// =====================================================================
function formatCStrings(strs, width, flag) {
  // width 未指定（負）は最長要素に合わせる。flag "-" は左寄せ。
  let w = width;
  if (w === undefined || w === null || w < 0)
    w = Math.max(0, ...strs.map((s) => ncharWidth(s)));
  return strs.map((s) => {
    const pad = Math.max(0, w - ncharWidth(s));
    return flag === "-" ? s + " ".repeat(pad) : " ".repeat(pad) + s;
  });
}

// =====================================================================
// format.pval（utils ではなく base の format.pval。R ソース
// src/library/base/R/format.R の全文移植）
// =====================================================================
function hFormatPval(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["pv", "digits", "eps", "na.form"], {
    nameOnly: ["digits", "eps", "na.form"],
    dots: true,
  });
  const pvIn = b.req("pv");
  // バッチ60（UC-R17-01 個別裁定）：実 R 4.3.3 の format.pval は
  // 位置引数も digits に届き（format.pval(pv, NA)）、digits = NA は
  // "invalid value -2147483648 for 'digits' argument" で停止する
  // （実測。従来は nameOnly で位置引数を ... に落として黙殺し、
  // 名前付き NA も整形に進んでいた）。
  const posDigits = !b.has("digits")
    ? b.dots.find((d) => !d.name)
    : undefined;
  let digits = b.has("digits")
    ? numScalar(ctx, b.val("digits"), H.NA)
    : posDigits
      ? numScalar(ctx, posDigits.value, H.NA)
      : Math.max(1, 7 - 2);
  if (H.isNA(digits) || (typeof digits === "number" && Number.isNaN(digits)))
    fail(ctx, "invalid value -2147483648 for 'digits' argument");
  const eps = b.has("eps") ? numScalar(ctx, b.val("eps"), H.NA) : 2.220446049250313e-16;
  const naForm = b.has("na.form")
    ? (() => {
        const v = b.val("na.form");
        if (v === null) return H.NA;
        const el = H.vec(v)[0];
        return el === undefined ? H.NA : el;
      })()
    : "NA";
  // 実 R では format 経由の小文字文言になる（実測）
  const pvAll = numVecE6(ctx, pvIn, "non-numeric argument to mathematical function");
  const ina = pvAll.map((v) => H.isNA(v));
  const hasNa = ina.some(Boolean);
  const pv = pvAll.filter((_, i) => !ina[i]);
  const is0 = pv.map((v) => v < eps);
  const r = new Array(pv.length).fill("");
  let rr = null;
  if (is0.some((v) => !v)) {
    const restIdx = pv.map((_, i) => i).filter((i) => !is0[i]);
    const rest = restIdx.map((i) => pv[i]);
    const expo = rest.map((v) => Math.floor(Math.log10(v > 0 ? v : 1e-50)));
    const fixp = expo.map((e) => e >= -3 || (e === -4 && digits > 1));
    rr = new Array(rest.length);
    const fixIdx = rest.map((_, i) => i).filter((i) => fixp[i]);
    if (fixIdx.length > 0) {
      const strs = formatNumericVec(ctx, fixIdx.map((i) => rest[i]), digits, 0);
      fixIdx.forEach((ki, j) => (rr[ki] = strs[j]));
    }
    const sciIdx = rest.map((_, i) => i).filter((i) => !fixp[i]);
    if (sciIdx.length > 0) {
      const strs = formatNumericVec(ctx, sciIdx.map((i) => rest[i]), digits, 0);
      sciIdx.forEach((ki, j) => (rr[ki] = strs[j]));
    }
    restIdx.forEach((pi, j) => (r[pi] = rr[j]));
  }
  if (is0.some(Boolean)) {
    digits = Math.max(1, digits - 2);
    let sep;
    if (rr !== null) {
      const nc = Math.max(...rr.map((s) => ncharWidth(s)));
      if (digits > 1 && digits + 6 > nc) digits = Math.max(1, nc - 7);
      sep = digits === 1 && nc <= 6 ? "" : " ";
    } else sep = digits === 1 ? "" : " ";
    const lt = "<" + sep + formatNumericVec(ctx, [eps], digits, 0)[0];
    pv.forEach((_, i) => {
      if (is0[i]) r[i] = lt;
    });
  }
  if (!hasNa) {
    const names = H.namesOf(pvIn);
    return H.withNames(r, names ? [...names] : null);
  }
  const out = new Array(pvAll.length);
  let j = 0;
  pvAll.forEach((_, i) => {
    out[i] = ina[i] ? naForm : r[j++];
  });
  const names = H.namesOf(pvIn);
  return H.withNames(out, names ? [...names] : null);
}

// =====================================================================
// formatDL（base R formatDL。R ソース src/library/base/R/format.R の
// 全文移植）。引数：x, y, style = c("table","list"), width（既定は
// 0.9 * getOption("width") = 0.9 * 80 = 72。options は変更不能なため
// 固定し、caution で開示する）, indent（既定は style で決まる）。
// =====================================================================
function hFormatDL(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "y", "style", "width", "indent"]);
  let xIn = b.req("x");
  let yIn = b.has("y") ? b.val("y") : undefined;
  // is.list(x) 分岐：モデルではデータフレームがリスト相当。2 列で
  // 長さが揃えば (x[[1]], x[[2]]) に分解する。それ以外はエラー。
  if (isDf(xIn)) {
    const cols = Object.values(xIn.columns);
    if (cols.length === 2 && cols[0].length === cols[1].length) {
      yIn = cols[1];
      xIn = cols[0];
    } else fail(ctx, "incorrect value for 'x'");
  }
  const toCharVec = (v) => {
    if (v === null || v === undefined) return [];
    if (isDf(v)) fail(ctx, "incorrect value for 'x'");
    return H.vec(v).map((el) => {
      if (H.isNA(el)) return null; // NA_character_
      if (typeof el === "string") return el;
      if (typeof el === "number") return H.formatRNum(el);
      if (typeof el === "boolean") return el ? "TRUE" : "FALSE";
      return H.show(el);
    });
  };
  let x, y;
  if (yIn === undefined) {
    const nm = H.namesOf(xIn);
    if (nm !== null && nm !== undefined) {
      y = toCharVec(xIn);
      x = nm.map((v) => (v === null || v === undefined ? null : String(v)));
    } else {
      fail(ctx, "argument \"y\" is missing, with no default");
    }
  } else {
    x = toCharVec(xIn);
    y = toCharVec(yIn);
    if (x.length !== y.length)
      fail(ctx, "'x' and 'y' must have the same length");
  }
  if (x.length === 0) return [];
  let style = "table";
  if (b.has("style")) {
    // バッチ66（R-R23-01）：style は実 R では match.arg(style)（choices は
    // c("table", "list")）で検証される。バッチ65で canonical 化した
    // 他表面（e9 の matchArg 等）と同一規律に是正する：(1) 型検査先行
    // （NULL は第1候補、データフレーム・list・非文字型は
    // "'arg' must be NULL or a character vector"。文字型判定は ctype
    // 分類＝文字列要素を含み他は NA のみ、または ctype = "character"、
    // 長さ0は文字型として扱う）→ (2) 長さ検査（長さ>1 は choices
    // 全集合と順序どおり完全一致のときだけ第1候補、それ以外は
    // "'arg' must be of length 1"）→ (3) 選択肢照合（完全一致→
    // 一意な前方一致、長さ0・文字型 NA は should be one of）。
    // 従来は先頭要素だけを取り出して前方一致を試みていたため、
    // c('list','table') で list 形式の結果を捏造し、character(0) で
    // table 形式の結果を返し、NULL を誤って停止していた。
    // 検証位置（x／y の長さ検査と長さ0の早期 return の後）は実 R の
    // 評価順序と一致するため変更しない（実 R 4.3.3 実測で確認）。
    const sv = b.val("style");
    if (sv !== null && sv !== undefined) {
      const CHOICES = ["table", "list"];
      const shouldBe = `'arg' should be one of "table", "list"`;
      if (isDf(sv) || sv?.kind === "r-list")
        fail(ctx, "'arg' must be NULL or a character vector");
      const els = H.vec(sv);
      const isCharVec =
        sv?.ctype === "character" ||
        els.length === 0 ||
        (els.some((el) => typeof el === "string") &&
          els.every((el) => typeof el === "string" || H.isNA(el)));
      if (!isCharVec) fail(ctx, "'arg' must be NULL or a character vector");
      if (els.length > 1) {
        if (
          els.length === CHOICES.length &&
          els.every((e, i) => e === CHOICES[i])
        )
          style = CHOICES[0];
        else fail(ctx, "'arg' must be of length 1");
      } else if (!els.length) fail(ctx, shouldBe);
      else {
        const v = els[0];
        if (typeof v === "string") {
          if (CHOICES.includes(v)) style = v;
          else {
            const cand = CHOICES.filter(
              (c) => c.length > v.length && c.startsWith(v),
            );
            if (cand.length === 1) style = cand[0];
            else fail(ctx, shouldBe);
          }
        } else fail(ctx, shouldBe);
      }
    }
  }
  let width = 0.9 * 80;
  if (b.has("width")) {
    const wv = numScalar(ctx, b.val("width"), H.NA);
    if (!H.isNA(wv)) width = wv;
  }
  let indent;
  if (b.has("indent") && b.val("indent") !== null) {
    const iv = numScalar(ctx, b.val("indent"), H.NA);
    indent = H.isNA(iv) ? (style === "table" ? width / 3 : width / 9) : iv;
  } else indent = style === "table" ? width / 3 : width / 9;
  indent = Math.min(indent, 0.5 * width);
  const indentString = " ".repeat(Math.max(0, Math.trunc(indent)));
  const out = [];
  if (style === "table") {
    const wrapped = strwrapPort(
      y.map((s) => s),
      width - indent,
      0,
      0,
      "",
      "",
    );
    for (let i = 0; i < x.length; i++) {
      const xi = x[i];
      // NA の項目名は添字 NA の代入が素通りし、paste0 で "NA" になる
      let head;
      if (xi === null) head = "NA";
      else if (ncharWidth(xi) > indent - 3) head = xi + "\n" + indentString;
      else head = formatCStrings([xi], Math.trunc(indent), "-")[0];
      const lines = wrapped[i];
      const body = lines === null ? "NA" : lines.join("\n" + indentString);
      out.push(head + body);
    }
  } else {
    // paste0 は NA を文字列 "NA" に変換する
    const combined = x.map(
      (xi, i) => (xi === null ? "NA" : xi) + ": " + (y[i] === null ? "NA" : y[i]),
    );
    const wrapped = strwrapPort(combined, width, 0, indent, "", "");
    for (let i = 0; i < x.length; i++) {
      const lines = wrapped[i];
      out.push(lines === null ? "NA" : lines.join("\n"));
    }
  }
  return out;
}

// =====================================================================
// all.equal（base R all.equal.R の default／numeric／character／raw／
// list／attr.all.equal の移植）。値モデルで表現できる対象はプレーンな
// ベクトル（numeric／character／logical）・NULL・データフレーム。
// データフレームは all.equal.list 経路（メソッドが存在しないため
// default → is.recursive → list）で、属性は names／class／row.names
// （自動行名は実 R と同じく integer として比較）まで再現する。
// =====================================================================
const isNAorNaN = (H, el) =>
  H.isNA(el) || (typeof el === "number" && Number.isNaN(el));
function aeInfo(ctx, v) {
  const H = ctx.H;
  if (v === null)
    return { kind: "null", mode: "NULL", dclass: "NULL", len: 0, names: null, attrs: [] };
  if (isDf(v)) {
    const cols = Object.keys(v.columns);
    const nrow = H.dfNrow(v);
    const rn = v.rowNames;
    let rnVal;
    if (Array.isArray(rn) && rn.every((s, i) => s === String(i + 1)))
      rnVal = Array.from({ length: nrow }, (_, i) => i + 1);
    else if (Array.isArray(rn)) rnVal = [...rn];
    else rnVal = Array.from({ length: nrow }, (_, i) => i + 1);
    return {
      kind: "df",
      mode: "list",
      dclass: "data.frame",
      len: cols.length,
      names: cols,
      attrs: [
        ["class", ["data.frame"]],
        ["row.names", rnVal],
      ],
    };
  }
  const els = H.vec(v);
  let type = "logical";
  for (const el of els) {
    if (typeof el === "string") {
      type = "character";
      break;
    }
    if (typeof el === "number") type = "numeric";
  }
  if (els.length === 0) type = "numeric";
  return {
    kind: "vector",
    mode: type,
    dclass: type,
    len: els.length,
    names: H.namesOf(v),
    els,
    attrs: [],
  };
}
// attr.all.equal：メッセージ配列（空なら null を返す）
function attrAllEqual(ctx, ti, ci, opts) {
  const H = ctx.H;
  let msg = [];
  if (ti.mode !== ci.mode) msg.push(`Modes: ${ti.mode}, ${ci.mode}`);
  if (ti.len !== ci.len) msg.push(`Lengths: ${ti.len}, ${ci.len}`);
  const ax = new Map(ti.attrs);
  const ay = new Map(ci.attrs);
  if (opts.checkNames) {
    const nx = ti.names;
    const ny = ci.names;
    const lx = nx ? nx.length : 0;
    const ly = ny ? ny.length : 0;
    if (lx | ly) {
      if (lx && ly) {
        const m = allEqualCharacterVals(ctx, nx, ny, opts);
        if (Array.isArray(m)) msg.push(...m.map((s) => "Names: " + s));
      } else if (lx) msg.push("names for target but not for current");
      else msg.push("names for current but not for target");
    }
  }
  if (opts.checkAttributes && (ax.size > 0 || ay.size > 0)) {
    const kx = [...ax.keys()].sort();
    const ky = [...ay.keys()].sort();
    const tt = allEqualListVals(
      ctx,
      kx.map((k) => ax.get(k)),
      ky.map((k) => ay.get(k)),
      kx,
      ky,
      { mode: "list", dclass: "list", len: kx.length, names: kx, attrs: [] },
      { mode: "list", dclass: "list", len: ky.length, names: ky, attrs: [] },
      opts,
    );
    if (Array.isArray(tt))
      msg.push(...tt.map((s) => `Attributes: < ${s} >`));
  }
  return msg.length > 0 ? msg : null;
}
function stripLengths(msg) {
  return msg ? msg.filter((s) => !/\bLengths\b/.test(s)) : [];
}
// all.equal.numeric の入口での tolerance／scale 検証（実 R 4.3.3 実測で
// 文言と発火条件を確定）。検証は numeric 法でのみ行われる（character 法
// などは tolerance を無視する）。NA と NaN は数値として通る（比較が
// NA／NaN になり、差分なし側に倒れる実測挙動を再現する）。
function aeNumericOpts(ctx, opts) {
  if (opts._aeNum) return opts._aeNum;
  const H = ctx.H;
  let tolerance = Math.sqrt(2.220446049250313e-16);
  const raw = opts.toleranceRaw;
  if (raw !== undefined) {
    if (isDf(raw)) fail(ctx, "'tolerance' should be numeric");
    const els = H.vec(raw);
    if (els.length !== 1) fail(ctx, "length(tolerance) == 1L is not TRUE");
    const el = els[0];
    if (typeof el === "string" || typeof el === "boolean")
      fail(ctx, "'tolerance' should be numeric");
    tolerance = H.isNA(el) ? NaN : el;
  }
  let scale = null;
  const sraw = opts.scaleRaw;
  if (sraw !== undefined && sraw !== null) {
    if (isDf(sraw)) fail(ctx, "'scale' should be numeric or NULL");
    const els = H.vec(sraw);
    scale = els.map((el) => {
      if (typeof el === "string" || typeof el === "boolean")
        fail(ctx, "'scale' should be numeric or NULL");
      return H.isNA(el) ? NaN : el;
    });
    if (scale.some((s) => !Number.isNaN(s) && s <= 0))
      fail(ctx, "all(scale > 0) is not TRUE");
  }
  opts._aeNum = { tolerance, scale };
  return opts._aeNum;
}
function allEqualNumericVals(ctx, tEls, cEls, ti, ci, opts) {
  const H = ctx.H;
  const numOpts = aeNumericOpts(ctx, opts);
  opts = { ...opts, tolerance: numOpts.tolerance, scale: numOpts.scale };
  let msg = opts.checkAttributes ? attrAllEqual(ctx, ti, ci, opts) : null;
  if (ti.dclass !== ci.dclass) {
    msg = [...(msg ?? []), `target is ${ti.dclass}, current is ${ci.dclass}`];
    return msg;
  }
  const lt = tEls.length;
  const lc = cEls.length;
  if (lt !== lc) {
    msg = stripLengths(msg);
    msg.push(`Numeric: lengths (${lt}, ${lc}) differ`);
    return msg;
  }
  const naT = tEls.map((el) => isNAorNaN(H, el));
  const naC = cEls.map((el) => isNAorNaN(H, el));
  if (naT.some((v, i) => v !== naC[i])) {
    msg = [
      ...(msg ?? []),
      `'is.NA' value mismatch: ${naC.filter(Boolean).length} in current ${naT.filter(Boolean).length} in target`,
    ];
    return msg;
  }
  const out = tEls.map((el, i) => naT[i] || el === cEls[i]);
  if (out.every(Boolean)) return msg;
  const anyO = out.some(Boolean);
  const sabst0 =
    opts.countEQ && anyO
      ? tEls.filter((_, i) => out[i]).reduce((a, el) => a + Math.abs(el), 0) /
        out.filter(Boolean).length
      : 0;
  const keep = out.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  const t2 = keep.map((i) => tEls[i]);
  const c2 = keep.map((i) => cEls[i]);
  const N = t2.length;
  let scale = opts.scale;
  let what;
  if (scale === null || scale === undefined) {
    scale = sabst0 + t2.reduce((a, el) => a + Math.abs(el), 0) / N;
    if (Number.isFinite(scale) && scale > opts.tolerance) what = "relative";
    else {
      scale = 1;
      what = "absolute";
    }
  } else {
    const sc = Array.isArray(scale) ? scale : [scale];
    what = sc.every((s) => Math.abs(s - 1) < 1e-7) ? "absolute" : "scaled";
    // scale は元の長さへ rep_len してから keep で抜く（all.equal.R）
    scale = sc.length === 1 ? sc[0] : keep.map((i) => sc[i % sc.length]);
  }
  const xy =
    t2.reduce(
      (a, el, j) =>
        a +
        Math.abs(el - c2[j]) /
          (N * (Array.isArray(scale) ? scale[j] : scale)),
      0,
    );
  if (Number.isNaN(xy) || xy > opts.tolerance) {
    msg = [
      ...(msg ?? []),
      `Mean ${what} difference: ${formatNumericVec(ctx, [xy], 7, 0)[0]}`,
    ];
  }
  return msg;
}
function allEqualCharacterVals(ctx, tEls, cEls, opts, ti, ci) {
  const H = ctx.H;
  let msg =
    ti && opts.checkAttributes ? attrAllEqual(ctx, ti, ci, opts) : null;
  if (ti && ti.dclass !== ci.dclass) {
    msg = [...(msg ?? []), `target is ${ti.dclass}, current is ${ci.dclass}`];
    return msg;
  }
  let lt = tEls.length;
  let lc = cEls.length;
  let t = tEls;
  let c = cEls;
  if (lt !== lc) {
    msg = stripLengths(msg);
    const ll = Math.min(lt, lc);
    msg.push(
      `Lengths (${lt}, ${lc}) differ (string compare on first ${ll})`,
    );
    t = t.slice(0, ll);
    c = c.slice(0, ll);
  }
  const naT = t.map((el) => H.isNA(el));
  const naC = c.map((el) => H.isNA(el));
  if (naT.some((v, i) => v !== naC[i])) {
    msg = [
      ...(msg ?? []),
      `'is.NA' value mismatch: ${naC.filter(Boolean).length} in current ${naT.filter(Boolean).length} in target`,
    ];
    return msg;
  }
  const ne = t.filter((el, i) => !naT[i] && el !== c[i]).length;
  if (ne === 0) return msg;
  msg = [...(msg ?? []), ne === 1 ? "1 string mismatch" : `${ne} string mismatches`];
  return msg;
}
function allEqualRawVals(ctx, tEls, cEls, ti, ci, opts) {
  const H = ctx.H;
  let msg = opts.checkAttributes ? attrAllEqual(ctx, ti, ci, opts) : null;
  if (ti.dclass !== ci.dclass) {
    msg = [...(msg ?? []), `target is ${ti.dclass}, current is ${ci.dclass}`];
    return msg;
  }
  let lt = tEls.length;
  let lc = cEls.length;
  let t = tEls;
  let c = cEls;
  if (lt !== lc) {
    msg = stripLengths(msg);
    const ll = Math.min(lt, lc);
    msg.push(`Lengths (${lt}, ${lc}) differ (comparison on first ${ll} components)`);
    t = t.slice(0, ll);
    c = c.slice(0, ll);
  }
  const naT = t.map((el) => H.isNA(el));
  const naC = c.map((el) => H.isNA(el));
  if (naT.some((v, i) => v !== naC[i])) {
    msg = [
      ...(msg ?? []),
      `'is.NA' value mismatch: ${naC.filter(Boolean).length} in current ${naT.filter(Boolean).length} in target`,
    ];
    return msg;
  }
  const ne = t.filter((el, i) => !naT[i] && el !== c[i]).length;
  if (ne === 0) return msg;
  msg = [...(msg ?? []), ne === 1 ? "1 element mismatch" : `${ne} element mismatches`];
  return msg;
}
function allEqualListVals(ctx, tItems, cItems, tNames, cNames, ti, ci, opts) {
  let msg = opts.checkAttributes ? attrAllEqual(ctx, ti, ci, opts) : null;
  let n = tItems.length;
  if (n !== cItems.length) {
    msg = stripLengths(msg);
    n = Math.min(n, cItems.length);
    msg.push(`Length mismatch: comparison on first ${n} components`);
  }
  const useNames =
    opts.useNames &&
    tNames !== null &&
    cNames !== null &&
    tNames.length >= n &&
    cNames.length >= n &&
    n > 0
      ? true
      : opts.useNames && n === 0;
  for (let i = 0; i < n; i++) {
    const mi = allEqualDispatch(ctx, tItems[i], cItems[i], opts);
    if (Array.isArray(mi)) {
      const label =
        useNames &&
        typeof tNames?.[i] === "string" &&
        tNames[i] === cNames?.[i]
          ? `"${tNames[i]}"`
          : String(i + 1);
      msg = [...(msg ?? []), ...mi.map((s) => `Component ${label}: ${s}`)];
    }
  }
  return msg;
}
// all.equal のディスパッチ（target の型で決まる）
function allEqualDispatch(ctx, t, c, opts) {
  const ti = aeInfo(ctx, t);
  const ci = aeInfo(ctx, c);
  if (ti.kind === "df") {
    const tItems = Object.values(t.columns);
    const cItems =
      ci.kind === "df"
        ? Object.values(c.columns)
        : ci.kind === "vector"
          ? ci.els.map((el) => el)
          : [];
    return allEqualListVals(
      ctx,
      tItems,
      cItems,
      ti.names,
      ci.kind === "df" ? ci.names : ci.names,
      ti,
      ci,
      opts,
    );
  }
  if (ti.kind === "null") {
    if (ti.dclass !== ci.dclass)
      return [`target is ${ti.dclass}, current is ${ci.dclass}`];
    return null;
  }
  if (ti.mode === "numeric")
    return allEqualNumericVals(ctx, ti.els, ci.kind === "vector" ? ci.els : [], ti, ci, opts);
  if (ti.mode === "character")
    return allEqualCharacterVals(ctx, ti.els, ci.kind === "vector" ? ci.els : [], opts, ti, ci);
  // logical → all.equal.raw
  return allEqualRawVals(ctx, ti.els, ci.kind === "vector" ? ci.els : [], ti, ci, opts);
}
function hAllEqual(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["target", "current"], { dots: true });
  const t = b.req("target");
  const c = b.req("current");
  if (H.isUnknown(t) || H.isUnknown(c))
    return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
  const dotVal = (name) => {
    const d = b.dots.find((d) => d.name === name);
    return d ? d.value : undefined;
  };
  // tolerance／scale の検証は numeric 法の入口でのみ行う（aeNumericOpts）。
  // ここでは生の値を渡すだけにする。
  const opts = {
    toleranceRaw: dotVal("tolerance"),
    scaleRaw: dotVal("scale"),
    countEQ: false,
    checkAttributes: true,
    checkNames: true,
    useNames: true,
  };
  const ceV = dotVal("countEQ");
  if (ceV !== undefined) opts.countEQ = logiScalar(ctx, ceV, false) === true;
  const caV = dotVal("check.attributes");
  if (caV !== undefined) {
    const v = logiScalar(ctx, caV, H.NA);
    if (H.isNA(v)) fail(ctx, "missing value where TRUE/FALSE needed");
    opts.checkAttributes = v;
  }
  // check.names／use.names の NA は list 法（データフレーム含む）でのみ
  // "missing value where TRUE/FALSE needed" になる（実測）。原子ベクトル
  // のメソッドはこの2引数を無視する。
  const listish = isDf(t) || isDf(c);
  const cnV = dotVal("check.names");
  if (cnV !== undefined) {
    const v = logiScalar(ctx, cnV, H.NA);
    if (H.isNA(v)) {
      if (listish) fail(ctx, "missing value where TRUE/FALSE needed");
    } else opts.checkNames = v;
  }
  const unV = dotVal("use.names");
  if (unV !== undefined) {
    const v = logiScalar(ctx, unV, H.NA);
    if (H.isNA(v)) {
      if (listish) fail(ctx, "missing value where TRUE/FALSE needed");
    } else opts.useNames = v;
  }
  const res = allEqualDispatch(ctx, t, c, opts);
  return res === null ? true : res;
}

// =====================================================================
// na.contiguous（stats R na.ts.R の na.contiguous.default 移植。
// ts 型は無いため tsp は扱わない。素のベクトルでは実 R でも動作する。
// na.action 属性は na.omit の前例どおりモデルでは落とす）
// =====================================================================
function hNaContiguous(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["object"], { dots: true });
  const obj = b.req("object");
  if (H.isUnknown(obj)) return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
  if (isDf(obj)) fail(ctx, "invalid time series parameters specified");
  if (obj === null) return null;
  const els = H.vec(obj);
  if (els.length === 0) return obj;
  const good = els.map((el) => !isNAorNaN(H, el));
  if (!good.some(Boolean)) fail(ctx, "all times contain an NA");
  const n = els.length;
  const tt = [0];
  for (let i = 0; i < n; i++) tt.push(tt[i] + (good[i] ? 0 : 1));
  const maxTt = tt[n];
  const ln = new Array(maxTt + 1).fill(0);
  for (const v of tt) ln[v]++;
  const maxLn = Math.max(...ln);
  const seg = ln.indexOf(maxLn);
  const keep = [];
  for (let i = 0; i < n; i++) keep.push(tt[i + 1] === seg);
  let st = keep.indexOf(true);
  if (!good[st]) st += 1;
  const en = keep.lastIndexOf(true);
  if (st === 0 && en === n - 1) return obj;
  const names = H.namesOf(obj);
  const sub = els.slice(st, en + 1);
  return H.withNames(
    sub,
    names ? names.slice(st, en + 1) : null,
  );
}

// =====================================================================
// droplevels：因子は無いため、データフレームでは恒等（因子列が存在
// しない）、それ以外は UseMethod エラー（モデル内のクラス名で再現）。
// =====================================================================
function hDroplevels(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "except", "exclude"], { dots: true });
  const x = b.req("x");
  if (H.isUnknown(x)) return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
  if (isDf(x)) return x;
  // UseMethod のエラーは暗黙クラスで表示される（実 R 4.3.3 実測：
  // 数値ベクトルは "c('double', 'numeric')"、文字列は "character"、
  // 論理値は "logical"）。data.class の "numeric" とは別物なので注意。
  const info = x === null ? null : aeInfo(ctx, x);
  const cls =
    x === null
      ? "NULL"
      : info.dclass === "numeric"
        ? "c('double', 'numeric')"
        : info.dclass;
  fail(
    ctx,
    `no applicable method for 'droplevels' applied to an object of class "${cls}"`,
  );
}

// =====================================================================
// case.names／variable.names（default メソッド：rownames／colnames）
// =====================================================================
function dfRowNames(ctx, v) {
  const H = ctx.H;
  if (Array.isArray(v.rowNames)) return [...v.rowNames];
  return Array.from({ length: H.dfNrow(v) }, (_, i) => String(i + 1));
}
function hCaseNames(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["object"], { dots: true });
  const obj = b.req("object");
  if (H.isUnknown(obj)) return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
  if (!isDf(obj)) return null;
  return dfRowNames(ctx, obj);
}
function hVariableNames(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["object"], { dots: true });
  const obj = b.req("object");
  if (H.isUnknown(obj)) return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
  if (!isDf(obj)) return null;
  return Object.keys(obj.columns);
}

// =====================================================================
// 数値移植の基礎：pnorm（R nmath pnorm.c の pnorm_both 移植、
// log_p=FALSE・両側）と lgamma（statsdist の Lanczos 複製）
// =====================================================================
function pnormBoth(x) {
  // 戻り値 [cum, ccum]（log なし）
  const a = [
    2.2352520354606839287, 161.02823106855587881, 1067.6894854603709582,
    18154.981253343561249, 0.065682337918207449113,
  ];
  const b = [
    47.20258190468824187, 976.09855173777669322, 10260.932208618978205,
    45507.789335026729956,
  ];
  const c = [
    0.39894151208813466764, 8.8831497943883759412, 93.506656132177855979,
    597.27027639480026226, 2494.5375852903726711, 6848.1904505362823326,
    11602.651437647350124, 9842.7148383839780218, 1.0765576773720192317e-8,
  ];
  const d = [
    22.266688044328115691, 235.38790178262499861, 1519.377599407554805,
    6485.558298266760755, 18615.571640885098091, 34900.952721145977266,
    38912.003286093271411, 19685.429676859990727,
  ];
  const p = [
    0.21589853405795699, 0.1274011611602473639, 0.022235277870649807,
    0.001421619193227893466, 2.9112874951168792e-5, 0.02307344176494017303,
  ];
  const q = [
    1.28426009614491121, 0.468238212480865118, 0.0659881378689285515,
    0.00378239633202758244, 7.29751555083966205e-5,
  ];
  const M_SQRT_32 = 5.656854249492381;
  const M_1_SQRT_2PI = 0.39894228040143267794;
  if (Number.isNaN(x)) return [NaN, NaN];
  const eps = DBL_EPS * 0.5;
  const y = Math.abs(x);
  let cum, ccum;
  const doDel = (X) => {
    const xsq = Math.trunc(X * 16) / 16; // ldexp(trunc(ldexp(X,4)),-4)
    const del = (X - xsq) * (X + xsq);
    cum = Math.exp(-xsq * (xsq / 2)) * Math.exp(-del / 2) * doDel.temp;
    ccum = 1.0 - cum;
  };
  if (y <= 0.67448975) {
    let xnum, xden;
    if (y > eps) {
      const xsq = x * x;
      xnum = a[4] * xsq;
      xden = xsq;
      for (let i = 0; i < 3; i++) {
        xnum = (xnum + a[i]) * xsq;
        xden = (xden + b[i]) * xsq;
      }
    } else xnum = xden = 0.0;
    const temp = (x * (xnum + a[3])) / (xden + b[3]);
    cum = 0.5 + temp;
    ccum = 0.5 - temp;
  } else if (y <= M_SQRT_32) {
    let xnum = c[8] * y;
    let xden = y;
    for (let i = 0; i < 7; i++) {
      xnum = (xnum + c[i]) * y;
      xden = (xden + d[i]) * y;
    }
    doDel.temp = (xnum + c[7]) / (xden + d[7]);
    doDel(y);
    if (x > 0) {
      const t = cum;
      cum = ccum;
      ccum = t;
    }
  } else if (-37.5193 < x && x < 8.2924) {
    // lower_tail 側の条件（pnorm_both の (lower && ...) 分岐）
    const xsq = 1.0 / (x * x);
    let xnum = p[5] * xsq;
    let xden = xsq;
    for (let i = 0; i < 4; i++) {
      xnum = (xnum + p[i]) * xsq;
      xden = (xden + q[i]) * xsq;
    }
    let temp = xsq * ((xnum + p[4]) / (xden + q[4]));
    temp = (M_1_SQRT_2PI - temp) / y;
    doDel.temp = temp;
    doDel(x);
    if (x > 0) {
      const t = cum;
      cum = ccum;
      ccum = t;
    }
  } else {
    if (x > 0) {
      cum = 1;
      ccum = 0;
    } else {
      cum = 0;
      ccum = 1;
    }
  }
  return [cum, ccum];
}
const pnormCdf = (x) => pnormBoth(x)[0];
// Lanczos log gamma（functions-advanced-statsdist.js の lgammaAbs を複製。
// ptukey の lgammafn 用：引数は正の範囲のみで使う）
const LANCZOS_E6 = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];
function lgammaE6(v) {
  if (Number.isInteger(v) && v >= 1) {
    let s = 0;
    for (let i = 2; i < v; i++) s += Math.log(i);
    return s;
  }
  if (v < 0.5)
    return (
      Math.log(Math.PI) -
      Math.log(Math.abs(Math.sin(Math.PI * v))) -
      lgammaE6(1 - v)
    );
  const z = v - 1;
  let x = LANCZOS_E6[0];
  for (let i = 1; i < LANCZOS_E6.length; i++) x += LANCZOS_E6[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

// =====================================================================
// ptukey／qtukey（R nmath ptukey.c／qtukey.c の忠実移植）
// =====================================================================
function wprobE6(w, rr, cc) {
  const nleg = 12;
  const ihalf = 6;
  const C1 = -30.0;
  const C2 = -50.0;
  const C3 = 60.0;
  const bb = 8.0;
  const wlar = 3.0;
  const wincr1 = 2.0;
  const wincr2 = 3.0;
  const xleg = [
    0.981560634246719250690549090149, 0.904117256370474856678465866119,
    0.769902674194304687036893833213, 0.587317954286617447296702418941,
    0.367831498998180193752691536644, 0.125233408511468915472441369464,
  ];
  const aleg = [
    0.047175336386511827194615961485, 0.106939325995318430960254718194,
    0.160078328543346226334652529543, 0.203167426723065921749064455810,
    0.233492536538354808760849898925, 0.249147045813402785000562436043,
  ];
  const M_1_SQRT_2PI = 0.39894228040143267794;
  const qsqz = w * 0.5;
  if (qsqz >= bb) return 1.0;
  let pr_w = 2 * pnormCdf(qsqz) - 1.0;
  if (pr_w >= Math.exp(C2 / cc)) pr_w = Math.pow(pr_w, cc);
  else pr_w = 0.0;
  const wincr = w > wlar ? wincr1 : wincr2;
  let blb = qsqz;
  const binc = (bb - qsqz) / wincr;
  let bub = blb + binc;
  let einsum = 0.0;
  const cc1 = cc - 1.0;
  for (let wi = 1; wi <= wincr; wi++) {
    let elsum = 0.0;
    const a = 0.5 * (bub + blb);
    const b = 0.5 * (bub - blb);
    for (let jj = 1; jj <= nleg; jj++) {
      let j, xx;
      if (ihalf < jj) {
        j = nleg - jj + 1;
        xx = xleg[j - 1];
      } else {
        j = jj;
        xx = -xleg[j - 1];
      }
      const c = b * xx;
      const ac = a + c;
      const qexpo = ac * ac;
      if (qexpo > C3) break;
      const pplus = 2 * pnormCdf(ac);
      const pminus = 2 * pnormCdf(ac - w); // pnorm(ac, mean=w, sd=1)
      const rinsumBase = pplus * 0.5 - pminus * 0.5;
      if (rinsumBase >= Math.exp(C1 / cc1)) {
        const rinsum =
          aleg[j - 1] * Math.exp(-0.5 * qexpo) * Math.pow(rinsumBase, cc1);
        elsum += rinsum;
      }
    }
    elsum *= 2.0 * b * cc * M_1_SQRT_2PI;
    einsum += elsum;
    blb = bub;
    bub += binc;
  }
  pr_w += einsum;
  if (pr_w <= Math.exp(C1 / rr)) return 0.0;
  pr_w = Math.pow(pr_w, rr);
  if (pr_w >= 1.0) return 1.0;
  return pr_w;
}
function ptukeyCore(q, rr, cc, df, lowerTail, logP, warnSink) {
  const nlegq = 16;
  const ihalfq = 8;
  const eps1 = -30.0;
  const eps2 = 1.0e-14;
  const dhaf = 100.0;
  const dquar = 800.0;
  const deigh = 5000.0;
  const dlarg = 25000.0;
  const ulen1 = 1.0;
  const ulen2 = 0.5;
  const ulen3 = 0.25;
  const ulen4 = 0.125;
  const xlegq = [
    0.989400934991649932596154173450, 0.944575023073232576077988415535,
    0.865631202387831743880467897712, 0.755404408355003033895101194847,
    0.617876244402643748446671764049, 0.458016777657227386342419442984,
    0.281603550779258913230460501460, 0.950125098376374401853193354250e-1,
  ];
  const alegq = [
    0.271524594117540948517805724560e-1, 0.622535239386478928628438369944e-1,
    0.951585116824927848099251076022e-1, 0.124628971255533872052476282192,
    0.149595988816576732081501730547, 0.169156519395002538189312079030,
    0.182603415044923588866763667969, 0.189450610455068496285396723208,
  ];
  const M_LN2 = 0.69314718055994530942;
  const dtVal = (v) => {
    if (logP) return lowerTail ? Math.log(v) : Math.log1p(-v);
    return lowerTail ? v : 1 - v;
  };
  if (Number.isNaN(q) || Number.isNaN(rr) || Number.isNaN(cc) || Number.isNaN(df))
    return NaN;
  if (q <= 0) return dtVal(0);
  if (df < 2 || rr < 1 || cc < 2) return NaN;
  if (!Number.isFinite(q)) return dtVal(1);
  if (df > dlarg) return dtVal(wprobE6(q, rr, cc));
  const f2 = df * 0.5;
  let f2lf = f2 * Math.log(df) - df * M_LN2 - lgammaE6(f2);
  const f21 = f2 - 1.0;
  const ff4 = df * 0.25;
  let ulen;
  if (df <= dhaf) ulen = ulen1;
  else if (df <= dquar) ulen = ulen2;
  else if (df <= deigh) ulen = ulen3;
  else ulen = ulen4;
  f2lf += Math.log(ulen);
  let ans = 0.0;
  let otsum = 0.0;
  for (let i = 1; i <= 50; i++) {
    otsum = 0.0;
    const twa1 = (2 * i - 1) * ulen;
    for (let jj = 1; jj <= nlegq; jj++) {
      let j, t1, qsqz;
      if (ihalfq < jj) {
        j = jj - ihalfq - 1;
        t1 =
          f2lf +
          f21 * Math.log(twa1 + xlegq[j] * ulen) -
          (xlegq[j] * ulen + twa1) * ff4;
      } else {
        j = jj - 1;
        t1 =
          f2lf +
          f21 * Math.log(twa1 - xlegq[j] * ulen) +
          (xlegq[j] * ulen - twa1) * ff4;
      }
      if (t1 >= eps1) {
        if (ihalfq < jj) qsqz = q * Math.sqrt((xlegq[j] * ulen + twa1) * 0.5);
        else qsqz = q * Math.sqrt((-xlegq[j] * ulen + twa1) * 0.5);
        const wprb = wprobE6(qsqz, rr, cc);
        const rotsum = wprb * alegq[j] * Math.exp(t1);
        otsum += rotsum;
      }
    }
    if (i * ulen >= 1.0 && otsum <= eps2) break;
    ans += otsum;
  }
  if (otsum > eps2 && warnSink) warnSink.push("ptukey");
  if (ans > 1.0) ans = 1.0;
  return dtVal(ans);
}
function qinvE6(p, c, v) {
  const p0 = 0.322232421088;
  const q0 = 0.993484626060e-01;
  const p1 = -1.0;
  const q1 = 0.588581570495;
  const p2 = -0.342242088547;
  const q2 = 0.531103462366;
  const p3 = -0.204231210125;
  const q3 = 0.103537752850;
  const p4 = -0.453642210148e-04;
  const q4 = 0.38560700634e-02;
  const c1 = 0.8832;
  const c2 = 0.2368;
  const c3 = 1.214;
  const c4 = 1.208;
  const c5 = 1.4142;
  const vmax = 120.0;
  const ps = 0.5 - 0.5 * p;
  const yi = Math.sqrt(Math.log(1.0 / (ps * ps)));
  let t =
    yi +
    ((((yi * p4 + p3) * yi + p2) * yi + p1) * yi + p0) /
      ((((yi * q4 + q3) * yi + q2) * yi + q1) * yi + q0);
  if (v < vmax) t += ((t * t * t + t) / v / 4.0);
  let q = c1 - c2 * t;
  if (v < vmax) q += -c3 / v + (c4 * t) / v;
  return t * (q * Math.log(c - 1.0) + c5);
}
function qtukeyCore(p, rr, cc, df, lowerTail, logP, warnSink) {
  const eps = 0.0001;
  const maxiter = 50;
  if (Number.isNaN(p) || Number.isNaN(rr) || Number.isNaN(cc) || Number.isNaN(df)) {
    if (warnSink) warnSink.push("qtukey-domain");
    return p + rr + cc + df;
  }
  if (df < 2 || rr < 1 || cc < 2) return NaN;
  // R_Q_P01_boundaries（log_p=FALSE/TRUE の境界）
  if (logP) {
    if (p > 0) return NaN;
    if (p === -Infinity) return lowerTail ? 0 : Infinity;
    if (p === 0) return lowerTail ? Infinity : 0;
    p = lowerTail ? Math.exp(p) : -Math.expm1(p);
  } else {
    if (p < 0 || p > 1) return NaN;
    if (p === 0) return lowerTail ? 0 : Infinity;
    if (p === 1) return lowerTail ? Infinity : 0;
    if (!lowerTail) p = 1 - p;
  }
  let ans = 0.0;
  const x0Init = qinvE6(p, cc, df);
  let x0 = x0Init;
  let valx0 = ptukeyCore(x0, rr, cc, df, true, false, warnSink) - p;
  let x1;
  if (valx0 > 0.0) x1 = Math.max(0.0, x0 - 1.0);
  else x1 = x0 + 1.0;
  let valx1 = ptukeyCore(x1, rr, cc, df, true, false, warnSink) - p;
  for (let iter = 1; iter < maxiter; iter++) {
    ans = x1 - (valx1 * (x1 - x0)) / (valx1 - valx0);
    valx0 = valx1;
    x0 = x1;
    if (ans < 0.0) {
      ans = 0.0;
      valx1 = -p;
    }
    valx1 = ptukeyCore(ans, rr, cc, df, true, false, warnSink) - p;
    x1 = ans;
    const xabs = Math.abs(x1 - x0);
    if (xabs < eps) return ans;
  }
  if (warnSink) warnSink.push("qtukey-noconv");
  return ans;
}

// ---- フラグ取得（statsdist の flagVal を複製：NA フラグは TRUE 扱い）
function flagValE6(ctx, b, name, dflt) {
  if (!b.has(name)) return dflt;
  const raw = b.val(name);
  if (ctx.H.isUnknown(raw)) return raw;
  if (raw === null || raw === undefined) fail(ctx, "argument is of length zero");
  const els = ctx.H.vec(raw);
  if (!els.length) fail(ctx, "argument is of length zero");
  const el = els[0];
  if (ctx.H.isNA(el) || ctx.H.isNaNVal(el)) return true;
  if (typeof el === "boolean") return el;
  if (typeof el === "number") return el !== 0;
  if (typeof el === "string") {
    if (["TRUE", "T", "True", "true"].includes(el)) return true;
    if (["FALSE", "F", "False", "false"].includes(el)) return false;
  }
  fail(ctx, "argument is not interpretable as logical");
}
// ---- ptukey／qtukey の R 側ラッパー（distn.c 型のベクトル化）
function tukeyRun(ctx, kind) {
  const H = ctx.H;
  const main = kind === "p" ? "q" : "p";
  const b = bindArgs(ctx, [main, "nmeans", "df", "nranges", "lower.tail", "log.p"]);
  for (const f of [main, "nmeans", "df", "nranges"])
    if (b.has(f) && H.isUnknown(b.val(f))) return b.val(f);
  const lowerTail = flagValE6(ctx, b, "lower.tail", true);
  if (H.isUnknown(lowerTail)) return lowerTail;
  const logP = flagValE6(ctx, b, "log.p", false);
  if (H.isUnknown(logP)) return logP;
  const P = {
    [main]: numVecE6(ctx, b.req(main)),
    nmeans: numVecE6(ctx, b.req("nmeans")),
    df: numVecE6(ctx, b.req("df")),
    nranges: b.has("nranges") ? numVecE6(ctx, b.val("nranges")) : [1],
  };
  let n = 1;
  let zeroLen = false;
  for (const arr of Object.values(P)) {
    if (arr.length === 0) zeroLen = true;
    n = Math.max(n, arr.length);
  }
  if (zeroLen) return [];
  const warnSink = [];
  const out = new Array(n);
  let nanProduced = false;
  for (let i = 0; i < n; i++) {
    const q = P[main][i % P[main].length];
    const nm = P.nmeans[i % P.nmeans.length];
    const dfv = P.df[i % P.df.length];
    const nr = P.nranges[i % P.nranges.length];
    if (H.isNA(q) || H.isNA(nm) || H.isNA(dfv) || H.isNA(nr)) {
      out[i] = H.NA;
      continue;
    }
    if (
      Number.isNaN(q) || Number.isNaN(nm) || Number.isNaN(dfv) || Number.isNaN(nr)
    ) {
      out[i] = NaN;
      continue;
    }
    const r =
      kind === "p"
        ? ptukeyCore(q, nr, nm, dfv, lowerTail, logP, warnSink)
        : qtukeyCore(q, nr, nm, dfv, lowerTail, logP, warnSink);
    out[i] = r;
    if (Number.isNaN(r)) nanProduced = true;
  }
  if (warnSink.includes("ptukey"))
    warn(ctx, "ptukey で完全な精度に到達しませんでした（full precision was not achieved in 'ptukey'）");
  if (warnSink.includes("qtukey-noconv"))
    warn(ctx, "qtukey が収束しませんでした（qtukey did not converge）");
  if (warnSink.includes("qtukey-domain") || nanProduced)
    warn(ctx, "NaNが生成されました（NaNs produced）");
  const srcNames = H.namesOf(b.val(main));
  if (srcNames && P[main].length === n) return H.withNames(out, srcNames);
  return out;
}
const hPtukey = (ctx) => tukeyRun(ctx, "p");
const hQtukey = (ctx) => tukeyRun(ctx, "q");

// =====================================================================
// Smirnov 分布（stats R ks.test.R の psmirnov／qsmirnov と
// stats/src/ks.c の pkstwo／psmirnov_exact の移植）
// =====================================================================
function pkstwoE6(x, tol) {
  const k_max = Math.floor(Math.sqrt(2 - Math.log(tol)));
  const M_1_SQRT_2PI = 0.39894228040143267794;
  if (x < 1) {
    const z = -((Math.PI / 2) * (Math.PI / 4)) / (x * x);
    const w = Math.log(x);
    let s = 0;
    for (let k = 1; k < k_max; k += 2) s += Math.exp(k * k * z - w);
    return s / M_1_SQRT_2PI;
  }
  const z = -2 * x * x;
  let s = -1;
  let k = 1;
  let oldV = 0;
  let newV = 1;
  while (Math.abs(oldV - newV) > tol) {
    oldV = newV;
    newV += 2 * s * Math.exp(z * k * k);
    s *= -1;
    k++;
  }
  return newV;
}
const smirnovTestOne = (q, r, s) => r - s >= q;
const smirnovTestTwo = (q, r, s) => Math.abs(r - s) >= q;
function psmirnovUniqLower(q, m, n, two) {
  const test = two ? smirnovTestTwo : smirnovTestOne;
  const u = new Array(n + 1);
  u[0] = 1.0;
  for (let j = 1; j <= n; j++) u[j] = test(q, 0.0, j / n) ? 0.0 : u[j - 1];
  for (let i = 1; i <= m; i++) {
    const w = i / (i + n);
    u[0] = test(q, i / m, 0.0) ? 0.0 : w * u[0];
    for (let j = 1; j <= n; j++) {
      u[j] = test(q, i / m, j / n) ? 0.0 : w * u[j] + u[j - 1];
    }
  }
  return u[n];
}
function psmirnovUniqUpper(q, m, n, two) {
  const test = two ? smirnovTestTwo : smirnovTestOne;
  const u = new Array(n + 1);
  u[0] = 0.0;
  for (let j = 1; j <= n; j++) u[j] = test(q, 0.0, j / n) ? 1.0 : u[j - 1];
  for (let i = 1; i <= m; i++) {
    if (test(q, i / m, 0.0)) u[0] = 1.0;
    for (let j = 1; j <= n; j++) {
      if (test(q, i / m, j / n)) u[j] = 1.0;
      else {
        const v = i / (i + j);
        const w = j / (i + j);
        u[j] = v * u[j] + w * u[j - 1];
      }
    }
  }
  return u[n];
}
function psmirnovTiesLower(q, m, n, z, two) {
  const test = two ? smirnovTestTwo : smirnovTestOne;
  const u = new Array(n + 1);
  u[0] = 1.0;
  for (let j = 1; j <= n; j++)
    u[j] = test(q, 0.0, j / n) && z[j] ? 0.0 : u[j - 1];
  for (let i = 1; i <= m; i++) {
    const w = i / (i + n);
    u[0] = test(q, i / m, 0.0) && z[i] ? 0.0 : w * u[0];
    for (let j = 1; j <= n; j++) {
      u[j] = test(q, i / m, j / n) && z[i + j] ? 0.0 : w * u[j] + u[j - 1];
    }
  }
  return u[n];
}
function psmirnovTiesUpper(q, m, n, z, two) {
  const test = two ? smirnovTestTwo : smirnovTestOne;
  const u = new Array(n + 1);
  u[0] = 0.0;
  for (let j = 1; j <= n; j++)
    u[j] = test(q, 0.0, j / n) && z[j] ? 1.0 : u[j - 1];
  for (let i = 1; i <= m; i++) {
    if (test(q, i / m, 0.0) && z[i]) u[0] = 1.0;
    for (let j = 1; j <= n; j++) {
      if (test(q, i / m, j / n) && z[i + j]) u[j] = 1.0;
      else {
        const v = i / (i + j);
        const w = j / (i + j);
        u[j] = v * u[j] + w * u[j - 1];
      }
    }
  }
  return u[n];
}
// z（併合データ値）→ C の z フラグ列（長さ length(z)+1）。
// psmirnov_exact（ks.test.R）の処理そのまま：diff(sort(z)) != 0 の
// any が FALSE（全て同値）なら NULL（uniq 経路）。sort は na.last=TRUE
// で NA／NaN を末尾へ送り、その差分は NA になる。any が NA になると
// 実 R は "missing value where TRUE/FALSE needed" で停止する。NA の
// 差分フラグは C 側で NA_INTEGER（非ゼロ）として読まれるため 1 とする。
// フラグ列は C から i+j（最大で nx+ny）まで参照されるため、相異なる
// 値を含む z が nx+ny より短いと実 R では範囲外参照の未定義動作に
// なる。その場合は誤値を避けて名指しで停止する。
function smirnovZFlags(ctx, zVal, nx, ny) {
  const H = ctx.H;
  if (zVal === null || zVal === undefined) return null;
  const els = numVecE6(ctx, zVal);
  const isMiss = (el) =>
    H.isNA(el) || (typeof el === "number" && Number.isNaN(el));
  const vals = els.filter((el) => !isMiss(el)).sort((a, b) => a - b);
  const sorted = [...vals, ...els.filter(isMiss)];
  const d = [];
  for (let i = 0; i + 1 < sorted.length; i++)
    d.push(
      isMiss(sorted[i]) || isMiss(sorted[i + 1])
        ? null
        : sorted[i + 1] !== sorted[i],
    );
  if (d.some((v) => v === true)) {
    if (els.length < nx + ny)
      fail(
        ctx,
        "相異なる値を含む z の長さが sizes の合計より短い場合、実 R では範囲外参照の未定義動作になるため未対応です",
      );
    return [0, ...d.map((v) => (v === false ? 0 : 1)), 1];
  }
  if (d.some((v) => v === null))
    fail(ctx, "missing value where TRUE/FALSE needed");
  return null;
}
function psmirnovVec(ctx, qEls, nx, ny, zFlags, two, exact, lower, logP) {
  const H = ctx.H;
  const out = new Array(qEls.length);
  const ind = [];
  qEls.forEach((q, i) => {
    if (H.isNA(q) || Number.isNaN(q) || q < -1 || q > 1) out[i] = H.NA;
    else ind.push(i);
  });
  if (!exact) {
    const n = (nx * ny) / (nx + ny);
    for (const i of ind) {
      const q = qEls[i];
      let ret;
      if (two) {
        ret = pkstwoE6(Math.sqrt(n) * q, 1e-6);
        if (q < 2.220446049250313e-16) ret = 0;
      } else ret = 1 - Math.exp(-2 * n * q * q);
      out[i] = logP
        ? lower
          ? Math.log(ret)
          : Math.log1p(-ret)
        : lower
          ? ret
          : 1 - ret;
    }
    return out;
  }
  let mcFallback = false;
  for (const i of ind) {
    const q = qEls[i];
    const qq = (0.5 + Math.floor(q * nx * ny - 1e-7)) / (nx * ny);
    let p;
    if (zFlags === null)
      p = lower
        ? psmirnovUniqLower(qq, nx, ny, two)
        : psmirnovUniqUpper(qq, nx, ny, two);
    else
      p = lower
        ? psmirnovTiesLower(qq, nx, ny, zFlags, two)
        : psmirnovTiesUpper(qq, nx, ny, zFlags, two);
    // 実 R の psmirnov は、log.p 指定時に厳密確率の対数が非有限値
    // （確率 0 → log = -Inf）になると警告のうえ全体をモンテカルロ
    // 近似へ切り替える。モンテカルロは乱数依存のため、高度層の乱数系
    // 規約どおり全体を未知値として返す。
    if (logP && p === 0) mcFallback = true;
    out[i] = logP ? Math.log(p) : p;
  }
  if (mcFallback) {
    warn(
      ctx,
      "computation of exact probability failed, returning Monte Carlo approximation",
    );
    return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
  }
  return out;
}
function smirnovSizes(ctx, b) {
  const H = ctx.H;
  const sizes = b.req("sizes");
  if (isDf(sizes)) fail(ctx, "argument 'sizes' must be a vector of length 2");
  const els = H.vec(sizes);
  if (els.length !== 2)
    fail(ctx, "argument 'sizes' must be a vector of length 2");
  const conv = els.map((el) => {
    if (H.isNA(el)) fail(ctx, "missing value where TRUE/FALSE needed");
    if (typeof el === "number") return el;
    if (typeof el === "boolean") return el ? 1 : 0;
    fail(ctx, "argument 'sizes' must be a vector of length 2");
  });
  let [nx, ny] = conv;
  if (nx < 1) fail(ctx, "not enough 'x' data");
  if (ny < 1) fail(ctx, "not enough 'y' data");
  nx = Math.floor(nx);
  ny = Math.floor(ny);
  return [nx, ny];
}
function hPsmirnov(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, [
    "q", "sizes", "z", "two.sided", "exact", "simulate", "B", "lower.tail", "log.p",
  ]);
  const qIn = b.req("q");
  if (H.isUnknown(qIn)) return qIn;
  if (isDf(qIn)) fail(ctx, "argument 'q' must be numeric");
  const qEls = H.vec(qIn).map((el) => {
    if (H.isNA(el)) return H.NA;
    if (typeof el === "number") return el;
    fail(ctx, "argument 'q' must be numeric");
  });
  const [nx, ny] = smirnovSizes(ctx, b);
  const two = flagValE6(ctx, b, "two.sided", true);
  if (H.isUnknown(two)) return two;
  const exactF = flagValE6(ctx, b, "exact", true);
  if (H.isUnknown(exactF)) return exactF;
  const simulate = flagValE6(ctx, b, "simulate", false);
  if (H.isUnknown(simulate)) return simulate;
  const lower = flagValE6(ctx, b, "lower.tail", true);
  if (H.isUnknown(lower)) return lower;
  const logP = flagValE6(ctx, b, "log.p", false);
  if (H.isUnknown(logP)) return logP;
  if (simulate) return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
  const zFlags = smirnovZFlags(ctx, b.has("z") ? b.val("z") : null, nx, ny);
  return psmirnovVec(ctx, qEls, nx, ny, zFlags, two, exactF && !simulate, lower, logP);
}
function hQsmirnov(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, [
    "p", "sizes", "z", "two.sided", "exact", "simulate", "B",
  ]);
  // FIX58-R（R15-06）：実 R 4.3.3 の qsmirnov 本体は sizes を
  // p より先に強制する（qsmirnov()／qsmirnov(0.5) とも "sizes"
  // の missing）。sizes の欠落だけ先に判定する。
  if (!b.has("sizes")) b.req("sizes");
  const pIn = b.req("p");
  if (pIn === null)
    fail(
      ctx,
      "p に NULL を指定した場合のリスト形式の戻り値は、値モデルで表現できないため未対応です",
    );
  if (H.isUnknown(pIn)) return pIn;
  const [nx, ny] = smirnovSizes(ctx, b);
  const two = flagValE6(ctx, b, "two.sided", true);
  if (H.isUnknown(two)) return two;
  const exactF = flagValE6(ctx, b, "exact", true);
  if (H.isUnknown(exactF)) return exactF;
  const simulate = flagValE6(ctx, b, "simulate", false);
  if (H.isUnknown(simulate)) return simulate;
  if (simulate) return ctx.api.freshUnknown(ctx.name + "の実行時の値", ctx.s);
  let stat;
  if (nx * ny < 1e4) {
    const set = new Set();
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= ny; j++) set.add(i / nx - j / ny);
    stat = [...set].sort((a, b2) => a - b2);
  } else {
    stat = [];
    for (let k = -10000; k <= 10000; k++) stat.push(k / 10001);
  }
  if (two) stat = stat.map((v) => Math.abs(v));
  const zFlags = smirnovZFlags(ctx, b.has("z") ? b.val("z") : null, nx, ny);
  const prb = psmirnovVec(ctx, stat, nx, ny, zFlags, two, exactF, true, false);
  const pEls = H.vec(pIn).map((el) => {
    if (H.isNA(el)) return H.NA;
    if (typeof el === "number") return el;
    fail(ctx, "argument 'p' must be numeric");
  });
  let warned = false;
  return pEls.map((p) => {
    if (H.isNA(p) || Number.isNaN(p) || p < 0 || p > 1) return H.NA;
    let best = Infinity;
    for (let i = 0; i < stat.length; i++)
      if (prb[i] >= p && stat[i] < best) best = stat[i];
    if (best === Infinity && !warned) {
      warned = true;
      warn(ctx, "no non-missing arguments to min; returning Inf");
    }
    return best;
  });
}

// =====================================================================
// Bessel 関数（R nmath bessel_j.c／bessel_y.c／bessel_i.c／bessel_k.c と
// gamma_cody.c の忠実移植。コアは C の 1-based 添字のまま転写する）
// =====================================================================
function sinpiE6(x) {
  if (Number.isNaN(x)) return x;
  if (!Number.isFinite(x)) return NaN;
  const r = x % 2;
  if (r === 0 || r === 1 || r === -1) return 0;
  if (r === 0.5) return 1;
  if (r === -0.5) return -1;
  if (r === 1.5) return -1;
  if (r === -1.5) return 1;
  return Math.sin(Math.PI * r);
}
function cospiE6(x) {
  if (Number.isNaN(x)) return x;
  if (!Number.isFinite(x)) return NaN;
  const r = Math.abs(x % 2);
  if (r === 0) return 1;
  if (r === 1) return -1;
  if (r === 0.5 || r === 1.5) return 0;
  return Math.cos(Math.PI * r);
}
function gammaCody(x) {
  const sqrtpi = 0.9189385332046727417803297;
  const xbig = 171.624;
  const p = [
    -1.71618513886549492533811, 24.7656508055759199108314,
    -379.804256470945635097577, 629.331155312818442661052,
    866.966202790413211295064, -31451.2729688483675254357,
    -36144.4134186911729807069, 66456.1438202405440627855,
  ];
  const q = [
    -30.8402300119738975254353, 315.350626979604161529144,
    -1015.15636749021914166146, -3107.77167157231109440444,
    22538.1184209801510330112, 4755.84627752788110767815,
    -134659.959864969306392456, -115132.259675553483497211,
  ];
  const c = [
    -0.001910444077728, 8.4171387781295e-4, -5.952379913043012e-4,
    7.93650793500350248e-4, -0.002777777777777681622553,
    0.08333333333333333331554247, 0.0057083835261,
  ];
  let parity = 0;
  let fact = 1.0;
  let n = 0;
  let y = x;
  let res;
  if (y <= 0.0) {
    y = -x;
    const yi0 = Math.trunc(y);
    const res0 = y - yi0;
    if (res0 !== 0.0) {
      if (yi0 !== Math.trunc(yi0 * 0.5) * 2.0) parity = 1;
      fact = -Math.PI / sinpiE6(res0);
      y += 1.0;
    } else return Infinity;
  }
  if (y < DBL_EPS) {
    if (y >= 2.2250738585072014e-308) res = 1.0 / y;
    else return Infinity;
  } else if (y < 12.0) {
    const yi = y;
    let z;
    if (y < 1.0) {
      z = y;
      y += 1.0;
    } else {
      n = Math.trunc(y) - 1;
      y -= n;
      z = y - 1.0;
    }
    let xnum = 0.0;
    let xden = 1.0;
    for (let i = 0; i < 8; i++) {
      xnum = (xnum + p[i]) * z;
      xden = xden * z + q[i];
    }
    res = xnum / xden + 1.0;
    if (yi < y) {
      res /= yi;
    } else if (yi > y) {
      for (let i = 0; i < n; i++) {
        res *= y;
        y += 1.0;
      }
    }
  } else {
    if (y <= xbig) {
      const ysq = y * y;
      let sum = c[6];
      for (let i = 0; i < 6; i++) sum = sum / ysq + c[i];
      sum = sum / y - y + sqrtpi;
      sum += (y - 0.5) * Math.log(y);
      res = Math.exp(sum);
    } else return Infinity;
  }
  if (parity) res = -res;
  if (fact !== 1.0) res = fact / res;
  return res;
}
// Bessel の定数（bessel.h）
const ENSIG_BESS = 1e16;
const RTNSIG_BESS = 1e-4;
const ENMTEN_BESS = 8.9e-308;
const ENTEN_BESS = 1e308;
const EXPARG_BESS = 709.0;
const XLRG_BESS_IJ = 1e5;
const XLRG_BESS_Y = 1e8;
const THRESH_BESS_Y = 16.0;
const XMAX_BESS_K = 705.342;
const SQXMIN_BESS_K = 1.49e-154;
const M_EPS_SINC = 2.149e-8;
// J_bessel 本体（b は長さ nb+1 の 1-based 配列）。{b, ncalc} を返す
function JBessel(x, alpha, nb) {
  const pi2 = 0.636619772367581343075535;
  const twopi1 = 6.28125;
  const twopi2 = 0.001935307179586476925286767;
  const fact = [
    1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800, 39916800,
    479001600, 6227020800, 87178291200, 1.307674368e12, 2.0922789888e13,
    3.55687428096e14, 6.402373705728e15, 1.21645100408832e17,
    2.43290200817664e18, 5.109094217170944e19, 1.12400072777760768e21,
    2.585201673888497664e22, 6.2044840173323943936e23,
  ];
  const b = new Array(nb + 1).fill(0);
  let ncalc;
  const nu = alpha;
  const twonu = nu + nu;
  if (nb > 0 && x >= 0.0 && 0.0 <= nu && nu < 1.0) {
    ncalc = nb;
    if (x > XLRG_BESS_IJ) {
      for (let i = 1; i <= nb; i++) b[i] = 0.0;
      return { b, ncalc, rangeWarn: true };
    }
    const intx = Math.trunc(x);
    for (let i = 1; i <= nb; i++) b[i] = 0.0;
    if (x < RTNSIG_BESS) {
      let alpem = 1.0 + nu;
      const halfx = x > ENMTEN_BESS ? 0.5 * x : 0.0;
      let aa =
        nu !== 0.0 ? Math.pow(halfx, nu) / (nu * gammaCody(nu)) : 1.0;
      const bb = x + 1.0 > 1.0 ? -halfx * halfx : 0.0;
      b[1] = aa + (aa * bb) / alpem;
      if (x !== 0.0 && b[1] === 0.0) ncalc = 0;
      if (nb !== 1) {
        if (x <= 0.0) {
          for (let n = 2; n <= nb; n++) b[n] = 0.0;
        } else {
          let tover;
          if (bb === 0.0) tover = (ENMTEN_BESS + ENMTEN_BESS) / x;
          else tover = ENMTEN_BESS / bb;
          const cc = halfx;
          for (let n = 2; n <= nb; n++) {
            aa /= alpem;
            alpem += 1.0;
            aa *= cc;
            if (aa <= tover * alpem) aa = 0.0;
            b[n] = aa + (aa * bb) / alpem;
            if (b[n] === 0.0 && ncalc > n) ncalc = n - 1;
          }
        }
      }
    } else if (x > 25.0 && nb <= intx + 1) {
      const xc = Math.sqrt(pi2 / x);
      const xin = 1 / (64 * x * x);
      let m;
      if (x >= 130.0) m = 4;
      else if (x >= 35.0) m = 8;
      else m = 11;
      const xm = 4.0 * m;
      const t0 = Math.trunc(x / (twopi1 + twopi2) + 0.5);
      const z = x - t0 * twopi1 - t0 * twopi2 - (nu + 0.5) / pi2;
      let vsin = Math.sin(z);
      let vcos = Math.cos(z);
      let gnu = twonu;
      for (let i = 1; i <= 2; i++) {
        let s = ((xm - 1.0 - gnu) * (xm - 1.0 + gnu) * xin) / 2;
        let t = (gnu - (xm - 3.0)) * (gnu + (xm - 3.0));
        let t1 = (gnu - (xm + 1.0)) * (gnu + (xm + 1.0));
        let k = m + m;
        let capp = (s * t) / fact[k];
        let capq = (s * t1) / fact[k + 1];
        let xk = xm;
        for (; k >= 4; k -= 2) {
          xk -= 4.0;
          s = (xk - 1.0 - gnu) * (xk - 1.0 + gnu);
          t1 = t;
          t = (gnu - (xk - 3.0)) * (gnu + (xk - 3.0));
          capp = (capp + 1.0 / fact[k - 2]) * s * t * xin;
          capq = (capq + 1.0 / fact[k - 1]) * s * t1 * xin;
        }
        capp += 1.0;
        capq = (capq + 1.0) * (gnu * gnu - 1.0) * (0.125 / x);
        b[i] = xc * (capp * vcos - capq * vsin);
        if (nb === 1) return { b, ncalc };
        const tv = vsin;
        vsin = -vcos;
        vcos = tv;
        gnu += 2.0;
      }
      if (nb > 2) {
        let j = 3;
        for (gnu = twonu + 2.0; j <= nb; j++, gnu += 2.0)
          b[j] = (gnu * b[j - 1]) / x - b[j - 2];
      }
    } else {
      const nbmx = nb - intx;
      let n = intx + 1;
      let en = n + n + twonu;
      let plast = 1.0;
      let p = en / x;
      let test = ENSIG_BESS + ENSIG_BESS;
      let tover, nstart, nend, pold, psave, psavel;
      let gotoL190 = false;
      if (nbmx >= 3) {
        tover = ENTEN_BESS / ENSIG_BESS;
        nstart = intx + 2;
        nend = nb - 1;
        en = nstart + nstart - 2.0 + twonu;
        let broke = false;
        for (let k = nstart; k <= nend; k++) {
          n = k;
          en += 2.0;
          pold = plast;
          plast = p;
          p = (en * plast) / x - pold;
          if (p > tover) {
            tover = ENTEN_BESS;
            p /= tover;
            plast /= tover;
            psave = p;
            psavel = plast;
            nstart = n + 1;
            do {
              ++n;
              en += 2.0;
              pold = plast;
              plast = p;
              p = (en * plast) / x - pold;
            } while (p <= 1.0);
            const bb = en / x;
            test = (pold * plast * (0.5 - 0.5 / (bb * bb))) / ENSIG_BESS;
            p = plast * tover;
            --n;
            en -= 2.0;
            nend = Math.min(nb, n);
            for (let l = nstart; l <= nend; l++) {
              pold = psavel;
              psavel = psave;
              psave = (en * psavel) / x - pold;
              if (psave * psavel > test) {
                ncalc = l - 1;
                broke = true;
                break;
              }
            }
            if (!broke) ncalc = nend;
            broke = true;
            gotoL190 = true;
            break;
          }
        }
        if (!gotoL190) {
          n = nend;
          en = n + n + twonu;
          test = Math.max(test, Math.sqrt(plast * ENSIG_BESS) * Math.sqrt(p + p));
        }
      }
      if (!gotoL190) {
        do {
          ++n;
          en += 2.0;
          pold = plast;
          plast = p;
          p = (en * plast) / x - pold;
        } while (p < test);
      }
      // L190
      ++n;
      en += 2.0;
      let bb = 0.0;
      let aa = 1.0 / p;
      let m = Math.floor(n / 2);
      let em = m;
      m = (n << 1) - (m << 2);
      let sum, alpem, alp2em;
      if (m === 0) sum = 0.0;
      else {
        alpem = em - 1.0 + nu;
        alp2em = em + em + nu;
        sum = (aa * alpem * alp2em) / em;
      }
      nend = n - nb;
      for (let l = 1; l <= nend; l++) {
        --n;
        en -= 2.0;
        let cc = bb;
        bb = aa;
        aa = (en * bb) / x - cc;
        m = m ? 0 : 2;
        if (m !== 0) {
          em -= 1.0;
          alp2em = em + em + nu;
          if (n === 1) break;
          alpem = em - 1.0 + nu;
          if (alpem === 0.0) alpem = 1.0;
          sum = ((sum + aa * alp2em) * alpem) / em;
        }
      }
      b[n] = aa;
      let gotoL240 = false;
      let gotoL250 = false;
      if (nend >= 0) {
        if (nb <= 1) {
          if (nu + 1.0 === 1.0) alp2em = 1.0;
          else alp2em = nu;
          sum += b[1] * alp2em;
          gotoL250 = true;
        } else {
          --n;
          en -= 2.0;
          b[n] = (en * aa) / x - bb;
          if (n === 1) gotoL240 = true;
          else {
            m = m ? 0 : 2;
            if (m !== 0) {
              em -= 1.0;
              alp2em = em + em + nu;
              alpem = em - 1.0 + nu;
              if (alpem === 0.0) alpem = 1.0;
              sum = ((sum + b[n] * alp2em) * alpem) / em;
            }
          }
        }
      }
      if (!gotoL240 && !gotoL250) {
        for (n = n - 1; n >= 2; n--) {
          en -= 2.0;
          b[n] = (en * b[n + 1]) / x - b[n + 2];
          m = m ? 0 : 2;
          if (m !== 0) {
            em -= 1.0;
            alp2em = em + em + nu;
            alpem = em - 1.0 + nu;
            if (alpem === 0.0) alpem = 1.0;
            sum = ((sum + b[n] * alp2em) * alpem) / em;
          }
        }
        b[1] = (2.0 * (nu + 1.0) * b[2]) / x - b[3];
      }
      if (!gotoL250) {
        // L240
        em -= 1.0;
        alp2em = em + em + nu;
        if (alp2em === 0.0) alp2em = 1.0;
        sum += b[1] * alp2em;
      }
      // L250
      if (Math.abs(nu) > 1e-15)
        sum *= gammaCody(nu) * Math.pow(0.5 * x, -nu);
      aa = ENMTEN_BESS;
      if (sum > 1.0) aa *= sum;
      for (n = 1; n <= nb; n++) {
        if (Math.abs(b[n]) < aa) b[n] = 0.0;
        else b[n] /= sum;
      }
    }
    return { b, ncalc };
  }
  b[1] = 0.0;
  ncalc = Math.min(nb, 0) - 1;
  return { b, ncalc };
}
// bessel_j_ex（警告は warnSink へ文字列で積む）
function besselJEx(x, alpha, warnSink) {
  if (Number.isNaN(x) || Number.isNaN(alpha)) return x + alpha;
  if (x < 0) {
    warnSink.push("value out of range in 'bessel_j'");
    return NaN;
  }
  const na = Math.floor(alpha);
  if (alpha < 0) {
    return (
      (alpha - na === 0.5
        ? 0
        : besselJEx(x, -alpha, warnSink) * cospiE6(alpha)) +
      (alpha === na ? 0 : besselYEx(x, -alpha, warnSink) * sinpiE6(alpha))
    );
  }
  if (alpha > 1e7) {
    warnSink.push(
      `besselJ(x, nu): nu=${fmtG(alpha)} too large for bessel_j() algorithm`,
    );
    return NaN;
  }
  const nb = 1 + Math.trunc(na);
  const a2 = alpha - (nb - 1);
  const { b, ncalc, rangeWarn } = JBessel(x, a2, nb);
  if (rangeWarn) warnSink.push("value out of range in 'J_bessel'");
  if (ncalc !== nb) {
    if (ncalc < 0)
      warnSink.push(
        `bessel_j(${fmtG(x)}): ncalc (=${ncalc}) != nb (=${nb}); alpha=${fmtG(a2)}. Arg. out of range?`,
      );
    else
      warnSink.push(
        `bessel_j(${fmtG(x)},nu=${fmtG(a2 + nb - 1)}): precision lost in result`,
      );
  }
  return b[nb];
}
// Y_bessel 本体（by は長さ nb の 0-based 配列）。{by, ncalc} を返す
function YBessel(x, alpha, nb) {
  const fivpi = 15.707963267948966192;
  const pim5 = 0.70796326794896619231;
  const ch = [
    -6.7735241822398840964e-24, -6.1455180116049879894e-23,
    2.9017595056104745456e-21, 1.3639417919073099464e-19,
    2.3826220476859635824e-18, -9.0642907957550702534e-18,
    -1.4943667065169001769e-15, -3.3919078305362211264e-14,
    -1.7023776642512729175e-13, 9.1609750938768647911e-12,
    2.4230957900482704055e-10, 1.7451364971382984243e-9,
    -3.3126119768180852711e-8, -8.6592079961391259661e-7,
    -4.9717367041957398581e-6, 7.6309597585908126618e-5,
    0.0012719271366545622927, 0.0017063050710955562222,
    -0.07685284084478667369, -0.28387654227602353814, 0.92187029365045265648,
  ];
  const by = new Array(nb).fill(0);
  let ncalc;
  const ex = x;
  let nu = alpha;
  if (nb > 0 && 0.0 <= nu && nu < 1.0) {
    if (ex < 2.2250738585072014e-308 || ex > XLRG_BESS_Y) {
      ncalc = nb;
      if (ex > XLRG_BESS_Y) by[0] = 0.0;
      else if (ex < 2.2250738585072014e-308) by[0] = -Infinity;
      for (let i = 0; i < nb; i++) by[i] = by[0];
      return { by, ncalc };
    }
    const xna = Math.trunc(nu + 0.5);
    let na = Math.trunc(xna);
    if (na === 1) nu -= xna;
    let ya, ya1;
    if (nu === -0.5) {
      const p = Math.sqrt(2 / Math.PI) / Math.sqrt(ex);
      ya = p * Math.sin(ex);
      ya1 = -p * Math.cos(ex);
    } else if (ex < 3.0) {
      let b = ex * 0.5;
      const d = -Math.log(b);
      let f = nu * d;
      let e = Math.pow(b, -nu);
      let c;
      if (Math.abs(nu) < M_EPS_SINC) c = 1 / Math.PI;
      else c = nu / sinpiE6(nu);
      let s;
      if (Math.abs(f) < 1.0) {
        const x2 = f * f;
        let en = 19.0;
        s = 1.0;
        for (let i = 1; i <= 9; i++) {
          s = (s * x2) / en / (en - 1.0) + 1.0;
          en -= 2.0;
        }
      } else {
        s = ((e - 1.0 / e) * 0.5) / f;
      }
      const x2 = nu * nu * 8.0;
      let aye = ch[0];
      let even = 0.0;
      let alfa = ch[1];
      let odd = 0.0;
      for (let i = 3; i <= 19; i += 2) {
        even = -(aye + aye + even);
        aye = -even * x2 - aye + ch[i - 1];
        odd = -(alfa + alfa + odd);
        alfa = -odd * x2 - alfa + ch[i];
      }
      even = (even * 0.5 + aye) * x2 - aye + ch[20];
      odd = (odd + alfa) * 2.0;
      const gamma = odd * nu + even;
      let g = e * gamma;
      e = (e + 1.0 / e) * 0.5;
      f = 2.0 * c * (odd * e + even * s * d);
      e = nu * nu;
      let p = g * c;
      let q = 1 / Math.PI / g;
      c = nu * (Math.PI / 2);
      let r;
      if (Math.abs(c) < M_EPS_SINC) r = 1.0;
      else r = sinpiE6(nu / 2) / c;
      r = Math.PI * c * r * r;
      c = 1.0;
      const dd = -b * b;
      let h = 0.0;
      ya = f + r * q;
      ya1 = p;
      let en = 1.0;
      while (
        Math.abs(g / (1.0 + Math.abs(ya))) +
          Math.abs(h / (1.0 + Math.abs(ya1))) >
        DBL_EPS
      ) {
        f = (f * en + p + q) / (en * en - e);
        c *= dd / en;
        p /= en - nu;
        q /= en + nu;
        g = c * (f + r * q);
        h = c * p - en * g;
        ya += g;
        ya1 += h;
        en += 1.0;
      }
      ya = -ya;
      ya1 = -ya1 / b;
    } else if (ex < THRESH_BESS_Y) {
      const c0 = (0.5 - nu) * (0.5 + nu);
      const b = ex + ex;
      let e = ((ex * (1 / Math.PI) * cospiE6(nu)) / DBL_EPS) ** 2;
      let p = 1.0;
      let q = -ex;
      let r = 1.0 + ex * ex;
      let s = r;
      let en = 2.0;
      let en1 = 0.0;
      while (r * en * en < e) {
        en1 = en + 1.0;
        const d = (en - 1.0 + c0 / en) / s;
        p = (en + en - p * d) / en1;
        q = (-b + q * d) / en1;
        s = p * p + q * q;
        r *= s;
        en = en1;
      }
      let f = p / s;
      p = f;
      let g = -q / s;
      q = g;
      // L220
      for (;;) {
        en -= 1.0;
        if (en > 0.0) {
          const rr = en1 * (2.0 - p) - 2.0;
          const ss = b + en1 * q;
          const d = (en - 1.0 + c0 / en) / (rr * rr + ss * ss);
          p = d * rr;
          q = d * ss;
          const ee = f + 1.0;
          f = p * ee - g * q;
          g = q * ee + p * g;
          en1 = en;
          continue;
        }
        break;
      }
      f = 1.0 + f;
      const dd = f * f + g * g;
      const pa = f / dd;
      const qa = -g / dd;
      const d = nu + 0.5 - p;
      q += ex;
      const pa1 = (pa * q - qa * d) / ex;
      const qa1 = (qa * q + pa * d) / ex;
      const bb2 = ex - (Math.PI / 2) * (nu + 0.5);
      const cc2 = Math.cos(bb2);
      const ss2 = Math.sin(bb2);
      const dd2 = Math.sqrt(2 / Math.PI) / Math.sqrt(ex);
      ya = dd2 * (pa * ss2 + qa * cc2);
      ya1 = dd2 * (qa1 * ss2 - pa1 * cc2);
    } else {
      na = 0;
      const d1 = Math.trunc(ex / fivpi);
      const i = Math.trunc(d1);
      let dmu = ex - 15.0 * d1 - d1 * pim5 - (alpha + 0.5) * (Math.PI / 2);
      let cosmu, sinmu;
      if (i - ((i >> 1) << 1) === 0) {
        cosmu = Math.cos(dmu);
        sinmu = Math.sin(dmu);
      } else {
        cosmu = -Math.cos(dmu);
        sinmu = -Math.sin(dmu);
      }
      const ddiv = 8.0 * ex;
      dmu = alpha;
      const den = Math.sqrt(ex);
      for (let k = 1; k <= 2; k++) {
        let pp = cosmu;
        cosmu = sinmu;
        sinmu = -pp;
        let dd1 = (2.0 * dmu - 1.0) * (2.0 * dmu + 1.0);
        let dd2 = 0.0;
        let div = ddiv;
        pp = 0.0;
        let qq = 0.0;
        const q0 = dd1 / div;
        let term = q0;
        for (let ii = 2; ii <= 20; ii++) {
          dd2 += 8.0;
          dd1 -= dd2;
          div += ddiv;
          term = (-term * dd1) / div;
          pp += term;
          dd2 += 8.0;
          dd1 -= dd2;
          div += ddiv;
          term *= dd1 / div;
          qq += term;
          if (Math.abs(term) <= DBL_EPS) break;
        }
        pp += 1.0;
        qq += q0;
        if (k === 1)
          ya = (Math.sqrt(2 / Math.PI) * (pp * cosmu - qq * sinmu)) / den;
        else
          ya1 = (Math.sqrt(2 / Math.PI) * (pp * cosmu - qq * sinmu)) / den;
        dmu += 1.0;
      }
    }
    if (na === 1) {
      let h = (2.0 * (nu + 1.0)) / ex;
      if (h > 1.0) {
        if (Math.abs(ya1) > Number.MAX_VALUE / h) {
          h = 0.0;
          ya = 0.0;
        }
      }
      h = h * ya1 - ya;
      ya = ya1;
      ya1 = h;
    }
    by[0] = ya;
    ncalc = 1;
    if (nb > 1) {
      by[1] = ya1;
      if (ya1 !== 0.0) {
        let aye = 1.0 + alpha;
        const twobyx = 2.0 / ex;
        ncalc = 2;
        let done = false;
        for (let i = 2; i < nb; i++) {
          if (twobyx < 1.0) {
            if (Math.abs(by[i - 1]) * twobyx >= Number.MAX_VALUE / aye) {
              done = true;
              break;
            }
          } else {
            if (Math.abs(by[i - 1]) >= Number.MAX_VALUE / aye / twobyx) {
              done = true;
              break;
            }
          }
          by[i] = twobyx * aye * by[i - 1] - by[i - 2];
          aye += 1.0;
          ncalc++;
        }
        void done;
      }
    }
    for (let i = ncalc; i < nb; i++) by[i] = -Infinity;
    return { by, ncalc };
  }
  by[0] = 0.0;
  ncalc = Math.min(nb, 0) - 1;
  return { by, ncalc };
}
function besselYEx(x, alpha, warnSink) {
  if (Number.isNaN(x) || Number.isNaN(alpha)) return x + alpha;
  if (x < 0) {
    warnSink.push("value out of range in 'bessel_y'");
    return NaN;
  }
  const na = Math.floor(alpha);
  if (alpha < 0) {
    return (
      (alpha - na === 0.5
        ? 0
        : besselYEx(x, -alpha, warnSink) * cospiE6(alpha)) -
      (alpha === na ? 0 : besselJEx(x, -alpha, warnSink) * sinpiE6(alpha))
    );
  }
  if (alpha > 1e7) {
    warnSink.push(
      `besselY(x, nu): nu=${fmtG(alpha)} too large for bessel_y() algorithm`,
    );
    return NaN;
  }
  const nb = 1 + Math.trunc(na);
  const a2 = alpha - (nb - 1);
  const { by, ncalc } = YBessel(x, a2, nb);
  if (ncalc !== nb) {
    if (ncalc === -1) return Infinity;
    if (ncalc < -1)
      warnSink.push(
        `bessel_y(${fmtG(x)}): ncalc (=${ncalc}) != nb (=${nb}); alpha=${fmtG(a2)}. Arg. out of range?`,
      );
    else
      warnSink.push(
        `bessel_y(${fmtG(x)},nu=${fmtG(a2 + nb - 1)}): precision lost in result`,
      );
  }
  return by[nb - 1];
}

// C の %g（精度 6）相当の整形（nmath の警告文用）
function fmtG(v) {
  if (Number.isNaN(v)) return "nan";
  if (v === Infinity) return "inf";
  if (v === -Infinity) return "-inf";
  if (v === 0) return "0";
  const exp = Math.floor(Math.log10(Math.abs(v)));
  if (exp < -4 || exp >= 6) {
    let s = printfSci(v, 0, 5, false);
    s = s.replace(/(\.\d*?)0+(e[+-]\d+)$/, "$1$2").replace(/\.(e[+-]\d+)$/, "$1");
    return s;
  }
  let s = printfFixed(v, 0, Math.max(0, 5 - exp));
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s;
}
// I_bessel 本体（bi は長さ nb+1 の 1-based 配列）。{bi, ncalc} を返す
function IBessel(x, alpha, nb, ize) {
  const const_ = 1.585;
  const bi = new Array(nb + 1).fill(0);
  let ncalc;
  const nu = alpha;
  const twonu = nu + nu;
  if (nb > 0 && x >= 0.0 && 0.0 <= nu && nu < 1.0 && 1 <= ize && ize <= 2) {
    ncalc = nb;
    if (ize === 1 && x > EXPARG_BESS) {
      for (let k = 1; k <= nb; k++) bi[k] = Infinity;
      return { bi, ncalc };
    }
    if (ize === 2 && x > XLRG_BESS_IJ) {
      for (let k = 1; k <= nb; k++) bi[k] = 0.0;
      return { bi, ncalc };
    }
    const intx = Math.trunc(x);
    if (x >= RTNSIG_BESS) {
      const nbmx = nb - intx;
      let n = intx + 1;
      let en = n + n + twonu;
      let plast = 1.0;
      let p = en / x;
      let test = ENSIG_BESS + ENSIG_BESS;
      if (intx << 1 > 16 * 5) test = Math.sqrt(test * p);
      else test /= Math.pow(const_, intx);
      let tover, nstart, nend, pold, psave, psavel;
      let gotoL120 = false;
      if (nbmx >= 3) {
        tover = ENTEN_BESS / ENSIG_BESS;
        nstart = intx + 2;
        nend = nb - 1;
        let overflow = false;
        for (let k = nstart; k <= nend; k++) {
          n = k;
          en += 2.0;
          pold = plast;
          plast = p;
          p = (en * plast) / x + pold;
          if (p > tover) {
            overflow = true;
            tover = ENTEN_BESS;
            p /= tover;
            plast /= tover;
            psave = p;
            psavel = plast;
            nstart = n + 1;
            do {
              ++n;
              en += 2.0;
              pold = plast;
              plast = p;
              p = (en * plast) / x + pold;
            } while (p <= 1.0);
            const bb = en / x;
            test = (pold * plast) / ENSIG_BESS;
            test *= 0.5 - 0.5 / (bb * bb);
            p = plast * tover;
            --n;
            en -= 2.0;
            nend = Math.min(nb, n);
            let hit = false;
            for (let l = nstart; l <= nend; l++) {
              ncalc = l;
              pold = psavel;
              psavel = psave;
              psave = (en * psavel) / x + pold;
              if (psave * psavel > test) {
                hit = true;
                break;
              }
            }
            if (!hit) ncalc = nend + 1;
            // L90
            ncalc--;
            gotoL120 = true;
            break;
          }
        }
        if (!overflow) {
          n = nend;
          en = n + n + twonu;
          test = Math.max(
            test,
            Math.sqrt(plast * ENSIG_BESS) * Math.sqrt(p + p),
          );
        }
      }
      if (!gotoL120) {
        do {
          ++n;
          en += 2.0;
          pold = plast;
          plast = p;
          p = (en * plast) / x + pold;
        } while (p < test);
      }
      // L120
      ++n;
      en += 2.0;
      let bb = 0.0;
      let aa = 1.0 / p;
      let em = n - 1.0;
      let empal = em + nu;
      let emp2al = em - 1.0 + twonu;
      let sum = (aa * empal * emp2al) / em;
      nend = n - nb;
      let gotoL230 = false;
      let gotoL220 = false;
      if (nend < 0) {
        bi[n] = aa;
        nend = -nend;
        for (let l = 1; l <= nend; l++) bi[n + l] = 0.0;
      } else {
        if (nend > 0) {
          for (let l = 1; l <= nend; l++) {
            --n;
            en -= 2.0;
            let cc = bb;
            bb = aa;
            if (nend > 100 && aa > 1e200) {
              cc = cc * Math.pow(2, -900);
              bb = bb * Math.pow(2, -900);
              sum = sum * Math.pow(2, -900);
            }
            aa = (en * bb) / x + cc;
            em -= 1.0;
            emp2al -= 1.0;
            if (n === 1) break;
            if (n === 2) emp2al = 1.0;
            empal -= 1.0;
            sum = ((sum + aa * empal) * emp2al) / em;
          }
        }
        bi[n] = aa;
        if (nb <= 1) {
          sum = sum + sum + aa;
          gotoL230 = true;
        } else {
          --n;
          en -= 2.0;
          bi[n] = (en * aa) / x + bb;
          if (n === 1) gotoL220 = true;
          else {
            em -= 1.0;
            if (n === 2) emp2al = 1.0;
            else emp2al -= 1.0;
            empal -= 1.0;
            sum = ((sum + bi[n] * empal) * emp2al) / em;
          }
        }
      }
      if (!gotoL230 && !gotoL220) {
        nend = n - 2;
        if (nend > 0) {
          for (let l = 1; l <= nend; l++) {
            --n;
            en -= 2.0;
            bi[n] = (en * bi[n + 1]) / x + bi[n + 2];
            em -= 1.0;
            if (n === 2) emp2al = 1.0;
            else emp2al -= 1.0;
            empal -= 1.0;
            sum = ((sum + bi[n] * empal) * emp2al) / em;
          }
        }
        bi[1] = (2.0 * empal * bi[2]) / x + bi[3];
      }
      if (!gotoL230) {
        // L220
        sum = sum + sum + bi[1];
      }
      // L230
      if (nu !== 0.0)
        sum *= gammaCody(1.0 + nu) * Math.pow(x * 0.5, -nu);
      if (ize === 1) sum *= Math.exp(-x);
      aa = ENMTEN_BESS;
      if (sum > 1.0) aa *= sum;
      for (n = 1; n <= nb; n++) {
        if (bi[n] < aa) bi[n] = 0.0;
        else bi[n] /= sum;
      }
      return { bi, ncalc };
    }
    // small x < 1e-4
    let aa = 1.0;
    let empal = 1.0 + nu;
    const halfx = 0.5 * x;
    if (nu !== 0.0) aa = Math.pow(halfx, nu) / gammaCody(empal);
    if (ize === 2) aa *= Math.exp(-x);
    const bb = halfx * halfx;
    bi[1] = aa + (aa * bb) / empal;
    if (x !== 0.0 && bi[1] === 0.0) ncalc = 0;
    if (nb > 1) {
      if (x === 0.0) {
        for (let n = 2; n <= nb; n++) bi[n] = 0.0;
      } else {
        const cc = halfx;
        let tover = (ENMTEN_BESS + ENMTEN_BESS) / x;
        if (bb !== 0.0) tover = ENMTEN_BESS / bb;
        for (let n = 2; n <= nb; n++) {
          aa /= empal;
          empal += 1.0;
          aa *= cc;
          if (aa <= tover * empal) bi[n] = aa = 0.0;
          else bi[n] = aa + (aa * bb) / empal;
          if (bi[n] === 0.0 && ncalc > n) ncalc = n - 1;
        }
      }
    }
    return { bi, ncalc };
  }
  ncalc = Math.min(nb, 0) - 1;
  return { bi, ncalc };
}
function besselIEx(x, alpha, expo, warnSink) {
  if (Number.isNaN(x) || Number.isNaN(alpha)) return x + alpha;
  if (x < 0) {
    warnSink.push("value out of range in 'bessel_i'");
    return NaN;
  }
  const ize = Math.trunc(expo);
  const na = Math.floor(alpha);
  if (alpha < 0) {
    return (
      besselIEx(x, -alpha, expo, warnSink) +
      (alpha === na
        ? 0
        : besselKEx(x, -alpha, expo, warnSink) *
          ((ize === 1 ? 2.0 : 2.0 * Math.exp(-2.0 * x)) / Math.PI) *
          sinpiE6(-alpha))
    );
  }
  const nb = 1 + Math.trunc(na);
  const a2 = alpha - (nb - 1);
  const { bi, ncalc } = IBessel(x, a2, nb, ize);
  if (ncalc !== nb) {
    if (ncalc < 0)
      warnSink.push(
        `bessel_i(${fmtG(x)}): ncalc (=${ncalc}) != nb (=${nb}); alpha=${fmtG(a2)}. Arg. out of range?`,
      );
    else
      warnSink.push(
        `bessel_i(${fmtG(x)},nu=${fmtG(a2 + nb - 1)}): precision lost in result`,
      );
  }
  return bi[nb];
}
// K_bessel 本体（bk は長さ nb の 0-based 配列）。{bk, ncalc} を返す
function KBessel(x, alpha, nb, ize) {
  const a = 0.11593151565841244881;
  const p = [
    0.805629875690432845, 20.4045500205365151, 157.705605106676174,
    536.671116469207504, 900.382759291288778, 730.923886650660393,
    229.299301509425145, 0.822467033424113231,
  ];
  const q = [
    29.4601986247850434, 277.577868510221208, 1206.70325591027438,
    2762.91444159791519, 3443.74050506564618, 2210.63190113378647,
    572.267338359892221,
  ];
  const r = [
    -0.48672575865218401848, 13.079485869097804016, -101.96490580880537526,
    347.65409106507813131, 3.495898124521934782e-4,
  ];
  const s = [
    -25.579105509976461286, 212.57260432226544008, -610.69018684944109624,
    422.69668805777760407,
  ];
  const t = [
    1.6125990452916363814e-10, 2.5051878502858255354e-8,
    2.7557319615147964774e-6, 1.9841269840928373686e-4,
    0.0083333333333334751799, 0.16666666666666666446,
  ];
  const estm = [52.0583, 5.7607, 2.7782, 14.4303, 185.3004, 9.3715];
  const estf = [41.8341, 7.1075, 6.4306, 42.511, 1.35633, 84.5096, 20.0];
  const bk = new Array(nb).fill(0);
  let ncalc = Math.min(nb, 0) - 2;
  let ii = 0;
  const ex = x;
  let nu = alpha;
  if (nb > 0 && 0.0 <= nu && nu < 1.0 && 1 <= ize && ize <= 2) {
    if (ex <= 0 || (ize === 1 && ex > XMAX_BESS_K)) {
      if (ex <= 0) {
        for (let i = 0; i < nb; i++) bk[i] = Infinity;
      } else {
        for (let i = 0; i < nb; i++) bk[i] = 0.0;
      }
      ncalc = nb;
      return { bk, ncalc };
    }
    let k = 0;
    if (nu < SQXMIN_BESS_K) nu = 0.0;
    else if (nu > 0.5) {
      k = 1;
      nu -= 1.0;
    }
    let twonu = nu + nu;
    const iend = nb + k - 1;
    let c = nu * nu;
    let d3 = -c;
    let bk1, bk2, wminf, ratio;
    if (ex <= 1.0) {
      let d1 = 0.0;
      let d2 = p[0];
      let t1 = 1.0;
      let t2 = q[0];
      for (let i = 2; i <= 7; i += 2) {
        d1 = c * d1 + p[i - 1];
        d2 = c * d2 + p[i];
        t1 = c * t1 + q[i - 1];
        t2 = c * t2 + q[i];
      }
      d1 = nu * d1;
      t1 = nu * t1;
      let f1 = Math.log(ex);
      let f0 = a + nu * (p[7] - (nu * (d1 + d2)) / (t1 + t2)) - f1;
      let q0 = Math.exp(-nu * (a - (nu * (p[7] + (nu * (d1 - d2)) / (t1 - t2))) - f1));
      f1 = nu * f0;
      let p0 = Math.exp(f1);
      d1 = r[4];
      t1 = 1.0;
      for (let i = 0; i < 4; i++) {
        d1 = c * d1 + r[i];
        t1 = c * t1 + s[i];
      }
      let d2b;
      if (Math.abs(f1) <= 0.5) {
        f1 *= f1;
        d2b = 0.0;
        for (let i = 0; i < 6; i++) d2b = f1 * d2b + t[i];
        d2b = f0 + f0 * f1 * d2b;
      } else {
        d2b = Math.sinh(f1) / nu;
      }
      f0 = d2b - (nu * d1) / (t1 * p0);
      if (ex <= 1e-10) {
        bk[0] = f0 + ex * f0;
        if (ize === 1) bk[0] -= ex * bk[0];
        ratio = p0 / f0;
        c = ex * Number.MAX_VALUE;
        if (k !== 0) {
          ncalc = -1;
          if (bk[0] >= c / ratio) return { bk, ncalc };
          bk[0] = (ratio * bk[0]) / ex;
          twonu += 2.0;
          ratio = twonu;
        }
        ncalc = 1;
        if (nb === 1) return { bk, ncalc };
        ncalc = -1;
        for (let i = 1; i < nb; i++) {
          if (ratio >= c) return { bk, ncalc };
          bk[i] = ratio / ex;
          twonu += 2.0;
          ratio = twonu;
        }
        ncalc = 1;
        // goto L420
        for (let i = ncalc; i < nb; i++) {
          bk[i] *= bk[i - 1];
          ncalc++;
        }
        return { bk, ncalc };
      }
      // 1e-10 < ex <= 1
      c = 1.0;
      const x2by4 = (ex * ex) / 4.0;
      p0 = 0.5 * p0;
      q0 = 0.5 * q0;
      d1 = -1.0;
      let d2c = 0.0;
      bk1 = 0.0;
      bk2 = 0.0;
      const f1c = f0;
      const f2c = p0;
      let t1c, t2c;
      do {
        d1 += 2.0;
        d2c += 1.0;
        d3 = d1 + d3;
        c = (x2by4 * c) / d2c;
        f0 = (d2c * f0 + p0 + q0) / d3;
        p0 /= d2c - nu;
        q0 /= d2c + nu;
        t1c = c * f0;
        t2c = c * (p0 - d2c * f0);
        bk1 += t1c;
        bk2 += t2c;
      } while (
        Math.abs(t1c / (f1c + bk1)) > DBL_EPS ||
        Math.abs(t2c / (f2c + bk2)) > DBL_EPS
      );
      bk1 = f1c + bk1;
      bk2 = (2.0 * (f2c + bk2)) / ex;
      if (ize === 2) {
        const d1e = Math.exp(ex);
        bk1 *= d1e;
        bk2 *= d1e;
      }
      wminf = estf[0] * ex + estf[1];
    } else if (DBL_EPS * ex > 1.0) {
      ncalc = nb;
      bk1 = 1.0 / (Math.sqrt(2 / Math.PI) * Math.sqrt(ex));
      for (let i = 0; i < nb; i++) bk[i] = bk1;
      return { bk, ncalc };
    } else {
      const twox = ex + ex;
      let blpha = 0.0;
      ratio = 0.0;
      if (ex <= 4.0) {
        let d2 = Math.trunc(estm[0] / ex + estm[1]);
        let m = Math.trunc(d2);
        let d1 = d2 + d2;
        d2 -= 0.5;
        d2 *= d2;
        for (let i = 2; i <= m; i++) {
          d1 -= 2.0;
          d2 -= d1;
          ratio = (d3 + d2) / (twox + d1 - ratio);
        }
        d2 = Math.trunc(estm[2] * ex + estm[3]);
        m = Math.trunc(d2);
        c = Math.abs(nu);
        d3 = c + c;
        d1 = d3 - 1.0;
        let f1 = 2.2250738585072014e-308;
        let f0 = (2.0 * (c + d2) / ex + (0.5 * ex) / (c + d2 + 1.0)) * 2.2250738585072014e-308;
        for (let i = 3; i <= m; i++) {
          d2 -= 1.0;
          let f2 = (d3 + d2 + d2) * f0;
          blpha = (1.0 + d1 / d2) * (f2 + blpha);
          f2 = f2 / ex + f1;
          f1 = f0;
          f0 = f2;
        }
        const f1b = (d3 + 2.0) * f0 / ex + f1;
        d1 = 0.0;
        let t1 = 1.0;
        for (let i = 1; i <= 7; i++) {
          d1 = c * d1 + p[i - 1];
          t1 = c * t1 + q[i - 1];
        }
        const p0 = Math.exp(c * (a + (c * (p[7] - (c * d1) / t1)) - Math.log(ex))) / ex;
        const f2 = ((c + 0.5 - ratio) * f1b) / ex;
        bk1 = p0 + ((d3 * f0 - f2 + f0 + blpha) / (f2 + f1b + f0)) * p0;
        if (ize === 1) bk1 *= Math.exp(-ex);
        wminf = estf[2] * ex + estf[3];
        bk2 = bk1 + (bk1 * (nu + 0.5 - ratio)) / ex;
      } else {
        const dm = Math.trunc(estm[4] / ex + estm[5]);
        let m = Math.trunc(dm);
        let d2 = dm - 0.5;
        d2 *= d2;
        let d1 = dm + dm;
        let dmb = dm;
        for (let i = 2; i <= m; i++) {
          dmb -= 1.0;
          d1 -= 2.0;
          d2 -= d1;
          ratio = (d3 + d2) / (twox + d1 - ratio);
          blpha = (ratio + ratio * blpha) / dmb;
        }
        bk1 = 1.0 / ((Math.sqrt(2 / Math.PI) + Math.sqrt(2 / Math.PI) * blpha) * Math.sqrt(ex));
        if (ize === 1) bk1 *= Math.exp(-ex);
        wminf = estf[4] * (ex - Math.abs(ex - estf[6])) + estf[5];
        bk2 = bk1 + (bk1 * (nu + 0.5 - ratio)) / ex;
      }
    }
    ncalc = nb;
    bk[0] = bk1;
    if (iend === 0) return { bk, ncalc };
    let j = 1 - k;
    if (j >= 0) bk[j] = bk2;
    if (iend === 1) return { bk, ncalc };
    let m = Math.min(Math.trunc(wminf - nu), iend);
    for (let i = 2; i <= m; i++) {
      const t1 = bk1;
      bk1 = bk2;
      twonu += 2.0;
      if (ex < 1.0) {
        if (bk1 >= Number.MAX_VALUE / twonu * ex) break;
      } else {
        if (bk1 / ex >= Number.MAX_VALUE / twonu) break;
      }
      bk2 = (twonu / ex) * bk1 + t1;
      ii = i;
      ++j;
      if (j >= 0) bk[j] = bk2;
    }
    m = ii;
    if (m === iend) return { bk, ncalc };
    ratio = bk2 / bk1;
    const mplus1 = m + 1;
    ncalc = -1;
    for (let i = mplus1; i <= iend; i++) {
      twonu += 2.0;
      ratio = twonu / ex + 1.0 / ratio;
      ++j;
      if (j >= 1) bk[j] = ratio;
      else {
        if (bk2 >= Number.MAX_VALUE / ratio) return { bk, ncalc };
        bk2 *= ratio;
      }
    }
    ncalc = Math.max(1, mplus1 - k);
    if (ncalc === 1) bk[0] = bk2;
    if (nb === 1) return { bk, ncalc };
    // L420
    for (let i = ncalc; i < nb; i++) {
      bk[i] *= bk[i - 1];
      ncalc++;
    }
    return { bk, ncalc };
  }
  return { bk, ncalc };
}
function besselKEx(x, alpha, expo, warnSink) {
  if (Number.isNaN(x) || Number.isNaN(alpha)) return x + alpha;
  if (x < 0) {
    warnSink.push("value out of range in 'bessel_k'");
    return NaN;
  }
  const ize = Math.trunc(expo);
  if (alpha < 0) alpha = -alpha;
  const nb = 1 + Math.floor(alpha);
  const a2 = alpha - (nb - 1);
  const { bk, ncalc } = KBessel(x, a2, nb, ize);
  if (ncalc !== nb) {
    if (ncalc < 0)
      warnSink.push(
        `bessel_k(${fmtG(x)}): ncalc (=${ncalc}) != nb (=${nb}); alpha=${fmtG(a2)}. Arg. out of range?`,
      );
    else
      warnSink.push(
        `bessel_k(${fmtG(x)},nu=${fmtG(a2 + nb - 1)}): precision lost in result`,
      );
  }
  return bk[nb - 1];
}

// ---- Bessel の R 側ラッパー（arithmetic.c math2B／math3B の意味論）
function besselRun(ctx, kind) {
  const H = ctx.H;
  const hasExpo = kind === "I" || kind === "K";
  const b = bindArgs(
    ctx,
    hasExpo ? ["x", "nu", "expon.scaled"] : ["x", "nu"],
  );
  const xIn = b.req("x");
  const nuIn = b.req("nu");
  if (H.isUnknown(xIn)) return xIn;
  if (H.isUnknown(nuIn)) return nuIn;
  const MSG = "non-numeric argument to mathematical function";
  if (xIn === null || nuIn === null) fail(ctx, MSG);
  if (isDf(xIn) || isDf(nuIn)) fail(ctx, MSG);
  const coerce = (v) =>
    H.vec(v).map((el) => {
      if (H.isNA(el)) return H.NA;
      if (typeof el === "number") return el;
      if (typeof el === "boolean") return el ? 1 : 0;
      fail(ctx, MSG);
    });
  const xs = coerce(xIn);
  const nus = coerce(nuIn);
  let expos = null;
  let expoIn = null;
  if (hasExpo) {
    expoIn = b.has("expon.scaled") ? b.val("expon.scaled") : false;
    if (H.isUnknown(expoIn)) return expoIn;
    if (expoIn === null) return []; // 1 + as.logical(NULL) は長さ 0
    if (isDf(expoIn)) fail(ctx, MSG);
    expos = H.vec(expoIn).map((el) => {
      if (H.isNA(el)) return H.NA;
      if (typeof el === "boolean") return el ? 2 : 1;
      if (typeof el === "number")
        return Number.isNaN(el) ? H.NA : el !== 0 ? 2 : 1;
      if (typeof el === "string") {
        if (["TRUE", "T", "True", "true"].includes(el)) return 2;
        if (["FALSE", "F", "False", "false"].includes(el)) return 1;
        return H.NA;
      }
      fail(ctx, MSG);
    });
  }
  const na = xs.length;
  const nb2 = nus.length;
  const nc = expos ? expos.length : 0;
  if (na === 0 || nb2 === 0 || (hasExpo && nc === 0)) return [];
  const n = Math.max(na, nb2, nc);
  const warnSink = [];
  let nanFromValid = false;
  const out = new Array(n);
  const core =
    kind === "J"
      ? besselJEx
      : kind === "Y"
        ? besselYEx
        : kind === "I"
          ? besselIEx
          : besselKEx;
  for (let i = 0; i < n; i++) {
    const xv = xs[i % na];
    const nv = nus[i % nb2];
    const ev = hasExpo ? expos[i % nc] : null;
    if (H.isNA(xv) || H.isNA(nv) || (hasExpo && H.isNA(ev))) {
      out[i] = H.NA;
      continue;
    }
    if (Number.isNaN(xv) || Number.isNaN(nv)) {
      out[i] = NaN;
      continue;
    }
    const r = hasExpo ? core(xv, nv, ev, warnSink) : core(xv, nv, warnSink);
    out[i] = r;
    if (Number.isNaN(r)) nanFromValid = true;
  }
  for (const w of new Set(warnSink)) warn(ctx, w);
  if (nanFromValid) warn(ctx, "NaNが生成されました（NaNs produced）");
  let srcNames = null;
  if (n === na) srcNames = H.namesOf(xIn);
  else if (n === nb2) srcNames = H.namesOf(nuIn);
  else if (hasExpo) srcNames = H.namesOf(expoIn);
  if (srcNames) return H.withNames(out, srcNames);
  return out;
}
const hBesselJ = (ctx) => besselRun(ctx, "J");
const hBesselY = (ctx) => besselRun(ctx, "Y");
const hBesselI = (ctx) => besselRun(ctx, "I");
const hBesselK = (ctx) => besselRun(ctx, "K");

// =====================================================================
// 組み込み定数（E6）。値は baseObject（get／exists 用の環境表）と同一の
// 定義に揃える。配列は解決のたびに新しいコピーを返す（実 R では定数への
// 代入はコピーを作るため、共有配列の破壊は観測されない）。
// month.name／month.abb は C ロケールの英語値で固定する（ロケールは
// モデルに無いため、リファレンスの caution で開示する）。
// 型付き NA はエンジンの型なし NA へ写像する（index.js 側で解決）。
// =====================================================================
export const e6Constants = new Map([
  ["pi", () => Math.PI],
  ["letters", () => "abcdefghijklmnopqrstuvwxyz".split("")],
  ["LETTERS", () => "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")],
  [
    "month.abb",
    () => [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ],
  ],
  [
    "month.name",
    () => [
      "January", "February", "March", "April", "May", "June", "July",
      "August", "September", "October", "November", "December",
    ],
  ],
  [
    "p.adjust.methods",
    () => ["holm", "hochberg", "hommel", "bonferroni", "BH", "BY", "fdr", "none"],
  ],
]);
export const e6NAConstants = new Set([
  "NA_integer_",
  "NA_real_",
  "NA_character_",
  // EXP3-Y1：型付き NA のうち型なし NA へ写す既存規約に複素数 NA も含める
  "NA_complex_",
]);

export const builtins = new Map([
  ["invisible", hInvisible],
  ["flush.console", hFlushConsole],
  ["stop", hStop],
  ["jitter", hJitter],
  ["format.pval", hFormatPval],
  ["formatDL", hFormatDL],
  ["all.equal", hAllEqual],
  ["na.contiguous", hNaContiguous],
  ["droplevels", hDroplevels],
  ["case.names", hCaseNames],
  ["variable.names", hVariableNames],
  ["ptukey", hPtukey],
  ["qtukey", hQtukey],
  ["psmirnov", hPsmirnov],
  ["qsmirnov", hQsmirnov],
  ["besselJ", hBesselJ],
  ["besselY", hBesselY],
  ["besselI", hBesselI],
  ["besselK", hBesselK],
]);
