# CONV-R7-PYENGINE — 収束判定ラウンド第6試行 PY-ENGINE レーン報告書（フィニッシャー）

- 土台：584332a（修正バッチ48 統合済みツリー）
- 担当範囲：Python エンジン本体（js/types/python/engine.js と関連 impl）の意味論・例外機構・クラス機構・表示（str/repr）・スコープ
- 本レーンは前任レーンが無言停止したため、フィニッシャーが部分作業の検証から引き継いだ。
- 照合の一次情報：実 CPython 3.12.3（/usr/bin/python3）の実走。期待値はアプリ出力を見ずに実物側で確定し、機械突合せした（差分バッテリー方式）。

## 結論サマリ

- **新規の実質的欠陥あり（収束せず）**。内訳：前任部分作業が是正していた同根欠陥群3件（検証のうえ採用）、フィニッシャーが追加で発見・是正した欠陥4件（例外値への属性代入・削除の全面欠落、weakref 構築時 TypeError の欠落、typing.Generic 基底の全面欠落、global 宣言の位置依存）。いずれも是正済み＋回帰テスト固定済み。
- 未是正の観察2件（__slots__ 意味論の未モデル化、ネイティブ値への属性代入の attrsBag 簡略化）を申し送りとして記録する（いずれも土台以前からの既存事象で、バッチ48 の回帰ではない）。
- 第5試行是正 D1〜D4 の保持は、別経路（新規差分バッテリー＋第5試行テストファイルの実走）で確認した。D4 の兄弟表面（コンテナ要素表示）が本試行の欠陥として出た。

## 1. 前任部分作業の裁定：採用

前任の未コミット変更（engine.js +174/−28、reprVal／reprFull の hook 機構、excArgsCoerce、モジュール属性上書きの呼び出し側尊重、ネイティブ attrsBag の呼び出し優先）は、**全て正しいと裁定し採用した**。証拠：

- 前任の scratch バッテリー（b1〜b1e、b2〜b2e）をフィニッシャーが実 CPython 3.12.3 で全件再実測し直した。残差分は全て説明可能（既存の正直な未対応停止、表示規約、ハーネス側の自己汚染アーティファクト、宣言済み未確定モデル）で、部分作業起因の誤りは無かった。
- フィニッシャーが独立に書いた裁定バッテリー26件では、土台ツリー20件の差分が部分作業ツリーで8件まで減り（12件を部分作業が是正）、**新規に増えた差分は0件**だった。残8件の内訳は本報告書 §4 の例外値（__exc）表面5件（フィニッシャーが是正）、object.__delattr__ の一律未対応停止1件（観察 O-C）、lambda 未対応停止1件（宣言済み範囲）、ネイティブ属性代入の簡略化1件（観察 O-B）。
- 部分作業が参照するヘルパー（excReprFromArgs、excStrFromArgs、reprOf／strOf、getModuleAttrOverride／isModuleAttrDeleted、__attrsBag）の実在と意味を全て原典で確認した。

## 2. 引き継ぎ裁定

### (a) weakref.ref 構築時の TypeError 欠落（第5試行 PY-REF 申し送り）→ 欠陥と確定し是正

実 CPython 3.12.3 実測で、弱参照の可否は型だけで決まる（GC・生死に依存しない）ため、このモデルでも確定できる。従来は全対象が未確定の成功に倒れていた。是正（impl-advanced-weakref.js）：

- TypeError になる型：数値・bool・None・str・bytes・bytearray・複素数・list・tuple・dict・range・slice・Ellipsis・NotImplemented・組み込み例外の値・object() そのもの。
- 従来どおり未確定に倒す型：ユーザー定義クラスのインスタンス（例外サブクラス含む）・集合（frozenset 含む）・関数・束縛メソッド・クラス・モジュール・ネイティブ値（StringIO は可、Decimal・date は不可と型ごとに異なるため一律裁定しない）。
- `__slots__` の系譜規則も実測で確定し実装した：系譜の全クラスが `__slots__` を宣言し `__weakref__` スロットが無ければ TypeError。どこかが宣言していなければ可。`__dict__` スロットでは弱参照は戻らない（実測）。例外サブクラスも同規則。
- weakref.proxy も同じ構築時検査が実物にあるため同規則で是正した（同根の兄弟表面）。

### (b) typing.Generic を基底に使う形（第6試行 PY-REF 申し送り）→ 欠陥と確定し是正

従来は `class Box(Generic[T])` が「基底クラスには型だけを書いてください（bases must be types）」という**虚偽原因の TypeError** で落ちていた。是正（engine.js、impl-advanced-types.js）：

- 基底ループで GenericAlias（types.GenericAlias／typing._GenericAlias）を原点で判定する。Generic[T] の原点 Generic は実行意味論の基底として数えず、ジェネリック性（`__generic`）だけを新クラスへ記録・伝播させる。
- パラメータ化されていない Generic の継承は、実物どおり TypeError（Cannot inherit from plain Generic、実測）。
- ジェネリックなユーザー定義クラスへの添字（Box[int]）は GenericAlias を作る（subGet）。通常のユーザー定義クラスへの添字が TypeError である点は、第5試行 PY-REF の確認（R5）を**フィニッシャーが実測で再確認し、正しいと判定した**（class P: pass への P[int] は実物でも "type 'P' is not subscriptable"）。Generic 由来クラスだけが `__class_getitem__` 継承で例外になる。
- GenericAlias の呼び出し（Box[int](42)）は原点クラスのコンストラクタへ委譲する（callAliasOrigin を evalCall／callFn／stdlibCtx.callKw の3経路に接続）。
- GenericAlias の表示名（gaName）にユーザー定義クラス（素の名前）を追加し、`"<class 'Box'>[int]"` となっていた表示を実物どおり `Box[int]` に是正した。
- **type() の基底については実測で逆だったため手を入れなかった**：type('Dyn', (Generic[T],), {}) は実 CPython でも TypeError（"type() doesn't support MRO entry resolution"）。フィニッシャーは当初 class 文と同規則に揃える変更を入れたが、実測で誤りと判明し撤回した（経緯をコード内コメントに記録）。

### (c) XPARSE 申し送り O-3：import 束縛が global 宣言の実行位置に依存する → 欠陥と確定し、実行時側を是正

根本原因：名前の分類（def.localNames）はスコープ全体で計算されるのに、env.decl への global 登録は `global` 文を実行した時点で初めて行われていた。是正（engine.js callUserFunc）：関数本体の実行前に、宣言された global 名（引数名を除く）を decl へ登録する。宣言より前の import がモジュール束縛になり、宣言後の読み・モジュール側からの可視性が実物と一致するようになった。

- **統合への必須確認事項**：宣言より前の「使用・代入」に対する SyntaxError（"used prior to global declaration" 等）はコンパイル時検査であり、XPARSE レーンの validateScopeDecls（第6試行 R7-3、XPARSE ツリーに実装済み）が担う。本レーンのツリー単独では当該2ケース（bc バッテリー o3-use-before-global／o3-assign-before-global）は「計算してしまう」側に残る。統合ツリーで XPARSE の検査と結合し、この2ケースが SyntaxError になることを必ず確認すること。
- 引数と global の併用（実物では SyntaxError）も同じくパース側の検査領域で、本レーンでは引数名を decl 登録から除外して従来挙動を保った。

## 3. フィニッシャーが追加で発見・是正した欠陥

### F2 例外値（__exc）への属性代入・削除の全面欠落

部分作業の args 是正は `__instance` 経路のみで、`__init__` を持たない例外クラス（instantiate のショートカットで `__exc` 値になる最も典型的な形）と、except で捕捉した組み込み例外の値は、属性代入・削除が全て「属性（.名前）への代入はこの説明では解釈できません」という対応外停止になっていた（実物では当然に可能）。是正（engine.js）：

- setAttrExcValue／delAttrExcValue を新設。ユーザー例外クラスは合成インスタンス経由で setAttrInstance／delAttrInstance に委譲し（__setattr__ 発火・args のタプル化・del args の TypeError を含む）、結果を excAttrs へ書き戻す。組み込み例外の値は excAttrs へ直接書く（ユーザー定義 __setattr__ が存在しないため）。
- 代入文・del 文・setattr()／delattr() の4経路全てに接続した。
- args が変わったら表示用 text／argRepr を生成時と同じ規則（excStrFromArgs／repr 並び）で再計算する（excRefreshDisplay）。再計算できない（未確定要素を含む）場合は元の表示を保つ（args 自体の読みは excAttrs 側で正確）。

## 4. 未是正の観察（棚上げせず記録する）

- **O-A `__slots__` 意味論の未モデル化**：エンジンのクラス機構は `__slots__` を通常のクラス属性としてしか扱わず、属性制限も `__dict__` の有無も再現していない。実測例：`__slots__ = ('a',)` のインスタンスへの `u.b = 5` が通ってしまう（実物は AttributeError）、`hasattr(u, '__dict__')` が True（実物は False）。本レーンでは weakref の可否判定に必要な範囲（§2(a)）だけを是正した。残りはクラス機構のモデル化判断が要るため、統合・PY-REF 側の裁定材料として申し送る。土台以前からの既存事象。
- **O-B ネイティブ値への属性代入の簡略化**：datetime.date や Decimal のインスタンスへの任意属性の代入が attrsBag に受理される（実物は `__dict__` を持たない C 型のため AttributeError）。土台でも同一挙動の既存事象。型ごとの代入可否メタデータが存在しないため本レーンでは是正せず、PY-REF／実装側の裁定材料とする。なお読み・呼び出し側の不整合（読みは上書き、呼び出しは実メソッド）は部分作業が是正済みで方向は正しい。
- **O-C object.__delattr__ の一律未対応停止**：object.__setattr__ は部分作業で接続されたが、object.__delattr__ は一律に未対応停止のまま（実物では args の削除は TypeError、その他は通常の delattr 意味論）。非対称の観察として記録する。
- **O-D typing.Generic 項目の状態文面が陳腐化**：impl-advanced-typing.js の Generic 項目は「ジェネリッククラスの基底としての利用はエンジンのクラス機構で再現できない」を理由に未検証クラスとして登録されているが、§2(b) の是正で基底利用は再現できるようになった。項目側の状態・文面の再裁定は PY-REF／統合の担当（本レーンは impl-advanced-typing.js を編集しない）。付随観察：`Generic[T]()` の直接生成は genericAliasDef の call が collections 由来以外を TypeError に倒すため実物（生成できる）と乖離する。これも項目側の裁定材料。
- **相互作用の注記**：weakref.ref(ValueError('x')) は、組み込み ValueError の生成自体が正直な未対応停止になる経路では weakref に到達しない（停止が先に立つため、weakref 側の欠陥ではない）。同様に b1 バッテリーの d1-del-args（ValueError 生成の未対応停止）と x-subscript-raise（添字 raise の未対応停止）は第5試行で記録済みの正直な停止であり、本レーンの変更対象ではない。
- **モデル帰結の注記**：`e.args = {10, 20}`（集合の代入）は、集合の反復順序がモデルの未確定領域のため未確定に倒れる（タプル（集合）表示と同じ宣言済みの扱いで一貫）。

## 5. 角度別台帳

| 角度 | 実施方法と結果 |
|---|---|
| A-01 一次情報照合 | 実 CPython 3.12.3 の実走を一次情報として、weakref 可否表・Generic 基底・global 意味論・args getset・__slots__ 系譜・type() 基底の全裁定を実測で確定した。→ 欠陥 F1〜F4 相当（§2・§3） |
| A-02 ブラインド再導出 | 期待値を実物側だけで確定する差分バッテリーを新旧合わせて 226 件（b1 系 81、b2 系 66、裁定 26、bc 22、追加 21、slots／sub 各5）実行し機械突合せ。部分作業の採用判定と全是正の検証に使用 |
| A-03 差分ファジング対実物 | 前任の生成器（seed 固定）を再生成し 330 件を実 CPython と差分照合。差分1件のみ＝巨大整数（11**17）の未確定化で、宣言済みモデル境界（捏造せず未確定に倒す正直な側）。実質的欠陥0件 |
| A-05〜A-12、A-15、A-16 | 演算子・型変換・極端値等の横断マトリクスは XSEM／XPARSE／PY-REF の担当範囲で本試行も実施済み。本レーンでは部分作業が触れた表面（書式変換・表示）に限り A-17 側で照合し、二重実施はしなかった |
| A-13 スコープ・シャドーイング | 裁定 (c) の是正と検証（import 先行・入れ子関数の分離・ループ内 global・カウンタ pattern）を実物突合せで実施。→ §2(c) |
| A-14 非決定要素の宣言一貫性 | ハッシュ未確定族（Decimal／Fraction／date／range／float／tuple の hash 比較）を再プローブし、全表面で一貫して未確定に倒れることを確認（実物は True を返すが、宣言済みモデルの範囲） |
| A-17 値表示形式の体系照合 | コンテナ要素・辞書値・タプル・f文字列・format／repr／ascii・例外値の表示を出力と最終状態の両表面で実物突合せ。部分作業の hook 機構が全表面で効くことを確認。GenericAlias 表示の欠陥（gaName）を発見・是正 |
| A-18／N-01 ナレーション一貫性 | 新設経路の step 文言は既存の narration 様式に揃え、内部名（__exc 等）の漏れが無いことをバッテリー出力で確認 |
| B 群（パーサ） | XPARSE レーンの担当。本レーンの (c) 是正は実行時側のみで、コンパイル時検査（宣言前使用の SyntaxError）は XPARSE の validateScopeDecls との結合確認を統合へ申し送った（§2(c)） |
| C-07 合成プログラム検証 | 追加バッテリー21件で機能合成（Generic＋継承＋isinstance、モジュール上書き＋キーワード引数呼び出し、例外値の変更＋str 追随、ネイティブ attrsBag の削除＋実メソッド呼び出し）を確認 |
| C-13 メタモルフィック検証 | 同型ケースを名前・文脈を変えて複数バッテリーに配置し（args 操作を b1／裁定／追加の3系統で）結果の不変を確認 |
| C-14 実行の独立性 | バッテリーはケースごとに独立した simulate 実行で、モジュール上書き・墓標がケース間に漏れないことを全件の一致で確認 |
| D 群、E-01〜E-06、E-08〜E-11、S-01、X-01、A-01（a11y）、P-01 | BROWSER／STORAGE／統合ゲートの担当範囲。本レーンの変更は Python エンジン内部に閉じ、UI・保存・公開表面に触れていないため対象外 |
| E-07 テスト実測 | §6 のとおり実走で計測（申告ではない） |
| F-01 関数挙動の全数検証 | エンジン意味論の範囲で実施（バッテリー226件＋ファズ330件が (a) 典型値 (b) 境界値 (c) 異常値 (d) 組み合わせ を含む）。リファレンス項目側の全数は PY-REF／CATALOG の担当 |
| F-02／F-03／F-04 | CATALOG／DOCS／PY-REF の担当で本試行も実施済み。本レーンからは §4 O-D（Generic 項目の文面陳腐化）を F-04 の裁定材料として提供する |
| M-01 エラーメッセージ全数監査 | 本レーンが新設・変更した停止文言（weakref TypeError、Generic TypeError、args TypeError、例外値の AttributeError）は全て実物の原因を正しく指すことを実測で確認。虚偽原因だった「bases must be types」（Generic 基底）を是正 |
| T-01／J-01／D-17 | テンプレート説明・文書は本レーンの変更対象外（DOCS レーンが本試行で記録整合を点検済み） |

## 6. テスト実測

- 新規回帰テスト：tests/conv-r7-pyengine.test.js（25件、全合格）。
- Python 関連テスト一式（28ファイル・681件）を **UTC／JST の両方で実走し、合格681・失敗0**（第1〜5試行の PY-ENGINE／PY-REF テストを含む。部分作業・全是正に対する回帰なし）。
- 全体テストスイート（npm test）と native-audit は統合ゲートの担当（レーン規約どおり本レーンでは実施しない）。
- precache は再生成していない（統合側の手順どおり）。

## 7. 統合への申し送り

1. **必須確認**：XPARSE の validateScopeDecls と本レーンの global 是正の結合（o3-use-before-global／o3-assign-before-global が統合ツリーで SyntaxError になること）。
2. typing.Generic 項目の状態・文面の再裁定（§4 O-D）。Generic[T]() 直接生成の乖離も同件。
3. 観察 O-A（__slots__ 意味論）・O-B（ネイティブ属性代入）・O-C（object.__delattr__）の裁定。
4. 本レーンの変更ファイル：js/types/python/engine.js、js/types/python/impl-advanced-weakref.js、js/types/python/impl-advanced-types.js、tests/conv-r7-pyengine.test.js（新規）、本報告書。engine.js は XPARSE ツリーの変更（validateScopeDecls 等）と同一ファイル競合があるため、統合時は両変更の併存を確認すること（本レーンの変更箇所は callUserFunc／基底ループ／subGet／属性代入系／呼び出し系で、XPARSE の変更箇所とは重ならない見込みだが実物で確認されたい）。
