# 収束判定ラウンド第7試行 PYREF-B レーン報告書（Python 挙動差分）

- 作業ツリー：`work/conv-r8-pyref-b/`（土台 4f2e237＝修正バッチ49 統合済みビルド）
- 実物：`/usr/bin/python3` = CPython 3.12.3（本機実走で全件裏取り）
- 担当範囲：Python リファレンスの「挙動」——F-01 使用例スイープ全件、変異スイープ、呼び出し委譲の表面、hasattr／getattr の表面、「エラーだけを発生させる登録」（スタブ）の実在漏れ家族の全数走査。

## 0. 結論

**新規の実質的欠陥あり。本レーンは未収束。**

第6試行で調停された SpooledTemporaryFile.peek 型の「実在漏れ」は、peek 自体は維持されていたが、**同型の漏れが他項目に複数残っていた**（D1〜D4）。さらに変異スイープで stringprep と array の兄弟欠陥（M1・M2）を新規に発見した。全て実 CPython 3.12.3 で裏取りして自ツリー内で修正し、回帰テスト 28 件（`tests/conv-r8-pyref-b.test.js`）を追加した。

| ID | 欠陥 | 件数 |
|---|---|---|
| D1 | unittest の 3.14 追加メソッド4件が「未確定値」で解決（項目は未対応） | 4 |
| D2 | 未対応項目が `unverifiedFn`（未確定値）で登録され解決（typing/inspect/traceback） | 6 |
| D3 | `ast.AST._field_types` が未確定値で解決（対応項目・caution は AttributeError を明記） | 1 |
| D4 | 値の生成経路に依存する実在漏れ・値捏造（argparse/csv/logging/vfs/typing） | 7面 |
| M1 | stringprep `in_table_*` の引数検証が実物の関数別仕様と不一致 | 13関数 |
| M2 | array の typecode 検証の例外型が実物と不一致 | 1 |

## 1. F-01 使用例スイープ（全件・実物突合）

母集団：Python 項目 11,125 件（対応 4,914／未対応 6,011／未検証 200）、うち使用例あり 6,697 件を全件、アプリ（高度モード）と実 CPython 3.12.3 の双方で実行し、分類器（MATCH／OUT_DIFF／EXC_TYPE_DIFF／APP_EXC_REAL_CLEAN／APP_CLEAN_REAL_EXC／EXC_MATCH）で突合した。

- 修正前ベースライン：MATCH 5,521／OUT_DIFF 250／EXC_TYPE_DIFF 248／APP_EXC_REAL_CLEAN 241／APP_CLEAN_REAL_EXC 214／EXC_MATCH 223。第6試行の公表値（229／208）との差は、第6試行の R7-V 15 件（バージョンゲート反転）が修正バッチ49 に統合された分と正確に対応し、**項目別カテゴリは第6試行 post-fix 実行と 6,697 件全件で一致**した（再現性の確認）。
- 最も危険な2カテゴリ（APP_CLEAN_REAL_EXC の対応項目 137 件、OUT_DIFF の対応項目 58 件）は全件を目視で裁定し、新規の無言相違は無かった（開示済み presence、正直な停止、実走ランナーの状態由来、repr モデリング、開示済み単純化の各家族に全て帰属）。
- 修正後の再突合：カテゴリ変化は **ちょうど2件のみ**で、いずれも D2 是正による意図した改善。
  - `inspect.Signature.format`：APP_CLEAN_REAL_EXC → EXC_TYPE_DIFF（未確定値 → 未対応停止。実物は AttributeError）
  - `traceback.TracebackException.msg`：同上
  - ※途中、`csv.Dialect.strict` が MATCH から後退したが、原因は D4b 是正の適用範囲ミス（§4）で、是正し直して MATCH に復帰した。

## 2. スタブ実在漏れの全数走査（本レーンの主題）

### 2.1 方法

1. アプリ側の全登録を静的に抽出：クラス定義 804 件／メンバー 4,416 件、モジュール 178 件。
2. 実物側：STDLIB_CLASSES の全メンバーを実 CPython 3.12.3 で hasattr 照合（4,219 メンバー実測）。
3. アプリ側：候補についてクラス表面・インスタンス表面の hasattr プローブ 228 件を実行し、「実物に無いのにアプリで解決する」ものを 114 件抽出。
4. 114 件全件を下記の裁定枠組みで個別に裁定した。

### 2.2 裁定枠組み（peek 調停の一般化）

- **項目の無い登録が解決する＝実在捏造＝欠陥**（peek の調停結果「どの表面でも解決しない」の一般化）。
- 項目あり・未対応＋呼び出しで正直に停止（`unsupportedFn`）＝**宣言済み機構**（欠陥ではない）。
- 項目あり・未対応＋未確定値を返す（`unverifiedFn`）＝**状態と挙動の不一致＝欠陥**（D2）。
- 項目あり・対応＋caution が 3.12.3 での不在を明示＋公式ドキュメントに基づく実装＝**開示済み presence（保持）**（第6試行の先例）。

### 2.3 保持と確認したもの（欠陥ではない）

- **開示済み presence（保持）**：`queue.Queue/LifoQueue/PriorityQueue.shutdown/is_shutdown`（is_shutdown はアプリでも bool 属性として振る舞うことを実測）、`fractions.Fraction.from_number`、`typing` の `has_default`／`__default__` 家族、TypeVarTuple の分散属性（§6 の文面観察あり）、`unittest` の assertStartsWith 等4件、`array.array.clear`、`zipfile.ZipInfo._for_archive`。代表項目の caution 文（「3.12.3 には存在しない」「本アプリでは公式ドキュメントに基づいて再現」）を実読して確認した。
- **宣言済み機構（未対応項目＋停止）**：`pathlib.Path.copy/copy_into/move/move_into`、`decimal.Decimal.from_number`、`bdb.Bdb` のイベント系4件、`importlib.abc` の5件（`importlib._abc.Loader` が exec_module を意図的に持たないことは実物のソースコメントで確認）。
- **クリア**：`_io` 系の peek／read1／readinto／readinto1、`typing._GenericAlias.__metadata__`、**`tempfile.SpooledTemporaryFile.peek` はアプリ側でも hasattr が False（第6試行の調停は維持されている）**、`xml.dom.minidom` の Node/Document は RG-803 既知残件として不変を再確認（Document インスタンスの getAttribute 等が解決する残件。その他のプローブ属性は実物にも実在）。

## 3. 欠陥 D1〜D3（スタブ実在漏れ）と修正

### D1. unittest の 3.14 追加メソッド4件

`impl-advanced-unittest.js` の `assertHasAttr`／`assertNotHasAttr`／`assertIsSubclass`／`assertNotIsSubclass` が手書きで `ctx.diag(...); return ctx.unk(...)`（未確定値を返して解決）していた。4項目とも状態は**未対応**（3.14 追加・実測で 3.12.3 に不在）。§2.2 の「未対応＋未確定値」型の欠陥。
→ ハウススタイルの正直な停止（`ctx.err('未対応', …)`、3.14 追加である旨を理由に明記）へ変換。

### D2. 未対応項目の `unverifiedFn` 登録6件

項目は未対応なのに `unverifiedFn`（未確定値を返し停止しない）で登録され、参照・呼び出しが解決していた。

- `typing.TypeVar.evaluate_default`／`evaluate_bound`／`evaluate_constraints`、`typing.ParamSpec.evaluate_default`、`typing.TypeAliasType.evaluate_value`（`impl-advanced-typing.js`）
- `inspect.Signature.format`（`impl-advanced-inspect.js`）
- `traceback.TracebackException.msg`（属性。`impl-advanced-traceback.js`）

→ 全て `unsupportedFn`（呼び出しで未対応停止）へ変換。理由文は各項目の未対応理由と一致させた。なお TracebackException の sibling 属性（filename 等6件）は実物に実在し項目も未対応ではないため対象外。

### D3. `ast.AST._field_types`

`impl-advanced-ast.js` の classAttrs が `ctx.unk(...)` を返していた。項目は**対応**で、caution が「アクセスすると AttributeError になります」と明記しているのに、実装は未確定値を返していた（宣言と挙動の矛盾）。
→ 登録自体を削除し、汎用の AttributeError に委ねた。`_fields` 等の他表面に影響が無いことを実測で確認。

## 4. 欠陥 D4（生成経路依存の実在漏れ・値捏造）と修正

本レーンで最も注意を要した家族。「属性の実在は値の生成経路で変わる」ため、測定は必ず実物の生成経路ごとに分けて行った（§7 の教訓）。

### D4a. `argparse.Action.container`

実測した実物の意味論：`container` はクラス属性ではなく `__init__` でも設定されず、`_ActionsContainer._add_action` がインスタンスごとに設定する。パーサ生成のアクション→パーサのデフォルト `_ArgumentGroup`、グループ生成→そのグループ（同一性が成立）、素の `Action(...)`→不在。
アプリの従来実装は無条件に None を返し（値捏造＋素の Action での実在漏れ）、私の第一修正（登録削除）はパーサ経路の実在を取りこぼしたため**自己訂正した**。
→ 最終形：`makeAction` が生成経路の container 値を保持し、Parser はデフォルトグループ値を遅延生成、グループ／相互排他グループの add_argument は self を渡す。ゲッタは保持値が無い場合に AttributeError。回帰テストで「パーサ生成2件の container の同一性」「グループ生成の `a.container is g`」「素の Action の hasattr False」を固定した。

### D4b. csv の2面

- `csv.DictWriter.dialect`：実物に無い（DictReader と writer には実在）→ DWRITER_DEF から削除。
- `csv.Dialect.strict`（値側）：実物の実在は生成経路で分かれる——`reader/writer.dialect` と **`csv.get_dialect()` の戻りは _csv.Dialect インスタンスで strict を持つ**が、方言クラスのコンストラクタから作られた値（`csv.excel()` の戻り、`csv.Dialect()`）は持たない。私の第一修正は「名前付き＝クラス相当」と広く取りすぎ、get_dialect 経路（項目の使用例そのもの）を壊したため**自己訂正した**。
  → 最終形：`makeDialectVal(params, name, classMade)` の classMade はコンストラクタ経路でのみ true。F-01 再突合で使用例が MATCH に復帰したことを確認（§1）。

### D4c. `logging.LogRecord.message`／`asctime`

ゲッタが無条件に計算値／None を返していた。実物では生成直後の LogRecord に両属性は無く、`Formatter.format` が設定する。
→ ゲッタは Formatter が書き戻した値がある場合のみ返し、無ければ AttributeError。`Formatter.format` が実レコード値に対して message/asctime を書き戻すよう変更。`getMessage()` には影響なし。

### D4d. バイナリファイルの `encoding`／`errors`／`newlines`

`impl-advanced-vfs.js` の共有ファイル定義がバイナリでも None を返していた。実物のバイナリファイル（_io.BufferedReader 等）に3属性は無い。
→ バイナリ時は AttributeError。tempfile のラッパー／SpooledTemporaryFile のバイナリ面も共有定義経由で是正。テキスト面は不変（実測で確認）。

### D4e. `typing.TypeVarTuple` の `__bound__`／`__constraints__` と引数検証

TypeVar と共有の定義が TypeVarTuple にも `__bound__`／`__constraints__` を与えていた。実測では 3.12.3 の TypeVarTuple に両属性は無く、`bound=` 等の余分な引数は TypeError（"typevartuple() takes at most 1 argument"）。
→ 両属性を TypeVar 側の分岐内へ移動し、TypeVarTuple の construct で位置引数2個以上と `bound=` を TypeError にした。分散 kwargs は開示済み presence モデルと整合するため保持。

## 5. 変異スイープと欠陥 M1・M2

方法：使用例を種に演算子変異（int+1／int-1／int*3／str 連結／str*2 等、mulberry32 シード 20261123）した 600 件＋第6試行の家族（center／a2b_base64／stringprep）の兄弟ケース手書き 36 件、計 636 件をアプリと実物の双方で実行して突合。結果 MATCH 596／DIFF 40（別途の重複実行では FS 状態由来の pathlib 件が揺れた）。DIFF 全件を裁定し、新規の実質的欠陥は次の2件。

### M1. stringprep `in_table_*` の引数検証

第6試行の修正（in_table_c11 は例外を出さない）が `tableOnlyFn` として全テーブルに一般化され、不正引数でも一律 False を返すようになっていた。実物の仕様は関数ごとに異なり、本機の `Lib/stringprep.py` を直接読んで確定した：b1 は `ord()` ベース、c11 は `code == " "`（決して例外を出さない）、c12／c11_c12／c3／c5 は `unicodedata.category()` ベース、c21 は両者の合成、c22／c4／c6／c7／c8／c9 は `ord()` ベース。
→ `ordFn`／`categoryFn` ヘルパを新設し関数別に再構成（c11 のみ従来方式を維持）。**14 関数×7 引数型＝98 ケースの行列で実物と差分ゼロ**を実測。エラーメッセージも実物の ord()/category() の文面に一致させた。a1／d1／d2 は未対応停止のまま（宣言済み機構が優先）。

### M2. array の typecode 検証

変異ケース `array('ix')` で発覚。当初「ValueError→TypeError へ一律変更」としたが、実物の境界は引数の形で分かれる（実測）：

- 文字列でない／1文字でない → TypeError「array() argument 1 must be a unicode character, not …」
- 未知の1文字 → ValueError「bad typecode (must be …)」（従来の既存テストの固定が正しかった）

→ 検証を3段に是正し、メッセージも実物の文面に合わせた。既存テスト（muse-adv-b7-g4 の `array('z')` → ValueError）は変更していない。

そのほかの DIFF の裁定内訳：開示済み presence 家族（re.PatternError.colno、math.integer.*、heapq の _max 系、calendar.standalone_month_abbr、ast.compare、complex.from_number、unicodedata.isxidcontinue）、実走ランナーの状態由来（dir/locals、pathlib の FS 操作、plistlib.dumps の既知家族）、float repr 家族（math.lgamma、decimal.exp）、utf-7 等の符号化カバレッジによる正直な停止（hashlib/hmac/io）、codecs の未検証モデル（§6）、optparse の動的属性（§6）、stringprep の宣言済み機構（a1/d1 の未対応停止）。**center と a2b_base64 の兄弟ケースに差分は無く、第6試行の修正は保持されている。**

## 6. 観察事項（未修正・統合への引き継ぎ）

1. **AST ノードインスタンスの汎用属性フォールバック**：`ast.parse('1').nonexistent_xyz` やインスタンス経由の `_field_types` が未確定値を返す。実物では未設定属性の読み取りは AttributeError（代入は自由だが読み取りは別）。登録ではなくエンジン／実装のモデリング判断のため本レーンでは未修正。項目が契約する表面（クラス経由）は D3 で一致済み。
2. **動的属性登録の恒常化（C-14 観点）**：optparse の Values と argparse の Namespace は、判明した dest を共有のクラス定義へ登録する方式のため、保持していない dest が None で解決しうるし、登録が実行（プロセス）をまたいで残る。変異スイープの optparse 5 件はこの機構で全て説明できた（新品プロセスでは正しく AttributeError）。設計レベルの判断として統合へ回す。
3. **functools.CacheInfo の namedtuple 表面欠落（逆方向）**：repr とフィールド属性は正しいが `_fields`／`_asdict` が無い（実物 `_fields = ('hits','misses','maxsize','currsize')`）。学習者が作る namedtuple には `_fields` がある。契約項目は無い。
4. **TypeVarTuple の分散属性項目の caution 文面**：sibling の presence 項目（TypeVar.__default__ 等）が持つ「本アプリでは公式ドキュメントに基づいて再現」の開示文が無い。挙動自体は保持裁定。F-04／PYREF-A レーンへ。
5. **codecs の stream 系・import の未検証モデル**：基準の使用例では一致するが変異入力で相違（StreamReader.read、getencoder、CodecInfo.streamwriter、iterencode、未知モジュール名の invalidate_caches）。未検証状態の範囲として記録。
6. **hashlib.pbkdf2_hmac の例外粒度**：実物は UnsupportedDigestmodError（3.12.3 では `hashlib.` からは公開されず、ValueError のサブクラス）。アプリは ValueError 本体。親クラスは一致。契約項目なし。

## 7. 方法上の教訓（本レーンで確定した測定作法）

- **属性の実在は「生成経路」で測る**：argparse.Action.container（パーサ経由でのみ実在）と csv の方言値（get_dialect は _csv インスタンスを返す）で、クラス表面・素のコンストラクタだけの測定が誤判定を生んだ。本レーンの第一修正2件（D4a の削除、D4b の classMade 汎化）はいずれもこの測定不足が原因で、実物の生成経路を網羅して自己訂正した。漏れ走査の実在判定は、所有経路（パーサ・レジストリ・ファクトリ経由）で作られた実物を含めること。

## 8. 環境の書き込み障害への対処記録

本セッション中、`items.json` の内容を読んだ／stdin で受けたプロセスが、その後ファイル書き込みに失敗する（EPERM、または無言の 0 バイト化）事象を反復確認した。対処として、走査系は全てインメモリ処理＋結果は stdout 要約のみに切り替えた。成果物ファイル1件（検証スクリプト）が 0 バイト化したが再作成で回復。最終成果物（本報告書・テスト・コミット対象）への影響はない。

## 9. テスト実測

- 新規回帰 `tests/conv-r8-pyref-b.test.js`：**28 件全パス**。
- 関連既存テスト第1群（b7 系・第6／第5試行 pyref・catalog・flow・seam・b6 系）：**1,714 件全パス**。
- 関連既存テスト第2群（b7 g1〜g13、b6-stdlib、x8-vfs、audit、conv-r6/r7-pyref）：**2,864 件中 2,863 パス・1 失敗**。失敗は `tests/audit.test.js` の「audit nested macro cross product reports the 2000 path cap」（マクロ変換の探索上限、本レーンの変更とは無関係）で、**未変更の土台 4f2e237 でも同一に失敗することを検証用ワークツリーで確認した既存失敗**である。なお同群の `array('z')` → ValueError の固定は私の第一修正（M2 の一律 TypeError 化）で一時落ちたが、実物の境界に合わせた是正（§5 M2）で回復し、g4 ファイル単体では新規回帰と合わせて 39 件全パス。既存テストの期待値変更は行っていない。
- 修正検証スクリプト（scratch）：44 観点全パス（修正面＋保持面＋宣言済み機構の維持）。

## 10. 角度別台帳

凡例：実施＝本レーンで新規に実施／部分実施＝担当範囲に関わる部分のみ実施／対象外＝他レーン担当（理由を明記）。

| 角度ID | 判定 | 実施方法と結果 |
|---|---|---|
| F-01 関数挙動の全数検証 | 実施 | §1。使用例 6,697 件を全件実物突合。第6試行 post-fix との項目別一致も実証。修正後の変化は意図した2件のみ |
| F-02 リファレンス完全性 | 部分実施 | 母集団の枠として Python 11,125 件の状態内訳（対応 4,914／未対応 6,011／未検証 200）を本ビルドで再導出し、漏れ走査の母集団に使用。3方向照合の本体は CATALOG レーン担当 |
| F-03 用語集の照合 | 対象外 | 用語集レーン担当。本レーンの範囲（Python 挙動）には用語集の真実源照合を含まない |
| F-04 リファレンス文面 | 部分実施 | 漏れ走査の裁定で caution 文を実読（presence の開示確認）。TypeVarTuple の開示文欠落を観察事項4として PYREF-A へ引き継ぎ。文面監査の本体は PYREF-A レーン担当 |
| A-01 一次情報照合 | 実施 | 全欠陥を実 CPython 3.12.3 の実走で裏取り。stringprep は本機の Lib/stringprep.py を直接読解、importlib.abc は実物のソースコメントで確認 |
| A-02 既存項目の再導出（テンプレート） | 対象外 | テンプレート系レーン担当（Python 挙動は対象外） |
| A-03 差分ファジング対実物 | 実施 | §5。演算子変異 600 件＋手書き兄弟 36 件を実物と突合し M1・M2 を発見 |
| A-04 既知解データセット回帰 | 対象外 | 他言語・テンプレート系の既知解が対象。本レーンの回帰は F-01 の全件突合と第6試行結果との項目別照合で代替（§1） |
| A-05 仕様書章立て照合 | 対象外 | 仕様書ベースの他レーン担当。Python の仕様照合は実物実行（A-01／F-01）で実施 |
| A-06 記法仕様の照合 | 対象外 | 記法・テンプレート系レーン担当 |
| A-07 出力の決定性 | 部分実施 | F-01 の OUT_DIFF 裁定で repr・実行時決定値の家族を全件分類（新規の無言相違なし）。決定性そのものの監査はエンジン系レーン担当 |
| A-08 バージョン差異 | 部分実施 | 第6試行 R7-V（3.12.3 実在ゲート）の統合状態を F-01 ベースライン差分で検証（15 件が正確に反映）。3.14 追加項目の不在は D1・D2 の実測で確認。新規のバージョン監査は PYREF-A／CATALOG 担当 |
| A-09 否定・境界の網羅 | 部分実施 | 変異スイープと stringprep の 98 ケース行列（不正引数型の網羅）で実施。境界値の体系的監査はエンジン系レーン担当 |
| A-10 書式・表記揺れ耐性 | 対象外 | 入力パーサ系レーン担当 |
| A-11 入力検証・注入耐性 | 対象外 | パーサ／エンジン系レーン担当（本レーンの変異は意味論差分の検出が目的で注入耐性は扱わない） |
| A-12 学習者入力の堅牢性 | 対象外 | 同上 |
| A-13 状態遷移・冪等性 | 部分実施 | logging の Formatter 書き戻し（D4c）と argparse の container 保持（D4a）は状態遷移として検証。体系的監査はエンジン系レーン担当 |
| A-14 非決定要素の宣言一貫性 | 部分実施 | F-01 の APP_CLEAN_REAL_EXC／OUT_DIFF 裁定で「実行時に決まる」表示の家族を分類。D2 は未検証表示と未対応状態の不一致として是正 |
| A-15 参照整合性（ID・連番） | 対象外 | CATALOG／テンプレート系レーン担当 |
| A-16 名称・表記の実在性 | 部分実施 | 漏れ走査が「名称はあるが実物に無い」方向を全数で実施（§2）。逆方向（実在するのに無い）は観察事項3で1件記録。本体は PYREF-A 担当 |
| A-17 値表示形式の正確性 | 部分実施 | 委譲バッテリーと F-01 で repr 家族（typing の GenericAlias、CacheInfo 等）を裁定。新規の実質欠陥なし |
| A-18 複数解・同等解 | 対象外 | テンプレート／エンジン系レーン担当 |
| B-01〜B-17 構文・パーサ群 | 対象外 | PY-ENGINE／XPARSE 系レーン担当。本レーンはパーサの受理可否ではなく登録済み項目の挙動差分を扱う |
| C-01〜C-09 実行モデル群 | 対象外 | PY-ENGINE 系レーン担当 |
| C-10 組み込み関数バッテリー | 部分実施 | F-01 と委譲バッテリー（30 件：モジュール属性経路・別名呼び出し・GenericAlias 呼び出し）の範囲で実施。23 件完全一致、7 件は裁定済み家族（repr モデリング1・presence 3・項目あり名前解決3） |
| C-11 項目と実装の双方向対応 | 部分実施 | 漏れ走査が「実装にあるが項目・実物に無い」方向を全数実施（§2）。項目→実装の完全性は CATALOG レーン担当（res 件数の管理も同レーン） |
| C-12 宣言と振る舞いのマトリクス | 実施 | 本レーンの中核。§2.2 の枠組みで状態（対応／未対応／未検証）×挙動（解決／停止／未確定）を全候補で突合し D1・D2・D3 を是正 |
| C-13 メタモルフィック検証 | 未実施 | 等価変換の不変性はエンジン系レーンの手法であり、本レーンの差分走査（F-01／変異）とは前提が異なるため実施せず。必要なら統合側で PY-ENGINE レーンへ |
| C-14 実行の独立性・状態漏れ | 部分実施 | 変異スイープの副産物として optparse／argparse の動的属性登録が実行をまたぐ事象を発見し観察事項2に記録（実測で機構を特定）。体系的監査はエンジン系レーン担当 |
| C-15 エラー回復・部分実行 | 対象外 | エンジン系レーン担当 |
| C-16 パフォーマンス・上限 | 対象外 | エンジン／基盤系レーン担当 |
| D-01〜D-16 UI・表示・連携群 | 対象外 | UI／ブラウザ系レーン担当。本レーンは UI を持たない挙動差分のみ |
| D-17 文書ドリフト | 対象外 | 共有文書は本レーンの禁止事項（書き込み禁止）に含まれるため実施不可。文書系レーン担当 |
| E-01〜E-06 保存・公開群 | 対象外 | 保存／PWA 系レーン担当 |
| E-07 テスト実測の真正性 | 実施 | §9。新規回帰 28 件＋関連既存群を実走。失敗を握りつぶさず、array の1件は原因（私の第一修正）を特定して是正した経緯まで記録 |
| E-08〜E-11 基盤群 | 対象外 | 基盤系レーン担当（precache は本レーンの禁止事項） |
| M-01 エラーメッセージ | 部分実施 | 本レーンが触れた例外は型と文面を実物と照合（stringprep の ord/category 文面、array の unicode character 文面、argparse の AttributeError 文面）。pbkdf2 の例外粒度は観察事項6 |
| T-01 テンプレート原本照合 | 対象外 | テンプレート系レーン担当 |
| J-01 日本語文面 | 対象外 | 文面系レーン担当（本レーンの理由文は既存のハウス文面に倣った） |
| P-01 性能 | 対象外 | 基盤系レーン担当 |
| S-01 セキュリティ | 対象外 | 本レーンの走査は学習者向け挙動の正確性が目的で、攻撃面の監査は含まない |
| N-01 ナレーション | 対象外 | テンプレート／エンジン系レーン担当 |
| X-01 横断整合 | 部分実施 | 第6試行の裁定（peek・RG-803・宣言済み機構）との整合を再確認し、矛盾なく一般化した（§2.2）。横断の本体は統合側 |

## 11. 変更ファイル

実装（`js/types/python/`）：
`impl-advanced-unittest.js`（D1）、`impl-advanced-typing.js`（D2・D4e）、`impl-advanced-inspect.js`（D2）、`impl-advanced-traceback.js`（D2）、`impl-advanced-ast.js`（D3）、`impl-advanced-argparse.js`（D4a）、`impl-advanced-csv.js`（D4b）、`impl-advanced-logging.js`（D4c）、`impl-advanced-vfs.js`（D4d）、`impl-advanced-stringprep.js`（M1）、`impl-advanced-array.js`（M2）

テスト：`tests/conv-r8-pyref-b.test.js`（新規 28 件）
報告書：本ファイル

共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）への書き込みは行っていない。GitHub への書き込みは行っていない。
