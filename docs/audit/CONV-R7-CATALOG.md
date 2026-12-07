# 収束判定ラウンド第6試行 CATALOG レーン報告書

土台：修正バッチ48ビルド（584332a）。担当範囲：カタログ整合（C-11／C-12 のカタログ面、F-01／F-02／F-03／F-04、D-05／D-06 の到達性）＋バッチ48新規実装（AHK ??／R 末尾ドット名）のカタログ面確認。

## 判定

**新規の実質的欠陥 1 件（修正バッチ48の PY-REF F-D 是正の残存）を発見し、自ツリーで修正済みである。したがって本レーンは「新規の実質的欠陥ゼロ」を宣言しない。**

- 欠陥：`tempfile.SpooledTemporaryFile.peek` の参照面での存在捏造。バッチ48（F-D）は「呼び出すと AttributeError を送出するスタブメソッド」として peek を登録し直したため、呼び出し面は実物一致になったが、裸の参照（`f.peek`／クラス参照）と `hasattr` が解決してしまい、実 CPython 3.12.3 では両状態とも存在しない属性の存在を捏造していた（§2）。登録自体を取り除き、全表面を実物一致させた。回帰テスト6件で固定。
- C-11 逆照合の再実行では上記以外の新たな実在捏造は **0 件**（fresh 0）。res_notreal は修正前24件（第5試行と同一集合）→ 修正後23件（peek が消滅）。
- F-02 件数再導出は期待値と誤差 0。F-01 例文スイープ全 31,721 件完走し、expected 不一致は既知観察 `input` のみ。第5試行との全件差分111件は全てバッチ48裁定で説明でき、全て改善方向だった。

## §1 C-11 逆照合の再実行（バッチ48ビルド）

第4・第5試行と同一手法（第2方向プローブ × 実 CPython 3.12.3 の実在列挙との突合、scratch-conv/out/c11-crosstab.json）。

- 修正前：probed 2,430 ＝ res_real 1,270 ＋ res_notreal 24 ＋ stop_real 329 ＋ stop_notreal 800 ＋ skip 7。
- **res_notreal は第5試行と集合完全一致（fresh 0／gone 0）**。第5試行報告書の「peek は F-D 採用で res_notreal から消える見込み」は外れた — その理由が §2 の欠陥である。
- **res_real は 1,268 → 1,270**。+2 の内訳はどちらも正当：`unittest.TextTestResult.getDescription`（バッチ48で復元された実在属性）と `doctest.TestResults._fields`（F-J の登録追加分、実物の namedtuple `_fields = ('failed', 'attempted')` と一致）。
- 第2方向の新規3名（上記2名＋ `typing._GenericAlias.__metadata__`）はいずれも裁定済み。`__metadata__` はアプリではモジュール属性の段階で AttributeError 停止し、実物も同名は AttributeError（クラス自体は実在するが `__metadata__` はインスタンス属性）で、停止自体は実物一致。
- peek 修正後：probed 2,429 ＝ res_real 1,270 ＋ **res_notreal 23** ＋ stop_real 329 ＋ stop_notreal 800 ＋ skip 7。gone は peek の1件のみ、fresh 0。
- 残る res_notreal 23件は全件が第4・第5試行で裁定済みの家族（維持19件＋minidom の種別ゲート4件）で、本ビルドでも前提を再検証した（§8）。「解決され実在するが項目が無い」母集団は 1,270 名で、台帳 RG-754／RG-769 の方針どおり項目は作らない。

## §2 tempfile.SpooledTemporaryFile.peek の参照面捏造（発見・修正）

- 実態（実 CPython 3.12.3 で実走確認）：`tempfile.SpooledTemporaryFile.peek` はクラス参照・インスタンス参照・呼び出しの全てで AttributeError、hasattr は両状態とも False。SpooledTemporaryFile は peek を公開しない（土台の _BufferedRandom は持つ）。
- バッチ48ビルドの実測：呼び出し（`f.peek(1)`）は前後とも AttributeError で実物一致（F-D の是正が有効）。しかし裸の参照 `f.peek`（前後とも）とクラス参照は「（組み込みメソッド peek）」に解決し、`hasattr(f, 'peek')` は前後とも True を返した。学習者が属性の有無を確認する表面で、存在しない属性の存在を捏造していた。
- 原因：F-D は peek を「本体が無条件に AttributeError を送出するメソッド」として spooledTempFileDef.methods に登録した。メソッド本体は呼び出し時にしか実行されず、参照・hasattr の解決は登録の有無だけで決まるため、呼び出し面だけが是正されていた。同 def 内の `name` 属性は attrs ゲッターで参照時に送出する正しい型で実装されており、peek も本来は「不在」でなければならなかった。
- 修正（js/types/python/impl-advanced-vfs.js）：spooledTempFileDef.methods から peek の登録自体を取り除いた（spread 後に delete する IIFE 構成。fileClassDef 側は不変で、`io.BufferedReader.peek` 等の実在属性は従来どおり解決する）。これにより全表面が属性不在の汎用経路で停止し、文言も実物の意味論どおり（「SpooledTemporaryFile オブジェクトには属性「peek」がありません」）になった。根拠コメントを実装内に記載。
- 検証：修正前後のプローブ（scratch-conv/probe-peek-r7.mjs、probe-peek2-r7.mjs）で全表面を実測。修正後：クラス参照／インスタンス参照（前後）／呼び出し（前後）は全て AttributeError、hasattr は前後とも False、対照の BufferedReader.peek は解決、SpooledTemporaryFile 自体の読み書きは正常。新規回帰テスト tests/conv-r7-catalog.test.js **6/6 合格**。PY-REF の既存 F-D テスト（呼び出し面前後 AttributeError）も保持（§ゲート）。
- 副次効果：第2方向の実装登録からも peek が消え、implTotal 7,568 → 7,567、none 2,430 → 2,429（§5）。

## §3 F-02 件数再導出（独自実行）

counts.mjs を本ビルドで実行した。

- 高度モード（17種別の合成）：**合計 30,177 ＝ 対応 11,893 ／ 未対応 18,052 ／ 未検証 232**、other 0、merge problems 0、load failed 0。バッチ48の台帳値（期待値）と誤差 0。
- Python：**11,125 ＝ 4,929 ／ 5,996 ／ 200**（期待値どおり）。
- 簡易モード合計：1,544 ＝ 1,448 ／ 96 ／ 0。
- 第5試行との行単位差分は Python advanced の1行のみ（対応 −1／未対応 +1 ＝ F-J の doctest.TestResults.skipped 反転）。§2 の修正は項目数・状態を動かさない（peek には項目が無い）。

## §4 F-01 例文スイープ（全種別 × 両モード、全 31,721 件）

- 実施：全17種別 × 両モードの全項目の example を simulate で実行（scratch-conv/out/ の種別別 jsonl、総行数 31,721 ＝ 高度 30,177 ＋ 簡易 1,544 で F-02 と算術一致）。実行途中で VM の書き込み遮断（EPERM フリッカー）とランタイム再起動に見舞われたが、行数ベース再開のリトライラッパーで全34組合せを完走させ、行数を全件検証した（§9）。
- expected との不一致（正常終了した例文に限る全数照合）：**`input` の1項目のみ**（python／cloudformation の両モード、計4レコード）。第2試行以来の既知観察（expMis、未確定表示のモデル帰結）で、捏造値ではない。
- 対応項目の例文がエラーで停止した件数は種別ごとに第5試行と完全一致（cpp 188、javascript 264、imagej 141、python 157、autohotkey 32、powershell 8、r 1）で、新規の悪化はない。hostThrow は全種別 0、truncated は全種別 0。
- **第5試行スイープとの全件差分は111件で、全件を裁定した**（scratch-conv/out/sweep-diff-r7.log）：
  - python-advanced 1件：doctest.TestResults.skipped の状態反転（F-J）そのもの。
  - r-advanced 109件：全件が runtime → 名前指し停止（stopU）への変化。バッチ48裁定 (E)（R の先頭・末尾ドット名の字句受理）により、先頭ドット名（`.Primitive`、`.BasicClasses` 等）や S4／methods 家族の例文がパーサ段階の無言死（paths 空）から、項目の名前指し停止に届くようになった改善。代表例 `.Primitive` を実測確認（第5試行は paths 空、第6試行は「このR関数は説明に対応していません：.Primitive」の名前指し停止）。
  - powershell-advanced 1件：Get-UICulture の出力変化。捏造されていた具体値「ja-JP」が未確定表示「実行時に決まる：現在のUIカルチャ」に置き換わった（バッチ48 SMALL 是正の効果そのもの）。

## §5 F-02 第2・第3方向と到達性、F-03

- 第2方向（実装 → 項目、f02-dir2-python）：peek 修正後の最終値で、実装登録 7,567 名のうち項目と完全一致 5,117 名、到達可能 21 名、項目なし 2,429 名（§1 のプローブ母集団）。呼び出し・参照プローブの分類は §1 のとおりで、新規の漏れはない。
- 第3方向（テンプレート・用語集 → 項目、f02-dir3）：テンプレート 314 件、T1 照合 1,389 件の不一致 38 件は全て scan が返すキーワード・演算子・変数名（第5試行と同一集合）。T2（宣言 refs → 項目）1,400 件は不一致 0。用語集 G1／G2 は不一致 0（469 エントリ）。
- 到達性（f02-reach）：全 31,584 項目（種別 × モードの延べ）をアプリ検索述語で照合し、unreachable は own／A／B／C の全分類で **0**（第5試行と同値）。

## §6 F-04 文面 × 状態の整合（textcheck、全 31,721 件の文面走査）

- reasonMissing（未対応なのに理由文が見当たらない）：**0 件**。
- F6 型（対応なのに停止を主張する caution）：42 件。全件が部分対応の範囲限定開示（第5試行と同一）。
- reverse（未対応なのに実行可を主張する caution）：7 件。全て VBA の参照専用家族で、両事実を開示する既知家族（第5試行と同一）。
- 未検証理由の全件ダンプは 232 件で、F-02 の未検証数と一致。

## §7 バッチ48新規実装のカタログ面確認

- **AHK ?? ／ ??=**：項目数・到達性に影響なし（counts／reach は第5試行と一致）。スポットプローブ（scratch-conv/probe-b48-r7.mjs、モデル event=null 条件）で `x ?? 9`（x=5 → 5）、未設定 `y ?? 9` → 9、`y ??= 7` → 7 を確認し、実 AHK v2 の nullish 意味論どおりに動作する。AHK 例文スイープの結果区分は第5試行と差分なし（?? を使う例文はカタログに無い）。
- **R 末尾・先頭ドット名**：項目数・到達性に影響なし。スポットプローブで `mean(x, na. = TRUE)` が部分一致で na.rm に解決され full 形と同値（1）を返すことを確認。例文スイープへの効果は §4 の109件（全て改善方向）として全数捕捉した。

## §8 維持裁定23件の前提再検証と、共用プロファイル参照面の観察

- probe-kept（scratch-conv/probe-kept-r6.mjs を本ビルドで再実行）：pathlib copy 家族は未対応＋3.14不在理由で、呼び出しは理由つき名前指し停止。queue shutdown 家族は Queue.shutdown 項目（3.13追加の開示つき）で LifoQueue／PriorityQueue とも実行可能。ast TemplateStr／Interpolation は対応＋3.14開示 caution。minidom は呼び出し面で Document.getAttribute → AttributeError、Element.getAttribute は動作、Document.getElementsByTagName は動作（実物一致）。SectionProxy の getint 等はインスタンス委譲で実在（第5試行で実測済みの前提を、本ビルドの集合一致と合わせて保持）。
- **観察（新規欠陥とは数えない。統合への申し送り）**：minidom の Document インスタンスについて、裸の参照 `d.getAttribute` はアプリでは解決するが、実物は参照でも AttributeError になる（呼び出し面は実物一致）。これは Node の共用プロファイルに Element の正当なメソッドが登録され、参照解決が種別ゲートを持たないというエンジン側のモデル規約によるもので、第4試行の種別ゲート化裁定（バッチ47）で「クラスレベルのプローブに残る」ことが明示的に許容され、第5試行でも保持された残存の、参照面における精密化である。peek との違いは、(a) 当該属性が Element という正当なインスタンスでは実在し、登録自体に正当な対象がある、(b) 是正には共有エンジンの参照時種別ゲートが必要で本レーンの安全な変更範囲を超える、の2点。本レーンでは欠陥として数えず、裁定の再検討材料として統合へ申し送る。

## §9 環境障害の記録（EPERM フリッカーとランタイム再起動）

- F-01 スイープの初回ドライブは18組合せ完走時点で、c 以降の全種別が「STUCK at 0」になった。原因はアプリではなく VM の書き込み遮断（exec 経由の content write が EPERM で間欠的に全滅する既知の環境障害）で、node の appendFileSync が初回書き込みで即死していた。同時期にランタイム再起動も発生し、バックグラウンドセッション4件が中断した。
- 復旧：行数ベースで再開するリトライラッパー（scratch-conv/retry-drive2.sh、種別グループ×4並列）で粘り、遮断の解けた窓で全34組合せを完走させた。最終行数は counts 由来の期待値と全件一致（31,721）。失敗した試行の .err には EPERM トレースが残るが、データの欠落・重複はない（再開は常に行数位置から）。

## ゲート

- 新規回帰テスト tests/conv-r7-catalog.test.js：**6/6 合格**。
- 関連既存テスト：tests/conv-r6-catalog.test.js＋tests/muse-conv-r6-pyref.test.js と合わせて 25/25 合格。第5試行フィニッシャーと同じ関連5ファイル（muse-adv-b7-g12／muse-adv-b7-r6／muse-conv-r3-pyref／muse-exp2-x1／muse-conv-r2-integration44）：**108/108 合格**（TZ=Asia/Tokyo）。
- フルスイート（自ツリー、TZ=UTC）：**8,906 件・pass 8,902・fail 3・skip 1**（総数は土台 8,900 ＋ 新規回帰テスト 6 で一致。skip は RG-684 の既知1件）。fail 3 件は全てパス上限の壁時計テスト（audit nested macro cross product／cmd path cap／powershell path explosion、いずれも約10秒の時間予算を使い切って 1 パスで打ち切られた形跡）。切り分けとして当該3ファイルを自ツリーで単独再実行すると fail 2 件（cmd／powershell）に減り、**土台ツリー（repo-reffix、584332a 無変更）での対照実行でも cmd が同一に fail** した。負荷に応じて失敗集合が変動する環境フレークであり、本レーンの変更（tempfile の peek 登録除去）は cmd／PS／ImageJ のパス列挙と機械的に無関係なため、回帰とは判定しない。ログは scratch-conv/out/suite-utc-r7.log。
- JST でのフルスイート完走は統合ゲートに委ねる（本レーンでは JST の対象テスト群＝回帰6件＋関連108件等を実施）。

## 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| C-11 公式カタログ完全性 | 逆照合をバッチ48ビルドで再実行（第2方向プローブ 2,430 名→修正後 2,429 名 × 実 CPython 3.12.3 列挙）。res_notreal は第5試行と同一集合 24 件から peek を是正し 23 件、fresh は両時点とも 0。res_real +2 は getDescription 復元と TestResults._fields の正当な追加（§1、§2） |
| C-12 宣言と振る舞いのマトリクス | F-01 スイープ 31,721 件＋dir2 プローブ＋probe-kept で宣言と実挙動を全数照合。新規の食い違いは peek の参照面のみ（修正済み）。第5試行との差分111件は全件裁定（§4） |
| F-01 関数挙動の全数検証 | 全種別 × 両モードの全項目例文を実行し expected と全数照合。不一致は input の既知観察のみ。エラー停止件数は種別ごとに第5試行と完全一致し、全件が断片前提への正直な停止か実物一致のエラー（§4）。ケース分類の体系バッテリーは各種別レーンと分担し、本レーンはカタログ例文の全数実行を担った |
| F-02 リファレンス完全性 | 3方向照合：仕様 → 項目は C-11／母集団で、実装 → 項目は dir2（Python 実装登録 7,567 名）、テンプレート・用語集 → 項目は dir3（T2／G 不一致 0、T1 は scan 表面のみ）。件数再導出は独自実行で誤差 0（§3、§5） |
| F-03 用語集の正確性・完全性 | dir3 の G1／G2 で同一用語の定義併存 0・欠落 0 を確認（469 エントリ）。定義文そのものの一次情報照合は DOCS レーンの担当範囲との分担で、本レーンは構造整合まで |
| F-04 リファレンス文面の正確性 | textcheck で全項目の文面 × 状態整合を走査（理由なし 0、F6 型 42 件は範囲限定開示、reverse 7 件は開示済み家族）。例文の期待出力の正しさは F-01 と対で照合（§4、§6） |
| D-05 検索の正確性 | F-02 の到達性定義（アプリ検索述語そのものによる名前解決）で全 31,584 項目を照合し、到達不能 0（§5） |
| D-06 リンク・チップ・リファレンス連携 完全性 | 到達可能性の機械照合は D-05 と同一証拠で実施（unreachable 0）。チップ未解決名の RG-653 家族は XDATA レーンの台帳どおりで、本レーンでは再測のみ |
| バッチ48新規実装の波及確認 | AHK ??／??= と R ドット名について、件数・到達性の不変を確認し、スポットプローブで実物意味論どおりの動作を確認。例文スイープ差分で波及を全数捕捉（§4、§7） |
| A 群（意味論・実物照合）／B 群（構文・パーサ）／C-01〜C-10、C-13〜C-16／D-01〜D-04、D-07〜D-17／E 群 | 対象外：各種別レーン・XSEM・XPARSE・XPATH・BROWSER・XDATA・STORAGE・XPLAT の担当範囲。本レーンの範囲はカタログ整合に限る |
| 実デバイス／スクリーンリーダー／印刷 | 対象外（角度カタログ全体の既宣言どおり、代替手段つきで対象外） |

## 成果物

- 修正：js/types/python/impl-advanced-vfs.js（SpooledTemporaryFile.peek の登録除去）
- 回帰テスト：tests/conv-r7-catalog.test.js（6 件）
- 本報告書：docs/audit/CONV-R7-CATALOG.md
- 証拠一式：scratch-conv/out/（コミット対象外。スイープ jsonl 全34組合せ、C-11 クロスタブ（修正前後）、F-02 各方向、textcheck、スイープ差分、プローブ、スイートログ）
- 共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）には触れていない。precache 再生成なし。GitHub 書き込みコール数：0 件。
