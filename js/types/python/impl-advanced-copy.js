/* 高度モード B7 G4：copy モジュール（4件）。
 * copy は浅いコピー（コンテナは複製、要素は共有。タプルは同一オブジェクト）。
 * deepcopy はメモ化つき再帰コピーで、循環参照の同一性を保つ。
 * replace は 3.13+ の追加で、ローカル 3.12 では裏付けできないため未検証に倒し、
 * _replace を持つ自群ネイティブ（namedtuple 等）には最善努力で委譲する。 */
import { registerStdlibModule, registerStdlibException } from './stdlib-registry.js';
import { NONE, LIST, TUPLE, DICT, SET, UNK, isList, isTuple, isDict, isSet, isNone, isUnk, arity, dictPairs, dictKeyId } from './impl-advanced-g4-common.js';
import { getattrOf, callWithKwargs } from './impl-advanced-g5-common.js';

registerStdlibException('copy.Error', ['Exception']);

function cloneDictShallow(d) {
  const nd = DICT();
  /* PYENGINE-HASH-R28-07 是正（バッチ71）：格納済みハッシュ（e.h）を
   * 引き継ぐ。従来は落としていたため、copy.copy(平 dict) の結果を
   * update／| で取り込む際に dictSetEq が探す側のハッシュを再計算し、
   * 実 CPython（格納済みハッシュ再利用で0回）と乖離していた。
   * dict(s2) 構築だけが転写で届いていたのはそのため */
  for (const [id, e] of d.__dict) nd.__dict.set(id, { k: e.k, v: e.v, ...(e.h !== undefined ? { h: e.h } : {}) });
  /* PYENGINE-R27-03 是正（バッチ70）：dict サブクラス（__ucls 値）の
   * 型タグを引き継ぐ。実 CPython の copy は __reduce_ex__ 経由で
   * サブクラスを保つ（従来は平 dict に落ちていた） */
  if (d.__ucls) nd.__ucls = d.__ucls;
  return nd;
}
/* バッチ84（F9-HASH-02 是正）：集合のコピーへ pop 台帳・相関世界を
 * 引き継ぐ（メソッド形 d.copy() は引き継ぐのに copy.copy／deepcopy
 * だけ落としていた非対称の是正） */
function copyLedger(dst, src) {
  if (!src) return;
  if (src.__cw) dst.__cw = src.__cw;
  if (src.__popDiff) dst.__popDiff = { base: src.__popDiff.base.slice(), pvs: src.__popDiff.pvs.slice() };
  if (src.__popDiffSrc) dst.__popDiffSrc = src.__popDiffSrc;
  if (src.__popCands) dst.__popCands = src.__popCands.slice();
  if (src.__popGone) dst.__popGone = src.__popGone.slice();
  if (src.__popPops) dst.__popPops = src.__popPops;
  if (src.__popOut) dst.__popOut = src.__popOut.slice();
  if (src.__popEqAssume) dst.__popEqAssume = src.__popEqAssume.slice();
  if (src.__popCover) dst.__popCover = src.__popCover;
  if (src.__popTaint) dst.__popTaint = src.__popTaint;
  if (src.__cwKeyId) dst.__cwKeyId = src.__cwKeyId;
  if (src.__ptbl) dst.__ptbl = src.__ptbl;
}
/* バッチ181 レーンP4（RG-1664／RG-1665 是正）：未確定 dict 担体の複写。
 * lit 構築の dict は UNK＋__unkDictSnapshot（実体 dict はスナップショット側）、
 * setitem 構築の dict は __dict が空プレースホルダの DICT＋UNK＋__cwDicts
 * （実体は世界別 dict 側）という表現を取る。従来の shallowCopy／deepCopy は
 * 前者を素通りして同一オブジェクトを返し（エイリアス化し、元の clear が
 * コピーへ／コピーの clear が元へ伝播した＝RG-1664）、後者を __dict の
 * 転写だけで処理して空 dict を返した（RG-1665）。担体を持つ dict 値は、
 * 担体 dict とその記録類を複写した独立の担体として返す（d.copy() の
 * バッチ99 スナップショット複写・dict() の copySnapRecords105 と同作法で、
 * 記録は落とさずエントリ参照は複写先へ貼り替える）。 */
function cloneCarrierDict181(d, deepFn) {
  const nd = DICT();
  const byOld = new Map();
  for (const [id, e] of d.__dict) {
    const ne = { k: deepFn ? deepFn(e.k) : e.k, v: deepFn ? deepFn(e.v) : e.v, ...(e.h !== undefined ? { h: e.h } : {}) };
    for (const k of Object.keys(e)) if (k !== 'k' && k !== 'v' && k !== 'h') ne[k] = e[k];
    nd.__dict.set(id, ne);
    byOld.set(e, ne);
  }
  for (const k of Object.keys(d)) {
    if (k === '__dict') continue;
    const val = d[k];
    if (k === '__delKeys98' && Array.isArray(val)) {
      nd[k] = val.map((rec) => {
        if (!rec || typeof rec !== 'object' || !(rec.ents instanceof Map)) return rec;
        const m = new Map();
        for (const [oe, ov] of rec.ents) { const ne2 = byOld.get(oe); if (ne2) m.set(ne2, ov); }
        return { ...rec, ents: m };
      });
    } else if (Array.isArray(val)) nd[k] = val.slice();
    else if (val instanceof Map) nd[k] = new Map(val);
    else if (val instanceof Set) nd[k] = new Set(val);
    else if (val && typeof val === 'object') nd[k] = { ...val };
    else nd[k] = val;
  }
  return nd;
}
function copyDictCarrier181(v, deepFn) {
  const out = isDict(v) ? DICT() : UNK(v.desc);
  if (isDict(v)) {
    /* setitem 形：__dict 側（通常は空プレースホルダ）も複写して同じ表現形を保つ */
    const nd0 = cloneCarrierDict181(v, deepFn);
    for (const [id, e] of nd0.__dict) out.__dict.set(id, e);
    for (const k of Object.keys(nd0)) if (k !== '__dict' && !(k in out)) out[k] = nd0[k];
    out.__unk = true;
    if (v.desc !== undefined) out.desc = v.desc;
  }
  for (const k of Object.keys(v)) {
    if (k === '__dict' || k === '__unkDictSnapshot' || k === '__cwDicts') continue;
    if (isDict(v) && k in out) continue;
    const val = v[k];
    if (Array.isArray(val)) out[k] = val.slice();
    else if (val instanceof Map) out[k] = new Map(val);
    else if (val instanceof Set) out[k] = new Set(val);
    else if (val && typeof val === 'object' && k !== '__unk') out[k] = { ...val };
    else out[k] = val;
  }
  if (v.__unkDictSnapshot && v.__unkDictSnapshot.__dict instanceof Map) out.__unkDictSnapshot = cloneCarrierDict181(v.__unkDictSnapshot, deepFn);
  if (v.__cwDicts && Array.isArray(v.__cwDicts.dicts)) {
    out.__cwDicts = { ...v.__cwDicts, pvs: (v.__cwDicts.pvs || []).slice(), dicts: v.__cwDicts.dicts.map((dd) => cloneCarrierDict181(dd, deepFn)) };
  }
  return out;
}
const hasDictCarrier181 = (v) => !!v && typeof v === 'object' && ((v.__unkDictSnapshot && v.__unkDictSnapshot.__dict instanceof Map) || (v.__cwDicts && Array.isArray(v.__cwDicts.dicts)));
function shallowCopy(ctx, v) {
  /* PYENGINE-R26-05 是正（バッチ69）：copy.copy(MappingProxyType) は
   * 実 CPython では pickle 経路で TypeError（cannot pickle
   * 'mappingproxy' object）。従来は黙って成功していた */
  if (v && v.__native === 'types.MappingProxyType') ctx.err('TypeError', "cannot pickle 'mappingproxy' object", '');
  /* バッチ181 P4（RG-1664／RG-1665）：dict 担体（スナップショット／世界別）は
   * 通常の転写・素通りでは実体を失う／共有するため、担体複写を先に行う */
  if (hasDictCarrier181(v) && (isUnk(v) || isDict(v))) return copyDictCarrier181(v, null);
  /* PYENGINE-R27-03 是正（バッチ70）：list／set サブクラス（__ucls 値）
   * も実 CPython の copy は型を保つためタグを引き継ぐ */
  if (isList(v)) { const o = LIST(v.__list.slice()); if (v.__ucls) o.__ucls = v.__ucls; return o; }
  if (isDict(v)) return cloneDictShallow(v);
  if (isSet(v)) { const o = SET(v.__set.slice()); if (v.__ucls) o.__ucls = v.__ucls; copyLedger(o, v); return o; }
  if (isTuple(v)) return v;
  /* PYENGINE-R20-03 是正（バッチ63）：ユーザー定義クラスのインスタンス
   * は __copy__ を発火し、無ければ属性マップを複製した別個体にする
   * （従来は __instance 値がどの分岐にも当たらず同一オブジェクトを
   * 返していた）。 */
  if (v && v.__instance) {
    const m = getattrOf(ctx, v, '__copy__');
    if (m.value !== undefined) return callWithKwargs(ctx, m.value, [], {});
    const out = { ...v, attrs: new Map(v.attrs || []) };
    if (v.__slotVals) out.__slotVals = new Map(v.__slotVals);
    return out;
  }
  if (v && v.__class) {
    const attrs = new Map();
    for (const [k, val] of v.attrs) attrs.set(k, val);
    return { __class: v.__class, cname: v.cname, cenv: v.cenv, attrs };
  }
  if (v && v.__native) {
    const data = {};
    for (const k of Object.keys(v.data || {})) {
      const val = v.data[k];
      data[k] = Array.isArray(val) ? val.slice()
        : (val && val.__dict instanceof Map) ? cloneDictShallow(val)
        : (val instanceof Map) ? new Map(val)
        : val;
    }
    const out = ctx.native(v.__native, data);
    /* PYENGINE-R24-01 是正（バッチ67）：copy.copy(OrderedDict) は実
     * CPython では __reduce__ 経由の再構築でキーごとに __hash__ を
     * 3回呼ぶ（実測 3 回／キー）。汎用の dict 転写（0回）と乖離して
     * いたため、OrderedDict のときだけ再構築側の呼出を数える */
    if (v.__native === 'collections.OrderedDict' && ctx.needHashKey && v.data && v.data.dict) {
      for (const [k] of dictPairs(v.data.dict)) { ctx.needHashKey(k); ctx.needHashKey(k); ctx.needHashKey(k); }
    }
    return out;
  }
  return v;
}
function deepCopy(ctx, v, memo) {
  /* バッチ181 P4（RG-1664／RG-1665）：dict 担体の deepcopy も同一オブジェクト
   * 返し（エイリアス）／空転写にせず、エントリのキー・値を深く複写した
   * 独立担体にする。メモ化は担体の同一性保持のため複写前に登録する */
  if (hasDictCarrier181(v) && (isUnk(v) || isDict(v))) {
    const out181 = copyDictCarrier181(v, null);
    memo.set(v, out181);
    const redo181 = copyDictCarrier181(v, (x) => deepCopy(ctx, x, memo));
    for (const k of Object.keys(out181)) delete out181[k];
    Object.assign(out181, redo181);
    return out181;
  }
  if (isUnk(v) || v === null || typeof v !== 'object') return v;
  /* PYENGINE-R26-05 是正（バッチ69）：deepcopy(MappingProxyType) も
   * 実 CPython では TypeError（cannot pickle 'mappingproxy' object） */
  if (v.__native === 'types.MappingProxyType') ctx.err('TypeError', "cannot pickle 'mappingproxy' object", '');
  const hit = memo.get(v);
  if (hit !== undefined) return hit;
  if (isList(v)) {
    const out = LIST([]);
    if (v.__ucls) out.__ucls = v.__ucls; /* PYENGINE-R27-03 是正（バッチ70）：サブクラス型を保持 */
    memo.set(v, out);
    for (const el of v.__list) out.__list.push(deepCopy(ctx, el, memo));
    return out;
  }
  if (isDict(v)) {
    const out = DICT();
    if (v.__ucls) out.__ucls = v.__ucls; /* PYENGINE-R27-03 是正（バッチ70）：dict サブクラス型を保持 */
    memo.set(v, out);
    for (const e of v.__dict.values()) {
      const nk = deepCopy(ctx, e.k, memo);
      const nv = deepCopy(ctx, e.v, memo);
      /* PYENGINE-R22-04 是正（バッチ65）：deepcopy のキー再配置も本体の
       * 代入経路（dictSetEq）を通す。実 CPython の deepcopy は新しい
       * dict へ y[key] = value と代入するためキーごとに __hash__ を
       * 1回呼ぶが、従来は dictKeyId で直接格納し __hash__ を呼ばず、
       * 呼出回数が乖離していた（結果は一致）。 */
      if (ctx && ctx.dictSetEq) { ctx.dictSetEq(out, nk, nv); continue; }
      const id = dictKeyId(nk);
      if (id !== null && id !== undefined) out.__dict.set(id, { k: nk, v: nv });
    }
    return out;
  }
  if (isSet(v)) {
    const out = SET([]);
    copyLedger(out, v); /* バッチ84（F9-HASH-02）：台帳・相関も複写する */
    if (v.__ucls) out.__ucls = v.__ucls; /* PYENGINE-R27-03 是正（バッチ70）：サブクラス型を保持 */
    memo.set(v, out);
    for (const el of v.__set) {
      const nel = deepCopy(ctx, el, memo);
      /* PYENGINE-R22-04 是正（バッチ65）：集合への再配置でも要素ごとに
       * __hash__ を1回呼び（needHashKey）、等価委譲で重複排除する
       * （実 CPython の deepcopy は新しい集合へ add するため）。 */
      if (ctx && ctx.needHashKey) ctx.needHashKey(nel);
      if (ctx && ctx.eqKey && out.__set.some((x) => ctx.eqKey(x, nel) === true)) continue;
      out.__set.push(nel);
    }
    return out;
  }
  if (isTuple(v)) {
    const items = v.__tuple.map((el) => deepCopy(ctx, el, memo));
    const same = items.every((el, i) => el === v.__tuple[i]);
    const out = same ? v : TUPLE(items);
    memo.set(v, out);
    return out;
  }
  /* PYENGINE-R20-03 是正（バッチ63）：ユーザー定義クラスのインスタンス
   * は __deepcopy__ を発火し、無ければ属性を再帰コピーした別個体に
   * する（従来は同一オブジェクトを返し、deepcopy が浅くなっていた）。 */
  if (v.__instance) {
    const m = getattrOf(ctx, v, '__deepcopy__');
    if (m.value !== undefined) { const r = callWithKwargs(ctx, m.value, [DICT()], {}); memo.set(v, r); return r; }
    const out = { ...v, attrs: new Map() };
    memo.set(v, out);
    for (const [k, val] of v.attrs || []) out.attrs.set(k, deepCopy(ctx, val, memo));
    if (v.__slotVals) { out.__slotVals = new Map(); for (const [k, val] of v.__slotVals) out.__slotVals.set(k, deepCopy(ctx, val, memo)); }
    return out;
  }
  if (v.__class) {
    const out = { __class: v.__class, cname: v.cname, cenv: v.cenv, attrs: new Map() };
    memo.set(v, out);
    for (const [k, val] of v.attrs) out.attrs.set(k, deepCopy(ctx, val, memo));
    return out;
  }
  if (v.__native) {
    const data = {};
    const out = ctx.native(v.__native, data);
    memo.set(v, out);
    /* PYENGINE-R26-01 是正（バッチ69）：deepcopy(ChainMap) は各マップの
     * dict を再帰コピーし、キーごとに __hash__ を1回呼ぶ（実測1回）。
     * 従来は maps 配列を浅く共有して0回だった */
    if (v.__native === 'collections.ChainMap' && v.data && Array.isArray(v.data.maps)) {
      data.maps = v.data.maps.map((m) => deepCopy(ctx, m, memo));
    }
    for (const k of Object.keys(v.data || {})) {
      if (k === 'maps' && data.maps) continue;
      const val = v.data[k];
      if (val instanceof Map) {
        const nm = new Map();
        for (const [mk, mv] of val) nm.set(mk, deepCopy(ctx, mv, memo));
        data[k] = nm;
      } else {
        data[k] = deepCopy(ctx, val, memo);
      }
    }
    /* PYENGINE-R24-01 是正（バッチ67）：deepcopy(OrderedDict) も実
     * CPython ではキーごとに __hash__ を3回呼ぶ（実測 3 回／キー）。
     * 内包 dict の deepcopy が再配置で1回呼ぶため、残り2回を再構築
     * 側の呼出として数える（対象はコピー後のキー） */
    if (v.__native === 'collections.OrderedDict' && ctx.needHashKey && data.dict) {
      for (const [k] of dictPairs(data.dict)) { ctx.needHashKey(k); ctx.needHashKey(k); }
    }
    return out;
  }
  return v;
}
registerStdlibModule('copy', {
  classes: {
    Error: { typeName: 'Error', exc: 'copy.Error', excParents: ['Exception'] },
  },
  functions: {
    copy: (ctx, args) => { arity(ctx, args, 1, 1, 'copy'); return shallowCopy(ctx, args[0]); },
    deepcopy: (ctx, args) => { arity(ctx, args, 1, 2, 'deepcopy'); return deepCopy(ctx, args[0], new Map()); },
    /* CAT-R10-04 是正（バッチ53）：copy.replace は 3.13 で追加され実
       CPython 3.12.3 には存在しない（hasattr False）。項目は unsupported。
       RG-849(8) の不在項目と同様に名指し未対応停止へ統一する（従来は
       namedtuple／SimpleNamespace へ委譲し、未確定値で完走していた）。 */
    replace: (ctx) => {
      ctx.err('未対応', 'copy.replace は本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため。3.13 で追加）', '');
    },
  },
});
