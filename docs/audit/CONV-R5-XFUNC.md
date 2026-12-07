# CONV-R5-XFUNC 監査報告書（収束判定ラウンド第4試行・横断レーン XFUNC）

- 対象：実ランタイムのない5種別（CloudFormation Macros、UI.Vision RPA、Power Automate（デスクトップ）、Power Automate WDL、Power Apps (Power Fx)）
- 土台：7c347bd（修正バッチ46統合済み）
- 適用角度：F-01（関数・コマンド挙動の全数バッテリー）、F-04（リファレンス文面の正確性の全件照合）、A-04（演算子・型変換テーブルの公式仕様照合）、C-10（組み込み関数バッテリー）、C-12（宣言と振る舞いのマトリクス）
- 一次情報：Microsoft Learn（WDL 関数リファレンス全文、Power Fx Round／演算子ページ）、AWS 公式 CloudFormation リソース仕様 JSON（ResourceSpecificationVersion 273.0.0）

## 判定

**新規の実質的欠陥はゼロではない。是正済みの新規実質的欠陥が5件ある**（下記 D-1〜D-5。全て自ツリー内で是正し、回帰テスト `tests/conv-r5-xfunc.test.js` を追加した）。是正後の再検証（C-12 再実行・バッテリー再実行・回帰テスト）では新たな実質的欠陥は出ていない。

## 欠陥と是正（5件）

### D-1. WDL `uriQuery` が先頭の "?" を落としていた（F-01／F-04）
- 実測：`uriQuery('https://www.contoso.com/catalog/shownew.htm?date=today')` → `"date=today"`。
- 一次情報：Learn の uriQuery 公式例は `"?date=today"`（? を含む）を返す。兄弟関数 uriPathAndQuery は ? を含んでおり、アプリ内でも不整合だった。項目文面も「先頭の ? は含みません」と誤った規則を教えていた。
- 是正：実装（`js/types/powerautomatecloud/index.js` の `.search.replace(/^\?/, "")` を除去）と項目文面を「先頭の ? を含みます」に是正。既存テスト `tests/adv-b2-wdl.test.js` のピン2件は、一次情報で誤りが証明されたため根拠コメント付きで付け替えた（クエリ無し → "" のピンは不変）。

### D-2. Power Fx リテラル単一列テーブル [1, 2, 3] の行スコープで Value が未定義（F-01）
- 実測：`Sum([1, 2, 3], Value)`、`Filter([1, 2, 3], Value > 1)`、`ForAll`、`Sort`、`Distinct` がいずれも「未定義の名前：Value」で停止。Sequence／Split の行は {Value} レコードで同じ式が動く内部不整合。カタログ自身の Sum 例も `Sum(Sequence(3), ThisRecord.Value)` 形式で、リテラル表への適用だけが不可能だった。
- 原因：`js/types/powerapps/index.js` の rowEval がスカラー行を素の値のままスコープにしていた。
- 是正：スカラー行も `{ Value: record }` として扱う（Sequence／Split の行と統一）。是正後：Sum=6、Filter=2件、ForAll="2,4,6,"、ThisRecord.Value 形式も動作。既存のレコード行・Sequence の挙動は不変（回帰テストで確認）。

### D-3. Power Fx `Distinct` の重複排除が文字列の大小を区別していた（A-04／F-01）
- 実測：`Distinct(["a", "A", "b"], Value)` → 3行。エンジン自身の等価規則 fxEqual（PFX-D2：文字列比較は大小不区別、Learn の等値演算子規則に基づく裁定）と不整合。
- 是正：`js/types/powerapps/semantics-advanced.js` の distinct で、文字列の重複排除キーを小文字化した。是正後：2行。

### D-4. UI.Vision リファレンス例17件＋関連例が既定モデルで実行時エラー（F-04／C-12）
- 実測（C-12）：addSelection、removeSelection、assertAlert、assertConfirmation、assertPrompt、assertChecked、assertNOTChecked、verifyChecked、verifyNOTChecked、check、uncheck、clickAt、csvRead、csvReadArray、dragAndDropToObject、editContent、select、selectAndWait の例が、既定モデルに無い要素・CSV・ダイアログを前提にして停止した。さらに例同士が矛盾していた（assertChecked と assertNOTChecked が同じ初期状態から逆の結果を要求、ダイアログ3種の例が同じ id=submit クリックに異なるダイアログを期待）。verifyAlert／verifyConfirmation／verifyPrompt の例も同じ誤った前提だった（verify は停止しないため C-12 では表面化しなかった）。
- 是正：(1) 既定モデル（`js/types/uivision/index.js`）のフォームページにテスト用要素を追加（id=agree、id=fruits、id=lang、id=canvas、id=item、id=box、id=editor、id=alertBtn、id=confirmBtn、id=promptBtn）と `csvs: {"data.csv": ...}` を追加。(2) 例の書き換え9件（`js/types/uivision/reference-advanced.js`）：ダイアログ6件＋answerOnNextPrompt のクリック先を専用ボタンへ、assertChecked／verifyChecked 例に check を前置。
- 再検証：UI.Vision C-12 再実行で 133件中132件整合（残る ThrowError は仕様どおり必ずエラー停止する関数で欠陥ではない）。

### D-5. CloudFormation `AWS::MediaLive::Channel` の型名の合体（捏造）（F-04）

> **来歴訂正（修正バッチ48）**：合体名 `CmafIngestFrameCaptureOutputSettings` は AWS 公式仕様 **v272 に実在した** PropertyTypes キーであり、カタログは忠実な複写だった。本節の「捏造」「存在しない」という記述は、v273 のみと照合したことによる誤認である（AWS が v273 で2型へ分離）。是正の到達状態（2型分離）は正しいため変更しない。詳細は CONV-R6-XFUNC.md §4.3。
- 実測：公式リソース仕様 JSON との全件照合で検出。実在する2型 `CmafIngestOutputSettings` と `FrameCaptureOutputSettings`（どちらも NameModifier のみ）が、存在しない合体名 `CmafIngestFrameCaptureOutputSettings` に統合されていた（出現3箇所：OutputSettings 内の型参照2件＋サブプロパティブロック1件）。
- 是正：`js/types/cloudformation/reference-advanced-part1.js` の文面を2型へ分離した。

## 角度ごとの台帳

### C-12 宣言と振る舞いのマトリクス（全2,530件）
全項目のカタログ例を高度モード有効化（worker.js と同じ手順）でそのまま実行し、宣言状態（対応／未対応／未検証）と照合した。
- CloudFormation 2,024件、UI.Vision 133件、PAD 15件、WDL 137件、Power Apps 221件。
- 異常は21件のみで全件裁定済み：Power Apps `Error`（例文言どおりの停止＝仕様どおり）、UI.Vision `ThrowError`（設計どおり）、UI.Vision 17件（→ D-4）、CFN `str.format`（未対応宣言だが例が完走。第1試行 CONV-R2-CATALOG §3.5 で裁定済みの先例どおり：参照専用分類を維持し虚偽文面のみ是正対象とする扱いで、新規欠陥ではない）。
- 項目名を名指さない停止8件（Power Apps `As`＝caution で開示済み、`Help`＝Pac CLI コマンドで数式でない、CFN モジュール6件＝import 文自体が停止行で Python エンジン共通の確立パターン）はいずれも観察として記録し欠陥としない。

### F-04 リファレンス文面の正確性
- **CloudFormation リソースタイプ 1,798件を公式仕様 JSON と機械照合**（説明文のプロパティ名・必須・型・件数主張、サブプロパティ含む）。捏造プロパティは全件ゼロ。型の不一致は D-5 の1件のみ（同一の合体が他に無いことも確認）。
  - 仕様側にだけあるプロパティ約64件＋必須フラグ緩和6件は全て「仕様 ⊃ カタログ」方向で、台帳スナップショット日（2026-11-16）以降の AWS 側仕様追加によるドリフトと裁定（台帳がスナップショットであることはアプリ内で宣言済み。収穫パイプラインなしに手編集しない）。
  - 仕様 JSON に無い12タイプは各項目の出典ドキュメントページが全て現存（HTTP 200）を確認 → 仕様 JSON 側が不完全なオラクルであり欠陥ではない。Tag サブプロパティ1,015件の表現差も同様。仕様にあるがカタログにない343タイプは収穫範囲の問題で本レーン割当外（件数のみ記録）。
- WDL／Power Fx／UI.Vision／PAD は、C-12 全件照合に加え、バッテリーで分岐した全項目と高リスクなシグネチャ（Round、substring、slice、split、parseDateTime、uri*、xpath、bool、isInt、isFloat、strongEquals、equals、formatNumber、Text、Value、Summarize、Sort 系）を Learn 一次情報と照合した（結果は F-01 の裁定に集約）。

### F-01／C-10 関数バッテリー
- **WDL：198件**（(a)典型106／(b)境界63／(c)異常16／(d)組み合わせ13）＋追試。不一致26件のうち25件はアプリが正しいか開示済みのモデル境界と裁定（range の第2引数は件数、ticks は .NET ティックス、substring の範囲外エラーは Learn の Note が明示、slice の負数添字は Learn が明示、parseDateTime の第2引数はロケール、isInt／isFloat は「文字列を受けて判定」が Learn の定義、equals(true, 1)=true と strongEquals(1, 1.0)=true は Learn の例そのもの、bool(1)=true は Learn の表、xpath の配列返しと base64ToBinary の表現は項目文面で開示済み）。欠陥は D-1 の1件のみ。formatNumber は正しい書式文字列で再検証し正常（'0.00' → "1234.57"、'C2' → "$1,234.50"）。
- **Power Fx：約270プローブ**（演算子・型変換、数学、テキスト、テーブル、日付、論理・情報、動作関数の状態効果）。欠陥は D-2、D-3 の2件。以下は裁定の上で欠陥としない：混合型の厳密比較（`1 + "2"` のエラー、`"1" + "2"` の連結、`1 = "1"` の false、レコード／テーブルの同一性等価）は先行裁定（PFX-D2 のコード内裁定、RG-645 の確定不能閉鎖）に属するモデル意味論で、本レーンでは一次情報の決定的な反証が得られなかったため先行裁定を維持した（観察として記録）。Sort／SortByColumns の列挙メンバー参照、IsToday／Today の未確定値モデル、Text の数値専用書式、Value の地域依存書式、Column の動的レコード意味論、Char のスカラー範囲、Patch のデータソース範囲は、いずれも項目 caution／description で開示済みのモデル境界。Summarize はカタログ形式（`Sum(ThisGroup, v) As s`）で正常動作を確認。
- **PAD：37件（全15アクションに典型・境界・異常）**。欠陥なし。ループ上限100回は truncated フラグ＋理由「ループの代表パス・回数上限」で開示される正直な打ち切り（共有エンジン LIMITS.iterations）。条件式の `=` 不可（`==` のみ）は、モデル自身のテンプレートも `==` で統一された方言であり、停止時にトークンを名指すため観察とする。Loop のインデックス最終値（to+step）は正・負ステップで対称な一貫した意味論。
- **CloudFormation 挙動：15プローブ**。欠陥なし。トップレベル Transform で params が空になるのは AWS の仕様上の非対称（項目 caution とエンジンのトレース注記で開示済み）で、Fn::Transform の Parameters は正しく event.params に届くことをエコーハンドラで確認した。ハンドラ応答検証（requestId 不一致、fragment 欠落、非辞書戻り値、status failure）は全て名前を挙げて停止する。status の大小不区別は項目文面で宣言された規則。組込み Transform（Serverless／Include）は未対応を名指して停止、YAML 短縮タグも同様。AWS::LanguageExtensions が「未確認（マクロ定義なし）」に分類される点のみ文面上の観察とする。
- **UI.Vision 挙動：23プローブ**（変数展開、storeEval／executeScript_Sandbox 部分集合、if／while／times、assert／verify の失敗意味論、select の label／value／index 形式、csvRead の行移動、store 系）。欠陥なし。全て名前を挙げた停止か開示済みの部分集合だった（gotoIf は未対応として理由付きで停止、スクリプトのメソッド呼び出しは未対応を名指す）。

### A-04 演算子・型変換テーブル
- Power Fx：演算子と強制変換の組み合わせ約40件を実測（上記）。文字列同士の大小不区別、`in`／`exactin`、% 後置、& の型変換は仕様どおり。混合型の扱いは先行裁定の観察として記録。
- WDL：equals／strongEquals の型変換、int の丸め（.NET Convert と同じ banker's rounding：int(4.5)=4、int(5.5)=6）、bool の入力表を Learn と照合し一致。

## 観察（欠陥としないもの）
1. Power Fx の混合型厳密比較とレコード同一性等価（先行裁定 PFX-D2／RG-645 の領域。一次情報の決定的反証なし）。
2. Power Fx Sum がテキスト値の行に対して Blank を返す（実 Power Fx の集計時変換の一次情報が確定できず、断定を避ける）。
3. PAD 条件式の方言（`==` のみ、モデル内では一貫）。
4. CFN 台帳のスナップショットドリフト（仕様 ⊃ カタログ方向のみ、約64プロパティ＋必須緩和6件）。
5. CFN `AWS::LanguageExtensions` の停止分類（未確認扱い）。
6. CFN `str.format` の例完走（第1試行で裁定済みの先例どおり）。

## 変更ファイル
- `js/types/powerautomatecloud/index.js`（D-1 実装＋文面）
- `tests/adv-b2-wdl.test.js`（D-1 ピン2件を一次情報に基づき付け替え、根拠コメント付き）
- `js/types/powerapps/index.js`（D-2 rowEval）
- `js/types/powerapps/semantics-advanced.js`（D-3 Distinct）
- `js/types/uivision/index.js`（D-4 既定モデル）
- `js/types/uivision/reference-advanced.js`（D-4 例9件）
- `js/types/cloudformation/reference-advanced-part1.js`（D-5 文面）
- `tests/conv-r5-xfunc.test.js`（新規・回帰テスト5件）
- `tests/muse-adv-b1-uivision.test.js`（D-4 に伴うピン調整1件：B1B-06 の「CSV の無いモデル」前提を、csvs を空にしたモデルで保持。意図は不変）
- `docs/audit/CONV-R5-XFUNC.md`（本報告書）

共有ファイル（台帳・state file・PROGRESS・DEVELOPMENT・precache）には触れていない。precache 再生成はしていない。GitHub 書き込みはしていない。

## ゲート
- 回帰テスト `tests/conv-r5-xfunc.test.js`：5件全合格。
- 対象5種別＋関連テストの部分集合（280件）：278合格。失敗2件の切り分けは次のとおり。
  - B1B-06（UI.Vision）：D-4 で既定モデルに data.csv を追加したことに伴うピン競合（旧ピンは「defaults に CSV が無い」前提で csvReadArray 例の停止を固定していた）。ピンの意図（CSV の無いモデルでは正直なモデルエラーで止まる）を保ったまま前提を csvs 空のモデルへ移して調整し、49/49 合格を確認した。
  - R25-N4 finite deep nesting（CFN）：自ツリーでも土台（7c347bd）でも間欠的に成否が分かれる壁時計フレーク（変換走査の 1200ms 予算 × VM スロットリング）。両ツリーで合格実績を確認済み。本レーンの CFN 変更は文面のみで無関係。
- 全体スイート（npm test）：完走。末尾で観測された PowerShell のパス爆発テスト2件の失敗は、土台ツリー単体実行でも再現する同種の壁時計フレーク（探索の時間予算がパス上限より先に効く）であり、本レーンの変更範囲外・土台対照で切り分け済み。

## 環境上の出来事
作業中に書き込み障害（EPERM）とサービス再起動が発生し、`js/types/uivision/reference-advanced.js` が一時的に0バイト化したが、git HEAD（7c347bd）から復元し、最終状態で差分が是正9件のみであることを確認した。/tmp の作業ファイルは再起動で消失したが、所見は全て本報告書に記録済みである。
