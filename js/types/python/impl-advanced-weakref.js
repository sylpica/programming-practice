/* 高度モード B7 G4：weakref モジュール（21件）。
 * このエンジンには GC がなく、参照対象の死（＝弱参照の失効）が観測できない。
 * そのため値の同一性に依存する項目はすべて未検証に倒し、診断を表示して
 * 未確定値を返す。ProxyTypes だけはクラス値のタプルとして束ね値で再現する。
 * 収束ラウンド第4試行 統合裁定 C-11（修正バッチ47）：従来は全クラスへ
 * finalize 形のメンバー一式（alive／detach／peek／atexit／__callback__）を
 * 一律に与えており、実 CPython 3.12.3 に存在しないメンバーまで解決して
 * いた（存在捏造）。実走照合に基づきクラス別の実在メンバーだけに改めた：
 * ref／ReferenceType／WeakMethod は __callback__ のみ、finalize は
 * detach／peek（メソッド）と alive／atexit（属性）のみ、他のクラスは
 * この5名を持たない（WeakKeyDictionary の keyrefs、WeakValueDictionary の
 * valuerefs は実在するため残す）。 */
import { registerStdlibModule, makeNativeClass } from './stdlib-registry.js';
import { TUPLE, isNum, isBool, isNone, isList, isTuple, isDict, isUnk } from './impl-advanced-g4-common.js';

const REASON = 'このエンジンには GC がなく、弱参照の対象が破棄されたことを観測できないため再現できません';
/* CONV-R7-PYENGINE 是正（収束第6試行・引き継ぎ裁定 (a)）：weakref.ref の
 * 構築可否は GC や対象の生死に依存せず型だけで決まるため、このモデルでも
 * 確定できる。実 CPython 3.12.3 実測では、数値・bool・None・str・bytes・
 * bytearray・複素数・list・tuple・dict・range・slice・Ellipsis・
 * NotImplemented・組み込み例外の値・object() そのものは弱参照を作れず
 * TypeError になる（従来は全て未確定の成功に倒れ、TypeError が欠落して
 * いた）。ユーザー定義クラスのインスタンス（例外サブクラス含む）・集合
 * （frozenset 含む）・関数・クラス・モジュールは作成できるため、従来どおり
 * 未確定に倒す。ネイティブ値（StringIO は可、Decimal・date は不可など
 * 型ごとに異なる）は一律に裁定せず未確定のままにする。 */
/* __slots__ の系譜判定（実 CPython 3.12.3 実測）：ユーザー定義クラスの
 * 系譜の全クラスが __slots__ を宣言し、どこにも '__weakref__' スロットが
 * 無ければ弱参照は作れない。系譜のどこかが __slots__ を宣言していなけ
 * れば、そのクラスのインスタンスは弱参照を作れる。'__dict__' スロット
 * では弱参照は戻らない（実測）。例外サブクラスも同規則（__slots__ を
 * 宣言した例外サブクラスは不可、宣言しなければ可）。__slots__ の値が
 * 読めない（動的に決まる）場合は裁定せず未確定に倒す。 */
function slotsForbidden(cls) {
  const seen = new Set(); const stack = [cls];
  let allSlotted = true; let weakrefSlot = false; let unknown = false;
  while (stack.length) {
    const c = stack.pop();
    if (!c || !c.__class || seen.has(c)) continue;
    seen.add(c);
    for (const b of (c.bases || [])) stack.push(b);
    const sv = c.cenv && c.cenv.vars ? c.cenv.vars.get('__slots__') : undefined;
    if (sv === undefined) { allSlotted = false; continue; }
    let names = null;
    if (typeof sv === 'string') names = [sv];
    else if (isTuple(sv)) { names = []; for (const e of sv.__tuple) { if (typeof e === 'string') names.push(e); else { names = null; break; } } }
    if (names === null) { unknown = true; continue; }
    if (names.includes('__weakref__')) weakrefSlot = true;
  }
  return allSlotted && !weakrefSlot && !unknown;
}
function refForbidden(v) {
  if (v === null || v === undefined || isUnk(v)) return false;
  if (typeof v === 'string') return true;
  if (isNum(v) || isBool(v) || isNone(v)) return true;
  if (isList(v) || isTuple(v) || isDict(v)) return true;
  if (v.__bytes || v.__bytearray || v.__complex || v.__range || v.__slice || v.__ellipsis || v.__notimplemented) return true;
  if (v.__exc) { if (!(v.cls && v.cls.__class)) return true; return slotsForbidden(v.cls); } // 組み込み例外の値は不可（実測）。ユーザー例外クラスは __slots__ の系譜で判定
  if (v.__instance && v.__object) return true; // object() そのものは弱参照を作れない（実測）
  if (v.__instance && v.cls && v.cls.__class) return slotsForbidden(v.cls); // __slots__ の系譜（実測規則は上記）
  return false;
}
function refTypeError(ctx, v) {
  const tn = ctx.typeName(v);
  return ctx.err('TypeError', tn + ' オブジェクトへの弱参照は作れません（cannot create weak reference to \'' + tn + '\' object）', '弱参照を作れるのは、ユーザー定義クラスのインスタンス・関数・クラス・集合などに限られます');
}
function unkFn(label) {
  return (ctx, args) => { ctx.diag('weakref.' + label + '：' + REASON); return ctx.unk('weakref.' + label + ' の結果'); };
}
function unkMethod(typeName, member) {
  return (ctx) => { ctx.diag('weakref.' + typeName + '.' + member + '：' + REASON); return ctx.unk(member + ' の結果'); };
}
function unkAttr(typeName, member) {
  return (ctx) => { ctx.diag('weakref.' + typeName + '.' + member + '：' + REASON); return ctx.unk(member + ' の値'); };
}
/* profile: 'ref' = __callback__ のみ／'finalize' = detach・peek・alive・atexit／
 * 'bare' = 5名なし（実 CPython 3.12.3 実走で確定） */
function unkClass(typeName, profile) {
  const methods = {};
  const attrs = {};
  if (profile === 'ref') {
    methods.__callback__ = unkMethod(typeName, '__callback__');
  } else if (profile === 'finalize') {
    methods.detach = unkMethod(typeName, 'detach');
    methods.peek = unkMethod(typeName, 'peek');
    attrs.alive = unkAttr(typeName, 'alive');
    attrs.atexit = unkAttr(typeName, 'atexit');
  }
  return {
    typeName,
    construct: (ctx, args, kwargs) => {
      // CONV-R8-PYENGINE 是正：ref() の引数の形の検証（実 CPython
      // 3.12.3 実測：引数0個は TypeError、キーワード引数は一切受け付け
      // ない）。モジュール全体を未確定に倒す裁定は結果値についてのもの
      // で、引数の形の誤りは実物どおり確定させる。
      if (typeName === 'ref') {
        if (kwargs && Object.keys(kwargs).length) ctx.err('TypeError', 'ref() はキーワード引数を受け取りません（ref() takes no keyword arguments）', '');
        if (!args || args.length === 0) ctx.err('TypeError', 'ref() には対象が必要です（__new__ expected at least 1 argument, got 0）', '');
      }
      // CONV-R7-PYENGINE 是正：ref／ReferenceType の構築時は、対象の型で
      // 決まる TypeError を先に確定させる（refForbidden の実測規則）。
      // WeakMethod はメンバー構成が同じ 'ref' プロファイルだが構築規則が
      // 別（束縛メソッド専用）のため、型名で ref 本体だけに限定する
      if (typeName === 'ref' && args && args.length && refForbidden(args[0])) return refTypeError(ctx, args[0]);
      /* バッチ105 A2（G01-N2 是正）：ref の参照先は構築時に確定している。
       * 対象を保持した実体を返し、呼び出し（デリファレンス）は対象が
       * 生存している限りそのものを返す（対象の生存自体は GC 依存の
       * ため、参照先が未確定値の場合もその同一オブジェクトを返す） */
      if (typeName === 'ref' && args && args.length) return ctx.native('weakref.ref', { target: args[0], callback: args.length > 1 ? args[1] : undefined });
      ctx.diag('weakref.' + typeName + '：' + REASON); return ctx.unk('weakref.' + typeName + ' の値');
    },
    call: (ctx, self) => { if (self && self.__native === 'weakref.ref' && self.data && 'target' in self.data) return self.data.target; ctx.diag('weakref.' + typeName + ' の呼び出し：' + REASON); return ctx.unk('weakref.' + typeName + ' の呼び出し結果'); },
    methods,
    attrs,
    truthy: () => true,
  };
}

const refDef = unkClass('ref', 'ref');
const finalizeDef = unkClass('finalize', 'finalize');
const WeakKeyDictionaryDef = unkClass('WeakKeyDictionary', 'bare');
const WeakValueDictionaryDef = unkClass('WeakValueDictionary', 'bare');
WeakKeyDictionaryDef.methods.keyrefs = (ctx) => { ctx.diag('weakref.WeakKeyDictionary.keyrefs：' + REASON); return ctx.unk('keyrefs() の結果'); };
WeakValueDictionaryDef.methods.valuerefs = (ctx) => { ctx.diag('weakref.WeakValueDictionary.valuerefs：' + REASON); return ctx.unk('valuerefs() の結果'); };

registerStdlibModule('weakref', {
  data: {
    /* ProxyTypes は2つのクラス値のタプル（束ね値） */
    ProxyTypes: TUPLE([makeNativeClass('weakref.ProxyType'), makeNativeClass('weakref.CallableProxyType')]),
  },
  functions: {
    getweakrefcount: unkFn('getweakrefcount'),
    getweakrefs: unkFn('getweakrefs'),
    // CONV-R7-PYENGINE 是正：proxy も ref と同じ構築時型検査が実 CPython に
    // ある（proxy([1, 2]) は TypeError）ため、同規則で先に確定させる
    proxy: (ctx, args) => { if (args && args.length && refForbidden(args[0])) return refTypeError(ctx, args[0]); ctx.diag('weakref.proxy：' + REASON); return ctx.unk('weakref.proxy の結果'); },
  },
  classes: {
    ref: refDef,
    ReferenceType: refDef,
    ProxyType: unkClass('ProxyType', 'bare'),
    CallableProxyType: unkClass('CallableProxyType', 'bare'),
    WeakKeyDictionary: WeakKeyDictionaryDef,
    WeakMethod: unkClass('WeakMethod', 'ref'),
    WeakSet: unkClass('WeakSet', 'bare'),
    WeakValueDictionary: WeakValueDictionaryDef,
    finalize: finalizeDef,
  },
});
