# EXP3-Y6 報告書：JavaScript 残部（拡張フェーズ3・ブロックY6）

土台：6a12e5c（修正バッチ39 統合後）。作業ツリー：`work/exp3-y6/`。
担当範囲：JavaScript 高度モードの未対応項目の再棚卸しと、モデル境界の
内側で取りこぼしていた項目の開放。規約：TZ=Asia/Tokyo 固定＋開示、
ロケール ja-JP 固定＋開示（X6 裁定を継続）。

## F-02 件数（アプリ自身の方法で独立導出）

導出方法：`getDefinition("javascript")` → `loadAdvanced` →
`mergeCatalog` → `countByStatus`（problems は開始・終了とも 0 件）。

| 時点 | 総数 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| 開始時 | 528 | 366 | 162 | 0 |
| 終了時 | 528 | **371** | **157** | 0 |

高度差分のみの内訳では 489 件＝対応 328→333／未対応 161→156。
基礎カタログ側 39 件（対応 38＋未対応 1＝`addEventListener`、DOM
ホスト必須で残置）は不変。任務文の「対応328／未対応161」は高度差分
のみの数であり、全体では上表が正。

## 開始時分類（未対応 162 件の再実測）

全件を精読し、B5 時点のモデル境界で再分類した。

- プロトタイプオブジェクトの読み取り ~33 件（`Object.prototype` 系、
  各コンストラクタの `.prototype`、`.constructor` バンドル 39 項目の
  大半）：プロトタイプチェーンはモデルに存在しないため残置が正。
- コールバック必須 ~70 件（配列の高階メソッド、`Object.groupBy`、
  Proxy トラップ群、Promise 群、DisposableStack 群ほか）：関数値が
  モデルに存在しないため残置が正。
- 反復子オブジェクトを値として返す 21 件（`*.entries()` 等の
  イテレータプロトコル系＋`Array.prototype[Symbol.iterator]` 等）：
  反復子は値として表現できないため残置が正。
- 非同期／Promise 系、GC 依存 7 件（WeakRef／FinalizationRegistry）、
  動的コード生成（eval／Function／各 Function コンストラクタ）、
  プロトタイプチェーン操作（getPrototypeOf／setPrototypeOf／
  `__proto__`／isPrototypeOf）、`Array[Symbol.species]`：いずれも
  モデル境界の外側であり残置が正。
- **境界の内側なのに取りこぼしていたもの 5 件**：プロパティ記述子
  3 件と Atomics のバッファ不要 2 件 → 本ブロックで反転（次節）。
- Atomics のバッファ操作 10 件：SharedArrayBuffer 前提を理由文に
  明記して具体化（残置）。

## 反転 5 件と実測根拠

期待値は全て実 Node v24.22.1（非 strict＝sloppy、TZ=Asia/Tokyo）で
測定したバッテリー（作成・再定義・凍結／封印／拡張不可・配列の
添字／length／切詰め・列挙面・Atomics の値表）を正本とする。

### 1. プロパティ記述子 3 件（データ記述子の範囲で実装）

`Object.defineProperty`／`Object.defineProperties`／
`Reflect.defineProperty` を supported へ反転。

- 従来モデルにはプロパティ単位の属性ストアが無く、
  `getOwnPropertyDescriptor` は属性を合成していた（writable／
  configurable 常時 true）。本ブロックで属性ストア
  （対象オブジェクト自身の `__jsAttrs`）を導入し、定義・読み戻し・
  代入・削除・列挙の各面で実物の意味論を再現した。分岐状態は
  structuredClone されるため属性はオブジェクト自身に置く
  （WeakMap は不採用）。
- 実装範囲（実測で確定した意味論）：
  - 新規作成の既定属性 {writable:false, enumerable:false,
    configurable:false}、汎用記述子は既存属性を保持、空記述子の
    新規作成は undefined 値。
  - configurable:false の不変条件（enumerable 変更／configurable
    true 化／writable false→true／非書込下の値変更は TypeError、
    SameValue の同一値のみ可：NaN 可、-0→+0 不可）。
  - writable:false でも configurable:true なら値の再定義は可。
  - preventExtensions 下の新規定義は TypeError／既存再定義は可／
    Reflect は false。凍結下は同一値のみ可、封印下は値変更可・
    enumerable 変更 TypeError・delete false。
  - defineProperties は実物どおり二相（全記述子を先に変換し、
    適用は順次。途中失敗時は先行分は適用済み・後続は未適用——
    テストで vars により確認）。
  - Reflect.defineProperty は検証失敗で false、ただし対象・記述子
    が非オブジェクトの場合と配列 length の不正値（RangeError）
    では実物どおり投げる。
  - 配列：添字定義で length 拡張（穴は hasOwn false）、length の
    不正値（2.5／-1／2^32）は RangeError、文字列 "1" は 1 に変換。
    length writable:false では代入は無言で無視され、push（無引数
    含む）／pop（空配列でも）／shift／unshift／splice（同長置換
    でも）は TypeError。既存添字の再定義は可、添字==length の
    新規定義は不可。切詰めが設定変更できない要素で遮断される
    場合は、defineProperty 経由では TypeError で length は
    遮断要素 index+1 のまま、代入経由では無言で同じ位置まで
    部分切詰めされる。
  - 相互作用：非書込への通常代入・`+=` は無言で無視、
    Object.assign は TypeError、Reflect.set は false、
    Reflect.deleteProperty と delete 演算子は configurable:false
    で false、非列挙プロパティは Object.keys／スプレッド／
    分割代入 rest／JSON.stringify から外れ
    getOwnPropertyNames には残る。
- 境界として残す部分（caution に明記）：get/set を含む記述子
  （アクセサリ記述子）は関数値が必要なため、その形は名指し停止。
  モデル値（Map／Date 等）への定義も名指し停止（Object.assign の
  既存前例と同じ扱い）。
- 副次是正 2 件（同じ整合性モデルの家族として本ブロックで修正）：
  1. **delete 演算子が凍結・封印マーカーを見ていなかった**：
     土台 6a12e5c では `Object.freeze` 済みオブジェクトでも
     `delete o.a` が true を返し実際に削除していた（Reflect.
     deleteProperty 側は従来から正しい）。script.js の delete
     分岐にマーカー判定を追加し、実物どおり false を返すよう
     是正。回帰ピンを追加。
  2. **表示への内部マーカー漏れ**：凍結オブジェクトの
     console.log が `__jsFrozen: true` を表示していた（実 Node は
     `{a: 1}` のみ）。index.js の表示整形（markForLog／
     displayValue）でモデル内部マーカーキーを除外し、実物の
     表示に一致させた。属性ストア `__jsAttrs` も同様に除外。

### 2. Atomics のバッファ不要 2 件

`Atomics.isLockFree`／`Atomics.pause` を supported へ反転。
どちらも SharedArrayBuffer を必要とせず言語コアの純粋計算として
扱える（境界判定の更新）。

- isLockFree：ホスト委譲（Math 系と同じ方式。その環境での正解は
  ホスト実装そのもの）。実測表：1／2／4／8 のみ true、"4"→true、
  4.5／null／NaN／引数なし→false、BigInt 引数→TypeError。
- pause：戻り値 undefined が観測可能な全てであり、引数検証
  （undefined または整数 Number のみ可、1.5・文字列・null・
  BigInt は TypeError、-1・2^53 は可）をモデル側で行い、ホストに
  実装があれば呼ぶ。無い環境では名指し停止（caution に明記）。

## 残置と具体化した理由

- Atomics のバッファ操作 10 件（add／and／compareExchange／
  exchange／load／notify／or／store／sub／xor）：caution を
  「SharedArrayBuffer 上の型付き配列が前提であり、共有メモリは
  ホスト環境条件（cross-origin isolation 等）に依存するため
  未対応です。」へ具体化。名前空間項目 `Atomics` 自体は現行の
  理由文のまま（名前空間オブジェクトの読み取り一般の話であり
  SAB 固有ではないため）。
- `addEventListener`（基礎カタログ側の唯一の未対応）：DOM ホスト
  必須であり残置が正。理由文は現行のまま具体的。
- その他の残置（プロトタイプ読み取り群、コールバック必須群、
  反復子返却群、Promise／非同期群、GC 依存群、動的コード生成群、
  プロトタイプチェーン操作群、`Array[Symbol.species]`、
  `Array.prototype.constructor` バンドル等）は、B5 時点の理由文が
  既に項目単位で具体的であり、モデル境界も変わっていないため
  理由文・状態とも不変とした。

## 開示するモデル限界（記述子実装の範囲）

- sort／fill／copyWithin／reverse 等の配列メソッド内部での要素
  属性との相互作用は深くは再現しない（長さロックのガードは
  push／pop／shift／unshift／splice に実装済み）。
- 属性ストアが無いプロパティの getOwnPropertyDescriptor は従来
  どおり合成値を返す（変更していない）。
- for-in は構文自体が本アプリの対象外のため、列挙面には含め
  ていない（Object.keys／スプレッド／rest／JSON で検証）。
- クラス的モデル値（Map／Date 等）への記述子定義は名指し停止
  （上記）。

## 変更ファイル

- `js/types/javascript/advanced-engine.js`：属性ストア基盤
  （propAttrs／currentDescriptor／definePropertyCore／
  truncateArrayLength／isLengthLocked）、defineProperty／
  defineProperties／Reflect.defineProperty の実ハンドラ、
  getOwnPropertyDescriptor のストア参照、Object.assign／
  Reflect.set／Reflect.deleteProperty の属性尊重、toJsonModel の
  非列挙除外、Atomics.isLockFree／pause、配列変更メソッドの
  長さロックガード。
- `js/types/javascript/index.js`：write フック（非書込の無言無視・
  length 縮小の切詰め委譲）、push／pop の長さロックガード、
  表示整形のマーカー除外。
- `js/core/script.js`：delete 演算子の属性・マーカー尊重、
  レコードリテラルのスプレッドと分割代入 rest の非列挙除外
  （いずれも属性ストアを持つ値にだけ効く JavaScript 限定の分岐）。
- `js/types/javascript/reference-advanced.js`：反転 5 件の
  status／caution、Atomics バッファ操作 10 件の caution 具体化。
- テスト：新規 `tests/exp3-y6-javascript.test.js`（12 テスト、
  実 Node バッテリーの回帰ピン）。既存ピンの追随 2 件——
  `tests/adv-b5-catalog.test.js` の分布ピン {328, 161}→{333, 156}、
  `tests/adv-b5-javascript.test.js` の defineProperty 停止ピン→
  データ記述子の成功＋アクセサリ形の停止ピンへ（いずれも本
  ブロックの反転に伴う根拠ある追随であり、弱体化ではない）。

## ゲート結果

- 全スイート（`npm test`、TZ=Asia/Tokyo）：8,034 件中 8,032 pass／
  1 fail。唯一の fail は `powershell.test.js` の
  「powershell path explosion emits a notice at the shared 2000
  path cap」（PowerShell のパス数上限テスト）。同ファイルは
  土台 6a12e5c・本ツリーとも単独実行では 104／104 pass であり、
  失敗時のアサーションはエンジン自身の実時間上限（10 秒）に
  依存する既知のタイミング系で、全スイート実行時の CPU
  スロットリング下でのみ再現する。JavaScript とは無関係の
  別種別であり、本ブロックの変更に起因する回帰ではないと裁定。
- TZ=UTC の部分実行（`*javascript*`＋`*script*` の全テスト
  ファイル）：233／233 pass。
- JavaScript 重点ファイル（exp3-y6＋adv-b5 2 件）は両 TZ で
  71／71 pass。
- precache はブロック規律どおり再生成していない（統合時に実施）。
