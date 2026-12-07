// Power Fx 高度モード（ブロックB2）: 基礎セットに無い関数の意味論ハンドラ。
// 有効化の契約：機構の advanced-loader が高度モードで advanced-engine.js の
// applyAdvancedEngine を呼ぶことで有効化される。未適用（簡易モード相当）
// では基礎挙動と完全一致する（既定では無効であり、index.js は高度ハンドラ
// へ委譲せず、基礎どおり名前を挙げて停止する）。
// index.js の呼び出しディスパッチの default から、基礎で扱えない関数だけが
// ここへ委譲される。ctx は index.js 側のクロージャ内ヘルパーをそのまま渡す:
//   { name, fn, args(未評価AST), get(i), key(i), node, api, s, rowEval,
//     recalc, ciKey, ciDropDuplicates, fxTruth, textOf }
// 値モデルは基礎と同一: Blank=null、テーブル=配列、レコード=オブジェクト、
// 実行時に決まる値は unknown（値を捏造しない）。日時値はこのモデルでは
// ISO形式の文字列（"YYYY-MM-DD" / "YYYY-MM-DDTHH:MM:SS" / "HH:MM:SS"）で
// 表す。色値は "#RRGGBB" または "#RRGGBBAA" の文字列で表す。
import { isUnknown, unknown } from "../../core/contract.js";
import { PracticeError, baseBinary, derivedUnknown } from "../../core/script.js";

// 高度意味論の有効化状態（共有オブジェクト）。既定は無効（false）。
// 有効化は advanced-engine.js の applyAdvancedEngine から enableAdvanced()
// を呼ぶ経路でのみ行う（機構の advanced-loader が高度モードでそれを呼ぶ）。
// index.js は実行時にこのオブジェクトを参照するため、適用は再読み込み
// なしに反映される。未適用の間、index.js は高度ハンドラへ一切委譲しない。
export const advancedState = { enabled: false };
export function enableAdvanced() {
  advancedState.enabled = true;
}
export function disableAdvanced() {
  advancedState.enabled = false;
}

function fail(ctx, message) {
  ctx.api.fail(message, ctx.node);
}
// バッチ74（XFUNC-FX-R31-01／02）：制限信号の識別を文面一致から
// 出所タグへ一般化する。利用者が Error／Assert で作ったエラー値は、
// 文面が制限宣言と一致しても実行時エラーである（タグ __fxUserError）。
// 逆に列名ヘルパーのような制限停止は、文面が識別子を含まなくても
// 制限である（タグ __fxLimitation）。タグは例外オブジェクト自身に
// 付け、捕捉型消費者の catch までそのまま届く。
function tagFxError(e, key) {
  if (e && typeof e === "object") {
    try { e[key] = true; } catch { /* 凍結された例外はタグなしで扱う */ }
  }
  return e;
}
function failFxUser(ctx, message) {
  try {
    fail(ctx, message);
  } catch (e) {
    throw tagFxError(e, "__fxUserError");
  }
}
function failFxLimitation(ctx, message) {
  try {
    fail(ctx, message);
  } catch (e) {
    throw tagFxError(e, "__fxLimitation");
  }
}
function arity(ctx, min, max = min) {
  const n = ctx.args.length;
  if (n < min || n > max)
    fail(
      ctx,
      `${ctx.name} の引数の数が正しくありません（${min === max ? min + " 個" : max === Infinity ? min + " 個以上" : min + "〜" + max + " 個"}が必要です。空の引数は書けません）`,
    );
}
// 未確定値が混ざっていればその値を返す（基礎の伝播規則に倣う）。
function unk(...vals) {
  return vals.find((v) => isUnknown(v));
}
// FIX58-PA 是正（バッチ58統合・相互作用）：文字列連結（& 演算子・
// Concatenate）の正準形。未確定を含む連結は、全被演算子から同一性を
// 合成した単一のアトム（op を持たない派生未確定値）で表す。
// derivedUnknown の同一性は被演算子全て（具体文字列は全文同一性）から
// 合成されるため、異なる具体文字列を持つ連結同士は独立し、同一の
// 組み合わせは相関する（R13-01 の確立挙動）。記号木（op: "&"）で返すと、
// 具体文字列との等号条件が refineCondition のどの分岐（線形化は数値
// 右辺のみ／アトム分岐は op 無しが必須／両辺未確定分岐）にも合わず
// 「非線形式は未対応」で経路が潰れるため、木にはしない。Len の分解に
// 必要な被演算子列は、平坦化して concatParts として保持する。
// & 演算子（index.js の binary フック）も同じビルダーを通し、両形式で
// 同一の値（同一性・分解とも）になるようにする。
export function concatUnknown(values) {
  const parts = [];
  for (const v of values) {
    if (v === null || v === undefined) continue;
    if (isUnknown(v) && Array.isArray(v.concatParts)) parts.push(...v.concatParts);
    else parts.push(v);
  }
  return { ...derivedUnknown("Concatenateの結果による", ...parts), concatParts: parts };
}
// FIX58-PA（XPATH-R15-01）：未確定文字列と具体文字列の連結を「基底の
// 未確定文字列＋具体長」へ分解する。分解できる場合だけ { base, len } を
// 返し、未確定が2つ以上混ざる場合や連結以外の派生は null（従来どおり
// 無関係なアトムとして扱う）。Len はこの分解を使い、派生文字列の長さ
// を基底の長さのアトム＋具体オフセットとして返すことで、条件精緻化
// （線形化）が基底側の長さ条件と結び付くようにする（従来は連結結果
// 全体から作った別アトムになり、論理的に等価な2条件が独立に列挙
// されていた）。
function concatDecompose(x) {
  if (!isUnknown(x)) {
    if (typeof x === "string") return { base: null, len: x.length };
    // 具体の数値・真偽値はテキスト化した長さで寄与する（fxTextOf と同じ）。
    if (typeof x === "number" || typeof x === "boolean")
      return { base: null, len: String(x).length };
    return null;
  }
  if (Array.isArray(x.concatParts)) {
    let base = null,
      len = 0;
    for (const p of x.concatParts) {
      const d = concatDecompose(p);
      if (!d || (d.base && base)) return null;
      if (d.base) base = d.base;
      len += d.len;
    }
    return { base, len };
  }
  if (x.op === "&") {
    const L = concatDecompose(x.a);
    const R = concatDecompose(x.b);
    if (!L || !R || (L.base && R.base)) return null;
    return { base: L.base || R.base, len: L.len + R.len };
  }
  return { base: x, len: 0 };
}
// FIX59-PA（XPATH-R16-02）：部分文字列（Right／Left／Mid）を挟んだ
// 長さの相関。Right 等は未確定本文に対して従来、本文そのものを
// 返していたため、Len(Right(t, n)) が本文全体の長さとして独立に
// 列挙され、恒真であるべき条件まで両義になっていた。部分文字列の
// 結果には導出情報（__subLen）を持たせ、Len は基底の長さ形式
// （アトム＋具体オフセット）から部分文字列の長さを導く。全体の
// 具体部分だけで文字数に達する場合は基底長（実長さとして 0 以上）
// でクランプして確定値にでき、Mid の末尾までの形は線形式のまま
// 表せる。区分的になって線形式で表せない場合だけ null を返し、
// 従来どおり不透明なアトムとして扱う（捏造しない）。
// FIX60-PA（XFUNC-FX-R17-02）：min クランプ域は null に落とさず
// クランプ形（{clamp}）で保持する。不透明アトムに落とすと、その長さ
// への条件が基底長への条件と独立に列挙され、同時成立不能な条件
// 組合せのパスが残っていた。クランプ形は比較時に基底長へ翻訳される
// （fxLenClampCompare）。
function paLenForm(v) {
  // FIX67-PA（XFUNC-FX-R24-01）：確定的に空のマーカー（__fxEmpty。
  // Trim／TrimEnds／Substitute が空に確定する内側から伝播させる）を
  // Len 層も消費し、長さ 0 に確定させる。従来は IsBlank だけがこの
  // マーカーを消費し、Len 層は参照しなかったため、エンジン自身が
  // 「確定的に空」と印を付けた値について IsBlank は真に確定するのに
  // Len(...)=0 が確定しない層間非対称（R23-02 の鏡像）が残っていた。
  if (v.__fxEmpty) return { num: 0 };
  if (v.__subLen) {
    const sf = paSubLenForm(v.__subLen);
    if (sf) return sf;
  }
  // FIX64-PA（XFUNC-FX-R21-02 ≡ XPATH-R21-02）：長さ保存関数（Upper／
  // Lower／Proper、同長 Substitute）の結果は __lenFrom で内側の値を
  // 保持しており、長さ形式は内側のものをそのまま使う（素の文字列・
  // 連結・変数格納のいずれの形でも基底長と相関する）。
  if (v.__lenFrom !== undefined) {
    const inner = paLenForm(v.__lenFrom);
    if (inner) return inner;
  }
  // FIX64-PA（XFUNC-FX-R21-01）：Len(Char(x)) は、x の値域が Char の
  // 定義域（切り捨てて 1〜255）に収まる限り常に 1（Char の結果は
  // 常に1文字）。Len∘Text（バッチ63）と同型の導出。
  if (v.__fxWrap && v.__fxWrap.fn === "char") {
    const range = fxFormRange(fxNumForm(v.__fxWrap.arg));
    if (range && range[0] >= 1 && range[1] < 256) return { num: 1 };
    return null;
  }
  // FIX65-PA（XFUNC-FX-R22-03）：Len(UniChar(x)) も、x の値域が BMP 内の
  // 1文字に確定する範囲（0〜0xFFFF、サロゲート域 0xD800〜0xDFFF を
  // 含まない）に収まれば長さ 1 を導出する（Len∘Char の対向関数）。
  // サロゲートペアになりうる域（> 0xFFFF）はモデル依存のため対象外。
  if (v.__fxWrap && v.__fxWrap.fn === "unichar") {
    const range = fxFormRange(fxNumForm(v.__fxWrap.arg));
    if (
      range &&
      range[0] >= 0 &&
      range[1] < 0x10000 &&
      (range[1] < 0xd800 || range[0] >= 0xe000)
    )
      return { num: 1 };
    return null;
  }
  // FIX63-PA（XFUNC-FX-R20-01）：Len(Text(x)) は、x が有界な整数形式なら
  // 正準文字列の桁数が値域全体で一定の場合に限り定数として確立する
  // （例：Len(Text(V + 1)) は V∈[0,2] で常に 1）。
  if (v.__fxWrap && v.__fxWrap.fn === "text") {
    const nf = fxIntForm(fxNumForm(v.__fxWrap.arg));
    const range = nf ? fxFormRange(nf) : null;
    if (range) {
      const lo = Math.ceil(range[0]);
      const hi = Math.floor(range[1]);
      if (hi - lo <= 512) {
        let d = null;
        for (let w = lo; w <= hi; w++) {
          const l = String(w).length;
          if (d === null) d = l;
          else if (d !== l) return null;
        }
        if (d !== null) return { num: d };
      }
    }
    return null;
  }
  // FIX61-PA（XPATH-R18-02）：連結の被演算子に部分文字列結果が含まれる
  // 場合、concatDecompose はその部分文字列結果自体を基底アトムとして
  // 扱い、その長さ形式（線形／クランプ）を捨ててしまう。被演算子位置
  // でも長さ形式を確立させるため、連結はまず被演算子ごとの長さ形式
  // から合成する（確立できない形は null を返し従来経路へ落とす）。
  if (isUnknown(v) && Array.isArray(v.concatParts)) {
    const cf = paConcatLenForm(v.concatParts);
    if (cf) return cf;
  }
  const dec = concatDecompose(v);
  if (dec && dec.base)
    // FIX62-PA（XPATH-R19-02）：長さアトムには __fxLen を付け、比較時に
    // 「長さは 0 以上の整数」という長さ代数を整数強度の制約へ翻訳できる
    // ようにする（fxLenCompare）。同一性（id）は従来どおり。
    return {
      atom: { ...derivedUnknown("Lenの結果による", dec.base), __fxLen: true },
      off: dec.len,
    };
  if (dec) return null;
  return { atom: v, off: 0 };
}
// FIX61-PA（XPATH-R18-02）：連結全体の長さ形式を、被演算子ごとの長さ
// 形式（paLenForm）から合成する。具体被演算子は定数長として加算し、
// 未確定に依存する被演算子は1つまで（線形式ならオフセットへ、クランプ
// 形なら add へ具体長を畳む）。未確定依存が2つ以上ある形は従来どおり
// 確立できない（null）ため、UC-XPATH-R16-01 の保持挙動は変わらない。
function paConcatLenForm(parts) {
  let constant = 0;
  let contrib = null;
  let sawNum = false;
  for (const p of parts) {
    if (!isUnknown(p)) {
      const d = concatDecompose(p);
      if (!d || d.base) return null;
      constant += d.len;
      continue;
    }
    if (Array.isArray(p.concatParts)) return null;
    const f = paLenForm(p);
    if (!f) return null;
    if (f.num !== undefined) {
      constant += f.num;
      sawNum = true;
      continue;
    }
    if (contrib) {
      // FIX63-PA（XPATH-R20-03）：同一基底の繰り返し連結（u & u 等）は
      // 係数を合算した線形式（2L 等）として確立させる。異なる基底や
      // クランプ形との混在は従来どおり確立できない。
      if (
        !contrib.clamp &&
        !f.clamp &&
        f.atom &&
        contrib.atom?.id === f.atom.id &&
        (f.scale === undefined || f.scale === 1)
      ) {
        contrib = {
          atom: contrib.atom,
          scale: (contrib.scale || 1) + 1,
          off: contrib.off + f.off,
        };
        continue;
      }
      return null;
    }
    contrib = f.clamp
      ? { clamp: f.clamp }
      : { atom: f.atom, off: f.off, ...(f.scale ? { scale: f.scale } : {}) };
  }
  // 全被演算子の長さが定数に潰れる場合は連結全体の長さも定数になる
  if (!contrib) return sawNum ? { num: constant } : null;
  if (contrib.clamp) {
    const c = contrib.clamp;
    const add = (c.add || 0) + constant;
    return {
      clamp: {
        atom: c.atom,
        off: c.off,
        cap: c.cap,
        // FIX64-PA（XPATH-R21-01）：係数つきクランプの scale を保持する。
        ...(c.scale ? { scale: c.scale } : {}),
        ...(add ? { add } : {}),
      },
    };
  }
  return {
    atom: contrib.atom,
    off: contrib.off + constant,
    ...(contrib.scale ? { scale: contrib.scale } : {}),
  };
}
// FIX62-PA（XFUNC-FX-R19-02／XPATH-R19-02(ii)）：部分文字列の個数／
// 開始引数が未確定由来の式の場合の長さ形式。引数式の形式（fxNumForm）
// が基底長と同じアトムへほどける場合に限り、結果の長さを基底長との
// 相関つきで表す。ほどけない形は null（従来どおり不透明アトム）。
// FIX63-PA（XFUNC-FX-R20-02）：個数引数がラッパー（Mod／Abs）経由の
// 場合、結果の長さは基底長の関数として列挙形（lenEnum）で保持する。
// Mod の内側がクランプ線形式なら基底長の飽和後に個数が定数化し、
// Abs の内側が線形式なら飽和後に線形化するため、列挙＋尾部形式で
// 正確に表せる。表せない形は null（従来どおり不透明）。
// FIX64-PA（XFUNC-FX-R21-03）：列挙の射程を Round 系／Int／Trunc 経由
// （個数・開始の両位置）と Mid の開始位置、開始＋個数の同時由来まで
// 広げる。引数式の形式（fxNumForm）が単一の基底長アトムだけに依存する
// 場合は、その式を基底長 L の関数として数値評価できる（fxEvalNumForm）
// ため、結果長を L ごとに列挙し、尾部が定数／L＋定数／単調な個数関数
// のいずれかで安定することを確認できた場合に限り lenEnum で保持する。
// 安定を確認できない形（周期的な尾部等）は null（従来どおり不透明）。
function fxRoundDigits(n, d, mode) {
  const f = 10 ** Math.abs(d);
  const a = d >= 0 ? Math.abs(n) * f : Math.abs(n) / f;
  const r =
    mode === "half" ? Math.round(a) : mode === "down" ? Math.floor(a) : Math.ceil(a);
  const v = d >= 0 ? r / f : r * f;
  return n < 0 ? -v : v;
}
// FIX65-PA（XFUNC-FX-R22-01）：Power／Log／Sqrt ラッパーの評価結果が
// 整数に確定する場合だけ、その整数を返す（1e-9 の相対許容で浮動小数点
// 誤差を吸収する）。整数に確定しない形（Sqrt 単独の非整数個数等）は
// null を返し、従来どおり独立列挙のままにする（fix64 の対照ピンを
// 壊さないための境界）。
function fxSnapInt(r) {
  if (!Number.isFinite(r)) return null;
  const n = Math.round(r);
  return Math.abs(r - n) <= 1e-9 * Math.max(1, Math.abs(r)) ? n : null;
}
function fxEvalWrap(wrap, L, baseAtomId) {
  const argVal = fxEvalNumForm(fxNumForm(wrap.arg), L, baseAtomId);
  if (argVal === null) return null;
  switch (wrap.fn) {
    // FIX65-PA（XFUNC-FX-R22-01）：Power／Log／Sqrt∘Power 経由の引数
    // 合成が届いていなかった。結果が整数に確定する形に限り評価する。
    case "sqrt":
      return argVal < 0 ? null : fxSnapInt(Math.sqrt(argVal));
    case "power":
      return fxSnapInt(Math.pow(argVal, wrap.exp));
    case "powerbase":
      return fxSnapInt(Math.pow(wrap.base, argVal));
    case "log": {
      if (argVal <= 0 || !(wrap.base > 0) || wrap.base === 1) return null;
      return fxSnapInt(Math.log(argVal) / Math.log(wrap.base));
    }
    case "abs":
      return Math.abs(argVal);
    case "int":
      return Math.floor(argVal);
    case "trunc":
      return Math.trunc(argVal);
    case "round":
      return fxRoundDigits(argVal, wrap.digits, "half");
    case "rounddown":
      return fxRoundDigits(argVal, wrap.digits, "down");
    case "roundup":
      return fxRoundDigits(argVal, wrap.digits, "up");
    case "mod":
      return typeof wrap.mod === "number" && wrap.mod !== 0
        ? ((argVal % wrap.mod) + wrap.mod) % wrap.mod
        : null;
    case "valuetext":
      return argVal;
    default:
      return null;
  }
}
// 数値形式を基底長 L の関数として評価する。形式が baseAtomId 以外の
// 未確定値に依存する場合は null。
function fxEvalNumForm(nf, L, baseAtomId) {
  if (!nf) return null;
  if (nf.num !== undefined) return nf.num;
  if (nf.clampLin) {
    if (nf.clampLin.clamp.atom?.id !== baseAtomId) return null;
    return evalClampLin(nf.clampLin, L);
  }
  if (nf.lin) {
    const { leaf, scale, offset } = nf.lin;
    let lv = null;
    if (leaf.__fxLen) lv = leaf.id === baseAtomId ? L : null;
    else if (leaf.__lenClamp) {
      const c = leaf.__lenClamp;
      lv =
        c.atom?.id === baseAtomId
          ? Math.min(c.cap, Math.max(0, (c.scale || 1) * L + c.off)) + (c.add || 0)
          : null;
    } else if (leaf.__fxWrap) lv = fxEvalWrap(leaf.__fxWrap, L, baseAtomId);
    else if (leaf.id === baseAtomId) lv = L;
    if (lv === null) return null;
    return scale * lv + offset;
  }
  return null;
}
// 数値形式が依存する基底長アトムを取り出す（無ければ null）。
function fxFormBaseAtom(nf) {
  if (!nf) return null;
  if (nf.clampLin) return nf.clampLin.clamp.atom || null;
  if (nf.lin) {
    const leaf = nf.lin.leaf;
    if (leaf.__fxLen) return leaf;
    if (leaf.__lenClamp) return leaf.__lenClamp.atom || null;
    if (leaf.__fxWrap) return fxFormBaseAtom(fxNumForm(leaf.__fxWrap.arg));
    return leaf || null;
  }
  return null;
}
// 形式が基底長について飽和する地点（クランプの飽和点）の見積もり。
function fxSatOf(nf) {
  if (!nf) return 0;
  if (nf.num !== undefined) return 0;
  if (nf.clampLin) {
    const c = nf.clampLin.clamp;
    return Math.max(0, Math.ceil((c.cap - c.off) / (c.scale || 1)));
  }
  if (nf.lin) {
    const leaf = nf.lin.leaf;
    if (leaf.__lenClamp) {
      const c = leaf.__lenClamp;
      return Math.max(0, Math.ceil((c.cap - c.off) / (c.scale || 1)));
    }
    if (leaf.__fxWrap) return fxSatOf(fxNumForm(leaf.__fxWrap.arg));
  }
  return 0;
}
// 形式の値の有界性（有界なら絶対値の上限、無界なら null）。
function fxBoundOf(nf) {
  if (!nf) return null;
  if (nf.num !== undefined) return Math.abs(nf.num);
  if (nf.clampLin)
    return Math.max(
      Math.abs(evalClampLin(nf.clampLin, 0)),
      Math.abs(evalClampLin(nf.clampLin, 1e9)),
    );
  if (nf.lin) {
    const leaf = nf.lin.leaf;
    let lb = null;
    if (leaf.__lenClamp) lb = leaf.__lenClamp.cap + (leaf.__lenClamp.add || 0);
    else if (leaf.__fxWrap) {
      const ab = fxBoundOf(fxNumForm(leaf.__fxWrap.arg));
      if (ab === null) return null;
      lb =
        leaf.__fxWrap.fn === "mod"
          ? Math.abs(leaf.__fxWrap.mod)
          : leaf.__fxWrap.fn === "sqrt"
            ? Math.sqrt(ab)
            : ab + 1;
    } else return null;
    return Math.abs(nf.lin.scale) * lb + Math.abs(nf.lin.offset);
  }
  return null;
}
// ラッパー内側の線形式が 0 を横切る地点（Abs の折れ点・負の傾きの
// 符号変化点）。列挙の尾部をこの地点より手前で確定すると、折れ点の
// 先で形が変わるケースを取り違えるため、列挙下限に含める。
function fxKinkOf(nf) {
  if (!nf || !nf.lin || !nf.lin.leaf.__fxWrap) return 0;
  const af = fxNumForm(nf.lin.leaf.__fxWrap.arg);
  if (!af) return 0;
  if (af.clampLin) return fxSatOf(af);
  if (af.lin && af.lin.scale !== 0) {
    const r = -af.lin.offset / af.lin.scale;
    return r > 0 ? Math.ceil(r) : 0;
  }
  return 0;
}
// 本文の長さ形式 f を基底長 L の関数として評価する。
function fxSrcVal(f, L) {
  if (f.num !== undefined) return f.num;
  if (f.clamp) {
    const c = f.clamp;
    return Math.min(c.cap, Math.max(0, (c.scale || 1) * L + c.off)) + (c.add || 0);
  }
  return (f.scale || 1) * L + f.off;
}
// 結果長 lenAt(L) を列挙し、尾部（定数 num／L＋定数 off）が安定する
// ことを窓で確認できた場合に限り lenEnum 形式を返す。sat は minSat
// （尾部の取り違えを防ぐ下限）以上から倍々に広げて確認する。
function paBuildEnum(atom, lenAt, sat0, minSat = 0) {
  let sat = Math.max(0, Math.min(4096, Math.max(sat0, minSat)));
  while (true) {
    const vals = [];
    let bad = false;
    for (let L = 0; L <= sat + 16; L++) {
      const v = lenAt(L);
      if (v === null || v === undefined || !Number.isInteger(v) || v < 0) {
        bad = true;
        break;
      }
      vals.push(v);
    }
    if (bad) return null;
    const w0 = vals[sat];
    let tail = null;
    if (vals.slice(sat, sat + 17).every((v) => v === w0)) tail = { num: w0 };
    else if (vals.slice(sat, sat + 17).every((v, i) => v - (sat + i) === w0 - sat))
      tail = { off: w0 - sat };
    if (tail)
      return { lenEnum: { atom, sat, values: vals.slice(0, sat + 1), tail } };
    if (sat >= 4096) return null;
    sat = Math.min(4096, Math.max(sat * 2, sat + 16));
  }
}
function paSubCountEnumForm(f, nVal) {
  if (!isUnknown(nVal)) return null;
  const nf = fxNumForm(nVal);
  if (!nf || nf.num !== undefined) return null;
  // ラッパーを含まない個数形式（素の線形・クランプ線形）は従来経路
  // （paSubCountForm の線形合成）が担当するため、ここでは扱わない。
  const hasWrap =
    nVal.__fxWrap !== undefined || (nf.lin && nf.lin.leaf.__fxWrap !== undefined);
  if (!hasWrap) return null;
  const baseAtom = (f.clamp ? f.clamp.atom : f.atom) || fxFormBaseAtom(nf);
  if (!baseAtom) return null;
  const countAt = (L) => fxEvalNumForm(nf, L, baseAtom.id);
  if (countAt(0) === null) return null;
  const lenAt = (L) => {
    const c = countAt(L);
    if (c === null) return null;
    const cc = Math.trunc(c);
    return cc <= 0 ? 0 : Math.min(cc, fxSrcVal(f, L));
  };
  // 個数が有界なら、本文が個数を上回る地点までは尾部を取り違えない
  // よう列挙の下限を確保する。
  let minSat = 0;
  const cb = fxBoundOf(nf);
  if (cb !== null) {
    if (f.atom) minSat = Math.max(minSat, Math.ceil(cb - f.off));
    if (f.clamp)
      minSat = Math.max(
        minSat,
        Math.ceil((f.clamp.cap - f.clamp.off) / (f.clamp.scale || 1)),
      );
  }
  const en = paBuildEnum(
    baseAtom,
    lenAt,
    Math.max(16, fxSatOf(nf), fxKinkOf(nf)),
    minSat,
  );
  if (en) return en;
  // FIX64-PA（XFUNC-FX-R21-03）：単調尾部。個数が基底長より速く増えず
  // （単調非減少・増分1以下）、本文を下回る交点がある場合は、交点以降
  // の結果長は個数そのものになるため、尾部を個数関数（mono）で保持
  // する（Round(Len/2) 型。fxLenEnumCompare が閾値探索で翻訳する）。
  if (!f.clamp && f.atom) {
    let cross = -1;
    let prev = countAt(0);
    let mono = prev !== null;
    for (let L = 1; L <= 4096 && mono && cross < 0; L++) {
      const c = countAt(L);
      if (c === null) return null;
      const d = c - prev;
      if (d < 0 || d > 1) mono = false;
      prev = c;
      if (Math.trunc(c) <= fxSrcVal(f, L)) cross = L;
    }
    if (cross < 0 && mono && Math.trunc(countAt(0)) <= fxSrcVal(f, 0)) cross = 0;
    if (mono && cross >= 0) {
      let ok = true;
      let p = countAt(cross);
      for (let L = cross + 1; L <= cross + 64; L++) {
        const c = countAt(L);
        if (c === null || c - p < 0 || c - p > 1) {
          ok = false;
          break;
        }
        p = c;
      }
      if (ok) {
        const values = [];
        for (let L = 0; L <= cross; L++) values.push(lenAt(L));
        return {
          lenEnum: { atom: baseAtom, sat: cross, values, tail: { mono: { nf } } },
        };
      }
    }
  }
  return null;
}
function paSubCountForm(f, m) {
  if (f.scale && f.scale !== 1) return null;
  const enumF = paSubCountEnumForm(f, m.nVal);
  if (enumF) return enumF;
  // FIX64-PA：係数つきクランプへの個数合成は未対応（scale を落とさない）。
  if (f.clamp && f.clamp.scale && f.clamp.scale !== 1) return null;
  const cf = fxNumForm(m.nVal);
  if (!cf) return null;
  if (cf.num !== undefined)
    return paSubLenForm({ ...m, n: Math.trunc(cf.num), nVal: undefined });
  // FIX67-PA（UC-XFUNC-FX-R24-01 を欠陥として確定・是正）：個数形式の
  // 値域が {0} の一点に確定する形（クランプ値を葉とする積ゼロ形式
  // V*0／0*V 等）は、個数が全域で 0 に確定するため結果長も 0 に確定
  // する。Mid 形は列挙評価（paSubMidCountEnumForm）で同じ形が確定
  // していたが、Left／Right では個数合成の clampLin 枝が scale=1 を
  // 要求し scale=0 の積ゼロ形式を取りこぼしていた。バッチ66の
  // fxDeterministicEmpty の宣言（長さ導出で 0 に確定する形）と同じ
  // 基準で、値域が一点 {0} の形を宣言範囲の拡張として是正する。
  // 差ゼロ形式（V-V）は形式自体が確立しないため従来どおり対象外。
  {
    const zr = fxFormRange(cf);
    if (zr && zr[0] === 0 && zr[1] === 0) return { num: 0 };
  }
  // FIX68-PA（UC-XPATH-R25-01 を欠陥として確定・是正）：個数がクラン
  // プアトムのスケール形（2V／2V−1／V*2／V+V。clampLin の scale が
  // 1 でない形）は、従来の閉形式枝（scale = 1 要求）に届かず独立列挙
  // に落ちていた（Mid 個数位置の同形は列挙評価で導出される非対称）。
  // 個数が本文と同じ基底アトムだけに依存する場合は、個数を基底長の
  // 関数として評価し、結果長を列挙形で返す（Mid の個数列挙形と同型）。
  // 列挙で安定を確認できない場合は不透明へ倒す。
  if (
    cf.clampLin &&
    Number.isInteger(cf.clampLin.scale) &&
    cf.clampLin.scale !== 1 &&
    Number.isInteger(cf.clampLin.offset) &&
    Number.isInteger(cf.clampLin.clamp.cap) &&
    Number.isInteger(cf.clampLin.clamp.off) &&
    Number.isInteger(cf.clampLin.clamp.add || 0)
  ) {
    const baseAtom = f.clamp ? f.clamp.atom : f.atom;
    if (baseAtom && cf.clampLin.clamp.atom?.id === baseAtom.id) {
      const en = paBuildEnum(
        baseAtom,
        (L) => {
          const c = evalClampLin(cf.clampLin, L);
          const cc = Math.trunc(c);
          return cc <= 0 ? 0 : Math.min(cc, fxSrcVal(f, L));
        },
        Math.max(16, fxSatOf(cf)),
      );
      if (en) return en;
      return null;
    }
  }
  if (f.num !== undefined) {
    const range = fxFormRange(cf);
    if (!range) return null;
    const lenAt = (n) => (n <= 0 ? 0 : Math.min(f.num, n));
    const r1 = lenAt(range[0]);
    const r2 = lenAt(range[1]);
    return r1 === r2 ? { num: r1 } : null;
  }
  if (f.clamp) {
    // FIX63-PA（XPATH-R20-02／XFUNC-FX-R20-02）：基底がクランプ形の
    // 場合の個数合成。個数も同じ基底のクランプ線形式／線形式なら、
    // min の合成は再びクランプ形で表せる（本文参照の S13 等）。
    const addC = f.clamp.add || 0;
    if (
      cf.clampLin &&
      cf.clampLin.scale === 1 &&
      cf.clampLin.clamp.atom?.id === f.clamp.atom.id &&
      cf.clampLin.clamp.off === f.clamp.off &&
      addC === 0 &&
      Number.isInteger(cf.clampLin.offset)
    ) {
      const q = (cf.clampLin.clamp.add || 0) + cf.clampLin.offset;
      if (q < 0) return null;
      return {
        clamp: {
          atom: f.clamp.atom,
          off: f.clamp.off,
          cap: Math.min(f.clamp.cap, cf.clampLin.clamp.cap + q),
        },
      };
    }
    if (
      cf.lin &&
      cf.lin.scale === 1 &&
      cf.lin.leaf?.id === f.clamp.atom.id &&
      addC === 0 &&
      Number.isInteger(cf.lin.offset)
    )
      return {
        clamp: {
          atom: f.clamp.atom,
          off: Math.min(f.clamp.off, cf.lin.offset),
          cap: f.clamp.cap,
        },
      };
    return null;
  }
  if (!f.atom) return null;
  if (cf.lin && cf.lin.leaf?.id === f.atom.id) {
    const { scale, offset } = cf.lin;
    if (scale === 0 && Number.isInteger(offset))
      return paSubLenForm({ ...m, n: offset, nVal: undefined });
    // FIX67-PA（XPATH-R24-01）：個数 = 基底長アトムの線形式でオフセット
    // が負の形（Len(u)-1 等）は、基底長が小さい域で個数が負になる。
    // 具体意味論では個数負はエラー停止であり、従来の線形式
    // （L＋offset）は長さが負になる域を通常の長さとして扱い、L=0 で
    // 到達不可能な通常パス（長さ≠0 と L=0 の組合せ）を列挙していた
    // （開始位置側はバッチ66でクランプ是正済みだが個数位置に届いて
    // いなかった）。個数を 0 でクランプした正確な結果長を列挙形で
    // 返す（Mid の個数列挙形 paSubMidCountEnumForm が負の個数を 0 に
    // 倒す既存の導出規約と同型。係数>=2 の同形＝UC-XPATH-R24-01 も
    // 同じ枝の一般形として併せて是正する）。列挙で安定を確認できない
    // 場合は不透明へ倒す（誤った線形式には戻さない）。
    if (
      Number.isInteger(scale) &&
      scale >= 1 &&
      Number.isInteger(offset) &&
      offset < 0
    ) {
      const en = paBuildEnum(
        f.atom,
        (L) => {
          const c = scale * L + offset;
          if (c <= 0) return 0;
          return Math.min(c, fxSrcVal(f, L));
        },
        16,
      );
      if (en) return en;
      return null;
    }
    // 個数 = 基底長＋整数：Left／Right の長さは小さい方の線形になる
    if (scale === 1 && Number.isInteger(offset))
      return { atom: f.atom, off: Math.min(f.off, offset) };
    // 個数が基底長より速く増え、基底長 0 の時点で既に基底長以上なら
    // 結果の長さは基底長そのもの
    if (scale > 1 && Number.isInteger(offset) && offset >= f.off)
      return { atom: f.atom, off: f.off };
    return null;
  }
  if (
    cf.clampLin &&
    cf.clampLin.scale === 1 &&
    cf.clampLin.clamp.off === 0 &&
    cf.clampLin.clamp.atom?.id === f.atom.id &&
    f.off === 0 &&
    Number.isInteger(cf.clampLin.offset)
  ) {
    // 個数 = min(cap, 基底長) + q（q = add + 線形オフセット）
    const cap = cf.clampLin.clamp.cap;
    const q = (cf.clampLin.clamp.add || 0) + cf.clampLin.offset;
    if (q >= 0) return { clamp: { atom: f.atom, off: 0, cap: cap + q } };
    return cap + q <= 0
      ? { num: 0 }
      : { clamp: { atom: f.atom, off: q, cap: cap + q } };
  }
  return null;
}
// FIX63-PA（XFUNC-FX-R20-02／XPATH-R20-02）：Mid の個数引数（第3引数）
// が未確定由来の式の場合の長さ形式。開始位置までの残り長を先に形式化
// し、その残り長への個数合成（paSubCountForm）に委ねる。開始＋個数の
// 同時由来は、両者が同じクランプを共有する場合に限り合成する。
// FIX64-PA（XFUNC-FX-R21-03）：Mid の開始＋個数の同時由来で、両引数
// とも基底長だけに依存する形式なら、結果長を基底長ごとに列挙する。
// 個数つき形では開始位置 0 は空として扱う（開始＝素の Len・個数なし
// 形のバッチ62ピンとは別扱い。証拠 C11 の裁定：個数が付くと基底長 0
// で結果長は 0）。
function paSubMidCountEnumForm(f, m) {
  const sf = m.sVal !== undefined ? fxNumForm(m.sVal) : null;
  const cf = fxNumForm(m.cVal);
  if (!cf) return null;
  const baseAtom =
    (f.clamp ? f.clamp.atom : f.atom) ||
    fxFormBaseAtom(cf) ||
    (sf ? fxFormBaseAtom(sf) : null);
  if (!baseAtom) return null;
  const startAt =
    m.s != null
      ? () => m.s
      : (L) => fxEvalNumForm(sf, L, baseAtom.id);
  const countAt = (L) => fxEvalNumForm(cf, L, baseAtom.id);
  if (startAt(0) === null || countAt(0) === null) return null;
  const lenAt = (L) => {
    const sv = startAt(L);
    const cv = countAt(L);
    if (sv === null || cv === null) return null;
    const s = Math.max(Math.trunc(sv), 1);
    const rem = Math.max(0, fxSrcVal(f, L) - s + 1);
    const cc = Math.trunc(cv);
    return cc <= 0 ? 0 : Math.min(cc, rem);
  };
  const sat0 = Math.max(
    16,
    sf ? fxSatOf(sf) : 0,
    fxSatOf(cf),
    sf ? fxKinkOf(sf) : 0,
    fxKinkOf(cf),
  );
  return paBuildEnum(baseAtom, lenAt, sat0);
}
// FIX64-PA（XFUNC-FX-R21-03）：Mid の開始位置がラッパー経由の形式
// （Abs／Round／Int 等）で、基底長だけに依存する場合は結果長を列挙
// する（開始位置側はバッチ63で未着手だった）。
function paSubMidStartEnumForm(f, m) {
  const sf = fxNumForm(m.sVal);
  if (!sf) return null;
  const baseAtom =
    (f.clamp ? f.clamp.atom : f.atom) || fxFormBaseAtom(sf);
  if (!baseAtom) return null;
  const startAt = (L) => fxEvalNumForm(sf, L, baseAtom.id);
  if (startAt(0) === null) return null;
  const lenAt = (L) => {
    const sv = startAt(L);
    if (sv === null) return null;
    // FIX68-PA（XPATH-R25-01）：開始位置は C11 裁定どおり max(s, 1) と
    // して扱う。従来は切り捨てた開始値をそのまま差し引いていたため、
    // 開始が 1 未満になる域（クランプアトム形 2V−1 の L=0 等）で残り
    // 長が実際より大きく列挙され、L=0 セルが誤導出された（個数側の
    // 列挙形 paSubMidCountEnumForm は是正済みだったのと非対称）。
    const s = Math.max(Math.trunc(sv), 1);
    const rem = Math.max(0, fxSrcVal(f, L) - s + 1);
    return m.c != null ? Math.min(m.c, rem) : rem;
  };
  return paBuildEnum(
    baseAtom,
    lenAt,
    Math.max(16, fxSatOf(sf), fxKinkOf(sf)),
  );
}
function paSubMidCountForm(f, m) {
  if (m.s != null) {
    const rem = paSubLenForm({ kind: "mid", s: m.s, c: null, src: m.src });
    if (!rem) return null;
    const r = paSubCountForm(rem, { nVal: m.cVal });
    if (r) return r;
    return paSubMidCountEnumForm(f, m);
  }
  if (m.sVal !== undefined) {
    const sf = fxNumForm(m.sVal);
    const cf = fxNumForm(m.cVal);
    if (
      sf?.clampLin &&
      cf?.clampLin &&
      sf.clampLin.scale === 1 &&
      cf.clampLin.scale === 1 &&
      !f.clamp &&
      f.atom &&
      sf.clampLin.clamp.atom?.id === f.atom.id &&
      cf.clampLin.clamp.atom?.id === sf.clampLin.clamp.atom?.id &&
      cf.clampLin.clamp.cap === sf.clampLin.clamp.cap &&
      cf.clampLin.clamp.off === sf.clampLin.clamp.off &&
      (cf.clampLin.clamp.add || 0) === (sf.clampLin.clamp.add || 0) &&
      f.off === 0
    ) {
      const cap = sf.clampLin.clamp.cap;
      const p = (sf.clampLin.clamp.add || 0) + sf.clampLin.offset;
      const q = (cf.clampLin.clamp.add || 0) + cf.clampLin.offset;
      if (p >= 1 && q >= 0) {
        const offR = -cap - p + 1;
        return { clamp: { atom: f.atom, off: Math.min(q, offR), cap: cap + q } };
      }
    }
    return paSubMidCountEnumForm(f, m);
  }
  return null;
}
function paSubMidStartForm(f, m) {
  // FIX66-PA（XFUNC-FX-R23-01）：個数がリテラル 0 の Mid は開始位置に
  // よらず長さ 0 に確定する。バッチ65の C11 是正は開始＝素の Len 形で
  // cap=0 のクランプ形を返したが、その比較翻訳（k === cap の分岐）は
  // 基底長 > -1 という空虚な制約になり、Len が 0 に確定しなかった
  // （IsBlank 側は __subLen の c === 0 で確定していたのと非対称）。
  // 導出層で {num: 0} に確定させる。
  if (m.c === 0) return { num: 0 };
  const sf = fxNumForm(m.sVal);
  if (!sf) return null;
  if (sf.num !== undefined)
    return paSubLenForm({ ...m, s: Math.trunc(sf.num), sVal: undefined });
  const c = m.c;
  if (f.num !== undefined) {
    // FIX63-PA（XPATH-R20-02）：本文が具体長で開始位置が基底長と同率の
    // 線形式／クランプ線形式なら、残り長は逆クランプ形
    // （min(cap, max(0, off − L))）で表せる。クランプ線形式は飽和点で
    // 残り長が 0 に潰れる場合に限る。
    if (sf.lin && sf.lin.scale === 1 && sf.lin.leaf?.__fxLen) {
      const off = f.num + 1 - sf.lin.offset;
      if (off < 0) return { num: 0 };
      // FIX68-PA（XPATH-R25-01 同根）：開始が 1 未満になりうる域
      // （offset < 1）で個数が本文長を超える形では、クランプ前の開始
      // で評価した逆クランプ形が本文長を超える長さを導く（係数形の
      // FIX66-PA ガードと同型）。その域は逆クランプ形を返さず、後段
      // （値域フォールバック→列挙形）へ落とす。c <= f.num の形は
      // min(c, rem) が誤差を覆い隠すため従来形が正確（fix63 ピン）。
      if (sf.lin.offset >= 1 || (c != null && c <= f.num)) {
        const cap = Math.min(c != null ? c : off, off);
        return { revclamp: { atom: sf.lin.leaf, off, cap } };
      }
    }
    // FIX64-PA（XPATH-R21-01）：開始位置が係数形式（Len(u & u) の 2L 等）
    // の場合は係数つき逆クランプ形で表せる。
    if (
      sf.lin &&
      Number.isInteger(sf.lin.scale) &&
      sf.lin.scale > 1 &&
      Number.isInteger(sf.lin.offset) &&
      sf.lin.leaf?.__fxLen
    ) {
      // FIX66-PA（XPATH-R23-01）：開始位置は max(s, 1) として扱う C11
      // 裁定を係数形の一般形にも適用する。開始が 1 未満になりうる域
      // （offset < 1）で個数が基底長を超える形では、クランプ前の開始
      // （0）で評価した逆クランプ形が基底長を超える長さを導くため、
      // max(s, 1) を織り込んだ正確な列挙形で返す。
      if (sf.lin.offset < 1 && (c == null || c > f.num)) {
        const en = paBuildEnum(
          sf.lin.leaf,
          (L) => {
            const s = Math.max(sf.lin.scale * L + sf.lin.offset, 1);
            const rem = Math.max(0, f.num - s + 1);
            return c != null ? Math.min(c, rem) : rem;
          },
          16,
        );
        if (en) return en;
      }
      const off = f.num + 1 - sf.lin.offset;
      if (off < 0) return { num: 0 };
      const cap = Math.min(c != null ? c : off, off);
      return cap <= 0
        ? { num: 0 }
        : { revclamp: { atom: sf.lin.leaf, off, cap, scale: sf.lin.scale } };
    }
    if (
      sf.clampLin &&
      sf.clampLin.scale === 1 &&
      sf.clampLin.clamp.off === 0 &&
      f.num - sf.clampLin.clamp.cap - ((sf.clampLin.clamp.add || 0) + sf.clampLin.offset) + 1 <= 0 &&
      // FIX68-PA（XPATH-R25-01 同根）：開始の最小値 p が 1 未満で個数
      // が本文長を超える形は、線形式の枝と同じガードで逆クランプ形
      // を返さない（後段の値域フォールバック→列挙形へ落とす）。
      ((sf.clampLin.clamp.add || 0) + sf.clampLin.offset >= 1 ||
        (c != null && c <= f.num))
    ) {
      const p = (sf.clampLin.clamp.add || 0) + sf.clampLin.offset;
      const off = f.num + 1 - p;
      if (off < 0) return { num: 0 };
      const cap = Math.min(c != null ? c : off, off);
      return { revclamp: { atom: sf.clampLin.clamp.atom, off, cap } };
    }
    // 本文が具体長なら、開始位置の値域で結果が一定の場合だけ確定する
    const range = fxFormRange(sf);
    if (!range) return null;
    const res = (s) => {
      // FIX68-PA（XPATH-R25-01 同根）：開始は max(s, 1) として扱う
      // C11 裁定を値域端点の評価にも適用する。
      const r = Math.max(0, f.num - Math.max(s, 1) + 1);
      return c != null ? Math.min(c, r) : r;
    };
    const r1 = res(range[0]);
    const r2 = res(range[1]);
    return r1 === r2 ? { num: r1 } : null;
  }
  if (!f.atom || f.clamp) return null;
  if (sf.lin && sf.lin.scale === 1 && sf.lin.leaf?.id === f.atom.id) {
    // 開始位置が基底長と同率で動くなら残り長は定数
    const val = Math.max(0, f.off - sf.lin.offset + 1);
    // FIX65-PA（XFUNC-FX-R22-04）：個数つき形では、統合報告書64 §4-6
    // の C11 裁定（開始位置を max(s, 1) として扱う）をリテラル個数形
    // にも適用する。開始が 1 未満になりうる域（offset <= 0）では残り長
    // は min(val, 基底長 + f.off) のクランプ形になる。個数なし形は
    // バッチ62ピンのまま定数 val（不変）。
    if (c != null && Number.isInteger(sf.lin.offset) && sf.lin.offset <= 0) {
      if (val <= 0) return { num: 0 };
      return {
        clamp: { atom: f.atom, off: f.off, cap: Math.min(c, val) },
      };
    }
    return { num: c != null ? Math.min(c, val) : val };
  }
  // FIX64-PA（XPATH-R21-01）：開始位置が係数形式（2L 等）なら残り長は
  // 係数つき逆クランプ形（min(cap, max(0, off − (scale−1)*L))）。
  if (
    sf.lin &&
    Number.isInteger(sf.lin.scale) &&
    sf.lin.scale > 1 &&
    Number.isInteger(sf.lin.offset) &&
    sf.lin.leaf?.id === f.atom.id
  ) {
    // FIX66-PA（XPATH-R23-01）：同上。同一基底・係数 2 以上の開始形式
    // では、開始が 1 未満になりうる域（offset < 1、代表形は Len(u & u)
    // の L=0）で逆クランプ形が 1−L 相当の誤った長さ（L=0 で長さ 1 と
    // 等価な虚偽相関、L>=1 で到達不可能なパス）を作っていた。C11 裁定
    // （開始位置を max(s, 1) として扱う）を係数 k の一般形へ一般化し、
    // その域では max(s, 1) を織り込んだ正確な列挙形で返す。開始が
    // 常に 1 以上の域（offset >= 1）では従来の逆クランプ形が正確な
    // ため不変。
    if (sf.lin.offset < 1) {
      const en = paBuildEnum(
        f.atom,
        (L) => {
          const s = Math.max(sf.lin.scale * L + sf.lin.offset, 1);
          const rem = Math.max(0, fxSrcVal(f, L) - s + 1);
          return c != null ? Math.min(c, rem) : rem;
        },
        16,
      );
      if (en) return en;
    }
    const offR = f.off - sf.lin.offset + 1;
    if (offR < 0) return { num: 0 };
    const cap = c != null ? Math.min(c, offR) : offR;
    return cap <= 0
      ? { num: 0 }
      : { revclamp: { atom: f.atom, off: offR, cap, scale: sf.lin.scale - 1 } };
  }
  if (
    sf.clampLin &&
    sf.clampLin.scale === 1 &&
    sf.clampLin.clamp.off === 0 &&
    sf.clampLin.clamp.atom?.id === f.atom.id
  ) {
    // 開始位置 = min(cap, 基底長) + p。基底長 <= cap の域では残り長は
    // 定数（f.off - p + 1）に潰れる。その定数が 0 以下なら全体は
    // 線形（基底長 - cap - p + 1）で表せる。
    const cap = sf.clampLin.clamp.cap;
    // FIX68-PA（XPATH-R25-01）：p はクランプ値自体の add（連結で畳ま
    // れた具体長）を含む実効オフセットとする（他の clampLin 枝と統一）。
    const p = (sf.clampLin.clamp.add || 0) + sf.clampLin.offset;
    // FIX68-PA（XPATH-R25-01）：開始の最小値 p が 1 未満の域では、開始
    // 位置は C11 裁定どおり 1 にクランプされる（L=0 で V=0、開始 0）。
    // 従来の形式計算（基底長 − 開始 ＋ 1）はこのクランプを波及させて
    // おらず、L=0 でも残り長が 1 に残り、Len(Mid(u, V, 1)) = 1 が
    // L によらず常時真に確定していた。クランプが効く域では閉形式を
    // 返さず、max(s, 1) を織り込んだ列挙形（paSubMidStartEnumForm）
    // へ落とす。
    if (p < 1) return null;
    const constRegion = f.off - p + 1;
    if (c != null && c <= constRegion) return { num: c };
    if (constRegion > 0) return null;
    const off2 = f.off - cap - p + 1;
    if (c == null) return { atom: f.atom, off: off2 };
    if (off2 >= c) return { num: c };
    return { clamp: { atom: f.atom, off: off2, cap: c } };
  }
  return null;
}
function paSubLenForm(m) {
  // FIX62-PA：本文が具体文字列の場合はその長さを {num} として扱う
  // （開始位置が未確定由来の式でも長さ形式を確立できるように）。
  const f = typeof m.src === "string" ? { num: m.src.length } : paLenForm(m.src);
  if (!f) return null;
  // FIX64-PA（XPATH-R21-01）：係数形式（Len(u & u) の 2L 等）を本文と
  // する部分文字列も、係数つきクランプ形／係数つき線形式で合成する
  // （従来は scale を理由に一律不透明へ落としていた）。
  if (f.scale && f.scale !== 1) {
    if (m.kind === "right" || m.kind === "left") {
      if (m.nVal !== undefined) return null;
      if (m.n <= 0) return { num: 0 };
      if (f.off >= m.n) return { num: m.n };
      return { clamp: { atom: f.atom, off: f.off, cap: m.n, scale: f.scale } };
    }
    if (m.cVal !== undefined || m.sVal !== undefined) return null;
    const offS = f.off - m.s + 1;
    if (m.c == null)
      return offS >= 0 ? { atom: f.atom, off: offS, scale: f.scale } : null;
    if (m.c <= 0) return { num: 0 };
    if (offS >= m.c) return { num: m.c };
    return { clamp: { atom: f.atom, off: offS, cap: m.c, scale: f.scale } };
  }
  if (m.kind === "right" || m.kind === "left") {
    if (m.nVal !== undefined) return paSubCountForm(f, m);

    if (f.num !== undefined) return { num: Math.min(m.n, f.num) };
    // FIX60-PA（XFUNC-FX-R17-02）：基底がクランプ形なら上限の合成で
    // 表せる（min(n, min(cap, max(0, L))) = min(min(n, cap), max(0, L))）。
    if (f.clamp) {
      // FIX64-PA：係数つきクランプの再合成は未対応（scale を落とすと
      // 誤った形式になるため、不透明へ倒す）。
      if (f.clamp.scale && f.clamp.scale !== 1) return null;
      // FIX61-PA（XPATH-R18-02）：クランプ値の最小値（基底長アトムは
      // 長さゆえ 0 以上という、線形側の f.off >= m.n 判定が既に採用
      // している長さ代数の前提で atom = 0 のときの値）＋ add が n に
      // 届く場合は、結果の長さが定数 n に潰れる。add（連結で具体長が
      // 加わった分）がある場合は上限を n − add へずらして保持する。
      const a = f.clamp.add || 0;
      const baseMin =
        f.clamp.off > 0 ? Math.min(f.clamp.cap, f.clamp.off) : 0;
      if (baseMin + a >= m.n) return { num: m.n };
      const cap2 = Math.min(f.clamp.cap, m.n - a);
      return cap2 <= 0
        ? { num: a }
        : {
            clamp: {
              atom: f.clamp.atom,
              off: f.clamp.off,
              cap: cap2,
              ...(a ? { add: a } : {}),
            },
          };
    }
    if (f.off >= m.n) return { num: m.n };
    // FIX60-PA（XFUNC-FX-R17-02）：min クランプ域は不透明アトムに落と
    // さず、クランプ形 {clamp:{atom, off, cap}}（値 = min(cap,
    // max(0, atom + off))）として保持する。比較時に fxLenClampCompare
    // が基底長への条件へ翻訳するため、基底長への条件と同時成立不能な
    // 組合せパスが列挙されなくなる。
    return m.n <= 0
      ? { num: 0 }
      : { clamp: { atom: f.atom, off: f.off, cap: m.n } };
  }
  /* mid: 残り長 = 全長 − 開始位置 ＋ 1 */
  // FIX63-PA：個数引数が未確定由来の式なら個数合成を先に行う
  if (m.cVal !== undefined) return paSubMidCountForm(f, m);
  if (m.sVal !== undefined)
    return paSubMidStartForm(f, m) || paSubMidStartEnumForm(f, m);
  if (f.num !== undefined) {
    const av = Math.max(0, f.num - m.s + 1);
    return { num: m.c != null ? Math.min(m.c, av) : av };
  }
  const shift = m.s - 1;
  if (f.clamp) {
    // FIX64-PA：係数つきクランプの再合成は未対応（同上）。
    if (f.clamp.scale && f.clamp.scale !== 1) return null;
    // max(0, min(cap, max(0, L)) − shift) は、cap > shift のとき
    // min(cap − shift, max(0, L − shift)) と等しい（クランプ形のまま
    // 表せる）。cap ≤ shift なら残り長は常に 0。
    // FIX61-PA（XPATH-R18-02）：add（連結で具体長が加わった分）と、
    // クランプ値の最小値で残り長が指定文字数へ潰れる場合を合成する。
    const a = f.clamp.add || 0;
    const baseMin =
      f.clamp.off > 0 ? Math.min(f.clamp.cap, f.clamp.off) : 0;
    if (shift <= a) {
      // 残り長 = min(cap, max(0, L)) ＋ (a − shift)（0 以上に潰れない）
      const a2 = a - shift;
      const rest = {
        atom: f.clamp.atom,
        off: f.clamp.off,
        cap: f.clamp.cap,
        ...(a2 ? { add: a2 } : {}),
      };
      if (m.c == null) return { clamp: rest };
      if (baseMin + a2 >= m.c) return { num: m.c };
      const cap3 = Math.min(f.clamp.cap, m.c - a2);
      return cap3 <= 0
        ? { num: a2 }
        : { clamp: { ...rest, cap: cap3 } };
    }
    const shift2 = shift - a;
    const cap2 = f.clamp.cap - shift2;
    if (cap2 <= 0) return { num: 0 };
    const off2 = f.clamp.off - shift2;
    if (m.c == null) return { clamp: { atom: f.clamp.atom, off: off2, cap: cap2 } };
    // 残り長の最小値が指定文字数に届く場合は定数に潰れる
    if (Math.max(0, baseMin - shift2) >= m.c) return { num: m.c };
    const cap3 = Math.min(m.c, cap2);
    return cap3 <= 0
      ? { num: 0 }
      : { clamp: { atom: f.clamp.atom, off: off2, cap: cap3 } };
  }
  const off = f.off - m.s + 1;
  if (m.c == null) return { atom: f.atom, off };
  if (off >= m.c) return { num: m.c };
  // FIX60-PA（XFUNC-FX-R17-02）：Left／Right と同根。指定文字数で
  // クランプされる域をクランプ形として保持する。
  return m.c <= 0
    ? { num: 0 }
    : { clamp: { atom: f.atom, off, cap: m.c } };
}
// FIX66-PA（XFUNC-FX-R23-02／03）：値が基底の値によらず確定的に空文字
// 列（""）になるかを、長さ導出（paSubLenForm／paLenForm）から判定する。
// IsBlank の述語層が使う。個数が積ゼロ形式（V*0）の Mid は Len 層では
// 長さ 0 に確定するのに IsBlank 側の __subLen リテラル判定（c === 0）
// には届かず、連結形・__lenFrom 経由のラッパー（Substitute 等）も
// __subLen を保持しないため届かなかった。長さ形式が {num: 0} に確定
// する形・連結の全被演算子が空に確定する形・長さ保存ラッパーの内側が
// 空に確定する形・__fxEmpty マーカー（Trim／TrimEnds／Substitute が
// 空に確定する内側から伝播させる）を確定的に空とみなす。数値等の
// 文字列でない未確定値には適用しない（導出マーカーを持つ値だけを
// 対象にする）。
export function fxDeterministicEmpty(v) {
  if (!isUnknown(v)) return v === "";
  if (v.__fxEmpty) return true;
  if (v.__subLen) {
    const f = paSubLenForm(v.__subLen);
    // 長さ形式が 0 に確定する形：定数 0 のほか、全域で 0 の列挙形
    // （積ゼロ個数の Mid は Len 層でこの形に確定する）や、上限が 0
    // 以下のクランプ形／逆クランプ形（長さは 0 以上ゆえ 0 に確定）。
    if (
      f &&
      (f.num === 0 ||
        (f.lenEnum &&
          f.lenEnum.values.every((x) => x === 0) &&
          f.lenEnum.tail &&
          f.lenEnum.tail.num === 0) ||
        (f.clamp && f.clamp.cap + (f.clamp.add || 0) <= 0) ||
        (f.revclamp && f.revclamp.cap <= 0))
    )
      return true;
  }
  if (v.__lenFrom !== undefined && fxDeterministicEmpty(v.__lenFrom))
    return true;
  if (Array.isArray(v.concatParts) && v.concatParts.length > 0)
    return v.concatParts.every((p) => fxDeterministicEmpty(p));
  return false;
}
// FIX70-PA（XFUNC-FX-R27-01）：「Blank 述語の合成」を機構として共有する。
// Microsoft Learn（function-iferror）は IsBlankOrError を
// Or(IsBlank(X), IsError(X)) と等価と規定し、アプリ自身のリファレンス
// （reference-advanced.js）も同じ等価を宣言している。等価定義を持つ
// 合成述語は、構成要素の述語（IsBlank）と同じ合成規則で未確定値を
// 扱わなければならない：(1) 個数 0 の部分文字列・fxDeterministicEmpty
// で確定的に空になる形は真に確定する、(2) それ以外の未確定値は
// IsBlank と同一のアトム（同一性まで一致）として返す。IsError 側は、
// 素のテキスト等の未確定値がエラー値になることは無いが、エラーに
// なりうる生産者（Value／ParseJSON／日付変換／除算等）に由来する
// 未確定値はエラー可能性を持つ（バッチ71 XFUNC-FX-R28-01、
// fxMayError を参照）。IsBlankOrError の合成表面では IsBlank 側の
// アトムが未確定であるため Error 側の誤確定は表面化しないが、
// IsError 単体では fxMayError で判定する。
// 従来 isblankorerror ハンドラだけがこの合成を持たず、未確定値を
// v === "" の偽で具体値 false に誤確定していた。本ヘルパーを正本とし、
// IsBlank 本体（index.js）と IsBlankOrError の双方がこれを使う。
export function fxBlankCompose(v) {
  if (!isUnknown(v)) return v === null || v === "";
  if (v.__subLen) {
    const sl = v.__subLen;
    if (
      ((sl.kind === "left" || sl.kind === "right") &&
        typeof sl.n === "number" &&
        sl.n <= 0) ||
      (sl.kind === "mid" && sl.c === 0)
    )
      return true;
  }
  if (fxDeterministicEmpty(v)) return true;
  const r = derivedUnknown("IsBlankの引数による", v);
  // バッチ72（XFUNC-FX-R29-02）：IsBlank はエラーを捕捉せず伝播する
  // ため、その結果（真偽値）自体もエラー可能性を持つ。IsError が
  // 入れ子 IsBlank(Value(u)) を false に誤確定しないよう印を継ぐ。
  return fxMayError(v) ? { ...r, __fxMayError: true } : r;
}
// バッチ71（XFUNC-FX-R28-01）：未確定値の「エラー可能性」の判定と付与。
// IsError は従来、引数の評価が例外を出さなければ無条件に false を返し
// ていたため、実行時にエラーになりうる派生未確定値（Value(u) は u が
// 数値化できない文字列ならエラー、ParseJSON(u) は無効 JSON ならエラー、
// 10 / Value(u) はゼロ除算・エラー伝播がありうる）まで具体値 false に
// 誤確定し、検証イディオム If(IsError(Value(...)), ...) の真分岐が
// 黙って消えていた。是正の一般形：エラー可能型の生産者は結果の
// 未確定値に __fxMayError を立て（fxMarkMayError）、IsError は
// fxMayError で構造を走査して、エラー可能性があれば未確定値を返す。
// 対照形（Left(u, 2) 等のテキスト値、Value(E0)＝Blank になる形、
// IfError で捕捉済みの値）はエラー可能性を持たず false 確定が正しい
// ため、それらには印を付けない／伝播させない。
export function fxMarkMayError(v) {
  if (!isUnknown(v) || v.__fxMayError) return v;
  const out = { ...v, __fxMayError: true };
  delete out.__fxMayErrorCleared;
  return out;
}
// IfError の結果は、値がエラーだった場合はフォールバックに置き換わり、
// そうでなければ値そのものになるため、結果自体がエラー値になることは
// ない。捕捉済みとして印を取り除く（同一性は id で保たれる）。
export function fxStripMayError(v) {
  if (!isUnknown(v)) return v;
  // バッチ72（XFUNC-FX-R29-02）：捕捉済みであることを明示フラグで残す。
  // 印を消すだけでは、委譲境界や走査が内側の印を拾い直して捕捉を
  // 無効化してしまうため、fxMayError はこのフラグを最優先で見る。
  const out = { ...v, __fxMayErrorCleared: true };
  delete out.__fxMayError;
  return out;
}
export function fxMayError(v, depth = 0) {
  if (!isUnknown(v) || depth > 16) return false;
  if (v.__fxMayErrorCleared) return false;
  if (v.__fxMayError) return true;
  if (typeof v.op === "string") {
    // 除算は、除数が未確定なら 0 や変換不能値になりえエラーになりうる。
    if (v.op === "/" && isUnknown(v.b)) return true;
    if (fxMayError(v.a, depth + 1) || fxMayError(v.b, depth + 1)) return true;
  }
  if (v.__lenFrom !== undefined && fxMayError(v.__lenFrom, depth + 1)) return true;
  if (v.__subLen && fxMayError(v.__subLen.src, depth + 1)) return true;
  if (Array.isArray(v.concatParts) &&
      v.concatParts.some((p) => fxMayError(p, depth + 1))) return true;
  if (v.__fxWrap && fxMayError(v.__fxWrap.arg, depth + 1)) return true;
  return false;
}
// バッチ72（XFUNC-FX-R29-04）：未確定 If／Switch の分岐信号は、モデル
// の制限宣言として投げられる PracticeError であり、実行時エラーでは
// ない。文面で識別し、捕捉型の消費者が実行時エラーと誤認しないように
// する（制限の文面そのものは IsBlank 等の非捕捉経路で従来どおり出る）。
export function fxIsBranchSignal(e) {
  return (
    e instanceof PracticeError &&
    (e.message.includes("未確定Ifは") || e.message.includes("未確定Switchは"))
  );
}
// バッチ73（XFUNC-FX-R30-01）：制限信号の一般形。分岐信号に加え、
// モデルの制限宣言による停止（未対応関数＝「説明に対応していません」、
// 未確定引数・未確定テーブル／条件／Sort 等の「未対応です」、言語タグ
// 未対応）は、実行時エラーではない。これらは捕捉型消費者
// （IsError／IsBlankOrError／IfError）の内側でも制限として扱い、
// true／フォールバック値へ変換しない（未確定値として返す）。
export function fxIsLimitationSignal(e) {
  // バッチ74（XFUNC-FX-R31-01／02）：出所タグを文面より優先する。
  // 利用者エラー値（Error／Assert 由来）は文面が「未対応」等を
  // 含んでも制限ではない。列名ヘルパー等の制限停止はタグで制限
  // と分かる。タグの無い停止（基礎層 index.js の制限宣言）は
  // 従来どおり文面で識別する。
  if (e?.__fxUserError) return false;
  if (e?.__fxLimitation) return true;
  return (
    fxIsBranchSignal(e) ||
    (e instanceof PracticeError &&
      (e.message.includes("未対応") ||
        e.message.includes("説明に対応していません")))
  );
}
// バッチ73（XFUNC-FX-R30-03／04）：位置・定義域引数が、値域の確立できる
// 派生値で定義域外を含みうるか（fxMayError の伝播を含む）。
export function fxPosMayError(v, domain) {
  return fxMayError(v) || fxDomainMayViolate(v, domain);
}
// 2つの派生数値が同一の線形／クランプ形式（同じ葉・同じ係数）なら
// 常に等しい値であり、順序の交差は起きない。
function fxSameNumForm(a, b) {
  const fa = fxNumForm(a);
  const fb = fxNumForm(b);
  if (!fa || !fb) return false;
  if (fa.lin && fb.lin)
    return (
      fa.lin.leaf?.id !== undefined &&
      fa.lin.leaf.id === fb.lin.leaf?.id &&
      fa.lin.scale === fb.lin.scale &&
      fa.lin.offset === fb.lin.offset
    );
  if (fa.clampLin && fb.clampLin)
    return (
      fa.clampLin.clamp.atom?.id !== undefined &&
      fa.clampLin.clamp.atom.id === fb.clampLin.clamp.atom?.id &&
      fa.clampLin.scale === fb.clampLin.scale &&
      fa.clampLin.offset === fb.clampLin.offset
    );
  return false;
}
// バッチ72（XFUNC-FX-R29-03）：形式が確立できる未確定数値の値域。
// 長さ由来（0 以上の整数）・クランプ由来・非負ラッパー由来の形式に
// 限り [下限, 上限] を返す。形式の無い不透明アトムは null（値域を
// 捏造せず、定義域の判定対象にしない。IfError 捕捉済みの不透明値が
// 対照形として false 確定を保つのはこの境界による）。
export function fxKnownRange(v) {
  if (typeof v === "number") return [v, v];
  if (!isUnknown(v)) return null;
  // バッチ73（XFUNC-FX-R30-04）：同一形式同士の減算は恒常的に 0
  // （Len(u) - Len(u)）、加算は値域の倍加として確立できる。線形式が
  // 単一の葉しか扱えないため、この相殺形は従来値域が立たず、
  // Mid(u, Len(u) - Len(u), 1)（開始位置が恒常的に 0）の誤確定が残った。
  if (v.op === "-" && fxSameNumForm(v.a, v.b)) return [0, 0];
  if (v.op === "+" && fxSameNumForm(v.a, v.b)) {
    const r = fxKnownRange(v.a);
    if (r) return [2 * r[0], 2 * r[1]];
  }
  const nf = fxNumForm(v);
  if (!nf) return null;
  if (nf.num !== undefined) return [nf.num, nf.num];
  if (nf.clampLin) return fxFormRange(nf);
  if (nf.lin) {
    const { leaf, scale, offset } = nf.lin;
    if (scale === 0) return [offset, offset];
    let base = null;
    if (leaf.__fxLen) base = [0, Infinity];
    else if (leaf.__lenClamp)
      base = [0, leaf.__lenClamp.cap + (leaf.__lenClamp.add || 0)];
    else if (leaf.__fxWrap && fxNonnegForm(leaf)) base = [0, Infinity];
    else return null;
    const x1 = scale * base[0] + offset;
    const x2 = scale * base[1] + offset;
    return [Math.min(x1, x2), Math.max(x1, x2)];
  }
  return null;
}
// 定義域（domain 述語）を持つ関数について、値域内に定義域外の値が
// 含まれうるかを候補点で判定する。
export function fxDomainMayViolate(v, domain) {
  const r = fxKnownRange(v);
  if (!r) return false;
  const [lo, hi] = r;
  const pts = [];
  if (Number.isFinite(lo)) pts.push(lo);
  if (Number.isFinite(hi)) pts.push(hi);
  for (const c of [0, 1, -1, 2, -2, 0.5, -0.5, Math.PI, 2 * Math.PI, 10, 100, 255, 256])
    if (c >= lo && c <= hi) pts.push(c);
  if (!Number.isFinite(lo) && !Number.isFinite(hi)) pts.push(0);
  else if (!Number.isFinite(hi)) pts.push(lo + 1);
  else if (!Number.isFinite(lo)) pts.push(hi - 1);
  else if (hi > lo) pts.push((lo + hi) / 2);
  return pts.some((pt) => {
    try {
      return !domain(pt);
    } catch {
      return false;
    }
  });
}
// 未確定値が「数値として確立した形式」を持つか（長さ・クランプ・
// 数値ラッパー由来）。持つ値の型変換は失敗しないため、変換系生産者
// のエラー可能性印付けの対象外にする。
export function fxIsNumericForm(v) {
  if (!isUnknown(v)) return false;
  if (v.__fxLen || v.__lenClamp) return true;
  const nf = fxNumForm(v);
  if (!nf) return false;
  if (nf.num !== undefined || nf.clampLin) return true;
  if (nf.lin) {
    const leaf = nf.lin.leaf;
    return !!(leaf.__fxLen || leaf.__lenClamp || leaf.__fxWrap);
  }
  return false;
}
// FIX61-PA（XFUNC-FX-R18-01）：クランプ値への算術（線形の範囲）を
// ほどいて、葉にあるクランプ値と scale／offset の組として返す。
// 算術結果は基底の記号木（baseBinary）として保持され、精緻化の線形化
// では葉のクランプ値自体がアトムになって基底長のアトムと独立に
// 列挙されていた。比較時にここでほどくことで、算術を経ても相関が
// 保たれる。線形で表せない形（剰余・累乗・クランプ値同士の演算等）は
// null を返し、従来経路（精緻化側の名指し停止）に落とす。
function fxClampLinear(v) {
  if (!isUnknown(v)) return null;
  if (v.__lenClamp) return { clamp: v.__lenClamp, scale: 1, offset: 0 };
  if (!v.op) return null;
  if (v.op === "-" && v.b === undefined) {
    const x = fxClampLinear(v.a);
    return x ? { clamp: x.clamp, scale: -x.scale, offset: -x.offset } : null;
  }
  if (typeof v.b === "number") {
    const x = fxClampLinear(v.a);
    if (!x) return null;
    if (v.op === "+") return { clamp: x.clamp, scale: x.scale, offset: x.offset + v.b };
    if (v.op === "-") return { clamp: x.clamp, scale: x.scale, offset: x.offset - v.b };
    if (v.op === "*") return { clamp: x.clamp, scale: x.scale * v.b, offset: x.offset * v.b };
    if (v.op === "/" && v.b !== 0)
      return { clamp: x.clamp, scale: x.scale / v.b, offset: x.offset / v.b };
    return null;
  }
  if (typeof v.a === "number") {
    const x = fxClampLinear(v.b);
    if (!x) return null;
    if (v.op === "+") return { clamp: x.clamp, scale: x.scale, offset: x.offset + v.a };
    if (v.op === "*") return { clamp: x.clamp, scale: x.scale * v.a, offset: x.offset * v.a };
    if (v.op === "-") return { clamp: x.clamp, scale: -x.scale, offset: v.a - x.offset };
    return null;
  }
  // FIX68-PA（UC-XPATH-R25-01 を欠陥として確定・是正）：同一クランプ
  // 値同士の加算（V + V 等）は、共有するクランプ値 cv への線形式
  // （(s1 + s2) * cv + (o1 + o2)）として表せる。従来は数値被演算子
  // の形しかほどけず、V + V 形は形式自体が確立しなかった。クランプ
  // が同一（アトム・cap・off・add・クランプ係数が全て一致）場合に
  // 限る。異なるクランプ同士・積は従来どおり対象外。減算は対象外
  // とする：差ゼロ形式（V − V）はバッチ66／67の確立ピンで「形式自
  // 体を確立させない」境界が宣言されており、scale 0 へ潰すと値域
  // {0} 判定経由で両層のピンが壊れるため、加算のみを扱う（V + V
  // − 1 のような形は数値被演算子の枝経由で引き続き届く）。
  if (v.op === "+") {
    const x = fxClampLinear(v.a);
    const y = fxClampLinear(v.b);
    if (
      x &&
      y &&
      x.clamp.atom?.id === y.clamp.atom?.id &&
      x.clamp.cap === y.clamp.cap &&
      x.clamp.off === y.clamp.off &&
      (x.clamp.add || 0) === (y.clamp.add || 0) &&
      (x.clamp.scale || 1) === (y.clamp.scale || 1)
    ) {
      return {
        clamp: x.clamp,
        scale: x.scale + y.scale,
        offset: x.offset + y.offset,
      };
    }
  }
  return null;
}
// FIX62-PA：線形算術木を「葉（アトム／クランプ値／関数ラッパー値）×
// scale ＋ offset」へほどく汎用形。fxClampLinear（葉がクランプ値の
// 場合専用）と同じ代数だが、葉の種類を問わない。線形で表せない形は
// null。
function fxLinearForm(v) {
  if (!isUnknown(v)) return null;
  if (v.__lenClamp || v.__fxWrap || !v.op)
    return { leaf: v, scale: 1, offset: 0 };
  if (v.op === "-" && v.b === undefined) {
    const x = fxLinearForm(v.a);
    return x ? { leaf: x.leaf, scale: -x.scale, offset: -x.offset } : null;
  }
  if (typeof v.b === "number") {
    const x = fxLinearForm(v.a);
    if (!x) return null;
    if (v.op === "+") return { leaf: x.leaf, scale: x.scale, offset: x.offset + v.b };
    if (v.op === "-") return { leaf: x.leaf, scale: x.scale, offset: x.offset - v.b };
    if (v.op === "*") return { leaf: x.leaf, scale: x.scale * v.b, offset: x.offset * v.b };
    if (v.op === "/" && v.b !== 0)
      return { leaf: x.leaf, scale: x.scale / v.b, offset: x.offset / v.b };
    return null;
  }
  if (typeof v.a === "number") {
    const x = fxLinearForm(v.b);
    if (!x) return null;
    if (v.op === "+") return { leaf: x.leaf, scale: x.scale, offset: x.offset + v.a };
    if (v.op === "*") return { leaf: x.leaf, scale: x.scale * v.a, offset: x.offset * v.a };
    if (v.op === "-") return { leaf: x.leaf, scale: -x.scale, offset: v.a - x.offset };
    return null;
  }
  return null;
}
// FIX62-PA：未確定の数値式の形式分類。部分文字列の引数位置や関数
// ラッパーの内側の分析に使う。
//   {num}      具体数値
//   {clampLin} fxClampLinear の結果（葉がクランプ値）
//   {lin}      fxLinearForm の結果（葉はアトム／ラッパー値）
function fxNumForm(v) {
  if (typeof v === "number") return { num: v };
  if (!isUnknown(v)) return null;
  // FIX63-PA（XFUNC-FX-R20-01／02）：Value(Text(x)) は数値 x の正準形を
  // 経由して x へ戻るため、内側の形式をそのまま使う。
  if (v.__fxWrap && v.__fxWrap.fn === "valuetext") return fxNumForm(v.__fxWrap.arg);
  const cl = fxClampLinear(v);
  if (cl) return { clampLin: cl };
  const lin = fxLinearForm(v);
  if (lin) return { lin };
  return null;
}
// FIX63-PA：形式が整数値であることの判定（係数・オフセット・クランプ
// 要素が全て整数で、葉が整数値の源（長さ／クランプ／整数化ラッパー）
// の場合のみ）。候補列挙や桁数導出の前提に使う。
function fxIntForm(nf) {
  if (!nf) return null;
  if (nf.num !== undefined) return Number.isInteger(nf.num) ? nf : null;
  if (nf.clampLin) {
    const { clamp, scale, offset } = nf.clampLin;
    return Number.isInteger(scale) &&
      Number.isInteger(offset) &&
      Number.isInteger(clamp.off) &&
      Number.isInteger(clamp.cap) &&
      Number.isInteger(clamp.add || 0)
      ? nf
      : null;
  }
  if (nf.lin) {
    const { leaf, scale, offset } = nf.lin;
    if (!Number.isInteger(scale) || !Number.isInteger(offset)) return null;
    if (leaf.__fxLen || leaf.__lenClamp) return nf;
    if (
      leaf.__fxWrap &&
      ["int", "trunc", "round", "rounddown", "roundup"].includes(leaf.__fxWrap.fn)
    )
      return nf;
    // FIX64-PA（XFUNC-FX-R21-01）：Abs の内側が整数形式なら Abs の結果も
    // 整数値である（Round(Abs(V - 2), 0) 等の入れ子翻訳の前提）。
    if (
      leaf.__fxWrap &&
      leaf.__fxWrap.fn === "abs" &&
      fxIntForm(fxNumForm(leaf.__fxWrap.arg))
    )
      return nf;
    return null;
  }
  return null;
}
// FIX63-PA：形式の値が 0 以上であることの判定（Round 系・Power の
// 単調翻訳の前提）。長さ／クランプ由来で scale が正、オフセットが
// 0 以上の場合のみ認める。
function fxNonnegForm(v) {
  const nf = fxNumForm(v);
  if (!nf) return false;
  if (nf.num !== undefined) return nf.num >= 0;
  if (nf.clampLin) return nf.clampLin.scale >= 0 && nf.clampLin.offset >= 0;
  if (nf.lin) {
    const { leaf, scale, offset } = nf.lin;
    // FIX64-PA（XFUNC-FX-R21-01）：Abs の結果は常に 0 以上なので、Abs を
    // 葉とする線形式も（正の scale・0 以上の offset なら）0 以上である。
    // FIX65-PA（XFUNC-FX-R22-02）：Round 系／Int／Trunc の入れ子でも、
    // 内側が 0 以上なら結果も 0 以上である（Round∘Round の翻訳前提）。
    // Sqrt と底が具体的な Power（powerbase）の結果は常時 0 以上。
    const wrapNonneg =
      leaf.__fxWrap &&
      (leaf.__fxWrap.fn === "abs" ||
        leaf.__fxWrap.fn === "sqrt" ||
        leaf.__fxWrap.fn === "powerbase" ||
        (["round", "rounddown", "roundup", "int", "trunc"].includes(
          leaf.__fxWrap.fn,
        ) &&
          fxNonnegForm(leaf.__fxWrap.arg)));
    return (
      (leaf.__fxLen || leaf.__lenClamp || wrapNonneg) &&
      scale > 0 &&
      offset >= 0
    );
  }
  return false;
}
// FIX63-PA：クランプ線形式を基底長 L の関数として評価する。
// FIX64-PA（XPATH-R21-01）：クランプ自体が係数（scale）を持つ形
// （min(cap, max(0, scale*L + off))。繰り返し連結の部分文字列長）も
// 評価できるようにする。
function evalClampLin(cl, L) {
  const c = cl.clamp;
  const cv = Math.min(c.cap, Math.max(0, (c.scale || 1) * L + c.off)) + (c.add || 0);
  return cl.scale * cv + cl.offset;
}
// FIX62-PA：形式の値域（有界な場合のみ）。クランプ由来の値は基底長
// アトムが 0 以上の整数という長さ代数の前提で [最小, 最大] が定まる。
function fxFormRange(f) {
  if (!f) return null;
  if (f.num !== undefined) return [f.num, f.num];
  if (f.clampLin) {
    const { clamp, scale, offset } = f.clampLin;
    const vMin =
      (clamp.off > 0 ? Math.min(clamp.cap, clamp.off) : 0) + (clamp.add || 0);
    const vMax = clamp.cap + (clamp.add || 0);
    const x1 = scale * vMin + offset;
    const x2 = scale * vMax + offset;
    return [Math.min(x1, x2), Math.max(x1, x2)];
  }
  if (f.lin && f.lin.scale === 0) return [f.lin.offset, f.lin.offset];
  return null;
}
// FIX60-PA（XFUNC-FX-R17-02）：クランプ形の Len 値（__lenClamp を持つ
// 未確定値）と具体数値との比較を、基底長の線形式への比較へ翻訳する。
// V = min(cap, max(0, L))（L = atom + off、cap ≥ 1）について:
//   V = k:  k < 0 ∨ k > cap → 偽／k = cap → L ≥ cap／k = 0 → L ≤ 0／
//           0 < k < cap → L = k
//   V < k:  k ≤ 0 → 偽／k > cap → 真／他は L < k（V ≤ k, V ≥ k 等も同型）
// 対象外の形（相手が数値でない等）は undefined を返し、呼び出し側は
// 従来経路へ落とす。
// FIX61-PA（XFUNC-FX-R18-01／XPATH-R18-02 算術亜型）：クランプ値への
// 線形算術（scale・offset）と、連結で畳まれた add も、比較の右辺を
// クランプ値そのものへの比較へ引き戻してから同じ翻訳に載せる
// （scale が負なら向きを反転、0 なら算術結果は定数 offset に潰れて
// 比較が決定的に定まる）。
export function fxLenClampCompare(op, a, b) {
  let clin = null,
    k = null;
  const flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
  const la = fxClampLinear(a);
  if (la && typeof b === "number") {
    clin = la;
    k = b;
  } else {
    const lb = fxClampLinear(b);
    if (lb && typeof a === "number") {
      clin = lb;
      k = a;
      op = flip[op] || op;
    } else return undefined;
  }
  const { clamp, scale, offset } = clin;
  if (scale === 0)
    return op === "="
      ? offset === k
      : op === "<>"
        ? offset !== k
        : op === "<"
          ? offset < k
          : op === "<="
            ? offset <= k
            : op === ">"
              ? offset > k
              : offset >= k;
  if (scale < 0) op = flip[op] || op;
  k = (k - offset) / scale - (clamp.add || 0);
  const { atom, off, cap } = clamp;
  // FIX63-PA（XFUNC-FX-R20-03）：クランプ値 V は整数値（off／cap／add が
  // 全て整数の場合）なので、小数境界 k は整数強度へ寄せる。V > kk ⟺
  // V > floor(kk)、V < kk ⟺ V <= floor(kk)（kk 非整数）。従来は小数
  // 境界が全演算子で実数強度のまま落ち、補完対の到達不能パスが残った。
  if (
    !Number.isInteger(k) &&
    Number.isInteger(off) &&
    Number.isInteger(cap) &&
    Number.isInteger(clamp.add || 0)
  ) {
    if (op === "=") return false;
    if (op === "<>") return true;
    if (op === "<" || op === "<=") {
      op = "<=";
      k = Math.floor(k);
    } else {
      op = ">";
      k = Math.floor(k);
    }
  }
  // FIX64-PA（XPATH-R21-01）：係数つきクランプ（scale が 2 以上の整数）
  // の素の値については、比較を基底長アトムへの整数強度の制約へ直接
  // 翻訳する。線形式（atom * scale + off）経由では線形化の割り算で
  // 境界が小数化し、補完対の到達不能パスが実数強度の隙間に残る。
  if (
    clamp.scale &&
    Number.isInteger(clamp.scale) &&
    clamp.scale > 1 &&
    scale === 1 &&
    offset === 0 &&
    Number.isInteger(off) &&
    Number.isInteger(cap) &&
    Number.isInteger(k)
  ) {
    const S = clamp.scale;
    const ceilDiv = (p, q) => Math.floor((p + q - 1) / q);
    switch (op) {
      case "=":
        if (k < 0 || k > cap) return false;
        if (k === cap) return fxCmpAny(">=", atom, ceilDiv(cap - off, S));
        if (k === 0) {
          const t = Math.floor(-off / S);
          return t < 0 ? false : fxCmpAny("<=", atom, t);
        }
        return (k - off) % S === 0
          ? fxCmpAny("=", atom, (k - off) / S)
          : false;
      case "<>":
        if (k < 0 || k > cap) return true;
        if (k === cap) return fxCmpAny("<", atom, ceilDiv(cap - off, S));
        if (k === 0) {
          const t = Math.floor(-off / S);
          return t < 0 ? true : fxCmpAny(">", atom, t);
        }
        return (k - off) % S === 0
          ? fxCmpAny("<>", atom, (k - off) / S)
          : true;
      case "<":
        if (k <= 0) return false;
        if (k > cap) return true;
        return fxCmpAny("<=", atom, ceilDiv(k - off, S) - 1);
      case "<=":
        if (k < 0) return false;
        if (k >= cap) return true;
        return fxCmpAny("<=", atom, Math.floor((k - off) / S));
      case ">":
        if (k < 0) return true;
        if (k >= cap) return false;
        return fxCmpAny(">=", atom, Math.floor((k - off) / S) + 1);
      case ">=":
        if (k <= 0) return true;
        if (k > cap) return false;
        return fxCmpAny(">=", atom, ceilDiv(k - off, S));
    }
  }
  // FIX64-PA（XPATH-R21-01）：係数つきクランプ（scale）では基底側の
  // 線形式は atom * scale + off になる（精緻化の線形化が scale をほどく）。
  let baseNode = atom;
  if (clamp.scale && clamp.scale !== 1)
    baseNode = {
      ...derivedUnknown("Lenの結果による", atom),
      op: "*",
      a: atom,
      b: clamp.scale,
    };
  const lin =
    off === 0
      ? baseNode
      : { ...derivedUnknown("Lenの結果による", atom), op: "+", a: baseNode, b: off };
  // FIX62-PA（XPATH-R19-02）：lin（基底長＋整数オフセット）は整数値なので、
  // 整数の kk に対する <／>= は整数強度（<= kk-1／> kk-1）へ強める。
  // 網羅的・排他的な条件対の「どちらも不成立」パスは、実数強度の
  // ままでは (k-1, k) の隙間に残ってしまうため、この強度が必要。
  const cmp = (o, kk) => {
    if (Number.isInteger(kk)) {
      if (o === "<") return baseBinary("<=", lin, kk - 1, "fx");
      if (o === ">=") return baseBinary(">", lin, kk - 1, "fx");
    }
    return baseBinary(o, lin, kk, "fx");
  };
  switch (op) {
    case "=":
      if (k < 0 || k > cap) return false;
      if (k === cap) return cmp(">=", cap);
      if (k === 0) return cmp("<=", 0);
      return cmp("=", k);
    case "<>":
      if (k < 0 || k > cap) return true;
      if (k === cap) return cmp("<", cap);
      if (k === 0) return cmp(">", 0);
      return cmp("<>", k);
    case "<":
      if (k <= 0) return false;
      if (k > cap) return true;
      return cmp("<", k);
    case "<=":
      if (k < 0) return false;
      if (k >= cap) return true;
      return cmp("<=", k);
    case ">":
      if (k < 0) return true;
      if (k >= cap) return false;
      return cmp(">", k);
    case ">=":
      if (k <= 0) return true;
      if (k > cap) return false;
      return cmp(">=", k);
  }
  return undefined;
}
// FIX62-PA（XPATH-R19-02(i)）：長さ（Len アトム __fxLen を葉に持つ線形
// 式）と具体数値の比較を、長さ代数（長さは 0 以上の整数）の整数強度で
// 基底長アトムへの制約へ翻訳する。実数強度のままでは、網羅的・排他的な
// 条件対（例：Len(u) = 0 と Len(u) >= 1）で「どちらも不成立」の到達
// 不可能なパスが (0, 1) の隙間に残る。翻訳規則（A＝長さ、k＝整数）：
//   A = 0 → A <= 0／A <> 0 → A > 0／A < k → A <= k-1／A >= k → A > k-1
// （= k（k>0）・<=・> は実数強度でも等価なためそのまま）。
// 非整数の k は整数長との比較として floor／ceil で確定させる。
// 対象外の形は undefined。
export function fxLenCompare(op, a, b) {
  const flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
  let lf = fxLinearForm(a);
  let k = b;
  if (!(lf && lf.leaf.__fxLen && typeof k === "number")) {
    lf = fxLinearForm(b);
    k = a;
    if (!(lf && lf.leaf.__fxLen && typeof k === "number")) return undefined;
    op = flip[op] || op;
  }
  const { leaf, scale, offset } = lf;
  if (scale === 0)
    return op === "="
      ? offset === k
      : op === "<>"
        ? offset !== k
        : op === "<"
          ? offset < k
          : op === "<="
            ? offset <= k
            : op === ">"
              ? offset > k
              : offset >= k;
  if (scale < 0) op = flip[op] || op;
  const kk = (k - offset) / scale;
  const cmp = (o, v) => baseBinary(o, leaf, v, "fx");
  if (Number.isInteger(kk)) {
    switch (op) {
      case "=":
        if (kk < 0) return false;
        return kk === 0 ? cmp("<=", 0) : cmp("=", kk);
      case "<>":
        if (kk < 0) return true;
        return kk === 0 ? cmp(">", 0) : cmp("<>", kk);
      case "<":
        return kk <= 0 ? false : cmp("<=", kk - 1);
      case "<=":
        return kk < 0 ? false : cmp("<=", kk);
      case ">":
        return kk < 0 ? true : cmp(">", kk);
      case ">=":
        return kk <= 0 ? true : cmp(">", kk - 1);
    }
    return undefined;
  }
  const fl = Math.floor(kk);
  switch (op) {
    case "=":
      return false;
    case "<>":
      return true;
    case "<":
    case "<=":
      return fl < 0 ? false : cmp("<=", fl);
    case ">":
    case ">=":
      // FIX63-PA（XFUNC-FX-R20-03）：小数境界の >／>= も整数強度へ翻訳
      // する。長さ L（0 以上の整数）について L > kk（非整数）⟺ L > floor(kk)
      // であり、kk < 0 なら常時真。>= ceil の形で返すと、その否定が
      // 実数強度の隙間（floor(kk), ceil(kk)) を残し、補完対の到達不能
      // パスが列挙されていた。
      return kk < 0 ? true : cmp(">", fl);
  }
  return undefined;
}
// FIX62-PA（XFUNC-FX-R19-01）：関数ラッパー（Abs／Mod／Int／Trunc／
// Text、__fxWrap を保持する未確定値）と比較相手の具体値の比較を、
// ラッパーの内側の式への制約へ翻訳する。従来はラッパー結果が基底と
// 無相関な不透明アトムになり、同時成立不能な条件組合せパスが列挙
// されていた。翻訳できない形（Mod の剰余条件など）は、精緻化が
// 名指し停止する記号木（op: "%"）として返し、正直に倒す（累乗形の
// 既存の名指し停止と同型）。対象外は undefined。
// FIX63-PA（XPATH-R20-02）：逆クランプ形の Len 値（__lenRevClamp、
// 値 = min(cap, max(0, off − L))。具体文字列への Mid で開始位置が基底長
// と同率で動く場合の残り長）の比較を、基底長 L への制約へ翻訳する。
export function fxLenRevClampCompare(op, a, b) {
  const flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
  let rc = null,
    k = null;
  if (isUnknown(a) && a.__lenRevClamp && typeof b === "number") {
    rc = a.__lenRevClamp;
    k = b;
  } else if (isUnknown(b) && b.__lenRevClamp && typeof a === "number") {
    rc = b.__lenRevClamp;
    k = a;
    op = flip[op] || op;
  } else return undefined;
  const { atom, off, cap } = rc;
  // FIX64-PA（XPATH-R21-01）：係数つき逆クランプ（scale。開始位置が
  // 係数形式で動く場合）にも対応するため、比較は T = off − scale*L
  // （V = min(cap, max(0, T))）への比較として統一する。scale = 1 の
  // 従来形とは等価である。
  const S = rc.scale || 1;
  let T = { ...derivedUnknown("Lenの結果による", atom), op: "*", a: atom, b: -S };
  if (off !== 0)
    T = { ...derivedUnknown("Lenの結果による", atom), op: "+", a: T, b: off };
  const cmp = (o, v) => fxCmpAny(o, T, v);
  switch (op) {
    case "=":
      if (k < 0 || k > cap) return false;
      if (k === cap) return cmp(">=", cap);
      if (k === 0) return cmp("<=", 0);
      return cmp("=", k);
    case "<>":
      if (k < 0 || k > cap) return true;
      if (k === cap) return cmp("<", cap);
      if (k === 0) return cmp(">", 0);
      return cmp("<>", k);
    case "<":
      if (k <= 0) return false;
      if (k > cap) return true;
      return cmp("<", k);
    case "<=":
      if (k < 0) return false;
      if (k >= cap) return true;
      return cmp("<=", k);
    case ">":
      if (k < 0) return true;
      if (k >= cap) return false;
      return cmp(">", k);
    case ">=":
      if (k <= 0) return true;
      if (k > cap) return false;
      return cmp(">=", k);
  }
  return undefined;
}
// FIX63-PA（XFUNC-FX-R20-02）：列挙形の Len 値（__lenEnum、基底長
// L ∈ [0, sat] では values[L]、L > sat では tail 形式に従う。ラッパー
// 経由の個数引数（Mod／Abs）で結果長が単調な形式にならない場合）の
// 比較を、基底長への制約の選言へ翻訳する。
export function fxLenEnumCompare(op, a, b) {
  const flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
  let en = null,
    k = null;
  if (isUnknown(a) && a.__lenEnum && typeof b === "number") {
    en = a.__lenEnum;
    k = b;
  } else if (isUnknown(b) && b.__lenEnum && typeof a === "number") {
    en = b.__lenEnum;
    k = a;
    op = flip[op] || op;
  } else return undefined;
  const { atom, sat, values, tail } = en;
  const test = (v) =>
    op === "="
      ? v === k
      : op === "<>"
        ? v !== k
        : op === "<"
          ? v < k
          : op === "<="
            ? v <= k
            : op === ">"
              ? v > k
              : v >= k;
  const parts = [];
  for (let L = 0; L <= sat; L++) if (test(values[L])) parts.push(fxCmpAny("=", atom, L));
  if (tail && tail.mono) {
    // FIX64-PA（XFUNC-FX-R21-03）：単調尾部。L > sat では結果長は
    // 個数そのもの（countAt。単調非減少の整数値関数）に一致する。
    // {L > sat : countAt(L) op k} は閾値の二分探索で区間へ翻訳する。
    const countAt = (L) => {
      const v = fxEvalNumForm(tail.mono.nf, L, atom.id);
      return v === null ? null : Math.trunc(v);
    };
    if (countAt(sat + 1) === null) return undefined;
    const firstGe = (kk) => {
      let lo = sat + 1;
      if (countAt(lo) >= kk) return lo;
      let step = 1;
      let hi = lo;
      while (countAt(hi) < kk) {
        hi = lo + step;
        step *= 2;
        if (hi > 2 ** 24) return Infinity;
      }
      let a = lo,
        b = hi;
      while (a + 1 < b) {
        const mid = Math.floor((a + b) / 2);
        if (countAt(mid) >= kk) b = mid;
        else a = mid;
      }
      return b;
    };
    const lastLe = (kk) => {
      const fg = firstGe(kk + 1);
      return fg === Infinity ? Infinity : fg - 1;
    };
    const range = (loIncl, hiIncl) => {
      let node = fxCmpAny(">", atom, sat);
      if (loIncl !== null && loIncl > sat + 1)
        node = fxAnd(node, fxCmpAny(">=", atom, loIncl));
      if (hiIncl !== null) node = fxAnd(node, fxCmpAny("<=", atom, hiIncl));
      return node;
    };
    if (op === "=") {
      const fg = firstGe(k);
      if (fg !== Infinity && countAt(fg) === k) {
        const ll = lastLe(k);
        parts.push(range(fg, ll === Infinity ? null : ll));
      }
    } else if (op === "<>") {
      const fg = firstGe(k);
      if (fg === Infinity || countAt(fg) !== k) {
        parts.push(fxCmpAny(">", atom, sat));
      } else {
        if (fg - 1 >= sat + 1) parts.push(range(null, fg - 1));
        const ll = lastLe(k);
        if (ll !== Infinity) parts.push(range(ll + 1, null));
      }
    } else if (op === "<") {
      const fg = firstGe(k);
      if (fg === Infinity) parts.push(fxCmpAny(">", atom, sat));
      else if (fg - 1 >= sat + 1) parts.push(range(null, fg - 1));
    } else if (op === "<=") {
      const ll = lastLe(k);
      if (ll === Infinity) parts.push(fxCmpAny(">", atom, sat));
      else if (ll >= sat + 1) parts.push(range(null, ll));
    } else if (op === ">") {
      const ll = lastLe(k);
      if (ll !== Infinity) parts.push(range(Math.max(ll + 1, sat + 1), null));
    } else {
      const fg = firstGe(k);
      if (fg !== Infinity) parts.push(range(fg, null));
    }
  } else if (tail) {
    if (tail.num !== undefined) {
      if (test(tail.num)) parts.push(fxCmpAny(">", atom, sat));
    } else {
      const node =
        tail.off === 0
          ? atom
          : { ...derivedUnknown("Lenの結果による", atom), op: "+", a: atom, b: tail.off };
      const c = fxLenCompare(op, node, k);
      if (c === undefined) return undefined;
      if (c === true) parts.push(fxCmpAny(">", atom, sat));
      else if (c !== false) parts.push(fxAnd(c, fxCmpAny(">", atom, sat)));
    }
  }
  // FIX64-PA：尾部（num）まで含めて述語が成り立つ接尾辞がある場合は、
  // 個別の等号の選言でなく下限条件として表す（否定側の精緻化で基底長
  // の整数ドメインと組み合わさり、到達不能パスが正しく落ちる）。
  if (tail && tail.num !== undefined && test(tail.num)) {
    let m = -1;
    for (let L = 0; L <= sat && m < 0; L++) {
      if (!test(values[L])) continue;
      let all = true;
      for (let L2 = L; L2 <= sat; L2++)
        if (!test(values[L2])) {
          all = false;
          break;
        }
      if (all) m = L;
    }
    if (m >= 0) {
      const sp = [];
      for (let L = 0; L < m; L++)
        if (test(values[L])) sp.push(fxCmpAny("=", atom, L));
      sp.push(fxCmpAny(">=", atom, m));
      let out = sp[0];
      for (const p of sp.slice(1)) out = fxOr(out, p);
      return out;
    }
  }
  if (!parts.length) return false;
  let out = parts[0];
  for (const p of parts.slice(1)) out = fxOr(out, p);
  return out;
}
function fxCmpAny(op, x, y) {
  const c = fxLenClampCompare(op, x, y);
  if (c !== undefined) return c;
  const w = fxWrappedCompare(op, x, y);
  if (w !== undefined) return w;
  const l = fxLenCompare(op, x, y);
  if (l !== undefined) return l;
  const rc = fxLenRevClampCompare(op, x, y);
  if (rc !== undefined) return rc;
  const en = fxLenEnumCompare(op, x, y);
  if (en !== undefined) return en;
  return baseBinary(op, x, y, "fx");
}
function fxAnd(p, q) {
  if (p === false || q === false) return false;
  if (p === true) return q;
  if (q === true) return p;
  return baseBinary("and", p, q, "fx");
}
function fxOr(p, q) {
  if (p === true || q === true) return true;
  if (p === false) return q;
  if (q === false) return p;
  return baseBinary("or", p, q, "fx");
}
export function fxWrappedCompare(op, a, b) {
  const flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
  let lf = fxLinearForm(a);
  let other = b;
  if (!(lf && lf.leaf.__fxWrap)) {
    lf = fxLinearForm(b);
    other = a;
    if (!(lf && lf.leaf.__fxWrap)) return undefined;
    op = flip[op] || op;
  }
  const wrap = lf.leaf.__fxWrap;
  const { scale, offset } = lf;
  if (wrap.fn === "text") {
    // Text は文字列との比較だけを翻訳する（線形の被演算子にはしない）
    if (lf.leaf !== a && lf.leaf !== b) return undefined;
    if (scale !== 1 || offset !== 0) return undefined;
    return fxTextWrapCompare(op, wrap.arg, other, wrap.fmt);
  }
  if (wrap.fn === "char") {
    if (lf.leaf !== a && lf.leaf !== b) return undefined;
    if (scale !== 1 || offset !== 0) return undefined;
    return fxCharWrapCompare(op, wrap.arg, other);
  }
  if (wrap.fn === "valuetext") {
    // FIX63-PA（XFUNC-FX-R20-01）：Value(Text(x)) は x へ戻るため、
    // 比較は内側の式への制約へそのまま翻訳できる。
    if (scale !== 1 || offset !== 0) return undefined;
    if (typeof other !== "number") return undefined;
    return fxCmpAny(op, wrap.arg, other);
  }
  if (typeof other !== "number") return undefined;
  if (scale === 0)
    return op === "="
      ? offset === other
      : op === "<>"
        ? offset !== other
        : op === "<"
          ? offset < other
          : op === "<="
            ? offset <= other
            : op === ">"
              ? offset > other
              : offset >= other;
  if (scale < 0) op = flip[op] || op;
  const k = (other - offset) / scale;
  const inner = wrap.arg;
  const cmp = (o, v) => fxCmpAny(o, inner, v);
  switch (wrap.fn) {
    case "abs": {
      if (k < 0)
        return op === "=" || op === "<" || op === "<=" ? false : true;
      if (k === 0) {
        if (op === "=" || op === "<=") return cmp("=", 0);
        if (op === "<>" || op === ">") return cmp("<>", 0);
        if (op === "<") return false;
        return true; // ">="
      }
      switch (op) {
        case "=":
          return fxOr(cmp("=", k), cmp("=", -k));
        case "<>":
          return fxAnd(cmp("<>", k), cmp("<>", -k));
        case "<":
          return fxAnd(cmp(">", -k), cmp("<", k));
        case "<=":
          return fxAnd(cmp(">=", -k), cmp("<=", k));
        case ">":
          return fxOr(cmp(">", k), cmp("<", -k));
        case ">=":
          return fxOr(cmp(">=", k), cmp("<=", -k));
      }
      return undefined;
    }
    case "int": {
      // FIX64-PA（XFUNC-FX-R21-01）：内側が整数形式なら Int は恒等であり、
      // 等号系は内側の等号そのものへ翻訳する（区間の両端を別々に返すと、
      // 精緻化が整数ドメインとして組み合わせられず到達不能パスが残る）。
      if (fxIntForm(fxNumForm(inner))) {
        if (op === "=") return Number.isInteger(k) ? cmp("=", k) : false;
        if (op === "<>") return Number.isInteger(k) ? cmp("<>", k) : true;
      }
      // Int(x) = floor(x)。結果は整数。
      const fl = Math.floor(k);
      const ce = Math.ceil(k);
      switch (op) {
        case "=":
          return Number.isInteger(k) ? fxAnd(cmp(">=", k), cmp("<", k + 1)) : false;
        case "<>":
          return Number.isInteger(k) ? fxOr(cmp("<", k), cmp(">=", k + 1)) : true;
        case "<":
          return cmp("<", ce);
        case "<=":
          return cmp("<", fl + 1);
        case ">":
          return cmp(">=", fl + 1);
        case ">=":
          return cmp(">=", ce);
      }
      return undefined;
    }
    case "trunc": {
      // FIX64-PA（XFUNC-FX-R21-01）：Int と同根。内側が整数形式なら
      // Trunc は恒等であり、等号系は内側の等号そのものへ翻訳する。
      if (fxIntForm(fxNumForm(inner)) && (op === "=" || op === "<>")) {
        if (!Number.isInteger(k)) return op === "=" ? false : true;
        return cmp(op, k);
      }
      // Trunc(x) は 0 方向への切り捨て。=／<> は区間へ翻訳する。
      // FIX63-PA（XFUNC-FX-R20-01）：不等号も翻訳する。整数 m に対し
      // Trunc(x) <= m ⟺ (m >= 0 ? x < m+1 : x <= m)、
      // Trunc(x) >= m ⟺ (m > 0 ? x >= m : x > m-1)。
      if (!Number.isInteger(k)) {
        const fl = Math.floor(k);
        if (op === "=") return false;
        if (op === "<>") return true;
        if (op === "<" || op === "<=") return fxTruncCmp(cmp, "<=", fl);
        return fxTruncCmp(cmp, ">=", fl + 1);
      }
      if (op === "=" || op === "<>") {
        let eq;
        if (k > 0) eq = fxAnd(cmp(">=", k), cmp("<", k + 1));
        else if (k < 0) eq = fxAnd(cmp(">", k - 1), cmp("<=", k));
        else eq = fxAnd(cmp(">", -1), cmp("<", 1));
        if (op === "=") return eq;
        if (k > 0) return fxOr(cmp("<", k), cmp(">=", k + 1));
        if (k < 0) return fxOr(cmp("<=", k - 1), cmp(">", k));
        return fxOr(cmp("<=", -1), cmp(">=", 1));
      }
      if (op === "<") return fxTruncCmp(cmp, "<=", k - 1);
      if (op === "<=") return fxTruncCmp(cmp, "<=", k);
      if (op === ">") return fxTruncCmp(cmp, ">=", k + 1);
      return fxTruncCmp(cmp, ">=", k);
    }
    case "round":
    case "rounddown":
    case "roundup": {
      // FIX63-PA（XFUNC-FX-R20-01）：Round 系は、内側が 0 以上の形式の
      // 場合に限り、桁スケールした内側の区間へ翻訳する（Round は
      // 0.5 境界の区間、RoundDown は床、RoundUp は天井と同型）。
      if (!fxNonnegForm(inner)) return undefined;
      const s = Math.pow(10, wrap.digits);
      const y = s === 1 ? inner : baseBinary("*", inner, s, "fx");
      const cy = (o, v) => fxCmpAny(o, y, v);
      const t = k * s;
      const fl = Math.floor(t);
      const ce = Math.ceil(t);
      const isInt = Number.isInteger(t);
      // FIX64-PA（XFUNC-FX-R21-01）：桁スケールした内側（y = inner * s）
      // が整数形式なら、等号系の区間 [t-0.5, t+0.5) 等に含まれる整数は
      // t だけであり、y = t の等号へ直接翻訳できる（素クランプ＋非ゼロ
      // 桁・素の Len 内側で、区間の両端が精緻化で組み合わさらず到達不能
      // パスが残っていた）。
      if (isInt && fxIntForm(fxNumForm(y))) {
        if (op === "=") return cy("=", t);
        if (op === "<>") return cy("<>", t);
      }
      if (wrap.fn === "rounddown") {
        switch (op) {
          case "=":
            return isInt ? fxAnd(cy(">=", t), cy("<", t + 1)) : false;
          case "<>":
            return isInt ? fxOr(cy("<", t), cy(">=", t + 1)) : true;
          case "<":
            return cy("<", ce);
          case "<=":
            return cy("<", fl + 1);
          case ">":
            return cy(">=", fl + 1);
          case ">=":
            return cy(">=", ce);
        }
        return undefined;
      }
      if (wrap.fn === "roundup") {
        switch (op) {
          case "=":
            return isInt ? fxAnd(cy(">", t - 1), cy("<=", t)) : false;
          case "<>":
            return isInt ? fxOr(cy("<=", t - 1), cy(">", t)) : true;
          case "<":
            return cy("<=", ce - 1);
          case "<=":
            return cy("<=", fl);
          case ">":
            return cy(">", fl);
          case ">=":
            return cy(">", ce - 1);
        }
        return undefined;
      }
      switch (op) {
        case "=":
          return isInt ? fxAnd(cy(">=", t - 0.5), cy("<", t + 0.5)) : false;
        case "<>":
          return isInt ? fxOr(cy("<", t - 0.5), cy(">=", t + 0.5)) : true;
        case "<":
          return cy("<", ce - 0.5);
        case "<=":
          return cy("<", fl + 0.5);
        case ">":
          return cy(">=", fl + 0.5);
        case ">=":
          return cy(">=", ce - 0.5);
      }
      return undefined;
    }
    case "sqrt": {
      // FIX63-PA（XFUNC-FX-R20-01）：Sqrt は [0, ∞) で単調。負の相手は
      // 決定的、非負の相手は二乗への比較へ翻訳する。
      if (k < 0)
        return op === "=" || op === "<" || op === "<=" ? false : true;
      return cmp(op, k * k);
    }
    case "power": {
      // FIX63-PA（XFUNC-FX-R20-01）：指数が具体的な Power。指数 1 は
      // そのまま、0 は定数 1、正の指数は内側が 0 以上の形式の場合に
      // 限り累乗根への比較へ翻訳する。
      const e = wrap.exp;
      if (e === 0)
        return op === "="
          ? 1 === k
          : op === "<>"
            ? 1 !== k
            : op === "<"
              ? 1 < k
              : op === "<="
                ? 1 <= k
                : op === ">"
                  ? 1 > k
                  : 1 >= k;
      if (e === 1) return cmp(op, k);
      if (e > 0 && fxNonnegForm(inner)) {
        if (k < 0)
          return op === "=" || op === "<" || op === "<=" ? false : true;
        return cmp(op, Math.pow(k, 1 / e));
      }
      return undefined;
    }
    case "powerbase": {
      // FIX63-PA（XFUNC-FX-R20-01）：底が具体的な Power。結果は常に
      // 正なので、非正の相手は決定的、正の相手は対数への比較へ
      // 翻訳する（底が 1 未満なら単調が逆転する）。
      const bs = wrap.base;
      if (!(bs > 0) || bs === 1) return undefined;
      if (k <= 0)
        return op === "=" || op === "<" || op === "<=" ? false : true;
      const lv = Math.log(k) / Math.log(bs);
      if (!Number.isFinite(lv)) return undefined;
      return bs > 1 ? cmp(op, lv) : cmp(flip[op] || op, lv);
    }
    case "log": {
      // FIX63-PA（XFUNC-FX-R20-01）：Log(x, b) は b > 1 で単調増加、
      // 0 < b < 1 で単調減少。相手は b^k への比較へ翻訳する。
      const bs = wrap.base;
      if (!(bs > 0) || bs === 1) return undefined;
      const pk = Math.pow(bs, k);
      if (!Number.isFinite(pk)) return undefined;
      return bs > 1 ? cmp(op, pk) : cmp(flip[op] || op, pk);
    }
    case "modbase": {
      // FIX63-PA（XFUNC-FX-R20-01）：除数も被除数も同じ基底長の
      // クランプ線形式由来の Mod。基底長 L の飽和点まで列挙し、
      // それより先は定数として、L への制約の選言へ翻訳する。
      const fa = wrap.aForm;
      const fb = wrap.bForm;
      const atom = fa.clamp.atom;
      const sat = Math.max(
        0,
        fa.clamp.cap - fa.clamp.off,
        fb.clamp.cap - fb.clamp.off,
      );
      const resAt = (L) => {
        const av = evalClampLin(fa, L);
        const bv = evalClampLin(fb, L);
        return ((av % bv) + bv) % bv;
      };
      const test = (r) =>
        op === "="
          ? r === k
          : op === "<>"
            ? r !== k
            : op === "<"
              ? r < k
              : op === "<="
                ? r <= k
                : op === ">"
                  ? r > k
                  : r >= k;
      const parts = [];
      for (let L = 0; L <= sat; L++) if (test(resAt(L))) parts.push(fxCmpAny("=", atom, L));
      if (test(resAt(sat + 1))) parts.push(fxCmpAny(">", atom, sat));
      if (!parts.length) return false;
      let out = parts[0];
      for (const p of parts.slice(1)) out = fxOr(out, p);
      return out;
    }
    case "mod": {
      const m = wrap.mod;
      if (typeof m !== "number" || m === 0) return undefined;
      const lo = Math.min(0, m);
      const hi = Math.max(0, m);
      // 結果の値域は m>0 で [0, m)、m<0 で (m, 0]。値域の外は決定的。
      const outside = m > 0 ? k < 0 || k >= m : k <= m || k > 0;
      if (op === "=" && outside) return false;
      if (op === "<>" && outside) return true;
      if (op === "<") {
        if (m > 0) {
          if (k >= m) return true;
          if (k <= 0) return false;
        } else {
          if (k > 0) return true;
          if (k <= m) return false;
        }
      }
      if (op === "<=") {
        if (m > 0) {
          if (k >= m) return true;
          if (k < 0) return false;
        } else {
          if (k >= 0) return true;
          if (k < m) return false;
        }
      }
      if (op === ">") {
        if (m > 0) {
          if (k < 0) return true;
          if (k >= m) return false;
        } else {
          if (k >= 0) return false;
          if (k < m) return true;
        }
      }
      if (op === ">=") {
        if (m > 0) {
          if (k <= 0) return true;
          if (k >= m) return false;
        } else {
          if (k <= m) return true;
          if (k > 0) return false;
        }
      }
      // 内側が有界な整数形式なら、候補値を列挙して同値な選言へ翻訳する
      const nf = fxNumForm(inner);
      const intValued =
        nf &&
        ((nf.clampLin &&
          Number.isInteger(nf.clampLin.scale) &&
          Number.isInteger(nf.clampLin.offset)) ||
          (nf.lin &&
            Number.isInteger(nf.lin.scale) &&
            Number.isInteger(nf.lin.offset) &&
            (nf.lin.leaf.__fxLen || nf.lin.leaf.__lenClamp)));
      const range = intValued ? fxFormRange(nf) : null;
      if (range && range[1] - range[0] <= 64) {
        const test = (r) =>
          op === "="
            ? r === k
            : op === "<>"
              ? r !== k
              : op === "<"
                ? r < k
                : op === "<="
                  ? r <= k
                  : op === ">"
                    ? r > k
                    : r >= k;
        const hits = [];
        let total = 0;
        for (let w = Math.ceil(range[0]); w <= Math.floor(range[1]); w++) {
          total++;
          if (test(((w % m) + m) % m)) hits.push(w);
        }
        if (hits.length === 0) return false;
        if (hits.length === total) return true;
        let out = cmp("=", hits[0]);
        for (const w of hits.slice(1)) out = fxOr(out, cmp("=", w));
        return out;
      }
      // 剰余条件は線形制約で表せないため、精緻化が名指し停止する
      // 記号木として返す（同時成立不能パスの列挙より正直な側）。
      const modTree = {
        ...derivedUnknown("Modの結果による", inner, m),
        op: "%",
        a: inner,
        b: m,
      };
      return baseBinary(op, modTree, k, "fx");
    }
  }
  return undefined;
}
// FIX63-PA：Trunc の不等号の区間翻訳の共通形。Trunc(x) <= m／>= m を
// 内側への制約へ翻訳する（m は整数）。
function fxTruncCmp(cmp, op, m) {
  if (op === "<=") return m >= 0 ? cmp("<", m + 1) : cmp("<=", m);
  return m > 0 ? cmp(">=", m) : cmp(">", m - 1);
}
// FIX63-PA：文字列比較（大小無区別・辞書順）の大小関係。
function fxStrCmp(a, b) {
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  return la < lb ? -1 : la > lb ? 1 : 0;
}
// FIX63-PA：有界な整数形式の内側について、候補値 w ごとの文字列化
// （mapFn）が相手文字列と op の関係を満たすかを列挙し、内側への
// 制約の選言へ翻訳する（Text の順序比較・Char の比較で使う）。
function fxEnumStrCompare(op, inner, other, mapFn) {
  const nf = fxIntForm(fxNumForm(inner));
  const range = nf ? fxFormRange(nf) : null;
  if (!range) return undefined;
  const lo = Math.ceil(range[0]);
  const hi = Math.floor(range[1]);
  if (hi - lo > 512) return undefined;
  const test = (s) => {
    const c = fxStrCmp(s, other);
    return op === "="
      ? c === 0
      : op === "<>"
        ? c !== 0
        : op === "<"
          ? c < 0
          : op === "<="
            ? c <= 0
            : op === ">"
              ? c > 0
              : c >= 0;
  };
  const hits = [];
  let total = 0;
  for (let w = lo; w <= hi; w++) {
    total++;
    if (test(mapFn(w))) hits.push(w);
  }
  if (!hits.length) return false;
  if (hits.length === total) return true;
  let out = fxCmpAny("=", inner, hits[0]);
  for (const w of hits.slice(1)) out = fxOr(out, fxCmpAny("=", inner, w));
  return out;
}
// FIX63-PA（XFUNC-FX-R20-01）：Char(x) と文字列の比較。x が有界な
// 整数形式なら候補コードを列挙して翻訳する（Char は小数部を切り
// 捨てるため、候補は整数コードに限る）。
function fxCharWrapCompare(op, inner, other) {
  if (typeof other !== "string") return undefined;
  const nf = fxIntForm(fxNumForm(inner));
  const range = nf ? fxFormRange(nf) : null;
  // Char の定義域（1〜255）を候補域がはみ出す形は翻訳しない
  if (!range || range[0] < 1 || range[1] > 255) return undefined;
  return fxEnumStrCompare(op, inner, other, (w) => String.fromCharCode(w));
}
// FIX64-PA（XFUNC-FX-R21-01）：整数値 w を "0" 系書式（"0"／"00"／
// "0.0" 等。整数部は 0 埋めの最小幅、小数部は 0 の桁数）で整形する。
function fxFormatInt(w, fmt) {
  const dot = fmt.indexOf(".");
  const intWidth = dot < 0 ? fmt.length : dot;
  const dec = dot < 0 ? 0 : fmt.length - dot - 1;
  let s = String(Math.abs(w)).padStart(intWidth, "0");
  if (dec > 0) s += "." + "0".repeat(dec);
  return (w < 0 ? "-" : "") + s;
}
// FIX62-PA：Text(x) と文字列リテラルの =／<> の翻訳。x が数値形式
// （Len／クランプ／Value 由来）なら、Text の正準形（数値の String 化）
// と一致するリテラルだけが数値条件へ翻訳でき、それ以外は常時偽。
// x が文字列由来（連結・部分文字列）なら Text(x) = x そのもの。
// FIX63-PA（XFUNC-FX-R20-01）：書式 "0" つき Text と順序比較も扱う。
// 書式 "0" は整数値の内側でのみ正準形と一致する。順序比較は文字列の
// 辞書順であり数値順序とは一致しないため、有界な整数形式の候補列挙
// でのみ翻訳する。
// FIX64-PA（XFUNC-FX-R21-01）：書式の種類（"00"／"0.0" 等）と素アトム
// 内側にも射程を広げる。"0" 系書式は整数値の内側で fxFormatInt と一致
// するため、有界なら候補列挙、等号系なら整形結果が一致する整数への
// 等号へ翻訳できる。内側が整数形式でない数値形式（素の Value アトム
// 等）の場合は、小数部なし書式の等号系だけを丸め区間（[n-0.5, n+0.5)
// 等）へ翻訳する（Text の丸めは符号付きの半上げ）。
function fxTextWrapCompare(op, inner, other, fmt) {
  if (typeof other !== "string") return undefined;
  if (fmt !== undefined) {
    if (!/^0+(\.0+)?$/.test(fmt)) return undefined;
    const intForm = fxIntForm(fxNumForm(inner));
    if (intForm) {
      const range = fxFormRange(intForm);
      if (range) {
        const r = fxEnumStrCompare(op, inner, other, (w) => fxFormatInt(w, fmt));
        if (r !== undefined) return r;
      }
      if (op === "=" || op === "<>") {
        const n = Number(other);
        if (other !== "" && Number.isInteger(n) && fxFormatInt(n, fmt) === other)
          return fxCmpAny(op, inner, n);
        return op === "=" ? false : true;
      }
      return undefined;
    }
    if ((op === "=" || op === "<>") && !fmt.includes(".")) {
      const nf = fxNumForm(inner);
      const numeric =
        nf &&
        ((nf.clampLin && true) ||
          (nf.lin &&
            (nf.lin.leaf.__fxLen ||
              nf.lin.leaf.__lenClamp ||
              nf.lin.leaf.__fxWrap ||
              nf.lin.leaf.source === "Valueの結果による")) ||
          (isUnknown(inner) && inner.source === "Valueの結果による"));
      if (!numeric) return undefined;
      const n = Number(other);
      if (other === "" || !Number.isInteger(n) || fxFormatInt(n, fmt) !== other)
        return op === "=" ? false : true;
      const lo = n - 0.5,
        hi = n + 0.5;
      if (op === "=") {
        if (n > 0) return fxAnd(fxCmpAny(">=", inner, lo), fxCmpAny("<", inner, hi));
        if (n < 0) return fxAnd(fxCmpAny(">", inner, lo), fxCmpAny("<=", inner, hi));
        return fxAnd(fxCmpAny(">", inner, lo), fxCmpAny("<", inner, hi));
      }
      if (n > 0) return fxOr(fxCmpAny("<", inner, lo), fxCmpAny(">=", inner, hi));
      if (n < 0) return fxOr(fxCmpAny("<=", inner, lo), fxCmpAny(">", inner, hi));
      return fxOr(fxCmpAny("<=", inner, lo), fxCmpAny(">=", inner, hi));
    }
    return undefined;
  }
  if (op !== "=" && op !== "<>") {
    if (!fxIntForm(fxNumForm(inner))) return undefined;
    return fxEnumStrCompare(op, inner, other, (w) => String(w));
  }
  const nf = fxNumForm(inner);
  const numeric =
    nf &&
    ((nf.clampLin && true) ||
      (nf.lin &&
        (nf.lin.leaf.__fxLen ||
          nf.lin.leaf.__lenClamp ||
          nf.lin.leaf.__fxWrap ||
          nf.lin.leaf.source === "Valueの結果による")) ||
      (isUnknown(inner) && inner.source === "Valueの結果による"));
  if (numeric) {
    const n = Number(other);
    if (other !== "" && Number.isFinite(n) && String(n) === other)
      return fxCmpAny(op, inner, n);
    return op === "=" ? false : true;
  }
  if (isUnknown(inner) && (inner.concatParts || inner.__subLen))
    return fxCmpAny(op, inner, other);
  return undefined;
}
// 数値引数。Blank は呼び出し側で扱うため、ここでは Blank を null で返す。
function num(ctx, v, label = "引数") {
  if (v === null || v === undefined) return null;
  if (isUnknown(v)) return v;
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v)))
    return Number(v);
  fail(ctx, `${ctx.name}：${label}は数値で指定してください（型が一致しません）`);
}
function numReq(ctx, v, label) {
  const n = num(ctx, v, label);
  if (n === null) fail(ctx, `${ctx.name}：${label}に Blank は指定できません`);
  return n;
}
function text(ctx, v, label = "引数") {
  if (v === null || v === undefined) return null;
  if (isUnknown(v)) return v;
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  fail(ctx, `${ctx.name}：${label}はテキストで指定してください（型が一致しません）`);
}
function needTable(ctx, v) {
  // FIX55-PA（XPATH-R12-03）：未確定のテーブルは「テーブルが必要です」
  // ではなく、未確定であることが停止の真因。名指しで停止する。
  if (isUnknown(v)) fail(ctx, "未確定のテーブルは未対応です");
  if (!Array.isArray(v)) fail(ctx, "テーブルが必要です");
  return v;
}
function deepEq(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
// FIX59-PA（XSEM-R16-05／09 の到達経路ベース洗い直し）：未確定を深く
// 含むかの判定と、未確定を含む値同士の三値の等価判定（"eq"＝決定的に
// 等しい／"neq"＝決定的に異なる／"maybe"＝未確定次第でどちらにもなる）。
// 基数・件数・照合結果を返すハンドラが deepEq の二値で未確定セルの
// 等価を決め打ちすると、重複排除・グループ化・削除／更新の効果が
// 具体化する（C# の R15-01／R16-03 と同根）。決定的な等価は従来の
// deepEq（JSON 文字列の一致）と同一基準に保ち、未確定を含む場合だけ
// セル単位に降りて「決定的に異なるセルが1つでもあれば neq、無ければ
// maybe」と判定する。
export function fxContainsUnknown(v) {
  if (isUnknown(v)) return true;
  if (Array.isArray(v)) return v.some(fxContainsUnknown);
  if (v && typeof v === "object") return Object.values(v).some(fxContainsUnknown);
  return false;
}
export function fxTriEq(a, b) {
  if (deepEq(a, b)) return "eq";
  if (!fxContainsUnknown(a) && !fxContainsUnknown(b)) return "neq";
  if (isUnknown(a) || isUnknown(b)) return "maybe";
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return "neq";
    let maybe = false;
    for (let i = 0; i < a.length; i++) {
      const t = fxTriEq(a[i], b[i]);
      if (t === "neq") return "neq";
      if (t === "maybe") maybe = true;
    }
    return maybe ? "maybe" : "eq";
  }
  if (
    a && b && typeof a === "object" && typeof b === "object" &&
    !Array.isArray(a) && !Array.isArray(b)
  ) {
    const ka = Object.keys(a).filter((k) => k !== "__defaultSource");
    const kb = Object.keys(b).filter((k) => k !== "__defaultSource");
    if (ka.length !== kb.length || !ka.every((k) => kb.includes(k))) return "neq";
    let maybe = false;
    for (const k of ka) {
      const t = fxTriEq(a[k], b[k]);
      if (t === "neq") return "neq";
      if (t === "maybe") maybe = true;
    }
    return maybe ? "maybe" : "eq";
  }
  return "maybe";
}
// CONV-R6-XFUNC: 単一列テーブルのスカラー行（およびテーブル値の行）は
// Value 列のレコードとして扱う。rowEval（index.js の CONV-R5-XFUNC
// 正規化）と同根の規則を、レコードを返す／照合する消費点にも適用する。
// これらがスカラー行を素通しすると、First([1,2,3]).Value が「プロパ
// ティがありません」になり、Remove／Update／UpdateIf が単一列コレク
// ションに対して無言で何もせず、ColumnNames が空を返していた。
function asRecordRow(row) {
  // FIX59-PA（洗い直し）：未確定値はレコードではない。素通しすると
  // 内部キー（kind／source／id）が列として扱われ、Value 列のセルが
  // 「列が無い＝Blank」に化けて基数・件数が具体化する。単一列の行
  // として包む（index.js の rowEval／ForAll と同じ規則）。
  return row && typeof row === "object" && !Array.isArray(row) && !isUnknown(row)
    ? row
    : { Value: row };
}
// 列名引数: 識別子（裸の列名）でも文字列でも受け付ける（現行 Power Fx の
// AddColumns 等は裸の列名が標準形で、文字列形も歴史的に受理される）。
function colName(ctx, i) {
  const a = ctx.args[i];
  if (a?.k === "var") return a.name;
  const v = ctx.get(i);
  // バッチ74（XFUNC-FX-R31-02）：未確定列名はモデルの制限であり、
  // 文面に識別子（「未対応」）が無くても捕捉型消費者が実行時
  // エラーと誤認しないよう、出所タグ付きで停止する。
  if (isUnknown(v)) failFxLimitation(ctx, `${ctx.name}：列名が未確定です`);
  if (typeof v !== "string")
    fail(ctx, `${ctx.name}：列名は名前または文字列で指定してください`);
  return v;
}
function recordScopeGuard(ctx) {
  if (ctx.s.record || ctx.s.bindingDepth)
    fail(ctx, "ForAllまたは表示数式内の副作用はこのモデルでは未対応です");
}
// ---------- 日時ヘルパー（UTCで正規化し、タイムゾーン依存を排除する） ----------
const pad = (n, w = 2) => String(n).padStart(w, "0");
// CONV-R10-XFUNC-FX（FX-11）：Learn（function-date-time）は Date／
// DateTime の年について「numbers that range from 0 to 1899 are
// interpreted as relative to 1900」と定める。JS の Date.UTC は
// 0〜99 だけを 1900 相対に読み替えるため、0〜1899 の全域を自前で
// 1900 相対に変換する（1900 以上と負数はそのまま）。
function fxYear(y) {
  const t = Math.trunc(y);
  return t >= 0 && t <= 1899 ? t + 1900 : t;
}
function fmtDate(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
function fmtDateTime(ms) {
  const d = new Date(ms);
  // CONV-R10-XFUNC-FX（FX-11）：ミリ秒成分を黙って切り捨てない。
  // ミリ秒が 0 でない場合だけ ".fff" を付ける（従来の秒精度の表示は
  // ミリ秒 0 の値では一切変わらない）。
  const base = `${fmtDate(ms)}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  const mmm = d.getUTCMilliseconds();
  return mmm ? `${base}.${pad(mmm, 3)}` : base;
}
function fmtTime(ms) {
  const d = new Date(ms);
  const base = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  const mmm = d.getUTCMilliseconds();
  return mmm ? `${base}.${pad(mmm, 3)}` : base;
}
// ISO文字列（日付／日時／時刻）を分解する。解釈できなければ null。
function parseDT(v) {
  if (typeof v !== "string") return null;
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/.exec(v.trim());
  if (m)
    return {
      ms: Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0), +(m[7] || 0)),
      dateOnly: m[4] === undefined,
      timeOnly: false,
    };
  m = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(v.trim());
  if (m)
    return {
      ms: Date.UTC(1899, 11, 30, +m[1], +m[2], +(m[3] || 0), +(m[4] || 0)),
      dateOnly: false,
      timeOnly: true,
    };
  return null;
}
function reqDT(ctx, v, label = "引数") {
  if (v === null) return null;
  if (isUnknown(v)) return v;
  const p = parseDT(v);
  if (!p) fail(ctx, `${ctx.name}：${label}を日時として解釈できません`);
  return p;
}
// en-US の "M/D/YYYY" 形式も受理するテキスト→日時パース。
function parseDateText(ctx, v, label) {
  const t = text(ctx, v, label);
  if (t === null || isUnknown(t)) return t;
  // 修正バッチ95（R33-20）：空文字列 "" は Blank を返す（Microsoft
  // 公式変更 3.21101 以降、数式レベルエラー管理が有効な場合。
  // 兄弟の Value("")／ColorValue("") と同じ扱い）。Blank() 入力は
  // 上の t === null で従来どおり Blank、解釈不能な文字列は従来
  // どおりエラー。
  if (t === "") return null;
  let p = parseDT(t);
  if (p) return p;
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?)?$/.exec(t.trim());
  if (m) {
    let h = +(m[4] || 0);
    if (m[7]) {
      const pm = m[7].toLowerCase() === "pm";
      if (pm && h < 12) h += 12;
      if (!pm && h === 12) h = 0;
    }
    return {
      ms: Date.UTC(+m[3], +m[1] - 1, +m[2], h, +(m[5] || 0), +(m[6] || 0)),
      dateOnly: m[4] === undefined,
      timeOnly: false,
    };
  }
  m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?$/.exec(t.trim());
  if (m) {
    let h = +m[1];
    if (m[4]) {
      const pm = m[4].toLowerCase() === "pm";
      if (pm && h < 12) h += 12;
      if (!pm && h === 12) h = 0;
    }
    return { ms: Date.UTC(1899, 11, 30, h, +m[2], +(m[3] || 0)), dateOnly: false, timeOnly: true };
  }
  fail(ctx, `${ctx.name}：${label}を日時として解釈できません`);
}
function checkLang(ctx, i) {
  if (ctx.args.length <= i) return undefined;
  const tag = ctx.get(i);
  // FIX56-PA（XPATH-R13-03）：未確定のタグを textOf で文字列化して
  // 「未対応の具体タグ」のように判定しない。未確定タグは呼び出し側が
  // 結果を未確定値として返すためにそのまま返す。具体的な未対応タグ
  // （"de-DE" 等）は従来どおり名指しで停止する（RG-888 の固定）。
  if (isUnknown(tag)) return tag;
  if (typeof tag !== "string" || tag.toLowerCase() !== "en-us")
    fail(ctx, `${ctx.name} の言語タグは未対応です（このモデルは en-US のみ対応）：${ctx.textOf(tag)}`);
  return undefined;
}
// 10進文字列のまま丸める（基礎 Text の decimalRound と同じ方針: 半上げ）。
function roundDecimal(absValue, digits, mode) {
  // mode: "half"（四捨五入）, "down"（切り捨て）, "up"（切り上げ＝0から離れる）
  let s = String(absValue);
  if (/[eE]/.test(s)) {
    // 指数表記は一旦通常表記へ展開する
    let [mant, expS] = s.split(/[eE]/);
    const exp = parseInt(expS, 10);
    let [ip, fp = ""] = mant.split(".");
    const digitsAll = ip + fp;
    const point = ip.length + exp;
    if (point <= 0) s = "0." + "0".repeat(-point) + digitsAll;
    else if (point >= digitsAll.length) s = digitsAll + "0".repeat(point - digitsAll.length);
    else s = digitsAll.slice(0, point) + "." + digitsAll.slice(point);
  }
  let [ip, fp = ""] = s.split(".");
  ip = ip.replace(/^0+(?=\d)/, "");
  if (fp.length <= digits) return Number(ip + (digits ? "." + fp.padEnd(digits, "0") : ""));
  const keep = fp.slice(0, digits);
  const rest = fp.slice(digits);
  let inc = false;
  if (mode === "half") inc = rest[0] >= "5";
  else if (mode === "up") inc = /[1-9]/.test(rest);
  if (!inc) return Number(ip + (digits ? "." + keep : ""));
  let combined = (ip + keep).split("");
  let i = combined.length - 1;
  while (i >= 0 && combined[i] === "9") { combined[i] = "0"; i--; }
  if (i < 0) combined.unshift("1");
  else combined[i] = String(Number(combined[i]) + 1);
  const joined = combined.join("");
  if (!digits) return Number(joined);
  return Number(joined.slice(0, joined.length - digits) + "." + joined.slice(joined.length - digits));
}
function roundWith(ctx, v, digits, mode, rawV) {
  const n = num(ctx, v);
  if (n === null) return n;
  // FIX55-PA（XPATH-R12-02 同根）：桁数の検証は値に依存しないため、
  // 値が未確定でも実施する。未確定の桁数を Math.trunc で NaN 化して
  // 具体値を返すこともしない。
  let d = 0;
  let dUnk = null;
  if (digits !== undefined) {
    const dv = numReq(ctx, digits, "桁数");
    if (isUnknown(dv)) dUnk = dv;
    else {
      d = Math.trunc(dv);
      if (d < -30 || d > 30) fail(ctx, `${ctx.name}：桁数が範囲外です`);
    }
  }
  // FIX63-PA（XFUNC-FX-R20-01）：桁数が具体的ならラッパー情報を保持し、
  // 比較時に内側の区間へ翻訳できるようにする（桁数が未確定の形は
  // 従来どおり素通し）。
  if (isUnknown(n)) {
    if (!dUnk)
      return wrapUnknown(
        ctx,
        mode === "half" ? "round" : mode === "down" ? "rounddown" : "roundup",
        [rawV !== undefined ? rawV : v, digits],
        { arg: n, digits: d },
      );
    return n;
  }
  if (dUnk) return dUnk;
  const sign = n < 0 ? -1 : 1;
  const r = roundDecimal(Math.abs(n), Math.max(0, d), mode);
  // 負の桁数（十の位など）は10進文字列法では扱えないため数値法で処理する
  if (d < 0) {
    const f = Math.pow(10, -d);
    const q = Math.abs(n) / f;
    const rq = mode === "half" ? Math.round(q) : mode === "down" ? Math.floor(q) : Math.ceil(q);
    return sign * rq * f;
  }
  return sign * r;
}
function truncDigits(n, d) {
  if (d >= 0) {
    const f = Math.pow(10, d);
    return Math.trunc(n * f) / f;
  }
  const f = Math.pow(10, -d);
  return Math.trunc(n / f) * f;
}
// ---------- 集計の共通処理 ----------
function aggregate(ctx, kind) {
  arity(ctx, 1, Infinity);
  const first = ctx.get(0);
  if (isUnknown(first)) {
    // FIX54-PA（XPATH-R11-01）：素通し返却の前に残りの引数を評価し、
    // 委譲ラッパが同一性へ含められるようにする。可変個のスカラー
    // 形式（3個以上）は全引数が値なので全て評価する。
    // FIX57-PA（XSEM-R14-01）：2引数形式でも第2引数を評価する。第1引数
    // が Value(...) 由来の数値未確定などスカラーと確定できる形でも
    // 一律に未評価だったため、第2引数（非リテラル）が同一性から脱落し、
    // 異なる未確定の組み合わせが同一視されて同時成立パスが欠落して
    // いた。テーブル形式の行式は列名を行スコープでしか解決できない
    // ため、外側スコープの評価が「未定義の名前」で止まる場合だけは
    // 行式とみなして従来どおり評価を諦める（基礎層 Sum の Blank 形が
    // 評価可否で形式を判別する作法と同根）。それ以外の停止はスカラー
    // 形式の真のエラーとして伝播させる。
    if (ctx.args.length >= 3) {
      for (let i = 1; i < ctx.args.length; i++) ctx.get(i);
    } else if (ctx.args.length === 2) {
      try {
        ctx.get(1);
      } catch (e) {
        if (!/未定義/.test(e?.message ?? "")) throw e;
      }
    }
    return first;
  }
  let values;
  if (Array.isArray(first)) {
    if (ctx.args.length !== 2)
      fail(ctx, `${ctx.name} のテーブル形式は引数が2個必要です（テーブルと集計式）`);
    values = ctx.rowEval(first, ctx.args[1]);
  } else {
    if (kind === "stdevp" || kind === "varp")
      fail(ctx, `${ctx.name} はテーブル形式（テーブルと集計式）で指定してください`);
    values = [first];
    for (let i = 1; i < ctx.args.length; i++) values.push(ctx.get(i));
  }
  const u = unk(...values);
  if (u) return u;
  const nums = [];
  for (const v of values) {
    // Learn（function-aggregates）: 集計関数は数値だけを対象とし、文字列・
    // レコードなど数値でない値は変換せず無視する（変換には Value を使う）。
    // Blank も数えない。
    if (typeof v === "number") nums.push(v);
  }
  if (!nums.length) return null;
  if (kind === "average") return nums.reduce((a, b) => a + b, 0) / nums.length;
  if (kind === "max") return Math.max(...nums);
  if (kind === "min") return Math.min(...nums);
  if (kind === "varp" || kind === "stdevp") {
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
    return kind === "varp" ? variance : Math.sqrt(variance);
  }
  return null;
}
// 単一数値関数の共通形（Blank→Blank、未確定→未確定）
function unaryMath(ctx, f, domain) {
  arity(ctx, 1, 1);
  const n = num(ctx, ctx.get(0));
  if (n === null) return null;
  if (isUnknown(n)) {
    // バッチ72（XFUNC-FX-R29-02／03）：素通しは委譲境界で印が落ちる。
    // (a) 引数自体がエラーになりうる値（Value 等）ならエラーは伝播
    // する。(b) 定義域を持つ関数では、値域が定義域外を含めば実行時
    // エラーになりうる（Ln(Len(u)) は u="" で Ln(0) エラー）。
    if (fxMayError(n) || (domain && fxDomainMayViolate(n, domain)))
      return { ...derivedUnknown(`${ctx.name}の結果による`, n), __fxMayError: true };
    return n;
  }
  if (domain && !domain(n)) fail(ctx, `${ctx.name}：引数が定義域の外です（エラー値になります）`);
  const r = f(n);
  if (typeof r === "number" && Number.isNaN(r))
    fail(ctx, `${ctx.name}：結果が数値になりません（エラー値になります）`);
  // 修正バッチ95（R33-19）：Exp(1000) 等の無限大の結果は実 Power Fx
  // ではエラー値（Blank に化けて IsError で捕捉不能になっては
  // ならない。Microsoft Learn「Understand errors in Power Fx」）。
  if (typeof r === "number" && !Number.isFinite(r))
    fail(ctx, `${ctx.name}：結果が有限の数値になりません（エラー値になります）`);
  return r;
}
// 色値ヘルパー
const CSS_COLORS = {
  black: "#000000", white: "#FFFFFF", red: "#FF0000", green: "#008000",
  blue: "#0000FF", yellow: "#FFFF00", orange: "#FFA500", purple: "#800080",
  pink: "#FFC0CB", brown: "#A52A2A", gray: "#808080", grey: "#808080",
  cyan: "#00FFFF", magenta: "#FF00FF", lime: "#00FF00", navy: "#000080",
  teal: "#008080", olive: "#808000", maroon: "#800000", silver: "#C0C0C0",
  gold: "#FFD700", transparent: "#00000000",
};
function parseColor(ctx, v) {
  const t = text(ctx, v, "色");
  if (t === null || isUnknown(t)) return t;
  const s = t.trim();
  // CONV-R10-XFUNC-FX（FX-15）：公式実装 LibraryColor.cs の ColorValue
  // は空文字列（IsNullOrEmpty）に BlankValue を返す。
  if (s === "") return null;
  if (CSS_COLORS[s.toLowerCase()]) return CSS_COLORS[s.toLowerCase()];
  const m = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.exec(s);
  if (!m) fail(ctx, `${ctx.name}：色として解釈できません：${s}`);
  let hex = m[1].toUpperCase();
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  return "#" + hex;
}
function colorChannels(hex) {
  const h = hex.slice(1);
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    a: h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255,
  };
}
function channelsColor({ r, g, b, a }) {
  const c = (n) => pad(Math.max(0, Math.min(255, Math.round(n))).toString(16).toUpperCase());
  return "#" + c(r) + c(g) + c(b) + (a === 255 ? "" : c(a));
}
// 正規表現（Power Fx の Match 系）。オプション文字列からフラグを組み立てる。
// CONV-R10-XFUNC-FX（FX-05）：Microsoft Learn（function-ismatch）の
// MatchOptions は Contains／Complete／BeginsWith／EndsWith／IgnoreCase
// であり、"FullMatch" というオプションは存在しない。既定値は関数で
// 異なり、IsMatch（Canvas Apps）は Complete（完全一致）、Match／
// MatchAll は Contains（部分一致）である（Learn の Options 説明）。
// Complete と Contains の併記など矛盾する指定は名前を挙げて停止する。
function fxRegExp(ctx, pattern, options, defaultComplete = false) {
  let flags = "";
  let pat = pattern;
  const o = options ? String(options) : "";
  const has = (re) => re.test(o);
  if (has(/IgnoreCase/i)) flags += "i";
  const complete = has(/Complete/i) || has(/FullMatch/i);
  const contains = has(/Contains/i);
  if (complete && contains)
    fail(ctx, `${ctx.name}：MatchOptions の Complete と Contains は同時に指定できません`);
  const begins = has(/BeginsWith/i);
  const ends = has(/EndsWith/i);
  // アンカーの決定：Complete は両端、BeginsWith／EndsWith は片端。
  // どれも指定が無ければ関数の既定（IsMatch=Complete／他=Contains）。
  const useDefault = !complete && !contains && !begins && !ends;
  const anchorStart = begins || complete || (useDefault && defaultComplete);
  const anchorEnd = ends || complete || (useDefault && defaultComplete);
  if (anchorStart) pat = "^(?:" + pat + ")";
  if (anchorEnd) pat = "(?:" + pat + ")$";
  try {
    return new RegExp(pat, flags);
  } catch {
    fail(ctx, `${ctx.name}：正規表現が不正です：${pattern}`);
  }
}
function matchRecord(m) {
  if (!m) return null;
  return {
    FullMatch: m[0],
    // CONV-R10-XFUNC-FX（FX-05）：Learn の返却プロパティ名は StartMatch。
    StartMatch: m.index + 1,
    SubMatches: m.slice(1).map((v) => ({ Value: v === undefined ? null : v })),
  };
}

// コレクション／データソースを名前で解決する（Remove／Update 系用）。
function resolveTable(ctx, name) {
  const s = ctx.s;
  const colKey = ctx.ciKey(s.model.collections, name);
  const dsKey = ctx.ciKey(s.model.dataSources, name);
  const store = colKey !== undefined ? "collections" : dsKey !== undefined ? "dataSources" : null;
  if (!store) fail(ctx, `${ctx.name}：モデルにコレクション／データソースがありません：${name}`);
  const key = store === "collections" ? colKey : dsKey;
  return {
    key,
    rows: s.model[store][key],
    write(rows) {
      s.model[store][key] = rows;
      ctx.ciDropDuplicates(s.vars, key, name);
      s.vars[key] = rows;
    },
  };
}
function textCase(ctx, f) {
  arity(ctx, 1, 1);
  const v = ctx.get(0);
  if (v === null) return null;
  if (isUnknown(v)) {
    // FIX63-PA（XFUNC-FX-R20-01）：Upper／Lower／Proper は長さを変え
    // ないため、部分文字列の長さ導出情報（__subLen）を保持した新しい
    // 派生値を返す。そのまま返すと委譲境界で派生化され __subLen が
    // 落ち、Len(Upper(Left(...))) の相関が失われていた。
    // FIX64-PA（XFUNC-FX-R21-02 ≡ XPATH-R21-02）：長さ保存は部分文字列
    // 形式に限らず、内側の値そのものを __lenFrom として保持する。
    // これにより素の文字列・連結・Concatenate・変数格納のいずれの形
    // でも Len が内側の長さ形式で導出される（C# の ToUpper／ToLower
    // が全経路で保存する挙動に揃える）。同一性は委譲境界が作る派生値
    // （関数名＋引数）と同一に保つ。
    return {
      ...derivedUnknown(`${ctx.name}の結果による`, v),
      __lenFrom: v,
      ...(v.__subLen ? { __subLen: v.__subLen } : {}),
    };
  }
  if (typeof v === "string") return f(v);
  if (Array.isArray(v))
    return v.map((row) => {
      if (row && typeof row === "object" && !Array.isArray(row)) {
        const keys = Object.keys(row);
        if (keys.length === 1 && typeof row[keys[0]] === "string")
          return { [keys[0]]: f(row[keys[0]]) };
        fail(ctx, `${ctx.name}：テーブルの形では単一列のテキストテーブルを指定してください`);
      }
      return { Value: f(ctx.textOf(row)) };
    });
  fail(ctx, `${ctx.name}：テキストを指定してください`);
}

// FIX62-PA（XFUNC-FX-R19-01）：関数ラッパーが未確定値を返す際、
// ラッパー情報（__fxWrap）を保持した派生値を返す。同一性は委譲境界が
// 従来作っていた派生値（関数名＋全引数からの derivedUnknown）と同一に
// 保ち、比較時に fxWrappedCompare が内側の式への制約へ翻訳できるよう
// にする（従来は不透明アトム化で基底との相関が落ちていた）。
function wrapUnknown(ctx, fn, rawArgs, wrap) {
  return {
    ...derivedUnknown(`${ctx.name}の結果による`, ...rawArgs),
    __fxWrap: { fn, ...wrap },
  };
}
// FIX64-PA（XFUNC-FX-R21-04）：述語（StartsWith／EndsWith）の対象の
// 長さ形式から Len 値を再構成する（Len ハンドラと同じ構成）。
function paLenValueNode(t, f) {
  if (f.clamp)
    return { ...derivedUnknown("Lenの結果による", t), __lenClamp: f.clamp };
  if (f.revclamp)
    return { ...derivedUnknown("Lenの結果による", t), __lenRevClamp: f.revclamp };
  if (f.lenEnum)
    return { ...derivedUnknown("Lenの結果による", t), __lenEnum: f.lenEnum };
  let base = f.atom;
  if (f.scale && f.scale !== 1)
    base = {
      ...derivedUnknown("Lenの結果による", f.atom),
      op: "*",
      a: f.atom,
      b: f.scale,
    };
  if (f.off === 0) return base;
  return { ...derivedUnknown("Lenの結果による", t), op: "+", a: base, b: f.off };
}
// FIX64-PA（XFUNC-FX-R21-04）：具体文字列への部分文字列が述語の対象の
// 場合、開始位置／個数が基底長だけに依存する形式なら、基底長ごとに
// 対象文字列そのものを列挙して述語を確定させる（内容まで確定する
// ため、長さだけでは決まらない形でも過不足なく翻訳できる）。
function paPredConcreteCompose(t, p, kind) {
  const m = t.__subLen;
  const src = m.src;
  const testStr = (s) =>
    kind === "startswith"
      ? s.toLowerCase().startsWith(p.toLowerCase())
      : s.toLowerCase().endsWith(p.toLowerCase());
  let argForm = null;
  let baseAtom = null;
  if (m.kind === "mid") {
    if (m.sVal === undefined) return undefined;
    argForm = fxNumForm(m.sVal);
    baseAtom = argForm ? fxFormBaseAtom(argForm) : null;
    if (!baseAtom) return undefined;
    // 開始位置が本文の範囲を超えた先では対象は空（述語は偽）になる
    // ことを、開始形式の飽和／増大で確認できる場合だけ列挙する。
    const startAt = (L) => fxEvalNumForm(argForm, L, baseAtom.id);
    if (startAt(0) === null) return undefined;
    const hits = [];
    let limit = -1;
    for (let L = 0; L <= src.length + 520; L++) {
      const sv = startAt(L);
      if (sv === null) return undefined;
      const s = Math.trunc(sv);
      if (s > src.length) {
        let ok = true;
        for (let L2 = L; L2 <= L + 8; L2++) {
          const sv2 = startAt(L2);
          if (sv2 === null || Math.trunc(sv2) <= src.length) {
            ok = false;
            break;
          }
        }
        if (ok && (argForm.clampLin || (argForm.lin && argForm.lin.scale > 0))) {
          limit = L;
          break;
        }
        if (!ok) return undefined;
      }
      const target =
        s < 1 ? "" : src.slice(s - 1, m.c != null ? s - 1 + m.c : undefined);
      if (testStr(target)) hits.push(L);
    }
    if (limit < 0) return undefined;
    if (!hits.length) return false;
    let out = fxCmpAny("=", baseAtom, hits[0]);
    for (const L of hits.slice(1)) out = fxOr(out, fxCmpAny("=", baseAtom, L));
    return out;
  }
  if (m.kind === "left" || m.kind === "right") {
    if (m.nVal === undefined) return undefined;
    argForm = fxNumForm(m.nVal);
    baseAtom = argForm ? fxFormBaseAtom(argForm) : null;
    if (!baseAtom) return undefined;
    const countAt = (L) => fxEvalNumForm(argForm, L, baseAtom.id);
    if (countAt(0) === null) return undefined;
    // 個数が本文長以上に飽和した先では対象は本文そのものに固定される。
    const hits = [];
    let limit = -1;
    for (let L = 0; L <= 520; L++) {
      const cv = countAt(L);
      if (cv === null) return undefined;
      const n = Math.trunc(cv);
      if (n >= src.length) {
        let ok = true;
        for (let L2 = L; L2 <= L + 8; L2++) {
          const cv2 = countAt(L2);
          if (cv2 === null || Math.trunc(cv2) < src.length) {
            ok = false;
            break;
          }
        }
        if (ok && (argForm.clampLin || fxBoundOf(argForm) !== null)) {
          limit = L;
          if (testStr(src)) {
            // 飽和域全体（L >= limit）が述語を満たす
            let out = hits.length
              ? fxCmpAny("=", baseAtom, hits[0])
              : null;
            for (const h of hits.slice(1))
              out = fxOr(out, fxCmpAny("=", baseAtom, h));
            const tailPart = fxCmpAny(">=", baseAtom, limit);
            return out === null ? tailPart : fxOr(out, tailPart);
          }
          break;
        }
        if (!ok) return undefined;
      }
      const target =
        m.kind === "left"
          ? src.slice(0, Math.max(0, n))
          : src.slice(Math.max(0, src.length - Math.max(0, n)));
      if (testStr(target)) hits.push(L);
    }
    if (limit < 0) return undefined;
    if (!hits.length) return false;
    let out = fxCmpAny("=", baseAtom, hits[0]);
    for (const L of hits.slice(1)) out = fxOr(out, fxCmpAny("=", baseAtom, L));
    return out;
  }
  return undefined;
}
// FIX64-PA（XFUNC-FX-R21-04）：述語の空文字列合成。バッチ63では
// StartsWith∘（Mid 導出開始形・Left）にしか届いていなかった合成を、
// EndsWith の全形と StartsWith の素形・具体文字列への Mid 形にも
// 広げる。対象の長さ形式（paLenForm）が確立できる形では「対象が空で
// ない」条件を基底長への制約として合成し、長さ 0 に確定する形は
// 偽を返す。確立できない形は undefined（従来経路）。
function paPredCompose(t, p, kind, label) {
  if (!isUnknown(t) || typeof p !== "string" || p.length === 0) return undefined;
  // FIX67-PA（XFUNC-FX-R24-02）：確定的に空の対象（__fxEmpty のみの
  // ラッパー形＝Substitute／Trim／TrimEnds の結果を含む）は、非空の
  // 接頭／接尾文字列に対して常時偽に確定する。バッチ64の「対象の
  // 全形」宣言とバッチ66の __fxEmpty 形式の交差部で、長さ形式が
  // 確立できない形（マーカーのみ保持する値）が合成から漏れていた。
  // paLenForm の __fxEmpty 消費（R24-01 是正）と併せて、述語層でも
  // 明示的に確定させる。
  if (fxDeterministicEmpty(t)) return false;
  if (t.__subLen && typeof t.__subLen.src === "string") {
    const r = paPredConcreteCompose(t, p, kind);
    if (r !== undefined) return r;
  }
  const lf = paLenForm(t);
  if (!lf) return undefined;
  if (lf.num !== undefined) return lf.num === 0 ? false : undefined;
  const nonempty = fxCmpAny(">", paLenValueNode(t, lf), 0);
  if (nonempty === false) return false;
  if (nonempty === true) return undefined;
  const boolAtom = derivedUnknown(`${label}の結果による`, t, p);
  return fxAnd(nonempty, boolAtom);
}
export const advancedFunctions = {
  // ================= 数学 =================
  abs: (ctx) => {
    arity(ctx, 1, 1);
    const raw = ctx.get(0);
    const n = num(ctx, raw);
    if (n === null) return null;
    if (isUnknown(n)) return wrapUnknown(ctx, "abs", [raw], { arg: n });
    return Math.abs(n);
  },
  acos: (ctx) => unaryMath(ctx, Math.acos, (n) => n >= -1 && n <= 1),
  acot: (ctx) => unaryMath(ctx, (n) => Math.PI / 2 - Math.atan(n)),
  asin: (ctx) => unaryMath(ctx, Math.asin, (n) => n >= -1 && n <= 1),
  atan: (ctx) => unaryMath(ctx, Math.atan),
  atan2: (ctx) => {
    // Learn の構文は Atan2(X, Y)（第1引数が X 座標、第2引数が Y 座標）で、
    // 返る角度は atan2(Y, X)。例: Atan2(5, 3) = 0.540419...。
    arity(ctx, 2, 2);
    const x = num(ctx, ctx.get(0), "X");
    const y = num(ctx, ctx.get(1), "Y");
    if (y === null || x === null) return null;
    if (isUnknown(x) || isUnknown(y)) {
      // バッチ72（XFUNC-FX-R29-03）：両引数の値域がともに 0 を含めば
      // 両方 0 の定義域エラーになりうる（Atan2(Len(u), Len(u)) は
      // u="" でエラー）。印付き引数の伝播も同様（R29-02）。
      const rx = fxKnownRange(x);
      const ry = fxKnownRange(y);
      if (
        fxMayError(x) ||
        fxMayError(y) ||
        (rx && ry && rx[0] <= 0 && rx[1] >= 0 && ry[0] <= 0 && ry[1] >= 0)
      )
        return { ...derivedUnknown(`${ctx.name}の結果による`, x, y), __fxMayError: true };
    }
    const u = unk(y, x);
    if (u) return u;
    // CONV-R10-XFUNC-FX（FX-15）：公式実装 LibraryMath.cs の Atan2 は
    // x == 0 && y == 0 を DivByZeroError（0除算エラー）として返す。
    if (x === 0 && y === 0)
      fail(ctx, "Atan2：X と Y が両方とも 0 の場合はエラー値になります（0除算）");
    return Math.atan2(y, x);
  },
  cos: (ctx) => unaryMath(ctx, Math.cos),
  cot: (ctx) => unaryMath(ctx, (n) => 1 / Math.tan(n), (n) => Math.sin(n) !== 0),
  sin: (ctx) => unaryMath(ctx, Math.sin),
  tan: (ctx) => unaryMath(ctx, Math.tan),
  degrees: (ctx) => unaryMath(ctx, (n) => (n * 180) / Math.PI),
  radians: (ctx) => unaryMath(ctx, (n) => (n * Math.PI) / 180),
  pi: (ctx) => { arity(ctx, 0, 0); return Math.PI; },
  exp: (ctx) => unaryMath(ctx, Math.exp),
  ln: (ctx) => unaryMath(ctx, Math.log, (n) => n > 0),
  log: (ctx) => {
    arity(ctx, 1, 2);
    const rawN = ctx.get(0);
    const n = num(ctx, rawN);
    // FIX54-PA（XPATH-R11-01）：素通し前に第2引数（底）も評価する。
    const baseRaw = ctx.args.length >= 2 ? ctx.get(1) : undefined;
    if (n === null) return n;
    if (isUnknown(n)) {
      // FIX55-PA（XPATH-R12-02）：底の検証は第1引数の値に依存しないため、
      // 第1引数が未確定でも具体値と同じく実施する。
      let base = 10;
      if (ctx.args.length >= 2) {
        const bv = numReq(ctx, baseRaw, "底");
        if (isUnknown(bv)) {
          const lr2 = fxKnownRange(n);
          // バッチ73（XFUNC-FX-R30-03）：底（第2引数）の値域も検査
          // する。底が 0・1・負数になりうる形（Log(10, Len(u)) の
          // 底位置と同型）は定義域エラーになりうる。
          return fxMayError(n) ||
            (lr2 && lr2[0] <= 0) ||
            fxPosMayError(bv, (b) => b > 0 && b !== 1)
            ? { ...derivedUnknown(`${ctx.name}の結果による`, n, bv), __fxMayError: true }
            : n;
        }
        base = bv;
        if (base <= 0 || base === 1)
          fail(ctx, "Log：底が不正です（エラー値になります）");
      }
      // FIX63-PA（XFUNC-FX-R20-01）：底が具体的ならラッパー情報を保持
      // する（底が未確定の形は従来どおり素通し）。
      const w = wrapUnknown(ctx, "log", [rawN, baseRaw], { arg: n, base });
      // バッチ72（XFUNC-FX-R29-03）：値域が 0 以下を含めば定義域エラー
      // になりうる（Log(Len(u))）。印付き引数の伝播も同様（R29-02）。
      const lr = fxKnownRange(n);
      return fxMayError(n) || (lr && lr[0] <= 0)
        ? { ...w, __fxMayError: true }
        : w;
    }
    if (n <= 0) fail(ctx, "Log：引数が定義域の外です（エラー値になります）");
    const base = ctx.args.length >= 2 ? numReq(ctx, baseRaw, "底") : 10;
    if (isUnknown(base)) {
      // バッチ73（XFUNC-FX-R30-03）：第1引数が具体的でも、底が
      // 0・1・負数になりうる派生値なら定義域エラーになりうる
      // （Log(10, Len(u)) は u="" で底 0）。素通しは IsError を
      // false に誤確定した。
      if (fxPosMayError(base, (b) => b > 0 && b !== 1))
        return {
          ...derivedUnknown(`${ctx.name}の結果による`, n, base),
          __fxMayError: true,
        };
      return base;
    }
    if (base <= 0 || base === 1) fail(ctx, "Log：底が不正です（エラー値になります）");
    return Math.log(n) / Math.log(base);
  },
  power: (ctx) => {
    arity(ctx, 2, 2);
    const rawA = ctx.get(0);
    const rawB = ctx.get(1);
    const a = num(ctx, rawA, "底");
    const b = num(ctx, rawB, "指数");
    if (a === null || b === null) return null;
    // バッチ74（XFUNC-FX-R31-07）：Power の定義域は引数の組合せで
    // 決まる（底が負で指数が非整数なら結果は数値にならない）。
    // 単独引数の値域検査では届かないため、組合せで検査する。
    // 底 0 × 負冪は UC-XFUNC-FX-R30-01／UC-FX-R14-01 の一次情報
    // 対立として保持中の範囲であり、ここには含めない。
    // 指数が非整数になりうるか。Len 由来等の整数形式（整数の
    // scale／offset を持つ線形・クランプ形式）は常に整数であり、
    // 値域が分数候補を含むだけでは非整数とは言えない。
    const fxExpMayBeNonInteger = (exp) => {
      if (typeof exp === "number") return !Number.isInteger(exp);
      if (!isUnknown(exp)) return false;
      const nf = fxNumForm(exp);
      const lin = nf?.lin || nf?.clampLin;
      if (
        lin &&
        Number.isInteger(lin.scale) &&
        Number.isInteger(lin.offset) &&
        (nf.lin ? nf.lin.leaf.__fxLen || nf.lin.leaf.__lenClamp : true)
      )
        return false;
      return fxDomainMayViolate(exp, (x) => Number.isInteger(x));
    };
    const fxPowerComboMayError = (base, exp) => {
      if (!fxExpMayBeNonInteger(exp)) return false;
      if (typeof base === "number") return base < 0;
      if (isUnknown(base)) {
        const rb = fxKnownRange(base);
        return !!(rb && rb[0] < 0);
      }
      return false;
    };
    // FIX63-PA（XFUNC-FX-R20-01）：片方が具体的でもう片方が未確定なら
    // ラッパー情報を保持する（両方未確定の形は従来どおり素通し）。
    if (isUnknown(a) && !isUnknown(b)) {
      const w = wrapUnknown(ctx, "power", [rawA, rawB], { arg: a, exp: b });
      return fxPowerComboMayError(a, b) ? { ...w, __fxMayError: true } : w;
    }
    if (isUnknown(b) && !isUnknown(a)) {
      const w = wrapUnknown(ctx, "powerbase", [rawA, rawB], { arg: b, base: a });
      return fxPowerComboMayError(a, b) ? { ...w, __fxMayError: true } : w;
    }
    const u = unk(a, b);
    if (u) {
      if (fxPowerComboMayError(a, b))
        return { ...derivedUnknown(`${ctx.name}の結果による`, a, b), __fxMayError: true };
      return u;
    }
    const r = Math.pow(a, b);
    if (Number.isNaN(r)) fail(ctx, "Power：結果が数値になりません（エラー値になります）");
    // 修正バッチ95（R33-19）：無限大の結果（0 の負冪＝0除算相当、
    // 10^400 等のオーバーフロー）は実 Power Fx ではエラー値であり、
    // Blank に化けてはならない（Microsoft Learn「Understand errors
    // in Power Fx」。IsError／IfError で捕捉できる形にする）。
    // バッチ74で保持扱いにした 0×負冪も、本裁定でエラーに含める。
    if (!Number.isFinite(r)) fail(ctx, "Power：結果が有限の数値になりません（エラー値になります）");
    return r;
  },
  sqrt: (ctx) => {
    arity(ctx, 1, 1);
    const raw = ctx.get(0);
    const n = num(ctx, raw);
    if (n === null) return null;
    // FIX63-PA（XFUNC-FX-R20-01）：ラッパー情報を保持する。
    if (isUnknown(n)) {
      const w = wrapUnknown(ctx, "sqrt", [raw], { arg: n });
      // バッチ72（XFUNC-FX-R29-03）：値域が負数を含めば定義域エラーに
      // なりうる（Sqrt(Len(u) - 5)）。Sqrt(Len(u)) は値域が 0 以上で
      // 対象外。印付き引数の伝播も同様。
      const sr = fxKnownRange(n);
      return fxMayError(n) || (sr && sr[0] < 0) ? { ...w, __fxMayError: true } : w;
    }
    if (n < 0) fail(ctx, `${ctx.name}：引数が定義域の外です（エラー値になります）`);
    return Math.sqrt(n);
  },
  int: (ctx) => {
    arity(ctx, 1, 1);
    const raw = ctx.get(0);
    const n = num(ctx, raw);
    if (n === null) return null;
    if (isUnknown(n)) return wrapUnknown(ctx, "int", [raw], { arg: n });
    return Math.floor(n);
  },
  trunc: (ctx) => {
    // Learn: Trunc は整数部への切り捨てのみで、小数桁は指定できない
    // （桁指定が必要なら RoundDown を使う）。余分な引数は受理しない。
    arity(ctx, 1, 1);
    const raw = ctx.get(0);
    const n = num(ctx, raw);
    if (n === null) return null;
    if (isUnknown(n)) return wrapUnknown(ctx, "trunc", [raw], { arg: n });
    return truncDigits(n, 0);
  },
  // Learn の構文では Round／RoundDown／RoundUp の DecimalPlaces は必須。
  round: (ctx) => { arity(ctx, 2, 2); const r0 = ctx.get(0); return roundWith(ctx, r0, ctx.get(1), "half", r0); },
  rounddown: (ctx) => { arity(ctx, 2, 2); const r0 = ctx.get(0); return roundWith(ctx, r0, ctx.get(1), "down", r0); },
  roundup: (ctx) => { arity(ctx, 2, 2); const r0 = ctx.get(0); return roundWith(ctx, r0, ctx.get(1), "up", r0); },
  mod: (ctx) => {
    arity(ctx, 2, 2);
    const rawA = ctx.get(0);
    const rawB = ctx.get(1);
    const a = num(ctx, rawA, "被除数");
    const b = num(ctx, rawB, "除数");
    if (a === null || b === null) return null;
    // FIX56-PA（XSEM-R13-01(b)／XPATH-R13-02）：ゼロ除数の検証は被除数
    // の値に依存しないため、被除数が未確定でも具体的な 0 の除数は
    // 名指しで停止する（Log／Dec2Hex の是正形と統一）。
    if (!isUnknown(b) && b === 0) fail(ctx, "0 で割ることはできません（Power Fx ではエラー値になります）");
    // FIX62-PA（XFUNC-FX-R19-01）：被除数が未確定で除数が具体的なら
    // ラッパー情報を保持する（除数が未確定の形は従来どおり素通し）。
    if (isUnknown(a) && !isUnknown(b)) {
      const w = wrapUnknown(ctx, "mod", [rawA, rawB], { arg: a, mod: b });
      // バッチ72（XFUNC-FX-R29-02）：被除数がエラーになりうる値なら
      // エラーは伝播する（ラッパー走査でも届くが印も明示する）。
      return fxMayError(a) ? { ...w, __fxMayError: true } : w;
    }
    // FIX63-PA（XFUNC-FX-R20-01）：除数も未確定由来でも、両形式が同じ
    // 基底長のクランプ線形式で整数値なら、共同のラッパー情報として
    // 保持する（比較時に基底長を列挙して翻訳する）。除数が 0 になり
    // うる形・形式がほどけない形は従来どおり素通し。
    if (isUnknown(a) && isUnknown(b)) {
      const fa = fxIntForm(fxNumForm(a));
      const fb = fxIntForm(fxNumForm(b));
      if (
        fa?.clampLin &&
        fb?.clampLin &&
        fa.clampLin.clamp.atom?.id === fb.clampLin.clamp.atom?.id
      ) {
        const sat = Math.max(
          0,
          fa.clampLin.clamp.cap - fa.clampLin.clamp.off,
          fb.clampLin.clamp.cap - fb.clampLin.clamp.off,
        );
        let zeroDiv = false;
        for (let L = 0; L <= sat + 1 && !zeroDiv; L++)
          if (evalClampLin(fb.clampLin, L) === 0) zeroDiv = true;
        if (!zeroDiv)
          return wrapUnknown(ctx, "modbase", [rawA, rawB], {
            aForm: fa.clampLin,
            bForm: fb.clampLin,
          });
      }
    }
    const u = unk(a, b);
    if (u) {
      // バッチ72（XFUNC-FX-R29-02／03）：除数位置の素通しで印が落ちて
      // いた。印付き引数の伝播と、除数の値域が 0 を含む形（Mod(10,
      // Len(u)) は u="" でゼロ除数エラー。除数が不透明アトムの形は
      // 値域が確立しないため対象外で、IfError 捕捉済みの対照形の
      // false 確定を保つ）は、エラー可能性を印付けした派生値で返す。
      const br = isUnknown(b) ? fxKnownRange(b) : null;
      if (fxMayError(a) || fxMayError(b) || (br && br[0] <= 0 && br[1] >= 0))
        return { ...derivedUnknown(`${ctx.name}の結果による`, a, b), __fxMayError: true };
      return u;
    }
    return ((a % b) + b) % b;
  },
  dec2hex: (ctx) => {
    arity(ctx, 1, 2);
    const n = num(ctx, ctx.get(0));
    // FIX54-PA（XPATH-R11-01）：素通し前に第2引数（桁数）も評価する。
    const placesRaw = ctx.args.length >= 2 ? ctx.get(1) : null;
    if (n === null) return n;
    if (isUnknown(n)) {
      // FIX55-PA（XPATH-R12-02）：桁数の検証は値に依存しないため、
      // 第1引数が未確定でも具体値と同じく実施する。
      if (placesRaw !== null) {
        const pv = numReq(ctx, placesRaw, "桁数");
        if (!isUnknown(pv) && (Math.floor(pv) < 1 || Math.floor(pv) > 10))
          fail(ctx, "Dec2Hex：桁数（Places）は1〜10で指定してください");
        // バッチ74（XFUNC-FX-R31-06）：桁数が派生値で 1〜10 の外を
        // 含みうるなら定義域エラーになりうる。
        if (isUnknown(pv) && fxPosMayError(pv, (x) => Math.trunc(x) >= 1 && Math.trunc(x) <= 10))
          return { ...derivedUnknown(`${ctx.name}の結果による`, n, pv), __fxMayError: true };
      }
      return n;
    }
    // CONV-R10-XFUNC-FX（FX-13）：公式実装 LibraryMath.cs の Dec2Hex に
    // 揃える。入力は Math.Floor で整数化し、40ビット2の補数の範囲
    // [-2^39, 2^39-1] の外は範囲外エラー（Learn の例文表でも
    // Dec2Hex(1e45) は error (out of range)）。Places は 1〜10 の
    // 範囲外でエラー、負数の場合は Places を無視する（Learn 明記）。
    const t = Math.floor(n);
    if (t < -(2 ** 39) || t > 2 ** 39 - 1)
      fail(ctx, "Dec2Hex：値が範囲外です（-549755813888〜549755813887）");
    // FIX55-PA：未確定の桁数を Math.floor で NaN 化して具体値を返さない。
    const placesValue = ctx.args.length >= 2 ? numReq(ctx, placesRaw, "桁数") : null;
    if (isUnknown(placesValue)) {
      // バッチ74（XFUNC-FX-R31-06）：桁数（Places 1〜10）が派生値で
      // 定義域外を含みうるなら定義域エラーになりうる。
      if (fxPosMayError(placesValue, (x) => Math.trunc(x) >= 1 && Math.trunc(x) <= 10))
        return { ...derivedUnknown(`${ctx.name}の結果による`, placesValue), __fxMayError: true };
      return placesValue;
    }
    const places = placesValue === null ? null : Math.floor(placesValue);
    if (places !== null && (places < 1 || places > 10))
      fail(ctx, "Dec2Hex：桁数（Places）は1〜10で指定してください");
    if (t < 0) {
      // Excel互換の10桁（40ビット）2の補数表記。負数では Places 無視。
      return (Math.pow(2, 40) + t).toString(16).toUpperCase();
    }
    let hex = t.toString(16).toUpperCase();
    if (places !== null) {
      if (hex.length > places) fail(ctx, "Dec2Hex：指定した桁数に収まりません");
      hex = hex.padStart(places, "0");
    }
    return hex;
  },
  hex2dec: (ctx) => {
    arity(ctx, 1, 1);
    const t = text(ctx, ctx.get(0));
    if (t === null) return t;
    if (isUnknown(t)) {
      // バッチ72（XFUNC-FX-R29-01）：変換系生産者。16進数として解釈
      // できない文字列ならエラー（アプリ具体値 Hex2Dec("zz") は
      // エラーで実測）。確定的に空は Hex2Dec("")＝0 に確定する。
      if (fxDeterministicEmpty(t)) return 0;
      if (t.__fxMayErrorCleared && !fxMayError(t)) return t;
      return { ...derivedUnknown(`${ctx.name}の結果による`, t), __fxMayError: true };
    }
    const s = t.trim();
    // CONV-R10-XFUNC-FX（FX-13）：公式実装 LibraryMath.cs の Hex2Dec は
    // 空文字列（IsNullOrEmpty）に 0 を返す。
    if (s === "") return 0;
    if (!/^[0-9a-fA-F]{1,10}$/.test(s)) fail(ctx, "Hex2Dec：16進数として解釈できません");
    let v = parseInt(s, 16);
    if (s.length === 10 && v >= Math.pow(2, 39)) v -= Math.pow(2, 40);
    return v;
  },
  rand: (ctx) => { arity(ctx, 0, 0); return ctx.api.freshUnknown("Randの結果（実行時に決まる乱数）による", ctx.s); },
  randbetween: (ctx) => {
    arity(ctx, 2, 2);
    const lo = numReq(ctx, ctx.get(0), "下限");
    const hi = numReq(ctx, ctx.get(1), "上限");
    const u = unk(lo, hi);
    if (u) {
      // バッチ73（XFUNC-FX-R30-03）：上下限の順序も値域で検査する。
      // 下限が上限を超えうる形（RandBetween(1, Len(u)) は u="" で
      // 下限 1 ＞ 上限 0）は定義域エラーになりうる。上下限が同一の
      // 形式（同じ葉・同じ係数）なら常に等しく交差しない。
      const rlo = fxKnownRange(lo);
      const rhi = fxKnownRange(hi);
      if (
        fxMayError(lo) ||
        fxMayError(hi) ||
        (rlo && rhi && rlo[1] > rhi[0] && !fxSameNumForm(lo, hi))
      )
        return {
          ...derivedUnknown(`${ctx.name}の結果による`, lo, hi),
          __fxMayError: true,
        };
      return u;
    }
    // CONV-R10-XFUNC-FX（FX-15）：公式実装 LibraryMath.cs の
    // RandBetweenFloat は lower > upper を
    // LowerValueGreaterThanUpperValue エラーとして返す。結果自体は
    // 未確定のままだが、引数の検証は確定情報として行う。
    if (lo > hi)
      fail(ctx, "RandBetween：下限が上限より大きくなっています");
    return ctx.api.freshUnknown("RandBetweenの結果（実行時に決まる乱数）による", ctx.s);
  },
  average: (ctx) => aggregate(ctx, "average"),
  max: (ctx) => aggregate(ctx, "max"),
  min: (ctx) => aggregate(ctx, "min"),
  stdevp: (ctx) => aggregate(ctx, "stdevp"),
  varp: (ctx) => aggregate(ctx, "varp"),

  // ================= テキスト =================
  char: (ctx) => {
    arity(ctx, 1, 1);
    const raw = ctx.get(0);
    const n = num(ctx, raw);
    if (n === null) return null;
    // FIX63-PA（XFUNC-FX-R20-01）：ラッパー情報を保持する。
    if (isUnknown(n)) {
      const w = wrapUnknown(ctx, "char", [raw], { arg: n });
      // バッチ72（XFUNC-FX-R29-03）：値域が Char の定義域（切り捨てて
      // 1〜255）の外を含めばエラーになりうる（Char(Len(u)) は u=""
      // で Char(0)、長文で 256 以上）。印の伝播も同様（R29-02）。
      const cr = fxKnownRange(n);
      return fxMayError(n) || (cr && (cr[0] < 1 || cr[1] >= 256))
        ? { ...w, __fxMayError: true }
        : w;
    }
    const c = Math.trunc(n);
    if (c < 1 || c > 255) fail(ctx, "Char：文字コードは1〜255で指定してください（それ以外は UniChar を使います）");
    return String.fromCharCode(c);
  },
  unichar: (ctx) => {
    arity(ctx, 1, 1);
    const raw = ctx.get(0);
    const n = num(ctx, raw);
    if (n === null) return null;
    // FIX65-PA（XFUNC-FX-R22-03）：Char と同型にラッパー情報を保持する
    // （従来は引数を素通ししていたため Len の導出が届かなかった）。
    if (isUnknown(n)) {
      const w = wrapUnknown(ctx, "unichar", [raw], { arg: n });
      // バッチ72：印付き引数の伝播だけを対象とする。定義域
      // （0〜0x10FFFF＋サロゲート域）への Len 由来の到達は候補
      // UC-XFUNC-FX-R29-02 として保持する（裁定理由は fix72 テスト）。
      return fxMayError(n) ? { ...w, __fxMayError: true } : w;
    }
    const c = Math.trunc(n);
    if (c < 0 || c > 0x10ffff || (c >= 0xd800 && c <= 0xdfff))
      fail(ctx, "UniChar：文字コードが不正です（エラー値になります）");
    return String.fromCodePoint(c);
  },
  len: (ctx) => {
    arity(ctx, 1, 1);
    const v = ctx.get(0);
    // CONV-R10-XFUNC-FX（FX-04）：Microsoft Learn（function-len）は
    // 「blank string には 0 を返す」と定めるため、Blank は 0。
    if (v === null) return 0;
    if (isUnknown(v)) {
      // バッチ72（XFUNC-FX-R29-02）：Len はエラーを捕捉しないため、
      // 引数がエラーになりうる値なら Len の結果もエラー可能性を持つ
      // （Len(Value(u))／Len(ParseJSON(u))）。素通し・基底アトム返却で
      // 印が落ちていたため、結果側で印を継ぐ。
      const mayErr = fxMayError(v);
      const markLen = (r) => {
        if (!mayErr || !isUnknown(r)) return r;
        if (r === v || r.id === v.id)
          return { ...derivedUnknown("Lenの結果による", v), __fxMayError: true };
        return fxMarkMayError(r);
      };
      // FIX58-PA（XPATH-R15-01）：具体文字列との連結で得た派生文字列
      // の長さは、基底文字列の長さ＋具体長として表す。基底の Len と
      // 同じアトム（Lenの結果による派生）に具体長を加えた線形式を
      // 返し、等価な長さ条件同士が精緻化で相関するようにする。
      // FIX59-PA（XPATH-R16-02）：部分文字列経由の長さも同じ形式
      // 機械（paLenForm）で導く。
      const f = paLenForm(v);
      if (f) {
        if (f.num !== undefined) return markLen(f.num);
        // FIX60-PA（XFUNC-FX-R17-02）：クランプ形は __lenClamp を保持
        // した未確定値として返す（比較時に基底長へ翻訳される）。
        if (f.clamp)
          return markLen({ ...derivedUnknown("Lenの結果による", v), __lenClamp: f.clamp });
        // FIX63-PA（XPATH-R20-03）：係数つき線形式（同一基底の繰り返し
        // 連結の 2L 等）は atom × scale ＋ off の記号木として返す。
        // fxLenCompare／fxLinearForm が scale をほどいて整数強度で
        // 基底長へ翻訳する（偶奇で到達不能な値も除去される）。
        if (f.revclamp)
          return markLen({ ...derivedUnknown("Lenの結果による", v), __lenRevClamp: f.revclamp });
        if (f.lenEnum)
          return markLen({ ...derivedUnknown("Lenの結果による", v), __lenEnum: f.lenEnum });
        let base = f.atom;
        if (f.scale && f.scale !== 1)
          base = { ...derivedUnknown("Lenの結果による", f.atom), op: "*", a: f.atom, b: f.scale };
        if (f.off === 0) return markLen(base);
        return markLen({ ...derivedUnknown("Lenの結果による", v), op: "+", a: base, b: f.off });
      }
      return markLen(v);
    }
    if (typeof v === "string") return v.length;
    if (Array.isArray(v)) {
      // CONV-R10-XFUNC-FX（FX-04）：単一列テーブルに対しては行数では
      // なく、各文字列の長さを持つ Value 列の単一列テーブルを返す
      // （Learn の公式例 Len(["Hello", "to the", "World", ""]) は
      // 5, 6, 5, 0）。複数列テーブルは名前を挙げて停止する。
      return v.map((row) => {
        const r = asRecordRow(row);
        const keys = Object.keys(r);
        if (keys.length !== 1)
          fail(ctx, "Len：テーブルでは単一列テーブルを指定してください");
        const cell = r[keys[0]];
        if (cell === null || cell === undefined) return { Value: 0 };
        if (typeof cell === "string") return { Value: cell.length };
        // Power Fx の暗黙の型変換（数値・真偽値→テキスト）に従い、
        // 数値と真偽値は表示文字列の長さを返す。それ以外（レコード等）
        // は名前を挙げて停止する。
        if (typeof cell === "number" || typeof cell === "boolean")
          return { Value: String(cell).length };
        fail(ctx, "Len：テーブルの値は文字列で指定してください");
      });
    }
    fail(ctx, "Len：テキストまたはテーブルを指定してください");
  },
  left: (ctx) => {
    arity(ctx, 2, 2);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const nRaw = ctx.get(1);
    const t = text(ctx, tRaw);
    if (t === null) return t;
    if (isUnknown(t)) {
      // FIX55-PA（XPATH-R12-02）：文字数の検証は本文の値に依存しないため、
      // 本文が未確定でも具体値と同じく実施する。
      const n = numReq(ctx, nRaw, "文字数");
      if (!isUnknown(n) && n < 0)
        fail(ctx, "Left：文字数は0以上で指定してください");
      // FIX59-PA（XPATH-R16-02）：本文そのものではなく、長さ導出の
      // 情報を保持した派生未確定値を返す（Len が基底長と相関する）。
      if (!isUnknown(n))
        return { ...derivedUnknown("Leftの結果による", t, Math.trunc(n)), __subLen: { kind: "left", n: Math.trunc(n), src: t } };
      // FIX62-PA（XFUNC-FX-R19-02）：文字数が未確定由来の式の場合は、
      // 引数式そのものを保持し、Len 側で基底長との相関を確立する
      // （確立できない形は paSubLenForm が null を返し不透明に倒れる）。
      // バッチ73（XFUNC-FX-R30-04）：個数が負になりうる派生値なら
      // 定義域エラーになりうるため印も付ける。
      return {
        ...derivedUnknown("Leftの結果による", t, n),
        __subLen: { kind: "left", nVal: n, src: t },
        ...(fxPosMayError(n, (x) => x >= 0) ? { __fxMayError: true } : {}),
      };
    }
    const n = numReq(ctx, nRaw, "文字数");
    if (isUnknown(n))
      return {
        ...derivedUnknown("Leftの結果による", t, n),
        __subLen: { kind: "left", nVal: n, src: t },
        ...(fxPosMayError(n, (x) => x >= 0) ? { __fxMayError: true } : {}),
      };
    if (n < 0) fail(ctx, "Left：文字数は0以上で指定してください");
    return t.slice(0, Math.trunc(n));
  },
  right: (ctx) => {
    arity(ctx, 2, 2);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const nRaw = ctx.get(1);
    const t = text(ctx, tRaw);
    if (t === null) return t;
    if (isUnknown(t)) {
      // FIX55-PA（XPATH-R12-02）：Left と同根。文字数の検証を先に行う。
      const n = numReq(ctx, nRaw, "文字数");
      if (!isUnknown(n) && n < 0)
        fail(ctx, "Right：文字数は0以上で指定してください");
      // FIX59-PA（XPATH-R16-02）：Left と同根。長さ導出の情報を
      // 保持した派生未確定値を返す。
      if (!isUnknown(n))
        return { ...derivedUnknown("Rightの結果による", t, Math.trunc(n)), __subLen: { kind: "right", n: Math.trunc(n), src: t } };
      // FIX62-PA（XFUNC-FX-R19-02）：Left と同根。引数式を保持する。
      // バッチ73（XFUNC-FX-R30-04）：Left と同根。負の個数の印付け。
      return {
        ...derivedUnknown("Rightの結果による", t, n),
        __subLen: { kind: "right", nVal: n, src: t },
        ...(fxPosMayError(n, (x) => x >= 0) ? { __fxMayError: true } : {}),
      };
    }
    const n = numReq(ctx, nRaw, "文字数");
    if (isUnknown(n))
      return {
        ...derivedUnknown("Rightの結果による", t, n),
        __subLen: { kind: "right", nVal: n, src: t },
        ...(fxPosMayError(n, (x) => x >= 0) ? { __fxMayError: true } : {}),
      };
    if (n < 0) fail(ctx, "Right：文字数は0以上で指定してください");
    const c = Math.trunc(n);
    return c === 0 ? "" : t.slice(-c);
  },
  mid: (ctx) => {
    arity(ctx, 2, 3);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const startRaw = ctx.get(1);
    const countRaw = ctx.args.length >= 3 ? ctx.get(2) : undefined;
    const t = text(ctx, tRaw);
    if (t === null) return t;
    if (isUnknown(t)) {
      // FIX55-PA（XPATH-R12-02）：開始位置・文字数の検証は本文の値に
      // 依存しないため、本文が未確定でも具体値と同じく実施する。
      const start = numReq(ctx, startRaw, "開始位置");
      if (!isUnknown(start) && start < 1)
        fail(ctx, "Mid：開始位置は1以上で指定してください");
      let count = null;
      let countUnk = null;
      if (ctx.args.length >= 3) {
        const n = numReq(ctx, countRaw, "文字数");
        if (!isUnknown(n) && n < 0)
          fail(ctx, "Mid：文字数は0以上で指定してください");
        if (!isUnknown(n)) count = Math.trunc(n);
        else countUnk = n;
      }
      // バッチ73（XFUNC-FX-R30-04）：開始位置が 0 以下になりうる
      // 派生値（Mid(u, Len(u), 2) は u="" で開始 0）や、個数が負に
      // なりうる派生値は定義域エラーになりうる。
      const midPosMay =
        (isUnknown(start) && fxPosMayError(start, (x) => x >= 1)) ||
        (countUnk !== null && fxPosMayError(countUnk, (x) => x >= 0));
      const midMark = midPosMay ? { __fxMayError: true } : {};
      // FIX59-PA（XPATH-R16-02）：Left／Right と同根。開始位置が
      // 具体的で、文字数も（指定がある場合は）具体的なら、長さ
      // 導出の情報を保持した派生未確定値を返す。
      if (!isUnknown(start) && countUnk === null && (ctx.args.length < 3 || count !== null))
        return { ...derivedUnknown("Midの結果による", t, Math.trunc(start), count), __subLen: { kind: "mid", s: Math.trunc(start), c: count, src: t } };
      // FIX62-PA（XFUNC-FX-R19-02／XPATH-R19-02(ii)）：開始位置が
      // 未確定由来の式の場合は、引数式そのものを保持し、Len 側で
      // 基底長との相関を確立する。
      if (isUnknown(start) && countUnk === null && (ctx.args.length < 3 || count !== null))
        return { ...derivedUnknown("Midの結果による", t, start, count), __subLen: { kind: "mid", sVal: start, c: count, src: t }, ...midMark };
      // FIX63-PA（XFUNC-FX-R20-02／XPATH-R20-02）：個数引数（第3引数）
      // が未確定由来の式の場合も、引数式そのものを保持し、Len 側で
      // 基底長との相関を確立する（開始位置の同時由来も含む）。
      if (countUnk !== null)
        return {
          ...derivedUnknown("Midの結果による", t, start, countUnk),
          __subLen: {
            kind: "mid",
            ...(isUnknown(start) ? { sVal: start } : { s: Math.trunc(start) }),
            cVal: countUnk,
            src: t,
          },
          ...midMark,
        };
      if (midPosMay)
        return { ...derivedUnknown("Midの結果による", t, start, count), __fxMayError: true };
      return t;
    }
    const start = numReq(ctx, startRaw, "開始位置");
    // FIX56-PA（XSEM-R13-01(b)）：文字数の検証は開始位置の値に依存
    // しないため、開始位置が未確定でも具体的な文字数は検証する
    // （本文が未確定の枝と統一）。
    const n = ctx.args.length >= 3 ? numReq(ctx, countRaw, "文字数") : undefined;
    if (!isUnknown(start) && start < 1)
      fail(ctx, "Mid：開始位置は1以上で指定してください");
    if (n !== undefined && !isUnknown(n) && n < 0)
      fail(ctx, "Mid：文字数は0以上で指定してください");
    if (isUnknown(start)) {
      // FIX62-PA（XPATH-R19-02(ii)）：本文が具体文字列でも、開始位置が
      // 未確定由来の式なら引数式を保持して Len の相関を確立する
      // （文字数が未確定の形は従来どおり開始位置を素通しする）。
      // バッチ73（XFUNC-FX-R30-04）：開始位置が 0 以下／個数が負に
      // なりうる形は定義域エラーになりうるため印を付ける。
      const startMay = fxPosMayError(start, (x) => x >= 1);
      if (n !== undefined && isUnknown(n)) {
        if (startMay || fxPosMayError(n, (x) => x >= 0))
          return {
            ...derivedUnknown("Midの結果による", t, start, n),
            __fxMayError: true,
          };
        return start;
      }
      const c = n === undefined ? null : Math.trunc(n);
      return {
        ...derivedUnknown("Midの結果による", t, start, c),
        __subLen: { kind: "mid", sVal: start, c, src: t },
        ...(startMay ? { __fxMayError: true } : {}),
      };
    }
    const from = Math.trunc(start) - 1;
    if (n !== undefined) {
      if (isUnknown(n)) return n;
      return t.slice(from, from + Math.trunc(n));
    }
    return t.slice(from);
  },
  find: (ctx) => {
    arity(ctx, 2, 3);
    const needle = text(ctx, ctx.get(0), "探す文字列");
    const hay = text(ctx, ctx.get(1), "対象文字列");
    // FIX54-PA（XPATH-R11-01）：素通し前に第3引数（開始位置）も評価する。
    const startRaw = ctx.args.length >= 3 ? ctx.get(2) : undefined;
    if (needle === null || hay === null) return null;
    // FIX55-PA（XPATH-R12-02 同根）：開始位置の検証は検索対象の値に依存
    // しないため、未確定の被演算子があっても実施する。未確定の開始位置を
    // Math.trunc で NaN 化して具体値を返すこともしない。
    let start = 1;
    let startUnk = null;
    if (ctx.args.length >= 3) {
      const sv = numReq(ctx, startRaw, "開始位置");
      if (isUnknown(sv)) startUnk = sv;
      else {
        start = Math.trunc(sv);
        if (start < 1) fail(ctx, "Find：開始位置は1以上で指定してください");
      }
    }
    // バッチ73（XFUNC-FX-R30-04）：開始位置が 0 以下になりうる派生値
    // は定義域エラーになりうる（具体値 Find("a","abc",0) はエラー）。
    // 開始位置が長さ超過になる形は Blank でエラーでないため対象外。
    if (startUnk && fxPosMayError(startUnk, (x) => x >= 1))
      return {
        ...derivedUnknown(`${ctx.name}の結果による`, needle, hay, startUnk),
        __fxMayError: true,
      };
    const u = unk(needle, hay);
    if (u) return u;
    if (startUnk) return startUnk;
    if (needle === "") return start;
    // CONV-R10-XFUNC-FX（FX-03）：Learn（function-find）は「The Find
    // function ... is case sensitive. To ignore case, first use the
    // Lower function」と明記し、公式実装 LibraryText.cs も
    // StringComparison.Ordinal で比較する。大文字小文字を区別する。
    const idx = hay.indexOf(needle, start - 1);
    return idx < 0 ? null : idx + 1;
  },
  replace: (ctx) => {
    arity(ctx, 4, 4);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const startRaw = ctx.get(1);
    const countRaw = ctx.get(2);
    const repRaw = ctx.get(3);
    const t = text(ctx, tRaw);
    if (t === null) return t;
    if (isUnknown(t)) {
      // FIX55-PA（XPATH-R12-02）：開始位置・文字数・置換文字列の検証は
      // 本文の値に依存しないため、本文が未確定でも具体値と同じく実施する。
      const start = numReq(ctx, startRaw, "開始位置");
      const count = numReq(ctx, countRaw, "文字数");
      const rep = text(ctx, repRaw, "置換文字列");
      if (!isUnknown(start) && start < 1)
        fail(ctx, "Replace：開始位置は1以上で指定してください");
      if (!isUnknown(count) && count < 0)
        fail(ctx, "Replace：文字数は0以上で指定してください");
      // バッチ73（XFUNC-FX-R30-04）：開始位置が 0 以下／個数が負に
      // なりうる派生値は定義域エラーになりうる。本文の素通しで印が
      // 落ちていた（Replace(u, Len(u) - 5, 1, "x")）。
      if (
        (isUnknown(start) && fxPosMayError(start, (x) => x >= 1)) ||
        (isUnknown(count) && fxPosMayError(count, (x) => x >= 0))
      )
        return {
          ...derivedUnknown(`${ctx.name}の結果による`, t, start, count, rep),
          __fxMayError: true,
        };
      // FIX68-PA（XFUNC-FX-R25-01）：本文が "" に確定し置換文字列も
      // ""（具体値または確定的に空）なら、結果は開始位置・個数によら
      // ず "" に確定する（具体値経路の slice 合成では、空本文への
      // Replace の結果は置換文字列そのものになる）。従来は本文の未知
      // 値を素通しで返していたため、委譲境界で導出マーカーが消滅し、
      // IsBlank／Len／StartsWith／EndsWith の合成に届かなかった。
      // Substitute の是正（バッチ66）と同型に __fxEmpty を保持した
      // 派生値で返す。置換文字列が "" でない形（結果はその文字列に
      // 確定するが空ではない）は従来どおり素通し（RP6 の対照）。
      if (
        fxDeterministicEmpty(t) &&
        (rep === "" || (isUnknown(rep) && fxDeterministicEmpty(rep)))
      )
        return {
          ...derivedUnknown(
            `${ctx.name}の結果による`,
            tRaw,
            startRaw,
            countRaw,
            repRaw,
          ),
          __fxEmpty: true,
        };
      return t;
    }
    const start = numReq(ctx, startRaw, "開始位置");
    const count = numReq(ctx, countRaw, "文字数");
    const rep = text(ctx, repRaw, "置換文字列");
    // FIX56-PA（XSEM-R13-01(b)）：開始位置・文字数の検証は置換文字列
    // 等の値に依存しないため、後続引数が未確定でも具体値と同じく
    // 実施する（本文が未確定の枝と統一）。
    if (!isUnknown(start) && start < 1)
      fail(ctx, "Replace：開始位置は1以上で指定してください");
    if (!isUnknown(count) && count < 0)
      fail(ctx, "Replace：文字数は0以上で指定してください");
    const u = unk(start, count, rep);
    if (u) {
      // バッチ73（XFUNC-FX-R30-04）：本文が未確定の枝と同根。
      if (
        (isUnknown(start) && fxPosMayError(start, (x) => x >= 1)) ||
        (isUnknown(count) && fxPosMayError(count, (x) => x >= 0))
      )
        return {
          ...derivedUnknown(`${ctx.name}の結果による`, t, start, count, rep),
          __fxMayError: true,
        };
      return u;
    }
    const from = Math.min(Math.trunc(start) - 1, t.length);
    return t.slice(0, from) + (rep ?? "") + t.slice(from + Math.trunc(count));
  },
  substitute: (ctx) => {
    arity(ctx, 3, 4);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const oldRaw = ctx.get(1);
    const newRaw = ctx.get(2);
    const instanceRaw = ctx.args.length >= 4 ? ctx.get(3) : undefined;
    const t = text(ctx, tRaw);
    if (t === null) return t;
    if (isUnknown(t)) {
      // FIX55-PA（XPATH-R12-02）：出現番号の検証は本文の値に依存しない
      // ため、本文が未確定でも具体値と同じく実施する。
      // FIX56-PA（XSEM-R13-01(b) 横断）：置換前・置換後の文字列の型
      // 検証も本文の値に依存しないため、この枝でも実施する。
      const oldS = text(ctx, oldRaw, "置換前の文字列");
      const newS = text(ctx, newRaw, "置換後の文字列");
      if (ctx.args.length >= 4) {
        const iv = numReq(ctx, instanceRaw, "出現番号");
        if (!isUnknown(iv) && Math.trunc(iv) <= 0)
          fail(ctx, "Substitute：出現番号（InstanceNumber）は1以上で指定してください");
      }
      // バッチ73（XFUNC-FX-R30-04）：出現番号が 0 以下になりうる
      // 派生値は定義域エラーになりうる（Substitute(u,"a","b",Len-5)）。
      if (ctx.args.length >= 4) {
        const iv2 = numReq(ctx, instanceRaw, "出現番号");
        if (isUnknown(iv2) && fxPosMayError(iv2, (x) => Math.trunc(x) >= 1))
          return {
            ...derivedUnknown(
              `${ctx.name}の結果による`,
              tRaw,
              oldRaw,
              newRaw,
              instanceRaw,
            ),
            __fxMayError: true,
            // バッチ75（UC-XPATH-R31-01・統括裁定で採用）：__fxMayError
            // は正当（出現番号は変換不能・定義域外でエラーになりうる）
            // ため除去せず、長さが保存される形（検索文字列が Blank／
            // 空、または置換前後が同長）では長さ出所（__lenFrom）も
            // 併記する。併記しないと Len の交差導出が基底長と相関
            // できず独立列挙へ後退していた（定数形は __lenFrom のみ
            // で [0,3] に相関する）。長さが保存されない形には付けない。
            ...(oldS === null ||
            oldS === "" ||
            (typeof oldS === "string" &&
              typeof newS === "string" &&
              oldS.length === newS.length)
              ? { __lenFrom: t }
              : {}),
          };
      }
      // FIX66-PA（XFUNC-FX-R23-03）：本文が確定的に空なら、置換結果も
      // 空に確定する（空文字列への置換は空文字列）。__fxEmpty を伝播
      // させ、IsBlank の合成を Substitute ラッパーにも届かせる。
      if (fxDeterministicEmpty(t))
        return {
          ...derivedUnknown(
            `${ctx.name}の結果による`,
            tRaw,
            oldRaw,
            newRaw,
            ...(ctx.args.length >= 4 ? [instanceRaw] : []),
          ),
          __fxEmpty: true,
        };
      // FIX64-PA（XFUNC-FX-R21-02）：検索文字列と置換文字列が同長なら
      // （出現回数・出現番号によらず）総長は保存されるため、本文の
      // 長さ導出（__lenFrom）を保持する。検索文字列が Blank／空の
      // 場合は具体値経路でも本文がそのまま返るため同様に保存される。
      if (
        oldS === null ||
        oldS === "" ||
        (typeof oldS === "string" &&
          typeof newS === "string" &&
          oldS.length === newS.length)
      )
        return {
          ...derivedUnknown(
            `${ctx.name}の結果による`,
            tRaw,
            oldRaw,
            newRaw,
            ...(ctx.args.length >= 4 ? [instanceRaw] : []),
          ),
          __lenFrom: t,
        };
      return t;
    }
    const oldS = text(ctx, oldRaw, "置換前の文字列");
    const newS = text(ctx, newRaw, "置換後の文字列");
    // FIX56-PA（XSEM-R13-01(b)）：出現番号の検証は置換前・置換後の
    // 文字列の値に依存しないため、それらが未確定でも具体的な出現
    // 番号は検証する（本文が未確定の枝と統一）。
    if (ctx.args.length >= 4) {
      const iv = numReq(ctx, instanceRaw, "出現番号");
      if (!isUnknown(iv) && Math.trunc(iv) <= 0)
        fail(ctx, "Substitute：出現番号（InstanceNumber）は1以上で指定してください");
    }
    // バッチ73（XFUNC-FX-R30-04）：置換前／後が未確定でも、出現番号が
    // 0 以下になりうる形の印は落とさない。
    if (ctx.args.length >= 4) {
      const iv3 = numReq(ctx, instanceRaw, "出現番号");
      if (isUnknown(iv3) && fxPosMayError(iv3, (x) => Math.trunc(x) >= 1))
        return {
          ...derivedUnknown(`${ctx.name}の結果による`, t, oldS, newS, iv3),
          __fxMayError: true,
        };
    }
    const u = unk(oldS, newS);
    if (u) return u;
    if (oldS === "" || oldS === null) return t;
    // FIX55-PA：未確定の出現番号を Math.trunc で NaN 化して具体値を
    // 返さない（未確定なら未確定のまま返す）。
    const instanceValue = ctx.args.length >= 4 ? numReq(ctx, instanceRaw, "出現番号") : 0;
    if (isUnknown(instanceValue)) {
      // バッチ73（XFUNC-FX-R30-04）：本文が未確定の枝と同根。
      if (fxPosMayError(instanceValue, (x) => Math.trunc(x) >= 1))
        return {
          ...derivedUnknown(`${ctx.name}の結果による`, t, oldS, newS, instanceValue),
          __fxMayError: true,
        };
      return instanceValue;
    }
    const instance = Math.trunc(instanceValue);
    // CONV-R10-XFUNC-FX（FX-03）：公式実装 LibraryText.cs の
    // SubstituteWorker は StringComparison.Ordinal（大小区別あり）で
    // 探し、instanceNum <= 0 はエラーとして返す。
    if (ctx.args.length >= 4 && instance <= 0)
      fail(ctx, "Substitute：出現番号（InstanceNumber）は1以上で指定してください");
    let out = "";
    let pos = 0;
    let seen = 0;
    while (true) {
      const idx = t.indexOf(oldS, pos);
      if (idx < 0) break;
      seen++;
      if (instance === 0 || seen === instance) {
        out += t.slice(pos, idx) + (newS ?? "");
        pos = idx + oldS.length;
        if (instance !== 0) break;
      } else {
        out += t.slice(pos, idx + oldS.length);
        pos = idx + oldS.length;
      }
    }
    return out + t.slice(pos);
  },
  split: (ctx) => {
    arity(ctx, 2, 2);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const sepRaw = ctx.get(1);
    const t = text(ctx, tRaw);
    if (t === null) return t;
    // FIX55-PA（XPATH-R12-02 同根）：区切り文字列の型検証は本文の値に
    // 依存しないため、本文が未確定でも実施する。
    const sep = text(ctx, sepRaw, "区切り文字列");
    if (isUnknown(t)) return t;
    if (isUnknown(sep)) return sep;
    if (sep === null || sep === "") return [...t].map((ch) => ({ Value: ch }));
    return t.split(sep).map((part) => ({ Value: part }));
  },
  lower: (ctx) => textCase(ctx, (s) => s.toLowerCase()),
  upper: (ctx) => textCase(ctx, (s) => s.toUpperCase()),
  proper: (ctx) =>
    textCase(ctx, (s) => s.replace(/[\p{L}\p{N}]+/gu, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())),
  trim: (ctx) => {
    arity(ctx, 1, 1);
    const t = text(ctx, ctx.get(0));
    if (t === null) return t;
    // FIX66-PA（XFUNC-FX-R23-03）：Trim／TrimEnds は長さを保存しない
    // ため __lenFrom／__subLen は伝播させないが、内側が確定的に空なら
    // 結果も空に確定する（"" の Trim は ""）。素通しでは委譲境界で
    // 導出情報が落ち IsBlank に届かないため、__fxEmpty を保持した
    // 派生値で返す（TrimEnds が対象欠陥、Trim は同型のため同時是正）。
    if (isUnknown(t)) {
      if (fxDeterministicEmpty(t))
        return { ...derivedUnknown(`${ctx.name}の結果による`, t), __fxEmpty: true };
      return t;
    }
    return t.replace(/\s+/g, " ").trim();
  },
  trimends: (ctx) => {
    arity(ctx, 1, 1);
    const t = text(ctx, ctx.get(0));
    if (t === null) return t;
    if (isUnknown(t)) {
      if (fxDeterministicEmpty(t))
        return { ...derivedUnknown(`${ctx.name}の結果による`, t), __fxEmpty: true };
      return t;
    }
    return t.trim();
  },
  startswith: (ctx) => {
    arity(ctx, 2, 2);
    const t = text(ctx, ctx.get(0));
    const p = text(ctx, ctx.get(1), "先頭文字列");
    if (t === null || p === null) return null;
    // FIX63-PA（XFUNC-FX-R20-02）：対象が部分文字列で先頭文字列が
    // 非空の具体値なら、結果は「部分文字列が空でない」ことと内容の
    // 双方に依存する。長さ形式から空でない条件を基底長への制約として
    // 合成し、基底長 0 で Mid が空になる形でも相関を保つ。
    // FIX64-PA（XFUNC-FX-R21-04）：合成を対象の全形（素形・連結・
    // 具体文字列への部分文字列を含む）へ一般化する（paPredCompose）。
    const composed = paPredCompose(t, p, "startswith", "StartsWith");
    if (composed !== undefined) return composed;
    const u = unk(t, p);
    if (u) return u;
    return t.toLowerCase().startsWith(p.toLowerCase());
  },
  endswith: (ctx) => {
    arity(ctx, 2, 2);
    const t = text(ctx, ctx.get(0));
    const p = text(ctx, ctx.get(1), "末尾文字列");
    if (t === null || p === null) return null;
    // FIX64-PA（XFUNC-FX-R21-04）：EndsWith にも StartsWith と同じ
    // 空文字列合成を適用する（バッチ63では未着手だった）。
    const composed = paPredCompose(t, p, "endswith", "EndsWith");
    if (composed !== undefined) return composed;
    const u = unk(t, p);
    if (u) return u;
    return t.toLowerCase().endsWith(p.toLowerCase());
  },
  concatenate: (ctx) => {
    arity(ctx, 1, Infinity);
    // FIX54-PA（XPATH-R11-01）：未確定値で素通し返却する前に全引数を
    // 評価する（先に全引数を集めてから判定する）。
    const values = [];
    for (let i = 0; i < ctx.args.length; i++) values.push(ctx.get(i));
    // FIX58-PA（XPATH-R15-01）＋統合是正：未確定を含む場合は、全引数
    // から同一性を合成した正準形のアトム（concatUnknown）で連結全体を
    // 返す。従来は最初の未確定引数を素通しで返していたため、具体文字列
    // の寄与が同一性から脱落し、Len 等の長さ取得が基底と無関係なアトム
    // になっていた。記号木で返すと文字列等号条件が精緻化で扱えず経路が
    // 潰れる（R13-01 回帰）ため、アトム＋concatParts の形にする。
    if (values.some((v) => isUnknown(v))) return concatUnknown(values);
    let out = "";
    for (const v of values) {
      if (v === null) continue;
      out += ctx.textOf(v);
    }
    return out;
  },
  encodeurl: (ctx) => {
    arity(ctx, 1, 1);
    const t = text(ctx, ctx.get(0));
    if (t === null) return t;
    // FIX67-PA（XFUNC-FX-R24-03）：未確定の内側をそのまま返すと委譲
    // 境界で派生値へ変換され導出マーカーが消滅する。内側が確定的に
    // 空なら結果も空に確定するため（EncodeUrl("")＝""）、Trim の
    // 是正（バッチ66）と同型に __fxEmpty を保持した派生値で返す。
    // 長さは保存されないため __subLen／__lenFrom は伝播させない。
    if (isUnknown(t)) {
      if (fxDeterministicEmpty(t))
        return { ...derivedUnknown(`${ctx.name}の結果による`, t), __fxEmpty: true };
      return t;
    }
    return encodeURIComponent(t);
  },
  encodehtml: (ctx) => {
    arity(ctx, 1, 1);
    const t = text(ctx, ctx.get(0));
    if (t === null) return t;
    // FIX67-PA（XFUNC-FX-R24-03）：EncodeUrl と同根（EncodeHtml("")＝""）。
    if (isUnknown(t)) {
      if (fxDeterministicEmpty(t))
        return { ...derivedUnknown(`${ctx.name}の結果による`, t), __fxEmpty: true };
      return t;
    }
    return t
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },
  plaintext: (ctx) => {
    arity(ctx, 1, 1);
    const t = text(ctx, ctx.get(0));
    if (t === null) return t;
    // FIX67-PA（XFUNC-FX-R24-03）：EncodeUrl と同根（PlainText("")＝""）。
    if (isUnknown(t)) {
      if (fxDeterministicEmpty(t))
        return { ...derivedUnknown(`${ctx.name}の結果による`, t), __fxEmpty: true };
      return t;
    }
    return t
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]*>/g, "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&");
  },
  hashtags: (ctx) => {
    arity(ctx, 1, 1);
    const t = text(ctx, ctx.get(0));
    if (t === null || isUnknown(t)) return t;
    const found = t.match(/#[\p{L}\p{N}_]+/gu) || [];
    return found.map((v) => ({ Value: v }));
  },
  ismatch: (ctx) => {
    arity(ctx, 2, 3);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const patRaw = ctx.get(1);
    const optRaw = ctx.args.length >= 3 ? ctx.get(2) : undefined;
    const t = text(ctx, tRaw);
    if (t === null) return null;
    // FIX55-PA（XPATH-R12-02 同根）：パターンとオプションの検証は対象
    // 文字列の値に依存しないため、対象が未確定でも実施する。
    // FIX56-PA（XSEM-R13-01(a)(b)）：(b) 2引数形でも具体パターンの
    // コンパイル検証を対象の未確定性によらず実施する（3引数形と統一）。
    // (a) オプションが未確定なら String(options) 化で「オプション
    // 無し」に化けさせず、結果を未確定値として返す。具体オプションの
    // 検証（Complete／Contains の矛盾含む）は従来どおり実施する。
    const pat = text(ctx, patRaw, "パターン");
    const opt = ctx.args.length >= 3 ? text(ctx, optRaw, "オプション") : null;
    if (pat !== null && !isUnknown(pat))
      fxRegExp(ctx, pat, isUnknown(opt) ? undefined : opt, true);
    if (isUnknown(t)) return t;
    if (pat === null || isUnknown(pat)) return pat;
    if (isUnknown(opt)) return opt;
    return fxRegExp(ctx, pat, opt, true).test(t);
  },
  match: (ctx) => {
    arity(ctx, 2, 3);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const patRaw = ctx.get(1);
    const optRaw = ctx.args.length >= 3 ? ctx.get(2) : undefined;
    const t = text(ctx, tRaw);
    if (t === null) return null;
    // FIX55-PA（XPATH-R12-02 同根）：IsMatch と同根。パターン検証を先に行う。
    // FIX56-PA（XSEM-R13-01(a)(b)）：IsMatch と同形に、2引数形でも
    // 具体パターンを検証し、未確定オプションは未確定値として返す。
    const pat = text(ctx, patRaw, "パターン");
    const opt = ctx.args.length >= 3 ? text(ctx, optRaw, "オプション") : null;
    if (pat !== null && !isUnknown(pat))
      fxRegExp(ctx, pat, isUnknown(opt) ? undefined : opt);
    if (isUnknown(t)) return t;
    if (pat === null || isUnknown(pat)) return pat;
    if (isUnknown(opt)) return opt;
    return matchRecord(t.match(fxRegExp(ctx, pat, opt)));
  },
  matchall: (ctx) => {
    arity(ctx, 2, 3);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const tRaw = ctx.get(0);
    const patRaw = ctx.get(1);
    const optRaw = ctx.args.length >= 3 ? ctx.get(2) : undefined;
    const t = text(ctx, tRaw);
    if (t === null) return null;
    // FIX55-PA（XPATH-R12-02 同根）：IsMatch と同根。パターン検証を先に行う。
    // FIX56-PA（XSEM-R13-01(a)(b)）：IsMatch と同形に、2引数形でも
    // 具体パターンを検証し、未確定オプションは未確定値として返す。
    const pat = text(ctx, patRaw, "パターン");
    const opt = ctx.args.length >= 3 ? text(ctx, optRaw, "オプション") : null;
    if (pat !== null && !isUnknown(pat))
      fxRegExp(ctx, pat, isUnknown(opt) ? undefined : opt);
    if (isUnknown(t)) return t;
    if (pat === null || isUnknown(pat)) return pat;
    if (isUnknown(opt)) return opt;
    const re = fxRegExp(ctx, pat, opt);
    const global = new RegExp(re.source, re.flags + "g");
    return [...t.matchAll(global)].map(matchRecord);
  },
  isnumeric: (ctx) => {
    arity(ctx, 1, 1);
    const v = ctx.get(0);
    if (v === null || v === undefined) return false;
    if (isUnknown(v)) return v;
    if (typeof v === "number") return true;
    if (typeof v === "string") {
      // CONV-R10-XFUNC-FX（FX-12）：JS の Number() は "Infinity" や
      // 16進 "0x10" も数値として受理してしまうが、Power Fx の数値
      // 文字列はロケール準拠の10進表記だけである（Learn
      // function-isnumeric／function-value）。同じアプリの Value が
      // 変換できる桁区切りカンマ（en-US）と整合させるため、カンマを
      // 除いて10進表記だけを数値と認める。末尾 % は百分率として許す
      // （従来どおり）。
      // FIX54-PA（OBS-FX-01）：公式 OSS microsoft/Power-Fx の IsNumeric
      // は文字列について Value(...) を実際に呼び、成功すれば true を
      // 返す。Learn（function-value）は通貨記号の接頭を「無視される」
      // と定め、Value("$ 12.34")＝12.34 であるため、通貨接頭記号も
      // Value／Decimal／Float と同じ規則（先頭の "$"、または符号の
      // 直後の "$"）で取り除いてから判定する。通貨記号と % の併用は
      // Value が変換できないため false のままにする。
      let t = v.trim();
      const percent = t.endsWith("%");
      let body = percent ? t.slice(0, -1).trim() : t;
      let currency = false;
      if (body.startsWith("$")) {
        currency = true;
        body = body.slice(1).trim();
      } else if (/^[-+]\$/.test(body)) {
        currency = true;
        body = body[0] + body.slice(2).trim();
      }
      if (currency && percent) return false;
      // FIX55-FX（XFUNC-FX-R12-01）：カンマは Value／Decimal／Float
      // （convertNumber）と同一の検証を行う。従来はカンマを無条件に
      // 全除去していたため、末尾・先頭・連続カンマや小数部・指数部の
      // カンマを含む文字列（"1,"、"1,,000"、"1.5,5" 等）まで true に
      // なり、変換できない文字列を数値と誤判定していた。整数部が
      // [-+]?\d+(,\d+)* に合わない場合は false とする。
      if (body.includes(",")) {
        const cut = body.search(/[.eE]/);
        const intPart = cut < 0 ? body : body.slice(0, cut);
        const restPart = cut < 0 ? "" : body.slice(cut);
        if (!/^[-+]?\d+(,\d+)*$/.test(intPart)) return false;
        body = intPart.replace(/,/g, "") + restPart;
      }
      return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(body);
    }
    return false;
  },
  concat: (ctx) => {
    // CONV-R10-XFUNC-FX（FX-09）：Learn（function-concatenate）の
    // 書式は Concat(Table, Formula [, Separator]) で、第3引数の
    // 区切り文字列を各行の結果の間に挟む。
    arity(ctx, 2, 3);
    const table = needTable(ctx, ctx.get(0));
    const values = ctx.rowEval(table, ctx.args[1]);
    // FIX54-PA（XPATH-R11-01）：素通し前に第3引数（区切り文字列）も評価する。
    const sepRaw = ctx.args.length >= 3 ? ctx.get(2) : undefined;
    const u = unk(...values);
    if (u) return u;
    const sep = ctx.args.length >= 3 ? text(ctx, sepRaw, "区切り文字列") : "";
    if (isUnknown(sep)) return sep;
    return values.map((v) => (v === null || v === undefined ? "" : ctx.textOf(v))).join(sep ?? "");
  },
  // ================= 色 =================
  colorvalue: (ctx) => {
    arity(ctx, 1, 1);
    const r = parseColor(ctx, ctx.get(0));
    if (isUnknown(r)) {
      // バッチ72（XFUNC-FX-R29-01）：変換系生産者。色として解釈でき
      // ない文字列ならエラー（アプリ具体値 ColorValue("xyz") は
      // エラーで実測）。確定的に空は ColorValue("")＝Blank。
      if (fxDeterministicEmpty(r)) return null;
      if (r.__fxMayErrorCleared && !fxMayError(r)) return r;
      return { ...derivedUnknown(`${ctx.name}の結果による`, r), __fxMayError: true };
    }
    return r;
  },
  rgba: (ctx) => {
    arity(ctx, 4, 4);
    const r = numReq(ctx, ctx.get(0), "赤");
    const g = numReq(ctx, ctx.get(1), "緑");
    const b = numReq(ctx, ctx.get(2), "青");
    const a = numReq(ctx, ctx.get(3), "不透明度");
    // FIX56-PA（XSEM-R13-01(b)／XPATH-R13-02）：チャンネルの範囲検証は
    // 他チャンネルの値に依存しないため、兄弟引数が未確定でも全ての
    // 具体チャンネルについて実施する。
    for (const [v, label] of [[r, "赤"], [g, "緑"], [b, "青"]])
      if (!isUnknown(v) && (v < 0 || v > 255)) fail(ctx, `RGBA：${label}は0〜255で指定してください`);
    if (!isUnknown(a) && (a < 0 || a > 1)) fail(ctx, "RGBA：不透明度は0〜1で指定してください");
    // バッチ74（XFUNC-FX-R31-06）：派生値のチャンネル（0〜255）や
    // 不透明度（0〜1）が定義域外を含みうるなら定義域エラーに
    // なりうる（Learn function-colors の定義域）。
    if (
      fxPosMayError(r, (x) => x >= 0 && x <= 255) ||
      fxPosMayError(g, (x) => x >= 0 && x <= 255) ||
      fxPosMayError(b, (x) => x >= 0 && x <= 255) ||
      fxPosMayError(a, (x) => x >= 0 && x <= 1)
    )
      return { ...derivedUnknown("RGBAの結果による", r, g, b, a), __fxMayError: true };
    const u = unk(r, g, b, a);
    if (u) return u;
    return channelsColor({ r, g, b, a: Math.round(a * 255) });
  },
  colorfade: (ctx) => {
    arity(ctx, 2, 2);
    const hex = parseColor(ctx, ctx.get(0));
    // FIX54-PA（XPATH-R11-01）：素通し前に第2引数（変化量）も評価する。
    const amountRaw = ctx.get(1);
    // FIX56-PA（XSEM-R13-01(b)）：変化量の型・範囲検証は色の値に依存
    // しないため、色が未確定でも具体的な変化量について実施する。
    const amount = numReq(ctx, amountRaw, "変化量");
    if (!isUnknown(amount) && (amount < -1 || amount > 1))
      fail(ctx, "ColorFade：変化量は-1〜1で指定してください");
    // バッチ74（XFUNC-FX-R31-06）：変化量（-1〜1）が派生値で
    // 定義域外を含みうるなら定義域エラーになりうる。
    if (isUnknown(amount) && fxPosMayError(amount, (x) => x >= -1 && x <= 1))
      return { ...derivedUnknown("ColorFadeの結果による", amount), __fxMayError: true };
    if (hex === null || isUnknown(hex)) return hex;
    if (isUnknown(amount)) return amount;
    const ch = colorChannels(hex);
    // CONV-R10-XFUNC-FX（FX-15）：公式実装 LibraryColor.cs の ColorFade
    // は各チャネルを (int)Math.Floor で切り捨てる（四捨五入ではない）。
    // 補間式自体は従来どおり（負: c*(1+amount)、正: c+(255-c)*amount）。
    const f = (c) => Math.floor(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
    return channelsColor({ r: f(ch.r), g: f(ch.g), b: f(ch.b), a: ch.a });
  },
  "calendar.monthslong": (ctx) => {
    arity(ctx, 0, 0);
    return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((v) => ({ Value: v }));
  },
  "calendar.monthsshort": (ctx) => {
    arity(ctx, 0, 0);
    return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((v) => ({ Value: v }));
  },
  "calendar.weekdayslong": (ctx) => {
    arity(ctx, 0, 0);
    return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((v) => ({ Value: v }));
  },
  "calendar.weekdaysshort": (ctx) => {
    arity(ctx, 0, 0);
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((v) => ({ Value: v }));
  },
  "clock.ampm": (ctx) => { arity(ctx, 0, 0); return [{ Value: "AM" }, { Value: "PM" }]; },
  "clock.ampmshort": (ctx) => { arity(ctx, 0, 0); return [{ Value: "A" }, { Value: "P" }]; },

  // ================= テーブル操作 =================
  first: (ctx) => {
    arity(ctx, 1, 1);
    const t = needTable(ctx, ctx.get(0));
    return t.length ? asRecordRow(t[0]) : null;
  },
  last: (ctx) => {
    arity(ctx, 1, 1);
    const t = needTable(ctx, ctx.get(0));
    return t.length ? asRecordRow(t[t.length - 1]) : null;
  },
  firstn: (ctx) => {
    arity(ctx, 1, 2);
    const t = needTable(ctx, ctx.get(0));
    const raw = ctx.args.length >= 2 ? numReq(ctx, ctx.get(1), "件数") : 1;
    if (isUnknown(raw)) {
      // バッチ74（XFUNC-FX-R31-05）：件数が負になりうる派生値なら
      // 定義域エラーになりうる（R30-04 のテーブル側同型）。
      if (fxPosMayError(raw, (x) => Math.trunc(x) >= 0))
        return { ...derivedUnknown("FirstNの結果による", raw), __fxMayError: true };
      return raw;
    }
    const n = Math.trunc(raw);
    if (n < 0) fail(ctx, "FirstN：件数は0以上で指定してください");
    return t.slice(0, n);
  },
  lastn: (ctx) => {
    arity(ctx, 1, 2);
    const t = needTable(ctx, ctx.get(0));
    const raw = ctx.args.length >= 2 ? numReq(ctx, ctx.get(1), "件数") : 1;
    if (isUnknown(raw)) {
      // バッチ74（XFUNC-FX-R31-05）：FirstN と同型。
      if (fxPosMayError(raw, (x) => Math.trunc(x) >= 0))
        return { ...derivedUnknown("LastNの結果による", raw), __fxMayError: true };
      return raw;
    }
    const n = Math.trunc(raw);
    if (n < 0) fail(ctx, "LastN：件数は0以上で指定してください");
    return n === 0 ? [] : t.slice(-n);
  },
  index: (ctx) => {
    // Learn（function-first-last）: Index は範囲外（1未満・行数超過・
    // 空テーブル）では Blank でなくエラー値を返す。
    arity(ctx, 2, 2);
    const t = needTable(ctx, ctx.get(0));
    const n = numReq(ctx, ctx.get(1), "行番号");
    if (isUnknown(n)) {
      // バッチ74（XFUNC-FX-R31-05）：位置が 0 や行数超過になりうる
      // 派生値なら定義域エラーになりうる（行数はこの呼び出しでは
      // 具体テーブルで確定している）。
      if (fxPosMayError(n, (x) => Math.trunc(x) >= 1 && Math.trunc(x) <= t.length))
        return { ...derivedUnknown("Indexの結果による", n), __fxMayError: true };
      return n;
    }
    const i = Math.trunc(n);
    if (i < 1 || i > t.length)
      fail(ctx, "Index：指定した位置のレコードがありません（エラー値になります）");
    return asRecordRow(t[i - 1]);
  },
  count: (ctx) => {
    arity(ctx, 1, 1);
    const t = needTable(ctx, ctx.get(0));
    // Learn（function-table-counts）: Count は単一列テーブルの関数。
    // 複数列のテーブルに 0 を返す（値を捏造する）のでなく名前を挙げて止める。
    // FIX59-PA: 行自体が未確定アトムの場合は内部キー（kind 等）を列と
    // 誤認しない（未確定セルとして下の集計で扱う）。
    for (const row of t)
      if (row && typeof row === "object" && !Array.isArray(row) && !isUnknown(row) && Object.keys(row).length > 1)
        fail(ctx, "Count：単一列テーブルを指定してください");
    let n = 0;
    const unks = [];
    for (const row of t) {
      const v = isUnknown(row)
        ? row
        : row && typeof row === "object" && !Array.isArray(row)
          ? (Object.keys(row).length === 1 ? row[Object.keys(row)[0]] : null)
          : row;
      // FIX59-PA（洗い直し）：Learn（function-table-counts）は Count を
      // 「数値を含むレコード数」と定める。未確定セルは数値かもしれず、
      // 「数値でない」と決め打って数えないと件数が具体化する。バッチ58
      // で固定した集計（Sum／Average 等）の規約（値位置の未確定は結果
      // を未確定にする）と揃え、未確定セルがあれば結果を未確定にする。
      if (fxContainsUnknown(v)) {
        unks.push(v);
        continue;
      }
      if (typeof v === "number") n++;
    }
    if (unks.length) return derivedUnknown("Countの結果による", ...unks);
    return n;
  },
  counta: (ctx) => {
    arity(ctx, 1, 1);
    const t = needTable(ctx, ctx.get(0));
    // CONV-R10-XFUNC-FX（FX-10）：Learn（function-table-counts）の
    // CountA も Count と同じ単一列テーブルの関数。Count 側にだけ
    // あった単一列チェックを CountA にも入れ、複数列テーブルの行
    // オブジェクト自体を数えてしまう不整合を是正する。
    for (const row of t)
      if (row && typeof row === "object" && !Array.isArray(row) && !isUnknown(row) && Object.keys(row).length > 1)
        fail(ctx, "CountA：単一列テーブルを指定してください");
    // Learn（function-table-counts）: CountA は空文字列（""）も数える
    // （Blank でない値の個数）。PFX-D3（高度A2監査）で是正。
    let n = 0;
    const unks = [];
    for (const row of t) {
      const v = isUnknown(row)
        ? row
        : row && typeof row === "object" && !Array.isArray(row)
          ? (Object.keys(row).length === 1 ? row[Object.keys(row)[0]] : row)
          : row;
      // FIX59-PA（洗い直し）：Learn（function-table-counts）は CountA を
      // 「Blank でないレコード数」と定める。未確定セルは Blank かもしれ
      // ず、「Blank でない」と決め打って数えると件数が具体化する。
      // Count と同じ規約で、未確定セルがあれば結果を未確定にする。
      if (fxContainsUnknown(v)) {
        unks.push(v);
        continue;
      }
      if (v !== null && v !== undefined) n++;
    }
    if (unks.length) return derivedUnknown("CountAの結果による", ...unks);
    return n;
  },
  countif: (ctx) => {
    arity(ctx, 2, 2);
    const t = needTable(ctx, ctx.get(0));
    const results = ctx.rowEval(t, ctx.args[1]);
    if (results.some(isUnknown)) fail(ctx, "未確定のCountIf条件は未対応です");
    return results.filter((v) => ctx.fxTruth(v, ctx.node.line)).length;
  },
  isempty: (ctx) => {
    arity(ctx, 1, 1);
    const v = ctx.get(0);
    if (v === null) return true;
    if (isUnknown(v)) return v;
    if (Array.isArray(v)) return v.length === 0;
    fail(ctx, "IsEmpty：テーブルを指定してください");
  },
  addcolumns: (ctx) => {
    arity(ctx, 3, Infinity);
    if ((ctx.args.length - 1) % 2 !== 0)
      fail(ctx, "AddColumns の引数の数が正しくありません（列名と式の組で指定してください）");
    const t = needTable(ctx, ctx.get(0));
    // CONV-R8-XFUNC-FX: Learn（function-table-shaping）は AddColumns を
    // 「列を追加し、既存の列はすべて不変」と定める。既存列と同名の列を
    // 追加すると値が無言で上書きされデータが失われるため、スキーマ
    // （全行の列名の和集合、スカラー行は Value 列）と衝突する名前は
    // 名指しで停止する。同一次呼び出しで追加した列同士の衝突も同じ。
    const schema = new Set();
    for (const row of t)
      for (const k of Object.keys(asRecordRow(row))) schema.add(k.toLowerCase());
    let out = t.map((row) => (row && typeof row === "object" && !Array.isArray(row) ? { ...row } : { Value: row }));
    for (let i = 1; i < ctx.args.length; i += 2) {
      const name = colName(ctx, i);
      if (schema.has(name.toLowerCase()))
        fail(ctx, `AddColumns：列 "${name}" は既に存在します。AddColumns は新しい列の追加のみで、既存の列は上書きできません`);
      schema.add(name.toLowerCase());
      const values = ctx.rowEval(t, ctx.args[i + 1]);
      out = out.map((row, j) => ({ ...row, [name]: values[j] }));
    }
    return out;
  },
  dropcolumns: (ctx) => {
    arity(ctx, 2, Infinity);
    const t = needTable(ctx, ctx.get(0));
    const names = [];
    for (let i = 1; i < ctx.args.length; i++) names.push(colName(ctx, i).toLowerCase());
    return t.map((row) => {
      const src = asRecordRow(row);
      return Object.fromEntries(Object.entries(src).filter(([k]) => !names.includes(k.toLowerCase())));
    });
  },
  showcolumns: (ctx) => {
    arity(ctx, 2, Infinity);
    const t = needTable(ctx, ctx.get(0));
    const names = [];
    for (let i = 1; i < ctx.args.length; i++) names.push(colName(ctx, i));
    return t.map((row) => {
      const src = row && typeof row === "object" && !Array.isArray(row) ? row : { Value: row };
      const out = {};
      for (const name of names) {
        const key = Object.keys(src).find((k) => k.toLowerCase() === name.toLowerCase());
        out[name] = key === undefined ? null : src[key];
      }
      return out;
    });
  },
  renamecolumns: (ctx) => {
    arity(ctx, 3, Infinity);
    if ((ctx.args.length - 1) % 2 !== 0)
      fail(ctx, "RenameColumns の引数の数が正しくありません（旧列名と新列名の組で指定してください）");
    const t = needTable(ctx, ctx.get(0));
    const pairs = [];
    for (let i = 1; i < ctx.args.length; i += 2) pairs.push([colName(ctx, i), colName(ctx, i + 1)]);
    // CONV-R9-XFUNC-FX: Learn（function-table-shaping、2026-11-22 再取得）
    // は RenameColumns について「Each column name may appear only once
    // in the argument list as either an old column name or a new column
    // name」と定める。引数リスト自体の性質なので、空テーブルでも
    // スキーマ検証に先立って常時検証する（大小区別なし）。これにより
    // 重複した旧名の無言落下・交換（A→B, B→A）・同一名改名（N→N）の
    // 無言無作用はすべて名指し停止になる。
    {
      const seen = new Map();
      for (const [oldName, newName] of pairs) {
        for (const nm of [oldName, newName]) {
          const key = nm.toLowerCase();
          if (seen.has(key))
            fail(ctx, `RenameColumns：列 "${seen.get(key)}" が引数リストに複数回現れています。各列名は旧列名・新列名を通じて1回だけ指定できます`);
          seen.set(key, nm);
        }
      }
    }
    // CONV-R8-XFUNC-FX: Learn（function-table-shaping）は RenameColumns
    // の旧名を「テーブルに含まれる列」、新名を「テーブルに含まれない
    // 列」と定める。存在しない旧名は無言の無作用、既存列への改名は
    // 値の消失になるため、スキーマ（全行の列名の和集合、スカラー行は
    // Value 列）に対して名指しで検証する。空テーブルでは検証材料が
    // 無いため従来どおり素通しする。
    if (t.length > 0) {
      const schema = new Set();
      for (const row of t)
        for (const k of Object.keys(asRecordRow(row))) schema.add(k.toLowerCase());
      for (const [oldName, newName] of pairs) {
        if (!schema.has(oldName.toLowerCase()))
          fail(ctx, `RenameColumns：列 "${oldName}" はテーブルにありません`);
        if (schema.has(newName.toLowerCase()))
          fail(ctx, `RenameColumns：列 "${newName}" は既に存在します。既存の列への改名はできません`);
      }
    }
    return t.map((row) => {
      const src = asRecordRow(row);
      const out = {};
      for (const [k, v] of Object.entries(src)) {
        const pair = pairs.find(([old]) => old.toLowerCase() === k.toLowerCase());
        out[pair ? pair[1] : k] = v;
      }
      return out;
    });
  },
  groupby: (ctx) => {
    arity(ctx, 3, Infinity);
    const t = needTable(ctx, ctx.get(0));
    const groupName = colName(ctx, ctx.args.length - 1);
    const cols = [];
    for (let i = 1; i < ctx.args.length - 1; i++) cols.push(colName(ctx, i));
    // CONV-R9-XFUNC-FX: 列名の検証。重複したグループ列は無言で落下し、
    // グループ列名とグループ化列の重なりは結果のキー列を無言で上書き
    // していた（引数リストの性質として常時検証）。存在しないグループ
    // 列は Blank 列を発明して全行を1グループにしていたため、非空
    // テーブルではスキーマに対して名指しで検証する（式位置の名前は
    // 「未定義の名前」で停止するのと同方針。空テーブルは素通し）。
    {
      const seen = new Set();
      for (const c of cols) {
        const key = c.toLowerCase();
        if (seen.has(key))
          fail(ctx, `GroupBy：列 "${c}" が引数リストに複数回現れています`);
        seen.add(key);
      }
      if (seen.has(groupName.toLowerCase()))
        fail(ctx, `GroupBy：グループ列名 "${groupName}" がグループ化する列と重なっています`);
      if (t.length > 0) {
        const schema = new Set();
        for (const row of t)
          for (const k of Object.keys(asRecordRow(row))) schema.add(k.toLowerCase());
        for (const c of cols)
          if (!schema.has(c.toLowerCase()))
            fail(ctx, `GroupBy：列 "${c}" はテーブルにありません`);
      }
    }
    const groups = new Map();
    const keyUnks = [];
    for (const row of t) {
      const src = row && typeof row === "object" && !Array.isArray(row) ? row : { Value: row };
      const keyVals = cols.map((c) => {
        const k = Object.keys(src).find((x) => x.toLowerCase() === c.toLowerCase());
        return k === undefined ? null : src[k];
      });
      for (const kv of keyVals) if (fxContainsUnknown(kv)) keyUnks.push(kv);
      const key = JSON.stringify(keyVals);
      if (!groups.has(key)) {
        const head = {};
        cols.forEach((c, j) => { head[c] = keyVals[j]; });
        groups.set(key, { head, rows: [] });
      }
      const rest = Object.fromEntries(
        Object.entries(src).filter(([k]) => !cols.some((c) => c.toLowerCase() === k.toLowerCase())),
      );
      groups.get(key).rows.push(rest);
    }
    // FIX59-PA（XSEM-R16-05）：Learn（function-groupby）は GroupBy を
    // 「列の値に基づいてレコードをグループ化する」と定める。相異なる
    // グループキーが2つ以上あり、そのキーに未確定が含まれる場合、
    // 未確定キーの行が他のグループへ合流し得るためグループ数は
    // 決定的に定まらない。結果全体を derivedUnknown として返す
    // （同一同一性のキーだけ・非キー列の未確定は決定的に維持）。
    if (groups.size >= 2 && keyUnks.length)
      return derivedUnknown("GroupByの結果による", ...keyUnks);
    return [...groups.values()].map((g) => ({ ...g.head, [groupName]: g.rows }));
  },
  ungroup: (ctx) => {
    arity(ctx, 2, 2);
    const t = needTable(ctx, ctx.get(0));
    const name = colName(ctx, 1);
    const out = [];
    for (const row of t) {
      const src = row && typeof row === "object" && !Array.isArray(row) ? row : { Value: row };
      const key = Object.keys(src).find((k) => k.toLowerCase() === name.toLowerCase());
      const sub = key === undefined ? null : src[key];
      // FIX59-PA（洗い直し）：グループ列のセルが未確定の場合、その値は
      // グループ化されたテーブルであり得る。「テーブルがありません」
      // と決め打つのは虚偽原因の停止なので、未確定値として返す。
      if (isUnknown(sub)) return sub;
      if (!Array.isArray(sub)) fail(ctx, "Ungroup：指定した列にグループ化されたテーブルがありません");
      const base = Object.fromEntries(Object.entries(src).filter(([k]) => k !== key));
      if (!sub.length) continue;
      for (const s of sub) out.push({ ...base, ...(s && typeof s === "object" ? s : { Value: s }) });
    }
    return out;
  },
  // E2: Summarize（Microsoft Learn「Summarize」関数、2026-11-19 取得）。
  // 引数は順不同の2カテゴリ: グループ列（裸の列名）と、パーサーが
  // asName を付けた集計式。集計式はグループのレコードだけを含む
  // テーブル ThisGroup を対象に評価する。グループ列は最低1つ必須で、
  // グループの出現順は元データの初出順（Learn の公式例の結果どおり）。
  summarize: (ctx) => {
    arity(ctx, 3, Infinity);
    const t = needTable(ctx, ctx.get(0));
    const groupCols = [];
    const aggregates = [];
    for (let i = 1; i < ctx.args.length; i++) {
      const a = ctx.args[i];
      if (a && typeof a.asName === "string") aggregates.push([a.asName, a]);
      else groupCols.push(colName(ctx, i));
    }
    if (groupCols.length === 0)
      fail(ctx, "Summarize にはグループ化する列が少なくとも1つ必要です");
    if (aggregates.length === 0)
      fail(ctx, "Summarize には As で名前を付けた集計列が少なくとも1つ必要です");
    // CONV-R9-XFUNC-FX: GroupBy と同じ列名の検証。重複した集計列名は
    // 後の集計を無言で落下させ、グループ列と重なる集計列名は結果の
    // キー列を無言で上書きしていた。存在しないグループ列は GroupBy
    // と同様に名指しで検証する。
    {
      const gseen = new Set();
      for (const c of groupCols) {
        const key = c.toLowerCase();
        if (gseen.has(key))
          fail(ctx, `Summarize：列 "${c}" が引数リストに複数回現れています`);
        gseen.add(key);
      }
      const aseen = new Set();
      for (const [name] of aggregates) {
        const key = name.toLowerCase();
        if (aseen.has(key))
          fail(ctx, `Summarize：集計列名 "${name}" が複数回現れています`);
        if (gseen.has(key))
          fail(ctx, `Summarize：集計列名 "${name}" がグループ列と重なっています`);
        aseen.add(key);
      }
      if (t.length > 0) {
        const schema = new Set();
        for (const row of t)
          for (const k of Object.keys(asRecordRow(row))) schema.add(k.toLowerCase());
        for (const c of groupCols)
          if (!schema.has(c.toLowerCase()))
            fail(ctx, `Summarize：列 "${c}" はテーブルにありません`);
      }
    }
    const groups = new Map();
    const keyUnks = [];
    for (const row of t) {
      const src = row && typeof row === "object" && !Array.isArray(row) ? row : { Value: row };
      const keyVals = groupCols.map((c) => {
        const k = Object.keys(src).find((x) => x.toLowerCase() === c.toLowerCase());
        return k === undefined ? null : src[k];
      });
      for (const kv of keyVals) if (fxContainsUnknown(kv)) keyUnks.push(kv);
      const key = JSON.stringify(keyVals);
      if (!groups.has(key)) {
        const head = {};
        groupCols.forEach((c, j) => { head[c] = keyVals[j]; });
        groups.set(key, { head, rows: [] });
      }
      groups.get(key).rows.push(src);
    }
    // FIX59-PA（XSEM-R16-05 と同根）：Summarize は GroupBy と同じ
    // グループ化機構を使う。相異なるグループキーが2つ以上ありキーに
    // 未確定が含まれる場合、グループの分割自体が決まらず集計結果も
    // 定まらないため、結果全体を derivedUnknown として返す。
    if (groups.size >= 2 && keyUnks.length)
      return derivedUnknown("Summarizeの結果による", ...keyUnks);
    const out = [];
    for (const g of groups.values()) {
      const record = { ...g.head };
      const s = ctx.s;
      const previous = s.vars;
      s.vars = { ...previous, ...g.head, ThisGroup: g.rows };
      try {
        for (const [name, expr] of aggregates) {
          ctx.api.check();
          record[name] = ctx.api.read(expr, s);
        }
      } finally {
        s.vars = previous;
      }
      out.push(record);
    }
    return out;
  },
  sort: (ctx) => {
    arity(ctx, 2, 3);
    const t = needTable(ctx, ctx.get(0));
    const values = ctx.rowEval(t, ctx.args[1]);
    // FIX61-PA（XFUNC-FX-R18-02）：キー式の結果がレコード値（ThisRecord
    // 全体やレコード型の列）で、その内部に未確定が含まれる場合も、
    // スカラーキーの未確定と同じく並び順が未確定次第で変わる。
    // isUnknown の浅い判定ではレコード内部の未確定を素通りし、未確定の
    // 文字列表現で順序を決め打って具体化していた。SortByColumns の
    // キーセル判定（fxContainsUnknown で名指し停止）と揃える。
    if (values.some(fxContainsUnknown)) fail(ctx, "未確定のSort式は未対応です");
    let descending = false;
    if (ctx.args.length >= 3) {
      const o = ctx.get(2);
      if (isUnknown(o)) return o;
      const os = String(o).toLowerCase();
      if (os === "descending" || os === "desc") descending = true;
      else if (os !== "ascending" && os !== "asc")
        fail(ctx, `Sort の並び順が正しくありません：${ctx.textOf(o)}（"Ascending"／"Descending" で指定してください）`);
    }
    const cmp = (a, b) => {
      if (a === null && b === null) return 0;
      if (a === null) return -1;
      if (b === null) return 1;
      if (typeof a === "number" && typeof b === "number") return a - b;
      const sa = ctx.textOf(a).toLowerCase();
      const sb = ctx.textOf(b).toLowerCase();
      return sa < sb ? -1 : sa > sb ? 1 : 0;
    };
    return t
      .map((row, i) => ({ row, v: values[i], i }))
      .sort((x, y) => (descending ? -cmp(x.v, y.v) : cmp(x.v, y.v)) || x.i - y.i)
      .map((x) => x.row);
  },
  sortbycolumns: (ctx) => {
    arity(ctx, 2, Infinity);
    const t = needTable(ctx, ctx.get(0));
    const specs = [];
    // CONV-R10-XFUNC-FX（FX-15）：並び順の位置にある文字列リテラルが
    // Ascending／Descending でも既存の列名でもない場合、従来は黙って
    // 次の列名として扱われ誤った並びになっていた。列名として実在
    // しない文字列は並び順の誤記として名前を挙げて停止する（列名の
    // 位置そのものにある未知の列名は、従来どおりキーなし＝null と
    // して扱う CONV-R7 の規則を維持する）。あわせて Learn
    // （function-sort）の単一列テーブルによるカスタム順序
    // （SortByColumns(Table, ColumnName, SortOrderTable)）に対応する：
    // 順序表にある値がその順に並び、表に無い値は末尾に来る。
    const schema = new Set();
    for (const row of t)
      for (const k of Object.keys(asRecordRow(row))) schema.add(k.toLowerCase());
    let i = 1;
    while (i < ctx.args.length) {
      const name = colName(ctx, i);
      let descending = false;
      let orderTable = null;
      if (i + 1 < ctx.args.length) {
        // 次の引数が並び順（文字列）かどうかをASTで判定する: 文字列
        // リテラルなら並び順、識別子なら次の列名。
        const next = ctx.args[i + 1];
        if (next?.k === "literal" && typeof next.value === "string" && /^(ascending|descending|asc|desc)$/i.test(next.value)) {
          descending = /desc/i.test(next.value);
          i++;
        } else if (next?.k === "literal" && typeof next.value === "string") {
          if (t.length > 0 && !schema.has(next.value.toLowerCase()))
            fail(ctx, `SortByColumns：並び順 "${next.value}" が正しくありません（"Ascending"／"Descending"、列名、または順序を表す単一列テーブルを指定してください）`);
        } else if (next && next.k !== "literal") {
          const v = ctx.get(i + 1);
          // FIX57-PA（XSEM-R14-04）：並び順はリテラルでしか判定されて
          // おらず、変数・式形の文字列（"Descending" 等）が次の列名と
          // して処理され、存在しない列＝キーなしで無言に昇順化されて
          // いた。Learn（function-sort）は並び順を値として規定し
          // リテラル限定とはしていないため、評価後の文字列もリテラル
          // と同じく判定する：並び順の語なら並び順として消費し、
          // テーブルに実在する列名なら次の列名として扱い（リテラル形
          // の規則と統一）、どちらでもない文字列は名前を挙げて停止
          // する。未確定の並び順は結果を未確定値として返す（従来は
          // 次の列名として処理され「列名が未確定です」という誤った
          // 原因で停止していた）。
          if (isUnknown(v)) return v;
          if (Array.isArray(v)) {
            orderTable = v.map((row) => {
              const r = asRecordRow(row);
              const ks = Object.keys(r);
              if (ks.length !== 1)
                fail(ctx, "SortByColumns：順序テーブルは単一列テーブルで指定してください");
              return r[ks[0]];
            });
            i++;
          } else if (typeof v === "string" && /^(ascending|descending|asc|desc)$/i.test(v)) {
            descending = /desc/i.test(v);
            i++;
          } else if (
            typeof v === "string" &&
            t.length > 0 &&
            !schema.has(v.toLowerCase())
          ) {
            fail(ctx, `SortByColumns：並び順 "${v}" が正しくありません（"Ascending"／"Descending"、列名、または順序を表す単一列テーブルを指定してください）`);
          }
        }
      }
      specs.push({ name, descending, orderTable });
      i++;
    }
    const valOf = (row, name) => {
      if (!row || typeof row !== "object" || Array.isArray(row))
        // CONV-R7-XFUNC: スカラー行が持つ列は Value だけ。列名が Value で
        // ない場合は、レコード行で列が無い場合と同じく null（キーなし）と
        // する。以前は列名によらず行の値そのものをキーにしていたため、
        // 存在しない列名でも値順に並んでしまった。
        return name.toLowerCase() === "value" ? row : null;
      const k = Object.keys(row).find((x) => x.toLowerCase() === name.toLowerCase());
      return k === undefined ? null : row[k];
    };
    const cmpV = (a, b) => {
      if (a === null && b === null) return 0;
      if (a === null) return -1;
      if (b === null) return 1;
      if (typeof a === "number" && typeof b === "number") return a - b;
      const sa = ctx.textOf(a).toLowerCase();
      const sb = ctx.textOf(b).toLowerCase();
      return sa < sb ? -1 : sa > sb ? 1 : 0;
    };
    const rankOf = (orderTable, v) => {
      const idx = orderTable.findIndex((o) =>
        typeof o === "string" && typeof v === "string"
          ? o.toLowerCase() === v.toLowerCase()
          : JSON.stringify(o) === JSON.stringify(v));
      return idx < 0 ? orderTable.length : idx;
    };
    // FIX60-PA（演算子軸スイープで検出した同根の新規表面）：並び替え
    // キーのセル（または順序テーブルの値）に未確定が含まれる場合、
    // キーの文字列表現や JSON 表現で順序を決め打つと、並び替えた
    // テーブルへの First／Last 等の結果が具体化する。Sort が未確定の
    // 並び替え式で名指し停止する規則と揃え、名指しで停止する。
    for (const spec of specs)
      if (spec.orderTable && spec.orderTable.some(fxContainsUnknown))
        fail(ctx, "未確定のSortByColumnsキーは未対応です");
    for (const row of t)
      for (const spec of specs)
        if (fxContainsUnknown(valOf(asRecordRow(row), spec.name)))
          fail(ctx, "未確定のSortByColumnsキーは未対応です");
    return t
      .map((row, idx) => ({ row, idx }))
      .sort((x, y) => {
        for (const spec of specs) {
          if (spec.orderTable) {
            const c = rankOf(spec.orderTable, valOf(x.row, spec.name)) - rankOf(spec.orderTable, valOf(y.row, spec.name));
            if (c !== 0) return c;
            continue;
          }
          const c = cmpV(valOf(x.row, spec.name), valOf(y.row, spec.name));
          if (c !== 0) return spec.descending ? -c : c;
        }
        return x.idx - y.idx;
      })
      .map((x) => x.row);
  },
  search: (ctx) => {
    arity(ctx, 3, Infinity);
    const t = needTable(ctx, ctx.get(0));
    const needle = text(ctx, ctx.get(1), "検索文字列");
    // FIX54-PA（XPATH-R11-01）：素通し前に列名引数も評価する
    // （colName は文字列形の列名を get で評価する）。
    const cols = [];
    for (let i = 2; i < ctx.args.length; i++) cols.push(colName(ctx, i));
    if (isUnknown(needle)) return needle;
    if (needle === null || needle === "") return [...t];
    const n = needle.toLowerCase();
    // FIX59-PA（XSEM-R16-09）：Learn（function-filter-lookup）は Search
    // を「列のデータ内に検索文字列が部分一致すればレコードを返す」と
    // 定める。検索対象列のセルが未確定の行は、具体的に一致しない場合
    // でも一致し得るため、その行を含むか否かは決定的に定まらない。
    // 具体的に一致した行の未確定セルは結果に影響しない（行は決定的に
    // 含まれる）。検索対象外の列の未確定も影響しない。
    const unks = [];
    const out = t.filter((row) => {
      const rowUnks = [];
      const hit = cols.some((c) => {
        if (Array.isArray(row)) return false;
        // スカラー行自体が未確定の場合、その行の Value 列のセルは
        // 未確定そのもの（asRecordRow は未確定アトムをレコードとして
        // 素通ししてしまうため、ここで先に拾う）。
        if (isUnknown(row)) {
          if (c.toLowerCase() === "value") rowUnks.push(row);
          return false;
        }
        // CONV-R7-XFUNC: スカラー行も asRecordRow で Value 列のレコードと
        // して照合する。以前はオブジェクトでない行を無条件に不一致として
        // いたため、Search([12, 23], "2", "Value") が実 Power Fx の
        // 一致（2件）に対して無言で空を返していた（D-6 と同根）。
        const src = asRecordRow(row);
        const k = Object.keys(src).find((x) => x.toLowerCase() === c.toLowerCase());
        if (k === undefined || src[k] === null) return false;
        if (isUnknown(src[k])) {
          rowUnks.push(src[k]);
          return false;
        }
        return ctx.textOf(src[k]).toLowerCase().includes(n);
      });
      if (!hit) unks.push(...rowUnks);
      return hit;
    });
    if (unks.length) return derivedUnknown("Searchの結果による", ...unks);
    return out;
  },
  distinct: (ctx) => {
    arity(ctx, 2, 2);
    const t = needTable(ctx, ctx.get(0));
    const values = ctx.rowEval(t, ctx.args[1]);
    const seen = new Set();
    const out = [];
    for (const v of values) {
      // CONV-R5-XFUNC: 文字列の等価は fxEqual と同じく大小を区別しない
      // （PFX-D2 の規則）。JSON キーのままだと "a" と "A" が別行になった。
      const key = typeof v === "string" ? "s:" + v.toLowerCase() : JSON.stringify(v);
      if (seen.has(key)) continue;
      seen.add(key);
      // FIX59-PA: 未確定値はレコードではなく「実行時に決まるスカラー」
      // なので、レコード値の素通しではなく Value 列の行として包む
      // （従来は未確定アトム自体が行になっていた）。
      out.push(
        isUnknown(v)
          ? { Value: v }
          : v !== null && typeof v === "object" && !Array.isArray(v) ? v : { Value: v },
      );
    }
    // FIX59-PA（XSEM-R16-05）：Learn（function-distinct）は Distinct を
    // 「式の結果の重複を取り除く」と定める。相異なる値が2つ以上あり、
    // その値のいずれかに未確定が含まれる場合、未確定の値が他の値と
    // 等しくなり得るため相異なる値の個数は決定的に定まらない。結果
    // 全体を derivedUnknown として返し、基数の具体化を防ぐ（同一同一性
    // の未確定同士だけ・未確定が単一キーに閉じる場合は決定的に維持）。
    if (out.length >= 2 && values.some(fxContainsUnknown))
      return derivedUnknown("Distinctの結果による", ...values);
    return out;
  },
  shuffle: (ctx) => {
    arity(ctx, 1, 1);
    needTable(ctx, ctx.get(0));
    return ctx.api.freshUnknown("Shuffleの結果（実行時に決まる並び）による", ctx.s);
  },
  columnnames: (ctx) => {
    arity(ctx, 1, 1);
    const v = ctx.get(0);
    if (isUnknown(v)) return v;
    let keys = [];
    if (Array.isArray(v)) {
      for (const row of v) {
        if (row && typeof row === "object" && !Array.isArray(row)) {
          for (const k of Object.keys(row)) if (!keys.includes(k)) keys.push(k);
        } else if (!keys.includes("Value")) keys.push("Value");
      }
    } else if (v && typeof v === "object") keys = Object.keys(v);
    else fail(ctx, "ColumnNames：テーブルまたはレコードを指定してください");
    return keys.map((k) => ({ Value: k }));
  },
  // ================= コレクション／データソースの変更 =================
  remove: (ctx) => {
    arity(ctx, 2, Infinity);
    recordScopeGuard(ctx);
    const name = ctx.key(0);
    const target = resolveTable(ctx, name);
    let rows = [...target.rows];
    // CONV-R10-XFUNC-FX（FX-08）：Learn（function-remove-removeif）は
    // 「For collections, the entire record must match. You can use the
    // RemoveFlags.All argument to remove all copies of the record;
    // otherwise, only one copy of the record is removed.」と定める。
    // 従来は (1) 指定レコードのキー部分集合での一致（部分キーで削除）、
    // (2) All 指定なしでも全重複削除、(3) 非実在の2引数形
    // Remove(Collection, All) の受理、の3点が公式と乖離していた。
    // All は RemoveFlags.All として、削除対象レコードに続けて
    // Remove(DataSource, Record, RemoveFlags.All) の形でのみ受理する
    // （このモデルでは列挙メンバー参照を解決できないため、裸の名前
    // All を RemoveFlags.All の表記として扱う。単独の All は全行削除
    // ではなく Clear の役割なので名前を挙げて停止する）。
    let removeAllCopies = false;
    const recordArgIndexes = [];
    for (let i = 1; i < ctx.args.length; i++) {
      const a = ctx.args[i];
      if (a?.k === "var" && a.name.toLowerCase() === "all") {
        if (i === 1)
          fail(ctx, "Remove：All は削除するレコードと組み合わせて Remove(コレクション, レコード, All) の形で指定してください（全行の削除は Clear を使います）");
        if (i !== ctx.args.length - 1)
          fail(ctx, "Remove：All（RemoveFlags.All）は最後の引数で指定してください");
        removeAllCopies = true;
      } else recordArgIndexes.push(i);
    }
    if (!recordArgIndexes.length)
      fail(ctx, "Remove：削除するレコードを指定してください");
    const targets = [];
    for (const i of recordArgIndexes) {
      const v = ctx.get(i);
      // CONV-R7-XFUNC: Learn の Remove(DataSource, Table) 形式（削除する
      // レコードのテーブルを渡す）も対象へ展開する。以前は配列の対象が
      // 照合で無条件に弾かれ、文書化された形式が無言で何もしなかった
      // （D-6 の無言の無作用と同根）。テーブル内のスカラー行は展開時に
      // asRecordRow で Value 列のレコードへ正規化してから照合する。
      if (Array.isArray(v)) targets.push(...v.map((row) => asRecordRow(row)));
      else targets.push(v);
    }
    // 全項目一致（レコード全体の一致）でのみ照合する。行側・対象側の
    // 双方のキー集合が一致し、全値が等しい場合だけ同じレコードとみなす。
    // FIX59-PA（洗い直し）：照合を三値化する。未確定セルを含む照合は
    // 一致するかもしれないししないかもしれないため、二値の deepEq で
    // 決め打つと削除の効果（件数）が具体化する（C# の R16-03 と同根）。
    // 結果が決定的に定まらない照合がある場合は名指しで停止する。
    // 決定的な範囲は従来どおり: All 指定なしでは、確定一致が未確定
    // 候補より前にあればその行の削除で結果が定まる。
    const matchTri = (row, rec) => {
      if (!rec || typeof rec !== "object" || Array.isArray(rec))
        return isUnknown(rec) ? "maybe" : "neq";
      return fxTriEq(asRecordRow(row), rec);
    };
    for (const rec of targets) {
      if (removeAllCopies) {
        let maybe = false;
        rows = rows.filter((row) => {
          const m = matchTri(row, rec);
          if (m === "maybe") maybe = true;
          return m !== "eq";
        });
        if (maybe) fail(ctx, "未確定のRemove対象レコードは未対応です");
      } else {
        const idxEq = rows.findIndex((row) => matchTri(row, rec) === "eq");
        const idxMaybe = rows.findIndex((row) => matchTri(row, rec) === "maybe");
        if (idxMaybe >= 0 && (idxEq < 0 || idxMaybe < idxEq))
          fail(ctx, "未確定のRemove対象レコードは未対応です");
        if (idxEq >= 0) rows.splice(idxEq, 1);
      }
    }
    target.write(rows);
    ctx.recalc(ctx.s, ctx.api);
    ctx.api.note(ctx.s, ctx.node, `${target.key} のレコード数は ${rows.length} です`);
    return rows;
  },
  removeif: (ctx) => {
    // CONV-R10-XFUNC-FX（FX-08）：Learn（function-remove-removeif）の
    // 書式は RemoveIf(DataSource, Condition1 [, Condition2, ...]) で、
    // 複数の条件は AND で結合される（公式例
    // RemoveIf(IceCream, Quantity > 150, Left(Flavor, 1) = "S")）。
    arity(ctx, 2, Infinity);
    recordScopeGuard(ctx);
    const name = ctx.key(0);
    const target = resolveTable(ctx, name);
    const condResults = [];
    for (let i = 1; i < ctx.args.length; i++) {
      const results = ctx.rowEval(target.rows, ctx.args[i]);
      if (results.some(isUnknown)) fail(ctx, "未確定のRemoveIf条件は未対応です");
      condResults.push(results);
    }
    const rows = target.rows.filter((_, i) =>
      !condResults.every((results) => ctx.fxTruth(results[i], ctx.node.line)));
    target.write(rows);
    ctx.recalc(ctx.s, ctx.api);
    ctx.api.note(ctx.s, ctx.node, `${target.key} のレコード数は ${rows.length} です`);
    return rows;
  },
  update: (ctx) => {
    // Learn の書式は Update(DataSource, OldRecord, NewRecord
    // [, RemoveFlags.All])。第4引数 All は同じレコードの全コピーを
    // 置き換える指定で、省略時は1件だけを置き換える。
    arity(ctx, 3, 4);
    recordScopeGuard(ctx);
    const name = ctx.key(0);
    const target = resolveTable(ctx, name);
    const base = ctx.get(1);
    if (base?.__defaultSource !== undefined)
      fail(ctx, "Update は既存レコード専用です（新規レコードの追加は Patch を使います）");
    let updateAll = false;
    if (ctx.args.length >= 4) {
      const flag = ctx.args[3];
      if (flag?.k === "var" && flag.name.toLowerCase() === "all") updateAll = true;
      else fail(ctx, "Update の第4引数は All（RemoveFlags.All）だけが指定できます");
    }
    // FIX59-PA（洗い直し）：照合を三値化する（Remove と同根）。対象
    // レコード・行のどちらかに未確定セルがある照合は一致するかもしれ
    // ず、二値で「ありません」と決め打つのは虚偽原因の停止になる。
    // 結果が決定的に定まらない場合は名指しで停止する。
    const matchTri = (row) => {
      if (row === base) return "eq";
      if (!base || typeof base !== "object") return "neq";
      if (isUnknown(base) || isUnknown(row)) return "maybe";
      const keys = Object.keys(base).filter((k) => k !== "__defaultSource");
      if (!keys.length) return "neq";
      let maybe = false;
      for (const k of keys) {
        const t = fxTriEq(asRecordRow(row)[k], base[k]);
        if (t === "neq") return "neq";
        if (t === "maybe") maybe = true;
      }
      return maybe ? "maybe" : "eq";
    };
    const matchesBase = (row) => matchTri(row) === "eq";
    let index = target.rows.findIndex(matchesBase);
    {
      const idxMaybe = target.rows.findIndex((row) => matchTri(row) === "maybe");
      if (idxMaybe >= 0 && (index < 0 || idxMaybe < index || updateAll))
        fail(ctx, "未確定のUpdate対象レコードは未対応です");
    }
    if (index < 0) fail(ctx, "更新するレコードがデータソースにありません");
    // CONV-R10-XFUNC-FX（FX-07）：Learn（function-update-updateif）は
    // Update の第3引数を ReplacementRecord と呼び、「The entire record
    // is replaced, and missing properties contain blank.」と定める。
    // また「Both Update and UpdateIf return the modified data source
    // as a table.」のため、戻り値は更新後のテーブル全体。変更レコード
    // は対象行のスコープで評価する（既存レコードの項目を参照できる）。
    // 置き換え後の行は、対象行が持っていた列のうち変更レコードに無い
    // 列が Blank になり、変更レコードの列がその値になる。
    const targets = updateAll
      ? target.rows.map((row, i) => (matchesBase(row) ? i : -1)).filter((i) => i >= 0)
      : [index];
    for (const idx of targets) {
      const current = asRecordRow(target.rows[idx]);
      const changesList = ctx.rowEval([target.rows[idx]], ctx.args[2]);
      const changes = changesList[0];
      if (!changes || typeof changes !== "object" || Array.isArray(changes))
        fail(ctx, "Update の変更レコードはレコードで指定してください");
      if (isUnknown(changes)) fail(ctx, "未確定のUpdate変更レコードは未対応です");
      const replaced = {};
      for (const k of Object.keys(current)) replaced[k] = null;
      for (const [k, v] of Object.entries(changes)) replaced[k] = v;
      target.rows[idx] = replaced;
    }
    ctx.recalc(ctx.s, ctx.api);
    return target.rows;
  },
  updateif: (ctx) => {
    // CONV-R10-XFUNC-FX（FX-07）：Learn（function-update-updateif）の
    // 書式は UpdateIf(DataSource, Condition1, ChangeRecord1
    // [, Condition2, ChangeRecord2, ...]) で、複数の
    // (条件, 変更レコード) 組を受け付ける。変更レコードは各行の
    // スコープで評価され、既存列を参照する公式のインライン変更式
    // （例：{ Quantity: Quantity + 10 }）が使える。UpdateIf は
    // Update と違い「modify one or more values in a record, leaving
    // the other values alone」（未指定の値はそのまま）であり、
    // 複数の条件が渡された場合は「only the ChangeRecord related to
    // the first Condition that evaluates to true is applied」
    // （各行では最初に真になった条件の組だけが適用される）。
    if (ctx.args.length < 3 || (ctx.args.length - 1) % 2 !== 0)
      fail(ctx, "UpdateIf の引数の数が正しくありません（条件と変更レコードの組で指定してください）");
    recordScopeGuard(ctx);
    const name = ctx.key(0);
    const target = resolveTable(ctx, name);
    const pairs = [];
    for (let pair = 1; pair < ctx.args.length; pair += 2) {
      const results = ctx.rowEval(target.rows, ctx.args[pair]);
      if (results.some(isUnknown)) fail(ctx, "未確定のUpdateIf条件は未対応です");
      const changesList = ctx.rowEval(target.rows, ctx.args[pair + 1]);
      pairs.push({ results, changesList });
    }
    target.rows.forEach((row, i) => {
      for (const { results, changesList } of pairs) {
        if (!ctx.fxTruth(results[i], ctx.node.line)) continue;
        const changes = changesList[i];
        if (!changes || typeof changes !== "object" || Array.isArray(changes))
          fail(ctx, "UpdateIf の変更レコードはレコードで指定してください");
        if (isUnknown(changes)) fail(ctx, "未確定のUpdateIf変更レコードは未対応です");
        if (row && typeof row === "object" && !Array.isArray(row)) Object.assign(row, changes);
        else target.rows[i] = { Value: row, ...changes };
        break; // 最初に真になった条件の組だけを適用する
      }
    });
    ctx.recalc(ctx.s, ctx.api);
    return target.rows;
  },
  errors: (ctx) => {
    arity(ctx, 1, 2);
    const name = ctx.key(0);
    if (
      ctx.ciKey(ctx.s.model.collections, name) === undefined &&
      ctx.ciKey(ctx.s.model.dataSources, name) === undefined
    )
      fail(ctx, "Errors：モデルにコレクション／データソースがありません：" + name);
    if (ctx.args.length >= 2) ctx.get(1);
    // このモデルでは Patch 等の失敗はその場で停止として現れ、データ
    // ソース側にエラー記録は残らない。したがって記録は常に空である。
    return [];
  },

  // ================= 日時 =================
  date: (ctx) => {
    arity(ctx, 3, 3);
    const y = numReq(ctx, ctx.get(0), "年");
    const mo = numReq(ctx, ctx.get(1), "月");
    const d = numReq(ctx, ctx.get(2), "日");
    // バッチ72（XFUNC-FX-R29-02）：引数の素通しで印が落ちていた
    // （Date(Value(u), 1, 1)）。Date はエラーを捕捉しないため、印付き
    // 引数があれば結果もエラー可能性を持つ。
    if ((isUnknown(y) || isUnknown(mo) || isUnknown(d)) && (fxMayError(y) || fxMayError(mo) || fxMayError(d)))
      return { ...derivedUnknown(`${ctx.name}の結果による`, y, mo, d), __fxMayError: true };
    const u = unk(y, mo, d);
    if (u) return u;
    return fmtDate(Date.UTC(fxYear(y), Math.trunc(mo) - 1, Math.trunc(d)));
  },
  datetime: (ctx) => {
    arity(ctx, 6, 7);
    const parts = [];
    for (let i = 0; i < 6; i++) parts.push(numReq(ctx, ctx.get(i), "日時要素"));
    // FIX54-PA（XPATH-R11-01）：素通し前に第7引数（ミリ秒）も評価する。
    const msRaw = ctx.args.length >= 7 ? ctx.get(6) : undefined;
    // FIX55-PA（XPATH-R12-02 同根）：ミリ秒の変換検証も他の日時要素と
    // 同じく素通し前に行い、未確定のミリ秒を具体値化しない。
    const ms = ctx.args.length >= 7 ? numReq(ctx, msRaw, "ミリ秒") : 0;
    const u = unk(...parts, ms);
    if (u) return u;
    return fmtDateTime(
      Date.UTC(fxYear(parts[0]), Math.trunc(parts[1]) - 1, Math.trunc(parts[2]), Math.trunc(parts[3]), Math.trunc(parts[4]), Math.trunc(parts[5])) + Math.trunc(ms),
    );
  },
  time: (ctx) => {
    // CONV-R10-XFUNC-FX（FX-11）：Learn（function-date-time）の書式は
    // Time(Hour, Minute, Second [, Milliseconds]) で、第4引数の
    // ミリ秒も受理する。
    arity(ctx, 3, 4);
    const h = numReq(ctx, ctx.get(0), "時");
    const mi = numReq(ctx, ctx.get(1), "分");
    const se = numReq(ctx, ctx.get(2), "秒");
    const msPart = ctx.args.length >= 4 ? numReq(ctx, ctx.get(3), "ミリ秒") : 0;
    const u = unk(h, mi, se, msPart);
    if (u) return u;
    const totalMs = (((Math.trunc(h) * 3600 + Math.trunc(mi) * 60 + Math.trunc(se)) * 1000 + Math.trunc(msPart)) % 86400000 + 86400000) % 86400000;
    return fmtTime(Date.UTC(1899, 11, 30) + totalMs);
  },
  datevalue: (ctx) => {
    arity(ctx, 1, 2);
    // FIX56-PA（XPATH-R13-03）：未確定タグなら結果を未確定値として返す。
    const tagU = checkLang(ctx, 1);
    const p = parseDateText(ctx, ctx.get(0), "引数");
    if (tagU) return tagU;
    // バッチ71（XFUNC-FX-R28-01）：未確定テキストの日付変換は実行時に
    // 解釈できずエラーになりうるため、エラー可能性を印付けする
    // （印の保持方法は parsejson と同じ＝委譲境界と同一の同一性）。
    if (p === null) return p;
    if (isUnknown(p))
      return { ...derivedUnknown(`${ctx.name}の結果による`, p), __fxMayError: true };
    return fmtDate(p.ms);
  },
  timevalue: (ctx) => {
    arity(ctx, 1, 2);
    const tagU = checkLang(ctx, 1);
    const p = parseDateText(ctx, ctx.get(0), "引数");
    if (tagU) return tagU;
    if (p === null) return p;
    if (isUnknown(p))
      return { ...derivedUnknown(`${ctx.name}の結果による`, p), __fxMayError: true };
    return fmtTime(p.ms);
  },
  datetimevalue: (ctx) => {
    arity(ctx, 1, 2);
    const tagU = checkLang(ctx, 1);
    const p = parseDateText(ctx, ctx.get(0), "引数");
    if (tagU) return tagU;
    if (p === null) return p;
    if (isUnknown(p))
      return { ...derivedUnknown(`${ctx.name}の結果による`, p), __fxMayError: true };
    return fmtDateTime(p.ms);
  },
  day: (ctx) => datePart(ctx, (d) => d.getUTCDate()),
  month: (ctx) => datePart(ctx, (d) => d.getUTCMonth() + 1),
  year: (ctx) => datePart(ctx, (d) => d.getUTCFullYear()),
  hour: (ctx) => datePart(ctx, (d) => d.getUTCHours()),
  minute: (ctx) => datePart(ctx, (d) => d.getUTCMinutes()),
  second: (ctx) => datePart(ctx, (d) => d.getUTCSeconds()),
  dateadd: (ctx) => {
    arity(ctx, 2, 3);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const dateRaw = ctx.get(0);
    const nRaw = ctx.get(1);
    const unitRaw = ctx.args.length >= 3 ? ctx.get(2) : undefined;
    const p = reqDT(ctx, dateRaw);
    if (p === null) return null;
    const n = numReq(ctx, nRaw, "増分");
    // FIX55-PA（XPATH-R12-02）：単位の検証は日付の値に依存しないため、
    // 日付・増分が未確定でも具体値と同じく実施する。未確定の単位を
    // String 化して「[object Object]」と誤判定することもしない。
    let unit = "Days";
    let unitValue = null;
    if (ctx.args.length >= 3) {
      unitValue = text(ctx, unitRaw, "単位");
      if (!isUnknown(unitValue)) unit = String(unitValue || "Days");
    }
    const u = unit.toLowerCase();
    if (
      !isUnknown(unitValue) &&
      !["milliseconds", "millisecond", "seconds", "second", "minutes", "minute", "hours", "hour", "days", "day", "months", "month", "quarters", "quarter", "years", "year"].includes(u)
    )
      fail(ctx, `DateAdd の単位が正しくありません：${unit}`);
    if (isUnknown(p)) return p;
    if (isUnknown(n)) return n;
    if (isUnknown(unitValue)) return unitValue;
    const d = new Date(p.ms);
    let ms = p.ms;
    let dateOnly = p.dateOnly;
    if (u === "milliseconds" || u === "millisecond") ms += Math.trunc(n);
    else if (u === "seconds" || u === "second") ms += Math.trunc(n) * 1000;
    else if (u === "minutes" || u === "minute") ms += Math.trunc(n) * 60000;
    else if (u === "hours" || u === "hour") ms += Math.trunc(n) * 3600000;
    else if (u === "days" || u === "day") ms += Math.trunc(n) * 86400000;
    else if (u === "months" || u === "month" || u === "quarters" || u === "quarter" || u === "years" || u === "year") {
      // 月・四半期・年の加算は対象月の末日へクランプする（.NET の
      // AddMonths と同じ規則。1月31日の1か月後は2月28日）。
      const addMonths = u.startsWith("month") ? Math.trunc(n) : u.startsWith("quarter") ? Math.trunc(n) * 3 : Math.trunc(n) * 12;
      const y = d.getUTCFullYear();
      const mo = d.getUTCMonth() + addMonths;
      const lastDay = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      ms = Date.UTC(y, mo, Math.min(d.getUTCDate(), lastDay), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds());
    }
    else fail(ctx, `DateAdd の単位が正しくありません：${unit}`);
    if (!dateOnly && (u === "milliseconds" || u === "seconds" || u === "minutes" || u === "hours")) dateOnly = false;
    const timeUnit = ["milliseconds", "millisecond", "seconds", "second", "minutes", "minute", "hours", "hour"].includes(u);
    return dateOnly && !timeUnit ? fmtDate(ms) : fmtDateTime(ms);
  },
  datediff: (ctx) => {
    arity(ctx, 2, 3);
    const a = reqDT(ctx, ctx.get(0), "開始");
    const b = reqDT(ctx, ctx.get(1), "終了");
    // FIX54-PA（XPATH-R11-01）：素通し前に第3引数（単位）も評価する。
    const unitRaw = ctx.args.length >= 3 ? ctx.get(2) : undefined;
    if (a === null || b === null) return null;
    // FIX55-PA（XPATH-R12-02）：単位の検証は日付の値に依存しないため、
    // 開始・終了が未確定でも具体値と同じく実施する（DateAdd と同根）。
    // 未確定の単位を String 化して誤判定することもしない。
    let unit = "Days";
    let unitValue = null;
    if (ctx.args.length >= 3) {
      unitValue = text(ctx, unitRaw, "単位");
      if (!isUnknown(unitValue)) unit = String(unitValue || "Days");
    }
    const u = unit.toLowerCase();
    if (
      !isUnknown(unitValue) &&
      !["milliseconds", "millisecond", "seconds", "second", "minutes", "minute", "hours", "hour", "days", "day", "months", "month", "quarters", "quarter", "years", "year"].includes(u)
    )
      fail(ctx, `DateDiff の単位が正しくありません：${unit}`);
    if (isUnknown(a) || isUnknown(b)) return isUnknown(a) ? a : b;
    if (isUnknown(unitValue)) return unitValue;
    // CONV-R10-XFUNC-FX（FX-06）：公式実装 LibraryDate.cs の DateDiff
    // は「単位で切り捨てた境界同士の差」を返す（経過時間の除算では
    // ない）。秒以下は両端をその単位まで切り捨ててから差を取り、
    // Months は (end.Year - start.Year) * 12 + end.Month - start.Month、
    // Quarters は四半期番号の差、Years は年の差。Learn の公式例
    // （09:45→10:15:36 の Hours = 1、2013-07-15→2014-01-01 の
    // Months = 6／Days = 170）と一致する。
    const da = new Date(a.ms);
    const db = new Date(b.ms);
    if (u === "milliseconds" || u === "millisecond") return Math.floor(b.ms - a.ms);
    const truncTo = (d, level) => Date.UTC(
      d.getUTCFullYear(), d.getUTCMonth(),
      level >= 1 ? d.getUTCDate() : 1,
      level >= 2 ? d.getUTCHours() : 0,
      level >= 3 ? d.getUTCMinutes() : 0,
      level >= 4 ? d.getUTCSeconds() : 0,
    );
    if (u === "seconds" || u === "second") return Math.floor((truncTo(db, 4) - truncTo(da, 4)) / 1000);
    if (u === "minutes" || u === "minute") return Math.floor((truncTo(db, 3) - truncTo(da, 3)) / 60000);
    if (u === "hours" || u === "hour") return Math.floor((truncTo(db, 2) - truncTo(da, 2)) / 3600000);
    if (u === "days" || u === "day") return Math.floor((truncTo(db, 1) - truncTo(da, 1)) / 86400000);
    if (u === "months" || u === "month")
      return (db.getUTCFullYear() - da.getUTCFullYear()) * 12 + (db.getUTCMonth() - da.getUTCMonth());
    if (u === "quarters" || u === "quarter")
      return (db.getUTCFullYear() - da.getUTCFullYear()) * 4
        + Math.floor(db.getUTCMonth() / 3) - Math.floor(da.getUTCMonth() / 3);
    if (u === "years" || u === "year") return db.getUTCFullYear() - da.getUTCFullYear();
    fail(ctx, `DateDiff の単位が正しくありません：${unit}`);
  },
  edate: (ctx) => {
    arity(ctx, 2, 2);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const dateRaw = ctx.get(0);
    const nRaw = ctx.get(1);
    const p = reqDT(ctx, dateRaw);
    if (p === null) return null;
    // FIX55-PA（XPATH-R12-02 同根）：月数の変換検証は日付の値に依存
    // しないため、日付が未確定でも実施する。
    const n = numReq(ctx, nRaw, "月数");
    if (isUnknown(p)) return p;
    if (isUnknown(n)) return n;
    const d = new Date(p.ms);
    const y = d.getUTCFullYear();
    const mo = d.getUTCMonth() + Math.trunc(n);
    const lastDay = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
    const day = Math.min(d.getUTCDate(), lastDay);
    const ms = Date.UTC(y, mo, day, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
    return p.dateOnly ? fmtDate(ms) : fmtDateTime(ms);
  },
  eomonth: (ctx) => {
    arity(ctx, 2, 2);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const dateRaw = ctx.get(0);
    const nRaw = ctx.get(1);
    const p = reqDT(ctx, dateRaw);
    if (p === null) return null;
    // FIX55-PA（XPATH-R12-02 同根）：EDate と同根。月数の変換検証を先に行う。
    const n = numReq(ctx, nRaw, "月数");
    if (isUnknown(p)) return p;
    if (isUnknown(n)) return n;
    const d = new Date(p.ms);
    const ms = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + Math.trunc(n) + 1, 0, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
    return p.dateOnly ? fmtDate(ms) : fmtDateTime(ms);
  },
  weekday: (ctx) => {
    arity(ctx, 1, 2);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const dateRaw = ctx.get(0);
    const typeRaw = ctx.args.length >= 2 ? ctx.get(1) : undefined;
    const p = reqDT(ctx, dateRaw);
    if (p === null) return null;
    // FIX55-PA（XPATH-R12-02）：戻り値の種類の検証は日付の値に依存しない
    // ため、日付が未確定でも具体値と同じく実施する。未確定の種類を
    // Math.trunc で NaN 化して「正しくありません：NaN」と誤判定する
    // こともしない。
    let type = 1;
    let typeValue = null;
    if (ctx.args.length >= 2) {
      typeValue = numReq(ctx, typeRaw, "戻り値の種類");
      if (!isUnknown(typeValue)) {
        type = Math.trunc(typeValue);
        if (
          !(type === 1 || type === 17 || type === 2 || type === 11 || type === 3 || (type >= 12 && type <= 16))
        )
          fail(ctx, `Weekday の戻り値の種類が正しくありません：${type}`);
      }
    }
    if (isUnknown(p)) return p;
    if (isUnknown(typeValue)) return typeValue;
    const dow = new Date(p.ms).getUTCDay(); // 0=日曜
    if (type === 1 || type === 17) return dow + 1;
    if (type === 2 || type === 11) return ((dow + 6) % 7) + 1;
    if (type === 3) return (dow + 6) % 7;
    if (type >= 12 && type <= 16) {
      const start = type - 10; // 12→火曜(2) ... 16→土曜(6)（Learn の Weekday コード表）
      return ((dow - start + 7) % 7) + 1;
    }
    fail(ctx, `Weekday の戻り値の種類が正しくありません：${type}`);
  },
  weeknum: (ctx) => {
    arity(ctx, 1, 2);
    // FIX54-PA（XPATH-R11-01）：全引数を先に評価してから素通し判定する。
    const dateRaw = ctx.get(0);
    const startRaw = ctx.args.length >= 2 ? ctx.get(1) : undefined;
    const p = reqDT(ctx, dateRaw);
    if (p === null) return null;
    let startDow = 0; // 既定は日曜始まり
    let startUnk = null;
    if (ctx.args.length >= 2) {
      const v = startRaw;
      // FIX55-PA（XPATH-R12-02 同根）：週の開始の検証は日付の値に依存
      // しないため、日付が未確定でも実施する。
      if (isUnknown(v)) startUnk = v;
      else if (typeof v === "number") {
        // CONV-R10-XFUNC-FX（FX-14）：公式実装 LibraryDate.cs の
        // WeekNum が受理する数値コードは 1, 2, 11..17（3 のみ不可）。
        // 11〜17 は月曜〜日曜始まり（Weekday の種類番号と同じ規則）。
        if (v === 2) startDow = 1;
        else if (v === 1) startDow = 0;
        else if (v >= 11 && v <= 17) startDow = (v - 10) % 7;
        else fail(ctx, `WeekNum の週の開始が正しくありません：${v}`);
      } else {
        const s = String(v).toLowerCase();
        if (s.includes("monday")) startDow = 1;
        else if (!s.includes("sunday")) fail(ctx, `WeekNum の週の開始が正しくありません：${ctx.textOf(v)}`);
      }
    }
    if (isUnknown(p)) return p;
    if (startUnk) return startUnk;
    const d = new Date(p.ms);
    const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1);
    const dayOfYear = Math.floor((p.ms - jan1) / 86400000);
    const jan1Dow = new Date(jan1).getUTCDay();
    const offset = (jan1Dow - startDow + 7) % 7;
    return Math.floor((dayOfYear + offset) / 7) + 1;
  },
  isoweeknum: (ctx) => {
    arity(ctx, 1, 1);
    const p = reqDT(ctx, ctx.get(0));
    if (p === null || isUnknown(p)) return p;
    const d = new Date(p.ms);
    // ISO 8601: 木曜日を含む週をその年の週とする
    const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const dayNr = (target.getUTCDay() + 6) % 7; // 月曜=0
    target.setUTCDate(target.getUTCDate() - dayNr + 3); // その週の木曜日
    const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
    const fdNr = (firstThursday.getUTCDay() + 6) % 7;
    firstThursday.setUTCDate(firstThursday.getUTCDate() - fdNr + 3);
    return Math.round((target - firstThursday) / (7 * 86400000)) + 1;
  },
  now: (ctx) => { arity(ctx, 0, 0); return ctx.api.freshUnknown("Nowの値（実行時に決まる現在日時）による", ctx.s); },
  today: (ctx) => { arity(ctx, 0, 0); return ctx.api.freshUnknown("Todayの値（実行時に決まる今日の日付）による", ctx.s); },
  utcnow: (ctx) => { arity(ctx, 0, 0); return ctx.api.freshUnknown("UTCNowの値（実行時に決まる現在日時）による", ctx.s); },
  utctoday: (ctx) => { arity(ctx, 0, 0); return ctx.api.freshUnknown("UTCTodayの値（実行時に決まる今日の日付）による", ctx.s); },
  istoday: (ctx) => {
    arity(ctx, 1, 1);
    const p = reqDT(ctx, ctx.get(0));
    if (p === null) return null;
    if (isUnknown(p)) return p;
    return derivedUnknown("IsTodayの結果（実行時に決まる今日の日付）による", p);
  },
  isutctoday: (ctx) => {
    arity(ctx, 1, 1);
    const p = reqDT(ctx, ctx.get(0));
    if (p === null) return null;
    if (isUnknown(p)) return p;
    return derivedUnknown("IsUTCTodayの結果（実行時に決まる今日の日付）による", p);
  },
  timezoneoffset: (ctx) => {
    arity(ctx, 0, 1);
    if (ctx.args.length >= 1) reqDT(ctx, ctx.get(0));
    return unknown("TimeZoneOffsetの値（デバイスのタイムゾーン）による");
  },
  // ================= 型変換 =================
  boolean: (ctx) => {
    arity(ctx, 1, 1);
    const v = ctx.get(0);
    if (v === null || v === undefined) return null;
    if (isUnknown(v)) {
      // バッチ72（XFUNC-FX-R29-01）：変換系生産者。変換できない文字列
      // ならエラー（アプリ具体値 Boolean("abc")／Boolean("yes") は
      // エラーで実測）。確定的に空なら具体値 "" と同じ false、数値と
      // して確立した形式・IfError 捕捉済みは印付け対象外。
      if (fxDeterministicEmpty(v)) return ctx.fxTruth("", ctx.node.line);
      if (fxMayError(v))
        return { ...derivedUnknown(`${ctx.name}の結果による`, v), __fxMayError: true };
      if (v.__fxMayErrorCleared || fxIsNumericForm(v)) return v;
      return { ...derivedUnknown(`${ctx.name}の結果による`, v), __fxMayError: true };
    }
    if (typeof v === "boolean") return v;
    if (typeof v === "number") return v !== 0;
    if (typeof v === "string") return ctx.fxTruth(v, ctx.node.line);
    fail(ctx, "Boolean：真偽値へ変換できません（型が一致しません）");
  },
  decimal: (ctx) => convertNumber(ctx, "Decimal"),
  float: (ctx) => convertNumber(ctx, "Float"),
  guid: (ctx) => {
    arity(ctx, 0, 1);
    if (ctx.args.length === 0) return ctx.api.freshUnknown("GUIDの生成結果（実行時に決まります）による", ctx.s);
    const t = text(ctx, ctx.get(0));
    if (t === null) return t;
    if (isUnknown(t)) {
      // バッチ72（XFUNC-FX-R29-01）：変換系生産者。GUID として解釈
      // できない文字列ならエラー（アプリ具体値 GUID("xyz") はエラー
      // で実測）。確定的に空は GUID("") と同じく決定的にエラー。
      if (fxDeterministicEmpty(t)) fail(ctx, "GUID：GUIDとして解釈できません");
      if (t.__fxMayErrorCleared && !fxMayError(t)) return t;
      return { ...derivedUnknown(`${ctx.name}の結果による`, t), __fxMayError: true };
    }
    const s = t.trim().replace(/^\{|\}$/g, "");
    if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(s))
      fail(ctx, "GUID：GUIDとして解釈できません");
    return s.toLowerCase();
  },
  json: (ctx) => {
    arity(ctx, 1, 2);
    const v = ctx.get(0);
    // FIX54-PA（XPATH-R11-01）：素通し前に第2引数（形式）も評価する。
    const formatRaw = ctx.args.length >= 2 ? ctx.get(1) : undefined;
    // FIX56-PA（XSEM-R13-01(b) 横断で発見した追加の同型表面）：形式の
    // 検証は第1引数の値に依存しないため、第1引数が未確定でも具体的な
    // 形式について実施する。
    if (ctx.args.length >= 2) {
      const f = text(ctx, formatRaw, "形式");
      if (isUnknown(f)) return f;
      if (f !== null && !/^(IgnoreBinaryData|IncludeBinaryData)$/i.test(f))
        fail(ctx, `JSON の形式が正しくありません：${f}`);
    }
    if (isUnknown(v)) return v;
    return JSON.stringify(toJsonValue(v));
  },
  column: (ctx) => {
    // Learn（function-columnnames-column）: Column は動的なレコードから
    // 列名で値を取り出す。存在しない列は Blank、レコードでない値はエラー。
    // このモデルでは動的な値を ParseJSON が返すレコードで表す。
    arity(ctx, 2, 2);
    const v = ctx.get(0);
    // FIX54-PA（XPATH-R11-01）：素通し前に第2引数（列名）も評価する。
    const nameRaw = ctx.get(1);
    if (isUnknown(v)) return v;
    if (!v || typeof v !== "object" || Array.isArray(v))
      fail(ctx, "Column：動的なレコードを指定してください");
    const name = text(ctx, nameRaw, "列名");
    if (name === null || isUnknown(name)) return name;
    const key = Object.hasOwn(v, name)
      ? name
      : Object.keys(v).find((k) => k.toLowerCase() === name.toLowerCase());
    return key === undefined ? null : v[key];
  },
  parsejson: (ctx) => {
    arity(ctx, 1, 1);
    const t = text(ctx, ctx.get(0));
    // バッチ71（XFUNC-FX-R28-01）：未確定テキストは無効な JSON で
    // ありえ、実行時にエラーになりうる（確定的に空のテキストも
    // 空は無効な JSON なので同様）。エラー可能性を印付けする。
    // 入力をそのまま返すと委譲境界（XPATH-R10-2）が素通しとして
    // 派生化し直して印が落ちるため、境界が作る派生値と同一の同一性を
    // 持つ派生値に印を付けて返す。
    if (t === null) return t;
    if (isUnknown(t))
      return { ...derivedUnknown(`${ctx.name}の結果による`, t), __fxMayError: true };
    let parsed;
    try {
      parsed = JSON.parse(t);
    } catch {
      fail(ctx, "ParseJSON：JSONとして解釈できません");
    }
    return fromJsonValue(parsed);
  },
  // ================= 論理・欠損・エラー =================
  coalesce: (ctx) => {
    arity(ctx, 1, Infinity);
    for (let i = 0; i < ctx.args.length; i++) {
      const v = ctx.get(i);
      if (isUnknown(v)) {
        // FIX55-PA（RG-877 再裁定・XPATH-R12 保持異議）：未確定値が
        // Blank かどうかで後続のフォールバックが結果を左右するため、
        // フォールバックも同一性に必要である。委譲ラッパが同一性へ
        // 含められるよう、残りの引数を全て評価してから返す（高度層
        // 集計の FIX54-PA と同じ規則への統一）。
        for (let j = i + 1; j < ctx.args.length; j++) ctx.get(j);
        return v;
      }
      if (v !== null && v !== undefined && v !== "") return v;
    }
    return null;
  },
  iferror: (ctx) => {
    arity(ctx, 2, Infinity);
    const n = ctx.args.length;
    const pairs = Math.floor(n / 2);
    const hasTail = n % 2 === 1;
    // バッチ74（XFUNC-FX-R31-03）：非最終ペアのフォールバックが
    // エラーになりうる形でも、結果はエラーになりうる。最終ペア
    // だけにあった捕捉フラグの条件化（バッチ73 R30-02）を全ペアと
    // 奇数形の末尾値へ一般化する。pendingMayError は「ここまでの
    // ペアで、値がエラーなら対応フォールバックもエラーになり
    // うる」ことを引き継ぐ。
    let pendingMayError = false;
    const mayErrorResult = (...vals) => ({
      ...derivedUnknown("IfErrorの引数による", ...vals),
      __fxMayError: true,
    });
    for (let j = 0; j < pairs; j++) {
      const isFinalPair = j === pairs - 1 && !hasTail;
      let v;
      try {
        v = ctx.get(j * 2);
      } catch (e) {
        if (e instanceof PracticeError) {
          // バッチ72（XFUNC-FX-R29-04）＋バッチ73（XFUNC-FX-R30-01）：
          // 分岐信号を含むモデルの制限信号は実行時エラーではない。
          // フォールバックを誤発動させず（到達しえない値の捏造に
          // なる）、結果を未確定値として返す。
          if (fxIsLimitationSignal(e))
            return derivedUnknown("IfErrorの引数による", ctx.args[j * 2], ctx.args[j * 2 + 1]);
          // 値が確定的にエラーなら対応フォールバックが結果になる。
          // フォールバック自身のエラーはそのまま結果のエラーとして
          // 伝播する（具体値 IfError(Value("abc"), Value("abc"), 7)
          // は全パス停止がモデル自身の意味論）。
          let fb;
          try {
            fb = ctx.get(j * 2 + 1);
          } catch (e2) {
            if (e2 instanceof PracticeError && fxIsLimitationSignal(e2))
              return derivedUnknown("IfErrorの引数による", ctx.args[j * 2], ctx.args[j * 2 + 1]);
            throw e2;
          }
          if (pendingMayError) return mayErrorResult(v ?? fb, fb);
          return fb;
        }
        throw e;
      }
      // 値の評価は成功した（具体値または未確定値）。
      if (isUnknown(v) && fxMayError(v)) {
        // 実行時には値がエラーならフォールバックが結果になるため、
        // フォールバックも同一性とエラー可能性を左右する。
        // バッチ74（XFUNC-FX-R31-04）：フォールバックの先行評価は
        // 同一性のためであり、その例外を値の例外と取り違えない。
        // フォールバックが確定的に投げる形でも、値が成功する入力
        // ではフォールバックは評価されない。先行評価の例外は
        // 「値がエラーなら結果もエラーになりうる」として印付ける。
        let fb;
        let fbThrew = false;
        let fbLimitation = false;
        try {
          fb = ctx.get(j * 2 + 1);
        } catch (e2) {
          if (e2 instanceof PracticeError && fxIsLimitationSignal(e2)) fbLimitation = true;
          else if (e2 instanceof PracticeError) fbThrew = true;
          else throw e2;
        }
        if (fbLimitation)
          return derivedUnknown("IfErrorの引数による", ctx.args[j * 2], ctx.args[j * 2 + 1]);
        const pairMayError = fbThrew || (isUnknown(fb) && fxMayError(fb));
        if (isFinalPair) {
          // バッチ73（XFUNC-FX-R30-02）：双方がエラーになりうる
          // 場合だけ結果にエラー可能性の印を付ける。そうでなければ
          // バッチ71（XFUNC-FX-R28-01）どおり印を取り除く
          // （IsError(IfError(Value(u), 7)) の false 確定が正しい）。
          if (pairMayError || pendingMayError) return mayErrorResult(v, fb ?? ctx.args[j * 2 + 1]);
          return fxStripMayError(v);
        }
        if (pairMayError) pendingMayError = true;
        continue;
      }
      if (isUnknown(v)) {
        // 値がエラーになりえない未確定値なら、実行時にフォール
        // バックは使われない。同一性のためだけに評価し、その例外
        // は結果へ帰属させない（R31-04 と同根の誤帰属の防止）。
        try { ctx.get(j * 2 + 1); } catch { /* 同一性専用の評価 */ }
        if (isFinalPair) {
          if (pendingMayError) return mayErrorResult(v);
          return fxStripMayError(v);
        }
        continue;
      }
      // 具体値でエラーでなければ次の値の検査へ進む（値は捨てる）。
      // 最終ペアではその値自体が結果になる。
      if (isFinalPair) {
        if (pendingMayError) return mayErrorResult(v);
        return v;
      }
    }
    if (hasTail) {
      // 奇数形の末尾値は、前のペアが全て成功した場合の結果。
      // 前のペアのフォールバックのエラー可能性を引き継ぐ。
      let t;
      try {
        t = ctx.get(n - 1);
      } catch (e) {
        if (e instanceof PracticeError && fxIsLimitationSignal(e))
          return derivedUnknown("IfErrorの引数による", ctx.args[n - 1]);
        throw e;
      }
      if (pendingMayError) return mayErrorResult(t);
      return t;
    }
    return null;
  },
  iserror: (ctx) => {
    arity(ctx, 1, 1);
    try {
      const v = ctx.get(0);
      // バッチ71（XFUNC-FX-R28-01）：評価が例外を出さなくても、引数が
      // エラーになりうる派生未確定値（fxMayError）なら、実行時に
      // エラーかどうかが入力で決まるため未確定値を返す。従来は
      // 無条件に false を返し、具体値の誤値を格納・分岐させていた。
      // エラー可能性の無い未確定値（テキスト値等）は従来どおり false。
      if (isUnknown(v) && fxMayError(v))
        return derivedUnknown("IsErrorの引数による", v);
      return false;
    } catch (e) {
      if (e instanceof PracticeError) {
        // バッチ72（XFUNC-FX-R29-04）＋バッチ73（XFUNC-FX-R30-01）：
        // 分岐信号を含むモデルの制限信号を実行時エラーと誤認して
        // true に確定しない。未確定値として返す。
        if (fxIsLimitationSignal(e))
          return derivedUnknown("IsErrorの引数による", ctx.args[0]);
        return true;
      }
      throw e;
    }
  },
  isblankorerror: (ctx) => {
    arity(ctx, 1, 1);
    try {
      const v = ctx.get(0);
      // FIX70-PA（XFUNC-FX-R27-01）：等価定義 Or(IsBlank(X), IsError(X))
      // の合成どおり、非エラー形は IsBlank と共有の合成規則
      // （fxBlankCompose）で扱う。未確定値を false に誤確定しない。
      return fxBlankCompose(v);
    } catch (e) {
      if (e instanceof PracticeError) {
        // バッチ72（XFUNC-FX-R29-04）＋バッチ73（XFUNC-FX-R30-01）：
        // IsError と同根。制限信号は Blank でもエラーでもないため
        // 未確定値として返す。
        if (fxIsLimitationSignal(e))
          return derivedUnknown("IsBlankOrErrorの引数による", ctx.args[0]);
        return true;
      }
      throw e;
    }
  },
  error: (ctx) => {
    arity(ctx, 1, 1);
    const v = ctx.get(0);
    // バッチ74（XFUNC-FX-R31-01）：Error が作るのは利用者定義の
    // エラー値であり、文面の内容で制限信号に化けてはならない。
    // 出所タグ（__fxUserError）付きで投げる。
    if (typeof v === "string") failFxUser(ctx, v);
    if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object")
      failFxUser(ctx, typeof v[0].Message === "string" ? v[0].Message : "エラーが発生しました");
    if (v && typeof v === "object")
      failFxUser(ctx, typeof v.Message === "string" ? v.Message : "エラーが発生しました");
    failFxUser(ctx, "エラーが発生しました");
  },
  assert: (ctx) => {
    arity(ctx, 1, 2);
    const v = ctx.get(0);
    if (isUnknown(v)) {
      // FIX57-PA（XSEM-R14-01 横断確認で見つけた同型表面）：条件が
      // 未確定のとき第2引数（メッセージ）が未評価のまま同一性から
      // 脱落していた集計と同根の表面。素通し前に評価し、委譲ラッパ
      // が同一性へ含められるようにする。
      const msgVal = ctx.args.length >= 2 ? ctx.get(1) : undefined;
      // バッチ75（XFUNC-FX-R32-02）：条件が未確定なら偽が到達可能で、
      // その場合は Assert が利用者エラーを投げる（Learn：
      // function-assert）。バッチ71の規約（エラーになりうる派生値
      // には __fxMayError を付ける）を Assert 生産者にも届かせる。
      // 条件値を素通し（印付き複写を含む）で返すと、委譲境界の
      // 派生化し直しが「引数のエラー可能性」だけを見て印を落とす
      // ため、生産者側で Assert 自身の派生値として印を付けて返す
      // （同一性は従来の境界派生と同じく条件値とメッセージから作る）。
      // 条件値がたまたま印を持つ形（Value 由来）でだけ偶然正しく
      // なる非対称がなくなる。条件が確定 true／false の具体形の
      // 挙動は従来どおり（この分岐には入らない）。
      return {
        ...derivedUnknown(
          "Assertの結果による",
          v,
          ...(ctx.args.length >= 2 ? [msgVal] : []),
        ),
        __fxMayError: true,
      };
    }
    if (!ctx.fxTruth(v, ctx.node.line)) {
      const msg = ctx.args.length >= 2 ? text(ctx, ctx.get(1), "メッセージ") : null;
      // バッチ74（XFUNC-FX-R31-01）：Assert の失敗文面も利用者
      // 文字列であり、エラー値として扱う（出所タグ付き）。
      failFxUser(ctx, typeof msg === "string" && msg ? msg : "Assert が失敗しました（条件が成り立ちません）");
    }
    return true;
  },
  // ================= スコープ・その他 =================
  with: (ctx) => {
    arity(ctx, 2, 2);
    const record = ctx.get(0);
    if (!record || typeof record !== "object" || Array.isArray(record))
      fail(ctx, "With の第1引数はレコードで指定してください");
    const s = ctx.s;
    const previous = s.vars;
    // s.record は行スコープの印であり、With がそれを立てると内側の動作
    // 数式（Set 等）が基礎の副作用ガードで誤って止まる。With の項目は
    // vars の重ね合わせと ThisRecord 変数で公開し、s.record は元の
    // スコープのままにする（With は動作数式を包めるのが実 Power Fx）。
    s.vars = { ...previous, ...record, ThisRecord: record };
    try {
      ctx.api.check();
      return ctx.api.read(ctx.args[1], s);
    } finally {
      s.vars = previous;
    }
  },
  concurrent: (ctx) => {
    arity(ctx, 1, Infinity);
    let last = null;
    for (let i = 0; i < ctx.args.length; i++) last = ctx.get(i);
    return last;
  },
  language: (ctx) => {
    arity(ctx, 0, 0);
    return ctx.s.model.language;
  },
  trace: (ctx) => {
    arity(ctx, 1, 3);
    const message = ctx.get(0);
    if (ctx.args.length >= 2) ctx.get(1);
    if (ctx.args.length >= 3) ctx.get(2);
    ctx.s.outputs.push({ channel: "Trace", text: ctx.textOf(message), line: ctx.node.line });
    return null;
  },
  confirm: (ctx) => {
    // CONV-R10-XFUNC-FX（FX-15）：Learn（function-confirm）の書式は
    // Confirm(Message [, OptionsRecord])。第2引数のオプションレコード
    // （Title／Subtitle／ConfirmButton／CancelButton）は値の検証だけ
    // 行い、応答自体は従来どおり未確定として扱う。
    arity(ctx, 1, 2);
    ctx.get(0);
    if (ctx.args.length >= 2) {
      const opts = ctx.get(1);
      if (opts !== null && !isUnknown(opts) && (typeof opts !== "object" || Array.isArray(opts)))
        fail(ctx, "Confirm：第2引数（OptionsRecord）はレコードで指定してください");
    }
    return ctx.api.freshUnknown("Confirmの応答（実行時にユーザーが選びます）による", ctx.s);
  },
};

function datePart(ctx, f) {
  arity(ctx, 1, 1);
  const p = reqDT(ctx, ctx.get(0));
  if (p === null || isUnknown(p)) return p;
  return f(new Date(p.ms));
}
function convertNumber(ctx, label) {
  // CONV-R8-XFUNC-FX: Learn（function-value）の構文は Decimal／Float
  // にも任意の LanguageTag を認める（Value の RA-58 と同じ en-US 限定
  // で受理し、それ以外はタグを名指しして停止）。変換できる入力の範囲
  // も Value と揃える：真偽値（Decimal(true) = 1）、en-US の桁区切り
  // カンマ、先頭の通貨記号（通貨記号と % の併用は変換できない）。
  arity(ctx, 1, 2);
  // FIX56-PA（XPATH-R13-03）：未確定タグなら結果を未確定値として返す
  // （具体的な未対応タグは checkLang が従来どおり名指しで停止する）。
  const tagU = ctx.args.length >= 2 ? checkLang(ctx, 1) : undefined;
  const v = ctx.get(0);
  if (tagU) return tagU;
  if (v === null || v === undefined) return null;
  if (isUnknown(v)) {
    // バッチ72（XFUNC-FX-R29-01）：変換系生産者（Decimal／Float）。
    // Learn（function-value）は数値として正しい形式でなければエラー
    // を返すと規定し、アプリ具体値 Decimal("abc") もエラーで実測。
    // 確定的に空は Blank、数値として確立した形式と IfError 捕捉済み
    // は印付け対象外（対照形の false 確定を保つ）。
    if (fxDeterministicEmpty(v)) return null;
    if (fxMayError(v))
      return { ...derivedUnknown(`${label}の結果による`, v), __fxMayError: true };
    if (v.__fxMayErrorCleared || fxIsNumericForm(v)) return v;
    return { ...derivedUnknown(`${label}の結果による`, v), __fxMayError: true };
  }
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "string") {
    let t = v.trim();
    if (t === "") return null;
    const percent = t.endsWith("%");
    let body = percent ? t.slice(0, -1).trim() : t;
    let currency = false;
    if (body.startsWith("$")) {
      currency = true;
      body = body.slice(1).trim();
    } else if (/^[-+]\$/.test(body)) {
      currency = true;
      body = body[0] + body.slice(2).trim();
    }
    if (currency && percent) fail(ctx, `${label}：数値へ変換できません`);
    if (body.includes(",")) {
      const cut = body.search(/[.eE]/);
      const intPart = cut < 0 ? body : body.slice(0, cut);
      const restPart = cut < 0 ? "" : body.slice(cut);
      if (!/^[-+]?\d+(,\d+)*$/.test(intPart))
        fail(ctx, `${label}：数値へ変換できません`);
      body = intPart.replace(/,/g, "") + restPart;
    }
    if (!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(body))
      fail(ctx, `${label}：数値へ変換できません`);
    return percent ? Number(body) / 100 : Number(body);
  }
  fail(ctx, `${label}：数値へ変換できません`);
}
function toJsonValue(v) {
  if (v === null || v === undefined) return null;
  if (Array.isArray(v)) return v.map(toJsonValue);
  if (typeof v === "object") {
    if (isUnknown(v)) return null;
    return Object.fromEntries(
      Object.entries(v).filter(([k]) => k !== "__defaultSource").map(([k, x]) => [k, toJsonValue(x)]),
    );
  }
  return v;
}
function fromJsonValue(v) {
  if (Array.isArray(v))
    return v.map((el) => {
      const converted = fromJsonValue(el);
      return converted !== null && typeof converted === "object" ? converted : { Value: converted };
    });
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fromJsonValue(x)]));
  return v;
}
