/* stdlib レジストリ（高度モード B7：Python 標準ライブラリ差分の受け皿）
 *
 * 設計（advanced-mode-plan.md 第1章・監査要件 F-16）：
 * - エンジン本体（engine.js）はこのレジストリを参照するだけであり、
 *   登録が無い状態では従来（簡易モード）と完全に同じ挙動になる。
 * - 高度モードの差分ファイル（js/types/python/advanced/）が、読み込まれた
 *   時点で registerStdlibModule を呼んでモジュールを登録する。機構側の
 *   ローダが高度モード選択時に advanced/index.js を動的 import する想定で、
 *   本ファイル自体は機構に依存しない。
 * - 値の表現は engine.js の値モデル（構造タグ）に従う。ネイティブ値
 *   （標準ライブラリのクラスインスタンス）は { __native: 限定名, mod, data }、
 *   ネイティブクラス値は { __ncls: 限定名, mod } で表す。
 */

export const NOT_HANDLED = Symbol("stdlib-not-handled");

/** モジュール定義の登録表：完全なモジュール名 -> moduleDef
 * moduleDef = {
 *   constants: { 名前: エンジン値 },        // モジュール定数・データ（束ね値）
 *   data:      { 名前: エンジン値 },        // constants と同義（属性として公開）
 *   functions: { 名前: (ctx, args, kwargs) => エンジン値 },
 *   classes:   { 名前: classDef },          // キーはモジュール内の単純名
 * }
 */
export const STDLIB_MODULES = new Map();

/** クラス定義の登録表：限定名（例 "datetime.date"） -> classDef
 * classDef = {
 *   typeName: 'date',                        // typeName() の表示名
 *   construct(ctx, args, kwargs) => 値,      // コンストラクタ
 *   methods:     { 名前: (ctx, self, args, kwargs) => 値 },
 *   classMethods:{ 名前: (ctx, args, kwargs) => 値 },
 *   attrs:       { 名前: (ctx, self) => 値 }, // インスタンスのデータ属性
 *   classAttrs:  { 名前: 値 | ((ctx) => 値) },
 *   repr(ctx, self) => string,
 *   str(ctx, self) => string,                // 省略時は repr
 *   truthy(ctx, self) => boolean,            // 省略時は true
 *   eq(ctx, self, other) => boolean | null,  // null は同一性に委ねる
 *   hash(ctx, self) => string | null,        // 辞書キー用の値ハッシュ
 *   call(ctx, self, args, kwargs) => 値（インスタンス自体の呼び出し。
 *     functools.partial のような呼び出し可能オブジェクト用）,
 *   binop(ctx, self, op, other, reflected) => 値 | NOT_HANDLED,
 *   compare(ctx, self, op, other) => boolean | null,
 *   len(ctx, self) => number | null,
 *   iter(ctx, self) => 値の配列 | null,
 *   getitem(ctx, self, key) => 値 | NOT_HANDLED,
 *   setitem(ctx, self, key, value) => boolean,
 *   contains(ctx, self, item) => boolean | null,
 *   exc: '例外の種別名',                      // 例外クラスの場合のみ
 *   parents: ['限定名', ...],                 // isinstance 用の親クラス
 * }
 */
export const STDLIB_CLASSES = new Map();

/** 例外の親子関係：種別名（限定名または組み込み名） -> 親の種別名の配列。
 * 組み込み例外同士の階層は engine.js 側の表が正本であり、ここには標準
 * ライブラリ例外から組み込み例外へつながる辺だけを登録する。 */
export const STDLIB_EXCEPTIONS = new Map();

/* 実行時の属性代入の保存先（B7 統合時の基盤修正 F-D）。
 * クラス属性への代入（Class.x = v）とモジュール属性への代入（mod.x = v）は、
 * 値オブジェクト自体が評価のたびに作り直されるため、レジストリ側に
 * 限定名キーで保持する。読み取り側（stdlibClassAttr／stdlibModuleMember）が
 * 定義側の値より先に参照する。 */
export const STDLIB_CLASS_ATTR_OVERRIDES = new Map();
export const STDLIB_MODULE_ATTR_OVERRIDES = new Map();
export function setClassAttrOverride(qualname, name, value) {
  if (!STDLIB_CLASS_ATTR_OVERRIDES.has(qualname)) STDLIB_CLASS_ATTR_OVERRIDES.set(qualname, new Map());
  STDLIB_CLASS_ATTR_OVERRIDES.get(qualname).set(name, value);
  unmarkDeleted(STDLIB_CLASS_ATTR_DELETED, qualname, name);
}
export function getClassAttrOverride(qualname, name) {
  const m = STDLIB_CLASS_ATTR_OVERRIDES.get(qualname);
  return m && m.has(name) ? m.get(name) : undefined;
}
export function deleteClassAttrOverride(qualname, name) {
  const m = STDLIB_CLASS_ATTR_OVERRIDES.get(qualname);
  if (m) m.delete(name);
}
export function setModuleAttrOverride(mod, name, value) {
  if (!STDLIB_MODULE_ATTR_OVERRIDES.has(mod)) STDLIB_MODULE_ATTR_OVERRIDES.set(mod, new Map());
  STDLIB_MODULE_ATTR_OVERRIDES.get(mod).set(name, value);
  unmarkDeleted(STDLIB_MODULE_ATTR_DELETED, mod, name);
}
export function getModuleAttrOverride(mod, name) {
  const m = STDLIB_MODULE_ATTR_OVERRIDES.get(mod);
  return m && m.has(name) ? m.get(name) : undefined;
}
export function deleteModuleAttrOverride(mod, name) {
  const m = STDLIB_MODULE_ATTR_OVERRIDES.get(mod);
  if (m) m.delete(name);
}

/* ============ ABC の仮想サブクラス登録（PYENGINE-TYPE-R29-01 是正・バッチ72） ============
 * ABCMeta.register() で登録された「ユーザー定義クラス」と「組み込み型」を
 * 実行単位で保持する表。登録先 ABC の限定名 -> { classes: Set（クラス値
 * そのもの）, builtins: Set（組み込み型名） }。ネイティブクラス同士の登録は
 * 従来どおり def.parents への追記（原状スナップショットで復元）で扱い、
 * ここには載せない。登録したクラスのサブクラスにも効く。
 * resetStdlibRunState で毎実行クリアされる（登録は実行を跨がない）。 */
export const ABC_VIRTUAL_REGISTRY = new Map();
export function registerAbcVirtualSubclass(abcQualname, entry) {
  let rec = ABC_VIRTUAL_REGISTRY.get(abcQualname);
  if (!rec) { rec = { classes: new Set(), builtins: new Set() }; ABC_VIRTUAL_REGISTRY.set(abcQualname, rec); }
  if (entry && entry.cls) rec.classes.add(entry.cls);
  if (entry && entry.builtin) rec.builtins.add(entry.builtin);
}
/* PYENGINE-TYPE-R30-01 是正（バッチ73）：仮想サブクラス登録は登録先 ABC の
 * 全ての祖先 ABC に対しても成立する（実 CPython 3.12.3 実測：
 * numbers.Integral.register(X) 後は isinstance(X(), numbers.Number) も
 * True、Mapping.register(X) 後は Collection／Container も True）。
 * バッチ72のコメント「親 ABC へは伝播しない」は実物と異なる誤りだった。
 * 伝播は祖先方向のみで、子孫方向（Number.register → Integral は False）・
 * 横方向（Iterable.register → Collection は False）へは広がらない。
 * 照合側（abcVirtualClasses／abcVirtualBuiltins）は、登録先 ABC の祖先集合
 * （def.parents を辿った閉包）に照合対象が含まれる登録を全て合算して返す
 * ことで、この一般形を1か所で実現する。 */
function abcAncestorQualnames(qualname) {
  const out = new Set([qualname]);
  const queue = [qualname];
  while (queue.length) {
    const cur = queue.pop();
    const def = STDLIB_CLASSES.get(cur);
    if (def && def.parents) for (const p of def.parents) if (!out.has(p)) { out.add(p); queue.push(p); }
  }
  return out;
}
export function abcVirtualClasses(abcQualname) {
  let out = null;
  for (const [q, rec] of ABC_VIRTUAL_REGISTRY) {
    if (!abcAncestorQualnames(q).has(abcQualname)) continue;
    if (!out) out = new Set();
    for (const c of rec.classes) out.add(c);
  }
  return out;
}
export function abcVirtualBuiltins(abcQualname) {
  let out = null;
  for (const [q, rec] of ABC_VIRTUAL_REGISTRY) {
    if (!abcAncestorQualnames(q).has(abcQualname)) continue;
    if (!out) out = new Set();
    for (const b of rec.builtins) out.add(b);
  }
  return out;
}

export function moduleOf(qualname) {
  const i = qualname.lastIndexOf(".");
  return i < 0 ? "" : qualname.slice(0, i);
}

export function makeNative(qualname, data) {
  return { __native: qualname, mod: moduleOf(qualname), data };
}

export function makeNativeClass(qualname) {
  return { __ncls: qualname, mod: moduleOf(qualname) };
}

export function nativeClassDef(qualname) {
  return STDLIB_CLASSES.get(qualname) || null;
}

export function registerStdlibClass(qualname, def) {
  STDLIB_CLASSES.set(qualname, def);
  if (def && def.exc) registerStdlibException(def.exc, def.excParents || []);
  return def;
}

export function registerStdlibException(kind, parents) {
  STDLIB_EXCEPTIONS.set(kind, { parents: parents || [] });
}

export function registerStdlibModule(name, def) {
  STDLIB_MODULES.set(name, def || {});
  const classes = (def && def.classes) || {};
  for (const simpleName of Object.keys(classes)) {
    registerStdlibClass(name + "." + simpleName, classes[simpleName]);
  }
}

/** 登録済みモジュールか、そのパッケージ（登録済みモジュールの接頭辞）か。 */
export function isStdlibModule(name) {
  if (STDLIB_MODULES.has(name)) return true;
  for (const key of STDLIB_MODULES.keys()) if (key.startsWith(name + ".")) return true;
  return false;
}

/* ============ 実行単位の状態分離（収束ラウンド2 PY-ENGINE：CLAUDE-R1 F2 是正） ============
 * 背景：パス列挙（simulatePythonPaths）はパスごとにプログラム全体を
 * Interp で再実行するが、標準ライブラリ実装が JS モジュールスコープに
 * 持つ可変状態（calendar の defaultState、csv の dialect 登録表、
 * decimal の現在コンテキスト、random の全体状態、各モジュールの
 * 属性上書き表など）は再実行のたびに初期化されず、前に走ったパスの
 * 変更が後のパス（および Node プロセス内での次の simulate 呼び出し）
 * へ漏れていた。実 CPython では各実行は独立したプロセス状態であり、
 * 分岐しなかった側に副作用は現れない。
 * 是正：Interp.run の開始時に resetStdlibRunState() を呼び、実行開始
 * 時点の状態へ戻す。各パスはプログラム冒頭から再実行されるため、
 * 「冒頭で変更→分岐後に読む」ケースは再実行そのものが再現し、分岐内
 * でのみ起きた変更は他のパスへ漏れない。
 * 対象は次の4系統：
 * (1) 属性上書き表（モジュール／クラス）と属性削除の墓標（本ファイル）
 * (2) モジュール定義の constants／data とクラス定義の classAttrs に
 *     載る「プレーンなコンテナ値」（list／dict／set／tuple と原始値
 *     だけからなる値）の原状スナップショット復元。ネイティブ値・
 *     関数・クラス値・未確定値を含む値は対象外（共有したまま）。
 * (3) クラス定義の parents 配列（ABCMeta.register が実行時に追記
 *     する）の原状復元。
 * (4) 各実装ファイルが registerRunStateReset で登録する固有状態
 *     （モジュールスコープの単体オブジェクト・Map・カウンタ等）。 */

/* ---- 属性削除の墓標（del の意味論） ----
 * del mod.attr／del Class.attr は、上書き表の項目を消すだけでは
 * 定義側の値が読みに戻ってしまう（実 CPython では属性そのものが
 * 消え、以降の読みは AttributeError）。削除を墓標として記録し、
 * 読み取り側（stdlibModuleMember／stdlibClassAttr）が定義より前に
 * 墓標を参照する。再代入（setXxxAttrOverride）で墓標は外れる。 */
export const STDLIB_MODULE_ATTR_DELETED = new Map();
export const STDLIB_CLASS_ATTR_DELETED = new Map();
function markDeleted(map, key, name) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(name);
}
function unmarkDeleted(map, key, name) {
  const s = map.get(key);
  if (s) s.delete(name);
}
export function isModuleAttrDeleted(mod, name) {
  const s = STDLIB_MODULE_ATTR_DELETED.get(mod);
  return !!s && s.has(name);
}
export function isClassAttrDeleted(qualname, name) {
  const s = STDLIB_CLASS_ATTR_DELETED.get(qualname);
  return !!s && s.has(name);
}
/* del の実行：属性が「今ある」場合だけ true を返し墓標を立てる。
 * 無い属性の del は実 CPython どおり呼び出し側で AttributeError。 */
export function deleteModuleAttr(mod, name) {
  const om = STDLIB_MODULE_ATTR_OVERRIDES.get(mod);
  const hadOverride = om ? om.delete(name) : false;
  if (isModuleAttrDeleted(mod, name)) return false;
  const def = STDLIB_MODULES.get(mod);
  const inDef = !!def && ((def.constants && name in def.constants) || (def.data && name in def.data) || (def.functions && name in def.functions) || (def.classes && name in def.classes));
  if (hadOverride || inDef || isStdlibModule(mod + "." + name)) {
    markDeleted(STDLIB_MODULE_ATTR_DELETED, mod, name);
    return true;
  }
  return false;
}
export function deleteClassAttr(qualname, name) {
  const om = STDLIB_CLASS_ATTR_OVERRIDES.get(qualname);
  const hadOverride = om ? om.delete(name) : false;
  if (isClassAttrDeleted(qualname, name)) return false;
  const def = STDLIB_CLASSES.get(qualname);
  const inDef = !!def && ((def.classAttrs && name in def.classAttrs) || (def.classMethods && name in def.classMethods) || (def.methods && name in def.methods));
  if (hadOverride || inDef) {
    markDeleted(STDLIB_CLASS_ATTR_DELETED, qualname, name);
    return true;
  }
  return false;
}

/* ---- 実行状態リセットの登録と原状スナップショット ---- */
const RUN_STATE_RESETS = [];
export function registerRunStateReset(fn) {
  if (typeof fn === "function") RUN_STATE_RESETS.push(fn);
}

const NOT_CLONEABLE = Symbol("run-state-not-cloneable");
/* プレーンなコンテナ値（list／tuple／dict／set と原始値・不変の
 * リーフ値だけからなる値）の深い複製。ネイティブ値・関数・クラス
 * 値・未確定値・bytearray 等の可変共有値を含む場合は NOT_CLONEABLE
 * を返し、その項目は復元対象から外す（従来どおり共有される）。 */
function clonePlainValue(v) {
  if (v === null || typeof v !== "object") return v;
  if (v.__frozenSet === true || v.__frozendict === true) return v;
  if (v.__none === true || v.__num === true || v.__bool === true || v.__ellipsis === true || v.__notimplemented === true || v.__range !== undefined || v.__type !== undefined || v.__bytes !== undefined || v.__complex !== undefined || v.__slice !== undefined) return v;
  const isContainer = Array.isArray(v.__list) || Array.isArray(v.__tuple) || Array.isArray(v.__set) || v.__dict instanceof Map;
  if (!isContainer) return NOT_CLONEABLE;
  const out = {};
  for (const key of Object.keys(v)) {
    if (key === "__list" || key === "__tuple" || key === "__set") {
      const arr = [];
      for (const el of v[key]) {
        const c = clonePlainValue(el);
        if (c === NOT_CLONEABLE) return NOT_CLONEABLE;
        arr.push(c);
      }
      out[key] = arr;
    } else if (key === "__dict") {
      const m = new Map();
      for (const [id, entry] of v.__dict) {
        if (!entry || typeof entry !== "object") return NOT_CLONEABLE;
        const ck = clonePlainValue(entry.k);
        const cv = clonePlainValue(entry.v);
        if (ck === NOT_CLONEABLE || cv === NOT_CLONEABLE) return NOT_CLONEABLE;
        m.set(id, { k: ck, v: cv });
      }
      out[key] = m;
    } else {
      const c = clonePlainValue(v[key]);
      if (c === NOT_CLONEABLE) return NOT_CLONEABLE;
      out[key] = c;
    }
  }
  return out;
}

let pristineSnapshot = null;
function takePristineSnapshot() {
  const mods = new Map();
  for (const [name, def] of STDLIB_MODULES) {
    const entry = { constants: new Map(), data: new Map() };
    for (const section of ["constants", "data"]) {
      const obj = def && def[section];
      if (!obj) continue;
      for (const key of Object.keys(obj)) {
        const c = clonePlainValue(obj[key]);
        if (c !== NOT_CLONEABLE) entry[section].set(key, c);
      }
    }
    if (entry.constants.size || entry.data.size) mods.set(name, entry);
  }
  const classes = new Map();
  for (const [q, def] of STDLIB_CLASSES) {
    const entry = { parents: null, classAttrs: new Map() };
    if (def && Array.isArray(def.parents)) entry.parents = def.parents.slice();
    if (def && def.classAttrs) {
      for (const key of Object.keys(def.classAttrs)) {
        const raw = def.classAttrs[key];
        if (typeof raw === "function") continue;
        const c = clonePlainValue(raw);
        if (c !== NOT_CLONEABLE) entry.classAttrs.set(key, c);
      }
    }
    if (entry.parents || entry.classAttrs.size) classes.set(q, entry);
  }
  return { mods, classes };
}
function restorePristineSnapshot(snap) {
  for (const [name, entry] of snap.mods) {
    const def = STDLIB_MODULES.get(name);
    if (!def) continue;
    for (const section of ["constants", "data"]) {
      if (!def[section]) continue;
      for (const [key, pristineVal] of entry[section]) {
        const fresh = clonePlainValue(pristineVal);
        if (fresh !== NOT_CLONEABLE) def[section][key] = fresh;
      }
    }
  }
  for (const [q, entry] of snap.classes) {
    const def = STDLIB_CLASSES.get(q);
    if (!def) continue;
    if (entry.parents) def.parents = entry.parents.slice();
    if (def.classAttrs) {
      for (const [key, pristineVal] of entry.classAttrs) {
        const fresh = clonePlainValue(pristineVal);
        if (fresh !== NOT_CLONEABLE) def.classAttrs[key] = fresh;
      }
    }
  }
}

/* CONV-R10-XPLAT-01：ネイティブ値の __attrsBag を実行開始時に空へ戻す。
 * clonePlainValue はネイティブ値を NOT_CLONEABLE として原状スナップ
 * ショットの対象から外すため、モジュール定数・クラス属性として常駐
 * するネイティブ値へ setAttrNative で書き込んだ属性バッグは、スナップ
 * ショット復元では消えず、次の実行や別パスへ漏れていた。定義木を深く
 * 走査して見つけたバッグをすべて空にする。パス列挙はパスごとに
 * Interp.run から再実行され、その都度 resetStdlibRunState が呼ばれる
 * ため、実行跨ぎと分岐跨ぎの両方を塞げる。 */
function clearNativeAttrsBags(root) {
  const seen = new Set();
  const stack = [root];
  while (stack.length) {
    const v = stack.pop();
    if (!v || typeof v !== "object" || seen.has(v)) continue;
    seen.add(v);
    if (v.__attrsBag instanceof Map) v.__attrsBag.clear();
    if (v instanceof Map) {
      for (const val of v.values()) stack.push(val);
      continue;
    }
    if (v instanceof Set) {
      for (const val of v.values()) stack.push(val);
      continue;
    }
    for (const key of Object.keys(v)) {
      if (key === "__attrsBag") continue;
      const child = v[key];
      if (child && typeof child === "object") stack.push(child);
    }
  }
}

/* 実行（Interp.run）開始時に呼ぶ。簡易モードでは登録が無く、
 * 上書き表も空のため実質無動作になる。 */
export function resetStdlibRunState() {
  ABC_VIRTUAL_REGISTRY.clear();
  STDLIB_MODULE_ATTR_OVERRIDES.clear();
  STDLIB_CLASS_ATTR_OVERRIDES.clear();
  STDLIB_MODULE_ATTR_DELETED.clear();
  STDLIB_CLASS_ATTR_DELETED.clear();
  for (const def of STDLIB_MODULES.values()) clearNativeAttrsBags(def);
  for (const def of STDLIB_CLASSES.values()) clearNativeAttrsBags(def);
  if (!pristineSnapshot) pristineSnapshot = takePristineSnapshot();
  else restorePristineSnapshot(pristineSnapshot);
  for (const fn of RUN_STATE_RESETS) fn();
}

/** 例外の祖先集合（自分自身を含む）。組み込み階層は含まない
 * （組み込み側の照合は engine.js の excMatches が担う）。 */
export function stdlibExceptionAncestors(kind) {
  const out = new Set([kind]);
  const queue = [kind];
  while (queue.length) {
    const cur = queue.pop();
    const rec = STDLIB_EXCEPTIONS.get(cur);
    if (!rec) continue;
    for (const p of rec.parents) {
      if (!out.has(p)) { out.add(p); queue.push(p); }
    }
  }
  return out;
}
