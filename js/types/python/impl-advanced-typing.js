/* 高度モード B7 G8：typing モジュール（全151件）。
 * 一次情報：公式ドキュメント 3.15（library/typing）と CPython 3.12.3 実走
 * （repr／get_origin／get_args は全形式を実走で照合。NoDefault／
 * NoExtraItems／TypeIs／ReadOnly／TypeForm は 3.13〜3.14 の追加で、
 * ドキュメントで裏付けた）。
 * 方針：特殊形式と generic alias は値として忠実に再現し（repr・
 * get_origin・get_args・等価性）、TypeVar／ParamSpec／NewType／
 * TypedDict／NamedTuple（いずれも関数形式）・ForwardRef は値オブジェ
 * クトとして実装する。注釈の評価（get_type_hints 等）と Protocol の
 * isinstance 意味論はエンジンに接続できないため未検証に倒す。
 * PEP 585 の組み込み型添字（list[int] 等）は収束R5 PY-REF是正でエンジンが
 * types.GenericAlias を生成するようになり、get_origin／get_args も接続した。
 * ただし get_args の戻り値に含まれる型値の表示はエンジン全般の表示規約
 * （「組み込み関数 int」等）に従う（CPython の <class 'int'> 表示との差異）。 */
import { PyAPI } from './engine.js';
import { analyzeCallableSubscript } from './callable-head.js';
import { registerStdlibModule, registerStdlibClass, makeNative as _makeNative } from './stdlib-registry.js';
import { I, BOOL, NONE, LIST, TUPLE, DICT, SET, UNK, unverifiedFn, unverifiedClassDef, unsupportedFn } from './impl-advanced-g8-common.js';
import { sliceIndices } from './impl-advanced-g4-common.js';

const { dictSet, dictGet, dictKeyId } = PyAPI;
const NONETYPE = { __type: 'NoneType' };
const isEllipsisVal = (v) => !!v && v.__ellipsis === true;
const isNoneTypeVal = (v) => v === NONETYPE || (!!v && v.__type === 'NoneType');
function normalizeArg(v) {
  if (PyAPI.isNone(v)) return NONETYPE;
  return v;
}
/* PYENGINE-TYPE-R30-02 是正（バッチ73）：Union／Optional の値の型は実
 * CPython では typing._UnionGenericAlias（_GenericAlias のサブクラス）で、
 * type(Union[int, str]).__name__ は '_UnionGenericAlias'。合併形の値は
 * 専用の限定名で作り、それ以外のエイリアス形は従来どおり _GenericAlias。
 * 照合側は両名を typing エイリアスとして受理する。 */
const TYPING_ALIAS_NATIVES = ['typing._GenericAlias', 'typing._UnionGenericAlias'];
function isUnionNative(v) { return !!v && TYPING_ALIAS_NATIVES.includes(v.__native) && v.data.kind === 'union'; }
function isAliasNative(v) { return !!v && TYPING_ALIAS_NATIVES.includes(v.__native); }
/* CONV-R7-PYREF：binop 用の被演算子判定（engine の isClassValue と同範囲を typing 側で再現） */
const UNION_TYPE_BUILTINS = ['int', 'float', 'str', 'bool', 'list', 'tuple', 'dict', 'set', 'range', 'type', 'object', 'frozenset', 'bytes', 'bytearray', 'complex', 'slice', 'memoryview', 'frozendict'];
function isUnionOperandForTyping(v) {
  if (!v || typeof v !== 'object') return false;
  if (isNoneTypeVal(v) || PyAPI.isNone(v)) return true;
  if (v.__union || v.__type || v.__class || v.__ncls) return true;
  if (v.__native === 'types.GenericAlias' || isAliasNative(v)) return true;
  /* バッチ88（F13-TYPE-01／02 是正）：BinaryIO／TextIO の _IOClass 値と
   * ParamSpec 実体も | の被演算子として有効（実 CPython 3.12.3 実測） */
  if (v.__native === 'typing._IOClass' || v.__native === 'typing.ParamSpec') return true;
  if (v.__builtin && UNION_TYPE_BUILTINS.includes(v.__builtin)) return true;
  return false;
}
/* バッチ91（PYENGINE-TYPE 是正）：_UnionGenericAlias.__or__／__ror__ と
 * TypeVar.__or__／ParamSpec.__or__ は非型の被演算子を検証しない（実
 * CPython 3.12.3 実測：Union[int, str] | 1 → typing.Union[int, str, 1]、
 * | 'x' → ForwardRef('x') 化、| ... → ...、T | 1 → typing.Union[~T, 1]）。
 * 検証を行うのは types.UnionType（クラス同士の |）側だけであり、そちらは
 * 従来どおり拒否を維持する。被演算子の正規化は次のとおり：
 * - 文字列は makeUnion 内で ForwardRef 化される（従来どおり）
 * - bool は正規化しない（バッチ92 CP0-4 裁定でバッチ91の int 化を撤廃：
 *   実 CPython 3.12.3 は分離プロセス実測で True／False を要素として保持
 *   する。同一プロセスで |1 と |True を作ると typing の等値キャッシュで
 *   先勝ち表示になるため、オラクルは分離プロセス測定のみを根拠とする）
 * - タプルは実物どおり TypeError（Union[arg, ...]: each arg must be a type）
 * - 未確定値は従来経路（未確定のまま）へ委ねるため対象外とする */
function unionOrOperand91(ctx, v) {
  return v;
}
function checkUnionOrOperand91(ctx, v) {
  if (PyAPI.isTuple(v)) ctx.err('TypeError', 'Union[arg, ...]: each arg must be a type. Got ' + ctx.repr(v) + '.', '');
}
/* バッチ83（TYPE-06）：CPython の _type_repr は引数リスト内のタプル値を
 * リスト表示へ変換する（Callable[[(int,), str], int] の repr は
 * [[int], str]、Literal[((1,), 2)] の repr は [1]）。適用箇所は実測で
 * 確認した Callable 先頭要素と Literal 引数のみ（Annotated のメタデータ
 * 等、タプル表示を保持する箇所には使わない） */
function typeReprArg(ctx, v) {
  if (PyAPI.isTuple(v)) return '[' + v.__tuple.map((x) => typeReprArg(ctx, x)).join(', ') + ']';
  return argRepr(ctx, v);
}
/* バッチ86（F11-TYPE-03 是正）：typing 定義クラスの値から _type_repr
 * 形（typing.X）を取り出す。該当しなければ null */
function typingClassTypeRepr(v) {
  if (v && v.__native === 'typing._SpecialForm' && v.data && typeof v.data.bareRepr === 'string') { const m = /^<class '(typing\.[A-Za-z_]\w*)'>$/.exec(v.data.bareRepr); if (m) return m[1]; }
  if (v && v.__native === 'typing._IOClass' && v.data && v.data.clsName) return 'typing.' + v.data.clsName;
  return null;
}
function literalReprArg(ctx, v) {
  if (PyAPI.isTuple(v)) return '[' + v.__tuple.map((x) => literalReprArg(ctx, x)).join(', ') + ']';
  /* バッチ85（F10-TYPE-05 是正）：Literal 内の特殊形式クラス
   * （Generic／Protocol）は実 CPython 3.12.3 では _type_repr で
   * typing.Generic／typing.Protocol と出す（<class ...> ではない） */
  if (v && (v.__ncls === 'typing.Generic' || v.__ncls === 'typing.Protocol')) return v.__ncls;
  /* バッチ86（F11-TYPE-03 是正）：Literal 内の typing 定義クラス
   * （Supports*／IO／BinaryIO／TextIO／Annotated 等）も _type_repr で出す */
  const tc = typingClassTypeRepr(v);
  if (tc) return tc;
  /* バッチ85 fin-verify（V3-3 是正）：Literal 引数内の通常クラスも
   * _type_repr（モジュール修飾名）で出す。従来は ctx.repr の
   * <class 'int'> 表記になり、特殊形式と混ぜた組合せ形で実物と乖離した */
  if (v && (v.__builtin || v.__type || v.__ncls || v.__class)) return argRepr(ctx, v);
  return ctx.repr(v);
}
/* バッチ85（F10-TYPE-03 是正）：Generic[...]／Protocol[...] 別名は
 * 型引数として無効（実 CPython 3.12.3： "typing.Generic[~T] is not
 * valid as type argument"）。Callable の引数位置は実物も受理する
 * ため、Callable 構築点には接続しない */
function checkNotGenericAliasArg(ctx, v) {
  if (v && v.__native === 'types.GenericAlias' && (v.data.typingOriginName === 'typing.Generic' || v.data.typingOriginName === 'typing.Protocol')) {
    ctx.err('TypeError', ctx.repr(v) + ' is not valid as type argument', '');
  }
}
/* バッチ87（F12-TYPE-02 是正）：Generic／Protocol 別名の判定（types.GenericAlias
 * 形と typing._GenericAlias 形の両形）。| の被演算子位置でも型引数として
 * 無効であるため、別名側の binop ハンドラでも検査する（従来はエンジン側
 * 経路でしか検査されず、相手が _GenericAlias の形で虚偽受理していた） */
function isGenericProtocolAlias(v) {
  if (!v || typeof v !== 'object') return false;
  if (v.__native === 'types.GenericAlias' && v.data && (v.data.typingOriginName === 'typing.Generic' || v.data.typingOriginName === 'typing.Protocol')) return true;
  if (isAliasNative(v) && v.data && v.data.origin && (v.data.origin.__ncls === 'typing.Generic' || v.data.origin.__ncls === 'typing.Protocol')) return true;
  return false;
}
function checkNotGenericAliasOperand(ctx, v) {
  if (isGenericProtocolAlias(v)) ctx.err('TypeError', ctx.repr(v) + ' is not valid as type argument', '');
}
function argRepr(ctx, v) {
  if (PyAPI.isNone(v) || isNoneTypeVal(v)) return 'NoneType';
  if (isEllipsisVal(v)) return '...';
  if (PyAPI.isList(v)) return '[' + v.__list.map((x) => argRepr(ctx, x)).join(', ') + ']';
  /* 型引数の repr は CPython の _type_repr に合わせる（エンジン全般の
   * 型値 repr「組み込み関数 int」等は typing の repr には持ち込まない） */
  if (v && v.__builtin) return v.__builtin;
  if (v && v.__type) return v.__type;
  if (v && v.__ncls) return v.__ncls;
  /* バッチ86（F11-TYPE-03 是正）：typing モジュール定義の通常クラス
   * （Supports* 群・Annotated・IO は _SpecialForm 値で bareRepr が
   * <class 'typing.X'>、TextIO／BinaryIO は _IOClass 値）は、単独表示
   * では <class 'typing.X'> が正しいが、型引数位置では実 CPython の
   * _type_repr がモジュール修飾名 typing.X を出す。従来は argRepr が
   * ctx.repr へ落ちて <class ...> 表記になっていた。Annotated の
   * メタデータ位置は repr() の文脈であり argRepr を通らないため
   * 影響しない（実物も <class ...> のまま） */
  const tcA = typingClassTypeRepr(v);
  if (tcA) return tcA;
  if (v && v.__class) return v.cname || ctx.repr(v);
  return ctx.repr(v);
}
/* バッチ88（F13-TYPE-04 是正）：Annotated のメタデータ位置は repr 文脈
 * であり、None／Ellipsis は型引数表示（NoneType／...）へ変換しない
 * （実 CPython 3.12.3：Annotated[int, None]／[int, Ellipsis]／
 * [int, [None]]）。リスト要素も同じ repr 文脈で再帰する */
function metaRepr(ctx, v) {
  if (PyAPI.isNone(v)) return 'None';
  if (isEllipsisVal(v)) return 'Ellipsis';
  if (PyAPI.isList(v)) return '[' + v.__list.map((x) => metaRepr(ctx, x)).join(', ') + ']';
  return (typingClassTypeRepr(v) || (v && (v.__builtin || v.__type || v.__ncls || v.__class))) ? ctx.repr(v) : argRepr(ctx, v);
}
function argsEqual(ctx, a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (x === y) continue;
    if (isNoneTypeVal(x) && isNoneTypeVal(y)) continue;
    if (ctx.eq(x, y) !== true) return false;
  }
  return true;
}
function aliasHash(ctx, origin, args, sortIds = false) {
  const ids = args.map((a) => dictKeyId(isNoneTypeVal(a) ? NONETYPE : a));
  if (ids.some((x) => x === null)) return null;
  if (sortIds) ids.sort(); // CONV-R6-PYREF：合併の等価が集合等価になったため、キー ID も順序不感にする
  return 'alias:' + ctx.repr(origin) + ':' + ids.join(',');
}

/* ---------- generic alias（typing._GenericAlias） ---------- */
function unionRepr(ctx, args) {
  const hasNone = args.some((a) => isNoneTypeVal(a));
  if (hasNone && args.length === 2) {
    const other = args.find((a) => !isNoneTypeVal(a));
    return 'typing.Optional[' + argRepr(ctx, other) + ']';
  }
  return 'typing.Union[' + args.map((a) => argRepr(ctx, a)).join(', ') + ']';
}
/* バッチ77 是正（PYENGINE-TYPE F2-C1、統括裁定で欠陥化）：ClassVar／
 * Final の配置検証。実 CPython 3.12.3 実測で確定した規則：typing の
 * 型引数として ClassVar[...]／Final[...] 別名（および裸の ClassVar／
 * Final 形式）を使うと TypeError（"... is not valid as type
 * argument"）。検証がかかるのは typing 側の構築点のみで、次は実物も
 * 受理するため検証しない：Annotated の第1引数そのものとメタデータ、
 * Callable の引数リストの直接要素、Literal の引数、PEP 585
 * （types.GenericAlias）の引数、collections.abc 側の引数、IO の引数。
 * Annotated の第1引数が裸の ClassVar／Final の場合は、その Annotated
 * 自体が型引数として無効になる（実測：List[Annotated[ClassVar, 5]]
 * は TypeError、List[Annotated[ClassVar[int], 5]] は受理） */
function checkTypeArgNotClassVarFinal(ctx, v) {
  let bad = null;
  if (v && v.__native === 'typing._SpecialForm' && (v.data.form === 'ClassVar' || v.data.form === 'Final')) bad = 'Plain typing.' + v.data.form + ' is not valid as type argument';
  else if (isAliasNative(v) && v.data.kind === 'special' && v.data.origin && v.data.origin.__native === 'typing._SpecialForm' && (v.data.origin.data.form === 'ClassVar' || v.data.origin.data.form === 'Final')) bad = ctx.repr(v) + ' is not valid as type argument';
  else if (isAliasNative(v) && v.data.kind === 'annotated' && v.data.args && v.data.args[0] && v.data.args[0].__native === 'typing._SpecialForm' && (v.data.args[0].data.form === 'ClassVar' || v.data.args[0].data.form === 'Final')) bad = ctx.repr(v) + ' is not valid as type argument';
  if (bad) ctx.err('TypeError', bad, '');
}
/* バッチ89（F14 TYPE-01／CP0-4 是正）：IO 家族（BinaryIO／TextIO／IO）は
 * 実 CPython 3.12.3 では実クラス（type）であり、| では types.UnionType
 * （| 形式表示）になる。従来は全て makeUnion（typing.Union[...] 形式の
 * _UnionGenericAlias）へ寄せていたため、IO 家族を含む6セルで表示が
 * 実物と乖離していた。是正範囲は「IO 家族×クラス様被演算子（実クラス／
 * 組み込みクラス／GenericAlias／IO 家族／Supports* プロトコルクラス／
 * None）」に限る。TypeVar／ParamSpec／Hashable／Callable／既存の
 * _UnionGenericAlias が絡む形は実物でも Union 形式であり従来どおり
 * （候補存続範囲は変更しない）。Union[...] 添字形も従来どおり */
const SUPPORTS89 = ['SupportsAbs', 'SupportsBytes', 'SupportsComplex', 'SupportsFloat', 'SupportsIndex', 'SupportsInt', 'SupportsRound'];
function isIOFam89(v) {
  if (!v || typeof v !== 'object') return false;
  if (v.__native === 'typing._IOClass') return true;
  if (v.__native === 'typing._SpecialForm' && v.data && v.data.form === 'IO' && !v.data.aliasOriginName) return true;
  if (v.__ncls === 'typing.IO' || v.__ncls === 'typing.BinaryIO' || v.__ncls === 'typing.TextIO') return true;
  return false;
}
function isUnionTypeOperand89(v) {
  if (!v || typeof v !== 'object') return false;
  if (isIOFam89(v)) return true;
  if (v.__union || v.__type || v.__class || v.__ncls) return true;
  if (typeof v.__builtin === 'string') return true; /* 組み込みクラス値（int／str 等）。呼び出し側の otherOk ゲートで被演算子適格は確認済み */
  if (v.__native === 'types.GenericAlias') return true;
  if (PyAPI.isNone(v)) return true;
  if (v.__native === 'typing._SpecialForm' && v.data && SUPPORTS89.includes(v.data.form)) return true;
  if (isAliasNative(v) && v.data && v.data.kind === 'special' && v.data.origin && v.data.origin.__native === 'typing._SpecialForm' && SUPPORTS89.includes(v.data.origin.data.form)) return true;
  return false;
}
function tryUnionType89(ctx, a, b) {
  if (!isIOFam89(a) && !isIOFam89(b)) return null;
  if (!isUnionTypeOperand89(a) || !isUnionTypeOperand89(b)) return null;
  const elems = [];
  const push = (v) => {
    const cand = PyAPI.isNone(v) ? NONETYPE : v;
    const parts = cand && cand.__union ? cand.__union : [cand];
    for (const p of parts) {
      const pp = PyAPI.isNone(p) ? NONETYPE : p;
      if (!elems.some((e) => e === pp || ctx.eq(e, pp) === true)) elems.push(pp);
    }
  };
  push(a); push(b);
  if (!elems.length) return null;
  if (elems.length === 1) return elems[0];
  return { __union: elems };
}
function makeUnion(ctx, rawArgs, subscriptUnion90) {
  for (const a of rawArgs) checkTypeArgNotClassVarFinal(ctx, a); // バッチ77 F2-C1：Union／Optional の要素検証
  /* バッチ90（F15 TYPE 是正）：由来フラグ。Union[...]／Optional[...] 添字で
   * 作られた合併エイリアスは実物でも真正の _UnionGenericAlias であり、
   * 後続の | でも Union 形式を保つ。一方、クラス様同士の | の副産物として
   * makeUnion で作られた別名（SupportsAbs | int 等、TYPE-01 候補範囲）は
   * 実物では types.UnionType であり、後続の | は UnionType 形式が正しい。
   * 由来は要素に真正別名を含む場合も伝播させる */
  const flag90 = !!subscriptUnion90 || rawArgs.some((a) => isUnionNative(a) && a.data && a.data.subscriptUnion90);
  let args = [];
  for (const a of rawArgs) {
    if (isUnionNative(a)) args.push(...a.data.args);
    else if (a && a.__union) args.push(...a.__union.map(normalizeArg));
    else if (typeof a === 'string') args.push(makeForwardRef(ctx, a));
    else args.push(normalizeArg(a));
  }
  const deduped = [];
  for (const a of args) if (!deduped.some((x) => x === a || (isNoneTypeVal(x) && isNoneTypeVal(a)) || ctx.eq(x, a) === true)) deduped.push(a);
  if (!deduped.length) ctx.err('TypeError', 'Union[arg, ...]: at least one argument is required', '');
  if (deduped.length === 1) return deduped[0];
  /* PYENGINE-TYPE-R32-06 是正（バッチ75）：表示・等価・__args__ は従来どおり
   * 正規化後の args で決めるが、同一性（is）は実 CPython 3.12.3 の typing
   * キャッシュどおり「書かれたままの引数列」で決まるため、平坦化・重複
   * 除去前の列を rawArgs として併記する（エンジン側 aliasIdentKey が使う） */
  return ctx.native('typing._UnionGenericAlias', { kind: 'union', origin: null, args: deduped, rawArgs: rawArgs.slice(), reprStr: unionRepr(ctx, deduped), ...(flag90 ? { subscriptUnion90: true } : {}) });
}
function makeAlias(ctx, kind, origin, args, reprStr, rawArgs, extra) {
  /* PYENGINE-TYPE-R32-06 是正（バッチ75）：rawArgs は同一性照合専用の
   * 「書かれたままの引数列」（Literal の平坦化・Annotated の入れ子平坦化
   * の前）。省略時は args と同じ（正規化が同一性に影響しない形式） */
  return ctx.native('typing._GenericAlias', { kind, origin, args, rawArgs: rawArgs || args, reprStr, ...(extra || {}) });
}
/* CONV-R6-PYREF：__parameters__ の収集（実 CPython 3.12.3 実走で確認した意味論）。
 * 型変数を引数から出現順に重複なく集める。Annotated は第1引数だけを走査し、
 * メタデータ側の型変数は集めない。Literal は全引数を走査する。 */
function collectTypeParams(v, out) {
  if (!v || typeof v !== 'object') return;
  if (v.__native === 'typing.TypeVar' || v.__native === 'typing.ParamSpec' || v.__native === 'typing.TypeVarTuple') {
    if (!out.some((x) => x === v || (x.__native === v.__native && x.data && v.data && x.data.name !== undefined && x.data.name === v.data.name))) out.push(v);
    return;
  }
  if (v.__native === 'types.GenericAlias') { for (const p of v.data.params || []) collectTypeParams(p, out); return; }
  if (isAliasNative(v)) {
    const args = v.data.kind === 'annotated' ? [v.data.args[0]] : (v.data.args || []);
    for (const p of args) collectTypeParams(p, out);
    return;
  }
  if (v.__union) { for (const p of v.__union) collectTypeParams(p, out); return; }
  if (Array.isArray(v.__tuple)) { for (const p of v.__tuple) collectTypeParams(p, out); return; }
  if (Array.isArray(v.__list)) { for (const p of v.__list) collectTypeParams(p, out); return; }
}
/* CONV-R6-PYREF：合併の集合等価（順序不感・重複不感） */
function unionArgsEqual(ctx, a, b) {
  const dedup = (arr) => { const out = []; for (const x of arr || []) if (!out.some((y) => ctx.eq(x, y) === true)) out.push(x); return out; };
  const da = dedup(a), db = dedup(b);
  return da.length === db.length && da.every((x) => db.some((y) => ctx.eq(x, y) === true));
}
const genericAliasDef = {
  typeName: '_GenericAlias',
  /* PYENGINE-TYPE-R32-03 是正（バッチ75）：別名値の実クラスは形式ごとに
   * 異なる（実 CPython 3.12.3 実測：Annotated[...] は _AnnotatedAlias、
   * Literal[...] は _LiteralGenericAlias、Callable[...] は
   * _CallableGenericAlias、その他は _GenericAlias、合併形は専用登録の
   * _UnionGenericAlias）。従来は全形式が _GenericAlias に一律化され、
   * type(...) の __name__／__qualname__／repr が実物とずれていた */
  instanceClass: (self) => self.data.kind === 'annotated' ? 'typing._AnnotatedAlias'
    : self.data.kind === 'literal' ? 'typing._LiteralGenericAlias'
    : self.data.kind === 'callable' ? 'typing._CallableGenericAlias'
    : self.data.kind === 'union' ? 'typing._UnionGenericAlias'
    : 'typing._GenericAlias',
  // 収束R5 PY-REF是正：__origin__／__args__／__parameters__ 属性が無く、
  // Literal[1, 'a'].__args__ 等が虚偽の AttributeError になっていた。
  attrs: {
    /* PYENGINE-TYPE-F1-02 是正（バッチ76）：パラメータ化別名の __name__／
     * __qualname__ は実 CPython 3.12.3 では生成に使われた形式名へ委譲
     * される（List[int].__name__ == 'List'、Union[int, str].__name__ ==
     * 'Union'、Optional[int].__name__ == 'Optional'、Annotated／Literal／
     * Callable／ClassVar 等も同様に全形式で実測）。形式名は reprStr の
     * 接頭辞（typing.<形式>[…]、TypeAliasType 形は <名前>[…]）そのもの。
     * 従来は属性自体が無く虚偽の AttributeError／hasattr False だった */
    __name__: (ctx, self) => { const m = /^(?:typing\.)?([A-Za-z_]\w*)\[/.exec(self.data.reprStr || ''); return m ? m[1] : ctx.err('AttributeError', "'" + (self.__native || 'typing._GenericAlias') + "' オブジェクトには属性 '__name__' はありません", ''); },
    __qualname__: (ctx, self) => { const m = /^(?:typing\.)?([A-Za-z_]\w*)\[/.exec(self.data.reprStr || ''); return m ? m[1] : ctx.err('AttributeError', "'" + (self.__native || 'typing._GenericAlias') + "' オブジェクトには属性 '__qualname__' はありません", ''); },
    __origin__: (ctx, self) => {
      /* PYENGINE-TYPE-R31-02 是正（バッチ74）：合併形の __origin__ は実
       * CPython 3.12.3 では typing.Union そのもの（__origin__ is Union が
       * True）。従来は origin=null のプレースホルダを None として返して
       * いた。get_origin の合併分岐（formValues.Union を返す）と対にする */
      if (self.data.kind === 'union') return formValues.Union;
      // CONV-R6-PYREF 是正：Annotated の __origin__ は第1引数そのもの
      // （Annotated[int, 5].__origin__ is int）。従来は Annotated 形式自体を返していた。
      if (self.data.kind === 'annotated') return self.data.args[0];
      return (self.data.origin === null || self.data.origin === undefined ? NONE : self.data.origin);
    },
    __args__: (ctx, self) => {
      /* PYENGINE-TYPE-R31-03 是正（バッチ74）：Annotated の __args__ は実
       * CPython 3.12.3 では基底型のみ（メタデータは __metadata__ 側）。
       * 従来は data.args 全体（メタデータ込み）を返していた。なお
       * typing.get_args は実物でもメタデータ込みを返すため変更しない */
      if (self.data.kind === 'annotated') return TUPLE(self.data.args.slice(0, 1));
      /* PYENGINE-TYPE-R32-02 是正（バッチ75）：Callable の __args__ は実
       * CPython 3.12.3 では引数リストを平坦化した列＋戻り値型（
       * Callable[[int], str].__args__ == (int, str)）。従来は get_args と
       * 同じ「リストの包みを保持する形」を返していた。get_args は実物で
       * も包みを保持するため、変更は __args__ だけに限る。Ellipsis 形・
       * ParamSpec／Concatenate 形は包みが無いため従来どおり */
      /* バッチ81 是正（TYPE-ND-2）：タプル包みリスト先頭形の __args__ は
       * 実 CPython 3.12.3 では平坦化せずリストのまま返す
       * （Callable[([int, str],), int].__args__ == ([int, str], int)） */
      if (self.data.kind === 'callable' && self.data.tupleListHead) return TUPLE(self.data.args.slice());
      if (self.data.kind === 'callable' && PyAPI.isList(self.data.args[0])) return TUPLE([...self.data.args[0].__list.map(normalizeArg), self.data.args[1]]);
      return TUPLE(self.data.args.slice());
    },
    __metadata__: (ctx, self) => {
      // CONV-R6-PYREF 是正：__metadata__ は Annotated にだけ実在する属性で、
      // 従来は全形式で欠落していた。
      if (self.data.kind === 'annotated') return TUPLE(self.data.args.slice(1));
      /* PYENGINE-TYPE-R31-02 付随是正（バッチ74、監査の参考観察）：合併形で
       * のエラー文面の対象名は実物のクラス名 typing._UnionGenericAlias に
       * 合わせる（従来は _GenericAlias と一律表記だった） */
      return ctx.err('AttributeError', "'" + (self.__native || 'typing._GenericAlias') + "' オブジェクトには属性 '__metadata__' はありません", '');
    },
    __parameters__: (ctx, self) => {
      // CONV-R6-PYREF 是正：従来は常に空タプルのスタブだった。実 CPython
      // どおり引数から型変数を収集する（Annotated は第1引数のみ走査）。
      const out = [];
      const src = self.data.kind === 'annotated' ? [self.data.args[0]] : (self.data.args || []);
      for (const a of src) collectTypeParams(a, out);
      return TUPLE(out);
    },
  },
  binop: (ctx, self, op, other, reflected) => {
    // CONV-R7-PYREF 是正：typing のエイリアス値も | の被演算子になれる（実
    // CPython 3.12.3 実走）。Annotated 等との混成は typing.Union 形式
    // （makeUnion）で作る。型でない相手は対象外。
    if (op !== '|') return ctx.NOT_HANDLED;
    /* バッチ90（F15 TYPE 是正）：真正の合併エイリアス（Union[...]／Optional[...]
     * 添字由来、または TypeVar／ParamSpec／Hashable 等の typing 構成要素を
     * 含む別名）の __or__／__ror__ は実 CPython 3.12.3 では相手が素のクラス・
     * GenericAlias・UnionType 等でも常に typing.Union[...] 形式を返す
     * （実測：Union[int,str] | bytes、bytes | Union[int,str]、T | BinaryIO |
     * int、Hashable | int | str 等は全て _UnionGenericAlias）。従来は相手が
     * 別名でない場合にエンジン側の UnionType 経路へ委ねていたため、別名×
     * クラスの混合連鎖で repr／型名が | 形式に化けていた。一方、クラス様
     * 同士の | の副産物の別名（SupportsAbs | int 等、TYPE-01 候補範囲の
     * 単発形）は実物では types.UnionType であり、候補範囲は保持するため
     * 従来どおりエンジン側へ委ねる（(SupportsAbs | int) | str は実物も
     * | 形式）。判定は由来フラグと要素の typing 構成性で行う */
    if (self.data.kind === 'union' && !isAliasNative(other)) {
      const constructElem90 = (e) => !!e && (e.__native === 'typing.TypeVar' || e.__native === 'typing.ParamSpec' || e.__native === 'typing.TypeVarTuple' || e.__native === 'typing.ForwardRef' || isAliasNative(e)
        || (e.__native === 'typing._SpecialForm' && e.data && e.data.aliasOriginName));
      if (!self.data.subscriptUnion90 && !(self.data.args || []).some(constructElem90)) return ctx.NOT_HANDLED;
      /* バッチ91（PYENGINE-TYPE 是正）：真正の _UnionGenericAlias の
       * __or__／__ror__ は非型の被演算子を検証しないため、型でない相手も
       * そのまま要素として合併する（従来は otherOk90 の型検証で虚偽拒否
       * していた）。未確定値だけは従来経路へ委ねる */
      if (other && other.__unk) return ctx.NOT_HANDLED;
      checkUnionOrOperand91(ctx, other);
      checkNotGenericAliasOperand(ctx, self);
      checkNotGenericAliasOperand(ctx, other);
      const otherN91 = unionOrOperand91(ctx, other);
      return makeUnion(ctx, reflected ? [otherN91, self] : [self, otherN91]);
    }
    /* バッチ92（F17-TYPE-01 是正）：_GenericAlias.__or__／__ror__ も
     * _UnionGenericAlias／TypeVar／ParamSpec と同じく非型の被演算子を
     * 検証しない（実 CPython 3.12.3 実測：List[int] | 1、
     * Dict[int, str] | Ellipsis、Annotated[int, 1] | 'x'、
     * Callable[P, int] | 1、1 | List[int] は全て受理され typing.Union
     * を構築する）。バッチ91是正の3箇所に本経路が含まれていなかった
     * 同根の残存。未確定値だけは従来経路へ委ねる */
    if (!(other && other.__unk)) {
      checkUnionOrOperand91(ctx, other);
      checkNotGenericAliasOperand(ctx, self);
      checkNotGenericAliasOperand(ctx, other);
      const otherN92 = unionOrOperand91(ctx, other);
      return makeUnion(ctx, reflected ? [otherN92, self] : [self, otherN92]);
    }
    return ctx.NOT_HANDLED;
  },
  call: (ctx, self, args) => {
    // CONV-R6-PYREF 是正：Annotated の呼び出しは第1引数（元の型）へ委譲される
    // （Annotated[int, 5]('42') == 42）。Literal／Union は実物でも TypeError。
    if (self.data.kind === 'annotated') return ctx.call(self.data.args[0], args);
    if (self.data.kind === 'literal') return ctx.err('TypeError', 'Cannot instantiate typing.Literal', '');
    if (self.data.kind === 'union') return ctx.err('TypeError', 'Cannot instantiate typing.Union', '');
    // CONV-R6-PYREF 是正（定数スイープのゼロ引数探査で発見）：collections の
    // 具象クラスへのエイリアスの添字形（Deque／DefaultDict／Counter／
    // OrderedDict／ChainMap）は、実 CPython では元のクラスのコンストラクタ
    // へ委譲される（typing.Deque[int]() == deque()）。従来は一律 TypeError。
    const og = self.data.origin;
    if (self.data.kind === 'generic' && og && og.__ncls && og.__ncls.startsWith('collections.') && !og.__ncls.startsWith('collections.abc.')) return ctx.call(og, args);
    // CONV-R8-PYENGINE 是正（裁定 (3)）：typing.IO[...] の呼び出しは実
    // CPython では IO のインスタンスを返す（_GenericAlias が元の型へ委譲）
    if (self.data.kind === 'special' && og && og.__native === 'typing._SpecialForm' && og.data && og.data.form === 'IO') return ctx.native('typing.IO', {});
    return ctx.err('TypeError', "'" + ctx.typeName(self) + "' オブジェクトは呼び出しできません", '');
  },
  repr: (ctx, self) => self.data.reprStr,
  str: (ctx, self) => self.data.reprStr,
  eq: (ctx, self, other) => {
    // CONV-R6-PYREF 是正：合併（Union）の等価は実 CPython どおり順序不感の
    // 集合等価で、エンジン側の合併型（X | Y）とも相互に等しい。従来は
    // 順序どおりの argsEqual で Union[str, int] == Union[int, str] が False だった。
    if (self.data.kind === 'union') {
      const otherElems = isAliasNative(other) && other.data.kind === 'union' ? other.data.args : (other && other.__union ? other.__union : null);
      if (!otherElems) return false;
      return unionArgsEqual(ctx, self.data.args, otherElems);
    }
    if (!isAliasNative(other)) return null;
    if (self.data.kind !== other.data.kind) return false;
    /* バッチ81 是正（TYPE-ND-2）：タプル包みリスト先頭形は get_args が
     * 通常リスト形と一致しても実物では == False（__args__ の形が違う） */
    if (!!self.data.tupleListHead !== !!other.data.tupleListHead) return false;
    if (ctx.eq(self.data.origin, other.data.origin) !== true && self.data.origin !== other.data.origin) return false;
    return argsEqual(ctx, self.data.args, other.data.args);
  },
  hash: (ctx, self) => aliasHash(ctx, self.data.kind === 'union' ? 'typing.Union' : self.data.origin, self.data.args, self.data.kind === 'union'),
};
registerStdlibClass('typing._GenericAlias', genericAliasDef);
/* PYENGINE-TYPE-R30-02 是正（バッチ73）：合併形専用の型 _UnionGenericAlias
 * を _GenericAlias のサブクラスとして登録する（実 CPython 3.12.3 実測：
 * type(Union[int, str]).__name__ == '_UnionGenericAlias'、
 * isinstance(Union[int, str], typing._GenericAlias) は True）。
 * 振る舞い（attrs／binop／call／eq／hash）は _GenericAlias と同一。 */
registerStdlibClass('typing._UnionGenericAlias', Object.assign({}, genericAliasDef, {
  typeName: '_UnionGenericAlias',
  parents: ['typing._GenericAlias'],
}));
/* PYENGINE-TYPE-R32-03 是正（バッチ75）：Annotated／Literal／Callable 別名
 * 専用の型を _UnionGenericAlias と同じ作法で _GenericAlias のサブクラス
 * として登録する（実 CPython 3.12.3 実測：type(Annotated[int, 5]).__name__
 * == '_AnnotatedAlias' 等）。別名値自体の __native は従来どおり
 * typing._GenericAlias のままで、実クラスは def.instanceClass が返す。
 * 登録は type(...) 値の __name__／__qualname__／repr を実名で届けるため */
registerStdlibClass('typing._AnnotatedAlias', Object.assign({}, genericAliasDef, {
  typeName: '_AnnotatedAlias',
  parents: ['typing._GenericAlias'],
}));
registerStdlibClass('typing._LiteralGenericAlias', Object.assign({}, genericAliasDef, {
  typeName: '_LiteralGenericAlias',
  parents: ['typing._GenericAlias'],
}));
registerStdlibClass('typing._CallableGenericAlias', Object.assign({}, genericAliasDef, {
  typeName: '_CallableGenericAlias',
  parents: ['typing._GenericAlias'],
}));

/* ---------- ForwardRef ---------- */
function makeForwardRef(ctx, arg) {
  return ctx.native('typing.ForwardRef', { arg });
}
const forwardRefDef = {
  typeName: 'ForwardRef',
  construct: (ctx, args, kwargs) => {
    const arg = args[0];
    if (typeof arg !== 'string') ctx.err('TypeError', 'Forward reference must be a string -- got ' + ctx.repr(arg), '');
    return makeForwardRef(ctx, arg);
  },
  attrs: {
    __forward_arg__: (ctx, self) => self.data.arg,
    __forward_evaluated__: () => BOOL(false),
    __forward_module__: () => NONE,
  },
  repr: (ctx, self) => 'ForwardRef(' + ctx.repr(self.data.arg) + ')',
  eq: (ctx, self, other) => (other && other.__native === 'typing.ForwardRef') ? self.data.arg === other.data.arg : null,
  hash: (ctx, self) => 's:' + self.data.arg,
};
registerStdlibClass('typing.ForwardRef', forwardRefDef);

/* ---------- 特殊形式（typing._SpecialForm） ---------- */
const FORM_DEFS = {
  Any: {}, Never: {}, NoReturn: {}, Self: {}, LiteralString: {}, TypeAlias: {},
  NoDefault: {}, NoExtraItems: {},
  Union: { getitem: 'union' }, Optional: { getitem: 'optional' },
  Annotated: { getitem: 'annotated', bareRepr: "<class 'typing.Annotated'>" },
  ClassVar: { getitem: 'single' }, Final: { getitem: 'single' },
  Literal: { getitem: 'literal' }, Callable: { getitem: 'callable' },
  Concatenate: { getitem: 'multi' }, TypeGuard: { getitem: 'single' },
  TypeIs: { getitem: 'single' }, ReadOnly: { getitem: 'single' },
  Required: { getitem: 'single' }, NotRequired: { getitem: 'single' },
  Unpack: { getitem: 'single' }, TypeForm: { getitem: 'single' },
};
const ALIAS_DEFS = {
  List: 'list', Dict: 'dict', Set: 'set', FrozenSet: 'frozenset', Tuple: 'tuple', Type: 'type',
  Deque: 'collections.deque', DefaultDict: 'collections.defaultdict', Counter: 'collections.Counter',
  OrderedDict: 'collections.OrderedDict', ChainMap: 'collections.ChainMap',
  Iterable: 'collections.abc.Iterable', Iterator: 'collections.abc.Iterator',
  Collection: 'collections.abc.Collection', Mapping: 'collections.abc.Mapping',
  MutableMapping: 'collections.abc.MutableMapping', Sequence: 'collections.abc.Sequence',
  MutableSequence: 'collections.abc.MutableSequence', AbstractSet: 'collections.abc.Set',
  MutableSet: 'collections.abc.MutableSet', Container: 'collections.abc.Container',
  Reversible: 'collections.abc.Reversible', Generator: 'collections.abc.Generator',
  AsyncIterable: 'collections.abc.AsyncIterable', AsyncIterator: 'collections.abc.AsyncIterator',
  AsyncGenerator: 'collections.abc.AsyncGenerator', Awaitable: 'collections.abc.Awaitable',
  Coroutine: 'collections.abc.Coroutine', MappingView: 'collections.abc.MappingView',
  KeysView: 'collections.abc.KeysView', ItemsView: 'collections.abc.ItemsView',
  ValuesView: 'collections.abc.ValuesView', ByteString: 'collections.abc.ByteString',
  ContextManager: 'contextlib.AbstractContextManager',
  AsyncContextManager: 'contextlib.AbstractAsyncContextManager',
  Pattern: 're.Pattern', Match: 're.Match',
};
const NONGENERIC = { Hashable: 'collections.abc.Hashable', Sized: 'collections.abc.Sized' };
/* バッチ79 是正（PYENGINE-TYPE F4-TYPE-02）：typing 総称別名の要素数。
 * 実 CPython 3.12.3 で全別名を実測した期待要素数（Tuple は可変長のため
 * 対象外、ByteString は非総称としてバッチ80 で nongeneric 機構側へ
 * 是正済み）。過不足は実物どおり
 * "Too many/too few arguments for typing.<形式>; actual N, expected M"
 * の TypeError にする。PEP 585 側（types.GenericAlias）と
 * collections.abc 側は実物も検証しないため変更しない */
const ALIAS_ARITY = {
  List: 1, Dict: 2, Set: 1, FrozenSet: 1, Type: 1,
  Deque: 1, DefaultDict: 2, Counter: 1, OrderedDict: 2, ChainMap: 2,
  Iterable: 1, Iterator: 1, Collection: 1, Mapping: 2, MutableMapping: 2,
  Sequence: 1, MutableSequence: 1, AbstractSet: 1, MutableSet: 1,
  Container: 1, Reversible: 1, Generator: 3, AsyncIterable: 1,
  AsyncIterator: 1, AsyncGenerator: 2, Awaitable: 1, Coroutine: 3,
  MappingView: 1, KeysView: 1, ItemsView: 2, ValuesView: 1,
  ContextManager: 1, AsyncContextManager: 1, Pattern: 1, Match: 1,
};
const SUPPORTS = ['SupportsAbs', 'SupportsBytes', 'SupportsComplex', 'SupportsFloat', 'SupportsIndex', 'SupportsInt', 'SupportsRound'];

const formValues = {};
function originValue(ctx, originName) {
  if (['list', 'dict', 'set', 'frozenset', 'tuple', 'type'].includes(originName)) return { __builtin: originName };
  return ctx.ncls(originName);
}
function makeForm(name, extra) {
  return _makeNative('typing._SpecialForm', { form: name, ...(extra || {}) });
}
const specialFormDef = {
  typeName: '_SpecialForm',
  /* PYENGINE-TYPE-R32-01 是正（バッチ75）：特殊形式値の実クラスは形式ごと
   * に異なる（実 CPython 3.12.3 で全形式を実測）。従来は全形式が
   * typing._SpecialForm に一律化されていた。内訳：ジェネリック別名形
   * （List 等）は _SpecialGenericAlias（Tuple は _TupleType、ByteString
   * は _DeprecatedGenericAlias）、Supports* プロトコルクラスは
   * _ProtocolMeta、Any は _AnyMeta、Annotated と IO はクラスそのもの
   * なので type、Literal は _LiteralSpecialForm、Callable は
   * _CallableType、それ以外の特殊形式は _SpecialForm */
  instanceClass: (self) => {
    if (self.data.aliasOriginName) {
      if (self.data.form === 'Tuple') return 'typing._TupleType';
      if (self.data.form === 'ByteString') return 'typing._DeprecatedGenericAlias';
      return 'typing._SpecialGenericAlias';
    }
    if (self.data.protocolClass) return 'typing._ProtocolMeta';
    if (self.data.form === 'Any') return 'typing._AnyMeta';
    if (self.data.form === 'Annotated' || self.data.form === 'IO') return { __type: 'type' };
    if (self.data.form === 'Literal') return 'typing._LiteralSpecialForm';
    if (self.data.form === 'Callable') return 'typing._CallableType';
    return 'typing._SpecialForm';
  },
  /* PYENGINE-TYPE-R32-05 是正（バッチ75）：特殊形式・別名形の __name__／
   * __qualname__ は実 CPython 3.12.3 では形式名そのもの（Union.__name__
   * == 'Union'、typing.List.__name__ == 'List' 等、全形式で実測）。
   * 従来は属性自体が無く、虚偽の AttributeError／hasattr False だった。
   * Union[...].__origin__（Union 値そのもの）の __name__ もここで届く */
  attrs: {
    __name__: (ctx, self) => self.data.form,
    __qualname__: (ctx, self) => self.data.form,
  },
  call: (ctx, self, args) => {
    // CONV-R8-PYENGINE 是正（引き継ぎ裁定 (3)）：typing.IO は実 CPython
    // ではクラスで、引数なしで構築できる（従来は「呼び出しできません」の
    // 虚偽原因 TypeError だった）。不透明なインスタンスを返す
    if (self.data.form === 'IO' && !self.data.aliasOriginName) return ctx.native('typing.IO', {});
    // CONV-R7-PYREF 是正：裸のエイリアスの呼び出し（実 CPython 3.12.3 で
    // 全エイリアスを実走照合）。collections の具象クラスへのエイリアス
    // （Deque／DefaultDict／Counter／OrderedDict／ChainMap）は元の
    // コンストラクタへ委譲される。組み込み型への特殊エイリアス
    // （List／Dict／Set／FrozenSet／Tuple／Type）は実物どおり
    // 「Type X cannot be instantiated; use x() instead」の TypeError。
    // それ以外（abc 系・Pattern／Match・特殊形式そのもの）も TypeError。
    const originName = self.data.aliasOriginName;
    if (originName && ['list', 'dict', 'set', 'frozenset', 'tuple', 'type'].includes(originName)) {
      return ctx.err('TypeError', 'Type ' + self.data.form + ' cannot be instantiated; use ' + originName + '() instead', '');
    }
    if (originName && originName.startsWith('collections.') && !originName.startsWith('collections.abc.')) {
      return ctx.call(originValue(ctx, originName), args);
    }
    return ctx.err('TypeError', "'" + (self.data.bareRepr || ('typing.' + self.data.form)) + "' オブジェクトは呼び出しできません", '');
  },
  repr: (ctx, self) => self.data.bareRepr || ('typing.' + self.data.form),
  str: (ctx, self) => self.data.bareRepr || ('typing.' + self.data.form),
  /* バッチ87（F12-TYPE-01 是正）：特殊形式・定義オブジェクトの | 受理経路
   * （実 CPython の _SpecialForm.__or__ 等に相当）。従来は受理経路が無く
   * Supports 群・Any／NoReturn／Self／Never・裸 Annotated・Hashable／
   * Pattern／Match／IO／BinaryIO が一律に虚偽拒否されていた。実物どおり
   * 「Plain typing.X is not valid as type argument」になる形式は拒否する
   * （Literal／ClassVar／Final／Union／Optional／Concatenate／TypeGuard／
   * Required／NotRequired／Unpack／TypeIs／ReadOnly、CPython 3.12.3 実測） */
  binop: (ctx, self, op, other, reflected) => {
    if (op !== '|') return ctx.NOT_HANDLED;
    const PLAIN_BAD = ['Literal', 'ClassVar', 'Final', 'Union', 'Optional', 'Concatenate', 'TypeGuard', 'TypeIs', 'ReadOnly', 'Required', 'NotRequired', 'Unpack'];
    if (!self.data.aliasOriginName && PLAIN_BAD.includes(self.data.form)) ctx.err('TypeError', 'Plain typing.' + self.data.form + ' is not valid as type argument', '');
    const otherOk = isUnionOperandForTyping(other) || isAliasNative(other)
      || (other && (other.__native === 'typing._SpecialForm' || other.__native === 'typing.TypeVar' || other.__native === 'typing.ParamSpec' || other.__native === 'typing.TypeVarTuple' || other.__native === 'typing._IOClass'));
    /* バッチ92（F17-TYPE-01 是正）：_SpecialForm.__or__／__ror__ も非型の
     * 被演算子を検証しない（実 CPython 3.12.3 実測：Hashable | 1、
     * List | 1、1 | Hashable は全て受理）。未確定値だけは従来経路へ */
    /* バッチ93（F18-TYPE-01 是正）：アプリが _SpecialForm で表現しつつ実
     * CPython では実クラスである形（IO＝type、Any＝_AnyMeta、裸
     * Annotated＝type、Supports*＝_ProtocolMeta）は type 系の __or__ で
     * あり、非型被演算子を TypeError で拒否する（分離プロセス実測：
     * typing.IO|1 → TypeError unsupported operand type(s) for |:
     * 'type' and 'int' 等、24形）。真の _SpecialForm／別名形の受理は
     * バッチ92の是正どおり維持する */
    const classRep93 = !self.data.aliasOriginName && (self.data.protocolClass || self.data.form === 'IO' || self.data.form === 'Any' || self.data.form === 'Annotated');
    if (classRep93 && !otherOk && !(other && other.__unk)) {
      const selfTn93 = self.data.protocolClass ? '_ProtocolMeta' : self.data.form === 'Any' ? '_AnyMeta' : 'type';
      const otherTn93 = PyAPI.isTuple(other) ? 'tuple' : PyAPI.isList(other) ? 'list' : PyAPI.isDict(other) ? 'dict' : (other && other.__set) ? 'set' : typeof other === 'string' ? 'str' : (other && other.__bool) ? 'bool' : (other && other.__num) ? (other.f ? 'float' : 'int') : typeof other === 'boolean' ? 'bool' : typeof other === 'number' ? (Number.isInteger(other) ? 'int' : 'float') : isEllipsisVal(other) ? 'ellipsis' : (other && other.__type) || 'object';
      const a93 = reflected ? otherTn93 : selfTn93, b93 = reflected ? selfTn93 : otherTn93;
      ctx.err('TypeError', "unsupported operand type(s) for |: '" + a93 + "' and '" + b93 + "'", '');
    }
    if (!otherOk) {
      if (other && other.__unk) return ctx.NOT_HANDLED;
      checkUnionOrOperand91(ctx, other);
      checkNotGenericAliasOperand(ctx, other);
      const otherN92b = unionOrOperand91(ctx, other);
      return makeUnion(ctx, reflected ? [otherN92b, self] : [self, otherN92b]);
    }
    checkNotGenericAliasOperand(ctx, other);
    /* バッチ89（CP0-4）：IO 本体・Supports* 側からも UnionType 形へ接続する */
    const ut89b = tryUnionType89(ctx, reflected ? other : self, reflected ? self : other);
    if (ut89b) return ut89b;
    return makeUnion(ctx, reflected ? [other, self] : [self, other]);
  },
  // CONV-R8-PYENGINE 是正（裁定 (3) の追随）：typing.IO はクラスそのもの
  // なので、クラスとしての基本属性（__mro__／__name__／__qualname__／
  // __module__）が読める。従来は _SpecialForm の属性経路に無く
  // AttributeError になっていた（実 CPython 3.12.3 実測：__mro__ は
  // (IO, Generic, object)、__name__ は 'IO'）。
  attrFallback: (ctx, self, name) => {
    if (self.data.form === 'IO' && !self.data.aliasOriginName) {
      if (name === '__mro__') return TUPLE([ctx.ncls('typing.IO'), ctx.ncls('typing.Generic'), { __type: 'object' }]);
      if (name === '__name__' || name === '__qualname__') return 'IO';
      if (name === '__module__') return 'typing';
    }
    return undefined;
  },
  getitem: (ctx, self, key) => {
    const form = self.data.form;
    const mode = self.data.getitemMode;
    if (self.data.aliasOriginName) {
      const origin = originValue(ctx, self.data.aliasOriginName);
      /* バッチ79 是正（PYENGINE-TYPE F4-TYPE-04）：Tuple[()] の添字は
       * 空タプル値そのもので届くため、従来は引数0個と解釈され repr が
       * 'typing.Tuple[]' に化けていた（実物は 'typing.Tuple[()]'、
       * __args__ は実物どおり空タプル）。空タプル添字は Tuple でのみ
       * この形として扱い、他形式では引数0個として arity 検証へ回す */
      if (PyAPI.isTuple(key) && key.__tuple.length === 0 && form === 'Tuple') {
        return makeAlias(ctx, 'generic', origin, [], 'typing.Tuple[()]', [key]);
      }
      const args = PyAPI.isTuple(key) ? key.__tuple.slice() : [key];
      /* バッチ83 是正（TYPE-02）：typing 総称別名の要素にタプル値そのもの
       * が来る形（List[((int,),)]、Dict[(int,), str] 等）は実 CPython
       * 3.12.3 では TypeError。検証は要素数の検証より先（実測：要素数
       * 不一致と競合しても型検証が勝つ）。Tuple はバッチ80 の専用検証
       * （形式固有の文面）があるため対象外。PEP 585 側は実物も検証
       * しないため対象外 */
      if (form !== 'Tuple') {
        for (const a of args) {
          if (PyAPI.isTuple(a)) ctx.err('TypeError', 'Parameters to generic types must be types. Got ' + ctx.repr(a) + '.', '');
        }
      }
      /* バッチ80 是正（PYENGINE-TYPE 送り項目(8)）：typing.Tuple の要素に
       * タプル値そのものが来る形（Tuple[((),)]、Tuple[(), int]、
       * Tuple[int, ()]、Tuple[(), ...]、Tuple[((),), ...]、
       * Tuple[5, ()] 等）は実 CPython 3.12.3 では TypeError。従来は
       * 検証が無く虚偽受理していた。唯一の正当形 Tuple[()]（空タプル型
       * そのもの）は上の分岐で処理済み。PEP 585 の tuple 側は実物も
       * 検証しないため対象外。文面は実測どおり：末尾が Ellipsis の形は
       * "Tuple[t, ...]: t must be a type. Got <要素>."、それ以外は
       * "Tuple[t0, t1, ...]: each t must be a type. Got <要素>." */
      if (form === 'Tuple') {
        for (const a of args) {
          if (PyAPI.isTuple(a)) {
            const homogeneous = args.length >= 2 && isEllipsisVal(args[args.length - 1]);
            ctx.err('TypeError', (homogeneous ? 'Tuple[t, ...]: t must be a type. Got ' : 'Tuple[t0, t1, ...]: each t must be a type. Got ') + ctx.repr(a) + '.', '');
          }
        }
      }
      for (const a of args) checkNotGenericAliasArg(ctx, a); // バッチ85 TYPE-03
      /* バッチ79 是正（F4-TYPE-02）：要素数の検証（実 CPython 3.12.3 実測） */
      if (form in ALIAS_ARITY && args.length !== ALIAS_ARITY[form]) {
        const expected = ALIAS_ARITY[form];
        ctx.err('TypeError', (args.length > expected ? 'Too many' : 'Too few') + ' arguments for typing.' + form + '; actual ' + args.length + ', expected ' + expected, '');
      }
      for (const a of args) checkTypeArgNotClassVarFinal(ctx, a); // バッチ77 F2-C1：List／Dict 等の typing 別名の引数検証
      const normArgs = args.map(normalizeArg);
      const reprStr = 'typing.' + form + '[' + normArgs.map((a) => argRepr(ctx, a)).join(', ') + ']';
      /* バッチ82 是正（ND-A）：単独要素タプル包み（List[(int,)] 等）は
       * 実 CPython 3.12.3 では表示・__args__・== は裸形と一致するが、
       * interning キーが正規化前のパラメータ形のため is は False に
       * なる（RG-1179 の Callable 先頭形是正の一般経路版）。添字が
       * 要素1個のタプル値で届いた場合は包みを rawArgs に残す。複数
       * 要素タプルは添字構文そのもの（Dict[(str, int)] is
       * Dict[str, int] は実物も True）ため従来どおり展開形で残す。
       * 入れ子位置の同一性は aliasNormKey（正規化形）が担い不変 */
      const rawArgs = PyAPI.isTuple(key) && key.__tuple.length === 1 ? [key] : args;
      return makeAlias(ctx, 'generic', origin, normArgs, reprStr, rawArgs);
    }
    if (!mode) return ctx.NOT_HANDLED;
    if (mode === 'union') {
      const args = PyAPI.isTuple(key) ? key.__tuple.slice() : [key];
      /* バッチ83 是正（TYPE-05）：Union の要素にタプル値そのものが来る
       * 形（Union[((int,), str)]、Union[(int,), str]、Union[int, (str,)]
       * 等）は実 CPython 3.12.3 では TypeError。添字タプルは引数列への
       * 展開であり、要素として残ったタプル値は型ではない */
      for (const a of args) {
        if (PyAPI.isTuple(a)) ctx.err('TypeError', 'Union[arg, ...]: each arg must be a type. Got ' + ctx.repr(a) + '.', '');
      }
      for (const a of args) checkNotGenericAliasArg(ctx, a); // バッチ85 TYPE-03
      return makeUnion(ctx, args, true); /* バッチ90：添字由来は真正の合併エイリアス */
    }
    if (mode === 'optional') {
      /* 実 CPython 3.12.3：Optional は単一の型のみ（B9-21 是正） */
      /* バッチ82 是正（ND-C）：単独要素タプル包み Optional[(int,)] も
       * 実 CPython 3.12.3 では TypeError（添字がタプル値で届く形は
       * 要素数によらず「単一の型」ではない。従来は要素1個のタプルを
       * 引数そのものとして素通りさせ虚偽受理していた）。Union 側は
       * 実物も (int,) を int へ帰着させるため変更しない */
      if (PyAPI.isTuple(key)) ctx.err('TypeError', 'typing.Optional requires a single type. Got ' + ctx.repr(key) + '.', '');
      checkNotGenericAliasArg(ctx, key); // バッチ85 TYPE-03
      /* PYENGINE-TYPE-F1-01 是正（バッチ76）：Optional の同一性は実
       * CPython 3.12.3 では type(None) 書式の Union とだけ一致する
       * （Optional[int] is Union[int, type(None)] は True、is
       * Union[int, None] は False）。従来は None 値を渡していたため
       * None リテラル書式の Union とも同一視されていた。表示・等価・
       * __args__ は正規化後の args（NoneType）で従来どおり決まる */
      return makeUnion(ctx, [key, NONETYPE], true); /* バッチ90：添字由来 */
    }
    if (mode === 'annotated') {
      const args = PyAPI.isTuple(key) ? key.__tuple.slice() : null;
      /* バッチ83 G-06 是正（G06-1）：引数不足の文面は実 CPython 3.12.3 の
       * 実文面に合わせる（従来文面は実物と乖離し、テストがそれを固定していた） */
      if (!args || args.length < 2) ctx.err('TypeError', 'Annotated[...] should be used with at least two arguments (a type and an annotation).', '');
      /* バッチ83 是正（TYPE-03）：Annotated の第1引数がタプル値そのもの
       * （Annotated[(int,), 5] 等）は実 CPython 3.12.3 では TypeError。
       * メタデータ側のタプルは実物も受理するため検証しない */
      if (PyAPI.isTuple(args[0])) ctx.err('TypeError', 'Annotated[t, ...]: t must be a type. Got ' + ctx.repr(args[0]) + '.', '');
      checkNotGenericAliasArg(ctx, args[0]); // バッチ85 fin-verify（V5-PY-12 是正）：Annotated の第1引数位置の Generic／Protocol 別名は TypeError（メタデータ位置は実物も受理）
      let base = args[0];
      let meta = args.slice(1);
      if (isAliasNative(base) && base.data.kind === 'annotated') { meta = [...base.data.args.slice(1), ...meta]; base = base.data.args[0]; }
      const all = [base, ...meta];
      /* PYENGINE-TYPE-R32-06 是正（バッチ75）：同一性は入れ子 Annotated を
       * 平坦化する前の書かれた列（args）で決まる */
      /* バッチ86（F11-TYPE-03 是正の随伴）：メタデータ位置は _type_repr
       * でなく repr() の文脈（実 CPython 3.12.3：Annotated[int,
       * SupportsAbs] は <class 'typing.SupportsAbs'> のまま）。typing
       * 定義クラスだけは argRepr の _type_repr 化から外し、従来の
       * ctx.repr 表記へ戻す。第1引数位置は argRepr（_type_repr） */
      /* バッチ87（F12-TYPE-03 是正）：メタデータ位置は実 CPython では repr
       * 文脈であり、組み込みクラスも <class 'str'> 形で出す（従来は
       * argRepr の型引数表示 'str' になっていた。typing 定義クラスは
       * 従来どおり ctx.repr＝<class 'typing.X'> 形） */
      return makeAlias(ctx, 'annotated', formValues.Annotated, all, 'typing.Annotated[' + all.map((a, i) => (i > 0 ? metaRepr(ctx, a) : argRepr(ctx, a))).join(', ') + ']', args);
    }
    if (mode === 'literal') {
      const raw = PyAPI.isTuple(key) ? key.__tuple.slice() : [key];
      const flat = [];
      for (const a of raw) {
        if (isAliasNative(a) && a.data.kind === 'literal') flat.push(...a.data.args);
        else flat.push(a);
      }
      const deduped = [];
      for (const a of flat) {
        if (dictKeyId(a) === null && !PyAPI.isNone(a)) ctx.err('TypeError', "unhashable type: '" + ctx.typeName(a) + "'", '');
        if (!deduped.some((x) => ctx.eq(x, a) === true)) deduped.push(a);
      }
      /* PYENGINE-TYPE-R32-06 是正（バッチ75）：同一性は平坦化・重複除去
       * 前の書かれた列（raw）で決まる */
      /* バッチ83 是正（TYPE-06）：Literal の引数にタプル値が含まれる形
       * （Literal[((1,), 2)]）の repr は実 CPython 3.12.3 では _type_repr
       * がタプルをリスト表示へ変換する（[1]）。get_args の値は一致 */
      return makeAlias(ctx, 'literal', formValues.Literal, deduped, 'typing.Literal[' + deduped.map((a) => literalReprArg(ctx, a)).join(', ') + ']', raw);
    }
    if (mode === 'callable') {
      const args = PyAPI.isTuple(key) ? key.__tuple.slice() : null;
      if (!args) ctx.err('TypeError', 'Callable must be used as Callable[[argtypes], result]', '');
      /* バッチ79 是正（PYENGINE-TYPE F4-TYPE-01、統括裁定）：先頭形の
       * 検証は abc 側（バッチ78 RG-1145）と共有化した
       * analyzeCallableSubscript を使う。typing 側は実 CPython 3.12.3
       * どおり単独引数簡約形（Callable[int, str]、Callable[5, int]、
       * Callable[None, int]、Callable[(int, str)]）も受理するため
       * allowSingleArg=true で呼ぶ。タプル先頭形はリスト形へ正規化し、
       * リスト形との ==／is も実物どおりにする */
      const desc = analyzeCallableSubscript(args, true);
      if (desc.error === 'concatenate') ctx.err('TypeError', 'The last parameter to Concatenate should be a ParamSpec variable or ellipsis.', '');
      if (desc.error) ctx.err('TypeError', 'Callable must be used as Callable[[argtypes], result]', '');
      const ret = desc.ret;
      /* バッチ83 是正（TYPE-04）：typing.Callable の戻り値がタプル値その
       * もの（Callable[[int], (int,)] 等）は実 CPython 3.12.3 では
       * TypeError。collections.abc.Callable 側は実物も受理する非対称の
       * ため、検証は typing 側のこの構築点にのみ置く */
      if (PyAPI.isTuple(ret)) ctx.err('TypeError', 'Callable[args, result]: result must be a type. Got ' + ctx.repr(ret) + '.', '');
      checkTypeArgNotClassVarFinal(ctx, ret); // バッチ77 F2-C1：Callable の戻り値側は検証される（引数リストの直接要素は実物も受理するため検証しない）
      checkNotGenericAliasArg(ctx, ret); // バッチ85 fin-verify（V5-PY-12 是正）：Callable の戻り位置の Generic／Protocol 別名は実物も TypeError（引数位置は受理される非対称）
      let headVal, paramsRepr;
      if (desc.headKind === 'tuplelist') {
        /* バッチ82 是正（ND-B）：素のリスト先頭の単独リスト要素形
         * （Callable[[[int, str]], int]）も analyze 側でこの headKind に
         * 統一される（表現はタプル包み形と同一で、実 CPython 3.12.3
         * 実測で == も相互に True）。rawArgs のタプル包みは書かれた
         * 形そのものではないが、リストを含むタプルは同一性キーが
         * オブジェクト固有になるため、実物どおり反復でも is False に
         * なる（タプル包み形との相互の is も False） */
        /* バッチ81 是正（TYPE-ND-2）：タプル包みリスト先頭。head はリスト
         * 値そのもの（get_args は一重）。repr は実 CPython 3.12.3 では
         * リスト値の repr（[<class 'int'>, ...]）で出す。同一性は
         * タプル包みの書かれた形を rawArgs に残す（リスト要素は
         * ハッシュ不可のため実物どおり反復でも is False になる） */
        headVal = desc.head;
        paramsRepr = ctx.repr(desc.head);
        const normArgsT = [headVal, normalizeArg(ret)];
        return makeAlias(ctx, 'callable', ctx.ncls('collections.abc.Callable'), normArgsT, 'typing.Callable[' + paramsRepr + ', ' + argRepr(ctx, ret) + ']', [TUPLE([headVal]), ret], { tupleListHead: true });
      }
      if (desc.headKind === 'list') {
        headVal = LIST(desc.elements.slice());
        /* バッチ83 是正（TYPE-06）：先頭リストの要素にタプル値が混じる
         * 形（Callable[[(int,), str], int]）の repr は実 CPython 3.12.3
         * では _type_repr がタプルをリスト表示へ変換する（[[int], str]）。
         * __args__／get_args の値はタプル値のまま（実測で一致） */
        paramsRepr = '[' + desc.elements.map((a) => typeReprArg(ctx, a)).join(', ') + ']';
      } else if (desc.headKind === 'tuplevalue') {
        /* 唯一要素がタプル値の形（例：((int, str),)）。実物では
         * __args__／get_args の先頭要素がそのタプル値になり、repr は
         * _type_repr のタプル表示（[int, str]）で出す */
        headVal = desc.head;
        paramsRepr = '[' + desc.head.__tuple.map((a) => typeReprArg(ctx, a)).join(', ') + ']';
      } else {
        /* paramspec／ellipsis／concatenate。リスト／タプルに包まれた
         * 単独 ParamSpec／Ellipsis もここへ正規化される
         * （F4-TYPE-03：Callable[[P], int] → Callable[~P, int]） */
        headVal = desc.head;
        paramsRepr = argRepr(ctx, desc.head);
      }
      const normArgs = [headVal, normalizeArg(ret)];
      /* PYENGINE-TYPE-F1-01 是正（バッチ76）：同一性は None リテラルと
       * type(None) を区別する（実 CPython 3.12.3 実測：Callable[[int],
       * None] is Callable[[int], type(None)] は False）。戻り値は
       * 書かれたままを rawArgs に残し、先頭は正規化形を使う（実物の
       * typing キャッシュは正規化後の __args__ で命中するため、
       * タプル先頭形とリスト形は同一になる） */
      /* バッチ81 是正（PYENGINE-TYPE is 同一性、CP0 裁定）：包み形
       * （[P]／(P,)／[...]／[Concatenate[...]] 等、analyze が elements を
       * 返す形）と裸形は実 CPython 3.12.3 では別オブジェクトになる
       * 5セルだけを是正する。interning キーは正規化前の先頭形で分け、
       * 包み形はリスト包みのまま rawArgs に残す（[P] と (P,) は実物も
       * 同一で True、同一形反復も True を維持）。一般の interning は
       * 変更しない */
      const rawHead = desc.elements !== undefined && desc.headKind !== 'list' && desc.headKind !== 'tuplevalue' ? LIST([headVal]) : headVal;
      return makeAlias(ctx, 'callable', ctx.ncls('collections.abc.Callable'), normArgs, 'typing.Callable[' + paramsRepr + ', ' + argRepr(ctx, ret) + ']', [rawHead, ret]);
    }
    /* single / multi */
    const args = PyAPI.isTuple(key) ? key.__tuple.slice() : [key];
    /* バッチ83 是正（TYPE-01）：単一型形式（ClassVar／Final／TypeGuard／
     * Required／NotRequired／Unpack 等）は、添字がタプル値で届く形を
     * 要素数によらず単一の型として受理しない（ND-C の Optional 是正の
     * 一般化。従来は要素1個のタプル包みを引数そのものとして素通りさせ
     * 虚偽受理していた）。文面は形式ごとに実 CPython 3.12.3 で実測：
     * Required／NotRequired だけ接頭辞なし・"a single type" の形。
     * 複数要素タプル・空タプルも同じ文面で弾かれるため、従来の要素数
     * 検証はこの検証に吸収される（Supports* プロトコルクラスは実物が
     * 非総称という別機構のため対象外とし従来経路を維持する） */
    const singleTypeMsg = (form === 'Required' || form === 'NotRequired')
      ? form + ' accepts only a single type. Got ' + ctx.repr(key) + '.'
      : 'typing.' + form + ' accepts only single type. Got ' + ctx.repr(key) + '.';
    if (mode === 'single' && !self.data.protocolClass && PyAPI.isTuple(key)) ctx.err('TypeError', singleTypeMsg, '');
    /* 実 CPython 3.12.3：ClassVar／Final 等の単一型形式に複数を渡すと
     * TypeError（B9-21 是正：従来は無言で受理していた）。 */
    if (mode === 'single' && args.length !== 1) ctx.err('TypeError', singleTypeMsg, '');
    /* バッチ81 是正（TYPE-ND-1）：単独 Concatenate[...] 添字にも末尾検証を
     * 接続する（従来は Callable 先頭経路にしか検証が無く虚偽受理して
     * いた共有化の片落ち）。文面は実 CPython 3.12.3 実測どおり：
     * 空形は "Cannot take a Concatenate of no types."、末尾が
     * ParamSpec／Ellipsis でない形は Callable 経由と同じ文面 */
    if (form === 'Concatenate') {
      if (args.length === 0) ctx.err('TypeError', 'Cannot take a Concatenate of no types.', '');
      const last = args[args.length - 1];
      if (!(last && last.__native === 'typing.ParamSpec') && !isEllipsisVal(last)) ctx.err('TypeError', 'The last parameter to Concatenate should be a ParamSpec variable or ellipsis.', '');
      /* バッチ83 是正（TYPE-01 付随）：Concatenate の要素にタプル値その
       * ものが来る形（Concatenate[(int,), P] 等）は実 CPython 3.12.3
       * では TypeError。検証順序も実測どおり末尾検証の後（末尾が
       * ParamSpec／Ellipsis でない形は末尾検証が勝つ） */
      for (const a of args) {
        if (PyAPI.isTuple(a)) ctx.err('TypeError', 'Concatenate[arg, ...]: each arg must be a type. Got ' + ctx.repr(a) + '.', '');
      }
    }
    for (const a of args) checkTypeArgNotClassVarFinal(ctx, a); // バッチ77 F2-C1：ClassVar／Final 自身・TypeGuard／Concatenate 等の単一・複数形式の引数検証
    for (const a of args) checkNotGenericAliasArg(ctx, a); // バッチ85 fin-verify（V5-PY-12 是正）：ClassVar[Generic[T]] 等、単一・複数形式の引数位置へも TYPE-03 検証を届ける
    const normArgs = args.map(normalizeArg);
    /* PYENGINE-TYPE-F1-01 是正（バッチ76）：single／multi 形式も同一性は
     * None リテラルと type(None) を区別する（実 CPython 3.12.3 実測：
     * ClassVar[None] is ClassVar[type(None)] は False、Final も同様） */
    /* バッチ85（F10-TYPE-04 是正）：Supports*（総称プロトコルクラス）の
     * 引数 repr は IO と同じ _type_repr 変換（typeReprArg）を通す
     * （SupportsAbs[((int,),)] は実物 typing.SupportsAbs[[int]]） */
    const reprFn = self.data.protocolClass ? typeReprArg : argRepr;
    return makeAlias(ctx, 'special', formValues[form], normArgs, 'typing.' + form + '[' + normArgs.map((a) => reprFn(ctx, a)).join(', ') + ']', args);
  },
};
registerStdlibClass('typing._SpecialForm', specialFormDef);
for (const [name, def] of Object.entries(FORM_DEFS)) {
  formValues[name] = makeForm(name, { getitemMode: def.getitem || null, bareRepr: def.bareRepr || null });
}
for (const [name, originName] of Object.entries(ALIAS_DEFS)) {
  /* バッチ80 是正（PYENGINE-TYPE 送り項目(7)）：typing.ByteString は実
   * CPython 3.12.3 では非総称で、添字は全形（[int]／[bytes]／
   * [int, str]／[()]）TypeError（"typing.ByteString is not a generic
   * class"）。従来は ALIAS_ARITY の対象外として虚偽受理していた。
   * Hashable／Sized と同じ nongeneric 機構で止める。collections.abc
   * 側の ByteString は実物も総称として受理するため対象外（非対称は
   * 実物どおり） */
  formValues[name] = makeForm(name, { aliasOriginName: originName, aliasObject: name === 'ByteString', nongeneric: name === 'ByteString' });
}
for (const [name, originName] of Object.entries(NONGENERIC)) {
  formValues[name] = makeForm(name, { aliasOriginName: originName, nongeneric: true, aliasObject: true });
}
/* Hashable／Sized は generic ではない（CPython の TypeError を再現） */
specialFormDef.getitem = ((orig) => (ctx, self, key) => {
  if (self.data.nongeneric) ctx.err('TypeError', 'typing.' + self.data.form + ' is not a generic class', '');
  return orig(ctx, self, key);
})(specialFormDef.getitem);
/* Supports* プロトコルクラス：値として存在し、添字で alias を作る */
const supportsValues = {};
for (const name of SUPPORTS) {
  /* Supports* は CPython ではクラス（repr は <class 'typing.X'>） */
  supportsValues[name] = makeForm(name, { getitemMode: 'single', protocolClass: true, bareRepr: "<class 'typing." + name + "'>" });
}
/* バッチ84（送り欠陥8 是正）：Supports* のうち総称でないクラス
 * （SupportsIndex／Int／Float／Complex／Bytes）は実 CPython 3.12.3
 * では添字が TypeError（"<class 'typing.X'> is not a generic class"）。
 * SupportsAbs／SupportsRound は総称であり受理が正しい非対称を保つ */
specialFormDef.getitem = ((prev) => (ctx, self, key) => {
  if (self.data.protocolClass && ['SupportsBytes', 'SupportsComplex', 'SupportsFloat', 'SupportsIndex', 'SupportsInt'].includes(self.data.form)) ctx.err('TypeError', "<class 'typing." + self.data.form + "'> is not a generic class", '');
  return prev(ctx, self, key);
})(specialFormDef.getitem);
/* IO はクラスだが添字を取る。TextIO／BinaryIO はクラス値そのもの */
formValues.IO = makeForm('IO', { getitemMode: 'io', bareRepr: "<class 'typing.IO'>" });
specialFormDef.getitem = ((prev) => (ctx, self, key) => {
  if (self.data.getitemMode === 'io') {
    const args = PyAPI.isTuple(key) ? key.__tuple.slice() : [key];
    /* バッチ80 是正（PYENGINE-TYPE F5-TYPE-N3）：typing.IO は実
     * CPython 3.12.3 では要素数1のみ受理し、過剰（IO[int, str]）・
     * 要素0（IO[()]）は TypeError。従来は検証が無く虚偽受理していた。
     * 文面は実測どおり "Too many/too few arguments for
     * <class 'typing.IO'>; actual N, expected 1" */
    if (args.length !== 1) ctx.err('TypeError', (args.length > 1 ? 'Too many' : 'Too few') + " arguments for <class 'typing.IO'>; actual " + args.length + ', expected 1', '');
    const normArgs = args.map(normalizeArg);
    /* バッチ82 是正（ND-A 同根）：IO も typing 総称のため、単独要素
     * タプル包み IO[(int,)] の同一性は一般別名経路と同じく包みを
     * rawArgs に残す（実 CPython 3.12.3 実測：IO[(int,)] is IO[int]
     * は False、IO[int] is IO[int] は True） */
    const rawArgsIO = PyAPI.isTuple(key) && key.__tuple.length === 1 ? [key] : args;
    const alias = makeAlias(ctx, 'special', self, normArgs, 'typing.IO[' + normArgs.map((a) => typeReprArg(ctx, a)).join(', ') + ']', rawArgsIO); // F1-01（バッチ76）：書かれた列を同一性用に保持（single 形式と対）。バッチ84（送り欠陥9）：引数 repr は _type_repr 変換（typeReprArg）を通す（IO[((int,),)] は実物 typing.IO[[int]]）
    return alias;
  }
  return prev(ctx, self, key);
})(specialFormDef.getitem);

/* ---------- TypeVar／ParamSpec／TypeVarTuple ---------- */
function typeVarLikeDef(qualname, typeName, opt) {
  return {
    typeName,
    construct: (ctx, args, kwargs) => {
      const name = args[0];
      if (typeof name !== 'string') ctx.err('TypeError', typeName + ' name must be a string', '');
      const constraints = opt.constraints ? args.slice(1) : [];
      if (opt.constraints && constraints.length === 1) ctx.err('TypeError', 'TypeVar with a single constraint is not allowed', '');
      /* TypeVarTuple は位置引数（制約）も bound も受け付けない（実 CPython
       * 3.12.3 では TypeError。黙って受け入れると実在しない構成が通るため
       * 明示的に倒す。CONV-R8-PYREF-B）。 */
      if (!opt.constraints && args.length > 1) ctx.err('TypeError', 'TypeVarTuple は名前以外の引数を受け付けません', '');
      if (!opt.constraints && 'bound' in kwargs) ctx.err('TypeError', 'TypeVarTuple は bound を受け付けません', '');
      let bound = null;
      if ('bound' in kwargs) bound = kwargs.bound;
      /* バッチ84（F9-TYPE-02 是正）：TypeVar の bound= にタプル値を渡す
       * 形は実 CPython 3.12.3 では TypeError（従来は虚偽受理していた）。
       * 主張範囲はタプル値形に限る */
      if (qualname === 'typing.TypeVar' && bound !== null && PyAPI.isTuple(bound)) ctx.err('TypeError', 'Bound must be a type. Got ' + ctx.repr(bound) + '.', '');
      if (opt.constraints && bound !== null && constraints.length) ctx.err('TypeError', 'TypeVar with both constraints and bound is not allowed', '');
      const data = {
        name, constraints, bound,
        covariant: ('covariant' in kwargs) && ctx.truthy(kwargs.covariant) === true,
        contravariant: ('contravariant' in kwargs) && ctx.truthy(kwargs.contravariant) === true,
        inferVariance: ('infer_variance' in kwargs) && ctx.truthy(kwargs.infer_variance) === true,
        default: ('default' in kwargs) ? kwargs.default : undefined,
      };
      /* 実 CPython 3.12.3：covariant と contravariant の同時指定は
       * ValueError（B9-21 是正）。 */
      if (data.covariant && data.contravariant) ctx.err('ValueError', 'Bivariant types are not supported.', '');
      return ctx.native(qualname, data);
    },
    attrs: {
      __name__: (ctx, self) => self.data.name,
      /* __bound__／__constraints__ は TypeVar のみ。TypeVarTuple には項目が
       * 無く、実 CPython 3.12.3 の TypeVarTuple にも存在しないため付けない
       * （evaluate_bound／evaluate_constraints を付けない統合裁定 C-11 と
       * 同じ線引きの残り。CONV-R8-PYREF-B で是正）。 */
      ...(opt.constraints ? {
        __bound__: (ctx, self) => self.data.bound === null || self.data.bound === undefined ? NONE : self.data.bound,
        __constraints__: (ctx, self) => TUPLE(self.data.constraints || []),
      } : {}),
      __covariant__: (ctx, self) => BOOL(self.data.covariant),
      __contravariant__: (ctx, self) => BOOL(self.data.contravariant),
      __infer_variance__: (ctx, self) => BOOL(self.data.inferVariance),
      __default__: (ctx, self) => self.data.default === undefined ? formValues.NoDefault : self.data.default,
    },
    methods: {
      has_default: (ctx, self) => BOOL(self.data.default !== undefined),
      /* evaluate_* は項目が未対応（前方参照の評価モデルが無いため）。
       * 未検証として未確定値を返すと項目表示と食い違うため、未対応として
       * 停止する（CONV-R8-PYREF-B）。 */
      evaluate_default: unsupportedFn(qualname + '.evaluate_default', '前方参照の評価・プロトコル／オーバーロード登録表のモデルが無いため'),
      /* evaluate_bound／evaluate_constraints は TypeVar のみ（項目あり）。
       * TypeVarTuple には項目が無く、実 CPython 3.12.3 の TypeVarTuple
       * にも存在しないため付けない（統合裁定 C-11、修正バッチ47）。 */
      ...(opt.constraints ? {
        evaluate_bound: unsupportedFn(qualname + '.evaluate_bound', '前方参照の評価・プロトコル／オーバーロード登録表のモデルが無いため'),
        evaluate_constraints: unsupportedFn(qualname + '.evaluate_constraints', '前方参照の評価・プロトコル／オーバーロード登録表のモデルが無いため'),
      } : {}),
    },
    repr: (ctx, self) => opt.reprPrefix + self.data.name,
    /* バッチ87（F12-TYPE-01 是正）：TypeVar 実体の | 受理経路（実 CPython
     * の TypeVar.__or__ に相当。typing.Union[~T, int] を返す）。
     * TypeVarTuple は対象外（従来どおり） */
    binop: (ctx, self, op, other, reflected) => {
      if (op !== '|' || qualname !== 'typing.TypeVar') return ctx.NOT_HANDLED;
      /* バッチ91（PYENGINE-TYPE 是正）：TypeVar.__or__／__ror__ も
       * _UnionGenericAlias と同じく非型の被演算子を検証しない
       * （T | 1 → typing.Union[~T, 1]、T | 'x' → ForwardRef 化） */
      if (other && other.__unk) return ctx.NOT_HANDLED;
      checkUnionOrOperand91(ctx, other);
      checkNotGenericAliasOperand(ctx, other);
      const otherN91 = unionOrOperand91(ctx, other);
      return makeUnion(ctx, reflected ? [otherN91, self] : [self, otherN91]);
    },
  };
}
const typeVarDef = typeVarLikeDef('typing.TypeVar', 'TypeVar', { constraints: true, reprPrefix: '~' });
const typeVarTupleDef = typeVarLikeDef('typing.TypeVarTuple', 'TypeVarTuple', { constraints: false, reprPrefix: '' });
const paramSpecDef = {
  typeName: 'ParamSpec',
  construct: (ctx, args, kwargs) => {
    /* バッチ85 fin-verify（V5-PY-13 是正）：ParamSpec は位置引数を名前
     * 1つだけ取る（実 CPython 3.12.3：paramspec() takes exactly 1
     * positional argument (N given)）。従来は個数を検証せず虚偽受理した */
    if (args.length !== 1) ctx.err('TypeError', 'paramspec() takes exactly 1 positional argument (' + args.length + ' given)', '');
    const name = args[0];
    if (typeof name !== 'string') ctx.err('TypeError', 'ParamSpec name must be a string', '');
    /* バッチ85（F10-TYPE-02 是正）：ParamSpec の bound= タプル値も
     * TypeVar と同じ検証で弾く（バッチ84 の TypeVar 是正の接続漏れ） */
    if ('bound' in kwargs && PyAPI.isTuple(kwargs.bound)) ctx.err('TypeError', 'Bound must be a type. Got ' + ctx.repr(kwargs.bound) + '.', '');
    const data = {
      name,
      bound: ('bound' in kwargs) ? kwargs.bound : null,
      covariant: ('covariant' in kwargs) && ctx.truthy(kwargs.covariant) === true,
      contravariant: ('contravariant' in kwargs) && ctx.truthy(kwargs.contravariant) === true,
      inferVariance: ('infer_variance' in kwargs) && ctx.truthy(kwargs.infer_variance) === true,
      default: ('default' in kwargs) ? kwargs.default : undefined,
    };
    if (data.covariant && data.contravariant) ctx.err('ValueError', 'Bivariant types are not supported.', '');
    const self = ctx.native('typing.ParamSpec', data);
    data.argsVal = ctx.native('typing.ParamSpecArgs', { owner: self, name });
    data.kwargsVal = ctx.native('typing.ParamSpecKwargs', { owner: self, name });
    return self;
  },
  attrs: {
    __name__: (ctx, self) => self.data.name,
    __bound__: (ctx, self) => self.data.bound === null ? NONE : self.data.bound,
    __covariant__: (ctx, self) => BOOL(self.data.covariant),
    __contravariant__: (ctx, self) => BOOL(self.data.contravariant),
    __infer_variance__: (ctx, self) => BOOL(self.data.inferVariance),
    __default__: (ctx, self) => self.data.default === undefined ? formValues.NoDefault : self.data.default,
    args: (ctx, self) => self.data.argsVal,
    kwargs: (ctx, self) => self.data.kwargsVal,
  },
  methods: {
    has_default: (ctx, self) => BOOL(self.data.default !== undefined),
    evaluate_default: unsupportedFn('typing.ParamSpec.evaluate_default', '前方参照の評価・プロトコル／オーバーロード登録表のモデルが無いため'),
  },
  repr: (ctx, self) => '~' + self.data.name,
  /* バッチ88（F13-TYPE-02 是正）：ParamSpec 実体の | 受理経路（実
   * CPython 3.12.3 の ParamSpec.__or__ に相当。typing.Union[~P, int]
   * を返し、P | P は ~P へ畳まれる）。従来は受理経路が TypeVar 実体
   * のみに接続され、ParamSpec 実体は虚偽拒否されていた */
  binop: (ctx, self, op, other, reflected) => {
    if (op !== '|') return ctx.NOT_HANDLED;
    /* バッチ91（PYENGINE-TYPE 是正）：ParamSpec.__or__／__ror__ も同機構で
     * 非型の被演算子を検証しない（実 CPython 3.12.3 実測：P | 1 →
     * typing.Union[~P, 1]） */
    if (other && other.__unk) return ctx.NOT_HANDLED;
    checkUnionOrOperand91(ctx, other);
    checkNotGenericAliasOperand(ctx, other);
    const otherN91 = unionOrOperand91(ctx, other);
    return makeUnion(ctx, reflected ? [otherN91, self] : [self, otherN91]);
  },
};
const paramSpecArgsDef = {
  typeName: 'ParamSpecArgs',
  construct: (ctx, args) => {
    const owner = args[0];
    if (!owner || owner.__native !== 'typing.ParamSpec') ctx.err('TypeError', 'ParamSpecArgs() には ParamSpec を使ってください', '');
    return owner.data.argsVal;
  },
  attrs: { __origin__: (ctx, self) => self.data.owner },
  repr: (ctx, self) => self.data.name + '.args',
};
const paramSpecKwargsDef = {
  typeName: 'ParamSpecKwargs',
  construct: (ctx, args) => {
    const owner = args[0];
    if (!owner || owner.__native !== 'typing.ParamSpec') ctx.err('TypeError', 'ParamSpecKwargs() には ParamSpec を使ってください', '');
    return owner.data.kwargsVal;
  },
  attrs: { __origin__: (ctx, self) => self.data.owner },
  repr: (ctx, self) => self.data.name + '.kwargs',
};

/* ---------- NewType／TypedDict／NamedTuple／TypeAliasType ---------- */
const newTypeFn = (ctx, args, kwargs) => {
  if (args.length !== 2) ctx.err('TypeError', 'NewType() の引数の数が合いません', '');
  const [name, tp] = args;
  if (typeof name !== 'string') ctx.err('TypeError', 'NewType() の名前には文字列を使ってください', '');
  return ctx.native('typing.NewType', { name, supertype: tp, g8Class: true });
};
const newTypeProductDef = {
  typeName: 'NewType',
  call: (ctx, self, args) => {
    if (args.length !== 1) ctx.err('TypeError', self.data.name + '() の引数の数が合いません', '');
    return args[0];
  },
  attrs: {
    __supertype__: (ctx, self) => self.data.supertype,
    __name__: (ctx, self) => self.data.name,
    __module__: () => '__main__',
  },
  repr: (ctx, self) => '__main__.' + self.data.name,
};
registerStdlibClass('typing.NewType', newTypeProductDef);

function unwrapMarker(v) {
  if (isAliasNative(v) && v.data.kind === 'special') {
    const origin = v.data.origin;
    if (origin === formValues.Required) return { mark: 'required', inner: v.data.args[0] };
    if (origin === formValues.NotRequired) return { mark: 'notrequired', inner: v.data.args[0] };
    if (origin === formValues.ReadOnly) return { mark: 'readonly', inner: v.data.args[0] };
  }
  return { mark: null, inner: v };
}
const typedDictFn = (ctx, args, kwargs) => {
  const name = args[0];
  if (typeof name !== 'string') ctx.err('TypeError', 'TypedDict() の名前には文字列を使ってください', '');
  let fields = args.length > 1 ? args[1] : null;
  const total = !('total' in kwargs) || ctx.truthy(kwargs.total) !== false;
  const closed = ('closed' in kwargs) && ctx.truthy(kwargs.closed) === true;
  const extraItems = ('extra_items' in kwargs) ? kwargs.extra_items : undefined;
  const fieldMap = new Map();
  if (fields !== null && fields !== undefined) {
    if (PyAPI.isDict(fields)) for (const e of fields.__dict.values()) fieldMap.set(String(e.k), e.v);
    else {
      const items = ctx.iterable(fields);
      if (items === null) ctx.err('TypeError', 'TypedDict() の fields には辞書かペアの並びを使ってください', '');
      for (const pair of items) {
        const p = ctx.iterable(pair);
        if (!p || p.length !== 2) ctx.err('TypeError', 'TypedDict() の fields の要素は (名前, 型) のペアです', '');
        fieldMap.set(String(ctx.strOf(p[0]) === '' ? p[0] : p[0]), p[1]);
      }
    }
  }
  const qualname = 'typing.' + name;
  const required = [], optional = [], readonly = [], mutable = [];
  for (const [fname, ftype] of fieldMap) {
    const { mark } = unwrapMarker(ftype);
    const isReq = mark === 'required' || (total && mark !== 'notrequired');
    (isReq ? required : optional).push(fname);
    (mark === 'readonly' ? readonly : mutable).push(fname);
  }
  // CONV-R2-PYREF：キー集合属性は CPython 3.12.3 実走では frozenset
  // （従来は set で返していた）。__readonly_keys__ 等 3.13+ の属性も同じ型に揃える。
  const setOf = (names) => ({ __set: names.slice(), __frozenSet: true });
  registerStdlibClass(qualname, {
    typeName: name,
    /* PYENGINE-R16-09 是正（関数形一般）：関数形で作ったクラスの表示名は
     * 実 CPython どおり __main__.名前（__module__ は __main__。従来は
     * 登録名 typing.名前 のまま表示され、__module__ と自己矛盾していた）。 */
    displayName: '__main__.' + name,
    construct: (c2, a2, kw2) => {
      const d = DICT();
      if (a2.length === 1 && PyAPI.isDict(a2[0])) for (const e of a2[0].__dict.values()) dictSet(d, e.k, e.v);
      else if (a2.length) c2.err('TypeError', name + '() の引数の数が合いません', '');
      for (const [k, v] of Object.entries(kw2 || {})) dictSet(d, k, v);
      return d;
    },
    classAttrs: {
      // CONV-R9-PYENGINE 是正：__module__ は呼び出し側の '__main__'（実測）。
      __module__: '__main__',
      __total__: BOOL(total),
      __required_keys__: setOf(required),
      __optional_keys__: setOf(optional),
      __readonly_keys__: setOf(readonly),
      __mutable_keys__: setOf(mutable),
      __closed__: BOOL(closed),
      __extra_items__: extraItems === undefined ? formValues.NoExtraItems : extraItems,
      __annotations__: (() => { const d = DICT(); for (const [k, v] of fieldMap) dictSet(d, k, v); return d; })(),
    },
  });
  const clsVal = ctx.ncls(qualname);
  clsVal.__g8typedDict = true;
  return clsVal;
};
const namedTupleFn = (ctx, args, kwargs) => {
  const name = args[0];
  if (typeof name !== 'string') ctx.err('TypeError', 'NamedTuple() の名前には文字列を使ってください', '');
  let fieldsInput = args.length > 1 ? args[1] : null;
  const kwNames = Object.keys(kwargs || {});
  if (fieldsInput !== null && kwNames.length) ctx.err('TypeError', 'Either list of fields or keywords can be provided to NamedTuple, not both', '');
  let fieldNames = [];
  if (fieldsInput === null) fieldNames = kwNames.slice();
  else {
    const items = ctx.iterable(fieldsInput);
    if (items === null) ctx.err('TypeError', 'NamedTuple() の fields には名前かペアの並びを使ってください', '');
    for (const it of items) {
      if (typeof it === 'string') fieldNames.push(it);
      else {
        const p = ctx.iterable(it);
        if (!p || p.length < 2) ctx.err('TypeError', 'NamedTuple() の fields の要素は名前か (名前, 型) のペアです', '');
        fieldNames.push(String(p[0]));
      }
    }
  }
  for (const fn of fieldNames) {
    if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(fn) || fn.startsWith('_')) ctx.err('ValueError', "Field names must be valid identifiers and must not start with underscore: '" + fn + "'", '');
  }
  if (new Set(fieldNames).size !== fieldNames.length) ctx.err('ValueError', 'Field names cannot repeat', '');
  const qualname = 'typing.' + name;
  const attrs = {};
  fieldNames.forEach((fn, idx) => { attrs[fn] = (c2, self) => self.data.values[idx]; });
  registerStdlibClass(qualname, {
    typeName: name,
    /* PYENGINE-R16-09 是正：関数形 NamedTuple のクラスの表示名は
     * 実 CPython どおり __main__.P（__module__ は __main__。従来は
     * 登録名 typing.P のまま表示され、__module__ と自己矛盾していた）。 */
    displayName: '__main__.' + name,
    // CONV-R8-PYENGINE 是正：tuple のサブクラス接続と不変性（collections 側と対）
    builtinParents: ['tuple'],
    setattr: (c2, self, nm) => { if (fieldNames.includes(nm)) c2.err('AttributeError', '名前付きタプルのフィールドは変更できません（can\'t set attribute）', ''); c2.err('AttributeError', name + ' オブジェクトには属性「' + nm + '」がありません（\'' + name + '\' object has no attribute \'' + nm + '\'）', ''); },
    delattr: (c2, self, nm) => { if (fieldNames.includes(nm)) c2.err('AttributeError', '名前付きタプルのフィールドは削除できません（can\'t delete attribute）', ''); c2.err('AttributeError', name + ' オブジェクトには属性「' + nm + '」がありません（\'' + name + '\' object has no attribute \'' + nm + '\'）', ''); },
    construct: (c2, a2, kw2) => {
      const values = new Array(fieldNames.length).fill(undefined);
      a2.forEach((v, i) => { if (i < values.length) values[i] = v; });
      if (a2.length > fieldNames.length) c2.err('TypeError', name + '() の引数の数が合いません', '');
      for (const [k, v] of Object.entries(kw2 || {})) {
        const idx = fieldNames.indexOf(k);
        if (idx < 0) c2.err('TypeError', name + "() got an unexpected keyword argument '" + k + "'", '');
        if (values[idx] !== undefined) c2.err('TypeError', name + "() got multiple values for argument '" + k + "'", '');
        values[idx] = v;
      }
      if (values.some((v) => v === undefined)) c2.err('TypeError', name + '() の引数が不足しています', '');
      return c2.native(qualname, { fields: fieldNames, values });
    },
    attrs,
    classAttrs: {
      _fields: TUPLE(fieldNames.slice()),
      _field_defaults: DICT(),
      // CONV-R9-PYENGINE 是正：呼び出し側のモジュールが実物の __module__
      // （'__main__'）。従来は登録名 'typing.<名前>' からの導出で 'typing'
      // になっていた。
      __module__: '__main__',
      __mro__: (c2) => TUPLE([c2.ncls(qualname), { __type: 'tuple' }, { __type: 'object' }]),
      __match_args__: TUPLE(fieldNames.slice()),
    },
    classMethods: {
      _make: (c2, a2) => {
        const items = c2.iterable(a2[0]);
        if (items === null || items.length !== fieldNames.length) c2.err('TypeError', name + '._make() の要素数が合いません', '');
        return c2.native(qualname, { fields: fieldNames, values: items.slice() });
      },
    },
    methods: {
      _asdict: (c2, self) => { const d = DICT(); self.data.fields.forEach((fn, i) => dictSet(d, fn, self.data.values[i])); return d; },
      _replace: (c2, self, a2, kw2) => {
        const values = self.data.values.slice();
        for (const [k, v] of Object.entries(kw2 || {})) {
          const idx = fieldNames.indexOf(k);
          if (idx < 0) c2.err('ValueError', "Got unexpected field names: ['" + k + "']", '');
          values[idx] = v;
        }
        return c2.native(qualname, { fields: fieldNames, values });
      },
      /* PYREF-B-R12 是正（横断）：typing.NamedTuple も tuple のサブクラスで
       * count／index を継承する（実 CPython 3.12.3 実測）。collections 側には
       * あったが typing 側に欠けていた。 */
      count: (c2, self, a2) => {
        if (a2.length !== 1) c2.err('TypeError', 'tuple.count() takes exactly one argument (' + a2.length + ' given)', '');
        let cnt = 0; for (const v of self.data.values) if (c2.eq(v, a2[0]) === true) cnt++; return I(cnt);
      },
      index: (c2, self, a2) => {
        if (a2.length < 1 || a2.length > 3) c2.err('TypeError', 'tuple.index() takes 1 to 3 arguments (' + a2.length + ' given)', '');
        const vals = self.data.values, len = vals.length;
        let start = a2.length >= 2 ? c2.int(a2[1]) : 0;
        let stop = a2.length >= 3 ? c2.int(a2[2]) : len;
        if (start === null || stop === null) c2.err('TypeError', "'float' object cannot be interpreted as an integer", '');
        if (start < 0) start = Math.max(0, start + len);
        if (stop < 0) stop = Math.max(0, stop + len);
        stop = Math.min(stop, len);
        for (let i = start; i < stop; i++) if (c2.eq(vals[i], a2[0]) === true) return I(i);
        c2.err('ValueError', 'tuple.index(x): x not in tuple', '');
      },
    },
    /* PYREF-B-R12-03 是正：tuple との連結（+）と反復（*）は素の tuple を返す
     * （collections 側と対。実 CPython 3.12.3 実測）。 */
    binop: (c2, self, op, other, reflected) => {
      const tupOf = (v) => {
        if (PyAPI.isTuple(v)) return v.__tuple;
        if (v && v.__native && v.data && Array.isArray(v.data.values)) return v.data.values;
        if (v && v.__native && v.data && Array.isArray(v.data.vals)) return v.data.vals;
        return null;
      };
      if (op === '+') {
        const ov = tupOf(other);
        if (ov === null) return c2.NOT_HANDLED;
        return TUPLE(reflected ? ov.concat(self.data.values) : self.data.values.concat(ov));
      }
      if (op === '*') {
        const n = c2.int(other);
        if (n === null) return c2.NOT_HANDLED;
        const out = [];
        for (let r = 0; r < Math.max(0, n); r++) out.push(...self.data.values);
        return TUPLE(out);
      }
      return c2.NOT_HANDLED;
    },
    repr: (c2, self) => name + '(' + self.data.fields.map((fn, i) => fn + '=' + c2.repr(self.data.values[i])).join(', ') + ')',
    eq: (c2, self, other) => {
      if (PyAPI.isTuple(other)) return argsEqual(c2, self.data.values, other.__tuple);
      if (other && other.__native === qualname) return argsEqual(c2, self.data.values, other.data.values);
      return null;
    },
    hash: (c2, self) => dictKeyId(TUPLE(self.data.values)),
    len: (c2, self) => self.data.values.length,
    iter: (c2, self) => self.data.values.slice(),
    // PYREF-B-R13-03／04／05 是正：包含・順序比較・reversed() の tuple 表面
    contains: (c2, self, item) => self.data.values.some((v) => c2.eq(v, item) === true),
    compare: (c2, self, op, other) => PyAPI.tupleLexCompare(c2, self.data.values, op, other),
    tupleLike: true,
    getitem: (c2, self, key) => {
      // PYREF-B-R13-07 是正：bool も添字として有効（t[True] は t[1]）
      if (c2.isNum(key) || c2.isBool(key)) {
        let idx = c2.int(key);
        if (idx < 0) idx += self.data.values.length;
        if (idx < 0 || idx >= self.data.values.length) c2.err('IndexError', 'tuple index out of range', '');
        return self.data.values[idx];
      }
      // PYREF-B-R12-02 是正：スライスも tuple と同じく素の tuple を返す
      // （従来は NOT_HANDLED 経由で無言の () になっていた経路がある）。
      if (key && key.__slice) {
        const idx = sliceIndices(c2, key, self.data.values.length);
        return TUPLE(idx.map((i) => self.data.values[i]));
      }
      return c2.NOT_HANDLED;
    },
  });
  const clsVal = ctx.ncls(qualname);
  return clsVal;
};
const typeAliasTypeDef = {
  typeName: 'TypeAliasType',
  construct: (ctx, args, kwargs) => {
    const name = args[0];
    const value = args[1];
    if (typeof name !== 'string') ctx.err('TypeError', 'TypeAliasType() の名前には文字列を使ってください', '');
    let typeParams = [];
    if ('type_params' in kwargs) { const items = ctx.iterable(kwargs.type_params); typeParams = items ? items.slice() : []; }
    return ctx.native('typing.TypeAliasType', { name, value, typeParams, g8Class: true });
  },
  attrs: {
    __name__: (ctx, self) => self.data.name,
    __module__: () => '__main__',
    __qualname__: (ctx, self) => self.data.name,
    __type_params__: (ctx, self) => TUPLE(self.data.typeParams),
    __value__: (ctx, self) => self.data.value,
  },
  methods: {
    evaluate_value: unsupportedFn('typing.TypeAliasType.evaluate_value', '前方参照の評価・プロトコル／オーバーロード登録表のモデルが無いため'),
  },
  getitem: (ctx, self, key) => {
    if (!self.data.typeParams.length) ctx.err('TypeError', 'Only generic type aliases are subscriptable', '');
    const args = PyAPI.isTuple(key) ? key.__tuple.slice() : [key];
    const normArgs = args.map(normalizeArg);
    return makeAlias(ctx, 'aliastype', self, normArgs, self.data.name + '[' + normArgs.map((a) => argRepr(ctx, a)).join(', ') + ']');
  },
  repr: (ctx, self) => self.data.name,
};

/* ---------- 関数 ---------- */
function returnArg(fname) {
  return (ctx, args, kwargs) => {
    if (args.length !== 1) ctx.err('TypeError', fname + '() の引数の数が合いません', '');
    return args[0];
  };
}
/* 実 CPython 3.12.3：typing.final は対象に __final__ = True を、
 * typing.override は __override__ = True を設定してから対象を返す
 * （B9-24 是正：従来は素通りでマーカーが付かなかった）。 */
function markDecorator(fname, attr) {
  return (ctx, args, kwargs) => {
    if (args.length !== 1) ctx.err('TypeError', fname + '() の引数の数が合いません', '');
    const v = args[0];
    if (v && typeof v === 'object') {
      if (v.__class && v.cenv && v.cenv.vars) v.cenv.vars.set(attr, BOOL(true));
      else v[attr] = BOOL(true);
    }
    return v;
  };
}
const identityDecoratorDef = {
  typeName: '_IdentityDecorator',
  // CONV-R2-PYREF：CPython 3.12.3 実走では、デコレータの適用は対象へ
  // __dataclass_transform__ を設定するため、組み込み型では TypeError、
  // 属性を持てない値では AttributeError になる（従来は全て素通りしていた）。
  call: (ctx, self, args) => {
    const v = args[0];
    if (v && (v.__type || v.__ncls || (v.__builtin && !ctx.isFunc(v)))) {
      ctx.err('TypeError', "cannot set '__dataclass_transform__' attribute of immutable type '" + ctx.typeName(v) + "'", '');
    }
    if (v && (v.__class || ctx.isFunc(v) || v.__instance)) return v;
    if (ctx.isUnk(v)) return v;
    ctx.err('AttributeError', "'" + ctx.typeName(v) + "' object has no attribute '__dataclass_transform__'", '');
    return v;
  },
  repr: () => '<typing decorator>',
};
registerStdlibClass('typing._IdentityDecorator', identityDecoratorDef);
const FUNCTIONS = {
  cast: (ctx, args) => { if (args.length !== 2) ctx.err('TypeError', 'cast() の引数の数が合いません', ''); return args[1]; },
  assert_type: (ctx, args) => { if (args.length !== 2) ctx.err('TypeError', 'assert_type() の引数の数が合いません', ''); return args[0]; },
  assert_never: (ctx, args) => { ctx.err('AssertionError', 'Expected code to be unreachable, but got: ' + (args.length ? ctx.strOf(args[0]) : ''), ''); return UNK(); },
  reveal_type: (ctx, args) => { if (args.length) ctx.diag("reveal_type: Runtime type is '" + ctx.typeName(args[0]) + "'"); return args.length ? args[0] : NONE; },
  final: markDecorator('typing.final', '__final__'),
  override: markDecorator('typing.override', '__override__'),
  type_check_only: returnArg('typing.type_check_only'),
  no_type_check: returnArg('typing.no_type_check'),
  disjoint_base: returnArg('typing.disjoint_base'),
  NewType: newTypeFn,
  TypedDict: typedDictFn,
  NamedTuple: namedTupleFn,
  dataclass_transform: (ctx, args, kwargs) => ctx.native('typing._IdentityDecorator', {}),
  get_args: (ctx, args) => {
    if (args.length !== 1) ctx.err('TypeError', 'get_args() の引数の数が合いません', '');
    const v = args[0];
    if (ctx.isUnk(v)) return ctx.unk('get_args の結果');
    if (isAliasNative(v)) {
      if (v.data.kind === 'generic' && v.data.args.length === 0 && v.data.reprStr === 'typing.Tuple[()]') return TUPLE([]);
      return TUPLE(v.data.args.slice());
    }
    // 収束R5 PY-REF是正：PEP 585 の types.GenericAlias（list[int] 等）も対象
    if (v && v.__native === 'types.GenericAlias') return TUPLE(v.data.params.slice());
    if (v && v.__union) return TUPLE(v.__union.map((a) => (PyAPI.isNone(a) ? NONETYPE : a)));
    return TUPLE([]);
  },
  get_origin: (ctx, args) => {
    if (args.length !== 1) ctx.err('TypeError', 'get_origin() の引数の数が合いません', '');
    const v = args[0];
    if (ctx.isUnk(v)) return ctx.unk('get_origin の結果');
    if (isAliasNative(v)) {
      if (v.data.kind === 'union') return formValues.Union;
      if (v.data.kind === 'aliastype') return v.data.origin;
      return v.data.origin;
    }
    // 収束R5 PY-REF是正：PEP 585 の types.GenericAlias（list[int] 等）も対象
    if (v && v.__native === 'types.GenericAlias') return v.data.origin;
    if (v && v.__union) return ctx.ncls('types.UnionType');
    if (v && v.__native === 'typing._SpecialForm' && v.data.aliasObject) return originValue(ctx, v.data.aliasOriginName);
    return NONE;
  },
  is_typeddict: (ctx, args) => {
    if (args.length !== 1) ctx.err('TypeError', 'is_typeddict() の引数の数が合いません', '');
    const v = args[0];
    return BOOL(!!v && v.__g8typedDict === true);
  },
  get_type_hints: (ctx, args) => {
    /* バッチ105 A2（G01-N2 是正）：ユーザー関数の注釈は定義時に定義側
     * スコープで評価され annDict として保持されている。文字列注釈
     * （PEP 563 等）を含まない関数は、その辞書がそのまま
     * get_type_hints の結果になる（コピーを返す）。文字列注釈・
     * クラス・モジュール対象は名前空間の評価が必要なため従来どおり
     * 未検証に倒す */
    const v = args && args[0];
    if (v && PyAPI.isFunc(v) && v.annDict && PyAPI.isDict(v.annDict)) {
      let hasStr = false;
      for (const e of v.annDict.__dict.values()) if (typeof e.v === 'string') hasStr = true;
      if (!hasStr) {
        const cp = DICT();
        for (const e of v.annDict.__dict.values()) dictSet(cp, e.k, e.v);
        return cp;
      }
    }
    return unverifiedFn('typing.get_type_hints', '注釈の評価には対象の名前空間が必要で、エンジンは保持していない')(ctx, args);
  },
  evaluate_forward_ref: unsupportedFn('typing.evaluate_forward_ref', '前方参照の評価には評価コンテキストが必要で、エンジンでは再現できない'),
  get_protocol_members: unsupportedFn('typing.get_protocol_members', 'プロトコルのメンバ情報はエンジンが保持していない'),
  is_protocol: unsupportedFn('typing.is_protocol', 'プロトコルかどうかの判定にはクラスの内部情報が必要で、エンジンが保持していない'),
  runtime_checkable: unverifiedFn('typing.runtime_checkable', 'プロトコルクラスへの runtime_checkable の適用はエンジンのクラス機構で再現できない'),
  overload: unverifiedFn('typing.overload', 'オーバーロードの登録簿はエンジンに無く、呼び出し意味論を再現できない'),
  get_overloads: unverifiedFn('typing.get_overloads', 'オーバーロードの登録簿はエンジンに無い'),
  clear_overloads: unverifiedFn('typing.clear_overloads', 'オーバーロードの登録簿はエンジンに無い'),
};

/* AnyStr は制約付き TypeVar の単例（str／bytes） */
const anyStrValue = _makeNative('typing.TypeVar', {
  name: 'AnyStr', constraints: [{ __builtin: 'str' }, { __builtin: 'bytes' }], bound: null,
  covariant: false, contravariant: false, inferVariance: false, default: undefined,
});
const textIOValue = _makeNative('typing._IOClass', {});
registerStdlibClass('typing._IOClass', {
  typeName: 'IO',
  repr: (ctx, self) => "<class 'typing." + self.data.clsName + "'>",
  // CONV-R8-PYENGINE 是正（裁定 (3)）：TextIO／BinaryIO の値そのものが
  // クラスなので、呼び出しでインスタンスを返す
  call: (ctx, self, args) => ctx.native(self.data.clsName === 'BinaryIO' ? 'typing.BinaryIO' : 'typing.TextIO', {}),
  /* バッチ88（F13-TYPE-01 是正）：BinaryIO／TextIO の | 受理経路（実
   * CPython 3.12.3 では IO 家族のクラスとして type.__or__／__ror__ で
   * 受理される）。従来は IO 本体（_SpecialForm 形）だけが接続され、
   * _IOClass 値の BinaryIO／TextIO は虚偽拒否されていた */
  binop: (ctx, self, op, other, reflected) => {
    if (op !== '|') return ctx.NOT_HANDLED;
    const otherOk = isUnionOperandForTyping(other) || isAliasNative(other)
      || (other && (other.__native === 'typing._SpecialForm' || other.__native === 'typing.TypeVar' || other.__native === 'typing.ParamSpec' || other.__native === 'typing._IOClass'));
    if (!otherOk) return ctx.NOT_HANDLED;
    checkNotGenericAliasOperand(ctx, other);
    /* バッチ89（CP0-4）：IO 家族×クラス様被演算子は types.UnionType で作る */
    const ut89 = tryUnionType89(ctx, reflected ? other : self, reflected ? self : other);
    if (ut89) return ut89;
    return makeUnion(ctx, reflected ? [other, self] : [self, other]);
  },
  // CONV-R8-PYENGINE 是正（裁定 (3) の追随）：クラスとしての基本属性。
  // __mro__ は実 CPython 3.12.3 実測どおり (TextIO, IO, Generic, object)
  // ／(BinaryIO, IO, Generic, object)。
  attrs: {
    __mro__: (ctx, self) => self.data.clsName === 'BinaryIO'
      ? TUPLE([ctx.ncls('typing.BinaryIO'), ctx.ncls('typing.IO'), ctx.ncls('typing.Generic'), { __type: 'object' }])
      : TUPLE([ctx.ncls('typing.TextIO'), ctx.ncls('typing.IO'), ctx.ncls('typing.Generic'), { __type: 'object' }]),
    __name__: (ctx, self) => self.data.clsName,
    __qualname__: (ctx, self) => self.data.clsName,
    __module__: 'typing',
  },
});
// CONV-R8-PYENGINE 是正（引き継ぎ裁定 (3)）：typing.IO／TextIO／BinaryIO
// のインスタンス用 def。階層（TextIO／BinaryIO → IO → Generic）と
// __mro__ は CPython 3.12.3 実測どおり。中身（ファイルオブジェクトとして
// の振る舞い）は再現せず、不透明なインスタンスとして扱う
registerStdlibClass('typing.IO', {
  typeName: 'IO',
  parents: ['typing.Generic'],
  construct: (ctx) => ctx.native('typing.IO', {}),
  classAttrs: { __mro__: (c2) => TUPLE([c2.ncls('typing.IO'), c2.ncls('typing.Generic'), { __type: 'object' }]) },
});
registerStdlibClass('typing.TextIO', {
  typeName: 'TextIO',
  parents: ['typing.IO'],
  construct: (ctx) => ctx.native('typing.TextIO', {}),
  classAttrs: { __mro__: (c2) => TUPLE([c2.ncls('typing.TextIO'), c2.ncls('typing.IO'), c2.ncls('typing.Generic'), { __type: 'object' }]) },
});
registerStdlibClass('typing.BinaryIO', {
  typeName: 'BinaryIO',
  parents: ['typing.IO'],
  construct: (ctx) => ctx.native('typing.BinaryIO', {}),
  classAttrs: { __mro__: (c2) => TUPLE([c2.ncls('typing.BinaryIO'), c2.ncls('typing.IO'), c2.ncls('typing.Generic'), { __type: 'object' }]) },
});
textIOValue.data = { clsName: 'TextIO' };
const binaryIOValue = _makeNative('typing._IOClass', { clsName: 'BinaryIO' });

registerStdlibModule('typing', {
  data: {
    ...formValues,
    ...supportsValues,
    TYPE_CHECKING: BOOL(false),
    Text: { __builtin: 'str' },
    AnyStr: anyStrValue,
    TextIO: textIOValue,
    BinaryIO: binaryIOValue,
  },
  functions: FUNCTIONS,
  classes: {
    ForwardRef: forwardRefDef,
    TypeVar: typeVarDef,
    TypeVarTuple: typeVarTupleDef,
    ParamSpec: paramSpecDef,
    ParamSpecArgs: paramSpecArgsDef,
    ParamSpecKwargs: paramSpecKwargsDef,
    TypeAliasType: typeAliasTypeDef,
    Generic: unverifiedClassDef('Generic', 'typing.Generic', 'Generic 自体の直接生成（Generic()／Generic[T]()）は再現できない。ジェネリッククラスの基底としての利用・添字・パラメータ化したクラスの生成は対応済み'),
    /* PYENGINE-TYPE-R32-01 是正（バッチ75）：Protocol のメタクラスは実
     * CPython 3.12.3 実測で typing._ProtocolMeta（従来は type に誤同定） */
    Protocol: Object.assign(unverifiedClassDef('Protocol', 'typing.Protocol', 'プロトコルの基底としての利用と isinstance 意味論はエンジンで再現できない'), { meta: 'typing._ProtocolMeta' }),
  },
});
