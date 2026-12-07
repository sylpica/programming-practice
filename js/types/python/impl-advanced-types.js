/* 高度モード B7 G4：types モジュール（41件）。
 * 型オブジェクト群は束ね値・参照中心（実体化は基盤外のものは未検証）。
 * MappingProxyType は辞書のライブビューとして、SimpleNamespace は
 * 属性名集合ごとの動的クラスとして、GenericAlias/CellType/MethodType/
 * NoneType は値として再現する。Ellipsis/NotImplemented の単例は
 * PyAPI から取得できないため、それらを返す構築は未検証。
 * 高度A7班是正：PyAPI が ELLIPSIS／NOTIMPLEMENTED 単例を公開したため、
 * EllipsisType()／NotImplementedType() は実単例を返すようになった。
 * あわせて3クラスに builtinTypes と typevalAlias を宣言し、
 * isinstance／==／is が type() の型値と一致するようになった。 */
import { registerStdlibModule, registerStdlibClass, nativeClassDef, STDLIB_MODULES } from './stdlib-registry.js';
import {
  NONE, BOOL, LIST, TUPLE, DICT, VIEW, ELLIPSIS, NOTIMPLEMENTED, isNone, isDict, arity, noKwargs, dictPairs, dictSet, dictGet, findKey, isCallableVal,
} from './impl-advanced-g4-common.js';
import { pairsOfValue } from './impl-advanced-collections.js';

/* PYENGINE-TYPE-R31-04 是正（バッチ74）：types 各クラスの実名（__name__／
 * __qualname__）と型表示。実 CPython 3.12.3 では登録名（FunctionType 等）
 * でなく素の型名（function 等）が __name__ で、repr は __module__ が
 * 'builtins' のためモジュール修飾なしの <class 'function'> になる。
 * CellType／MappingProxyType で確立した pyName／displayName の機構を
 * 家族全件へ一般化する（realName を渡した def に pyName と displayName を
 * 刻む。displayName は builtins 所属のため素名そのもの） */
function typeOnlyDef(typeName, createMsg, classAttrs, realName) {
  return {
    typeName,
    ...(realName ? { pyName: realName, displayName: realName } : {}),
    ...(classAttrs ? { classAttrs: { ...classAttrs } } : {}),
    construct: (ctx) => {
      if (createMsg) ctx.err('TypeError', createMsg, '');
      ctx.diag('types.' + typeName + ' の実体はこのエンジンでは生成できません');
      return ctx.unk('types.' + typeName + ' の値');
    },
    truthy: () => true,
  };
}

/* G03-R29-C01 是正（バッチ73）：実 CPython 3.12.3 では types の型28件中
 * 23件の __module__ は 'builtins'（残り5件 GenericAlias／SimpleNamespace／
 * UnionType／DynamicClassAttribute／_GeneratorWrapper は 'types'）。
 * 汎用導出（登録名の接頭辞）は types.* 登録では一律 'types' になるため、
 * builtins の22件（登録分。_GeneratorWrapper は登録外）は classAttrs への
 * 列挙で一括是正する（stdlibClassAttr／tryAttr の __ncls 分岐とも
 * classAttrs を汎用導出より先に引くため、クラス経由・getattr 経由・
 * インスタンスの type(x) 経由の全てに効く）。'types' の4件（GenericAlias／
 * UnionType／SimpleNamespace／DynamicClassAttribute）と、オラクルに無い
 * 3件（CapsuleType／FrameLocalsProxyType／LazyImportType）は列挙に入れず
 * 現行の扱いを変えない。 */
const BUILTINS_MODULE = { __module__: 'builtins' };

/* ---------- NoneType ---------- */
const NoneTypeDef = {
  typeName: 'NoneType',
  /* PYENGINE-TYPE-R31-04 是正（バッチ74）：名前は登録名と一致するが、repr は
   * builtins 所属のためモジュール修飾なし（<class 'NoneType'>。実測） */
  pyName: 'NoneType',
  displayName: 'NoneType',
  classAttrs: { ...BUILTINS_MODULE },
  builtinTypes: ['NoneType'],
  typevalAlias: 'NoneType',
  construct: (ctx, args) => { arity(ctx, args, 0, 0, 'NoneType'); return NONE; },
  truthy: () => true,
};

/* ---------- CellType ---------- */
const CellTypeDef = {
  typeName: 'cell',
  /* G03-R29-C01 副次表面（バッチ73）：実 CPython 3.12.3 では
   * CellType.__name__／__qualname__ は 'cell'、型表示は <class 'cell'>
   * （MappingProxyType の pyName／displayName と同じ機構で合わせる） */
  pyName: 'cell',
  displayName: 'cell',
  classAttrs: { ...BUILTINS_MODULE },
  construct: (ctx, args) => {
    arity(ctx, args, 0, 1, 'CellType');
    return ctx.native('types.CellType', { has: args.length === 1, value: args.length === 1 ? args[0] : null });
  },
  attrs: {
    cell_contents: (ctx, self) => {
      if (!self.data.has) ctx.err('ValueError', 'Cell is empty', '');
      return self.data.value;
    },
  },
  repr: (ctx, self) => '<cell at 0x...: ' + (self.data.has ? ctx.typeName(self.data.value) : 'empty') + '>',
  truthy: () => true,
};

/* ---------- MappingProxyType ---------- */
const MappingProxyDef = {
  typeName: 'mappingproxy',
  /* PYENGINE-TYPE-R28-53 是正（バッチ71）：実 CPython では型名そのものが
   * 'mappingproxy'（クラス名 MappingProxyType ではない）。
   * type(px).__name__／__qualname__ は pyName を優先し、クラス repr は
   * displayName で <class 'mappingproxy'> に、__module__ は 'builtins' に
   * 合わせる（実 3.12.3 実測） */
  pyName: 'mappingproxy',
  displayName: 'mappingproxy',
  classAttrs: { __module__: 'builtins' },
  /* PYENGINE-R27-02 是正（バッチ70）：mappingproxy は実 CPython では
   * collections.abc.Mapping のインスタンス（issubclass 側も同様） */
  parents: ['collections.abc.Mapping'],
  construct: (ctx, args) => {
    arity(ctx, args, 1, 1, 'MappingProxyType');
    const src = args[0];
    let d = null;
    if (isDict(src)) d = src;
    else if (src && src.__native && src.data && isDict(src.data.dict)) d = src.data.dict;
    else if (src && src.__native === 'types.MappingProxyType') d = src.data.mapping;
    /* PYENGINE-HASH-R29-03 補完（バッチ72）：ChainMap は内包 dict を
     * 持たないため従来は TypeError になっていた（実 CPython は
     * 任意のマッピングを受理する）。解決済みペアのスナップショット
     * を内包 dict とする（`|` 等の意味論は wrapped 経由で生きた
     * ChainMap へ委譲される） */
    else if (src && src.__native === 'collections.ChainMap') { const ps = pairsOfValue(src); if (ps) { d = DICT(); for (const [k, v] of ps) dictSet(d, k, v); } }
    /* XFUNC-CFN-F4-02 是正（バッチ79）：pick キーを含む dict リテラル／
     * dict() 構築は、キーの同一性が未確定なため実 dict を保持した中継値
     * （__relayDict 注記つき未確定値）として返る。実 CPython では通常の
     * dict であり mappingproxy の引数として受理されるため、中継値でも
     * 保持 dict を内包 dict として受理する（従来は型が「不明」扱いに
     * なり、mappingproxy() argument must be a mapping, not 不明 の虚偽
     * TypeError で停止していた） */
    else if (src && src.__unk && src.__relayDict) d = src.__relayDict;
    /* バッチ93（F18-HASH-02 是正）：素 UNK キーを含む dict リテラルは
     * 構築済み実 dict のスナップショット注記（__unkDictSnapshot）つき
     * 未確定値として返る。実 CPython では通常の dict であり受理される
     * ため、スナップショットを内包 dict として受理する（従来は素の
     * 未確定に潰れ、キー側形が虚偽 TypeError で全面拒否されていた） */
    else if (src && src.__unk && src.__unkDictSnapshot) d = src.__unkDictSnapshot;
    if (!d) ctx.err('TypeError', "mappingproxy() argument must be a mapping, not " + ctx.typeName(src), '');
    /* PYENGINE-HASH-R29-03 是正（バッチ72）：ラップ元そのものを
     * 保持する。実 CPython の mappingproxy はラップしたマッピング
     * の意味論（`|` の結果型・供給源プロファイル・repr）で振る舞う
     * ため、内包 dict だけではラップ型が落ちていた。proxy の proxy
     * は元のラップ元へ遡る */
    const wrapped = (src && src.__native === 'types.MappingProxyType' && src.data)
      ? (src.data.wrapped !== undefined ? src.data.wrapped : src.data.mapping)
      : (src && src.__unk && src.__unkDictSnapshot) ? src.__unkDictSnapshot : src;
    return ctx.native('types.MappingProxyType', { mapping: d, wrapped });
  },
  methods: {
    /* PYENGINE-HASH-R30-01 是正（バッチ73）：検索系（get／getitem／
     * contains）と等値はラップ元の意味論へ委譲する。実 CPython の
     * mappingproxy はラップしたマッピングの mp_subscript／mp_contains／
     * Mapping.get をそのまま使うため、__hash__／__eq__ のディスパッチ・
     * 計数・__missing__（Counter の 0、defaultdict の生成＋挿入）は
     * ラップ元と同一になる。従来は内包 dict への ID 照合（dictGet）
     * だけで、カスタムキーが引けず虚偽 KeyError／None／False を返し、
     * __missing__ も効かなかった。ラップ元がネイティブでない（平 dict
     * 等）場合は内包 dict を等価キー経路（ctx.dictGetEq）で引く */
    get: (ctx, self, args, kwargs) => {
      const w = self.data.wrapped !== undefined ? self.data.wrapped : self.data.mapping;
      const wd = w && w.__native ? nativeClassDef(w.__native) : null;
      if (wd && wd.methods && typeof wd.methods.get === 'function') return wd.methods.get(ctx, w, args, kwargs);
      arity(ctx, args, 1, 2, 'get');
      const v = ctx.dictGetEq ? ctx.dictGetEq(self.data.mapping, args[0]) : dictGet(self.data.mapping, args[0]);
      if (v === undefined && ctx.dictKeyRelScan) { /* バッチ93 フィニッシャー（N3 是正）：素 UNK キーとの三値引き（getitem／contains と同じ接続）。'same' はその値、'maybe' は未確定値（既定値で確定しない） */ const rs = ctx.dictKeyRelScan(self.data.mapping, args[0]); if (rs && rs.hit) return rs.hit.v; if (rs && rs.maybe) return ctx.unk('辞書の値'); }
      return v === undefined ? (args.length === 2 ? args[1] : NONE) : v;
    },
    /* PYENGINE-TYPE-R28-52 是正（バッチ71）：keys／values／items は
     * 実 CPython どおり辞書ビューを返す（従来は素の list で、等値が
     * 壊れていた）。元辞書へのライブビューになる */
    /* PYENGINE-HASH-R31-04 是正（バッチ74）：keys／items／values は
     * ラップ元のビューそのものを返す。実 CPython の mappingproxy は
     * ラップしたマッピングのビューをそのまま返すため、ビュー集合
     * 演算・反復の __hash__/__eq__ 計数はラップ元と同一になる
     * （probe 実測：proxy 経由と直接で全形一致。従来は内包 dict の
     * 素ビューを返し、所有者が proxy に潰れて計数が乖離していた）。
     * ラップ元がネイティブでない場合は従来のビュー生成に戻るが、
     * dict サブクラス値（__ucls）のラップでは所有者を dictsub として
     * 解決させる（__viewOwner を付けない） */
    keys: (ctx, self) => {
      const w = self.data.wrapped !== undefined ? self.data.wrapped : self.data.mapping;
      const wd = w && w.__native ? nativeClassDef(w.__native) : null;
      if (wd && wd.methods && typeof wd.methods.keys === 'function') return wd.methods.keys(ctx, w, [], {});
      const r = VIEW(self.data.mapping, 'keys'); r.__viewKind = 'keys';
      if (!(isDict(w) && w.__ucls)) r.__viewOwner = 'types.MappingProxyType';
      r.__viewSrc = self; return r;
    },
    values: (ctx, self) => {
      const w = self.data.wrapped !== undefined ? self.data.wrapped : self.data.mapping;
      const wd = w && w.__native ? nativeClassDef(w.__native) : null;
      if (wd && wd.methods && typeof wd.methods.values === 'function') return wd.methods.values(ctx, w, [], {});
      return VIEW(self.data.mapping, 'values');
    },
    items: (ctx, self) => {
      const w = self.data.wrapped !== undefined ? self.data.wrapped : self.data.mapping;
      const wd = w && w.__native ? nativeClassDef(w.__native) : null;
      if (wd && wd.methods && typeof wd.methods.items === 'function') return wd.methods.items(ctx, w, [], {});
      const r = VIEW(self.data.mapping, 'items'); r.__viewKind = 'items';
      if (!(isDict(w) && w.__ucls)) r.__viewOwner = 'types.MappingProxyType';
      r.__viewSrc = self; return r;
    },
    copy: (ctx, self) => { const d = DICT(); for (const [k, v] of dictPairs(self.data.mapping)) dictSet(d, k, v); return d; },
  },
  getitem: (ctx, self, key) => {
    if (key && key.__slice) return ctx.NOT_HANDLED;
    /* PYENGINE-HASH-R30-01 是正（バッチ73）：ラップ元へ委譲（同上）。
     * Counter／defaultdict ラップでは __missing__ が効き、UserDict／
     * ChainMap ラップでは各々の __getitem__ 計数になる */
    const w = self.data.wrapped !== undefined ? self.data.wrapped : self.data.mapping;
    const wd = w && w.__native ? nativeClassDef(w.__native) : null;
    if (wd && typeof wd.getitem === 'function') {
      const r = wd.getitem(ctx, w, key);
      if (r !== ctx.NOT_HANDLED) return r;
    }
    const v = ctx.dictGetEq ? ctx.dictGetEq(self.data.mapping, key) : dictGet(self.data.mapping, key);
    if (v === undefined && ctx.dictKeyRelScan) { /* バッチ93（F18-HASH-02 是正）：素 UNK キーとの三値引き。'same' はその値、'maybe' は未確定値（虚偽 KeyError にしない） */ const rs = ctx.dictKeyRelScan(self.data.mapping, key); if (rs && rs.hit) return rs.hit.v; if (rs && rs.maybe) return ctx.unk('辞書の値'); }
    if (v === undefined) {
      /* PYENGINE-HASH-R31-03 是正（バッチ74）：ラップ元が dict サブクラス
       * の値（ネイティブでないため上の委譲に届かない）の場合は、その
       * __missing__ へ委譲する（実 CPython の mappingproxy はラップ先の
       * mp_subscript をそのまま使う。バッチ73の是正は Counter／
       * defaultdict 等のネイティブ・ラップだけを固定していた）。
       * get／in は実物どおり __missing__ を発火させない */
      if (ctx.dictMissing) { const mv = ctx.dictMissing(w, key); if (mv !== undefined) return mv; }
      ctx.keyErr(key);
    }
    return v;
  },
  setitem: (ctx) => ctx.err('TypeError', "'mappingproxy' object does not support item assignment", 'mappingproxy は読み取り専用です'),
  delitem: (ctx) => ctx.err('TypeError', "'mappingproxy' object does not support item deletion", 'mappingproxy は読み取り専用です'), /* バッチ96 A1フィニッシャー（F20-DEL-03 隣接是正）：delitem の欠落で未確定添字の del が毒化短絡へ落ち無言成功していた（setitem と対で実 CPython どおり全世界 TypeError） */
  contains: (ctx, self, item) => {
    /* PYENGINE-HASH-R30-01 是正（バッチ73）：ラップ元へ委譲（同上） */
    const w = self.data.wrapped !== undefined ? self.data.wrapped : self.data.mapping;
    const wd = w && w.__native ? nativeClassDef(w.__native) : null;
    if (wd && typeof wd.contains === 'function') return wd.contains(ctx, w, item);
    const v = ctx.dictGetEq ? ctx.dictGetEq(self.data.mapping, item) : dictGet(self.data.mapping, item);
    if (v !== undefined) return true;
    /* バッチ93（F18-HASH-02 是正）：素 UNK キーとの対が未確定なら
     * 所属も未確定（null＝呼び出し側で未確定化）。従来は ID 引きの
     * ミスのまま虚偽 False になっていた */
    if (ctx.dictKeyRelScan) { const rs = ctx.dictKeyRelScan(self.data.mapping, item); if (rs && rs.hit) return true; if (rs && rs.maybe) return null; }
    return false;
  },
  len: (ctx, self) => self.data.mapping.__dict.size,
  iter: (ctx, self) => dictPairs(self.data.mapping).map(([k]) => k),
  /* PYENGINE-HASH-R29-03 是正（バッチ72）：ラップ元がネイティブの
   * ときはその repr で表示する（実 CPython では
   * mappingproxy(OrderedDict({1: 5})) の形になる） */
  repr: (ctx, self) => 'mappingproxy(' + (self.data.wrapped && self.data.wrapped.__native ? ctx.repr(self.data.wrapped) : ctx.repr(self.data.mapping)) + ')',
  str: (ctx, self) => ctx.strOf(self.data.mapping),
  eq: (ctx, self, other) => {
    /* PYENGINE-HASH-R30-01 是正（バッチ73）：等値もラップ元の意味論
     * （実 CPython では mappingproxy の等値はラップ先の等値そのもの。
     * UserDict／ChainMap ラップでは Mapping.__eq__ の合成コストが
     * そのまま乗る）。ラップ元に eq が無い場合は従来の内包 dict 比較 */
    const w = self.data.wrapped !== undefined ? self.data.wrapped : self.data.mapping;
    const wd = w && w.__native ? nativeClassDef(w.__native) : null;
    if (wd && typeof wd.eq === 'function') {
      const r = wd.eq(ctx, w, other);
      if (r === true || r === false) return r;
    }
    const op = pairsOfValue(other);
    if (op === null) return false;
    const pa = dictPairs(self.data.mapping);
    if (pa.length !== op.length) return false;
    /* PYENGINE-HASH-R29-01 是正（バッチ72）：キーの照合は等価キー
     * （findKey＝__eq__ 委譲）で行う。従来は ctx.eq（静的等価）の
     * 走査でカスタムキーが一致せず黙って False になっていた */
    for (const [k, v] of pa) {
      const i = findKey(ctx, op, k);
      if (i < 0) return false;
      const e = ctx.eq(v, op[i][1]);
      if (e !== true) return e;
    }
    return true;
  },
  hash: () => null,
  truthy: (ctx, self) => self.data.mapping.__dict.size > 0,
  binop: (ctx, self, op, other, reflected) => {
    if (op === '|') {
      /* PYENGINE-HASH-R29-03 是正（バッチ72）：ラップ元がネイティブ
       * のときは、その型の `|` 意味論へ委譲する（実 CPython 3.12.3
       * 実測：proxy(OD) | dict は OrderedDict を返し、回数も OD の
       * 合成どおり。proxy(UD) | dict は UserDict、proxy(Counter) は
       * Counter の規則）。委譲先が受理しない相手は従来の proxy
       * 自身の受理範囲（dict／Counter／proxy）へ落とす */
      const w = self.data.wrapped;
      if (w && w.__native) {
        const wd = nativeClassDef(w.__native);
        if (wd && wd.binop) {
          const r = wd.binop(ctx, w, op, other, reflected);
          if (r !== ctx.NOT_HANDLED) return r;
        }
      }
      /* PYENGINE-R27-02 是正（バッチ70）：mappingproxy.__or__／__ror__
       * が受理するのは平 dict／dict サブクラス値／Counter／proxy の
       * ときだけで、結果は平 dict。OrderedDict／defaultdict／
       * UserDict／ChainMap が相手のときは相手側の __ror__ が勝つ
       * （実 CPython 3.12.3 実測）ため NOT_HANDLED で委ねる。従来は
       * pairsOfValue が読める相手なら何でも平 dict 化していた */
      const ok = isDict(other) || (other && (other.__native === 'collections.Counter' || other.__native === 'types.MappingProxyType'));
      if (!ok) return ctx.NOT_HANDLED;
      const op2 = pairsOfValue(other);
      if (op2 === null) return ctx.NOT_HANDLED;
      const d = DICT();
      const first = reflected ? op2 : dictPairs(self.data.mapping);
      const second = reflected ? dictPairs(self.data.mapping) : op2;
      /* バッチ70 統合調整（py-adjust）：従来の ID ベース dictSet 転写は
       * 等価な別オブジェクトのキー（カスタム __eq__/__hash__）を重複
       * 登録し len が実 CPython より大きくなっていた。dict.__or__ の
       * 転写（0 回）は格納済みハッシュ引き継ぎの dictSetEq（hkPre=null
       * の eq 照合のみ）で等価キーを統合する */
      /* PYENGINE-HASH-R32-05 是正（バッチ75）：実 CPython の
       * mappingproxy.__or__ は dict.__or__ と同じく左辺を無探査で
       * 転写し、右辺だけを探査挿入する。従来は左辺も dictSetEq で
       * 挿入探査を発火させ、衝突時に __eq__ が1回過多だった
       * （実測：proxy | {k2:6} で実0／従来1、両方向とも）。
       * 左辺の供給元 dict が取れる場合はエントリ（ID・格納ハッシュ
       * 付き）をそのまま転写し、右辺は格納ハッシュ引き継ぎで
       * 探査挿入する。供給元が取れない形は従来経路を維持する */
      const srcDictOf = (val) => {
        if (val === self) return self.data.mapping;
        if (isDict(val)) return val;
        if (val && val.__native === 'collections.Counter' && val.data) return val.data.dict;
        if (val && val.__native === 'types.MappingProxyType' && val.data) return val.data.mapping;
        return null;
      };
      const setEq = (k, v) => { if (ctx.dictSetEq) ctx.dictSetEq(d, k, v, null); else dictSet(d, k, v); };
      const fd = srcDictOf(reflected ? other : self);
      if (fd) { for (const [id, e] of fd.__dict) d.__dict.set(id, { k: e.k, v: e.v, h: e.h }); }
      else for (const [k, v] of first) setEq(k, v);
      const sd = srcDictOf(reflected ? self : other);
      if (sd && ctx.dictSetEq) { for (const e of sd.__dict.values()) ctx.dictSetEq(d, e.k, e.v, e.h !== undefined ? e.h : null); }
      else for (const [k, v] of second) setEq(k, v);
      return d;
    }
    return ctx.NOT_HANDLED;
  },
};

/* ---------- GenericAlias ---------- */
/* CONV-R6-PYREF：__parameters__ の収集（実 CPython 3.12.3 実走で確認した意味論）。
 * 型変数（TypeVar／ParamSpec／TypeVarTuple）を引数から出現順に重複なく集める。
 * GenericAlias は params を、typing のエイリアスは args を再帰走査し、
 * Annotated は第1引数だけを走査する（メタデータ側の型変数は集めない）。
 * Literal は全引数を走査する（Literal[T] の __parameters__ は (T,)）。 */
function collectTypeParams(v, out) {
  if (!v || typeof v !== 'object') return;
  if (v.__native === 'typing.TypeVar' || v.__native === 'typing.ParamSpec' || v.__native === 'typing.TypeVarTuple') {
    if (!out.some((x) => x === v || (x.__native === v.__native && x.data && v.data && x.data.name !== undefined && x.data.name === v.data.name))) out.push(v);
    return;
  }
  if (v.__native === 'types.GenericAlias') { for (const p of v.data.params || []) collectTypeParams(p, out); return; }
  if (v.__native === 'typing._GenericAlias' || v.__native === 'typing._UnionGenericAlias') {
    const args = v.data.kind === 'annotated' ? [v.data.args[0]] : (v.data.args || []);
    for (const p of args) collectTypeParams(p, out);
    return;
  }
  if (v.__union) { for (const p of v.__union) collectTypeParams(p, out); return; }
  if (Array.isArray(v.__tuple)) { for (const p of v.__tuple) collectTypeParams(p, out); return; }
  if (Array.isArray(v.__list)) { for (const p of v.__list) collectTypeParams(p, out); return; }
}

/* PYENGINE-TYPE-F1-03 是正（バッチ76）：collections.abc.Callable の添字は
 * 実 CPython 3.12.3 では他の abc 総称別名と違い types.GenericAlias でなく
 * 専用クラス collections.abc._CallableGenericAlias を返す（__args__ の
 * 平坦化と repr の完全修飾も専用形）。判定は origin の限定名で行う */
const isAbcCallableAlias = (self) => !!(self && self.data && self.data.origin && self.data.origin.__ncls === 'collections.abc.Callable');
const GenericAliasDef = {
  typeName: 'GenericAlias',
  /* F1-03 是正（バッチ76）：abc.Callable 別名の実クラスだけを専用形にする */
  instanceClass: (self) => (isAbcCallableAlias(self) ? 'collections.abc._CallableGenericAlias' : 'types.GenericAlias'),
  construct: (ctx, args) => {
    arity(ctx, args, 2, 2, 'GenericAlias');
    const origin = args[0];
    let params;
    if (args[1] && args[1].__tuple) params = args[1].__tuple.slice();
    else params = [args[1]];
    return ctx.native('types.GenericAlias', { origin, params });
  },
  attrs: {
    /* PYENGINE-TYPE-F1-02 是正（バッチ76）：GenericAlias の __name__／
     * __qualname__ は実 CPython 3.12.3 では origin の名前へ委譲される
     * （list[int].__name__ == 'list'、collections.abc.Iterable[int] では
     * 'Iterable'、abc.Callable 別名では 'Callable'）。従来は属性自体が
     * 無く虚偽の AttributeError／hasattr False だった */
    __name__: (ctx, self) => gaName(ctx, self.data.origin),
    __qualname__: (ctx, self) => gaName(ctx, self.data.origin),
    __origin__: (ctx, self) => self.data.origin,
    __args__: (ctx, self) => {
      /* PYENGINE-TYPE-F1-03 是正（バッチ76）：abc.Callable 別名の
       * __args__ は実 CPython 3.12.3 では引数リストを平坦化した列＋
       * 戻り値型（Callable[[int], str].__args__ == (int, str)、
       * typing.Callable 側の R32-02 と同じ形）。get_args は実物でも
       * 包みを保持するため変更しない。Ellipsis 形は包みが無い */
      /* バッチ76 fin-py-3 是正（TYPE F1-03 残差／G76-G06-01）：abc 側は
       * 実 CPython 3.12.3 実測で None を NoneType へ正規化しない
       * （Callable[[int, str], None].__args__ == (int, str, None)、
       * 引数位置の None も同様）。正規化するのは typing.Callable
       * 側だけであり、当初実装は typing 側の規則を abc 側へ誤って
       * 一般化していた（テストピンも同方向に誤っていた） */
      /* バッチ81 是正（TYPE-ND-2）：タプル包みリスト先頭形の __args__ は
       * 平坦化しない（実 CPython 3.12.3 実測） */
      if (isAbcCallableAlias(self) && self.data.tupleListHead) return TUPLE(self.data.params.slice());
      if (isAbcCallableAlias(self) && Array.isArray(self.data.params[0] && self.data.params[0].__list)) return TUPLE([...self.data.params[0].__list, self.data.params[1]]);
      if (isAbcCallableAlias(self)) return TUPLE(self.data.params.slice());
      return TUPLE(self.data.params.slice());
    },
    // CONV-R6-PYREF 是正：従来は常に空タプルのスタブで、list[T] でも () を
    // 返していた。実 CPython どおり params から型変数を収集する。
    __parameters__: (ctx, self) => { const out = []; for (const p of self.data.params) collectTypeParams(p, out); return TUPLE(out); },
  },
  call: (ctx, self, args) => {
    // CONV-R6-PYREF 是正：実 CPython 3.12.3 では GenericAlias の呼び出しは
    // 元の型のコンストラクタへ委譲される（list[int]([1, 2]) == [1, 2]）。
    // 従来は一律に「呼び出しできません」の TypeError になっていた。
    return ctx.call(self.data.origin, args);
  },
  repr: (ctx, self) => {
    /* PYENGINE-TYPE-F1-03 是正（バッチ76）：abc.Callable 別名の repr は
     * 実 CPython 3.12.3 では完全修飾 'collections.abc.Callable[[int], str]'
     * で、引数リストの要素も素の型名で出す。従来は origin の素名と
     * リストのクラス表示が混ざり 'Callable[[<class 'int'>], str]' だった */
    if (isAbcCallableAlias(self)) {
      const ps = self.data.params.map((p) => (p && Array.isArray(p.__list) ? '[' + p.__list.map((x) => gaName(ctx, x)).join(', ') + ']' : gaName(ctx, p))).join(', ');
      return 'collections.abc.Callable[' + ps + ']';
    }
    const o = self.data.typingOriginName || gaName(ctx, self.data.origin); /* バッチ84（F9-TYPE-01）：typing.Generic／Protocol 由来は完全修飾で出す */
    /* バッチ79 是正（PYENGINE-TYPE F4-TYPE-04）：tuple[()] の添字は
     * 空タプル値で届き params は空になるため、従来は 'tuple[]' に
     * 化けていた（実 CPython 3.12.3 は 'tuple[()]'、__args__ は
     * 実物どおり空タプルのまま） */
    if (o === 'tuple' && self.data.params.length === 0) return 'tuple[()]';
    /* バッチ81 是正（TYPE-ND-3）：[()] 添字は params が空になるため
     * 従来は 'Iterable[]' 等に潰れていた。実 CPython 3.12.3 では
     * 空タプル引数を保持し 'Iterable[()]' と出す（types.GenericAlias
     * 一般で同形：list[()] も 'list[()]'） */
    if (self.data.params.length === 0) return o + '[()]';
    const ps = self.data.params.map((p) => gaName(ctx, p)).join(', ');
    return o + '[' + ps + ']';
  },
  eq: (ctx, self, other) => {
    if (!other || other.__native !== 'types.GenericAlias') return false;
    /* バッチ81 是正（TYPE-ND-2）：タプル包みリスト先頭形は通常リスト形と
     * 実 CPython 3.12.3 では == False（__args__ の形が違うため） */
    if (!!self.data.tupleListHead !== !!other.data.tupleListHead) return false;
    if (ctx.eq(self.data.origin, other.data.origin) !== true) return false;
    if (self.data.params.length !== other.data.params.length) return false;
    return self.data.params.every((p, i) => ctx.eq(p, other.data.params[i]) === true);
  },
  truthy: () => true,
};

/* 型引数の表示名（組み込み型・クラス値は素の名前で出す） */
function gaName(ctx, v) {
  if (typeof v === 'string') return v;
  /* バッチ85 fin-verify（V5-PY-14 是正）：星付き TypeVarTuple のマーカーは typing.Unpack[Ts] と出す */
  if (v && v.__unpackTs) return 'typing.Unpack[' + (v.__unpackTs.data && v.__unpackTs.data.name) + ']';
  /* F1-03 是正（バッチ76）の自己検査で検出：Ellipsis 引数は実 CPython
   * 3.12.3 では '...' と表示される（collections.abc.Callable[..., int]
   * や tuple[int, ...]。従来は 'Ellipsis' に落ちていた） */
  if (v && v.__ellipsis) return '...';
  if (v && v.__builtin) return v.__builtin;
  /* バッチ90（F15 G05-02 是正）：typing 定義クラス（BinaryIO／TextIO の
   * _IOClass 値、Supports*／IO 等の bareRepr 持ち _SpecialForm 値）は
   * GenericAlias の引数位置では実 CPython の _type_repr どおり
   * typing.X と出す（従来は ctx.repr へ落ちて <class 'typing.X'> に
   * なっていた。typing 側 argRepr のバッチ86 是正と同規則） */
  if (v && v.__native === 'typing._IOClass' && v.data && v.data.clsName) return 'typing.' + v.data.clsName;
  if (v && v.__native === 'typing._SpecialForm' && v.data && typeof v.data.bareRepr === 'string') { const m = /^<class '(typing\.[A-Za-z_]\w*)'>$/.exec(v.data.bareRepr); if (m) return m[1]; }
  // CONV-R7-PYENGINE 是正：ユーザー定義クラスも素の名前で出す（従来は
  // ctx.repr に落ちて "<class 'Box'>[int]" のような表示になっていた。
  // 実 CPython の GenericAlias 表示は Box[int]）
  if (v && v.__class) return v.cname;
  if (v && v.__ncls) { const d = nativeClassDef(v.__ncls); /* バッチ90（F15 G05-03）：io 具象クラスは _type_repr どおり _io.X で出す */ if (v.__ncls.startsWith('io.') && d && typeof d.displayName === 'string') return d.displayName; return d && d.typeName ? d.typeName : v.__ncls; }
  if (isNone(v)) return 'None';
  return ctx.repr(v);
}

/* PYENGINE-TYPE-F1-03 是正（バッチ76）：abc.Callable 別名専用の型を
 * GenericAlias のサブクラスとして登録する（実 CPython 3.12.3 実測：
 * type(collections.abc.Callable[[int], str]).__name__ ==
 * '_CallableGenericAlias'、__qualname__／__module__ も collections.abc）。
 * 別名値自体の __native は従来どおり types.GenericAlias のままで、実
 * クラスは GenericAliasDef.instanceClass が返す。
 * バッチ76 fin-py-3 是正（TYPE F1-03 残差）：実 CPython 3.12.3 では
 * collections.abc._CallableGenericAlias はモジュール属性としても
 * 実在する（hasattr True、dir(collections.abc) にも含まれる）。
 * 当初レーンの「直接参照は AttributeError が実物どおり」という
 * C-11 申告は誤りだったため、モジュール定義の classes へも同一定義
 * を載せて属性として露出させる（C-11 への影響：collections.abc の
 * モジュール属性＋1名。統括の再列挙で確定） */
const callableGenericAliasDef = Object.assign({}, GenericAliasDef, {
  typeName: '_CallableGenericAlias',
  parents: ['types.GenericAlias'],
});
registerStdlibClass('collections.abc._CallableGenericAlias', callableGenericAliasDef);
{
  const abcModDef = STDLIB_MODULES.get('collections.abc');
  if (abcModDef) {
    abcModDef.classes = abcModDef.classes || {};
    if (!('_CallableGenericAlias' in abcModDef.classes)) abcModDef.classes._CallableGenericAlias = callableGenericAliasDef;
  }
}

/* ---------- UnionType ---------- */
const UnionTypeDef = {
  typeName: 'UnionType',
  construct: (ctx) => ctx.err('TypeError', "cannot create 'types.UnionType' instances", '和集合型は int | str のような式で作ります'),
  truthy: () => true,
};

/* ---------- MethodType ---------- */
const MethodTypeDef = {
  typeName: 'method',
  /* PYENGINE-TYPE-R31-04 是正（バッチ74）：実名 method／表示 <class 'method'> */
  pyName: 'method',
  displayName: 'method',
  classAttrs: { ...BUILTINS_MODULE },
  construct: (ctx, args) => {
    arity(ctx, args, 2, 2, 'MethodType');
    /* 実 CPython 3.12.3：第1引数が呼び出し可能でなければ TypeError（B9-21 是正） */
    if (!isCallableVal(args[0])) ctx.err('TypeError', 'first argument must be callable', '');
    return ctx.native('types.MethodType', { fn: args[0], obj: args[1] });
  },
  attrs: {
    __func__: (ctx, self) => self.data.fn,
    __self__: (ctx, self) => self.data.obj,
  },
  call: (ctx, self, args) => ctx.call(self.data.fn, [self.data.obj, ...args]),
  repr: (ctx, self) => '<bound method>',
  truthy: () => true,
};

/* ---------- SimpleNamespace（単一の共有 def） ----------
 * エンジンの eqVal は限定名が異なるネイティブ同士を無条件に不等とするため、
 * 属性ごとに別クラスを作ると == が再現できない。単一 def を共有し、属性の
 * getter は構築時に必要な名前だけ def.attrs へ動的に足す（getter は各
 * インスタンスの data から読む）。 */
const SimpleNamespaceDef = {
  typeName: 'SimpleNamespace',
  construct: (ctx, args, kwargs) => simpleNamespaceConstruct(ctx, args, kwargs),
  attrs: {},
  repr: (c2, self) => 'namespace(' + [...self.data.attrs.entries()].map(([k, v]) => k + '=' + c2.repr(v)).join(', ') + ')',
  eq: (c2, self, other) => {
    if (!other || !other.__native || !other.data || !other.data.sn) return false;
    if (self.data.attrs.size !== other.data.attrs.size) return false;
    for (const [k, v] of self.data.attrs) {
      if (!other.data.attrs.has(k)) return false;
      if (c2.eq(v, other.data.attrs.get(k)) !== true) return false;
    }
    return true;
  },
  // CONV-R5-PYENGINE：実 CPython の SimpleNamespace は __eq__ を持ち
  // __hash__ が None のため unhashable（3.12.3 実走で TypeError を確認）。
  hash: () => null,
  truthy: () => true,
  /* PYENGINE-R16-11 是正（同根の隣接表面：argparse.Namespace と同じ）：
   * 動的属性代入・削除は __dict__（data.attrs）自体へ反映し、vars()／
   * __dict__ もそこから返す（従来は属性バッグへ分離され repr 等に
   * 現れなかった）。 */
  setattr: (c2, self, name, v) => { ensureSnAttr(name); self.data.attrs.set(name, v); },
  delattr: (c2, self, name) => {
    if (!self.data.attrs.has(name)) c2.err('AttributeError', "'types.SimpleNamespace' object has no attribute '" + name + "'", '');
    self.data.attrs.delete(name);
  },
  dictOf: (c2, self) => {
    const d = DICT();
    for (const [k, v] of self.data.attrs) dictSet(d, k, v);
    return d;
  },
};
function ensureSnAttr(name) {
  if (!(name in SimpleNamespaceDef.attrs)) {
    SimpleNamespaceDef.attrs[name] = (c2, self) => {
      if (!self.data.attrs.has(name)) c2.err('AttributeError', "'types.SimpleNamespace' object has no attribute '" + name + "'", '');
      return self.data.attrs.get(name);
    };
  }
}
function simpleNamespaceConstruct(ctx, args, kwargs) {
  let initial = [];
  if (args.length > 1) ctx.err('TypeError', 'SimpleNamespace() の位置引数は最大で1つです', '');
  if (args.length === 1) {
    const pairs = pairsOfValue(args[0]);
    if (pairs) initial = pairs.map(([k, v]) => [typeof k === 'string' ? k : ctx.strOf(k), v]);
    else {
      const arr = ctx.iterable(args[0]);
      if (arr === null || arr === undefined || (arr && arr.__unk)) return ctx.unk('SimpleNamespace の値');
      initial = arr.map((p) => {
        const kv = ctx.iterable(p);
        return [kv[0], kv[1]];
      });
    }
  }
  const attrs = new Map();
  for (const [k, v] of initial) attrs.set(k, v);
  for (const k of Object.keys(kwargs || {})) attrs.set(k, kwargs[k]);
  for (const k of attrs.keys()) ensureSnAttr(k);
  return ctx.native('types.SimpleNamespace', { sn: true, attrs });
}
const SimpleNamespaceBaseDef = SimpleNamespaceDef;

function classOnlyDef(typeName, createMsg, classAttrs, realName) { return typeOnlyDef(typeName, createMsg, classAttrs, realName); }

registerStdlibModule('types', {
  functions: {
    coroutine: (ctx, args) => { arity(ctx, args, 1, 1, 'coroutine'); ctx.diag('types.coroutine はジェネレータをコルーチン化する変換で、このエンジンでは再現できません'); return ctx.unk('coroutine() の結果'); },
    get_original_bases: (ctx) => { ctx.diag('types.get_original_bases はクラス作成機構に依存するため再現できません'); return ctx.unk('get_original_bases() の結果'); },
    new_class: (ctx) => { ctx.diag('types.new_class はクラスを生成する仕組みがこのエンジンにはないため再現できません'); return ctx.unk('new_class() の結果'); },
    prepare_class: (ctx) => { ctx.diag('types.prepare_class はクラスを生成する仕組みがこのエンジンにはないため再現できません'); return ctx.unk('prepare_class() の結果'); },
    resolve_bases: (ctx) => { ctx.diag('types.resolve_bases はクラス作成機構に依存するため再現できません'); return ctx.unk('resolve_bases() の結果'); },
  },
  classes: {
    NoneType: NoneTypeDef,
    CellType: CellTypeDef,
    MappingProxyType: MappingProxyDef,
    GenericAlias: GenericAliasDef,
    UnionType: UnionTypeDef,
    MethodType: MethodTypeDef,
    SimpleNamespace: SimpleNamespaceBaseDef,
    /* PYENGINE-TYPE-R31-04 是正（バッチ74）：第4引数は実 CPython 3.12.3 の
     * __name__／__qualname__（全件実測）。LambdaType の実名も function */
    FunctionType: classOnlyDef('FunctionType', undefined, BUILTINS_MODULE, 'function'),
    LambdaType: classOnlyDef('FunctionType', undefined, BUILTINS_MODULE, 'function'),
    BuiltinFunctionType: classOnlyDef('BuiltinFunctionType', undefined, BUILTINS_MODULE, 'builtin_function_or_method'),
    BuiltinMethodType: classOnlyDef('BuiltinMethodType', undefined, BUILTINS_MODULE, 'builtin_function_or_method'),
    GeneratorType: classOnlyDef('GeneratorType', "cannot create 'generator' instances", BUILTINS_MODULE, 'generator'),
    CoroutineType: classOnlyDef('CoroutineType', "cannot create 'coroutine' instances", BUILTINS_MODULE, 'coroutine'),
    AsyncGeneratorType: classOnlyDef('AsyncGeneratorType', "cannot create 'async_generator' instances", BUILTINS_MODULE, 'async_generator'),
    CodeType: classOnlyDef('CodeType', undefined, BUILTINS_MODULE, 'code'),
    FrameType: classOnlyDef('FrameType', undefined, BUILTINS_MODULE, 'frame'),
    TracebackType: classOnlyDef('TracebackType', undefined, BUILTINS_MODULE, 'traceback'),
    ModuleType: classOnlyDef('ModuleType', undefined, BUILTINS_MODULE, 'module'),
    GetSetDescriptorType: classOnlyDef('getset_descriptor', undefined, BUILTINS_MODULE, 'getset_descriptor'),
    MemberDescriptorType: classOnlyDef('member_descriptor', undefined, BUILTINS_MODULE, 'member_descriptor'),
    MethodDescriptorType: classOnlyDef('method_descriptor', undefined, BUILTINS_MODULE, 'method_descriptor'),
    WrapperDescriptorType: classOnlyDef('wrapper_descriptor', undefined, BUILTINS_MODULE, 'wrapper_descriptor'),
    ClassMethodDescriptorType: classOnlyDef('classmethod_descriptor', undefined, BUILTINS_MODULE, 'classmethod_descriptor'),
    MethodWrapperType: classOnlyDef('method-wrapper', undefined, BUILTINS_MODULE, 'method-wrapper'),
    /* CAT-R10-04 是正（バッチ53）：CapsuleType（3.13 追加）／
       FrameLocalsProxyType（3.15 追加）／LazyImportType（3.15 追加）は
       実 CPython 3.12.3 に存在しない（hasattr False）。項目は unsupported。
       RG-849(8) と同様に名指し未対応停止へ統一する（従来は未確定値で完走）。 */
    CapsuleType: {
      typeName: 'PyCapsule',
      construct: (ctx) => { ctx.err('未対応', 'types.CapsuleType は本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため。3.13 で追加）', ''); },
      truthy: () => true,
    },
    FrameLocalsProxyType: {
      typeName: 'FrameLocalsProxy',
      construct: (ctx) => { ctx.err('未対応', 'types.FrameLocalsProxyType は本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため。3.15 で追加）', ''); },
      truthy: () => true,
    },
    LazyImportType: {
      typeName: 'LazyImportType',
      construct: (ctx) => { ctx.err('未対応', 'types.LazyImportType は本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため。3.15 で追加）', ''); },
      methods: {
        resolve: (ctx) => { ctx.err('未対応', 'types.LazyImportType.resolve は本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため。3.15 で追加）', ''); },
      },
      truthy: () => true,
    },
    DynamicClassAttribute: classOnlyDef('DynamicClassAttribute'),
    EllipsisType: {
      typeName: 'ellipsis',
      /* PYENGINE-TYPE-R31-04 是正（バッチ74）：実名 ellipsis／表示 <class 'ellipsis'> */
      pyName: 'ellipsis',
      displayName: 'ellipsis',
      classAttrs: { ...BUILTINS_MODULE },
      builtinTypes: ['ellipsis'],
      typevalAlias: 'ellipsis',
      construct: (ctx, args) => { arity(ctx, args, 0, 0, 'EllipsisType'); return ELLIPSIS; },
      truthy: () => true,
    },
    NotImplementedType: {
      typeName: 'NotImplementedType',
      /* PYENGINE-TYPE-R31-04 是正（バッチ74）：名前は一致するが repr は
       * モジュール修飾なし（<class 'NotImplementedType'>。実測） */
      pyName: 'NotImplementedType',
      displayName: 'NotImplementedType',
      classAttrs: { ...BUILTINS_MODULE },
      builtinTypes: ['NotImplementedType'],
      typevalAlias: 'NotImplementedType',
      construct: (ctx, args) => { arity(ctx, args, 0, 0, 'NotImplementedType'); return NOTIMPLEMENTED; },
      truthy: () => true,
    },
  },
});
