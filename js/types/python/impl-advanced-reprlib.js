/* 高度モード B7 G4：reprlib モジュール（19件）。
 * Repr クラスの切り詰め規則（maxlevel/maxtuple/maxdict/maxarray/maxlong/
 * maxstring/maxother/maxlist/maxset/maxfrozenset/maxdeque、fillvalue、indent）を
 * CPython の reprlib 実装どおりに再現する。aRepr は共有インスタンス。
 * recursive_repr は呼び出し可能性のあるネイティブとして実装し、再入時に
 * fillvalue を返す。 */
import { registerStdlibModule, registerStdlibClass, makeNative, registerRunStateReset } from './stdlib-registry.js';
import { NONE, I, isNum, isBool, isNone, isList, isTuple, isDict, isSet, isUnk, arity, noKwargs, dictPairs, dictKeyId } from './impl-advanced-g4-common.js';
import { pairsOfValue } from './impl-advanced-collections.js';

const REPR_ATTRS = ['maxlevel', 'maxtuple', 'maxdict', 'maxarray', 'maxlong', 'maxstring', 'maxother', 'maxlist', 'maxset', 'maxfrozenset', 'maxdeque', 'fillvalue', 'indent'];
/* F25B-02：repr_instance 経由になるマッピング亜種（バッチ101 A2b） */
const REPR_INSTANCE_MAP_TYPES = new Set(['collections.Counter', 'collections.OrderedDict', 'collections.defaultdict', 'collections.ChainMap', 'collections.UserDict']);
function defaultSettings() {
  return { maxlevel: 6, maxtuple: 6, maxdict: 4, maxarray: 5, maxlong: 40, maxstring: 30, maxother: 30, maxlist: 6, maxset: 6, maxfrozenset: 6, maxdeque: 6, fillvalue: '...', indent: null };
}
function truncateStr(s, limit, fillvalue) {
  if (s.length <= limit) return s;
  const i = Math.max(0, Math.floor((limit - 3) / 2));
  const j = Math.max(0, limit - 3 - i);
  return s.slice(0, i) + '...' + s.slice(s.length - j);
}
/* CPython 3.12.3 の reprlib.Repr._join の再現（B9-17 是正）。
 * indent が None でない場合、区切りは ',\n' + (maxlevel - level + 1) 回の
 * インデント文字列になり、末尾にもインデントが付く形で整形される。 */
function joinPieces(ctx, st, pieces, level) {
  if (st.indent === null || st.indent === undefined) return pieces.join(', ');
  if (!pieces.length) return '';
  let ind = st.indent;
  if (typeof ind === 'number') {
    if (ind < 0) ctx.err('ValueError', 'Repr.indent cannot be negative int (was ' + ind + ')', '');
    ind = ' '.repeat(ind);
  }
  if (typeof ind !== 'string') ctx.err('TypeError', 'Repr.indent must be a str, int or None', '');
  const sep = ',\n' + ind.repeat(Math.max(0, st.maxlevel - level + 1));
  const joined = ['', ...pieces, ''].join(sep);
  return ind.length ? joined.slice(1, -ind.length) : joined.slice(1);
}
function repr1Impl(ctx, st, v, level, seen) {
  if (isUnk(v)) return '...';
  if (typeof v === 'string') return truncateStr(ctx.repr(v), st.maxstring, st.fillvalue);
  if (isNum(v)) {
    const s = ctx.repr(v);
    /* バッチ101 A2b（F25B-08 是正）：float は CPython の reprlib では
     * repr_int の対象ではなく repr_instance 経由（maxother の文字列
     * 切り詰め）になる。従来は !v.f ガードで両上限を回避し無切り詰め
     * だった。int は従来どおり maxlong。 */
    if (v.f) return truncateStr(s, st.maxother, st.fillvalue);
    if (s.replace('-', '').length > st.maxlong) return truncateStr(s, st.maxlong, st.fillvalue);
    return s;
  }
  if (isBool(v) || isNone(v)) return ctx.repr(v);
  if (seen.has(v)) {
    if (isList(v)) return '[...]';
    if (isDict(v) || pairsOfValue(v)) return '{...}';
    if (isTuple(v)) return '(...)';
    return '...';
  }
  if (isList(v)) {
    /* バッチ100 A2（F24B-01 是正）：空コンテナはレベル枯渇時でも実
     * CPython 3.12.3 の reprlib どおり空形のまま表示する（array の
     * バッチ99是正と同機構を全コンテナ種へ拡張）。 */
    if (!v.__list.length) return '[]';
    if (level <= 0) return '[...]';
    seen.add(v);
    try {
      const n = v.__list.length;
      const parts = v.__list.slice(0, st.maxlist).map((x) => repr1Impl(ctx, st, x, level - 1, seen));
      if (n > st.maxlist) parts.push(st.fillvalue);
      return '[' + joinPieces(ctx, st, parts, level) + ']';
    } finally { seen.delete(v); }
  }
  if (isTuple(v)) {
    if (!v.__tuple.length) return '()'; /* バッチ100 A2（F24B-01） */
    if (level <= 0) return '(...)';
    seen.add(v);
    try {
      const n = v.__tuple.length;
      const parts = v.__tuple.slice(0, st.maxtuple).map((x) => repr1Impl(ctx, st, x, level - 1, seen));
      if (n > st.maxtuple) parts.push(st.fillvalue);
      /* 要素1個の末尾カンマは indent が None のときだけ（実物 _repr_iterable） */
      return '(' + joinPieces(ctx, st, parts, level) + (n === 1 && (st.indent === null || st.indent === undefined) ? ',' : '') + ')';
    } finally { seen.delete(v); }
  }
  /* バッチ101 A2b（F25B-02 是正）：マッピング亜種（Counter／OrderedDict／
   * defaultdict／ChainMap／UserDict）は CPython の reprlib では組み込み
   * dict の分岐ではなく repr_instance 経由になる＝型保持の通常 repr を
   * maxother で文字列切り詰めし、レベルは無視する。従来は pairsOfValue
   * 経由で素の dict 分岐（maxdict）に落ち型同一性を失っていた。
   * キー／値に未確定値を含む場合は従来の dict 分岐へ落とす（安全側）。 */
  if (v && REPR_INSTANCE_MAP_TYPES.has(v.__native)) {
    const mpairs = pairsOfValue(v);
    if (mpairs && !mpairs.some(([k, val]) => isUnk(k) || isUnk(val))) {
      return truncateStr(ctx.repr(v), st.maxother, st.fillvalue);
    }
  }
  if (isDict(v) || pairsOfValue(v)) {
    /* バッチ100 A2（F24B-01）：素の空 dict はレベル枯渇時でも '{}'。
     * pairsOfValue のみの他種マッピングは従来順序を保つ。 */
    if (isDict(v) && !pairsOfValue(v).length) return '{}';
    if (level <= 0) return '{...}';
    seen.add(v);
    try {
      const pairs = pairsOfValue(v);
      const parts = pairs.slice(0, st.maxdict).map(([k, val]) => repr1Impl(ctx, st, k, level - 1, seen) + ': ' + repr1Impl(ctx, st, val, level - 1, seen));
      if (pairs.length > st.maxdict) parts.push(st.fillvalue);
      return '{' + joinPieces(ctx, st, parts, level) + '}';
    } finally { seen.delete(v); }
  }
  if (isSet(v)) {
    seen.add(v);
    try {
      const n = v.__set.length;
      /* バッチ100 A2（F24B-01／F24B-02 是正）：frozenset は全レベルで
       * 型同一性を保ち frozenset(...) 形で表示する（従来は set と同一視
       * され、空形・要素形・切り詰め形の全てで型が落ちていた）。
       * 空形はレベル枯渇時でもそのまま表示する。 */
      if (v.__frozenSet) {
        if (!n) return 'frozenset()';
        if (level <= 0) return 'frozenset({...})';
        const fparts = v.__set.slice(0, st.maxfrozenset).map((x) => repr1Impl(ctx, st, x, level - 1, seen));
        if (n > st.maxfrozenset) fparts.push(st.fillvalue);
        return 'frozenset({' + joinPieces(ctx, st, fparts, level) + '})';
      }
      if (!n) return 'set()';
      if (level <= 0) return '{...}';
      const parts = v.__set.slice(0, st.maxset).map((x) => repr1Impl(ctx, st, x, level - 1, seen));
      if (n > st.maxset) parts.push(st.fillvalue);
      return '{' + joinPieces(ctx, st, parts, level) + '}';
    } finally { seen.delete(v); }
  }
  if (v && v.__native === 'collections.deque') {
    if (!v.data.items.length) return 'deque([])'; /* バッチ100 A2（F24B-01） */
    if (level <= 0) return 'deque([...])';
    seen.add(v);
    try {
      const items = v.data.items;
      const parts = items.slice(0, st.maxdeque).map((x) => repr1Impl(ctx, st, x, level - 1, seen));
      if (items.length > st.maxdeque) parts.push(st.fillvalue);
      return 'deque([' + joinPieces(ctx, st, parts, level) + '])';
    } finally { seen.delete(v); }
  }
  if (v && v.__native === 'array.array') {
    const items = v.data.items;
    /* バッチ99（F23-DISP-02）：空 array は実 CPython 3.12.3 の reprlib
     * どおり第2引数を省いた array('i') 形。レベル枯渇時でも空なら
     * 要素の切り詰めは起きないため、level 判定より先に処理する。 */
    if (!items.length) return "array('" + v.data.typecode + "')";
    if (level <= 0) return "array('" + v.data.typecode + "', [...])";
    /* バッチ98（F22-DISP-U）：文字型コード（'u'／'w'）の要素は格納形の
     * コードポイント数値ではなく文字として repr する。実 CPython
     * 3.12.3 の reprlib は array('u', ['a', 'b']) と要素リスト形のまま
     * （文字列形になるのは通常 repr／pprint 側だけ）ため、ここの形は
     * 要素リスト形を保ち、要素の変換だけを是正する。 */
    const isChar = v.data.typecode === 'u' || v.data.typecode === 'w';
    const parts = items.slice(0, st.maxarray).map((x) => repr1Impl(ctx, st, isChar && x && typeof x === 'object' && typeof x.v === 'number' ? String.fromCodePoint(Math.trunc(x.v)) : x, level - 1, seen));
    if (items.length > st.maxarray) parts.push(st.fillvalue);
    return "array('" + v.data.typecode + "', [" + joinPieces(ctx, st, parts, level) + '])';
  }
  const s = ctx.repr(v);
  return truncateStr(s, st.maxother, st.fillvalue);
}

const ReprDef = {
  typeName: 'Repr',
  /* 実 CPython 3.12.3：Repr(*, maxlevel=6, maxtuple=6, maxlist=6, maxarray=5,
   * maxdict=4, maxset=6, maxfrozenset=6, maxdeque=6, maxstring=30, maxlong=40,
   * maxother=30, fillvalue='...', indent=None)（キーワード専用。B9-17 是正：
   * 従来はキーワード引数を無言で無視していた）。 */
  construct: (ctx, args, kwargs) => {
    if (args && args.length) ctx.err('TypeError', 'Repr.__init__() takes 1 positional argument but ' + (args.length + 1) + ' were given', '');
    const st = defaultSettings();
    for (const k of Object.keys(kwargs || {})) {
      if (!REPR_ATTRS.includes(k)) ctx.err('TypeError', "Repr.__init__() got an unexpected keyword argument '" + k + "'", '');
      const v = kwargs[k];
      if (k === 'fillvalue') { st.fillvalue = typeof v === 'string' ? v : ctx.strOf(v); continue; }
      if (k === 'indent') {
        if (isNone(v)) st.indent = null;
        else if (isNum(v)) st.indent = Math.trunc(ctx.int(v));
        else if (typeof v === 'string') st.indent = v;
        else st.indent = v; /* 不正な型は _join 相当の整形時に TypeError */
        continue;
      }
      const n = ctx.int(v);
      if (n === null || n === undefined) ctx.err('TypeError', "'" + ctx.typeName(v) + "' object cannot be interpreted as an integer", '');
      st[k] = Math.trunc(n);
    }
    return ctx.native('reprlib.Repr', { st });
  },
  /* バッチ100 A2（PYI2-02 是正）：r.maxlevel = 2 のような属性代入が
   * 従来は属性バッグへ入り st に届かず、切り詰め設定が無効だった。
   * 設定属性への代入は construct と同じ検証で st へ反映する。 */
  setattr: (ctx, self, name, v) => {
    if (!REPR_ATTRS.includes(name)) {
      if (!self.__attrsBag) self.__attrsBag = new Map();
      self.__attrsBag.set(name, v);
      return;
    }
    const st = self.data.st;
    if (name === 'fillvalue') { st.fillvalue = typeof v === 'string' ? v : ctx.strOf(v); return; }
    if (name === 'indent') {
      if (isNone(v)) st.indent = null;
      else if (isNum(v)) st.indent = Math.trunc(ctx.int(v));
      else st.indent = v;
      return;
    }
    const n = ctx.int(v);
    if (n === null || n === undefined) ctx.err('TypeError', "'" + ctx.typeName(v) + "' object cannot be interpreted as an integer", '');
    st[name] = Math.trunc(n);
  },
  methods: {
    repr: (ctx, self, args) => { arity(ctx, args, 1, 1, 'repr'); return repr1Impl(ctx, self.data.st, args[0], self.data.st.maxlevel, new Set()); },
    repr1: (ctx, self, args) => {
      arity(ctx, args, 2, 2, 'repr1');
      const lv = ctx.int(args[1]);
      return repr1Impl(ctx, self.data.st, args[0], lv === null || lv === undefined ? 0 : Math.trunc(lv), new Set());
    },
  },
  attrs: {},
  truthy: () => true,
};
for (const a of REPR_ATTRS) {
  ReprDef.attrs[a] = (ctx, self) => {
    const v = self.data.st[a];
    if (a === 'fillvalue') return v;
    if (a === 'indent') return v === null ? NONE : (typeof v === 'string' ? v : (typeof v === 'number' ? I(v) : v));
    return I(v);
  };
}
const aReprNative = makeNative('reprlib.Repr', { st: defaultSettings() });
/* F2 是正：モジュール共有の aRepr 設定は実行ごとに初期値へ戻す */
registerRunStateReset(() => { aReprNative.data.st = defaultSettings(); });

/* recursive_repr(fillvalue='...') デコレータ：呼べるネイティブとして登録。
 * CPython の実装は「第1引数の同一性」で再入を判定する（__repr__ の self 用）。
 * ここでは第1引数の辞書キーID（同一性を含む）で判定する。 */
registerStdlibClass('reprlib.recursive_repr.wrapper', {
  typeName: 'recursive_repr',
  call: (ctx, self, args, kwargs) => {
    const first = args.length ? args[0] : self.data.fn;
    let key = null;
    try { key = dictKeyId(first); } catch (e) { key = null; }
    if (key === null || key === undefined) key = first;
    if (self.data.active.has(key)) return self.data.fillvalue;
    self.data.active.add(key);
    try { return ctx.call(self.data.fn, args); }
    finally { self.data.active.delete(key); }
  },
  truthy: () => true,
});
const RecursiveReprFactoryDef = {
  typeName: 'recursive_repr',
  construct: (ctx, args, kwargs) => {
    let fill = '...';
    if (args.length >= 1 && typeof args[0] === 'string') fill = args[0];
    if (kwargs && typeof kwargs.fillvalue === 'string') fill = kwargs.fillvalue;
    return ctx.native('reprlib.recursive_repr.decorator', { fill });
  },
  call: (ctx, self, args) => {
    arity(ctx, args, 1, 1, 'recursive_repr');
    return ctx.native('reprlib.recursive_repr.wrapper', { fn: args[0], fillvalue: self.data.fill, active: new Set() });
  },
  truthy: () => true,
};
registerStdlibClass('reprlib.recursive_repr.decorator', RecursiveReprFactoryDef);

registerStdlibModule('reprlib', {
  data: { aRepr: aReprNative },
  functions: {
    /* バッチ100 A2（PYI2-02）：モジュール repr は共有 aRepr の現在設定で
     * 評価する（実 CPython の reprlib.repr は aRepr.repr の委譲）。 */
    repr: (ctx, args) => { arity(ctx, args, 1, 1, 'repr'); const st = aReprNative.data.st; return repr1Impl(ctx, st, args[0], st.maxlevel, new Set()); },
  },
  classes: { Repr: ReprDef, recursive_repr: RecursiveReprFactoryDef },
});
