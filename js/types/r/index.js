import { additionalTemplates } from "./additional-templates.js";
import {
  simulateScript,
  scanScript,
  tokenize,
  PracticeError,
  baseBinary,
  unsupported,
  derivedUnknown,
} from "../../core/script.js";
import { rows } from "../../core/data.js";
import { unknown, isUnknown, LIMITS, formatModelValue as formatValue } from "../../core/contract.js";
import {
  advancedBuiltins,
  advancedNames,
  advancedConstants,
  advancedNAConstants,
} from "./functions-advanced.js";
import { referenceAdvancedNames } from "./reference-advanced-names.js";
// R15-N15 / RG-14: names that really are R functions. Used only when the name
// is not bound as a variable, to stop honestly instead of "undefined name".
const FUNCTION_NAMES = new Set(
  "c sum mean median sd length seq seq_len rep data.frame nrow ncol names is.na as.numeric as.character print cat readline read.csv rnorm runif sample sqrt abs log log10 log2 exp sin cos tan asin acos atan atan2 round floor ceiling trunc min max range sort rev order unique paste paste0 sprintf substr nchar toupper tolower sapply lapply apply mapply tapply vapply replicate list factor matrix array dim rownames colnames head tail summary plot".split(" "),
);
// 高度モード B4：高度カタログの名前を実在関数名へ統合する
// （docs/audit/ADV-B4-SPEC.md 第4章）。未実装の実在名が「未定義の名前」で
// なく名指しの正直な停止になるようにするための統合である。
for (const n of advancedNames) FUNCTION_NAMES.add(n);
const NA = { kind: "NA" },
  // バッチ75（R-PMATCH-R32-01）：NA_complex_ 専用の型付き NA センチネル。
  // isNA は従来どおり真（kind は "NA"）で、typeof／class 等の型なし NA
  // としての振る舞い（開示済みモデル限界）は一切変えない。naType は
  // prettyNum の複素フィールド幅の判定だけが参照し、「複素数型の
  // ベクトルであること自体」で幅を決められるようにするための最小の
  // 型情報である（実 R 4.3.3 実測：prettyNum(NA_complex_, width=10)
  // は長さ22＝2*width+2）。
  NA_CX = { kind: "NA", naType: "complex" },
  // バッチ76（F1-R-PMATCH-02）：NA_character_ 専用の型付き NA
  // センチネル（NA_CX と同型）。c() の型階層では character が
  // complex より上位であるため、NA_complex_ と NA_character_ の
  // 混合（実 R では character ベクトル）を、NA_character_ が型なし
  // NA へ潰れた状態では c(NA, NA_complex_) の複素形と区別できない。
  // naType は c() の強制変換と prettyNum の経路判定だけが参照し、
  // typeof(NA_character_) 単体等の型なし NA としての振る舞いは
  // NA_CX と同じく変えない。
  NA_CH = { kind: "NA", naType: "character" },
  // R26-N6：?Reserved に列挙される定数語は代入先にできない（実 R は
  // "invalid (do_set) left-hand side to assignment"）。TRUE／FALSE／NULL は
  // RG-181 で是正済みで、本バッチで NA 系・Inf・NaN まで拡張する。
  // T／F は予約語ではなく再代入可能な変数なので含めない。
  RESERVED_CONSTANTS = [
    "TRUE", "FALSE", "NULL",
    "NA", "NA_integer_", "NA_real_", "NA_complex_", "NA_character_",
    "Inf", "NaN",
  ],
  isNA = (v) => v?.kind === "NA",
  // バッチ75（R-PMATCH-R32-01）：複素数型の NA（NA_complex_ 由来）か。
  isCxNA = (v) => v?.kind === "NA" && v?.naType === "complex",
  // バッチ76（F1-R-PMATCH-02）：文字型の NA（NA_character_ 由来）か。
  isChNA = (v) => v?.kind === "NA" && v?.naType === "character",
  // RG-03: NULL (JS null) is a length-0 object in R, never a length-1 zero.
  vec = (v) => (v === null ? [] : Array.isArray(v) ? v : [v]),
  flat = (v) => vec(v).flat(),
  isNaNVal = (v) => typeof v === "number" && Number.isNaN(v),
  isMissing = (v) => isNA(v) || isNaNVal(v),
  // R28-N17：データフレームの行数の正本。実 R では行数は row.names 属性が
  // 保持し、dim.data.frame は .row_names_info（row.names の長さ）から行数を
  // 返す（公式ソース dataframe.R）。列が0本になっても行数が残るよう、
  // rowNames があればその長さを、無ければ最初の列の長さを正本とする。
  // 最後の列を削除する際は write 側で rowNames を実体化してから列を消す。
  dfNrow = (v) =>
    Array.isArray(v?.rowNames)
      ? v.rowNames.length
      : (Object.values(v?.columns ?? {})[0]?.length ?? 0),
  namesOf = (v) => (Array.isArray(v) && Array.isArray(v.names) ? v.names : null),
  withNames = (arr, names) => {
    // R29-N17：名前配列が渡されたらそのまま付ける。全て ""／NA の名前でも
    // 実 R では名前属性が残るため、「実質的な名前があるときだけ付ける」
    // 規約は廃止。名前属性自体が無い入力からは null を渡すこと（呼び出し
    // 側で namesOf(...) の有無を見て合成する）。
    if (names) arr.names = [...names];
    return arr;
  };
// EXP2-X5：行列の値モデル。実 R どおり「ベクトル＋dim 属性」で表す。
// 行列は列優先（column-major）の平坦な配列に .dim = [nrow, ncol] を付け、
// .dimnames = [行名|null, 列名|null] を任意で持つ。.names は付けない
// （実 R の行列に names 属性は無い）。dimnames の要素は文字列か NA。
const isMat = (v) => Array.isArray(v) && Array.isArray(v.dim);
const matOf = (flatArr, dim, dimnames) => {
  // CONV-R5-RJS：1次元配列（dim の長さ1）を2次元へ潰さない。従来は
  // dim[1] = undefined が混入し、表示が "ncol = undefined" と壊れて
  // いた（asplit スライスへの演算結果など）。
  if (dim.length === 1) {
    flatArr.dim = [dim[0]];
    if (dimnames && dimnames[0] != null) flatArr.dimnames = [dimnames[0]];
    return flatArr;
  }
  flatArr.dim = [dim[0], dim[1]];
  // 両辺とも NULL の dimnames は属性自体を持たない（実 R の表現）
  if (dimnames && (dimnames[0] != null || dimnames[1] != null))
    flatArr.dimnames = [dimnames[0] ?? null, dimnames[1] ?? null];
  return flatArr;
};
const matDimnames = (v) =>
  isMat(v) && Array.isArray(v.dimnames) ? v.dimnames : [null, null];
// EXP3-Y1：リストの値モデル。実 R どおり「名前付き要素の列」で表す。
// { kind: "r-list", items: [...], names: [...] | undefined, cls?, attrs? }
// names は名前属性が無いときプロパティ自体を持たない。あるときは要素数と
// 同長の配列で、無名要素は ""、NA 名は null。cls は class 属性（文字列の
// 配列）、attrs はその他の属性（名前→値のオブジェクト）。
const isList = (v) => v?.kind === "r-list";
const listOf = (items, names = null, cls = null, attrs = null) => {
  const o = { kind: "r-list", items };
  if (names) o.names = names;
  if (cls) o.cls = cls;
  if (attrs) o.attrs = attrs;
  return o;
};
const listNames = (v) =>
  isList(v) && Array.isArray(v.names) ? v.names : null;
// EXP3-Y1：複素数の値モデル。複素数スカラーは { kind: "complex", re, im }。
// 複素数ベクトルは複素数要素を含む配列で、型マーカー .ctype = "complex"
// を持つ（全要素が NA でも型が残るようにするため）。
const isCxEl = (v) => v?.kind === "complex";
const cxOf = (re, im) => ({ kind: "complex", re, im });
const isCxVec = (v) =>
  Array.isArray(v) && (v.ctype === "complex" || v.some(isCxEl));
// as.character の規則（15有効桁）で複素数を文字列化する。
const formatCx = (z) => {
  // 実 R の as.character 規則：虚部が -0 のときも符号は "+"（実測）。
  const re = formatRNum(z.re),
    im = z.im;
  return re + (im < 0 ? "-" : "+") + formatRNum(Math.abs(im)) + "i";
};
// CONV-R6-RJS：match／%in%／集合演算／duplicated 系の「要素記述子」。
// 実 R 4.3.3 の実測（2026-11-22）で確定した規則：
// ・リスト被演算子は要素ごとに展開される。長さ1ベクトルの要素は
//   スカラーとして扱われ、長さ0／2以上のベクトル要素と入れ子リストは
//   「同一の要素同士でだけ」一致する（c(1,2) と c("1","2") は不一致）。
// ・スカラー要素の match 照合は文字型への強制だけが型をまたぐ
//   （数値↔文字列・論理↔文字列・複素数↔文字列は as.character 形で
//   一致するが、論理↔数値・数値↔複素数・論理↔複素数は一致しない）。
// ・NA は由来で区別される：原子ベクトル由来の NA 同士、リスト由来の
//   NA 同士は一致するが、由来をまたぐと一致しない。NaN は由来を
//   またいで一致する。NULL 要素は NULL 要素同士で一致する。
// ・duplicated 系の厳密照合は型タグ付きで型をまたがない（リスト内の
//   1 と "1" は重複でない）。NA／NaN の区別は match 系と共通。
// 従来はいずれの表面も vec() がリスト全体を長さ1の要素として扱い、
// match は全て NA、duplicated は長さ1、union は x の丸ごと返し等に
// 化けていた（無言の誤値）。
function elDescOf(item, origin) {
  if (item === null || item === undefined) return { k: "null" };
  if (isNA(item)) return { k: "na", origin };
  if (Array.isArray(item)) {
    if (item.length === 1) return elDescOf(item[0], origin);
    return { k: "vec", els: item.map((e) => elDescOf(e, "list")) };
  }
  if (isList(item))
    return { k: "list", items: item.items.map((e) => elDescOf(e, "list")) };
  if (item?.kind === "data.frame")
    return {
      k: "list",
      items: Object.values(item.columns).map((c) => elDescOf(c, "list")),
    };
  if (isCxEl(item)) {
    if (Number.isNaN(item.re) || Number.isNaN(item.im)) return { k: "nan" };
    return { k: "cx", re: item.re, im: item.im };
  }
  if (typeof item === "number")
    return Number.isNaN(item) ? { k: "nan" } : { k: "num", v: item };
  if (typeof item === "string") return { k: "chr", v: item };
  if (typeof item === "boolean") return { k: "log", v: item };
  return { k: "other" };
}
// 値全体を要素記述子の列へ展開する（raw は結果へ返す元の要素）。
function valueEls(v) {
  if (v === null || v === undefined) return [];
  if (isList(v))
    return v.items.map((item) => ({ raw: item, desc: elDescOf(item, "list") }));
  return vec(v).map((el) => ({ raw: el, desc: elDescOf(el, "atomic") }));
}
// duplicated 系の厳密キー（型をまたがない）。
function strictKeyOf(d) {
  switch (d.k) {
    case "na":
      return "A";
    case "nan":
      return "N";
    case "null":
      return "Z";
    case "num":
      return "n:" + d.v;
    case "log":
      return "b:" + d.v;
    case "chr":
      return "s:" + d.v;
    case "cx":
      return "x:" + d.re + "," + d.im;
    case "vec":
      return "V[" + d.els.map(strictKeyOf).join(",") + "]";
    case "list":
      return "L[" + d.items.map(strictKeyOf).join(",") + "]";
    default:
      return "O";
  }
}
// match 系の照合キー集合（文字型への強制だけをまたぐため、スカラーは
// 自分の型のキーと as.character 形のキーの両方を持つ）。
function matchKeysOf(d) {
  switch (d.k) {
    case "na":
      return [d.origin === "list" ? "LA" : "A"];
    case "nan":
      return ["N"];
    case "null":
      return ["Z"];
    case "chr":
      return ["s:" + d.v];
    case "num":
      return ["n:" + d.v, "s:" + formatRNum(d.v)];
    case "log":
      return ["b:" + d.v, "s:" + (d.v ? "TRUE" : "FALSE")];
    case "cx":
      return ["x:" + d.re + "," + d.im, "s:" + formatCx(cxOf(d.re, d.im))];
    case "vec":
      return ["V[" + d.els.map(strictKeyOf).join(",") + "]"];
    case "list":
      return ["L[" + d.items.map(strictKeyOf).join(",") + "]"];
    default:
      return ["O"];
  }
}
// CONV-R6-RJS：as.numeric／as.integer／as.logical のリスト入力の
// 要素展開（実 R 4.3.3 実測）。長さ1ベクトル要素はその要素、長さ0
// ベクトル要素と入れ子リスト要素は NA、スカラ要素はそのまま。
// NULL 要素・長さ2以上のベクトル要素・データフレーム要素は変換
// 不能で、呼び出し側が型名入りの実 R 文言
// （'list' object cannot be coerced to type '<型>'）で停止できる
// よう null を返す。
// CONV-R7-RJS：要素そのものが NA の場合も NA として通す（実 R
// 実測：as.logical(list(NA)) は NA）。NA センチネルはオブジェクト
// のため、従来は下の typeof 検査で変換不能に誤判定されていた。
const listScalarEls = (v) => {
  const out = [];
  for (const item of v.items) {
    if (item === null || item === undefined) return null;
    if (isNA(item)) {
      out.push(NA);
      continue;
    }
    if (isList(item)) {
      out.push(NA);
      continue;
    }
    if (isCxEl(item)) {
      out.push(item);
      continue;
    }
    if (Array.isArray(item)) {
      if (item.length === 1) out.push(item[0]);
      else if (item.length === 0) out.push(NA);
      else return null;
      continue;
    }
    if (typeof item === "object") return null;
    out.push(item);
  }
  return out;
};
// EXP3-Y1：class 属性と暗黙クラス。明示クラス（.cls）があればそれが正本、
// 無ければ値の形から暗黙クラスを導く（実 R の class() の規則）。
const classOf = (v) => {
  if (v === null || v === undefined) return ["NULL"];
  if (Array.isArray(v.cls)) return [...v.cls];
  if (v?.kind === "data.frame") return ["data.frame"];
  if (isList(v)) return ["list"];
  // CONV-R5-RJS：dim の長さが1の値（1次元配列）の暗黙クラスは "array"
  // のみ（実 R 4.3.3 実測）。長さ2で行列。
  if (isMat(v)) return v.dim.length === 2 ? ["matrix", "array"] : ["array"];
  if (isCxEl(v) || isCxVec(v)) return ["complex"];
  if (Array.isArray(v)) {
    // バッチ68（R-R25-02）：バッチ67の UC-R-R24-01 是正（typeTag の
    // ctype 参照）は typeof／mode／storage.mode／is.character へ
    // 届いたが、暗黙クラス判定（本関数）には届いておらず、
    // class(as.character(NA)) が "logical"、class(as.character(
    // logical(0)))／class(as.character(NULL)) が "numeric" に
    // なっていた（実 R 4.3.3 はいずれも "character"）。typeTag と
    // 同じく、.ctype = "character" マーカー（as.character の空／
    // 全 NA 結果にのみ付く）を要素推定より先に判定する。
    if (v.ctype === "character") return ["character"];
    // バッチ72（UC-R-MATCHARG-R29-02 是正）：バッチ68の character 側
    // 是正と対称に、logical()／vector("logical") のコンストラクタが
    // 残す .ctype = "logical" マーカーも長さ0の既定解釈より先に判定
    // する（実 R 4.3.3：class(logical(0)) は "logical"）。
    if (v.ctype === "logical") return ["logical"];
    // CONV-R9-R：長さ0のベクトルは型なし空（RG-04 家族の宣言済みモデル）
    // で、要素から型を推定できない。従来は末尾の "logical" へ落ちて
    // おり、同じ値への typeof（"double"）・is.numeric（TRUE）・
    // is.logical（FALSE）というモデル自身の既定解釈と矛盾していた
    // （class(numeric(0)) が "logical" になる等）。既定解釈に合わせて
    // "numeric" を返す。要素が全て NA のベクトルは従来どおり
    // "logical"（実 R の論理 NA ベクトル）。
    if (v.length === 0) return ["numeric"];
    if (v.some((e) => typeof e === "string")) return ["character"];
    if (v.some((e) => typeof e === "number")) return ["numeric"];
    return ["logical"];
  }
  if (isNA(v)) return ["logical"];
  if (typeof v === "string") return ["character"];
  if (typeof v === "number") return ["numeric"];
  if (typeof v === "boolean") return ["logical"];
  return ["numeric"];
};
// EXP3-Y1：属性の読み取り。names／dim／dimnames／row.names は専用
// フィールド、その他は .attrs、class は .cls が正本（暗黙クラスは属性
// ではないため attr() では返らない）。
const attrOf = (v, which) => {
  if (v === null || v === undefined) return null;
  if (which === "names") {
    if (isList(v)) return listNames(v) ? [...listNames(v)] : null;
    if (v?.kind === "data.frame") return Object.keys(v.columns);
    return namesOf(v) ? [...namesOf(v)] : null;
  }
  if (which === "dim") {
    if (isMat(v)) return [...v.dim];
    if (v?.kind === "data.frame")
      return [dfNrow(v), Object.keys(v.columns).length];
    // CONV-R5-RJS：dim 属性を attrs に持つリスト（asplit の結果等）も
    // 実 R どおり dim を返す（従来は NULL になっていた）。
    if (Array.isArray(v?.attrs?.dim)) return [...v.attrs.dim];
    return null;
  }
  if (which === "dimnames") {
    if (isMat(v)) {
      const [rn, cn] = matDimnames(v);
      if (!rn && !cn) return null;
      return listOf([rn ? [...rn] : null, cn ? [...cn] : null]);
    }
    if (v?.attrs?.dimnames) return v.attrs.dimnames;
    if (v?.kind === "data.frame")
      return listOf([
        Array.isArray(v.rowNames)
          ? [...v.rowNames]
          : Array.from({ length: dfNrow(v) }, (_, i) => String(i + 1)),
        Object.keys(v.columns),
      ]);
    return null;
  }
  if (which === "class") return Array.isArray(v.cls) ? [...v.cls] : null;
  if (which === "row.names") {
    if (v?.kind === "data.frame")
      return Array.isArray(v.rowNames)
        ? [...v.rowNames]
        : Array.from({ length: dfNrow(v) }, (_, i) => String(i + 1));
    return null;
  }
  if (v.attrs && Object.hasOwn(v.attrs, which)) return v.attrs[which];
  return null;
};
// EXP3-Y1：attributes() の合成。実 R の並び（names／dim／dimnames →
// その他の属性 → class、データフレームは names／class／row.names）に
// 合わせて属性のリストを返す。属性が無ければ null。
const attrsOf = (v) => {
  if (v === null || v === undefined) return null;
  const items = [],
    names = [];
  const push = (n, val) => {
    if (val !== null && val !== undefined) {
      names.push(n);
      items.push(val);
    }
  };
  if (v?.kind === "data.frame") {
    push("names", Object.keys(v.columns));
    push("class", ["data.frame"]);
    push(
      "row.names",
      Array.isArray(v.rowNames)
        ? [...v.rowNames]
        : Array.from({ length: dfNrow(v) }, (_, i) => String(i + 1)),
    );
    if (v.attrs) for (const [k, val] of Object.entries(v.attrs)) push(k, val);
    return items.length ? listOf(items, names) : null;
  }
  push("names", attrOf(v, "names"));
  if (isMat(v)) {
    push("dim", [...v.dim]);
    const dn = attrOf(v, "dimnames");
    if (dn) push("dimnames", dn);
  }
  if (v.attrs) for (const [k, val] of Object.entries(v.attrs)) push(k, val);
  if (Array.isArray(v.cls)) push("class", [...v.cls]);
  return items.length ? listOf(items, names) : null;
};
// 行列の表示（show／showFormatted 共用）。実 R の print は表形式だが、
// 本アプリの値表示は再構成可能な式形に統一されている（ベクトルは c(...)）
// ため、行列は matrix(c(列優先の要素), nrow, ncol) の式形で示す。
const showMatrix = (v, fmtEl) => {
  // CONV-R5-RJS：1次元配列（asplit のスライス等、dim の長さが1）は
  // 行列ではないためベクトル形で示す。従来は ncol = undefined という
  // 壊れた表示になっていた（実 R 4.3.3 では1次元配列はベクトル同様に
  // 表示される）。
  if (v.dim.length === 1)
    return (
      "c(" +
      v
        .map((el, i) => namePrefix(v.names?.[i]) + fmtEl(el))
        .join(", ") +
      ")"
    );
  const [nr, nc] = v.dim;
  const els = v.map((el) => fmtEl(el)).join(", ");
  let dn = "";
  const [rn, cn] = matDimnames(v);
  if (rn || cn) {
    const side = (ns) =>
      ns
        ? "c(" +
          ns.map((n) => (isNA(n) ? "NA" : JSON.stringify(n))).join(", ") +
          ")"
        : "NULL";
    dn = `, dimnames = list(${side(rn)}, ${side(cn)})`;
  }
  return `matrix(c(${els}), nrow = ${nr}, ncol = ${nc}${dn})`;
};
// B13-R（R7-241）：R の as.character による数値→文字列変換。公式
// ?character／?double は「15有効桁」と明記する。JS の String() は
// 1e20 を全桁展開し、Inf を "Infinity" にするため使えない。指数部は
// 2桁ゼロ詰め（"1e+20"／"1e-07"）。
// CONV-R6-RJS：固定表記と科学表記の切替規則を実 R 4.3.3 の実測へ是正。
// 従来の「指数が -4 未満または有効桁数以上で科学表記」は誤りで、
// as.character(100000) が "100000"（実 R は "1e+05"）、
// as.character(0.0001) が "0.0001"（実 R は "1e-04"）になっていた。
// 実測した全ケース（100000／100001／123456／0.0001／0.000123456／
// 5e-5／1e6／450000／9999999／999999999999999／1000000000000005 等
// 40点超）に一致する規則は「科学表記の方が短いときだけ科学表記、
// 同長なら固定表記」。固定表記は、整数値では正確な整数文字列
// （1234567890123456 は15桁丸めでなく正確な "1234567890123456" に
// なる。実測）、それ以外は有効桁 sig 桁の整形。
// 15桁丸めは半数偶数丸め（タイは偶数側）：JS の toExponential は
// タイを切り上げるため、1000000000000005 で実 R の "1e+15" と
// 食い違う。多めの桁を取り10進文字列上で丸める。
const formatRNum = (v, sig = 15) => {
  if (Number.isNaN(v)) return "NaN";
  if (v === Infinity) return "Inf";
  if (v === -Infinity) return "-Inf";
  if (v === 0) return "0";
  const wide = v.toExponential(sig + 15);
  const m = /^([+-]?)(\d)(?:\.(\d*))?e([+-]\d+)$/.exec(wide);
  if (!m) return String(v);
  const sign = m[1] === "-" ? "-" : "";
  let exp = parseInt(m[4], 10);
  const all = m[2] + (m[3] || "");
  let head = all.slice(0, sig);
  const rest = all.slice(sig);
  const over =
    rest[0] > "5" || (rest[0] === "5" && /[1-9]/.test(rest.slice(1)));
  const tie = rest[0] === "5" && !/[1-9]/.test(rest.slice(1));
  if (over || (tie && Number(head[sig - 1]) % 2 === 1)) {
    const arr = head.split("").map(Number);
    let i = sig - 1;
    while (i >= 0 && arr[i] === 9) {
      arr[i] = 0;
      i--;
    }
    if (i < 0) {
      head = "1";
      exp += 1;
    } else {
      arr[i] += 1;
      head = arr.join("");
    }
  }
  const digits = head.replace(/0+$/, "") || "0";
  const mant = digits.length === 1 ? digits : digits[0] + "." + digits.slice(1);
  const sci =
    sign + mant + "e" + (exp < 0 ? "-" : "+") + String(Math.abs(exp)).padStart(2, "0");
  // 固定表記：有効桁 sig 桁をそのまま10進文字列にする（整数値は正確な
  // 整数文字列が実 R の固定表記）。
  let fixed;
  if (Number.isInteger(v) && Math.abs(v) < 1e21) {
    fixed = String(v);
  } else if (exp >= 0) {
    if (digits.length > exp + 1)
      fixed = digits.slice(0, exp + 1) + "." + digits.slice(exp + 1);
    else fixed = digits + "0".repeat(exp + 1 - digits.length);
    fixed = sign + fixed;
  } else {
    fixed = sign + "0." + "0".repeat(-exp - 1) + digits;
  }
  return sci.length < fixed.length ? sci : fixed;
};
// B13-R（R7-156）：sum の補償加算（Neumaier）。実 R の sum は拡張精度で
// 蓄積するため 1e16 + 1 - 1e16 が 1 になる（Codex の Linux x64 実測。
// プラットフォーム依存を含む形として扱う）。素の左結合加算は相殺で
// 1 を失う。
const compensatedSum = (nums) => {
  let sum = 0,
    c = 0;
  for (const x of nums) {
    const t = sum + x;
    if (Number.isFinite(t)) {
      if (Math.abs(sum) >= Math.abs(x)) c += sum - t + x;
      else c += x - t + sum;
    }
    sum = t;
  }
  return sum + c;
};
// B13-R（R7-156）：平均。通常は補償合計÷個数（実 R が拡張精度の合計を
// 割る挙動と一致し、通常値では素の合計÷個数とビット一致する）。有限値
// だけから合計が溢れる場合（mean(c(1e308, 1e308))）のみ増分法へ
// フォールバックして Inf 化を避ける。増分法を常時使うと通常値の末尾
// 桁が実 R とずれる（70/3 等）ため主経路にはしない。
const stableMean = (nums) => {
  const total = compensatedSum(nums);
  if (Number.isFinite(total)) return total / nums.length;
  if (nums.every((x) => Number.isFinite(x))) {
    let m = 0;
    nums.forEach((x, i) => {
      m += (x - m) / (i + 1);
    });
    return m;
  }
  return total / nums.length;
};
// RG-634：ベクトルの名前エントリの表示用プレフィックス。名前は文字列の
// ときだけ「名前 = 」を付ける。NA 名は基礎層では null で保持され（プレ
// フィックスなしが既存規約）、高度層 setNames が詰める NA センチネルも
// 同じ見た目に揃える。従来は NA センチネルが truthy なため文字列化され、
// "[object Object] = " と表示される artifact があった。names() の意味論
// （NA 名は NA として返る）はここでは変えない。
const namePrefix = (nm) =>
  typeof nm === "string" && nm ? nm + " = " : "";
// B13-R（R7-249）：print の digits／quote を適用した表示。指定が無ければ
// 通常の show と同一。digits は有効桁数、quote=FALSE は文字列の引用符を
// 外す（print.default の規則）。
// EXP3-Y1：リストの表示。再構成可能な式形（list(名前 = 値, ...)）で示す
// のが本アプリの値表示の統一規約（ベクトルの c(...)・行列の matrix(...)
// と同じ）。fractions クラスのベクトルは fracs 属性の分数表記で要素を
// 示す（print.fractions の見た目に寄せた形）。
const showList = (v, fmtEl) =>
  "list(" +
  v.items
    .map((el, i) => {
      const nm = v.names?.[i];
      return namePrefix(nm) + fmtEl(el);
    })
    .join(", ") +
  ")";
const fracsEls = (v) => {
  const f = v.attrs?.fracs;
  if (!f) return null;
  return Array.isArray(f) ? [...f] : null;
};
const showFormatted = (v, opts) => {
  if (!opts || (opts.digits === undefined && opts.quote !== false))
    return show(v);
  if (isNA(v)) return "NA";
  if (v === null) return "NULL";
  if (isCxEl(v)) return formatCx(v);
  if (isList(v)) return showList(v, (el) => showFormatted(el, opts));
  if (Array.isArray(v))
    return isMat(v)
      ? showMatrix(v, (el) => showFormatted(el, opts))
      : "c(" +
        v
          .map((el, i) => {
            const nm = v.names?.[i];
            return namePrefix(nm) + showFormatted(el, opts);
          })
          .join(", ") +
        ")";
  if (v?.kind === "data.frame")
    return Object.keys(v.columns).length
      ? Object.entries(v.columns)
          .map(([k, col]) => k + ": " + showFormatted(col, opts))
          .join("\n")
      : `data frame with 0 columns and ${dfNrow(v)} rows`;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "string") return opts.quote === false ? v : JSON.stringify(v);
  if (typeof v === "number")
    return opts.digits !== undefined
      ? formatRNum(v, opts.digits)
      : Number.isNaN(v)
        ? "NaN"
        : v === Infinity
          ? "Inf"
          : v === -Infinity
            ? "-Inf"
            : String(v);
  return formatValue(v);
};
const show = (v) =>
  isNA(v)
    ? "NA"
    : v === null
      ? "NULL"
      : isCxEl(v)
        ? formatCx(v)
        : isList(v)
          ? showList(v, (el) => show(el))
          : Array.isArray(v)
        ? isMat(v)
          ? showMatrix(v, (el) => show(el))
          : Array.isArray(v.cls) && v.cls.includes("fractions") && fracsEls(v)
            ? // バッチ61（R18-05）：fracs 属性の NA 要素は NA センチ
              // ネルのため、そのまま join すると "[object Object]"
              // が漏出する（fractions(c(1, NA)) で実測）。表示では
              // "NA" にする（属性自体は as.character 用に保持）。
              "c(" +
              fracsEls(v)
                .map((f) => (isNA(f) ? "NA" : f))
                .join(", ") +
              ")"
            : "c(" +
            v
              .map((el, i) => {
                const nm = v.names?.[i];
                return namePrefix(nm) + show(el);
              })
              .join(", ") +
            ")"
        : v?.kind === "data.frame"
        ? Object.keys(v.columns).length
          ? Object.entries(v.columns)
              .map(([k, x]) => k + ": " + show(x))
              .join("\n")
          : // R28-N17：0列のデータフレームは print.data.frame どおり
            // 「0 columns and N rows」の形で示す（従来は空文字列だった）。
            `data frame with 0 columns and ${dfNrow(v)} rows`
        : typeof v === "boolean"
          ? v
            ? "TRUE"
            : "FALSE"
          : typeof v === "string"
            ? JSON.stringify(v)
            : typeof v === "number"
              ? v === Infinity
                ? "Inf"
                : v === -Infinity
                  ? "-Inf"
                  : Number.isNaN(v)
                    ? "NaN"
                    : String(v)
              : formatValue(v);
// R25-N24：仮想ファイルストアには2つの表現が混在する。種まきファイルは
// パース済みの data.frame オブジェクト、cat(file=) で書いたファイルは
// 生のテキスト文字列である。read.csv は後者も実 R（?read.table）どおり
// テキストとしてパースしなければならない（従来はオブジェクト前提で
// 文字列を無変換に返し、生文字列がそのまま値になっていた）。
// read.csv の既定値（公式 Usage）：header=TRUE、sep=","、quote="\"",
// dec="."、fill=TRUE、comment.char=""。列は type.convert 相当の変換で
// logical／integer／numeric／character のいずれかになり、引用された
// "42" も数値列になる。空フィールドは logical／数値列では NA、
// character 列では "" のまま。ヘッダー行のフィールド数がデータ行より
// 1つ少ない場合は先頭列が行名になる。入力が空ならエラー、ヘッダーの
// みなら0行のデータフレーム。
const csvCellText = (v) => {
  if (isNA(v) || v === null || v === undefined) return "NA";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number")
    return v === Infinity ? "Inf" : v === -Infinity ? "-Inf" : Number.isNaN(v) ? "NaN" : String(v);
  const s = String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};
// パース済み data.frame を CSV テキストへ戻す（cat の append が種まき
// ファイルへ追記する場合と、read.csv(header=FALSE) で種まきファイルを
// テキストとして読み直す場合に使う）。
const dfToCsvText = (df) => {
  const names = Object.keys(df.columns),
    n = dfNrow(df);
  let out = names.map(csvCellText).join(",") + "\n";
  for (let i = 0; i < n; i++)
    out += names.map((k) => csvCellText(df.columns[k][i])).join(",") + "\n";
  return out;
};
function parseCsvText(text, opts = {}) {
  const sep = typeof opts.sep === "string" && opts.sep ? opts.sep[0] : ",",
    quoteSet = new Set(typeof opts.quote === "string" ? opts.quote : '"'),
    dec = typeof opts.dec === "string" && opts.dec ? opts.dec : ".",
    fill = opts.fill !== false,
    header = opts.header !== false,
    naStrings = new Set(
      (Array.isArray(opts.naStrings) ? opts.naStrings : ["NA"]).map(String),
    ),
    checkNames = opts.checkNames !== false;
  let src = String(text);
  if (Number.isInteger(opts.skip) && opts.skip > 0)
    src = src.split("\n").slice(opts.skip).join("\n");
  // 区切り・引用符・改行（\n／\r\n／\r、引用符内の改行を含む）を解釈する。
  const records = [];
  let record = [],
    field = "",
    quoted = false,
    inQuotes = false,
    quoteChar = null,
    fieldTouched = false;
  const endField = () => {
    record.push({ value: field, quoted });
    field = "";
    quoted = false;
    fieldTouched = false;
  };
  const endRecord = () => {
    endField();
    records.push(record);
    record = [];
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === quoteChar) {
        if (src[i + 1] === quoteChar) {
          field += quoteChar;
          i++;
        } else inQuotes = false;
      } else field += ch;
      continue;
    }
    if (!fieldTouched && field === "" && quoteSet.has(ch)) {
      inQuotes = true;
      quoteChar = ch;
      quoted = true;
      fieldTouched = true;
    } else if (ch === sep) endField();
    else if (ch === "\n") endRecord();
    else if (ch === "\r") {
      if (src[i + 1] === "\n") i++;
      endRecord();
    } else {
      field += ch;
      fieldTouched = true;
    }
  }
  if (fieldTouched || field !== "" || record.length) endRecord();
  // blank.lines.skip=TRUE（既定）：空行は読み飛ばす。
  const rowsIn = records.filter(
    (r) => !(r.length === 1 && !r[0].quoted && r[0].value.trim() === ""),
  );
  if (!rowsIn.length) throw new Error("no lines available in input");
  let colNames,
    dataRows = rowsIn,
    rowNames = null;
  if (header) {
    const head = rowsIn[0];
    dataRows = rowsIn.slice(1);
    // ヘッダーがデータ行より1フィールド少ない場合は先頭列が行名。
    if (dataRows.length && dataRows[0].length === head.length + 1) {
      rowNames = dataRows.map((r) => r[0].value);
      dataRows = dataRows.map((r) => r.slice(1));
    }
    colNames = head.map((f) => f.value);
  } else {
    const width = Math.max(...rowsIn.map((r) => r.length));
    colNames = Array.from({ length: width }, (_, i) => "V" + (i + 1));
  }
  if (Array.isArray(opts.colNames) && opts.colNames.length)
    colNames = opts.colNames.map(String);
  const width = colNames.length;
  const limited =
    Number.isInteger(opts.nrows) && opts.nrows >= 0
      ? dataRows.slice(0, opts.nrows)
      : dataRows;
  const padded = limited.map((r, i) => {
    if (r.length > width)
      throw new Error(`line ${i + 1} did not have ${width} elements`);
    if (r.length < width) {
      if (!fill) throw new Error(`line ${i + 1} did not have ${width} elements`);
      return [...r, ...Array.from({ length: width - r.length }, () => ({ value: "", quoted: false }))];
    }
    return r;
  });
  const makeName = (name, seen) => {
    let out = name.replace(/[^\p{L}\p{N}._]/gu, ".");
    if (out === "") out = "X";
    if (/^[0-9]/.test(out) || /^\.[0-9]/.test(out)) out = "X" + out;
    if (checkNames) {
      let base = out,
        k = 1;
      while (seen.has(out)) out = base + "." + k++;
      seen.add(out);
    }
    return out;
  };
  const seen = new Set();
  const finalNames = colNames.map((n) => (checkNames ? makeName(n, seen) : n));
  const columns = {};
  for (let c = 0; c < width; c++) {
    // B13-R（R7-242）：colClasses の列ごとの強制（長さ1は全列へ再利用、
    // "NULL" の列は読み飛ばす。?read.table の colClasses 規則）。
    const forced = Array.isArray(opts.colClasses) && opts.colClasses.length
      ? String(opts.colClasses[c % opts.colClasses.length])
      : undefined;
    if (forced === "NULL") continue;
    const cells = padded.map((r) => r[c]),
      trimmed = cells.map((f) => f.value.trim()),
      isMiss = trimmed.map((t) => t === "" || naStrings.has(t)),
      present = trimmed.filter((_, i) => !isMiss[i]);
    const LOGICALS = {
      TRUE: true, T: true, True: true, true: true,
      FALSE: false, F: false, False: false, false: false,
    };
    const numericText = (t) => {
      const norm = dec === "." ? t : t.replaceAll(dec, ".");
      if (norm === "NaN") return NaN;
      if (norm === "Inf" || norm === "+Inf" || norm === "Infinity") return Infinity;
      if (norm === "-Inf" || norm === "-Infinity") return -Infinity;
      if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(norm)) return null;
      return Number(norm);
    };
    let kind = "character";
    if (forced === "character") kind = "character";
    else if (forced === "logical") kind = "logical";
    else if (forced === "integer") kind = "integer";
    else if (forced === "numeric" || forced === "double") kind = "numeric";
    else if (!present.length) kind = "logical";
    else if (present.every((t) => Object.hasOwn(LOGICALS, t))) kind = "logical";
    else if (
      present.every(
        (t) =>
          /^[+-]?\d+$/.test(t) &&
          Number.isSafeInteger(Number(t)) &&
          Math.abs(Number(t)) <= 2147483647,
      )
    )
      kind = "integer";
    else if (present.every((t) => numericText(t) !== null)) kind = "numeric";
    columns[finalNames[c]] = cells.map((f, i) => {
      if (kind === "character") return naStrings.has(f.value) ? NA : f.value;
      if (isMiss[i]) return NA;
      if (kind === "logical") return LOGICALS[trimmed[i]] ?? NA;
      if (trimmed[i] === "NaN" && kind === "numeric") return NaN;
      const nv = numericText(trimmed[i]);
      return nv === null ? NA : kind === "integer" ? Math.trunc(nv) : nv;
    });
  }
  const df = { kind: "data.frame", columns };
  // row.names 引数（read.csv では ... 経由）：列番号／列名／ベクトル。
  if (opts.rowNames !== undefined && opts.rowNames !== null) {
    const rn = opts.rowNames;
    if (Array.isArray(rn)) rowNames = rn.map((v) => (isNA(v) || v === null ? "NA" : String(v)));
    else if (typeof rn === "number" || typeof rn === "string") {
      const key =
        typeof rn === "number" ? finalNames[rn - 1] : finalNames.includes(String(rn)) ? String(rn) : undefined;
      if (key !== undefined) {
        rowNames = columns[key].map((v) => (isNA(v) ? "NA" : String(v)));
        delete columns[key];
      }
    }
  }
  if (rowNames) df.rowNames = rowNames.map(String);
  return df;
}
const reference = rows([
  [
    "c",
    "ベクトル",
    "c(1, 2, 3)",
    "値をまとめ、共通の型へ変換したベクトルを作ります。",
    "x <- c(10, 20, 30)",
    "型階層：logical → numeric → complex → characterです。このモデルはrawを扱いません。",
  ],
  [
    "sum",
    "集計",
    "sum(x, na.rm = FALSE)",
    "ベクトルの合計を返します。",
    "sum(c(1, 2, 3))",
    "NAを除くにはna.rm=TRUEを指定します。",
  ],
  [
    "mean",
    "集計",
    "mean(x, trim = 0, na.rm = FALSE)",
    "算術平均を求めます。trimは両端から切り取る割合で、0.5以上のときは中央値です。",
    "mean(c(1, 2, 3))",
  ],
  [
    "median",
    "集計",
    "median(x, na.rm = FALSE)",
    "中央値を返します。",
    "median(c(2, 9, 3))",
  ],
  [
    "sd",
    "集計",
    "sd(x, na.rm = FALSE)",
    "標本標準偏差を返します。",
    "sd(c(1, 2, 3))",
    "分母はn-1です。要素が1個以下ならNAです。",
  ],
  [
    "length",
    "ベクトル",
    "length(x)",
    "要素数を返します。データフレームでは列数を返します（行数はnrowで返します）。",
    "length(c(1, 2))",
  ],
  [
    "seq",
    "ベクトル",
    "seq(from, to, by, length.out, along.with)",
    "等差数列を作ります。",
    "seq(1, 5, 2)",
  ],
  [
    "seq_len",
    "ベクトル",
    "seq_len(length.out)",
    "1からlength.outまでの整数列。0なら空ベクトルです。",
    "seq_len(3)",
  ],
  [
    "rep",
    "ベクトル",
    "rep(x, times, length.out, each)",
    "ベクトルを繰り返します。",
    "rep(c(1,2), 2)",
  ],
  [
    "data.frame",
    "データフレーム",
    'data.frame(name = c("A","B"), score = c(3,5))',
    "同じ行数の列を持つ表を作ります。データフレームへの演算は列ごとの要素演算として行われますが、四則演算ができるのは数値列（numeric／logical）のみで、文字列などの列を含むデータフレームへの四則演算はエラーになります。比較も列の型の組み合わせに制約があります。",
    "df <- data.frame(x = c(1,2), y = c(3,4))",
    "列長は整数倍ならリサイクルします。行名はデータフレーム・行列の部品から引き継ぎます（明示の row.names が優先します）。row.names への列番号の指定と因子の詳細は未対応です。",
  ],
  [
    "nrow",
    "データフレーム",
    "nrow(x)",
    "データフレームの行数です。",
    "nrow(df)",
  ],
  [
    "ncol",
    "データフレーム",
    "ncol(x)",
    "データフレームの列数です。",
    "ncol(df)",
  ],
  [
    "names",
    "データフレーム",
    "names(x)",
    "データフレームでは列名を、名前付きベクトルでは要素名を返します。名前がなければNULLです。",
    "v <- c(a = 1, b = 2)\nnames(v)",
    "データフレームに整数風の列名（\"1\" など）が他の列名と混在する場合、列の表示順と、[[ ]]・[ ]・[ , ] による位置参照が実 R と異なることがあります（列名による参照は実 R と一致します）。",
  ],
  [
    "is.na",
    "欠損値",
    "is.na(x)",
    "欠損値を要素ごとに調べます。",
    "is.na(c(1, NA))",
  ],
  [
    "as.numeric",
    "型変換",
    "as.numeric(x)",
    "数値へ変換します。変換不能な文字列はNAです。",
    'as.numeric(c("1","x"))',
  ],
  [
    "as.character",
    "型変換",
    "as.character(x)",
    "文字列へ変換します。",
    "as.character(c(1,2))",
  ],
  [
    "print",
    "入出力",
    "print(x)",
    "値を出力します。画面では学習用の値表記（c(...)等）で示し、Rコンソールの整形は再現しません。",
    "print(mean(x))",
  ],
  [
    "cat",
    "入出力",
    'cat(..., sep = " ")',
    "値を連結して出力します。",
    'cat("平均", mean(x), "\n")',
  ],
  [
    "readline",
    "入出力",
    "readline(prompt)",
    "入力は実行時に決まる文字列として扱います。",
    'x <- readline("入力: ")',
  ],
  [
    "read.csv",
    "入出力",
    'read.csv("model.csv")',
    "モデルのデータフレームを読み込みます。",
    'df <- read.csv("model.csv")',
    "モデルに存在しない実ファイルを読みません。",
  ],
  [
    "if",
    "制御",
    "if (条件) { … } else { … }／値 <- if (条件) 式 else 式",
    "長さ1でNAでない条件を評価します。文としてだけでなく、選択した式の値を返す式としても使えます（elseがなく条件が不成立ならNULL）。",
    'if (mean(x) > 5) { print("大") }',
    "長さ2以上の条件はエラーです。",
  ],
  [
    "for",
    "制御",
    "for (i in ベクトル) { … }",
    "ベクトルを最初に評価して、各要素で繰り返します。",
    "for (i in 1:3) { print(i) }",
  ],
  [
    "while",
    "制御",
    "while (条件) { … }",
    "条件が成立する間繰り返します。",
    "while (x < 3) { x <- x + 1 }",
  ],
  [
    "rnorm",
    "乱数",
    "rnorm(n, mean = 0, sd = 1)",
    "正規分布に従う乱数を返します。このモデルでは値は実行時に決まる未確定値として扱い、数値は作りません。",
    "x <- rnorm(3)",
    "再現のための種（set.seed）は未対応です。",
  ],
  [
    "runif",
    "乱数",
    "runif(n, min = 0, max = 1)",
    "一様分布に従う乱数を返します。このモデルでは値は実行時に決まる未確定値として扱い、数値は作りません。",
    "x <- runif(3)",
    "再現のための種（set.seed）は未対応です。",
  ],
  [
    "sample",
    "乱数",
    "sample(x, size, replace = FALSE, prob = NULL)",
    "ベクトルから要素を無作為に抽出します。このモデルでは抽出結果は実行時に決まる未確定値として扱い、どの要素が選ばれたかは示しません。",
    "sample(c(1, 2, 3), 2)",
    "結果は未確定値です。再現のための種（set.seed）は未対応です。",
  ],
  [
    "%in%",
    "演算子",
    "x %in% table",
    "左辺の各要素が右辺に含まれるかを要素ごとに判定します。欠損値同士は一致とみなされ、結果にNAは含まれません。",
    "c(1, 3) %in% c(1, 2)",
  ],
  [
    "$",
    "データフレーム",
    "df$列名",
    "データフレームの列を名前で取り出します。名前の部分一致も行われ、接頭辞として一意に定まる略名でも列が取り出せます。部分一致でも見つからない列はNULLです。代入（df$列 <- 値）で列の追加や置換もできます（代入では部分一致は行われません）。",
    "df <- data.frame(x = c(1, 2))\ndf$x",
  ],
  [
    "[",
    "添字",
    "x[添字]",
    "ベクトルやデータフレームの一部を取り出します。添字は1始まりで、正の添字は選択、負の添字は除外、論理添字はTRUEの位置の選択、文字列添字は名前による選択です。",
    "x <- c(10, 20, 30)\nx[2]",
  ],
  [
    "[[",
    "添字",
    "x[[添字]]",
    "単一の要素を取り出します。データフレームでは1列をベクトルとして取り出します。[ と違い、結果は部分集合ではなく要素そのものです。",
    "x <- c(10, 20, 30)\nx[[2]]",
  ],
  [
    "NA",
    "欠損値",
    "NA",
    "欠損を表す長さ1の論理値です。原則として演算や比較に使うと結果もNAになりますが、例外もあります（NA | TRUE は TRUE、NA & FALSE は FALSE、NA ^ 0 は 1 になります）。欠損かどうかはis.naで調べます。",
    "x <- c(1, NA)",
  ],
  [
    "NULL",
    "定数",
    "NULL",
    "長さ0の空のオブジェクトです。c()の引数に渡しても要素は追加されません。",
    "length(NULL)",
  ],
  [
    "break",
    "制御",
    "break",
    "最も内側のループ（for／while／repeat）を直ちに終了します。",
    "for (i in 1:5) { if (i > 2) { break } }",
  ],
  [
    "next",
    "制御",
    "next",
    "ループの現在の繰り返しを飛ばし、次の要素・回へ進みます。",
    "for (i in 1:3) { if (i == 2) { next } }",
  ],
  [
    "repeat",
    "制御",
    "repeat { … }",
    "条件なしに繰り返します。通常は本体の中でbreakを使って終了します。",
    "x <- 0\nrepeat { x <- x + 1; if (x >= 3) { break } }",
  ],
  [
    ":",
    "演算子",
    "from:to",
    "開始値から終了値まで1ずつ増減する列を作ります。seq_lenやseqの基本形です。",
    "1:3",
  ],
  [
    "%%",
    "演算子",
    "x %% y",
    "除算の余り（剰余）を返します。結果の符号は除数yに一致します。",
    "7 %% 3",
  ],
  [
    "%/%",
    "演算子",
    "x %/% y",
    "floor除算（負の無限大方向へ丸めた商）を返します。例えば -7 %/% 3 は -2 ではなく -3 です。",
    "7 %/% 3",
  ],
  [
    "NaN",
    "定数",
    "NaN",
    "0/0のような不定な数値計算の結果を表す値です。is.na(NaN)はTRUEですが、NaN同士の比較はNAになります。",
    "x <- NaN",
  ],
  [
    "Inf",
    "定数",
    "Inf",
    "正の無限大です。1/0の結果などで現れます。負の無限大は-Infです。",
    "x <- Inf",
  ],
  [
    "TRUE",
    "定数",
    "TRUE",
    "真を表す長さ1の論理値です。予約語のため代入できません。",
    "c(TRUE, FALSE)",
  ],
  [
    "FALSE",
    "定数",
    "FALSE",
    "偽を表す長さ1の論理値です。予約語のため代入できません。",
    "c(TRUE, FALSE)",
  ],
  [
    "T",
    "定数",
    "T",
    "TRUEの別名です。予約語ではないため代入で上書きできます。",
    "x <- T",
    "代入で意味が変わるため、通常はTRUEを使ってください。",
  ],
  [
    "F",
    "定数",
    "F",
    "FALSEの別名です。予約語ではないため代入で上書きできます。",
    "x <- F",
    "代入で意味が変わるため、通常はFALSEを使ってください。",
  ],
]);
for (const r of reference) {
  if (["nrow","ncol","names"].includes(r.name)) r.example = "df <- data.frame(x=c(1,2),y=c(3,4))\n" + r.example;
  if (["print","cat","if"].includes(r.name)) r.example = "x <- c(2,4,6)\n" + r.example;
  if (r.name === "while") r.example = "x <- 0\n" + r.example;
}
// A4-R-D06-1：scan の照合対象（実効カタログ＝基礎＋高度差分）と、
// 1トークンで照合すべきドット付き項目名の一覧。
// 収束ラウンド横断班 SP-21 修正：scanScript は項目の name しか使わないため、
// 高度分は項目データ本体（reference-advanced.js、ローダーの遅延読み込み対象）
// ではなく名前だけの照合表（reference-advanced-names.js）から { name } の形で
// 取り込む（契約 7.1：簡易モードで高度データを静的取得しない）。
const SCAN_REFS_R = [
  ...reference,
  ...referenceAdvancedNames.map((name) => ({ name })),
];
const SCAN_DOTTED_R = [
  ...new Set(
    SCAN_REFS_R.map((r) => r.name).filter((n) => n && n.includes(".")),
  ),
];
function coerce(values) {
  // バッチ76（F1-R-PMATCH-02）：文字型は型階層の最上位であり、
  // 文字列要素だけでなく文字型 NA（NA_character_）の存在でも
  // character へ強制される（実 R 4.3.3 実測：c(NA_complex_,
  // NA_character_) は character、c(NA_complex_, "a") も character）。
  // 全要素が NA で文字列が残らない形は、型を要素から推定できない
  // ため .ctype = "character" マーカーを残す。
  if (values.some((v) => typeof v === "string") || values.some(isChNA)) {
    const out = values.map((v) =>
      isNA(v)
        ? NA
        : typeof v === "boolean"
          ? v
            ? "TRUE"
            : "FALSE"
          : typeof v === "number"
            ? formatRNum(v)
            : isCxEl(v)
              ? formatCx(v)
              : String(v),
    );
    if (!out.some((v) => typeof v === "string")) out.ctype = "character";
    return out;
  }
  // EXP3-Y1：型階層 logical < numeric < complex（実 R の強制順序）。
  // バッチ76（F1-R-PMATCH-01）：複素数型の根拠は複素数要素だけでは
  // なく NA_complex_ センチネルでもよい（実 R 4.3.3 実測：
  // c(1.5, NA_complex_) と c(TRUE, NA_complex_) は complex で、
  // 相方の実値は 1.5+0i／1+0i へ強制される）。バッチ75の全 NA
  // 結合形（c(NA, NA_complex_) 等）も本分岐で同じ結果になる
  // （要素は NA のまま、型マーカーだけが付く）。
  if (values.some(isCxEl) || values.some(isCxNA)) {
    const out = values.map((v) =>
      isNA(v)
        ? NA
        : isCxEl(v)
          ? v
          : cxOf(Number(v), 0),
    );
    out.ctype = "complex";
    return out;
  }
  if (values.some((v) => typeof v === "number"))
    return values.map((v) => (isNA(v) ? NA : Number(v)));
  return values;
}
function truth(v, line) {
  // CONV-R5 統合（XSEM＋R-JS 両レーンの是正を統合。旧 R-01 裁定を覆す）：
  // if / while / if式の条件は実 R 4.3.3 の asLogical 意味論で解釈する。
  // 実ランタイム直接実行の実測（2026-11-21。統合時に再実測して裁定）：
  // if (1) は真、if (0) は偽、x <- if (1) 2 else 3 は 2、while (0) は
  // 本体を実行せず、if ("TRUE") は真、if (length(c(1,2))) は真。
  // 数値 NaN は "argument is not interpretable as logical"（XSEM 実測。
  // R-JS 側ピンの「missing value」は統合時再実測で誤りと確定し訂正）。
  // 論理 NA は "missing value where TRUE/FALSE needed"。
  // 複素数は実部・虚部のどちらかが非0なら TRUE（R-JS の構造を採用）、
  // NaN を含めば "argument is not interpretable as logical"（実測で訂正）。
  // 文字列は標準形8種（TRUE/T/True/true・FALSE/F/False/false）のみ解釈。
  // NA は単一センチネルのため論理 NA として扱い、実 R で interpretable
  // 側に倒れる NA_real_ とは文言差が残る（観察）。長さ違いの文言は不変。
  // CONV-R7-RJS：リストとデータフレームの長さは実 R では要素数／列数
  // で数える（実 R 4.3.3 実測：if (list()) と if (data.frame()) は
  // "argument is of length zero"、if (list(1, 2)) と2列の df は
  // "the condition has length > 1"、長さ1でもリスト／df そのものは
  // 解釈不能）。vec() はリスト／df を1要素に包むため、長さ判定を
  // 先に専用で行う。
  if (isList(v) || v?.kind === "data.frame") {
    const n = isList(v)
      ? v.items.length
      : Object.keys(v.columns ?? {}).length;
    if (n === 0)
      throw new PracticeError("argument is of length zero", line);
    if (n > 1)
      throw new PracticeError("the condition has length > 1", line);
    throw new PracticeError("argument is not interpretable as logical", line);
  }
  let a = vec(v);
  if (a.length !== 1)
    throw new PracticeError(
      a.length ? "the condition has length > 1" : "argument is of length zero",
      line,
    );
  const el = a[0];
  if (isNA(el))
    throw new PracticeError("missing value where TRUE/FALSE needed", line);
  if (typeof el === "boolean") return el;
  if (typeof el === "number") {
    if (Number.isNaN(el))
      throw new PracticeError("argument is not interpretable as logical", line);
    return el !== 0;
  }
  if (typeof el === "string") {
    if (["TRUE", "T", "True", "true"].includes(el)) return true;
    if (["FALSE", "F", "False", "false"].includes(el)) return false;
    throw new PracticeError("argument is not interpretable as logical", line);
  }
  if (isCxEl(el)) {
    // 実 R 4.3.3 実測（統合時）：NaN を含む複素数は interpretable 側で停止。
    if (Number.isNaN(el.re) || Number.isNaN(el.im))
      throw new PracticeError("argument is not interpretable as logical", line);
    return el.re !== 0 || el.im !== 0;
  }
  throw new PracticeError("argument is not interpretable as logical", line);
}
// ?Logic: ! / & / | / && / || では数値が論理値へ強制される（0=FALSE、
// それ以外=TRUE）。条件（truth）とは扱いが異なるため、&& / || 専用の
// 強制を使う。戻り値は true / false / NA のいずれか。
// CONV-R6-XSEM：被演算子の型規則を実 R 4.3.3 の実測どおりに是正した。
// && / || が受理するのは論理・数値・複素数のみで、character（標準形の
// 文字列を含む）・raw・リスト・データフレーム・NULL は型そのものが
// 無効として "invalid 'x' type in 'x && y'"（右辺は 'y'、|| では
// 'x || y'）で停止する。型検査は長さ検査より先に行われる（実測：
// c("a","b") && TRUE も invalid type）。従来は文字列に条件用の
// "argument is not interpretable as logical" を流用し、リストや
// データフレームや NULL は JS の真偽値・長さ0として無言で値に化けて
// いた。型付き NA（NA_character_ 等）は読み取り時点で単一 NA
// センチネルへ写像されるため、文字型 NA だけはこの検査をすり抜けて
// NA になる（モデルの表現限界として観察に留める。character(0) も
// 空ベクトルの型情報が無いため同様）。
function logicOperand(v, line, side = "x", op = "&&") {
  const invalidType = () =>
    new PracticeError(`invalid '${side}' type in 'x ${op} y'`, line);
  if (v === null || v === undefined || isList(v) || v?.kind === "data.frame")
    throw invalidType();
  if (typeof v === "object" && !Array.isArray(v) && !isCxEl(v) && !isNA(v))
    throw invalidType();
  let a = vec(v);
  if (a.some((el) => typeof el === "string")) throw invalidType();
  // CONV-R1-R：&& / || の被演算子強制は実 R 4.3.3 の ?Logic どおり：
  // 長さ 2 以上は "'length = N' in coercion to 'logical(1)'" で停止し
  // （if 条件の "the condition has length > 1" とは別文言）、
  // 長さ 0 はエラーではなく NA として伝播する（実測で裁定）。
  if (a.length > 1)
    throw new PracticeError(
      `'length = ${a.length}' in coercion to 'logical(1)'`,
      line,
    );
  if (a.length === 0) return NA;
  if (isMissing(a[0])) return NA;
  // CONV-R5-RJS：複素数の被演算子は as.logical の規則（実部・虚部の
  // どちらかが非0なら TRUE、NaN を含めば NA）。従来はオブジェクトの
  // 真偽値で常に TRUE になっていた（実 R 4.3.3 実測：0i && TRUE は
  // FALSE）。
  if (isCxEl(a[0])) {
    if (Number.isNaN(a[0].re) || Number.isNaN(a[0].im)) return NA;
    return a[0].re !== 0 || a[0].im !== 0;
  }
  return Boolean(a[0]);
}
// CONV-R1-R：%% / %/% の実 R 4.3.3 意味論。欠損の優先順位は実 R の
// 真理表 7×7 実測で裁定し、有限値の計算核は R の src/main/arithmetic.c
// の myfmod／myfloor の忠実移植（LDOUBLE＝80bit 拡張精度での二段階補正
// まで含む）。汎用 baseBinary の式（a - floor(a/b)*b／floor(a/b)）は
// 0 * Inf = NaN で有限値 %% ±Inf を壊し、1 %% 0.1 のような商の丸め
// 境界でも実 R とずれるため、ここで完結させる。
//   欠損（%%）：y が NA → NA。y == 0 → NaN（x が NA でも）。x が NA
//        → NA。x か y が NaN → NaN。
//   欠損（%/%）：x が NA → NA。y が NA → x が NaN なら NaN、それ以外
//        は NA。x か y が NaN → NaN。
// q_1_eps は 1/LDBL_EPSILON（x86-64 の long double ビルドでは 2^63）。
// 実測で確定：1e19 %% 1 は "probable complete loss of accuracy in
// modulus" を警告し 5e18 %% 1 は警告しない（2^52 なら 1e16 で警告）。
const R_Q_1_EPS = 9223372036854775808; // 2^63
// LDOUBLE（80bit 拡張精度、64bit 仮数）の BigInt エミュレーション。
// 値 = m * 2^e（m は符号付き BigInt、非零なら |m| がちょうど 64bit に
// 正規化）。各演算は C の LDOUBLE 演算と同じく結果を 64bit 仮数へ
// 最近傍・偶数で丸める。double-double のような近似では、tmp が
// ulp64 の半分未満の差でちょうど y に丸まり補正段がずれる実 R の
// 挙動（例：-7.47e-16 %% 21665.56 = 0）を再現できないため必要。
const LD = {
  // 任意精度の m * 2^e を 64bit 仮数へ丸める
  round(m, e) {
    if (m === 0n) return { m: 0n, e: 0 };
    const neg = m < 0n;
    let a = neg ? -m : m;
    const bits = a.toString(2).length;
    if (bits > 64) {
      const shift = BigInt(bits - 64);
      const dropped = a & ((1n << shift) - 1n);
      const half = 1n << (shift - 1n);
      a >>= shift;
      if (dropped > half || (dropped === half && (a & 1n) === 1n)) a += 1n;
      e += bits - 64;
      if (a === 1n << 64n) {
        a >>= 1n;
        e += 1;
      }
    } else if (bits < 64) {
      a <<= BigInt(64 - bits);
      e -= 64 - bits;
    }
    return { m: neg ? -a : a, e };
  },
  fromDouble(d) {
    if (d === 0) return { m: 0n, e: 0 };
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, d);
    const hi = view.getUint32(0),
      lo = view.getUint32(4);
    const sign = hi >>> 31 ? -1n : 1n;
    const expBits = (hi >>> 20) & 0x7ff;
    let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
    let e;
    if (expBits === 0) e = -1074;
    else {
      mant |= 1n << 52n;
      e = expBits - 1075;
    }
    return LD.round(sign * mant, e);
  },
  fromBigInt(k) {
    return LD.round(k, 0);
  },
  mul(a, b) {
    return LD.round(a.m * b.m, a.e + b.e);
  },
  sub(a, b) {
    if (a.m === 0n) return LD.round(-b.m, b.e);
    if (b.m === 0n) return a;
    const e = Math.min(a.e, b.e);
    const m = (a.m << BigInt(a.e - e)) - (b.m << BigInt(b.e - e));
    return LD.round(m, e);
  },
  // floor(a / b)：表す実数値の商の床（BigInt で返す）
  floorDiv(a, b) {
    let num = a.m,
      den = b.m;
    const de = a.e - b.e;
    if (de >= 0) num <<= BigInt(de);
    else den <<= BigInt(-de);
    let q = num / den;
    const r = num % den;
    if (r !== 0n && (r < 0n) !== (den < 0n)) q -= 1n;
    return q;
  },
  // double へ最近傍・偶数で丸める
  toDouble(a) {
    if (a.m === 0n) return 0;
    const neg = a.m < 0n;
    let m = neg ? -a.m : a.m;
    let e = a.e;
    const bits = m.toString(2).length;
    if (bits > 53) {
      const shift = BigInt(bits - 53);
      const dropped = m & ((1n << shift) - 1n);
      const half = 1n << (shift - 1n);
      m >>= shift;
      if (dropped > half || (dropped === half && (m & 1n) === 1n)) m += 1n;
      e += bits - 53;
      if (m === 1n << 53n) {
        m >>= 1n;
        e += 1;
      }
    }
    const v = Number(m) * 2 ** e;
    return neg ? -v : v;
  },
};
// myfmod の計算核（x, y は有限か ±Inf、NaN でない。y != 0）
function ldMyfmod(x, y, onAccuracyWarn) {
  if (Math.abs(y) > R_Q_1_EPS && Number.isFinite(x) && Math.abs(x) <= Math.abs(y)) {
    if (Math.abs(x) === Math.abs(y)) return 0;
    return (x < 0 && y > 0) || (y < 0 && x > 0) ? x + y : x;
  }
  const q = x / y;
  if (!Number.isFinite(q)) return NaN;
  if (Math.abs(q) > R_Q_1_EPS && onAccuracyWarn) onAccuracyWarn();
  const yLD = LD.fromDouble(y);
  const tmp = LD.sub(
    LD.fromDouble(x),
    LD.mul(LD.fromDouble(Math.floor(q)), yLD),
  );
  const k = LD.floorDiv(tmp, yLD);
  const res = LD.sub(tmp, LD.mul(LD.fromBigInt(k), yLD));
  return LD.toDouble(res);
}
// myfloor の計算核（x, y は有限か ±Inf、NaN でない）
function ldMyfloor(x, y) {
  const q = x / y;
  if (y === 0 || Math.abs(q) > R_Q_1_EPS || !Number.isFinite(q)) return q;
  if (Math.abs(q) < 1) {
    if (q < 0) return -1;
    return (x < 0 && y > 0) || (x > 0 && y < 0) ? -1 : 0;
  }
  const yLD = LD.fromDouble(y);
  const fq = Math.floor(q);
  const tmp = LD.sub(LD.fromDouble(x), LD.mul(LD.fromDouble(fq), yLD));
  const k = LD.floorDiv(tmp, yLD);
  return fq + Number(k);
}
function rModDiv(op, u, v, onAccuracyWarn) {
  const uNA = isNA(u),
    vNA = isNA(v),
    x = Number(u),
    y = Number(v),
    xNaN = !uNA && isNaNVal(u),
    yNaN = !vNA && isNaNVal(v);
  if (op === "%%") {
    if (vNA) return NA;
    if (y === 0) return NaN;
    if (uNA) return NA;
    if (xNaN || yNaN) return NaN;
    return ldMyfmod(x, y, onAccuracyWarn);
  }
  if (uNA) return NA;
  if (vNA) return xNaN ? NaN : NA;
  if (xNaN || yNaN) return NaN;
  if (y === 0) return x / y;
  return ldMyfloor(x, y);
}
// バッチ73（R-MATCHARG-R30-02）：長さ0の結果へ伝播させる型。
// 実 R の型強制階層（logical < double < complex < character）に
// 従い、入力群のうち最も上位の型を .ctype 値で返す。double は
// マーカーなし（長さ0の既定解釈）が正しいため null を返す。
// 入力の型は .ctype マーカー優先、無ければ要素から推定する
// （rep("a", 0) や c("a")[0] のように非空入力から空結果が
// 生じる形のため）。
const emptyVecCtype = (values) => {
  // 階層は logical(1) < double(2) < complex(3) < character(4)。
  // double が勝つ場合はマーカーなしが正しいため null を返す。
  let rank = 0;
  const considerEl = (e) => {
    if (typeof e === "string") rank = Math.max(rank, 4);
    else if (isCxEl(e)) rank = Math.max(rank, 3);
    else if (typeof e === "number") rank = Math.max(rank, 2);
    else rank = Math.max(rank, 1); // 論理値・NA
  };
  for (const v of values) {
    if (v === null || v === undefined) continue;
    if (!Array.isArray(v)) {
      considerEl(v);
      continue;
    }
    if (v.ctype === "character") rank = Math.max(rank, 4);
    else if (v.ctype === "complex") rank = Math.max(rank, 3);
    else if (v.ctype === "logical") rank = Math.max(rank, 1);
    else if (v.length) v.forEach(considerEl);
    else rank = Math.max(rank, 2); // マーカーなしの長さ0は double
  }
  return rank === 4
    ? "character"
    : rank === 3
      ? "complex"
      : rank === 1
        ? "logical"
        : null;
};
const withEmptyCtype = (out, sources) => {
  if (Array.isArray(out) && out.length === 0) {
    const ct = emptyVecCtype(sources);
    if (ct) out.ctype = ct;
  }
  return out;
};
// バッチ75（R-PMATCH-R32-01）：複素数ベクトルの添字結果は、要素が
// 全て NA になっても複素数ベクトルのまま（実 R 4.3.3 実測：
// c(1+1i, NA)[2] の prettyNum(width=10) は長さ22）。非 NA の複素数
// 要素が残る場合は isCxVec が要素から判定できるため、型マーカーが
// 効くのは全 NA 形だけである。
const withCxCtype = (out, src) => {
  if (Array.isArray(out) && out.length && isCxVec(src)) out.ctype = "complex";
  return out;
};
function subset(values, index) {
  if (index === undefined) return structuredClone(values);
  // バッチ73（R-MATCHARG-R30-02）：空結果では入力の型を保持する
  // （character(0)[0] の typeof が "double" に戻っていた）。
  if (index === null) return withEmptyCtype([], [values]);
  const srcNames = namesOf(values);
  let indexes = vec(index).map((v) =>
    typeof v === "number" ? Math.trunc(v) : v,
  );
  // RG-38: character subscripts select by element name.
  if (indexes.some((v) => typeof v === "string")) {
    const out = [],
      outNames = [];
    for (const idx of indexes) {
      if (isNA(idx)) {
        out.push(NA);
        outNames.push(null);
      } else if (typeof idx === "string") {
        const at = srcNames ? srcNames.indexOf(idx) : -1;
        out.push(at >= 0 ? values[at] : NA);
        // B13-R（R7-236）：一致しない名前添字の結果の名前は NA であり、
        // 指定した名前を捏造しない（?Extract の名前添字の規則）。
        outNames.push(at >= 0 ? idx : null);
      } else if (typeof idx === "number" && idx > 0) {
        out.push(values[idx - 1] ?? NA);
        outNames.push(srcNames?.[idx - 1] ?? null);
      } else if (idx !== 0) {
        throw new PracticeError("only 0's may be mixed with negative subscripts");
      }
    }
    return withCxCtype(withEmptyCtype(withNames(out, outNames), [values]), values);
  }
  if (indexes.every((v) => typeof v === "boolean" || isNA(v))) {
    const out = [],
      outNames = [];
    const total = Math.max(values.length, indexes.length);
    for (let i = 0; i < total; i++) {
      const flag = indexes[i % indexes.length];
      if (isNA(flag)) {
        out.push(NA);
        outNames.push(srcNames?.[i] ?? null);
      } else if (flag) {
        out.push(values[i] ?? NA);
        outNames.push(srcNames?.[i] ?? null);
      }
    }
    return withCxCtype(
      withEmptyCtype(withNames(out, srcNames ? outNames : null), [values]),
      values,
    );
  }
  if (indexes.some(isNA) && indexes.some((v) => typeof v === "number" && v < 0))
    throw new PracticeError("only 0's may be mixed with negative subscripts");
  let positives = indexes.some((v) => typeof v === "number" && v > 0),
    negatives = indexes.some((v) => typeof v === "number" && v < 0);
  if (positives && negatives)
    throw new PracticeError("only 0's may be mixed with negative subscripts");
  if (negatives) {
    let omit = new Set(indexes.map((v) => -Math.trunc(v)));
    const out = [],
      outNames = [];
    values.forEach((v, i) => {
      if (!omit.has(i + 1)) {
        out.push(v);
        outNames.push(srcNames?.[i] ?? null);
      }
    });
    return withCxCtype(
      withEmptyCtype(withNames(out, srcNames ? outNames : null), [values]),
      values,
    );
  }
  const out = [],
    outNames = [];
  for (const v of indexes) {
    if (v === 0) continue;
    if (isNA(v)) {
      out.push(NA);
      outNames.push(null);
    } else {
      out.push(values[Math.trunc(v) - 1] ?? NA);
      outNames.push(srcNames?.[Math.trunc(v) - 1] ?? null);
    }
  }
  return withCxCtype(
    withEmptyCtype(withNames(out, srcNames ? outNames : null), [values]),
    values,
  );
}
// EXP3-Y1：リストの [ 添字（実 R の ?Extract のリスト規則：範囲外・
// 該当なし・NA は NA ではなく NULL 要素になり、その名前は NA になる。
// 論理添字はリスト長を超えても再利用され、超過分は NULL 要素になる）。
function subsetList(x, index, fail) {
  const items = x.items,
    srcNames = listNames(x);
  if (index === undefined) return structuredClone(x);
  if (index === null) return listOf([]);
  const els = vec(index).map((v) =>
    typeof v === "number" ? Math.trunc(v) : v,
  );
  const out = [],
    outNames = [];
  const push = (el, nm) => {
    out.push(el);
    outNames.push(nm ?? null);
  };
  if (els.some((v) => typeof v === "string")) {
    for (const idx of els) {
      if (isNA(idx) || typeof idx !== "string") {
        if (typeof idx === "number" && idx > 0) {
          push(items[idx - 1] ?? null, srcNames?.[idx - 1] ?? null);
        } else if (idx === 0) {
          // 0 は無視される
        } else if (isNA(idx)) push(null, null);
        else fail("only 0's may be mixed with negative subscripts");
      } else {
        const at = srcNames ? srcNames.indexOf(idx) : -1;
        if (at >= 0) push(items[at], idx);
        else push(null, null);
      }
    }
    return listOf(out, outNames);
  }
  if (els.every((v) => typeof v === "boolean" || isNA(v))) {
    if (!els.length) return listOf([]);
    const total = Math.max(items.length, els.length);
    for (let i = 0; i < total; i++) {
      const flag = els[i % els.length];
      if (isNA(flag)) push(null, srcNames?.[i] ?? null);
      else if (flag) push(items[i] ?? null, srcNames?.[i] ?? null);
    }
    return listOf(out, srcNames ? outNames : null);
  }
  if (els.some(isNA) && els.some((v) => typeof v === "number" && v < 0))
    fail("only 0's may be mixed with negative subscripts");
  const positives = els.some((v) => typeof v === "number" && v > 0),
    negatives = els.some((v) => typeof v === "number" && v < 0);
  if (positives && negatives)
    fail("only 0's may be mixed with negative subscripts");
  if (negatives) {
    const omit = new Set(
      els.filter((v) => typeof v === "number").map((v) => -v),
    );
    items.forEach((el, i) => {
      if (!omit.has(i + 1)) push(el, srcNames?.[i] ?? null);
    });
    return listOf(out, srcNames ? outNames : null);
  }
  for (const v of els) {
    if (v === 0) continue;
    if (isNA(v)) push(null, null);
    else if (typeof v === "number")
      push(items[v - 1] ?? null, srcNames?.[v - 1] ?? null);
  }
  return listOf(out, srcNames ? outNames : null);
}
// EXP3-Y1：リストの [[ 単一要素抽出（名前は完全一致のみ）。
function extractListSingle(x, key, fail) {
  if (typeof key === "string") {
    const nm = listNames(x);
    const at = nm ? nm.indexOf(key) : -1;
    if (at < 0) fail("subscript out of bounds");
    return x.items[at];
  }
  if (typeof key === "boolean") key = Number(key);
  if (typeof key !== "number" || isNA(key) || Number.isNaN(key))
    fail("subscript out of bounds");
  const i = Math.trunc(key);
  // EXP3-Y1：[[ の 0／負添字は実 R 4.3.3 の文言で停止する（従来は負を
  // 末尾からの選択として誤って返していた）
  if (i === 0)
    fail("attempt to select less than one element in get1index <real>");
  if (i < 0) fail("invalid negative subscript in get1index <real>");
  const pos = i;
  if (pos < 1 || pos > x.items.length) fail("subscript out of bounds");
  return x.items[pos - 1];
}
// R25-N14：添字代入の説明が対象を特定できるよう、添字式のラベルも
// 生成する（NX-N23 の裁定：添字代入の説明は対象を特定すること）。
// 空添字（x[]／df$a[] 等）は全要素の置換である旨をラベルに含める。
const exprLabel = (a) => {
  if (!a || typeof a !== "object") return "";
  switch (a.k) {
    case "literal":
      return typeof a.value === "string"
        ? `"${a.value}"`
        : (a.raw ?? String(a.value));
    case "var":
      return a.name;
    case "member":
    case "index":
      return targetName(a);
    case "call": {
      const t = exprLabel(a.target);
      if (!t) return "";
      const parts = (a.args || []).map((x) => exprLabel(x));
      if (parts.some((p) => p === "")) return "";
      return `${t}(${parts.join(", ")})`;
    }
    case "binary": {
      const l = exprLabel(a.a),
        r = exprLabel(a.b);
      return l && r ? `${l} ${a.op} ${r}` : "";
    }
    case "unary": {
      const x = exprLabel(a.arg);
      return x ? `${a.op}${x}` : "";
    }
    default:
      return "";
  }
};
const targetName = (a) => {
  if (a?.k === "var") return a.name;
  if (a?.k === "member") {
    const t = targetName(a.target);
    return t ? t + "." + a.name : "";
  }
  if (a?.k === "index") {
    const t = targetName(a.target);
    if (!t) return "";
    const empty =
      a.indexes.length === 0 || a.indexes.every((i) => i === null);
    if (empty) return `${t}[]（全要素）`;
    const parts = a.indexes.map((i) => (i === null ? "" : exprLabel(i)));
    if (parts.some((p) => p === "")) return "";
    return a.double
      ? `${t}[[${parts.join(", ")}]]`
      : `${t}[${parts.join(", ")}]`;
  }
  return "";
};
// EXP2-X5：行列積（%*%）・外積（%o%）・クロネッカー積（%x%）の値計算と、
// outer／kronecker の要素演算に使うスカラー二項意味論（二項コアと同等）。
const elemScalar = (op, u, v) => {
  if (op === "%%" || op === "%/%") return rModDiv(op, u, v, () => {});
  if (
    op === "^" &&
    ((typeof u === "boolean" ? Number(u) : u) === 1 ||
      (typeof v === "boolean" ? Number(v) : v) === 0)
  )
    return 1;
  if (isNA(u) || isNA(v)) return NA;
  if (["+", "-", "*", "/", "^"].includes(op))
    return baseBinary(op, Number(u), Number(v), "r");
  if (op === "&") return Boolean(u && v);
  if (op === "|") return Boolean(u || v);
  if (typeof u === "string" || typeof v === "string") {
    const toChar = (w) =>
      typeof w === "boolean"
        ? w
          ? "TRUE"
          : "FALSE"
        : typeof w === "number"
          ? formatRNum(w)
          : String(w);
    return baseBinary(op, toChar(u), toChar(v), "r");
  }
  return baseBinary(op, u, v, "r");
};
const matMulValues = (fail, a, b) => {
  // CONV-R6-XSEM：リスト・データフレーム・NULL の被演算子は実 R
  // 4.3.3 の実測どおりこの文言で停止する（従来は長さ不一致の
  // "non-conformable arguments" や一括拒否の文言に化けていた）。
  if (
    a === null ||
    b === null ||
    isList(a) ||
    isList(b) ||
    a?.kind === "data.frame" ||
    b?.kind === "data.frame"
  )
    fail("requires numeric/complex matrix/vector arguments");
  const aM = isMat(a),
    bM = isMat(b);
  const av = vec(a),
    bv = vec(b);
  if (av.some((v) => typeof v === "string") || bv.some((v) => typeof v === "string"))
    fail("requires numeric/complex matrix/vector arguments");
  let nr, nk, nc, aAt, bAt, outDn;
  if (aM && bM) {
    if (a.dim[1] !== b.dim[0]) fail("non-conformable arguments");
    [nr, nk, nc] = [a.dim[0], a.dim[1], b.dim[1]];
    aAt = (i, k) => av[k * nr + i];
    bAt = (k, j) => bv[j * nk + k];
    outDn = [matDimnames(a)[0], matDimnames(b)[1]];
  } else if (aM) {
    // ベクトルは列ベクトルとして扱う（実 R の %*% 意味論）。
    if (a.dim[1] !== bv.length) fail("non-conformable arguments");
    [nr, nk, nc] = [a.dim[0], a.dim[1], 1];
    aAt = (i, k) => av[k * nr + i];
    bAt = (k) => bv[k];
    outDn = [matDimnames(a)[0], null];
  } else if (bM) {
    // ベクトルは行ベクトルとして扱う。
    if (av.length !== b.dim[0]) fail("non-conformable arguments");
    [nr, nk, nc] = [1, b.dim[0], b.dim[1]];
    aAt = (i, k) => av[k];
    bAt = (k, j) => bv[j * nk + k];
    outDn = [null, matDimnames(b)[1]];
  } else {
    if (av.length !== bv.length) fail("non-conformable arguments");
    [nr, nk, nc] = [1, av.length, 1];
    aAt = (i, k) => av[k];
    bAt = (k) => bv[k];
    outDn = [null, null];
  }
  const out = new Array(nr * nc);
  for (let j = 0; j < nc; j++)
    for (let i = 0; i < nr; i++) {
      let sum = 0,
        miss = false;
      for (let k = 0; k < nk; k++) {
        const u = aAt(i, k),
          v = bAt(k, j);
        if (isNA(u) || isNA(v)) {
          miss = true;
          break;
        }
        sum += Number(u) * Number(v);
      }
      out[j * nr + i] = miss ? NA : sum;
    }
  return matOf(out, [nr, nc], outDn[0] || outDn[1] ? outDn : null);
};
const outerValues = (fail, x, y, op) => {
  // CONV-R6-XSEM：リスト・データフレームの被演算子は実 R 4.3.3 の
  // 実測どおりこの文言で停止する（%o% の場合）。
  if (isList(x) || isList(y) || x?.kind === "data.frame" || y?.kind === "data.frame")
    fail("requires numeric/complex matrix/vector arguments");
  const xv = vec(x),
    yv = vec(y);
  if (
    ["+", "-", "*", "/", "^", "%%", "%/%"].includes(op) &&
    (xv.some((v) => typeof v === "string") || yv.some((v) => typeof v === "string"))
  )
    fail("non-numeric argument to binary operator");
  const out = new Array(xv.length * yv.length);
  for (let j = 0; j < yv.length; j++)
    for (let i = 0; i < xv.length; i++)
      out[j * xv.length + i] = elemScalar(op, xv[i], yv[j]);
  const dn = [
    namesOf(x) ?? (isMat(x) ? matDimnames(x)[0] : null),
    namesOf(y) ?? (isMat(y) ? matDimnames(y)[0] : null),
  ];
  return matOf(out, [xv.length, yv.length], dn[0] || dn[1] ? dn : null);
};
const kroneckerValues = (fail, a, b, op, makeDimnames = false) => {
  // CONV-R6-XSEM：リスト・データフレームの被演算子は実 R 4.3.3 の
  // 実測どおりこの文言で停止する（%x% の場合）。
  if (isList(a) || isList(b) || a?.kind === "data.frame" || b?.kind === "data.frame")
    fail("requires numeric/complex matrix/vector arguments");
  const aM = isMat(a),
    bM = isMat(b);
  const aDim = aM ? a.dim : [vec(a).length, 1];
  const bDim = bM ? b.dim : [vec(b).length, 1];
  const av = vec(a),
    bv = vec(b);
  if (
    ["+", "-", "*", "/", "^", "%%", "%/%"].includes(op) &&
    (av.some((v) => typeof v === "string") || bv.some((v) => typeof v === "string"))
  )
    fail("non-numeric argument to binary operator");
  const [ar, ac] = aDim,
    [br, bc] = bDim;
  const nr = ar * br,
    nc = ac * bc;
  const out = new Array(nr * nc);
  for (let j = 0; j < nc; j++)
    for (let i = 0; i < nr; i++) {
      const aj = Math.floor(j / bc),
        bj = j % bc,
        ai = Math.floor(i / br),
        bi = i % br;
      out[j * nr + i] = elemScalar(op, av[aj * ar + ai], bv[bj * br + bi]);
    }
  // dimnames は make.dimnames=TRUE のときだけ、":" 結合で合成する
  // （実 R 4.3.3 実測：既定では両側にあっても付かない。片側だけの
  // 次元は相手側が "" として結合される）。
  let dn = null;
  if (makeDimnames) {
    const combine = (da, db, la, lb) => {
      if (!da && !db) return null;
      const A = da ?? Array(la).fill(""),
        B = db ?? Array(lb).fill("");
      return Array.from(
        { length: A.length * B.length },
        (_, i) => `${A[Math.floor(i / B.length)]}:${B[i % B.length]}`,
      );
    };
    const rows = combine(matDimnames(a)[0], matDimnames(b)[0], ar, br);
    const cols = combine(matDimnames(a)[1], matDimnames(b)[1], ac, bc);
    if (rows || cols) dn = [rows, cols];
  }
  // ベクトル同士では実 R は1次元配列を返すが、値モデルでは平坦な
  // ベクトルとして返す（項目の caution で開示）。
  if (!aM && !bM) return out;
  return matOf(out, [nr, nc], dn);
};
// 高度モード B4：高度差分ハンドラへ渡す道具一式（SPEC 第4章の H）。
const H = {
  vec, flat, isNA, isNaNVal, isMissing, withNames, namesOf, coerce, show,
  unknown, isUnknown, formatRNum, dfNrow, NA, NA_CX, isCxNA, NA_CH, isChNA, truth, subset,
  isMat, matOf, matDimnames, elemScalar, matMulValues, outerValues,
  kroneckerValues,
  isList, listOf, listNames, isCxEl, cxOf, isCxVec, formatCx, classOf,
  attrOf, attrsOf,
  valueEls, matchKeysOf, strictKeyOf, listScalarEls,
};
export const definition = {
  id: "r",
  name: "R",
  extensions: [".R", ".r", ".txt"],
  syntax: { name: "R base", caseSensitive: true, lineComment: "#" },
  reference,
  templates: [
    {
      id: "r-vectors",
      title: "ベクトルと欠損値の集計",
      code: "x <- c(10, 20, NA, 40)\nprint(mean(x))\nprint(mean(x, na.rm = TRUE))\nprint(x * 2)\nprint(is.na(x))",
      intro:
        "NAは実行時の未確定値とは異なる欠損値です。meanのna.rmで扱いを比べます。",
      refs: ["c", "mean", "is.na", "print"],
    },
    {
      id: "r-frame",
      title: "データフレームを更新する",
      code: 'df <- data.frame(name = c("A", "B", "C"), score = c(50, 80, 95))\ndf$bonus <- df$score + 5\nprint(df)\nprint(mean(df$bonus))\nprint(df[1, ])',
      intro:
        "data.frameの列を$で参照し、ベクトル演算で新しい列を追加します。添字は1始まりです。",
      refs: ["data.frame", "mean", "print"],
    },
    {
      id: "r-loop",
      title: "分岐と繰り返し",
      code: 'total <- 0\nfor (i in 1:5) {\n    total <- total + i\n}\nif (total > 10) {\n    print("大きい")\n} else {\n    print("小さい")\n}\nprint(total)',
      intro:
        "forは開始時点のベクトルを順番に処理します。最後にiは5のまま残ります。",
      refs: ["for", "if", "print"],
    },
  ],
  glossary: [
    ["ベクトル", "同じ基本型の値を順に並べたオブジェクトです。"],
    [
      "添字",
      "ベクトルやデータフレームの要素の位置を指定する番号や条件です。Rでは1から始まり、負の数はその位置の要素の除外を表します。",
    ],
    ["データフレーム", "同じ行数の列をまとめた表です。"],
    ["NA", "欠損値。FALSEでも実行時の未確定値でもありません。"],
    ["リサイクル", "長さの短いベクトルを繰り返して演算に用いる規則です。"],
    [
      "未確定（値）",
      "実行時に決まる値のことです。このアプリでは値を仮定して作らず、未確定のまま扱って、到達可能な分岐をすべて表示します。",
    ],
  ],
  model: {
    kind: "json",
    title: "モデルオブジェクト",
    hint: "variablesにベクトル・データフレームの初期値、filesにCSVを表すモデルデータを指定できます。",
    defaults: {
      variables: {},
      files: {
        "model.csv": {
          kind: "data.frame",
          columns: { x: [1, 2, 3], y: [4, 5, 6] },
        },
      },
    },
  },
  semantics: {
    description:
      "base Rの数値・logical・characterベクトル、NA、データフレーム、1始まりの添字、リサイクルをモデル化します。",
    // CONV-R5-RJS：実働と矛盾していたため是正。複素数演算と rownames の
    // 取得・構築時指定は動作する（いずれも実測）。未対応なのは因子・S3/S4・
    // パッケージ・raw・integer 型である。
    // バッチ53 XDATA 是正（XD9-03）：ユーザ定義関数は実行器が無条件に
    // 未対応停止する（ref:r:function も unsupported）ため、旧文面
    // 「高度モードでのみ対応」は事実と真逆であり是正した。
    support:
      "因子、S3/S4、パッケージ、raw、integer型は未対応です（数値はすべて倍精度で扱います）。ユーザ定義関数（function による定義）は未対応です。乱数とreadlineは未確定値として扱います。",
    sources: [
      {
        title: "R公式 Arithmetic",
        url: "https://stat.ethz.ch/R-manual/R-devel/library/base/html/Arithmetic.html",
      },
      {
        title: "R公式 添字",
        url: "https://stat.ethz.ch/R-manual/R-devel/library/base/html/Extract.html",
      },
      {
        title: "R公式 制御フロー",
        url: "https://stat.ethz.ch/R-manual/R-devel/library/base/html/Control.html",
      },
    ],
  },
  // B13-R（R7-247）：共有 scanScript は識別子トークンしか照合しないため、
  // 演算子・添字の参照項目（%%／%/%／:／[／[[／$／%in%）が「使用中の
  // 項目」に解決されなかった。R 側でトークンを補完する（演算子トークン
  // は k を持たず、文字列リテラル中の同形文字列と区別できる）。
  // A4-R-D06-1：照合対象を実効カタログ（基礎＋高度差分 part1〜part10）に
  // 広げる。あわせて、scanScript が名前を "." で分割して照合する方式では
  // トークナイザが1トークンで返すドット付き名前（data.frame／is.na 等）が
  // 永遠に一致しないため、ドット付き項目名は id トークンとの完全一致でも
  // 照合する。高度演算子（*／+／<- 等）もトークンで補完し、$<-／[<- は
  // 同一行に $／[ と <- が現れる形で検出する（トークナイザは $<- を
  // 1トークンにしない）。返した名前のうち実効カタログに無いものは
  // app.js 側の解決で落ちるため、簡易モードで高度名が残ることはない。
  scan: (code) => {
    const found = scanScript(code, SCAN_REFS_R, "r");
    try {
      const toks = tokenize(code, "r");
      const idTokens = new Set(
        toks.filter((t) => t.k === "id").map((t) => t.v),
      );
      for (const name of SCAN_DOTTED_R)
        if (idTokens.has(name) && !found.includes(name)) found.push(name);
      const OPS = [
        "%%", "%/%", "%in%", ":", "[[", "[", "$",
        "*", "+", "-", "/", "^", "<", "<=", "==", ">", ">=", "!=",
        "!", "&", "&&", "|", "||", "<-", "(",
      ];
      const present = new Set(
        toks.filter((t) => !t.k && OPS.includes(t.v)).map((t) => t.v),
      );
      // "=" は名前付き引数（呼出の括弧内）でも現れるため、代入として
      // 現れる括弧深度0のものだけを "=" 項目の使用として数える。
      let depth = 0;
      for (const t of toks) {
        if (t.k) continue;
        if (t.v === "(") depth++;
        else if (t.v === ")") depth--;
        else if (t.v === "=" && depth === 0) present.add("=");
      }
      if (present.has("=") && !found.includes("=")) found.push("=");
      for (const op of OPS)
        if (present.has(op) && !found.includes(op)) found.push(op);
      const byLine = new Map();
      for (const t of toks) {
        if (t.k) continue;
        if (!byLine.has(t.line)) byLine.set(t.line, new Set());
        byLine.get(t.line).add(t.v);
      }
      for (const lineToks of byLine.values()) {
        if (lineToks.has("<-") && lineToks.has("$") && !found.includes("$<-"))
          found.push("$<-");
        if (lineToks.has("<-") && lineToks.has("[") && !found.includes("[<-"))
          found.push("[<-");
      }
    } catch {
      // トークナイズできないコードでは scanScript の結果をそのまま返す。
    }
    return found;
  },
  async simulate(code, model, limits) {
    // R31-N13（script系モデル分）：モデル形状の入口検証。モデル自体が
    // オブジェクトでない場合はモデルを、variables／files の型違いは
    // 項目名を名指して停止する（従来はモデル null で「null /
    // undefined のプロパティは参照できません」という汎用文言に
    // なっていた）。variables／files の欠落は空の初期状態として
    // 受理する（実行側にフォールバックがあるため）。
    const isModelObject = (v) =>
      !!v && typeof v === "object" && !Array.isArray(v);
    const modelFailure = (message) => ({
      paths: [],
      error: { line: 1, message, category: "モデルエラー" },
      truncated: false,
      limits: { ...LIMITS, ...limits },
    });
    if (!isModelObject(model))
      return modelFailure("モデルはオブジェクト（JSON）で指定してください");
    if (model.variables !== undefined && !isModelObject(model.variables))
      return modelFailure("モデルvariablesはオブジェクトで指定してください");
    if (model.files !== undefined && !isModelObject(model.files))
      return modelFailure("モデルfilesはオブジェクトで指定してください");
    // RG-372（R33-F01C-N1）：files の各値の形状も入口で検証する
    // （RG-362 で確立したファイル系モデル要素の水準に揃える）。値は
    // CSV 文字列か data.frame オブジェクト（kind が "data.frame" で
    // columns が列名→配列のオブジェクト）のどちらかでなければならず、
    // それ以外（数値・配列・真偽・null・kind 違い・columns 欠落／
    // 非配列の列等）は項目名を名指すモデルエラーで停止する。従来は
    // 未検証のまま read.csv へ渡り、数値 42 や c(1, 2) が data.frame
    // のふりをして結果になっていた（黙った誤値）。
    if (model.files !== undefined) {
      for (const [fname, fval] of Object.entries(model.files)) {
        if (typeof fval === "string") continue;
        if (!isModelObject(fval))
          return modelFailure(
            `モデルfiles["${fname}"]はdata.frameオブジェクトまたはCSV文字列で指定してください`,
          );
        if (fval.kind !== "data.frame")
          return modelFailure(
            `モデルfiles["${fname}"].kindは"data.frame"で指定してください`,
          );
        if (!isModelObject(fval.columns))
          return modelFailure(
            `モデルfiles["${fname}"].columnsはオブジェクトで指定してください`,
          );
        for (const [cname, cval] of Object.entries(fval.columns))
          if (!Array.isArray(cval))
            return modelFailure(
              `モデルfiles["${fname}"].columns["${cname}"]は配列で指定してください`,
            );
        if (fval.rowNames !== undefined && !Array.isArray(fval.rowNames))
          return modelFailure(
            `モデルfiles["${fname}"].rowNamesは配列で指定してください`,
          );
      }
    }
    // RG-14: the shared parser cannot represent `function` expressions and
    // otherwise reports false causes (a parameter NameError, or a missing
    // ")"). Detect the keyword on R tokens and stop honestly, naming it.
    try {
      const ft = tokenize(code, "r").find(
        (t) => t.k === "id" && t.v === "function",
      );
      if (ft)
        return {
          paths: [],
          error: {
            line: ft.line,
            message:
              "この構文は説明に対応していません：ユーザ関数定義（function）",
            category: "未対応",
          },
          truncated: false,
          limits: { ...LIMITS, ...limits },
        };
    } catch {
      // Tokenizer errors are reported by simulateScript itself.
    }
    const result = simulateScript(
      code,
      model,
      {
        dialect: "r",
        constants: {TRUE:true,FALSE:false,NULL:null,T:true,F:false},
        copyOnAssign: true,
        truth,
        literal(v, a) {
          if (a.raw?.endsWith("L"))
            unsupported(
              "integer型リテラル（数値型を使用してください）",
              a.line,
            );
          // EXP3-Y1：虚数リテラル（2.5i）は長さ1の複素数ベクトル。
          if (a.raw && /i$/.test(a.raw)) {
            const out = [cxOf(0, Number(a.raw.slice(0, -1)))];
            out.ctype = "complex";
            return out;
          }
          return v;
        },
        read(a, s, api) {
          // RG-14: a function definition is unsupported, by that name.
          if (a.k === "call" && a.target?.k === "var" && a.target.name === "function")
            unsupported("ユーザ関数定義（function）", a.line);
          // A4-R-D06-2：定数（TRUE／FALSE／NULL／T／F／NA／NaN／Inf）の
          // 裸の参照も参照項目として trace refs へ登録する。TRUE 等は
          // 共有基盤の constants で解決され従来は refs に残らなかった。
          // T／F は利用者変数として束縛されている場合は定数参照ではない
          // ため、変数として存在する名前は対象にしない。
          if (
            a.k === "var" &&
            ["TRUE", "FALSE", "NULL", "T", "F", "NA", "NaN", "Inf"].includes(
              a.name,
            ) &&
            !Object.hasOwn(s.vars, a.name)
          )
            (s.pendingRefs ??= []).push(a.name);
          if (
            a.k === "var" &&
            FUNCTION_NAMES.has(a.name) &&
            !Object.hasOwn(s.vars, a.name)
          )
            unsupported(
              `関数名 ${a.name} を値として使う形（apply系の関数名引数など）`,
              a.line,
            );
          if (a.k === "unary" && ["-", "+", "!"].includes(a.op)) {
            // A4-R-D06-2：単項演算子も参照項目として登録する。
            (s.pendingRefs ??= []).push(a.op);
            let x = api.read(a.arg, s);
            // XPATH-R10-3 是正（バッチ53）：未確定値をそのまま返すと
            // !(a > 10) が (a > 10) 自身と同一視され真理値が反転せず、
            // -a == a が恒真に化ける。共有基盤の単項演算と同じく
            // op 付きシンボリック木として返す（conditions.js が
            // ! の反転と - の線形化を解釈できる）。
            if (isUnknown(x))
              return {
                handled: true,
                value: {
                  ...unknown(a.op + formatValue(x)),
                  op: a.op === "!" ? "!" : a.op,
                  a: x,
                },
              };
            // CONV-R6-XSEM：単項演算子の非原子被演算子は実 R 4.3.3 の
            // 実測どおり停止させる。従来は vec() の平坦化でリストが
            // NaN／FALSE へ、NULL が長さ0ベクトルへ無言で化けていた。
            // 文言は演算子で決まる（! は "invalid argument type"、
            // - / + は "invalid argument to unary operator"）。
            // 統合時訂正（バッチ48）：文字列への - / + も実 R 4.3.3 の
            // 実測で "invalid argument to unary operator" と確定した
            // ため、従来の "non-numeric argument to unary operator"
            // （二項演算の文言の流用）から是正した。
            // CONV-R7-RJS：空リストへの ! は実 R 4.3.3 では
            // logical(0) を返す（as.logical(list()) が logical(0) の
            // ため）。要素のあるリストは従来どおり停止する。- / +
            // は空リストでも実 R どおり停止（下の分岐のまま）。
            if (a.op === "!" && isList(x) && x.items.length === 0)
              return { handled: true, value: [] };
            if (x === null || isList(x))
              api.fail(
                a.op === "!"
                  ? "invalid argument type"
                  : "invalid argument to unary operator",
                a,
              );
            const mapUnaryVec = (vecIn) => {
              if (vecIn.some((v) => typeof v === "string"))
                api.fail(
                  a.op === "!"
                    ? "invalid argument type"
                    : "invalid argument to unary operator",
                  a,
                );
              return vecIn.map((v) =>
                isNA(v) || (a.op === "!" && isNaNVal(v))
                  ? NA
                  : isCxEl(v)
                    ? a.op === "!"
                      ? Number.isNaN(v.re) || Number.isNaN(v.im)
                        ? NA
                        : !(v.re !== 0 || v.im !== 0)
                      : a.op === "-"
                        ? cxOf(-v.re, -v.im)
                        : v
                    : a.op === "!"
                      ? !Boolean(v)
                      : a.op === "-"
                        ? -Number(v)
                        : Number(v),
              );
            };
            if (x?.kind === "data.frame") {
              // 実 R の Ops.data.frame どおり列ごとに適用する
              // （従来は列を平坦化した素のベクトルを返していた）。
              // 文字列列への - / + は実測で原子ベクトルとは異なる
              // "invalid argument to unary operator" になる。
              // CONV-R8-R：ただし単項 ! は二項の比較・論理グループと
              // 同じく行列を返す（実 R 4.3.3 実測：class(!df) は
              // c("matrix","array")）。- / + はデータフレームのまま。
              const columns = {};
              for (const [name, col] of Object.entries(x.columns)) {
                if (
                  a.op !== "!" &&
                  vec(col).some((v) => typeof v === "string")
                )
                  api.fail("invalid argument to unary operator", a);
                const m = mapUnaryVec(vec(col));
                if (isCxVec(col) && a.op !== "!") m.ctype = "complex";
                columns[name] = m;
              }
              if (a.op === "!") {
                const cnames = Object.keys(columns);
                const nr = cnames.length
                  ? (columns[cnames[0]]?.length ?? 0)
                  : dfNrow(x);
                return {
                  handled: true,
                  value: matOf(
                    cnames.flatMap((n) => [...columns[n]]),
                    [nr, cnames.length],
                    [
                      x.rowNames ? x.rowNames.map((v) => String(v)) : null,
                      cnames,
                    ],
                  ),
                };
              }
              return {
                handled: true,
                value: {
                  kind: "data.frame",
                  columns,
                  ...(x.rowNames ? { rowNames: x.rowNames } : {}),
                },
              };
            }
            const mapped = mapUnaryVec(vec(x));
            // EXP3-Y1：複素数ベクトルへの単項 +/- は複素数のまま。
            if (isCxVec(x) && a.op !== "!") mapped.ctype = "complex";
            return {
              handled: true,
              // EXP2-X5：行列への単項演算は dim／dimnames を保持する。
              value: isMat(x)
                ? matOf(mapped, x.dim, matDimnames(x))
                : withNames(mapped, namesOf(x)),
            };
          }
          if (a.k === "binary" && (a.op === "&&" || a.op === "||")) {
            // A4-R-D06-2：&& / || も参照項目として登録する（binary フックを
            // 通らない経路のため、ここで登録する）。
            (s.pendingRefs ??= []).push(a.op);
            // && / || は ?Logic により数値を論理値へ強制する。条件の
            // truth も実 R の asLogical で強制するが（CONV-R5-XSEM）、
            // 三値論理と長さ規則が条件と異なるため、ここでは
            // logicOperand で先に評価する。共有基盤の短絡評価は
            // semantics.truth（条件用）を使うため、ここで先に評価する。
            // 左辺が未確定なら従来経路（基盤側）に委ねる。
            let x = api.read(a.a, s);
            if (isUnknown(x)) return null;
            const lx = logicOperand(x, a.line, "x", a.op);
            if (a.op === "&&" && lx === false)
              return { handled: true, value: false };
            if (a.op === "||" && lx === true)
              return { handled: true, value: true };
            let y = api.read(a.b, s);
            if (isUnknown(y))
              return { handled: true, value: derivedUnknown("論理演算の結果による", x, y) };
            const ly = logicOperand(y, a.line, "y", a.op);
            if (a.op === "&&") {
              if (lx === false || ly === false)
                return { handled: true, value: false };
              if (isNA(lx) || isNA(ly)) return { handled: true, value: NA };
              return { handled: true, value: true };
            }
            if (lx === true || ly === true)
              return { handled: true, value: true };
            if (isNA(lx) || isNA(ly)) return { handled: true, value: NA };
            return { handled: true, value: false };
          }
          // CONV-R8-R：..n（n は数字）は ... の要素参照専用の名前で、
          // 通常の変数としては読み書きできない（実 R 4.3.3 実測：
          // ..1 の参照・代入とも "..1 used in an incorrect context,
          // no ... to look in"、..0 は "indexing '...' with
          // non-positive index 0"）。アプリはユーザ関数／... を
          // 扱わないため、あらゆる文脈でこの停止が実 R と一致する。
          if (a.k === "var" && /^\.\.\d+$/.test(a.name)) {
            if (a.name === "..0")
              api.fail("indexing '...' with non-positive index 0", a);
            api.fail(
              `${a.name} used in an incorrect context, no ... to look in`,
              a,
            );
          }
          if (a.k === "var" && a.name === "NA")
            return { handled: true, value: NA };
          if (a.k === "var" && a.name === "NaN")
            return { handled: true, value: NaN };
          if (a.k === "var" && a.name === "Inf")
            return { handled: true, value: Infinity };
          // E6：組み込み定数（pi／letters／LETTERS／month.abb／month.name／
          // p.adjust.methods と型付き NA）。get／exists 用の baseObject 表
          // には以前から載っていたが、裸の名前は未定義名で停止していた。
          // 利用者変数が同名で束縛されていればそちらが優先される（実 R の
          // スコープ規則どおり）。型付き NA は型なし NA へ写像する。
          if (
            a.k === "var" &&
            (advancedConstants.has(a.name) || advancedNAConstants.has(a.name)) &&
            !Object.hasOwn(s.vars, a.name)
          ) {
            (s.pendingRefs ??= []).push(a.name);
            if (advancedNAConstants.has(a.name))
              // バッチ75（R-PMATCH-R32-01）：NA_complex_ だけは複素数型の
              // NA センチネルで解決する（prettyNum の複素フィールド幅の
              // ため。他の型付き NA は従来どおり型なし NA へ写像する）。
              // バッチ76（F1-R-PMATCH-02）：NA_character_ も文字型の NA
              // センチネルで解決する（c() の型階層で character が
              // complex に勝つことを表現するため。用途は NA_CX と同じく
              // 型強制と prettyNum の経路判定に限る）。
              return {
                handled: true,
                value:
                  a.name === "NA_complex_"
                    ? NA_CX
                    : a.name === "NA_character_"
                      ? NA_CH
                      : NA,
              };
            return { handled: true, value: advancedConstants.get(a.name)() };
          }
          if (a.k === "member") {
            // B13-R（R7-247）：$ は参照項目として trace refs へ登録する
            // （共有基盤の pendingRefs 経路。JS 種の member 参照と同方式）。
            (s.pendingRefs ??= []).push("$");
            let x = api.read(a.target, s);
            if (isUnknown(x)) return null;
            // R27-N25（読み取り側）：$ が有効なのは再帰的オブジェクト
            // （リスト類・データフレーム）と NULL だけ（?Extract）。
            // 原子ベクトルへの $ は実 R では読み取りも
            // "$ operator is invalid for atomic vectors" エラー。
            // 従来はデータフレーム以外が共有基盤のレコード参照へ落ち、
            // 存在しないフィールドの汎用文言や、書き込みで作られた
            // 幽霊フィールドの捏造値を返していた。
            if (x === null) return { handled: true, value: null };
            if (
              x?.kind !== "data.frame" &&
              (Array.isArray(x) ||
                isNA(x) ||
                typeof x !== "object")
            )
              api.fail("$ operator is invalid for atomic vectors", a);
            if (x?.kind === "data.frame") {
              if (Object.hasOwn(x.columns, a.name))
                return { handled: true, value: x.columns[a.name] };
              // R-02 / RA-42：$ は部分一致を行う（?Extract：x$name は
              // x[["name", exact = FALSE]] と等価）。完全一致が無く、
              // 接頭辞として一意に定まる列が1つだけある場合にその列を
              // 返す。候補が複数ある場合と無い場合は NULL。
              // 代入側（$<-）では部分一致を行わない（write 側は完全一致）。
              if (a.name) {
                const matches = Object.keys(x.columns).filter((k) =>
                  k.startsWith(a.name),
                );
                if (matches.length === 1)
                  return { handled: true, value: x.columns[matches[0]] };
              }
              return { handled: true, value: null };
            }
            // EXP3-Y1：リストへの $ はデータフレームと同じく完全一致→
            // 一意な部分一致→NULL の順で解決する（?Extract）。
            if (isList(x)) {
              const nm = listNames(x);
              if (nm && a.name) {
                const at = nm.indexOf(a.name);
                if (at >= 0) return { handled: true, value: x.items[at] };
                const matches = nm
                  .map((n, i) => [n, i])
                  .filter(
                    ([n]) => typeof n === "string" && n.startsWith(a.name),
                  );
                if (matches.length === 1)
                  return { handled: true, value: x.items[matches[0][1]] };
              }
              return { handled: true, value: null };
            }
          }
          if (a.k === "index") {
            // B13-R（R7-247）：[ / [[ も参照項目として trace refs へ登録。
            (s.pendingRefs ??= []).push(a.double ? "[[" : "[");
            let x = api.read(a.target, s),
              indexes = a.indexes.map((i) => (i ? api.read(i, s) : undefined));
            if (isUnknown(x) || indexes.some(isUnknown))
              return { handled: true, value: derivedUnknown("実行時の添字による", x, ...indexes) };
            // CONV-R3-RJS：括弧内の名前付き引数（パーサが indexNames に
            // 保持）。名前付きスロットは添字ではないため、スロット位置
            // は保ったまま値を namedIdx へ退避し、その位置は「添字なし」
            // （undefined）として扱う。[[ の位置添字の列は posIndexes。
            // exact（[[）／drop（[）の解釈は各分岐で行う。
            const idxNames = a.indexNames ?? null;
            const rawIndexes = indexes;
            let namedIdx = null;
            if (idxNames) {
              namedIdx = {};
              indexes = indexes.map((v, k) => {
                const nm = idxNames[k];
                if (nm) {
                  namedIdx[nm] = v;
                  return undefined;
                }
                return v;
              });
            }
            const posIndexes = idxNames
              ? indexes.filter((_, k) => !idxNames[k])
              : indexes;
            // CONV-R3-RJS：df の [[ では exact 以外の名前付き引数
            // （drop を含む）がスロット順の位置添字として扱われる
            // （実 R 4.3.3 実測：df[[1, foo=2]] は df[[1, 2]]、
            // df[[1, drop=FALSE]] は j=FALSE としてエラーになる）。
            const dfIdx = idxNames
              ? a.indexes
                  .map((_, k) => rawIndexes[k])
                  .filter((_, k) => idxNames[k] !== "exact")
              : indexes;
            // CONV-R3-RJS：原始 [ （ベクトル／リスト／行列）では
            // drop 以外の名前付き引数の値がそのまま位置添字として
            // 扱われる（実 R 4.3.3 実測：m[1, foo=2] は m[1, 2]、
            // m[1, exact=FALSE] は j=FALSE として列なしになる）。
            // primIndexes はその実効添字列。df では扱いが異なり
            // （drop 以外は unused argument）、posIndexes を使う。
            const primIndexes = [];
            if (idxNames)
              a.indexes.forEach((_, k) => {
                if (idxNames[k] !== "drop") primIndexes.push(rawIndexes[k]);
              });
            else primIndexes.push(...indexes);
            // CONV-R3-RJS：[[ の exact フラグ。値が FALSE／0 のときだけ
            // 前方一致を有効にする（実 R 4.3.3：exact=1 は真として扱う）。
            let exactFlag = true;
            if (a.double && namedIdx && Object.hasOwn(namedIdx, "exact")) {
              const ev = vec(namedIdx.exact);
              exactFlag = !(
                ev.length === 1 &&
                (ev[0] === false || ev[0] === 0)
              );
            }
            // CONV-R3-RJS：[[ で exact／drop 以外の名前付き引数があれば
            // true（対象ごとの扱いは分岐側：df は警告して無視、行列は
            // 次の位置添字として扱い、リスト／ベクトルはエラー）。
            const hasBadNamed =
              namedIdx !== null &&
              Object.keys(namedIdx).some(
                (n) => n !== "exact" && n !== "drop",
              );
            // R24-N8（読み取り形）：空添字 x[] は x 自体を返す（?Extract）。
            // パーサの indexes の null 項目は「添字なし」（x[,] 等）。
            // 従来は vec() 経由でスカラーや NULL の表現が変わり得たため、
            // 空添字は対象そのものを返す形に是正する。
            const emptySubRead =
              a.indexes.length === 0 || a.indexes.every((i) => i === null);
            if (!a.double && emptySubRead) {
              if (a.indexes.length > (x?.kind === "data.frame" ? 2 : 1))
                api.fail("incorrect number of dimensions", a);
              return { handled: true, value: structuredClone(x) };
            }
            // CONV-R8-R：NULL への添字付けは、添字の種類・内容に
            // よらず NULL を返す（実 R 4.3.3 実測：NULL[1]、
            // NULL["a"]、NULL[[1]]、NULL[NULL] のいずれも NULL）。
            // 従来は vec(NULL) 経由で NA ベクトルを捏造していた。
            if (x === null) return { handled: true, value: null };
            if (
              !a.double &&
              x?.kind !== "data.frame" &&
              !isMat(x) &&
              primIndexes.length > 1
            )
              api.fail("incorrect number of dimensions", a);
            // CONV-R3-RJS：行列の [ で実効添字が3つ以上なら実 R
            // どおり次元数エラー（従来は黙って1添字目だけ使った）。
            if (!a.double && isMat(x) && primIndexes.length > 2)
              api.fail("incorrect number of dimensions", a);
            // EXP2-X5：行列の2添字読み取り m[i, j]。drop=TRUE が既定で、
            // 片方の選択が長さ1ならベクトル（残る次元の dimnames が名前）、
            // 両方長さ1なら要素そのもの（実 R の ?Extract 意味論。添字の
            // 解決規則はベクトルの subset と同じ流儀に、範囲外は実 R の
            // 行列添字どおり "subscript out of bounds" で停止する）。
            if (!a.double && isMat(x) && primIndexes.length === 2) {
              const [nr, nc] = x.dim;
              const [rn, cn] = matDimnames(x);
              const resolveDim = (idxVal, size, dnames) => {
                if (idxVal === undefined)
                  return {
                    pos: Array.from({ length: size }, (_, i) => i),
                    names: dnames ? [...dnames] : null,
                  };
                const idxArr = vec(idxVal);
                if (!idxArr.length)
                  return { pos: [], names: dnames ? [] : null };
                if (idxArr.every((v) => typeof v === "boolean" || isNA(v))) {
                  // 実 R：次元より長い論理添字はエラー
                  if (idxArr.length > size)
                    api.fail("(subscript) logical subscript too long", a);
                  const pos = [],
                    names = dnames ? [] : null;
                  const total = Math.max(size, idxArr.length);
                  for (let i = 0; i < total; i++) {
                    const flag = idxArr[i % idxArr.length];
                    if (isNA(flag)) {
                      pos.push(-1);
                      if (names) names.push(NA);
                    } else if (flag) {
                      if (i < size) {
                        pos.push(i);
                        if (names) names.push(dnames ? dnames[i] : null);
                      } else {
                        pos.push(-1);
                        if (names) names.push(NA);
                      }
                    }
                  }
                  return { pos, names };
                }
                if (idxArr.some((v) => typeof v === "string")) {
                  if (!dnames) api.fail("subscript out of bounds", a);
                  const pos = [],
                    names = [];
                  for (const nm of idxArr) {
                    if (typeof nm !== "string")
                      api.fail("subscript out of bounds", a);
                    const at = dnames.indexOf(nm);
                    if (at < 0) api.fail("subscript out of bounds", a);
                    pos.push(at);
                    names.push(nm);
                  }
                  return { pos, names };
                }
                if (idxArr.some((v) => !isNA(v) && typeof v !== "number"))
                  api.fail("subscript out of bounds", a);
                const hasNeg = idxArr.some(
                  (v) => typeof v === "number" && v < 0,
                );
                const hasPos = idxArr.some(
                  (v) => typeof v === "number" && v > 0,
                );
                if (hasNeg && (hasPos || idxArr.some(isNA)))
                  api.fail("only 0's may be mixed with negative subscripts", a);
                if (hasNeg) {
                  const omit = new Set(
                    idxArr
                      .filter((v) => typeof v === "number" && v < 0)
                      .map((v) => -Math.trunc(v)),
                  );
                  const pos = [],
                    names = dnames ? [] : null;
                  for (let i = 1; i <= size; i++)
                    if (!omit.has(i)) {
                      pos.push(i - 1);
                      if (names) names.push(dnames[i - 1]);
                    }
                  return { pos, names };
                }
                const pos = [],
                  names = dnames ? [] : null;
                for (const v of idxArr) {
                  if (isNA(v)) {
                    pos.push(-1);
                    if (names) names.push(NA);
                    continue;
                  }
                  const t = Math.trunc(v);
                  if (t === 0) continue;
                  if (t > size) api.fail("subscript out of bounds", a);
                  pos.push(t - 1);
                  if (names) names.push(dnames[t - 1]);
                }
                return { pos, names };
              };
              const rows = resolveDim(primIndexes[0], nr, rn);
              const cols = resolveDim(primIndexes[1], nc, cn);
              const flat = [];
              for (const c of cols.pos)
                for (const r of rows.pos)
                  flat.push(r < 0 || c < 0 ? NA : x[c * nr + r]);
              // CONV-R3-RJS：drop=FALSE（明示）のときは1行／1列／1要素
              // でも行列のまま返す（実 R 4.3.3 実測）。
              if (namedIdx !== null && Object.hasOwn(namedIdx, "drop")) {
                const dv = vec(namedIdx.drop)[0];
                if (
                  !(dv === true || (typeof dv === "number" && dv !== 0))
                ) {
                  const outRn2 = rows.names?.length ? rows.names : null;
                  const outCn2 = cols.names?.length ? cols.names : null;
                  return {
                    handled: true,
                    value: matOf(
                      flat,
                      [rows.pos.length, cols.pos.length],
                      outRn2 || outCn2 ? [outRn2, outCn2] : null,
                    ),
                  };
                }
              }
              if (rows.pos.length === 1 && cols.pos.length === 1)
                return { handled: true, value: flat[0] };
              if (rows.pos.length === 1)
                return { handled: true, value: withNames(flat, cols.names) };
              if (cols.pos.length === 1)
                return { handled: true, value: withNames(flat, rows.names) };
              const outRn = rows.names?.length ? rows.names : null;
              const outCn = cols.names?.length ? cols.names : null;
              return {
                handled: true,
                value: matOf(
                  flat,
                  [rows.pos.length, cols.pos.length],
                  outRn || outCn ? [outRn, outCn] : null,
                ),
              };
            }
            // B13-R（R7-232／237／243）：[[ の単一要素抽出（小数添字は
            // 切り捨て、負添字は末尾から数える。?Extract）。ベクトルへの
            // [[ に長さ2以上の添字ベクトルを渡すと実 R は
            // "attempt to select more than one element" で停止し、
            // データフレームでは再帰的に選択する。
            const extractSingle = (arr, key, exact = true) => {
              if (typeof key === "string") {
                const nms = namesOf(arr);
                let at = nms ? nms.indexOf(key) : -1;
                // CONV-R3-RJS：exact=FALSE のときは $ と同じ前方一致
                // （候補が一意な場合のみ。実 R 4.3.3 の [[ の規則）。
                if (at < 0 && !exact && nms) {
                  const cand = nms
                    .map((n, i) => [n, i])
                    .filter(
                      ([n]) => typeof n === "string" && n.startsWith(key),
                    );
                  if (cand.length === 1) at = cand[0][1];
                }
                if (at < 0) api.fail("subscript out of bounds", a);
                return arr[at];
              }
              if (typeof key === "boolean") key = Number(key);
              if (typeof key !== "number" || isNA(key) || Number.isNaN(key))
                api.fail("subscript out of bounds", a);
              const i = Math.trunc(key);
              // EXP3-Y1：ベクトルの [[ も 0／負は実 R 4.3.3 の文言で停止
              if (i === 0)
                api.fail(
                  "attempt to select less than one element in get1index <real>",
                  a,
                );
              if (i < 0)
                api.fail("invalid negative subscript in get1index <real>", a);
              const pos = i;
              if (pos < 1 || pos > arr.length)
                api.fail("subscript out of bounds", a);
              return arr[pos - 1];
            };
            // CONV-R3-RJS：[[ の再帰抽出（キー列を順に適用する）。df／
            // リストの文字キーの不一致は実 R 4.3.3 どおり NULL を返す
            // （原子ベクトルは extractSingle が "subscript out of
            // bounds" で停止する）。exact=FALSE のとき文字キーは前方
            // 一致（候補が一意な場合のみ）で解決する。再帰の途中で
            // 不一致になった場合は従来どおり範囲外で停止する。
            const dblExtract = (start, keys) => {
              let cur = start;
              for (let t = 0; t < keys.length; t++) {
                const key = keys[t],
                  last = t === keys.length - 1;
                if (cur?.kind === "data.frame") {
                  let colKey;
                  if (typeof key === "string") {
                    if (Object.hasOwn(cur.columns, key)) colKey = key;
                    else if (!exactFlag) {
                      const cand = Object.keys(cur.columns).filter((n) =>
                        n.startsWith(key),
                      );
                      if (cand.length === 1) colKey = cand[0];
                    }
                    if (colKey === undefined) {
                      if (last) return null;
                      api.fail("subscript out of bounds", a);
                    }
                  } else if (
                    typeof key === "number" ||
                    typeof key === "boolean"
                  ) {
                    colKey =
                      Object.keys(cur.columns)[Math.trunc(Number(key)) - 1];
                    if (colKey === undefined)
                      api.fail("subscript out of bounds", a);
                  } else api.fail("subscript out of bounds", a);
                  cur = cur.columns[colKey];
                } else if (isList(cur)) {
                  if (typeof key === "string") {
                    const nm = listNames(cur);
                    let at = nm ? nm.indexOf(key) : -1;
                    if (at < 0 && !exactFlag && nm) {
                      const cand = nm
                        .map((n, i) => [n, i])
                        .filter(
                          ([n]) =>
                            typeof n === "string" && n.startsWith(key),
                        );
                      if (cand.length === 1) at = cand[0][1];
                    }
                    if (at < 0) {
                      if (last) return null;
                      api.fail("subscript out of bounds", a);
                    }
                    cur = cur.items[at];
                  } else
                    cur = extractListSingle(cur, key, (m) => api.fail(m, a));
                } else if (Array.isArray(cur))
                  cur = extractSingle(cur, key, exactFlag);
                else if (cur === null || cur === undefined)
                  api.fail("subscript out of bounds", a);
                else if (
                  !(
                    key === true ||
                    (typeof key === "number" && Math.trunc(key) === 1)
                  )
                )
                  // スカラーへの [[ は添字 1 のみ値自身を返す。
                  api.fail("subscript out of bounds", a);
              }
              return cur;
            };
            // CONV-R3-RJS：行列の [[i, j]] 用の単一添字の解決（実 R
            // 4.3.3 の get1index の文言で停止する）。
            const resolveGet1 = (key, size, dnames) => {
              if (typeof key === "boolean") key = Number(key);
              if (typeof key === "string") {
                let at = dnames ? dnames.indexOf(key) : -1;
                // CONV-R4-RJS：exact=FALSE のときは次元名も前方一致
                // （候補が一意な場合のみ）で解決する。実 R 4.3.3 実測：
                // m[[1, "alp", exact=FALSE]] は列 "alpha" に一致し、
                // 候補が複数ある場合と一致が無い場合は
                // "subscript out of bounds" で停止する（ベクトルの
                // extractSingle と同じ規則）。
                if (at < 0 && !exactFlag && dnames) {
                  const cand = dnames
                    .map((n, i) => [n, i])
                    .filter(
                      ([n]) => typeof n === "string" && n.startsWith(key),
                    );
                  if (cand.length === 1) at = cand[0][1];
                }
                if (at < 0) api.fail("subscript out of bounds", a);
                return at;
              }
              if (
                typeof key !== "number" ||
                isNA(key) ||
                Number.isNaN(key)
              )
                api.fail("subscript out of bounds", a);
              const t = Math.trunc(key);
              if (t === 0)
                api.fail(
                  "attempt to select less than one element in get1index <real>",
                  a,
                );
              if (t < 0)
                api.fail(
                  "invalid negative subscript in get1index <real>",
                  a,
                );
              if (t > size) api.fail("subscript out of bounds", a);
              return t - 1;
            };
            // B13-R（R7-237）：行数の正本を行名として実体化する。列が
            // 0本になる選択でも行数が残る（実 R の row.names 属性相当）。
            const effectiveRowNames = (df) =>
              Array.isArray(df.rowNames)
                ? [...df.rowNames]
                : Array.from({ length: dfNrow(df) }, (_, i) => String(i + 1));
            // B13-R（R7-243）：データフレームの列選択。logical 添字は
            // 列数へ再利用され、負添字は除外、0 は無視される
            // （?Extract の列添字規則）。従来は TRUE を数値 1 とみなし
            // 先頭列しか選ばず、FALSE／負／0 混在を一律エラーにしていた。
            const selectColKeys = (keys, idxVal) => {
              if (idxVal === undefined) return keys;
              if (idxVal === null) return [];
              const els = vec(idxVal);
              if (els.some((e) => typeof e === "string"))
                return els.map((e) => {
                  if (typeof e === "string") {
                    if (!keys.includes(e))
                      api.fail("undefined columns selected", a);
                    return e;
                  }
                  if (typeof e === "number" || typeof e === "boolean") {
                    const k = keys[Math.trunc(Number(e)) - 1];
                    if (!k) api.fail("undefined columns selected", a);
                    return k;
                  }
                  api.fail("undefined columns selected", a);
                });
              if (
                els.length &&
                els.every((e) => typeof e === "boolean" || isNA(e))
              ) {
                const out = [];
                for (let i = 0; i < keys.length; i++) {
                  const f = els[i % els.length];
                  if (isNA(f)) api.fail("undefined columns selected", a);
                  if (f) out.push(keys[i]);
                }
                if (
                  els.length > keys.length &&
                  els.slice(keys.length).some((f) => f === true)
                )
                  api.fail("undefined columns selected", a);
                return out;
              }
              if (els.some((e) => isNA(e) || isNaNVal(e)))
                api.fail("undefined columns selected", a);
              const nums = els.map((e) => Math.trunc(Number(e)));
              const pos = nums.some((n) => n > 0),
                neg = nums.some((n) => n < 0);
              if (pos && neg)
                api.fail("only 0's may be mixed with negative subscripts", a);
              if (neg) {
                const omit = new Set(nums.filter((n) => n < 0).map((n) => -n));
                return keys.filter((_, i) => !omit.has(i + 1));
              }
              const out = [];
              for (const n of nums) {
                if (n === 0) continue;
                const k = keys[n - 1];
                if (!k) api.fail("undefined columns selected", a);
                out.push(k);
              }
              return out;
            };
            // 列キーの並びを列オブジェクトへ変換する（重複選択は
            // [.data.frame どおり make.unique 相当で一意化する）。
            const colsObject = (keys, pick) => {
              const seen = new Map(),
                entries = [];
              for (const k of keys) {
                let name = k;
                if (seen.has(k)) {
                  let s = seen.get(k) + 1;
                  name = k + "." + s;
                  while (entries.some(([n]) => n === name)) name = k + "." + ++s;
                  seen.set(k, s);
                } else seen.set(k, 0);
                entries.push([name, pick(k)]);
              }
              return Object.fromEntries(entries);
            };
            if (x?.kind === "data.frame") {
              // RG-47: [[ selects a single column as a vector, not a data.frame.
              if (a.double) {
                // CONV-R3-RJS：[[.data.frame は exact 以外の名前付き
                // 引数があると警告する（実 R 4.3.3 実測）。その値は
                // dfIdx のとおり位置添字として扱われる。
                if (
                  namedIdx &&
                  Object.keys(namedIdx).some((n) => n !== "exact")
                )
                  api.note(
                    s,
                    a,
                    "named arguments other than 'exact' are discouraged",
                    "warning",
                  );
                if (!dfIdx.length)
                  api.fail('argument "..1" is missing, with no default', a);
                const missAt = dfIdx.findIndex((v) => v === undefined);
                if (missAt >= 0)
                  api.fail(
                    `argument "..${missAt + 1}" is missing, with no default`,
                    a,
                  );
                // CONV-R3-RJS：2つ目の位置添字がある形 df[[i, j]] は
                // 実 R では (df[[j]])[[i]] と等価（j は再帰添字、3つ目
                // 以降は無視される。実 R 4.3.3 実測）。従来は一律
                // "subscript out of bounds" で停止していた。
                if (dfIdx.length >= 2) {
                  const jVec = dfIdx[1] === null ? [] : vec(dfIdx[1]);
                  if (!jVec.length)
                    api.fail("incorrect number of subscripts", a);
                  if (jVec.length === 1 && (jVec[0] === false || jVec[0] === 0))
                    api.fail(
                      "attempt to select less than one element in integerOneIndex",
                      a,
                    );
                  const col = dblExtract(x, jVec);
                  const iVec = dfIdx[0] === null ? [] : vec(dfIdx[0]);
                  if (iVec.length !== 1)
                    api.fail(
                      "attempt to select more than one element in vectorIndex",
                      a,
                    );
                  return {
                    handled: true,
                    value: dblExtract(col, [iVec[0]]),
                  };
                }
                // B13-R（R7-232）：添字ベクトルは再帰選択する。
                const idxVec = dfIdx[0] === null ? [] : vec(dfIdx[0]);
                if (!idxVec.length) api.fail("subscript out of bounds", a);
                return { handled: true, value: dblExtract(x, idxVec) };
              }
              // CONV-R3-RJS：[ では drop 以外の名前付き引数は実 R
              // どおり "unused argument" で停止する（実 R 4.3.3 実測：
              // df[1, exact=FALSE] → unused argument (exact = FALSE)）。
              if (namedIdx) {
                const bad = Object.keys(namedIdx).filter((n) => n !== "drop");
                if (bad.length) {
                  const nm = bad[0],
                    bv = vec(namedIdx[nm])[0],
                    bs =
                      bv === true
                        ? "TRUE"
                        : bv === false
                          ? "FALSE"
                          : isNA(bv)
                            ? "NA"
                            : typeof bv === "string"
                              ? `"${bv}"`
                              : String(bv);
                  api.fail(`unused argument (${nm} = ${bs})`, a);
                }
              }
              // CONV-R3-RJS：形の判定は位置添字の個数で行う（実 R
              // 4.3.3 実測：df[1, drop=FALSE] も df[drop=FALSE, 1] も
              // 位置添字が1つなので列選択の形になる）。
              if (posIndexes.length === 1) {
                const cols = selectColKeys(
                  Object.keys(x.columns),
                  posIndexes[0],
                );
                return {
                  handled: true,
                  value: {
                    kind: "data.frame",
                    columns: colsObject(cols, (k) => x.columns[k]),
                    // R28-N17＋B13-R（R7-237）：行名を実体化して引き継ぎ、
                    // 0列選択でも行数が残るようにする。
                    rowNames: effectiveRowNames(x),
                  },
                };
              }
              let colKeys =
                posIndexes[1] === undefined
                  ? Object.keys(x.columns)
                  : selectColKeys(Object.keys(x.columns), posIndexes[1]);
              let cols = colsObject(colKeys, (k) =>
                subset(x.columns[k], posIndexes[0]),
              );
              // R28-N17：行の選択では rowNames も同じ添字で選択する。
              // B13-R（R7-237）：2添字形の0列選択でも行数を保持する。
              const subRowNames = [
                ...subset(effectiveRowNames(x), posIndexes[0]),
              ];
              // CONV-R3-RJS：明示された drop の解釈（実 R 4.3.3 実測）。
              // drop=FALSE は1列選択でもデータフレームを保持する。
              // drop=TRUE（明示）で1行×複数列のときは実 R は行を
              // リストとして返す癖があるため、それに合わせる（引数
              // なしの既定の挙動は従来どおり）。
              const dropGiven =
                namedIdx !== null && Object.hasOwn(namedIdx, "drop");
              const dropVal = dropGiven ? vec(namedIdx.drop)[0] : undefined;
              const dropTruthy =
                dropVal === true ||
                (typeof dropVal === "number" && dropVal !== 0);
              if (dropGiven && !dropTruthy && colKeys.length === 1)
                return {
                  handled: true,
                  value: {
                    kind: "data.frame",
                    columns: cols,
                    rowNames: subRowNames,
                  },
                };
              if (
                dropGiven &&
                dropTruthy &&
                colKeys.length > 1 &&
                subRowNames.length === 1
              )
                return {
                  handled: true,
                  value: listOf(
                    Object.values(cols),
                    Object.keys(cols),
                  ),
                };
              return {
                handled: true,
                value:
                  colKeys.length === 1
                    ? cols[Object.keys(cols)[0]]
                    : {
                        kind: "data.frame",
                        columns: cols,
                        rowNames: subRowNames,
                      },
              };
            }
            // EXP3-Y1：リストの添字読み取り（[ は部分リスト、[[ は
            // 再帰的な単一要素抽出）。
            if (isList(x)) {
              if (a.double) {
                // CONV-R3-RJS：リストへの [[ の位置添字2つ以上と、
                // exact／drop 以外の名前付き引数は実 R 4.3.3 どおり
                // "incorrect number of subscripts"（従来は2つ目以降の
                // 添字を無言で捨てて1つ目の要素を返していた）。
                if (posIndexes.length > 1 || hasBadNamed)
                  api.fail("incorrect number of subscripts", a);
                if (!posIndexes.length || posIndexes[0] === undefined)
                  api.fail("incorrect number of subscripts", a);
                const idxVec = posIndexes[0] === null ? [] : vec(posIndexes[0]);
                if (!idxVec.length) api.fail("subscript out of bounds", a);
                return { handled: true, value: dblExtract(x, idxVec) };
              }
              if (primIndexes.length !== 1)
                api.fail("incorrect number of dimensions", a);
              return {
                handled: true,
                value: subsetList(x, primIndexes[0], (m) => api.fail(m, a)),
              };
            }
            // CONV-R3-RJS：行列の [[i, j]] は要素そのものを返す（実 R
            // 4.3.3）。従来は平坦化した先頭要素を無言で返していた。
            // 行列では exact／drop 以外の名前付き引数の値が次の位置
            // 添字として扱われる（実測：m[[1, foo=2]] は m[[1, 2]]）。
            if (a.double && isMat(x)) {
              const mIdx = [];
              let p = 0;
              a.indexes.forEach((_, k) => {
                const nm = idxNames?.[k];
                if (!nm) mIdx.push(posIndexes[p++]);
                else if (nm !== "exact" && nm !== "drop")
                  mIdx.push(namedIdx[nm]);
              });
              if (mIdx.length > 2 || mIdx.some((v) => v === undefined))
                api.fail("incorrect number of subscripts", a);
              if (mIdx.length === 2) {
                const iv = mIdx[0] === null ? [] : vec(mIdx[0]),
                  jv = mIdx[1] === null ? [] : vec(mIdx[1]);
                if (iv.length !== 1 || jv.length !== 1)
                  api.fail(
                    "attempt to select more than one element in get1index",
                    a,
                  );
                const [nr2] = x.dim;
                const [rn2, cn2] = matDimnames(x);
                const rp = resolveGet1(iv[0], x.dim[0], rn2),
                  cp = resolveGet1(jv[0], x.dim[1], cn2);
                return { handled: true, value: x[cp * nr2 + rp] };
              }
              if (mIdx.length === 1) {
                const mv = mIdx[0] === null ? [] : vec(mIdx[0]);
                if (!mv.length) api.fail("subscript out of bounds", a);
                if (mv.length > 1)
                  api.fail(
                    "attempt to select more than one element in vectorIndex",
                    a,
                  );
                return {
                  handled: true,
                  value: extractSingle(vec(x), mv[0], exactFlag),
                };
              }
              api.fail("incorrect number of subscripts", a);
            }
            if (a.double) {
              // CONV-R3-RJS：ベクトル等への [[ の位置添字2つ以上と
              // 不正な名前付き引数は "incorrect number of subscripts"
              // （従来は2つ目以降を無言で捨てていた）。
              if (posIndexes.length > 1 || hasBadNamed)
                api.fail("incorrect number of subscripts", a);
              if (!posIndexes.length || posIndexes[0] === undefined)
                api.fail("incorrect number of subscripts", a);
              const idxVec = posIndexes[0] === null ? [] : vec(posIndexes[0]);
              if (!idxVec.length) api.fail("subscript out of bounds", a);
              if (idxVec.length > 1)
                api.fail(
                  "attempt to select more than one element in vectorIndex",
                  a,
                );
              return {
                handled: true,
                value: extractSingle(vec(x), idxVec[0], exactFlag),
              };
            }
            return { handled: true, value: subset(vec(x), primIndexes[0]) };
          }
          return null;
        },
        write(a, v, s, api, node) {
          // CONV-R8-R：..n への代入も読み取りと同じ実 R 文言で停止
          // する（read フック側の注記参照）。
          if (a.k === "var" && /^\.\.\d+$/.test(a.name)) {
            if (a.name === "..0")
              api.fail("indexing '...' with non-positive index 0", node);
            api.fail(
              `${a.name} used in an incorrect context, no ... to look in`,
              node,
            );
          }
          // A4-R-D06-2：代入演算子（<-／=）と置換形（$<-／[<-）も参照項目
          // として trace refs へ登録する。
          if (node?.op === "<-" || node?.op === "=")
            (s.pendingRefs ??= []).push(node.op);
          if (a.k === "member") (s.pendingRefs ??= []).push("$<-");
          if (a.k === "index") (s.pendingRefs ??= []).push("[<-");
          // A4-R-挙動2：$<-／[<- の代入先の基底名が未定義のときは、未定義名
          // として停止する。従来は対象の読み取りが先に走り、基底名が関数名
          // と同名（例 df）だと「関数名 df を値として使う形」という真因と
          // 異なる案内になっていた。代入先は値位置ではないため、基底名が
          // 変数として存在しないことは未定義名が真因である。
          if (a.k === "member" || a.k === "index") {
            let base = a;
            while (base && (base.k === "member" || base.k === "index"))
              base = base.target;
            if (base?.k === "var" && !Object.hasOwn(s.vars, base.name))
              api.fail(`未定義の名前：${base.name}`, node);
          }
          if (a.k === "member") {
            let target = api.read(a.target, s);
            if (target?.kind === "data.frame") {
              // R27-N26：df$列 <- NULL は列の削除（?Extract：NULL の
              // 代入は対応する要素・列を削除する）。従来は長さ0の置換
              // ベクトルとして行数検証にかけられ、虚偽原因
              // "replacement has incompatible rows" で停止していた。
              // 存在しない列への NULL 代入は実 R でも無言の無操作。
              if (v === null) {
                // R28-N17：最後の列を消す前に行数を rowNames へ実体化する。
                // 実 R では行数は row.names 属性が保持するため、0列になって
                // も行数は残る。従来は行数を最初の列から導出していたため、
                // 唯一の列の削除で行数ごと失われていた。
                if (
                  Object.hasOwn(target.columns, a.name) &&
                  Object.keys(target.columns).length === 1 &&
                  !Array.isArray(target.rowNames)
                )
                  target.rowNames = Array.from(
                    { length: target.columns[a.name]?.length ?? 0 },
                    (_, i) => String(i + 1),
                  );
                delete target.columns[a.name];
                return true;
              }
              // R28-N17：行数は dfNrow（rowNames 優先）で数える。0列でも
              // 行数が残っていればそれが正本になり、行数不一致の列追加が
              // 通らなくなる。0行×0列のときだけ追加する列が行数を決める。
              // B13-R（R7-246）：行数が確定している0行表は「未設定」と
              // 混同しない。0行への列代入は実 R どおり
              // "replacement has N row(s), data has 0" で停止する。
              const hasRowInfo =
                Array.isArray(target.rowNames) ||
                Object.keys(target.columns).length > 0;
              let n = hasRowInfo ? dfNrow(target) : vec(v).length,
                values = vec(v);
              if (n === 0 && hasRowInfo) {
                if (!values.length) {
                  target.columns[a.name] = [];
                  return true;
                }
                api.fail(
                  `replacement has ${values.length} row${values.length === 1 ? "" : "s"}, data has 0`,
                  node,
                );
              }
              if (!values.length || n % values.length)
                api.fail("replacement has incompatible rows", node);
              target.columns[a.name] = Array.from({ length: n }, (_, i) =>
                structuredClone(values[i % values.length]),
              );
              return true;
            }
            // EXP3-Y1：リストへの $ 代入（完全一致のみ。NULL の代入は
            // 要素の削除、新規名は末尾への追加）。
            if (isList(target)) {
              const nm = listNames(target)
                ? [...listNames(target)]
                : target.items.map(() => "");
              const at = a.name ? nm.indexOf(a.name) : -1;
              if (v === null) {
                if (at >= 0) {
                  target.items.splice(at, 1);
                  nm.splice(at, 1);
                  target.names = nm;
                }
                return true;
              }
              if (at >= 0) target.items[at] = structuredClone(v);
              else {
                target.items.push(structuredClone(v));
                nm.push(a.name);
              }
              target.names = nm;
              return true;
            }
            // R27-N25（書き込み側）：原子ベクトルへの $ 代入は実 R では
            // "$ operator is invalid for atomic vectors" エラー。従来は
            // 共有基盤のレコード書き込みへ落ち、ベクトルの内部表現に
            // 見えないフィールドを作って読み戻しで捏造値を返していた。
            // 未確定値・NULL・レコード（リスト相当）は従来経路に委ねる
            // （NULL への書き込みは共有基盤が名前を挙げて停止する）。
            if (
              !isUnknown(target) &&
              target !== null &&
              target !== undefined &&
              (Array.isArray(target) ||
                isNA(target) ||
                typeof target !== "object")
            )
              api.fail("$ operator is invalid for atomic vectors", node);
          }
          if (a.k === "index") {
            let target = api.read(a.target, s);
            // CONV-R3-RJS：括弧内の名前付き引数つきの添字代入は対応
            // しない（[[ では実 R 4.3.3 も "[[]] improper number of
            // subscripts" で停止する）。またリストへの [[ の位置添字
            // 2つ以上も実 R どおり同文言で停止する。従来はいずれも
            // 名前付き／余分な添字を無言で無視し、別の位置へ書いて
            // いた（例：l[[1, 2]] <- 9 が l[[1]] 全体を置換）。
            if (a.indexNames && target?.kind !== "data.frame") {
              if (a.double)
                api.fail("[[ ]] improper number of subscripts", node);
              api.fail("この添字代入は未対応です", node);
            }
            if (a.double && a.indexes.length > 1 && isList(target))
              api.fail("[[ ]] improper number of subscripts", node);
            // R24-N8：空添字への代入 x[] <- v は全要素への代入（?Extract
            // の代入意味論）。従来は添字が空のため idx が空ベクトルになり
            // 代入ループが空転して、エラーもなく黙って無効化されていた。
            const emptySubWrite =
              a.indexes.length === 0 || a.indexes.every((i) => i === null);
            if (emptySubWrite) {
              // EXP3-Y1：リストへの空添字代入は全要素の置換（NULL は
              // 全要素の削除）。
              if (isList(target)) {
                if (v === null) {
                  target.items = [];
                  if (target.names) target.names = [];
                  return true;
                }
                const repl = isList(v) ? v.items : vec(v);
                if (!repl.length)
                  api.fail("replacement has length zero", node);
                for (let i = 0; i < target.items.length; i++)
                  target.items[i] = structuredClone(repl[i % repl.length]);
                return true;
              }
              let values = vec(v);
              if (!values.length)
                api.fail("replacement has length zero", node);
              if (target?.kind === "data.frame") {
                if (a.indexes.length > 2)
                  api.fail("incorrect number of dimensions", node);
                for (const col of Object.values(target.columns))
                  for (let i = 0; i < col.length; i++)
                    col[i] = structuredClone(values[i % values.length]);
                return true;
              }
              if (a.indexes.length > 1)
                api.fail("incorrect number of dimensions", node);
              if (Array.isArray(target)) {
                for (let i = 0; i < target.length; i++)
                  target[i] = structuredClone(values[i % values.length]);
                return true;
              }
              if (
                target !== null &&
                target !== undefined &&
                (typeof target !== "object" || isNA(target)) &&
                a.target.k === "var"
              ) {
                // 長さ1ベクトル（スカラー表現）の全要素はその値自体。
                s.vars[a.target.name] = structuredClone(values[0]);
                return true;
              }
              api.fail("この添字代入は未対応です", node);
            }
            if (target?.kind === "data.frame")
              api.fail(
                "データフレームへの添字代入は未対応です。$で列を指定してください",
                node,
              );
            // EXP3-Y1：リストへの添字代入（[[<- は単一要素、[<- は
            // 選択位置の一括置換。NULL の代入は要素の削除、範囲外の
            // 位置は NULL で埋めて拡張する。実 R の ?Extract の規則）。
            if (isList(target)) {
              const failHere = (m) => api.fail(m, node);
              if (a.double) {
                const keyVec = vec(api.read(a.indexes[0], s));
                // キーベクトルは再帰下降（途中の要素が無ければリストを
                // 生成する）。
                const descend = (lst, keys) => {
                  let key = keys[0];
                  if (typeof key === "boolean") key = Number(key);
                  const last = keys.length === 1;
                  const nm = listNames(lst);
                  let at = -1;
                  if (typeof key === "string") {
                    at = nm ? nm.indexOf(key) : -1;
                    if (last) {
                      if (v === null) {
                        if (at >= 0) {
                          lst.items.splice(at, 1);
                          nm.splice(at, 1);
                        }
                        return;
                      }
                      if (at >= 0) lst.items[at] = structuredClone(v);
                      else {
                        const names = nm ?? lst.items.map(() => "");
                        lst.items.push(structuredClone(v));
                        names.push(key);
                        lst.names = names;
                      }
                      return;
                    }
                  } else {
                    if (typeof key !== "number" || isNA(key) || Number.isNaN(key))
                      failHere("subscript out of bounds");
                    const pos = Math.trunc(key);
                    if (pos <= 0)
                      failHere(
                        "attempt to select less than one element in OneIndex <real>",
                      );
                    at = pos - 1;
                    if (last) {
                      if (v === null) {
                        if (at < lst.items.length) {
                          lst.items.splice(at, 1);
                          listNames(lst)?.splice(at, 1);
                        }
                        return;
                      }
                      while (lst.items.length < at) {
                        lst.items.push(null);
                        if (listNames(lst)) lst.names.push("");
                      }
                      if (lst.items.length === at) {
                        lst.items.push(structuredClone(v));
                        if (listNames(lst)) lst.names.push("");
                      } else lst.items[at] = structuredClone(v);
                      return;
                    }
                  }
                  // 途中キーの解決（無ければ空リストを生成）
                  let child =
                    at >= 0 && at < lst.items.length ? lst.items[at] : undefined;
                  if (child === undefined || child === null) {
                    child = listOf([]);
                    if (at >= 0 && at < lst.items.length) lst.items[at] = child;
                    else {
                      const names = listNames(lst);
                      while (lst.items.length < at) {
                        lst.items.push(null);
                        if (names) names.push("");
                      }
                      lst.items.push(child);
                      if (names)
                        names.push(typeof key === "string" ? key : "");
                      else if (typeof key === "string")
                        lst.names = lst.items.map((_, i) =>
                          i === lst.items.length - 1 ? key : "",
                        );
                    }
                  }
                  if (!isList(child))
                    failHere("この添字代入は未対応です");
                  descend(child, keys.slice(1));
                };
                descend(target, keyVec);
                return true;
              }
              if (a.indexes.length !== 1)
                api.fail("incorrect number of dimensions", node);
              const idxVal =
                a.indexes[0] === null ? undefined : api.read(a.indexes[0], s);
              if (idxVal === null) return true;
              // 実 R ではリストへの NA だけの添字代入は無言で何も
              // しない（実測）。NA が混ざる場合はベクトルと同じ文言。
              const els = vec(idxVal);
              if (els.some(isNA)) {
                if (els.every(isNA)) return true;
                failHere("NAs are not allowed in subscripted assignments");
              }
              // 選択位置（0始まり）と、文字添字で新規追加される名前。
              let positions = [];
              if (els.some((e) => typeof e === "string")) {
                const nm = (target.names ??= target.items.map(() => ""));
                for (const e of els) {
                  if (typeof e !== "string")
                    failHere("この添字代入は未対応です");
                  let at = nm.indexOf(e);
                  if (at < 0) {
                    target.items.push(null);
                    nm.push(e);
                    at = target.items.length - 1;
                  }
                  positions.push(at);
                }
              } else if (
                els.length &&
                els.every((e) => typeof e === "boolean")
              ) {
                const total = Math.max(target.items.length, els.length);
                for (let i = 0; i < total; i++)
                  if (els[i % els.length]) positions.push(i);
              } else {
                const nums = els.map((e) => Math.trunc(Number(e)));
                const hasPos = nums.some((n) => n > 0),
                  hasNeg = nums.some((n) => n < 0);
                if (hasPos && hasNeg)
                  failHere("only 0's may be mixed with negative subscripts");
                if (hasNeg) {
                  const omit = new Set(
                    nums.filter((n) => n < 0).map((n) => -n),
                  );
                  for (let i = 0; i < target.items.length; i++)
                    if (!omit.has(i + 1)) positions.push(i);
                } else
                  positions = nums.filter((n) => n !== 0).map((n) => n - 1);
              }
              if (v === null) {
                // NULL の代入は選択要素の削除（後ろから消す）。
                const del = [...new Set(positions)].sort((p, q) => q - p);
                for (const p of del) {
                  if (p < target.items.length) {
                    target.items.splice(p, 1);
                    listNames(target)?.splice(p, 1);
                  }
                }
                return true;
              }
              const repl = isList(v) ? v.items : vec(v);
              if (!repl.length) failHere("replacement has length zero");
              if (
                positions.length > 1 &&
                repl.length > 1 &&
                positions.length % repl.length !== 0
              )
                api.note(
                  s,
                  node,
                  "number of items to replace is not a multiple of replacement length",
                  "warning",
                );
              positions.forEach((p, i) => {
                while (target.items.length < p) {
                  target.items.push(null);
                  if (listNames(target)) target.names.push("");
                }
                const val = structuredClone(repl[i % repl.length]);
                if (target.items.length === p) {
                  target.items.push(val);
                  if (listNames(target)) target.names.push("");
                } else target.items[p] = val;
              });
              return true;
            }
            let idx;
            if (isMat(target) && a.indexes.length === 2) {
              // EXP2-X5：行列の2添字代入 m[i, j] <- v。位置は列優先の
              // 平坦位置へ変換し、この先の共通処理（全体の型強制・
              // リサイクル警告）を使う。添字の対応範囲は既存のベクトル
              // 代入と同じく正の整数と空添字のみとし、範囲外は実 R の
              // 行列代入どおり "subscript out of bounds" で停止する。
              const dimPos = (idxNode, size) => {
                if (idxNode === null)
                  return Array.from({ length: size }, (_, i) => i + 1);
                const iv = vec(api.read(idxNode, s));
                if (iv.some((i) => !Number.isInteger(i) || i < 1))
                  api.fail("この添字代入は未対応です", node);
                if (iv.some((i) => i > size))
                  api.fail("subscript out of bounds", node);
                return iv;
              };
              const rowsW = dimPos(a.indexes[0], target.dim[0]);
              const colsW = dimPos(a.indexes[1], target.dim[1]);
              idx = [];
              for (const c of colsW)
                for (const r of rowsW) idx.push((c - 1) * target.dim[0] + r);
              if (!idx.length)
                api.fail("この添字代入は未対応です", node);
            } else {
              if (a.indexes.length > 1)
                api.fail("incorrect number of dimensions", node);
              idx = vec(api.read(a.indexes[0], s));
              if (idx.some((i) => !Number.isInteger(i) || i < 1))
                api.fail("この添字代入は未対応です", node);
            }
            let values = vec(v);
            if (!values.length) api.fail("replacement has length zero", node);
            // B13-R（R7-234）：要素代入はベクトル全体を共通型へ変換する
            // （型階層 logical < numeric < character。?Extract の代入
            // 意味論）。従来は代入した要素だけが新しい型になり、型の
            // 混在した不正なベクトルが残っていた。あわせて、名前付き
            // ベクトルの拡張では新しい位置の名前を "" で埋めて名前の
            // 長さを値と一致させ、置換長の余りは警告として記録する。
            const rankOf = (el) =>
              isNA(el) || el === null
                ? 0
                : typeof el === "string"
                  ? 3
                  : typeof el === "number"
                    ? 2
                    : 1;
            const convertTo = (el, rank) => {
              if (isNA(el) || el === null) return el;
              if (rank === 3)
                return typeof el === "boolean"
                  ? el
                    ? "TRUE"
                    : "FALSE"
                  : typeof el === "number"
                    ? formatRNum(el)
                    : el;
              if (rank === 2)
                return typeof el === "boolean" ? Number(el) : el;
              return el;
            };
            if (!Array.isArray(target)) {
              // 長さ1のスカラーへの [1] 代入は値そのものの置換として扱う。
              if (
                target === null ||
                target === undefined ||
                (typeof target === "object" && !isNA(target)) ||
                idx.length !== 1 ||
                idx[0] !== 1 ||
                a.target.k !== "var"
              )
                api.fail("この添字代入は未対応です", node);
              const rank = Math.max(rankOf(target), ...values.map(rankOf));
              s.vars[a.target.name] = convertTo(values[0], rank);
              return true;
            }
            if (idx.length % values.length)
              api.note(
                s,
                node,
                "number of items to replace is not a multiple of replacement length",
                "warning",
              );
            const rank = Math.max(
              0,
              ...target.map(rankOf),
              ...values.map(rankOf),
            );
            for (let i = 0; i < target.length; i++)
              target[i] = convertTo(target[i], rank);
            const convValues = values.map((el) => convertTo(el, rank));
            let namesArr = namesOf(target) ? [...namesOf(target)] : null;
            if (namesArr)
              while (namesArr.length < target.length) namesArr.push("");
            idx.forEach((index, j) => {
              while (target.length < index) {
                target.push(NA);
                if (namesArr) namesArr.push("");
              }
              target[index - 1] = convValues[j % convValues.length];
            });
            if (namesArr) target.names = namesArr;
            return true;
          }
          return false;
        },
        binary(op, a, b, node, s, api) {
          // B13-R（R7-247）：演算子も参照項目として trace refs へ登録する。
          // A4-R-D06-2：基礎演算子（%% 等）だけが登録され、高度演算子
          // （*／+／^／比較／&／| 等）が登録されない非対称を解消し、
          // 参照項目のある二項演算子は全て登録する。
          if (
            [
              "%%", "%/%", ":", "%in%",
              "*", "+", "-", "/", "^",
              "<", "<=", "==", ">", ">=", "!=",
              "&", "|",
              // EXP2-X5：行列演算子も参照項目として登録する。
              "%*%", "%o%", "%x%",
            ].includes(op)
          )
            (s.pendingRefs ??= []).push(op);
          if (isUnknown(a) || isUnknown(b)) return baseBinary(op, a, b, "r");
          // RG-70（R19-N6）：データフレームへの二項演算は列ごとの要素演算として
          // 評価する。レコード（リスト相当）への演算は実 R どおりエラーにし、
          // 数値化できない値を NaN／単一 FALSE に合成しない。
          const isDF = (v) => v?.kind === "data.frame";
          const isRec = (v) =>
            v !== null &&
            typeof v === "object" &&
            !Array.isArray(v) &&
            v.kind !== "data.frame" &&
            !isNA(v);
          // CONV-R5-RJS：比較演算子でリストが被演算子の場合は、この
          // ブロック（データフレーム列演算／レコード拒否）へ入れず、
          // 後段のリスト強制（共通型への要素単位の強制）へ通す。両辺
          // リストの比較も後段で "comparison of these types is not
          // implemented" として停止させる。
          const listCmpPassthrough =
            ["==", "!=", "<", ">", "<=", ">="].includes(op) &&
            !isDF(a) &&
            !isDF(b) &&
            (isList(a) || isList(b));
          // CONV-R6-XSEM：%in% / : / %*% / %o% / %x% はリスト被演算子
          // でも後段の専用ハンドラが実 R の意味論・文言を持つため、
          // 一括拒否をすり抜けさせる（%in% は要素へ展開して照合、
          // : は "NA/NaN argument"、行列演算子は "requires numeric/
          // complex matrix/vector arguments" で停止する）。
          const listOpPassthrough =
            ["%in%", ":", "%*%", "%o%", "%x%"].includes(op) &&
            !isDF(a) &&
            !isDF(b) &&
            (isList(a) || isList(b));
          if (
            (isDF(a) || isDF(b) || isRec(a) || isRec(b)) &&
            !listCmpPassthrough &&
            !listOpPassthrough
          ) {
            if (isRec(a) || isRec(b)) {
              // CONV-R6-XSEM：& / | の非原子被演算子は実 R 4.3.3 の
              // 実測で "operations are possible only for numeric,
              // logical or complex types"（算術系の文言とは異なる）。
              if (op === "&" || op === "|")
                api.fail(
                  "operations are possible only for numeric, logical or complex types",
                  node,
                );
              api.fail("non-numeric argument to binary operator", node);
            }
            if (
              ![
                "+", "-", "*", "/", "^", "%%", "%/%",
                "==", "!=", "<", ">", "<=", ">=", "&", "|",
              ].includes(op)
            )
              api.fail(`この演算はデータフレームには対応していません：${op}`, node);
            const self = this;
            // CONV-R8-R：実 R の Ops.data.frame は算術グループ
            // （+ - * / ^ %% %/%）ではデータフレームを返すが、比較・
            // 論理グループ（== != < <= > >= & |）では行列を返す
            // （実 R 4.3.3 実測：class(df == 1) は c("matrix","array")、
            // is.data.frame は FALSE）。列ごとの計算結果を、グループに
            // 応じた形へ組み立てる。
            const dfShapeResult = (colsObj, srcDf) => {
              if (
                ["==", "!=", "<", ">", "<=", ">=", "&", "|"].includes(op)
              ) {
                const cnames = Object.keys(colsObj);
                const nr = cnames.length
                  ? (colsObj[cnames[0]]?.length ?? 0)
                  : dfNrow(srcDf);
                return matOf(
                  cnames.flatMap((n) => [...colsObj[n]]),
                  [nr, cnames.length],
                  [
                    srcDf.rowNames
                      ? srcDf.rowNames.map((v) => String(v))
                      : null,
                    cnames,
                  ],
                );
              }
              return {
                kind: "data.frame",
                columns: colsObj,
                ...(srcDf.rowNames ? { rowNames: srcDf.rowNames } : {}),
              };
            };
            const applyCols = (d, other, flip) => {
              const nrow = dfNrow(d);
              if (
                Array.isArray(other) &&
                other.length !== 1 &&
                other.length !== nrow &&
                nrow % other.length !== 0
              )
                api.fail(
                  "データフレームに対するベクトルの長さが合いません（列の長さと同じか、1つだけ指定してください）",
                  node,
                );
              return dfShapeResult(
                Object.fromEntries(
                  Object.entries(d.columns).map(([name, col]) => [
                    name,
                    flip
                      ? self.binary(op, other, col, node, s, api)
                      : self.binary(op, col, other, node, s, api),
                  ]),
                ),
                d,
              );
            };
            if (isDF(a) && isDF(b)) {
              const an = Object.keys(a.columns),
                bn = Object.keys(b.columns);
              const arows = dfNrow(a),
                brows = dfNrow(b);
              if (an.length !== bn.length || arows !== brows)
                api.fail("only defined for equally-sized data frames", node);
              return dfShapeResult(
                Object.fromEntries(
                  an.map((name, i) => [
                    name,
                    self.binary(op, a.columns[name], b.columns[bn[i]], node, s, api),
                  ]),
                ),
                a,
              );
            }
            return isDF(a) ? applyCols(a, b, false) : applyCols(b, a, true);
          }
          // EXP2-X5：行列の二項演算。%*%／%o%／%x% は専用計算、
          // 要素演算は適合性（dim の一致）を検証してから平坦化した
          // 複製で通常経路へ委ね、結果へ dim／dimnames を戻す。
          // dimnames は左辺の行列を優先し、無ければ右辺から取る
          // （実 R 4.3.3 実測）。結果の長さが行列の要素数と異なる場合
          // （長いベクトルとの演算・長さ0）は実 R どおり dim が落ちる。
          if (op === "%*%" || op === "%o%" || op === "%x%") {
            const failHere = (msg) => api.fail(msg, node);
            if (op === "%*%") return matMulValues(failHere, a, b);
            if (op === "%o%") {
              // 実 R では行列を含む外積は3次元以上の配列になる。
              if (isMat(a) || isMat(b))
                api.fail(
                  "outer: 行列を含む外積は3次元以上の配列を返すため未対応です",
                  node,
                );
              return outerValues(failHere, a, b, "*");
            }
            return kroneckerValues(failHere, a, b, "*");
          }
          if (isMat(a) || isMat(b)) {
            if (
              [
                "+", "-", "*", "/", "^", "%%", "%/%",
                "==", "!=", "<", ">", "<=", ">=", "&", "|",
              ].includes(op)
            ) {
              if (
                isMat(a) &&
                isMat(b) &&
                (a.dim[0] !== b.dim[0] || a.dim[1] !== b.dim[1])
              )
                api.fail("non-conformable arrays", node);
              const res = this.binary(
                op,
                [...vec(a)],
                [...vec(b)],
                node,
                s,
                api,
              );
              const m = isMat(a) ? a : b;
              if (Array.isArray(res) && res.length === m.length) {
                const aDn = isMat(a) ? matDimnames(a) : [null, null];
                const bDn = isMat(b) ? matDimnames(b) : [null, null];
                const dn = aDn[0] || aDn[1] ? aDn : bDn;
                return matOf(res, m.dim, dn[0] || dn[1] ? dn : null);
              }
              return res;
            }
          }
          if (op === ":") {
            let from = Number(vec(a)[0]),
              to = Number(vec(b)[0]);
            if (!Number.isFinite(from) || !Number.isFinite(to))
              api.fail("NA/NaN argument", node);
            let length = Math.floor(Math.abs(to - from)) + 1;
            if (length > 10000) api.fail("ベクトル長の上限です", node);
            return Array.from(
              { length },
              (_, i) => from + (to >= from ? i : -i),
            );
          }
          if (op === "&&" || op === "||") {
            // 通常は read 側で評価済み。直接呼ばれた場合も ?Logic の
            // 強制（数値→論理）で評価し、条件用の truth は使わない。
            const lx = logicOperand(a, node.line, "x", op),
              ly = logicOperand(b, node.line, "y", op);
            if (op === "&&") {
              if (lx === false || ly === false) return false;
              if (isNA(lx) || isNA(ly)) return NA;
              return true;
            }
            if (lx === true || ly === true) return true;
            if (isNA(lx) || isNA(ly)) return NA;
            return false;
          }
          // CONV-R5-RJS：比較演算子（== != < <= > >=）の相手がリストの
          // とき、実 R 4.3.3 はリストを共通型へ要素単位で強制してから
          // 比較する（実測：list(1) == 1 は TRUE、list(1, "a") == 1 は
          // c(TRUE, NA)＋警告 "NAs introduced by coercion"、NULL 要素や
          // 長さ2以上の要素は "'list' object cannot be coerced to type
          // 'double'" で停止、両辺リストは "comparison of these types
          // is not implemented"）。従来は "non-numeric argument to
          // binary operator" で一律に停止していた。
          if (
            ["==", "!=", "<", "<=", ">", ">="].includes(op) &&
            (isList(a) || isList(b))
          ) {
            if (isList(a) && isList(b)) {
              // CONV-R7-RJS：どちらかが空リストなら実 R 4.3.3 では
              // 要素0件の比較として logical(0) を返す（実測：
              // list() == list(1)、list() < list() とも logical(0)）。
              // 要素のあるリスト同士は従来どおり未実装として停止。
              if (a.items.length === 0 || b.items.length === 0) return [];
              api.fail("comparison of these types is not implemented", node);
            }
            const listVal = isList(a) ? a : b,
              otherEls = vec(isList(a) ? b : a);
            // 強制先の型はリストでない側の型で決まる（実 R 4.3.3
            // 実測：list(1, "a") == 1 は "a" が NA になる＝数値側へ
            // 強制。list("a") == "a" は文字側へ強制され TRUE）。
            const charMode = otherEls.some((v) => typeof v === "string");
            // CONV-R6-RJS：相手が論理値だけのときはリストも論理へ
            // 強制される（実 R 4.3.3 実測：TRUE < list(1, 2) は
            // c(FALSE, FALSE)＝要素が TRUE へ強制された結果。従来は
            // 数値モードで要素が数値のまま残り c(FALSE, TRUE) に
            // なっていた）。
            const logicalMode =
              !charMode &&
              otherEls.length > 0 &&
              otherEls.every((v) => typeof v === "boolean" || isNA(v));
            const typeName = charMode
              ? "character"
              : logicalMode
                ? "logical"
                : "double";
            let warnedCmp = false;
            const naCoerced = () => {
              if (!warnedCmp) {
                warnedCmp = true;
                api.note(s, node, "NAs introduced by coercion", "warning");
              }
              return NA;
            };
            const coerced = listVal.items.map((it) => {
              if (it === null) {
                if (charMode) return "";
                api.fail(
                  `'list' object cannot be coerced to type '${typeName}'`,
                  node,
                );
              }
              if (isList(it) || it?.kind === "data.frame") return naCoerced();
              const els = vec(it);
              // CONV-R8-R：長さ0ベクトルの要素は NA になる（実 R
              // 4.3.3 実測：list(numeric(0)) == 1 は NA。文字モード
              // では NULL 要素と同じく "" になり FALSE を作る：
              // list(numeric(0)) == "a" は FALSE）。
              if (els.length === 0) return charMode ? "" : NA;
              if (els.length !== 1)
                api.fail(
                  `'list' object cannot be coerced to type '${typeName}'`,
                  node,
                );
              const el = els[0];
              if (isNA(el)) return NA;
              if (logicalMode) {
                if (isCxEl(el))
                  return Number.isNaN(el.re) || Number.isNaN(el.im)
                    ? NA
                    : el.re !== 0 || el.im !== 0;
                if (typeof el === "boolean") return el;
                if (typeof el === "number")
                  return Number.isNaN(el) ? NA : el !== 0;
                if (typeof el === "string") {
                  if (["TRUE", "True", "true", "T"].includes(el)) return true;
                  if (["FALSE", "False", "false", "F"].includes(el))
                    return false;
                  return naCoerced();
                }
                return NA;
              }
              if (charMode) {
                if (typeof el === "string") return el;
                if (typeof el === "boolean") return el ? "TRUE" : "FALSE";
                if (typeof el === "number") return formatRNum(el);
                if (isCxEl(el)) return formatCx(el);
                return NA;
              }
              if (isCxEl(el)) return el;
              if (typeof el === "number" || typeof el === "boolean") return el;
              if (typeof el === "string") {
                const num = Number(el.trim());
                if (el.trim() !== "" && !Number.isNaN(num)) return num;
                return naCoerced();
              }
              return NA;
            });
            if (isList(a)) a = coerced;
            else b = coerced;
          }
          // CONV-R8-R：%in% でリストが絡む場合は、下の要素記述子
          // （valueEls／matchKeysOf）分岐がそのまま照合する。従来は
          // ここでリストを再帰平坦化（unlist 相当）してから原子キー
          // 照合へ落としていたため、記述子分岐が影になり、ベクトル
          // 要素の展開・論理↔数値の強制・NA の由来またぎ一致という
          // 誤った照合になっていた（実 R 4.3.3 実測：c(1,2) %in%
          // list(c(1,2)) は FALSE、list(TRUE) %in% c(1,2) は FALSE、
          // list(NA) %in% NA は FALSE）。
          let x = vec(a),
            y = vec(b);
          // RG-14: %in% is a match against the whole right-hand table,
          // never NA and never a numeric-only type error.
          if (op === "%in%") {
            // CONV-R6-RJS：リストが絡む場合は要素記述子で照合する
            // （match と同じ規則。実 R 4.3.3 実測）。従来は isRec の
            // 一律停止で "non-numeric argument to binary operator" に
            // なっていた（虚偽原因の停止）。
            if (isList(a) || isList(b)) {
              const tKeys = new Set();
              for (const t of valueEls(b))
                for (const k of matchKeysOf(t.desc)) tKeys.add(k);
              return valueEls(a).map((e) =>
                matchKeysOf(e.desc).some((k) => tKeys.has(k)),
              );
            }
            if (!x.length) return [];
            const asText = [...x, ...y].some((v) => typeof v === "string");
            const hasCx = [...x, ...y].some(isCxEl);
            const key = (v) => {
              // B13-R（R7-28）：match では NA と NaN は別物として照合する
              // （公式 ?match：NA は NA に、NaN は NaN に一致し、相互には
              // 一致しない）。従来は同じ欠損キーに潰していた。
              if (isNA(v)) return "\u0000NA";
              if (isNaNVal(v)) return "\u0000NaN";
              // EXP3-Y1：複素数は実部・虚部の組で照合する（相手が
              // character のときは複素数表記へ変換される）。
              if (isCxEl(v))
                return asText ? formatCx(v) : "\u0000cx" + v.re + "," + v.im;
              if (hasCx && !asText && (typeof v === "number" || typeof v === "boolean"))
                return "\u0000cx" + Number(v) + ",0";
              if (asText)
                return typeof v === "boolean"
                  ? v
                    ? "TRUE"
                    : "FALSE"
                  : typeof v === "number"
                    ? formatRNum(v)
                    : String(v);
              return typeof v === "boolean" ? Number(v) : v;
            };
            const table = y.map(key);
            // B13-R（R7-153）：%in% の結果は名前を持たない（?match）。
            return x.map((u) => table.includes(key(u)));
          }
          if (!x.length || !y.length) {
            // B13-R（R7-253）：長さ0の相手でも、他方が型エラーになる
            // 場合は実 R どおり停止する。長さ0を理由に型検証を省略しない。
            const other = x.length ? x : y;
            if (
              ["+", "-", "*", "/", "^", "%%", "%/%"].includes(op) &&
              other.some((v) => typeof v === "string")
            )
              api.fail("non-numeric argument to binary operator", node);
            if (
              (op === "&" || op === "|") &&
              other.some((v) => typeof v === "string")
            )
              api.fail(
                "operations are possible only for numeric, logical or complex types",
                node,
              );
            return [];
          }
          // EXP3-Y1：複素数を含む要素別演算。%%／%/% と順序比較は
          // 実 R が定義しないため実 R の文言で停止し、論理演算は
          // 複素数→論理値の強制（0+0i のみ FALSE）を先に適用する。
          if (x.some(isCxEl) || y.some(isCxEl)) {
            if (op === "%%" || op === "%/%")
              api.fail("unimplemented complex operation", node);
            if (["<", "<=", ">", ">="].includes(op))
              api.fail("invalid comparison with complex values", node);
            if (op === "&" || op === "|") {
              const toLog = (w) =>
                isNA(w) ||
                (isCxEl(w) && (Number.isNaN(w.re) || Number.isNaN(w.im)))
                  ? NA
                  : isCxEl(w)
                    ? w.re !== 0 || w.im !== 0
                    : w;
              x = x.map(toLog);
              y = y.map(toLog);
            } else if (["+", "-", "*", "/", "^", "==", "!="].includes(op)) {
              const toCx = (w) =>
                isCxEl(w)
                  ? w
                  : typeof w === "boolean"
                    ? { re: Number(w), im: 0 }
                    : { re: w, im: 0 };
              let length = Math.max(x.length, y.length);
              if (length % Math.min(x.length, y.length))
                api.note(
                  s,
                  node,
                  "長いベクトルの長さが短いベクトルの長さの整数倍ではありません",
                  "warning",
                );
              const out = Array.from({ length }, (_, i) => {
                const u = x[i % x.length],
                  v = y[i % y.length];
                if (typeof u === "string" || typeof v === "string")
                  api.fail("non-numeric argument to binary operator", node);
                const p = isNA(u) ? null : toCx(u),
                  q = isNA(v) ? null : toCx(v);
                // ?Arithmetic の例外：1 ^ y と y ^ 0 は欠損でも 1。
                if (
                  op === "^" &&
                  ((p && p.re === 1 && p.im === 0) ||
                    (q && q.re === 0 && q.im === 0))
                )
                  return cxOf(1, 0);
                if (!p || !q) return NA;
                switch (op) {
                  case "+":
                    return cxOf(p.re + q.re, p.im + q.im);
                  case "-":
                    return cxOf(p.re - q.re, p.im - q.im);
                  case "*":
                    return cxOf(
                      p.re * q.re - p.im * q.im,
                      p.re * q.im + p.im * q.re,
                    );
                  case "/": {
                    // Smith のアルゴリズム（桁あふれを避ける割り算）。
                    let re, im;
                    if (Math.abs(q.re) >= Math.abs(q.im)) {
                      const r = q.im / q.re,
                        den = q.re + r * q.im;
                      re = (p.re + r * p.im) / den;
                      im = (p.im - r * p.re) / den;
                    } else {
                      const r = q.re / q.im,
                        den = q.im + r * q.re;
                      re = (p.re * r + p.im) / den;
                      im = (p.im * r - p.re) / den;
                    }
                    return cxOf(re, im);
                  }
                  case "^": {
                    if (p.re === 0 && p.im === 0) {
                      if (q.re > 0) return cxOf(0, 0);
                      return cxOf(NaN, NaN);
                    }
                    const lr = Math.log(Math.hypot(p.re, p.im)),
                      th = Math.atan2(p.im, p.re);
                    const wr = q.re * lr - q.im * th,
                      wi = q.re * th + q.im * lr;
                    const m = Math.exp(wr);
                    return cxOf(m * Math.cos(wi), m * Math.sin(wi));
                  }
                  case "==":
                    return p.re === q.re && p.im === q.im;
                  case "!=":
                    return !(p.re === q.re && p.im === q.im);
                }
              });
              const named =
                x.length === length ? x : y.length === length ? y : null;
              const res = withNames(out, named ? namesOf(named) : null);
              if (op !== "==" && op !== "!=") res.ctype = "complex";
              return res;
            }
          }
          let length = Math.max(x.length, y.length);
          if (length % Math.min(x.length, y.length))
            api.note(
              s,
              node,
              "長いベクトルの長さが短いベクトルの長さの整数倍ではありません",
              "warning",
            );
          // CONV-R1-R：%% の精度喪失警告は演算全体で 1 回だけ出す
          let modAccuracyWarn = false;
          let out = Array.from({ length }, (_, i) => {
            let u = x[i % x.length],
              v = y[i % y.length];
            // RG-14: type checks come before every shortcut (NA propagation,
            // ^ identities), exactly as real R rejects character operands.
            if (
              ["+", "-", "*", "/", "^", "%%", "%/%"].includes(op) &&
              (typeof u === "string" || typeof v === "string")
            )
              api.fail("non-numeric argument to binary operator", node);
            if (
              (op === "&" || op === "|") &&
              (typeof u === "string" || typeof v === "string")
            )
              api.fail(
                "operations are possible only for numeric, logical or complex types",
                node,
              );
            // B13-R（R7-254）：^ の恒等形（1 ^ y = 1、x ^ 0 = 1）は
            // logical の底・指数を数値化してから判定する。TRUE ^ NA は
            // 欠損伝播より先に 1 になる（公式 ?Arithmetic の例外規則）。
            if (
              op === "^" &&
              ((typeof u === "boolean" ? Number(u) : u) === 1 ||
                (typeof v === "boolean" ? Number(v) : v) === 0)
            )
              return 1;
            // RG-45: NaN is treated as missing for comparisons and logic.
            if (
              (op === "&" || op === "|") &&
              (isMissing(u) || isMissing(v)) &&
              typeof u !== "string" &&
              typeof v !== "string"
            ) {
              const tri = (w) =>
                isMissing(w) ? null : w === false || w === 0 ? false : Boolean(w);
              const tu = tri(u),
                tv = tri(v);
              if (op === "&") {
                if (tu === false || tv === false) return false;
                if (tu === null || tv === null) return NA;
                return true;
              }
              if (tu === true || tv === true) return true;
              if (tu === null || tv === null) return NA;
              return false;
            }
            if (
              op === "&" &&
              (u === false || v === false || u === 0 || v === 0)
            )
              return false;
            if (
              op === "|" &&
              ((!isNA(u) && Boolean(u)) || (!isNA(v) && Boolean(v)))
            )
              return true;
            if (
              ["==", "!=", "<", ">", "<=", ">="].includes(op) &&
              (isMissing(u) || isMissing(v))
            ) {
              // B13-R（R7-255）：相手が character のときは NaN も
              // character へ変換してから比較する（NaN == "1" は
              // "NaN" == "1" で FALSE）。NA（logical）との比較は
              // 従来どおり NA のまま。
              const nanVsChar =
                (isNaNVal(u) && typeof v === "string") ||
                (isNaNVal(v) && typeof u === "string");
              if (!nanVsChar) return NA;
            }
            if (op === "%%" || op === "%/%")
              // CONV-R1-R：欠損優先順位と無限大の扱いが汎用式と異なる
              // ため、NA の一律伝播より前に専用意味論で完結させる
              // （rModDiv のコメント参照）。
              return rModDiv(op, u, v, () => {
                modAccuracyWarn = true;
              });
            if (isNA(u) || isNA(v)) return NA;
            if (["+", "-", "*", "/", "^", "%%", "%/%"].includes(op)) {
              if (typeof u === "string" || typeof v === "string")
                api.fail("non-numeric argument to binary operator", node);
              return baseBinary(op, Number(u), Number(v), "r");
            }
            if (op === "&") return Boolean(u && v);
            if (op === "|") return Boolean(u || v);
            if (typeof u === "string" || typeof v === "string") {
              // B13-R（R7-241／255）：character への共通型変換でも数値は
              // R 表記にする（Inf を "Infinity" にしない、NaN は "NaN"）。
              const toChar = (w) =>
                typeof w === "boolean"
                  ? w
                    ? "TRUE"
                    : "FALSE"
                  : typeof w === "number"
                    ? formatRNum(w)
                    : String(w);
              u = toChar(u);
              v = toChar(v);
            }
            return baseBinary(op, u, v, "r");
          });
          if (modAccuracyWarn)
            api.note(
              s,
              node,
              "剰余計算の精度が完全に失われた可能性があります（probable complete loss of accuracy in modulus）",
              "warning",
            );
          const resultNames =
            x.length === length && namesOf(a)
              ? namesOf(a)
              : y.length === length && namesOf(b)
                ? namesOf(b)
                : null;
          return withNames(out, resultNames);
        },
        call(name, args, s, api, node) {
          // バッチ100 RR-06：quote は実 R では引数を評価しない特殊な
          // 関数で、カタログでも未対応（言語オブジェクトは値モデルで
          // 表せない）。従来は引数を先に評価するため、未定義名を含む
          // 式で「未定義の名前」という虚偽の原因で止まっていた。評価の
          // 前に未対応として正直に名指しする（deparse(quote(...)) の
          // 内側でも同じくここで止まる）。
          if (name === "quote")
            api.fail("このR関数は説明に対応していません：quote", node);
          // EXP3-Y1：list() は値モデルの一般サポートになったため、
          // EXP2-X5 の引数専用畳み込み経路は撤去した。dimnames 等の
          // list(...) 引数も通常の評価で {kind:"r-list"} 値になる。
          let vals = args.map((a) => api.read(a, s)),
            named = Object.fromEntries(
              args.flatMap((a, i) => (a.argName ? [[a.argName, vals[i]]] : [])),
            ),
            pos = vals.filter((_, i) => !args[i].argName);
          // R23-N4：必須引数（既定値のない第1引数）を欠いた呼び出しは、
          // 実 R どおり "argument "x" is missing, with no default" で
          // 停止する。欠落を undefined のまま流すと formatValue の
          // 「未設定」表示や長さ1ベクトル化で値が捏造されてしまう。
          // 対象は各関数の公式 Usage で第1引数に既定値がないもの。
          // c / cat / data.frame / sum は ... が空でも正しく、
          // readline は prompt に既定値があるため対象外。
          const REQUIRED_FIRST = {
            print: "x", length: "x", "is.na": "x",
            nrow: "x", ncol: "x", names: "x",
            rep: "x", mean: "x", median: "x", sd: "x",
            seq_len: "length.out", "read.csv": "file",
            rnorm: "n", runif: "n", sample: "x",
          };
          // B13-R（R7-26）：as.numeric()／as.character() は引数なしでも
          // 実 R では長さ0ベクトルを返す（Codex の実 R 4.2.2 実測。
          // primitive のため missing 検査の対象外）。REQUIRED_FIRST から
          // 外し、各 case で引数なしを長さ0として扱う。
          // B13-R（R7-154）：引数照合ヘルパ。名前付き引数が仮引数を
          // 完全名で埋め、残りの仮引数へ位置引数を順に割り当てる
          // （R の引数照合規則）。従来は名前付き x の次の位置引数が
          // x そのものに化けていた。
          const matchArgs = (formals) => {
            const out = {},
              used = new Set();
            args.forEach((a, i) => {
              if (
                a.argName &&
                formals.includes(a.argName) &&
                !Object.hasOwn(out, a.argName)
              ) {
                out[a.argName] = { value: vals[i], present: true };
                used.add(i);
              }
            });
            // CONV-R5-RJS：実 R の引数照合は「完全一致→部分一致（一意な
            // 前方一致）→位置照合」の順（R Language Definition 4.3.2）。
            // 従来は完全一致のみで、mean(na.r = TRUE) のような前方一致が
            // 照合されず黙って ... へ落ちていた（実 R 4.3.3 実測で確定）。
            // 曖昧な前方一致（候補が複数）は照合しない（実 R どおり
            // ...／未使用引数の扱いに委ねる）。
            args.forEach((a, i) => {
              if (!a.argName || used.has(i)) return;
              const cand = formals.filter(
                (f) => !Object.hasOwn(out, f) && f.startsWith(a.argName),
              );
              if (cand.length === 1) {
                out[cand[0]] = { value: vals[i], present: true };
                used.add(i);
              }
            });
            let fi = 0;
            args.forEach((a, i) => {
              if (a.argName || used.has(i)) return;
              while (fi < formals.length && Object.hasOwn(out, formals[fi])) fi++;
              if (fi < formals.length) {
                out[formals[fi]] = { value: vals[i], present: true };
                used.add(i);
                fi++;
              }
            });
            return out;
          };
          // CONV-R5-RJS：部分一致の付け替えは REQUIRED_FIRST 検査より
          // 先に行う（seq_len(len = 3) が「length.out が無い」と誤判定
          // されないため）。STRICT_FORMALS の定義もここへ前倒しする。
          const STRICT_FORMALS = {
            length: ["x"],
            "is.na": ["x"],
            nrow: ["x"],
            ncol: ["x"],
            names: ["x"],
            "seq_len": ["length.out"],
            sd: ["x", "na.rm"],
            readline: ["prompt"],
            rnorm: ["n", "mean", "sd"],
            runif: ["n", "min", "max"],
            sample: ["x", "size", "replace", "prob"],
          };
          if (Object.hasOwn(STRICT_FORMALS, name)) {
            const formals = STRICT_FORMALS[name];
            for (const k of Object.keys(named)) {
              if (formals.includes(k)) continue;
              const cand = formals.filter(
                (f) => !Object.hasOwn(named, f) && f.startsWith(k),
              );
              if (cand.length === 1) {
                named[cand[0]] = named[k];
                delete named[k];
              }
            }
          }
          // FIX58-R（R15-05 横断）：length／names／seq_len／is.na
          // は primitive で、実 R 4.3.3 は引数個数を先に検査する
          // （length() は "0 arguments passed to 'length' which
          // requires 1"、length(1, 2) は "2 arguments passed …"。
          // names／seq_len／is.na も実測で同形）。個数が1の形は
          // 従来どおり下の supplied／missing 判定へ委ねる。
          if (
            name === "length" ||
            name === "names" ||
            name === "seq_len" ||
            name === "is.na"
          ) {
            if (args.length !== 1)
              api.fail(
                `${args.length} arguments passed to '${name}' which requires 1`,
                node,
              );
          }
          // FIX54-R（R-R11-02）：第1引数が名前付きの未知引数だけで
          // 欠けている場合、実 R 4.3.3 の文言は関数ごとに異なる
          // （missing ではない）。length は primitive の supplied
          // argument name、nrow／ncol は closure の unused argument。
          // x が位置・名前のどちらかで渡っている場合と、引数が
          // 全く無い場合（missing のまま）は対象外。
          if (
            (name === "length" || name === "nrow" || name === "ncol") &&
            !pos.length &&
            !Object.hasOwn(named, "x")
          ) {
            const badKey = Object.keys(named).find(
              (k) => !STRICT_FORMALS[name].includes(k),
            );
            if (badKey !== undefined) {
              if (name === "length")
                api.fail(
                  `supplied argument name '${badKey}' does not match 'x'`,
                  node,
                );
              api.fail(
                `unused argument (${badKey} = ${show(named[badKey])})`,
                node,
              );
            }
          }
          // FIX54-R 兄弟（INTEG-FIX）：同形の残部。names／is.na／
          // seq_len も実 R 4.3.3 では supplied argument name エラー
          // （seq_len の仮引数名は 'length.out'。実 R 4.3.3 実測で
          // 再確認）。従来は REQUIRED_FIRST の missing が先行して
          // いた。部分一致の付け替えは上記で実施済みのため、
          // seq_len(len = 3) は length.out として受理されたまま。
          {
            const SUPPLIED_CORE = {
              names: "x",
              "is.na": "x",
              seq_len: "length.out",
            };
            if (
              Object.hasOwn(SUPPLIED_CORE, name) &&
              !pos.length &&
              !Object.hasOwn(named, SUPPLIED_CORE[name])
            ) {
              const badKey = Object.keys(named).find(
                (k) => !STRICT_FORMALS[name].includes(k),
              );
              if (badKey !== undefined)
                api.fail(
                  `supplied argument name '${badKey}' does not match '${SUPPLIED_CORE[name]}'`,
                  node,
                );
            }
          }
          if (
            Object.hasOwn(REQUIRED_FIRST, name) &&
            !pos.length &&
            !Object.hasOwn(named, REQUIRED_FIRST[name])
          )
            api.fail(
              `argument "${REQUIRED_FIRST[name]}" is missing, with no default`,
              node,
            );
          // R24-N26／N28：`...` を持たない関数の余分な引数は、実 R どおり
          // unused argument エラーとして名前・値を挙げて停止する
          // （R23-N4 の引数不足側と対称な規律）。公式 Usage の照合結果：
          //   `...` なし（厳格）：length(x)／is.na(x)／nrow(x)／ncol(x)／
          //     names(x)／seq_len(length.out)／sd(x, na.rm)／
          //     readline(prompt)／rnorm(n, mean, sd)／runif(n, min, max)／
          //     sample(x, size, replace, prob)／rep(x, times, length.out,
          //     each)（rep の名前付きは従来どおり case 側で名前を挙げる）
          //   `...` あり（従来どおり受理）：c／sum／mean(x, trim, na.rm,
          //     ...）／median(x, na.rm, ...）／as.numeric(x, ...）／
          //     as.character(x, ...）／print(x, ...）／cat(..., file, sep,
          //     fill, labels, append)／data.frame(..., row.names, ...)／
          //     read.csv(file, header, ..., ...)／seq（名前付きは case 側で
          //     名前を挙げて停止する従来規律を維持）
          // STRICT_FORMALS の定義と部分一致の付け替えは REQUIRED_FIRST
          // 検査の前（上記）で実施済み。ここでは未使用チェックのみ行う。
          if (Object.hasOwn(STRICT_FORMALS, name)) {
            const formals = STRICT_FORMALS[name];
            for (const k of Object.keys(named))
              if (!formals.includes(k))
                api.fail(`unused argument (${k} = ${show(named[k])})`, node);
            // sd の位置引数第2引数（na.rm）は従来の明示規則（名前付きで
            // 指定させる停止）が case 側にあるため、ここでは対象外。
            if (name !== "sd" && pos.length > formals.length)
              api.fail(`unused argument (${show(pos[formals.length])})`, node);
          }
          if (name === "rep" && pos.length > 4)
            api.fail(`unused argument (${show(pos[4])})`, node);
          // R26-N25：乱数系は値が未確定でも、決定的に不正な引数は実 R
          // どおり名前を挙げて停止する（?sample：size は非負、x が長さ1の
          // 数値なら正の整数で母集団は 1:x、replace=FALSE では size が
          // 母集団を超えられない。?Normal／?Uniform：n は観測数）。
          // 実装済みの乱数系は rnorm／runif／sample の3つのみで、
          // sample.int／rbinom／rpois 等は未実装として名指し停止する
          // 経路（default 節）にある。未確定の引数は判定できないため
          // 対象外とし、合法形（rnorm(0)、sample(1:3, 0)、replace=TRUE
          // での母集団超過）は従来どおり未確定値で受理する。
          // sd<0 や min>max は実 R ではエラー停止ではなく NaN＋警告の
          // 扱い（?Normal の "sd < 0" 記述）であり、prob の検証要否も
          // 公式ページだけでは確定できないため、いずれも現行維持とする。
          if (["rnorm", "runif", "sample"].includes(name)) {
            const scalarNum = (v) => {
              // 長さ1ベクトル（単項マイナスの結果など）はスカラーとして
              // 読み、長さ2以上は ?Normal 等の「長さが個数になる」扱いに
              // 倣って判定対象外とする。
              if (v === undefined || isUnknown(v)) return undefined;
              if (v?.kind === "data.frame") return undefined;
              const els = vec(v);
              return els.length === 1 ? els[0] : undefined;
            };
            const checkCount = (v, label, fn) => {
              const el = scalarNum(v);
              if (el === undefined) return undefined;
              if (
                isMissing(el) ||
                (typeof el === "number" && !Number.isFinite(el)) ||
                (typeof el === "number" && el < 0)
              )
                api.fail(
                  `${fn}の ${label} が不正です：${label} = ${show(el)}（${label}は0以上の数で指定してください）`,
                  node,
                );
              return typeof el === "number" ? el : undefined;
            };
            if (name === "rnorm" || name === "runif") {
              checkCount(named.n ?? pos[0], "n", name);
            } else {
              const xVal = named.x ?? pos[0];
              let pop;
              if (xVal !== undefined && !isUnknown(xVal)) {
                if (xVal?.kind === "data.frame")
                  pop = Object.keys(xVal.columns).length;
                else {
                  const els = vec(xVal);
                  // R27-N24：x が長さ0（空ベクトル・NULL）または長さ1の
                  // NA のときは、実 R では "invalid first argument" の
                  // 決定的エラー（?sample：母集団は長さ1以上の要素か
                  // 正の整数。size = 0 の明示がある長さ0だけは同ページの
                  // 記述により許される）。従来は検証が無く、未確定値で
                  // 黙って受理されていた（RG-201 の x 検証の取り残し）。
                  if (!els.length) {
                    const sizeGiven = named.size ?? pos[1];
                    if (!(sizeGiven !== undefined && !isUnknown(sizeGiven) && vec(sizeGiven)[0] === 0))
                      api.fail(
                        `sampleの x が不正です：x = ${show(xVal)}（母集団が空です：invalid first argument）`,
                        node,
                      );
                    pop = 0;
                  } else if (els.length === 1 && isNA(els[0]))
                    api.fail(
                      `sampleの x が不正です：x = ${show(els[0])}（x が NA です：invalid first argument）`,
                      node,
                    );
                  else if (els.length === 1 && typeof els[0] === "number") {
                    if (!Number.isFinite(els[0]) || els[0] < 1)
                      api.fail(
                        `sampleの x が不正です：x = ${show(els[0])}（長さ1の数値の x は正の整数で指定してください：invalid first argument）`,
                        node,
                      );
                    pop = Math.trunc(els[0]);
                  } else pop = els.length;
                }
              }
              const sizeRaw = named.size ?? pos[1];
              const sizeNum = checkCount(sizeRaw, "size", "sample");
              if (sizeNum !== undefined && pop !== undefined) {
                const replaceRaw = named.replace ?? pos[2];
                const replaceState =
                  replaceRaw === undefined || isUnknown(replaceRaw)
                    ? replaceRaw === undefined
                      ? false
                      : undefined
                    : typeof replaceRaw === "boolean"
                      ? replaceRaw
                      : typeof replaceRaw === "number" &&
                          !Number.isNaN(replaceRaw)
                        ? replaceRaw !== 0
                        : undefined;
                if (
                  replaceState === false &&
                  Math.trunc(sizeNum) > pop
                )
                  api.fail(
                    `sampleの size が不正です：size = ${show(sizeNum)} は母集団の大きさ ${pop} を超えています（replace = FALSE では母集団より大きい標本は取れません：cannot take a sample larger than the population when 'replace = FALSE'）`,
                    node,
                  );
              }
            }
          }
          // EXP3-Y1：list() の一般サポート。引数名がそのまま要素名に
          // なる（名前付き引数が1つも無ければ名前属性自体を持たない）。
          if (name === "list") {
            if (vals.some(isUnknown)) return derivedUnknown("listの引数による", ...vals);
            const anyNamed = args.some((a) => a.argName);
            return listOf(
              vals.map((v) => (v === undefined ? null : v)),
              anyNamed ? args.map((a) => a.argName ?? "") : null,
            );
          }
          if (["readline", "rnorm", "runif", "sample"].includes(name))
            return api.freshUnknown(name + "の実行時の値", s);
          // B13-R（R7-80）：存在しない関数は、引数が未確定値でも
          // 「could not find function」相当の名指し停止にする。未確定
          // 引数の早期 return が関数存在検査（switch の default）より
          // 先にあると、綴り間違いの関数が正常扱いになっていた。
          const IMPLEMENTED = new Set([
            "c", "length", "is.na", "as.numeric", "as.character", "print",
            "cat", "sum", "mean", "median", "sd", "data.frame", "nrow",
            "ncol", "names", "seq_len", "seq", "rep", "read.csv",
          ]);
          // 高度モード B4：高度差分の組み込み関数（SPEC 第4章）。未知値は
          // 原則として汎用伝播させ、acceptsUnknown を付けたハンドラに
          // だけ評価済みの値をそのまま渡す。
          if (!IMPLEMENTED.has(name) && advancedBuiltins.has(name)) {
            const handler = advancedBuiltins.get(name);
            if (!handler.acceptsUnknown && vals.some(isUnknown))
              return derivedUnknown(name + "の引数による", ...vals);
            return handler({
              name, args, vals, named, pos, api, s, node, matchArgs, H,
              // CONV-R5-RJS：exists／get0 が「実装済みの関数名」を
              // 判定するための登録表（functions-advanced-data.js の
              // lookupName が使う）。
              advancedImplemented: advancedBuiltins,
            });
          }
          if (!IMPLEMENTED.has(name)) {
            // 修正バッチ95（R33-22 R表面）：定義済みの非関数変数を
            // 呼び出した場合は、未対応ではなく呼び出せない原因を
            // 伝える（実 R の "attempt to apply non-function" 相当。
            // 本モデルでは関数値を変数に格納できないため、定義済み
            // 変数は全て非関数。組み込み名のシャドーイングは関数
            // 検索が非関数束縛をスキップする実 R の規則どおり、
            // この分岐には届かない）。
            if (Object.hasOwn(s.vars ?? {}, name))
              api.fail(name + " は関数ではありません（定義済みの値は呼び出せません）", node);
            // 修正バッチ96（F20-R-01／CP0-3）：組み込み定数・予約定数の
            // 呼び出しは、値としては正常に読める名前を「未対応関数」と
            // 誤帰属しない。実 R 4.3.3 の全数列挙（?Reserved の予約定数
            // 10名、base 環境の非関数オブジェクト、stats の
            // p.adjust.methods）と突合した到達表面全体が対象：
            // 予約定数（RESERVED_CONSTANTS）、値表にある組み込み定数
            // （advancedConstants／advancedNAConstants）、および裸読みが
            // TRUE／FALSE として解決される T／F。値自体を収録していない
            // 名前（R.version／version／R.version.string／osVersion 等）は
            // 裸読みが未定義名で止まる表面であり、対象に含めない。
            if (RESERVED_CONSTANTS.includes(name))
              api.fail(name + " は関数ではありません（予約定数は呼び出せません）", node);
            if (
              advancedConstants.has(name) ||
              advancedNAConstants.has(name) ||
              name === "T" ||
              name === "F"
            )
              api.fail(name + " は関数ではありません（組み込み定数は呼び出せません）", node);
            api.fail("このR関数は説明に対応していません：" + name, node);
          }
          // RG-80（R21-N4）: 出力系（print／cat）は未知値でも行自体を消さない。
          // 未知の部分はプレースホルダで示し、行が存在すること自体は伝える。
          if (pos.some(isUnknown) && !["print", "cat"].includes(name))
            return derivedUnknown(name + "の引数による", ...pos);
          let x = pos[0] ?? named.x ?? vals[0];
          switch (name) {
            case "c": {
              // RG-03: NULL contributes no elements; c() / c(NULL) is NULL itself.
              // RG-38: named arguments become element names, in argument order.
              if (vals.some(isUnknown)) return derivedUnknown("cの引数による", ...vals);
              // B13-R（R7-239）：use.names／recursive は c の仮引数であり
              // データではない（公式 Usage：c(..., recursive = FALSE,
              // use.names = TRUE)）。use.names=FALSE では名前を付けない。
              let useNames = true;
              let recursiveVal = false;
              const dataIdx = [];
              args.forEach((a, i) => {
                if (a.argName === "use.names" || a.argName === "recursive") {
                  if (a.argName === "use.names") {
                    const el = vals[i] === null ? null : vec(vals[i])[0];
                    if (el !== null && el !== undefined && !isNA(el))
                      useNames = Boolean(el);
                  }
                  if (a.argName === "recursive") {
                    const el = vals[i] === null ? null : vec(vals[i])[0];
                    if (el !== null && el !== undefined && !isNA(el))
                      recursiveVal = Boolean(el);
                  }
                  return;
                }
                dataIdx.push(i);
              });
              // EXP3-Y1：引数にリストが含まれれば結果はリストになる
              // （実 R の c の規則：リストとベクトルの混在はリスト化し、
              // ベクトルの要素は個別要素になる。名前はベクトル側と
              // 同じ連結規則。recursive=TRUE は入れ子を平坦化する）。
              if (dataIdx.some((i) => isList(vals[i]))) {
                const items = [],
                  inames = [];
                let anyName = false;
                const pushElem = (el, nm) => {
                  items.push(el);
                  if (nm) anyName = true;
                  inames.push(nm ?? "");
                };
                const spreadList = (lst, prefix) => {
                  const ln = listNames(lst);
                  lst.items.forEach((el, j) => {
                    let nm = ln ? ln[j] : null;
                    if (prefix) {
                      nm = nm
                        ? prefix + "." + nm
                        : lst.items.length === 1
                          ? prefix
                          : prefix + (j + 1);
                    }
                    if (recursiveVal && isList(el)) spreadList(el, nm);
                    else pushElem(el, nm);
                  });
                };
                for (const i of dataIdx) {
                  const a = args[i],
                    v = vals[i];
                  if (v === null) continue;
                  if (v?.kind === "data.frame")
                    api.fail("c()ではデータフレームをベクトル化できません", node);
                  if (isList(v)) {
                    spreadList(v, a.argName ?? null);
                    if (a.argName) anyName = true;
                    continue;
                  }
                  const elems = vec(v),
                    existing = namesOf(v);
                  elems.forEach((el, j) => {
                    let nm = existing ? existing[j] : null;
                    if (a.argName) {
                      anyName = true;
                      nm = nm
                        ? a.argName + "." + nm
                        : elems.length === 1
                          ? a.argName
                          : a.argName + (j + 1);
                    } else if (nm) anyName = true;
                    pushElem(el, nm);
                  });
                }
                return listOf(items, useNames && anyName ? inames : null);
              }
              const rawValues = [],
                rawNames = [];
              for (const i of dataIdx) {
                const a = args[i],
                  v = vals[i];
                if (v === null) continue;
                if (v?.kind === "data.frame")
                  api.fail("c()ではデータフレームをベクトル化できません", node);
                const elems = vec(v),
                  existing = namesOf(v);
                elems.forEach((el, j) => {
                  rawValues.push(el);
                  if (a.argName) {
                    // B13-R（R7-152）：入れ子の名前はドットで連結する
                    // （c(x = c(a = 1)) の名前は "x.a"）。内側の名前が
                    // 無い複数要素は従来どおり x1, x2, ...。
                    if (existing && typeof existing[j] === "string" && existing[j] !== "")
                      rawNames.push(a.argName + "." + existing[j]);
                    else if (elems.length === 1) rawNames.push(a.argName);
                    else rawNames.push(a.argName + (j + 1));
                  } else
                    // B13-R（R7-235）：名前の供給源があるとき、無名要素の
                    // 名前は "" であり NA ではない（名前属性自体が無い
                    // 入力からは ""、名前属性がある入力からはその要素の
                    // 名前（NA は null のまま）を引き継ぐ）。
                    rawNames.push(existing ? existing[j] : "");
                });
              }
              const combined0 = coerce(rawValues);
              // バッチ76（F1-R-MATCHARG-02）：c() の型階層昇格では、長さ0
              // の引数も階層に寄与する（実 R 4.3.3 実測：c(character(0), 1)
              // は c("1")、c(character(0), TRUE) は c("TRUE")、
              // typeof(c(complex(0), 1)) は "complex"）。従来は coerce が
              // 実要素だけを見ていたため、空引数が非空引数より上位階層に
              // ある形では結合結果の値の型自体が実 R と異なっていた。
              // 全引数（空引数の .ctype マーカーを含む）の最上位階層へ
              // 結合結果を昇格させる。非空引数側が上位の形は coerce が
              // 既に昇格済みで現在階層と一致するため変化しない。
              let combined = combined0;
              if (combined.length) {
                const elRank = (e) =>
                  typeof e === "string" ? 4 : isCxEl(e) ? 3 : typeof e === "number" ? 2 : 1;
                let target = 0;
                for (const i of dataIdx) {
                  const v = vals[i];
                  if (v === null || v === undefined) continue;
                  if (!Array.isArray(v)) {
                    target = Math.max(target, elRank(v));
                    continue;
                  }
                  if (v.ctype === "character") target = Math.max(target, 4);
                  else if (v.ctype === "complex") target = Math.max(target, 3);
                  else if (v.ctype === "logical") target = Math.max(target, 1);
                  else if (v.length) v.forEach((e) => { target = Math.max(target, elRank(e)); });
                  else target = Math.max(target, 2);
                }
                let current = 0;
                if (combined.ctype === "character") current = 4;
                else if (combined.ctype === "complex") current = 3;
                else combined.forEach((e) => { current = Math.max(current, elRank(e)); });
                if (target > current) {
                  if (target === 4) {
                    // バッチ77（F2-R-MATCHARG-03）：character への昇格は
                    // 実要素（rawValues）から直接文字列化する。従来は
                    // combined（実要素同士の coerce 済み）を変換していた
                    // ため、数値・複素の兄弟要素がある形では論理要素が
                    // 先に数値化／複素化されてから文字列化されていた
                    // （実 R 4.3.3 実測：c(character(0), TRUE, 1.5) は
                    // c("TRUE", "1.5")、c(character(0), TRUE, 1+2i) は
                    // c("TRUE", "1+2i")。論理要素は直接 "TRUE"/"FALSE"
                    // になる）。rawValues と combined は要素数が一致する。
                    const out = rawValues.map((v) =>
                      isNA(v)
                        ? NA
                        : typeof v === "boolean"
                          ? v ? "TRUE" : "FALSE"
                          : typeof v === "number"
                            ? formatRNum(v)
                            : isCxEl(v)
                              ? formatCx(v)
                              : String(v),
                    );
                    // 全要素 NA の形は要素から型が読めないためマーカーで保持。
                    if (!out.some((v) => typeof v === "string")) out.ctype = "character";
                    combined = out;
                  } else if (target === 3) {
                    const out = combined.map((v) =>
                      isNA(v) ? NA : isCxEl(v) ? v : cxOf(Number(v), 0),
                    );
                    out.ctype = "complex";
                    combined = out;
                  } else if (target === 2) {
                    combined = combined.map((v) => (isNA(v) ? NA : Number(v)));
                  }
                }
              }
              // R29-N17：名前の供給源（引数名・要素の名前属性）が1つも
              // 無ければ名前属性自体が無い（names は NULL）。供給源が
              // ある場合は、値が全て ""／NA でも属性はそのまま付ける。
              const anyNameSource = dataIdx.some(
                (i) =>
                  vals[i] != null &&
                  (args[i].argName || namesOf(vals[i]) !== null),
              );
              // FIX53-R（D-R10-2）：非 NULL の空ベクトルだけの c() は
              // NULL ではなく長さ 0 のベクトル（実 R 4.3.3 実測：
              // c(numeric(0)) は numeric(0) で is.null は FALSE。
              // NULL になるのは引数なし／全引数 NULL のときだけ）。
              // バッチ73（R-MATCHARG-R30-02）：長さ0の結合結果でも
              // 型を保持する（c(character(0), character(0)) や
              // c(numeric(0), character(0)) の typeof が "double" に
              // 戻っていた）。型は入力群の型強制の昇格先に従う。
              return combined.length
                ? withNames(combined, useNames && anyNameSource ? rawNames : null)
                : dataIdx.some((i) => vals[i] !== null && vals[i] !== undefined)
                  ? withEmptyCtype(
                      [],
                      dataIdx.map((i) => vals[i]),
                    )
                  : null;
            }
            case "length":
              return x?.kind === "data.frame"
                ? Object.keys(x.columns).length
                : isList(x)
                  ? x.items.length
                  : x === null
                    ? 0
                    : vec(x).length;
            case "is.na":
              // R24-N29：is.na は要素ごとの論理値を入力と同じ形状で返す
              // （?is.na：データフレームでは同じ形の論理値の表を返す）。
              // 従来は vec() がデータフレームを長さ1に潰し、NA セルを
              // 含む行まで結果から消えていた。
              if (x?.kind === "data.frame")
                return {
                  kind: "data.frame",
                  columns: Object.fromEntries(
                    Object.entries(x.columns).map(([k, col]) => [
                      k,
                      col.map((v) => isNA(v) || Number.isNaN(v)),
                    ]),
                  ),
                  ...(x.rowNames ? { rowNames: x.rowNames } : {}),
                };
              // EXP3-Y1→CONV-R6-RJS で是正：リストへの is.na は
              // 要素ごとの論理値ベクトルを返す（実 R 4.3.3 実測：
              // is.na(list(1, NA, "a")) は c(FALSE, TRUE, FALSE)。
              // ?is.na の「同じ長さの論理値ベクトル」）。従来は再帰
              // した論理値のリストを返し、下流の比較等で型が合わず
              // 停止していた。要素が長さ1ベクトルならその要素で
              // 判定し、長さ0／2以上のベクトル・入れ子リスト・
              // NULL・データフレーム要素は FALSE。複素数要素は
              // 実部・虚部のどちらかが NaN なら NA 扱い。
              if (isList(x)) {
                const elNA = (v) =>
                  isNA(v) ||
                  Number.isNaN(v) ||
                  (isCxEl(v) && (Number.isNaN(v.re) || Number.isNaN(v.im)));
                return withNames(
                  x.items.map((el) =>
                    Array.isArray(el)
                      ? el.length === 1
                        ? elNA(el[0])
                        : false
                      : elNA(el),
                  ),
                  listNames(x) ? [...listNames(x)] : null,
                );
              }
              return withNames(
                vec(x).map(
                  (v) =>
                    isNA(v) ||
                    Number.isNaN(v) ||
                    (isCxEl(v) && (Number.isNaN(v.re) || Number.isNaN(v.im))),
                ),
                namesOf(x),
              );
            case "as.numeric": {
              // FIX53-R（D-R10-7a）：x に一致しない名前付き引数は実 R
              // 4.3.3 どおり supplied argument name エラーで停止する
              // （従来は黙って第1引数として受理していた）。
              if (args.length && args[0].argName && args[0].argName !== "x")
                api.fail(
                  `supplied argument name '${args[0].argName}' does not match 'x'`,
                  node,
                );
              // B13-R（R7-26）：引数なしは numeric(0)（長さ0ベクトル）。
              if (!vals.length) return [];
              // B13-R（R7-83）：データフレームは list であり double へは
              // 変換できない（実 R のエラーをそのまま名指す）。
              if (x?.kind === "data.frame")
                api.fail("'list' object cannot be coerced to type 'double'", node);
              // CONV-R6-RJS：リスト入力は要素ごとに変換する（実 R
              // 4.3.3 実測）。従来はリスト全体が1要素として NA に
              // 化けていた。要素展開の規則は listScalarEls 参照。
              let srcVec = x;
              if (isList(x)) {
                const els = listScalarEls(x);
                if (els === null)
                  api.fail("'list' object cannot be coerced to type 'double'", node);
                srcVec = els;
              }
              // B13-R（R7-25）：数値の NaN は NaN のまま保持する。NA に
              // なるのは変換不能な文字列などだけ（?double）。
              // B13-R（R7-153）：as.double は名前属性を取り除く
              // （公式 ?double："like as.vector it strips attributes
              // including names"）。
              // EXP3-Y1：複素数からの変換は実部だけが残り、実 R どおり
              // 警告する（imaginary parts discarded in coercion）。
              if (isCxVec(srcVec) || isCxEl(srcVec) || (Array.isArray(srcVec) && srcVec.some(isCxEl)))
                api.note(
                  s,
                  node,
                  "imaginary parts discarded in coercion",
                  "warning",
                );
              const result = vec(srcVec).map((v) => {
                if (isNA(v)) return NA;
                if (isCxEl(v)) return v.re;
                if (typeof v === "number") return v;
                if (typeof v === "boolean") return Number(v);
                if (typeof v === "string") {
                  const t = v.trim();
                  if (t === "") return NA;
                  const n = Number(t);
                  return Number.isNaN(n) && t !== "NaN" ? NA : n;
                }
                return NA;
              });
              if (result.some((v, i) => isNA(v) && !isNA(vec(srcVec)[i]) && !Number.isNaN(vec(srcVec)[i]))) api.note(s, node, "変換によりNAが生成されました（NAs introduced by coercion）", "warning");
              return result;
            }
            case "as.character": {
              // FIX53-R（D-R10-7a）：as.numeric と同じく、x に一致しない
              // 名前付き引数は supplied argument name エラーで停止する。
              if (args.length && args[0].argName && args[0].argName !== "x")
                api.fail(
                  `supplied argument name '${args[0].argName}' does not match 'x'`,
                  node,
                );
              // B13-R（R7-26）：引数なしは character(0)。
              if (!vals.length) return [];
              // EXP3-Y1：fractions クラスの as.character は fracs 属性の
              // 分数表記そのもの（as.character.fractions の規則）。
              if (Array.isArray(x) && x.cls?.includes("fractions") && fracsEls(x))
                return fracsEls(x);
              const toChar = (v) =>
                isNA(v)
                  ? NA
                  : typeof v === "boolean"
                    ? v
                      ? "TRUE"
                      : "FALSE"
                    : typeof v === "number"
                      ? formatRNum(v)
                      : isCxEl(v)
                        ? formatCx(v)
                        : String(v);
              // CONV-R6-RJS：リスト入力は要素ごとに文字列化する
              // （実 R 4.3.3 実測：as.character(list(1, 2)) は
              // c("1", "2")）。従来はリスト全体が "[object Object]"
              // という化け文字列になっていた。スカラ要素は
              // as.character の規則（ただし NA は文字列 "NA" に
              // なる）、ベクトル・入れ子リスト・NULL 要素は表示形
              // （c(...)／list(...)／NULL）。
              if (isList(x))
                return x.items.map((item) =>
                  item === null
                    ? "NULL"
                    : isNA(item)
                      ? "NA"
                      : typeof item === "number" ||
                          typeof item === "boolean" ||
                          typeof item === "string" ||
                          isCxEl(item)
                        ? toChar(item)
                        : // バッチ85 fin-verify（V5-R-01 是正）：list 包みの
                          // 長さ0型付きベクトルは実 R の as.character では
                          // "integer(0)"／"numeric(0)" 等の型名形になる。
                          // RM-02 の是正（charVec 側）と同じ規則を基礎層の
                          // as.character にも届ける（従来は表示形 "c()"）。
                          Array.isArray(item) && item.length === 0
                          ? `${item.ctype === "character" ? "character" : item.ctype === "integer" ? "integer" : item.ctype === "logical" ? "logical" : item.ctype === "complex" ? "complex" : "numeric"}(0)`
                          : show(item),
                );
              // B13-R（R7-83）：データフレームは列ごとに文字列化した
              // ベクトルになる（実 R の as.character.data.frame 相当）。
              if (x?.kind === "data.frame") {
                const out = [];
                for (const col of Object.values(x.columns))
                  for (const v of col) out.push(toChar(v));
                // バッチ62（R19-01）：下の主経路と同じく、型情報が
                // 要素から推定できない形（長さ0・全要素 NA）は
                // character 型マーカーを残す。
                if (!out.length || out.every((v) => isNA(v)))
                  out.ctype = "character";
                return out;
              }
              // B13-R（R7-153／241）：名前属性は取り除かれ、数値は R の
              // 15有効桁表記になる（公式 ?character も names を取り除く
              // と明記）。
              // バッチ62（R19-01）：結果が長さ0または全要素 NA の場合、
              // 要素からは character 型であることが推定できない（値モデル
              // では NA のみのベクトルは論理型扱いになる）ため、型
              // マーカー .ctype = "character" を残す。type.convert の
              // na.strings／dec 検証が実 R 4.3.3 どおり文字型 NA を
              // 論理 NA と区別して受理するために必要な情報で、要素に
              // 文字列が含まれる通常形には付けない。
              const charOut = vec(x).map(toChar);
              if (!charOut.length || charOut.every((v) => isNA(v)))
                charOut.ctype = "character";
              return charOut;
            }
            case "print": {
              // B13-R（R7-249）：表示引数 digits／quote を無言で無視しない。
              // digits は 1〜22 の整数でなければ実 R どおり
              // "invalid printing digits" で停止する。
              const pm = matchArgs(["x", "digits", "quote"]);
              const px = pm.x?.present ? pm.x.value : x;
              let digits;
              if (pm.digits?.present && pm.digits.value !== null) {
                const els = vec(pm.digits.value),
                  el = els[0];
                if (
                  els.length !== 1 ||
                  typeof el !== "number" ||
                  !Number.isInteger(el) ||
                  el < 1 ||
                  el > 22
                )
                  api.fail(`invalid printing digits ${show(pm.digits.value)}`, node);
                digits = el;
              }
              let quote = true;
              if (pm.quote?.present && pm.quote.value !== null) {
                const el = vec(pm.quote.value)[0];
                if (typeof el === "boolean") quote = el;
                else if (typeof el === "number" && !Number.isNaN(el))
                  quote = el !== 0;
              }
              // RG-80: 値全体が未知でも出力行は出す（値は実行時に決まる旨を示す）。
              const text = isUnknown(px)
                ? "（実行時に決まる値）"
                : showFormatted(px, { digits, quote });
              s.outputs.push({
                channel: "print",
                text,
                line: node.line,
              });
              api.note(s, node, "出力します：" + text);
              return px;
            }
            case "cat": {
              // R24-N28(b)：cat の仮引数（file／sep／fill／labels／append）
              // と同名の名前付き引数はデータではなくパラメータとして扱う。
              // それ以外の名前付き引数は `...` のデータとして順序どおり
              // 出力対象に含める。file が空文字列でない場合は画面ではなく
              // モデルのファイルへ書き出す（append=TRUE で追記）。
              const CAT_FORMALS = ["file", "sep", "fill", "labels", "append"];
              // B13-R（R7-159）：sep は文字列ベクトルとして要素間の
              // 区切りを再利用し（cat(1:3, sep = c(",", ";")) は
              // "1,2;3"）、NULL／数値などの不正な sep は実 R どおり
              // エラーにする。従来は配列をそのまま join の区切りに渡し
              // "1,,;2,,;3" のような誤連結になっていた。
              let sepVec = [" "];
              if (Object.hasOwn(named, "sep")) {
                const raw = named.sep;
                const els = raw === null ? [] : vec(raw);
                if (
                  !els.length ||
                  els.some((e) => typeof e !== "string")
                )
                  api.fail(
                    "catの sep は文字列で指定してください（invalid 'sep' argument）",
                    node,
                  );
                sepVec = els.map(String);
              }
              const items = args
                .flatMap((a, i) =>
                  a.argName && CAT_FORMALS.includes(a.argName)
                    ? []
                    : vec(vals[i]),
                )
                .map((v) =>
                  isUnknown(v)
                    ? "（実行時に決まる値）"
                    : isNA(v)
                    ? "NA"
                    : typeof v === "boolean"
                      ? v
                        ? "TRUE"
                        : "FALSE"
                      : typeof v === "number" && !Number.isFinite(v)
                        ? v === Infinity
                          ? "Inf"
                          : v === -Infinity
                            ? "-Inf"
                            : "NaN"
                        : String(v),
                );
              let text = "";
              items.forEach((t, i) => {
                if (i) text += sepVec[(i - 1) % sepVec.length];
                text += t;
              });
              // B13-R（R7-159）：fill は行の折返し幅（TRUE は 80、正の
              // 数値はその幅）。空白位置で折り返し、fill 有効時は行末に
              // 改行を付ける（?cat の fill 規則）。
              if (Object.hasOwn(named, "fill")) {
                const fel = named.fill === null ? null : vec(named.fill)[0];
                const width =
                  fel === true
                    ? 80
                    : typeof fel === "number" && fel > 0
                      ? Math.trunc(fel)
                      : 0;
                if (width) {
                  const outLines = [];
                  for (const line of text.split("\n")) {
                    if (line.length <= width) {
                      outLines.push(line);
                      continue;
                    }
                    let cur = "";
                    for (const w of line.split(" ")) {
                      if (!cur) cur = w;
                      else if (cur.length + 1 + w.length <= width)
                        cur += " " + w;
                      else {
                        outLines.push(cur);
                        cur = w;
                      }
                    }
                    outLines.push(cur);
                  }
                  text = outLines.join("\n");
                  if (!text.endsWith("\n")) text += "\n";
                }
              }
              const fileArg = named.file;
              if (fileArg !== undefined) {
                const fname = vec(fileArg)[0];
                if (typeof fname !== "string")
                  api.fail("catの file は文字列で指定してください", node);
                if (fname !== "") {
                  s.model.files ??= {};
                  // R25-N24 兄弟表面：種まきファイル（パース済みの
                  // data.frame）への append は、その CSV テキスト表現へ
                  // 追記する形にする（従来は文字列でないことを理由に
                  // 既存内容を黙って捨てていた）。
                  const existing = s.model.files[fname];
                  const prev =
                    named.append === true
                      ? typeof existing === "string"
                        ? existing
                        : existing?.kind === "data.frame"
                          ? dfToCsvText(existing)
                          : ""
                      : "";
                  s.model.files[fname] = prev + text;
                  api.note(s, node, `ファイル ${fname} へ書き出します`);
                  return null;
                }
              }
              s.outputs.push({ channel: "cat", text, line: node.line });
              return null;
            }
            case "sum":
            case "mean":
            case "median":
            case "sd": {
              // B13-R（R7-154）：仮引数への照合（名前付きで埋まった
              // 仮引数へ位置引数を重ねない）。mean(x, trim, na.rm)／
              // median(x, na.rm)／sd(x, na.rm) の順で位置引数を割り当てる。
              const FORMALS13 =
                name === "mean"
                  ? ["x", "trim", "na.rm"]
                  : name === "median" || name === "sd"
                    ? ["x", "na.rm"]
                    : null;
              const matched13 = FORMALS13 ? matchArgs(FORMALS13) : null;
              const xVal13 =
                name === "sum"
                  ? x
                  : matched13.x?.present
                    ? matched13.x.value
                    : x;
              // B13-R（R7-157）：na.rm の解釈。sum／median／sd は
              // as.logical 相当の強制（数値 1 は TRUE、名前付き長さ1
              // logical も TRUE）を行い、NA／NULL は条件エラーにする。
              // mean は Codex の留保どおり関数差があるため、実 TRUE
              // （長さ1 logical の TRUE）のときだけ除去する isTRUE 相当
              // の判定を維持する（裁定の再現形は mean の名前付き
              // c(a = TRUE) であり、この判定で除去される）。
              const parseNaRm13 = (raw) => {
                if (raw === null)
                  api.fail("argument is of length zero", node);
                const els = vec(raw);
                if (!els.length)
                  api.fail("argument is of length zero", node);
                const el = els[0];
                if (isNA(el) || isNaNVal(el))
                  api.fail("missing value where TRUE/FALSE needed", node);
                if (typeof el === "boolean") return el;
                if (typeof el === "number") return el !== 0;
                if (typeof el === "string") {
                  if (["TRUE", "T", "True", "true"].includes(el)) return true;
                  if (["FALSE", "F", "False", "false"].includes(el)) return false;
                }
                api.fail("argument is not interpretable as logical", node);
              };
              let naRm13 = false,
                naRmPresent13 = false,
                naRmRaw13;
              if (name === "sum") {
                naRmPresent13 = Object.hasOwn(named, "na.rm");
                naRmRaw13 = named["na.rm"];
              } else {
                naRmPresent13 = !!matched13["na.rm"]?.present;
                naRmRaw13 = matched13["na.rm"]?.value;
              }
              if (naRmPresent13) {
                if (name === "mean") {
                  const els = naRmRaw13 === null ? [] : vec(naRmRaw13);
                  naRm13 = els.length === 1 && els[0] === true;
                } else naRm13 = parseNaRm13(naRmRaw13);
              }
              // R24-N28（同根）：sum の `...` に入る名前付き引数（na.rm
              // 以外）はパラメータではなく合計対象のデータ（実 R の引数
              // 照合どおり）。従来は pos だけを見て黙って捨てていた。
              let a =
                name === "sum"
                  ? args.flatMap((ag, i) =>
                      ag.argName === "na.rm" ? [] : vec(vals[i]),
                    )
                  : vec(xVal13);
              if (name === "sum" && a.some(isUnknown))
                return derivedUnknown("sumの引数による", ...a);
              // CONV-R8-R：リスト入力の扱いは関数ごとに実 R と異なる
              // （実 R 4.3.3 実測）。sum は型名入りのエラー、mean は
              // 警告つき NA、median は "'x' must be atomic"、sd は
              // "is.atomic(x) is not TRUE"。従来はリスト全体が1要素
              // として汎用の "invalid type of argument" に化けていた。
              if (a.some((v) => isList(v))) {
                if (name === "sum")
                  api.fail("invalid 'type' (list) of argument", node);
                if (name === "mean") {
                  api.note(s, node, "引数は数値でも論理値でもありません。NAを返します（argument is not numeric or logical: returning NA）", "warning");
                  return NA;
                }
                if (name === "median") {
                  // CONV-R8-R：空リストだけは実 R が list(NULL) を
                  // 返す特異な角（実 R 4.3.3 実測。要のあるリストは
                  // "'x' must be atomic"）。
                  if (isList(xVal13) && xVal13.items.length === 0)
                    return listOf([null]);
                  api.fail("'x' must be atomic", node);
                }
                api.fail("is.atomic(x) is not TRUE", node);
              }
              // CONV-R9-R：データフレーム入力の扱いも関数ごとに実 R
              // と異なる（実 R 4.3.3 実測）。sum は Summary 家族の
              // 宣言的停止として名指し停止、median は "need numeric
              // data"、sd は var 経由の "'list' object cannot be
              // coerced to type 'double'"。従来はいずれも汎用の
              // "invalid type of argument" に化けていた（mean の DF
              // は直下の警告つき NA が実 R どおりで対象外）。
              if (
                name === "sum" &&
                args.some((ag, i) => vals[i]?.kind === "data.frame")
              )
                api.fail("データフレームはこの関数の対象外です", node);
              if (name === "median" && xVal13?.kind === "data.frame")
                api.fail("need numeric data", node);
              if (name === "sd" && xVal13?.kind === "data.frame")
                api.fail("'list' object cannot be coerced to type 'double'", node);
              // CONV-R8-R：mean はデータフレームにも警告つき NA を
              // 返す（実 R 4.3.3 実測。mean は列を展開しない）。
              if (name === "mean" && a.some((v) => v?.kind === "data.frame")) {
                api.note(s, node, "引数は数値でも論理値でもありません。NAを返します（argument is not numeric or logical: returning NA）", "warning");
                return NA;
              }
              // A4-R是正（sd の文字列強制）：実 R の sd は var 経由で
              // as.double の強制を行うため、数値文字列は数値に、変換
              // できない文字列は警告「NAs introduced by coercion」と
              // ともに NA になる（実 R 4.3.3 実測：sd(c("a","b")) は
              // エラーではなく NA＋警告、sd(c("a","1","2"), na.rm=TRUE)
              // は 0.7071）。従来は変換できない文字列を型エラーにして
              // いた（バッチ13 R7-158 の期待値は実 R と異なるため是正）。
              // 強制は na.rm の除去より前に行う（実 R の var の順序）。
              if (name === "sd") {
                let coercedNA = false;
                a = a.map((v) => {
                  if (typeof v !== "string") return v;
                  const t = v.trim();
                  if (t === "NaN") return NaN;
                  if (t === "Inf" || t === "Infinity") return Infinity;
                  if (t === "-Inf" || t === "-Infinity") return -Infinity;
                  const n = t === "" ? NaN : Number(t);
                  if (Number.isNaN(n)) {
                    coercedNA = true;
                    return NA;
                  }
                  return n;
                });
                if (coercedNA)
                  api.note(
                    s,
                    node,
                    "強制変換でNAが生成されました（NAs introduced by coercion）",
                    "warning",
                  );
              }
              // B13-R（R7-23）：mean(NULL) は NaN ではなく NA＋警告
              // （NULL は numeric(0) とは別物。公式 ?mean の
              // "argument is not numeric or logical: returning NA"）。
              if (name === "mean" && xVal13 === null) {
                api.note(s, node, "引数は数値でも論理値でもありません。NAを返します（argument is not numeric or logical: returning NA）", "warning");
                return NA;
              }
              // B13-R（R7-24）：median(NULL) は NULL そのもの。
              if (name === "median" && xVal13 === null) return null;
              if (naRm13)
                a = a.filter(
                  (v) =>
                    !isNA(v) &&
                    !Number.isNaN(v) &&
                    !(isCxEl(v) && (Number.isNaN(v.re) || Number.isNaN(v.im))),
                );
              // EXP3-Y1：複素数の sum／mean／median／sd（実 R 4.3.3
              // 実測：sum・mean・median は複素数のまま、sd は警告付きで
              // 実部のみを使う）。
              if (a.some(isCxEl)) {
                if (a.some((v) => typeof v === "string"))
                  api.fail("invalid 'type' (character) of argument", node);
                if (name === "sd") {
                  api.note(
                    s,
                    node,
                    "imaginary parts discarded in coercion",
                    "warning",
                  );
                  a = a.map((v) => (isCxEl(v) ? v.re : v));
                } else if (name === "median") {
                  if (a.some(isNA)) return NA;
                  const sorted = [...a].sort((p, q) => {
                    const pp = isCxEl(p) ? p : cxOf(Number(p), 0),
                      qq = isCxEl(q) ? q : cxOf(Number(q), 0);
                    return pp.re - qq.re || pp.im - qq.im;
                  });
                  const m = Math.floor(sorted.length / 2);
                  if (!sorted.length) return NA;
                  if (sorted.length % 2) {
                    const v = sorted[m];
                    return isCxEl(v) ? v : cxOf(Number(v), 0);
                  }
                  const p = isCxEl(sorted[m - 1])
                      ? sorted[m - 1]
                      : cxOf(Number(sorted[m - 1]), 0),
                    q = isCxEl(sorted[m])
                      ? sorted[m]
                      : cxOf(Number(sorted[m]), 0);
                  return cxOf((p.re + q.re) / 2, (p.im + q.im) / 2);
                } else {
                  // sum / mean
                  if (a.some(isNA)) return NA;
                  let re = 0,
                    im = 0;
                  for (const v of a) {
                    if (isCxEl(v)) {
                      re += v.re;
                      im += v.im;
                    } else re += Number(v);
                  }
                  if (name === "sum") return cxOf(re, im);
                  return a.length
                    ? cxOf(re / a.length, im / a.length)
                    : cxOf(NaN, NaN);
                }
              }
              if (name === "median") {
                // B13-R（R7-24／240）：median は型を保持する。欠損
                // （NA／NaN）があれば NA、logical の奇数長は logical の
                // 中央値、character は辞書順の中央値（偶数長は警告＋NA）。
                if (a.some(isNA) || a.some(isNaNVal)) return NA;
                if (!a.length) return NA;
                if (a.every((v) => typeof v === "boolean")) {
                  const sorted = [...a].sort((p, q) => Number(p) - Number(q)),
                    m = Math.floor(sorted.length / 2);
                  return sorted.length % 2
                    ? sorted[m]
                    : (Number(sorted[m - 1]) + Number(sorted[m])) / 2;
                }
                if (a.every((v) => typeof v === "string")) {
                  const sorted = [...a].sort((p, q) => (p < q ? -1 : p > q ? 1 : 0)),
                    m = Math.floor(sorted.length / 2);
                  if (sorted.length % 2) return sorted[m];
                  api.note(s, node, "偶数長の character の中央値は定義できません。NAを返します", "warning");
                  return NA;
                }
                if (
                  a.some((v) => typeof v !== "number" && typeof v !== "boolean")
                )
                  api.fail("invalid type of argument", node);
                const nums = a.map(Number).sort((p, q) => p - q),
                  m = Math.floor(nums.length / 2);
                return nums.length % 2 ? nums[m] : (nums[m - 1] + nums[m]) / 2;
              }
              if (name === "mean" && a.some(v => typeof v === "string")) {
                api.note(s, node, "引数は数値でも論理値でもありません。NAを返します（argument is not numeric or logical: returning NA）", "warning");
                return NA;
              }
              // B13-R（R7-158）：sd は数値へ変換できる文字列を受け付ける
              // （公式 ?sd：x は numeric へ変換可能なオブジェクト）。
              // 変換できない文字列は従来どおり型エラーにする。
              if (name === "sd")
                a = a.map((v) => {
                  if (typeof v !== "string") return v;
                  const t = v.trim();
                  if (t === "") return v;
                  const n = Number(t);
                  return Number.isNaN(n) && t !== "NaN" ? v : n;
                });
              if (a.some(isNA)) return NA;
              if (
                a.some((v) => typeof v !== "number" && typeof v !== "boolean")
              )
                // CONV-R8-R：実 R の Summary 系は型名入りの文言
                // （sum("a") は invalid 'type' (character) of
                // argument。実 R 4.3.3 実測）。
                api.fail(
                  a.some((v) => typeof v === "string")
                    ? "invalid 'type' (character) of argument"
                    : "invalid type of argument",
                  node,
                );
              let nums = a.map(Number);
              // B13-R（R7-156）：sum は補償加算、mean／sd の中心は
              // オーバーフローしない増分平均で求める。
              if (name === "sum") return compensatedSum(nums);
              if (name === "mean") {
                // B13-R（R7-252）：trim の明示 NULL は省略（0）と混同せず
                // 実 R のエラーにする（公式 mean.R：
                // "'trim' must be numeric of length one"）。
                const trimRaw = matched13.trim?.present
                  ? matched13.trim.value
                  : 0;
                const trimEls =
                  trimRaw === null ? null : vec(trimRaw);
                const trimEl = trimEls?.[0];
                if (
                  !trimEls ||
                  trimEls.length !== 1 ||
                  (typeof trimEl !== "number" && typeof trimEl !== "boolean") ||
                  Number.isNaN(Number(trimEl))
                )
                  api.fail("'trim' must be numeric of length one", node);
                const trim = Number(trimEl);
                if (trim > 0 && nums.length) {
                  const sorted = [...nums].sort((p, q) => p - q);
                  if (trim >= 0.5) { const m = Math.floor(sorted.length / 2); return sorted.length % 2 ? sorted[m] : (sorted[m-1]+sorted[m])/2; }
                  const cut = Math.floor(nums.length * trim), remaining = sorted.slice(cut, nums.length-cut);
                  return remaining.length ? stableMean(remaining) : NaN;
                }
                return nums.length ? stableMean(nums) : NaN;
              }
              if (nums.length < 2) return NA;
              const center = stableMean(nums);
              return Math.sqrt(
                compensatedSum(nums.map((v) => (v - center) ** 2)) /
                  (nums.length - 1),
              );
            }
            case "data.frame": {
              // R24-N28(a)：data.frame の仮引数（row.names／check.rows／
              // check.names／fix.empty.names／stringsAsFactors）と同名の
              // 名前付き引数は列ではなくパラメータとして扱う（公式
              // Usage：data.frame(..., row.names = NULL, check.rows =
              // FALSE, check.names = TRUE, fix.empty.names = TRUE,
              // stringsAsFactors = FALSE)）。row.names は行名として保持し、
              // 長さが行数と合わなければ実 R どおりエラーにする。
              const DF_FORMALS = [
                "row.names",
                "check.rows",
                "check.names",
                "fix.empty.names",
                "stringsAsFactors",
              ];
              // B13-R（R7-27／155）：列名は引数式由来で決まる（公式
              // dataframe.R：名前のない引数は deparse した式を
              // make.names(unique = TRUE) で整形する。data.frame(1) は
              // "X1"、data.frame(v) は "v"、data.frame(1:3) は "X1.3"）。
              // あわせて、重複名は make.names の一意化で x／x.1 として
              // 両方保持する（NULL 引数の扱いは CONV-R2-RJS で是正：
              // 0行の部品として行数規則に参加する）。
              // B13-RFIX（R7-27 差し戻し）：deparse の再構成は実 R の
              // deparse.c の規則に合わせる。二項演算子は PP_BINARY2
              // （/, ^, %%, %/%, :）だけが空白なしで、それ以外
              // （+, -, *, 比較, &, |, %in% 等）は前後に空白を置く
              // （R Core の Duncan Murdoch が deparse.c／names.c を
              // 引いて r-devel で明言し、実 R の出力 "1 + 1"／"1/1"／
              // "1 %in% 1" でも確認できる）。そのため data.frame(1 + 1)
              // の列名は "1 + 1" → make.names → "X1...1" になる。
              // 括弧は deparse.c の needsparens 相当：被演算子の優先
              // 順位（?Syntax の段付け）が親より低い場合に補い、同順位
              // では結合方向の逆側だけに補う（^ のみ右結合）。本アプリ
              // のパーサは括弧を AST に残さないため、明示された冗長な
              // 括弧までは再現できない（優先順位上必要な括弧は導出
              // できる）。
              const NO_SPACE_OPS13 = new Set(["/", "^", "%%", "%/%", ":"]);
              const BIN_PREC13 = (op) => {
                if (op === "^") return 90;
                if (op === ":") return 70;
                if (/^%.*%$/.test(op)) return 60;
                if (op === "*" || op === "/") return 50;
                if (op === "+" || op === "-") return 40;
                if (["<", ">", "<=", ">=", "==", "!="].includes(op))
                  return 30;
                if (op === "&" || op === "&&") return 14;
                if (op === "|" || op === "||") return 12;
                if (op === "~") return 10;
                return 40;
              };
              const UNARY_PREC13 = (op) => (op === "!" ? 20 : 80);
              const nodePrec13 = (nd) =>
                nd?.k === "binary"
                  ? BIN_PREC13(nd.op)
                  : nd?.k === "unary"
                    ? UNARY_PREC13(nd.op)
                    : Infinity;
              const deparseArg = (nd) => {
                if (!nd || typeof nd !== "object") return "";
                switch (nd.k) {
                  case "literal":
                    // A4-R deparse是正（文字列リテラル）：実 R の deparse は
                    // 文字列リテラルを二重引用符つきで出力する（deparse
                    // ("a") は "\"a\""）。従来は値をそのまま返していたため、
                    // data.frame("a") の列名が実 R の "X.a." でなく "a" に
                    // なり、paste("a") 等の呼出内でも引用符の分の "." が
                    // 欠けていた。エスケープは実 R の deparse に倣う。
                    return typeof nd.value === "string"
                      ? '"' +
                          nd.value
                            .replace(/\\/g, "\\\\")
                            .replace(/"/g, '\\"')
                            .replace(/\n/g, "\\n")
                            .replace(/\r/g, "\\r")
                            .replace(/\t/g, "\\t") +
                          '"'
                      : (nd.raw ?? String(nd.value));
                  case "var":
                    return nd.name;
                  case "call": {
                    const t =
                      nd.target?.k === "var" ? nd.target.name : deparseArg(nd.target);
                    if (!t) return "";
                    return (
                      t +
                      "(" +
                      (nd.args || [])
                        .map((x) =>
                          x?.argName
                            ? x.argName + " = " + deparseArg(x)
                            : deparseArg(x),
                        )
                        .join(", ") +
                      ")"
                    );
                  }
                  case "binary": {
                    const p = BIN_PREC13(nd.op);
                    const rightAssoc = nd.op === "^";
                    const operand = (child, eqParens) => {
                      const s = deparseArg(child);
                      const cp = nodePrec13(child);
                      return cp < p || (cp === p && eqParens)
                        ? "(" + s + ")"
                        : s;
                    };
                    const l = operand(nd.a, rightAssoc);
                    // A4-R deparse是正（^ の右辺）：実 R の deparse は二項
                    // 演算子の右辺にある単項演算子（-／+／!）に括弧を付け
                    // ない（"2^-1"／"2^!TRUE"／"1/!TRUE" が実測）。従来は
                    // 優先順位だけで判定し "2^(-1)" と再構成していたため、
                    // 列名が実 R と食い違っていた。単項演算子自身の被演算子
                    // への括弧は unary 側の再構成が担う（"2^-(1 + 1)"）。
                    const r =
                      nd.b?.k === "unary"
                        ? deparseArg(nd.b)
                        : operand(nd.b, !rightAssoc);
                    return NO_SPACE_OPS13.has(nd.op)
                      ? l + nd.op + r
                      : l + " " + nd.op + " " + r;
                  }
                  case "unary": {
                    const u = UNARY_PREC13(nd.op);
                    const s = deparseArg(nd.arg);
                    return (
                      nd.op +
                      (nodePrec13(nd.arg) < u ? "(" + s + ")" : s)
                    );
                  }
                  case "member": {
                    const s = deparseArg(nd.target);
                    return (
                      (nd.target?.k === "binary" || nd.target?.k === "unary"
                        ? "(" + s + ")"
                        : s) +
                      "$" +
                      nd.name
                    );
                  }
                  case "index": {
                    const s = deparseArg(nd.target);
                    return (
                      (nd.target?.k === "binary" || nd.target?.k === "unary"
                        ? "(" + s + ")"
                        : s) +
                      (nd.double ? "[[" : "[") +
                      (nd.indexes || [])
                        .map((x) => (x ? deparseArg(x) : ""))
                        .join(", ") +
                      (nd.double ? "]]" : "]")
                    );
                  }
                  default:
                    return "";
                }
              };
              const makeNameR = (name, seen) => {
                // A4-R deparse是正（X 接頭辞）：実 R の make.names は、変換
                // 後の文字列ではなく元の名前の先頭文字で X 接頭辞の要否を
                // 決める（?make.names：名前は文字で始まるか、数字が続か
                // ない "." で始まらなければならない。先頭が記号・数字・
                // "_" 等なら X を付ける）。従来は変換後の先頭（数字または
                // ".＋数字"）だけで判定していたため、"-(1 + 1)" →
                // "..1...1."（実 R は "X..1...1."）、"!TRUE" → ".TRUE"
                // （実 R は "X.TRUE"）のように X が欠けていた。関数版
                // make.names（functions-advanced-char の makeNameOne）と
                // 同じ規則に揃える。
                const rawName = String(name);
                let out = rawName.replace(/[^\p{L}\p{N}._]/gu, ".");
                if (out === "") out = "X";
                else {
                  const cps = [...rawName];
                  const needX =
                    (!/\p{L}/u.test(cps[0]) && cps[0] !== ".") ||
                    (cps[0] === "." &&
                      cps.length > 1 &&
                      /\p{Nd}/u.test(cps[1]));
                  if (needX) out = "X" + out;
                }
                if (
                  ["if", "else", "repeat", "while", "function", "for", "in", "next", "break", "TRUE", "FALSE", "NULL", "Inf", "NaN", "NA"].includes(out)
                )
                  out += ".";
                if (seen) {
                  const base = out;
                  let k = 1;
                  while (seen.has(out)) out = base + "." + k++;
                  seen.add(out);
                }
                return out;
              };
              const checkNamesVal =
                named["check.names"] === undefined
                  ? true
                  : vec(named["check.names"])[0] !== false;
              // CONV-R2-RJS 是正：引数の「部品（component）」展開を、実 R
              // 4.3.3 の dataframe.R（data.frame 本体と as.data.frame の
              // 各メソッド）の規則に合わせた。従来は全引数を vec() で
              // 平坦化していたため、(1) 行列引数が nrow を寄与せず1列に
              // 潰れる（行数不一致が検出されず、列への展開もされない）、
              // (2) data.frame 引数が1列に潰れる、(3) リスト引数が要素
              // への展開をしない、(4) NULL 引数が無言で落ちる（実 R で
              // は0行の部品として扱われ、他の部品に行があれば
              // "arguments imply differing number of rows: 3, 0" の
              // エラーになる。B13-R の「NULL は結果から落ちる」という
              // 前提は実 R 4.3.3 の実測・原典と矛盾するため是正する）、
              // という4点で実 R と異なる形・値・エラー有無を返していた。
              // 規則の要点（原典どおり）：
              // - 各引数は as.data.frame 相当の部品へ変換する（df は
              //   その列群、行列は列ごとのベクトルと列名、リストは
              //   要素を引数として data.frame を再帰適用、NULL は
              //   0行0列、それ以外は名前なし1列）。
              // - 列名：部品の列が2本以上なら「タグ.列名」（タグが
              //   無ければ列名のみ。列名を持たない行列は位置番号）。
              //   1本なら部品側の列名が優先し、無ければタグ、それも
              //   無ければ引数式の deparse（リスト再帰では要素の値の
              //   deparse。実 R の as.data.frame.list が do.call で値を
              //   引数式にするため）。
              // - 行数規則：部品ごとの行数の最大値 nr に対し、短い
              //   部品は nr を割り切るときだけリサイクルし、それ以外
              //   は部品行数の一覧（重複を除いた出現順）つきでエラー。
              const fixEmptyNamesVal =
                named["fix.empty.names"] === undefined
                  ? true
                  : vec(named["fix.empty.names"])[0] !== false;
              const deparseScalar13 = (v) => {
                if (isNA(v)) return "NA";
                if (typeof v === "string")
                  return (
                    '"' +
                    v
                      .replace(/\\/g, "\\\\")
                      .replace(/"/g, '\\"')
                      .replace(/\n/g, "\\n")
                      .replace(/\r/g, "\\r")
                      .replace(/\t/g, "\\t") +
                    '"'
                  );
                if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
                if (typeof v === "number") {
                  if (Number.isNaN(v)) return "NaN";
                  if (v === Infinity) return "Inf";
                  if (v === -Infinity) return "-Inf";
                  return formatRNum(v);
                }
                if (v?.kind === "complex")
                  return (
                    formatRNum(v.re) +
                    (v.im < 0 ? "" : "+") +
                    formatRNum(v.im) +
                    "i"
                  );
                return "NULL";
              };
              const deparseValue13 = (v) => {
                // リスト再帰で要素の「式」に相当する、値の deparse。
                // 数値モデルが double 統一のため、実 R の整数型由来の
                // リテラル接尾辞（6L 等）までは再現しない。
                if (v === null || v === undefined) return "NULL";
                if (isList(v))
                  return (
                    "list(" +
                    v.items.map((el) => deparseValue13(el)).join(", ") +
                    ")"
                  );
                if (isMat(v))
                  return (
                    "matrix(" +
                    deparseValue13([...v]) +
                    ", nrow = " +
                    v.dim[0] +
                    ", ncol = " +
                    v.dim[1] +
                    ")"
                  );
                if (v?.kind === "data.frame") return "data.frame()";
                if (Array.isArray(v)) {
                  if (v.length === 0) return "numeric(0)";
                  if (v.length === 1) return deparseScalar13(v[0]);
                  if (
                    v.length >= 2 &&
                    v.every(
                      (el) => typeof el === "number" && Number.isInteger(el),
                    )
                  ) {
                    const step = v[1] - v[0];
                    if (
                      (step === 1 || step === -1) &&
                      v.every((el, i) => i === 0 || el - v[i - 1] === step)
                    )
                      return (
                        formatRNum(v[0]) + ":" + formatRNum(v[v.length - 1])
                      );
                  }
                  return (
                    "c(" + v.map((el) => deparseScalar13(el)).join(", ") + ")"
                  );
                }
                return deparseScalar13(v);
              };
              const toComponent13 = (v) => {
                if (v === null || v === undefined)
                  return { cols: [], nrows: 0 };
                if (v?.kind === "data.frame")
                  return {
                    cols: Object.entries(v.columns).map(([nm, values]) => ({
                      name: nm,
                      values: [...values],
                    })),
                    nrows: dfNrow(v),
                    // CONV-R3-RJS：行名の引き継ぎ候補（実 R の
                    // data.frame は部品の行名を引き継ぐ）。
                    rn: Array.isArray(v.rowNames) ? [...v.rowNames] : null,
                  };
                if (isMat(v)) {
                  const [nr, nc] = v.dim;
                  const collabs = matDimnames(v)[1];
                  const cols = [];
                  for (let j = 0; j < nc; j++) {
                    let nm = null;
                    if (collabs) {
                      const c = collabs[j];
                      nm = isNA(c)
                        ? "NA"
                        : c === "" || c === null || c === undefined
                          ? "V" + (j + 1)
                          : String(c);
                    }
                    cols.push({
                      name: nm,
                      values: Array.from(
                        { length: nr },
                        (_, i) => v[j * nr + i],
                      ),
                    });
                  }
                  return {
                    cols,
                    nrows: nr,
                    // CONV-R3-RJS：行列部品の dimnames の行ラベルも
                    // 行名の引き継ぎ候補になる（実 R 4.3.3 実測）。
                    rn: matDimnames(v)[0]
                      ? matDimnames(v)[0].map((c) =>
                          isNA(c) ? "NA" : String(c),
                        )
                      : null,
                  };
                }
                if (isList(v)) {
                  const tags = listNames(v);
                  return buildComponents13(
                    v.items.map((el, j) => ({
                      tag: tags && tags[j] ? tags[j] : undefined,
                      value: el,
                      deparse: deparseValue13(el),
                    })),
                  );
                }
                const values = vec(v);
                return {
                  cols: [{ name: null, values }],
                  nrows: values.length,
                };
              };
              const buildComponents13 = (argList) => {
                const perArg = [];
                const nrowsList = [];
                const rnList = [];
                for (const a of argList) {
                  const comp = toComponent13(a.value);
                  nrowsList.push(comp.nrows);
                  rnList.push(comp.rn ?? null);
                  let names;
                  if (comp.cols.length > 1)
                    names = comp.cols.map((c, j) => {
                      const base =
                        c.name !== null && c.name !== undefined
                          ? c.name
                          : String(j + 1);
                      return a.tag ? a.tag + "." + base : base;
                    });
                  else if (comp.cols.length === 1) {
                    const nm = comp.cols[0].name;
                    names = [
                      nm !== null && nm !== undefined
                        ? nm
                        : a.tag
                          ? a.tag
                          : a.deparse,
                    ];
                  } else names = [];
                  perArg.push({ names, cols: comp.cols });
                }
                const nr = Math.max(0, ...nrowsList);
                for (let i = 0; i < nrowsList.length; i++) {
                  const cr = nrowsList[i];
                  if (cr < nr && !(cr > 0 && nr % cr === 0))
                    api.fail(
                      "arguments imply differing number of rows: " +
                        [...new Set(nrowsList)].join(", "),
                      node,
                    );
                }
                const out = [];
                perArg.forEach((pa, i) => {
                  const cr = nrowsList[i];
                  pa.cols.forEach((c, j) => {
                    out.push({
                      name: pa.names[j],
                      values:
                        cr > 0 && cr < nr
                          ? Array.from(
                              { length: nr },
                              (_, k) => c.values[k % cr],
                            )
                          : c.values,
                    });
                  });
                });
                // CONV-R3-RJS：行名は部品から引き継ぐ（実 R 4.3.3 の
                // data.frame の規則：引数順で最初に長さの合う行名を
                // 持つ部品が優先される。リサイクルされる短い部品の
                // 行名は警告つきで破棄される）。
                let inheritedRn = null,
                  rnShortSeen = false;
                for (const c of rnList) {
                  if (!c) continue;
                  if (c.length === nr) {
                    inheritedRn = c;
                    break;
                  }
                  rnShortSeen = true;
                }
                if (!inheritedRn && rnShortSeen)
                  api.note(
                    s,
                    node,
                    "row names were found from a short variable and have been discarded",
                    "warning",
                  );
                return { cols: out, nrows: nr, rn: inheritedRn };
              };
              const built13 = buildComponents13(
                args.flatMap((a, i) => {
                  if (a.argName && DF_FORMALS.includes(a.argName)) return [];
                  return [
                    {
                      tag: a.argName ? a.argName : undefined,
                      value: vals[i],
                      deparse: deparseArg(a),
                    },
                  ];
                }),
              );
              const seen13 = new Set();
              const finalNames13 = built13.cols.map((c, i) => {
                let nm = c.name ?? "";
                if (fixEmptyNamesVal && nm === "") nm = "Var." + (i + 1);
                return checkNamesVal ? makeNameR(nm, seen13) : nm;
              });
              if (
                !checkNamesVal &&
                new Set(finalNames13).size !== finalNames13.length
              )
                api.fail(
                  "重複した列名はこのモデルでは表現できません（列名をキーとする表現のため、check.names = FALSE の重複名は名指しで停止します）",
                  node,
                );
              const cols = Object.fromEntries(
                built13.cols.map((c, i) => [finalNames13[i], c.values]),
              );
              const n = built13.nrows;
              const rowNames = named["row.names"];
              if (rowNames !== undefined && rowNames !== null) {
                const rn = vec(rowNames);
                // R28-N17：列が無い場合は行数を row.names 自体が決める
                // （実 R の data.frame(row.names = ...) は0列×N行を作る）。
                // 従来は行数を列の長さから導出するため、この形が虚偽の
                // 長さエラーになっていた。
                if (rn.length !== n && Object.keys(cols).length)
                  api.fail(
                    "row names supplied are of the wrong length",
                    node,
                  );
                return {
                  kind: "data.frame",
                  columns: cols,
                  rowNames: rn,
                };
              }
              // CONV-R3-RJS：明示の row.names が無い場合は部品から
              // 引き継いだ行名を使う（実 R 4.3.3 実測）。
              // CONV-R4-RJS：明示の row.names=NULL は「無い」とは別で、
              // 実 R は引き継ぎをせず既定の行名にする（実 R 4.3.3 実測：
              // data.frame(d0, row.names=NULL) は部品の行名でなく
              // "1","2" を返す）。named は指定された名前付き引数だけを
              // 含むため、キーの有無で区別できる。
              if (!Object.hasOwn(named, "row.names") && built13.rn)
                return {
                  kind: "data.frame",
                  columns: cols,
                  rowNames: built13.rn,
                };
              return {
                kind: "data.frame",
                columns: cols,
              };
            }
            case "nrow":
              // R28-N17：行数は dfNrow（rowNames＝実 R の row.names 属性
              // 相当を優先）で数え、0列でも保持される。
              // EXP2-X5：行列は dim の第1要素。
              return x?.kind === "data.frame"
                ? dfNrow(x)
                : isMat(x)
                  ? x.dim[0]
                  : null;
            case "ncol":
              return x?.kind === "data.frame"
                ? Object.keys(x.columns).length
                : isMat(x)
                  ? x.dim[1]
                  : null;
            case "names":
              if (x?.kind === "data.frame") return Object.keys(x.columns);
              if (isList(x))
                return listNames(x)
                  ? listNames(x).map((n) => (n === null || n === undefined ? NA : n))
                  : null;
              return namesOf(x)
                ? namesOf(x).map((n) => (n === null || n === undefined ? NA : n))
                : null;
            case "seq_len": {
              // B13-R（R7-85／245）：小数は切り捨て、NULL／空文字列／
              // NA／負数は実 R の
              // "argument must be coercible to non-negative integer"
              // で停止する。従来は Number(NULL) = 0 の読み替えで
              // 空ベクトルになっていた。
              const els13 = x === null || x === undefined ? [] : vec(x);
              const el13 = els13[0];
              if (
                els13.length !== 1 ||
                isNA(el13) ||
                isNaNVal(el13) ||
                typeof el13 === "string" ||
                el13 === null ||
                el13 === undefined
              )
                api.fail(
                  "argument must be coercible to non-negative integer",
                  node,
                );
              let n = Math.trunc(Number(el13));
              if (!Number.isFinite(n) || n < 0)
                api.fail(
                  "argument must be coercible to non-negative integer",
                  node,
                );
              if (n > 10000) api.fail("ベクトル長の上限です", node);
              return Array.from({ length: n }, (_, i) => i + 1);
            }
            case "seq": {
              // CONV-R5-RJS：実 R の部分一致（一意な前方一致）を seq の
              // 仮引数にも適用する（seq(1, 5, len = 3) は実 R 4.3.3 で
              // length.out として受理されることを実測）。付け替えは
              // この呼び出し専用の named に対して行う。
              const SEQ_FORMALS13 = ["from", "to", "by", "length.out", "along.with"];
              for (const k of Object.keys(named)) {
                if (SEQ_FORMALS13.includes(k)) continue;
                const cand = SEQ_FORMALS13.filter(
                  (f) => !Object.hasOwn(named, f) && f.startsWith(k),
                );
                if (cand.length === 1) {
                  named[cand[0]] = named[k];
                  delete named[k];
                }
              }
              // RG-15: length.out / along.with are implemented, and any other
              // named argument is refused by name instead of being dropped.
              for (const k of Object.keys(named))
                if (!["from", "to", "by", "length.out", "along.with"].includes(k))
                  api.fail(`seqの引数 ${k} は説明に対応していません`, node);
              // R27-N21〜N23：seq.default の公式ソース（seq.R）の構造に
              // 沿って書き直す。従来は (1) length.out に整数を必須化し
              // 分数を虚偽原因で停止していた（公式 ?seq は seq／seq.int
              // では分数は切り上げと明記し、ソースも ceiling() 実装）、
              // (2) 省略形（seq() 等）が「to／length.out／along.with の
              // いずれかが必要」という独自前提で虚偽停止し、NULL 端点が
              // 既定値1への化けで誤値を返していた（ソースでは from／to
              // の既定値は各1で、長さ0の端点は長さエラー）、
              // (3) 全ての検証失敗が "wrong sign in by argument" に
              // 一律化されていた（ソースは検証項目ごとに別の stop を持つ）。
              // 引数の有無は「与えられたか」で判定する（NULL は値として
              // 与えられたものとして扱い、既定値へ化かさない）。
              const hasArg = (key, idx) =>
                  Object.hasOwn(named, key) || pos[idx] !== undefined,
                argVal = (key, idx) =>
                  Object.hasOwn(named, key) ? named[key] : pos[idx];
              const hasTo = hasArg("to", 1),
                hasBy = hasArg("by", 2);
              // R26-N24：引数が from ただ1つだけの形（?seq の第5の用法）。
              // 長さ1の数値なら 1:from（seq(0) でも c(1, 0)。S 互換として
              // ?seq が明記）、それ以外は 1:length(from)（長さ0なら空）。
              // 従来は seq_len 相当の長さ解釈に寄っており、seq(0) が空、
              // seq(-1) が c(1) になっていた。また単項マイナスの結果や
              // c(5) のような長さ1ベクトルは配列で運ばれるため、要素を
              // vec() で取り出してから判定しないと数値形を取り逃がす。
              const isSoleFrom =
                !hasTo &&
                !hasBy &&
                !hasArg("length.out", 3) &&
                !hasArg("along.with", 4) &&
                ((pos.length === 1 && !Object.keys(named).length) ||
                  (pos.length === 0 &&
                    Object.keys(named).length === 1 &&
                    named.from !== undefined));
              if (isSoleFrom) {
                const v = pos.length === 1 ? pos[0] : named.from;
                if (v === null) return [];
                const lf =
                  v?.kind === "data.frame"
                    ? Object.keys(v.columns).length
                    : vec(v).length;
                const el = lf === 1 ? vec(v)[0] : undefined;
                if (lf === 1 && typeof el === "number") {
                  if (!Number.isFinite(el))
                    api.fail("NA/NaN argument", node);
                  // アプリ自身のコロン演算子（1:el）と同じ意味論。
                  const by0 = el >= 1 ? 1 : -1,
                    cnt = Math.floor(Math.abs(el - 1)) + 1;
                  if (cnt > 10000) api.fail("ベクトル長の上限です", node);
                  return Array.from(
                    { length: cnt },
                    (_, i) => 1 + i * by0,
                  );
                }
                if (lf > 10000) api.fail("ベクトル長の上限です", node);
                return Array.from({ length: lf }, (_, i) => i + 1);
              }
              // 未確定の引数は判定できないため従来どおり未確定値にする
              // （位置引数の未確定は call() 冒頭の検査で先に処理される）。
              if (vals.some(isUnknown)) return derivedUnknown("seqの引数による", ...vals);
              const rLength = (v) =>
                v === null
                  ? 0
                  : v?.kind === "data.frame"
                    ? Object.keys(v.columns).length
                    : vec(v).length;
              // length.out／along.with の決定（seq.R の順序：along.with が
              // 優先し、length.out は長さ検査の後に ceiling で切り上げる）。
              let lengthOut;
              if (hasArg("along.with", 4))
                lengthOut = rLength(argVal("along.with", 4));
              else if (hasArg("length.out", 3)) {
                const raw = argVal("length.out", 3),
                  els = raw === null ? [] : vec(raw);
                if (!els.length)
                  api.fail(
                    "seqの length.out は長さ1で指定してください（'length.out' must be of length 1）",
                    node,
                  );
                const el = els[0];
                // B13-R（R7-250）：length.out の文字列は変換しない。
                // 公式 seq.R は length.out <- as.numeric(ceiling(
                // length.out)) であり、ceiling は文字列を受け付けない
                // （実 R は "non-numeric argument to mathematical
                // function" で停止する）。
                if (typeof el === "string")
                  api.fail(
                    "non-numeric argument to mathematical function",
                    node,
                  );
                if (isNA(el)) lengthOut = NaN;
                else if (
                  typeof el === "boolean" ||
                  (typeof el === "number" && Number.isInteger(el))
                )
                  lengthOut = Number(el);
                else
                  lengthOut = Math.ceil(
                    typeof el === "number"
                      ? el
                      : typeof el === "string" && el.trim() !== ""
                        ? Number(el)
                        : NaN,
                  );
              }
              // from／to の検証（seq.R の順序：両端点の長さ検査→有限性検査。
              // 文字列は as.numeric で変換され、変換できないものは有限でない
              // ものとして扱われる）。
              const endpointEl = (key, idx, label) => {
                const raw = argVal(key, idx);
                if (rLength(raw) !== 1)
                  api.fail(
                    `seqの ${label} は長さ1で指定してください（'${label}' must be of length 1）`,
                    node,
                  );
                return vec(raw)[0];
              };
              const finiteVal = (el, label) => {
                const num = isNA(el)
                  ? NaN
                  : typeof el === "number"
                    ? el
                    : typeof el === "boolean"
                      ? el
                        ? 1
                        : 0
                      : typeof el === "string" && el.trim() !== ""
                        ? Number(el)
                        : NaN;
                if (!Number.isFinite(num))
                  api.fail(
                    `seqの ${label} は有限の数で指定してください（'${label}' must be a finite number）`,
                    node,
                  );
                return num;
              };
              const fromEl = hasArg("from", 0)
                  ? endpointEl("from", 0, "from")
                  : undefined,
                toEl = hasTo ? endpointEl("to", 1, "to") : undefined;
              const from = fromEl === undefined ? 1 : finiteVal(fromEl, "from"),
                to = toEl === undefined ? 1 : finiteVal(toEl, "to");
              // by の値（長さ・型の検証は使う経路側で行う。seq.R では
              // by の長さ検査は length.out の無い経路の中にある）。
              let by;
              if (hasBy) {
                const raw = argVal("by", 2),
                  el = raw === null ? undefined : vec(raw)[0];
                if (typeof el === "string")
                  api.fail(
                    "seqの by は数値で指定してください（non-numeric argument to binary operator）",
                    node,
                  );
                by = isNA(el)
                  ? NaN
                  : typeof el === "boolean"
                    ? el
                      ? 1
                      : 0
                    : typeof el === "number"
                      ? el
                      : NaN;
                if (lengthOut === undefined && rLength(raw) !== 1)
                  api.fail(
                    "seqの by は長さ1で指定してください（'by' must be of length 1）",
                    node,
                  );
              }
              if (lengthOut !== undefined) {
                if (!Number.isFinite(lengthOut) || lengthOut < 0)
                  api.fail(
                    "seqの length.out は0以上の数で指定してください（'length.out' must be a non-negative number）",
                    node,
                  );
                if (lengthOut > 10000) api.fail("ベクトル長の上限です", node);
                if (lengthOut === 0) return [];
                if (hasBy) {
                  // seq.R：from／to／by／length.out の全指定は過剰指定。
                  if (hasArg("from", 0) && hasTo)
                    api.fail("seqの引数が多すぎます（too many arguments）", node);
                  if (hasTo && !hasArg("from", 0))
                    return Array.from(
                      { length: lengthOut },
                      (_, i) => to - (lengthOut - 1 - i) * by,
                    );
                  return Array.from(
                    { length: lengthOut },
                    (_, i) => from + i * by,
                  );
                }
                if (!hasTo)
                  return Array.from(
                    { length: lengthOut },
                    (_, i) => from + i,
                  );
                // seq.R：length.out 指定で from が省略され to が与えられた
                // 場合は、from を to - (length.out - 1) で逆算する
                // （seq(to = 5, length.out = 3) は c(3, 4, 5)）。
                if (!hasArg("from", 0)) {
                  const start = to - (lengthOut - 1);
                  return Array.from(
                    { length: lengthOut },
                    (_, i) => start + i,
                  );
                }
                if (lengthOut === 1) return [from];
                const byVal = (to - from) / (lengthOut - 1);
                return Array.from(
                  { length: lengthOut },
                  (_, i) => from + i * byVal,
                );
              }
              if (!hasBy) {
                const step = to >= from ? 1 : -1,
                  n = Math.floor((to - from) / step) + 1;
                if (n > 10000) api.fail("ベクトル長の上限です", node);
                return Array.from({ length: n }, (_, i) => from + i * step);
              }
              const del = to - from;
              // seq.R：del == 0 かつ to == 0 のときは by の検証より先に to。
              if (del === 0 && to === 0) return [to];
              const ratio = del / by;
              if (!Number.isFinite(ratio)) {
                if (by === 0 && del === 0) return [from];
                api.fail(
                  "seqの by が不正です（invalid '(to - from)/by'）",
                  node,
                );
              }
              if (ratio < 0)
                api.fail(
                  "seqの by の符号が from から to への向きと合っていません（wrong sign in 'by' argument）",
                  node,
                );
              const n = Math.floor(ratio + 1e-10) + 1;
              if (n > 10000) api.fail("ベクトル長の上限です", node);
              return Array.from({ length: n }, (_, i) => from + i * by);
            }
            case "rep": {
              // CONV-R5-RJS：seq と同様に部分一致（一意な前方一致）を
              // 付け替えてから検証する（rep(1:2, tim = 2) は実 R 4.3.3
              // で受理されることを実測）。
              const REP_FORMALS13 = ["x", "times", "length.out", "each"];
              for (const k of Object.keys(named)) {
                if (REP_FORMALS13.includes(k)) continue;
                const cand = REP_FORMALS13.filter(
                  (f) => !Object.hasOwn(named, f) && f.startsWith(k),
                );
                if (cand.length === 1) {
                  named[cand[0]] = named[k];
                  delete named[k];
                }
              }
              // RG-15: each / length.out / vector times are implemented;
              // unknown named arguments are refused by name.
              for (const k of Object.keys(named))
                if (!["x", "times", "length.out", "each"].includes(k))
                  api.fail(`repの引数 ${k} は説明に対応していません`, node);
              // B13-R（R7-154）：照合済みの仮引数を使う（x を名前付きで
              // 渡したとき位置引数は times に割り当たる）。
              const matchedR = matchArgs(["x", "times", "length.out", "each"]);
              const xValR = matchedR.x?.present ? matchedR.x.value : x;
              // B13-R（R7-85／251）：回数引数は小数を切り捨て、NULL／
              // 空文字列／NA／負数は実 R の invalid argument で停止する。
              // 明示された NULL を ?? で省略扱いにしないよう、照合結果の
              // present で有無を判定する。
              const countArg = (entry, label) => {
                const raw = entry.value;
                if (raw === null)
                  api.fail(`invalid '${label}' argument`, node);
                const els = vec(raw),
                  el = els[0];
                if (
                  els.length !== 1 ||
                  isNA(el) ||
                  isNaNVal(el) ||
                  el === null ||
                  el === undefined ||
                  (typeof el !== "number" && typeof el !== "boolean" &&
                    typeof el !== "string") ||
                  (typeof el === "string" &&
                    (el.trim() === "" || Number.isNaN(Number(el))))
                )
                  api.fail(`invalid '${label}' argument`, node);
                const n = Math.trunc(Number(el));
                if (!Number.isFinite(n) || n < 0)
                  api.fail(`invalid '${label}' argument`, node);
                return n;
              };
              const each = matchedR.each?.present
                ? countArg(matchedR.each, "each")
                : 1;
              const loR = matchedR["length.out"]?.present
                ? countArg(matchedR["length.out"], "length.out")
                : undefined;
              // B13-R（R7-84）：rep(NULL) は常に NULL（公式 ?rep の
              // Note）。length.out 指定時は警告付きで NULL。
              if (xValR === null) {
                if (loR !== undefined)
                  api.note(
                    s,
                    node,
                    "length.out specified with NULL x - returning NULL",
                    "warning",
                  );
                return null;
              }
              const base = vec(xValR),
                baseNames = namesOf(xValR);
              // each 展開後の仮想列（実体化せず index で引く。巨大な
              // each／times でも上限判定を先に行える：R7-86）。
              const eachLen = base.length * each;
              const eachAt = (k) => Math.floor(k / each) % base.length;
              const buildFrom = (total, indexOf) => {
                if (total > 10000) api.fail("ベクトル長の上限です", node);
                const valsOut = [],
                  namesOut = [];
                for (let i = 0; i < total; i++) {
                  const bi = indexOf(i);
                  valsOut.push(base[bi]);
                  namesOut.push(baseNames?.[bi] ?? null);
                }
                // バッチ73（R-MATCHARG-R30-02）：長さ0の結果
                // （rep("a", 0) 等）でも x の型を保持する。
                // バッチ75（R-PMATCH-R32-01）：複素数ベクトルの反復結果は
                // 全要素 NA でも複素数型を保持する（rep(as.complex(NA), 2)
                // の prettyNum(width=10) は実 R で長さ22）。
                const built = withEmptyCtype(
                  withNames(
                    valsOut,
                    // R29-N17：x に名前属性が無ければ結果にも付けない
                    baseNames ? namesOut : null,
                  ),
                  [xValR],
                );
                if (built.length && isCxVec(xValR)) built.ctype = "complex";
                return built;
              };
              // B13-R（R7-81）：length.out があれば times より優先し、
              // each 展開後の列を length.out まで再利用する
              // （times = 0 でも空にならない）。
              if (loR !== undefined) {
                if (!base.length) return withEmptyCtype([], [xValR]);
                return buildFrom(loR, (i) => eachAt(i % eachLen));
              }
              if (matchedR.times?.present) {
                const raw = matchedR.times.value;
                if (raw === null)
                  api.fail("invalid 'times' argument", node);
                if (Array.isArray(raw) && raw.length !== 1) {
                  if (raw.length !== base.length)
                    api.fail(
                      "repの times（ベクトル）の長さが x の長さと一致しません",
                      node,
                    );
                  if (each !== 1)
                    api.fail(
                      "repの times（ベクトル）と each の併用は説明に対応していません",
                      node,
                    );
                  const counts = raw.map((cnt) => {
                    if (
                      isNA(cnt) ||
                      isNaNVal(cnt) ||
                      (typeof cnt !== "number" && typeof cnt !== "boolean") ||
                      Math.trunc(Number(cnt)) < 0
                    )
                      api.fail("invalid 'times' argument", node);
                    return Math.trunc(Number(cnt));
                  });
                  const total = counts.reduce((p, q) => p + q, 0);
                  if (total > 10000) api.fail("ベクトル長の上限です", node);
                  const valsOut = [],
                    namesOut = [];
                  base.forEach((v, i) => {
                    for (let j = 0; j < counts[i]; j++) {
                      valsOut.push(v);
                      namesOut.push(baseNames?.[i] ?? null);
                    }
                  });
                  // バッチ75（R-PMATCH-R32-01）：ベクトル times 形でも
                  // 複素数型を保持する（buildFrom と同規則）。
                  const builtVec = withEmptyCtype(
                    withNames(valsOut, baseNames ? namesOut : null),
                    [xValR],
                  );
                  if (builtVec.length && isCxVec(xValR))
                    builtVec.ctype = "complex";
                  return builtVec;
                }
                const n = countArg(matchedR.times, "times");
                if (!base.length) return withEmptyCtype([], [xValR]);
                return buildFrom(eachLen * n, (i) => eachAt(i % eachLen));
              }
              if (!base.length) return withEmptyCtype([], [xValR]);
              return buildFrom(eachLen, (i) => eachAt(i));
            }
            case "read.csv": {
              if (!Object.hasOwn(s.model.files || {}, x))
                api.fail("モデルにファイルがありません：" + x, node);
              // R25-N24：ファイルの表現で経路を分ける。文字列（cat で
              // 書いたテキスト、モデル JSON で文字列として与えた
              // ファイル）は ?read.table の read.csv 既定値でパースし、
              // パース済みオブジェクト（種まき）は従来どおり返す。
              // 仮引数は read.csv(file, header=TRUE, sep=",", quote="\"",
              // dec=".", fill=TRUE, comment.char="", ...) の順。
              const optScalar = (key, posIdx, fallback) => {
                const v = named[key] ?? (posIdx === null ? undefined : pos[posIdx]);
                const s = v === undefined ? undefined : vec(v)[0];
                return s === undefined || isNA(s) ? fallback : s;
              };
              const csvOpts = {
                header: optScalar("header", 1, true) !== false,
                sep: optScalar("sep", 2, ","),
                quote: optScalar("quote", 3, '"'),
                dec: optScalar("dec", 4, "."),
                fill: optScalar("fill", 5, true) !== false,
                naStrings:
                  named["na.strings"] === undefined
                    ? ["NA"]
                    : vec(named["na.strings"]).map(String),
                checkNames: optScalar("check.names", null, true) !== false,
                colNames:
                  named["col.names"] === undefined
                    ? undefined
                    : vec(named["col.names"]),
                rowNames: named["row.names"],
                // B13-R（R7-242）：skip／nrows はスカラーとして取り出す
                // （従来は配列のまま parseCsvText へ渡り、整数判定に
                // 落ちて無言で無視されていた）。
                skip:
                  named.skip === undefined ? undefined : vec(named.skip)[0],
                nrows:
                  named.nrows === undefined ? undefined : vec(named.nrows)[0],
                colClasses:
                  named["colClasses"] === undefined
                    ? undefined
                    : vec(named["colClasses"]).map(String),
              };
              const stored = s.model.files[x];
              if (typeof stored === "string") {
                try {
                  return parseCsvText(stored, csvOpts);
                } catch (e) {
                  api.fail(e.message, node);
                }
              }
              // B13-R（R7-242）：種まき data.frame 経路でも nrows／
              // colClasses／skip／na.strings を無言で無視しない。これらが
              // 明示された場合は、実ファイルがテキストであるのと同じく
              // CSV テキストへ戻してパースする（header=FALSE の従来経路
              // と同じ扱い）。
              const needsTextParse =
                stored?.kind === "data.frame" &&
                (csvOpts.header === false ||
                  csvOpts.nrows !== undefined ||
                  csvOpts.colClasses !== undefined ||
                  csvOpts.skip !== undefined ||
                  Object.hasOwn(named, "na.strings"));
              if (needsTextParse) {
                try {
                  return parseCsvText(dfToCsvText(stored), csvOpts);
                } catch (e) {
                  api.fail(e.message, node);
                }
              }
              const cloned = structuredClone(stored);
              if (cloned?.kind === "data.frame") {
                if (Array.isArray(csvOpts.colNames) && csvOpts.colNames.length) {
                  const keys = Object.keys(cloned.columns);
                  cloned.columns = Object.fromEntries(
                    keys.map((k, i) => [String(csvOpts.colNames[i] ?? k), cloned.columns[k]]),
                  );
                }
                if (csvOpts.rowNames !== undefined && csvOpts.rowNames !== null) {
                  const rn = csvOpts.rowNames,
                    keys = Object.keys(cloned.columns),
                    key =
                      typeof rn === "number"
                        ? keys[rn - 1]
                        : typeof rn === "string" && keys.includes(rn)
                          ? rn
                          : undefined;
                  if (Array.isArray(rn))
                    cloned.rowNames = rn.map(String);
                  else if (key !== undefined) {
                    cloned.rowNames = cloned.columns[key].map((v) =>
                      isNA(v) ? "NA" : String(v),
                    );
                    delete cloned.columns[key];
                  }
                }
              }
              return cloned;
            }
            default:
              // 修正バッチ95（R33-22 R表面）：同根の第2サイト。
              // 未収録名のうち定義済み変数なら原因を伝える。
              if (!IMPLEMENTED.has(name) && Object.hasOwn(s.vars ?? {}, name))
                api.fail(name + " は関数ではありません（定義済みの値は呼び出せません）", node);
              // 修正バッチ96（F20-R-01／CP0-3）：第1サイトと同根。
              // 組み込み定数・予約定数の呼び出しを未対応と誤帰属しない。
              if (!IMPLEMENTED.has(name) && RESERVED_CONSTANTS.includes(name))
                api.fail(name + " は関数ではありません（予約定数は呼び出せません）", node);
              if (
                !IMPLEMENTED.has(name) &&
                (advancedConstants.has(name) ||
                  advancedNAConstants.has(name) ||
                  name === "T" ||
                  name === "F")
              )
                api.fail(name + " は関数ではありません（組み込み定数は呼び出せません）", node);
              api.fail("このR関数は説明に対応していません：" + name, node);
          }
        },
        // RG-04: assignment / bare-expression narration must use the same
        // R notation as print output and the final state (show), not the
        // shared JavaScript formatting. Compound assignments (+= etc.),
        // which are not R syntax, keep the shared narration.
        step(n, s, api) {
          if (n.k === "each") {
            // R26-N6 兄弟表面：for の反復変数も束縛であるため、予約定数を
            // 反復変数にすることは代入と同じく名指しで停止する
            // （従来は NA／TRUE 等が黙って再束縛されていた）。
            if (RESERVED_CONSTANTS.includes(n.name))
              api.fail(
                `代入先が不正です：${n.name} には代入できません`,
                n,
                "SyntaxError",
              );
            // R24-N27：R の for は対象をベクトルとして評価する（?Control／
            // R Language Definition）。NULL・長さ0では0回実行して継続し、
            // スカラーは長さ1ベクトルとして1回実行する。共有基盤の loop()
            // は配列以外を一律「未確定または配列でない」という事実と異なる
            // 理由で止めるため、R の意味論はこちらで実施する（反復の手順
            // 表記と上限は基盤の loop() に倣う）。データフレームは実 R
            // どおり列ごとに繰り返す。
            let coll = api.read(n.collection, s);
            if (isUnknown(coll))
              unsupported(
                "未確定の繰り返し対象（実行時に決まる値のため反復回数を確定できません）",
                n.line,
              );
            let values;
            if (coll === null) values = [];
            else if (coll?.kind === "data.frame")
              values = Object.values(coll.columns);
            else if (Array.isArray(coll)) values = coll;
            else if (isNA(coll) || typeof coll !== "object") values = [coll];
            else unsupported("リスト形式の繰り返し対象", n.line);
            let active = [s],
              done = [];
            for (let i = 0; active.length; i++) {
              let next = [];
              for (let st of active) {
                if (st.halt || st.signal) {
                  done.push(st);
                  continue;
                }
                if (i >= values.length) {
                  api.note(st, n, `${i}回実行してループを終了します`);
                  done.push(st);
                  continue;
                }
                if (i >= LIMITS.iterations) {
                  api.note(st, n, "ループ上限で説明を停止しました", "limit");
                  st.halt = true;
                  done.push(st);
                  continue;
                }
                st.vars[n.name] = structuredClone(values[i]);
                api.note(st, n, `繰り返し ${i + 1}回目`);
                st.loopDepth = (st.loopDepth || 0) + 1;
                (st.loopIterations ??= []).push(i + 1);
                for (let out of api.run(n.body, [st])) {
                  out.loopDepth--;
                  out.loopIterations.pop();
                  if (out.signal === "break") {
                    out.signal = null;
                    done.push(out);
                  } else if (out.halt || out.signal === "return")
                    done.push(out);
                  else {
                    out.signal = null;
                    next.push(out);
                  }
                }
              }
              active = next;
            }
            return [...done, ...active];
          }
          // R26-N6：予約定数への代入は、複合代入（+= 等、共有基盤側で
          // 処理される形）も含めてここで先に名指す。基盤側の R 分の
          // 列挙は TRUE／FALSE／NULL のみで、NA 系・Inf・NaN が届かない
          // ためである。->（右辺代入）と <<- はパーサ段階で「未対応」と
          // 名指し停止する形であり、黙った再束縛にはならない。
          if (
            n.k === "assign" &&
            n.target?.k === "var" &&
            RESERVED_CONSTANTS.includes(n.target.name)
          )
            api.fail(
              `代入先が不正です：${n.target.name} には代入できません`,
              n,
              "SyntaxError",
            );
          if (n.k === "assign" && !["+=", "-=", "*=", "/="].includes(n.op)) {
            // R25-N8（R 分）：この step は共有基盤の assign を迂回するため、
            // 基盤側の代入ターゲット検証（R24-N12）が届かず、右辺を先に
            // 読んで未定義名を誤って指していた（1 <- x 等）。また予約
            // リテラル（TRUE／FALSE／NULL）は var ノードとして運ばれ、
            // NULL <- 5 が黙って受理されていた。右辺の評価より前に、
            // 基盤と同じ形の検証をここで行う（T／F は R では再代入可能な
            // 変数なので対象に含めない）。
            // R26-N6 で対象を ?Reserved の定数全て（RESERVED_CONSTANTS）
            // へ拡張した。上の複合代入を含む検証と重なるが、文言・分類は
            // 同一である。
            // R28-N18：関数呼び出し形の代入先は、R では置換関数（replacement
            // function）の代入形であり一律に不正ではない。?names の Usage に
            // names(x) <- value が明記された names だけを実装し、それ以外の
            // 置換関数（colnames／rownames／length 等、読み取り自体が未対応の
            // ものを含む）は関数名を挙げて未対応と名指す。従来は全て
            // 「関数呼び出しの結果には代入できません」という虚偽原因で
            // 停止していた。names(x)[i] <- 値 の部分更新（?names の examples
            // が示す一般規則）も同じ経路で処理する。
            if (
              n.target?.k === "call" ||
              (n.target?.k === "index" && n.target.target?.k === "call")
            ) {
              const callNode = n.target.k === "call" ? n.target : n.target.target,
                fname =
                  callNode.target?.k === "var" ? callNode.target.name : null;
              if (fname !== "names")
                api.fail(
                  `代入先が不正です：${fname ? fname + "()" : "関数呼び出し"}への代入（置換関数 ${fname ? fname + "<-" : "…<-"}）は説明に対応していません`,
                  n,
                  "SyntaxError",
                );
              if ((callNode.args || []).length !== 1)
                api.fail("names への代入は names(対象) の形で指定してください", n, "SyntaxError");
              const inner = callNode.args[0];
              if (!["var", "member"].includes(inner?.k))
                api.fail(
                  "代入先が不正です：names() の引数は変数（またはデータフレームの列）で指定してください",
                  n,
                  "SyntaxError",
                );
              // 予約定数への再束縛は不可（NULL は値そのものが対象で、
              // names(NULL) <- NULL の無操作と長さエラーを下で裁定する）。
              if (
                inner.k === "var" &&
                inner.name !== "NULL" &&
                RESERVED_CONSTANTS.includes(inner.name)
              )
                api.fail(
                  `代入先が不正です：${inner.name} には代入できません`,
                  n,
                  "SyntaxError",
                );
              // 代入先の検証・読み取りは右辺より先（未定義名を先に名指す）。
              const obj = api.read(inner, s);
              if (isUnknown(obj))
                api.fail("未確定の値には名前を設定できません", n);
              const v = api.read(n.value, s);
              if (isUnknown(v))
                api.fail("未確定の名前は設定できません", n);
              // 部分更新 names(x)[i] <- 値 は、現在の名前へ添字代入した
              // 結果を names(x) <- 結果 として適用する（実 R の一般規則）。
              let effective = v;
              if (n.target.k === "index") {
                if (n.target.indexes.length !== 1 || n.target.indexes[0] === null)
                  api.fail("names() への部分代入は添字1つで指定してください", n, "SyntaxError");
                const idx = vec(api.read(n.target.indexes[0], s))[0];
                if (!Number.isInteger(idx) || idx < 1)
                  api.fail("subscript out of bounds", n);
                const cur =
                  obj?.kind === "data.frame"
                    ? Object.keys(obj.columns)
                    : (namesOf(obj) ?? Array.from(
                        { length: Array.isArray(obj) ? obj.length : obj === null ? 0 : 1 },
                        () => null,
                      ));
                const cand = [...cur];
                while (cand.length < idx) cand.push(null);
                const el0 = v === null ? null : vec(v)[0];
                cand[idx - 1] =
                  el0 === null || el0 === undefined || isNA(el0)
                    ? null
                    : typeof el0 === "boolean"
                      ? el0
                        ? "TRUE"
                        : "FALSE"
                      : String(el0);
                effective = cand;
              }
              const label = exprLabel(callNode) || "names(...)";
              if (obj?.kind === "data.frame") {
                if (effective === null)
                  api.fail(
                    "names() への代入でデータフレームの列名を全て外す形は説明に対応していません（このモデルでは列名が列の正本のため）",
                    n,
                    "SyntaxError",
                  );
                if (!Array.isArray(effective) && typeof effective === "object")
                  api.fail("names への代入の値が不正です", n);
                const vals = vec(effective),
                  ncol = Object.keys(obj.columns).length;
                if (vals.length > ncol)
                  api.fail(
                    `'names' attribute [${vals.length}] must be the same length as the vector [${ncol}]`,
                    n,
                  );
                // 公式ソース attrib.c の namesgets：value は as.character
                // で強制し、短い場合は NA で埋める。データフレームの NA の
                // 列名は本モデル（列名がキー）では表現できないため、R でも
                // 名前なしの同義プレースホルダとされる "" で表す。
                const newNames = Array.from({ length: ncol }, (_, i) => {
                  const el = vals[i];
                  if (el === undefined || el === null || isNA(el)) return "";
                  return typeof el === "string" ? el : String(el);
                });
                if (new Set(newNames).size !== newNames.length)
                  api.fail(
                    "重複した列名はこのモデルでは表現できません（実 R では重複した列名も許されますが、列名をキーとする表現のため名指しで停止します）",
                    n,
                  );
                const oldCols = obj.columns;
                obj.columns = Object.fromEntries(
                  Object.keys(oldCols).map((k, i) => [newNames[i], oldCols[k]]),
                );
                api.note(s, n, `${label} に ${show(v)} を代入します`);
                return [s];
              }
              if (obj === null) {
                // 実 R の特例：存在しない名前の除去（names(NULL) <- NULL）
                // だけは無操作で受理し、それ以外は長さ0との不一致で停止。
                if (effective === null) {
                  api.note(s, n, `${label} に ${show(v)} を代入します`);
                  return [s];
                }
                api.fail(
                  `'names' attribute [${vec(effective).length}] must be the same length as the vector [0]`,
                  n,
                );
              }
              // ベクトル（配列・スカラー・NA）。長さは要素数（スカラーは1）。
              const isArr = Array.isArray(obj),
                len = isArr ? obj.length : 1;
              if (effective === null) {
                if (isArr) delete obj.names;
                api.note(s, n, `${label} に ${show(v)} を代入します`);
                return [s];
              }
              const vals = vec(effective);
              if (vals.length > len)
                api.fail(
                  `'names' attribute [${vals.length}] must be the same length as the vector [${len}]`,
                  n,
                );
              // namesgets どおり as.character で強制し、短い value は
              // NA（本モデルの名前なし表現 null）で埋める。
              const newNames = Array.from({ length: len }, (_, i) => {
                const el = vals[i];
                if (el === undefined || el === null || isNA(el)) return null;
                return typeof el === "string"
                  ? el
                  : typeof el === "boolean"
                    ? el
                      ? "TRUE"
                      : "FALSE"
                    : String(el);
              });
              if (isArr) {
                // R29-N17：namesgets（attrib.c）は value をそのまま属性に
                // 付ける。全て "" や NA でも名前属性は残る（NULL になるのは
                // value が NULL のときだけ＝上の effective === null 分岐）。
                // 「実質的な名前が1つでもあるときだけ属性を持つ」という
                // センチネル規約は実 R に無い。
                obj.names = newNames;
                // member（df$列）の場合は列の配列そのものへ付けた名前が
                // データフレーム側からも見える（参照を共有するため）。
                api.note(s, n, `${label} に ${show(v)} を代入します`);
                return [s];
              }
              // スカラー・NA は長さ1ベクトルとして包んで名前を持たせる。
              // NA のセンチネル自体は共有物なので絶対に変更しない。
              const wrapped = [obj];
              wrapped.names = newNames; // R29-N17：スカラー側も同規則（上記参照）
              if (inner.k === "var") s.vars[inner.name] = wrapped;
              else api.write(inner, wrapped, s, n);
              api.note(s, n, `${label} に ${show(v)} を代入します`);
              return [s];
            }
            if (!["var", "index", "member"].includes(n.target?.k)) {
              const form =
                {
                  literal: "リテラル",
                  call: "関数呼び出しの結果",
                  binary: "演算の結果",
                  array: "配列リテラル",
                  record: "オブジェクトリテラル",
                  post: "++ / -- の結果",
                  unary: "単項演算の結果",
                  cond: "条件式の結果",
                  nullish: "条件式の結果",
                }[n.target?.k] || "この式";
              api.fail(
                `代入先が不正です：${form}には代入できません`,
                n,
                "SyntaxError",
              );
            }
            const v = api.read(n.value, s);
            api.write(n.target, v, s, n);
            // R27-N26：df$列 <- NULL の手順文は、効果（列の削除）に
            // 合わせる（「NULL を代入します」だけでは削除が見えない）。
            if (
              n.target?.k === "member" &&
              v === null &&
              api.read(n.target.target, s)?.kind === "data.frame"
            )
              api.note(
                s,
                n,
                `${targetName(n.target) || "対象"} に NULL を代入して列を削除します`,
              );
            else
              api.note(
                s,
                n,
                `${targetName(n.target) || "対象"} に ${show(v)} を代入します`,
              );
            return [s];
          }
          if (n.k === "expression" && n.value.k !== "post") {
            const before = s.trace.length;
            const v = api.read(n.value, s);
            if (s.trace.length === before)
              api.note(
                s,
                n,
                v == null
                  ? "処理を実行します（表示する戻り値はありません）"
                  : `式を評価します：${show(v)}`,
              );
            return [s];
          }
          return undefined;
        },
        groups: (p) => [
          {
            title: "ベクトル・データフレーム・変数",
            entries: Object.entries(p.vars).map(([k, v]) => [k, show(v)]),
          },
        ],
      },
      limits,
    );
    // R27-N10（R 分）：最終状態（paths[].vars）は JSON として直列化される
    // 表示面であり、非有限数（Inf／-Inf／NaN）が null に化けて、出力・
    // groups の "c(Inf)" 表示と矛盾していた（UI.Vision の RG-208 と同型）。
    // 実行完了後のスナップショットに限り、非有限数を R の出力表示と
    // 一致する文字列（"Inf"／"-Inf"／"NaN"）へ置き換える。実行中の
    // 数値としての働きと groups（実行中に確定済み）は変えない。
    for (let p of result.paths || [])
      if (p.vars) p.vars = rFiniteSafeSnapshot(p.vars);
    return result;
  },
};

// R27-N10：非有限数を R 表記の文字列へ置き換えた表示用スナップショット。
// ベクトル（配列）・データフレーム列などの入れ子も対象とする。未確定値と
// NA はそのまま保持し、循環は元の参照を保つ。
function rFiniteSafeSnapshot(v, seen = new Map()) {
  if (typeof v === "number")
    return Number.isFinite(v)
      ? v
      : v === Infinity
        ? "Inf"
        : v === -Infinity
          ? "-Inf"
          : "NaN";
  if (!v || typeof v !== "object") return v;
  if (isUnknown(v) || isNA(v)) return v;
  if (seen.has(v)) return seen.get(v);
  let out = Array.isArray(v) ? [] : {};
  seen.set(v, out);
  if (Array.isArray(v)) {
    for (let x of v) out.push(rFiniteSafeSnapshot(x, seen));
    // ベクトルの名前属性（.names）は要素ではないため、明示的に引き継ぐ。
    if (v.names) out.names = [...v.names];
    // EXP2-X5：行列の dim／dimnames 属性も同様に引き継ぐ（落とすと
    // 最終状態の表示で行列がベクトルに化ける）。
    if (Array.isArray(v.dim)) out.dim = [...v.dim];
    if (Array.isArray(v.dimnames))
      out.dimnames = v.dimnames.map((ns) => (ns ? [...ns] : null));
    // EXP3-Y1：複素数型マーカー・クラス・属性も引き継ぐ（落とすと
    // 最終状態の表示で fractions や bs 基底などが素のベクトルに化ける）。
    if (typeof v.ctype === "string") out.ctype = v.ctype;
    if (Array.isArray(v.cls)) out.cls = [...v.cls];
    if (v.attrs && typeof v.attrs === "object")
      out.attrs = rFiniteSafeSnapshot(v.attrs, seen);
  } else
    for (let [k, x] of Object.entries(v))
      out[k] = rFiniteSafeSnapshot(x, seen);
  return out;
}

definition.templates.push(...additionalTemplates(definition.model.defaults));

import { referenceDetails } from "./reference-details.js";
for (const r of definition.reference) if (referenceDetails[r.name]) Object.assign(r, referenceDetails[r.name]);
