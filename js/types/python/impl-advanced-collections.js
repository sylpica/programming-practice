/* 高度モード B7 G4：collections モジュール（46件）。
 * 一次情報：公式ドキュメント 3.15（library/collections）と CPython 3.12.3 実走。
 * 辞書系はエンジンの DICT 値を内包し、キー意味論（ハッシュ・等価・挿入順）を
 * エンジンに委ねる。namedtuple は registerStdlibClass による動的クラス登録。 */
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';
import { PyAPI } from './engine.js';
import {
  NUM, BOOL, NONE, LIST, TUPLE, DICT, SET, ITER, VIEW, I, F, isNum, isBool, isNone, isList, isTuple, isDict, isSet, isUnk,
  dictGet, dictSet, dictPairs, dictFromPairs, dictKeyId, findKey, toArray, isCallableVal, tupleHash,
  noKwargs, arity, intVal, sliceIndices, indexNorm,
} from './impl-advanced-g4-common.js';

/* PYENGINE-R25-01(i) 是正（バッチ68）：非平 dict マッピング供給源の
 * __hash__ 回数。実 CPython では OrderedDict／UserDict 供給源は
 * マッピングプロトコル経由（キー反復1回＋__getitem__ 1回＋挿入1回
 * ＝キーごとに3回）で取り込まれ、平 dict 転写（0回）や ChainMap
 * （pairsOfValue の統合＋引きで2回、挿入は引き継ぎで0回）と異なる。
 * 供給源×対象型の行列は LANE-REPORT.md に記録した */
/* PYENGINE-HASH-R29-03 是正（バッチ72）：MappingProxyType はラップ
 * したマッピングの意味論で振る舞う（実 CPython 3.12.3 実測：
 * proxy(OD) の供給源プロファイルは OD そのものと同じ）。proxy の
 * 内包 dict しか見ないとラップ型が落ちるため、供給源判定は
 * data.wrapped（construct が保持するラップ元）へ読み替える。
 * wrapped を持たない proxy（従来構築分）は内包 dict がラップ元 */
export const unwrapProxy = (v) => {
  if (v && v.__native === 'types.MappingProxyType' && v.data) {
    if (v.data.wrapped !== undefined) return v.data.wrapped;
    return v.data.mapping || null;
  }
  return v;
};
const isProtoMapSrc = (v) => { const w = unwrapProxy(v); return !!w && (w.__native === 'collections.OrderedDict' || w.__native === 'collections.UserDict'); };
const isChainSrc = (v) => !!v && v.__native === 'collections.ChainMap';
const isDictSubSrc = (v) => !!v && (v.__native === 'collections.Counter' || v.__native === 'collections.defaultdict');
const hashOnce = (ctx, k) => { if (ctx && ctx.needHashKey) ctx.needHashKey(k); };
/* 名前付きキーワード引数の束縛（PYREF-B-R25-02 是正・バッチ68）。
 * names の順が位置引数の順。未知・二重指定は TypeError */
function bindKw(ctx, args, kwargs, names, fname) {
  const out = args.slice();
  const filled = new Set(out.map((_, i) => i));
  for (const k of Object.keys(kwargs || {})) {
    const idx = names.indexOf(k);
    if (idx < 0) ctx.err('TypeError', fname + '() にキーワード引数「' + k + '」はありません', '');
    if (filled.has(idx)) ctx.err('TypeError', fname + '() の引数「' + k + '」に値が2つ渡されています', '');
    while (out.length < idx) out.push(undefined);
    if (out.length === idx) out.push(kwargs[k]); else out[idx] = kwargs[k];
    filled.add(idx);
  }
  return out;
}

/* PYENGINE-R20-01 洗い直し是正（バッチ63）：辞書系ネイティブの格納 dict は
 * ユーザーキーを預かるため、エンジンの等価キー経路（ctx.dictGetEq／
 * ctx.dictSetEq）で読み書きする。従来は ID ベースの dictGet/dictSet で、
 * トークン無しカスタム __eq__/__hash__ キーが重複し引けずに壊れていた
 * （Counter の合算、OrderedDict の引き、defaultdict の所属が実物と不一致）。 */
const dGet = (ctx, d, k) => (ctx && ctx.dictGetEq ? ctx.dictGetEq(d, k) : dictGet(d, k));
const dSet = (ctx, d, k, v) => (ctx && ctx.dictSetEq ? ctx.dictSetEq(d, k, v) : dictSet(d, k, v));
/* バッチ94（F19-2 拡大／F19-COEX-03／F19-G04-02 是正）：未確定キーの
 * setitem 格納（エンジンの dictSetIndet94 へ委譲）。戻り値 'ok'／
 * 'clash'／false。'clash'（既存キーと衝突しうる）の場合は所有者全体を
 * 未確定化する（要素数だけが確定誤値になる状態を作らない）。
 * ctx が無い文脈（nativeStaticCtx 等）では従来の dSet へ落とす */
const dSetIndet94 = (ctx, d, k, v) => {
  if (ctx && ctx.dictSetIndet94) return ctx.dictSetIndet94(d, k, v);
  return dSet(ctx, d, k, v) ? 'ok' : false;
};
const poisonNative94 = (self) => {
  const dictLike105 = !!self && ((self.data && self.data.dict) || (self.__dict instanceof Map)); /* バッチ105 A2（G5-A 是正）：毒化前の辞書系裏付けを控える。内容は失われても辞書であること自体は真であり、反復の回数列挙による要素数捏造を防ぐ標識だけを残す */
  for (const key of Object.keys(self)) delete self[key];
  self.__unk = true;
  self.desc = '中身が実行時に決まる値';
  if (dictLike105) self.__dictLike105 = true;
};
/* バッチ100 E2F（FUZZ-E2 OrderedDict 残り4形是正）：同一性ヒットした
 * 引きでも、ヒット位置より後方に針と衝突しうる未確定キーエントリが
 * 異なる値で残っていれば、その世界では後勝ちで値が変わるため確定
 * できない。dictKeyRelScan93 は同一性ヒットで早期 return し後方の
 * 衝突エントリを報告しないため、ここで全走査する（chainScanD94 と
 * 同じ遮蔽意味論だが、pop 原子キーでも届くよう hasIndetDeep で
 * ゲートする）。戻り値 true は「値が世界依存で確定できない」 */
function odHitShadow100(ctx, d, key, hitVal) {
  if (!ctx || !ctx.elemRelDet || !ctx.hasIndetDeep || !d || !d.__dict) return false;
  const entries = [...d.__dict.values()];
  if (!ctx.hasIndetDeep(key) && !entries.some((e) => ctx.hasIndetDeep(e.k))) return false;
  let hitIdx = -1;
  const maybes = [];
  entries.forEach((e, i) => {
    if (!ctx.hasIndetDeep(e.k) && !ctx.hasIndetDeep(key)) return;
    const rel = ctx.elemRelDet(key, e.k);
    if (rel === 'same') { if (hitIdx < 0) hitIdx = i; }
    else if (rel === 'indet') maybes.push(i);
  });
  if (hitIdx < 0) return false;
  return maybes.some((i) => i > hitIdx && (ctx.eq ? ctx.eq(entries[i].v, hitVal) !== true : entries[i].v !== hitVal));
}
/* バッチ100 E2F：del／pop／popitem で除去したキーの impl 側記録。
 * 再構築（rebuildDict）が未確定エントリを保持するようになると、除去
 * キーと衝突しうる残存エントリだけでは「除去キー自身は全世界で不在」
 * という情報が落ちる（del d[x] 後の d[x] が KeyError でなくなる）。
 * 除去キーを dict に記録し、OrderedDict の getitem が参照する。
 * setitem で同じキーが再格納されたら記録は失効する */
const e2fDelRecord100 = (d, k) => { if (!d) return; (d.__e2fDelKeys100 = d.__e2fDelKeys100 || []).push(k); /* バッチ106 A1（odUpd1 是正）：削除時点のエントリ写しも並行して残す（キー列と添字を揃える）。再 pop の画定で「衝突しうる残存エントリが削除時点で現存し値も不変か」を照合するため */ const m106 = new Map(); if (d.__dict) for (const e106 of d.__dict.values()) m106.set(e106, e106.v); (d.__e2fDelEnts100 = d.__e2fDelEnts100 || []).push(m106); };
const e2fDelRel100 = (ctx, d, key) => {
  const recs = d && d.__e2fDelKeys100;
  if (!recs || !recs.length || !ctx || !ctx.elemRelDet) return null;
  let indet = false;
  for (const rk of recs) {
    if (rk === key) return 'same';
    /* パス分岐で複製された同一原子はオブジェクト同一性を失うため、
     * 等価判定（eqKey）でも 'same' を拾う */
    if (ctx.eqKey && ctx.eqKey(key, rk) === true) return 'same';
    if (!ctx.hasIndetDeep || (!ctx.hasIndetDeep(rk) && !ctx.hasIndetDeep(key))) continue;
    const rel = ctx.elemRelDet(key, rk);
    if (rel === 'same') return 'same';
    if (rel === 'indet') indet = true;
  }
  return indet ? 'indet' : null;
};
const e2fDelClear100 = (ctx, d, key) => {
  const recs = d && d.__e2fDelKeys100;
  if (!recs || !recs.length) return;
  d.__e2fDelKeys100 = recs.filter((rk) => {
    if (rk === key) return false;
    if (ctx && ctx.elemRelDet && ctx.hasIndetDeep && (ctx.hasIndetDeep(rk) || ctx.hasIndetDeep(key))) return ctx.elemRelDet(key, rk) !== 'same';
    return true;
  });
};
/* バッチ94：dict 系所有者の contains の三値化（格納済み未確定キーへの
 * 具体針は「あるかもしれない」、同一キー針は「ある」） */
const containsD94 = (ctx, d, item) => {
  if (dGet(ctx, d, item) !== undefined) return true;
  if (ctx && ctx.dictKeyRelScan) {
    const rs = ctx.dictKeyRelScan(d, item);
    if (rs && rs.hit) return true;
    if (rs && rs.maybe) return null;
  }
  /* バッチ103 A2（M6 是正・撤回）：containsD94 への e2fDelRel100 'indet'
   * 接続は試行したが、odUpd1／ddUpd1 の mem9（9 は除去キーと衝突し
   * うるが、除去された世界でも他の経路で不在が確定する形）で
   * OK→UNDET の精度後退が46件出たため撤回した（カタログ再測で確認。
   * getitem／get 側の接続で足りる範囲に留める） */
  return false;
};
/* バッチ76 F1-06 是正：OrderedDict への代入は実 CPython では本体
 * dict と __map（順序リンク用 dict）の2テーブルへ挿入するため、
 * 探査歩行が平 dict の lookkey 探査のちょうど2回分になる（実測：
 * 宛先サイズ m への挿入コストは平 dict の2倍、重複キーの上書き
 * 代入も2歩行）。__hash__ は1回だけ（needHashKey で数えてメモし、
 * 代入は hkPre 引き継ぎで再計算しない＝従来の dSet 内部計算と
 * 同数）。探査モデルへ載せられない場合は従来の dSet へ落とす */
/* バッチ76 F1-06 是正：OrderedDict 供給源の消費（update／コンスト
 * ラクタのプロトコル取り込み）は実 CPython ではキーごとに供給源の
 * __getitem__（本体 dict＋__map の2テーブル探査）を伴う（実測：
 * od0.update(od3) の __eq__ 内訳は供給源引きと宛先挿入が同数）。
 * 格納キーそのものへの探査歩行を2回分発火させる */
const odSrcGetProbes = (ctx, srcVal, pairs) => {
  if (!ctx || !ctx.dictProbeEq) return;
  const w = unwrapProxy(srcVal);
  if (!w || w.__native !== 'collections.OrderedDict' || !w.data || !w.data.dict) return;
  const d = w.data.dict;
  for (const [k] of pairs) {
    let hk;
    for (const e of d.__dict.values()) if (e.k === k) { hk = e.h; break; }
    if (typeof hk !== 'number') continue;
    ctx.dictProbeEq(d, k, hk);
    ctx.dictProbeEq(d, k, hk);
  }
};
/* バッチ77（pyhash-residual R-7）：ChainMap.__ror__ の dict(other)
 * 構築分。実 CPython の dict(OD)／dict(UD) はキーごとの __getitem__
 * 探査（OD は2テーブル歩行、UD は in 確認＋引きの2歩行）を伴うが、
 * 従来の ror 合成は代入歩行しか数えておらず OD 左辺で実19／従来13
 * （J-or-od-cm2）と乖離していた */
const cmRorSrcProbes = (ctx, other, opairs) => {
  const w = unwrapProxy(other);
  if (w && w.__native === 'collections.OrderedDict') { odSrcGetProbes(ctx, other, opairs); return; }
  if (w && w.__native === 'collections.UserDict') { const d = dictOfValue(other); for (const [k] of opairs) srcGetProbe(ctx, d, k, 2); }
};
/* バッチ77（pyhash-residual R-7）：供給源 dict への __getitem__ 探査
 * 歩行を times 回発火させる（針は格納キーそのものなので __hash__ は
 * 発火しない）。UserDict 構築（MutableMapping.update の getitem）や
 * OrderedDict.update の dict サブクラス供給源引きは、宛先への挿入
 * 歩行とは別に供給源テーブルを探査する（実測：UserDict(平 dict 4件)
 * で実14／従来7、内訳は getitem 歩行 (0,1,2,4)＋setitem 歩行 (0,1,2,4)） */
const srcGetProbe = (ctx, d, k, times) => {
  if (!ctx || !ctx.dictProbeEq || !d) return;
  let hk;
  for (const e of d.__dict.values()) if (e.k === k) { hk = e.h; break; }
  if (typeof hk !== 'number') return;
  for (let q = 0; q < times; q++) ctx.dictProbeEq(d, k, hk);
};
/* バッチ76 fin-py-4（F1-06 残差是正）：OrderedDict のテーブル増大は
 * 実 CPython では既存エントリの探査つき再挿入を伴う（engine 側
 * dictOdResizeEq が歩行を発火させる）。ただし再挿入が起きるのは
 * 「新規キー挿入で格納数が USABLE 閾値に達した」ときだけで、削除を
 * 経た dict は実物側の fill（ダミー込み）がアプリの再構築モデルと
 * 乖離するため、エントリ数の減少を一度でも観測した dict では追加
 * 課金を止め、従来の2歩行モデルに留める（削除履歴のある形状の
 * 歩行モデル自体の乖離は従来からある別境界）。履歴は dict 値ごとの
 * WeakMap で追う（コピー・再構築で新しい dict になれば初期化される） */
const odGrowMemo = new WeakMap();
const odSet = (ctx, d, k, v) => {
  let gm = odGrowMemo.get(d);
  if (!gm) { gm = { n: d.__dict.size, shrunk: false }; odGrowMemo.set(d, gm); }
  else if (d.__dict.size < gm.n) gm.shrunk = true;
  const finish = (r) => { gm.n = d.__dict.size; return r; };
  if (ctx && ctx.needHashKey && ctx.dictSetEqPre && ctx.dictProbeEq && ctx.memoHashOf) {
    ctx.needHashKey(k);
    const hk = ctx.memoHashOf(k);
    if (typeof hk === 'number') {
      const before = d.__dict.size;
      const r = ctx.dictSetEqPre(d, k, v, hk);
      if (!gm.shrunk && ctx.dictOdResizeEq && d.__dict.size === before + 1) ctx.dictOdResizeEq(d);
      ctx.dictProbeEq(d, k, hk);
      return finish(r);
    }
  }
  return finish(dSet(ctx, d, k, v));
};
/* PYENGINE-R27-06 是正（バッチ70）：格納済みハッシュ引き継ぎの代入。
 * hkPre=null で「__hash__ を呼ばず eq 照合のみ」になる。ChainMap 供給源の
 * 取り込みは pairsOfValue 側で回数を数え終えているため、挿入はこの形に
 * する。従来の生 dictSet は同一性 ID でしか照合せず、等価な別オブジェクト
 * のキー（カスタム __eq__/__hash__ の影キー等）を既存エントリと一致させ
 * られず二重取り込みになっていた */
const dSetPre = (ctx, d, k, v, hkPre) => (ctx && ctx.dictSetEqPre ? ctx.dictSetEqPre(d, k, v, hkPre) : dictSet(d, k, v));
/* PYENGINE-R27-04 是正（バッチ70）：組の並びの供給源は集合・frozenset
 * でもよい（実 CPython のマッピング構築・update は任意の反復可能
 * オブジェクトを受理する）。ctx.iterable は順序未確定の集合を展開
 * しないため、結果のマッピングの内容が順序に依存しないこの用途では
 * 格納順で展開する（挿入順だけが集合の反復順に従う） */
function pairsArray(ctx, v, fname) {
  if (isSet(v)) return v.__set.slice();
  return toArray(ctx, v, fname);
}
const dFromPairs = (ctx, pairs) => { const d = DICT(); for (const [k, v] of pairs) { if (!dSet(ctx, d, k, v) && isUnk(k)) dSetIndet94(ctx, d, k, v); } return d; }; /* バッチ99 A1（CP0-5／F23-PYOWNER-04）：copy() 等の組列再構築でも未確定キーを同一性格納で保持する（従来は dSet の失敗を無視してエントリが脱落し、copy().get が None を確定していた） */
/* PYENGINE-R23-01 是正（バッチ66）：エントリを直接転写するコピー。
 * 実 CPython の Counter.copy()／defaultdict.copy() はキーの __hash__ を
 * 呼ばない（3.12.3 実測 0 回）。格納済みハッシュ（e.h）を引き継ぐため、
 * dSet 経由の再挿入（キーごとに1回呼ぶ）と違い __hash__ の再計算が
 * 起きない。エンジン側の dict コピー（dict(d) 等）と同じ転写形 */
const dTransfer = (src) => { const d = DICT(); for (const [id, e] of src.__dict) d.__dict.set(id, { k: e.k, v: e.v, ...(e.h !== undefined ? { h: e.h } : {}) }); return d; };

/* 辞書として読める値（dict 本体・辞書系ネイティブ・MappingProxy）の DICT を返す */
export function dictOfValue(v) {
  if (isDict(v)) return v;
  if (v && v.__native && v.data) {
    if (isDict(v.data.dict)) return v.data.dict;
    if (isDict(v.data.mapping)) return v.data.mapping;
  }
  return null;
}
/* PYENGINE-HASH-R29-02 是正（バッチ72）：ChainMap の消費側計数。
 * 実 CPython の ChainMap.__iter__ は各構成マップを dict.fromkeys 化
 * して走査するため、反復コストは構成マップの種別で決まる
 * （fromkeys 実測：平 dict 0回、OrderedDict は反復1＋挿入1＝2回、
 * Counter／defaultdict／UserDict／proxy は挿入1回、入れ子 ChainMap
 * は内側の反復コスト＋ユニークキーごとの挿入1回、list／tuple／str
 * は挿入1回、set は格納済みハッシュ再利用で0回。影エントリも
 * fromkeys の対象になるためエントリ単位で数える） */
function cmFromkeysCharge(ctx, cmVal, skipSeq) {
  if (!ctx || !ctx.needHashKey || !cmVal.data || !Array.isArray(cmVal.data.maps)) return;
  const walk = (maps) => {
    for (const m of maps) {
      if (m && m.__native === 'collections.ChainMap' && m.data && Array.isArray(m.data.maps)) {
        walk(m.data.maps);
        const inner = pairsOfValue(m);
        if (inner) for (const [k] of inner) hashOnce(ctx, k);
        continue;
      }
      if (isSet(m)) continue;
      if (isList(m) || isTuple(m) || typeof m === 'string') {
        if (!skipSeq) { const elems = isList(m) ? m.__list : isTuple(m) ? m.__tuple : [...m]; for (const e of elems) hashOnce(ctx, e); }
        continue;
      }
      const d = dictOfValue(m);
      if (!d) continue;
      let per = 1;
      if (m && m.__native === 'collections.OrderedDict') per = 2;
      else if (isDict(m)) per = 0;
      else if (m && m.__native === 'types.MappingProxyType') { const w = unwrapProxy(m); per = (w && w.__native === 'collections.OrderedDict') ? 2 : 1; }
      if (per) for (const e of d.__dict.values()) for (let q = 0; q < per; q++) hashOnce(ctx, e.k);
    }
  };
  walk(cmVal.data.maps);
}
/* PYENGINE-HASH-R29-01 是正（バッチ72）：eq 用の __getitem__ コスト
 * （chainGetitemLookup と同じ探索規則で、課金せずに試行回数だけを
 * 数える。UserDict 部品のヒットは in 確認＋引きで2回、defaultdict
 * の __missing__ 挿入は追加1回） */
function cmGetitemCost(ctx, maps, key, dedupPairKeys, rawEqKey) {
  let cost = 0;
  for (const m of maps) {
    if (m && m.__native === 'collections.ChainMap' && m.data && Array.isArray(m.data.maps)) {
      const sub = cmGetitemCost(ctx, m.data.maps, key, dedupPairKeys, rawEqKey);
      cost += sub.cost;
      if (sub.hit) return { cost, hit: true };
      continue;
    }
    if (isList(m) || isTuple(m) || typeof m === 'string' || isSet(m)) continue;
    const d = dictOfValue(m);
    if (!d) continue;
    cost += 1;
    const pairsC = dictPairs(d);
    const i = findKey(ctx, pairsC, key);
    if (i >= 0) {
      /* バッチ76 F1-04 是正（最終形）：実物の解決歩行
       * （dict(self.items()) 構築時の __getitem__ 探査）は、反復の
       * 重複除去（マージ）で発火済みのペアでも独立に発火する。
       * アプリ側では解決走査（chainEqLookup）と重複除去がペア
       * メモを共有するため、重複除去フェーズで消費された前任
       * ペアだけが解決分として不足する。ここではそのペアに限り
       * メモを介さず再発火させる（探査歩行 dictProbeEq の一律
       * 付加は、重複除去で未消費のペアを二重計上し、影キー形・
       * 相異ハッシュ形で +1 過多になった。実測で切り分け済み） */
      if (dedupPairKeys && rawEqKey) for (let j = 0; j < i; j++) { if (dedupPairKeys.has(eqPairCacheKey(pairsC[j][0], key))) rawEqKey(pairsC[j][0], key); }
      if (m && m.__native === 'collections.UserDict') cost += 1;
      return { cost, hit: true };
    }
    if (m && m.__native === 'collections.Counter') return { cost, hit: true };
    if (m && m.__native === 'collections.defaultdict' && m.data.factory) { cost += 1; return { cost, hit: true }; }
  }
  return { cost, hit: false };
}
export function pairsOfValue(v, ctx, opts) {
  /* XFUNC-CFN-F1-09／F1-11残差 是正（バッチ76 fin）：__relayDict 保持
   * dict（pick キーの dict リテラル等）も供給源として組へ展開する。
   * 従来は null で、OrderedDict(d) 変換や defaultdict のコンストラクタ
   * dict リテラル供給が組の並びとして解釈され未確定化していた */
  if (v && v.__unk && v.__relayDict) return dictPairs(v.__relayDict);
  /* バッチ97（F21-HC-4 是正）：スナップショット dict 供給源も組へ展開する（従来は null で OrderedDict({u: 1}) 等のコンストラクタ形が中身ごと未確定化していた） */
  if (v && v.__unk && v.__unkDictSnapshot) return dictPairs(v.__unkDictSnapshot);
  const d = dictOfValue(v);
  if (d) return dictPairs(d);
  // バッチ45 統合裁定(ii) の兄弟面: ChainMap は単一の DICT を内包しないが、
  // 実 CPython では dict() や各コンストラクタ・update の供給源として
  // 統合ビュー（末尾のマップから走査し、値は先頭側が優先）が使われる。
  // エンジン側 mappingPairsOf と同じ規則で組に展開する。
  if (v && v.__native === 'collections.ChainMap' && v.data && Array.isArray(v.data.maps)) {
    /* PYENGINE-HASH-R29-02 是正（バッチ72）：消費側の反復
     * （dict.fromkeys 化）コストは構成マップの種別ごとにここで
     * 数える。従来は解決試行（__getitem__）だけしか数えておらず、
     * OrderedDict／proxy／Counter／UserDict 等を部品に持つ
     * ChainMap の消費で反復分が落ちていた */
    cmFromkeysCharge(ctx, v);
    /* PYENGINE-HASH-R28-01 是正（バッチ71）：統合は等価キーで重複排除
     * する。従来は dSet（dictSetEq）で統合していたため、シャドウキー
     * を含む全エントリへ挿入課金（1回/エントリ）が乗り、実 CPython の
     * 消費側モデル（キー反復0回＋__getitem__ 解決の試行回数＋消費側の
     * 挿入1回/キー）と乖離していた。統合自体は無課金にし、課金は
     * chainGetitemLookup の解決試行と消費側の挿入に一本化する */
    /* バッチ77（pyhash-residual R-7）：部品が全て平 dict 系（平 dict／
     * Counter／defaultdict）で格納ハッシュが数値で揃う場合は、実
     * CPython の ChainMap.__iter__ 構築（逆順に dict.fromkeys 化して
     * |= で統合する際の探査歩行）を scratch dict への dictSetEq で
     * 忠実に再生する。従来の findKey 重複除去は歩行が実物より
     * 一律1件少なく（実測：cm2 解決で実6／従来5）、od.update(cm) や
     * OrderedDict(cm) の消費がその分ずれていた。この場合は統合の
     * 重複除去を同一性ベース（無課金）にし、歩行は構築シミュレー
     * ション側で数える。統合結果（キー集合・順序・キーオブジェク
     * ト）は従来の merged と同一で、値の解決は下段の
     * chainGetitemLookup が担う */
    const cmSimOk = !!(ctx && ctx.dictSetEq && !(opts && opts.noBuildSim) && v.data.maps.every((m) => {
      const md = (isDict(m) || (m && (m.__native === 'collections.Counter' || m.__native === 'collections.defaultdict'))) ? dictOfValue(m) : null;
      return md && [...md.__dict.values()].every((e) => typeof e.h === 'number');
    }));
    const merged = [];
    for (let mi = v.data.maps.length - 1; mi >= 0; mi--) {
      const mm = v.data.maps[mi];
      /* PYENGINE-HASH-R28-04 補完（バッチ71）：非マッピングのメンバ
       * マップは要素そのものをキーとする（engine 側 mappingPairsOf
       * と同じ規則）。値の解決は下段の chainGetitemLookup が担う */
      const mp = (isList(mm) || isTuple(mm) || typeof mm === 'string' || isSet(mm))
        ? (isList(mm) ? mm.__list : isTuple(mm) ? mm.__tuple : typeof mm === 'string' ? [...mm] : mm.__set).map((e) => [e, e])
        : pairsOfValue(mm);
      if (!mp) return null;
      for (const [k, val] of mp) {
        /* ctx 無しの呼び出し（chainLookup 等の存在確認経路）では
         * 等価判定ができないため同一性＋格納 ID で代用する */
        const i = (ctx && !cmSimOk) ? findKey(ctx, merged, k)
          : merged.findIndex(([ek]) => ek === k || (dictKeyId(ek) !== null && dictKeyId(ek) === dictKeyId(k)));
        if (i >= 0) merged[i][1] = val; else merged.push([k, val]);
      }
    }
    let simTemp = null;
    if (cmSimOk) {
      simTemp = DICT();
      for (let mi = v.data.maps.length - 1; mi >= 0; mi--) {
        const md = dictOfValue(v.data.maps[mi]);
        const fk = DICT();
        for (const e of md.__dict.values()) ctx.dictSetEq(fk, e.k, NONE, e.h);
        for (const e of fk.__dict.values()) ctx.dictSetEq(simTemp, e.k, e.v, e.h);
      }
    }
    /* sim 時は統合 dict（temp）そのものがキー集合・順序・キー
     * オブジェクトの正本（値は下段の __getitem__ 解決が担い、
     * フォールバック値は到達しない） */
    const stored = simTemp ? dictPairs(simTemp) : merged;
    if (!ctx) return stored;
    // 収束判定ラウンド第3試行の裁定（ChainMap×__missing__）: ctx が渡された
    // 消費経路（コンストラクタ・update 等、実 CPython では keys()＋
    // __getitem__ で取り込む経路）では、値を格納値ではなく ChainMap の
    // __getitem__ 意味論で解決する。部品の __missing__（Counter の 0、
    // defaultdict の生成＋挿入）が実物どおり効く。キー集合と順序は
    // 従来どおり格納済みの統合ビュー。
    return stored.map(([k, sv]) => {
      const r = chainGetitemLookup(ctx, v.data.maps, k);
      return [k, r.hit ? r.value : sv];
    });
  }
  /* PYENGINE-R26-04 是正（バッチ69）：keys() と __getitem__ を持つ
   * ダックタイピング・マッピング（ユーザー定義クラス）も供給源に
   * なる。実 CPython では dict 系コンストラクタ・update が
   * マッピングプロトコルで取り込む（従来は内包 dict が無いため
   * 組の並びとして解釈され、__getitem__(0) の虚偽 KeyError に
   * なっていた）。解決はエンジン側 mappingPairsOf に委譲する */
  if (ctx && v && v.__instance && ctx.mappingPairs) {
    const mp = ctx.mappingPairs(v);
    if (mp) return mp;
  }
  return null;
}
/* PYENGINE-HASH-R29-05 是正（バッチ72）：再構築は実 CPython の内部
 * dict 操作どおり格納済みハッシュを引き継ぐ転写にする。従来は dSet
 * （dictSetEq）経由で残存キー全件に挿入課金（1回/キー）が乗り、
 * del／pop／popitem／move_to_end 等の回数が実物より多くなっていた。
 * 検索側の課金は各操作の側で個別に数える（dictDelItem 等を参照） */
function rebuildDict(ctx, d, pairs) {
  if (ctx && ctx.dictNoteRebuild) ctx.dictNoteRebuild(d, pairs); /* バッチ77 R-2：落ちるキーを削除イベントとして記録 */
  const oldH = new Map();
  for (const e of d.__dict.values()) if (e.h !== undefined) oldH.set(e.k, e.h);
  d.__dict.clear();
  for (const [k, v] of pairs) {
    /* バッチ100 E2F（FUZZ-E2 是正）：素 UNK 等の dictSet が届かない
     * 未確定キーは同一性格納へ落とす。従来は戻り値を見ずエントリが
     * 黙って脱落し、del／pop 後の再構築で OrderedDict([(x,'a'),
     * (u,'b'),(5,'c')]) から u エントリまで消えて popitem が
     * (5, 'c') に誤確定していた（dFromPairs と同じフォールバック） */
    if (!dictSet(d, k, v) && isUnk(k)) dSetIndet94(ctx, d, k, v);
    if (oldH.has(k)) { const en = d.__dict.get(dictKeyId(k)); if (en) en.h = oldH.get(k); }
  }
}
/* バッチ100 A2（G04G05-03 是正）：initDict は未確定キーの衝突時に
 * dict 自体を毒化（__unk 化）して返すことがある。平 dict としては
 * そのまま未確定値として扱えるが、native ラッパ（defaultdict／
 * OrderedDict／UserDict）の data.dict に毒化 dict を格納すると
 * repr／len 等が内部構造（__dict）を欠いて JS 例外になっていた。
 * ラッパ構築側は毒化を検出して全体を未確定へ倒すこと。 */
const isPoisonedDict = (d) => !d || d.__unk === true || !d.__dict;
/* dict 初期化（位置引数0〜1個＋kwargs）→ 新しい DICT */
function initDict(ctx, args, kwargs, fname) {
  const d = DICT();
  /* バッチ76 F1-06 是正：OrderedDict 構築時の代入は odSet（2テーブル探査）にする */
  const iSet = fname === 'OrderedDict' ? odSet : dSet;
  if (args.length > 1) ctx.err('TypeError', fname + '() の位置引数は最大で1つです', '');
  if (args.length === 1) {
    const src = args[0];
    const pairs = pairsOfValue(src, ctx);
    if (pairs) {
      /* PYENGINE-R25-01(i) 是正（バッチ68）：OrderedDict／UserDict 供給源
       * は反復＋引きの2回を加えてキーごとに3回。ChainMap 供給源は
       * pairsOfValue 側で2回数えているため挿入は ID 転写（0回）にする */
      /* PYENGINE-R26-01 是正（バッチ69）：供給源種別モデルの残りを
       * 補う。defaultdict への dict 系供給源（Counter／defaultdict）は
       * C 転写で0回。proxy／Counter／defaultdict（OrderedDict 宛）／
       * dict サブクラス・ダックタイピングの各インスタンス供給源は
       * __getitem__ の1回が dictSetEq の前に要る（合計2回） */
      /* PYENGINE-HASH-R28-01 是正（バッチ71）：ChainMap 供給源の消費側
       * 挿入は実 CPython どおりキーごとに1回（dict 構築の代入）。
       * pairsOfValue 側の計数が解決試行だけになったため、転写0回では
       * 実物（解決＋挿入）に届かない */
      /* XFUNC-CFN-F1-09／F1-11残差 是正（バッチ76 fin）：__relayDict
       * 供給源は平 dict 供給源と同格（格納済みハッシュを引き継ぐ
       * iSet のみ。プロトコル引きの hashOnce は付けない）。
       * defaultdict 宛は実 CPython の C 転写どおり格納済みハッシュを
       * 引き継ぐ転写にする（iSet の再計算では __hash__ が実物より
       * 1回/キー多くなる。実測で切り分け） */
      if (src && src.__unk && src.__relayDict) {
        if (fname === 'defaultdict') { for (const e of src.__relayDict.__dict.values()) dSetPre(ctx, d, e.k, e.v, e.h !== undefined ? e.h : null); }
        else for (const [k, v] of pairs) iSet(ctx, d, k, v);
      }
      else if (isChainSrc(src)) { for (const [k, v] of pairs) iSet(ctx, d, k, v); }
      else if (isProtoMapSrc(src)) { if (fname === 'OrderedDict') odSrcGetProbes(ctx, src, pairs); for (const [k, v] of pairs) { hashOnce(ctx, k); hashOnce(ctx, k); iSet(ctx, d, k, v); } }
      else if (fname === 'defaultdict' && isDictSubSrc(src)) { for (const [k, v] of pairs) dictSet(d, k, v); }
      else if (fname !== 'update' && (!isDict(src) || src.__instance || src.__ucls || isDictSubSrc(src) || (src && src.__native === 'types.MappingProxyType'))) { for (const [k, v] of pairs) { hashOnce(ctx, k); /* バッチ97（F21-HC-4 是正）：iSet が届かないキー（素 UNK 等）は同一性格納へ落とす。従来は戻り値を見ずエントリが黙って消え、構築結果が空になっていた */ if (!iSet(ctx, d, k, v)) { const r97 = dSetIndet94(ctx, d, k, v); if (r97 === false) ctx.err('TypeError', typeNameOf(k) + ' は辞書のキーにできません（ハッシュできない型です）', ''); if (r97 === 'clash') { poisonNative94(d); return d; } } } }
      else for (const [k, v] of pairs) { if (!iSet(ctx, d, k, v)) { const r97 = dSetIndet94(ctx, d, k, v); if (r97 === false) ctx.err('TypeError', typeNameOf(k) + ' は辞書のキーにできません（ハッシュできない型です）', ''); if (r97 === 'clash') { poisonNative94(d); return d; } } }
    }
    else {
      const items = pairsArray(ctx, src, fname);
      if (items === null) return null;
      for (const it of items) {
        const kv = pairsArray(ctx, it, fname);
        if (kv === null) return null;
        if (kv.length !== 2) ctx.err('ValueError', fname + '() の要素はキーと値のペア（2要素）でなければなりません', '');
        /* バッチ94（F19-12 再裁定分是正）：素 UNK スカラキー等の
         * iSet が届かないキーは dictSetIndet94 で同一性格納する
         * （従来は一律 TypeError の単一エラー確定だった。実 CPython
         * では構築は成功し、衝突世界は消費者が三値で裁く）。
         * 本当にキーにできない具体値（list 等）は dSetIndet94 も
         * false を返すため TypeError のまま */
        if (!iSet(ctx, d, kv[0], kv[1])) { const r94 = dSetIndet94(ctx, d, kv[0], kv[1]); if (r94 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(kv[0]) + '）', ''); }
      }
    }
  }
  for (const k of Object.keys(kwargs || {})) iSet(ctx, d, k, kwargs[k]);
  return d;
}
/* CONV-R9-PYENGINE 是正：del x[k]（__delitem__）の共通実装。実 CPython
 * では dict 系コンテナ（OrderedDict／defaultdict／Counter／UserDict）は
 * いずれもキー削除ができ、不在キーは KeyError になる。従来は各 def に
 * delitem フックが無く、エンジン側が一律「要素は del で消せません」と
 * いう虚偽原因の TypeError で止めていた。 */
/* バッチ97（F21-PYDEL-02 是正）：特殊所有者の担体に未確定キーが格納されて
 * いる場合、具体キー del の成否は世界依存になる。素 dict の del 三値ゲート
 * （dictKeyRelScan）と同じく、'same' ヒットはそのエントリを消し、'maybe'
 * が残る場合は所有者全体を未確定化して単一 KeyError の誤確定を防ぐ。
 * 戻り値 true は処理済み（削除または未確定化） */
function delGate97(ctx, self, d, key) {
  if (!ctx || !ctx.dictKeyRelScan || !d || !d.__dict) return false;
  if (![...d.__dict.values()].some((e) => e.k && e.k.__unk)) return false;
  const rs = ctx.dictKeyRelScan(d, key);
  if (rs && rs.hit) { for (const [eid, ee] of d.__dict) { if (ee === rs.hit) { d.__dict.delete(eid); break; } } return true; }
  if (rs && rs.maybe) { poisonNative94(self); return true; }
  return false;
}
function dictDelItem(ctx, self, key) {
  /* XFUNC-CFN-F2-03 是正（バッチ77）：針が実要素へ解決できる pick
   * （反転スライス経由等）の場合、代表ハッシュ（候補先頭）が実要素の
   * ハッシュと異なるため、下の探査モデル（OrderedDict の2歩行）も
   * findKey の同一性キー照合（'pk:' 不一致での打ち切り）も既存キーを
   * 不在と誤判定し、偽の KeyError になっていた。素 dict の del と
   * 同じ同一性代数（dictDeleteEq：同一性スキャン）で先に照合し、
   * 解決できる針で届かない場合は等価走査でも確認してから KeyError
   * にする。__hash__ は dictDeleteEq の照合で実物どおり1回だけ
   * 呼ばれるため、後段の経路へは進まない */
  if (key && key.__unk && Array.isArray(key.__relayPick) && key.__pickElem !== undefined && ctx && ctx.dictDeleteEq) {
    if (ctx.dictDeleteEq(self.data.dict, key)) { e2fDelRecord100(self.data.dict, key); return true; }
    const pairs = dictPairs(self.data.dict);
    if (ctx.eqKey) for (let i = 0; i < pairs.length; i++) { if (ctx.eqKey(pairs[i][0], key) === true) { pairs.splice(i, 1); rebuildDict(ctx, self.data.dict, pairs); return true; } }
    ctx.keyErr(key);
  }
  /* バッチ76 F1-03 是正：OrderedDict の del は実 CPython では本体
   * dict と __map の2テーブルから削除するため、探査歩行が平 dict
   * の lookkey 探査のちょうど2回分になる（実測：ヒット・ミスとも
   * 2歩行。2件中末尾ヒットで実 e4／従来 e2）。格納ハッシュが数値
   * で揃う場合だけ探査モデルへ載せる：1歩行目でヒット判定し、
   * 2歩行目を探査 pop（削除込み）にする。__hash__ は従来どおり
   * 1回（needHashKey）。defaultdict／UserDict／Counter の del は
   * 実測1歩行のままで従来経路を使う */
  if (self && self.__native === 'collections.OrderedDict' && ctx && ctx.needHashKey && ctx.dictProbeEq && ctx.dictPopEqPre && ctx.memoHashOf) {
    const ents = [...self.data.dict.__dict.values()];
    if (ents.every((e) => typeof e.h === 'number')) {
      ctx.needHashKey(key);
      const hkD = ctx.memoHashOf(key);
      if (typeof hkD === 'number') {
        /* ミス時も実物は2テーブルとも探査する（実測：ミスも2歩行） */
        if (!ctx.dictProbeEq(self.data.dict, key, hkD)) { ctx.dictProbeEq(self.data.dict, key, hkD); ctx.keyErr(key); }
        if (ctx.dictPopEqPre(self.data.dict, key, hkD) === undefined) ctx.keyErr(key);
        e2fDelRecord100(self.data.dict, key);
        return true;
      }
    }
  }
  /* PYENGINE-HASH-R29-05 是正（バッチ72）：削除の検索はキーごとに
   * 1回（実 CPython 3.12.3 実測：defaultdict／UserDict の del は
   * 1回。OrderedDict はバッチ76 F1-03 で2歩行と確定し上の分岐へ。
   * 従来は検索0回＋再構築の残存キー課金） */
  if (!key || !key.__unk) { if (delGate97(ctx, self, self.data.dict, key)) return true; } /* バッチ97（F21-PYDEL-02 是正） */
  hashOnce(ctx, key);
  const pairs = dictPairs(self.data.dict);
  const i = findKey(ctx, pairs, key);
  if (i < 0) ctx.keyErr(key);
  pairs.splice(i, 1); rebuildDict(ctx, self.data.dict, pairs);
  e2fDelRecord100(self.data.dict, key);
  return true;
}
function dictEqPairs(ctx, pa, pb) {
  if (pa.length !== pb.length) return false;
  for (const [k, v] of pa) {
    const i = findKey(ctx, pb, k);
    if (i < 0) return false;
    const e = ctx.eq(v, pb[i][1]);
    if (e !== true) return e;
  }
  return true;
}
/* バッチ77（pyhash-residual R-2）：dict_richcompare の探査歩行で等値を
 * 判定する版。実 CPython の dict 等値は左辺エントリを格納順に、右辺
 * dict を格納済みハッシュの探査で引く（同一オブジェクトは無課金で
 * ヒット）。findKey の線形走査では歩行数が実物（例：削除履歴 OD ==
 * 素 dict で実17／線形15）と乖離する。両辺の実 dict が手に入る場合
 * のみ使い、それ以外は dictEqPairs へ落とす */
function dictEqPairsProbe(ctx, pa, pb, selfDict, otherDict) {
  if (!ctx.dictFindEqPre || !selfDict || !otherDict || !isDict(otherDict)) return dictEqPairs(ctx, pa, pb);
  if (pa.length !== pb.length) return false;
  const selfH = new Map();
  for (const e of selfDict.__dict.values()) selfH.set(e.k, e.h);
  for (const [k, v] of pa) {
    const id = dictKeyId(k);
    const e0 = id !== null ? otherDict.__dict.get(id) : undefined;
    let bv;
    if (e0) bv = e0.v;
    else {
      const hk = selfH.get(k);
      const hit = ctx.dictFindEqPre(otherDict, k, typeof hk === 'number' ? hk : null);
      if (!hit) return false;
      bv = hit.e.v;
    }
    const e = ctx.eq(v, bv);
    if (e !== true) return e;
  }
  return true;
}
/* 辞書系共通メソッド（get/keys/values/items/setdefault/pop/clear/update）。
 * PYENGINE-R21-10 是正（バッチ64）：pop のハッシュ検証タイミングは型で
 * 異なる（実 CPython 3.12.3 実測）。OrderedDict／UserDict は空でも検証
 * する（空 pop([]) が TypeError）ため popValidateAlways を渡す。
 * defaultdict／Counter は dict 本体と同じく空では検証しない。 */
/* PYREF-B-R24-01 是正（バッチ67）：「引数なし」メソッドの引数検査。
 * 平 dict は汎用ディスパッチが検査するが、collections の共有ハンドラは
 * (ctx, self) 署名で素通りしていた（バッチ66是正の未到達兄弟表面） */
function noArgs(ctx, args, kwargs, fname) { arity(ctx, args, 0, 0, fname); noKwargs(ctx, kwargs, fname); }
/* PYREF-B-R24-03 是正（バッチ67）：継承 fromkeys（クラスメソッド）の
 * 共通実装。実 CPython では ChainMap／OrderedDict／UserDict／
 * defaultdict に dict.fromkeys の継承形が存在する */
function fromkeysImpl(qualname, extraData, kwNames) {
  return (ctx, args, kwargs) => {
    /* PYREF-B-R25-03 是正（バッチ68）：キーワード束縛は型ごとに異なる。
     * OrderedDict／UserDict は iterable=／value= を受理、ChainMap は
     * iterable= のみ（value= は実物も TypeError）、defaultdict は位置
     * 専用（dict.fromkeys の継承） */
    const bound = kwNames ? bindKw(ctx, args, kwargs, kwNames, 'fromkeys') : (noKwargs(ctx, kwargs, 'fromkeys'), args);
    arity(ctx, bound, 1, 2, 'fromkeys');
    /* PYENGINE-R27-05 是正（バッチ70）：set／frozenset 供給源は
     * fromkeys の正当な反復可能引数（実 CPython では全入口が受理
     * し、要素の __hash__ を呼ぶ）。従来は toArray（ctx.iterable）
     * が集合の並び順未確定を理由に null を返し、虚偽原因の
     * TypeError になっていた。集合は要素列を直接展開する（結果の
     * 辞書は順序非依存の消費と同じく要素集合で決まる） */
    let items = isSet(bound[0]) ? bound[0].__set.slice() : toArray(ctx, bound[0], 'fromkeys');
    /* XFUNC-CFN-R27-05 是正（バッチ70）：中継源（リスト内包・tuple(s) 等の
     * __relayElems 注記つき未確定値）は dict 本体入口と同じく要素列を
     * 取り出して構築する。従来は toArray が未確定として null を返し、
     * collections 側入口だけが未確定化する非対称が残っていた */
    if (items === null && bound[0] && Array.isArray(bound[0].__relayElems)) items = bound[0].__relayElems.slice();
    if (items === null) return ctx.unk('fromkeys の結果');
    const val = bound.length === 2 ? bound[1] : NONE;
    const d = DICT();
    /* XFUNC-CFN-R26-03／PYENGINE-R26-01 統合調整（バッチ69）：OrderedDict
     * 供給源のキー反復1回は、上の toArray が通る ctx.iterable（PYENGINE の
     * iterable() ラッパー）が既に課金している。CFN 側の明示計数を重ねると
     * 二重計上になるため、ここでは数えない（dict.fromkeys と同じ） */
    for (const k of items) { if (!dSet(ctx, d, k, val)) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(k) + '）', ''); }
    return ctx.native(qualname, { dict: d, ...(extraData || {}) });
  };
}
/* PYREF-B-R24-02 是正（バッチ67）：dict.popitem の共通実装（末尾取り。
 * 実 CPython の Counter／defaultdict は dict.popitem として動作する） */
function dictPopitemImpl(ctx, self, args, kwargs) {
  arity(ctx, args, 0, 0, 'popitem'); noKwargs(ctx, kwargs, 'popitem');
  const pairs = dictPairs(self.data.dict);
  if (!pairs.length) ctx.err('KeyError', 'popitem(): dictionary is empty', '');
  const pair = pairs.pop();
  rebuildDict(ctx, self.data.dict, pairs);
  e2fDelRecord100(self.data.dict, pair[0]);
  return TUPLE([pair[0], pair[1]]);
}
function dictCommonMethods(qualname, extra, opts) {
  /* PYREF-B-R24-04 是正（バッチ67）：default= キーワードを実 CPython
   * どおり受理する型だけ opts で許可する（get は UserDict のみ、
   * setdefault は UserDict と OrderedDict のみ。dict 本体・Counter・
   * defaultdict・OrderedDict.get は実物もキーワードを拒否する）。 */
  const kwDefault = (ctx, args, kwargs, fname, allow) => {
    let has = args.length === 2;
    let dflt = has ? args[1] : undefined;
    const ks = Object.keys(kwargs || {});
    if (ks.length) {
      if (allow && ks.length === 1 && ks[0] === 'default') {
        if (has) ctx.err('TypeError', fname + '() の引数「default」に値が2つ渡されています', '');
        dflt = kwargs.default; has = true;
      } else noKwargs(ctx, kwargs, fname);
    }
    return { has, dflt };
  };
  /* PYREF-B-R25-02 是正（バッチ68）：純Python実装メソッドの key= 形。
   * get の key= は UserDict のみ、setdefault の key= は OrderedDict／
   * UserDict が受理する（dict／Counter／defaultdict は位置専用のまま） */
  const kwKey = (ctx, args, kwargs, fname, allow) => {
    const ks = Object.keys(kwargs || {});
    if (!ks.length || !allow || !ks.includes('key')) return null;
    const rest = { ...(kwargs || {}) };
    const key = rest.key; delete rest.key;
    if (args.length >= 1) ctx.err('TypeError', fname + '() の引数「key」に値が2つ渡されています', '');
    return { key, rest };
  };
  const M = {
    get: (ctx, self, args, kwargs) => {
      const kk = kwKey(ctx, args, kwargs, 'get', !!(opts && opts.allowGetKeyKw));
      const a2 = kk ? [kk.key, ...args] : args, kw2 = kk ? kk.rest : kwargs;
      arity(ctx, a2, 1, 2, 'get');
      const { has, dflt } = kwDefault(ctx, a2, kw2, 'get', !!(opts && opts.allowGetDefaultKw));
      const v = dGet(ctx, self.data.dict, a2[0]);
      /* バッチ100 E2F（FUZZ-E2 是正）：OrderedDict の同一性ヒットでも、
       * 後方の未確定キーエントリが衝突世界で後勝ちしうる形は値を
       * 確定しない（E-od-nomut-getu／E-od-setx-getu の世界落下） */
      if (v !== undefined && qualname === 'collections.OrderedDict' && odHitShadow100(ctx, self.data.dict, a2[0], v)) return ctx.unk('辞書の値');
      /* バッチ102 A1（F26A-FUZZ-E3(e) 是正）：defaultdict も同じ影・削除の
       * 規則で引く。後方の未確定キーエントリが衝突世界で後勝ちする形
       * （update 構築の get(u)：u==5 世界では 5 エントリの値が正本）と、
       * 削除キーが針と衝突しうる形（del d[x] 後の get(u)：u==x 世界では
       * ヒットエントリ自体が消えている）は値を確定しない */
      if (v !== undefined && qualname === 'collections.defaultdict' && odHitShadow100(ctx, self.data.dict, a2[0], v)) return ctx.unk('辞書の値');
      if (v !== undefined && qualname === 'collections.defaultdict' && e2fDelRel100(ctx, self.data.dict, a2[0]) === 'indet') return ctx.unk('辞書の値');
      /* PYENGINE-HASH-R30-06／G05-R30-02 是正（バッチ73）：UserDict の
       * get は実 CPython で `if key in self: return self[key]` のため
       * ヒット時は contains 1回＋__getitem__ 2回＝3回引く（従来1回） */
      if (v !== undefined && opts && opts.getViaGetitem) { dGet(ctx, self.data.dict, a2[0]); dGet(ctx, self.data.dict, a2[0]); }
      /* バッチ103 A2（M6 是正・撤回）：除去キー本人への get で既定値を
       * 返す接続は試行したが、del→pop の2段形（odUpd1／ddUpd1-delx_popx-getx
       * 等）で、pop 自体の KeyError が吸収された後の状態に既定値 None を
       * 確定させ FAB-VALUE への新規遷移が14件出たため撤回した
       * （カタログ再測で確認。除去記録だけでは pop の成否と切り分け
       * られないため、確定は返さない） */
      /* バッチ94（F19-2 拡大是正）：格納済み未確定キーとの対は既定値で
       * 確定せず三値で引く（'same' ヒットは値、'maybe' は未確定） */
      if (v === undefined && ctx.dictKeyRelScan) { const rs94 = ctx.dictKeyRelScan(self.data.dict, a2[0]); if (rs94 && rs94.hit) return (qualname === 'collections.OrderedDict' && odHitShadow100(ctx, self.data.dict, a2[0], rs94.hit.v)) ? ctx.unk('辞書の値') : rs94.hit.v; if (rs94 && rs94.maybe) { /* バッチ98 A1（F22-HK-02 是正）：成否が単一素 UNK 原子へ帰着する形は帰着条件つき分岐で値／既定値へ振り分ける（素の未確定では複合形が標識と独立に分岐していた） */ if (ctx.atomGetFork98) { const fg98 = ctx.atomGetFork98(dictPairs(self.data.dict), a2[0], has ? dflt : NONE, true); if (fg98 !== undefined) return fg98; } return ctx.unk('辞書の値'); } }
      return v === undefined ? (has ? dflt : NONE) : v;
    },
    /* PYENGINE-R26-01 是正（バッチ69）：keys／values／items の反復は
     * 基底種別ごとに __hash__ を呼ぶ（OrderedDict はキー反復1回＋
     * 引き1回、UserDict は引き2回、他は0回）。結果リストにキー列と
     * 回数を注記し、エンジンの iterable() が反復時に課金する */
    /* PYENGINE-HASH-R28-06 是正（バッチ71）：keys()／items() の結果に
     * ビュー同定（種別・所有者・供給源）を注記する。実 CPython では
     * これらは dict_keys／dict_items（または ABC のビュー）であり、
     * 集合代数や dict との | でビューとして振る舞うが、従来は素の
     * LIST だったため dict | od.items() 等が虚偽 TypeError になり、
     * ビュー集合代数の __hash__ 回数も付いていなかった。エンジン側の
     * viewDescOf がこの注記を読んでビューとして処理する */
    keys: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'keys'); const ks = dictPairs(self.data.dict).map(([k]) => k); const r = VIEW(self.data.dict, 'keys', qualname === 'collections.OrderedDict' ? 'odict_keys' : qualname === 'collections.UserDict' ? 'KeysView' : undefined); const c = qualname === 'collections.OrderedDict' ? 1 : 0; if (c) { r.__iterCosts = ks.map(() => c); r.__iterCostKeys = ks; } r.__viewKind = 'keys'; r.__viewOwner = qualname; r.__viewSrc = self; return r; },
    values: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'values'); const ps = dictPairs(self.data.dict); const r = VIEW(self.data.dict, 'values', qualname === 'collections.OrderedDict' ? 'odict_values' : qualname === 'collections.UserDict' ? 'ValuesView' : undefined); const c = qualname === 'collections.OrderedDict' || qualname === 'collections.UserDict' ? 2 : 0; if (c) { r.__iterCosts = ps.map(() => c); r.__iterCostKeys = ps.map(([k]) => k); } r.__viewKind = 'values'; r.__viewOwner = qualname; r.__viewSrc = self; return r; },
    items: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'items'); const ps = dictPairs(self.data.dict); const r = VIEW(self.data.dict, 'items', qualname === 'collections.OrderedDict' ? 'odict_items' : qualname === 'collections.UserDict' ? 'ItemsView' : undefined); const c = qualname === 'collections.OrderedDict' || qualname === 'collections.UserDict' ? 2 : 0; if (c) { r.__iterCosts = ps.map(() => c); r.__iterCostKeys = ps.map(([k]) => k); } r.__viewKind = 'items'; r.__viewOwner = qualname; r.__viewSrc = self; return r; },
    setdefault: (ctx, self, args, kwargs) => {
      const kk = kwKey(ctx, args, kwargs, 'setdefault', !!(opts && opts.allowSetdefaultKeyKw));
      const a2 = kk ? [kk.key, ...args] : args, kw2 = kk ? kk.rest : kwargs;
      arity(ctx, a2, 1, 2, 'setdefault');
      const { has, dflt } = kwDefault(ctx, a2, kw2, 'setdefault', !!(opts && opts.allowSetdefaultDefaultKw));
      const cur = dGet(ctx, self.data.dict, a2[0]);
      /* PYENGINE-HASH-R30-06 是正（バッチ73）：UserDict の setdefault は
       * MutableMapping 経由で self[key]（__getitem__ 2回引き）を使う
       * ため、ヒット時はもう1回引く（実測ヒット2回／ミス2回） */
      if (cur !== undefined) { if (opts && opts.getViaGetitem) dGet(ctx, self.data.dict, a2[0]); return cur; }
      /* バッチ98 A1（F22-G05-01 是正・回帰）：具体針でも、格納済み未確定キー
       * と衝突しうる形（setdefault(5,9) 対 格納キー u）では既存値が返る世界が
       * あるため既定値を確定で返さない。バッチ97のガードは未確定針だけを
       * 対象にしており、具体針が素通りして確定誤値 9／len 2 になっていた。
       * 格納は setitem と同じ同一性経路へ落とし、衝突時は所有者を未確定化する */
      if (ctx.dictKeyRelScan) { const rs98 = ctx.dictKeyRelScan(self.data.dict, a2[0]); if (rs98 && rs98.hit) return rs98.hit.v; if (rs98 && rs98.maybe) { const dv98 = has ? dflt : NONE; const r98 = dSetIndet94(ctx, self.data.dict, a2[0], dv98); if (r98 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(a2[0]) + '）', ''); if (r98 === 'clash') poisonNative94(self); return ctx.unk('setdefault の戻り値'); } }
      /* PYENGINE-HASH-R32-05 是正（バッチ75）：OrderedDict.setdefault
       * のミス時は実物では探査歩行が合計3回・ハッシュ2回になる
       * （3.12.3 実測）。従来は dGet（1歩行）＋dSet（1歩行）で
       * __eq__ が過少だった（実測：2件への挿入で実6／従来4）。
       * 全エントリの格納ハッシュが数値のときだけ、追加ハッシュ
       * 1回＋歩行1回を足し、挿入はハッシュ引き継ぎで行う
       * （挿入歩行が3回目になる） */
      if (opts && opts.setdefaultWalks3 && ctx.needHashKey && ctx.dictProbeEq && ctx.dictSetEqPre && ctx.memoHashOf) {
        const ents = [...self.data.dict.__dict.values()];
        if (ents.every((e) => typeof e.h === 'number')) {
          ctx.needHashKey(a2[0]);
          const hkS = ctx.memoHashOf(a2[0]);
          if (typeof hkS === 'number') {
            ctx.dictProbeEq(self.data.dict, a2[0], hkS);
            const dv = has ? dflt : NONE;
            ctx.dictSetEqPre(self.data.dict, a2[0], dv, hkS);
            return dv;
          }
        }
      }
      const dv = has ? dflt : NONE;
      /* バッチ97（F21-CAR-03 是正）：格納キーと衝突しうる未確定キーでは、既存値が返る世界があるため既定値を確定で返さない（同一性格納は従来どおり行い、戻り値だけ未確定へ倒す） */
      if (isUnk(a2[0]) && ctx.dictKeyRelScan) { const rs97 = ctx.dictKeyRelScan(self.data.dict, a2[0]); if (rs97 && rs97.hit) return rs97.hit.v; if (rs97 && rs97.maybe) { const r97 = dSetIndet94(ctx, self.data.dict, a2[0], dv); if (r97 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(a2[0]) + '）', ''); if (r97 === 'clash') poisonNative94(self); return ctx.unk('setdefault の戻り値'); } }
      if (isUnk(a2[0])) { const r97 = dSetIndet94(ctx, self.data.dict, a2[0], dv); if (r97 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(a2[0]) + '）', ''); if (r97 === 'clash') poisonNative94(self); return dv; } /* バッチ97（F21-PYDEL-01 是正）：未確定キーの setdefault は setitem と同じく同一性格納へ落とす（従来は dSet の false を無視して戻り値だけ返し要素が喪失していた） */
      dSet(ctx, self.data.dict, a2[0], dv);
      return dv;
    },
    pop: (ctx, self, args, kwargs) => {
      /* PYREF-B-R25-02 是正（バッチ68）：OrderedDict／UserDict の pop は
       * key=／default= を受理し、ChainMap の pop は key= のみ受理する
       * （opts で許可した型だけ。dict 系 C 実装の pop は位置専用） */
      if (opts && (opts.allowPopKeyKw || opts.allowPopDefaultKw)) {
        const names = [];
        if (opts.allowPopKeyKw) names.push('key');
        if (opts.allowPopDefaultKw) names.push('default');
        const bound = bindKw(ctx, args, kwargs || {}, names.length === 2 ? ['key', 'default'] : names, 'pop');
        args = bound; kwargs = {};
      }
      arity(ctx, args, 1, 2, 'pop'); noKwargs(ctx, kwargs, 'pop');
      /* G05-R31-01 是正（バッチ74）：UserDict.pop は MutableMapping.pop で
       * __getitem__（in 確認＋引きの2探査）＋__delitem__（1探査）の
       * 3回とも dict の探査引きになる。従来は findKey の格納順走査1回に
       * ハッシュ2回分を足すだけだったため、衝突隣接エントリでは __eq__
       * 回数が過少（実測ヒット時 実3／従来1）で、ミス時も走査分の __eq__
       * が過多だった。エンジンの探査引き（dictGetEq／dictDeleteEq）へ
       * 委譲して実物の探査列に一致させる（検証ハッシュも探査引き側の
       * hashOfValChecked が担うため、冒頭の検証はこの分岐では行わない） */
      if (opts && opts.popGetitemExtra && ctx.dictGetEq && ctx.dictDeleteEq) {
        const v = ctx.dictGetEq(self.data.dict, args[0]);
        if (v === undefined) { /* バッチ98 A1（F22-G05-02 是正・回帰）：格納済み未確定キーと衝突しうる針は不在で確定しない（UserDict.pop が単一パス KeyError／既定値を確定していた）。削除の成否自体が世界依存のため、後続の len 等が誤確定しないよう担体へ曖昧標識を残す */ if (ctx.dictKeyRelScan) { const rs98 = ctx.dictKeyRelScan(self.data.dict, args[0]); if (rs98 && rs98.maybe) { self.data.dict.__atomAmb = true; return ctx.unk('辞書の値'); } } if (args.length === 2) return args[1]; ctx.keyErr(args[0]); }
        ctx.dictGetEq(self.data.dict, args[0]);
        ctx.dictDeleteEq(self.data.dict, args[0]);
        return v;
      }
      /* XFUNC-CFN-F3-01 是正（バッチ78）：針が実要素へ解決できる pick
       * （反転スライス経由等）の場合、代表ハッシュが実要素のハッシュと
       * 異なるため、下の探査モデル（OrderedDict の popWalks3）も汎用の
       * findKey 照合（'pk:' 不一致での打ち切り）も既存キーを不在と
       * 誤判定し、既定値を返す／KeyError になる虚偽ミスだった。del
       * （dictDelItem の F2-03 是正）と同じく同一性代数（dictPopEqPre：
       * __hash__ 1回＋同一性ショートカット）で先に照合し、届かない
       * 場合は等価走査でも確認してから既定値／KeyError にする。
       * UserDict の pop は popGetitemExtra 分岐（MutableMapping の
       * 3探査モデル）が同一性代数で処理するため対象外 */
      if (args[0] && args[0].__unk && Array.isArray(args[0].__relayPick) && args[0].__pickElem !== undefined && ctx.dictPopEqPre) {
        const v = ctx.dictPopEqPre(self.data.dict, args[0], undefined);
        if (v !== undefined) return v;
        const pairs = dictPairs(self.data.dict);
        if (ctx.eqKey) for (let i = 0; i < pairs.length; i++) { if (ctx.eqKey(pairs[i][0], args[0]) === true) { const vv = pairs[i][1]; pairs.splice(i, 1); rebuildDict(ctx, self.data.dict, pairs); return vv; } }
        if (args.length === 2) return args[1];
        ctx.keyErr(args[0]);
      }
      /* PYENGINE-HASH-R32-05（G05-R32-03 統合分）是正（バッチ75）：
       * OrderedDict.pop は実物では探査歩行がヒット時3回・ミス時1回
       * （ハッシュは常に1回。3.12.3 実測）。従来の findKey 格納順
       * 走査は衝突時に __eq__ が過少だった（実測：2件中の pop で
       * 実6／従来2）。全エントリの格納ハッシュが数値のときだけ
       * 探査モデルへ載せる：ヒットは削除前に不足分の歩行を足して
       * から探査 pop し、ミスは探査 pop の1歩行のみになる */
      if (opts && opts.popWalks3 && ctx.dictPopEqPre && ctx.dictProbeEq && ctx.memoHashOf && ctx.needHashKey) {
        const ents = [...self.data.dict.__dict.values()];
        if (ents.every((e) => typeof e.h === 'number')) {
          ctx.needHashKey(args[0]);
          const hkP = ctx.memoHashOf(args[0]);
          if (typeof hkP === 'number') {
            /* ヒット判定は探査歩行そのものに担わせる（1歩行目）。
             * ミスなら実物どおり歩行はこの1回だけで終わるため、
             * 探査 pop は行わずに default／KeyError へ進む。
             * ヒットなら不足分（同一オブジェクトのヒットは探査
             * pop が同一性で即決し歩行を数えないため3歩行分、
             * それ以外は2歩行分）を足してから探査 pop する */
            const identHit = ents.some((e) => e.k === args[0]);
            const hit = ctx.dictProbeEq(self.data.dict, args[0], hkP);
            if (!hit) { if (args.length === 2) return args[1]; ctx.keyErr(args[0]); }
            const extra = identHit ? 2 : 1;
            for (let q = 0; q < extra; q++) ctx.dictProbeEq(self.data.dict, args[0], hkP);
            const v = ctx.dictPopEqPre(self.data.dict, args[0], hkP);
            if (v === undefined) { if (args.length === 2) return args[1]; ctx.keyErr(args[0]); }
            e2fDelRecord100(self.data.dict, args[0]);
            return v;
          }
        }
      }
      /* PYENGINE-R21-10 是正：検証タイミングを型別に合わせる（常に検証
       * する型／非空のときだけ検証する型）。検証はエンジンの needHash
       * 委譲（キーにできない型と __hash__ の非 int 戻り値が TypeError）。 */
      if (ctx.needHashKey && ((opts && opts.popValidateAlways) || self.data.dict.__dict.size > 0)) ctx.needHashKey(args[0]);
      /* バッチ94（F19-2 拡大是正）：格納済み未確定キーと衝突しうる針の
       * pop は既定値／KeyError で確定しない（削除もしない） */
      if (ctx.dictKeyRelScan) { const rs94 = ctx.dictKeyRelScan(self.data.dict, args[0]); if (rs94 && rs94.maybe) { /* バッチ106 A1（odUpd1 是正）：針自身が削除済みで、衝突しうる残存エントリが全て削除時点で現存し値も不変なら、そのエントリは衝突世界では削除済みキーと同一エントリとして一緒に消えているため全世界で不在が確定する（従来は未確定成功を返し、後段の clear が成功パスを len=0 に固定していた） */ if (e2fDelRel100(ctx, self.data.dict, args[0]) === 'same' && ![...self.data.dict.__dict.values()].some((e) => e.k === args[0])) { const recs106 = self.data.dict.__e2fDelKeys100 || []; const gi106 = recs106.findIndex((rk) => rk === args[0] || (ctx.eqKey && ctx.eqKey(args[0], rk) === true)); const ents106 = gi106 >= 0 && self.data.dict.__e2fDelEnts100 ? self.data.dict.__e2fDelEnts100[gi106] : null; if (ents106) { let covered106 = true; for (const e106 of self.data.dict.__dict.values()) { if (ctx.elemRelDet && ctx.elemRelDet(args[0], e106.k) === 'indet' && !(ents106.has(e106) && ents106.get(e106) === e106.v)) { covered106 = false; break; } } if (covered106) { if (args.length === 2) return args[1]; ctx.err('KeyError', ctx.repr(args[0]), ''); } } } self.data.dict.__atomAmb = true; return ctx.unk('辞書の値'); } } /* バッチ98 A1（F22-G05-02 隣接）：削除成否が世界依存の形では後続 len の誤確定を防ぐため曖昧標識を残す */
      const pairs = dictPairs(self.data.dict);
      const i = findKey(ctx, pairs, args[0]);
      if (i < 0) { if (args.length === 2) return args[1]; ctx.keyErr(args[0]); }
      /* PYENGINE-HASH-R29-04 是正（バッチ72）：UserDict.pop は
       * MutableMapping.pop（__getitem__ 2回＋__delitem__ 1回）のため
       * ヒット時は合計3回（3.12.3 実測。冒頭の検証1回に2回を足す）。
       * ミス時は冒頭の1回のみ */
      if (opts && opts.popGetitemExtra) { hashOnce(ctx, args[0]); hashOnce(ctx, args[0]); }
      const v = pairs[i][1];
      pairs.splice(i, 1); rebuildDict(ctx, self.data.dict, pairs);
      e2fDelRecord100(self.data.dict, args[0]);
      return v;
    },
    clear: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'clear'); self.data.dict.__dict.clear(); delete self.data.dict.__e2fDelKeys100; /* バッチ103 A2（M6 是正）：clear で除去記録も消去する。従来は記録が残り、clear 後の getitem が存在しない成功世界を分岐提示していた（FUZZ E4 の od clear 系） */ /* バッチ104 A1（OD clear 是正・到達判定の記録接続のみ）：update 構築で立った曖昧印（__atomAmb／__mutAmb96Keys／__delKeys98／__sdAmb98／__lastDel97）も一緒に落とし、clear 後の dict が「空であることが証明できる」状態にする。従来は __atomAmb が残り、エンジン側の評価点フォーク（nativeScanFork99）が空を画定できず、clear 後の getitem が全世界 KeyError を無言で落としていた（odUpd1-delx_clear-getiu）。update 構築本体は変更しない */ delete self.data.dict.__atomAmb; delete self.data.dict.__mutAmb96Keys; delete self.data.dict.__delKeys98; delete self.data.dict.__sdAmb98; delete self.data.dict.__lastDel97; if (ctx.dictNoteClear) ctx.dictNoteClear(self.data.dict); return NONE; }, /* バッチ77 R-2：履歴リセット */
    update: (ctx, self, args, kwargs) => {
      /* バッチ76 F1-06 是正：OrderedDict への update の代入は odSet（2テーブル探査）にする */
      const uSet = qualname === 'collections.OrderedDict' ? odSet : dSet;
      /* PYENGINE-R25-01(i) 是正（バッチ68）：従来は initDict の一時 dict
       * 経由でキーごとに2回ハッシュしていた。実 CPython の
       * MutableMapping.update／各 update は供給源から直接取り込む：
       * 組リスト供給源は代入1回（UserDict.update([(H, 5)]) は実測1回）、
       * OrderedDict／UserDict 供給源は反復＋引き＋代入で3回、ChainMap
       * 供給源は pairsOfValue 側の2回＋転写0回。平 dict 供給源だけは
       * 従来の一時 dict 経由（引き1回＋代入1回＝2回）を維持する */
      if (args.length > 1) ctx.err('TypeError', 'update() の位置引数は最大で1つです', '');
      if (args.length === 1) {
        const src = args[0];
        if (src && src.__unk && src.__cwDicts) { poisonNative94(self); for (const k of Object.keys(kwargs || {})) {} return NONE; } /* バッチ97（F21-G05-02 是正）：setitem 構築の世界別担体（__cwDicts）を供給源とする update は世界ごとに取り込むしかなく、組列への展開では全要素が喪失するため、所有者全体を未確定化して安全側へ倒す（リテラル構築スナップショット供給源は従来経路で取り込む） */
        /* XFUNC-CFN-F1-03 是正（バッチ76）：供給源が __relayDict 保持
         * dict（pick キーの dict リテラル等）の場合は、その実 dict の
         * 組を供給源とする。従来は pairsOfValue が未確定値として null
         * を返し、OrderedDict 等への update が無言で落ちていた。
         * 実 dict 供給源と同じく dSet（dictSetEq）で取り込む */
        const pairs = pairsOfValue(src, ctx) || (src && src.__unk && src.__relayDict ? dictPairs(src.__relayDict) : null) || (src && src.__unk && src.__unkDictSnapshot ? dictPairs(src.__unkDictSnapshot) : null); /* バッチ96（F20-DEL-02 是正）：素 UNK キー dict（スナップショット保持）の供給源も組列として取り込む（従来は pairs が取れず update が無言で落ちて要素が喪失していた） */
        if (pairs) {
          /* PYENGINE-R27-01／06 是正（バッチ70）：ChainMap 供給源の転写は
           * 格納済みハッシュ引き継ぎ（hkPre=null）で数えず、等価キー
           * の照合は dictSetEq に委ねる（従来の ID 転写 dictSet は
           * 等価だが別オブジェクトのキーを重複登録していた）。
           * dSetPre は ctx.dictSetEqPre（＝dictSetEq）への委譲 */
          /* PYENGINE-HASH-R28-01 是正（バッチ71）：update の代入も
           * 実 CPython どおりキーごとに1回（pairsOfValue 側は解決
           * 試行のみを数えるようになった） */
          if (isChainSrc(src)) { for (const [k, v] of pairs) uSet(ctx, self.data.dict, k, v); }
          else if (isProtoMapSrc(src)) { if (qualname === 'collections.OrderedDict' || qualname === 'collections.UserDict') odSrcGetProbes(ctx, src, pairs); /* バッチ77 R-7：UD 供給源の __getitem__ は in 確認＋引きの2歩行（実測：od.update(ud) で実16／従来14） */ const wSrcU = unwrapProxy(src); const srcIsUD = !!(wSrcU && wSrcU.__native === 'collections.UserDict'); for (const [k, v] of pairs) { hashOnce(ctx, k); hashOnce(ctx, k); if (srcIsUD) srcGetProbe(ctx, dictOfValue(src), k, 2); uSet(ctx, self.data.dict, k, v); } }
          /* PYENGINE-R26-01 是正（バッチ69）：OrderedDict.update（平 dict）は実 CPython では C の高速取り込みで代入1回だけ（従来は一時 dict 経由で2回）。ダックタイピング供給源は __getitem__ の1回を加える（R26-04：従来は組の並びと誤解され虚偽 KeyError） */
          else if (qualname === 'collections.OrderedDict' && isDict(src) && !src.__instance && !src.__ucls) { for (const [k, v] of pairs) uSet(ctx, self.data.dict, k, v); }
          /* PYENGINE-R27-01 是正（バッチ70）：defaultdict の update は
           * 実 CPython では dict.update（C）そのもので、dict 系供給源
           * （平 dict／dict サブクラス／Counter／defaultdict）は高速
           * 転写で __hash__ を呼ばない。従来は一時 dict 経由（引き＋
           * 代入）でキーごとに2回数えていた。格納済みハッシュを
           * hkPre として引き継ぐ転写にする（dict ターゲットの
           * エンジン側 update と同じ規則） */
          else if (qualname === 'collections.defaultdict' && (isDict(src) || isDictSubSrc(src))) { for (const [k, v] of pairs) { if (ctx.dictSetEq) ctx.dictSetEq(self.data.dict, k, v, null); else uSet(ctx, self.data.dict, k, v); } }
          /* XFUNC-CFN-F3-08 是正（バッチ78）：defaultdict ターゲットへの
           * __relayDict 保持 dict 供給源（pick キーのリテラル／辞書内包）
           * も、上の高速転写と同じく格納済みハッシュ（e.h）を引き継いで
           * 取り込む。従来は対象分岐に入らず汎用の dSet（再計算）へ落ち、
           * 供給源の構築で数えた分と合わせて __hash__ が二重計数されて
           * いた（値は全て正しかった）。e.h が無いエントリは従来どおり
           * null（計算しない）で渡す */
          else if (qualname === 'collections.defaultdict' && src && src.__unk && src.__relayDict) { for (const e of src.__relayDict.__dict.values()) { if (ctx.dictSetEq) ctx.dictSetEq(self.data.dict, e.k, e.v, e.h !== undefined ? e.h : null); else uSet(ctx, self.data.dict, e.k, e.v); } }
          /* PYENGINE-HASH-R29-03 是正（バッチ72）：OrderedDict.update の
           * dict サブクラス供給源（Counter／defaultdict）は実 CPython
           * ではキーごとに2回（3.12.3 実測。平 dict は1回、OD／UD は
           * 3回）。従来は一時 dict 経由で3回数えていた */
          else if (qualname === 'collections.OrderedDict' && isDictSubSrc(src)) { for (const [k, v] of pairs) { hashOnce(ctx, k); srcGetProbe(ctx, dictOfValue(src), k, 1); uSet(ctx, self.data.dict, k, v); } } /* バッチ77 R-7：dict サブクラス供給源の __getitem__ は供給源 dict の探査1歩行を伴う（実測：od.update(Counter) で実15／従来14。新規キーは同一性で即決し増えない） */
          else if (isDict(src) || dictOfValue(src)) { const nd = initDict(ctx, args, {}, 'update'); if (nd === null || isPoisonedDict(nd)) return ctx.unk('update の結果'); for (const [k, v] of dictPairs(nd)) uSet(ctx, self.data.dict, k, v); }
          else if (src && src.__instance) { for (const [k, v] of pairs) { hashOnce(ctx, k); uSet(ctx, self.data.dict, k, v); } }
          else for (const [k, v] of pairs) { if (!uSet(ctx, self.data.dict, k, v) && dSetIndet94(ctx, self.data.dict, k, v) === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(k) + '）', ''); } /* バッチ96（F20-DEL-02 是正）：未確定キーは同一性格納へフォールバックする */
        } else {
          const items = pairsArray(ctx, src, 'update');
          if (items === null) return ctx.unk('update の結果');
          for (const it of items) {
            const kv = pairsArray(ctx, it, 'update');
            if (kv === null) return ctx.unk('update の結果');
            if (kv.length !== 2) ctx.err('ValueError', 'update() の要素はキーと値のペア（2要素）でなければなりません', '');
            if (!uSet(ctx, self.data.dict, kv[0], kv[1]) && dSetIndet94(ctx, self.data.dict, kv[0], kv[1]) === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(kv[0]) + '）', ''); /* バッチ96 A1フィニッシャー（F20-DEL-02 是正）：組リスト供給源の未確定キーも、pairs 経路（バッチ96 A1）と同様に同一性格納へフォールバックする。従来は pairsArray 経路だけフォールバックが無く、OrderedDict 等の update([(u, 1)]) が虚偽 TypeError になっていた */
          }
        }
      }
      for (const k of Object.keys(kwargs || {})) uSet(ctx, self.data.dict, k, kwargs[k]);
      return NONE;
    },
    copy: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'copy'); return ctx.native(qualname, { dict: dFromPairs(ctx, dictPairs(self.data.dict)) }); },
  };
  return Object.assign(M, extra || {});
}
function dictReprOf(ctx, d) {
  return '{' + dictPairs(d).map(([k, v]) => ctx.repr(k) + ': ' + ctx.repr(v)).join(', ') + '}';
}

/* ================= Counter ================= */
function counterCounts(self) { return dictPairs(self.data.dict); }
/* PYENGINE-R27-09 是正（バッチ70）：結果 Counter の構築は、演算
 * 側（countBinop／inplaceBinop）で手順どおりに数えた代入の転写
 * として行い、ここでは課金しない。格納済みハッシュ（メモ済みの
 * 数値ハッシュ）を hkPre として引き継ぐ */
function counterResult(ctx, pairs) {
  const d = DICT();
  for (const [k, v] of pairs) {
    if (ctx.dictSetEq) { const hk = ctx.memoHashOf ? ctx.memoHashOf(k) : undefined; ctx.dictSetEq(d, k, v, typeof hk === 'number' ? hk : null); }
    else dSet(ctx, d, k, v);
  }
  return ctx.native('collections.Counter', { dict: d });
}
function countBinop(ctx, self, op, other, reflected) {
  if (!other || other.__native !== 'collections.Counter') return ctx.NOT_HANDLED;
  const A = counterCounts(self), B = counterCounts(other);
  const numOf = (v) => (isNum(v) ? v.v : isBool(v) ? (v.v ? 1 : 0) : null);
  /* PYENGINE-R27-09 是正（バッチ70）：__hash__ 回数を実 CPython の
   * Counter.__or__／__and__／__add__／__sub__（純 Python 実装）の
   * 手順どおりに数える。従来は結果の組だけを作り、引き・所属・
   * 代入の課金が落ちていた（実物7回→アプリ3回 等）。
   *   第1ループ（self の要素ごと）：other[elem] の引き1回＋
   *     結果が正なら result[elem] への代入1回
   *   第2ループ（| ／ + ／ - のみ、other の要素ごと）：
   *     elem in self の所属1回＋取り込む場合だけ代入1回
   * 数値でないカウントが混ざる場合は従来どおり NOT_HANDLED に
   * 落とす（課金前に全件検証する） */
  for (const [, v] of A) if (numOf(v) === null) return ctx.NOT_HANDLED;
  for (const [, v] of B) if (numOf(v) === null) return ctx.NOT_HANDLED;
  const out = [];
  const seen = new Set();
  const calc = (av, bv) => {
    if (av === null || bv === null) return undefined;
    if (op === '+') return av + bv;
    if (op === '-') return av - bv;
    if (op === '&') return Math.min(av, bv);
    return Math.max(av, bv);
  };
  for (const [k, v] of A) {
    hashOnce(ctx, k); // other[elem] の引き
    const bi = findKey(ctx, B, k);
    const bv = bi >= 0 ? numOf(B[bi][1]) : 0;
    const r = calc(numOf(v), bv);
    if (r === undefined) return ctx.NOT_HANDLED;
    if (r > 0) { out.push([k, isNum(v) && !v.f ? I(r) : NUM(r, true)]); hashOnce(ctx, k); } // result[elem] への代入
    seen.add(k);
  }
  for (const [k, v] of op === '&' ? [] : B) {
    if (op !== '&') hashOnce(ctx, k); // elem in self の所属（__and__ には第2ループが無い）
    if (seen.has(k) || findKey(ctx, A, k) >= 0) continue;
    const r = calc(0, numOf(v));
    if (r === undefined) return ctx.NOT_HANDLED;
    if (r > 0) { out.push([k, isNum(v) && !v.f ? I(r) : NUM(r, true)]); if (op !== '&') hashOnce(ctx, k); } // result[elem] への代入
  }
  return counterResult(ctx, out);
}
/* PYENGINE-R27-09 是正（バッチ70）：Counter のインプレース演算
 * （__ior__／__iand__／__iadd__／__isub__）は実 CPython では二項版
 * と手順が異なり、最後に _keep_positive（正でない要素の削除。
 * Counter.__delitem__ は所属確認＋削除でキーごとに2回）が走る。
 * 引きは hashOnce、代入は dSet（照合1回）で数える。
 * 右辺は Counter 以外のマッピングでも受理される（実 CPython の
 * __ior__／__iadd__／__isub__ は other.items() を回し、__iand__ は
 * self の要素ごとに other[elem] を引く）。items() 反復の課金は
 * 供給源種別で異なる（3.12.3 実測：OrderedDict／UserDict は
 * キーごとに2回、ChainMap は要素のあるマップの深さ＋1回、
 * dict 系・proxy は0回） */
function counterInplaceBinop(ctx, self, op, other) {
  if (!['|', '&', '+', '-'].includes(op)) return ctx.NOT_HANDLED;
  if (isUnk(other)) return ctx.NOT_HANDLED;
  const A = counterCounts(self);
  const numOf = (v) => (isNum(v) ? v.v : isBool(v) ? (v.v ? 1 : 0) : null);
  for (const [, v] of A) if (numOf(v) === null) return ctx.NOT_HANDLED;
  const d = self.data.dict;
  const wrap = (srcV, r) => (isNum(srcV) && !srcV.f ? I(r) : NUM(r, true));
  const getIn = (pairs, k) => { const i = findKey(ctx, pairs, k); return i >= 0 ? numOf(pairs[i][1]) : 0; };
  const keepPositive = () => {
    // _keep_positive：正でない要素を消す
    for (const [k, v] of counterCounts(self)) {
      if (!(numOf(v) > 0)) {
        hashOnce(ctx, k); // __delitem__ の in 確認
        if (ctx.dictDeleteEq) ctx.dictDeleteEq(self.data.dict, k); // 削除（照合1回）
        else { const pairs = counterCounts(self); const i = findKey(ctx, pairs, k); if (i >= 0) { pairs.splice(i, 1); rebuildDict(ctx, self.data.dict, pairs); } }
      }
    }
  };
  if (other && other.__native === 'collections.Counter') {
    const B = counterCounts(other);
    for (const [, v] of B) if (numOf(v) === null) return ctx.NOT_HANDLED;
    if (op === '|') {
      for (const [k, v] of B) {
        hashOnce(ctx, k); // self[elem] の引き
        if (numOf(v) > getIn(A, k)) dSet(ctx, d, k, wrap(v, numOf(v))); // self[elem] への代入
      }
    } else if (op === '&') {
      for (const [k, v] of A) {
        hashOnce(ctx, k); // other[elem] の引き
        const oc = getIn(B, k);
        if (oc < numOf(v)) dSet(ctx, d, k, wrap(v, oc)); // self[elem] への代入
      }
    } else {
      for (const [k, v] of B) {
        hashOnce(ctx, k); // self[elem] の引き（+=／-= は引き＋代入）
        const cur = getIn(A, k);
        dSet(ctx, d, k, wrap(v, op === '+' ? cur + numOf(v) : cur - numOf(v)));
      }
    }
    keepPositive();
    return true;
  }
  /* Counter 以外のマッピング右辺：items() の組を課金なしで取り出す
   * （ChainMap は pairsOfValue の統合側の課金が実物の items() 反復
   * と異なるため maps から直接統合し、proxy は内包 dict の組を
   * そのまま使う）。items() 反復そのものの課金は種別ごとに別途
   * 数える */
  const itemsPairsOf = (o) => {
    if (o && o.__native === 'collections.ChainMap') {
      const merged = [];
      for (let mi = o.data.maps.length - 1; mi >= 0; mi--) {
        const md = dictOfValue(o.data.maps[mi]);
        if (!md) return null;
        for (const [k, v] of dictPairs(md)) { const i = findKey(ctx, merged, k); if (i >= 0) merged[i][1] = v; else merged.push([k, v]); }
      }
      return merged;
    }
    if (o && o.__native === 'types.MappingProxyType') { const pd = dictOfValue(o); return pd ? dictPairs(pd) : null; }
    return pairsOfValue(o, ctx);
  };
  const B = itemsPairsOf(other);
  if (!B) return ctx.NOT_HANDLED;
  if (op === '&') {
    /* __iand__：self の要素ごとに other[elem] を引く。右辺に無い
     * キーは実 CPython どおり KeyError（引きの課金の後に止まる）。
     * 引きの回数は右辺種別で異なる（UserDict は in 確認＋引きで
     * 2回、ChainMap は探索マップ数、他は1回） */
    for (const [k, v] of A) {
      const bi = findKey(ctx, B, k);
      if (other && other.__native === 'collections.ChainMap') {
        let depth = 0;
        for (let mi = 0; mi < other.data.maps.length; mi++) { const md = dictOfValue(other.data.maps[mi]); if (md && findKey(ctx, dictPairs(md), k) >= 0) { depth = mi; break; } depth = mi; }
        for (let q = 0; q <= depth; q++) hashOnce(ctx, k);
      } else if (other && other.__native === 'collections.UserDict') {
        /* バッチ70 統合調整（py-adjust）：UserDict.__getitem__ は
         * 「key in self.data」（1回）の後に「self.data[key]」（1回）
         * を引くため、存在するキーは2回・不在キーは in 確認の1回で
         * KeyError になる（実 CPython 3.12.3 実測：不在で合計1回）。
         * 従来は不在でも2回数えてから KeyError にしていた */
        hashOnce(ctx, k);
        if (bi < 0) ctx.err('KeyError', 'キー ' + ctx.repr(k) + ' は右辺にありません', '');
        hashOnce(ctx, k);
      }
      else hashOnce(ctx, k);
      let oc;
      if (bi < 0) {
        /* バッチ70 統合調整（py-adjust）：右辺が defaultdict の場合は
         * __getitem__ が __missing__ を発火し KeyError にならない
         * （実 CPython 3.12.3 実測：factory=int で不在キーは 0 として
         * 読み、右辺自体にも 0 が挿入される。引き1回＋挿入1回）。
         * 数値ゼロを返す組込み factory のときだけこの規則で処理し、
         * それ以外は従来どおり KeyError */
        const z = (other && other.__native === 'collections.defaultdict' && other.data.factory) ? builtinFactoryZero(other.data.factory) : null;
        if (z !== null && numOf(z) !== null) { dSet(ctx, other.data.dict, k, z); oc = numOf(z); }
        else ctx.err('KeyError', 'キー ' + ctx.repr(k) + ' は右辺にありません', '');
      } else {
        oc = numOf(B[bi][1]);
        if (oc === null) return ctx.NOT_HANDLED;
      }
      if (oc < numOf(v)) dSet(ctx, d, k, wrap(v, oc)); // self[elem] への代入
    }
    keepPositive();
    return true;
  }
  for (const [, v] of B) if (numOf(v) === null) return ctx.NOT_HANDLED;
  // items() 反復の課金（OrderedDict／UserDict はキーごとに2回、
  // ChainMap は要素のあるマップの深さ＋1回、他は0回）
  if (other && (other.__native === 'collections.OrderedDict' || other.__native === 'collections.UserDict')) {
    for (const [k] of B) { hashOnce(ctx, k); hashOnce(ctx, k); }
  } else if (other && other.__native === 'collections.ChainMap') {
    for (const [k] of B) {
      let depth = 0;
      for (let mi = 0; mi < other.data.maps.length; mi++) { const md = dictOfValue(other.data.maps[mi]); if (md && findKey(ctx, dictPairs(md), k) >= 0) { depth = mi; break; } depth = mi; }
      for (let q = 0; q <= depth; q++) hashOnce(ctx, k);
    }
  }
  for (const [k, v] of B) {
    hashOnce(ctx, k); // self[elem] の引き
    const cur = getIn(A, k);
    if (op === '|') { if (numOf(v) > cur) dSet(ctx, d, k, wrap(v, numOf(v))); } // self[elem] への代入
    else dSet(ctx, d, k, wrap(v, op === '+' ? cur + numOf(v) : cur - numOf(v)));
  }
  keepPositive();
  return true;
}
const CounterDef = {
  typeName: 'Counter',
  parents: ['collections.abc.MutableMapping'],
  /* PYENGINE-R26-03 是正（バッチ69）：実 CPython では dict のサブクラス（isinstance(x, dict) が True、dict | x を受理） */
  builtinParents: ['dict'],
  construct: (ctx, args, kwargs) => {
    const d = DICT();
    const self = { __native: 'collections.Counter', mod: 'collections', data: { dict: d } };
    counterUpdate(ctx, self, args, kwargs || {}, false);
    return self;
  },
  methods: dictCommonMethods('collections.Counter', {
    elements: (ctx, self, args, kwargs) => {
      noArgs(ctx, args, kwargs, 'elements'); /* PYREF-B-R24-01 是正（バッチ67） */
      const out = [];
      for (const [k, v] of counterCounts(self)) {
        const n = intVal(ctx, v);
        if (n === null) ctx.err('TypeError', 'elements() のカウントには整数を使ってください', '');
        for (let i = 0; i < n; i++) out.push(k);
      }
      return ITER(out, 'itertools.chain');
    },
    popitem: (ctx, self, args, kwargs) => dictPopitemImpl(ctx, self, args, kwargs), /* PYREF-B-R24-02 是正（バッチ67）：dict.popitem として動作 */
    most_common: (ctx, self, args, kwargs) => {
      arity(ctx, args, 0, 1, 'most_common');
      let n = null;
      if (args.length === 1 && !isNone(args[0])) { n = intVal(ctx, args[0]); if (n === null) ctx.err('TypeError', 'most_common() の引数には整数か None を使ってください', ''); }
      /* PYREF-B-R24-04 是正（バッチ67）：n= キーワードは実 CPython が
       * 受理する（Counter.most_common は Python 実装のため） */
      { const ks = Object.keys(kwargs || {}); if (ks.length) { if (ks.length === 1 && ks[0] === 'n') { if (args.length === 1) ctx.err('TypeError', 'most_common() の引数「n」に値が2つ渡されています', ''); if (!isNone(kwargs.n)) { n = intVal(ctx, kwargs.n); if (n === null) ctx.err('TypeError', 'most_common() の引数には整数か None を使ってください', ''); } } else noKwargs(ctx, kwargs, 'most_common'); } }
      const pairs = counterCounts(self).map(([k, v], i) => ({ k, v, i }));
      pairs.sort((a, b) => {
        const av = isNum(a.v) ? a.v.v : NaN, bv = isNum(b.v) ? b.v.v : NaN;
        if (bv !== av) return bv - av;
        return a.i - b.i;
      });
      const sel = n === null ? pairs : pairs.slice(0, Math.max(0, n));
      return LIST(sel.map(({ k, v }) => TUPLE([k, v])));
    },
    subtract: (ctx, self, args, kwargs) => { counterUpdate(ctx, self, args, kwargs || {}, true); return NONE; },
    update: (ctx, self, args, kwargs) => { counterUpdate(ctx, self, args, kwargs || {}, false); return NONE; },
    /* PYENGINE-R23-01 是正（バッチ66）：Counter.copy() は実 CPython で
     * キーの __hash__ を呼ばない（0 回。Counter.copy は
     * self.__class__(self) で構築され hash が再利用される）。共有 copy
     * （dFromPairs）はキーごとに1回呼ぶため、エントリ直接転写で上書き */
    copy: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'copy'); return ctx.native('collections.Counter', { dict: dTransfer(self.data.dict) }); },
    total: (ctx, self, args, kwargs) => {
      noArgs(ctx, args, kwargs, 'total'); /* PYREF-B-R24-01 是正（バッチ67） */
      let acc = I(0);
      for (const [, v] of counterCounts(self)) { acc = ctx.binop('+', acc, v); if (isUnk(acc)) return acc; }
      return acc;
    },
  }),
  classMethods: {
    /* PYREF-B-R25-03 是正（バッチ68）：実 CPython の Counter.fromkeys
     * (iterable, v=None) は束縛段では名前形（iterable=／v=）を受理して
     * から NotImplementedError になる。value= 等の未知の名前は束縛段で
     * TypeError（従来は無条件に NotImplementedError で種別が違った） */
    fromkeys: (ctx, args, kwargs) => {
      const bound = bindKw(ctx, args || [], kwargs || {}, ['iterable', 'v'], 'fromkeys');
      arity(ctx, bound, 1, 2, 'fromkeys');
      ctx.err('NotImplementedError', 'Counter.fromkeys() is undefined. Use Counter(iterable) instead.', '');
    },
  },
  getitem: (ctx, self, key) => {
    if (key && key.__slice) return ctx.NOT_HANDLED;
    const v = dGet(ctx, self.data.dict, key);
    if (v !== undefined) return v;
    /* バッチ94（F19-2 拡大是正）：格納済み未確定キーへの具体針は 0 で確定せず三値で引く */
    if (ctx.dictKeyRelScan) { const rs94 = ctx.dictKeyRelScan(self.data.dict, key); if (rs94 && rs94.hit) return rs94.hit.v; if (rs94 && rs94.maybe) return ctx.unk('辞書の値'); }
    return I(0);
  },
  setitem: (ctx, self, key, value) => {
    /* バッチ94（F19-2 拡大是正）：未確定キーも格納する（衝突時は全体未確定化） */
    const r94 = dSetIndet94(ctx, self.data.dict, key, value);
    if (r94 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(key) + '）', '');
    if (r94 === 'clash') poisonNative94(self);
    return true;
  },
  delitem: (ctx, self, key) => {
    /* 実 CPython の Counter.__delitem__ は不在キーを無視する（3.12.3
     * 実測。他の dict 系が KeyError になるのと異なる）。 */
    /* PYENGINE-HASH-R29-05 是正（バッチ72）：実 CPython の
     * Counter.__delitem__ は `if elem in self: super().__delitem__
     * (elem)` のため、所属確認1回＋ヒット時のみ削除の検索1回
     * （ヒット2回／ミス1回。3.12.3 実測） */
    /* PYENGINE-HASH-R30-05 是正（バッチ73）：検索はエンジンの探査引き
     * （dictGetEq／dictDeleteEq）へ委譲し、衝突時の __eq__ 探査回数も
     * 実物に一致させる（従来は findKey の格納順走査＋回数だけの模倣で、
     * 衝突時に過少だった） */
    if (ctx.dictGetEq && ctx.dictDeleteEq) {
      if (ctx.dictGetEq(self.data.dict, key) !== undefined) ctx.dictDeleteEq(self.data.dict, key);
      return true;
    }
    hashOnce(ctx, key);
    const pairs = dictPairs(self.data.dict);
    const i = findKey(ctx, pairs, key);
    if (i >= 0) { hashOnce(ctx, key); pairs.splice(i, 1); rebuildDict(ctx, self.data.dict, pairs); }
    return true;
  },
  contains: (ctx, self, item) => containsD94(ctx, self.data.dict, item),
  len: (ctx, self) => self.data.dict.__dict.size,
  iter: (ctx, self) => dictPairs(self.data.dict).map(([k]) => k),
  repr: (ctx, self) => {
    /* XFUNC-CFN-R29-04 是正（バッチ72）：キーに抽出要素（__relayPick）が
     * 含まれる場合、個数・長さは確定しても「どの要素か」は順序依存で
     * 決まらないため、中身の表示は従来どおり未確定にする（バッチ69／
     * 70の部分スライス印字ピンの趣旨を維持し、確定するのは回数・
     * len・値の分布だけに限る） */
    if (counterCounts(self).some(([k]) => k && k.__unk && Array.isArray(k.__relayPick))) return '実行時に決まる：Counter の中身';
    const pairs = counterCounts(self).map(([k, v], i) => ({ k, v, i }));
    if (!pairs.length) return 'Counter()';
    pairs.sort((a, b) => { const av = isNum(a.v) ? a.v.v : NaN, bv = isNum(b.v) ? b.v.v : NaN; return (bv - av) || (a.i - b.i); });
    return 'Counter({' + pairs.map(({ k, v }) => ctx.repr(k) + ': ' + ctx.repr(v)).join(', ') + '})';
  },
  eq: (ctx, self, other) => {
    /* バッチ77（HASH-COUNT G05-F2-04 是正）：Counter 同士の等値は
     * 実 CPython では Counter.__eq__ の合成（chain(self, other) の
     * 要素ごとに self[e]／other[e] を引き、欠落は 0。実測ペアログ：
     * 2キー衝突形で n8 e8＝引き8回の探査歩行、同一性ヒットは __eq__
     * を飛ばす）。従来は dictEqPairs の線形走査で __hash__ が丸ごと
     * 落ちていた。引きは ctx.dictGetEq（探査引き＋同一性規則）で
     * 再現する。Counter 以外の相手は従来どおり dict 等値 */
    if (other && other.__native === 'collections.Counter' && ctx.dictGetEq) {
      /* バッチ77 補足：dictGetEq は同一オブジェクトのキーを Map 直引き
       * で __eq__ 0回にするが、実 CPython の getitem は探査列を歩いて
       * 一致エントリで同一性により止まるため、途中の衝突エントリへの
       * __eq__ は発火する（実測：self[C2] で (1,2) が1回）。針が相手
       * dict の格納キーと同一オブジェクトの場合だけ、探査歩行
       * （dictProbeEq）でその分を足す */
      const getC = (d, k) => { const v = ctx.dictGetEq(d, k); if (ctx.dictProbeEq && dictPairs(d).some(([pk]) => pk === k)) { const ent = [...d.__dict.values()].find((e) => e.k === k); const hk = ent && typeof ent.h === 'number' ? ent.h : (ctx.memoHashOf ? ctx.memoHashOf(k) : undefined); if (typeof hk === 'number') ctx.dictProbeEq(d, k, hk); } return v === undefined ? 0 : v; };
      const valEq = (x, y) => (ctx.eqKey ? ctx.eqKey(x, y) : ctx.eq(x, y)) === true;
      for (const [k] of counterCounts(self)) { if (!valEq(getC(self.data.dict, k), getC(other.data.dict, k))) return false; }
      for (const [k] of counterCounts(other)) { if (!valEq(getC(self.data.dict, k), getC(other.data.dict, k))) return false; }
      return true;
    }
    const op = pairsOfValue(other);
    if (op === null) return false;
    return dictEqPairs(ctx, counterCounts(self), op);
  },
  hash: () => null,
  truthy: (ctx, self) => self.data.dict.__dict.size > 0,
  binop: (ctx, self, op, other, reflected) => {
    if (['+', '-', '&', '|'].includes(op)) {
      const r = countBinop(ctx, self, op, other, reflected);
      if (r !== ctx.NOT_HANDLED) return r;
      if (op === '|' && !reflected) return counterOrDict(ctx, self, other);
      return ctx.NOT_HANDLED;
    }
    return ctx.NOT_HANDLED;
  },
  /* PYENGINE-R27-09 是正（バッチ70）：|=／&=／+=／-= は
   * __ior__ 等のインプレース手順で処理する（エンジンの
   * binOpInPlace がディスパッチする） */
  inplaceBinop: counterInplaceBinop,
};

/* PYENGINE-R27-02 是正（バッチ70）：マッピング型関係の機構モデル。
 * 実 CPython 3.12.3 の `|` は、型ごとの __or__／__ror__ の受理範囲と
 * 反射優先（右辺の型が左辺の型の真のサブクラスで __ror__ を上書きして
 * いる場合に反射側を先に試す）で決まる。各 def の binop は自分の
 * __or__／__ror__ の受理範囲だけを返し、受理しない相手は
 * NOT_HANDLED を返して相手側の binop（反射）に委ねる。
 * kind: 'dict'（平 dict と dict サブクラス値。どちらも dict.__or__／
 * __ror__ がそのまま効く）／'od'／'counter'／'dd'／'ud'／'cm'／'proxy'。
 * dict.__or__／__ror__ の受理範囲は dict 系＋mappingproxy
 * （DICT_OR_ACCEPT）。OrderedDict／defaultdict の __or__／__ror__ も
 * 同じ受理範囲で結果型が自分になる。Counter.__or__ は Counter 同士
 * のみ（多重集合の和）、__ror__ は dict.__ror__ のまま。UserDict の
 * __or__／__ror__ は UserDict／dict 系／proxy を受理して UserDict を
 * 返し、ChainMap の __or__／__ror__ は Mapping 全般を受理して
 * ChainMap を返す。mappingproxy.__or__ は dict／Counter／proxy のみ
 * 受理（OrderedDict 等は相手の __ror__ が勝つ）。 */
function mapKindOf(v) {
  if (isDict(v)) return 'dict';
  if (v && v.__native) {
    if (v.__native === 'collections.OrderedDict') return 'od';
    if (v.__native === 'collections.Counter') return 'counter';
    if (v.__native === 'collections.defaultdict') return 'dd';
    if (v.__native === 'collections.UserDict') return 'ud';
    if (v.__native === 'collections.ChainMap') return 'cm';
    if (v.__native === 'types.MappingProxyType') return 'proxy';
  }
  return null;
}
const DICT_OR_ACCEPT = new Set(['dict', 'od', 'counter', 'dd', 'proxy']);
function mergeDictTransfer(first, second) {
  const out = dTransfer(first);
  for (const e of second.__dict.values()) dictSet(out, e.k, e.v, e.h);
  return out;
}

/* PYENGINE-R26-03 是正（バッチ69）：Counter | dict 系は実 CPython では
 * Counter.__or__ が NotImplemented を返し dict.__ror__ が受理して
 * 平 dict を返す（従来は虚偽 TypeError）。転写で0回（実測）
 * PYENGINE-R27-02 是正（バッチ70）：dict.__ror__ が受理するのは
 * 平 dict／dict サブクラス値／proxy のときだけ。OrderedDict／
 * defaultdict／UserDict／ChainMap が相手のときは相手側の __ror__
 * （binop 反射）が勝つため NOT_HANDLED を返して委ねる */
function counterOrDict(ctx, self, other) {
  const k = mapKindOf(other);
  if (k !== 'dict' && k !== 'proxy') return ctx.NOT_HANDLED;
  /* PYENGINE-HASH-R29-03 是正（バッチ72）：proxy がネイティブを
   * ラップしている場合はラップ元の __ror__ が結果型を決める
   * （例：Counter | proxy(OD) は OrderedDict）。proxy 側の委譲へ
   * 委ねるため受理しない。平 dict ラップの proxy は従来どおり */
  if (k === 'proxy') { const w = unwrapProxy(other); if (w && w.__native) return ctx.NOT_HANDLED; }
  const od = dictOfValue(other);
  if (!od) return ctx.NOT_HANDLED;
  const out = dTransfer(self.data.dict);
  /* PYENGINE-R27-01 是正（バッチ70）：転写は格納済みハッシュ
   * 引き継ぎ（hkPre）で数えず、等価キーの照合は dictSetEq に
   * 委ねる（従来の ID ベース dictSet は等価だが別オブジェクトの
   * キーを重複登録していた。回数は実物どおり0回を維持） */
  for (const e of od.__dict.values()) { if (ctx.dictSetEq) ctx.dictSetEq(out, e.k, e.v, e.h !== undefined ? e.h : null); else dictSet(out, e.k, e.v); }
  return out;
}
function counterUpdate(ctx, self, args, kwargs, subtract) {
  if (args.length > 1) ctx.err('TypeError', '引数は最大で1つです', '');
  const bump = (key, delta, isCount) => {
    const cur = dGet(ctx, self.data.dict, key);
    let nv;
    if (isCount) {
      const base = cur === undefined ? I(0) : cur;
      nv = ctx.binop(subtract ? '-' : '+', base, delta);
    } else {
      nv = delta;
    }
    if (!dSet(ctx, self.data.dict, key, nv)) { /* バッチ97 自己検査是正：素 UNK キーは dictSetEq で格納できず従来は誤って TypeError になっていた（スナップショット供給源の pairs 化で到達可能になった）。同一性格納へ落とし、衝突時は所有者を未確定化する */ if (isUnk(key)) { const r97 = dSetIndet94(ctx, self.data.dict, key, nv); if (r97 === 'clash') poisonNative94(self); else if (!r97) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(key) + '）', ''); } else ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(key) + '）', ''); }
  };
  /* PYENGINE-R24-01 是正（バッチ67）：反復可能ソースの計数は要素ごと
   * __hash__ 1回（_count_elements の実測）。従来の bump は引き＋代入で
   * 2回呼んでいたため、引き＋代入を1回のハッシュで行う dictUpdateEq
   * へ寄せる */
  const bumpOnce = (key, delta) => {
    if (ctx.dictUpdateEq) {
      ctx.dictUpdateEq(self.data.dict, key, (cur) => {
        const base = cur === undefined ? I(0) : cur;
        return ctx.binop(subtract ? '-' : '+', base, delta);
      });
      /* バッチ94（G05-F19-01 是正）：素 UNK 要素は dictUpdateEq の
       * 格納（dictSetEq）が届かず黙って脱落していた（Counter([u])
       * が空になっていた）。格納されていない場合だけ、同一ノードの
       * 既存エントリを数え直して dictSetIndet94 で同一性格納する。
       * 対象は注記を持たない素 UNK ノードそのものに限る（pick／
       * pop／hash 原子は dictSetEq 側の同一性代数が正本で、ここで
       * 割り込むと別エントリに割れる。自己検査で検出）。格納確認は
       * 同一性走査のみで行う（探査引きは __hash__ を余分に発火
       * させるため使わない） */
      if (isUnk(key) && Object.keys(key).every((kk) => kk === '__unk' || kk === 'identity' || kk === 'desc') && ![...self.data.dict.__dict.values()].some((e) => e.k === key)) {
        let cur94;
        for (const e of self.data.dict.__dict.values()) if (e.k === key) { cur94 = e.v; break; }
        const base94 = cur94 === undefined ? I(0) : cur94;
        dSetIndet94(ctx, self.data.dict, key, ctx.binop(subtract ? '-' : '+', base94, delta));
      }
    } else bump(key, delta, true);
  };
  if (args.length === 1 && !isNone(args[0])) {
    // CONV-R9-PYENGINE 是正：None の位置引数は空として扱う（実 CPython の
    // Counter.__init__／update／subtract は iterable=None が既定で、明示
    // した None も無視されることを 3.12.3 で実測）。
    const src = args[0];
    /* PYENGINE-R26-04 是正（バッチ69）：ダックタイピング・マッピングは
     * Counter では供給源にならない（実 CPython は Mapping でないため
     * 反復プロトコルに落ちて __getitem__(0) の KeyError。dict 系の
     * コンストラクタ・update とは受理範囲が異なる） */
    /* バッチ97 自己検査是正（fix94-a1 G05-01 契約）：スナップショット dict 供給源は pairs 化せず従来どおり Counter 自体を未確定化する（dict 形のスカラ UNK キーは安全側のまま、という バッチ94 の固定確認を維持する。pairsOfValue のスナップショット対応は OrderedDict 等の消費者のためのもの） */
    const pairs = (src && src.__unkDictSnapshot) ? null : ((src && src.__instance && !dictOfValue(src)) ? null : pairsOfValue(src, ctx));
    if (pairs) {
      /* PYENGINE-R24-01 是正（バッチ67）：空の Counter への mapping
       * 取り込みは実 CPython では dict.update の C 経路でハッシュを
       * 再利用し __hash__ を呼ばない（Counter(d)／Counter().update(d)
       * は実測 0 回）。平 dict 供給源はエントリ転写で取り込む。
       * 非空時の mapping は Python 実装の get＋setitem（2回）どおり
       * 従来の bump を維持し、subtract(dict) の実測 2 回も bump 側で
       * 維持する */
      const empty = self.data.dict.__dict.size === 0;
      if (!subtract && (isDict(src) || isDictSubSrc(src)) && empty) {
        const nd = dTransfer(dictOfValue(src));
        self.data.dict.__dict.clear();
        for (const [id, e] of nd.__dict) self.data.dict.__dict.set(id, e);
      } else if (isProtoMapSrc(src)) {
        /* PYENGINE-R25-01(i) 是正（バッチ68）：OrderedDict／UserDict 供給源
         * は空ターゲットで3回（反復＋引き＋挿入）、非空で4回
         * （items 反復2回＋get＋setitem） */
        if (!subtract && empty) { for (const [k, v] of pairs) { hashOnce(ctx, k); hashOnce(ctx, k); if (!dSet(ctx, self.data.dict, k, v) && isUnk(k)) { const r97 = dSetIndet94(ctx, self.data.dict, k, v); if (r97 === 'clash') poisonNative94(self); } } } /* バッチ97 自己検査是正：素 UNK キーの黙殺脱落を同一性格納へ */
        else { for (const [k, v] of pairs) { hashOnce(ctx, k); hashOnce(ctx, k); bump(k, v, true); } }
      } else if (isChainSrc(src)) {
        /* PYENGINE-HASH-R28-01 是正（バッチ71）：pairsOfValue 側の
         * 計数が解決試行のみになったため、空ターゲットは代入1回/キー
         * （実測：解決3＋代入2＝5）、非空ターゲットは実 CPython の
         * Counter.update（mapping.items() 走査＋self.get＋代入）の
         * 引き＋代入2回/キー（実測：解決3＋4＝7）で数える。バッチ69の
         * bumpOnce 前提（pairsOfValue 側が統合分を数える）は失効 */
        if (!subtract && empty) { for (const [k, v] of pairs) dSet(ctx, self.data.dict, k, v); }
        else { for (const [k, v] of pairs) bump(k, v, true); }
      } else { for (const [k, v] of pairs) bump(k, v, true); }
    }
    else {
      /* XFUNC-CFN-R25-01／02 是正（バッチ68）：集合直接（順序未確定で
       * toArray が止まる）と、集合由来の list／tuple 中継（未確定値の
       * __relayElems 注記）は、計数が順序に依存しないため要素列を
       * 取り出して数える。従来は前者が虚偽原因の TypeError、後者は
       * 黙って空の Counter になっていた（確定値の捏造） */
      let items = null;
      if (isSet(src)) items = src.__set.slice();
      else if (src && Array.isArray(src.__relayElems)) items = src.__relayElems;
      else if (isUnk(src)) {
        /* XFUNC-CFN-R26-01 是正（バッチ69）：要素列の注記が無い未確定の
         * 反復可能オブジェクトを数えることはできない。従来は黙って
         * 空の（または無変更の）Counter を確定値として返していた
         * （値の捏造）。中継形の伝播で注記が届く形は上の分岐で数え、
         * 届かない形は Counter 自体を未確定にする（エンジンの poison
         * と同じくその場で不明化し、別名からも不明に見える） */
        for (const k of Object.keys(self)) delete self[k];
        self.__unk = true; self.desc = 'Counter の中身';
        return;
      }
      else items = toArray(ctx, src, 'Counter');
      if (items === null) return;
      /* PYENGINE-R25-01(i) 是正（バッチ68）：subtract の反復可能経路は
       * 実 CPython では get＋setitem で要素ごとに2回（update の
       * _count_elements は1回） */
      for (const el of items) { if (subtract) bump(el, I(1), true); else bumpOnce(el, I(1)); }
    }
  }
  for (const k of Object.keys(kwargs || {})) bump(k, kwargs[k], true);
}

/* ================= OrderedDict ================= */
const OrderedDictDef = {
  typeName: 'OrderedDict',
  parents: ['collections.abc.MutableMapping'],
  /* PYENGINE-R26-03 是正（バッチ69）：実 CPython では dict のサブクラス（isinstance(x, dict) が True、dict | x を受理） */
  builtinParents: ['dict'],
  construct: (ctx, args, kwargs) => {
    /* PYENGINE-R24-03 是正（バッチ67）：エンジン側で退避された **
     * 展開（非文字列キーを含む dict）はマッピングとして取り込む */
    const kw = { ...(kwargs || {}) };
    let stash = null;
    if (Object.prototype.hasOwnProperty.call(kw, '\u0000dstar')) { stash = kw['\u0000dstar']; delete kw['\u0000dstar']; }
    const d = initDict(ctx, args, kw, 'OrderedDict');
    if (d === null || isPoisonedDict(d)) return ctx.unk('OrderedDict の中身');
    if (stash) for (const src of stash) { const pairs = pairsOfValue(src, ctx); if (pairs) for (const [k, v] of pairs) odSet(ctx, d, k, v); }
    return ctx.native('collections.OrderedDict', { dict: d });
  },
  classMethods: {
    fromkeys: fromkeysImpl('collections.OrderedDict', null, ['iterable', 'value']), /* PYREF-B-R24-03 是正（バッチ67）／R25-03 是正（バッチ68） */
  },
  methods: dictCommonMethods('collections.OrderedDict', {
    move_to_end: (ctx, self, args, kwargs) => {
      /* PYREF-B-R25-02 是正（バッチ68）：OrderedDict.move_to_end は
       * key= も受理する（純Python実装ではないが実測で受理を確認）
       * PYREF-B-R26-03 是正（バッチ69）：第2引数 last は実 CPython では
       * 真偽値として解釈され、999999 のような bool 以外でも正常に移動
       * する。従来は arity の上限が1で位置形の last 自体が TypeError に
       * なる過剰検査だった。bindKw で key／last を束縛し（未知キー・
       * 二重指定は TypeError）、last は truthy で解釈する */
      args = bindKw(ctx, args, kwargs || {}, ['key', 'last'], 'move_to_end');
      arity(ctx, args, 1, 2, 'move_to_end');
      if (args[0] === undefined) ctx.err('TypeError', 'move_to_end() には引数「key」が必要です', '');
      let last = true;
      if (args.length === 2 && args[1] !== undefined) last = ctx.truthy(args[1]) === true;
      /* PYENGINE-HASH-R29-05 是正（バッチ72）：move_to_end の検索は
       * 1回（3.12.3 実測。再構築は転写化で無課金になった） */
      hashOnce(ctx, args[0]);
      const pairs = dictPairs(self.data.dict);
      const i = findKey(ctx, pairs, args[0]);
      if (i < 0) ctx.keyErr(args[0]);
      const [pair] = pairs.splice(i, 1);
      if (last) pairs.push(pair); else pairs.unshift(pair);
      rebuildDict(ctx, self.data.dict, pairs);
      return NONE;
    },
    popitem: (ctx, self, args, kwargs) => {
      /* PYREF-B-R27-03 是正（バッチ70）：位置＋同名キーワードの重複
       * （popitem(False, last=False) 等）を黙って受理していた。move_to_end
       * （R26-03 是正）と同一機構の bindKw に一本化し、重複・未知キー
       * ワードを TypeError にする。last 以外のキーワードの拒否
       * （PYREF-B-R24-01 是正・バッチ67）も bindKw が引き継ぐ */
      const bound = bindKw(ctx, args, kwargs || {}, ['last'], 'popitem');
      arity(ctx, bound, 0, 1, 'popitem');
      let last = true;
      if (bound.length === 1) last = ctx.truthy(bound[0]) === true;
      const pairs = dictPairs(self.data.dict);
      if (!pairs.length) ctx.err('KeyError', 'dictionary is empty', '');
      const pair = last ? pairs.pop() : pairs.shift();
      rebuildDict(ctx, self.data.dict, pairs);
      e2fDelRecord100(self.data.dict, pair[0]);
      return TUPLE([pair[0], pair[1]]);
    },
  }, { popValidateAlways: true, popWalks3: true, setdefaultWalks3: true, allowSetdefaultDefaultKw: true, allowSetdefaultKeyKw: true, allowPopKeyKw: true, allowPopDefaultKw: true }), /* PYREF-B-R24-04 是正（バッチ67）：OrderedDict.setdefault は default= を受理する／R25-02 是正（バッチ68）：setdefault の key= と pop の key=／default= も受理する／PYENGINE-HASH-R32-05 是正（バッチ75）：popWalks3／setdefaultWalks3 で pop／setdefault の探査歩行モデルへ載せる */
  getitem: (ctx, self, key) => {
    if (key && key.__slice) return ctx.NOT_HANDLED;
    const v = dGet(ctx, self.data.dict, key);
    /* バッチ100 E2F：除去記録との照合。除去キー本人は全世界で不在
     * （KeyError 確定）、除去キーと衝突しうる針は存在が世界依存の
     * ため成否分岐で提示する（del／pop 後の getitem の世界落下・
     * KeyError 喪失の是正） */
    const delRel100 = e2fDelRel100(ctx, self.data.dict, key);
    if (delRel100 === 'same') ctx.keyErr(key);
    if (delRel100 === 'indet') { const fk100 = ctx.keyErrFork98 ? ctx.keyErrFork98('odict', key, '辞書の値') : null; if (fk100) return fk100; return ctx.unk('辞書の値'); }
    if (v === undefined) { /* バッチ94（F19-2 拡大是正）：未確定キーとの対は虚偽 KeyError にしない */ if (ctx.dictKeyRelScan) { const rs94 = ctx.dictKeyRelScan(self.data.dict, key); if (rs94 && rs94.hit) return odHitShadow100(ctx, self.data.dict, key, rs94.hit.v) ? ctx.unk('辞書の値') : rs94.hit.v; if (rs94 && rs94.maybe) { /* バッチ98 A1（F22-FUZZ-04 是正）：KeyError 世界を成否分岐で提示する */ const fk98 = ctx.keyErrFork98 ? ctx.keyErrFork98('odict', key, '辞書の値') : null; if (fk98) return fk98; return ctx.unk('辞書の値'); } } ctx.keyErr(key); }
    /* バッチ100 E2F（FUZZ-E2 是正）：同一性ヒットでも後方の未確定
     * キーエントリが衝突世界で後勝ちしうる形は値を確定しない
     * （B-odict-nomut-geti-x の世界落下。get と同じ遮蔽ガード） */
    if (odHitShadow100(ctx, self.data.dict, key, v)) return ctx.unk('辞書の値');
    return v;
  },
  setitem: (ctx, self, key, value) => {
    /* バッチ76 F1-06 是正：OrderedDict の __setitem__ も2テーブル
     * 探査（odSet の項） */
    e2fDelClear100(ctx, self.data.dict, key); /* バッチ100 E2F：再格納で除去記録は失効 */
    if (!odSet(ctx, self.data.dict, key, value)) {
      /* バッチ94（F19-2 拡大是正）：odSet が届かない未確定キーは
       * dictSetIndet94 で格納する（衝突時は全体未確定化） */
      const r94 = dSetIndet94(ctx, self.data.dict, key, value);
      if (r94 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(key) + '）', '');
      if (r94 === 'clash') poisonNative94(self);
    }
    return true;
  },
  delitem: dictDelItem,
  contains: (ctx, self, item) => containsD94(ctx, self.data.dict, item),
  len: (ctx, self) => self.data.dict.__dict.size,
  iter: (ctx, self) => dictPairs(self.data.dict).map(([k]) => k),
  /* PYENGINE-R21-06 是正（バッチ64）：OrderedDict の |／|= は実 CPython
   * 3.9+ の標準挙動として統合結果の OrderedDict を返す（dict との
   * 混合でも結果は OrderedDict。従来は def に binop が無く虚偽
   * TypeError になっていた）。 */
  binop: (ctx, self, op, other, reflected) => {
    if (op !== '|') return ctx.NOT_HANDLED;
    /* PYENGINE-R27-02 是正（バッチ70）：OrderedDict.__or__／__ror__ の
     * 受理範囲は dict 系＋proxy のみ。UserDict／ChainMap が相手の
     * ときは相手の __ror__ が勝つため委ねる。反射形で相手が dict
     * サブクラス値（__ucls）のときは、OrderedDict はそのサブクラス
     * のサブクラスではないため反射優先が付かず、相手の dict.__or__
     * が勝つ（実測：SD | OrderedDict は平 dict）ため委ねる */
    if (reflected && other && isDict(other) && other.__ucls) return ctx.NOT_HANDLED;
    if (!DICT_OR_ACCEPT.has(mapKindOf(other))) return ctx.NOT_HANDLED;
    /* PYENGINE-HASH-R29-03 補完（バッチ72）：proxy が UserDict／
     * ChainMap をラップしている場合、実 CPython では
     * OrderedDict.__or__ は NotImplemented を返し、proxy 側の
     * __ror__（ラップ元への委譲）が勝つため受理しない */
    if (other && other.__native === 'types.MappingProxyType') { const w = unwrapProxy(other); if (w && (w.__native === 'collections.UserDict' || w.__native === 'collections.ChainMap')) return ctx.NOT_HANDLED; }
    if (pairsOfValue(other, ctx) === null) return ctx.NOT_HANDLED;
    /* PYENGINE-R26-01 是正（バッチ69）：実 CPython の OrderedDict.__or__／
     * __ror__ は「OrderedDict(first) を作って update(second)」の合成で、
     * __hash__ 回数もその合成どおりになる（dict|od＝1＋3＝4 等を実測）。
     * 従来の dFromPairs＋dSet では供給源種別の余分が落ちていたため、
     * コンストラクタと update の機構そのものに合成し直す */
    /* PYENGINE-HASH-R28-03 是正（バッチ71）：反射形で相手が
     * MappingProxyType のとき、実 CPython では mappingproxy.__or__
     * 側が素 dict へ展開してから OrderedDict.__ror__ へ再ディスパッチ
     * するため、構築は素 dict 供給源の計数（代入1回/キー）になる。
     * 従来は proxy 供給源の計数（引き＋代入2回/キー）で数えていた */
    const firstV = reflected && other && other.__native === 'types.MappingProxyType'
      ? (dictOfValue(other) || other)
      : (reflected ? other : self);
    /* PYENGINE-HASH-R29-03 是正（バッチ72）：proxy 供給源はラップ元
     * の種別で update する（実 CPython では proxy(OD) の中身は
     * OrderedDict 供給源として扱われ3回/キー。proxy(平 dict) は
     * 従来どおり dict 供給源の1回/キーになる）。従来は proxy を
     * 一律に内包 dict 扱いし、ラップされた OD のプロファイルが
     * 落ちていた（R27-01 の転写分岐を substitution へ置き換え） */
    const secondV = reflected ? self : (other && other.__native === 'types.MappingProxyType' ? unwrapProxy(other) : other);
    const nd = initDict(ctx, [firstV], {}, 'OrderedDict');
    if (nd === null) return ctx.NOT_HANDLED;
    if (isPoisonedDict(nd)) return ctx.unk('OrderedDict の中身');
    const merged = ctx.native('collections.OrderedDict', { dict: nd });
    OrderedDictDef.methods.update(ctx, merged, [secondV], {});
    return merged;
  },
  /* PYENGINE-R27-01 是正（バッチ70）：実 CPython の
   * OrderedDict.__ior__ は update そのもの（|= は update と同じ
   * __hash__ 回数）。エンジンの binOpInPlace が update 経由で
   * 処理するための印 */
  iorViaUpdate: true,
  repr: (ctx, self) => {
    if (!self.data.dict.__dict.size) return 'OrderedDict()';
    return 'OrderedDict(' + dictReprOf(ctx, self.data.dict) + ')';
  },
  eq: (ctx, self, other) => {
    const op = pairsOfValue(other);
    if (op === null) return false;
    /* バッチ77（HASH-COUNT F2 是正）：OrderedDict 同士（proxy(OD) を
     * 含む）の等値は実 CPython では「dict 等値（格納済みハッシュの
     * 探査引き＋値比較）→ 順序照合（位置ごとのキー／値の __eq__）」の
     * 2相で合成される（実測ペアログ：2キー衝突形で辞書相 (1,1),
     * (1,2),(2,2) の後に順序相 (1,1),(2,2)）。従来は順序照合だけを
     * 静的 ctx.eq で行い、カスタムキーでは __eq__ が発火せず黙って
     * False になっていた（値バグ）。照合は eqKey（__eq__ 委譲）へ */
    const wOther = other && other.__native === 'types.MappingProxyType' ? unwrapProxy(other) : other;
    if (wOther && wOther.__native === 'collections.OrderedDict') {
      const pa = dictPairs(self.data.dict);
      if (pa.length !== op.length) return false;
      if (!dictEqPairs(ctx, pa, op)) return false;
      for (let i = 0; i < pa.length; i++) {
        if (ctx.eqKey(pa[i][0], op[i][0]) !== true) return false;
        if (ctx.eqKey(pa[i][1], op[i][1]) !== true) return false;
      }
      return true;
    }
    /* バッチ77 R-2：非 OD 相手との等値は dict_richcompare の探査歩行で */
    return dictEqPairsProbe(ctx, dictPairs(self.data.dict), op, self.data.dict, dictOfValue(other));
  },
  hash: () => null,
  truthy: (ctx, self) => self.data.dict.__dict.size > 0,
};

/* ================= defaultdict ================= */
function defaultdictMissing(ctx, self, key) {
  const f = self.data.factory;
  if (!f) ctx.keyErr(key);
  const v = ctx.call(f, []);
  if (isUnk(v)) return v;
  /* バッチ97（F21-CAR-03 是正）：生成エントリの格納が通常経路で届かないキー（素 UNK 等）は同一性格納へ落とす。従来は dSet の失敗を黙って捨て、生成が担体へ refeed されず len が世界を落としていた */
  if (!dSet(ctx, self.data.dict, key, v)) { const r97 = dSetIndet94(ctx, self.data.dict, key, v); if (r97 === 'clash') poisonNative94(self); }
  return v;
}
const defaultdictDef = {
  typeName: 'defaultdict',
  parents: ['collections.abc.MutableMapping'],
  /* PYENGINE-R26-03 是正（バッチ69）：実 CPython では dict のサブクラス（isinstance(x, dict) が True、dict | x を受理） */
  builtinParents: ['dict'],
  construct: (ctx, args, kwargs) => {
    let factory = null;
    let rest = args;
    if (args.length >= 1) {
      const f = args[0];
      if (isNone(f)) { factory = null; rest = args.slice(1); }
      else if (isCallableVal(f)) { factory = f; rest = args.slice(1); }
      else ctx.err('TypeError', 'first argument must be callable or None', '');
    }
    /* PYENGINE-R24-01 是正（バッチ67）：平 dict 供給源は実 CPython の
     * dict 初期化（C 経路）がハッシュを再利用するため __hash__ を
     * 呼ばない（defaultdict(int, d) は実測 0 回）。エントリ転写にする */
    let d;
    if (rest.length === 1 && isDict(rest[0])) {
      d = dTransfer(rest[0]);
      for (const k of Object.keys(kwargs || {})) dSet(ctx, d, k, kwargs[k]);
    } else {
      d = initDict(ctx, rest, kwargs || {}, 'defaultdict');
      if (d === null || isPoisonedDict(d)) return ctx.unk('defaultdict の中身');
    }
    return ctx.native('collections.defaultdict', { dict: d, factory });
  },
  classMethods: {
    fromkeys: fromkeysImpl('collections.defaultdict', { factory: null }), /* PYREF-B-R24-03 是正（バッチ67）。defaultdict は位置専用（R25-03 で実物確認） */
  },
  methods: dictCommonMethods('collections.defaultdict', {
    __missing__: (ctx, self, args) => { arity(ctx, args, 1, 1, '__missing__'); return defaultdictMissing(ctx, self, args[0]); },
    popitem: (ctx, self, args, kwargs) => dictPopitemImpl(ctx, self, args, kwargs), /* PYREF-B-R24-02 是正（バッチ67） */
    copy: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'copy'); return ctx.native('collections.defaultdict', { dict: dTransfer(self.data.dict), factory: self.data.factory }); }, /* PYENGINE-R23-01 是正（バッチ66）：実 CPython の defaultdict.copy() もキーの __hash__ を呼ばない（0 回。同根の追加是正） */
  }),
  attrs: {
    default_factory: (ctx, self) => self.data.factory || NONE,
  },
  /* PYENGINE-R26-03 是正（バッチ69）：defaultdict の | は実 CPython では
   * defaultdict（左辺が dict の場合は右辺の defaultdict の factory）を
   * 返す（従来は虚偽 TypeError／平 dict 化）。転写で0回（実測） */
  binop: (ctx, self, op, other, reflected) => {
    if (op !== '|') return ctx.NOT_HANDLED;
    /* PYENGINE-R27-02 是正（バッチ70）：defaultdict.__or__／__ror__ の
     * 受理範囲も dict 系＋proxy のみ（UserDict／ChainMap は委ねる）。
     * 反射形で相手が dict サブクラス値のときは OrderedDict と同じく
     * 反射優先が付かず dict.__or__ が勝つため委ねる */
    if (reflected && other && isDict(other) && other.__ucls) return ctx.NOT_HANDLED;
    if (!DICT_OR_ACCEPT.has(mapKindOf(other))) return ctx.NOT_HANDLED;
    /* PYENGINE-HASH-R29-03 補完（バッチ72）：proxy が UserDict／
     * ChainMap をラップしている場合は OrderedDict と同じく
     * proxy 側の委譲へ委ねる */
    if (other && other.__native === 'types.MappingProxyType') { const w = unwrapProxy(other); if (w && (w.__native === 'collections.UserDict' || w.__native === 'collections.ChainMap')) return ctx.NOT_HANDLED; }
    const od = dictOfValue(other);
    if (!od) return ctx.NOT_HANDLED;
    const first = reflected ? od : self.data.dict;
    const second = reflected ? self.data.dict : od;
    const out = dTransfer(first);
    /* PYENGINE-R27-01 是正（バッチ70）：defaultdict | OrderedDict は
     * 実 CPython では dict.__or__ の汎用マージ（キー反復＋引き＋
     * 代入でキーごとに3回）になる。転写（0回）だと実物より少なく
     * 数えるため、OrderedDict 右辺だけ汎用マージで取り込む */
    /* PYENGINE-HASH-R29-03 是正（バッチ72）：proxy(OD) 右辺も
     * ラップ元の OrderedDict として同じ汎用マージにする */
    if (!reflected && unwrapProxy(other) && unwrapProxy(other).__native === 'collections.OrderedDict') {
      for (const e of od.__dict.values()) { hashOnce(ctx, e.k); hashOnce(ctx, e.k); dSet(ctx, out, e.k, e.v); }
      return ctx.native('collections.defaultdict', { dict: out, factory: self.data.factory });
    }
    /* PYENGINE-R27-01 是正（バッチ70）：counterOrDict と同じく、
     * 転写は格納済みハッシュ引き継ぎで dictSetEq に委ねる
     * （ID ベース dictSet の等価キー重複を解消。回数は0回を維持） */
    for (const e of second.__dict.values()) { if (ctx.dictSetEq) ctx.dictSetEq(out, e.k, e.v, e.h !== undefined ? e.h : null); else dictSet(out, e.k, e.v); }
    return ctx.native('collections.defaultdict', { dict: out, factory: self.data.factory });
  },
  /* PYENGINE-R27-01 是正（バッチ70）：defaultdict.__ior__ は
   * dict のもの（update と同じ __hash__ 回数） */
  iorViaUpdate: true,
  getitem: (ctx, self, key) => {
    if (key && key.__slice) return ctx.NOT_HANDLED;
    const v = dGet(ctx, self.data.dict, key);
    if (v !== undefined) return v;
    /* バッチ103 A2（M6 是正・撤回）：除去キー本人への getitem を
     * __missing__ へ直行させる接続は試行したが、del→pop の2段形
     * （ddUpd1-delx_popx-getix 等）で、pop 自体の KeyError が吸収された
     * 後の状態に自動挿入値 0 を確定させ FAB-VALUE への新規遷移が出た
     * ため撤回した（カタログ再測で確認。除去記録だけでは pop の成否と
     * 切り分けられない） */
    /* バッチ94（G05-F19-03／F19-2 拡大是正）：格納済み未確定キーとの対は
     * __missing__ を発火させず（挿入の副作用も起こさず）三値で引く */
    if (ctx.dictKeyRelScan) { const rs94 = ctx.dictKeyRelScan(self.data.dict, key); if (rs94 && rs94.hit) return rs94.hit.v; if (rs94 && rs94.maybe) { /* バッチ97（F21-CAR-03 是正）：衝突しうるキーへの欠落アクセスは、生成が世界依存（既存世界では生成しない）。生成の有無が担体へ refeed されるよう所有者を未確定化する。従来は生成自体が記録されず len が生成世界を落としていた */ if (self.data.factory) poisonNative94(self); return ctx.unk('辞書の値'); } }
    return defaultdictMissing(ctx, self, key);
  },
  setitem: (ctx, self, key, value) => {
    e2fDelClear100(ctx, self.data.dict, key); /* バッチ103 A2（M6）：再格納で除去記録は失効する（OrderedDict setitem と同規則。従来は defaultdict だけ欠けていた） */
    /* バッチ94（F19-2 拡大是正）：未確定キーも格納する（衝突時は全体未確定化） */
    const r94 = dSetIndet94(ctx, self.data.dict, key, value);
    if (r94 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(key) + '）', '');
    if (r94 === 'clash') poisonNative94(self);
    return true;
  },
  delitem: dictDelItem,
  contains: (ctx, self, item) => containsD94(ctx, self.data.dict, item),
  len: (ctx, self) => self.data.dict.__dict.size,
  iter: (ctx, self) => dictPairs(self.data.dict).map(([k]) => k),
  repr: (ctx, self) => 'defaultdict(' + (self.data.factory ? ctx.repr(self.data.factory) : 'None') + ', ' + dictReprOf(ctx, self.data.dict) + ')',
  eq: (ctx, self, other) => {
    const op = pairsOfValue(other);
    if (op === null) return false;
    return dictEqPairs(ctx, dictPairs(self.data.dict), op);
  },
  hash: () => null,
  truthy: (ctx, self) => self.data.dict.__dict.size > 0,
};

/* ================= deque ================= */
function dequeCheckMaxlen(ctx, items, maxlen) {
  if (maxlen !== null && items.length > maxlen) return items.slice(items.length - maxlen);
  return items;
}
function dequePush(ctx, self, v, left) {
  const items = self.data.items;
  if (left) items.unshift(v); else items.push(v);
  if (self.data.maxlen !== null) {
    while (items.length > self.data.maxlen) { if (left) items.pop(); else items.shift(); }
  }
}
/* PYENGINE-HASH-R32-01 是正（バッチ75）：deque の検索系は実 CPython
 * どおり要素の __eq__ をディスパッチして照合する。ctx.eq（eqVal）は
 * ユーザー定義 __eq__ を発火させず同一性・構造比較しかしないため、
 * バッチ74で list／tuple／range が接続した eqByVal（stdlibCtx の
 * eqKey）を優先し、無い文脈（nativeStaticCtx）では従来の eq へ落とす */
const eqDispatch = (ctx, a, b) => (ctx && ctx.eqKey ? ctx.eqKey(a, b) : ctx.eq(a, b));
const dequeDef = {
  typeName: 'deque',
  construct: (ctx, args, kwargs) => {
    arity(ctx, args, 0, 2, 'deque');
    // CONV-R8-PYENGINE 是正：deque(iterable=..., maxlen=...) の名前つきを
    // 実 CPython 3.12.3 どおり束縛する。従来は iterable= を無言で落として
    // 空の deque を作り、未知のキーワードも無言で飲んでいた（実測：
    // 二重指定・未知のキーワードはいずれも TypeError）。
    let iterable = args.length >= 1 ? args[0] : undefined;
    if (kwargs) for (const k of Object.keys(kwargs)) {
      if (k !== 'iterable' && k !== 'maxlen') ctx.err('TypeError', 'deque() にキーワード引数「' + k + '」はありません', '');
      if (k === 'iterable') {
        if (iterable !== undefined) ctx.err('TypeError', 'deque() の引数「iterable」が位置とキーワードの両方で渡されています', '');
        iterable = kwargs[k];
      }
    }
    let maxlen = null;
    const mlv = (kwargs && 'maxlen' in kwargs) ? kwargs.maxlen : (args.length === 2 ? args[1] : undefined);
    if (kwargs && 'maxlen' in kwargs && args.length === 2) ctx.err('TypeError', 'deque() の引数「maxlen」が位置とキーワードの両方で渡されています', '');
    if (mlv !== undefined && !isNone(mlv)) {
      const n = intVal(ctx, mlv);
      if (n === null) ctx.err('TypeError', 'maxlen には整数か None を使ってください', '');
      if (n < 0) ctx.err('ValueError', 'maxlen must be non-negative', '');
      maxlen = n;
    }
    let items = [];
    if (iterable !== undefined) {
      /* XFUNC-CFN-R26-01 是正（バッチ69）：集合直接・中継未確定値から
       * の deque は、順序が決められないため deque 自体は未確定に
       * するが、要素列の注記は引き継ぐ（後段の順序非依存の消費側が
       * 数えられるようにする。従来は集合直接が虚偽原因の TypeError、
       * 中継形は注記なしの未確定に落ちていた） */
      if ((ctx.isSet(iterable) || (iterable && Array.isArray(iterable.__relayElems))) && ctx.iterable(iterable) === null) {
        const u = ctx.unk('deque の中身');
        u.__relayElems = ctx.isSet(iterable) ? iterable.__set.slice() : iterable.__relayElems.slice();
        /* XFUNC-CFN-R32-07 是正（バッチ75）：由来が deque であることを
         * 注記し、連結・反復の種別判定（engine 側 binOp）へ接続する */
        u.__relayDeque = true;
        return u;
      }
      const arr = toArray(ctx, iterable, 'deque');
      if (arr === null) return ctx.unk('deque の中身');
      items = arr.slice();
    }
    items = dequeCheckMaxlen(ctx, items, maxlen);
    return ctx.native('collections.deque', { items, maxlen });
  },
  methods: {
    /* PYREF-B-R26-02 是正（バッチ69）：deque のメソッドは実 CPython では
     * キーワード引数を一切取らない（"takes no keyword arguments"）。
     * append／appendleft／count／extend／extendleft／insert／remove は
     * kwargs を受け取らず黙って受理していたため、noKwargs で検査する
     * （バッチ68で是正済みの clear／copy／pop／popleft／reverse／rotate／
     * index と同じ機構に全メソッドを揃えた） */
    append: (ctx, self, args, kwargs) => { arity(ctx, args, 1, 1, 'append'); noKwargs(ctx, kwargs, 'append'); dequePush(ctx, self, args[0], false); return NONE; },
    appendleft: (ctx, self, args, kwargs) => { arity(ctx, args, 1, 1, 'appendleft'); noKwargs(ctx, kwargs, 'appendleft'); dequePush(ctx, self, args[0], true); return NONE; },
    clear: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'clear'); self.data.items.length = 0; return NONE; }, /* PYREF-B-R25-01 是正（バッチ68） */
    copy: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'copy'); return ctx.native('collections.deque', { items: self.data.items.slice(), maxlen: self.data.maxlen }); }, /* PYREF-B-R25-01 是正（バッチ68） */
    count: (ctx, self, args, kwargs) => { arity(ctx, args, 1, 1, 'count'); noKwargs(ctx, kwargs, 'count'); let n = 0; let indet93 = false; for (const v of self.data.items) { if (eqDispatch(ctx, v, args[0]) === true) { n++; continue; } /* バッチ93（F18-HASH-06 是正）：未確定を深部に含む対は三値判定で見る（従来は不一致と読み確定0になっていた） */ const rr = dequeRel93(ctx, v, args[0]); if (rr === 'same') n++; else if (rr === 'indet') indet93 = true; } return indet93 ? ctx.unk('deque.count の結果') : I(n); },
    extend: (ctx, self, args, kwargs) => { arity(ctx, args, 1, 1, 'extend'); noKwargs(ctx, kwargs, 'extend'); const arr = toArray(ctx, args[0], 'extend'); if (arr === null) return ctx.unk('extend の結果'); for (const v of arr) dequePush(ctx, self, v, false); return NONE; },
    extendleft: (ctx, self, args, kwargs) => { arity(ctx, args, 1, 1, 'extendleft'); noKwargs(ctx, kwargs, 'extendleft'); const arr = toArray(ctx, args[0], 'extendleft'); if (arr === null) return ctx.unk('extendleft の結果'); for (const v of arr) dequePush(ctx, self, v, true); return NONE; },
    index: (ctx, self, args, kwargs) => {
      arity(ctx, args, 1, 3, 'index'); noKwargs(ctx, kwargs, 'index'); /* PYREF-B-R25-01 是正（バッチ68）：deque.index の start／stop は位置専用 */
      const len = self.data.items.length;
      let start = args.length >= 2 ? indexNormLoose(ctx, args[1], len) : 0;
      let stop = args.length >= 3 ? indexNormLoose(ctx, args[2], len) : len;
      start = Math.max(0, Math.min(len, start)); stop = Math.max(0, Math.min(len, stop));
      for (let i = start; i < stop; i++) { if (eqDispatch(ctx, self.data.items[i], args[0]) === true) return I(i); /* バッチ93（F18-HASH-06 是正）：未確定を深部に含む対は三値判定で見る（従来は常時 ValueError だった） */ const rr = dequeRel93(ctx, self.data.items[i], args[0]); if (rr === 'same') return I(i); if (rr === 'indet') return ctx.unk('deque.index の結果'); }
      ctx.err('ValueError', ctx.repr(args[0]) + ' is not in deque', '');
    },
    insert: (ctx, self, args, kwargs) => {
      arity(ctx, args, 2, 2, 'insert'); noKwargs(ctx, kwargs, 'insert'); /* PYREF-B-R26-02 是正（バッチ69） */
      if (self.data.maxlen !== null && self.data.items.length >= self.data.maxlen) ctx.err('IndexError', 'deque already at its maximum size', '');
      let i = intVal(ctx, args[0]);
      if (i === null) ctx.err('TypeError', 'insert() の番号には整数を使ってください', '');
      const len = self.data.items.length;
      if (i < 0) i = Math.max(0, i + len);
      if (i > len) i = len;
      self.data.items.splice(i, 0, args[1]);
      return NONE;
    },
    pop: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'pop'); if (!self.data.items.length) ctx.err('IndexError', 'pop from an empty deque', ''); return self.data.items.pop(); }, /* PYREF-B-R25-01 是正（バッチ68） */
    popleft: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'popleft'); if (!self.data.items.length) ctx.err('IndexError', 'pop from an empty deque', ''); return self.data.items.shift(); }, /* PYREF-B-R25-01 是正（バッチ68） */
    remove: (ctx, self, args, kwargs) => {
      arity(ctx, args, 1, 1, 'remove'); noKwargs(ctx, kwargs, 'remove'); /* PYREF-B-R26-02 是正（バッチ69） */
      const i = self.data.items.findIndex((v) => eqDispatch(ctx, v, args[0]) === true);
      if (i < 0) { /* バッチ98 A1（F22-G05-04 是正）：未確定要素と一致しうる針は ValueError で確定せず、成功世界を分岐提示する */ if (ctx.elemRel98) { const iInd98 = self.data.items.findIndex((v) => ctx.elemRel98(v, args[0]) === 'indet'); if (iInd98 >= 0) { const fk98 = ctx.existsFork98 ? ctx.existsFork98('dequerem', args[0]) : null; if (fk98) { self.data.items.splice(iInd98, 1); return NONE; } for (const key of Object.keys(self)) delete self[key]; self.__unk = true; self.desc = '中身が実行時に決まる値'; return NONE; } } ctx.err('ValueError', 'deque.remove(x): x not in deque', ''); }
      self.data.items.splice(i, 1);
      return NONE;
    },
    reverse: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'reverse'); self.data.items.reverse(); return NONE; }, /* PYREF-B-R25-01 是正（バッチ68） */
    rotate: (ctx, self, args, kwargs) => {
      arity(ctx, args, 0, 1, 'rotate'); noKwargs(ctx, kwargs, 'rotate'); /* PYREF-B-R25-01 是正（バッチ68）：rotate の n は位置専用 */
      let n = args.length === 1 ? intVal(ctx, args[0]) : 1;
      if (n === null) ctx.err('TypeError', 'rotate() の引数には整数を使ってください', '');
      const len = self.data.items.length;
      if (!len) return NONE;
      n = ((n % len) + len) % len;
      if (n) { const tail = self.data.items.splice(len - n, n); self.data.items.unshift(...tail); }
      return NONE;
    },
  },
  /* バッチ171 レーンB（RG-1638 是正）：deque の in-place 意味論。
   * 従来は inplaceBinop が無く二項演算へ落ち、+= が虚偽 TypeError、
   * *= が binop 側の一時オブジェクト不整合（data を持たない tmp へ
   * dequePush）で内部クラッシュしていた。+= は extend と同じく
   * その場で追加（maxlen は dequePush が切り捨て）、*= は元の並びの
   * 繰り返しをその場で組み替える（maxlen は末尾側が残る） */
  inplaceBinop: (ctx, self, op, other) => {
    const poisonD171 = () => { for (const k of Object.keys(self)) delete self[k]; self.__unk = true; self.desc = '中身が実行時に決まる値'; };
    if (op === '+') {
      if (isUnk(other)) { poisonD171(); return true; }
      const arr = toArray(ctx, other, 'deque への +=');
      if (arr === null) ctx.err('TypeError', "'" + ctx.typeName(other) + "' object is not iterable", '+= の右側には、リストや文字列などの「並び」を渡してください');
      for (const v of arr) dequePush(ctx, self, v, false);
      return true;
    }
    if (op === '*') {
      if (isUnk(other)) { poisonD171(); return true; }
      if (!((isNum(other) && !other.f) || isBool(other))) ctx.err('TypeError', "can't multiply sequence by non-int of type '" + ctx.typeName(other) + "'", '');
      const n = intVal(ctx, other);
      const orig = self.data.items.slice();
      const rep = [];
      for (let r = 0; r < Math.max(0, n); r++) for (const v of orig) rep.push(v);
      const kept = dequeCheckMaxlen(ctx, rep, self.data.maxlen);
      self.data.items.length = 0;
      for (const v of kept) self.data.items.push(v);
      return true;
    }
    return ctx.NOT_HANDLED;
  },
  attrs: {
    maxlen: (ctx, self) => (self.data.maxlen === null ? NONE : I(self.data.maxlen)),
  },
  getitem: (ctx, self, key) => {
    if (key && key.__slice) ctx.err('TypeError', "'deque' object is not subscriptable with a slice", 'deque の添字は整数だけです');
    const i = indexNorm(ctx, key, self.data.items.length, 'deque');
    if (i < 0 || i >= self.data.items.length) ctx.err('IndexError', 'deque index out of range', '');
    return self.data.items[i];
  },
  setitem: (ctx, self, key, value) => {
    if (isUnk(key)) { poisonNative94(self); return true; } /* バッチ97（F21-PYDEL-06 是正）：未確定添字の代入は全体を未確定化する（従来は変更前の確定表示だった） */
    const i = indexNorm(ctx, key, self.data.items.length, 'deque');
    if (i < 0 || i >= self.data.items.length) ctx.err('IndexError', 'deque index out of range', '');
    self.data.items[i] = value;
    return true;
  },
  delitem: (ctx, self, key) => {
    if (isUnk(key)) { poisonNative94(self); return true; } /* バッチ97（F21-PYDEL-06 是正）：未確定添字の del は全体を未確定化する（従来は indexNorm が虚偽 TypeError を送出していた） */
    const i = indexNorm(ctx, key, self.data.items.length, 'deque');
    if (i < 0 || i >= self.data.items.length) ctx.err('IndexError', 'deque index out of range', '');
    self.data.items.splice(i, 1);
    return true;
  },
  contains: (ctx, self, item) => { let indet93 = false; for (const v of self.data.items) { if (eqDispatch(ctx, v, item) === true) return true; /* バッチ93（F18-HASH-06 是正）：未確定を深部に含む対は三値判定で見る（従来は確定 False だった） */ const rr = dequeRel93(ctx, v, item); if (rr === 'same') return true; if (rr === 'indet') indet93 = true; } return indet93 ? null : false; },
  len: (ctx, self) => self.data.items.length,
  iter: (ctx, self) => self.data.items.slice(),
  repr: (ctx, self) => 'deque([' + self.data.items.map((v) => ctx.repr(v)).join(', ') + ']' + (self.data.maxlen !== null ? ', maxlen=' + self.data.maxlen : '') + ')',
  eq: (ctx, self, other) => {
    if (!other || other.__native !== 'collections.deque') return false;
    const a = self.data.items, b = other.data.items;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      const r = eqDispatch(ctx, a[i], b[i]);
      /* バッチ76 F1-01 残差是正（fin-py-2）：実 CPython の
       * deque_richcompare は不一致ペアの richcompare を2回発火
       * する（実測：平坦な不一致は位置+1回、入れ子不一致は深さ
       * ごとに倍化 e2／e4／e8）。不一致（=== false）のときだけ
       * 同じペアをもう1回発火させてから False を返す */
      if (r !== true) { /* バッチ93（F18-HASH-06 是正）：未確定を深部に含む対は三値判定で見る */ const rr = dequeRel93(ctx, a[i], b[i]); if (rr === 'same') continue; if (rr === 'indet') return null; if (r === false) eqDispatch(ctx, a[i], b[i]); return false; }
    }
    return true;
  },
  hash: () => null,
  truthy: (ctx, self) => self.data.items.length > 0,
  binop: (ctx, self, op, other, reflected) => {
    if (op === '+' && other && other.__native === 'collections.deque' && !reflected) {
      const items = dequeCheckMaxlen(ctx, self.data.items.concat(other.data.items), self.data.maxlen);
      return ctx.native('collections.deque', { items, maxlen: self.data.maxlen });
    }
    if (op === '*') {
      const [dq, nv] = reflected ? [other, self] : [self, other];
      if (dq && dq.__native === 'collections.deque') {
        const n = intVal(ctx, nv);
        if (n === null) return ctx.NOT_HANDLED;
        const tmp = { items: [], maxlen: dq.data.maxlen };
        for (let r = 0; r < Math.max(0, n); r++) for (const v of dq.data.items) dequePush(ctx, tmp, v, false);
        return ctx.native('collections.deque', { items: tmp.items, maxlen: dq.data.maxlen });
      }
    }
    return ctx.NOT_HANDLED;
  },
};
function indexNormLoose(ctx, v, len) {
  const n = intVal(ctx, v);
  if (n === null) ctx.err('TypeError', '番号には整数を使ってください', '');
  let i = Math.trunc(n);
  if (i < 0) i += len;
  return i;
}

/* ================= ChainMap ================= */
/* 存在ベースの検索（格納済みキーのみ）。実 CPython の __contains__ は
 * any(key in m for m in self.maps) で、部品の __missing__ は効かない。 */
/* バッチ93（F18-HASH-06 是正）：deque 消費者の三値判定委譲。
 * 未確定を深部に含む対だけ elemRelDet で判定し、それ以外は null
 * （従来経路の結果をそのまま使う） */
/* バッチ94（F19-COEX-04 是正）：ゲートを素 UNK から相関原子を含む
 * 未確定一般（hasIndetDeep）へ広げる。pop 相関要素 x と具体値の対は
 * 素 UNK ゲートでは届かず確定 False になっていた。相関対の判定は
 * elemRelDet→elemCwRel の世界列挙が正本 */
function dequeRel93(ctx, a, b) {
  if (!ctx || !ctx.elemRelDet || !ctx.hasIndetDeep) return null;
  if (!ctx.hasIndetDeep(a) && !ctx.hasIndetDeep(b)) return null;
  return ctx.elemRelDet(a, b);
}
/* バッチ94（F19-HASH-01／02 是正）：namedtuple／UserList の等値・
 * 所属の三値判定委譲（dequeRel93 と同型） */
function elemRelIndet94(ctx, a, b) {
  if (!ctx || !ctx.elemRelDet || !ctx.hasIndetDeep) return null;
  if (!ctx.hasIndetDeep(a) && !ctx.hasIndetDeep(b)) return null;
  return ctx.elemRelDet(a, b);
}
/* バッチ94（F19-G04-01／G04-02 是正）：マップ内位置つき三値走査。
 * dictKeyRelScan93 と同じゲート（素 UNK 深部が絡む場合のみ）で、
 * エントリ順つきの 'same' ヒット位置と 'indet' 位置列を返す。
 * 実 dict ではキー衝突時に後勝ち（後から挿入されたエントリの値が
 * 生きる）ため、値を遮蔽するのはヒット位置より後ろの 'indet'
 * エントリだけである。絡まない場合は null（従来経路が正本） */
function chainScanD94(ctx, d, key) {
  if (!ctx.dictKeyRelScan || !ctx.elemRelDet || !ctx.hasPlainUnkDeep) return null;
  const entries = [...d.__dict.values()];
  if (!ctx.hasPlainUnkDeep(key) && !entries.some((e) => ctx.hasPlainUnkDeep(e.k))) return null;
  let hitIdx = -1, hitVal;
  const maybes = [];
  entries.forEach((e, i) => {
    if (!ctx.hasPlainUnkDeep(e.k) && !ctx.hasPlainUnkDeep(key)) return;
    const rel = ctx.elemRelDet(key, e.k);
    if (rel === 'same') { if (hitIdx < 0) { hitIdx = i; hitVal = e.v; } }
    else if (rel === 'indet') maybes.push(i);
  });
  return { hitIdx, hitVal, maybes };
}
function chainLookup(ctx, self, key) {
  /* PYENGINE-R22-04 是正（バッチ65）：存在確認も実 CPython どおりキー
   * の __hash__ を呼ぶ（`key in self` は各マップの所属判定でハッシュ
   * する）。従来は findKey の ID 照合だけで __hash__ を呼ばず、所属で
   * 0回、get で（__getitem__ 側の1回だけの）1回と実物（所属1回／
   * get は所属＋引きの2回）から乖離していた。 */
  /* PYENGINE-HASH-R28-04 補完（バッチ71）：マッピングでないマップ
   * （list／tuple／str／set）への所属は実 CPython では要素の所属
   * （`key in mapping` の mapping 自身の意味論）になる */
  /* PYENGINE-HASH-R29-04 是正（バッチ72）：実 CPython の
   * ChainMap.__contains__ は any(key in m for m in maps) で、マップ
   * ごとに所属判定の __hash__ が走る（3.12.3 実測：2マップ目の
   * ヒットで2回、全ミスでマップ数回）。従来は dict 系マップの
   * 有無で一律1回しか数えておらず、ミス経路と後段ヒットで
   * 乖離していた。試行したマップごとに種別どおり数える
   * （dict 系＝1回、set＝1回、list／tuple／str＝要素走査で0回、
   * 入れ子 ChainMap は再帰） */
  /* バッチ94（F19-G04-01＝COEX-02 是正）：遮蔽の三値化。従来は後段
   * マップの具体ヒットで即 return し、先行マップに未確定キー（素 UNK
   * 等）があって針と衝突しうる場合でも後段の値で確定していた
   * （ChainMap({u:1},{5:2}).get(5) → 2 確定、正は {1,2}）。マップを
   * 先頭から走査し、各マップで具体ヒットの前に三値走査
   * （dictKeyRelScan）を行う：'same' ヒットはそのマップの値で確定
   * （先行マップに 'maybe' が残っていれば遮蔽されうるため未確定）、
   * 'maybe' は未確定として記録し、後段の具体ヒットも未確定へ倒す */
  let indet94 = false;
  /* バッチ94：存在は確定するが値が遮蔽で未確定な場合は専用番兵
   * CHAIN_EXISTS94 を返す（contains は True、get は未確定に倒す。
   * 存在自体は後段マップの具体ヒットで世界不変に確定するため） */
  const hit94 = (v) => indet94 ? CHAIN_EXISTS94 : v;
  for (const m of self.data.maps) {
    if (m && m.__native === 'collections.ChainMap' && m.data && Array.isArray(m.data.maps)) {
      const r = chainLookup(ctx, m, key);
      if (r === CHAIN_INDET93) { indet94 = true; continue; }
      if (r === CHAIN_EXISTS94) return CHAIN_EXISTS94;
      if (r !== undefined) return hit94(r);
      continue;
    }
    if (isList(m) || isTuple(m) || typeof m === 'string' || isSet(m)) {
      if (isSet(m)) hashOnce(ctx, key);
      const elems = isList(m) ? m.__list : isTuple(m) ? m.__tuple : typeof m === 'string' ? [...m] : m.__set;
      const i = findKey(ctx, elems.map((e) => [e]), key);
      if (i >= 0) return hit94(elems[i]);
      continue;
    }
    const d = dictOfValue(m);
    if (d) {
      const sd94 = chainScanD94(ctx, d, key);
      if (sd94 && sd94.hitIdx >= 0) {
        const shadowed = indet94 || sd94.maybes.some((i) => i > sd94.hitIdx);
        return shadowed ? CHAIN_EXISTS94 : sd94.hitVal;
      }
      if (sd94 && sd94.maybes.length) {
        const v = dGet(ctx, d, key);
        if (v !== undefined) {
          const ci = findKey(ctx, dictPairs(d), key);
          const shadowed = indet94 || (ci >= 0 && sd94.maybes.some((i) => i > ci));
          return shadowed ? CHAIN_EXISTS94 : v;
        }
        indet94 = true;
        continue;
      }
    }
    if (d) {
      /* G05-R32-01 是正（バッチ75）：実 CPython の __contains__ は
       * マップごとの dict 所属判定（探査引き）であり、衝突時は
       * 探査列の __eq__ が数えられる。従来の hashOnce＋findKey
       * 等値走査は第2マップ命中時に __eq__ が過多だった
       * （実測：ChainMap.get の第2マップ命中で実2／従来3、
       * 全ミスでも実0／従来2）。dGet（dictGetEq 委譲）が
       * ハッシュ1回＋探査歩行を実物どおりに担う */
      const v = dGet(ctx, d, key);
      if (v !== undefined) return hit94(v);
      continue;
    }
    const pairs = pairsOfValue(m);
    if (!pairs) continue;
    const i = findKey(ctx, pairs, key);
    if (i >= 0) return hit94(pairs[i][1]);
  }
  if (indet94) return CHAIN_INDET93;
  return undefined;
}
const CHAIN_INDET93 = { __chainIndet93: true };
const CHAIN_EXISTS94 = { __chainExists94: true };
/* __getitem__ 意味論の検索（収束判定ラウンド第3試行の裁定）。
 * 実 CPython の ChainMap.__getitem__ は 'key in mapping' ではなく
 * mapping[key] を順に試し、KeyError のときだけ次のマップへ進む
 * （CPython のソースのコメントも "can't use 'key in mapping' with
 * defaultdict" と明記する）。そのため部品マップの __missing__ が効く：
 * Counter は不足キーでも 0 を返して探索を止め、defaultdict は
 * default_factory の値を生成してそのマップ自身へ挿入してから返す
 * （factory が None のときだけ KeyError になり、次のマップへ進む）。
 * 戻り値は {hit, value}。hit でない場合は実物の KeyError 相当。 */
/* PYENGINE-R26-01 是正（バッチ69）：ChainMap の items／values 用に、
 * ハッシュを呼ばずに統合ペアとキーごとの探索深さ（先頭から何段目の
 * マップで見つかるか）を求める。chainMergedPairs は引き（dGet）で
 * __hash__ を呼ぶため、ビュー生成（実 CPython では遅延で無課金）には
 * 使えない。同一性は参照と格納 ID（dictKeyId）で判定する */
function chainViewPairs(ctx, self) {
  const maps = (self && self.data && self.data.maps) || [];
  /* PYENGINE-HASH-R28-05 是正（バッチ71）：重複排除とヒット判定を
   * 等価キー（findKey＝__eq__ 委譲、ハッシュ無課金）に替える。従来は
   * dictKeyId（カスタムキーは同一性 ID）だったため、等価なシャドウ
   * キーが別エントリとして items()／values() に残り、値・件数・
   * 探索深さの課金が全て実 CPython と乖離していた */
  const resolve = (ms, key) => {
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i];
      if (m && m.__native === 'collections.ChainMap' && m.data && Array.isArray(m.data.maps)) {
        const r = resolve(m.data.maps, key);
        if (r.hit) return { hit: true, value: r.value, depth: i + r.depth };
        continue;
      }
      /* PYENGINE-HASH-R28-04 補完（バッチ71）：非マッピングマップは
       * 添字意味論で解決する（TypeError／IndexError は実物どおり伝播） */
      const sq = seqMapGetitem(ctx, m, key);
      if (sq) return { hit: true, value: sq.value, depth: i + 1 };
      const d = dictOfValue(m);
      if (!d) continue;
      const pairs = dictPairs(d);
      const hi = findKey(ctx, pairs, key);
      if (hi >= 0) return { hit: true, value: pairs[hi][1], depth: i + 1 };
      if (m && m.__native === 'collections.Counter') return { hit: true, value: I(0), depth: i + 1 };
      if (m && m.__native === 'collections.defaultdict' && m.data.factory) return { hit: true, value: defaultdictMissing(ctx, m, key), depth: i + 1 };
    }
    return { hit: false, value: undefined, depth: ms.length };
  };
  const out = [];
  const seen = [];
  for (let mi = maps.length - 1; mi >= 0; mi--) {
    const m = maps[mi];
    let candKeys = null;
    if (m && m.__native === 'collections.ChainMap' && m.data && Array.isArray(m.data.maps)) {
      candKeys = chainViewPairs(ctx, m).map(([k]) => k);
    } else if (isList(m) || isTuple(m) || typeof m === 'string' || isSet(m)) {
      /* PYENGINE-HASH-R28-04 補完（バッチ71）：非マッピングマップの
       * キー候補は要素そのもの（chainKeyOrder と同じ規則） */
      candKeys = isList(m) ? m.__list.slice() : isTuple(m) ? m.__tuple.slice() : typeof m === 'string' ? [...m] : m.__set.slice();
    } else {
      const d = dictOfValue(m);
      if (d) candKeys = dictPairs(d).map(([k]) => k);
    }
    if (!candKeys) continue;
    for (const k of candKeys) {
      if (findKey(ctx, seen, k) >= 0) continue;
      seen.push([k]);
      const r = resolve(maps, k);
      out.push([k, r.value, r.depth]);
    }
  }
  /* PYENGINE-HASH-R30-05 是正（バッチ73）：実 CPython の __iter__
   * は fromkeys 化＋マージの2パスで重複排除する。上の findKey
   * 走査は1パス分しか発火しないため、マージ相当の探査を足す */
  dictInsertWalkEq(ctx, out);
  return out;
}
/* PYENGINE-HASH-R28-04 補完（バッチ71）：マッピングでないマップへの
 * __getitem__ は実 CPython ではそのオブジェクト自身の添字意味論になる
 * （ChainMap.__getitem__ は mapping[key] を試し KeyError のときだけ
 * 次のマップへ進むため、IndexError／TypeError は伝播する）。
 * list／tuple／str は整数添字で要素を返し、範囲外は IndexError、
 * 非整数キーは TypeError。set／frozenset は添字不可で TypeError。
 * マッピング系なら null を返して呼び出し側の従来経路へ委ねる */
function seqMapGetitem(ctx, m, key) {
  const isSeq = isList(m) || isTuple(m) || typeof m === 'string';
  if (!isSeq && !isSet(m)) return null;
  if (isSet(m)) ctx.err('TypeError', "'set' object is not subscriptable", '');
  const kind = isList(m) ? 'list' : isTuple(m) ? 'tuple' : 'string';
  const arr = isList(m) ? m.__list : isTuple(m) ? m.__tuple : [...m];
  const idx = (isNum(key) && !key.f) ? key.v : isBool(key) ? (key.v ? 1 : 0) : null;
  if (idx === null) ctx.err('TypeError', kind + ' indices must be integers or slices, not ' + ctx.typeName(key), '');
  const j = idx < 0 ? idx + arr.length : idx;
  if (j < 0 || j >= arr.length) ctx.err('IndexError', kind + ' index out of range', '');
  return { hit: true, value: arr[j] };
}
function chainGetitemLookup(ctx, maps, key) {
  /* バッチ94（F19-G04-01＝COEX-02 是正）：__getitem__ 意味論でも遮蔽を
   * 三値化する。先行マップに針と衝突しうる未確定キーがあれば、後段の
   * 具体ヒット・__missing__ ヒットは確定値として返さず
   * {hit:false, indet:true} を返す（呼び出し側が未確定へ倒す）。
   * chainLookup の項も参照 */
  let indet94 = false;
  const wrap94 = (r) => indet94 ? { hit: false, indet: true } : r;
  for (const m of maps) {
    if (m && m.__native === 'collections.ChainMap' && m.data && Array.isArray(m.data.maps)) {
      const r = chainGetitemLookup(ctx, m.data.maps, key);
      if (r.hit) return wrap94(r);
      if (r.indet) indet94 = true;
      continue;
    }
    const dPre = dictOfValue(m);
    const sd94 = dPre ? chainScanD94(ctx, dPre, key) : null;
    if (sd94 && sd94.hitIdx >= 0) {
      const shadowed = indet94 || sd94.maybes.some((i) => i > sd94.hitIdx);
      if (shadowed) { indet94 = true; return { hit: false, indet: true }; }
      return { hit: true, value: sd94.hitVal };
    }
    /* バッチ94：このマップ内の 'maybe' は、まずこのマップのヒットで
     * 位置判定してから未確定へ合流させる（後段の具体ヒット遮蔽用） */
    const mapMaybe94 = !!(sd94 && sd94.maybes.length);
    const sq = seqMapGetitem(ctx, m, key);
    if (sq) return wrap94(sq);
    const d = dictOfValue(m);
    if (!d) continue;
    const v = dGet(ctx, d, key);
    if (v !== undefined) {
      /* バッチ94：具体ヒットより後ろに未確定エントリがあれば値は遮蔽されうる。
       * 後ろに無ければこのマップの 'maybe' は値に影響しない（衝突時は
       * 後勝ちで具体エントリの値が生きる）ため合流させない */
      if (mapMaybe94) { const ci = findKey(ctx, dictPairs(d), key); if (ci >= 0 && sd94.maybes.some((i) => i > ci)) return { hit: false, indet: true }; }
      /* PYENGINE-HASH-R29-02 是正（バッチ72）：UserDict 部品の
       * __getitem__ は `key in self.data`＋`self.data[key]` の2回
       * （3.12.3 実測）。dGet の1回に1回を足す（ミス時は1回のみ） */
      if (m && m.__native === 'collections.UserDict') { hashOnce(ctx, key); /* バッチ80（PYENGINE-HASH (11) 隣接）：2歩行目の探査分も発火させる（従来は __hash__ のみで __eq__ 探査が1歩行分不足していた）。キーは別オブジェクト（影側マップの同値キー）のことがあるため、同一性で格納ハッシュを探す srcGetProbe ではなくメモ済みハッシュで直接探査する */ const hkU = ctx.memoHashOf ? ctx.memoHashOf(key) : undefined; if (typeof hkU === 'number' && ctx.dictProbeEq) ctx.dictProbeEq(d, key, hkU); }
      /* PYENGINE-HASH-R32-05 是正（バッチ75）：同一オブジェクトの
       * キーでヒットした場合、実物の dict 引きは同一性で即決せず
       * 衝突エントリが前方スロットにあればその __eq__ も発火する
       * （実測：単一マップ ChainMap の消費で getitem 分が1回）。
       * dGet は同一性 ID の高速路で歩行を省くため、格納エントリに
       * 同一キーがあれば探査歩行分を1回足す */
      if (ctx && ctx.dictProbeEq) { for (const e of d.__dict.values()) { if (e.k === key) { if (typeof e.h === 'number') ctx.dictProbeEq(d, key, e.h); break; } } }
      return wrap94({ hit: true, value: v });
    }
    if (m && m.__native === 'collections.Counter') { if (mapMaybe94) { indet94 = true; return { hit: false, indet: true }; } return wrap94({ hit: true, value: I(0) }); }
    if (mapMaybe94) indet94 = true;
    if (m && m.__native === 'collections.defaultdict' && m.data.factory) {
      /* バッチ94：未確定が残る場合は __missing__ の挿入副作用を起こさず未確定へ倒す */
      if (indet94) return { hit: false, indet: true };
      return { hit: true, value: defaultdictMissing(ctx, m, key) };
    }
  }
  return indet94 ? { hit: false, indet: true } : { hit: false, value: undefined };
}
/* 格納済みキーの統合順（末尾のマップから走査）。keys()/iter()/len() は
 * 実物でも値の検索をしないため、__missing__ の副作用（defaultdict への
 * 挿入）を起こさないよう値を見ない経路を分ける。 */
function chainKeyOrder(ctx, self) {
  const keys = [];
  const seen = [];
  for (let mi = self.data.maps.length - 1; mi >= 0; mi--) {
    const m = self.data.maps[mi];
    /* PYENGINE-HASH-R28-04 是正（バッチ71）：実 CPython の
     * ChainMap.__iter__ は各マップを dict.fromkeys 化して走査し、
     * __len__ は set().union(*maps) のため、マッピングでないマップ
     * （集合・リスト・文字列・ジェネレータ等）は「要素そのものが
     * キー」になる。従来は pairsOfValue が null のマップを丸ごと
     * 読み飛ばし、len が 0 に落ちていた。集合由来は格納済みハッシュ
     * 再利用で無課金、それ以外の素の反復可能オブジェクトは
     * fromkeys／union の挿入で要素ごとに1回数える。ジェネレータは
     * 消費したら実体化して maps へ戻す（単回消費の再現） */
    let ks = null;
    if (dictOfValue(m) || (m && m.__native === 'collections.ChainMap') || (m && m.__instance)) {
      /* PYENGINE-HASH-R29-02 是正（バッチ72）：キー列の取得自体は
       * 消費ではないため、入れ子 ChainMap の解決課金を持ち込まない
       * （ctx 付き pairsOfValue は消費側課金を伴う。ダックタイピング
       * マップだけは解決に ctx が要るため従来どおり渡す） */
      const pairs = (m && m.__instance && !dictOfValue(m)) ? (pairsOfValue(m, ctx) || []) : (pairsOfValue(m) || []);
      ks = pairs.map(([k]) => k);
    } else if (isSet(m)) {
      ks = m.__set.slice();
    } else if (isList(m) || isTuple(m) || typeof m === 'string') {
      ks = isList(m) ? m.__list.slice() : isTuple(m) ? m.__tuple.slice() : [...m];
      if (ctx && ctx.needHashKey) for (const k of ks) ctx.needHashKey(k);
    } else {
      /* ジェネレータ等は実物どおり単回消費（drain した反復可能
       * オブジェクト自体が尽きるため、maps へ実体化して戻さない。
       * 戻すと len の後に iter が要素を復活させてしまう） */
      const arr = toArray(ctx, m, 'ChainMap');
      if (arr) {
        ks = arr;
        if (ctx && ctx.needHashKey) for (const k of ks) ctx.needHashKey(k);
      }
    }
    if (!ks) continue;
    for (const k of ks) {
      if (findKey(ctx, seen, k) < 0) { seen.push([k]); keys.push(k); }
    }
  }
  return keys;
}
/* 実 CPython の ChainMap.pop は maps[0] だけが対象で、maps[0].pop の
 * KeyError を "Key not found in the first mapping: ..." に替えて送出する
 * （CPython 3.12.3 の collections 実装どおり）。defaultdict が先頭でも
 * pop は __missing__ を発火させない（格納済みペアだけを見る）。
 * 入れ子の ChainMap が先頭なら、実物どおりその pop を再帰適用する。 */
/* PYENGINE-HASH-R29-04 是正（バッチ72）：ChainMap.pop の検索課金。
 * 実 CPython では maps[0].pop の意味論で、先頭マップの種別ごとに
 * 決まる（dict 系＝1回、UserDict＝MutableMapping.pop でヒット3回
 * ／ミス1回、proxy は AttributeError で0回、入れ子 ChainMap は
 * 再帰。3.12.3 実測）。popitem は対象外（0回） */
function cmPopCharge(ctx, self, key) {
  if (!ctx || !ctx.needHashKey) return;
  const first = self.data.maps[0];
  if (!first) return;
  if (first.__native === 'collections.ChainMap' && first.data && Array.isArray(first.data.maps)) { cmPopCharge(ctx, first, key); return; }
  if (first.__native === 'types.MappingProxyType') return;
  const d = dictOfValue(first);
  if (!d) return;
  if (first.__native === 'collections.UserDict') {
    const hit = findKey(ctx, dictPairs(d), key) >= 0;
    const n = hit ? 3 : 1;
    for (let q = 0; q < n; q++) hashOnce(ctx, key);
  } else hashOnce(ctx, key);
}
function chainMapPop(ctx, self, key, hasDefault, dflt) {
  const first = self.data.maps[0];
  if (first && first.__native === 'collections.ChainMap' && first.data && Array.isArray(first.data.maps)) {
    return chainMapPop(ctx, first, key, hasDefault, dflt);
  }
  if (first && first.__native === 'types.MappingProxyType') {
    ctx.err('AttributeError', "'mappingproxy' object has no attribute 'pop'", '');
  }
  /* PYENGINE-HASH-R30-04 是正（バッチ73）：実 CPython の ChainMap.pop
   * は self.maps[0].pop(key, *args) への委譲であり、先頭マップが
   * マッピングでない場合はその型自身の pop 意味論になる（R29-07 で
   * update／setdefault は添字意味論へ接続済みだが pop 系が未接続で
   * 虚偽 TypeError になっていた）。list は要素を取り出し（範囲外は
   * IndexError、既定値つきは list.pop の引数個数で TypeError）、
   * tuple／str は pop 属性自体が無く AttributeError、set は引数を
   * 取らないため TypeError（3.12.3 実測） */
  if (isList(first)) {
    if (hasDefault) ctx.err('TypeError', 'pop expected at most 1 argument, got 2', '');
    const arr = first.__list;
    const idx = (isNum(key) && !key.f) ? key.v : isBool(key) ? (key.v ? 1 : 0) : null;
    if (idx === null) ctx.err('TypeError', "'" + ctx.typeName(key) + "' object cannot be interpreted as an integer", '');
    if (!arr.length) ctx.err('IndexError', 'pop from empty list', '');
    const j = idx < 0 ? idx + arr.length : idx;
    if (j < 0 || j >= arr.length) ctx.err('IndexError', 'pop index out of range', '');
    return arr.splice(j, 1)[0];
  }
  if (isTuple(first) || typeof first === 'string') {
    ctx.err('AttributeError', "'" + (isTuple(first) ? 'tuple' : 'str') + "' object has no attribute 'pop'", '');
  }
  if (isSet(first)) {
    if (first.__frozenSet) ctx.err('AttributeError', "'frozenset' object has no attribute 'pop'", '');
    ctx.err('TypeError', 'set.pop() takes no arguments (' + (hasDefault ? 2 : 1) + ' given)', '');
  }
  const d = dictOfValue(first);
  if (!d) ctx.err('TypeError', 'ChainMap の先頭のマップからは pop できません', '');
  /* G05-R31-02 是正（バッチ74）：pop 本体の検索は先頭マップの pop
   * （dict.pop 等）の探査そのもの。cmPopCharge が数えたハッシュの
   * メモがあれば、ハッシュを再計算せず探査引き＋削除を行う
   * （dictPopEqPre）。従来の findKey 格納順走査はハッシュの異なる
   * エントリにも __eq__ を呼んでいた（実物では探査が届かない）。
   * popitem 経由（課金なし・メモなし）は従来経路のまま */
  /* バッチ98 A1（F22-G05-03 是正）：格納済み未確定キーと衝突しうる針は
   * 不在で確定しない（ChainMap.pop が maybe 世界を落としていた）。
   * 削除成否が世界依存のため曖昧標識を残す */
  if (ctx.dictKeyRelScan) { const rs98 = ctx.dictKeyRelScan(d, key); if (rs98 && rs98.maybe) { d.__atomAmb = true; return ctx.unk('辞書の値'); } }
  if (ctx.dictPopEqPre && ctx.memoHashOf) {
    const hk = ctx.memoHashOf(key);
    if (typeof hk === 'number') {
      const v = ctx.dictPopEqPre(d, key, hk);
      if (v !== undefined) { /* バッチ102 A1（F26A-FUZZ-E3(f) 是正）：除去したキーが残存キーと衝突しうる形（ChainMap の pop(u) 後の x 等）は、衝突世界では残存キーも一緒に消えているため、部品マップへ曖昧標識を残す（cmLen94 はこの標識で和集合基数を未確定へ倒す） */ if (ctx.elemRelDet && [...d.__dict.values()].some((e) => ctx.elemRelDet(key, e.k) === 'indet')) d.__atomAmb = true; return v; }
      if (hasDefault) return dflt;
      ctx.err('KeyError', ctx.repr('Key not found in the first mapping: ' + ctx.repr(key)), '');
    }
  }
  const pairs = dictPairs(d);
  const i = findKey(ctx, pairs, key);
  if (i < 0) {
    if (hasDefault) return dflt;
    /* CONV-R5-PYENGINE 是正：CPython の KeyError は引数そのものがこの文で、
     * str(e) は引数の repr になる（"Key not found in the first mapping:
     * 'b'" と二重引用符形）。他の KeyError 部位は引数＝キーなので repr(キー)
     * を渡すが、ここでは引数＝文全体なので文の repr を渡す（実 3.12.3 実走）。 */
    ctx.err('KeyError', ctx.repr('Key not found in the first mapping: ' + ctx.repr(key)), '');
  }
  const v = pairs[i][1];
  pairs.splice(i, 1);
  rebuildDict(ctx, d, pairs);
  /* バッチ102 A1（F26A-FUZZ-E3(f) 是正）：同上（findKey 経路） */
  if (ctx.elemRelDet && pairs.some((pr) => ctx.elemRelDet(key, pr[0]) === 'indet')) d.__atomAmb = true;
  return v;
}
/* eq 専用の解決値ペア。def.eq はエンジンの静的 ctx（call が未確定値を
 * 返す）で呼ばれるため、defaultdict 部品の __missing__ は
 * chainGetitemLookup の経路では未確定になる。実物の dict() 化では
 * factory() の値が入り部品へ挿入もされるので、零値が確定しこの
 * モジュールで構築できる組み込み型 factory は零値で解決して挿入まで
 * 再現する。それ以外の factory（ユーザー関数・ラムダ等）は静的 ctx
 * では確定できないため null を返し、eq 側で棄権（NotImplemented 相当）
 * にする。 */
function builtinFactoryZero(f) {
  if (!f) return null;
  const name = f.__type || f.__builtin; // 型値の表現は {__type} と {__builtin} の2通り
  switch (name) {
    case 'int': return I(0);
    case 'float': return F(0);
    case 'bool': return BOOL(false);
    case 'str': return '';
    case 'list': return LIST([]);
    case 'tuple': return TUPLE([]);
    case 'dict': return DICT();
    case 'set': return SET([]);
    default: return null;
  }
}
function chainEqLookup(ctx, maps, key) {
  for (const m of maps) {
    if (m && m.__native === 'collections.ChainMap' && m.data && Array.isArray(m.data.maps)) {
      const r = chainEqLookup(ctx, m.data.maps, key);
      if (r === null) return null;
      if (r.hit) return r;
      continue;
    }
    const d = dictOfValue(m);
    if (!d) continue;
    /* PYENGINE-HASH-R29-01 是正（バッチ72）：eq 専用経路は課金せず
     * 等価キー照合（findKey＝__eq__ 委譲）で引く。従来は dGet
     * （ID 照合／dictGetEq）だったため、カスタム __eq__/__hash__
     * キーが引けず黙って False になっていた。__getitem__ 試行の
     * 課金は eq 側の cmGetitemCost が一元的に担う */
    const pairs = dictPairs(d);
    const hi = findKey(ctx, pairs, key);
    if (hi >= 0) return { hit: true, value: pairs[hi][1] };
    if (m && m.__native === 'collections.Counter') return { hit: true, value: I(0) };
    if (m && m.__native === 'collections.defaultdict' && m.data.factory) {
      const z = builtinFactoryZero(m.data.factory);
      if (z === null) return null;
      dictSet(m.data.dict, key, z);
      return { hit: true, value: z };
    }
  }
  return { hit: false, value: undefined };
}
/* PYENGINE-HASH-R32-05 是正（バッチ75）：eq 演算単位の __eq__
 * ペアメモ。解決経路（chainEqLookup）と試行コスト計算
 * （cmGetitemCost）は同じ「格納キー×解決キー」ペアを再判定し、
 * __eq__ が二重に発火していた（実測：2マップ形で実7／従来8、
 * 3マップ形で実18／従来21）。同一 eq 内では判定結果を共有し
 * 発火を最初の1回に一本化する。コスト判定（影キーの値等価
 * ヒット等）は findKey の意味論をそのまま使う */
const eqPairSerial = new WeakMap();
let eqPairSerialN = 0;
function eqPairCacheKey(a, b) {
  const s = (v) => {
    if (v && typeof v === 'object') { let n = eqPairSerial.get(v); if (n === undefined) { n = ++eqPairSerialN; eqPairSerial.set(v, n); } return 'o' + n; }
    return 'p' + typeof v + ':' + String(v);
  };
  return s(a) + '|' + s(b);
}
function eqCachedCtx(ctx) {
  if (!ctx || (!ctx.eqKey && !ctx.eq)) return ctx;
  const cache = new Map();
  const base = ctx.eqKey || ((a, b) => ctx.eq(a, b));
  return { ...ctx, __eqPairKeys: () => [...cache.keys()], __eqPairResult: (a, b) => cache.get(eqPairCacheKey(a, b)), eqKey: (a, b) => { const k = eqPairCacheKey(a, b); if (cache.has(k)) return cache.get(k); const r = base(a, b) === true; cache.set(k, r); return r; } };
}
/* バッチ76 F1-04 是正：実 CPython の dict 引きは「ハッシュが異なる
 * キー同士では __eq__ を呼ばない」（lookdict のハッシュ先行比較）。
 * 従来の等価キー照合（findKey の格納順走査）はハッシュを無視して
 * 全エントリへ __eq__ を発火させるため、相異ハッシュ形の
 * ChainMap 等値で系統的に過多だった（実測：実 e4／従来 e11）。
 * 関係 dict の格納済みハッシュ（e.h）とメモ済みハッシュで両辺の
 * ハッシュが判明し、かつ異なる場合は __eq__ を呼ばずに不一致を
 * 返す eqKey ラッパーを作る。同一オブジェクトは実物どおり同一性
 * で一致する。ハッシュが判明しないキーは従来の照合へ委ねる */
function eqHashAwareCtx(ctx, vals) {
  if (!ctx || !ctx.eqKey) return ctx;
  const hashes = new Map();
  const scan = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 4) return;
    const d = dictOfValue(v);
    if (d) for (const e of d.__dict.values()) if (typeof e.h === 'number' && !hashes.has(e.k)) hashes.set(e.k, e.h);
    if (v.__native === 'collections.ChainMap' && v.data && Array.isArray(v.data.maps)) for (const m of v.data.maps) scan(m, depth + 1);
    const w = unwrapProxy(v);
    if (w && w !== v) scan(w, depth + 1);
  };
  for (const v of vals) scan(v, 0);
  const hashOf = (v) => {
    if (hashes.has(v)) return hashes.get(v);
    const mh = ctx.memoHashOf ? ctx.memoHashOf(v) : undefined;
    return typeof mh === 'number' ? mh : undefined;
  };
  const baseKey = ctx.eqKey;
  return { ...ctx, eqKey: (a, b) => {
    if (a === b) return true;
    const ha = hashOf(a), hb = hashOf(b);
    if (ha !== undefined && hb !== undefined && ha !== hb) return false;
    return baseKey(a, b);
  } };
}
/* バッチ93（F18-HASH-01 是正）：解決ペア列の等値が False に確定した
 * 場合でも、キー・値に素 UNK を深部に含む対が三値判定で両立するなら
 * 等値は未確定（dictEqPairs は ID／等価キー引きのミスを不一致と読む
 * ため、入力 UNK キーの ChainMap 等値が虚偽 False になっていた） */
function pairsEqIndet93(ctx, sp, op) {
  if (!ctx || !ctx.elemRelDet || !ctx.hasPlainUnkDeep) return false;
  const anyInd = (ps) => ps.some(([k, v]) => ctx.hasPlainUnkDeep(k) || ctx.hasPlainUnkDeep(v));
  if (!anyInd(sp) && !anyInd(op)) return false;
  for (const [k1, v1] of sp) {
    for (const [k2, v2] of op) {
      const kr = ctx.elemRelDet(k1, k2);
      if (kr === 'diff') continue;
      const vr = ctx.elemRelDet(v1, v2);
      if (vr === 'diff') continue;
      if (kr === 'indet' || vr === 'indet') return true;
    }
  }
  return false;
}
function chainEqResolvedPairs(ctx, self, lookupCtx) {
  const pairs = [];
  for (const k of chainKeyOrder(ctx, self)) {
    /* PYENGINE-HASH-R32-05 是正（バッチ75）：__getitem__ 解決の
     * 走査だけはコスト計算とペアメモを共有する（chainKeyOrder の
     * 重複排除は実物でも別の反復パスであり、発火を共有しない） */
    const r = chainEqLookup(lookupCtx || ctx, self.data.maps, k);
    if (r === null || !r.hit) return null;
    pairs.push([k, r.value]);
  }
  return pairs;
}
/* PYENGINE-HASH-R30-05 是正（バッチ73）：dict 化の挿入探査だけを
 * 再現する（一時 dict へ格納済みハッシュ引き継ぎで挿入し、結果は
 * 捨てる）。実 CPython の ChainMap.__iter__ は dict.fromkeys 化と
 * マージ（d |= mapping）の2回の重複排除パスを持ち、Mapping.__eq__
 * や dict() 変換では dict への挿入探査も発生するが、従来の解決
 * 経路（findKey の格納順走査）は1パス分しか __eq__ を発火させず、
 * 衝突時に系統的に過少だった。__hash__ の課金は対象外（cmEqSelf
 * Charge／消費側係数が別に担う） */
function dictInsertWalkEq(ctx, pairs) {
  if (!ctx || !ctx.dictSetEqPre) return;
  const tmp = DICT();
  /* バッチ76 F1-04 是正：hkPre=null はエンジン側でハッシュ無視の
   * 全走査になり、相異ハッシュのキー同士でも __eq__ が発火して
   * いた。メモ済みハッシュがあれば引き継いで探査路へ載せる
   * （__hash__ の追加発火はない） */
  for (const [k, v] of pairs) { const hk = ctx.memoHashOf ? ctx.memoHashOf(k) : undefined; ctx.dictSetEqPre(tmp, k, v, typeof hk === 'number' ? hk : null); }
}
/* バッチ76 F1-04 是正：ChainMap.__iter__ は実 CPython ではマップ
 * ごとに dict.fromkeys 化する第1パスを持ち、衝突キー同士の挿入
 * 探査がマップ単位で発火する（実測：影キー形の (m2.1, m2.2) は
 * fromkeys パスとマージ パスで別々に発火する）。eq の合成では
 * 解決済みペアの挿入歩行（dictInsertWalkEq）しか無かったため、
 * マップごとの fromkeys 歩行をここで足す */
function dictFromkeysWalksEq(ctx, cmVal) {
  if (!ctx || !ctx.dictSetEqPre || !cmVal || !cmVal.data || !Array.isArray(cmVal.data.maps)) return;
  for (const m of cmVal.data.maps) {
    const d = dictOfValue(m); if (!d) continue;
    /* 挿入ハッシュは供給源エントリの格納済みハッシュ（e.h）を
     * 引き継ぐ（メモに無い影キーでも __hash__ を発火させない。
     * dictInsertWalkEq のメモ引き継ぎだけだと、tmp 側エントリの
     * e.h 未設定を埋める fallback が __hash__ を呼んでしまう） */
    const tmp = DICT();
    for (const e of d.__dict.values()) ctx.dictSetEqPre(tmp, e.k, e.v, typeof e.h === 'number' ? e.h : null);
  }
}
/* PYENGINE-HASH-R29-01 是正（バッチ72）：Mapping.__eq__ は
 * dict(self.items()) == dict(other.items()) の合成のため、eq の
 * __hash__ 回数は items() 変換のコストになる（実 CPython 3.12.3
 * 実測：ChainMap 側は反復（fromkeys）＋__getitem__ 解決＋挿入、
 * 相手側は種別ごとの items() 変換＋挿入。OrderedDict／UserDict
 * 相手はキーごとに3回、dict 系・proxy 相手は挿入の1回）。
 * seq 構成マップの反復分は chainKeyOrder が数えるため skipSeq */
function cmEqSelfCharge(ctx, cmVal, pairs, dedupPairKeys, rawEqKey) {
  if (!ctx || !ctx.needHashKey) return;
  cmFromkeysCharge(ctx, cmVal, true);
  for (const [k] of pairs) {
    const c = cmGetitemCost(ctx, cmVal.data.maps, k, dedupPairKeys, rawEqKey);
    for (let q = 0; q < c.cost; q++) hashOnce(ctx, k);
    hashOnce(ctx, k);
  }
}
function eqOtherItemsCharge(ctx, other, op) {
  if (!ctx || !ctx.needHashKey) return;
  const wO = other && other.__native === 'types.MappingProxyType' ? unwrapProxy(other) : other;
  const per = (wO && (wO.__native === 'collections.OrderedDict' || wO.__native === 'collections.UserDict')) ? 3 : 1;
  for (const [k] of op) for (let q = 0; q < per; q++) hashOnce(ctx, k);
}
/* バッチ76 F1-04 残差是正（fin-py-2）：Mapping.__eq__ は
 * dict(self.items()) == dict(other.items()) の合成であり、実物は
 * フェーズごとに __eq__ を独立に発火し、探査歩行はエントリを
 * 再訪問するたびに発火する。アプリ側の合成（線形走査＋eq ペア
 * メモ）は各順序ペアを最大1回しか発火させないため、再訪問の
 * 多い形（マップ数が増えるほど）で系統的に過少になる（実測：
 * 1キー×Kマップ・影なし vs dict で K=4 −2／K=5 −4／K=6 −6、
 * vs ChainMap で K=4 −3／K=5 −6／K=6 −9）。dict 構築の挿入
 * フェーズと fromkeys フェーズは既存の計数と正確に相殺する
 * ため、不足するのは (A) __iter__ マージ歩行 vs chainKeyOrder
 * の重複排除走査、(B) __getitem__ 解決歩行 vs chainEqLookup の
 * findKey 走査、(C) 最終比較の歩行 vs dictEqPairs の findKey
 * 走査、の3フェーズ。ここでは実物の dict 探査テーブルを再現
 * して各順序ペアの実発火回数を台帳化し、アプリ側の発火回数
 * （ペアメモの確定分＋cmGetitemCost の再発火分）との差分だけを
 * rawEqKey で追加発火させる。台帳の再現に必要な前提（全マップ
 * が dict 裏付け、関係キーのハッシュが判明）が崩れる形では
 * 何もしない（従来計数へフォールバック）。計数補正の内部失敗
 * で評価自体を壊さないよう全体を try/catch で包む */
function cmSupValEqApprox(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a.__num && b.__num) return a.v === b.v;
  if (a.__bool && b.__bool) return a.v === b.v;
  return true;
}
const cmSupHashBig = (h) => {
  let x = BigInt(Math.trunc(h)) & ((1n << 64n) - 1n);
  if (x === (1n << 64n) - 1n) x -= 1n;
  return x;
};
function cmSupSteps(hBig, size) {
  const mask = BigInt(size - 1);
  const seq = [];
  let i = hBig & mask;
  let pert = hBig;
  for (let n = 0; n < size * 4 + 32; n++) {
    seq.push(Number(i));
    pert >>= 5n;
    i = (i * 5n + pert + 1n) & mask;
  }
  return seq;
}
function cmSupNewTable() { return { size: 8, entries: [], slots: new Map() }; }
function cmSupPlace(tab, entry) {
  for (const s of cmSupSteps(entry.h, tab.size)) {
    if (!tab.slots.has(s)) { tab.slots.set(s, entry); tab.entries.push(entry); return; }
  }
}
function cmSupInsert(tab, k, hBig, v) {
  const ei = tab.entries.length;
  if (ei >= Math.floor((2 * tab.size) / 3)) {
    let ns = 8; while (ns < ei * 3) ns *= 2;
    const old = tab.entries.slice();
    tab.size = ns; tab.slots = new Map(); tab.entries = [];
    for (const e of old) cmSupPlace(tab, e);
  }
  cmSupPlace(tab, { k, h: hBig, v });
}
function cmSupBuild(list) {
  const t = cmSupNewTable();
  for (const [k, h, v] of list) cmSupInsert(t, k, h, v);
  return t;
}
function cmSupWalk(tab, needle, hBig, det) {
  const visits = new Map();
  for (const s of cmSupSteps(hBig, tab.size)) {
    const e = tab.slots.get(s);
    if (!e) return { hit: false, entry: null, visits };
    if (e.k === needle) return { hit: true, entry: e, visits };
    visits.set(e.k, (visits.get(e.k) || 0) + 1);
    if (det(e.k, needle)) return { hit: true, entry: e, visits };
  }
  return { hit: false, entry: null, visits };
}
function cmEqCountSupplement(ctx, hctx, ectx, self, other, sp, op, dedupPairKeys, result) {
  try { cmEqCountSupplementImpl(ctx, hctx, ectx, self, other, sp, op, dedupPairKeys, result); }
  catch (_) { /* 計数補正の失敗で評価自体を壊さない */ }
}
function cmEqCountSupplementImpl(ctx, hctx, ectx, self, other, sp, op, dedupPairKeys, result) {
  if (!ctx || !hctx || !ectx || !ectx.__eqPairResult || !ectx.__eqPairKeys) return;
  if (!Array.isArray(sp) || !Array.isArray(op)) return;
  const flatMaps = (cmVal) => {
    const out = [];
    for (const m of cmVal.data.maps) {
      const d = dictOfValue(m);
      if (d) { out.push(d); continue; }
      if (m && m.__native === 'collections.ChainMap' && m.data && Array.isArray(m.data.maps)) {
        const sub = flatMaps(m); if (!sub) return null; out.push(...sub); continue;
      }
      return null;
    }
    return out;
  };
  if (!self || self.__native !== 'collections.ChainMap' || !self.data || !Array.isArray(self.data.maps)) return;
  const selfMaps = flatMaps(self); if (!selfMaps) return;
  const otherIsCM = !!(other && other.__native === 'collections.ChainMap' && other.data && Array.isArray(other.data.maps));
  let otherMaps = null;
  let otherDict = null;
  if (otherIsCM) { otherMaps = flatMaps(other); if (!otherMaps) return; }
  else { otherDict = dictOfValue(other); if (!otherDict) return; }
  const hashes = new Map();
  const scanH = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 4) return;
    const d = dictOfValue(v);
    if (d) for (const e of d.__dict.values()) if (typeof e.h === 'number' && !hashes.has(e.k)) hashes.set(e.k, e.h);
    if (v.__native === 'collections.ChainMap' && v.data && Array.isArray(v.data.maps)) for (const m of v.data.maps) scanH(m, depth + 1);
    const w = unwrapProxy(v);
    if (w && w !== v) scanH(w, depth + 1);
  };
  scanH(self, 0); scanH(other, 0);
  const hashOf = (k) => {
    if (hashes.has(k)) return hashes.get(k);
    const mh = ctx.memoHashOf ? ctx.memoHashOf(k) : undefined;
    return typeof mh === 'number' ? mh : undefined;
  };
  const allDicts = otherMaps ? [...selfMaps, ...otherMaps] : [...selfMaps, otherDict];
  for (const d of allDicts) for (const e of d.__dict.values()) if (hashOf(e.k) === undefined) return;
  for (const [k] of sp) if (hashOf(k) === undefined) return;
  for (const [k] of op) if (hashOf(k) === undefined) return;
  const H = (k) => cmSupHashBig(hashOf(k));
  const led = new Map();
  const ent = (a, b) => {
    const pk = eqPairCacheKey(a, b);
    let e = led.get(pk);
    if (!e) { e = { a, b, real: 0, app: 0 }; led.set(pk, e); }
    else if (e.a === null && a !== null) { e.a = a; e.b = b; }
    return e;
  };
  for (const pk of ectx.__eqPairKeys()) led.set(pk, { a: null, b: null, real: 0, app: 1 });
  const det = (a, b) => {
    if (a === b) return true;
    if (ectx.__eqPairResult(a, b) === undefined) ent(a, b).app += 1;
    return hctx.eqKey(a, b) === true;
  };
  const detVal = (a, b) => a === b || ectx.__eqPairResult(a, b) === true;
  const addVisits = (visits, needle) => { for (const [ek, c] of visits) ent(ek, needle).real += c; };
  /* cmGetitemCost が dedupPairKeys 条件で再発火させた分はアプリ側
   * 発火として台帳に計上する（再発火の対象・回数はその実装の
   * 規則どおりに再現する） */
  if (dedupPairKeys) {
    const refireScan = (maps, pairs) => {
      for (const [k] of pairs) {
        for (const d of maps) {
          const pairsC = dictPairs(d);
          let idx = -1;
          for (let j = 0; j < pairsC.length; j++) { if (detVal(pairsC[j][0], k)) { idx = j; break; } }
          if (idx >= 0) {
            for (let j = 0; j < idx; j++) if (dedupPairKeys.has(eqPairCacheKey(pairsC[j][0], k))) ent(pairsC[j][0], k).app += 1;
            break;
          }
        }
      }
    };
    refireScan(selfMaps, sp);
    if (otherMaps) refireScan(otherMaps, op);
  }
  /* 実物フェーズ：__iter__ のマージ歩行＋__getitem__ 解決歩行 */
  const sidePhases = (maps) => {
    const merged = cmSupNewTable();
    for (let mi = maps.length - 1; mi >= 0; mi--) {
      for (const e of maps[mi].__dict.values()) {
        const w = cmSupWalk(merged, e.k, H(e.k), det);
        addVisits(w.visits, e.k);
        if (!w.hit) cmSupInsert(merged, e.k, H(e.k));
      }
    }
    const mapTables = maps.map((d) => cmSupBuild([...d.__dict.values()].map((e) => [e.k, H(e.k)])));
    for (const dk of merged.entries) {
      for (const mt of mapTables) {
        const w = cmSupWalk(mt, dk.k, dk.h, det);
        addVisits(w.visits, dk.k);
        if (w.hit) break;
      }
    }
  };
  sidePhases(selfMaps);
  if (otherMaps) sidePhases(otherMaps);
  /* 実物フェーズ：最終比較（dict_richcompare の右 dict 歩行。
   * 長さが異なれば実物は歩行せず即 False） */
  if (sp.length === op.length) {
    const rt2 = cmSupBuild(op.map(([k, v]) => [k, H(k), v]));
    for (const [k, v] of sp) {
      const w = cmSupWalk(rt2, k, H(k), det);
      addVisits(w.visits, k);
      if (!w.hit) break;
      if (result !== true && !cmSupValEqApprox(v, w.entry ? w.entry.v : undefined)) break;
    }
  }
  /* 差分だけを実発火させる */
  const rawEqKey = eqHashAwareCtx(ctx, [self, other]).eqKey;
  if (typeof rawEqKey !== 'function') return;
  for (const e of led.values()) {
    const delta = e.real - e.app;
    if (delta > 0 && e.a !== null && e.a !== undefined) for (let i = 0; i < delta; i++) rawEqKey(e.a, e.b);
  }
}
function chainMergedPairs(ctx, self) {
  const out = [];
  for (let mi = self.data.maps.length - 1; mi >= 0; mi--) {
    const pairs = pairsOfValue(self.data.maps[mi]) || [];
    for (const [k] of pairs) {
      const i = findKey(ctx, out, k);
      if (i < 0) {
        const r = chainGetitemLookup(ctx, self.data.maps, k);
        out.push([k, r.hit ? r.value : undefined]);
      }
    }
  }
  return out;
}
const ChainMapDef = {
  typeName: 'ChainMap',
  /* PYENGINE-R27-01 是正（バッチ70）：実 CPython の ChainMap.__ior__
   * は self.maps[0].update(other)（dict.update そのもの）。
   * エンジンの dictUpdateInto で先頭マップへ取り込む */
  inplaceBinop: (ctx, self, op, other) => {
    if (op !== '|' || !ctx.dictUpdateInto || isUnk(other)) return ctx.NOT_HANDLED;
    const d0 = dictOfValue(self.data.maps[0]);
    if (!d0) return ctx.NOT_HANDLED;
    ctx.dictUpdateInto(d0, other);
    return true;
  },
  parents: ['collections.abc.MutableMapping'],
  construct: (ctx, args, kwargs) => {
    if (kwargs && Object.keys(kwargs).length) ctx.err('TypeError', 'ChainMap() にキーワード引数はありません', '');
    /* XFUNC-CFN-F3-03 是正（バッチ78）：pick キーを含む dict リテラルは
     * 実 dict を __relayDict 注記として保持する未確定値になる。その
     * まま maps へ入れると、ChainMap の全経路（chainLookup／
     * chainGetitemLookup／chainKeyOrder／del／update／pop）が
     * dictOfValue で内包 dict を掴めず、pick キーが全面未到達になって
     * いた（get／in の見落とし、len 0、del の虚偽 KeyError、update／
     * pop の誤停止）。実 CPython では ChainMap は渡された dict その
     * ものを保持するため、保持 dict へ読み替える（後段の d 側の変更も
     * 同じ実 dict を共有するため実物の別名意味論と一致する） */
    /* バッチ97（F21-HC-1 是正）：__cwDicts 担体（pv キーの setitem で
     * 世界別 dict 化した dict）も保持 dict へ読み替える。従来は担体が
     * そのまま maps へ入り dictOfValue で掴めず空マップ化していた
     * （P-A9e の虚偽 KeyError の根）。世界 dict のエントリを同一性
     * 統合したスナップショット dict として取り込む */
    const unwrap97 = (a) => {
      if (a && a.__unk && a.__cwDicts && Array.isArray(a.__cwDicts.dicts)) {
        const nd = DICT();
        for (const dd of a.__cwDicts.dicts) { if (!dd || !dd.__dict) continue; for (const e of dd.__dict.values()) dSetIndet94(ctx, nd, e.k, e.v); }
        /* バッチ99 A1i（F23-PYOWNER-02 是正）：世界 dict の要素数が
         * 世界ごとに異なる形（pv キーが一部の世界でのみ既存キーへ
         * 重なる形）は、同一性統合したスナップショットでは基数が
         * 世界依存であることが落ちる（最大世界で誤確定していた）。
         * __atomAmb を立てて基数消費者（cmLen94 等）を未確定へ倒す。
         * 世界数が一様な担体（setitem 構築等）は従来どおり */
        { const szs99i = a.__cwDicts.dicts.map((dd) => (dd && dd.__dict) ? dd.__dict.size : -1); if (szs99i.length > 1 && !szs99i.every((z) => z === szs99i[0])) nd.__atomAmb = true; }
        return nd;
      }
      return (a && a.__unk && a.__relayDict) ? a.__relayDict : (a && a.__unk && a.__unkDictSnapshot) ? a.__unkDictSnapshot : a;
    };
    const maps = args.length ? args.map(unwrap97) : [DICT()]; /* バッチ93（F18-HASH-01 是正）：素 UNK キー dict のスナップショット注記も __relayDict と同じく実 dict へ読み替える（従来は未確定値のまま maps へ入り空マップ化し、キー側の所属・get・等値が全面誤確定していた） */
    return ctx.native('collections.ChainMap', { maps });
  },
  classMethods: {
    /* PYREF-B-R24-03 是正（バッチ67）：ChainMap.fromkeys の欠落を解消 */
    fromkeys: (ctx, args, kwargs) => {
      /* PYREF-B-R25-03 是正（バッチ68）：ChainMap.fromkeys は iterable=
       * のみ受理する（value= は実物も TypeError） */
      const bound = bindKw(ctx, args, kwargs, ['iterable'], 'fromkeys');
      arity(ctx, bound, 1, 2, 'fromkeys');
      /* PYENGINE-R27-05 是正（バッチ70）：fromkeysImpl と同じく
       * set／frozenset 供給源を受理する */
      let items = isSet(bound[0]) ? bound[0].__set.slice() : toArray(ctx, bound[0], 'fromkeys');
      /* XFUNC-CFN-R27-05 是正（バッチ70）：fromkeysImpl と同じく中継源の要素列を取り出す（入口間の非対称の解消） */
      if (items === null && bound[0] && Array.isArray(bound[0].__relayElems)) items = bound[0].__relayElems.slice();
      if (items === null) return ctx.unk('fromkeys の結果');
      const val = bound.length === 2 ? bound[1] : NONE;
      const d = DICT();
      /* XFUNC-CFN-R26-03／PYENGINE-R26-01 統合調整（バッチ69）：OrderedDict
       * 供給源のキー反復1回は toArray 経由の PYENGINE iterable() ラッパーが
       * 既に課金するため、明示計数は二重計上になるので置かない
       * （fromkeysImpl と同じ） */
      /* PYENGINE-R27-01 是正（バッチ70）：実 CPython の
       * ChainMap.fromkeys は dict.fromkeys への委譲であり、平 dict／
       * set／frozenset 供給源では格納済みハッシュが再利用され
       * __hash__ を呼ばない（エンジン側 dict.fromkeys と同じ規則。
       * 従来はキーごとに代入1回を数えていた） */
      const fromSet = isSet(bound[0]) || (isDict(bound[0]) && !bound[0].__instance && !bound[0].__ucls);
      for (const k of items) {
        if (fromSet && ctx.dictSetEq) { const hk = ctx.memoHashOf ? ctx.memoHashOf(k) : undefined; if (!ctx.dictSetEq(d, k, val, hk !== undefined ? hk : null)) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(k) + '）', ''); }
        else if (!dSet(ctx, d, k, val)) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(k) + '）', '');
      }
      return ctx.native('collections.ChainMap', { maps: [d] });
    },
  },
  methods: {
    new_child: (ctx, self, args, kwargs) => {
      arity(ctx, args, 0, 1, 'new_child');
      let m = args.length === 1 ? args[0] : undefined;
      /* PYREF-B-R24-05 是正（バッチ67）：m= キーワードは子マップその
       * もの。従来はキーワード引数辞書をマージして子マップ化する誤
       * 束縛で、ChainMap({'m': {...}}, ...) という誤値を返していた */
      /* PYREF-B-R25-04／PYENGINE-R25-03 是正（バッチ68）：実 CPython の
       * new_child(m=None, **kwargs) は、m 以外のキーワードを子マップの
       * 項目として取り込む（m 提供時は m へ更新）。バッチ67是正が
       * m= 以外を一律 TypeError にしたのは行き過ぎだった。また
       * new_child(None) は空マップ扱い（None をマップとして保持しない） */
      const extra = {};
      { const ks = Object.keys(kwargs || {}); for (const k of ks) { if (k === 'm') { if (args.length === 1) ctx.err('TypeError', 'new_child() の引数「m」に値が2つ渡されています', ''); m = kwargs.m; } else extra[k] = kwargs[k]; } }
      if (m === undefined || m === null || isNone(m)) m = DICT();
      /* XFUNC-CFN-F3-03 是正（バッチ78）：construct と同じく、pick キー
       * dict リテラル（__relayDict 保持値）は保持 dict へ読み替える */
      if (m && m.__unk && m.__relayDict) m = m.__relayDict;
      /* バッチ99 A1（CP0-2／F23-PYC-03 是正）：スナップショット保持 dict
       * （素 UNK キーのリテラル等）も保持 dict へ読み替える。従来は
       * 未確定値のまま maps へ入り、dictOfValue が引けず子マップの
       * エントリが走査対象外になって getitem の成功世界が消えていた */
      if (m && m.__unk && m.__unkDictSnapshot) m = m.__unkDictSnapshot;
      if (Object.keys(extra).length) {
        const md = dictOfValue(m);
        if (md) { const nd = dTransfer(md); for (const k of Object.keys(extra)) dSet(ctx, nd, k, extra[k]); m = nd; }
        else { const pairs = pairsOfValue(m, ctx); if (pairs) { const nd = DICT(); for (const [k, v] of pairs) dSet(ctx, nd, k, v); for (const k of Object.keys(extra)) dSet(ctx, nd, k, extra[k]); m = nd; } }
      }
      return ctx.native('collections.ChainMap', { maps: [m, ...self.data.maps] });
    },
    get: (ctx, self, args, kwargs) => {
      /* PYREF-B-R25-02 是正（バッチ68）：ChainMap.get は key= も受理する */
      if (kwargs && 'key' in kwargs) { if (args.length >= 1) ctx.err('TypeError', 'get() の引数「key」に値が2つ渡されています', ''); args = [kwargs.key, ...args]; kwargs = { ...kwargs }; delete kwargs.key; }
      arity(ctx, args, 1, 2, 'get');
      /* PYREF-B-R24-04 是正（バッチ67）：ChainMap.get は MutableMapping
       * 由来で default= を受理する */
      let has = args.length === 2; let dflt = has ? args[1] : undefined;
      { const ks = Object.keys(kwargs || {}); if (ks.length) { if (ks.length === 1 && ks[0] === 'default') { if (has) ctx.err('TypeError', 'get() の引数「default」に値が2つ渡されています', ''); dflt = kwargs.default; has = true; } else noKwargs(ctx, kwargs, 'get'); } }
      // 実 CPython の ChainMap.get は self[key] if key in self else default。
      // 存在（格納済み）で門をかけ、値は __getitem__ 意味論で解決する。
      // どこにも無いキーは __missing__ を発火させず既定値を返す。
      const lk93 = chainLookup(ctx, self, args[0]);
      if (lk93 === CHAIN_INDET93 || lk93 === CHAIN_EXISTS94) { /* バッチ98 A1（F22-HK-02 是正）：成否が単一素 UNK 原子へ帰着する形は帰着条件つき分岐で値／既定値へ振り分ける（{frozenset({u}): 1} への get の複合形が標識と独立に分岐していた）。確定ヒットがある形（遮蔽）は atomForkGet98 側の 'same' ガードで対象外になる */ if (ctx.atomGetFork98) { const pairs98 = []; for (const m98 of self.data.maps) { const ps98 = pairsOfValue(m98); if (ps98) for (const pr98 of ps98) pairs98.push(pr98); } const fg98 = ctx.atomGetFork98(pairs98, args[0], has ? dflt : NONE); if (fg98 !== undefined) return fg98; } return ctx.unk('辞書の値'); } /* バッチ93（F18-HASH-01 是正）：未確定キーとの対が残る場合は既定値で確定しない／バッチ94：遮蔽で値が未確定の場合も同じ */
      if (lk93 === undefined) return has ? dflt : NONE;
      const r = chainGetitemLookup(ctx, self.data.maps, args[0]);
      return r.hit ? r.value : (has ? dflt : NONE);
    },
    /* PYREF-B-R24-03 是正（バッチ67）：ChainMap.copy の欠落を解消
     * （実 CPython は先頭マップのコピー＋残りの共有で ChainMap を返す） */
    copy: (ctx, self, args, kwargs) => {
      noArgs(ctx, args, kwargs, 'copy');
      const m0 = self.data.maps[0];
      const first = isDict(m0) ? dTransfer(m0) : m0;
      return ctx.native('collections.ChainMap', { maps: [first, ...self.data.maps.slice(1)] });
    },
    /* バッチ77（pyhash-residual R-1 是正）：実 CPython の keys() は
     * KeysView を返すだけで反復コストは発生しない（遅延）。従来は
     * chainKeyOrder＋dictFromPairs の歩行を生成時点で前倒し課金して
     * おり、ビュー演算・比較・len の消費側計数と二重計上／ずれの
     * 温床だった。生成は無課金の遅延ビュー（__cmLazy）にし、要素の
     * 実体化と課金はエンジン側の消費経路（materializeCmView／
     * Set ABC シミュレータ）が消費の形ごとに担う */
    keys: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'keys'); const r = VIEW(DICT(), 'keys', 'KeysView', 'KeysView(' + ctx.repr(self) + ')'); r.__viewKind = 'keys'; r.__viewOwner = 'collections.ChainMap'; r.__viewSrc = self; r.__viewMapCount = self.data.maps.length; r.__cmLazy = true; return r; },
    /* PYENGINE-R26-01 是正（バッチ69）：ChainMap の items／values 反復は __getitem__ の探索（先頭から何段目のマップで見つかるか）だけ __hash__ を呼ぶ。キーごとの探索深さを注記する */
    /* バッチ78（GF3-G04-02／HASH-FUNC F3-04(b) 是正）：values() も
     * keys()／items() と同じく遅延ビュー化する。従来は生成時に
     * chainViewPairs で解決を前倒ししていたため、(1) ビューが生成
     * 時点で凍結し後段の変更を反映しない、(2) 集合演算が TypeError
     * で停止する形でも停止前に __missing__ 挿入が起きる、の二重の
     * 乖離があった。実体化と解決はエンジン側が消費時に担う。
     * 統合裁定（バッチ78統括）：pyhash-count の所有者注記（__viewKind／
     * __viewOwner／__viewSrc）は遅延形にも同一に付くため、長さヒント
     * 課金（chargeLenHint）の ChainMap 由来判定はそのまま機能する。
     * 生成時課金（__iterCosts）は遅延化で消費時課金へ移る */
    values: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'values'); const r = VIEW(DICT(), 'values', 'ValuesView', 'ValuesView(' + ctx.repr(self) + ')'); r.__viewKind = 'values'; r.__viewOwner = 'collections.ChainMap'; r.__viewSrc = self; r.__viewMapCount = self.data.maps.length; r.__cmLazy = true; return r; },
    /* PYENGINE-HASH-R28-06 是正（バッチ71）：items() にビュー同定と
     * キーごとの探索深さ・マップ段数を注記する（集合代数の解決
     * コスト計算にエンジン側が使う） */
    /* バッチ77（pyhash-residual R-1 是正）：items() も keys() と同じく
     * 遅延ビュー化する（従来は chainViewPairs の解決歩行を生成時に
     * 前倒し課金していた）。実体化はエンジン側が担う */
    items: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'items'); const r = VIEW(DICT(), 'items', 'ItemsView', 'ItemsView(' + ctx.repr(self) + ')'); r.__viewKind = 'items'; r.__viewOwner = 'collections.ChainMap'; r.__viewSrc = self; r.__viewMapCount = self.data.maps.length; r.__cmLazy = true; return r; },
    /* 統合バッチ46 裁定(B)：pop／setdefault は実 CPython に存在するのに
     * 未実装で AttributeError（虚偽の不在）になっていたため実装する。 */
    pop: (ctx, self, args, kwargs) => {
      /* PYREF-B-R25-02 是正（バッチ68）：ChainMap.pop は key= を受理する
       * （default= は実物も TypeError） */
      { const bound = bindKw(ctx, args, kwargs || {}, ['key'], 'pop'); args = bound; }
      arity(ctx, args, 1, 2, 'pop');
      cmPopCharge(ctx, self, args[0]);
      return chainMapPop(ctx, self, args[0], args.length === 2, args[1]);
    },
    setdefault: (ctx, self, args, kwargs) => {
      /* PYREF-B-R25-02 是正（バッチ68）：ChainMap.setdefault は key= も受理する */
      if (kwargs && 'key' in kwargs) { if (args.length >= 1) ctx.err('TypeError', 'setdefault() の引数「key」に値が2つ渡されています', ''); args = [kwargs.key, ...args]; kwargs = { ...kwargs }; delete kwargs.key; }
      arity(ctx, args, 1, 2, 'setdefault');
      /* PYREF-B-R24-04 是正（バッチ67）：ChainMap.setdefault も
       * MutableMapping 由来で default= を受理する */
      let has = args.length === 2; let dflt = has ? args[1] : undefined;
      { const ks = Object.keys(kwargs || {}); if (ks.length) { if (ks.length === 1 && ks[0] === 'default') { if (has) ctx.err('TypeError', 'setdefault() の引数「default」に値が2つ渡されています', ''); dflt = kwargs.default; has = true; } else noKwargs(ctx, kwargs, 'setdefault'); } }
      /* 実 CPython の ChainMap.setdefault は MutableMapping の実装で、
       * self[key]（__getitem__ 意味論）を試し、KeyError のときだけ
       * self[key] = default（maps[0] への代入）を行う。部品の
       * __missing__（Counter の 0、defaultdict の生成＋挿入）が効く。 */
      const r = chainGetitemLookup(ctx, self.data.maps, args[0]);
      if (r.hit) return r.value;
      /* バッチ94（F19-G04-01 是正）：遮蔽が未確定の場合は既定値を
       * 挿入せず未確定値を返す（キーが先行マップに存在しうる） */
      if (r.indet) { /* バッチ98 A1（F22-CAR-02 是正）：挿入しないままだと後続の len／refeed が「挿入されなかった世界」で確定してしまう。存在しうる世界では maps[0] へ同一性格納され、存在する世界では既存エントリが残るため、同一性エントリとして格納した上で戻り値だけ未確定へ倒す（後続の三値消費者が両世界を保持する） */ const d98 = dictOfValue(self.data.maps[0]); if (d98) dSetIndet94(ctx, d98, args[0], has ? dflt : NONE); return ctx.unk('辞書の値'); }
      const dv = has ? dflt : NONE;
      const d = dictOfValue(self.data.maps[0]);
      if (!d) ctx.err('TypeError', 'ChainMap の先頭のマップには代入できません', '');
      if (dSetIndet94(ctx, d, args[0], dv) === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(args[0]) + '）', ''); /* バッチ96（F20-DEL-02 是正）：setitem と同じく未確定キーは同一性格納へ落とす（従来は平 dictSet で虚偽 TypeError になっていた） */
      return dv;
    },
    /* PYENGINE-R21-04 是正（バッチ64）：ChainMap の update／popitem／
     * clear が欠落し虚偽 AttributeError になっていた。実 CPython では
     * update は MutableMapping（maps[0] への代入）、clear は maps[0]
     * の clear、popitem は maps[0].popitem()（末尾取り。バッチ65で
     * PYREF-B-R22-01 として是正）で存在する。 */
    update: (ctx, self, args, kwargs) => {
      if (args.length > 1) ctx.err('TypeError', 'update() の引数は最大で1つです', '');
      const m0 = self.data.maps[0];
      const d = dictOfValue(m0);
      /* PYENGINE-HASH-R29-07 是正（バッチ72）：実 CPython の
       * MutableMapping.update は self[key] = value の代入で取り込む
       * ため、先頭マップが list のときは添字代入の意味論（既存
       * インデックスは成功、範囲外は IndexError、非整数キーは
       * TypeError）になる。従来は dict を内包しない先頭マップを
       * 一律に虚偽の TypeError で止めていた。setitem へ委譲する */
      if (!d && isList(m0)) {
        const applyPair = (k, v) => { ChainMapDef.setitem(ctx, self, k, v); };
        if (args.length === 1) {
          const src = args[0];
          const pairs = pairsOfValue(src, ctx);
          if (pairs) { for (const [k, v] of pairs) applyPair(k, v); }
          else {
            const items = toArray(ctx, src, 'update');
            if (items === null) return ctx.unk('update の結果');
            for (const it of items) {
              const kv = toArray(ctx, it, 'update');
              if (kv === null) return ctx.unk('update の結果');
              if (kv.length !== 2) ctx.err('ValueError', 'update() の要素はキーと値のペア（2要素）でなければなりません', '');
              applyPair(kv[0], kv[1]);
            }
          }
        }
        for (const k of Object.keys(kwargs || {})) applyPair(k, kwargs[k]);
        return NONE;
      }
      if (!d) ctx.err('TypeError', 'ChainMap の先頭のマップには代入できません', '');
      /* PYENGINE-R27-01 是正（バッチ70）：実 CPython の
       * ChainMap.update は MutableMapping.update（keys()＋
       * __getitem__＋maps[0] への代入）で、一時 dict を経由しない。
       * 従来は initDict の一時 dict 経由で供給源種別ごとの課金が
       * 二重になっていた（OrderedDict／UserDict／ChainMap／組リスト
       * 供給源でキーごとに実物より1回多い）。dictCommonMethods の
       * update と同じ供給源種別モデルで maps[0] へ直接取り込む */
      if (args.length === 1) {
        const src = args[0];
        if (src && src.__unk && src.__cwDicts) { poisonNative94(self); return NONE; } /* バッチ97（F21-G05-02 是正）：dictCommonMethods.update と同じく世界別担体の供給源は所有者全体を未確定化する */
        const pairs = pairsOfValue(src, ctx) || (src && src.__unk && src.__relayDict ? dictPairs(src.__relayDict) : null) || (src && src.__unk && src.__unkDictSnapshot ? dictPairs(src.__unkDictSnapshot) : null); /* バッチ97（F21-PYDEL-01／G05-02 是正）：dictCommonMethods.update と同じくスナップショット保持 dict／中継 dict の供給源も組列として取り込む（従来は pairs が取れず無言で落ちて全要素が喪失していた） */
        if (pairs) {
          /* ChainMap 供給源は pairsOfValue 側で統合＋引きの分を
           * 数えているため、代入は格納済みハッシュ引き継ぎの転写
           * （0回）にする。等価キーの重複排除は dictSetEq 側で行う */
          /* PYENGINE-HASH-R28-01 是正（バッチ71）：ChainMap.update
           * （MutableMapping.update）も代入1回/キーで数える */
          if (isChainSrc(src)) { for (const [k, v] of pairs) dSet(ctx, d, k, v); }
          else if (isProtoMapSrc(src)) { for (const [k, v] of pairs) { hashOnce(ctx, k); hashOnce(ctx, k); dSet(ctx, d, k, v); } }
          /* XFUNC-CFN-F3-03 是正の補完（バッチ78）：pick キーを含む
           * dict リテラル／内包供給源は __relayDict 保持の未確定値で
           * 届く。実 CPython の MutableMapping.update は dict 供給源でも
           * keys()＋__getitem__（1回）＋代入（1回）で取り込むため、
           * 保持 dict 供給源も実 dict と同じ枝で数える。従来は末尾の
           * 無課金転写へ落ち、__getitem__ 分が1回少なく数えられていた
           * （B508／C208：実3／従来2） */
          else if (isDict(src) || dictOfValue(src) || (src && src.__instance) || (src && src.__unk && src.__relayDict)) { for (const [k, v] of pairs) { hashOnce(ctx, k); if (!dSet(ctx, d, k, v) && dSetIndet94(ctx, d, k, v) === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(k) + '）', ''); } }
          else for (const [k, v] of pairs) { if (!dSet(ctx, d, k, v) && dSetIndet94(ctx, d, k, v) === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(k) + '）', ''); } /* バッチ97（F21-PYDEL-01 是正）：未確定キーは同一性格納へフォールバックする */
        } else {
          const items = toArray(ctx, src, 'update');
          if (items === null) return ctx.unk('update の結果');
          for (const it of items) {
            const kv = toArray(ctx, it, 'update');
            if (kv === null) return ctx.unk('update の結果');
            if (kv.length !== 2) ctx.err('ValueError', 'update() の要素はキーと値のペア（2要素）でなければなりません', '');
            if (!dSet(ctx, d, kv[0], kv[1]) && dSetIndet94(ctx, d, kv[0], kv[1]) === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(kv[0]) + '）', ''); /* バッチ96 A1フィニッシャー（F20-DEL-02 是正）：ChainMap の組リスト供給源も同上 */
          }
        }
      }
      for (const k of Object.keys(kwargs || {})) dSet(ctx, d, k, kwargs[k]);
      return NONE;
    },
    popitem: (ctx, self, args, kwargs) => {
      /* PYREF-B-R23-01 是正（バッチ66）：引数検査の欠落を解消。実
       * CPython の ChainMap.popitem は引数を受け付けない
       * （popitem(余分な引数)／popitem(last=False) は TypeError）。
       * dict／OrderedDict の popitem は検査済みだった非対称の解消 */
      arity(ctx, args, 0, 0, 'popitem'); noKwargs(ctx, kwargs, 'popitem');
      /* PYREF-B-R22-01 是正（バッチ65）：実 CPython の ChainMap.popitem
       * は self.maps[0].popitem() であり、dict の popitem は末尾（LIFO）
       * の組を取り出す。バッチ64の実装は先頭の組を返していた（実装
       * コメントの「先頭（実測）」という主張自体が実物と異なっていた）。
       * 空時の KeyError 文言も ChainMap 固有の
       * "No keys found in the first mapping." に合わせる。 */
      /* PYENGINE-HASH-R30-04 是正（バッチ73）：pop と同じく popitem も
       * self.maps[0].popitem() への委譲であり、先頭マップが popitem を
       * 持たない型（list／tuple／str／set／mappingproxy）では実物どおり
       * AttributeError になる（従来は内包 dict の有無で KeyError に
       * 化けていた）。入れ子 ChainMap はその popitem へ再帰する */
      {
        const m0 = self.data.maps[0];
        if (m0 && m0.__native === 'collections.ChainMap' && m0.data && Array.isArray(m0.data.maps)) return ChainMapDef.methods.popitem(ctx, m0, [], {});
        if (isList(m0) || isTuple(m0) || typeof m0 === 'string' || isSet(m0)) ctx.err('AttributeError', "'" + (isList(m0) ? 'list' : isTuple(m0) ? 'tuple' : typeof m0 === 'string' ? 'str' : (m0.__frozenSet ? 'frozenset' : 'set')) + "' object has no attribute 'popitem'", '');
        if (m0 && m0.__native === 'types.MappingProxyType') ctx.err('AttributeError', "'mappingproxy' object has no attribute 'popitem'", '');
      }
      const d0 = dictOfValue(self.data.maps[0]);
      const pairs0 = d0 ? dictPairs(d0) : (pairsOfValue(self.data.maps[0]) || []);
      if (!pairs0.length) ctx.err('KeyError', ctx.repr('No keys found in the first mapping.'), '');
      const k = pairs0[pairs0.length - 1][0];
      const v = chainMapPop(ctx, self, k, false, undefined);
      return TUPLE([k, v]);
    },
    clear: (ctx, self, args, kwargs) => {
      /* PYREF-B-R23-01 是正（バッチ66）：clear も引数を受け付けない
       * （実 CPython は clear(余分な引数) で TypeError） */
      arity(ctx, args, 0, 0, 'clear'); noKwargs(ctx, kwargs, 'clear');
      const d = dictOfValue(self.data.maps[0]);
      if (!d) ctx.err('TypeError', 'ChainMap の先頭のマップは clear できません', '');
      d.__dict.clear();
      delete d.__e2fDelKeys100; /* バッチ103 A2（M6）：clear で除去記録も消去する（共有 mapping と同規則） */
      return NONE;
    },
  },
  attrs: {
    maps: (ctx, self) => LIST(self.data.maps.slice()),
    parents: (ctx, self) => ctx.native('collections.ChainMap', { maps: self.data.maps.length > 1 ? self.data.maps.slice(1) : [DICT()] }),
  },
  getitem: (ctx, self, key) => {
    if (key && key.__slice) return ctx.NOT_HANDLED;
    const r = chainGetitemLookup(ctx, self.data.maps, key);
    if (!r.hit) { /* バッチ93（F18-HASH-01 是正）：素 UNK キーとの対が未確定なら虚偽 KeyError にせず未確定値を返す */ /* バッチ94（F19-G04-01 是正）：走査はマップ順に行い、先行マップに 'maybe' が残る場合は後段の 'same' ヒットでも遮蔽されうるため返さない（chainGetitemLookup の indet と同じ意味論） */ /* バッチ97（F21-HC-1 是正）：同一マップ内でもヒットより後方の未確定エントリは後勝ちでヒットを遮蔽しうる。従来は dictKeyRelScan の hit を位置無視で即返し、d[x]='a'; d[u]='b' 担体で 'a' のみを返していた（正は {a, b}）。位置つき走査 chainScanD94 で遮蔽判定する */ if (ctx.dictKeyRelScan) { let indet93 = false; let anyHit98 = false; for (const m of self.data.maps) { const d = dictOfValue(m); if (!d) continue; const sd97 = chainScanD94(ctx, d, key); /* バッチ98 A1 自己検査是正（F22 G-cm-q5-getx の KeyError 捏造）：chainScanD94 は pv 針の同一性ヒットを拾えず（hitIdx -1・maybes のみ）、同一キーオブジェクトのエントリが在っても anyHit98 が立たず KeyError 世界を捏造していた。同一性エントリは存在が全世界で確定する（後方の未確定エントリは値を遮蔽しうるだけで存在は消せない）ため、先に同一性走査で存在を確定させる */ { const ents98 = [...d.__dict.values()]; let idIdx98 = -1; for (let i98 = 0; i98 < ents98.length; i98++) if (ents98[i98].k === key) { idIdx98 = i98; break; } if (idIdx98 >= 0) { const laterMay98 = sd97 ? sd97.maybes.some((i) => i > idIdx98) : ents98.some((e, i) => i > idIdx98 && e.k && e.k.__unk); if (!indet93 && !laterMay98) return ents98[idIdx98].v; anyHit98 = true; indet93 = true; continue; } } if (sd97 && sd97.hitIdx >= 0) { if (!indet93 && !sd97.maybes.some((i) => i > sd97.hitIdx)) return sd97.hitVal; anyHit98 = true; indet93 = true; continue; } if (sd97 && sd97.maybes.length) { indet93 = true; continue; } const rs = ctx.dictKeyRelScan(d, key); if (rs && rs.hit) { if (!indet93) return rs.hit.v; anyHit98 = true; indet93 = true; continue; } if (rs && rs.maybe) indet93 = true; /* バッチ98 A1 自己検査是正：関係走査が対象外（null）を返す具体キーのみのマップでは、chainGetitemLookup が先行マップの未確定で歩行を打ち切るためヒットが拾えない。探査引きで具体ヒットの有無だけを確認する（KeyError 世界の不存在判定用） */ if (!rs && !sd97 && !(key && key.__unk) && ctx.dictGetEq) { let gv98; try { gv98 = ctx.dictGetEq(d, key); } catch (e) { gv98 = undefined; } if (gv98 !== undefined) anyHit98 = true; } } if (indet93 || r.indet) { /* バッチ98 A1（F22-FUZZ-03 是正）：未確定のまま無言にせず、KeyError 世界を成否分岐で提示する（存在しない世界では実物は KeyError）。ただしどこかのマップにヒットがある形は KeyError 世界が存在しないため、値の未確定のみ（遮蔽の有無で値が変わる） */ if (!anyHit98) { /* バッチ106 A1（D-cm 是正）：副次削除された針が主針の再格納で復活した世界では存在が確定するため成否分岐へ委ねない */ let rev106 = false; if (ctx.collatRevivedEntry105) for (const m106 of self.data.maps) { const d106 = dictOfValue(m106); if (d106 && ctx.collatRevivedEntry105(d106, key)) { rev106 = true; break; } } if (!rev106) { const fk98 = ctx.keyErrFork98 ? ctx.keyErrFork98('chainmap', key, '辞書の値') : null; if (fk98) return fk98; } } return ctx.unk('辞書の値'); } } ctx.keyErr(key); }
    return r.value;
  },
  setitem: (ctx, self, key, value) => {
    /* PYENGINE-HASH-R28-04 補完（バッチ71）：先頭マップが list のときは
     * 実 CPython どおり maps[0][key] = value の添字代入になる
     * （範囲外は IndexError、非整数キーは TypeError）。tuple／str／set
     * は代入不可の TypeError */
    const m0 = self.data.maps[0];
    if (isList(m0)) {
      const idx = (isNum(key) && !key.f) ? key.v : isBool(key) ? (key.v ? 1 : 0) : null;
      if (idx === null) ctx.err('TypeError', 'list indices must be integers or slices, not ' + ctx.typeName(key), '');
      const j = idx < 0 ? idx + m0.__list.length : idx;
      if (j < 0 || j >= m0.__list.length) ctx.err('IndexError', 'list assignment index out of range', '');
      m0.__list[j] = value;
      return true;
    }
    if (isTuple(m0) || typeof m0 === 'string' || isSet(m0)) ctx.err('TypeError', "'" + (isTuple(m0) ? 'tuple' : typeof m0 === 'string' ? 'str' : 'set') + "' object does not support item assignment", '');
    const d = dictOfValue(self.data.maps[0]);
    if (!d) ctx.err('TypeError', 'ChainMap の先頭のマップには代入できません', '');
    e2fDelClear100(ctx, d, key); /* バッチ103 A2（M6 是正）：再格納で先頭マップの除去記録は失効する。従来は失効せず、del → set 後の getitem が存在しない KeyError 世界を分岐提示していた（1135 存続 D-cm-del-set-geti 系） */
    /* バッチ94（F19-COEX-03／G04-02 是正）：未確定キーも先頭マップへ
     * 格納する。衝突の可能性（'clash'）は毒化せず、位置認識つき三値
     * 消費者（chainScanD94／三値 len）が世界依存として処理する */
    const r94 = dSetIndet94(ctx, d, key, value);
    if (r94 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(key) + '）', '');
    return true;
  },
  delitem: (ctx, self, key) => {
    /* 実 CPython 3.12.3 の ChainMap.__delitem__ は maps[0] のみを対象とし、
     * 先頭マップに無ければ KeyError("Key not found in the first mapping: …")
     * （D-R10-11：D-R9-8 の全マップ走査は誤実装だった）。 */
    const m = self.data.maps[0];
    /* PYENGINE-HASH-R28-04 補完（バッチ71）：先頭マップが list のときは
     * 実 CPython どおり maps[0] への添字削除（del maps[0][key]）になる */
    if (isList(m)) {
      const idx = (isNum(key) && !key.f) ? key.v : isBool(key) ? (key.v ? 1 : 0) : null;
      if (idx === null) ctx.err('TypeError', 'list indices must be integers or slices, not ' + ctx.typeName(key), '');
      const j = idx < 0 ? idx + m.__list.length : idx;
      if (j < 0 || j >= m.__list.length) ctx.err('IndexError', 'list assignment index out of range', '');
      m.__list.splice(j, 1);
      return true;
    }
    if (isTuple(m) || typeof m === 'string' || isSet(m)) ctx.err('TypeError', "'" + (isTuple(m) ? 'tuple' : typeof m === 'string' ? 'str' : 'set') + "' object does not support item deletion", '');
    /* G05-R32-02 是正（バッチ75）：先頭マップが平 dict 系（dict／
     * UserDict／defaultdict／OrderedDict・ChainMap を包まない
     * proxy）の場合、実物の del は dict の探査削除であり、キー
     * 不在でも探査列の範囲でしか __eq__ は発火しない。従来の
     * findKey 等値走査は実物では起きない __eq__ を呼んでいた
     * （実測：第2マップだけにあるキーの del で実0／従来1） */
    const plainFirst = isDict(m)
      || (m && m.__native === 'collections.UserDict')
      || (m && m.__native === 'collections.defaultdict')
      || (m && m.__native === 'types.MappingProxyType' && !(m.data && m.data.wrapped && (m.data.wrapped.__native === 'collections.OrderedDict' || m.data.wrapped.__native === 'collections.ChainMap')));
    if ((!key || !key.__unk) && ctx.dictKeyRelScan) { const mdG = dictOfValue(m); if (mdG && delGate97(ctx, self, mdG, key)) { if (ctx.elemRel98 && [...mdG.__dict.values()].some((e) => ctx.elemRel98(e.k, key) === 'indet')) poisonNative94(self); /* バッチ98 A1（F22-HC-1 是正）：同上 */ return true; } } /* バッチ97（F21-PYDEL-02 是正）：ChainMap 先頭マップも同じ三値ゲートを通す */
    if (plainFirst && ctx.dictDeleteEq) {
      const md0 = dictOfValue(m);
      if (md0) { if (ctx.dictDeleteEq(md0, key)) { /* バッチ98 A1（F22-HC-1 是正）：削除キーと衝突しうるキーが残存する形では、そのエントリも削除される世界があるため、担体全体を未確定化する（values 実体化が残存側だけで確定していた） */ if (ctx.elemRel98) { const indetsDel99i = [...md0.__dict.values()].filter((e) => ctx.elemRel98(e.k, key) === 'indet'); /* バッチ99 A1フィニッシャー第4弾（F23-HC-2 是正）：衝突残存エントリがちょうど1つの場合は毒化せず、「同じキーだった世界／別のキーだった世界」を成否分岐で列挙する。同一キー世界では残存エントリも一緒に消える（実 CPython では同一キーとして統合されていたため）。分岐が使えない文脈・複数衝突は従来の毒化へ落とす */ if (indetsDel99i.length === 1 && ctx.sameKeyFork99i) { const fk99i = ctx.sameKeyFork99i('cmdel', key); if (fk99i === true) { /* バッチ106 A1（D-cm 是正）：副次削除の記録を平 dict 側の collatRevivedEntry105 と同型（__collat105 つき分岐削除記録）で残す。従来は記録が無く、主キーの再格納（c[x]='z'）で副次キーが復活する世界が消費者に届かず、getitem が実在しない KeyError 世界を分岐提示していた */ const ents106 = new Map(); for (const e106 of md0.__dict.values()) ents106.set(e106, e106.v); (md0.__delKeys98 = md0.__delKeys98 || []).push({ k: indetsDel99i[0].k, ents: ents106, __ctr103: md0.__setCtr103 || 0, __forkDel103: true, __collat105: key }); for (const [eid99i, ee99i] of md0.__dict) { if (ee99i === indetsDel99i[0]) { md0.__dict.delete(eid99i); break; } } } else if (fk99i === null) poisonNative94(self); } else if (indetsDel99i.length) poisonNative94(self); } return true; } ctx.err('KeyError', '"Key not found in the first mapping: ' + ctx.repr(key) + '"', ''); }
    }
    /* PYENGINE-HASH-R29-05 是正（バッチ72）：先頭マップの __delitem__
     * の検索は1回（3.12.3 実測）。対象 dict は dictOfValue 経由で
     * 取る（ネイティブ先頭マップでも内包 dict を対象にする） */
    hashOnce(ctx, key);
    const md = dictOfValue(m);
    const pairs = md ? dictPairs(md) : [];
    const i = findKey(ctx, pairs, key);
    if (i >= 0) { pairs.splice(i, 1); rebuildDict(ctx, md, pairs); if (ctx.elemRel98 && pairs.some(([pk]) => ctx.elemRel98(pk, key) === 'indet')) poisonNative94(self); /* バッチ98 A1（F22-HC-1 是正）：同上 */ return true; }
    ctx.err('KeyError', '"Key not found in the first mapping: ' + ctx.repr(key) + '"', '');
  },
  contains: (ctx, self, item) => { const r93 = chainLookup(ctx, self, item); if (r93 === CHAIN_INDET93) return null; if (r93 === CHAIN_EXISTS94) return true; /* バッチ94：存在は世界不変に確定 */ return r93 !== undefined; },
  len: (ctx, self) => {
    /* バッチ77（HASH-COUNT GF2-G04-02 是正）：実 CPython の
     * ChainMap.__len__ は len(set().union(*maps)) で、辞書高速路の
     * union add 歩行（格納済みハッシュ再利用・__hash__ 0回）が
     * そのまま __eq__ 回数になる（実測ペアログ：4マップ相異キー
     * 衝突形で e7＝add 歩行 0+1+2+3＋探査列の再訪1回）。従来の
     * chainKeyOrder の重複排除走査は歩行形が異なり過少だった。
     * 一時 dict への格納済みハッシュ付き挿入で add 歩行を再現する */
    if (ctx.dictSetEqPre) {
      const tmp = DICT();
      for (const m of self.data.maps) {
        const d = dictOfValue(m);
        if (!d) return chainKeyOrder(ctx, self).length;
        for (const e of d.__dict.values()) ctx.dictSetEqPre(tmp, e.k, NONE, typeof e.h === 'number' ? e.h : null);
      }
      return tmp.__dict.size;
    }
    return chainKeyOrder(ctx, self).length;
  },
  /* PYENGINE-HASH-R30-05 是正（バッチ73）：__iter__ は fromkeys 化
   * ＋マージの2パス（chainKeyOrder の重複排除は1パス分のみ） */
  iter: (ctx, self) => { const ks = chainKeyOrder(ctx, self); dictInsertWalkEq(ctx, ks.map((k) => [k, NONE])); return ks; },
  repr: (ctx, self) => 'ChainMap(' + self.data.maps.map((m) => ctx.repr(m)).join(', ') + ')',
  /* 統合バッチ46 裁定(B)：実 CPython の ChainMap.__eq__ は
   * collections.abc.Mapping.__eq__ で dict(self) == dict(other)。
   * dict(self) は keys()＋__getitem__ の解決値。other が Mapping で
   * なければ NotImplemented（null を返し、eqVal 側で同一性＝False に
   * 落ちる）。other が dict 系なら dict() は格納値の複写
   * （pairsOfValue）でよいが、ChainMap なら other 側も解決値で比較
   * する。解決には eq 専用経路（chainEqResolvedPairs）を使う：静的
   * ctx では defaultdict の factory 呼び出しが未確定になるため。
   * 従来は eq が無く無言で False を返していた（無言の誤値）。 */
  eq: (ctx, self, other) => {
    /* PYENGINE-HASH-R32-05 是正（バッチ75）：解決とコスト計算で
     * __eq__ ペアメモを共有する（eqCachedCtx の項） */
    const ectx = eqCachedCtx(ctx);
    /* バッチ76 F1-04 是正：照合はハッシュ自覚つき ctx で行う
     * （eqHashAwareCtx の項。相異ハッシュ形の過多の是正） */
    const hctx = eqHashAwareCtx(ectx, [self, other]);
    /* バッチ76 F1-04 是正：重複除去フェーズ（chainKeyOrder）が
     * 消費するペアを先に確定させる。chainEqResolvedPairs 内の
     * 再実行はメモで無発火になるため二重計上にはならない。
     * cmGetitemCost はこの集合にある前任ペアだけを解決分として
     * 再発火させる（メモ無しのハッシュ自覚つき rawEqKey 経由） */
    chainKeyOrder(hctx, self);
    if (other && other.__native === 'collections.ChainMap' && other.data && Array.isArray(other.data.maps)) chainKeyOrder(hctx, other);
    const dedupPairKeys = ectx.__eqPairKeys ? new Set(ectx.__eqPairKeys()) : null;
    const rawEqKey = eqHashAwareCtx(ctx, [self, other]).eqKey;
    const sp = chainEqResolvedPairs(hctx, self, hctx);
    if (sp === null) return null;
    if (other && other.__native === 'collections.ChainMap' && other.data && Array.isArray(other.data.maps)) {
      const op = chainEqResolvedPairs(hctx, other, hctx);
      if (op === null) return null;
      /* PYENGINE-HASH-R29-01 是正（バッチ72）：両辺とも items()
       * 変換コストを数える（従来は静的 ctx 前提で無課金だった） */
      cmEqSelfCharge(hctx, self, sp, dedupPairKeys, rawEqKey);
      cmEqSelfCharge(hctx, other, op, dedupPairKeys, rawEqKey);
      /* PYENGINE-HASH-R30-05 是正（バッチ73）：__iter__ の第2パス
       * （マージ）相当の探査を両辺に足す */
      dictInsertWalkEq(ctx, sp);
      dictInsertWalkEq(ctx, op);
      /* バッチ76 F1-04 是正：__iter__ の第1パス（マップごとの
       * fromkeys 化）相当の探査を両辺に足す */
      dictFromkeysWalksEq(ctx, self);
      dictFromkeysWalksEq(ctx, other);
      const result = dictEqPairs(hctx, sp, op);
      cmEqCountSupplement(ctx, hctx, ectx, self, other, sp, op, dedupPairKeys, result);
      if (result === false && pairsEqIndet93(ctx, sp, op)) return null; /* バッチ93（F18-HASH-01） */
      return result;
    }
    const op = pairsOfValue(other);
    if (op === null) return null;
    cmEqSelfCharge(hctx, self, sp, dedupPairKeys, rawEqKey);
    eqOtherItemsCharge(ctx, other, op);
    /* PYENGINE-HASH-R30-05 是正（バッチ73）：自側は __iter__ の
     * 第2パス（マージ）相当、相手側は dict(other.items()) の
     * 挿入探査相当を足す */
    dictInsertWalkEq(ctx, sp);
    dictInsertWalkEq(ctx, op);
    /* バッチ77（HASH-COUNT F2-03 是正）：相手が OrderedDict／
     * UserDict（proxy 経由を含む）の場合、実 CPython の dict(other)
     * 変換は keys 反復の歩行と __getitem__ の探査歩行も発火する
     * （実測ペアログ：dict(OD) はキー反復 n/e・getitem・挿入の3相。
     * 2キー衝突形で相手側の歩行は挿入分だけでは2回不足した）。
     * キー反復歩行は新規表への挿入歩行と同型、getitem 歩行は相手
     * 自身の表への探査（同一性ヒットは __eq__ を飛ばす）で足す */
    const wOc = other && other.__native === 'types.MappingProxyType' ? unwrapProxy(other) : other;
    if (wOc && (wOc.__native === 'collections.OrderedDict' || wOc.__native === 'collections.UserDict')) {
      dictInsertWalkEq(ctx, op);
      const oDict = dictOfValue(wOc);
      if (oDict && ctx.dictProbeEq) for (const [k] of op) { const ent = [...oDict.__dict.values()].find((e) => e.k === k); const hk = ent && typeof ent.h === 'number' ? ent.h : (ctx.memoHashOf ? ctx.memoHashOf(k) : undefined); if (typeof hk === 'number') ctx.dictProbeEq(oDict, k, hk); }
    }
    /* バッチ76 F1-04 是正：自側は __iter__ の第1パス（fromkeys 化）
     * 相当の探査も足す */
    dictFromkeysWalksEq(ctx, self);
    const result = dictEqPairs(hctx, sp, op);
    cmEqCountSupplement(ctx, hctx, ectx, self, other, sp, op, dedupPairKeys, result);
    if (result === false && pairsEqIndet93(ctx, sp, op)) return null; /* バッチ93（F18-HASH-01） */
    return result;
  },
  /* CONV-R5-PYENGINE 裁定：実 CPython の ChainMap は Mapping.__eq__ を持ち
   * __hash__ が None のため unhashable（3.12.3 実走：hash()・辞書キー・
   * 集合要素のいずれも TypeError）。バッチ46で eq を実装した際に hash 側が
   * 既定の同一性キーに残り、キー・要素として無言で受理されていた。同ファイル
   * の他の unhashable な def（Counter／OrderedDict／defaultdict／deque／
   * UserDict／UserList）と同じく null を宣言する。 */
  hash: () => null,
  truthy: (ctx, self) => chainKeyOrder(ctx, self).length > 0,
  /* PYENGINE-R27-02 是正（バッチ70）：ChainMap.__or__／__ror__ は実
   * CPython では Mapping 全般を受理する（従来は binop 自体が無く、
   * ChainMap が絡む `|` は全て虚偽 TypeError か相手型への誤変換に
   * なっていた）。__or__ は self.copy() の maps[0] を相手で更新した
   * ChainMap、__ror__ は dict(相手) に各マップを末尾側から更新した
   * 単一マップの ChainMap を返す（CPython の実装そのまま） */
  binop: (ctx, self, op, other, reflected) => {
    if (op !== '|') return ctx.NOT_HANDLED;
    if (mapKindOf(other) === null) return ctx.NOT_HANDLED;
    if (!reflected) {
      const fd = dictOfValue(self.data.maps[0]);
      if (!fd) return ctx.NOT_HANDLED;
      const nd = dTransfer(fd);
      /* バッチ70 統合調整（py-adjust）：__or__ は maps[0].update(other)
       * の合成（CPython 実装）なので、取り込みは dict.update と同一の
       * 供給源種別モデル（dictUpdateInto）へ委譲する。従来の
       * pairsOfValue＋dSet（1回/キー一律）は実 CPython の回数
       * （dict 源0回／OrderedDict 源3回/キー等）と乖離していた */
      if (ctx.dictUpdateInto) { if (!ctx.dictUpdateInto(nd, other)) return ctx.NOT_HANDLED; }
      else { const opairs = pairsOfValue(other, ctx); if (!opairs) return ctx.NOT_HANDLED; for (const [k, v] of opairs) dSet(ctx, nd, k, v); }
      return ctx.native('collections.ChainMap', { maps: [nd, ...self.data.maps.slice(1)] });
    }
    /* PYENGINE-HASH-R28-02 是正（バッチ71）：実 CPython の
     * ChainMap.__ror__ は「m = dict(other); for child in
     * reversed(self.maps): m.update(child)」の合成であり、回数も
     * その合成どおりになる（dict／Counter／defaultdict／proxy 左辺は
     * dict() 構築が転写0回、OrderedDict／UserDict 左辺は3回/キー。
     * proxy は mappingproxy.__or__ 側で素 dict へ展開されてから
     * 再ディスパッチされるため dict(other) は素 dict の転写になる）。
     * 従来は pairsOfValue＋dSet の一律計数で左辺の型によらず
     * 4回に張り付いていた。構築は dict() の種別モデル、子マップの
     * 取り込みは dict.update の機構（dictUpdateInto）で合成する */
    const nd = DICT();
    /* 転写は格納済みハッシュ（e.h）も引き継ぐ（dictSet は h を
     * 落とすため、エントリへ直接書き戻す。引き継がないと後段の
     * dictUpdateInto の走査が格納キーのハッシュを再計算する） */
    const rawPut = (e) => { if (dictSet(nd, e.k, e.v) && e.h !== undefined) { const en = nd.__dict.get(dictKeyId(e.k)); if (en) en.h = e.h; } };
    if (other && other.__native === 'types.MappingProxyType' && isProtoMapSrc(other)) {
      /* PYENGINE-HASH-R29-03 是正（バッチ72）：proxy(OD)／proxy(UD)
       * 左辺の dict() 構築はラップ元のプロトコル消費（3回/キー）。
       * 平 dict 等をラップした proxy は従来どおり転写0回 */
      const opairs = pairsOfValue(other, ctx);
      if (!opairs) return ctx.NOT_HANDLED;
      cmRorSrcProbes(ctx, other, opairs);
      for (const [k, v] of opairs) { hashOnce(ctx, k); hashOnce(ctx, k); dSet(ctx, nd, k, v); }
    } else if (other && other.__native === 'types.MappingProxyType') {
      const pd = dictOfValue(other);
      if (!pd) return ctx.NOT_HANDLED;
      for (const e of pd.__dict.values()) rawPut(e);
    } else if (isDict(other) || isDictSubSrc(other)) {
      const od = dictOfValue(other);
      if (!od) return ctx.NOT_HANDLED;
      for (const e of od.__dict.values()) rawPut(e);
    } else if (isProtoMapSrc(other)) {
      const opairs = pairsOfValue(other, ctx);
      if (!opairs) return ctx.NOT_HANDLED;
      cmRorSrcProbes(ctx, other, opairs); /* バッチ77 R-7：dict(other) 構築の __getitem__ 歩行 */
      for (const [k, v] of opairs) { hashOnce(ctx, k); hashOnce(ctx, k); dSet(ctx, nd, k, v); }
    } else if (isChainSrc(other)) {
      const opairs = pairsOfValue(other, ctx);
      if (!opairs) return ctx.NOT_HANDLED;
      for (const [k, v] of opairs) dSet(ctx, nd, k, v);
    } else if (other && other.__native && dictOfValue(other)) {
      /* Counter／defaultdict 左辺は dict() 構築が C 転写で0回 */
      const od = dictOfValue(other);
      for (const e of od.__dict.values()) rawPut(e);
    } else {
      const opairs = pairsOfValue(other, ctx);
      if (!opairs) return ctx.NOT_HANDLED;
      for (const [k, v] of opairs) dSet(ctx, nd, k, v);
    }
    if (!ctx.dictUpdateInto) return ctx.NOT_HANDLED;
    for (let i = self.data.maps.length - 1; i >= 0; i--) {
      if (!ctx.dictUpdateInto(nd, self.data.maps[i])) return ctx.NOT_HANDLED;
    }
    return ctx.native('collections.ChainMap', { maps: [nd] });
  },
};

/* ================= UserDict / UserList / UserString ================= */
const UserDictDef = {
  typeName: 'UserDict',
  parents: ['collections.abc.MutableMapping'],
  construct: (ctx, args, kwargs) => {
    // CONV-R9-PYENGINE 是正：UserDict の第一引数は dict=None が既定で、
    // None は空として受理する（実 CPython の __init__(self, dict=None, /,
    // **kwargs) を 3.12.3 で実測）。従来は initDict が None を並びとして
    // 解釈しようとして TypeError になっていた。
    const a2 = (args.length === 1 && isNone(args[0])) ? [] : args;
    /* PYENGINE-R24-01 是正（バッチ67）：マッピング供給源は実 CPython
     * では MutableMapping.update 経由で getitem＋setitem をキーごとに
     * 各1回行うため __hash__ を2回呼ぶ（UserDict(d) は実測 2 回）。
     * 従来の initDict（代入のみ1回）と乖離していたため、供給源が
     * dict を内包する場合は読み（dGet）＋書き（dSet）で模倣する */
    if (a2.length === 1) {
      const srcD = dictOfValue(a2[0]);
      if (srcD) {
        const d = DICT();
        /* PYENGINE-R25-01(i) 是正（バッチ68）：OrderedDict／UserDict 供給源
         * はキー反復でもう1回ハッシュするため合計3回（平 dict 供給源は
         * 従来どおり getitem＋setitem の2回） */
        const proto = isProtoMapSrc(a2[0]);
        /* バッチ77 R-7：getitem の探査歩行を供給源種別ごとに足す。
         * OD 供給源は __getitem__ が2テーブル歩行（odSrcGetProbes）、
         * UD 供給源は in 確認＋引きの2歩行、平 dict 系は1歩行。
         * 従来は dGet の同一性引きで歩行が消えていた */
        const wSrcC = unwrapProxy(a2[0]);
        const srcIsOD = !!(wSrcC && wSrcC.__native === 'collections.OrderedDict');
        const srcPairsC = dictPairs(srcD);
        if (srcIsOD) odSrcGetProbes(ctx, a2[0], srcPairsC);
        for (const [k] of srcPairsC) { if (proto) hashOnce(ctx, k); if (!srcIsOD) srcGetProbe(ctx, srcD, k, proto ? 2 : 1); const v = dGet(ctx, srcD, k); dSet(ctx, d, k, v); }
        for (const k of Object.keys(kwargs || {})) dSet(ctx, d, k, kwargs[k]);
        return ctx.native('collections.UserDict', { dict: d });
      }
    }
    const d = initDict(ctx, a2, kwargs || {}, 'UserDict');
    if (d === null || isPoisonedDict(d)) return ctx.unk('UserDict の中身');
    return ctx.native('collections.UserDict', { dict: d });
  },
  classMethods: {
    fromkeys: fromkeysImpl('collections.UserDict', null, ['iterable', 'value']), /* PYREF-B-R24-03 是正（バッチ67）／R25-03 是正（バッチ68） */
  },
  /* PYENGINE-R27-01 是正（バッチ70）：実 CPython の UserDict.__ior__
   * は self.data への dict |= 委譲（UserDict 右辺は other.data、
   * それ以外は右辺そのもの）。エンジンの dictUpdateInto
   * （dict.update と同一の供給源種別モデル）で data へ取り込む */
  inplaceBinop: (ctx, self, op, other) => {
    if (op !== '|' || !ctx.dictUpdateInto || isUnk(other)) return ctx.NOT_HANDLED;
    if (other && other.__native === 'collections.UserDict') ctx.dictUpdateInto(self.data.dict, other.data.dict);
    else ctx.dictUpdateInto(self.data.dict, other);
    return true;
  },
  methods: dictCommonMethods('collections.UserDict', {
    /* PYENGINE-R23-01 是正（バッチ66）：UserDict.copy() は実 CPython で
     * キーごとに __hash__ を2回呼ぶ（3.12.3 実測：キー数×2。UserDict
     * (self.data.copy()) の取り込みが MutableMapping.update 経由で
     * getitem＋setitem をキーごとに各1回行うため）。共有 copy は
     * キーごとに1回のため、読み（dGet）＋書き（dSet）で実物の機構を
     * 再現して上書きする */
    copy: (ctx, self, args, kwargs) => {
      noArgs(ctx, args, kwargs, 'copy'); /* PYREF-B-R24-01 是正（バッチ67） */
      const nd = DICT();
      for (const [k, v0] of dictPairs(self.data.dict)) { const v = dGet(ctx, self.data.dict, k); if (!dSet(ctx, nd, k, v === undefined ? v0 : v) && isUnk(k)) dSetIndet94(ctx, nd, k, v === undefined ? v0 : v); } /* バッチ99 A1（F23-PYOWNER-04）：UserDict.copy() も未確定キーを同一性格納で保持する（dGet が未確定キーで引けない場合は格納値そのものを使う） */
      return ctx.native('collections.UserDict', { dict: nd });
    },
    popitem: (ctx, self, args, kwargs) => {
      /* PYREF-B-R23-01 是正（バッチ66）：引数検査の欠落を解消
       * （実 CPython は余分な位置引数で TypeError） */
      arity(ctx, args, 0, 0, 'popitem'); noKwargs(ctx, kwargs, 'popitem');
      /* CPython の UserDict.popitem は最初に挿入された組を取り出す（3.12.3 実走で確認） */
      const pairs = dictPairs(self.data.dict);
      /* PYREF-B-R23-02 是正（バッチ66）：空時の KeyError は、実 CPython
       * の UserDict（MutableMapping.popitem 経由）では引数なし
       * （args == () で str(e) == ''）。従来の具体文言は UserDict には
       * 合わないため空文言にする */
      if (!pairs.length) ctx.err('KeyError', '', '');
      const pair = pairs.shift();
      /* PYENGINE-HASH-R29-05 是正（バッチ72）：UserDict.popitem は
       * MutableMapping.popitem（__getitem__ 2回＋__delitem__ 1回）
       * のため成功時は3回（3.12.3 実測） */
      hashOnce(ctx, pair[0]); hashOnce(ctx, pair[0]); hashOnce(ctx, pair[0]);
      rebuildDict(ctx, self.data.dict, pairs);
      return TUPLE([pair[0], pair[1]]);
    },
  }, { popValidateAlways: true, popGetitemExtra: true, getViaGetitem: true, allowGetDefaultKw: true, allowSetdefaultDefaultKw: true, allowGetKeyKw: true, allowSetdefaultKeyKw: true, allowPopKeyKw: true, allowPopDefaultKw: true }), /* PYREF-B-R24-04 是正（バッチ67）：UserDict の get／setdefault は default= を受理する／R25-02 是正（バッチ68）：key= 形と pop の key=／default= も受理する／PYENGINE-HASH-R29-04 是正（バッチ72）：popGetitemExtra で MutableMapping.pop の __getitem__ 分を足す／PYENGINE-HASH-R30-06 是正（バッチ73）：getViaGetitem で get／setdefault の __getitem__ 経由分を足す */
  attrs: { data: (ctx, self) => self.data.dict },
  getitem: (ctx, self, key) => {
    if (key && key.__slice) return ctx.NOT_HANDLED;
    const v = dGet(ctx, self.data.dict, key);
    if (v === undefined) { /* バッチ94（F19-2 拡大是正）：未確定キーとの対は虚偽 KeyError にしない */ if (ctx.dictKeyRelScan) { const rs94 = ctx.dictKeyRelScan(self.data.dict, key); if (rs94 && rs94.hit) return rs94.hit.v; if (rs94 && rs94.maybe) return ctx.unk('辞書の値'); } ctx.keyErr(key); }
    /* PYENGINE-HASH-R30-06／G05-R30-02 是正（バッチ73）：実 CPython の
     * UserDict.__getitem__ は `if key in self.data: return self.data[key]`
     * で、ヒット時は data を2回引く（__hash__ 2回）。従来は1回引きの
     * ため過少だった。ミス時は従来どおり1回で KeyError */
    dGet(ctx, self.data.dict, key);
    return v;
  },
  setitem: (ctx, self, key, value) => {
    /* バッチ94（F19-2 拡大是正）：未確定キーも格納する（衝突時は全体未確定化） */
    const r94 = dSetIndet94(ctx, self.data.dict, key, value);
    if (r94 === false) ctx.err('TypeError', '辞書のキーにできない型です（' + ctx.typeName(key) + '）', '');
    if (r94 === 'clash') poisonNative94(self);
    return true;
  },
  delitem: dictDelItem,
  contains: (ctx, self, item) => containsD94(ctx, self.data.dict, item),
  len: (ctx, self) => self.data.dict.__dict.size,
  iter: (ctx, self) => dictPairs(self.data.dict).map(([k]) => k),
  repr: (ctx, self) => dictReprOf(ctx, self.data.dict),
  eq: (ctx, self, other) => {
    /* PYENGINE-HASH-R29-01 是正（バッチ72）：UserDict.__eq__ は
     * Mapping.__eq__（dict(self.items()) == dict(other.items())）
     * で、自側は items() 反復の __getitem__ 2回＋挿入1回＝3回/キー
     * （実 CPython 3.12.3 実測）。相手側は種別ごとの変換コスト
     * （ChainMap 相手は pairsOfValue の消費課金＋挿入1回） */
    const live = !!(ctx && ctx.needHashKey);
    /* バッチ77 R-7 補正：等値文脈の ChainMap 変換は F2-03 の校正
     * （消費課金＋dictInsertWalkEq 2相の上乗せ）が正本。構築
     * シミュレーション（update／構築系の消費経路用）をここへ
     * 流すと二重計上になるため noBuildSim で切り分ける */
    const op = live ? pairsOfValue(other, ctx, { noBuildSim: true }) : pairsOfValue(other);
    if (op === null) return false;
    /* バッチ77（HASH-COUNT F2-03 是正）：ChainMap 相手の dict(other)
     * 変換では、pairsOfValue の消費課金（fromkeys 化＋__getitem__
     * 解決）が反復マージ歩行1回と挿入歩行1回を取りこぼす（実測
     * ペアログ対比：dict(ChainMap) 単体 e7 に対し eq 文脈の消費
     * 課金は e5 相当）。不足分は新規表への挿入歩行と同型のため、
     * dictInsertWalkEq を2相分足す */
    if (live && other && other.__native === 'collections.ChainMap') {
      dictInsertWalkEq(ctx, op);
      dictInsertWalkEq(ctx, op);
    }
    if (live) {
      for (const [k] of dictPairs(self.data.dict)) { hashOnce(ctx, k); hashOnce(ctx, k); hashOnce(ctx, k); }
      if (other && other.__native === 'collections.ChainMap') { for (const [k] of op) hashOnce(ctx, k); }
      else eqOtherItemsCharge(ctx, other, op);
      /* PYENGINE-HASH-R31-05 是正（バッチ74）：Mapping.__eq__ の変換
       * dict(self.items())／dict(other.items()) が起こす __eq__ 探査が
       * 欠けていた（実 CPython 3.12.3 実測：UserDict == dict で実 e7／
       * 従来 e3＝最終比較分のみ）。変換の分解は実測どおり：
       * - 自側：items() 反復の __getitem__（in 確認＋引き＝2引き/キー）
       *   の探査＋一時 dict への挿入探査。
       * - 相手側：OrderedDict／UserDict（proxy 経由を含む）は2引き＋
       *   挿入探査、dict 系（平 dict／Counter／defaultdict／dict
       *   サブクラス／proxy）は挿入探査のみ。
       * __hash__ は上の hashOnce 群が既に数えているため、ここでは
       * メモ済みハッシュで探査だけを再現する（dictProbeEq）。
       * ChainMap 相手は pairsOfValue の解決課金が担うため対象外 */
      if (ctx.dictProbeEq && ctx.dictSetEqPre) {
        const scratchS = DICT();
        for (const [k, v] of dictPairs(self.data.dict)) {
          const hk = ctx.memoHashOf ? ctx.memoHashOf(k) : undefined;
          if (typeof hk !== 'number') continue;
          ctx.dictProbeEq(self.data.dict, k, hk);
          ctx.dictProbeEq(self.data.dict, k, hk);
          ctx.dictSetEqPre(scratchS, k, v, hk);
        }
        const effOther = unwrapProxy(other);
        if (!(effOther && effOther.__native === 'collections.ChainMap')) {
          const backing = dictOfValue(effOther);
          if (backing) {
            const proto = !!(effOther && (effOther.__native === 'collections.OrderedDict' || effOther.__native === 'collections.UserDict'));
            const scratchO = DICT();
            for (const [k, v] of op) {
              const hk = ctx.memoHashOf ? ctx.memoHashOf(k) : undefined;
              if (typeof hk !== 'number') continue;
              if (proto) { ctx.dictProbeEq(backing, k, hk); ctx.dictProbeEq(backing, k, hk); }
              ctx.dictSetEqPre(scratchO, k, v, hk);
            }
          }
        }
      }
    }
    return dictEqPairs(ctx, dictPairs(self.data.dict), op);
  },
  hash: () => null,
  truthy: (ctx, self) => self.data.dict.__dict.size > 0,
  /* PYENGINE-R27-02 是正（バッチ70）：UserDict.__or__／__ror__ は実
   * CPython では UserDict／dict 系／proxy を受理して UserDict を返す
   * （従来は binop が無く、UserDict 同士や Counter／ChainMap との
   * `|` が虚偽 TypeError になっていた）。ChainMap が相手のときは
   * ChainMap.__ror__ が勝つため受理しない */
  binop: (ctx, self, op, other, reflected) => {
    if (op !== '|') return ctx.NOT_HANDLED;
    const k = mapKindOf(other);
    /* バッチ70 統合調整（py-adjust）：実 CPython 3.12.3 の
     * UserDict.__or__／__ror__ は「self.__class__(data 同士の |)」
     * という合成である（Lib/collections/__init__.py）。
     *   __or__：相手が UserDict なら data|data、dict 系なら data|other
     *   __ror__：相手が UserDict なら data|data、dict 系なら other|data
     * 従来の mergeDictTransfer（ID ベース dictSet の転写）は等価な別
     * オブジェクトのキーを重複登録し（len が実物より大きくなる）、
     * UserDict 構築分（内包 dict 供給源は引き＋代入で 2 回/キー、
     * OrderedDict が絡む中間結果は 3 回/キー）も落ちていた。
     * 中間結果 X を実物の合成どおりに作り（OrderedDict が絡む場合は
     * OrderedDict の binop へ委譲してその課金ごと再現する）、最後に
     * UserDict のコンストラクタへ通して構築分を課金する単一モデルに
     * 統一する。ChainMap が相手のときは ChainMap.__ror__ が勝つため
     * 従来どおり委ねる */
    if (k === 'cm') return ctx.NOT_HANDLED;
    if (k !== 'ud' && !DICT_OR_ACCEPT.has(k)) return ctx.NOT_HANDLED;
    /* PYENGINE-HASH-R29-03 是正（バッチ72）：proxy 相手はラップ元に
     * 読み替えて種別判定する（proxy(OD) 相手は OrderedDict 相手と
     * 同じ合成になる。実 CPython では mappingproxy の __or__／
     * __ror__ がラップ元の意味論へ委譲するため） */
    const effOther = unwrapProxy(other);
    const ek = mapKindOf(effOther);
    const od = dictOfValue(effOther);
    if (!od) return ctx.NOT_HANDLED;
    if (ek === 'od') {
      const r = OrderedDictDef.binop(ctx, effOther, '|', self.data.dict, !reflected);
      if (r === ctx.NOT_HANDLED || !r) return ctx.NOT_HANDLED;
      return UserDictDef.construct(ctx, [r], {});
    }
    let X;
    if (k === 'od') {
      const r = OrderedDictDef.binop(ctx, other, '|', self.data.dict, !reflected);
      if (r === ctx.NOT_HANDLED || !r) return ctx.NOT_HANDLED;
      X = r;
    } else {
      const firstD = reflected ? od : self.data.dict;
      const secondD = reflected ? self.data.dict : od;
      const nd = dTransfer(firstD);
      for (const e of secondD.__dict.values()) { if (ctx.dictSetEq) ctx.dictSetEq(nd, e.k, e.v, e.h !== undefined ? e.h : null); else dictSet(nd, e.k, e.v); }
      X = nd;
    }
    return UserDictDef.construct(ctx, [X], {});
  },
};

const UserListDef = {
  typeName: 'UserList',
  parents: ['collections.abc.MutableSequence'],
  construct: (ctx, args, kwargs) => {
    arity(ctx, args, 0, 1, 'UserList');
    // CONV-R8-PYENGINE 是正（PYREF-A フィニッシャー申し送り）：実
    // CPython 3.12.3 は UserList(initlist=[1, 2]) を受理する（__init__
    // (self, initlist=None)）。従来は noKwargs で TypeError にしていた。
    // あわせて実測どおり：None（位置・名前つきとも）は空リスト、位置と
    // キーワードの二重指定は TypeError、未知のキーワードは TypeError。
    let init = args.length === 1 ? args[0] : undefined;
    if (kwargs) for (const k of Object.keys(kwargs)) {
      if (k !== 'initlist') ctx.err('TypeError', 'UserList() にキーワード引数「' + k + '」はありません', '');
      if (init !== undefined) ctx.err('TypeError', 'UserList() の引数「initlist」が位置とキーワードの両方で渡されています', '');
      init = kwargs[k];
    }
    let items = [];
    if (init !== undefined && !isNone(init)) {
      if (init && init.__native === 'collections.UserList') items = init.data.list.__list.slice();
      else { const arr = toArray(ctx, init, 'UserList'); if (arr === null) return ctx.unk('UserList の中身'); items = arr.slice(); }
    }
    return ctx.native('collections.UserList', { list: LIST(items) });
  },
  methods: {
    append: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['item'], 'append'); arity(ctx, args, 1, 1, 'append'); self.data.list.__list.push(args[0]); return NONE; }, /* PYREF-B-R25-02 是正（バッチ68）：item= を受理 */
    extend: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['other'], 'extend'); arity(ctx, args, 1, 1, 'extend'); const arr = toArray(ctx, args[0], 'extend'); if (arr === null) return ctx.unk('extend の結果'); self.data.list.__list.push(...arr); return NONE; }, /* PYREF-B-R25-02 是正（バッチ68）：other= を受理 */
    insert: (ctx, self, args, kwargs) => {
      args = bindKw(ctx, args, kwargs || {}, ['i', 'item'], 'insert'); /* PYREF-B-R25-02 是正（バッチ68）：i=／item= を受理 */
      arity(ctx, args, 2, 2, 'insert');
      let i = intVal(ctx, args[0]); if (i === null) ctx.err('TypeError', 'insert() の番号には整数を使ってください', '');
      const len = self.data.list.__list.length;
      if (i < 0) i = Math.max(0, i + len); if (i > len) i = len;
      self.data.list.__list.splice(i, 0, args[1]); return NONE;
    },
    pop: (ctx, self, args, kwargs) => {
      /* PYREF-B-R25-01／06 是正（バッチ68）：pop の引数名は i（index= は
       * TypeError）。i= は正しく束縛する（従来は無視して末尾を返した） */
      args = bindKw(ctx, args, kwargs || {}, ['i'], 'pop');
      arity(ctx, args, 0, 1, 'pop');
      const arr = self.data.list.__list;
      if (!arr.length) ctx.err('IndexError', 'pop from empty list', '');
      let i = args.length === 1 ? indexNorm(ctx, args[0], arr.length, 'pop') : arr.length - 1;
      if (i < 0 || i >= arr.length) ctx.err('IndexError', 'pop index out of range', '');
      return arr.splice(i, 1)[0];
    },
    remove: (ctx, self, args, kwargs) => {
      args = bindKw(ctx, args, kwargs || {}, ['item'], 'remove'); /* PYREF-B-R25-02 是正（バッチ68） */
      arity(ctx, args, 1, 1, 'remove');
      const arr = self.data.list.__list;
      const i = arr.findIndex((v) => ctx.eq(v, args[0]) === true);
      if (i < 0) ctx.err('ValueError', 'list.remove(x): x not in list', '');
      arr.splice(i, 1); return NONE;
    },
    clear: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'clear'); self.data.list.__list.length = 0; return NONE; }, /* PYREF-B-R25-01 是正（バッチ68） */
    copy: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'copy'); return ctx.native('collections.UserList', { list: LIST(self.data.list.__list.slice()) }); }, /* PYREF-B-R25-01 是正（バッチ68） */
    count: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['item'], 'count'); arity(ctx, args, 1, 1, 'count'); /* バッチ97（F21-CAR-02 是正）：三値関係で数える */ let n = 0; for (const v of self.data.list.__list) { const r97 = ctx.eqRel97 ? ctx.eqRel97(v, args[0]) : (ctx.eq(v, args[0]) === true ? 'same' : 'diff'); if (r97 === 'same') n++; else if (r97 === 'indet') return ctx.unk('UserList.count() の結果'); } return I(n); }, /* PYREF-B-R25-02 是正（バッチ68） */
    index: (ctx, self, args, kwargs) => {
      /* PYREF-B-R25-01／02 是正（バッチ68）：item= は受理するが、
       * start=／stop= は位置専用（*args）なので TypeError */
      { const ks = Object.keys(kwargs || {}); if (ks.length) { if (ks.length === 1 && ks[0] === 'item') { if (args.length >= 1) ctx.err('TypeError', 'index() の引数「item」に値が2つ渡されています', ''); args = [kwargs.item, ...args]; } else ctx.err('TypeError', 'index() にキーワード引数「' + ks[0] + '」はありません', ''); } }
      arity(ctx, args, 1, 3, 'index');
      const arr = self.data.list.__list, len = arr.length;
      let start = args.length >= 2 ? Math.max(0, Math.min(len, indexNormLoose(ctx, args[1], len))) : 0;
      let stop = args.length >= 3 ? Math.max(0, Math.min(len, indexNormLoose(ctx, args[2], len))) : len;
      /* バッチ97（F21-CAR-02 是正）：三値関係で探す */
      let indet97 = false;
      for (let i = start; i < stop; i++) { const r97 = ctx.eqRel97 ? ctx.eqRel97(arr[i], args[0]) : (ctx.eq(arr[i], args[0]) === true ? 'same' : 'diff'); if (r97 === 'same') { if (indet97) return ctx.unk('UserList.index() の結果'); return I(i); } if (r97 === 'indet') indet97 = true; }
      if (indet97) return ctx.unk('UserList.index() の結果');
      ctx.err('ValueError', ctx.repr(args[0]) + ' is not in list', '');
    },
    reverse: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'reverse'); self.data.list.__list.reverse(); return NONE; }, /* PYREF-B-R25-01 是正（バッチ68） */
    sort: (ctx, self, args, kwargs) => {
      arity(ctx, args, 0, 0, 'sort');
      /* PYREF-B-R25-01 是正（バッチ68）：sort のキーワードは key／reverse のみ */
      for (const k of Object.keys(kwargs || {})) if (k !== 'key' && k !== 'reverse') ctx.err('TypeError', 'sort() にキーワード引数「' + k + '」はありません', '');
      const keyFn = kwargs && 'key' in kwargs && !isNone(kwargs.key) ? kwargs.key : null;
      const rev = kwargs && 'reverse' in kwargs ? ctx.truthy(kwargs.reverse) === true : false;
      const deco = self.data.list.__list.map((v, i) => ({ v, i, k: keyFn ? ctx.call(keyFn, [v]) : v }));
      deco.sort((a, b) => {
        const lt = ctx.compare('<', a.k, b.k);
        const c = isUnk(lt) ? 0 : (lt === true || (isBool(lt) && lt.v)) ? -1 : (ctx.eq(a.k, b.k) === true ? 0 : 1);
        return (rev ? -c : c) || (a.i - b.i);
      });
      self.data.list.__list.length = 0;
      for (const d of deco) self.data.list.__list.push(d.v);
      return NONE;
    },
  },
  attrs: { data: (ctx, self) => self.data.list },
  getitem: (ctx, self, key) => {
    const arr = self.data.list.__list;
    if (key && key.__slice) {
      const idx = sliceIndices(ctx, key, arr.length);
      return ctx.native('collections.UserList', { list: LIST(idx.map((i) => arr[i])) });
    }
    const i = indexNorm(ctx, key, arr.length, 'UserList');
    if (i < 0 || i >= arr.length) ctx.err('IndexError', 'list index out of range', '');
    return arr[i];
  },
  setitem: (ctx, self, key, value) => {
    const arr = self.data.list.__list;
    if (key && key.__slice) {
      const idx = sliceIndices(ctx, key, arr.length);
      const vals = toArray(ctx, value, 'UserList');
      if (vals === null) return false;
      if (key.step !== null && key.step !== undefined && !isNone(key.step)) {
        if (vals.length !== idx.length) ctx.err('ValueError', '間隔つきスライスへの代入では要素の数を揃えてください', '');
        idx.forEach((pos, q) => { arr[pos] = vals[q]; });
      } else {
        const start = idx.length ? idx[0] : Math.min(arr.length, Math.max(0, (key.lo === null || key.lo === undefined || isNone(key.lo)) ? 0 : 0));
        const delCount = idx.length;
        arr.splice(idx.length ? idx[0] : arr.length, delCount, ...vals);
      }
      return true;
    }
    const i = indexNorm(ctx, key, arr.length, 'UserList');
    if (i < 0 || i >= arr.length) ctx.err('IndexError', 'list assignment index out of range', '');
    arr[i] = value;
    return true;
  },
  delitem: (ctx, self, key) => {
    const arr = self.data.list.__list;
    if (key && key.__slice) {
      const idx = sliceIndices(ctx, key, arr.length);
      const kill = new Set(idx);
      const keep = arr.filter((_, i2) => !kill.has(i2));
      arr.length = 0; arr.push(...keep);
      return true;
    }
    const i = indexNorm(ctx, key, arr.length, 'UserList');
    if (i < 0 || i >= arr.length) ctx.err('IndexError', 'list assignment index out of range', '');
    arr.splice(i, 1);
    return true;
  },
  contains: (ctx, self, item) => { let indet94 = false; for (const v of self.data.list.__list) { if (ctx.eq(v, item) === true) return true; /* バッチ94（F19-HASH-02 是正）：三値判定で見る */ const rr = elemRelIndet94(ctx, v, item); if (rr === 'same') return true; if (rr === 'indet') indet94 = true; } return indet94 ? null : false; },
  len: (ctx, self) => self.data.list.__list.length,
  iter: (ctx, self) => self.data.list.__list.slice(),
  repr: (ctx, self) => ctx.repr(self.data.list),
  eq: (ctx, self, other) => {
    const oarr = other && other.__native === 'collections.UserList' ? other.data.list.__list : isList(other) ? other.__list : null;
    if (oarr === null) return false;
    const a = self.data.list.__list;
    if (a.length !== oarr.length) return false;
    for (let i = 0; i < a.length; i++) { if (ctx.eq(a[i], oarr[i]) !== true) { /* バッチ94（F19-HASH-02 是正）：未確定を深部に含む要素対は三値判定で見る */ const rr = elemRelIndet94(ctx, a[i], oarr[i]); if (rr === 'same') continue; if (rr === 'indet') return null; return false; } }
    return true;
  },
  hash: () => null,
  truthy: (ctx, self) => self.data.list.__list.length > 0,
  binop: (ctx, self, op, other, reflected) => {
    const sarr = self.data.list.__list;
    const oarr = other && other.__native === 'collections.UserList' ? other.data.list.__list : isList(other) ? other.__list : null;
    if (op === '+' && oarr !== null) {
      const items = reflected ? oarr.concat(sarr) : sarr.concat(oarr);
      return ctx.native('collections.UserList', { list: LIST(items) });
    }
    if (op === '*') {
      const nv = reflected ? self : other;
      const n = intVal(ctx, nv);
      if (n === null || (reflected && !(other && other.__native === 'collections.UserList'))) return ctx.NOT_HANDLED;
      const src = reflected ? other.data.list.__list : sarr;
      const out = [];
      for (let r = 0; r < Math.max(0, n); r++) out.push(...src);
      return ctx.native('collections.UserList', { list: LIST(out) });
    }
    return ctx.NOT_HANDLED;
  },
};

function unwrapStr(ctx, v) {
  if (typeof v === 'string') return v;
  if (v && v.__native === 'collections.UserString') return v.data.str;
  return null;
}
function wrapStr(ctx, s) { return ctx.native('collections.UserString', { str: s }); }
/* PYREF-B-R26-01 是正（バッチ69）：UserString.center／ljust／rjust の実
 * シグネチャは (width, *args)（CPython 3.12.3 の inspect 実測）で、
 * width だけがキーワード束縛でき、fillchar は位置専用。width= を束縛し、
 * fillchar= を含む他のキーワードは TypeError にする */
function bindWidthKw(ctx, args, kwargs, fname) {
  const out = args.slice();
  for (const k of Object.keys(kwargs || {})) {
    if (k !== 'width') ctx.err('TypeError', fname + '() にキーワード引数「' + k + '」はありません', '');
    if (out.length >= 1) ctx.err('TypeError', fname + '() の引数「width」に値が2つ渡されています', '');
    out.unshift(kwargs[k]);
  }
  return out;
}
/* PYREF-B-R26-04 是正（バッチ69）：UserString.casefold は完全な Unicode
 * ケースフォールディング（lower とは別物）。差分表は CPython 3.12.3 の
 * 全コードポイント走査で生成した：casefold(ch) が JS の1文字
 * toLowerCase() と異なる 352 件だけを収め、残りは toLowerCase() で一致
 * することを全 1,114,112 コードポイントで検証済み（生成手順は報告書）。
 * 1文字ずつ適用するため語末シグマも lower の文脈規則でなくフォール
 * ディング規則（ς→σ、Σ→σ）になる */
const CASEFOLD_DIFF_US = { '\u00b5':'\u03bc','\u00df':'ss','\u0149':'\u02bcn','\u017f':'s','\u01f0':'j\u030c','\u0345':'\u03b9','\u0390':'\u03b9\u0308\u0301','\u03b0':'\u03c5\u0308\u0301','\u03c2':'\u03c3','\u03d0':'\u03b2','\u03d1':'\u03b8','\u03d5':'\u03c6','\u03d6':'\u03c0','\u03f0':'\u03ba','\u03f1':'\u03c1','\u03f5':'\u03b5','\u0587':'\u0565\u0582','\u13a0':'\u13a0','\u13a1':'\u13a1','\u13a2':'\u13a2','\u13a3':'\u13a3','\u13a4':'\u13a4','\u13a5':'\u13a5','\u13a6':'\u13a6','\u13a7':'\u13a7','\u13a8':'\u13a8','\u13a9':'\u13a9','\u13aa':'\u13aa','\u13ab':'\u13ab','\u13ac':'\u13ac','\u13ad':'\u13ad','\u13ae':'\u13ae','\u13af':'\u13af','\u13b0':'\u13b0','\u13b1':'\u13b1','\u13b2':'\u13b2','\u13b3':'\u13b3','\u13b4':'\u13b4','\u13b5':'\u13b5','\u13b6':'\u13b6','\u13b7':'\u13b7','\u13b8':'\u13b8','\u13b9':'\u13b9','\u13ba':'\u13ba','\u13bb':'\u13bb','\u13bc':'\u13bc','\u13bd':'\u13bd','\u13be':'\u13be','\u13bf':'\u13bf','\u13c0':'\u13c0','\u13c1':'\u13c1','\u13c2':'\u13c2','\u13c3':'\u13c3','\u13c4':'\u13c4','\u13c5':'\u13c5','\u13c6':'\u13c6','\u13c7':'\u13c7','\u13c8':'\u13c8','\u13c9':'\u13c9','\u13ca':'\u13ca','\u13cb':'\u13cb','\u13cc':'\u13cc','\u13cd':'\u13cd','\u13ce':'\u13ce','\u13cf':'\u13cf','\u13d0':'\u13d0','\u13d1':'\u13d1','\u13d2':'\u13d2','\u13d3':'\u13d3','\u13d4':'\u13d4','\u13d5':'\u13d5','\u13d6':'\u13d6','\u13d7':'\u13d7','\u13d8':'\u13d8','\u13d9':'\u13d9','\u13da':'\u13da','\u13db':'\u13db','\u13dc':'\u13dc','\u13dd':'\u13dd','\u13de':'\u13de','\u13df':'\u13df','\u13e0':'\u13e0','\u13e1':'\u13e1','\u13e2':'\u13e2','\u13e3':'\u13e3','\u13e4':'\u13e4','\u13e5':'\u13e5','\u13e6':'\u13e6','\u13e7':'\u13e7','\u13e8':'\u13e8','\u13e9':'\u13e9','\u13ea':'\u13ea','\u13eb':'\u13eb','\u13ec':'\u13ec','\u13ed':'\u13ed','\u13ee':'\u13ee','\u13ef':'\u13ef','\u13f0':'\u13f0','\u13f1':'\u13f1','\u13f2':'\u13f2','\u13f3':'\u13f3','\u13f4':'\u13f4','\u13f5':'\u13f5','\u13f8':'\u13f0','\u13f9':'\u13f1','\u13fa':'\u13f2','\u13fb':'\u13f3','\u13fc':'\u13f4','\u13fd':'\u13f5','\u1c80':'\u0432','\u1c81':'\u0434','\u1c82':'\u043e','\u1c83':'\u0441','\u1c84':'\u0442','\u1c85':'\u0442','\u1c86':'\u044a','\u1c87':'\u0463','\u1c88':'\ua64b','\u1c89':'\u1c89','\u1e96':'h\u0331','\u1e97':'t\u0308','\u1e98':'w\u030a','\u1e99':'y\u030a','\u1e9a':'a\u02be','\u1e9b':'\u1e61','\u1e9e':'ss','\u1f50':'\u03c5\u0313','\u1f52':'\u03c5\u0313\u0300','\u1f54':'\u03c5\u0313\u0301','\u1f56':'\u03c5\u0313\u0342','\u1f80':'\u1f00\u03b9','\u1f81':'\u1f01\u03b9','\u1f82':'\u1f02\u03b9','\u1f83':'\u1f03\u03b9','\u1f84':'\u1f04\u03b9','\u1f85':'\u1f05\u03b9','\u1f86':'\u1f06\u03b9','\u1f87':'\u1f07\u03b9','\u1f88':'\u1f00\u03b9','\u1f89':'\u1f01\u03b9','\u1f8a':'\u1f02\u03b9','\u1f8b':'\u1f03\u03b9','\u1f8c':'\u1f04\u03b9','\u1f8d':'\u1f05\u03b9','\u1f8e':'\u1f06\u03b9','\u1f8f':'\u1f07\u03b9','\u1f90':'\u1f20\u03b9','\u1f91':'\u1f21\u03b9','\u1f92':'\u1f22\u03b9','\u1f93':'\u1f23\u03b9','\u1f94':'\u1f24\u03b9','\u1f95':'\u1f25\u03b9','\u1f96':'\u1f26\u03b9','\u1f97':'\u1f27\u03b9','\u1f98':'\u1f20\u03b9','\u1f99':'\u1f21\u03b9','\u1f9a':'\u1f22\u03b9','\u1f9b':'\u1f23\u03b9','\u1f9c':'\u1f24\u03b9','\u1f9d':'\u1f25\u03b9','\u1f9e':'\u1f26\u03b9','\u1f9f':'\u1f27\u03b9','\u1fa0':'\u1f60\u03b9','\u1fa1':'\u1f61\u03b9','\u1fa2':'\u1f62\u03b9','\u1fa3':'\u1f63\u03b9','\u1fa4':'\u1f64\u03b9','\u1fa5':'\u1f65\u03b9','\u1fa6':'\u1f66\u03b9','\u1fa7':'\u1f67\u03b9','\u1fa8':'\u1f60\u03b9','\u1fa9':'\u1f61\u03b9','\u1faa':'\u1f62\u03b9','\u1fab':'\u1f63\u03b9','\u1fac':'\u1f64\u03b9','\u1fad':'\u1f65\u03b9','\u1fae':'\u1f66\u03b9','\u1faf':'\u1f67\u03b9','\u1fb2':'\u1f70\u03b9','\u1fb3':'\u03b1\u03b9','\u1fb4':'\u03ac\u03b9','\u1fb6':'\u03b1\u0342','\u1fb7':'\u03b1\u0342\u03b9','\u1fbc':'\u03b1\u03b9','\u1fbe':'\u03b9','\u1fc2':'\u1f74\u03b9','\u1fc3':'\u03b7\u03b9','\u1fc4':'\u03ae\u03b9','\u1fc6':'\u03b7\u0342','\u1fc7':'\u03b7\u0342\u03b9','\u1fcc':'\u03b7\u03b9','\u1fd2':'\u03b9\u0308\u0300','\u1fd3':'\u03b9\u0308\u0301','\u1fd6':'\u03b9\u0342','\u1fd7':'\u03b9\u0308\u0342','\u1fe2':'\u03c5\u0308\u0300','\u1fe3':'\u03c5\u0308\u0301','\u1fe4':'\u03c1\u0313','\u1fe6':'\u03c5\u0342','\u1fe7':'\u03c5\u0308\u0342','\u1ff2':'\u1f7c\u03b9','\u1ff3':'\u03c9\u03b9','\u1ff4':'\u03ce\u03b9','\u1ff6':'\u03c9\u0342','\u1ff7':'\u03c9\u0342\u03b9','\u1ffc':'\u03c9\u03b9','\ua7cb':'\ua7cb','\ua7cc':'\ua7cc','\ua7ce':'\ua7ce','\ua7d2':'\ua7d2','\ua7d4':'\ua7d4','\ua7da':'\ua7da','\ua7dc':'\ua7dc','\uab70':'\u13a0','\uab71':'\u13a1','\uab72':'\u13a2','\uab73':'\u13a3','\uab74':'\u13a4','\uab75':'\u13a5','\uab76':'\u13a6','\uab77':'\u13a7','\uab78':'\u13a8','\uab79':'\u13a9','\uab7a':'\u13aa','\uab7b':'\u13ab','\uab7c':'\u13ac','\uab7d':'\u13ad','\uab7e':'\u13ae','\uab7f':'\u13af','\uab80':'\u13b0','\uab81':'\u13b1','\uab82':'\u13b2','\uab83':'\u13b3','\uab84':'\u13b4','\uab85':'\u13b5','\uab86':'\u13b6','\uab87':'\u13b7','\uab88':'\u13b8','\uab89':'\u13b9','\uab8a':'\u13ba','\uab8b':'\u13bb','\uab8c':'\u13bc','\uab8d':'\u13bd','\uab8e':'\u13be','\uab8f':'\u13bf','\uab90':'\u13c0','\uab91':'\u13c1','\uab92':'\u13c2','\uab93':'\u13c3','\uab94':'\u13c4','\uab95':'\u13c5','\uab96':'\u13c6','\uab97':'\u13c7','\uab98':'\u13c8','\uab99':'\u13c9','\uab9a':'\u13ca','\uab9b':'\u13cb','\uab9c':'\u13cc','\uab9d':'\u13cd','\uab9e':'\u13ce','\uab9f':'\u13cf','\uaba0':'\u13d0','\uaba1':'\u13d1','\uaba2':'\u13d2','\uaba3':'\u13d3','\uaba4':'\u13d4','\uaba5':'\u13d5','\uaba6':'\u13d6','\uaba7':'\u13d7','\uaba8':'\u13d8','\uaba9':'\u13d9','\uabaa':'\u13da','\uabab':'\u13db','\uabac':'\u13dc','\uabad':'\u13dd','\uabae':'\u13de','\uabaf':'\u13df','\uabb0':'\u13e0','\uabb1':'\u13e1','\uabb2':'\u13e2','\uabb3':'\u13e3','\uabb4':'\u13e4','\uabb5':'\u13e5','\uabb6':'\u13e6','\uabb7':'\u13e7','\uabb8':'\u13e8','\uabb9':'\u13e9','\uabba':'\u13ea','\uabbb':'\u13eb','\uabbc':'\u13ec','\uabbd':'\u13ed','\uabbe':'\u13ee','\uabbf':'\u13ef','\ufb00':'ff','\ufb01':'fi','\ufb02':'fl','\ufb03':'ffi','\ufb04':'ffl','\ufb05':'st','\ufb06':'st','\ufb13':'\u0574\u0576','\ufb14':'\u0574\u0565','\ufb15':'\u0574\u056b','\ufb16':'\u057e\u0576','\ufb17':'\u0574\u056d','\ud803\udd50':'\ud803\udd50','\ud803\udd51':'\ud803\udd51','\ud803\udd52':'\ud803\udd52','\ud803\udd53':'\ud803\udd53','\ud803\udd54':'\ud803\udd54','\ud803\udd55':'\ud803\udd55','\ud803\udd56':'\ud803\udd56','\ud803\udd57':'\ud803\udd57','\ud803\udd58':'\ud803\udd58','\ud803\udd59':'\ud803\udd59','\ud803\udd5a':'\ud803\udd5a','\ud803\udd5b':'\ud803\udd5b','\ud803\udd5c':'\ud803\udd5c','\ud803\udd5d':'\ud803\udd5d','\ud803\udd5e':'\ud803\udd5e','\ud803\udd5f':'\ud803\udd5f','\ud803\udd60':'\ud803\udd60','\ud803\udd61':'\ud803\udd61','\ud803\udd62':'\ud803\udd62','\ud803\udd63':'\ud803\udd63','\ud803\udd64':'\ud803\udd64','\ud803\udd65':'\ud803\udd65','\ud81b\udea0':'\ud81b\udea0','\ud81b\udea1':'\ud81b\udea1','\ud81b\udea2':'\ud81b\udea2','\ud81b\udea3':'\ud81b\udea3','\ud81b\udea4':'\ud81b\udea4','\ud81b\udea5':'\ud81b\udea5','\ud81b\udea6':'\ud81b\udea6','\ud81b\udea7':'\ud81b\udea7','\ud81b\udea8':'\ud81b\udea8','\ud81b\udea9':'\ud81b\udea9','\ud81b\udeaa':'\ud81b\udeaa','\ud81b\udeab':'\ud81b\udeab','\ud81b\udeac':'\ud81b\udeac','\ud81b\udead':'\ud81b\udead','\ud81b\udeae':'\ud81b\udeae','\ud81b\udeaf':'\ud81b\udeaf','\ud81b\udeb0':'\ud81b\udeb0','\ud81b\udeb1':'\ud81b\udeb1','\ud81b\udeb2':'\ud81b\udeb2','\ud81b\udeb3':'\ud81b\udeb3','\ud81b\udeb4':'\ud81b\udeb4','\ud81b\udeb5':'\ud81b\udeb5','\ud81b\udeb6':'\ud81b\udeb6','\ud81b\udeb7':'\ud81b\udeb7','\ud81b\udeb8':'\ud81b\udeb8' };
function pyCasefoldUS(s) { let out = ''; for (const ch of s) out += Object.hasOwn(CASEFOLD_DIFF_US, ch) ? CASEFOLD_DIFF_US[ch] : ch.toLowerCase(); return out; }
/* UC-PYREF-B-R26-01 裁定用（バッチ69）：format_map の実 CPython は
 * 置換フィールドがある場合にだけマッピングを引く。閉じ括弧のある
 * 単独 { フィールドの有無を返す（{{／}} のエスケープは除く。
 * 閉じ括弧のない { は ValueError 側に倒すためフィールドに数えない） */
function hasFormatField(s) {
  const a = Array.from(s);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '{') {
      if (a[i + 1] === '{') { i++; continue; }
      let j = i + 1; while (j < a.length && a[j] !== '}') j++;
      if (j < a.length) return true;
    } else if (a[i] === '}' && a[i + 1] === '}') i++;
  }
  return false;
}
/* PYREF-B-R25-01／02／06 是正（バッチ68）：UserString.strip 系は
 * chars= を正しく束縛する（従来は kwargs を渡さず無視していた）。
 * 余分な位置引数も TypeError にする */
function bindStrChars(ctx, args, kwargs, fname) {
  const bound = bindKw(ctx, args, kwargs || {}, ['chars'], fname);
  if (bound.length > 1) ctx.err('TypeError', fname + '() の引数は最大で1つです', '');
  return bound;
}
/* start／end の範囲正規化（コードポイント単位） */
function strBounds(ctx, s, args) {
  const a = Array.from(s), L = a.length;
  const bd = (v, def) => { if (v === undefined || isNone(v)) return def; const n = intVal(ctx, v); if (n === null) ctx.err('TypeError', '開始・終了位置には整数を使ってください', ''); let k = n; if (k < 0) { k += L; if (k < 0) k = 0; } return Math.min(k, L); };
  return [bd(args[1], 0), bd(args[2], L)];
}
function strFindRange(ctx, s, args, reverse) {
  arity(ctx, args, 1, 3, reverse ? 'rfind' : 'find');
  const p = unwrapStr(ctx, args[0]);
  if (p === null) ctx.err('TypeError', '探す文字列には文字列を使ってください', '');
  const [st, en] = strBounds(ctx, s, args);
  const a = Array.from(s);
  if (st > en) return -1;
  const sub = a.slice(st, en).join('');
  const at = reverse ? sub.lastIndexOf(p) : sub.indexOf(p);
  if (at < 0) return -1;
  return st + Array.from(sub.slice(0, at)).length;
}
function strStartsEnds(ctx, s, args, which) {
  arity(ctx, args, 1, 3, which);
  const [st, en] = strBounds(ctx, s, args);
  const a = Array.from(s);
  const win = a.slice(st, en).join('');
  const cands = isTuple(args[0]) ? args[0].__tuple : [args[0]];
  for (const c of cands) {
    const p = unwrapStr(ctx, c);
    if (p === null) ctx.err('TypeError', which + '() の引数には文字列を使ってください', '');
    if (which === 'startswith' ? win.startsWith(p) : win.endsWith(p)) return true;
  }
  return false;
}
function strPad(ctx, s, args, which) {
  const w = intVal(ctx, args[0]);
  if (w === null) ctx.err('TypeError', which + '() の幅には整数を使ってください', '');
  let fill = ' ';
  if (args.length >= 2) { const f = unwrapStr(ctx, args[1]); if (f === null || Array.from(f).length !== 1) ctx.err('TypeError', '埋め文字は1文字の文字列にしてください', ''); fill = f; }
  const a = Array.from(s);
  if (a.length >= w) return s;
  const n = w - a.length;
  if (which === 'ljust') return s + fill.repeat(n);
  if (which === 'rjust') return fill.repeat(n) + s;
  const l = Math.floor(n / 2) + ((n & w) & 1);
  return fill.repeat(l) + s + fill.repeat(n - l);
}
/* 簡易 str.format（{}, {0}, {name}, !r／!s, 基本的な書式指定子） */
function strFormatSimple(ctx, s, args, kwargs, mapDict, mapResolve) {
  let auto = 0, usedAuto = false, usedManual = false;
  const valStr = (v, conv) => {
    if (conv === 'r') return ctx.repr(unwrapStr(ctx, v) !== null ? unwrapStr(ctx, v) : v);
    const u = unwrapStr(ctx, v);
    if (u !== null) return u;
    if (typeof v === 'string') return v;
    return ctx.strOf(v);
  };
  const applySpec = (v, spec) => {
    if (!spec) return valStr(v);
    const m = /^(?:(.)?([<>=^]))?([+\- ])?(#)?(0)?(\d+)?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec);
    if (!m) return valStr(v);
    const fill = m[1] || ' ', align = m[2] || '', width = m[6] ? parseInt(m[6], 10) : 0, prec = m[7] !== undefined ? parseInt(m[7], 10) : undefined, typ = m[8] || '';
    const num = isNum(v) ? v.v : isBool(v) ? (v.v ? 1 : 0) : null;
    let body;
    if (num !== null && typ && 'eEfFgG%'.includes(typ)) {
      if (typ === '%') body = (num * 100).toFixed(prec !== undefined ? prec : 6) + '%';
      else if (typ === 'f' || typ === 'F') body = num.toFixed(prec !== undefined ? prec : 6);
      else if (typ === 'e' || typ === 'E') body = num.toExponential(prec !== undefined ? prec : 6);
      else body = String(num);
      if (typ === 'E' || typ === 'F' || typ === 'G') body = body.toUpperCase();
    } else if (num !== null && (typ === 'd' || typ === '')) {
      body = String(Math.trunc(num));
      if (prec !== undefined) body = body.padStart(prec, '0');
    } else if (num !== null && typ === 'x') body = Math.trunc(num).toString(16);
    else if (num !== null && typ === 'X') body = Math.trunc(num).toString(16).toUpperCase();
    else if (num !== null && typ === 'o') body = Math.trunc(num).toString(8);
    else if (num !== null && typ === 'b') body = Math.trunc(num).toString(2);
    else if (num !== null && typ === 'c') body = String.fromCodePoint(Math.trunc(num));
    else { body = valStr(v); if (prec !== undefined) body = Array.from(body).slice(0, prec).join(''); }
    const a = Array.from(body);
    if (a.length < width) {
      const n = width - a.length;
      const al = align || (num !== null && typ !== 's' ? '>' : '<');
      if (al === '<') body = body + fill.repeat(n);
      else if (al === '>') body = fill.repeat(n) + body;
      else if (al === '^') { const l = Math.floor(n / 2); body = fill.repeat(l) + body + fill.repeat(n - l); }
      else body = fill.repeat(n) + body;
    }
    return body;
  };
  let out = '', i = 0;
  const chars = Array.from(s);
  while (i < chars.length) {
    const ch = chars[i];
    if (ch === '{') {
      if (chars[i + 1] === '{') { out += '{'; i += 2; continue; }
      let j = i + 1, field = '';
      while (j < chars.length && chars[j] !== '}') { field += chars[j]; j++; }
      if (j >= chars.length) ctx.err('ValueError', '書式文字列に単独の { があります', '');
      const colon = field.indexOf(':');
      const spec = colon >= 0 ? field.slice(colon + 1) : '';
      let head = colon >= 0 ? field.slice(0, colon) : field;
      let conv = '';
      const bang = head.indexOf('!');
      if (bang >= 0) { conv = head.slice(bang + 1); head = head.slice(0, bang); }
      let v;
      if (mapDict) { v = mapResolve ? mapResolve(head) : dictGet(mapDict, head); if (v === undefined) ctx.keyErr(head); }
      else if (head === '') { if (usedManual) ctx.err('ValueError', '自動番号と手動番号は混ぜられません', ''); usedAuto = true; v = args[auto++]; if (v === undefined) ctx.err('IndexError', '置き換えフィールドの番号が範囲外です', ''); }
      else if (/^\d+$/.test(head)) { if (usedAuto) ctx.err('ValueError', '自動番号と手動番号は混ぜられません', ''); usedManual = true; v = args[parseInt(head, 10)]; if (v === undefined) ctx.err('IndexError', '置き換えフィールドの番号が範囲外です', ''); }
      else { v = (kwargs || {})[head]; if (v === undefined) ctx.keyErr(head); }
      out += conv ? valStr(v, conv) : applySpec(v, spec);
      i = j + 1; continue;
    }
    if (ch === '}') { if (chars[i + 1] === '}') { out += '}'; i += 2; continue; } ctx.err('ValueError', '書式文字列に単独の } があります', ''); }
    out += ch; i++;
  }
  return out;
}
function strMaketrans(ctx, args, kwargs) {
  noKwargs(ctx, kwargs || {}, 'maketrans');
  const d = DICT();
  const put = (k, v) => { if (!dictSet(d, NUM(k, false), v)) ctx.err('TypeError', 'maketrans の表を作れません', ''); };
  if (args.length === 1 && dictOfValue(args[0])) {
    for (const [k, v] of dictPairs(args[0])) {
      const ks = typeof k === 'string' ? k : unwrapStr(ctx, k);
      const key = (isNum(k) && !k.f) ? k.v : (ks !== null && Array.from(ks).length === 1) ? ks.codePointAt(0) : null;
      if (key === null) ctx.err('TypeError', 'maketrans のキーは1文字の文字列か整数にしてください', '');
      if (!(isNone(v) || (isNum(v) && !v.f) || typeof v === 'string' || unwrapStr(ctx, v) !== null)) ctx.err('TypeError', 'maketrans の値は文字列・整数・None のいずれかにしてください', '');
      put(key, v);
    }
    return d;
  }
  arity(ctx, args, 2, 3, 'maketrans');
  const x = unwrapStr(ctx, args[0]), y = unwrapStr(ctx, args[1]);
  if (x === null || y === null) ctx.err('TypeError', 'maketrans() の引数には文字列を使ってください', '');
  const xa = Array.from(x), ya = Array.from(y);
  if (xa.length !== ya.length) ctx.err('ValueError', 'maketrans の2つの文字列は同じ長さにしてください', '');
  xa.forEach((ch, i2) => put(ch.codePointAt(0), NUM(ya[i2].codePointAt(0), false)));
  if (args.length === 3) { const z = unwrapStr(ctx, args[2]); if (z === null) ctx.err('TypeError', 'maketrans() の引数には文字列を使ってください', ''); for (const ch of z) put(ch.codePointAt(0), NONE); }
  return d;
}
function strSplitImpl(ctx, s, args, reverse) {
  let sep = args.length >= 1 ? args[0] : NONE;
  if (sep !== undefined && !isNone(sep)) { const u = unwrapStr(ctx, sep); if (u === null) ctx.err('TypeError', '区切りは文字列か None にしてください', ''); sep = u; } else sep = null;
  let maxsplit = args.length >= 2 ? intVal(ctx, args[1]) : -1;
  if (maxsplit === null) ctx.err('TypeError', 'maxsplit には整数を使ってください', '');
  if (sep === '') ctx.err('ValueError', '区切りに空文字列は使えません', '');
  if (sep === null) {
    const parts = s.split(/\s+/).filter((x) => x.length > 0);
    if (s.trim() === '') return (maxsplit === 0) ? [s] : [];
    if (maxsplit < 0) return parts;
    if (!reverse) { if (parts.length <= maxsplit) return parts; const head = parts.slice(0, maxsplit); const rest = s.trimStart(); let idx = 0, cnt = 0; const a = Array.from(s); let pos = 0; while (pos < a.length && cnt < maxsplit) { while (pos < a.length && /\s/.test(a[pos])) pos++; while (pos < a.length && !/\s/.test(a[pos])) pos++; cnt++; } while (pos < a.length && /\s/.test(a[pos])) pos++; return [...head, a.slice(pos).join('')]; }
    if (parts.length <= maxsplit) return parts;
    const tail = parts.slice(parts.length - maxsplit);
    const a = Array.from(s); let pos = a.length; let cnt = 0;
    while (pos > 0 && cnt < maxsplit) { while (pos > 0 && /\s/.test(a[pos - 1])) pos--; while (pos > 0 && !/\s/.test(a[pos - 1])) pos--; cnt++; }
    while (pos > 0 && /\s/.test(a[pos - 1])) pos--;
    return [a.slice(0, pos).join(''), ...tail];
  }
  if (maxsplit === 0) return [s];
  if (!reverse) {
    if (maxsplit < 0) return s.split(sep);
    const out = []; let rest = s, n = 0;
    while (n < maxsplit) { const at = rest.indexOf(sep); if (at < 0) break; out.push(rest.slice(0, at)); rest = rest.slice(at + sep.length); n++; }
    out.push(rest); return out;
  }
  if (maxsplit < 0) return s.split(sep);
  const out = []; let rest = s, n = 0;
  while (n < maxsplit) { const at = rest.lastIndexOf(sep); if (at < 0) break; out.unshift(rest.slice(at + sep.length)); rest = rest.slice(0, at); n++; }
  out.unshift(rest); return out;
}
function strSplitlines(s, keep) {
  const out = [];
  const re = /\r\n|\r|\n|\v|\f|\x1c|\x1d|\x1e|\x85|\u2028|\u2029/g;
  let last = 0, m;
  while ((m = re.exec(s)) !== null) { out.push(s.slice(last, keep ? m.index + m[0].length : m.index)); last = m.index + m[0].length; }
  if (last < s.length) out.push(s.slice(last));
  return out;
}
const UserStringDef = {
  typeName: 'UserString',
  parents: ['collections.abc.Sequence'],
  construct: (ctx, args, kwargs) => {
    arity(ctx, args, 0, 1, 'UserString');
    // CONV-R8-PYENGINE 是正：実 CPython 3.12.3 の UserString.__init__
    // (self, seq) は seq が必須で、名前つき（seq=）でも渡せる。従来は
    // 引数なしを無言で '' にし、seq= を TypeError にしていた（実測：
    // 引数なし・二重指定・未知のキーワードはいずれも TypeError）。
    let seq = args.length === 1 ? args[0] : undefined;
    if (kwargs) for (const k of Object.keys(kwargs)) {
      if (k !== 'seq') ctx.err('TypeError', 'UserString() にキーワード引数「' + k + '」はありません', '');
      if (seq !== undefined) ctx.err('TypeError', 'UserString() の引数「seq」が位置とキーワードの両方で渡されています', '');
      seq = kwargs[k];
    }
    if (seq === undefined) ctx.err('TypeError', 'UserString() には引数「seq」が必要です', '');
    const s = unwrapStr(ctx, seq);
    if (s !== null) return wrapStr(ctx, s);
    const st = ctx.strOf(seq);
    if (isUnk(seq)) return ctx.unk('UserString の中身');
    return wrapStr(ctx, st);
  },
  methods: {
    upper: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'upper'); return wrapStr(ctx, PyAPI.pyUpper15(self.data.str)); }, /* PYREF-B-R27-04 是正（バッチ70）：Unicode 15.0 準拠（エンジン側 pyUpper15 に一本化） */
    lower: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'lower'); return wrapStr(ctx, PyAPI.pyLower15(self.data.str)); }, /* PYREF-B-R27-04 是正（バッチ70） */
    capitalize: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'capitalize'); return wrapStr(ctx, PyAPI.pyCapitalize15(self.data.str)); }, /* PYREF-B-R27-04(c) 是正（バッチ70）：タイトルケース写像（ß→'Ss'）＋Final_Sigma 込みの小文字化。従来は先頭を UTF-16 単位で切り大文字写像を使っていた */
    title: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'title'); return wrapStr(ctx, PyAPI.pyTitle15(self.data.str)); }, /* PYREF-B-R27-01 是正（バッチ70）：従来は空白区切り＋先頭のみ大文字化相当で通常入力でも誤値だった。素の str と同じ実物アルゴリズム（前文字の cased 判定による単語境界＋単語内の小文字化、タイトルケース写像）に一本化 */
    swapcase: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'swapcase'); return wrapStr(ctx, PyAPI.pySwapcase15(self.data.str)); }, /* PYREF-B-R27-04(b) 是正（バッチ70）：Lt 文字の誤変換（大文字化・分解）等を是正し素の str と同一機構に一本化 */
    strip: (ctx, self, args, kwargs) => wrapStr(ctx, stripImpl(self.data.str, bindStrChars(ctx, args, kwargs, 'strip'), ctx, true, true)),
    lstrip: (ctx, self, args, kwargs) => wrapStr(ctx, stripImpl(self.data.str, bindStrChars(ctx, args, kwargs, 'lstrip'), ctx, true, false)),
    rstrip: (ctx, self, args, kwargs) => wrapStr(ctx, stripImpl(self.data.str, bindStrChars(ctx, args, kwargs, 'rstrip'), ctx, false, true)),
    replace: (ctx, self, args, kwargs) => {
      /* PYREF-B-R25-01／02 是正（バッチ68）：UserString.replace の引数名は
       * old／new／maxsplit（count= は実物も TypeError） */
      args = bindKw(ctx, args, kwargs || {}, ['old', 'new', 'maxsplit'], 'replace');
      arity(ctx, args, 2, 3, 'replace');
      const oldS = unwrapStr(ctx, args[0]), newS = unwrapStr(ctx, args[1]);
      if (oldS === null || newS === null) ctx.err('TypeError', 'replace() の引数には文字列を使ってください', '');
      let cnt = args.length === 3 ? intVal(ctx, args[2]) : -1;
      if (cnt === null) cnt = -1;
      let out = self.data.str;
      if (oldS === '') { out = out.split('').join(newS); if (cnt !== 0) out = newS + out + newS; }
      else if (cnt < 0) out = out.split(oldS).join(newS);
      else { let n = 0; out = out.split(oldS).map((p2, i2) => (i2 === 0 ? p2 : (n++ < cnt ? newS + p2 : oldS + p2))).join(''); }
      return wrapStr(ctx, out);
    },
    join: (ctx, self, args, kwargs) => {
      /* PYREF-B-R26-02 是正（バッチ69）：従来は kwargs を受け取らず
       * bogus キーワードを黙って受理していた。実シグネチャは (seq) で
       * seq= は束縛でき、それ以外は TypeError
       * PYREF-B-R26-05 是正（バッチ69）：戻り値型は実 CPython では素の
       * str（UserString ではない） */
      args = bindKw(ctx, args, kwargs || {}, ['seq'], 'join');
      arity(ctx, args, 1, 1, 'join');
      const arr = toArray(ctx, args[0], 'join');
      if (arr === null) return ctx.unk('join の結果');
      const parts = arr.map((v) => { const s2 = unwrapStr(ctx, v); if (s2 === null) ctx.err('TypeError', 'join() の要素には文字列を使ってください', ''); return s2; });
      return parts.join(self.data.str);
    },
    /* PYREF-B-R26-01 是正の一般形（バッチ69・機械列挙走査で検出）：
     * find 系7メソッドの実シグネチャは (sub／prefix／suffix, start=0,
     * end=maxsize) で start／end もキーワード束縛できる（CPython
     * 3.12.3 の inspect 実測）。従来は第1引数名だけを束縛し start=／
     * end= を虚偽拒否していたため、全引数名を束縛する */
    startswith: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['prefix', 'start', 'end'], 'startswith'); return BOOL(strStartsEnds(ctx, self.data.str, args, 'startswith')); },
    endswith: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['suffix', 'start', 'end'], 'endswith'); return BOOL(strStartsEnds(ctx, self.data.str, args, 'endswith')); },
    find: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['sub', 'start', 'end'], 'find'); return I(strFindRange(ctx, self.data.str, args, false)); },
    rfind: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['sub', 'start', 'end'], 'rfind'); return I(strFindRange(ctx, self.data.str, args, true)); },
    count: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['sub', 'start', 'end'], 'count'); arity(ctx, args, 1, 3, 'count'); const p = unwrapStr(ctx, args[0]); if (p === null) ctx.err('TypeError', 'count() の引数には文字列を使ってください', ''); const [st, en] = strBounds(ctx, self.data.str, args); const sub = Array.from(self.data.str).slice(st, en).join(''); if (p === '') return I(Array.from(sub).length + 1); return I(sub.split(p).length - 1); },
    index: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['sub', 'start', 'end'], 'index'); const at = strFindRange(ctx, self.data.str, args, false); if (at < 0) ctx.err('ValueError', 'substring not found', ''); return I(at); },
    rindex: (ctx, self, args, kwargs) => { args = bindKw(ctx, args, kwargs || {}, ['sub', 'start', 'end'], 'rindex'); const at = strFindRange(ctx, self.data.str, args, true); if (at < 0) ctx.err('ValueError', 'substring not found', ''); return I(at); },
    /* PYREF-B-R25-05 是正（バッチ68）：UserString の欠落メソッド32名を
     * 素の str と同じ意味論で実装する（戻り値の型は実 CPython に合わせ、
     * 文字列を返すものは UserString、format／format_map／join 系の一部と
     * partition 系・split 系は素の str／list を返す） */
    casefold: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'casefold'); return wrapStr(ctx, pyCasefoldUS(self.data.str)); }, /* PYREF-B-R26-04 是正（バッチ69）：lower でなく完全なケースフォールディング */
    center: (ctx, self, args, kwargs) => { const a = bindWidthKw(ctx, args, kwargs, 'center'); arity(ctx, a, 1, 2, 'center'); return wrapStr(ctx, strPad(ctx, self.data.str, a, 'center')); }, /* PYREF-B-R26-01 是正（バッチ69） */
    ljust: (ctx, self, args, kwargs) => { const a = bindWidthKw(ctx, args, kwargs, 'ljust'); arity(ctx, a, 1, 2, 'ljust'); return wrapStr(ctx, strPad(ctx, self.data.str, a, 'ljust')); }, /* PYREF-B-R26-01 是正（バッチ69） */
    rjust: (ctx, self, args, kwargs) => { const a = bindWidthKw(ctx, args, kwargs, 'rjust'); arity(ctx, a, 1, 2, 'rjust'); return wrapStr(ctx, strPad(ctx, self.data.str, a, 'rjust')); }, /* PYREF-B-R26-01 是正（バッチ69） */
    zfill: (ctx, self, args, kwargs) => { const bound = bindKw(ctx, args, kwargs || {}, ['width'], 'zfill'); arity(ctx, bound, 1, 1, 'zfill'); const w = intVal(ctx, bound[0]); if (w === null) ctx.err('TypeError', 'zfill() の幅には整数を使ってください', ''); const a = Array.from(self.data.str); if (a.length >= w) return wrapStr(ctx, self.data.str); const sign = (a[0] === '+' || a[0] === '-') ? 1 : 0; return wrapStr(ctx, a.slice(0, sign).join('') + '0'.repeat(w - a.length) + a.slice(sign).join('')); }, /* PYREF-B-R26-01 是正（バッチ69）：width= を束縛 */
    encode: (ctx, self, args, kwargs) => {
      const bound = bindKw(ctx, args, kwargs || {}, ['encoding', 'errors'], 'encode');
      arity(ctx, bound, 0, 2, 'encode');
      /* PYREF-B-R26-01 是正（バッチ69）：errors= 単独形では bindKw の
       * 埋め草 undefined が bound[0] に残る。未指定として既定値を使う
       * （従来は undefined を encoding と誤認して TypeError だった） */
      const encName = (bound.length >= 1 && bound[0] !== undefined) ? unwrapStr(ctx, bound[0]) : 'utf-8';
      if (encName === null) ctx.err('TypeError', 'encode() の encoding には文字列を使ってください', '');
      const errMode = (bound.length >= 2 && bound[1] !== undefined) ? unwrapStr(ctx, bound[1]) : undefined;
      const ef = (kind, msg) => ctx.err(kind, msg, '');
      const enc = PyAPI.resolveEncoding(encName, ef);
      const errors = PyAPI.checkErrorsMode(errMode, ef);
      return PyAPI.BYTESV(PyAPI.encodeStrToBytes(self.data.str, enc, errors, ef));
    },
    expandtabs: (ctx, self, args, kwargs) => { const bound = bindKw(ctx, args, kwargs || {}, ['tabsize'], 'expandtabs'); arity(ctx, bound, 0, 1, 'expandtabs'); const ts = bound.length === 1 ? intVal(ctx, bound[0]) : 8; if (ts === null) ctx.err('TypeError', 'expandtabs() の tabsize には整数を使ってください', ''); let out = '', col = 0; for (const ch of self.data.str) { if (ch === '\t') { const n = ts > 0 ? ts - (col % ts) : 0; out += ' '.repeat(n); col += n; } else if (ch === '\n' || ch === '\r') { out += ch; col = 0; } else { out += ch; col++; } } return wrapStr(ctx, out); },
    format: (ctx, self, args, kwargs) => strFormatSimple(ctx, self.data.str, args, kwargs || {}),
    format_map: (ctx, self, args, kwargs) => {
      /* PYREF-B-R26-01 是正（バッチ69）：実シグネチャは (mapping) で
       * mapping= を束縛できる（従来は noKwargs で虚偽拒否していた）
       * UC-PYREF-B-R26-01 裁定＝欠陥として是正（バッチ69）：実 CPython
       * 3.12.3 実走で、非マッピング引数は置換フィールドが無い場合に
       * 受理され（エスケープ解除だけ行う）、フィールドがある場合は
       * TypeError になることを確認した。懶惰な引きの機構を再現する
       * PYREF-B-R28-03 是正（バッチ71）：実 CPython の UserString.format_map
       * は self.data.format_map(mapping) への委譲で素の str と完全に同一の
       * 意味論を持つ。従来は限定リゾルバ（strFormatSimple）を使っており、
       * 入れ子添字・属性・入れ子書式仕様・__getitem__ のみのマッピング・
       * 例外伝播が素の str 側でのみ一致する非対称があった。エンジン側の
       * format_map 入口（ctx.strFormatMap＝formatMapFor）へ委譲して一本化
       * した（位置フィールドの ValueError＝R28-01、dict サブクラスの
       * __missing__＝R28-02 も同一経路で効く）。戻り値は実物どおり素の str */
      const bound = bindKw(ctx, args, kwargs || {}, ['mapping'], 'format_map');
      arity(ctx, bound, 1, 1, 'format_map');
      return ctx.strFormatMap(self.data.str, bound[0]);
    },
    isalnum: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isalnum'); const a = Array.from(self.data.str); return BOOL(a.length > 0 && a.every((ch) => /^\p{L}$/u.test(ch) || PyAPI.pyNumericCp(ch.codePointAt(0)) || PyAPI.pyDigitCp(ch.codePointAt(0)))); }, /* PYREF-B-R31-01 是正（バッチ74）：数値側を素の str.isalnum と同一機構（版固定表）へ一本化。文字側 \p{L} は版差候補 UC-PYREF-B-R31-C01 の範囲で現状維持 */
    isalpha: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isalpha'); return BOOL(self.data.str.length > 0 && /^\p{L}+$/u.test(self.data.str)); },
    isascii: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isascii'); return BOOL(/^[\x00-\x7F]*$/.test(self.data.str)); },
    isdecimal: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isdecimal'); return BOOL(self.data.str.length > 0 && Array.from(self.data.str).every((ch) => PyAPI.pyDecimalCp(ch.codePointAt(0)))); }, /* PYREF-B-R31-01 是正（バッチ74）：素の str と同一機構（版固定表 pyDecimalCp）へ一本化 */
    isdigit: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isdigit'); return BOOL(self.data.str.length > 0 && Array.from(self.data.str).every((ch) => PyAPI.pyDigitCp(ch.codePointAt(0)))); }, /* PYREF-B-R31-01 是正（バッチ74）：従来の独自集合 [\u00B2\u00B3\u00B9\u2460-\u2473] は PY_DIGIT_EXTRA の範囲群（エチオピア数字 U+1369–1371・U+19DA・上付き／下付き・括弧付き等116点）を取りこぼし、⑩–⑳（U+2469–2473）の11点を誤って含んでいた。素の str と同一機構（版固定表 pyDigitCp）へ一本化 */
    isidentifier: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isidentifier'); const a = Array.from(self.data.str); return BOOL(a.length > 0 && (a[0] === '_' || /^\p{XID_Start}$/u.test(a[0])) && a.slice(1).every((ch) => ch !== '\u200c' && ch !== '\u200d' && /^\p{XID_Continue}$/u.test(ch))); },
    islower: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'islower'); const a = Array.from(self.data.str); return BOOL(a.some((ch) => /^\p{Lowercase}$/u.test(ch)) && !a.some((ch) => /^\p{Uppercase}$/u.test(ch) || /^\p{Lt}$/u.test(ch))); },
    isnumeric: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isnumeric'); return BOOL(self.data.str.length > 0 && Array.from(self.data.str).every((ch) => PyAPI.pyNumericCp(ch.codePointAt(0)))); }, /* PYREF-B-R31-01 是正（バッチ74）：従来は \p{N} のみで、素の str が持つ漢数字追加集合81点（一・壱・陸 等、\p{N} 外の isnumeric True 点）を欠いていた。素の str と同一機構（版固定表 pyNumericCp）へ一本化 */
    isprintable: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isprintable'); return BOOL(Array.from(self.data.str).every((ch) => !PyAPI.pyNonPrintableCp(ch.codePointAt(0)))); }, /* G06-R29-C01 追加検出 是正（バッチ73）：従来は実行環境（Node）の Unicode カテゴリ正規表現で判定しており、Unicode 16/17 で新規割当された文字（U+1C89 等）で実 CPython 3.12.3（Unicode 15）と乖離していた。素の str.isprintable と同一機構（エンジン側の版固定表 pyNonPrintableCp）へ一本化。U+0020 は版固定表に含まれないため従来の空白特別扱いは不要 */
    isspace: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isspace'); return BOOL(self.data.str.length > 0 && Array.from(self.data.str).every((ch) => PyAPI.pySpaceCp(ch.codePointAt(0)))); }, /* PYREF-B-R31-01 是正（バッチ74）：従来の JS \s は U+001C–U+001F・U+0085 の5点を欠き U+FEFF を誤って含んでいた。素の str と同一機構（版固定表 pySpaceCp）へ一本化 */
    istitle: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'istitle'); const a = Array.from(self.data.str); let prevCased = false, hasCased = false; for (const ch of a) { const isUp = /^\p{Uppercase}$/u.test(ch) || /^\p{Lt}$/u.test(ch), isLow = /^\p{Lowercase}$/u.test(ch); if (isUp) { if (prevCased) return BOOL(false); prevCased = true; hasCased = true; } else if (isLow) { if (!prevCased) return BOOL(false); prevCased = true; hasCased = true; } else prevCased = false; } return BOOL(hasCased); },
    isupper: (ctx, self, args, kwargs) => { noArgs(ctx, args, kwargs, 'isupper'); const a = Array.from(self.data.str); return BOOL(a.some((ch) => /^\p{Uppercase}$/u.test(ch)) && !a.some((ch) => /^\p{Lowercase}$/u.test(ch) || /^\p{Lt}$/u.test(ch))); },
    maketrans: (ctx, self, args, kwargs) => strMaketrans(ctx, args, kwargs),
    partition: (ctx, self, args, kwargs) => { const bound = bindKw(ctx, args, kwargs || {}, ['sep'], 'partition'); arity(ctx, bound, 1, 1, 'partition'); const sep = unwrapStr(ctx, bound[0]); if (sep === null) ctx.err('TypeError', 'partition() には文字列を渡してください', ''); if (sep === '') ctx.err('ValueError', '区切り（sep）に空文字列は使えません', ''); const at = self.data.str.indexOf(sep); if (at < 0) return TUPLE([self.data.str, '', '']); return TUPLE([self.data.str.slice(0, at), sep, self.data.str.slice(at + sep.length)]); }, /* PYREF-B-R26-01 是正（バッチ69）：sep= を束縛 */
    rpartition: (ctx, self, args, kwargs) => { const bound = bindKw(ctx, args, kwargs || {}, ['sep'], 'rpartition'); arity(ctx, bound, 1, 1, 'rpartition'); const sep = unwrapStr(ctx, bound[0]); if (sep === null) ctx.err('TypeError', 'rpartition() には文字列を渡してください', ''); if (sep === '') ctx.err('ValueError', '区切り（sep）に空文字列は使えません', ''); const at = self.data.str.lastIndexOf(sep); if (at < 0) return TUPLE(['', '', self.data.str]); return TUPLE([self.data.str.slice(0, at), sep, self.data.str.slice(at + sep.length)]); }, /* PYREF-B-R26-01 是正（バッチ69）：sep= を束縛 */
    removeprefix: (ctx, self, args, kwargs) => { arity(ctx, args, 1, 1, 'removeprefix'); noKwargs(ctx, kwargs, 'removeprefix'); const p = unwrapStr(ctx, args[0]); if (p === null) ctx.err('TypeError', 'removeprefix() には文字列を渡してください', ''); return wrapStr(ctx, self.data.str.startsWith(p) ? self.data.str.slice(p.length) : self.data.str); }, /* PYREF-B-R26-01 是正（バッチ69）：実シグネチャは (prefix, /) 位置専用。prefix= は TypeError */
    removesuffix: (ctx, self, args, kwargs) => { arity(ctx, args, 1, 1, 'removesuffix'); noKwargs(ctx, kwargs, 'removesuffix'); const p = unwrapStr(ctx, args[0]); if (p === null) ctx.err('TypeError', 'removesuffix() には文字列を渡してください', ''); return wrapStr(ctx, self.data.str.endsWith(p) ? self.data.str.slice(0, self.data.str.length - p.length) : self.data.str); }, /* PYREF-B-R26-01 是正（バッチ69）：実シグネチャは (suffix, /) 位置専用。suffix= は TypeError */
    split: (ctx, self, args, kwargs) => { const bound = bindKw(ctx, args, kwargs || {}, ['sep', 'maxsplit'], 'split'); arity(ctx, bound, 0, 2, 'split'); return LIST(strSplitImpl(ctx, self.data.str, bound, false)); },
    rsplit: (ctx, self, args, kwargs) => { const bound = bindKw(ctx, args, kwargs || {}, ['sep', 'maxsplit'], 'rsplit'); arity(ctx, bound, 0, 2, 'rsplit'); return LIST(strSplitImpl(ctx, self.data.str, bound, true)); },
    splitlines: (ctx, self, args, kwargs) => { const bound = bindKw(ctx, args, kwargs || {}, ['keepends'], 'splitlines'); arity(ctx, bound, 0, 1, 'splitlines'); const keep = bound.length === 1 ? ctx.truthy(bound[0]) === true : false; return LIST(strSplitlines(self.data.str, keep)); },
    translate: (ctx, self, args, kwargs) => { arity(ctx, args, 1, 1, 'translate'); noKwargs(ctx, kwargs, 'translate'); const d = dictOfValue(args[0]); if (!d) ctx.err('TypeError', 'translate() には辞書（変換表）を渡してください', ''); let out = ''; for (const ch of self.data.str) { const v = dictGet(args[0], NUM(ch.codePointAt(0), false)); if (v === undefined) { out += ch; continue; } if (isNone(v)) continue; if (typeof v === 'string') { out += v; continue; } const uv = unwrapStr(ctx, v); if (uv !== null) { out += uv; continue; } if (isNum(v) && !v.f) { out += String.fromCodePoint(v.v); continue; } ctx.err('TypeError', 'translate() の変換表の値は文字列・整数・None のいずれかにしてください', ''); } return wrapStr(ctx, out); },
  },
  classMethods: {
    maketrans: (ctx, args, kwargs) => strMaketrans(ctx, args, kwargs || {}),
  },
  attrs: { data: (ctx, self) => self.data.str },
  getitem: (ctx, self, key) => {
    const chars = Array.from(self.data.str);
    if (key && key.__slice) {
      const idx = sliceIndices(ctx, key, chars.length);
      return wrapStr(ctx, idx.map((i) => chars[i]).join(''));
    }
    const i = indexNorm(ctx, key, chars.length, 'UserString');
    if (i < 0 || i >= chars.length) ctx.err('IndexError', 'string index out of range', '');
    return wrapStr(ctx, chars[i]);
  },
  contains: (ctx, self, item) => {
    const s = unwrapStr(ctx, item);
    if (s === null) ctx.err('TypeError', "'in <string>' requires string as left operand, not " + ctx.typeName(item), '');
    return self.data.str.includes(s);
  },
  len: (ctx, self) => Array.from(self.data.str).length,
  iter: (ctx, self) => Array.from(self.data.str),
  repr: (ctx, self) => ctx.repr(self.data.str),
  str: (ctx, self) => self.data.str,
  eq: (ctx, self, other) => {
    const s = unwrapStr(ctx, other);
    if (s === null) return false;
    return self.data.str === s;
  },
  hash: (ctx, self) => 's:' + self.data.str,
  truthy: (ctx, self) => self.data.str.length > 0,
  binop: (ctx, self, op, other, reflected) => {
    if (op === '+') {
      const a = reflected ? unwrapStr(ctx, other) : self.data.str;
      const b = reflected ? self.data.str : unwrapStr(ctx, other);
      if (a === null || b === null) return ctx.NOT_HANDLED;
      return wrapStr(ctx, a + b);
    }
    if (op === '*') {
      const nv = reflected ? self : other;
      const n = intVal(ctx, nv);
      if (n === null) return ctx.NOT_HANDLED;
      const src = reflected ? (other && other.__native === 'collections.UserString' ? other.data.str : null) : self.data.str;
      if (src === null) return ctx.NOT_HANDLED;
      return wrapStr(ctx, src.repeat(Math.max(0, n)));
    }
    return ctx.NOT_HANDLED;
  },
};
function stripImpl(s, args, ctx, left, right) {
  let chars = null;
  if (args.length >= 1 && !isNone(args[0])) { const c = unwrapStr(ctx, args[0]); if (c === null) ctx.err('TypeError', 'strip() の引数には文字列を使ってください', ''); chars = new Set(Array.from(c)); }
  const isWs = (ch) => (chars ? chars.has(ch) : /\s/.test(ch));
  let a = Array.from(s);
  if (left) while (a.length && isWs(a[0])) a.shift();
  if (right) while (a.length && isWs(a[a.length - 1])) a.pop();
  return a.join('');
}

/* ================= namedtuple ================= */
const PY_KEYWORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
const IDENT_RE = /^[^\d\W]\w*$/u;
function namedtupleFn(ctx, args, kwargs) {
  arity(ctx, args, 2, 2, 'namedtuple');
  // CONV-R8-PYENGINE 是正：正規のキーワードは rename／defaults／module
  // だけ（verbose は実 CPython 3.12.3 では受理されないことを実測）。
  // 従来は未知のキーワードを無言で飲んでいた。
  // CONV-R9-PYENGINE 是正：module は生成クラスの __module__ に反映する
  // （classAttrs 側。従来は受理して無視していた）。
  if (kwargs) for (const k of Object.keys(kwargs)) {
    if (k !== 'rename' && k !== 'defaults' && k !== 'module') ctx.err('TypeError', 'namedtuple() にキーワード引数「' + k + '」はありません', '');
  }
  const typename = args[0];
  if (typeof typename !== 'string') ctx.err('TypeError', 'namedtuple() の型名には文字列を使ってください', '');
  if (!IDENT_RE.test(typename) || PY_KEYWORDS.has(typename)) ctx.err('ValueError', "Type names and field names cannot be a keyword: '" + typename + "'", '型名には有効な識別子を使ってください');
  const rename = kwargs && 'rename' in kwargs ? ctx.truthy(kwargs.rename) === true : false;
  let fields;
  if (typeof args[1] === 'string') fields = args[1].split(/[\s,]+/).filter(Boolean);
  else {
    const arr = toArray(ctx, args[1], 'namedtuple');
    if (arr === null) return ctx.unk('namedtuple の型');
    fields = arr.map((f) => { if (typeof f !== 'string') ctx.err('TypeError', 'フィールド名には文字列を使ってください', ''); return f; });
  }
  const seenNames = new Set();
  fields = fields.map((f, i) => {
    const bad = !IDENT_RE.test(f) || PY_KEYWORDS.has(f) || f.startsWith('_') || seenNames.has(f);
    seenNames.add(f);
    if (bad) {
      if (!rename) {
        if (PY_KEYWORDS.has(f)) ctx.err('ValueError', "Type names and field names cannot be a keyword: '" + f + "'", '');
        if (f.startsWith('_')) ctx.err('ValueError', "Field names cannot start with an underscore: '" + f + "'", '');
        if (!IDENT_RE.test(f)) ctx.err('ValueError', "Type names and field names must be valid identifiers: '" + f + "'", '');
        ctx.err('ValueError', "Encountered duplicate field name: '" + f + "'", '');
      }
      return '_' + i;
    }
    return f;
  });
  let defaults = [];
  if (kwargs && 'defaults' in kwargs && !isNone(kwargs.defaults)) {
    const arr = toArray(ctx, kwargs.defaults, 'namedtuple');
    if (arr === null) return ctx.unk('namedtuple の型');
    defaults = arr;
  }
  if (defaults.length > fields.length) ctx.err('TypeError', 'Got more default values than field names', '');
  const n = fields.length;
  const nDef = defaults.length;
  const fieldDefaults = DICT();
  fields.forEach((f, i) => { if (i >= n - nDef) dictSet(fieldDefaults, f, defaults[i - (n - nDef)]); });
  const qualname = 'collections.namedtuple.' + typename;
  const def = {
    typeName: typename,
    /* PYENGINE-R15-06 是正：クラス表示は生成場所のモジュール＋型名
     * （実 CPython では呼び出し側モジュール。module キーワードがあれば
     * その値）。登録名（collections.namedtuple.…）で表示していた。 */
    displayName: (typeof kwargs.module === 'string' ? kwargs.module : '__main__') + '.' + typename,
    construct: (c2, a2, kw2) => {
      const values = new Array(n);
      const filled = new Array(n).fill(false);
      if (a2.length > n) ctx.err('TypeError', typename + '.__new__() takes from ' + (n - nDef + 1) + ' to ' + (n + 1) + ' positional arguments but ' + (a2.length + 1) + ' were given', '');
      a2.forEach((v, i) => { values[i] = v; filled[i] = true; });
      for (const k of Object.keys(kw2 || {})) {
        const i = fields.indexOf(k);
        if (i < 0) ctx.err('TypeError', typename + '.__new__() got an unexpected keyword argument \'' + k + '\'', '');
        if (filled[i]) ctx.err('TypeError', typename + '.__new__() got multiple values for argument \'' + k + '\'', '');
        values[i] = kw2[k]; filled[i] = true;
      }
      for (let i = 0; i < n; i++) {
        if (!filled[i]) {
          const dv = dictGet(fieldDefaults, fields[i]);
          if (dv !== undefined && i >= n - nDef) { values[i] = dv; filled[i] = true; }
        }
      }
      if (filled.some((f) => !f)) ctx.err('TypeError', typename + '.__new__() missing required positional arguments', 'フィールドの数だけ値を渡してください');
      return c2.native(qualname, { values, fields, typeName: typename });
    },
    methods: {
      _asdict: (c2, self) => {
        const d = DICT();
        self.data.fields.forEach((f, i) => dictSet(d, f, self.data.values[i]));
        return d;
      },
      _replace: (c2, self, a2, kw2) => {
        const bad = Object.keys(kw2 || {}).filter((k) => !self.data.fields.includes(k));
        if (bad.length) c2.err('ValueError', 'Got unexpected field names: ' + c2.repr(LIST(bad)), '');
        if (a2.length) c2.err('TypeError', '_replace() は位置引数を受け取りません', '');
        const values = self.data.values.slice();
        for (const k of Object.keys(kw2 || {})) values[self.data.fields.indexOf(k)] = kw2[k];
        return c2.native(qualname, { values, fields: self.data.fields, typeName: typename });
      },
      // PYREF-B-R13-01／02 是正：count の引数個数と index の start／stop を
      // 実 CPython の tuple 意味論に合わせる（従来は無言で無視していた）
      count: (c2, self, a2) => {
        if (a2.length !== 1) c2.err('TypeError', 'tuple.count() takes exactly one argument (' + a2.length + ' given)', '');
        /* バッチ97（F21-CAR-02 是正）：三値関係で数える。未確定の対があれば数え切れないため未確定へ倒す */
        let cnt = 0; for (const v of self.data.values) { const r97 = c2.eqRel97 ? c2.eqRel97(v, a2[0]) : (c2.eq(v, a2[0]) === true ? 'same' : 'diff'); if (r97 === 'same') cnt++; else if (r97 === 'indet') return c2.unk('tuple.count() の結果'); } return I(cnt);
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
        /* バッチ97（F21-CAR-02 是正）：三値関係で探す。確定一致より前に未確定の対があれば位置は決められない */
        let indet97 = false;
        for (let i = start; i < stop; i++) { const r97 = c2.eqRel97 ? c2.eqRel97(vals[i], a2[0]) : (c2.eq(vals[i], a2[0]) === true ? 'same' : 'diff'); if (r97 === 'same') { if (indet97) return c2.unk('tuple.index() の結果'); return I(i); } if (r97 === 'indet') indet97 = true; }
        if (indet97) return c2.unk('tuple.index() の結果');
        c2.err('ValueError', 'tuple.index(x): x not in tuple', '');
        return I(0);
      },
    },
    classMethods: {
      _make: (c2, a2) => {
        arity(c2, a2, 1, 1, '_make');
        const arr = toArray(c2, a2[0], '_make');
        if (arr === null) return c2.unk(typename + ' の値');
        if (arr.length !== n) c2.err('TypeError', 'Expected ' + n + ' arguments, got ' + arr.length, '');
        return c2.native(qualname, { values: arr.slice(), fields, typeName: typename });
      },
    },
    attrs: {},
    classAttrs: {
      _fields: () => TUPLE(fields.slice()),
      _field_defaults: () => fieldDefaults,
      // CONV-R9-PYENGINE 是正：__module__ は module キーワードがあればその値、
      // 無ければ呼び出し側の '__main__'（実 CPython 3.12.3 実測）。従来は
      // 登録名からの導出で 'collections.namedtuple' になっていた。
      __module__: typeof kwargs.module === 'string' ? kwargs.module : '__main__',
      __mro__: (c2) => TUPLE([c2.ncls(qualname), { __type: 'tuple' }, { __type: 'object' }]),
      __match_args__: () => TUPLE(fields.slice()),
    },
    repr: (c2, self) => typename + '(' + self.data.fields.map((f, i) => f + '=' + c2.repr(self.data.values[i])).join(', ') + ')',
    eq: (c2, self, other) => {
      let ov = null;
      if (other && other.__native === qualname) ov = other.data.values;
      else if (isTuple(other)) ov = other.__tuple;
      if (ov === null) return false;
      if (ov.length !== self.data.values.length) return false;
      for (let i = 0; i < ov.length; i++) { if (c2.eq(self.data.values[i], ov[i]) !== true) { /* バッチ94（F19-HASH-01 是正）：未確定を深部に含むフィールド対は三値判定で見る（従来は eq の False へ潰れ確定 False になっていた） */ const rr = elemRelIndet94(c2, self.data.values[i], ov[i]); if (rr === 'same') continue; if (rr === 'indet') return null; return false; } }
      return true;
    },
    hash: (c2, self) => tupleHash(self.data.values),
    len: (c2, self) => self.data.values.length,
    iter: (c2, self) => self.data.values.slice(),
    getitem: (c2, self, key) => {
      const vals = self.data.values;
      if (key && key.__slice) {
        const idx = sliceIndices(c2, key, vals.length);
        return TUPLE(idx.map((i) => vals[i]));
      }
      const i = indexNorm(c2, key, vals.length, typename);
      if (i < 0 || i >= vals.length) c2.err('IndexError', 'tuple index out of range', '');
      return vals[i];
    },
    contains: (c2, self, item) => { let indet94 = false; for (const v of self.data.values) { if (c2.eq(v, item) === true) return true; /* バッチ94（F19-HASH-01 是正）：三値判定で見る */ const rr = elemRelIndet94(c2, v, item); if (rr === 'same') return true; if (rr === 'indet') indet94 = true; } return indet94 ? null : false; },
    // PYREF-B-R13-04／05 是正：順序比較と reversed() の tuple 表面
    compare: (c2, self, op, other) => PyAPI.tupleLexCompare(c2, self.data.values, op, other),
    tupleLike: true,
    /* PYREF-B-R12-03 是正：namedtuple は tuple のサブクラスであり、tuple との
     * 連結（+）と反復（*）は通常の tuple 演算として成立し、結果は素の tuple
     * （実 CPython 3.12.3 実測）。従来は「P と tuple の間では『+』は使えません」
     * という虚偽 TypeError になっていた。list との連結は実物でも TypeError
     * のため NOT_HANDLED に落として従来のエラー経路に委ねる。 */
    binop: (c2, self, op, other, reflected) => {
      const tupOf = (v) => {
        if (isTuple(v)) return v.__tuple;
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
        const n = intVal(c2, other);
        if (n === null) return c2.NOT_HANDLED;
        const out = [];
        for (let r = 0; r < Math.max(0, n); r++) out.push(...self.data.values);
        return TUPLE(out);
      }
      return c2.NOT_HANDLED;
    },
    truthy: (c2, self) => self.data.values.length > 0,
    // CONV-R8-PYENGINE 是正：namedtuple は tuple のサブクラス（isinstance／
    // issubclass の接続）で、インスタンスは不変（属性の代入・削除は実
    // CPython どおり AttributeError。従来は属性バッグへ無言で保持していた）
    builtinParents: ['tuple'],
    setattr: (c2, self, name) => { if (fields.includes(name)) c2.err('AttributeError', '名前付きタプルのフィールドは変更できません（can\'t set attribute）', ''); c2.err('AttributeError', typename + ' オブジェクトには属性「' + name + '」がありません（\'' + typename + '\' object has no attribute \'' + name + '\'）', ''); },
    delattr: (c2, self, name) => { if (fields.includes(name)) c2.err('AttributeError', '名前付きタプルのフィールドは削除できません（can\'t delete attribute）', ''); c2.err('AttributeError', typename + ' オブジェクトには属性「' + name + '」がありません（\'' + typename + '\' object has no attribute \'' + name + '\'）', ''); },
  };
  fields.forEach((f, i) => { def.attrs[f] = (c2, self) => self.data.values[i]; });
  registerStdlibClass(qualname, def);
  return ctx.ncls(qualname);
}

registerStdlibModule('collections', {
  functions: { namedtuple: namedtupleFn },
  classes: {
    Counter: CounterDef,
    OrderedDict: OrderedDictDef,
    defaultdict: defaultdictDef,
    deque: dequeDef,
    ChainMap: ChainMapDef,
    UserDict: UserDictDef,
    UserList: UserListDef,
    UserString: UserStringDef,
  },
});
