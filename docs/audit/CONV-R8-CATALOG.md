# 収束判定ラウンド第7試行 CATALOG レーン報告書

土台：修正バッチ49ビルド（4f2e237）。担当範囲：カタログ整合（C-11／C-12 のカタログ面、F-01／F-02／F-03／F-04、D-05／D-06 の到達性）＋バッチ49変更面（PY-REF 版ゲート反転・Fix A〜G、PY-ENGINE 是正、peek 調停）のカタログ面確認＋申し送り RG-803（minidom 参照表面）の現状再確認。

## 判定

**新規の実質的欠陥 2 件を発見し、自ツリーで修正済みである。したがって本レーンは「新規の実質的欠陥ゼロ」を宣言しない。**

1. **ast ノードクラスのクラス既定値 None の虚偽不在主張**（§2）：実 CPython 3.12.3 ではクラス既定値 None を持つ属性（任意フィールド＋end_lineno／end_col_offset）が、クラス参照でも未設定インスタンスでも None を返すところ、本アプリは type_comment（第6試行 PY-REF 是正）以外の全てで「属性がありません」という AttributeError で停止していた。155 組（クラス×属性）のうち是正済みの type_comment 8 組を除く **147 組**が該当し、全数実測の表に基づいて一般化是正した。
2. **minidom の Document.ownerDocument が文書自身を返す誤値**（§3）：実物では None。所有文書への自己参照をそのまま返していた。クラス参照（Node.ownerDocument）も実物は None のところ不在を主張していた。いずれも同一ゲッターの局所是正で実物一致させた。

加えて、**C-11 逆照合の存在オラクル自体の方法論的欠陥**（§1）を発見・是正した。従来の実在判定は「属性値が None ＝ 不在」と誤判定しており、過去ラウンドの res_notreal／stop_notreal 分類に artifact が混入していた。是正済みオラクルでの再実行では **res_notreal は 19 件（全て裁定済み家族、前提を本ビルドで再検証済み）、新規の存在捏造は 0 件**である。

## §1 C-11 逆照合の再実行と存在オラクルの是正

第4〜第6試行と同一手法（第2方向プローブ 2,447 名 × 実 CPython 3.12.3 の実在判定との突合）で再実行した。途中で分類の異常に気づき、切り分けの結果、欠陥はアプリではなく測定側にあると確定した。

- **未是正オラクルでの見かけ**：probed 2,447 ＝ res_real 1,288 ＋ res_notreal 26 ＋ stop_real 329 ＋ stop_notreal 797 ＋ skip 7。res_notreal の「新規」3 件は `ast.AsyncFor.type_comment`、`ast.AsyncFunctionDef.type_comment`、`ast.AsyncWith.type_comment`。
- **切り分け**：実 CPython 3.12.3 では、この 3 件を含む 6 クラス全ての type_comment が**クラス属性として実在し、値は None**（hasattr で実測）。アプリが解決するのは第6試行 PY-REF 是正 Fix G で実物に追いついた正しい挙動である。一方、列挙側 `c11-enum.py` の `resolve()` は取得した属性値そのものを返し、`noneReal` を `obj is not None` で判定していたため、**値が None の実在属性を全て「不在」と誤判定**していた。
- **オラクル是正**（scratch 内の測定基盤のみ。製品コードではない）：哨兵オブジェクトで存在と値を分離した。是正後の実在判定は 155 名で反転した（内訳：解決する側 154 名＝ast クラス既定値 147＋csv escapechar 3＋string.Template.braceidpattern 1＋type_comment 非同期 3、停止する側 1 名＝xml.dom.minidom.Node.ownerDocument）。
- **是正済みオラクルでの最終値**（§2 是正前ビルド）：probed 2,447 ＝ res_real 1,295 ＋ **res_notreal 19** ＋ stop_real 477 ＋ stop_notreal 649 ＋ skip 7。
- **従来の res_notreal 23 件の訂正**：うち 4 件（`csv.excel.escapechar`、`csv.excel_tab.escapechar`、`csv.unix_dialect.escapechar`、`string.Template.braceidpattern`）は実は実在（値 None）であり、「維持」とされてきた分類はオラクルの artifact だった。アプリ側の値も実測した：escapechar 3 件はアプリも None で**完全一致**。braceidpattern はアプリが未確定表示（実物は None 確定）で、具体性が不揃いだが未確定は捏造ではないため観察として記録する（§7）。
- **残る res_notreal 19 件**は全て裁定済み家族（ast TemplateStr／Interpolation の _fields／_attributes 4 件、configparser.SectionProxy の委譲メソッド 3 件、functools._lru_cache_wrapper.cache_parameters 1 件、pathlib PosixPath の copy 家族 4 件、queue の shutdown 2 件、shlex.shlex.posix 1 件、minidom Node の種別ゲート 4 件）。probe-kept を本ビルドで再実行し、前提（pathlib は 3.14 不在理由つき未対応、queue shutdown は項目＋3.13 開示で実行可能、TemplateStr／Interpolation は 3.14 開示つき対応、minidom の呼び出し面は実物一致、peek は全表面 AttributeError）を全件再確認した。
- res_real の橋渡し：第6試行 1,270（旧オラクル）→ 是正後 1,295。内訳は urllib 結果クラスの _fields／_make／_replace 18 件（PY-REF Fix E の正当な追加で、全件解決し実在）、type_comment 非同期 3 件、artifact 再分類 4 件で全て説明できる。
- 「解決され実在するが項目が無い」母集団は §2 是正後に 1,442 名（§2 参照）。台帳 RG-754／RG-769 の方針どおり項目は作らない。

## §2 ast ノードクラスのクラス既定値 None（発見・修正）

- **実態**：実 CPython 3.12.3 で全 ast ノードクラスを全数実測すると、クラス既定値 None を持つ属性は 70 クラス・163 件ある。構成は (a) 任意フィールド（AnnAssign.value、Assert.msg、FunctionDef／AsyncFunctionDef.returns、Constant.kind、ExceptHandler.type／name、Raise.exc／cause、Return.value、Slice.lower／upper／step、Yield.value、alias.asname、arg.annotation、arguments.vararg／kwarg、keyword.arg、match_case.guard、withitem.optional_vars、MatchAs.pattern／name、MatchMapping.rest、MatchStar.name、TypeVar.bound、FormattedValue.format_spec、ImportFrom.module／level、type_comment 8 クラス）と (b) end_lineno／end_col_offset（既定値を持つ 59 クラスのみ。lineno／col_offset に既定値は無く、Match 系・TypeVar 等は _attributes を持っても既定値を持たない）。
- **アプリの状態**：type_comment は Fix G で特例是正されていたが、それ以外はクラス参照・未設定インスタンスの両面で「クラス／オブジェクトには属性がありません」と停止していた。実在する属性の不在を主張する虚偽原因停止であり、F-01 の欠陥類型に該当する。従来は存在オラクルの誤判定で stop_notreal に隠れており、第6試行までの照合では検出できなかった。是正済みオラクルで stop_real として顕在化した 147 件（ast 分）が本欠陥のクラス表面の全数である（minidom Node.ownerDocument の 1 件は §3）。
- **修正**（js/types/python/impl-advanced-ast.js）：実測表を `NONE_DEFAULT_FIELDS`（27 クラス・37 フィールド）と `END_DEFAULT_CLASSES`（59 クラス）として実装し、(1) インスタンスのフィールドゲッター、(2) 位置属性ゲッター（end_* のみ）、(3) classAttrs の 3 経路で、未設定時に NONE を返すよう一般化した。type_comment の特例はこの表へ統合した（挙動は不変）。Constant.kind の構築時特例は従来どおり保持。
- **検証**：専用プローブで正負両対照を実測——是正対象の全代表（クラス参照 15 件＋インスタンス未設定 5 件）が None を返し、対照（BinOp.lineno／col_offset、MatchAs.end_lineno、TypeVar.end_lineno、FunctionDef.type_params のクラス参照、MatchAs インスタンスの end_lineno）は実物どおり AttributeError のまま。設定済みの値が既定値に優先することも確認。第2方向プローブの再実行で stop_real 477 → 330、res_real 1,295 → 1,442（移動は正確に 147 件）、**res_notreal は 19 件で不変・新規 0**。回帰テスト 24 件（§ゲート）。F-01 スイープでは ast 例文への波及差分は 0 件だった。

## §3 minidom の ownerDocument（発見・修正）と RG-803 の再確認

- **発見の経緯**：§1 の橋渡しで残った停止側 1 件 `xml.dom.minidom.Node.ownerDocument` を追跡した。実 CPython 3.12.3 では Node.ownerDocument はクラス属性として実在し None。アプリはクラス参照で不在を主張していた。さらにインスタンス面では、parseString で得た **Document の ownerDocument が文書自身を返していた**（実物は None）。原因は buildDoc が文書データの doc 参照に文書自身を入れ、ゲッターが無条件にそれを返していたこと。Element の ownerDocument が文書を返すのは実物どおりで正しい。
- **修正**（js/types/python/impl-advanced-xml-dom-minidom.js）：ゲッターを文書種別では NONE を返すよう是正し、クラス参照用に classAttrs へ ownerDocument → NONE を追加した（インスタンス解決は attrs が先に効くため影響しないことをエンジンの解決順で確認済み）。回帰テスト 3 件。是正後：クラス参照 None、Document.ownerDocument None、Element.ownerDocument is 文書 = True、の全てが実物一致。
- **RG-803 の現状再確認**：Document インスタンスの裸参照 `d.getAttribute` は本ビルドでもアプリでは解決する（「（組み込みメソッド getAttribute）」）一方、呼び出し面は実物どおり AttributeError。**統合裁定で台帳残件として保持された状態は現状維持**であり、本レーンの §3 是正はその残件（参照時の種別ゲート）には触れていない。なお Document.createElement の不在など、単一 Node プロファイルに由来する他の表面も同根のモデル規約として、RG-803 の裁定材料に委ねる。

## §4 F-02 件数再導出と第2・第3方向

- counts.mjs を本ビルドで実行：高度モード（17 種別の合成）**合計 30,177 ＝ 対応 11,878 ／ 未対応 18,067 ／ 未検証 232**、other 0、merge problems 0、load failed 0。バッチ49の台帳値（期待値）と誤差 0。Python：**11,125 ＝ 4,914 ／ 6,011 ／ 200**（期待値どおり）。簡易モード合計：1,544 ＝ 1,448 ／ 96 ／ 0。
- 第2方向（実装 → 項目、f02-dir2-python）：実装登録 7,570 名のうち項目と完全一致 5,102 名、到達可能 21 名、項目なし 2,447 名（§1 のプローブ母集団）。第6試行（7,567／5,117／21／2,429）との差分は全件説明できる：版ゲート反転 15 件の登録除去（exact −15）、urllib の _fields／_make／_replace 追加 18 件（none 側へ）、peek 調停による再登録 1 件（none 側、挙動は全表面 AttributeError で §1 のとおり）、IPv4Interface.ipv6_mapped の除去 1 件（実 3.12.3 でも不在を実測。Address 側の反転と同根で正当）。
- 第3方向（テンプレート・用語集 → 項目、f02-dir3）：テンプレート 314 件、T1 照合 1,389 件の不一致 38 件は全て scan が返すキーワード・演算子・変数名で、**第6試行と集合同一**。T2（宣言 refs → 項目）1,400 件は不一致 0。用語集 G1／G2 は不一致 0（469 エントリ）。
- 到達性（f02-reach）：全 31,584 項目（種別 × モードの延べ）をアプリ検索述語で照合し、unreachable は own／A／B／C の全分類で **0**（第6試行と同値）。

## §5 F-01 例文スイープ（全種別 × 両モード、全 31,721 件）

- 実施：全 17 種別 × 両モードの全項目の example を simulate で実行（総行数 31,721 ＝ 高度 30,177 ＋ 簡易 1,544 で F-02 と算術一致）。g1（Python）の掃引は基盤側の都合で 75 分で SIGTERM 終了したが、行数ベース再開で欠落・重複なく完走させた（§8）。
- expected との不一致（正常終了した例文に限る全数照合）：**`input` の 1 項目のみ**（python／cloudformation の両モード、計 4 レコード）。第2試行以来の既知観察（expMis、未確定表示のモデル帰結）で、捏造値ではない。
- 対応項目の例文がエラーで停止した件数は種別ごとに第6試行と**完全一致**（cpp 188、javascript 264、imagej 141、python 157、autohotkey 32、powershell 8、r 1）。hostThrow は全種別 0、truncated は全種別 0。
- **第6試行スイープとの全件差分は 16 件で、全件を裁定した**（scratch-conv/out/sweep-diff-r8.log）：
  - python-advanced 15 件：版ゲート家族 R7-V の反転そのもの（math.fma／fmax／fmin／signbit／isnormal／issubnormal、base64.z85encode／z85decode、fnmatch.filterfalse、glob.translate、ipaddress.IPv4Address.ipv6_mapped、re.prefixmatch／re.Pattern.prefixmatch、xml.is_valid_name／is_valid_text が対応 → 未対応へ）。全てバッチ49の設計どおり。
  - r-advanced 1 件：`..2dge` が runtime → 名前指し停止（stopU）へ。バッチ49 R-JS 是正 (A)（ドット名の字句受理）により、先頭ドット名が字句段階で落ちなくなった改善で、第6試行の R 差分 109 件と同根。
  - §2 の ast 是正による例文差分は 0 件（例文は未設定のクラス既定値を読まないため。波及なしを全数で確認）。

## §6 F-04 文面 × 状態の整合（textcheck、全 31,721 件の文面走査）

- reasonMissing（未対応なのに理由文が見当たらない）：**0 件**。
- F6 型（対応なのに停止を主張する caution）：42 件。全件が部分対応の範囲限定開示（第6試行と同一）。
- reverse（未対応なのに実行可を主張する caution）：7 件。全て VBA の参照専用家族で、両事実を開示する既知家族（第6試行と同一）。
- 未検証理由の全件ダンプは 232 件で、F-02 の未検証数と一致。

## §7 観察（新規欠陥とは数えない。統合への申し送り）

- **string.Template.braceidpattern の具体性**：実 CPython 3.12.3 ではクラス既定値 None が確定するが、アプリは「実行時に決まる：属性「braceidpattern」の値」という未確定表示を返す。存在自体は実在どおり解決しており、誤った具体値の捏造ではない（未確定表示のモデル帰結。csv escapechar や ast type_comment が None を具体的に返すのと不揃いではある）。§1 で res_notreal から外れたことに伴い、分類の訂正とあわせて記録する。
- **minidom の単一 Node プロファイル表面**：tagName／documentElement 等の種別ゲートされていない単純属性や、未実装の parentNode 等は、RG-803 で裁定された共有プロファイルのモデル規約の範囲であり、本レーンでは §3 の誤値 1 件のみを是正した。残りは同裁定の材料として保持する。

## §8 環境障害の記録

- F-01 スイープの g1 グループ（Python）は、バックグラウンド実行が 75 分で SIGTERM 終了した（python-advanced 10,800／11,125 件時点）。行数ベースで再開する従来のラッパーで残り 325 件を完走させ、最終行数は counts 由来の期待値と全件一致（31,721）させた。データの欠落・重複はない。
- 本ラウンドは他レーンとの CPU 競合が強く、全工程が通常より低速だった。フルスイートの fail 9 件の切り分けは §ゲートのとおり（パス上限系は 10 秒の時間枠に当たり、土台ツリーの対照実行でも同一に失敗）。

## ゲート

- 新規回帰テスト tests/conv-r8-catalog.test.js：**27/27 合格**（ast クラス既定値 24 件＋minidom ownerDocument 3 件）。第6試行分 tests/conv-r7-catalog.test.js（6 件）も保持。
- 関連既存テスト：B7 群＋PY-REF／CATALOG 関連（muse-adv-b7-*、muse-conv-r6-pyref、muse-conv-r7-pyref、conv-r6-catalog、fix-python-flow）**1,490/1,490 合格**、minidom 関連（muse-adv-b7-g10／g12）**81/81 合格**（いずれも TZ=Asia/Tokyo）。
- フルスイート（自ツリー、TZ=UTC）：**9,074 件中 pass 9,064／fail 9／skip 1**（skip は RG-684 の既知 1 件）。fail 9 件は全て本レーンの変更モジュール（Python の ast／minidom）の外にあり、切り分けを全件実施した：7 件（パス上限系 3 件、x3 deque、y3 stdio、R25-N4、B4S 非心カイ二乗）は自ツリーでの個別再実行で合格し、残り 2 件（cmd／powershell のパス上限、各 10.0 秒で時間枠に当たる）は**無変更の土台ツリー（4f2e237）でも同時期に同一に失敗**することを対照実行で確認した。22 レーン並行の CPU 競合下での壁時計フレークであり、本レーンの変更による回帰ではない。なお本スイート実行は最終の回帰テスト 3 件（minidom 分）の追加前に開始したため総数は 9,074 で、最終ツリーの総数は 9,077 件相当（追加 3 件は上記の対象実行 27/27 で検証済み）。JST でのフルスイート完走は統合ゲートに委ねる（対象テスト群は JST で実施済み）。

## 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| C-11 公式カタログ完全性 | 逆照合をバッチ49ビルドで再実行（第2方向プローブ 2,447 名 × 実 CPython 3.12.3 列挙）。途中で存在オラクルの方法論的欠陥（値 None ＝ 不在の誤判定）を発見し哨兵方式へ是正。是正後の res_notreal は 19 件で全て裁定済み家族（前提を probe-kept で再検証）、新規の存在捏造は 0。従来の 23 件中 4 件は artifact だったことを訂正（§1） |
| C-12 宣言と振る舞いのマトリクス | F-01 スイープ 31,721 件＋dir2 プローブ＋probe-kept で宣言と実挙動を全数照合。新規の食い違いは ast クラス既定値の虚偽不在主張（§2）と minidom ownerDocument の誤値（§3）で、いずれも修正済み。第6試行との差分 16 件は全件裁定（§5） |
| F-01 関数挙動の全数検証 | 全種別 × 両モードの全項目例文を実行し expected と全数照合。不一致は input の既知観察のみ。エラー停止件数は種別ごとに第6試行と完全一致し、全件が断片前提への正直な停止か実物一致のエラー（§5）。ケース分類の体系バッテリーは各種別レーンと分担し、本レーンはカタログ例文の全数実行を担った |
| F-02 リファレンス完全性 | 3方向照合：仕様 → 項目は C-11／母集団で、実装 → 項目は dir2（Python 実装登録 7,570 名。差分の内訳は全件説明可能、§4）、テンプレート・用語集 → 項目は dir3（T2／G 不一致 0、T1 は scan 表面のみで集合同一）。件数再導出は独自実行で誤差 0（§4） |
| F-03 用語集の正確性・完全性 | dir3 の G1／G2 で同一用語の定義併存 0・欠落 0 を確認（469 エントリ）。定義文そのものの一次情報照合は DOCS レーンの担当範囲との分担で、本レーンは構造整合まで |
| F-04 リファレンス文面の正確性 | textcheck で全項目の文面 × 状態整合を走査（理由なし 0、F6 型 42 件は範囲限定開示、reverse 7 件は開示済み家族）。例文の期待出力の正しさは F-01 と対で照合（§5、§6） |
| D-05 検索の正確性 | F-02 の到達性定義（アプリ検索述語そのものによる名前解決）で全 31,584 項目を照合し、到達不能 0（§4） |
| D-06 リンク・チップ・リファレンス連携 完全性 | 到達可能性の機械照合は D-05 と同一証拠で実施（unreachable 0）。チップ未解決名の RG-653 家族は XDATA レーンの台帳どおりで、本レーンでは再測のみ |
| バッチ49変更面の波及確認 | 版ゲート反転 15 件は F-01 差分と F-02 分布の両方で設計どおりに現れることを全数確認。peek 調停の最終状態は probe-kept で全表面 AttributeError を再確認。PY-ENGINE 是正（Generic／weakref／O-3）のカタログ面への波及は件数・到達性に現れず、例文差分も 0（§4、§5） |
| A 群（意味論・実物照合）／B 群（構文・パーサ）／C-01〜C-10、C-13〜C-16／D-01〜D-04、D-07〜D-17／E 群／T-01／M-01／J-01／A-01／P-01／S-01／N-01／X-01 | 対象外：各種別レーン・XSEM・XPARSE・XPATH・BROWSER・XDATA・STORAGE・XPLAT・DOCS の担当範囲。本レーンの範囲はカタログ整合に限る |
| 実デバイス／スクリーンリーダー／印刷 | 対象外（角度カタログ全体の既宣言どおり、代替手段つきで対象外） |

## 成果物

- 修正：js/types/python/impl-advanced-ast.js（ast ノードクラスのクラス既定値 None の一般化）、js/types/python/impl-advanced-xml-dom-minidom.js（Document.ownerDocument の誤値是正＋Node.ownerDocument のクラス既定値）
- 回帰テスト：tests/conv-r8-catalog.test.js（27 件）
- 本報告書：docs/audit/CONV-R8-CATALOG.md
- 証拠一式：scratch-conv/out/（コミット対象外。スイープ jsonl 全 34 組合せ、C-11 クロスタブ（オラクル是正前後・§2 是正後）、F-02 各方向、textcheck、スイープ差分、プローブ群、スイートログ）
- 測定基盤の是正：scratch-conv/c11-enum.py の存在判定（哨兵方式）。**次回以降の C-11 照合は是正済みオラクルを使うこと**（従来値との比較では res_real／stop_real の橋渡しが必要）。
- 共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）には触れていない。precache 再生成なし。GitHub 書き込みコール数：0 件。
