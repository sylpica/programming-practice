# CONV-R6-XFUNC 監査報告書（収束判定ラウンド第5試行・XFUNC レーン）

- 土台：修正バッチ47ビルド 65f4ec1。作業ツリー `work/conv-r6-xfunc/`。
- 担当範囲：実ランタイムのない5種別（CloudFormation Macros／UI.Vision RPA／Power Automate デスクトップ＝PAD／Power Automate WDL／Power Apps＝Power Fx）の関数面横断監査。
- 結論（正直な宣言）：**新規の実質的欠陥はゼロではない。2家族を検出して是正した。**
  1. **CFN Tag サブブロックの必須フラグ・テンプレート化（128ブロック）** — 文面の事実誤り。是正済み。
  2. **Power Fx 単一列テーブルのスカラー行が rowEval の外でレコードとして扱われない（D-6）** — 第4試行 D-2 と同根の未踏査面。誤値・無言の無作用を含む。是正済み。
  是正後の再検証（C-12 再実行・照合器再実行・回帰テスト）では新規の実質的欠陥は検出されなかった。

## 1. 第4試行の是正5件の保持確認（タスク1）

- 対象既存テスト81件（conv-r5-xfunc／adv-b2-wdl／muse-adv-b1-uivision／muse-exp-e8-cfn／lane-a2-wdl-audit）を 65f4ec1 上で全合格。
- D-1 WDL uriQuery 先頭「?」／D-2 Power Fx リテラル表の行スコープ Value／D-3 Distinct 大小不区別／D-4 UI.Vision 既定モデル拡張＋例文／D-5 CFN MediaLive 型分離、いずれも保持。
- MediaLive：合体名 `CmafIngestFrameCaptureOutputSettings` は現行カタログに不在。バッチ47統合時の辞書順並べ替え＋総列挙数ピン 44,055 の状態で照合が閉じることを確認（本ラウンドの AppStream 是正でピンは 44,057 へ追随、§3）。

## 2. C-12 全件再実行（タスク2前半・タスク3）

- 自作ハーネス（worker.js と同一の有効化手順）で全 **2,530件**（CFN 2,024／UV 133／PAD 15／WDL 137／FX 221、第4試行と完全一致）を高度モード・既定モデルで実行。
- 異常は3件のみで全て裁定済みの仕様どおり：CFN `str.format`（未対応宣言だが例完走。CONV-R2-CATALOG §3.5 の先例どおり欠陥としない）、UV `ThrowError`（設計どおり）、FX `Error`（例文言どおりの停止）。
- **タスク3（例文が既定モデルで動くか）は全2,530件で確認済み**：完走しない対応例は上記 by-design の2関数のみ。D-4 の17例を含む UV の全対応例が既定モデルで完走。
- 未対応項目の停止が項目名を名指すかも全件確認：名指さない停止は第4試行裁定済みの観察集合と完全一致（CFN モジュール import 6件の汎用停止、FX `As` の構文停止＝caution 開示済み、FX `Help`＝Pac CLI）。

## 3. F-04 CFN 機械照合と Tag 欠陥家族（タスク2後半）

### 3.1 公式仕様 JSON 照合
- 現行 latest は **v273.0.0**（第4試行オラクルと同一版）。照合結果：捏造プロパティ・型・件数の不一致は Tag 家族を除き全てゼロ（main_prop_not_in_spec 0、型不一致 0、件数自己不整合 0、パース失敗 0）。
- 仕様側ドリフト（欠陥と区別して記録）：プロパティ64件（main 30＋sub 34）、必須緩和6件（main 1＝AWS::Route53GlobalResolver::AccessSource の Cidr、sub 5）。仕様のみリソース344件（v272→v273 で18件追加を含む、収穫範囲）。カタログのみリソース12件（DeviceFarm×6、GameLiftStreams×2、IoTManagedIntegrations×3、AWS::SageMaker::ExperimentTrialComponent）＝第4試行で文書ページ実在確認済みの家族。
- 件数の決着：リソース項目は実測 **1,797件**（65f4ec1 合成カタログと 7c347bd のファイル群で名前集合が完全一致。バッチ47で項目喪失なし）。第4試行報告書の「1,798件」「343タイプ」は数え方の差（1,798 を使うと 343 になる）。

### 3.2 ★新規欠陥家族：Tag サブブロックの必須フラグ・テンプレート化
- 仕様 JSON は両版とも「.Tag」プロパティ型を定義しない（Tag は仕様 JSON の既知の欠落）。カタログの真の Tag ブロックは **1,020件**で、**全件が均一形 `Key（必須・String）、Value（必須・String）`** だった。
- 一括レジストリスキーマ（CloudformationSchema.zip、1,903ファイル）をオラクルとして全件照合：Tag 定義のあるスキーマ1,108件の内訳＝両方必須 976／Key のみ必須 74／両方任意 56／空オブジェクト 2。
- 文書スポットチェックはスキーマと **5/5 一致**（MediaPackageV2::OriginEndpoint＝両方任意、RDS::DBInstance＝Key 必須・Value 任意、WAFv2::WebACL＝両方任意、Lambda::Function＝Key 必須・Value 任意、ECS::Cluster＝両方任意。公式文書ページで確認）。
- 誤りは計 **128ブロック**：Value の必須を過大主張 71件、両方の必須を過大主張 55件、AppStream 2件（AppBlock／Application）は構造誤り（実構造は `Tag = { TagItems（TagItems）}` ＋ `TagItems = { Key（必須）、Value（必須）}` で、現行は TagItems の中身を Tag に直書きし TagItems ブロックが欠落）。
- 是正：71件→ `Key（必須・String）、Value（String）`、55件→ `Key（String）、Value（String）`、AppStream 2件→ Tag ブロックを `TagItems（TagItems）` 1件に改め TagItems ブロックを追加（辞書順 Tag ＜ TagItems で整合）。編集先は reference-advanced-part1〜8 の description（D-5 の先例どおり生成文面へのテキスト編集）。
- E8 総列挙数ピン：AppStream 2件で各 +1 → **44,055 → 44,057** に証拠コメント付きで追随（tests/muse-exp-e8-cfn.test.js）。
- 再検証：スキーマ照合で **1,014ブロック検査・誤り0**（残り6件は DeviceFarm でスキーマに Tag 定義なし。Project は公式文書で両方必須＝カタログどおり正しいことを確認。他5件は標準形のまま未検証の観察）。仕様 JSON 照合も再実行し、Tag 家族の未解決数（1,016＝Tag 1,014＋TagItems 2）以外に変化なし。

### 3.3 ⚠️ D-5 の来歴訂正（引き継ぎ事項）
- 「捏造」とされた合体名 `CmafIngestFrameCaptureOutputSettings` は **AWS 公式仕様 v272 に実在した PropertyTypes キー**で、v272 では OutputSettings の両プロパティがその型を指していた。カタログ（2026-11-16 に v272 から収穫）は忠実な複写であり、AWS が v273 で2型へ分離した。第4試行 XFUNC は v273 のみと照合して「アプリの捏造」と誤認した。
- 現行カタログは現行仕様 v273 と MediaLive について完全一致しており、**D-5 是正の到達状態は正しく保持されている**（アプリ変更は不要）。ただし台帳・第4試行報告書の「捏造」という来歴記述は誤りなので、統合担当は台帳側の記述訂正を検討されたい。本報告書と E8 テストのコメントには訂正を明記済み。

## 4. F-01 バッテリーと Power Fx 欠陥家族 D-6

バッテリー規模：WDL 117件／Power Fx 延べ247件／PAD 34件／UV 30件／CFN 16件（境界値・異常値・組み合わせを含む）。

### 4.1 ★新規欠陥家族 D-6：Power Fx スカラー行のレコード正規化の欠落
- 根本原因：第4試行 D-2 で rowEval（行スコープ評価）だけが「スカラー行 → {Value: 行}」正規化を受け、レコードを返す／照合する消費点が素通しだった。
- 検出した不具合（全て修正前ビルドで実測）：
  - `First([10,20,30]).Value`／`Last`／`Index` が「プロパティがありません：Value」で停止（First の項目文面は「レコードを返します」と宣言。実 Power Fx でも .Value は正当）。
  - `LookUp([1,2,3], Value > 1)` が素のスカラーを返し、`.Value` が停止。絞り込み式あり `LookUp([1,2,3], Value > 1, Value * 10)` は「未定義の名前：Value」で虚偽原因停止（実 Power Fx では 20）。
  - `Remove(C, First(C))`／`Remove(C, {Value: 2})` が単一列コレクションに**無言で何もしない**（誤値の一種：学習者は削除できたと誤認する）。
  - `Update(C, First(C), {Value: 9})`／`UpdateIf(C, Value > 1, {Value: 0})` も**無言で無作用**。
  - `ColumnNames([1,2,3])` が空を返す（実 Power Fx では ["Value"]）。
  - `DropColumns([1,2,3], "Value")` が列を落とさず値を保持、`RenameColumns` も Value 列を認識しない。
- 是正：semantics-advanced.js に共通ヘルパー `asRecordRow`（rowEval と同じ規則）を追加し、First／Last／Index／DropColumns／RenameColumns／ColumnNames／Remove 照合／Update 照合・適用／UpdateIf 適用へ適用。index.js の LookUp は戻り値と絞り込み式スコープで正規化。
  - 実装上の教訓：ColumnNames の初回編集は dangling-else（braces なし if に else を付け、内側の if に吸着）で無効化され、実測で初めて検出した。波括弧付きに直して再検証済み。
- 再検証：全プローブ再実行で意図した変化のみ（First は {Value: 10} を返す等）、それ以外は修正前とバイト一致。**修正後の C-12 FX 221件再実行は修正前と差分0**（例文への回帰なし）。`IsBlank(First([Blank()]))` は false に変化（レコードを返す実 Power Fx の挙動に一致）。

### 4.2 WDL（欠陥なし）
- uriQuery「?date=today」✓（D-1 保持）、ticks('2018-01-01T00:00:00Z')＝636503616000000000 ✓（手計算一致）、int の banker's rounding ✓、utcNow はモデル baseTime（開示済み決定的値）、convertTimeZone／parseDateTime ✓、div 0 は名前付きエラー ✓。
- **大小文字の非対称は Learn の仕様どおり**：contains は大小区別（Learn「This function is case-sensitive」）、startsWith／endsWith／indexOf は大小不区別（同「isn't case-sensitive」）。項目文面も一致。欠陥ではない。
- strongEquals の型不一致エラー停止は項目 caution で開示済みのモデル挙動（観察）。
- flatten はカタログに項目が無いが、**Learn の WDL 関数リファレンスにも flatten は載っていない**（一次情報を確認）。漏れではない。
- formatNumber の 'P0' 停止は項目の宣言範囲（カスタム書式＋C のみ）内であり、対応書式を列挙する名前付き停止で正直。欠陥ではない。
- isFloat('NaN')／isFloat('Infinity')＝false は第4試行の未確認候補（B2）のまま変更しない。

### 4.3 PAD（欠陥なし）
- 算術・条件・Else if・Loop（降順・step 0 の名前付き停止）・Loop condition・For each・Exit loop・ファイル読み書き（追記含む）・リスト添字・%式% 評価規則（"%N% * 2" は文字列、"%N * 2%" は評価）はいずれも正しい。
- Send email は項目サンプルとエンジンの契約（target=宛先、subject=件名、value=本文）どおり動作（プローブ側の前提違いを契約確認で解消）。
- 観察：文字列等価は大小区別（条件評価器の設計としてコード内コメントで明示）。Loop 終了後のループ変数は to+step の値。ステップ上限到達時は truncated 告知付きで打ち切り（モデル仕様）。

### 4.4 UI.Vision（欠陥なし）
- storeEval／executeScript_Sandbox の受理範囲、assert（停止）と verify（継続）の区別、select の label／value／index、csvRead／csvReadArray、check／uncheck 系、while／if／times、type／storeValue はいずれも正しい。ダイアログ文言の不一致は名前付き停止で正直。
- storeText／storeAttribute の要素不在は `#LNF` を返す（UI.Vision の store 系の慣行と整合する観察）。
- 観察（P3・外観）：executeScript の未対応メンバー呼び出しで、停止文言に内部の一時名 `__condition_0` が混ざる（例：「未対応です：__condition_0.charAt」）。学習者が書いていない名前が出るが、未対応メンバー自体（charAt）は正しく名指されている。本ラウンドでは文言体系への波及リスクを避け、観察として記録するに留めた。

### 4.5 CFN バッテリー（欠陥なし）
- ハンドラ応答検証16件は全て期待どおり：requestId 不一致・欠落、fragment 欠落、非辞書、status failure の errorMessage 伝播、例外の ValueError 化、status "SUCCESS" 大文字の受理（宣言済み大小不区別）は全て名前付き停止／正常動作。組込み Transform（Serverless／Include）は名前付き未対応停止、LanguageExtensions は未確認停止（第4試行の観察どおり）。

### 4.6 その他の観察
- Power Fx の Split の列名は項目文面で「Value列」と開示されたモデル（実 Power Fx は Result 列）。第4試行 D-2 でも同前提で是正されており、文面と挙動は整合。実物との差異として記録する。
- Power Fx の未検証4件（AsType／IsType／RecordOf／Type）は汎用の「対応していません」で停止し項目名を名指さない。エンジンの停止文言体系は他レーン領域のため観察に留める。
- DateAdd／DateDiff の単位は項目文面どおり文字列指定（"Months" 等）で、月末クランプも caution どおり。TimeUnit 列挙形は本モデルの宣言外。

## 5. 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| A-01 一次情報照合 | 実施。CFN＝公式仕様 JSON v273＋レジストリスキーマ、WDL＝Microsoft Learn（関数リファレンスを直接取得し大小文字仕様・flatten 不在を確認）、FX＝Learn＋第4試行の公式インタプリタ実測裁定の保持確認、PAD＝Learn actions reference（項目 source 欄と契約確認）、UV＝公式の store 系慣行。新規欠陥2家族を検出（§3.2、§4.1） |
| A-04 演算子・型変換テーブル | 実施（実物のない言語が本レーンの対象そのもの）。FX：-2^2＝-4、2^3^2＝512、10%＝0.1、& の数値混在、in／exactin の大小規則。PAD：%式% の評価規則と文字列補間。WDL：int の banker's rounding、型変換系。いずれも仕様と一致 |
| A-05 演算子優先順位 | 部分実施。式言語を持つ FX で全数プローブ（上記）。CFN／UV／PAD／WDL は独立した式優先順位表を持たない（条件式・式は A-04 の範囲で確認）ため、この範囲を A-05 の実施分とする |
| A-09 算術セマンティクス横断 | 実施。WDL／FX／PAD のバッテリーで除算・剰余・丸めを横断確認（FX Mod(-7,3)＝2、Round は away-from-zero、WDL div 0 は名前付き停止、PAD Increase の小数） |
| A-16 日付・時刻と書式化 | 実施。WDL ticks／utcNow／convertTimeZone／parseDateTime／formatNumber、FX DateAdd／DateDiff／Text 書式（日付書式は caution で未対応と開示済み）。一致 |
| C-10 組み込み関数バッテリー | 実施（F-01 と一体、§4）。WDL 117／FX 延べ247／PAD 34／UV 30／CFN 16 件 |
| C-12 宣言と振る舞いのマトリクス | 実施。全2,530件を新ビルドで再実行（§2）。異常3件は裁定済み by-design のみ。修正後 FX 221件の再実行は差分0 |
| F-01 関数挙動の全数検証 | 実施。カバレッジは C-12（全項目の例文）＋バッテリー（典型・境界・異常・組み合わせ）。欠陥型の内訳：誤値（Tag 必須フラグ、ColumnNames の空）、無言の無作用（Remove／Update／UpdateIf）、虚偽原因停止（LookUp 絞り込み式の Value 未定義）。全て §3.2／§4.1 に記録 |
| F-02 リファレンス完全性 | 部分実施。CFN は F-04 照合で項目の欠落・過剰を機械確認（捏造0、項目喪失なし）。WDL は flatten の不在を一次情報で「漏れでない」と確定。その他の3方向突合（テンプレート・用語集→項目の全数）は本レーンの関数面範囲を超えるため、理由：レーン分担（完全性は統合側と他レーンの台帳で担保） |
| F-03 用語集の正確性・完全性 | 軽量実施。5種別の用語集（CFN 11／PAD 4／WDL 8／FX 20／UV 14 件）を走査し、関数名形の用語は無く、実在しない関数への言及（捏造参照）は無いことを確認。全項目の定義照合は他レーン担当 |
| F-04 リファレンス文面の正確性 | 実施（CFN は全件）。仕様 JSON 照合＋Tag 家族のスキーマ照合 1,020 件で文面誤り128件を検出・是正（§3）。他種別の文面はバッテリーと項目文面の突合範囲で確認（WDL の大小文字・formatNumber・strongEquals の各 caution は一次情報／宣言と整合） |
| D-07 テンプレート trace 機械走査 | 軽量実施。5種別43テンプレートを既定モデルで実行し、trace／出力に内部トークン（[object Object]、__condition、undefined、NaN、TypeError 等）の漏れが無いことを確認 |
| T-01 テンプレート説明の正確性 | 軽量実施（D-07 と同一の実行で、説明と挙動の食い違いは検出されず） |
| E-07 テスト実測 | 実施。新規回帰テスト9件＋E8（ピン追随）＋対象既存テスト群（163＋175＋23 件）を合格。全体スイートは §6 に記録 |
| A-02 ブラインド再導出 | 対象外。テンプレート期待値の独立導出はテンプレート担当レーンの範囲。本レーンは関数面に限定（任務指定） |
| A-03 差分ファジング | 対象外。実ランタイムのない5種別が対象のため適用できない |
| A-06／A-07／A-08／A-10〜A-15／A-17／A-18 | 対象外（レーン分担）。条件意味論・表示形式・ナレーションの深掘りは XSEM 等の担当。本レーンでは A-04／A-05／A-09 の範囲で部分的に触れた |
| B群（パーサ） | 対象外（レーン分担）。共有パーサ基盤は基盤／XSEM レーン担当。UV サンドボックスの受理範囲のみバッテリーで確認 |
| C-01〜C-09／C-11／C-13〜C-16 | 対象外（レーン分担）。パス列挙・テンプレート・メタモルフィックは他レーン担当 |
| D群（D-07 を除く） | 対象外（レーン分担）。実ブラウザ・レイアウト・UI 契約は XUI 等の担当 |
| E群（E-07 を除く） | 対象外（レーン分担）。保存・PWA・公開整合（E-08）は親の配信工程 |
| M-01 エラーメッセージ全数監査 | 対象外（レーン分担）。全数列挙は他レーン担当。本レーンではバッテリーで遭遇した停止文言の正直さ（名指し・原因の正確さ）を確認し、UV の内部名混入1件を観察として記録 |
| J-01 日本語文面の校正 | 対象外（レーン分担）。本レーンの編集文面は生成規則の既存形式に厳密に揃えた |
| N-01／X-01／P-01／S-01／追加 A-01（アクセシビリティ） | 対象外（レーン分担）。narration・表示安全性・性能・保存堅牢性・a11y は各担当レーン |

## 6. テスト実測（E-07）

- 新規 `tests/conv-r6-xfunc.test.js`（9件）：Tag 例外表128件の固定（陳腐化検出付き）、AppStream 構造、MediaLive 保持、FX D-6 の是正ピン（First／Last／Index／LookUp／Remove／Update／UpdateIf／ColumnNames／DropColumns／RenameColumns）、WDL 大小文字、FX DateAdd。全合格。
- `tests/muse-exp-e8-cfn.test.js`：ピンを 44,057 へ追随し全合格。
- 対象既存テスト群：conv-r5-xfunc／adv-b2-wdl／adv-b2-powerapps／lane-a2-wdl-audit／lane-a2-pfx-audit／muse-adv-b1-uivision／exp2-x6-powerapps（163件）、CFN・FX 系10ファイル（175件）、muse-fix-batch4-cfn（23件）— 全合格。
  - 注：muse-fix-batch4-cfn の deep nesting 1件が負荷時に一度失敗したが、原因はエンジンの壁時計予算（1,200ms）であり、土台ツリー（65f4ec1 無変更）でも同条件で再現しうるフレークと切り分けた（両ツリーで再実行し全合格を確認）。本レーンの変更とは無関係。
- 全体スイート（TZ=Asia/Tokyo）：**8,718件・pass 8,715・fail 2・skip 1**（土台の 8,709 件＋本レーン新規9件＝8,718 で件数が整合）。fail 2件はいずれも cmd 種別のパス上限テスト（tests/cmd.test.js）が約10秒で打ち切られたもので、本レーンの変更（CFN 文面・Power Fx エンジン）とは無関係。土台ツリー（65f4ec1 無変更）でも同テストが単体実行で fail することを確認済みであり、負荷依存の既存フレークとして切り分けた（cmd は他レーン担当。統合時に静かな負荷での再確認を推奨）。

## 7. 変更ファイルとコミット

- `js/types/cloudformation/reference-advanced-part1.js`〜`part8.js`：Tag ブロック128件の文面是正。
- `js/types/powerapps/semantics-advanced.js`：asRecordRow 追加と各消費点への適用。
- `js/types/powerapps/index.js`：LookUp の戻り値・絞り込み式スコープの正規化。
- `tests/muse-exp-e8-cfn.test.js`：総列挙数ピンの追随（44,057）と来歴訂正コメント。
- `tests/conv-r6-xfunc.test.js`：新規回帰テスト。
- `docs/audit/CONV-R6-XFUNC.md`：本報告書。
- 共有ファイル（台帳・state file・PROGRESS・DEVELOPMENT）は変更していない。precache 再生成なし。GitHub 書き込み0件。
