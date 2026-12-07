// 高度モード B4：R 高度関数グループ「データ・型・適用」（高度差分）。
// ハンドラ契約は docs/audit/ADV-B4-SPEC.md 第4章。
// 意味論は公式ヘルプ（stat.ethz.ch R-manual）と実 R 4.3.3 の実測で裁定した
// （報告書 docs/audit/ADV-B4-r-eng3.md に根拠と再裁定の一覧を記録）。
// 値モデルの硬い制約：リスト型なし・因子なし・行列型なし・関数値なし・
// 行名属性はデータフレームのみ・複素数/raw なし。忠実に表せない形は
// 登録せず、呼べる形でも表せない経路は api.fail で名指し停止する。
import { advancedNames } from "./names-advanced.js";

const isDf = (v) => v?.kind === "data.frame";

function fail(ctx, msg) {
  ctx.api.fail(msg, ctx.node);
}
function warn(ctx, text) {
  if (typeof ctx.api.note === "function")
    ctx.api.note(ctx.s, ctx.node, text, "warning");
}

// ---- 引数照合（SPEC 第4章：完全名→部分一致→位置。nameOnly は `...` の
// 後ろの仮引数で名前でのみ指定できる。dots=true のとき余分は dots へ）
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

// ---- 値モデルの型タグ（報告書の型対応表が正本）
// "NULL" | "logical" | "double" | "character" | "list"（データフレーム）
function typeTag(ctx, v) {
  const H = ctx.H;
  if (v === null || v === undefined) return "NULL";
  if (isDf(v)) return "list";
  // EXP3-Y1：リスト値モデルと複素数ベクトルの型タグ。
  if (H.isList(v)) return "list";
  if (H.isCxVec(v)) return "complex";
  // バッチ67（UC-R-R24-01 の裁定・是正）：as.character 由来の値（長さ0
  // または全要素 NA の場合に限る）は、要素からは型が推定できないため
  // 基礎層が型マーカー .ctype = "character" を残している（バッチ62
  // R19-01）。typeTag がこのマーカーを参照していなかったため、
  // typeof(as.character(NA)) が実 R 4.3.3 の "character" ではなく
  // "logical" になっていた。マーカーは as.character の空／全 NA
  // 結果にしか付かないため、その形に限って実 R どおり character と
  // 判定する。NA_character_ リテラル単体はマーカーを持たず単一 NA
  // センチネルへ写像される記録済み限界（RG-957／RG-965）であり、
  // 本是正の対象外（従来どおり logical）。
  if (Array.isArray(v) && v.ctype === "character") return "character";
  // バッチ72（UC-R-MATCHARG-R29-02 を欠陥として裁定・是正）：同じ
  // マーカー仕組みを logical にも広げる。logical()／vector("logical")
  // のコンストラクタが .ctype = "logical" を残すため、長さ0でも
  // 実 R 4.3.3 どおり "logical" と判定できる（従来は長さ0の規約で
  // "double" に落ち、typeof／mode／class／is.logical が連動して
  // 実 R と食い違っていた）。
  if (Array.isArray(v) && v.ctype === "logical") return "logical";
  if (H.isNA(v)) return "logical";
  const els = H.vec(v);
  if (!els.length) return "double"; // 長さ0ベクトルは型を持てないモデルの規約
  if (els.some((e) => typeof e === "string")) return "character";
  if (els.some((e) => typeof e === "number")) return "double";
  return "logical";
}
const tagOf = typeTag;

// 要素の表示文字列（名前・キー用。NA は null を返し呼び出し側で扱う）
function elemKey(ctx, el) {
  const H = ctx.H;
  if (H.isNA(el)) return null;
  if (typeof el === "boolean") return el ? "TRUE" : "FALSE";
  if (typeof el === "number")
    return Number.isNaN(el) ? "NaN" : H.formatRNum(el);
  return String(el);
}
// match 系の照合キー（NA と NaN は別物。基礎層 %in% と同じ規則）
function matchKey(ctx, el, asText) {
  const H = ctx.H;
  if (H.isNA(el)) return "\u0000NA";
  if (H.isNaNVal(el)) return "\u0000NaN";
  if (asText) return elemKey(ctx, el);
  return typeof el === "boolean" ? Number(el) : el;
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
function asCount(ctx, v, label = "length") {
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
  if (el > 10000) fail(ctx, "ベクトル長の上限です");
  return Math.trunc(el);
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
function recycleTo(ctx, els, n, what = "ベクトル") {
  if (n === 0) return [];
  if (!els.length) fail(ctx, `${what}の長さが0です`);
  if (n % els.length !== 0)
    warn(
      ctx,
      "longer object length is not a multiple of shorter object length",
    );
  return Array.from({ length: n }, (_, i) => els[i % els.length]);
}
function effRowNames(ctx, df) {
  if (Array.isArray(df.rowNames)) return [...df.rowNames];
  return Array.from({ length: ctx.H.dfNrow(df) }, (_, i) => String(i + 1));
}
// AST の簡易 deparse（cbind／expand.grid の列名推定用）
function deparse(node) {
  if (!node || typeof node !== "object") return null;
  switch (node.k) {
    case "var":
      return node.name;
    case "literal":
      return node.raw ?? String(node.value);
    case "binary": {
      const a = deparse(node.a),
        b = deparse(node.b);
      return a && b ? `${a}${node.op}${b}` : null;
    }
    case "unary": {
      const a = deparse(node.arg);
      return a ? `${node.op}${a}` : null;
    }
    case "call": {
      const t = node.target?.k === "var" ? node.target.name : null;
      if (!t) return null;
      const parts = (node.args || []).map(deparse);
      return parts.every((p) => p !== null) ? `${t}(${parts.join(", ")})` : null;
    }
    case "member": {
      const t = deparse(node.target);
      return t ? `${t}$${node.name}` : null;
    }
    default:
      return null;
  }
}

// ================= 型判定・型情報 =================
function typePred(check) {
  return (ctx) => {
    const b = bindArgs(ctx, ["x"]);
    return check(ctx, b.req("x"));
  };
}
// FIX54-R 兄弟（INTEG-FIX）：typePred 群の未知名前付き引数の文言は
// 実 R 4.3.3 で関数ごとに混在する（実測で1つずつ再確認）。
// supplied argument name 系は typePredS で包む：is.numeric／
// is.double／is.integer／is.character／is.logical／is.complex／
// is.list／is.atomic／is.recursive／is.array／is.matrix。
// unused argument が正しいものは typePred のまま：is.data.frame／
// is.vector／is.factor／is.ordered（typeof／mode も unused で不変）。
function typePredS(check) {
  return (ctx) => {
    // FIX58-R（R15-05）：is.* primitive 群は引数個数の検査が最優先
    // （実 R 4.3.3：is.array() は "0 arguments passed to 'is.array'
    // which requires 1"、2引数形も同文言。個数1の未知名前付き
    // 引数は従来どおり supplied argument name）。
    if (ctx.args.length !== 1)
      fail(ctx, `${ctx.args.length} arguments passed to '${ctx.name}' which requires 1`);
    const bad = ctx.args.find((a) => a.argName && a.argName !== "x");
    if (bad)
      fail(ctx, `supplied argument name '${bad.argName}' does not match 'x'`);
    return typePred(check)(ctx);
  };
}
const typeofFn = (ctx) => {
  const b = bindArgs(ctx, ["x"]);
  const t = tagOf(ctx, b.req("x"));
  return t;
};
const modeFn = (ctx) => {
  const b = bindArgs(ctx, ["x"]);
  const t = tagOf(ctx, b.req("x"));
  return t === "double" ? "numeric" : t;
};
const storageModeFn = (ctx) => {
  const b = bindArgs(ctx, ["x"]);
  return tagOf(ctx, b.req("x"));
};
const classFn = (ctx) => {
  // FIX58-R（R15-05）：class も primitive の個数検査が最優先
  // （実 R 4.3.3：class()／class(1, 2) とも arity 文言）。
  if (ctx.args.length !== 1)
    fail(ctx, `${ctx.args.length} arguments passed to 'class' which requires 1`);
  // FIX54-R（R-R11-02）：class は実 R 4.3.3 では x に一致しない
  // 名前付き引数を supplied argument name エラーで停止する
  // （primitive の引数照合。部分一致もしない。invisible の
  // FIX53-R と同じ規則）。
  const bad = ctx.args.find((a) => a.argName && a.argName !== "x");
  if (bad)
    fail(ctx, `supplied argument name '${bad.argName}' does not match 'x'`);
  const b = bindArgs(ctx, ["x"]);
  const v = b.req("x");
  // EXP3-Y1：明示クラス（.cls）が最優先。リストは "list"、複素数は
  // "complex"、データフレームは "data.frame"。長さ1のクラスは
  // Y1 前の class() と同じく裸の文字列で返す（表示が "numeric" に
  // なり、c("numeric") にはならない）。
  const explicit = ctx.H.classOf(v);
  if (explicit) return explicit.length === 1 ? explicit[0] : explicit;
  if (isDf(v)) return "data.frame";
  if (ctx.H.isList(v)) return "list";
  // EXP2-X5：行列の暗黙クラスは c("matrix", "array")（実 R の class()）。
  if (ctx.H.isMat(v)) return ["matrix", "array"];
  const t = tagOf(ctx, v);
  return t === "double" ? "numeric" : t;
};

// ================= 型変換・コンストラクタ =================
function toCharEls(ctx, els) {
  const H = ctx.H;
  return els.map((el) =>
    H.isNA(el)
      ? H.NA
      : typeof el === "boolean"
        ? el
          ? "TRUE"
          : "FALSE"
        : typeof el === "number"
          ? H.formatRNum(el)
          : String(el),
  );
}
// FIX55-R（R-R12-01(a)）：as.double／as.integer／as.logical は
// primitive で、第一仮引数 x が束縛されていない状態の未知名前付き
// 引数は supplied argument name エラー（実 R 4.3.3 実測）。
function suppliedCheckX(ctx) {
  const bound = ctx.args.some((a) => !a.argName || a.argName === "x");
  if (bound) return;
  const bad = ctx.args.find((a) => a.argName && a.argName !== "x");
  if (bad)
    fail(ctx, `supplied argument name '${bad.argName}' does not match 'x'`);
}
// as.double／as.single の本体（基礎層 as.numeric と同じ変換規則、名前は除去）
// バッチ56（R-R13-01(a)）：as.single は実 R 4.3.3 では supplied 形に
// ならず、x の missing が報告される（実測：as.single(.__bogus__ = 1)
// は argument "x" is missing, with no default）。as.double と本体を
// 共有するため suppliedCheckX が波及していたので、as.single の登録
// だけチェックをスキップし、bindArgs の missing へ落とす。
function asDoubleImpl(ctx, skipSuppliedCheck = false) {
  const H = ctx.H;
  if (!skipSuppliedCheck) suppliedCheckX(ctx);
  if (!ctx.vals.length) return [];
  const b = bindArgs(ctx, ["x"], { dots: true });
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "'list' object cannot be coerced to type 'double'");
  // CONV-R8-R：as.double／as.single も as.integer／as.logical と
  // 同じくリスト入力を要素展開する（実 R 4.3.3 実測：as.double
  // (list(1)) は 1）。従来はリスト全体が1要素として NA に化けて
  // いた（第6試行の要素展開の兄弟表面）。
  let els = null;
  if (H.isList(x)) {
    els = H.listScalarEls(x);
    if (els === null)
      fail(ctx, "'list' object cannot be coerced to type 'double'");
  }
  let coerced = false,
    imagWarn = false;
  const out = (els ?? H.vec(x)).map((el) => {
    if (H.isNA(el)) return H.NA;
    // CONV-R8-R：複素数要素は実部を使い警告する（基礎層 as.numeric
    // と同じ。実 R 4.3.3 実測：as.double(1+1i) は 1＋警告
    // "imaginary parts discarded in coercion"）。従来は String 化
    // で NA に化けていた。
    if (H.isCxEl(el)) {
      imagWarn = true;
      return H.isNA(el.re) ? H.NA : el.re;
    }
    if (typeof el === "number") return el;
    if (typeof el === "boolean") return el ? 1 : 0;
    const t = String(el).trim();
    if (t === "") {
      coerced = true;
      return H.NA;
    }
    const n = Number(t);
    if (Number.isNaN(n) && t !== "NaN") {
      coerced = true;
      return H.NA;
    }
    return n;
  });
  if (imagWarn) warn(ctx, "imaginary parts discarded in coercion");
  if (coerced) warn(ctx, "NAs introduced by coercion");
  return out;
}
function asIntegerImpl(ctx) {
  const H = ctx.H;
  suppliedCheckX(ctx);
  if (!ctx.vals.length) return [];
  const b = bindArgs(ctx, ["x"], { dots: true });
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "'list' object cannot be coerced to type 'integer'");
  // CONV-R6-RJS：リスト入力は要素展開してから変換する（実 R 4.3.3
  // 実測。規則は index.js の listScalarEls 参照）。従来はリスト
  // 全体が1要素として NA に化けていた。
  let els = null;
  if (H.isList(x)) {
    els = H.listScalarEls(x);
    if (els === null)
      fail(ctx, "'list' object cannot be coerced to type 'integer'");
  }
  let coerced = false,
    rangeWarn = false;
  const out = (els ?? H.vec(x)).map((el) => {
    if (H.isNA(el)) return H.NA;
    // CONV-R6-RJS：複素数要素は実部を使う（実 R 実測：as.integer
    // (1+2i) は 1）。従来は String 化で NA になっていた。
    if (H.isCxEl(el)) el = H.isNA(el.re) ? H.NA : el.re;
    if (H.isNA(el)) return H.NA;
    let n;
    if (typeof el === "boolean") n = el ? 1 : 0;
    else if (typeof el === "number") {
      if (Number.isNaN(el)) return H.NA;
      n = el;
    } else {
      const t = String(el).trim();
      if (t === "") {
        coerced = true;
        return H.NA;
      }
      n = Number(t);
      if (Number.isNaN(n)) {
        coerced = true;
        return H.NA;
      }
    }
    if (!Number.isFinite(n) || Math.abs(Math.trunc(n)) > 2147483647) {
      rangeWarn = true;
      return H.NA;
    }
    return Math.trunc(n);
  });
  if (rangeWarn) warn(ctx, "NAs introduced by coercion to integer range");
  if (coerced) warn(ctx, "NAs introduced by coercion");
  return out;
}
function asLogicalImpl(ctx) {
  const H = ctx.H;
  suppliedCheckX(ctx);
  if (!ctx.vals.length) return [];
  const b = bindArgs(ctx, ["x"], { dots: true });
  const x = b.req("x");
  if (isDf(x))
    fail(
      ctx,
      "as.logical: データフレーム入力は値モデルで忠実に表せないため未対応です",
    );
  const TRUE_SET = new Set(["TRUE", "True", "true", "T"]);
  const FALSE_SET = new Set(["FALSE", "False", "false", "F"]);
  // CONV-R6-RJS：リスト入力は要素展開してから変換する（実 R 4.3.3
  // 実測。規則は index.js の listScalarEls 参照）。
  let els = null;
  if (H.isList(x)) {
    els = H.listScalarEls(x);
    if (els === null)
      fail(ctx, "'list' object cannot be coerced to type 'logical'");
  }
  const out = (els ?? H.vec(x)).map((el) => {
    if (H.isNA(el)) return H.NA;
    // CONV-R6-RJS：複素数要素は非0判定（実 R 実測：as.logical(1+2i)
    // は TRUE、0i は FALSE）。
    if (H.isCxEl(el))
      return H.isNA(el.re) || H.isNA(el.im) || (typeof el.re === "number" && Number.isNaN(el.re)) || (typeof el.im === "number" && Number.isNaN(el.im))
        ? H.NA
        : el.re !== 0 || el.im !== 0;
    if (typeof el === "boolean") return el;
    if (typeof el === "number") return Number.isNaN(el) ? H.NA : el !== 0;
    if (TRUE_SET.has(el)) return true;
    if (FALSE_SET.has(el)) return false;
    return H.NA;
  });
  // バッチ75（R-MATCHARG-R32-01）：空結果でも logical 型を保持する
  // （実 R 4.3.3：as.logical(character(0))／as.logical(logical(0))／
  // as.logical(numeric(0)) はいずれも logical(0)）。
  if (!out.length) out.ctype = "logical";
  return out;
}
function ctor(kind) {
  return (ctx) => {
    const b = bindArgs(ctx, ["length"]);
    const n = b.has("length") ? asCount(ctx, b.val("length")) : 0;
    const fill =
      kind === "character" ? "" : kind === "logical" ? false : 0;
    const out = Array.from({ length: n }, () => fill);
    // バッチ72（UC-R-MATCHARG-R29-02 是正）：長さ0では要素から型が
    // 推定できないため、コンストラクタが型マーカーを残す
    // （as.character の .ctype と同じ仕組み。typeTag が参照する）。
    // 非空の結果では要素からの判定と一致するため影響しない。
    if (kind === "character") out.ctype = "character";
    else if (kind === "logical") out.ctype = "logical";
    // 修正バッチ85（F10-RM-02）：integer コンストラクタも型名を
    // 保持する。従来は numeric 扱いで ctype が付かず、長さ0の
    // 型名形が "numeric(0)" に化けていた（実 R は "integer(0)"）。
    else if (kind === "integer") out.ctype = "integer";
    return out;
  };
}

// ================= ベクトル・データフレーム操作 =================
function appendFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "values", "after"]);
  const x = b.req("x"),
    values = b.req("values");
  if (isDf(x) || isDf(values))
    fail(ctx, "append: データフレームはリストとして扱われるため未対応です");
  const xEls = x === null ? [] : H.vec(x);
  const vEls = values === null ? [] : H.vec(values);
  let after = xEls.length;
  if (b.has("after")) {
    const aEls = H.vec(b.val("after"));
    const a = aEls[0];
    if (typeof a !== "number" || Number.isNaN(a) || H.isNA(a))
      fail(ctx, "append: 'after' が不正です");
    after = Math.max(0, Math.min(xEls.length, Math.trunc(a)));
  }
  const combined = H.coerce([
    ...xEls.slice(0, after),
    ...vEls,
    ...xEls.slice(after),
  ]);
  // バッチ73（R-MATCHARG-R30-02）：長さ0の結合結果でも型を保持する
  // （append(character(0), character(0)) の typeof が "double" に
  // 戻っていた）。型は x／values の型強制の昇格先に従う
  // （logical < double < complex < character。double が勝つ場合は
  // 無印が既定解釈のためマーカーを付けない）。
  if (!combined.length) {
    const rankOf = (v, els) => {
      if (Array.isArray(v) && v.ctype === "character") return 4;
      if (Array.isArray(v) && v.ctype === "complex") return 3;
      if (Array.isArray(v) && v.ctype === "logical") return 1;
      if (els.some((e) => typeof e === "string")) return 4;
      if (els.some((e) => H.isCxEl(e))) return 3;
      if (els.some((e) => typeof e === "number")) return 2;
      if (els.length) return 1;
      return 2; // マーカーなしの長さ0は double
    };
    const r = Math.max(rankOf(x, xEls), rankOf(values, vEls));
    if (r === 4) combined.ctype = "character";
    else if (r === 3) combined.ctype = "complex";
    else if (r === 1) combined.ctype = "logical";
  }
  const xn = H.namesOf(x),
    vn = H.namesOf(values);
  if (xn || vn) {
    const names = [
      ...Array.from({ length: after }, (_, i) => xn?.[i] ?? ""),
      ...Array.from({ length: vEls.length }, (_, i) => vn?.[i] ?? ""),
      ...Array.from(
        { length: xEls.length - after },
        (_, i) => xn?.[after + i] ?? "",
      ),
    ];
    return H.withNames(combined, names);
  }
  return combined;
}
function lengthsFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "use.names"]);
  const x = b.req("x");
  const useNames = b.has("use.names")
    ? asLogicalScalar(ctx, b.val("use.names"))
    : true;
  if (isDf(x)) {
    const keys = Object.keys(x.columns);
    const out = keys.map((k) => x.columns[k].length);
    return useNames ? H.withNames(out, keys) : out;
  }
  if (x === null) return [];
  // バッチ100 RR-05：リスト経路。実 R の lengths は各要素の length() を
  // 返す（list(1:3, 1:2) → c(3, 2)）。従来は H.vec がリストを1要素に
  // 包むため常に [1] になっていた。要素の長さは値モデルでの length
  // 意味論（NULL=0、リスト=要素数、df=列数、ベクトル=要素数、それ以外=1）。
  if (H.isList(x)) {
    const lenOf = (el) => {
      if (el === null || el === undefined) return 0;
      if (H.isList(el)) return el.items.length;
      if (isDf(el)) return Object.keys(el.columns).length;
      if (Array.isArray(el)) return el.length;
      return 1;
    };
    const out = x.items.map(lenOf);
    const nm = H.listNames(x);
    return useNames && nm ? H.withNames(out, [...nm]) : out;
  }
  const els = H.vec(x);
  const out = els.map(() => 1);
  const nm = H.namesOf(x);
  return useNames && nm ? H.withNames(out, [...nm]) : out;
}
function nrowFn(kind) {
  return (ctx) => {
    const b = bindArgs(ctx, ["x"]);
    const x = b.req("x");
    if (kind === "NROW") {
      if (isDf(x)) return ctx.H.dfNrow(x);
      if (ctx.H.isMat(x)) return x.dim[0];
      if (x === null) return 0;
      return ctx.H.vec(x).length;
    }
    if (isDf(x)) return Object.keys(x.columns).length;
    if (ctx.H.isMat(x)) return x.dim[1];
    // FIX53-R（D-R10-6）：NCOL(NULL) は実 R 4.3.3 本体どおり 1L
    // （dim(NULL) は NULL で長さ 0 のため else 節の 1L に落ちる）。
    if (x === null) return 1;
    return 1;
  };
}
function dimFn(ctx) {
  // FIX58-R（R15-05）：dim も primitive の個数検査が最優先
  // （実 R 4.3.3：dim()／dim(1, 2) とも arity 文言）。
  if (ctx.args.length !== 1)
    fail(ctx, `${ctx.args.length} arguments passed to 'dim' which requires 1`);
  // FIX54-R 兄弟（INTEG-FIX）：dim も実 R 4.3.3 では supplied
  // argument name エラー（実 R 4.3.3 実測で再確認）。
  const badDim = ctx.args.find((a) => a.argName && a.argName !== "x");
  if (badDim)
    fail(ctx, `supplied argument name '${badDim.argName}' does not match 'x'`);
  const b = bindArgs(ctx, ["x"]);
  const x = b.req("x");
  if (isDf(x)) return [ctx.H.dfNrow(x), Object.keys(x.columns).length];
  if (ctx.H.isMat(x)) return [...x.dim];
  // CONV-R5-RJS：asplit の結果リストなど、attrs に dim を保持する値も
  // dim を返す（実 R では dim 属性そのものが返る）。
  const ad = x?.attrs?.dim;
  if (Array.isArray(ad)) return [...ad];
  return null;
}
function colnamesFn(ctx) {
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い（rownames も同様）。
  const b = bindArgs(ctx, ["x", "do.NULL", "prefix"]);
  // バッチ60（UC-R17-01 個別裁定）：do.NULL = NA は実 R 4.3.3 では
  // "missing value where TRUE/FALSE needed" で停止する（実測。
  // 従来は do.NULL を黙殺して NULL を返していた）。検証のみ行い、
  // 生成名の規則は従来の値モデル規則を変えない。
  if (b.has("do.NULL")) asLogicalScalar(ctx, b.val("do.NULL"));
  const x = b.req("x");
  if (isDf(x)) return Object.keys(x.columns);
  if (ctx.H.isMat(x)) {
    const cn = ctx.H.matDimnames(x)[1];
    return cn ? [...cn] : null;
  }
  return null;
}
function rownamesFn(ctx) {
  const b = bindArgs(ctx, ["x", "do.NULL", "prefix"]);
  // バッチ60（UC-R17-01 個別裁定）：colnames と同根（do.NULL = NA）。
  if (b.has("do.NULL")) asLogicalScalar(ctx, b.val("do.NULL"));
  const x = b.req("x");
  if (isDf(x)) return effRowNames(ctx, x);
  if (ctx.H.isMat(x)) {
    const rn = ctx.H.matDimnames(x)[0];
    return rn ? [...rn] : null;
  }
  return null;
}
function getElementFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["object", "name"]);
  const object = b.req("object"),
    nameV = b.req("name");
  const nm = H.vec(nameV)[0];
  if (typeof nm !== "string" && typeof nm !== "number")
    fail(ctx, "subscript out of bounds");
  if (isDf(object)) {
    if (typeof nm === "string" && Object.hasOwn(object.columns, nm))
      return object.columns[nm];
    if (typeof nm === "number") {
      const col = Object.values(object.columns)[Math.trunc(nm) - 1];
      if (col !== undefined) return col;
    }
    return null; // 実 R 4.3.3 実測：getElement(df, "zz") は NULL
  }
  if (object === null) fail(ctx, "subscript out of bounds");
  const els = H.vec(object);
  if (typeof nm === "string") {
    const at = H.namesOf(object)?.indexOf(nm) ?? -1;
    if (at < 0) fail(ctx, "subscript out of bounds");
    return els[at];
  }
  const pos = Math.trunc(nm);
  if (pos < 1 || pos > els.length) fail(ctx, "subscript out of bounds");
  return els[pos - 1];
}
function ifelseFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["test", "yes", "no"]);
  const test = b.req("test");
  // CONV-R8-R：yes／no の欠落は実 R では遅延評価される（その分岐が
  // 実際に選ばれる位置がなければ未指定でもエラーにならない。
  // 実 R 4.3.3 実測：ifelse(c(a=1,b=2), logical(0)) は
  // c(a=NA, b=NA)、ifelse(TRUE, list(1)) は list(1)）。従来は
  // 入口で無条件に argument "no" is missing と停止していた。
  // 欠落分岐が選ばれた場合のみ実 R と同じ文言で停止する。
  const yesGiven = b.has("yes"),
    noGiven = b.has("no");
  const yes = yesGiven ? b.val("yes") : undefined,
    no = noGiven ? b.val("no") : undefined;
  if (isDf(test) || isDf(yes) || isDf(no))
    fail(ctx, "ifelse: データフレーム入力は未対応です");
  // CONV-R7-RJS：test がリストのとき、実 R 4.3.3 の ifelse は test を
  // as.logical 相当に要素単位で強制する（実測：list(0) は no 側、
  // list(1, 0) は要素ごと、list() は logical(0)、入れ子リスト要素は
  // NA）。従来は vec() がリスト全体を1要素に包み、要素・長さに
  // かかわらず常に yes の先頭を1件返す誤値になっていた。
  // 要素展開は as.logical と同じ listScalarEls を使い、展開不能
  // （NULL 要素・長さ2以上の要素）は as.logical と同じ文言で停止する。
  let tEls;
  if (test === null) tEls = [];
  else if (H.isList(test)) {
    tEls = H.listScalarEls(test);
    if (tEls === null)
      fail(ctx, "'list' object cannot be coerced to type 'logical'");
  } else tEls = H.vec(test);
  const n = tEls.length;
  if (!n) return [];
  const yEls = yes === null || yes === undefined ? [] : H.vec(yes);
  const nEls = no === null || no === undefined ? [] : H.vec(no);
  // CONV-R5-RJS：実 R 4.3.3 の ifelse はリサイクルで警告を出さない
  // （長すぎる分岐は切り捨て、短い非約数の分岐も無言で繰り返す）。
  // 長さ0の分岐が選ばれた位置は NA になり、NULL の分岐が選ばれた
  // 場合は "replacement has length zero" で停止する（いずれも実測）。
  const yr = yEls.length
    ? Array.from({ length: n }, (_, i) => yEls[i % yEls.length])
    : Array(n).fill(H.NA);
  const nr = nEls.length
    ? Array.from({ length: n }, (_, i) => nEls[i % nEls.length])
    : Array(n).fill(H.NA);
  // CONV-R5-RJS（A-03 ファジングで確定）：結果の型は yes／no の共通型
  // ではない。実 R 4.3.3 の ifelse は、test が実際に選んだ分岐の代入
  // だけで型が決まる（実測：ifelse(TRUE, 1, "a") は double、
  // ifelse(FALSE, 1, "a") は character、両分岐が選ばれれば共通型）。
  // 従来は無条件に共通型へ強制していたため、選ばれなかった分岐の型に
  // 引きずられ、後続の演算が実 R と食い違った（"TRUE" - 数値 等）。
  const sel = tEls.map((t) => {
    if (H.isNA(t) || H.isNaNVal(t)) return null;
    // test の要素は実 R 4.3.3 では as.logical 相当に強制される
    // （実測：ifelse("TRUE", ...) は yes、解釈不能な文字列はエラー
    // ではなく NA、複素数は実部・虚部の非0で判定）。
    if (typeof t === "string") {
      if (["TRUE", "T", "True", "true"].includes(t)) return true;
      if (["FALSE", "F", "False", "false"].includes(t)) return false;
      return null;
    }
    if (H.isCxEl && H.isCxEl(t)) {
      if (Number.isNaN(t.re) || Number.isNaN(t.im)) return null;
      return t.re !== 0 || t.im !== 0;
    }
    return t ? true : false;
  });
  if (yes === null && sel.some((s) => s === true))
    fail(ctx, "replacement has length zero");
  if (no === null && sel.some((s) => s === false))
    fail(ctx, "replacement has length zero");
  // CONV-R8-R：欠落した分岐が実際に選ばれた場合のみ、実 R と同じ
  // 欠落エラーにする（遅延評価。入口の変更箇所のコメント参照）。
  if (!yesGiven && sel.some((s) => s === true))
    fail(ctx, 'argument "yes" is missing, with no default');
  if (!noGiven && sel.some((s) => s === false))
    fail(ctx, 'argument "no" is missing, with no default');
  // CONV-R8-R：リストの分岐が実際に選ばれた位置がある場合のみ、
  // 実 R の ifelse はリストを返す（要素は分岐の要素をそのまま
  // 選び、test が NA の位置は論理 NA の要素。実 R 4.3.3 実測：
  // ifelse(c(1,2,3), list(TRUE), logical(0)) は
  // list(TRUE, TRUE, TRUE)、ifelse(c(1,NA,3), list(1+1i),
  // logical(0)) は list(1+1i, NA, 1+1i)）。選ばれなかったリスト
  // 分岐は結果の型に影響しない（実測：ifelse(c(1+1i, 2), 2.5,
  // list(NULL)) は数値ベクトル）。従来は vec() で潰して NA
  // ベクトルを捏造していた。原子側の分岐は各要素が長さ1の
  // 要素になる。
  if (
    (H.isList(yes) && sel.some((s) => s === true)) ||
    (H.isList(no) && sel.some((s) => s === false))
  ) {
    const itemsOf = (v) =>
      v === null || v === undefined
        ? []
        : H.isList(v)
          ? v.items
          : H.vec(v).map((e) => [e]);
    const yIt = itemsOf(yes),
      nIt = itemsOf(no);
    const items = sel.map((s2, i) => {
      if (s2 === null) return [H.NA];
      const src = s2 ? yIt : nIt;
      return src.length ? src[i % src.length] : [H.NA];
    });
    return H.listOf(items, null);
  }
  const typeOfEls = (els) => {
    let ty = 0; // 0=logical 1=numeric 2=complex 3=character
    for (const e of els) {
      if (H.isNA(e)) continue;
      if (typeof e === "string") ty = Math.max(ty, 3);
      else if (H.isCxEl && H.isCxEl(e)) ty = Math.max(ty, 2);
      else if (typeof e === "number") ty = Math.max(ty, 1);
    }
    return ty;
  };
  let rty = 0;
  if (sel.some((s) => s === true)) rty = Math.max(rty, typeOfEls(yr));
  if (sel.some((s) => s === false)) rty = Math.max(rty, typeOfEls(nr));
  let warnedCoerce = false,
    warnedImag = false;
  const toType = (e, ty) => {
    if (H.isNA(e)) return H.NA;
    if (ty === 3) {
      if (typeof e === "string") return e;
      if (typeof e === "boolean") return e ? "TRUE" : "FALSE";
      if (H.isCxEl && H.isCxEl(e)) return H.formatCx(e);
      return H.formatRNum(e);
    }
    if (ty === 2) {
      if (H.isCxEl && H.isCxEl(e)) return e;
      if (typeof e === "string") {
        const num = Number(e.trim());
        if (e.trim() === "" || (Number.isNaN(num) && e.trim() !== "NaN")) {
          warnedCoerce = true;
          return H.NA;
        }
        return { kind: "complex", re: num, im: 0 };
      }
      return { kind: "complex", re: typeof e === "boolean" ? (e ? 1 : 0) : e, im: 0 };
    }
    if (ty === 1) {
      if (typeof e === "number") return e;
      if (typeof e === "boolean") return e ? 1 : 0;
      if (H.isCxEl && H.isCxEl(e)) {
        warnedImag = true;
        return e.re;
      }
      const num = Number(e.trim());
      if (e.trim() === "" || (Number.isNaN(num) && e.trim() !== "NaN")) {
        warnedCoerce = true;
        return H.NA;
      }
      return num;
    }
    // ty === 0（logical）
    if (typeof e === "boolean") return e;
    if (typeof e === "number") return Number.isNaN(e) ? H.NA : e !== 0;
    if (H.isCxEl && H.isCxEl(e))
      return Number.isNaN(e.re) || Number.isNaN(e.im) ? H.NA : e.re !== 0 || e.im !== 0;
    if (["TRUE", "T", "True", "true"].includes(e)) return true;
    if (["FALSE", "F", "False", "false"].includes(e)) return false;
    return H.NA;
  };
  const out = sel.map((s, i) => {
    if (s === null) return H.NA;
    return toType(s ? yr[i] : nr[i], rty);
  });
  if (warnedCoerce) warn(ctx, "NAs introduced by coercion");
  if (warnedImag) warn(ctx, "imaginary parts discarded in coercion");
  // CONV-R8-R：test が行列なら結果も test の dim／dimnames を持つ
  // 行列になる（実 R 4.3.3 実測：ifelse(matrix(c(TRUE,FALSE),1),
  // 1:2, 3:4) は 1x2 行列）。従来は名前だけを見て dim を落とし、
  // 素のベクトルを返していた。
  if (H.isMat(test)) return H.matOf(out, test.dim, H.matDimnames(test));
  const tn = H.namesOf(test);
  return tn ? H.withNames(out, [...tn]) : out;
}
function isUnsortedFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "na.rm", "strictly"]);
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "is.unsorted: データフレームは未対応です");
  // FIX53-R（D-R10-4）：リスト入力は実 R 4.3.3 どおり NA（警告付き）。
  // 従来はリストを1要素に潰して FALSE を捏造していた。
  if (H.isList(x)) {
    warn(ctx, "is.unsorted: リスト入力のため NA を返します（実 R では警告付きで NA）");
    return H.NA;
  }
  let els = x === null ? [] : [...H.vec(x)];
  // バッチ60（UC-R17-02 個別裁定）：実 R 4.3.3 の is.unsorted は
  // na.rm = NA を、x に欠損が無ければ FALSE 相当として受理し、
  // 欠損があれば "missing value where TRUE/FALSE needed" で停止
  // する（本体の !na.rm && anyNA(x) の短絡規則。実測）。
  let naRm = false;
  if (b.has("na.rm")) {
    const nv = H.vec(b.val("na.rm"));
    if (nv.length && H.isNA(nv[0])) {
      if (els.some((e) => H.isMissing(e)))
        fail(ctx, "missing value where TRUE/FALSE needed");
      naRm = false;
    } else naRm = asLogicalScalar(ctx, b.val("na.rm"));
  }
  const strictly = b.has("strictly")
    ? asLogicalScalar(ctx, b.val("strictly"))
    : false;
  if (els.some((e) => H.isMissing(e))) {
    if (!naRm) return H.NA;
    els = els.filter((e) => !H.isMissing(e));
  }
  for (let i = 1; i < els.length; i++) {
    const a = els[i - 1],
      c = els[i];
    const cmp =
      typeof a === "string" || typeof c === "string"
        ? String(a) < String(c)
          ? -1
          : String(a) > String(c)
            ? 1
            : 0
        : Number(a) - Number(c);
    if (strictly ? cmp >= 0 : cmp > 0) return true;
  }
  return false;
}
// EXP2-X5：cbind／rbind の行列形（データフレームを含まない場合）。
// 実 R の規則：行列とベクトルの混在ではベクトルが列（cbind）／行
// （rbind）として再利用され、dimnames は行列の dimnames と引数名から
// 合成される（名前の無いベクトル列は "" になる。実 R 4.3.3 実測）。
function cbindMatrix(ctx, data) {
  const H = ctx.H;
  const rowCounts = data.map((p) =>
    H.isMat(p.value) ? p.value.dim[0] : H.vec(p.value).length,
  );
  // 実 R 4.3.3 実測：行列があれば行数は行列の nrow で決まり、ベクトルは
  // その行数へ切り詰め／循環する（ベクトルの長さは行数を押し上げない）
  const matRows = data
    .filter((p) => H.isMat(p.value))
    .map((p) => p.value.dim[0]);
  const n = matRows.length ? matRows[0] : Math.max(...rowCounts);
  let rownames = null;
  for (const p of data)
    if (H.isMat(p.value)) {
      const rn = H.matDimnames(p.value)[0];
      if (rn) {
        rownames = [...rn];
        break;
      }
    }
  const cols = [];
  let anyNames = false;
  for (const p of data) {
    if (H.isMat(p.value)) {
      const [nr, nc] = p.value.dim;
      if (nr !== n)
        fail(
          ctx,
          `arguments imply differing number of rows: ${[...new Set(rowCounts)].join(", ")}`,
        );
      const cn = H.matDimnames(p.value)[1];
      for (let j = 0; j < nc; j++) {
        cols.push({
          values: Array.from({ length: nr }, (_, i) => p.value[j * nr + i]),
          name: cn ? cn[j] : null,
        });
        if (cn) anyNames = true;
      }
    } else {
      const els = H.vec(p.value);
      if (!els.length) continue;
      if (n % els.length !== 0)
        warn(
          ctx,
          `number of rows of result is not a multiple of vector length (arg ${data.indexOf(p) + 1})`,
        );
      cols.push({
        values: Array.from({ length: n }, (_, i) => els[i % els.length]),
        name: p.name ?? null,
      });
      if (p.name) anyNames = true;
    }
  }
  if (!cols.length) return null;
  const coerced = H.coerce(cols.flatMap((c) => c.values));
  return H.matOf(
    coerced,
    [n, cols.length],
    rownames || anyNames
      ? [rownames, anyNames ? cols.map((c) => c.name ?? "") : null]
      : null,
  );
}
function rbindMatrix(ctx, data) {
  const H = ctx.H;
  const colCounts = data.map((p) =>
    H.isMat(p.value) ? p.value.dim[1] : H.vec(p.value).length,
  );
  // 実 R 4.3.3 実測：行列があれば列数は行列の ncol で決まる（cbind と対称）
  const matCols = data
    .filter((p) => H.isMat(p.value))
    .map((p) => p.value.dim[1]);
  const n = matCols.length ? matCols[0] : Math.max(...colCounts);
  let colnames = null;
  for (const p of data)
    if (H.isMat(p.value)) {
      const cn = H.matDimnames(p.value)[1];
      if (cn) {
        colnames = [...cn];
        break;
      }
    }
  if (!colnames)
    for (const p of data)
      if (!H.isMat(p.value) && H.namesOf(p.value)) {
        colnames = [...H.namesOf(p.value)];
        break;
      }
  const rowsArr = [];
  let anyNames = false;
  for (const p of data) {
    if (H.isMat(p.value)) {
      const [nr, nc] = p.value.dim;
      if (nc !== n)
        fail(ctx, "numbers of columns of arguments do not match");
      const rn = H.matDimnames(p.value)[0];
      for (let i = 0; i < nr; i++) {
        rowsArr.push({
          values: Array.from({ length: nc }, (_, j) => p.value[j * nr + i]),
          name: rn ? rn[i] : null,
        });
        if (rn) anyNames = true;
      }
    } else {
      const els = H.vec(p.value);
      if (!els.length) continue;
      if (n % els.length !== 0)
        warn(
          ctx,
          `number of columns of result is not a multiple of vector length (arg ${data.indexOf(p) + 1})`,
        );
      rowsArr.push({
        values: Array.from({ length: n }, (_, j) => els[j % els.length]),
        name: p.name ?? null,
      });
      if (p.name) anyNames = true;
    }
  }
  if (!rowsArr.length) return null;
  const flatAll = [];
  for (let j = 0; j < n; j++) for (const r of rowsArr) flatAll.push(r.values[j]);
  const coerced = H.coerce(flatAll);
  return H.matOf(
    coerced,
    [rowsArr.length, n],
    colnames || anyNames
      ? [anyNames ? rowsArr.map((r) => r.name ?? "") : null, colnames]
      : null,
  );
}
// CONV-R2-RJS：cbind の部品展開（実 R 4.3.3 実測で裁定）。
// data.frame コンストラクタと同族の部品規則だが、cbind は make.names
// を通さない（deparse・列名は生のまま、NA 列名は "NA"、"" 列名は
// V 番号、列名なし行列は位置番号）。従来は行列の列名が一律 V1..Vn
// （as.data.frame の規則）で、タグ付き df／行列へのタグ前置がなく、
// リスト引数はリスト自体が列に化けていた（誤値）。
function cbindPartColumns(ctx, p, n) {
  const H = ctx.H;
  if (isDf(p.value)) {
    if (H.dfNrow(p.value) !== n)
      fail(
        ctx,
        `arguments imply differing number of rows: ${n}, ${H.dfNrow(p.value)}`,
      );
    const entries = Object.entries(p.value.columns);
    return entries.map(([k, col]) => [
      p.name && entries.length > 1 ? `${p.name}.${k}` : k,
      [...col],
    ]);
  }
  if (H.isMat(p.value)) {
    const [nr, nc] = p.value.dim;
    if (nr !== n)
      fail(ctx, `arguments imply differing number of rows: ${n}, ${nr}`);
    const cn = H.matDimnames(p.value)[1];
    const cols = [];
    for (let j = 0; j < nc; j++) {
      let base = null;
      if (cn) {
        const c = cn[j];
        base = H.isNA(c) ? "NA" : c === "" || c == null ? `V${j + 1}` : String(c);
      }
      let name;
      if (nc > 1) name = base !== null ? base : String(j + 1);
      else name = base !== null ? base : (p.name ?? deparse(p.node));
      if (name === null || name === undefined)
        fail(ctx, "cbind: 行列引数の列名を決められない形は未対応です");
      cols.push([
        name,
        Array.from({ length: nr }, (_, i) => p.value[j * nr + i]),
      ]);
    }
    if (p.name && nc > 1)
      return cols.map(([nm, col]) => [`${p.name}.${nm}`, col]);
    return cols;
  }
  if (p.value?.kind === "r-list") {
    const items = p.value.items || [];
    const listNames = p.value.names || null;
    const nodeArgs =
      p.node?.k === "call" &&
      p.node.target?.k === "var" &&
      p.node.target.name === "list"
        ? p.node.args
        : null;
    const cols = [];
    items.forEach((item, idx) => {
      // 要素のタグは明示名（list() の引数名／リストの名前属性）のみ。
      // deparse は1列部品の最終手段名として要素ノード経由で使う
      // （複合要素へ deparse を前置すると実 R と食い違う）。
      let tag = null;
      if (nodeArgs && nodeArgs[idx]) tag = nodeArgs[idx].argName ?? null;
      else if (listNames && !H.isNA(listNames[idx]) && listNames[idx] !== "")
        tag = String(listNames[idx]);
      cols.push(
        ...cbindPartColumns(
          ctx,
          { name: tag, value: item, node: nodeArgs ? nodeArgs[idx] : null },
          n,
        ),
      );
    });
    if (p.name && cols.length > 1)
      return cols.map(([nm, col]) => [`${p.name}.${nm}`, col]);
    return cols;
  }
  const els = H.vec(p.value);
  if (els.length !== n && els.length !== 1)
    fail(ctx, `arguments imply differing number of rows: ${n}, ${els.length}`);
  const colName = p.name ?? deparse(p.node);
  if (!colName)
    fail(ctx, "cbind: ベクトル引数の列名を決められない形は未対応です");
  return [[colName, Array.from({ length: n }, (_, i) => els[i % els.length])]];
}
function cbindFn(ctx) {
  const H = ctx.H;
  const parts = [];
  ctx.args.forEach((a, i) => {
    if (a.argName === "deparse.level") return;
    parts.push({ name: a.argName ?? null, value: ctx.vals[i], node: a });
  });
  const data = parts.filter((p) => p.value !== null);
  if (!data.length) return null;
  // EXP2-X5：データフレームを含まない形は行列を返す（実 R の cbind）。
  if (!data.some((p) => isDf(p.value))) return cbindMatrix(ctx, data);
  const dfs = data.filter((p) => isDf(p.value));
  const n = Math.max(...dfs.map((d) => H.dfNrow(d.value)));
  for (const d of dfs)
    if (H.dfNrow(d.value) !== n)
      fail(
        ctx,
        `arguments imply differing number of rows: ${[...new Set(dfs.map((d) => H.dfNrow(d.value)))].join(", ")}`,
      );
  const columns = {};
  const usedNames = new Set();
  const putCol = (name, col) => {
    let nm = name;
    if (usedNames.has(nm)) {
      let k = 1;
      while (usedNames.has(`${name}.${k}`)) k++;
      nm = `${name}.${k}`;
    }
    usedNames.add(nm);
    columns[nm] = col;
  };
  for (const p of data)
    for (const [nm, col] of cbindPartColumns(ctx, p, n)) putCol(nm, col);
  const out = { kind: "data.frame", columns };
  const withRows = dfs.find((d) => Array.isArray(d.value.rowNames));
  if (withRows) out.rowNames = [...withRows.value.rowNames];
  return out;
}
function rbindFn(ctx) {
  const H = ctx.H;
  const parts = [];
  ctx.args.forEach((a, i) => {
    if (a.argName === "deparse.level") return;
    parts.push({ name: a.argName ?? null, value: ctx.vals[i] });
  });
  const data = parts.filter((p) => p.value !== null);
  if (!data.length) return null;
  // EXP2-X5：データフレームを含まない形は行列を返す（実 R の rbind）。
  if (!data.some((p) => isDf(p.value))) return rbindMatrix(ctx, data);
  if (!data.every((p) => isDf(p.value)))
    fail(
      ctx,
      "rbind: データフレームとベクトル／行列の混在は未対応です（データフレーム同士のみ対応）",
    );
  const firstKeys = Object.keys(data[0].value.columns);
  for (const p of data) {
    const keys = Object.keys(p.value.columns);
    if (
      keys.length !== firstKeys.length ||
      !firstKeys.every((k) => keys.includes(k))
    )
      fail(ctx, "numbers of columns of arguments do not match");
  }
  const columns = {};
  for (const k of firstKeys)
    columns[k] = data.flatMap((p) => [...p.value.columns[k]]);
  const out = { kind: "data.frame", columns };
  if (data.some((p) => Array.isArray(p.value.rowNames)))
    out.rowNames = data.flatMap((p) => effRowNames(ctx, p.value));
  return out;
}
function mergeFn(ctx) {
  const H = ctx.H;
  // FIX55-R（R-R12-01(c)）：実 R の merge は ... を持ち、未知名前付き
  // 引数は ... へ呑み込まれて x の missing が報告される。
  const b = bindArgs(ctx, [
    "x", "y", "by", "by.x", "by.y", "all", "all.x", "all.y", "sort",
    "suffixes", "incomparables",
  ], { dots: true });
  const x = b.req("x"),
    y = b.req("y");
  if (!isDf(x) || !isDf(y))
    fail(ctx, "merge: データフレーム同士の結合のみ対応しています");
  if (b.has("incomparables"))
    fail(ctx, "merge: incomparables 引数は未対応です");
  const boolArg = (n, dflt) =>
    b.has(n) ? asLogicalScalar(ctx, b.val(n)) : dflt;
  const all = boolArg("all", false);
  const allX = all || boolArg("all.x", false);
  const allY = all || boolArg("all.y", false);
  const sort = boolArg("sort", true);
  let suffixes = [".x", ".y"];
  if (b.has("suffixes")) {
    const s = H.vec(b.val("suffixes")).map(String);
    if (s.length >= 2) suffixes = [s[0], s[1]];
  }
  const xKeys = Object.keys(x.columns),
    yKeys = Object.keys(y.columns);
  const nameList = (v) => H.vec(v).map((e) => String(e));
  let byX, byY;
  if (b.has("by.x") || b.has("by.y")) {
    if (!b.has("by.x") || !b.has("by.y"))
      fail(ctx, "'by' must specify a uniquely valid column");
    byX = nameList(b.val("by.x"));
    byY = nameList(b.val("by.y"));
  } else if (b.has("by")) {
    byX = byY = nameList(b.val("by"));
  } else {
    byX = byY = xKeys.filter((k) => yKeys.includes(k));
  }
  if (
    !byX.length ||
    byX.length !== byY.length ||
    !byX.every((k) => xKeys.includes(k)) ||
    !byY.every((k) => yKeys.includes(k))
  )
    fail(ctx, "'by' must specify a uniquely valid column");
  const nx = H.dfNrow(x),
    ny = H.dfNrow(y);
  // by 列は共通型へ変換してから照合する（match の規則：NA は NA に一致）
  const byColsX = byX.map((k, j) => {
    const combined = H.coerce([...x.columns[k], ...y.columns[byY[j]]]);
    return { xPart: combined.slice(0, nx), yPart: combined.slice(nx) };
  });
  const keyOf = (cols, i) =>
    cols.map((c) => matchKey(ctx, c[i], false)).join("\u0001");
  const yIndex = new Map();
  for (let j = 0; j < ny; j++) {
    const k = keyOf(byColsX.map((c) => c.yPart), j);
    if (!yIndex.has(k)) yIndex.set(k, []);
    yIndex.get(k).push(j);
  }
  const pairs = []; // [xi|null, yi|null]
  const yUsed = new Set();
  for (let i = 0; i < nx; i++) {
    const k = keyOf(byColsX.map((c) => c.xPart), i);
    const matches = yIndex.get(k) ?? [];
    if (matches.length) {
      for (const j of matches) {
        pairs.push([i, j]);
        yUsed.add(j);
      }
    } else if (allX) pairs.push([i, null]);
  }
  if (allY)
    for (let j = 0; j < ny; j++) if (!yUsed.has(j)) pairs.push([null, j]);
  if (pairs.length > 10000) fail(ctx, "ベクトル長の上限です");
  if (sort) {
    const cmpVal = (a, c) => {
      if (H.isMissing(a) && H.isMissing(c)) return 0;
      if (H.isMissing(a)) return 1;
      if (H.isMissing(c)) return -1;
      if (typeof a === "string" || typeof c === "string")
        return String(a) < String(c) ? -1 : String(a) > String(c) ? 1 : 0;
      return Number(a) - Number(c);
    };
    pairs.sort((p, q) => {
      for (let j = 0; j < byX.length; j++) {
        const pv = p[0] !== null ? byColsX[j].xPart[p[0]] : byColsX[j].yPart[p[1]];
        const qv = q[0] !== null ? byColsX[j].xPart[q[0]] : byColsX[j].yPart[q[1]];
        const c = cmpVal(pv, qv);
        if (c) return c;
      }
      return 0;
    });
  }
  const xRest = xKeys.filter((k) => !byX.includes(k));
  const yRest = yKeys.filter((k) => !byY.includes(k));
  const columns = {};
  byX.forEach((k, j) => {
    columns[k] = pairs.map(([i, jj]) =>
      i !== null ? byColsX[j].xPart[i] : byColsX[j].yPart[jj],
    );
  });
  for (const k of xRest) {
    const nm = yRest.includes(k) ? k + suffixes[0] : k;
    columns[nm] = pairs.map(([i]) => (i !== null ? x.columns[k][i] : H.NA));
  }
  for (const k of yRest) {
    const nm = xRest.includes(k) ? k + suffixes[1] : k;
    columns[nm] = pairs.map(([, jj]) => (jj !== null ? y.columns[k][jj] : H.NA));
  }
  return { kind: "data.frame", columns };
}
function expandGridFn(ctx) {
  const H = ctx.H;
  const argsList = [];
  let stringsAsFactors = true;
  ctx.args.forEach((a, i) => {
    if (a.argName === "KEEP.OUT.ATTRS") return;
    if (a.argName === "stringsAsFactors") {
      stringsAsFactors = asLogicalScalar(ctx, ctx.vals[i]);
      return;
    }
    argsList.push({ name: a.argName ?? null, value: ctx.vals[i], node: a });
  });
  if (!argsList.length) return { kind: "data.frame", columns: {} };
  // FIX54-R（R-R11-01）：列名は実 R 4.3.3 の expand.grid 本体どおり、
  // 名前付き引数はその名前、無名引数は位置の Var<idx>（本体の
  // nmc <- paste0("Var", iArgs) で、nzchar の名前だけが上書きする）。
  // 従来は無名引数を deparse して "1:2" 等のソース文字列を列名に
  // 捏造していた（deparse は cbind 専用の推定で、expand.grid には無い）。
  const cols = argsList.map((p, idx) => {
    if (isDf(p.value))
      fail(ctx, "expand.grid: データフレーム引数は未対応です");
    const isNull = p.value === null;
    const els = isNull ? [] : H.vec(p.value);
    const name = p.name ? p.name : `Var${idx + 1}`;
    return { name, els, isNull, names: isNull ? null : H.namesOf(p.value) };
  });
  const total = cols.reduce((acc, c) => acc * c.els.length, 1);
  // 因子化は実 R 本体では行数が正の経路（else 節）でのみ起きる。
  // 長さ 0 の積になる経路では x[FALSE] がそのまま列になる。
  if (total > 0 && cols.some((c) => typeof c.els[0] === "string") && stringsAsFactors)
    fail(
      ctx,
      "expand.grid: 文字列列は因子になるため未対応です（stringsAsFactors = FALSE を指定してください）",
    );
  if (total > 10000) fail(ctx, "ベクトル長の上限です");
  const columns = {};
  if (total === 0) {
    // FIX54-R（R-R11-01）：実 R 本体は orep == 0 のとき
    // cargs[[i]] <- args[[i]][FALSE] を順に実行する。NULL の代入は
    // リスト要素の削除になるため、NULL 混在時の列構成は位置ずれを
    // 伴う（実 R 4.3.3 実測：expand.grid(NULL, 1:2) は 2 列で
    // colnames は c("Var2", "")、expand.grid(1:2, NULL) は 1 列で
    // "Var1"、expand.grid(NULL, NULL) は 1 列で "Var2"、
    // expand.grid(NULL) は 0 列 0 行）。その代入列をそのまま再現する。
    // NULL 列自体は長さ 0 の列として保持する（値モデルの列は配列のみ
    // のため、NULL 列と長さ 0 ベクトルの列の区別、および重複する
    // "" 列名の保持はモデル境界として残る）。
    const cargs = cols.map((c) => ({ name: c.name, value: null }));
    cols.forEach((c, i) => {
      if (c.isNull) {
        if (i < cargs.length) cargs.splice(i, 1);
        return;
      }
      const empty = c.els.slice(0, 0);
      if (i < cargs.length) cargs[i] = { name: cargs[i].name, value: empty };
      else {
        while (cargs.length < i) cargs.push({ name: "", value: [] });
        cargs.push({ name: "", value: empty });
      }
    });
    for (const c of cargs) columns[c.name] = c.value ?? [];
    return { kind: "data.frame", columns };
  }
  let cycle = 1;
  for (const c of cols) {
    const out = [];
    for (let r = 0; r < total; r++)
      out.push(c.els[Math.floor(r / cycle) % c.els.length]);
    columns[c.name] = out;
    cycle *= Math.max(c.els.length, 1);
  }
  return { kind: "data.frame", columns };
}

// ---- colSums／rowSums 系 ----
function sumEls(ctx, els, naRm) {
  const H = ctx.H;
  let s = 0,
    sawNA = false;
  for (const el of els) {
    if (H.isMissing(el)) {
      if (!naRm) return H.NA;
      sawNA = true;
      continue;
    }
    s += el;
  }
  return s;
}
function meanEls(ctx, els, naRm) {
  const H = ctx.H;
  const kept = naRm ? els.filter((e) => !H.isMissing(e)) : els;
  if (!naRm && els.some((e) => H.isMissing(e))) return H.NA;
  if (!kept.length) return NaN;
  return kept.reduce((a, c) => a + c, 0) / kept.length;
}
function checkNumericDf(ctx, df) {
  for (const col of Object.values(df.columns))
    for (const el of col)
      if (typeof el === "string") fail(ctx, "'x' must be numeric");
}
function colRowSumsFn(isCol, isMean) {
  return (ctx) => {
    const H = ctx.H;
    const b = bindArgs(ctx, ["x", "na.rm", "dims"]);
    const x = b.req("x");
    // CONV-R5-RJS：1次元配列も実 R どおり「少なくとも2次元」で停止
    // する（従来は dim の長さ1でも行列として計算に入っていた）。
    if (!isDf(x) && (!H.isMat(x) || x.dim.length !== 2))
      fail(ctx, "'x' must be an array of at least two dimensions");
    if (b.has("dims")) {
      const d = H.vec(b.val("dims"))[0];
      if (d !== 1)
        fail(ctx, "colSums系: dims が1でない形は配列を返すため未対応です");
    }
    const naRm = b.has("na.rm") ? asLogicalScalar(ctx, b.val("na.rm")) : false;
    // EXP2-X5：行列は dimnames が結果の名前になる（実 R の colSums 等）。
    if (H.isMat(x)) {
      const calcM = isMean ? meanEls : sumEls;
      const [nr, nc] = x.dim;
      const [rn, cn] = H.matDimnames(x);
      if (isCol) {
        const out = Array.from({ length: nc }, (_, j) =>
          calcM(
            ctx,
            numEls(
              ctx,
              Array.from({ length: nr }, (_, i) => x[j * nr + i]),
              "'x' must be numeric",
            ),
            naRm,
          ),
        );
        return cn ? H.withNames(out, [...cn]) : out;
      }
      const out = Array.from({ length: nr }, (_, i) =>
        calcM(
          ctx,
          numEls(
            ctx,
            Array.from({ length: nc }, (_, j) => x[j * nr + i]),
            "'x' must be numeric",
          ),
          naRm,
        ),
      );
      return rn ? H.withNames(out, [...rn]) : out;
    }
    checkNumericDf(ctx, x);
    const calc = isMean ? meanEls : sumEls;
    if (isCol) {
      const keys = Object.keys(x.columns);
      const out = keys.map((k) =>
        calc(ctx, numEls(ctx, x.columns[k], "'x' must be numeric"), naRm),
      );
      return H.withNames(out, keys);
    }
    const n = H.dfNrow(x);
    const cols = Object.values(x.columns).map((c) =>
      numEls(ctx, c, "'x' must be numeric"),
    );
    const out = Array.from({ length: n }, (_, i) =>
      calc(ctx, cols.map((c) => c[i]), naRm),
    );
    // CONV-R5-RJS：実 R 4.3.3 では、データフレームの自動行名（1..n の
    // 並び）は rowMeans／rowSums の結果名に現れない（as.matrix 経由で
    // dimnames 化されないため。実測：既定行名の df では無名、カスタム
    // 行名では名前付き）。明示的に自動並びと同じ行名を付けた場合は
    // 実 R とずれるが、値モデルで行名の由来を区別できないため割り切る。
    const rn = effRowNames(ctx, x);
    return rn.every((v, i) => v === String(i + 1))
      ? out
      : H.withNames(out, rn);
  };
}
// 監査裁定（ADV-B4-audit-r）：.colSums／.rowSums／.colMeans／.rowMeans の
// ハンドラは除去した。ドット始まり識別子は共有パーサが受理せず到達不能で、
// 項目側も未対応（パーサ理由の開示）に裁定したため。
// ---- sweep／scale ----
const SWEEP_OPS = {
  "-": (a, c) => a - c,
  "+": (a, c) => a + c,
  "*": (a, c) => a * c,
  "/": (a, c) => a / c,
};
function sweepFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "MARGIN", "STATS", "FUN", "check.margin"], {
    dots: true,
  });
  const x = b.req("x");
  if (!isDf(x) && !H.isMat(x))
    fail(
      ctx,
      "sweep: ベクトルには次元がないため未対応です（データフレームのみ対応）",
    );
  const marginEls = H.vec(b.req("MARGIN"));
  const margin = marginEls[0];
  if (marginEls.length !== 1 || (margin !== 1 && margin !== 2))
    fail(ctx, "sweep: MARGIN は長さ1の 1 または 2 で指定してください");
  const funV = b.has("FUN") ? H.vec(b.val("FUN"))[0] : "-";
  if (typeof funV !== "string" || !Object.hasOwn(SWEEP_OPS, funV))
    fail(
      ctx,
      "sweep: FUN として使えるのは四則演算子の文字列（\"-\"／\"+\"／\"*\"／\"/\"）のみです",
    );
  const op = SWEEP_OPS[funV];
  const stats = numEls(ctx, b.req("STATS"), "non-numeric argument to binary operator");
  // EXP2-X5：行列への sweep は dim／dimnames を保持する（実 R 実測）。
  if (H.isMat(x)) {
    const [nr, nc] = x.dim;
    const extentM = margin === 2 ? nc : nr;
    if (!stats.length) fail(ctx, "sweep: STATS の長さが0です");
    if (extentM % stats.length !== 0 && stats.length % extentM !== 0)
      warn(ctx, "STATS does not recycle exactly across MARGIN");
    const statAtM = (i) => stats[i % stats.length];
    const nums = numEls(ctx, [...x], "non-numeric argument to binary operator");
    const out = nums.map((el, idx) => {
      const st = margin === 2 ? statAtM(Math.floor(idx / nr)) : statAtM(idx % nr);
      if (H.isMissing(el) || H.isMissing(st)) return H.NA;
      return op(el, st);
    });
    return H.matOf(out, x.dim, H.matDimnames(x));
  }
  const keys = Object.keys(x.columns),
    n = H.dfNrow(x);
  const extent = margin === 2 ? keys.length : n;
  if (!stats.length) fail(ctx, "sweep: STATS の長さが0です");
  if (extent % stats.length !== 0 && stats.length % extent !== 0)
    warn(ctx, "STATS does not recycle exactly across MARGIN");
  const statAt = (i) => stats[i % stats.length];
  const columns = {};
  keys.forEach((k, j) => {
    columns[k] = numEls(ctx, x.columns[k], "non-numeric argument to binary operator").map(
      (el, i) => {
        const st = margin === 2 ? statAt(j) : statAt(i);
        if (H.isMissing(el) || H.isMissing(st)) return H.NA;
        return op(el, st);
      },
    );
  });
  const out = { kind: "data.frame", columns };
  if (Array.isArray(x.rowNames)) out.rowNames = [...x.rowNames];
  return out;
}
function scaleOne(ctx, els, center, scaleArg) {
  const H = ctx.H;
  const nums = numEls(ctx, els, "'x' must be numeric");
  const n = nums.length;
  if (!n) return [];
  let centerVals;
  if (center === false) centerVals = nums.map(() => 0);
  else if (center === true) {
    const m = nums.some((e) => H.isMissing(e))
      ? H.NA
      : nums.reduce((a, c) => a + c, 0) / n;
    centerVals = nums.map(() => m);
  } else {
    const cv = numEls(ctx, center, "'x' must be numeric");
    centerVals = recycleTo(ctx, cv, n, "'center'");
  }
  const centered = nums.map((e, i) =>
    H.isMissing(e) || H.isMissing(centerVals[i]) ? H.NA : e - centerVals[i],
  );
  let factors;
  if (scaleArg === false) factors = nums.map(() => 1);
  else if (scaleArg === true) {
    let f;
    if (centered.some((e) => H.isMissing(e))) f = NaN;
    else {
      const ss = centered.reduce((a, c) => a + c * c, 0);
      f = Math.sqrt(ss / Math.max(1, n - 1));
    }
    factors = nums.map(() => f);
  } else {
    const sv = numEls(ctx, scaleArg, "'x' must be numeric");
    factors = recycleTo(ctx, sv, n, "'scale'");
  }
  return centered.map((e, i) => {
    if (H.isNA(e)) return H.NA;
    const f = factors[i];
    if (H.isNA(f)) return H.NA;
    return e / f;
  });
}
function scaleFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "center", "scale"]);
  const x = b.req("x");
  // FIX53-R（D-R10-7c）：scale(NULL) は実 R 4.3.3 どおり型エラー。
  if (x === null) fail(ctx, "'data' must be of a vector type, was 'NULL'");
  const center = b.has("center") ? b.val("center") : true;
  const scaleArg = b.has("scale") ? b.val("scale") : true;
  // バッチ60（UC-R17-01 個別裁定）：実 R 4.3.3 の scale は長さ1の
  // NA の center／scale を "missing value where TRUE/FALSE needed"
  // で停止する（scale.default の is.logical 分岐の if 評価。実測。
  // 従来は NA 列を捏造していた）。
  for (const arg of [center, scaleArg]) {
    if (arg === true || arg === false || arg === undefined) continue;
    const av = H.vec(arg);
    if (av.length === 1 && H.isNA(av[0]))
      fail(ctx, "missing value where TRUE/FALSE needed");
  }
  const centerNorm =
    center === null
      ? true
      : Array.isArray(center) || typeof center !== "boolean"
        ? center
        : center;
  const centerBool =
    typeof centerNorm === "boolean"
      ? centerNorm
      : centerNorm;
  if (H.isMat(x) && x.dim.length === 2) {
    // EXP2-X5：行列の scale は列ごとの中心化／尺度化（実 R の
    // scale.default）。scaled:center／scaled:scale 属性は値モデルに
    // 載らないため付けない（項目の caution で開示済み）。
    // CONV-R5-RJS：1次元配列はベクトル経路へ落とす（caution 開示済みの
    // 「ベクトルで返す」モデルに揃える）。
    const [nr, nc] = x.dim;
    const pickCol = (arg, j) => {
      if (Array.isArray(arg)) {
        const els = numEls(ctx, arg, "'x' must be numeric");
        return [els[j % els.length]];
      }
      return arg;
    };
    const out = new Array(nr * nc);
    for (let j = 0; j < nc; j++) {
      const col = Array.from({ length: nr }, (_, i) => x[j * nr + i]);
      const scaled = scaleOne(
        ctx,
        col,
        pickCol(centerNorm, j),
        pickCol(scaleArg, j),
      );
      scaled.forEach((v, i) => {
        out[j * nr + i] = v;
      });
    }
    const [rn, cn] = H.matDimnames(x);
    return H.matOf(out, [nr, nc], rn || cn ? [rn, cn] : null);
  }
  if (isDf(x)) {
    checkNumericDf(ctx, x);
    const columns = {};
    for (const [k, col] of Object.entries(x.columns))
      columns[k] = scaleOne(ctx, col, centerBool, scaleArg);
    const out = { kind: "data.frame", columns };
    if (Array.isArray(x.rowNames)) out.rowNames = [...x.rowNames];
    return out;
  }
  if (x === null) return [];
  const out = scaleOne(ctx, H.vec(x), centerBool, scaleArg);
  const nm = H.namesOf(x);
  return nm ? H.withNames(out, [...nm]) : out;
}
// ---- rowsum／tabulate／proportions ----
function rowsumFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "group", "reorder", "na.rm"], { dots: true });
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "rowsum: データフレーム入力は未対応です");
  // EXP2-X5：行列入力の分岐（ベクトル経路は従来どおり名前付きベクトル）
  // CONV-R5-RJS：1次元配列はベクトル経路へ落とす。
  if (H.isMat(x) && x.dim.length === 2) {
    const g = b.req("group");
    if (isDf(g)) fail(ctx, "rowsum: group にデータフレームは使えません");
    const gEls = g === null ? [] : H.vec(g);
    const [nr, nc] = x.dim;
    if (gEls.length !== nr) fail(ctx, "arguments must have same length");
    const reorderM = b.has("reorder")
      ? asLogicalScalar(ctx, b.val("reorder"))
      : true;
    const naRmM = b.has("na.rm") ? asLogicalScalar(ctx, b.val("na.rm")) : false;
    if (gEls.some((gv) => H.isMissing(gv)))
      warn(ctx, "missing values for 'group'");
    const orderM = [];
    const bucketsM = new Map();
    gEls.forEach((gv, i) => {
      const key = H.isMissing(gv) ? "\u0000MISSING" : matchKey(ctx, gv, false);
      if (!bucketsM.has(key)) {
        bucketsM.set(key, { label: gv, rows: [] });
        orderM.push(key);
      }
      bucketsM.get(key).rows.push(i);
    });
    let keysM = orderM;
    if (reorderM) {
      keysM = [...orderM].sort((a, c) => {
        if (a === "\u0000MISSING") return 1;
        if (c === "\u0000MISSING") return -1;
        const la = bucketsM.get(a).label,
          lc = bucketsM.get(c).label;
        if (typeof la === "string" || typeof lc === "string")
          return String(la) < String(lc) ? -1 : String(la) > String(lc) ? 1 : 0;
        return Number(la) - Number(lc);
      });
    }
    const outM = new Array(keysM.length * nc);
    keysM.forEach((k, gi) => {
      const rowsIdx = bucketsM.get(k).rows;
      for (let j = 0; j < nc; j++) {
        const els = rowsIdx.map((i) => x[j * nr + i]);
        if (els.some((e) => typeof e === "string"))
          fail(ctx, "'x' must be numeric");
        outM[j * keysM.length + gi] = sumEls(ctx, els, naRmM);
      }
    });
    const rnM = keysM.map((k) =>
      k === "\u0000MISSING" ? H.NA : elemKey(ctx, bucketsM.get(k).label),
    );
    return H.matOf(outM, [keysM.length, nc], [rnM, H.matDimnames(x)[1]]);
  }
  const nums = numEls(ctx, x, "'x' must be numeric");
  const g = b.req("group");
  if (isDf(g)) fail(ctx, "rowsum: group にデータフレームは使えません");
  const gEls = g === null ? [] : H.vec(g);
  if (gEls.length !== nums.length) fail(ctx, "arguments must have same length");
  const reorder = b.has("reorder")
    ? asLogicalScalar(ctx, b.val("reorder"))
    : true;
  const naRm = b.has("na.rm") ? asLogicalScalar(ctx, b.val("na.rm")) : false;
  const order = [];
  const buckets = new Map();
  gEls.forEach((gv, i) => {
    const key = H.isMissing(gv) ? "\u0000MISSING" : matchKey(ctx, gv, false);
    if (!buckets.has(key)) {
      buckets.set(key, { label: gv, vals: [] });
      order.push(key);
    }
    buckets.get(key).vals.push(nums[i]);
  });
  let keys = order;
  if (buckets.has("\u0000MISSING"))
    warn(ctx, "missing values for 'group'");
  if (reorder) {
    keys = [...order].sort((a, c) => {
      if (a === "\u0000MISSING") return 1;
      if (c === "\u0000MISSING") return -1;
      const la = buckets.get(a).label,
        lc = buckets.get(c).label;
      if (typeof la === "string" || typeof lc === "string")
        return String(la) < String(lc) ? -1 : String(la) > String(lc) ? 1 : 0;
      return Number(la) - Number(lc);
    });
  }
  const out = keys.map((k) => sumEls(ctx, buckets.get(k).vals, naRm));
  const names = keys.map((k) =>
    k === "\u0000MISSING" ? null : elemKey(ctx, buckets.get(k).label),
  );
  return H.withNames(out, names);
}
function tabulateFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["bin", "nbins"]);
  const bin = b.req("bin");
  // FIX53-R（D-R10-7c）：tabulate(NULL) も実 R 4.3.3 どおり型エラー
  // （2026-11-23 実 R 再実測で確認）。
  if (bin === null) fail(ctx, "'bin' must be numeric or a factor");
  if (isDf(bin)) fail(ctx, "'bin' must be numeric or a factor");
  const els = bin === null ? [] : H.vec(bin);
  if (els.some((e) => typeof e === "string"))
    fail(ctx, "'bin' must be numeric or a factor");
  // FIX53-R（D-R10-7c）：論理ベクトルと裸の NA（論理 NA）は実 R
  // 4.3.3 どおり型エラー。数値ベクトル中の NA は従来どおり読み
  // 飛ばす（実測ピン tabulate(c(0, 1, NA, 7), 3) が正本）。
  if (els.some((e) => typeof e === "boolean"))
    fail(ctx, "'bin' must be numeric or a factor");
  if (!Array.isArray(bin) && H.isNA(bin))
    fail(ctx, "'bin' must be numeric or a factor");
  let nbins;
  if (b.has("nbins")) nbins = asCount(ctx, b.val("nbins"), "nbins");
  else {
    const nums = els.filter((e) => typeof e === "number" && !H.isMissing(e));
    // FIX53-R（D-R10-6）：既定 nbins は max(1L, bin, na.rm=TRUE) の
    // ため、空入力でも 1（tabulate(numeric(0)) は 0L）。
    nbins = nums.length ? Math.max(1, Math.trunc(Math.max(...nums))) : 1;
  }
  const out = Array.from({ length: nbins }, () => 0);
  for (const e of els) {
    if (typeof e !== "number" || H.isMissing(e)) continue;
    const t = Math.trunc(e);
    if (t >= 1 && t <= nbins) out[t - 1]++;
  }
  return out;
}
function proportionsFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "margin"]);
  const x = b.req("x");
  const marginGiven = b.has("margin") && b.val("margin") !== null;
  if (isDf(x)) {
    // CONV-R5-RJS：実 R 4.3.3 では proportions(データフレーム) は
    // margin 省略時に全体合計で割ったデータフレームを返し、margin
    // 指定時は marginSums が "'x' is not an array" で停止する（実測）。
    // 従来は理由文（「行列を返すため」）自体が実 R と異なる名指し
    // 停止だったため、省略形を実装し、指定形は実 R の文言で停止する。
    if (marginGiven) fail(ctx, "'x' is not an array");
    checkNumericDf(ctx, x);
    const cols = Object.entries(x.columns).map(([k, c]) => [
      k,
      numEls(ctx, c, "'x' must be numeric"),
    ]);
    const all = cols.flatMap(([, c]) => c);
    const total = all.some((e) => H.isMissing(e))
      ? H.NA
      : all.reduce((acc, e) => acc + e, 0);
    const columns = {};
    for (const [k, c] of cols)
      columns[k] = c.map((e) =>
        H.isMissing(e) || H.isNA(total) ? H.NA : e / total,
      );
    const out = { kind: "data.frame", columns };
    if (Array.isArray(x.rowNames)) out.rowNames = [...x.rowNames];
    return out;
  }
  // EXP2-X5：行列入力の分岐（margin 1＝行合計／2＝列合計／省略＝全体）
  // CONV-R5-RJS：1次元配列はベクトル経路へ落とす（margin 省略時は
  // 全体比で実 R と一致。margin 指定時はベクトル経路の停止になる
  // ため、1次元配列への margin 指定だけは実 R とずれる割り切り）。
  if (H.isMat(x) && x.dim.length === 2) {
    const margin = b.has("margin") && b.val("margin") !== null
      ? H.vec(b.val("margin"))[0]
      : null;
    if (margin !== null && margin !== 1 && margin !== 2)
      fail(ctx, "proportions: margin は 1／2 のみ対応しています");
    const [nr, nc] = x.dim;
    const flat = numEls(ctx, x, "'x' must be numeric");
    const sumOr = (els) =>
      els.some((e) => H.isMissing(e)) ? H.NA : els.reduce((a, c) => a + c, 0);
    const out = flat.map((v, idx) => {
      if (H.isMissing(v)) return H.NA;
      let s;
      if (margin === null) s = sumOr(flat);
      else if (margin === 1) {
        const i = idx % nr;
        s = sumOr(Array.from({ length: nc }, (_, j) => flat[j * nr + i]));
      } else {
        const j = Math.floor(idx / nr);
        s = sumOr(Array.from({ length: nr }, (_, i) => flat[j * nr + i]));
      }
      return H.isNA(s) ? H.NA : v / s;
    });
    const [rn, cn] = H.matDimnames(x);
    return H.matOf(out, [nr, nc], [rn, cn]);
  }
  if (marginGiven) {
    // CONV-R5-RJS：次元を持たないベクトルへの margin 指定は、実 R
    // 4.3.3 では marginSums が停止する（margin=1 で "'dims' cannot
    // be of length 0"、それ以外は "'MARGIN' does not match dim(X)"。
    // 実測）。従来は margin=1 を黙って全体比に読み替えて誤った値を
    // 返していた（無言の乖離）。
    const m = H.vec(b.val("margin"))[0];
    if (m === 1) fail(ctx, "'dims' cannot be of length 0");
    fail(ctx, "'MARGIN' does not match dim(X)");
  }
  const nums = numEls(ctx, x, "'x' must be numeric");
  const total = nums.some((e) => H.isMissing(e))
    ? H.NA
    : nums.reduce((a, c) => a + c, 0);
  const out = nums.map((e) => (H.isMissing(e) || H.isNA(total) ? H.NA : e / total));
  const nm = H.namesOf(x);
  return nm ? H.withNames(out, [...nm]) : out;
}
function unlistFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "recursive", "use.names"]);
  const x = b.req("x");
  // バッチ60（UC-R17-02 個別裁定）：実 R 4.3.3 の unlist は
  // recursive = NA／use.names = NA を受理して値を返す（実測）。
  // NA の論理引数は既定（TRUE）として扱う。
  const naOkLogical = (name, dflt) => {
    if (!b.has(name)) return dflt;
    const nv = H.vec(b.val(name));
    if (nv.length && H.isNA(nv[0])) return dflt;
    return asLogicalScalar(ctx, b.val(name));
  };
  const useNames = naOkLogical("use.names", true);
  const recursive = naOkLogical("recursive", true);
  if (isDf(x)) {
    // EXP3-Y1：recursive=FALSE のデータフレームは列のリストそのもの。
    if (!recursive)
      return H.listOf(
        Object.values(x.columns).map((c) => [...c]),
        Object.keys(x.columns),
      );
    const vals = [],
      names = [];
    for (const [k, col] of Object.entries(x.columns))
      col.forEach((el, i) => {
        vals.push(el);
        // CONV-R8-R：列の長さが1なら名前は列名そのもの（実 R
        // 4.3.3 実測：unlist(data.frame(x = 1)) の名前は "x"、
        // 2行なら "x1","x2"）。リスト側 flat() の長さ1規則と同じ。
        names.push(col.length === 1 ? k : k + (i + 1));
      });
    const coerced = H.coerce(vals);
    return useNames ? H.withNames(coerced, names) : coerced;
  }
  // EXP3-Y1：リストの再帰平坦化（実 R の ?unlist の名前規則：要素名と
  // 要素内名は "." で結び、名前のない複数要素には要素名＋連番を付ける。
  // NULL 要素は脱落する）。
  if (H.isList(x)) {
    if (
      !recursive &&
      x.items.some((el) => el !== null && (H.isList(el) || isDf(el)))
    ) {
      // EXP3-Y1 是正：recursive=FALSE は「1段だけほぐす」が実 R の意味論
      // （リスト要素はその要素列に置き換わり、原子ベクトルは丸ごと残る。
      // リスト要素が無ければ原子ベクトル化するので下の再帰形へ落とす）。
      // 実 R 4.3.3 実測で確定。
      const items = [],
        names = [];
      const srcNames = H.listNames(x);
      x.items.forEach((el, i) => {
        if (el === null) return;
        const nm = srcNames?.[i] ?? null;
        const prefix = typeof nm === "string" && nm !== "" ? nm : null;
        if (H.isList(el) || isDf(el)) {
          const subItemsAll = isDf(el)
            ? Object.values(el.columns)
            : el.items;
          const subNamesAll = isDf(el)
            ? Object.keys(el.columns)
            : H.listNames(el);
          const pairs = subItemsAll
            .map((se, j) => [se, subNamesAll?.[j] ?? null])
            .filter(([se]) => se !== null);
          pairs.forEach(([se, cn], j) => {
            items.push(se);
            names.push(
              prefix
                ? cn
                  ? prefix + "." + cn
                  : pairs.length === 1
                    ? prefix
                    : prefix + (j + 1)
                : cn,
            );
          });
          return;
        }
        items.push(el);
        names.push(prefix);
      });
      if (!items.length) return null;
      return H.listOf(items, useNames ? names : null);
    }
    const flat = (lst) => {
      // {els, names, sawEmpty}：names は els と同長（名前なしは null）。
      // sawEmpty は「長さ0の原子ベクトル要素（または列のある
      // データフレーム要素）があった」印。CONV-R8-R：実 R では
      // unlist(list(numeric(0))) は NULL ではなく numeric(0) を
      // 返すため、要素が全て空でも NULL と区別する（型そのものは
      // 型なし空ベクトルのモデル上区別できない）。
      // バッチ75（R-MATCHARG-R32-01）：空要素の型ランクも伝播させる
      // （実 R 4.3.3：unlist(list(character(0))) は character(0)、
      // unlist(list(logical(0))) は logical(0)。型階層の昇格先が
      // 結果型になる）。
      const els = [],
        names = [];
      let sawEmpty = false;
      let emptyRank = 0;
      const rankOfEmpty = (arr) => {
        if (!Array.isArray(arr)) return 2;
        if (arr.ctype === "character") return 4;
        if (arr.ctype === "complex") return 3;
        if (arr.ctype === "logical") return 1;
        return 2;
      };
      const srcNames = H.listNames(lst);
      lst.items.forEach((el, i) => {
        if (el === null) return;
        const nm = srcNames?.[i] ?? null;
        const prefix = typeof nm === "string" && nm !== "" ? nm : null;
        if (H.isList(el) || isDf(el)) {
          const sub = isDf(el)
            ? flat(
                H.listOf(
                  Object.values(el.columns),
                  Object.keys(el.columns),
                ),
              )
            : flat(el);
          if (sub.sawEmpty) {
            sawEmpty = true;
            emptyRank = Math.max(emptyRank, sub.emptyRank || 2);
          }
          if (
            !sub.els.length &&
            isDf(el) &&
            Object.keys(el.columns).length > 0
          )
            sawEmpty = true;
          sub.els.forEach((se, j) => {
            els.push(se);
            const cn = sub.names[j];
            names.push(
              prefix
                ? cn
                  ? prefix + "." + cn
                  : sub.els.length === 1
                    ? prefix
                    : prefix + (j + 1)
                : cn,
            );
          });
          return;
        }
        if (Array.isArray(el) && el.length === 0) {
          sawEmpty = true;
          emptyRank = Math.max(emptyRank, rankOfEmpty(el));
        }
        const vecEls = Array.isArray(el) ? el : [el];
        const ownNames = Array.isArray(el) ? H.namesOf(el) : null;
        vecEls.forEach((ve, j) => {
          els.push(ve);
          const cn = ownNames?.[j] ?? null;
          names.push(
            prefix
              ? cn
                ? prefix + "." + cn
                : vecEls.length === 1
                  ? prefix
                  : prefix + (j + 1)
              : cn,
          );
        });
      });
      return { els, names, sawEmpty, emptyRank };
    };
    const { els, names, sawEmpty, emptyRank } = flat(x);
    // CONV-R8-R：要素が長さ0ベクトルだけなら NULL ではなく空
    // ベクトルを返す（実 R 4.3.3 実測：unlist(list(numeric(0)))
    // は numeric(0)、unlist(list(NULL, numeric(0))) も numeric(0)。
    // 名前は付かない）。
    // バッチ75（R-MATCHARG-R32-01）：空要素の型も保持する。
    if (!els.length) {
      if (!sawEmpty) return null;
      const emptyOut = [];
      if (emptyRank === 4) emptyOut.ctype = "character";
      else if (emptyRank === 3) emptyOut.ctype = "complex";
      else if (emptyRank === 1) emptyOut.ctype = "logical";
      return emptyOut;
    }
    const coerced = H.coerce(els);
    // 名前が1つでもあれば、名前なし要素は "" で埋める（実 R の規則）。
    return useNames && names.some((n) => n !== null)
      ? H.withNames(
          coerced,
          names.map((n) => n ?? ""),
        )
      : coerced;
  }
  if (x === null) return null;
  const els = H.vec(x);
  const nm = H.namesOf(x);
  const outVec = [...els];
  // バッチ75（R-MATCHARG-R32-01）：原子ベクトル経路でも空結果の
  // 型を保持する（実 R 4.3.3：unlist(character(0)) は character(0)）。
  if (!outVec.length && Array.isArray(x) && x.ctype) outVec.ctype = x.ctype;
  return useNames && nm ? H.withNames(outVec, [...nm]) : outVec;
}

// ================= 適用・グループ化 =================
// 文字列 FUN（match.fun の文字指定）で使える集計の内部実装。
// bare な関数名は基礎層の read フックが「関数名を値として使う形」で
// 名指し停止するため、ここへ届くのは文字列指定のみ。
function aggNums(ctx, els) {
  const H = ctx.H;
  return els.map((el) => {
    if (H.isNA(el)) return H.NA;
    if (typeof el === "number") return el;
    if (typeof el === "boolean") return el ? 1 : 0;
    fail(ctx, "invalid 'type' (character) of argument");
  });
}
function aggApply(ctx, fun, elsRaw, naRm) {
  const H = ctx.H;
  const els = Array.isArray(elsRaw) ? elsRaw : [elsRaw];
  if (fun === "length") return els.length;
  if (fun === "is.na") {
    if (els.length !== 1) fail(ctx, "sapply系: is.na の結果がスカラーになりません");
    return H.isNA(els[0]) || H.isNaNVal(els[0]);
  }
  if (fun === "typeof") return tagOf(ctx, elsRaw);
  if (fun === "mode") {
    const t = tagOf(ctx, elsRaw);
    return t === "double" ? "numeric" : t;
  }
  if (fun === "class") {
    if (isDf(elsRaw)) return "data.frame";
    const t = tagOf(ctx, elsRaw);
    return t === "double" ? "numeric" : t;
  }
  if (fun === "is.numeric") return tagOf(ctx, elsRaw) === "double"; // 実 R では複素数は FALSE
  if (fun === "is.character") return tagOf(ctx, elsRaw) === "character";
  if (fun === "is.logical") return tagOf(ctx, elsRaw) === "logical";
  if (fun === "abs" || fun === "sqrt") {
    if (els.length !== 1) fail(ctx, "sapply系: 結果がスカラーになりません");
    const nums = aggNums(ctx, els);
    if (H.isNA(nums[0])) return H.NA;
    if (fun === "abs") return Math.abs(nums[0]);
    if (nums[0] < 0) {
      warn(ctx, "NaNs produced");
      return NaN;
    }
    return Math.sqrt(nums[0]);
  }
  const nums = aggNums(ctx, els);
  const kept = naRm ? nums.filter((e) => !H.isMissing(e)) : nums;
  const hasMiss = nums.some((e) => H.isMissing(e));
  switch (fun) {
    case "sum":
      return hasMiss && !naRm ? H.NA : kept.reduce((a, c) => a + c, 0);
    case "mean":
      if (hasMiss && !naRm) return H.NA;
      return kept.length ? kept.reduce((a, c) => a + c, 0) / kept.length : NaN;
    case "median": {
      if (hasMiss && !naRm) return H.NA;
      if (!kept.length) return H.NA;
      const s = [...kept].sort((a, c) => a - c);
      const mid = Math.floor(s.length / 2);
      return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
    }
    case "min":
      if (hasMiss && !naRm) return H.NA;
      return kept.length ? Math.min(...kept) : Infinity;
    case "max":
      if (hasMiss && !naRm) return H.NA;
      return kept.length ? Math.max(...kept) : -Infinity;
    case "sd": {
      if (hasMiss && !naRm) return H.NA;
      if (kept.length < 2) return H.NA;
      const m = kept.reduce((a, c) => a + c, 0) / kept.length;
      return Math.sqrt(
        kept.reduce((a, c) => a + (c - m) ** 2, 0) / (kept.length - 1),
      );
    }
    default:
      fail(ctx, `FUN として使えるのは文字列で指定した単純な集計のみです："${fun}"`);
  }
}
const AGGREGATORS = new Set([
  "sum", "mean", "median", "min", "max", "length", "sd",
  "is.na", "typeof", "mode", "class", "is.numeric", "is.character",
  "is.logical", "abs", "sqrt",
]);
function funString(ctx, b, dotsNaRm) {
  if (!b.has("FUN"))
    fail(
      ctx,
      "FUN が指定されていません（FUN = NULL の形はリストを返すため未対応です）",
    );
  const fv = ctx.H.vec(b.val("FUN"))[0];
  if (typeof fv !== "string")
    fail(
      ctx,
      "FUN は関数値では渡せません。文字列で集計名を指定してください（例: \"sum\"）",
    );
  if (!AGGREGATORS.has(fv))
    fail(
      ctx,
      `FUN として使えるのは文字列で指定した単純な集計のみです："${fv}"`,
    );
  return fv;
}
function dotsNaRm(ctx, dotList, fun) {
  let naRm = false;
  for (const d of dotList) {
    if (d.name === "na.rm") {
      if (fun === "length")
        fail(ctx, `unused argument (na.rm = ${ctx.H.show(d.value)})`);
      naRm = asLogicalScalar(ctx, d.value);
    } else
      fail(
        ctx,
        `unused argument (${d.name ? d.name + " = " : ""}${ctx.H.show(d.value)})`,
      );
  }
  return naRm;
}
function tapplyFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["X", "INDEX", "FUN", "default", "simplify"], {
    dots: true,
    nameOnly: ["default", "simplify"],
  });
  // FIX55-R（R-R12-01(c)）：実 R 4.3.3 の tapply は INDEX を X より
  // 先に強制するため、INDEX 欠落が先に報告される（実測で順序を確認）。
  if (!b.has("INDEX")) fail(ctx, 'argument "INDEX" is missing, with no default');
  const X = b.req("X");
  if (isDf(X)) fail(ctx, "tapply: X にデータフレームは使えません");
  const xEls = X === null ? [] : H.vec(X);
  const INDEX = b.req("INDEX");
  let idxEls;
  if (isDf(INDEX)) {
    const keys = Object.keys(INDEX.columns);
    if (keys.length !== 1)
      fail(
        ctx,
        "tapply: 複数のグループ化列は配列（array）を返すため未対応です",
      );
    idxEls = INDEX.columns[keys[0]];
  } else idxEls = INDEX === null ? [] : H.vec(INDEX);
  if (idxEls.length !== xEls.length)
    fail(ctx, "arguments must have same length");
  if (b.has("simplify") && !asLogicalScalar(ctx, b.val("simplify")))
    fail(ctx, "tapply: simplify = FALSE はリストを返すため未対応です");
  const fun = funString(ctx, b, null);
  const naRm = dotsNaRm(ctx, b.dots, fun);
  const buckets = new Map();
  idxEls.forEach((gv, i) => {
    if (H.isMissing(gv)) return; // NA の添字の要素は実 R でも落ちる
    const key = matchKey(ctx, gv, false);
    if (!buckets.has(key)) buckets.set(key, { label: gv, vals: [] });
    buckets.get(key).vals.push(xEls[i]);
  });
  const keys = [...buckets.keys()].sort((a, c) => {
    const la = buckets.get(a).label,
      lc = buckets.get(c).label;
    if (typeof la === "string" || typeof lc === "string")
      return String(la) < String(lc) ? -1 : String(la) > String(lc) ? 1 : 0;
    return Number(la) - Number(lc);
  });
  const out = keys.map((k) => aggApply(ctx, fun, buckets.get(k).vals, naRm));
  const names = keys.map((k) => elemKey(ctx, buckets.get(k).label));
  return H.withNames(out, names);
}
function sapplyLike(ctx, isVapply) {
  const H = ctx.H;
  const formals = isVapply
    ? ["X", "FUN", "FUN.VALUE", "USE.NAMES"]
    : ["X", "FUN", "simplify", "USE.NAMES"];
  const b = bindArgs(ctx, formals, {
    dots: true,
    nameOnly: isVapply ? ["USE.NAMES"] : ["simplify", "USE.NAMES"],
  });
  // FIX55-R（R-R12-01(c)）：実 R 4.3.3 の sapply／vapply は FUN 欠落が
  // X 欠落より先に報告される（match.fun の強制順序。実測で確認）。
  if (!b.has("FUN")) fail(ctx, 'argument "FUN" is missing, with no default');
  const X = b.req("X");
  if (!isVapply && b.has("simplify")) {
    const sv = b.val("simplify");
    const sEls = H.vec(sv);
    const ok =
      sv === null
        ? false
        : sEls.length === 1 &&
          (sEls[0] === true || sEls[0] === "array");
    if (!ok)
      fail(ctx, "sapply: simplify = FALSE はリストを返すため未対応です");
  }
  const fun = funString(ctx, b, null);
  const naRm = dotsNaRm(ctx, b.dots, fun);
  const useNames = b.has("USE.NAMES")
    ? asLogicalScalar(ctx, b.val("USE.NAMES"))
    : true;
  let template = null;
  if (isVapply) {
    template = b.req("FUN.VALUE");
    if (
      template === null ||
      isDf(template) ||
      H.vec(template).length !== 1
    )
      fail(
        ctx,
        "vapply: FUN.VALUE の長さが1でない形は配列を返すため未対応です",
      );
  }
  const items = []; // {target, name}
  if (isDf(X)) {
    for (const [k, col] of Object.entries(X.columns))
      items.push({ target: col, name: k });
  } else if (X === null) {
    // 長さ0の結果
  } else {
    const els = H.vec(X);
    const nm = H.namesOf(X);
    els.forEach((el, i) => {
      let name = null;
      if (useNames) {
        if (nm && nm[i] != null && nm[i] !== "") name = nm[i];
        else if (typeof el === "string") name = el;
      }
      items.push({ target: el, name });
    });
  }
  if (isDf(X) && !useNames) items.forEach((it) => (it.name = null));
  const results = items.map((it) => aggApply(ctx, fun, it.target, naRm));
  if (isVapply && template !== null) {
    const tTag = tagOf(ctx, template);
    results.forEach((r, i) => {
      const rTag = tagOf(ctx, r);
      const typeOk =
        tTag === rTag || (tTag === "logical" && rTag === "logical");
      if (!typeOk)
        fail(
          ctx,
          `values must be type '${tTag === "double" ? "double" : tTag}', but FUN(X[[${i + 1}]]) result is type '${rTag === "double" ? "double" : rTag}'`,
        );
    });
  }
  if (!results.length) return [];
  const coerced = H.coerce(results);
  const names = items.map((it) => it.name);
  return names.some((n) => n !== null)
    ? H.withNames(coerced, names)
    : coerced;
}
function mapplyFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["FUN", "MoreArgs", "SIMPLIFY", "USE.NAMES"], {
    dots: true,
    nameOnly: ["MoreArgs", "SIMPLIFY", "USE.NAMES"],
  });
  const funV = H.vec(b.req("FUN"))[0];
  if (typeof funV !== "string")
    fail(ctx, "mapply: FUN は文字列で指定してください");
  if (b.has("MoreArgs") && b.val("MoreArgs") !== null)
    fail(ctx, "mapply: MoreArgs はリストを渡すため未対応です（NULL のみ対応）");
  if (b.has("SIMPLIFY") && !asLogicalScalar(ctx, b.val("SIMPLIFY")))
    fail(ctx, "mapply: SIMPLIFY = FALSE はリストを返すため未対応です");
  const useNames = b.has("USE.NAMES")
    ? asLogicalScalar(ctx, b.val("USE.NAMES"))
    : true;
  const dataArgs = b.dots;
  if (!dataArgs.length) return [];
  const argVecs = dataArgs.map((d) => {
    if (isDf(d.value))
      fail(ctx, "mapply: データフレーム引数は未対応です");
    return d.value === null ? [] : H.vec(d.value);
  });
  const n = Math.max(...argVecs.map((v) => v.length));
  if (!n) return [];
  const recycled = argVecs.map((v) => recycleTo(ctx, v, n));
  const BINOPS = {
    "+": (a, c) => a + c,
    "-": (a, c) => a - c,
    "*": (a, c) => a * c,
    "/": (a, c) => a / c,
    "^": (a, c) => a ** c,
    "%%": (a, c) => a - Math.floor(a / c) * c,
    "%/%": (a, c) => Math.floor(a / c),
  };
  const out = [];
  for (let i = 0; i < n; i++) {
    const els = recycled.map((v) => v[i]);
    if (Object.hasOwn(BINOPS, funV)) {
      if (els.length !== 2)
        fail(ctx, `mapply: 演算子 "${funV}" には引数が2つ必要です`);
      const nums = aggNums(ctx, els);
      out.push(
        H.isMissing(nums[0]) || H.isMissing(nums[1])
          ? H.NA
          : BINOPS[funV](nums[0], nums[1]),
      );
    } else if (["sum", "min", "max", "length", "mean"].includes(funV)) {
      out.push(aggApply(ctx, funV, els, false));
    } else
      fail(
        ctx,
        `mapply: FUN として使えるのは二項演算子と比較的単純な集計のみです："${funV}"`,
      );
  }
  const coerced = H.coerce(out);
  if (useNames && dataArgs.length) {
    const first = dataArgs[0];
    const nm = H.namesOf(first.value);
    const firstEls = argVecs[0];
    const names = Array.from({ length: n }, (_, i) => {
      const el = firstEls[i % Math.max(firstEls.length, 1)];
      if (nm && nm[i % nm.length] != null && nm[i % nm.length] !== "")
        return nm[i % nm.length];
      if (typeof el === "string") return el;
      return null;
    });
    if (names.some((x) => x !== null)) return H.withNames(coerced, names);
  }
  return coerced;
}
function applyFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["X", "MARGIN", "FUN", "simplify"], {
    dots: true,
    nameOnly: ["simplify"],
  });
  // FIX55-R（R-R12-01(c)）：実 R 4.3.3 の apply は FUN 欠落が X 欠落
  // より先に報告される場合がある（未知引数のみの呼び出し。実測）。
  if (!b.has("FUN")) fail(ctx, 'argument "FUN" is missing, with no default');
  const X = b.req("X");
  if (!isDf(X) && !H.isMat(X)) fail(ctx, "dim(X) must have a positive length");
  const mEls = H.vec(b.req("MARGIN"));
  const margin = mEls[0];
  if (mEls.length !== 1 || (margin !== 1 && margin !== 2))
    fail(ctx, "apply: MARGIN は長さ1の 1 または 2 で指定してください");
  if (b.has("simplify") && !asLogicalScalar(ctx, b.val("simplify")))
    fail(ctx, "apply: simplify = FALSE はリストを返すため未対応です");
  const fun = funString(ctx, b, null);
  const naRm = dotsNaRm(ctx, b.dots, fun);
  // EXP2-X5：行列への apply（MARGIN=2 は列ごと、=1 は行ごと。結果の
  // 名前は dimnames 由来。FUN が長さ1でない値を返す形は従来どおり
  // aggApply 側の前提に委ねる）。
  if (H.isMat(X)) {
    const [nr, nc] = X.dim;
    const [rn, cn] = H.matDimnames(X);
    if (margin === 2) {
      const out = Array.from({ length: nc }, (_, j) =>
        aggApply(
          ctx,
          fun,
          Array.from({ length: nr }, (_, i) => X[j * nr + i]),
          naRm,
        ),
      );
      return cn ? H.withNames(out, [...cn]) : out;
    }
    const out = Array.from({ length: nr }, (_, i) =>
      aggApply(
        ctx,
        fun,
        Array.from({ length: nc }, (_, j) => X[j * nr + i]),
        naRm,
      ),
    );
    return rn ? H.withNames(out, [...rn]) : out;
  }
  const keys = Object.keys(X.columns);
  if (margin === 2) {
    const out = keys.map((k) => aggApply(ctx, fun, X.columns[k], naRm));
    return H.withNames(out, keys);
  }
  const n = H.dfNrow(X);
  const out = Array.from({ length: n }, (_, i) =>
    aggApply(ctx, fun, keys.map((k) => X.columns[k][i]), naRm),
  );
  if (Array.isArray(X.rowNames)) return H.withNames(out, [...X.rowNames]);
  return out;
}
// バッチ69（R-R26-06）：match.arg の canonical 規律（バッチ65〜68で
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
function tableFn(ctx) {
  const H = ctx.H;
  let useNA = null,
    useNAGiven = false,
    excludeGiven = false,
    excludeVal = undefined;
  const dataArgs = [];
  ctx.args.forEach((a, i) => {
    const v = ctx.vals[i];
    if (a.argName === "useNA") {
      // バッチ69（R-R26-06）：実 R の table 本体は useNA を match.arg で
      // 照合する。従来は先頭要素の完全一致のみで、日本語文言で停止し、
      // 長さ>1 を黙認していた。canonical 化する（未指定と NULL 指定は
      // 実 R でも扱いが異なるため、指定有無を別に保持する）。
      useNA = matchArgCanonical(ctx, v, ["no", "ifany", "always"]);
      useNAGiven = true;
      return;
    }
    if (a.argName === "exclude") {
      excludeGiven = true;
      excludeVal = v;
      return;
    }
    if (a.argName === "dnn" || a.argName === "deparse.level") return;
    dataArgs.push(v);
  });
  if (!dataArgs.length)
    fail(ctx, "table: 数える対象がありません（nothing to tabulate）");
  if (dataArgs.length > 1)
    fail(
      ctx,
      "table: 複数ベクトルの分割表は表（行列）を返すため未対応です（1ベクトルのみ対応）",
    );
  let x = dataArgs[0];
  if (isDf(x)) {
    const keys = Object.keys(x.columns);
    if (keys.length !== 1)
      fail(ctx, "table: 複数列のデータフレームは未対応です");
    x = x.columns[keys[0]];
  }
  const els = x === null ? [] : H.vec(x);
  // NA と NaN は別水準（実 R 4.3.3 実測：水準の並びは通常水準→NaN→NA）。
  // "always" は NA 水準を常に（0件でも）出すが NaN 水準は実在時のみ。
  const hasNA = els.some((e) => H.isNA(e));
  const hasNaN = els.some((e) => H.isNaNVal(e));
  let showNA = false,
    showNaN = false;
  if (useNA === "always") {
    showNA = true;
    showNaN = hasNaN;
  } else if (useNA === "ifany") {
    showNA = hasNA;
    showNaN = hasNaN;
  }
  // useNA は指定時点で canonical 化済み（不正な形はそこで停止する）。
  // exclude の既定連動は useNA 未指定のときにだけ働く。
  if (!useNAGiven && excludeGiven) {
    if (excludeVal === null) {
      showNA = hasNA;
      showNaN = hasNaN;
    } else {
      const exEls = H.vec(excludeVal);
      const asText = [...els, ...exEls].some((e) => typeof e === "string");
      const exKeys = new Set(exEls.map((e) => matchKey(ctx, e, asText)));
      const kept = els.filter((e) => !exKeys.has(matchKey(ctx, e, asText)));
      return countTable(ctx, kept, {
        showNA: kept.some((e) => H.isNA(e)),
        showNaN: kept.some((e) => H.isNaNVal(e)),
      });
    }
  }
  return countTable(ctx, els, { showNA, showNaN });
}
function countTable(ctx, els, { showNA, showNaN }) {
  const H = ctx.H;
  const asText = els.some((e) => typeof e === "string");
  const counts = new Map();
  let naCount = 0,
    nanCount = 0;
  for (const el of els) {
    if (H.isNA(el)) {
      naCount++;
      continue;
    }
    if (H.isNaNVal(el)) {
      nanCount++;
      continue;
    }
    const key = matchKey(ctx, el, asText);
    if (!counts.has(key)) counts.set(key, { label: el, n: 0 });
    counts.get(key).n++;
  }
  const entries = [...counts.values()].sort((a, c) => {
    if (typeof a.label === "string" || typeof c.label === "string")
      return String(a.label) < String(c.label)
        ? -1
        : String(a.label) > String(c.label)
          ? 1
          : 0;
    return Number(a.label) - Number(c.label);
  });
  const out = entries.map((e) => e.n);
  const names = entries.map((e) => elemKey(ctx, e.label));
  if (showNaN) {
    out.push(nanCount);
    names.push("NaN");
  }
  if (showNA) {
    out.push(naCount);
    names.push(null);
  }
  if (!out.length) return [];
  return H.withNames(out, names);
}

// ================= 環境アクセス（シミュレータ状態への写像） =================
// 調査結論（報告書に詳述）：ハンドラの ctx.s がシミュレーション状態で、
// s.vars への読み書きは後続の評価（api.read の変数解決）と最終状態の
// 両方に一貫して反映される。したがって既定引数の範囲では assign／get／
// get0／exists／ls／objects を忠実に写像できる。envir／pos 等の環境
// 引数が指定された形は写像できないため名指し停止する。
const BASIC_FUNCTION_NAMES = new Set(
  "c sum mean median sd length seq seq_len rep data.frame nrow ncol names is.na as.numeric as.character print cat readline read.csv rnorm runif sample sqrt abs log log10 log2 exp sin cos tan asin acos atan atan2 round floor ceiling trunc min max range sort rev order unique paste paste0 sprintf substr nchar toupper tolower sapply lapply apply mapply tapply vapply replicate list factor matrix array dim rownames colnames head tail summary plot".split(
    " ",
  ),
);
const BASE_FUNCTION_NAMES = new Set(BASIC_FUNCTION_NAMES);
for (const n of advancedNames) BASE_FUNCTION_NAMES.add(n);
const RESERVED_NAMES = new Set([
  "TRUE", "FALSE", "NULL", "NA", "NA_integer_", "NA_real_", "NA_complex_",
  "NA_character_", "Inf", "NaN",
]);
function baseObject(ctx, name) {
  const H = ctx.H;
  switch (name) {
    case "TRUE":
    case "T":
      return { found: true, tag: "logical", value: true };
    case "FALSE":
    case "F":
      return { found: true, tag: "logical", value: false };
    case "NA":
    case "NA_integer_":
    case "NA_real_":
    case "NA_character_":
      return { found: true, tag: "logical", value: H.NA };
    case "NULL":
      return { found: true, tag: "NULL", value: null };
    case "Inf":
      return { found: true, tag: "double", value: Infinity };
    case "NaN":
      return { found: true, tag: "double", value: NaN };
    case "pi":
      return { found: true, tag: "double", value: Math.PI };
    case "letters":
      return {
        found: true,
        tag: "character",
        value: Array.from({ length: 26 }, (_, i) =>
          String.fromCharCode(97 + i),
        ),
      };
    case "LETTERS":
      return {
        found: true,
        tag: "character",
        value: Array.from({ length: 26 }, (_, i) =>
          String.fromCharCode(65 + i),
        ),
      };
    case "month.abb":
      return {
        found: true,
        tag: "character",
        value: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      };
    case "month.name":
      return {
        found: true,
        tag: "character",
        value: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      };
    case "p.adjust.methods":
      // E6：裸の名前も定数として解決されるため、get／exists と揃える
      return {
        found: true,
        tag: "character",
        value: ["holm", "hochberg", "hommel", "bonferroni", "BH", "BY", "fdr", "none"],
      };
    default:
      return { found: false };
  }
}
function envNameArg(ctx, b) {
  const H = ctx.H;
  const v = b.req("x");
  const els = v === null ? [] : H.vec(v);
  if (els.length !== 1 || typeof els[0] !== "string")
    fail(ctx, "invalid first argument");
  return els[0];
}
function envGuard(ctx, b) {
  for (const k of ["envir", "pos", "where", "frame", "parent"])
    if (b.has(k))
      fail(ctx, `環境引数 ${k} はシミュレータに写像できないため未対応です`);
}
function lookupName(ctx, name, inherits = true) {
  const vars = ctx.s?.vars ?? {};
  if (Object.hasOwn(vars, name))
    return { found: true, tag: tagOf(ctx, vars[name]), value: vars[name], isVar: true };
  // 監査裁定（ADV-B4-audit-r）：inherits = FALSE のときは現在の環境だけを
  // 探し、組み込み定数・関数名は見つからないものとする（実 R 4.3.3 実測：
  // exists("pi", inherits = FALSE) == FALSE、get は object not found）。
  // 従来は inherits を無視して常に親（base）まで探し、誤った TRUE／値を
  // 返していたため是正した。
  if (!inherits) return { found: false };
  const base = baseObject(ctx, name);
  if (base.found) return base;
  if (BASE_FUNCTION_NAMES.has(name)) {
    // CONV-R5-RJS：カタログに名前だけがあって未実装の関数（lattice の
    // qq、作図系の histogram 等）は「存在する」としない。実 R 4.3.3
    // の既定セッションでは exists("qq") は FALSE で、アプリでも
    // 呼び出しが名指し停止になる名前を exists が TRUE と返すのは
    // 矛盾するため、基礎名＋ハンドラのある高度名だけを関数として
    // 認める（ctx.advancedImplemented は index.js の dispatch が渡す）。
    if (BASIC_FUNCTION_NAMES.has(name) || ctx.advancedImplemented?.has(name))
      return { found: true, tag: "function" };
  }
  return { found: false };
}
function existsFn(ctx) {
  // FIX55-R（R-R12-01(b)）：実仮引数に ... は無い（get／get0／assign も同様）。
  const b = bindArgs(ctx, ["x", "where", "envir", "frame", "mode", "inherits"]);
  envGuard(ctx, b);
  const name = envNameArg(ctx, b);
  const mode = b.has("mode") ? String(ctx.H.vec(b.val("mode"))[0]) : "any";
  const inherits = b.has("inherits")
    ? asLogicalScalar(ctx, b.val("inherits"))
    : true;
  const hit = lookupName(ctx, name, inherits);
  if (!hit.found) return false;
  if (mode === "any") return true;
  if (mode === "function") return hit.tag === "function";
  if (hit.tag === "function") return false;
  const want =
    mode === "numeric" || mode === "integer" || mode === "double"
      ? "double"
      : mode;
  return hit.tag === want;
}
function getLike(ctx, isGet0) {
  const formals = isGet0
    ? ["x", "envir", "mode", "inherits", "ifnotfound", "pos"]
    : ["x", "pos", "envir", "mode", "inherits"];
  const b = bindArgs(ctx, formals);
  envGuard(ctx, b);
  const name = envNameArg(ctx, b);
  const mode = b.has("mode") ? String(ctx.H.vec(b.val("mode"))[0]) : "any";
  const inherits = b.has("inherits")
    ? asLogicalScalar(ctx, b.val("inherits"))
    : true;
  const hit = lookupName(ctx, name, inherits);
  const modeOk =
    hit.found &&
    (mode === "any" ||
      (mode === "function" && hit.tag === "function") ||
      (hit.tag !== "function" &&
        hit.tag ===
          (mode === "numeric" || mode === "integer" || mode === "double"
            ? "double"
            : mode)));
  if (!modeOk) {
    if (isGet0) return b.has("ifnotfound") ? b.val("ifnotfound") : null;
    fail(ctx, `object '${name}' not found`);
  }
  if (hit.tag === "function")
    fail(ctx, `get: 関数 "${name}" は関数オブジェクトとして返せないため未対応です`);
  return structuredClone(hit.value);
}
function assignFn(ctx) {
  const b = bindArgs(
    ctx,
    ["x", "value", "pos", "envir", "inherits", "immediate"],
  );
  envGuard(ctx, b);
  if (b.has("inherits") && asLogicalScalar(ctx, b.val("inherits")))
    fail(ctx, "assign: inherits = TRUE は親環境への代入になるため未対応です");
  const name = envNameArg(ctx, b);
  if (RESERVED_NAMES.has(name))
    fail(ctx, "invalid (do_set) left-hand side to assignment");
  const value = b.req("value");
  if (!ctx.s || typeof ctx.s !== "object" || !ctx.s.vars)
    fail(ctx, "assign: シミュレータの変数環境にアクセスできません");
  ctx.s.vars[name] = structuredClone(value);
  return value;
}
function lsFn(ctx) {
  const H = ctx.H;
  // FIX53-R（D-R10-7a/c）：ls／objects に ... は無く、未知引数は
  // unused argument で停止する。name／pos／envir の NULL・数値も
  // 実 R 4.3.3 どおり停止する（従来は黙殺していた）。
  const b = bindArgs(
    ctx,
    ["name", "pos", "envir", "all.names", "pattern", "sorted"],
  );
  for (const f of ["name", "pos", "envir"]) {
    if (!b.has(f)) continue;
    const v = b.val(f);
    if (v === null) fail(ctx, "using 'as.environment(NULL)' is defunct");
    // バッチ60（UC-R17-01 個別裁定）：name／pos の NA は実 R 4.3.3
    // では "invalid object for 'as.environment'"、envir の NA は
    // "invalid 'envir' argument" で停止する（実測）。
    const naEls = Array.isArray(v) ? v : [v];
    if (naEls.length && H.isNA(naEls[0]))
      fail(
        ctx,
        f === "envir"
          ? "invalid 'envir' argument"
          : "invalid object for 'as.environment'",
      );
    // スカラーの環境引数は envGuard の名指し停止が正本（既存裁定）。
    // ここではベクトル形だけを実 R の文言で停止する。
    if (Array.isArray(v) && v.length === 0)
      fail(ctx, "invalid 'pos' argument");
    if (Array.isArray(v) && v.some((e) => typeof e === "number"))
      fail(ctx, "invalid 'envir' argument");
  }
  envGuard(ctx, b);
  const allNames = b.has("all.names")
    ? asLogicalScalar(ctx, b.val("all.names"))
    : false;
  const sorted = b.has("sorted") ? asLogicalScalar(ctx, b.val("sorted")) : true;
  let names = Object.keys(ctx.s?.vars ?? {});
  if (!allNames) names = names.filter((n) => !n.startsWith("."));
  if (b.has("pattern")) {
    const pat = String(H.vec(b.val("pattern"))[0]);
    let re;
    try {
      re = new RegExp(pat);
    } catch {
      fail(ctx, `invalid regular expression '${pat}'`);
    }
    names = names.filter((n) => re.test(n));
  }
  if (sorted) names.sort();
  return names;
}
// ================= その他の型変換 =================
function strtoiFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "base"]);
  const x = b.req("x");
  if (isDf(x)) fail(ctx, "strtoi: データフレーム入力は未対応です");
  let base = 0;
  if (b.has("base")) {
    const bv = H.vec(b.val("base"))[0];
    if (typeof bv !== "number" || Number.isNaN(bv))
      fail(ctx, "strtoi: 'base' が不正です");
    base = Math.trunc(bv);
    if (base !== 0 && (base < 2 || base > 36))
      fail(ctx, "strtoi: 'base' は 0 または 2〜36 で指定してください");
  }
  const strs = toCharEls(ctx, H.vec(x));
  return strs.map((s) => {
    if (H.isNA(s)) return H.NA;
    // 監査裁定（ADV-B4-audit-r）：実 R 4.3.3 の strtoi は先行空白だけを
    // 読み飛ばし、末尾の空白・余分な文字があると NA になる
    // （strtoi(" 42")==42、strtoi("42 ")==NA を実測）。両端 trim は誤り。
    let t = String(s).replace(/^\s+/, "");
    let sign = 1;
    if (t.startsWith("+")) t = t.slice(1);
    else if (t.startsWith("-")) {
      sign = -1;
      t = t.slice(1);
    }
    let bse = base;
    if (bse === 0) {
      if (/^0[xX]/.test(t)) {
        bse = 16;
        t = t.slice(2);
      } else if (t.length > 1 && t.startsWith("0")) bse = 8;
      else bse = 10;
    } else if (bse === 16 && /^0[xX]/.test(t)) t = t.slice(2);
    if (!t) return H.NA;
    const digits = "0123456789abcdefghijklmnopqrstuvwxyz";
    let val = 0;
    for (const ch of t.toLowerCase()) {
      const d = digits.indexOf(ch);
      if (d < 0 || d >= bse) return H.NA;
      val = val * bse + d;
      if (val > 2147483647) return H.NA;
    }
    return sign * val;
  });
}
function vectorFn(ctx) {
  const b = bindArgs(ctx, ["mode", "length"]);
  // FIX53-R（D-R10-1）：mode が NULL／長さ0 のときは実 R 4.3.3
  // どおり "invalid 'mode' argument"（従来は JS の undefined が
  // 文面へ漏出していた）。
  // FIX70-R finisher 補修：NA はこのガードの対象から外す。実 R 4.3.3
  // 実走では vector(mode=NA)／vector(mode=as.character(NA)) は
  // "vector: cannot make a vector of mode 'NA'." であり（mode は文字へ
  // 強制変換されてから照合される）、下の FIX70-R 本体がその形を出す。
  // FIX53 時点の「NA も invalid」という記録は実走と異なるため是正する。
  if (b.has("mode")) {
    const mv = b.val("mode");
    const mEls = mv === null ? [] : ctx.H.vec(mv);
    if (!mEls.length || mEls[0] == null)
      fail(ctx, "invalid 'mode' argument");
  }
  // FIX70-R（R-R27-02 の同型走査で検出）：mode の表示名を String() で
  // 作ると list 形で内部表現 "[object Object]" が停止文言へ漏れていた。
  // 実 R 4.3.3 の vector は mode を文字へ強制変換してから照合する
  // （list('O')→'O'、list(1)→'1'、list(NA)→'NA' で "cannot make a
  // vector of mode '<名前>'"、実走で確定）ため、R の文字変換形で
  // 名前を取り出す。長さが1にならない形は "invalid 'mode' argument"。
  let mode = "logical";
  if (b.has("mode")) {
    const mv = b.val("mode");
    const flat = ctx.H.isList(mv)
      ? mv.items.flatMap((it) =>
          it === null || it === undefined ? [it] : [...ctx.H.vec(it)],
        )
      : mv === null || mv === undefined
        ? []
        : [...ctx.H.vec(mv)];
    const el = flat.length === 1 ? flat[0] : undefined;
    const name =
      typeof el === "string"
        ? el
        : typeof el === "number"
          ? ctx.H.formatRNum(el)
          : typeof el === "boolean"
            ? el
              ? "TRUE"
              : "FALSE"
            : ctx.H.isNA(el)
              ? "NA"
              : null;
    if (name === null) fail(ctx, "invalid 'mode' argument");
    mode = name;
  }
  const n = b.has("length") ? asCount(ctx, b.val("length")) : 0;
  const fillFor = {
    logical: false,
    numeric: 0,
    double: 0,
    integer: 0,
    single: 0,
    character: "",
  };
  // EXP3-Y1：mode = "list" は NULL 要素のリスト、"complex" は
  // 0+0i のベクトル（どちらも値モデルに実在する）。
  if (mode === "list")
    return ctx.H.listOf(Array.from({ length: n }, () => null));
  if (mode === "complex") {
    const out = Array.from({ length: n }, () => ctx.H.cxOf(0, 0));
    out.ctype = "complex";
    return out;
  }
  if (!Object.hasOwn(fillFor, mode)) {
    if (["raw", "expression", "pairlist"].includes(mode))
      fail(
        ctx,
        `vector: mode = "${mode}" は値モデルに無い型のため未対応です`,
      );
    fail(ctx, `vector: cannot make a vector of mode '${mode}'.`);
  }
  const out = Array.from({ length: n }, () => fillFor[mode]);
  // バッチ72（UC-R-MATCHARG-R29-02 是正）：ctor と同じく型マーカーを
  // 残す（vector("character", 0)／vector("logical", 0) の型保持）。
  if (mode === "character") out.ctype = "character";
  else if (mode === "logical") out.ctype = "logical";
  return out;
}
function asVectorFn(ctx) {
  const H = ctx.H;
  const b = bindArgs(ctx, ["x", "mode"]);
  const x = b.req("x");
  // FIX70-R（R-R27-02 の同型走査で検出）：mode を String() で強制変換
  // すると NA／list 形で内部表現 "[object Object]" が停止文言へ漏れて
  // いた。実 R 4.3.3 は長さ1の文字列でない mode（NULL・長さ0・長さ>1・
  // NA・数値・論理・list）を全て "invalid 'mode' argument" で停止する
  // （実走で確定）ため、文字列要素そのものの場合だけ mode 名として使う。
  let mode = "any";
  if (b.has("mode")) {
    const mv = b.val("mode");
    const mEls =
      mv === null || mv === undefined || isDf(mv) || H.isList(mv)
        ? null
        : H.vec(mv);
    if (!mEls || mEls.length !== 1 || typeof mEls[0] !== "string")
      fail(ctx, "invalid 'mode' argument");
    mode = mEls[0];
  }
  if (mode === "any") {
    // EXP3-Y1：リストはリストのまま返る（データフレームも列の
    // リストとして返るのが実 R の as.vector の規則）。
    if (isDf(x))
      return H.listOf(
        Object.values(x.columns).map((c) => [...c]),
        Object.keys(x.columns),
      );
    if (H.isList(x))
      return H.listOf(
        [...x.items],
        H.listNames(x) ? [...H.listNames(x)] : null,
      );
    if (x === null) return null;
    const outAny = [...H.vec(x)]; // 名前属性は取り除かれる
    // バッチ74（R-MATCHARG-R31-02）：型マーカーを保持する
    // （as.vector(character(0))／as.vector(logical(0)) の typeof）。
    if (Array.isArray(x) && x.ctype) outAny.ctype = x.ctype;
    return outAny;
  }
  if (mode === "list") {
    if (isDf(x))
      return H.listOf(
        Object.values(x.columns).map((c) => [...c]),
        Object.keys(x.columns),
      );
    if (H.isList(x)) return x;
    if (x === null) return H.listOf([]);
    const els = H.vec(x);
    return H.listOf(
      els.map((e) => e),
      H.namesOf(x) ? [...H.namesOf(x)] : null,
    );
  }
  if (isDf(x))
    fail(
      ctx,
      "as.vector: データフレームの mode 変換は未対応です（列の deparse 文字列になる実 R の挙動は再現しません）",
    );
  // EXP3-Y1：リストの mode 変換は unlist してから変換する（実 R の
  // as.vector(list(1, 2), "double") が数値ベクトルになる規則）。
  if (H.isList(x)) {
    const flatCtx = { ...ctx, vals: [x], args: [{ argName: "x" }] };
    const flat = unlistFn(flatCtx);
    if (flat === null) return [];
    const fc = { ...ctx, vals: [flat], args: [{ argName: "x" }] };
    switch (mode) {
      case "double":
      case "numeric":
        return asDoubleImpl(fc);
      case "integer":
        return asIntegerImpl(fc);
      case "logical":
        return asLogicalImpl(fc);
      case "character": {
        const outLc = toCharEls(ctx, H.vec(flat));
        // バッチ74（R-MATCHARG-R31-02）：文字型結果の型保持。
        if (!outLc.length || outLc.every((e) => H.isNA(e)))
          outLc.ctype = "character";
        return outLc;
      }
      default:
        fail(ctx, `as.vector: mode = "${mode}" は値モデルに無い型のため未対応です`);
    }
  }
  const fakeCtx = { ...ctx, vals: [x], args: [{ argName: "x" }] };
  switch (mode) {
    case "double":
    case "numeric":
      return asDoubleImpl(fakeCtx);
    case "integer":
      return asIntegerImpl(fakeCtx);
    case "logical":
      return asLogicalImpl(fakeCtx);
    case "character": {
      if (x === null) return [];
      const outCv = toCharEls(ctx, H.vec(x)).map((e) => e);
      // バッチ74（R-MATCHARG-R31-02）：文字型結果の型保持
      // （as.vector(numeric(0), mode="character") の typeof）。
      if (!outCv.length || outCv.every((e) => H.isNA(e)))
        outCv.ctype = "character";
      return outCv;
    }
    default:
      fail(ctx, `as.vector: mode = "${mode}" は値モデルに無い型のため未対応です`);
  }
}
function asNullFn(ctx) {
  const b = bindArgs(ctx, ["x"], { dots: true });
  b.req("x");
  return null;
}

// ================= 登録 =================
export const builtins = new Map([
  // 型判定・型情報
  ["typeof", typeofFn],
  ["mode", modeFn],
  ["storage.mode", storageModeFn],
  ["class", classFn],
  ["is.numeric", typePredS((c, v) => tagOf(c, v) === "double")], // 実 R 4.3.3 実測：is.numeric(1+1i) は FALSE
  ["is.double", typePredS((c, v) => tagOf(c, v) === "double")],
  ["is.integer", typePredS(() => false)], // モデルに integer 型は無い
  ["is.character", typePredS((c, v) => tagOf(c, v) === "character")],
  ["is.logical", typePredS((c, v) => tagOf(c, v) === "logical")],
  ["is.complex", typePredS((c, v) => tagOf(c, v) === "complex")],
  ["is.list", typePredS((c, v) => tagOf(c, v) === "list")],
  ["is.data.frame", typePred((c, v) => isDf(v))],
  // EXP3-Y1 是正：classOf は暗黙クラスも常に配列で返すため、除外条件は
  // 「明示クラス（.cls）・追加属性（.attrs）を持たないこと」で判定する
  // （実 R の is.vector は names 以外の属性があると FALSE）。
  ["is.vector", typePred((c, v) => !c.H.isMat(v) && !isDf(v) && !(v && typeof v === "object" && (Array.isArray(v.cls) || (v.attrs && Object.keys(v.attrs).length > 0))) && ["logical", "double", "character", "complex", "list"].includes(tagOf(c, v)))],
  ["is.atomic", typePredS((c, v) => tagOf(c, v) !== "list")],
  ["is.recursive", typePredS((c, v) => tagOf(c, v) === "list")],
  // FIX54-R（R-R11-02）：is.null も class と同じく実 R 4.3.3 では
  // supplied argument name エラー（typePred 群でも文言は関数ごとに
  // 異なり、typeof／mode 等の unused argument とは混在する）。
  ["is.null", (ctx) => {
    // FIX58-R（R15-05）：is.null も primitive の個数検査が最優先
    // （実 R 4.3.3：is.null()／is.null(1, 2) とも arity 文言）。
    if (ctx.args.length !== 1)
      fail(ctx, `${ctx.args.length} arguments passed to 'is.null' which requires 1`);
    const bad = ctx.args.find((a) => a.argName && a.argName !== "x");
    if (bad)
      fail(ctx, `supplied argument name '${bad.argName}' does not match 'x'`);
    const b = bindArgs(ctx, ["x"]);
    return b.req("x") === null;
  }],
  // EXP2-X5：dim 属性を持つ値（行列）が値モデルに入ったため実判定にする。
  ["is.array", typePredS((c, v) => c.H.isMat(v))],
  // CONV-R5-RJS：is.matrix は dim の長さが2のときだけ TRUE（実 R
  // 4.3.3 実測：1次元配列は FALSE）。is.array は dim があれば TRUE。
  ["is.matrix", typePredS((c, v) => c.H.isMat(v) && v.dim.length === 2)],
  ["is.factor", typePred(() => false)], // 因子はモデルに無い
  ["is.ordered", typePred(() => false)],
  // 型変換・コンストラクタ
  ["numeric", ctor("numeric")],
  ["double", ctor("numeric")],
  ["single", ctor("numeric")],
  ["integer", ctor("integer")],
  ["character", ctor("character")],
  ["logical", ctor("logical")],
  ["vector", vectorFn],
  ["as.double", asDoubleImpl],
  // FIX58-R（R15-02）：as.single は実 R 4.3.3 では x が必須で、
  // 引数なしは argument "x" is missing で停止する（as.double の
  // 引数なし＝numeric(0) とは非対称。本体共有の都合で空ベクトル
  // を捏造していたため、登録側で欠落を検査する）。
  ["as.single", (ctx) => {
    if (!ctx.args.length)
      fail(ctx, 'argument "x" is missing, with no default');
    return asDoubleImpl(ctx, true);
  }],
  ["as.integer", asIntegerImpl],
  ["as.logical", asLogicalImpl],
  ["as.null", asNullFn],
  ["as.vector", asVectorFn],
  ["strtoi", strtoiFn],
  // ベクトル・データフレーム操作
  ["append", appendFn],
  ["lengths", lengthsFn],
  ["NROW", nrowFn("NROW")],
  ["NCOL", nrowFn("NCOL")],
  ["dim", dimFn],
  ["colnames", colnamesFn],
  ["rownames", rownamesFn],
  ["getElement", getElementFn],
  ["drop", (ctx) => {
    // EXP2-X5：行列では長さ1の次元を落とす（実 R の drop）。1×n は
    // 列名を名前とするベクトル、n×1 は行名を名前とするベクトル、
    // 1×1 は要素そのもの。ベクトル・データフレームは従来どおり恒等。
    const H = ctx.H;
    const x = bindArgs(ctx, ["x"]).req("x");
    if (!H.isMat(x)) return x;
    const [nr, nc] = x.dim;
    if (nr > 1 && nc > 1) return x;
    const [rn, cn] = H.matDimnames(x);
    if (nr === 1 && nc === 1) return x[0];
    if (nr === 1) return cn ? H.withNames([...x], [...cn]) : [...x];
    return rn ? H.withNames([...x], [...rn]) : [...x];
  }],
  ["identity", (ctx) => bindArgs(ctx, ["x"]).req("x")],
  ["levels", (ctx) => (bindArgs(ctx, ["x"]).req("x"), null)],
  ["ifelse", ifelseFn],
  ["is.unsorted", isUnsortedFn],
  ["cbind", cbindFn],
  ["rbind", rbindFn],
  ["merge", mergeFn],
  ["expand.grid", expandGridFn],
  ["colSums", colRowSumsFn(true, false)],
  ["rowSums", colRowSumsFn(false, false)],
  ["colMeans", colRowSumsFn(true, true)],
  ["rowMeans", colRowSumsFn(false, true)],
  // EXP2-X5 注記：.colSums 等の内部版は、名前がドットで始まるためアプリの
  // トークナイザで呼び出し自体を解釈できない。ハンドラ登録はせず、項目側の
  // 理由を具体化する（未対応のまま）。
  ["sweep", sweepFn],
  ["scale", scaleFn],
  ["rowsum", rowsumFn],
  ["tabulate", tabulateFn],
  ["proportions", proportionsFn],
  ["prop.table", proportionsFn],
  ["unlist", unlistFn],
  // 適用・グループ化
  ["tapply", tapplyFn],
  ["table", tableFn],
  ["sapply", (ctx) => sapplyLike(ctx, false)],
  ["vapply", (ctx) => sapplyLike(ctx, true)],
  ["mapply", mapplyFn],
  ["apply", applyFn],
  // 環境アクセス
  ["assign", assignFn],
  ["get", (ctx) => getLike(ctx, false)],
  ["get0", (ctx) => getLike(ctx, true)],
  ["exists", existsFn],
  ["ls", lsFn],
  ["objects", lsFn],
]);
