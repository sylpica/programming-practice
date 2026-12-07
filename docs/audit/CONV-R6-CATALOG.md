# 収束判定ラウンド第5試行 CATALOG レーン報告書

土台：修正バッチ47ビルド（65f4ec1）。担当範囲：カタログ整合（C-11／C-12 のカタログ面、F-01／F-02／F-03／F-04、D-05／D-06 の到達性）。
経緯：前任エージェントが作業途中で中断したため、フィニッシャーが引き継いだ。前任の証拠（scratch-conv/out/ 一式）は完走分を全件読み解いて引き継ぎ、未完走だった F-01 例文スイープの残り（python advanced 残り1,125件＋r／c／cpp／csharp／javascript／cmd／powershell／pseudo／powerautomatecloud の両モード）を前任のドライバ（drive.sh、行数ベースの再開方式）で完走させた。前任の発見・修正（unittest getDescription）は現物検証のうえ本レーンの修正として引き継ぐ。

## 判定

**新規の実質的欠陥 1 件（バッチ47の統合裁定 C-11 が生んだ回帰）を発見し、自ツリーで修正済みである。したがって本レーンは「新規の実質的欠陥ゼロ」を宣言しない。**

- 欠陥：`unittest.TextTestResult.getDescription` の喪失。バッチ47で TestResult 側から除去した際、TextTestResult 側への移設が漏れ、実 CPython 3.12.3 に実在する属性が虚偽の AttributeError で停止していた。TextTestResultDef にのみ復元し、回帰テスト3件で固定した（§2）。
- 別途、C-11 再照合で `tempfile.SpooledTemporaryFile.peek` のロールオーバー後の過剰委譲（バッチ47是正の残存）を確認した。これは PY-REF レーンが本試行で実測し F-D として是正済みのため、本レーンでは同一箇所の二重修正を作らず、統合への申し送りとする（§4）。
- 上記以外に新たな実在捏造・不在・件数ずれ・文面の虚偽は検出されなかった（C-11 の fresh は 0 件、F-02 再導出は誤差 0、F-01 の expected 不一致は既知観察 1 項目のみ）。

## §1 C-11 逆照合の再実行（バッチ47裁定の新ビルドでの帰趨）

第4試行と同一手法（第2方向プローブ 2,427 名 × 実 CPython 3.12.3 の実在列挙との突合、scratch-conv/out/c11-crosstab.json）。

- 内訳：probed 2,427 ＝ res_real 1,268 ＋ res_notreal 24 ＋ stop_real 329 ＋ stop_notreal 799 ＋ skip 7（skip は名前形式上プローブ不能な 7 名で不変）。
- **res_notreal は 115 → 24 件に減少し、新規（第4試行リストに無い名前）は 0 件**。24 件の内訳は全件裁定済み：
  - **91 件**：バッチ47の是正（実装登録の除去・項目の未対応反転）により解決しなくなり、リストから消滅した。
  - **維持 19 件**：バッチ47の維持裁定のままで、フィニッシャーが実 CPython 3.12.3 で前提を再検証した。string.Template.braceidpattern と csv の excel／excel_tab／unix_dialect の escapechar はクラスレベルで実在（値 None）。configparser.SectionProxy の getint／getfloat／getboolean はクラスには無いがインスタンス委譲で実在（実測：getint→42、getfloat→1.5、getboolean→True）。shlex.shlex.posix と functools._lru_cache_wrapper.cache_parameters はインスタンス属性として実在（実測）。ast の TemplateStr／Interpolation の _fields／_attributes 計4件は、クラス項目が対応で「3.14 以降で追加されたノード」の開示 caution つき（項目を実測確認）。pathlib の copy 家族4件（PosixPath 綴りで検出）は項目が未対応で不在理由（3.14 以降の追加）を明記し、呼び出すと理由つきの名前指し停止になることを実測確認。queue の LifoQueue.shutdown／PriorityQueue.shutdown は、queue.Queue.shutdown の項目が対応で 3.13 追加の開示 caution を明記する家族モデリング（実測で両クラスとも実行可能）。
  - **インスタンスレベル是正済み 5 件**：xml.dom.minidom.Node の getAttribute／setAttribute／hasAttribute／getElementsByTagName 計4件は、バッチ47の種別ゲート化によりクラスレベルのプローブには残るが、インスタンスレベルでは実物どおりの挙動をフィニッシャーが実測確認した（Document の getAttribute → AttributeError「'Document' object has no attribute」、Element の getAttribute は動作、Document の getElementsByTagName は動作）。残る 1 件は tempfile peek（§4）。
- **res_real は 1,269 → 1,268 で、差分は `unittest.TextTestResult.getDescription` の 1 件のみ**（機械差分で特定）。これが §2 の回帰そのものであり、前任はこの差分から回帰を特定した。stop_real の 328 → 329 も同 1 件の移動で説明がつく。修正後の現行ツリーでは getDescription が再び解決する（回帰テストで確認済み）ため、統合ビルドでは res_real は 1,269 に戻る見込み。
- 「解決され実在するが項目が無い」母集団は 1,268 名（getDescription を除く）で、バッチ47で台帳 RG-754／RG-769 に母集団として記録済みの方針どおり、本レーンでも項目は作らない。

## §2 unittest getDescription 回帰（発見・修正）

- 実態：実 CPython 3.12.3 では `unittest/runner.py` の TextTestResult が getDescription を定義し、基底の TestResult には存在しない。バッチ47の統合裁定 (A) は「TestResult.getDescription を除去」したが、当時の TextTestResultDef は `{ ...TestResultDef.methods }` の spread で構成されていたため、除去が TextTestResult 側にも波及し、実在する属性まで消えた。
- 修正（js/types/python/impl-advanced-unittest.js）：TextTestResultDef を独立した定義に展開し、getDescription を TextTestResult 側にのみ復元した。戻り値は str(test)。本モデルの TestCase.shortDescription は常に None のため、実物の分岐（doc の第一行があれば併記、無ければ str(test)）のうち str(test) 分岐が実物一致になる。TestResult 側は引き続き AttributeError で、バッチ47是正の保持も同時に固定した。根拠コメントを実装内に記載。
- 検証：新規回帰テスト tests/conv-r6-catalog.test.js **3/3 合格**（クラス参照で解決すること、TestResult 側は AttributeError のままであること、インスタンスの getDescription が str(test) と一致すること）。関連する既存テスト群（muse-adv-b7-g12／muse-adv-b7-r6／muse-conv-r3-pyref／muse-exp2-x1／muse-conv-r2-integration44）**108/108 合格**（いずれもフィニッシャー実行、TZ=Asia/Tokyo）。
- なお PY-REF レーンも本試行で同一欠陥を独立に発見し F-E として同型の修正をしている。統合側で重複排除されたい（本ツリーの修正を正とする）。

## §3 F-02 件数再導出（フィニッシャー独自実行）

counts.mjs をフィニッシャーが再実行し、前任の counts.jsonl と**バイト単位で一致**した。

- 高度モード（17 種別の合成）：**合計 30,177 ＝ 対応 11,894 ／ 未対応 18,051 ／ 未検証 232**、other 0、merge problems 0、load failed 0。バッチ47の台帳値と誤差 0。
- Python：**11,125 ＝ 4,930 ／ 5,995 ／ 200**（期待値どおり）。
- 簡易モード合計：1,544 ＝ 1,448 ／ 96 ／ 0。
- §2 の修正は実装登録のみの変更で、項目数・状態は動かさない（再導出値が台帳値と一致することで確認）。

## §4 tempfile.SpooledTemporaryFile.peek の裁定（統合への申し送り）

- 現行ツリーでの実測：ロールオーバー前は AttributeError（正）。ロールオーバー後は基底ファイルへ委譲し `b''` を返す。
- 実 CPython 3.12.3 では SpooledTemporaryFile は両状態とも peek を公開しない（基底の _BufferedRandom は持つが、ラッパーは公開しない）。これは PY-REF レーンが本試行で実測・裁定した F-D と同一件で、同レーンは両状態とも AttributeError へ是正済み（impl-advanced-vfs.js）。
- したがってバッチ47の是正（前＝AttributeError／後＝実ファイルへ委譲）は後半が過剰委譲として残存する。本レーンでは同一ファイル同一箇所への二重修正（統合時のコンフリクト源）を作らず、**統合では PY-REF の F-D 是正を採用すること**を申し送る。採用後、peek は res_notreal から消える見込み。peek には項目が無いため F-02 件数への影響はない。

## §5 F-01 例文スイープ（全種別 × 両モード、全 31,721 件）

- 実施：全 17 種別 × 両モードの全項目の example を simulate で実行（scratch-conv/out/ の種別別 jsonl、総行数 31,721 ＝ 高度 30,177 ＋ 簡易 1,544 で F-02 と算術一致）。前任が python advanced の 10,000 件目までで中断し、フィニッシャーが残り全種別を完走させた。ドライバの .err は全て 0 バイト。
- expected との不一致（正常終了した例文に限る全数照合）：全種別を通じて **`input` の 1 項目のみ**（python／cloudformation の両モードに同一件）。input() の戻り値が未確定表示（「実行時に決まる」）になるモデル帰結で、第2試行以来の既知観察（expMis）であり、捏造値ではない。
- 対応項目の例文がエラーで停止した件は種別ごとに全件分類した。件数は第4試行と完全一致（cpp 188、javascript 264、imagej 141、python 157、autohotkey 32、powershell 8、r 1）で、新規の悪化はない。全件が次のいずれかだった：
  - 断片例文の前提条件への正直な停止：未代入変数の参照（ImageJ の Array.\*、C++ の std::advance 等の `v`／`it`、AHK の断片）、ROI／オーバーレイ／プロット／結果表の不在（ImageJ）、モデル状態の不在（PowerShell の場所スタック・変数への名前指し停止）。
  - 実物でも同じエラーになる例文：Python の 157 件は AttributeError 121／TypeError 27／OSError 6／NotImplementedError 2／NameError 1 で、未対応を名乗る虚偽原因は 0 件。代表例を実 CPython 3.12.3 で照合した（ast.BinOp._field_types は実物にも不在、email.message.EmailMessage.defects はインスタンス専用でクラス参照は実物も AttributeError、os.lseek は実物も OSError）。
  - 例文自体がエラーを起こすデモ（UI.Vision ThrowError、Power Apps Error、R の stop の反復上限到達 1 件を含む）。
- 未対応項目の例文が出力を伴って終わる件（python で 230 件等）は、全件が「未対応／未検証の未確定マーカーを値として表示する」か「モジュール項目の例文が対応済みの構成要素だけを使う」もので、具体的な誤値の捏造は 0 件（expected との一致も確認）。

## §6 F-02 第2・第3方向と到達性、F-03

- 第2方向（実装 → 項目、f02-dir2-python）：Python の実装登録 7,566 名のうち項目と完全一致 5,118 名、束ね・到達可能 21 名、項目なしは第4試行から台帳記録済みの母集団と同性質。呼び出しプローブ（py-callprobe、784 件）の EXECUTED-impl-error 265 件は全て 0 引数呼び出しに対する引数個数 TypeError で、引数検証が働いている証跡だった。absent-name 13 件は全件が未対応項目として実在を確認した（漏れではない）。py-refprobe では未対応 5,995 名が全件停止した（宣言どおりの名前解決）。
- 第3方向（テンプレート・用語集 → 項目、f02-dir3）：テンプレート 314 件、T1（scan 名 → 項目）照合 1,389 件の不一致 38 件は全て scan が返すキーワード・演算子・変数名（VBA の End／GoTo／Resume 等、R の演算子類）で、項目名ではない表面だった。T2（テンプレートの宣言 refs → 項目）1,400 件は不一致 0。用語集の G1（同一用語の定義併存）／G2（欠落）は不一致 0（用語集 469 エントリを走査）。
- 到達性（f02-reach）：全 31,584 項目（種別 × モードの延べ）をアプリ検索述語で照合し、unreachable は own／A／B／C の全分類で 0。

## §7 F-04 文面 × 状態の整合（textcheck、全 31,721 件の文面走査）

- reasonMissing（未対応なのに理由文が見当たらない）：**0 件**。
- F6 型（対応なのに停止を主張する caution）：42 件。全件が部分対応の範囲限定開示（形式・引数値・部分集合への限定）であることを文面で確認した。新規欠陥なし。
- reverse（未対応なのに実行可を主張する caution）：7 件。全て VBA の参照専用家族（StrConv／GetAttr／SetAttr／Dir／FormatDateTime／VarType／Weekday）で、caution 自体が「この項目は未対応分類の参照専用として残していますが、関数自体は本アプリでも実行できます」と両事実を開示している。基礎カタログの参照専用 75 件の設計どおりの既知家族であり、虚偽表示ではない。
- 未検証理由の全件ダンプは 232 件で、F-02 の未検証数と一致した。理由文の重複分析では、項目固有でない汎用理由は全て「コンパイル時に評価される」「型や概念そのもの」等の事実として正確な分類文だった。

## §8 保持確認プローブ（前任実施分を証拠で確認）

- D-VBA-1（バッチ45裁定）：未宣言のオブジェクト参照 `Debug.Print s.Value` は「オブジェクトが必要です」で停止し、対照の素の未宣言参照は Empty 表示（probe-dvba1.log）。保持。
- バッチ46 (A) の os.path 3 定数：sep／extsep／altsep が正値（"/"／"."／None）で解決、fails=0（probe-ospath.log）。保持。
- xml.etree TreeBuilder の属性ゲート：クラス／インスタンスとも正しい型名で AttributeError、対照メソッドは動作（probe-treebuilder.log）。§1 の minidom ゲートと同家族の保持。
- warnings 捕捉プローブ：正常完了（probe-iv.log）。

## ゲート

- 新規回帰テスト tests/conv-r6-catalog.test.js：3/3 合格（フィニッシャー実行）。
- 関連既存テスト 5 ファイル：108/108 合格（フィニッシャー実行）。
- フルスイート（自ツリー、TZ=UTC）：**8,712 件・pass 8,711・fail 0・skip 1**（skip は RG-684 の既知 1 件。総数は土台 8,709 ＋ 新規回帰テスト 3 で一致）。ログは scratch-conv/out/suite-utc-r6.log。なお 1 回目の試行は VM 再起動で中断・ログ喪失したため、完走したのはこの 2 回目である。
- JST でのフルスイート完走は統合ゲートに委ねる（本レーンでは JST の対象テスト群＝回帰 3 件＋関連 108 件まで実施）。

## 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| C-11 公式カタログ完全性 | 逆照合を新ビルドで再実行（第2方向プローブ 2,427 名 × 実 CPython 3.12.3 列挙）。res_notreal 115 → 24（fresh 0）、内訳は是正消滅 91／維持 19／インスタンス是正済み 5 で全件裁定。res_real の差分 1 件から getDescription 回帰を特定し修正（§1、§2） |
| C-12 宣言と振る舞いのマトリクス | F-01 スイープ 31,721 件＋dir2 プローブ＋callprobe／refprobe で、宣言（対応／未対応／未検証）と実挙動の食い違いを全数照合。新規の食い違いは getDescription 回帰のみ（修正済み）。peek の過剰委譲は裁定のうえ PY-REF 是正の採用を申し送り（§4） |
| F-01 関数挙動の全数検証 | 全種別 × 両モードの全項目例文を実行し expected と全数照合。不一致は input の既知観察のみ。エラー停止は全件分類し、断片前提への正直な停止か実物一致のエラーと裁定（§5）。ケース分類（境界・異常値等）の体系バッテリーは各種別レーンの担当分と分担し、本レーンはカタログ例文の全数実行を担った |
| F-02 リファレンス完全性 | 3 方向照合を実施：仕様 → 項目は C-11／F-12 母集団で、実装 → 項目は dir2（Python 実装登録 7,566 名）、テンプレート・用語集 → 項目は dir3（T2／G 不一致 0、T1 は scan 表面のみ）。件数再導出は独自実行で誤差 0（§3、§6） |
| F-03 用語集の正確性・完全性 | dir3 の G1／G2 で同一用語の定義併存 0・欠落 0 を確認（469 エントリ）。定義文そのものの一次情報照合は DOCS レーンの担当範囲との分担で、本レーンは構造整合まで |
| F-04 リファレンス文面の正確性 | textcheck で全項目の文面 × 状態整合を走査（理由なし 0、F6 型 42 件は範囲限定開示、reverse 7 件は開示済み家族）。例文の期待出力の正しさは F-01 と対で照合（§5、§7） |
| D-05 検索の正確性 | F-02 の到達性定義（アプリ検索述語そのものによる名前解決）で全 31,584 項目を照合し、到達不能 0（§6） |
| D-06 リンク・チップ・リファレンス連携 完全性 | 到達可能性の機械照合は D-05 と同一証拠で実施（unreachable 0）。チップ未解決名の RG-653 家族は XDATA レーンの台帳どおりで、本レーンでは再測のみ |
| A 群（意味論・実物照合）／B 群（構文・パーサ）／C-01〜C-10、C-13〜C-16／D-01〜D-04、D-07〜D-17／E 群 | 対象外：各種別レーン・XSEM・XPARSE・XPATH・BROWSER・XDATA・STORAGE・XPLAT の担当範囲。本レーンの範囲はカタログ整合に限る |
| 実デバイス／スクリーンリーダー／印刷 | 対象外（角度カタログ全体の既宣言どおり、代替手段つきで対象外） |

## 成果物

- 修正：js/types/python/impl-advanced-unittest.js（TextTestResult.getDescription の復元）
- 回帰テスト：tests/conv-r6-catalog.test.js（3 件）
- 本報告書：docs/audit/CONV-R6-CATALOG.md
- 証拠一式：scratch-conv/out/（コミット対象外。スイープ jsonl、C-11 クロスタブ、F-02 各方向、textcheck、プローブログ、スイートログ）
- 共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）には触れていない。precache 再生成なし。GitHub 書き込みコール数：0 件。
