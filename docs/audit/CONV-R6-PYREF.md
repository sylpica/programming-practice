# 収束判定ラウンド第5試行 PY-REF レーン報告書

土台：修正バッチ47ビルド（65f4ec1）。担当範囲：Python リファレンス／カタログ面。
照合相手：実 CPython 3.12.3（/usr/bin/python3）＋公式ドキュメント／CPython 本体ソース。

## 判定

**実施範囲では新規の実質的欠陥を 10 件（家族単位）発見し、全て本レーン内で修正した。**
したがって本レーンの実施範囲では「新規の実質的欠陥ゼロ」とは宣言しない（収束判定は
統合側の全レーン集約に委ねる）。修正はいずれも実 CPython 3.12.3 の実走を先に記録し、
その実態に合わせてある。未実施の角度は無い（角度別台帳参照）。ブラウザを要する角度は
本レーンの対象外（親へ返却済みの BROWSER レーン担当範囲）。

## 実施方法

- 検証ハーネス：レーン木の `getDefinition('python')`＋高度エンジンを直接 import し、
`py.simulate` でアプリ実行、実 CPython 3.12.3 の batch 実行と機械突合する
（tests/muse-conv-r5-pyref.test.js の runApp と同一作法）。作業途中で VM 再起動に
より /tmp の検証基盤が消失したため、ワークスペース内
（work/r6-pyref-scratch/）に再構築して続行した。数値は再構築後の実測で統一する。
- バッテリー：保持確認プローブ（5家族）、C-11 裁定検証 115 件＋手書き 85 件、
修正検証プローブ 59 件、F-01 例文スイープ全 6,697 件、F-12 実在スイープ
（対応 4,929 件）、定数スイープ 989 件、変異スイープ 890 件（新規演算子：
文字列リテラル→空文字列／和文、数値リテラル→負数、リストリテラル→空リスト）、
2回実行スイープ 200 件（状態漏れ確認）、ゼロ引数アリティ探査 166 件
（バッチ47変更モジュール群のモジュールレベル関数）。

## タスク1：第4試行の是正5家族の保持

- numbers 数値塔：isinstance／issubclass の値×ABC 行列は実機と全一致（保持）。
観察：`numbers.Number.__subclasshook__` がアプリでは hasattr False（実機 True）
——ダンダ属性表面の家族（第4試行 A-01 残余と同種）として観察に留める。
- io.SEEK_*：値 0/1/2、from-import、seek 慣用形、os.SEEK_* との同値まで全一致（保持）。
新ビルドで項目が実在し解決することを F-12 でも確認。
- PEP 585 ジェネリクス：基本形は全一致（保持）。ただし周辺で新規欠陥 F-A／F-B／
union 家族を発見（下記）。
- doctest フラグ定数：全11フラグ＋COMPARISON_FLAGS=63 は一致（保持）。
- calendar 月名：範囲外の月は両側 IndexError（保持）。`calendar.monthrange(0, 1)` の
第1要素がアプリで未確定表示になる点は第4試行の観察がそのまま存続（未確定≠誤値）。

## タスク2：バッチ47 C-11 裁定（是正96件）の文面真実性

- 反転項目（pathlib.PurePath.full_match／Path.from_uri）：理由文は項目固有で正確、
挙動も両側 AttributeError で一致（保持）。
- 独立登録化（functools.CacheInfo／datetime.IsoCalendarDate／time.clock_info／
statistics の内部名）：モジュール属性としての不在、戻り値の型名・repr は両側一致。
clock_info の型名差（アプリ 'clock_info' vs 実機 'SimpleNamespace'）は属性挙動が
一致するため表示規約家族の観察。
- weakref 型別プロファイル：実体挙動は一致。finalize.alive／atexit のクラスレベル
hasattr のみ差（実機はクラス上のプロパティ、アプリはインスタンス側）——両項目とも
未検証であり観察に留める。
- 維持19件：全て実在の根拠を確認（クラスレベル属性、インスタンス委譲、3.14 開示つき
項目、pathlib copy 家族の項目側開示、queue shutdown 家族モデリング）。
- ⚠️ ただし C-11 是正の適用過程で生じた**バッチ47起因の回帰2件**を発見・修正した
（F-D tempfile peek、F-E TextTestResult.getDescription。下記）。

## タスク3：第4試行からの申し送りの決着

- defaultdict repr のファクトリ表示：差はエンジン全体の型表示規約
（「組み込み関数 list」）のみで、ファクトリと内容は正しい。**決着（欠陥ではない）**。
- io with 束縛の開示 caution：StringIO／BytesIO 両項目にバッチ47の開示文が実在し、
アプリ実測（as 束縛は未確定表示、close されない）と一致。**決着**。
- logging.root：項目は無く、RG-769 に「実在する公開属性だが未収載」と記録済みで
あることを確認。**決着**（アプリの AttributeError は未収載名に対する不在規約）。

## タスク4：F-01／F-12 の再実行＋新規観点

- F-01 例文スイープ（全 6,697 件、修正後ビルド）：MATCH 5,586／EXC_MATCH 208／
OUT_DIFF 348／EXC_TYPE_DIFF 11／APP_CLEAN_REAL_EXC 469／APP_EXC_REAL_CLEAN 75。
非一致は全件裁定済み：環境値（sys／time／secrets／zoneinfo）、表示規約
（関数・オブジェクト repr）、開示済みの未確定・未対応表面、版開示つきモデル、
スイープ内ファイル名衝突（実機側 FileExistsError 52 件はハーネス側の状態）。
APP_EXC_REAL_CLEAN 75 件は全て未対応／未検証項目の例文であることを機械確認した。
- F-12 実在スイープ：対応 4,929 件 → 解決 4,330／不在 599／**namedtuple 親ガード
による真の不在 0**。第4試行の母集団（不在 572＋親不在 28＝600）とは、
本ラウンドの反転1件（doctest.TestResults.skipped）で 599 に算術整合する。
不在 599 件は全て既知の残余バケット（版開示 114、プラットフォーム定数、
インスタンス属性、object ダンダ慣習名、疑似型名ほか）に分類可能で、
未説明の新規不在はゼロ。namedtuple 親ガードは本ラウンドで追加した新規観点で、
TestResults.skipped 型の捏造（namedtuple のインスタンスには追加属性が付き得ない
のに「インスタンス属性」バケットへ逃がす誤分類）を構造的に防ぐ。
- 定数スイープ（989 件）：MATCH 798／EXC_MATCH 111。非一致は表示規約、
開示済み版定数（inspect.CO_*、uuid.MAX／NIL、zipfile.ZIP_ZSTANDARD、
symtable メンバ等は全て説明文または caution に版開示あり）、未確定の開示
（hashlib.blake2 定数群）等に裁定。ただし実質欠陥2家族を発見（F-G SortKey、
F-H optparse。下記）。
- 変異スイープ（890 件）：新規演算子による入力でも、非一致は全て既知家族に裁定
（引数検証の緩さ＝第4試行観察12の家族、名前つき停止、FS 状態、例外分類の粒度、
logging.Formatter の書式検証未モデル＝緩さ家族、codec 名正規化の厳密さ差は
変異が文字列内部を壊した人工物）。新規の実質的欠陥なし。
- 2回実行スイープ（200 件）：状態漏れに起因する新規欠陥なし。非一致 31 件は
表示規約、環境値、開示済み表面、未対応項目の例文、ハーネス人工物に裁定。
- ゼロ引数アリティ探査（166 件）：APP_EXC 5 件から F-I（typing コレクション
エイリアス添字形の呼び出し）を発見。残りは引数検証の緩さ家族（gettext／
logging／unittest デコレータ等、戻り値は未確定か型妥当な値）として観察。

## 欠陥と修正（全て本レーン内で修正＋回帰テスト済み）

| ID | 欠陥 | 修正 |
|---|---|---|
| F-A | `__parameters__` が types.GenericAlias／typing._GenericAlias の両方で常に空タプルのスタブ（list[T] でも ()） | 引数からの型変数収集器を実装（Annotated は第1引数のみ走査、Literal は全引数、重複排除・順序保持、同一性保持）。impl-advanced-types.js／impl-advanced-typing.js |
| F-B | types.GenericAlias の呼び出しが虚偽原因の TypeError（list[int]([1, 2]) 等） | GenericAliasDef に call を追加し元の型のコンストラクタへ委譲 |
| F-C | typing.Annotated の3点：__origin__ が Annotated 形式自体を返す、__metadata__ 欠落、呼び出しが虚偽原因 TypeError | __origin__＝第1引数、__metadata__ を Annotated にだけ追加、call は第1引数へ委譲。なお get_origin(Annotated[…]) は実 3.12.3 では typing.Annotated を返す（属性とは異なる）ことを実走で確認し、現行挙動を正として回帰テストで固定した |
| F-D | tempfile.SpooledTemporaryFile.peek がロールオーバー後に土台へ委譲（実 3.12.3 は前後とも AttributeError。土台の _BufferedRandom は peek を持つがラッパーは公開しない） | 両状態とも AttributeError に是正し、コメントを全実測で訂正。impl-advanced-vfs.js |
| F-E | unittest.TextTestResult.getDescription の喪失（TestResult 側からの除去が spread 経由で波及。実物では TextTestResult だけが持つ） | TextTestResultDef にのみ復元（モデルでは shortDescription() が常に None のため実物の「doc が無ければ str(test)」分岐と一致）。impl-advanced-unittest.js |
| F-F | 合併型（X \| Y）の意味論家族：等価が全面的に False（(int \| str) == (int \| str) すら False、typing.Union との相互等価も False）、重複排除・自己崩壊なし、int \| None が虚偽原因で停止、isinstance(…, types.UnionType) が False、type(…) の __name__ が 'types.UnionType'、__args__／__parameters__ 属性が未確定 | engine.js：eqVal に順序不感の集合等価（typing 合併との相互比較含む）、構築時の重複排除＋単一要素への崩壊＋None の NoneType 取り込み、repr の NoneType→'None'、isinstanceCheck の UnionType 分岐、type() の UnionType 返却、属性 __args__／__parameters__ の接続。typing 側：genericAliasDef.eq の集合等価＋aliasHash の順序不感化 |
| F-G | pstats.SortKey（実物は enum.StrEnum）の手書き定義が StrEnum 意味論を欠く：str が repr 形式、文字列との等価が False、辞書キーの互換なし、不正な値の生成が無言で通過 | str＝値を追加、eq は文字列とも比較、hash を文字列と同じ ID 空間へ、construct はメンバ値のみ受理し他は ValueError。impl-advanced-debugtools.js |
| F-H | optparse.Option の定数5件（ACTIONS／STORE_ACTIONS／TYPED_ACTIONS／ALWAYS_TYPED_ACTIONS／TYPES）がリスト（実物はタプル。ACTIONS は要素順も相違） | 実物の順序のタプルへ是正。impl-advanced-optparse.js |
| F-I | typing コレクションエイリアスの添字形の呼び出し（Deque[int]() 等）が一律 TypeError（実物は元のクラスへ委譲。定数スイープのゼロ引数探査で発見） | genericAliasDef.call で collections 具象クラス（abc を除く）へのエイリアスは元のクラスへ委譲。impl-advanced-typing.js |
| F-J | doctest.TestResults.skipped：3.13 追加の属性（gh-108794）を、モデル対象 3.12.3 に実在するかのように項目（対応・開示なし）と実装（repr／eq／hash に混入する幻のフィールド）が扱っていた。F-12 の namedtuple 親ガードで検出 | 項目を未対応へ反転し項目固有の理由文（3.13 追加・namedtuple のフィールドは failed／attempted のみ）を記載。実装から skipped フィールドを除去し、_fields を実物どおり追加。impl-advanced-doctest.js／reference-advanced-doctest.js |

## F-02（Python）の変動

- 総数 11,125（不変）／対応 4,930 → **4,929**／未対応 5,995 → **5,996**／未検証 200（不変）。
- 変動は F-J の1件のみ（doctest.TestResults.skipped の対応→未対応）。
項目の追加・削除はない。他の修正は全て既存項目の値・挙動の是正で件数を動かさない。
- 件数ピンの追随：tests/muse-conv-r5-pyref.test.js（値＋履歴コメント）、
tests/muse-exp3-integration40.test.js、tests/muse-exp3-y4.test.js（値＋履歴コメント追記）。

## 観察（欠陥としない）と申し送り

- 表示規約家族（値は正しい）：型値の表示「組み込み関数 list」等、tuple[int,...] の
'...' 表示、関数オブジェクトの repr、re フラグの整数表示（値は一致）、
singledispatch／clock_info の戻り値型名。
- クラス値同士の `is` はエンジン全体で未確定（int is int も未確定）のため、
(int | int) is int も未確定。崩壊自体は成立している（値は int そのもの）。
union 値の hash() も未確定のまま（dictKeyId は順序不感で辞書キーは一貫）。
- 引数検証の緩さ家族（第4試行観察12の存続）：変異・ゼロ引数探査で logging／
gettext／unittest デコレータ等に同型を確認。戻り値は未確定か型妥当な値で、
具体的な誤値は出ない。
- 未対応クラスの属性アクセスが名前つき停止でなく AttributeError になる表面
（symtable.Symbol、tarfile.TarFile.open ほか）：項目の正直さには影響しない
化粧的差異として記録。
- quit／exit の例文：実機は SystemExit、アプリは NameError（終了系の意味論は
エンジン未モデル）。例外分類の粒度として記録。
- hashlib.blake2 定数群（8件）はアプリで未確定表示（実物は具体値）。
未確定≠誤値として観察。
- configparser.ConfigParser.BOOLEAN_STATES は辞書の表示順のみ相違（内容は一致）。
- typing.Generic 基底（class Box(Generic[T])）はエンジンのクラス機構の範囲で
名前つき停止——PY-ENGINE 領域として統合側へ申し送る（本レーンでは扱わない）。
- typing コレクションエイリアスの bare 形（typing.Deque() 等、添字なし）は
モジュール属性の呼び出し機構の領域で TypeError のまま——F-I の申し送り分。
- DocTestRunner.tries 等の caution 汎用文言、calendar.HTMLCalendar.formatweekday の
項目なし（未収載名の不在規約の家族）は第4試行からの記録どおり。

## ゲート実測

（フルスイート結果を記入）

## 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| F-01 例文照合 | 全 6,697 例文をアプリ／実 CPython 3.12.3 で実行し機械突合。非一致は全件裁定（本文タスク4）。新規欠陥は F-A〜F-J の発見経路の一部 |
| F-02 件数再導出 | countByStatus で再導出：11,125＝4,929／5,996／200。バッチ47値との差は F-J の1件で全説明可能 |
| F-03 用語集照合 | Python 範囲外（用語集は CATALOG／DOCS レーン担当）。本レーンでは項目文面の範囲で確認 |
| F-04 文面真実性 | C-11 是正 115 件＋反転項目＋独立登録項目の説明・caution を実機挙動と照合。F-D／F-E の回帰と F-J の開示欠落を検出 |
| F-12 実在スイープ | 対応 4,929 件を実 CPython で解決。namedtuple 親ガード（新規観点）を追加し真の不在 0 を確認。不在 599 件は既知バケットに全分類 |
| C-11 逆照合（実装→実在） | バッチ47裁定の検証として実施：是正 96 件の表面を実機で再照合し、過剰委譲（F-D）と過剰除去（F-E）の回帰2件を検出 |
| C-14 状態漏れ | 例文 200 件の2回実行スイープで確認。新規の状態漏れなし |
| 定数掃引（第4試行の角度の再実行） | 大文字定数 989 件を実機と照合。F-G／F-H を検出。版開示つき定数は全て開示ありと確認 |
| 変異スイープ（新規演算子） | 例文 420 件に新規演算子4種（空文字列／和文／負数／空リスト）を適用した 890 件を照合。新規欠陥なし |
| アリティ探査（新規観点） | バッチ47変更モジュール群の関数 166 件にゼロ引数呼び出し。F-I を検出。残りは緩さ家族 |
| D-05 到達性 | 統合カタログの重複名 0 件、空の説明 0 件を機械確認 |
| J-01／X-01 機械走査 | 項目テキストと reference ファイルの U+FFFD 0 件。HTML 風パターンは html.parser 項目の正当な例文のみ |
| A-01 ダンダ属性表面 | __parameters__／__metadata__／__origin__／_fields 等のダンダ表面を系統的に探査し F-A／F-C／F-J を検出 |
| 保持確認（過去裁定） | 第4試行の是正5家族＋保持バッテリーを新ビルドで再実行し全保持（PEP 585 周辺の新規欠陥は別途 F-A／F-B／F-F として処理） |
| ブラウザ実機（BROWSER 系） | 本レーン対象外（サブエージェントにブラウザ権限なし）。BROWSER レーンが担当し、未実施分はそちらの台帳に委ねる |
| 実機・スクリーンリーダー・印刷 | 対象外（カタログ全体の既宣言どおり、代替手段つきで対象外） |
