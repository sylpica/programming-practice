/* 高度モード B7 G4：dataclasses モジュール（14件）。
 * @dataclass デコレータはユーザー定義クラスの内部（cenv）へ __init__ 等を
 * 注入する必要があり、現基盤にクラス内部への介入フックがないため未検証。
 * make_dataclass は動的クラス登録で実体化でき、生成したクラスについては
 * fields/is_dataclass/asdict/astuple/replace を含め忠実に再現する。
 * __post_init__ はモジュール属性として存在しない（実在しない項目）ため
 * 登録しない（未対応）。 */
import { registerStdlibModule, registerStdlibClass, registerStdlibException, makeNative, registerRunStateReset } from './stdlib-registry.js';
import {
  NUM, BOOL, NONE, LIST, TUPLE, DICT, isNone, isList, isDict, isUnk, isFunc, isNum, isBool, arity, dictGet, dictSet, dictPairs, toArray,
} from './impl-advanced-g4-common.js';
import { lookupClassChain, callWithKwargs } from './impl-advanced-g5-common.js';
import { pairsOfValue } from './impl-advanced-collections.js';

registerStdlibException('dataclasses.FrozenInstanceError', ['AttributeError']);

const MissingSentinel = makeNative('dataclasses.MISSING', {});
const KwOnlySentinel = makeNative('dataclasses.KW_ONLY', {});

function isFieldNative(v) { return v && v.__native === 'dataclasses.Field'; }
function fieldFn(ctx, args, kwargs) {
  const kw = kwargs || {};
  const hasDefault = 'default' in kw;
  const hasFactory = 'default_factory' in kw;
  if (hasDefault && hasFactory) ctx.err('ValueError', 'cannot specify both default and default_factory', '');
  return makeNative('dataclasses.Field', {
    name: null,
    type: NONE,
    default: hasDefault ? kw.default : MissingSentinel,
    defaultFactory: hasFactory ? kw.default_factory : MissingSentinel,
    init: 'init' in kw ? ctx.truthy(kw.init) === true : true,
    repr: 'repr' in kw ? ctx.truthy(kw.repr) === true : true,
    compare: 'compare' in kw ? ctx.truthy(kw.compare) === true : true,
    kwOnly: 'kw_only' in kw ? ctx.truthy(kw.kw_only) === true : false,
  });
}
const FieldDef = {
  typeName: 'Field',
  construct: (ctx) => ctx.err('TypeError', 'Field は dataclasses.field() で作ります（直接は実体化できません）', ''),
  attrs: {
    name: (ctx, self) => (self.data.name === null ? NONE : self.data.name),
    type: (ctx, self) => self.data.type,
    default: (ctx, self) => self.data.default,
    default_factory: (ctx, self) => self.data.defaultFactory,
  },
  repr: () => 'Field(...)',
  truthy: () => true,
};

let dcSeq = 0;
/* F2 是正：dataclass の限定名連番は実行ごとに初期化する */
registerRunStateReset(() => { dcSeq = 0; });
function makeDataclassFn(ctx, args, kwargs) {
  arity(ctx, args, 2, 2, 'make_dataclass');
  const clsName = args[0];
  if (typeof clsName !== 'string') ctx.err('TypeError', 'make_dataclass() のクラス名には文字列を使ってください', '');
  const fieldsArg = toArray(ctx, args[1], 'make_dataclass');
  if (fieldsArg === null) return ctx.unk('make_dataclass の型');
  const kw = kwargs || {};
  const frozen = 'frozen' in kw ? ctx.truthy(kw.frozen) === true : false;
  const eqOn = 'eq' in kw ? ctx.truthy(kw.eq) === true : true;
  /* PYENGINE-R20-07 是正（バッチ63）：order= と bases= を実装する
   * （従来は bases= を無視し、order=True でも順序メソッドを生成して
   * いなかった）。order=True は eq=False と組み合わせると実 CPython
   * 3.12.3 どおり ValueError（'eq must be true if order is true'）。 */
  const orderOn = 'order' in kw ? ctx.truthy(kw.order) === true : false;
  if (orderOn && !eqOn) ctx.err('ValueError', 'eq must be true if order is true', '');
  let bases = [];
  if ('bases' in kw && kw.bases !== undefined) {
    const ba = toArray(ctx, kw.bases, 'make_dataclass');
    if (ba === null) return ctx.unk('make_dataclass の型');
    bases = ba;
  }
  const baseLookup = (name) => {
    for (const b of bases) {
      if (b && b.__class) { const v = lookupClassChain(b, name); if (v !== undefined) return v; }
    }
    return undefined;
  };
  /* PYENGINE-R21-12 是正（バッチ64）：namespace= を実装する（従来は
   * 完全に無視されていた）。実 CPython の make_dataclass は namespace
   * の内容をクラス辞書として使う：関数はメソッドになり、平文値は
   * クラス属性になる。 */
  let nsEntries = [];
  if ('namespace' in kw && kw.namespace !== undefined && !isNone(kw.namespace)) {
    const pairs = pairsOfValue(kw.namespace, ctx);
    if (pairs === null) ctx.err('TypeError', 'make_dataclass() の namespace には辞書（マッピング）を渡してください', '');
    nsEntries = pairs;
  }
  const nsLookup = (name) => {
    for (const [k, v] of nsEntries) if (k === name) return v;
    return undefined;
  };
  /* def.eq／def.hash は eqVal／dictKeyId から静的 ctx（呼び出し能力
   * 無し）で呼ばれるため、基底 dunder の発火には生成時の stdlibCtx を
   * 保持して使う（construct のたびに現在の ctx へ更新する）。 */
  let liveCtx = ctx;
  const callBase = (fn, self, args) => callWithKwargs(liveCtx, { __bound: true, fn, instance: self }, args, {});
  /* フィールド仕様の正規化：name / (name, type) / (name, type, Field) */
  const specs = [];
  let kwOnlyMode = false;
  for (const el of fieldsArg) {
    // CONV-R2-PYREF：CPython 3.12.3 実走では、裸の KW_ONLY をフィールド列に
    // 置くと TypeError（len() を持たない）。正しい綴りは (名前, KW_ONLY) の
    // タプル形で、これはフィールドではなく「以降キーワード専用」の
    // 疑似フィールドとして扱われる（Lib/dataclasses.py の _is_type 照合）。
    if (el === KwOnlySentinel) ctx.err('TypeError', "object of type '_KW_ONLY_TYPE' has no len()", '');
    let name = null, type = NONE, fieldObj = null, nParts = 0;
    if (typeof el === 'string') name = el;
    else {
      const parts = toArray(ctx, el, 'make_dataclass');
      nParts = parts ? parts.length : 0;
      if (!parts || !parts.length || typeof parts[0] !== 'string') ctx.err('TypeError', 'フィールド指定は名前の文字列かタプルで渡してください', '');
      if (parts.length >= 2 && parts[1] === KwOnlySentinel) { kwOnlyMode = true; continue; }
      name = parts[0];
      if (parts.length >= 2) type = parts[1];
      if (parts.length >= 3) fieldObj = parts[2];
    }
    const spec = { name, type, init: true, repr: true, compare: true, kwOnly: kwOnlyMode, hasDefault: false, default: null, factory: null };
    if (fieldObj && isFieldNative(fieldObj)) {
      spec.init = fieldObj.data.init; spec.repr = fieldObj.data.repr; spec.compare = fieldObj.data.compare;
      if (fieldObj.data.kwOnly) spec.kwOnly = true;
      if (fieldObj.data.default !== MissingSentinel) { spec.hasDefault = true; spec.default = fieldObj.data.default; }
      if (fieldObj.data.defaultFactory !== MissingSentinel) spec.factory = fieldObj.data.defaultFactory;
    } else if (nParts >= 3) {
      // D-R10-15：3要素タプルの第3要素が Field でなければ、それ自体が
      // 既定値（実 CPython の make_dataclass の規則）。ミュータブルな
      // 既定値は実物どおり ValueError。
      if (fieldObj && (fieldObj.__list || fieldObj.__dict || fieldObj.__set || fieldObj.__bytearray)) ctx.err('ValueError', 'mutable default ' + ctx.typeName(fieldObj) + ' for field ' + name + ' is not allowed: use default_factory', '');
      spec.hasDefault = true; spec.default = fieldObj;
    }
    specs.push(spec);
  }
  /* 既定値のあるフィールドの後ろに既定値なしは置けない。
   * PYENGINE-R11-14 是正：この順序規則は __init__ の引数列だけの規則であり、
   * init=False フィールドは引数にならないため、既定値の有無にかかわらず
   * 規則の対象外（実 CPython 3.12.3 実測：field(default=5, init=False) の
   * 後に非既定値フィールドを置ける）。kw_only フィールドも従来どおり対象外。 */
  let seenDefault = false;
  for (const s of specs) {
    if (!s.init || s.kwOnly) continue;
    if (s.hasDefault || s.factory) seenDefault = true;
    else if (seenDefault) ctx.err('TypeError', "non-default argument '" + s.name + "' follows default argument", '');
  }
  const qualname = 'dataclasses.generated.' + clsName + '#' + (dcSeq++);
  const fieldObjs = specs.map((s) => {
    const f = makeNative('dataclasses.Field', {
      name: s.name, type: s.type,
      default: s.hasDefault ? s.default : MissingSentinel,
      defaultFactory: s.factory || MissingSentinel,
      init: s.init, repr: s.repr, compare: s.compare, kwOnly: s.kwOnly,
    });
    return f;
  });
  const def = {
    typeName: clsName,
    dataclassInfo: { fields: fieldObjs, specs, frozen, eqOn, orderOn, bases },
    userBases: bases.filter((b) => b && b.__class),
    /* PYENGINE-R20-07 是正：bases= のユーザー定義基底クラスの属性
     * （通常メソッド・クラス属性）を生成クラスから引けるようにする。
     * stdlibNativeAttr／stdlibNativeCall の attrFallback 経路で使われる。 */
    attrFallback: (c2, self, name) => {
      /* PYENGINE-R21-12 是正：namespace= の項目をクラス属性として引く。
       * 関数はインスタンスへ束縛してメソッドにする */
      const nv = nsLookup(name);
      if (nv !== undefined) return isFunc(nv) ? { __bound: true, fn: nv, instance: self } : nv;
      for (const b of bases) {
        if (b && b.__class) {
          const v = lookupClassChain(b, name);
          if (v !== undefined) return isFunc(v) ? { __bound: true, fn: v, instance: self } : v;
        }
        if (b && b.__ncls) {
          const bd = nativeClassDef(b.__ncls);
          if (bd && bd.attrs && name in bd.attrs) return typeof bd.attrs[name] === 'function' ? bd.attrs[name](c2, self) : bd.attrs[name];
        }
      }
      return undefined;
    },
    compare: (c2, self, op, other) => {
      if (orderOn) {
        if (!other || other.__native !== qualname) return null;
        let c = 0;
        for (const s of specs) {
          if (!s.compare) continue;
          const fa = self.data.attrs.get(s.name), fb = other.data.attrs.get(s.name);
          const et = c2.truthy(c2.compare('==', fa, fb));
          if (et === null) return null;
          if (!et) { const lt = c2.truthy(c2.compare('<', fa, fb)); if (lt === null) return null; c = lt ? -1 : 1; break; }
        }
        return op === '<' ? c < 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : c >= 0;
      }
      const bn = { '<': '__lt__', '<=': '__le__', '>': '__gt__', '>=': '__ge__' }[op];
      const bf = bn ? baseLookup(bn) : undefined;
      if (bf !== undefined && isFunc(bf)) {
        const r = callWithKwargs(c2, { __bound: true, fn: bf, instance: self }, [other], {});
        if (isUnk(r)) return null;
        return c2.truthy(r);
      }
      return null;
    },
    binop: (c2, self, op, other, reflected) => {
      if (!['<', '<=', '>', '>='].includes(op)) return c2.NOT_HANDLED;
      const L = reflected ? other : self, R = reflected ? self : other;
      if (orderOn) {
        if (!R || R.__native !== qualname || !L || L.__native !== qualname) return c2.NOT_HANDLED;
        for (const s of specs) {
          if (!s.compare) continue;
          const fa = L.data.attrs.get(s.name), fb = R.data.attrs.get(s.name);
          const et = c2.truthy(c2.compare('==', fa, fb));
          if (et === null) return c2.NOT_HANDLED;
          if (!et) return c2.compare(op, fa, fb);
        }
        return BOOL(op === '<=' || op === '>=');
      }
      // order でない場合は基底クラスの順序 dunder を継承する
      const bn = { '<': '__lt__', '<=': '__le__', '>': '__gt__', '>=': '__ge__' }[op];
      const bf = baseLookup(bn);
      if (bf !== undefined && isFunc(bf) && L && L.__native === qualname) {
        const r = callWithKwargs(c2, { __bound: true, fn: bf, instance: L }, [R], {});
        return isUnk(r) ? c2.NOT_HANDLED : r;
      }
      return c2.NOT_HANDLED;
    },
    construct: (c2, a2, kw2) => {
      liveCtx = c2;
      const attrs = new Map();
      const positional = specs.filter((s) => s.init && !s.kwOnly);
      if (a2.length > positional.length) c2.err('TypeError', clsName + '.__init__() takes ' + (positional.length + 1) + ' positional arguments but ' + (a2.length + 1) + ' were given', '');
      const filled = new Set();
      a2.forEach((v, i) => { attrs.set(positional[i].name, v); filled.add(positional[i].name); });
      for (const k of Object.keys(kw2 || {})) {
        const spec = specs.find((s) => s.name === k && s.init);
        if (!spec) c2.err('TypeError', clsName + '.__init__() got an unexpected keyword argument \'' + k + '\'', '');
        if (filled.has(k)) c2.err('TypeError', clsName + '.__init__() got multiple values for argument \'' + k + '\'', '');
        attrs.set(k, kw2[k]); filled.add(k);
      }
      for (const s of specs) {
        if (!s.init) {
          if (s.hasDefault) attrs.set(s.name, s.default);
          else if (s.factory) attrs.set(s.name, c2.call(s.factory, []));
          continue;
        }
        if (filled.has(s.name)) continue;
        if (s.hasDefault) attrs.set(s.name, s.default);
        else if (s.factory) attrs.set(s.name, c2.call(s.factory, []));
        else c2.err('TypeError', clsName + '.__init__() missing a required argument: \'' + s.name + '\'', '');
      }
      return c2.native(qualname, { attrs });
    },
    attrs: {},
    /* PYENGINE-R21-12 是正：namespace= のクラス経由アクセス（関数は
     * 束縛せずそのまま、平文値はそのまま返す） */
    classFallback: (c2, cls, name) => nsLookup(name),
    classAttrs: {
      // CONV-R9-PYENGINE 是正：make_dataclass で作るクラスの __module__ は
      // 呼び出し側の '__main__'（実 CPython 3.12.3 実測）。従来は登録名
      // 'dataclasses.generated.<名前>#n' からの導出になっていた。
      // D-R10-15：module= 引数があればそれが __module__ になる。
      __module__: (typeof kw.module === 'string' ? kw.module : '__main__'),
    },
    repr: (c2, self) => clsName + '(' + specs.filter((s) => s.repr).map((s) => s.name + '=' + c2.repr(self.data.attrs.get(s.name))).join(', ') + ')',
    eq: (c2, self, other) => {
      if (!eqOn) {
        /* PYENGINE-R20-07 是正：eq=False では基底クラスの __eq__ を
         * 継承する（無ければ従来どおり同一性＝null で委ねる）。 */
        const be = baseLookup('__eq__');
        if (be !== undefined && isFunc(be)) {
          const r = callBase(be, self, [other]);
          if (isUnk(r)) return null;
          const t = liveCtx.truthy(r);
          return t === null ? null : t;
        }
        return null;
      }
      if (!other || other.__native !== qualname) return false;
      for (const s of specs) {
        if (!s.compare) continue;
        if (c2.eq(self.data.attrs.get(s.name), other.data.attrs.get(s.name)) !== true) return false;
      }
      return true;
    },
    hash: (c2, self) => {
      if (eqOn) {
        if (!frozen) return null;
        return 'o:dc:' + qualname + ':' + specs.map((s) => c2.repr(self.data.attrs.get(s.name))).join(',');
      }
      /* PYENGINE-R20-07 是正：eq=False では __hash__ は基底から継承
       * される（dataclass は書き換えない）。基底の __hash__ 関数が
       * あればそれを呼び、__eq__ だけの基底は実物どおり unhashable。
       * どちらも無い場合は同一性ハッシュ（登録直前に def.hash 自体を
       * 取り除く分岐と対）。 */
      const bh = baseLookup('__hash__');
      if (bh !== undefined && isFunc(bh)) {
        const r = callBase(bh, self, []);
        if (isBool(r)) return 'o:dcb:' + (r.v ? 1 : 0);
        if (isNum(r) && !r.f) return 'o:dcb:' + r.v;
        return null;
      }
      if (bh === NONE) return null;
      if (baseLookup('__eq__') !== undefined) return null;
      return null;
    },
    truthy: () => true,
  };
  specs.forEach((s) => { def.attrs[s.name] = (c2, self) => self.data.attrs.get(s.name); });
  /* PYENGINE-R20-07 是正：eq=False かつ基底に __hash__／__eq__ が無い
   * 場合は object の同一性ハッシュが効く。def.hash が在ると null 返し
   * で unhashable になってしまうため、この場合だけ def.hash を外し、
   * dictKeyId の同一性経路へ委ねる（__hash__ = object.__hash__ のような
   * 非関数の基底 __hash__ も同一性として扱う）。 */
  if (!eqOn) {
    const bh = baseLookup('__hash__');
    const be = baseLookup('__eq__');
    if ((bh === undefined && be === undefined) || (bh !== undefined && !isFunc(bh) && bh !== NONE)) delete def.hash;
  }
  registerStdlibClass(qualname, def);
  return ctx.ncls(qualname);
}

import { nativeClassDef } from './stdlib-registry.js';
function dcInfoOf(v) {
  if (!v || !v.__native) return null;
  const def = nativeClassDef(v.__native);
  return def && def.dataclassInfo ? def.dataclassInfo : null;
}

function isDataclassFn(ctx, args) {
  arity(ctx, args, 1, 1, 'is_dataclass');
  const v = args[0];
  if (v && v.__ncls) { const d = nativeClassDef(v.__ncls); return BOOL(!!(d && d.dataclassInfo)); }
  return BOOL(!!dcInfoOf(v));
}
function fieldsFn(ctx, args) {
  arity(ctx, args, 1, 1, 'fields');
  const v = args[0];
  let info = dcInfoOf(v);
  if (!info && v && v.__ncls) { const d = nativeClassDef(v.__ncls); if (d && d.dataclassInfo) info = d.dataclassInfo; }
  if (!info) ctx.err('TypeError', 'must be called with a dataclass type or instance', 'fields() は make_dataclass で作った型にだけ使えます');
  return TUPLE(info.fields.slice());
}
function convertValue(ctx, v, tupleMode) {
  const info = dcInfoOf(v);
  if (info) {
    const parts = info.specs.map((s) => convertValue(ctx, v.data.attrs.get(s.name), tupleMode));
    if (tupleMode) return TUPLE(parts);
    const d = DICT();
    info.specs.forEach((s, i) => dictSet(d, s.name, parts[i]));
    return d;
  }
  if (isDict(v)) {
    const d = DICT();
    for (const [k, val] of dictPairs(v)) dictSet(d, k, convertValue(ctx, val, tupleMode));
    return d;
  }
  if (isList(v)) { const items = v.__list.map((x) => convertValue(ctx, x, tupleMode)); return tupleMode ? LIST(items) : LIST(items); }
  if (v && v.__tuple) return TUPLE(v.__tuple.map((x) => convertValue(ctx, x, tupleMode)));
  return v;
}
function asdictFn(ctx, args) { arity(ctx, args, 1, 1, 'asdict'); if (!dcInfoOf(args[0])) ctx.err('TypeError', 'asdict() should be called on dataclass instances', ''); return convertValue(ctx, args[0], false); }
function astupleFn(ctx, args) { arity(ctx, args, 1, 1, 'astuple'); if (!dcInfoOf(args[0])) ctx.err('TypeError', 'astuple() should be called on dataclass instances', ''); return convertValue(ctx, args[0], true); }
function replaceFn(ctx, args, kwargs) {
  arity(ctx, args, 1, 1, 'replace');
  const obj = args[0];
  const info = dcInfoOf(obj);
  if (!info) ctx.err('TypeError', 'replace() should be called on dataclass instances', 'replace() は make_dataclass で作ったインスタンスにだけ使えます');
  const changes = kwargs || {};
  for (const k of Object.keys(changes)) {
    const spec = info.specs.find((s) => s.name === k);
    // 実 CPython 3.12.3 実測（バッチ53統合裁定、PYREF-A §4 申し送り）：
    // 未知フィールドは __init__ の予期せぬキーワードとして TypeError、
    // init=False フィールドの指定は ValueError（文面も実物のとおり）。
    if (!spec) { const d0 = nativeClassDef(obj.__native); ctx.err('TypeError', (d0 && d0.typeName ? d0.typeName : 'dataclass') + ".__init__() got an unexpected keyword argument '" + k + "'", ''); }
    if (!spec.init) ctx.err('ValueError', "field '" + k + "' is declared with init=False, it cannot be specified with replace()", '');
  }
  const initArgs = {};
  for (const s of info.specs) {
    if (!s.init) continue;
    initArgs[s.name] = kIn(changes, s.name) ? changes[s.name] : obj.data.attrs.get(s.name);
  }
  const def = nativeClassDef(obj.__native);
  return def.construct(ctx, [], initArgs);
}
function kIn(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }

registerStdlibModule('dataclasses', {
  data: { MISSING: MissingSentinel, KW_ONLY: KwOnlySentinel },
  functions: {
    dataclass: (ctx, args) => {
      ctx.err('未対応', 'dataclasses.dataclass（@dataclass デコレータ）はユーザー定義クラスの内部へ __init__ 等を合成・注入する基盤が無いため未対応です（make_dataclass で動的に作るクラスは実装済みです）', '');
    },
    field: fieldFn,
    fields: fieldsFn,
    is_dataclass: isDataclassFn,
    asdict: asdictFn,
    astuple: astupleFn,
    replace: replaceFn,
    make_dataclass: makeDataclassFn,
  },
  classes: {
    Field: FieldDef,
    FrozenInstanceError: { typeName: 'FrozenInstanceError', exc: 'dataclasses.FrozenInstanceError', excParents: ['AttributeError'] },
    InitVar: {
      typeName: 'InitVar',
      construct: (ctx) => { ctx.diag('dataclasses.InitVar は型注釈専用のマーカーで、このエンジンでは注釈が評価されないため再現できません'); return ctx.unk('InitVar の値'); },
      truthy: () => true,
    },
  },
});
