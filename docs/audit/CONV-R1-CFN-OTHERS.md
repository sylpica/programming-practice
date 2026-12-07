# 収束判定ラウンド1・CFN／その他種別レーン報告書

- 対象：AWS CloudFormation、PowerShell、Power Automate（デスクトップ）、Power Automate WDL、Power Apps、AutoHotkey v2、UI.Vision RPA、コマンドプロンプト
- 土台：正本 `repo-reffix` HEAD **b582758**（修正バッチ35 統合時点）
- 作業ツリー：`work/conv-r1-cfn-others/`（本報告書と同一コミット）
- 実施日：2026-11-19
- 結論：**新規の実質的欠陥 1件**（PowerShell のリファレンス例が実行不能）を検出し、自ツリーで修正＋回帰テストを追加した。それ以外の重点表面（CFN 全数再照合、docsOnly、Summarize の波及、E2 の開示範囲）では新規欠陥は見つからなかった。登録済み残件・観測事項は新規に数えていない。

## 1. 新規欠陥 CONV-R1-OTH-01（修正済み）

**PowerShell `Set-MarkdownOption` のリファレンス例がアプリ自身の検証で弾かれ、実行できない。**

- 所在：`js/types/powershell/reference-advanced.js` の `Set-MarkdownOption` 項目（status: supported）。
- 旧例：`Set-MarkdownOption -Header1Color ESC[32m`。ここでの "ESC" はエスケープ文字ではなく ASCII の3文字（バイト検証済み）で、エンジンの値検証（`MD_VALUE_RE = /^\[*[0-9;]*?m{1}/`、`js/types/powershell/engine-advanced-cmdlets.js`）に一致せず、学習者が例をそのまま実行すると検証エラーで停止していた。リファレンス例が実行不能なのは実質的欠陥（誤った例＋説明との矛盾）に当たる。
- 裏取り：このモデルの保持値（既定値 `Header1 = "[7m"` 等）は一貫して ESC 文字を含まない表記であり、既存テスト（`tests/lane-a3-psb.test.js`）も引用符付き `'[32m]'` を受理形として固定している。実 PowerShell の `` `e[32m `` 形式は基礎エンジンが `` `e `` エスケープ自体を扱わないため対象外（本件の範囲外として切り分け）。
- 修正：例を `Set-MarkdownOption -Header1Color '[32m]'` に変更し、caution を「このモデルで保持する表記（VT シーケンスから ESC 文字を除いた '[32m]' のような形式）で検証される」と実態に合わせて是正した。エンジン側の変更はなし。
- 修正確認：例スイープで PowerShell の ok 件数が 156 → 157 に増え、当該例がエラーなく実行され、`(Get-MarkdownOption).Header1` が `"[32m]"` になることを確認。
- 回帰テスト：`tests/muse-conv-r1-cfn-others.test.js` の CONV-R1-OTH-01（合成カタログから項目を引き、例そのものを実行して検証）。

## 2. CFN 独立再照合（全数・サンプリングではなく全件）

Resource Specification 272.0.0 の保存済み正本（sha256 `f9971716068fcff2e4af2a30340e9fb4f231126b71eb0a775396659752a50f14`、台帳 RG-693 の記録と一致）から、アプリの生成器とは独立した自作検証器（Python）で期待説明文を再導出し、全項目をバイト単位で突き合わせた。

- 対象 1,798 項目、プロパティ列挙エントリ総数 **44,054**（E8 の申告と一致）
- グローバル Tag セグメントが付く種別 **1,014**（申告と一致）
- プロパティ0件で標準文を保持する種別は登録済みの4件のみ（WaitConditionHandle、Route53::DelegationSet、DevOpsGuru::LogAnomalyDetectionIntegration、ApplicationSignals::Discovery）
- **説明文の不一致 0件**、ステータス異常 0件

加えて、各項目の使用例に現れる `Properties:` 直下のキー（1,794 項目で抽出可能）が、その種別の仕様／採取データに実在するかを全数確認し、**違反 0件**だった。

エンジン面では、docsOnly 種別（AWS::DeviceFarm::Project）を含むテンプレートに未収録注記が付かず、実在しない種別（AWS::Fake::Nope）にのみ注記が付きエラーにはならないことを確認した（回帰テスト CONV-R1-OTH-06）。

## 3. docsOnly 12件の公式ドキュメント突合（再確認）

12件（DeviceFarm 6、GameLiftStreams 2、IoTManagedIntegrations 3、SageMaker 1）について、2026-11-19 時点の公式ドキュメント（docs.aws.amazon.com / docs.amazonaws.cn の CloudFormation リファレンスおよび API 資料）と採取データを突き合わせた。深掘り確認した代表例：

- DeviceFarm::DevicePool：プロパティ6件（名前・必須・型）が公式ページと一致。
- GameLiftStreams::StreamGroup：5件＋LocationConfiguration のサブプロパティ6件が一致（Tags は Map<String> 表記で公式の "Object of String" と整合）。
- IoTManagedIntegrations::ManagedThing：CapabilityReportEndpoint の3プロパティが公式 CFN ページと完全一致。必須は Role のみで API 資料（create_managed_thing の [REQUIRED]）と整合。
- SageMaker::ExperimentTrialComponent：公式ページの7プロパティと一致。Tags の要素型名は公式どおり "TagsItems"（`List<TagsItems>`）であり、採取側の表記は正しい。

いずれも採取データ側の誤りは見つからなかった。docsOnly の正本が文書採取である点は RG-693 の登録どおりで、新規欠陥には数えない。

## 4. 宣言×振る舞いスイープ（全数）と裁定

高度モードをアプリ本体と同じ手順で有効化し、8種別の合成カタログ全項目の使用例を実行して、宣言（対応／未対応／未検証）と実挙動の食い違いを全数照合した（クラッシュは全種別 0件）。

| 種別 | 項目数 | 実行可 | エラー | 備考 |
|---|---|---|---|---|
| cloudformation | （テンプレート系のため別途確認） | — | — | §2・§8 を参照 |
| powershell | 369 | 157 | 212 | 修正前は 156。内訳は下記裁定 |
| powerautomate（デスクトップ） | 15 | 15 | 0 | 全件実行可 |
| powerautomatecloud（WDL） | 137 | 116 | 21 | 対応116が全て実行可、未対応21が全て名前停止（完全一致） |
| powerapps | 221 | 164 | 57 | エラー57は全て未対応／未検証の名前停止。§5 参照 |
| autohotkey | 431 | 92 | 339 | 未対応307＝未対応宣言数と一致。残りは下記裁定 |
| uivision | 133 | 70 | 63 | 下記裁定 |
| cmd | 331 | 63 | 268 | 対応項目のエラー 0件 |

裁定（いずれも新規欠陥ではない）:

- **PS Out-File / Out-String / Tee-Object**（対応宣言）：例が Get-ChildItem のオブジェクト整形に進み未検証停止するが、各項目の caution が「スカラー値のみ対応し、オブジェクトの整形は未検証として停止します」と範囲を開示しており、停止理由も真実。開示済みの部分対応として観測に留める。
- **PS Clear-Variable / Clear-Item / Pop-Location / Import-PowerShellDataFile**：空の既定モデルに対する正直な前提エラー（対象が存在しない旨）で、理由は真実。
- **PS Get-Culture -Name ""**：不変カルチャは収録22件に含まれず、収録範囲を明示した未検証停止。理由は真実で、宣言範囲内。
- **PowerApps Error**：例 `Error({Message: "入力が不正です"})` は関数自体がエラーを投げる設計どおりの挙動。
- **AHK Try/Catch/Finally/Switch 等**：高度モードでは実装済み（基礎モードでは名前停止する旨は semantics の説明が基礎面を指すもの）。Catch 単体・未定義変数を参照する例は断片例であり、停止理由は真実。
- **UI.Vision の対応項目19件のエラー**：既定モデル画面（example.test/form）に存在しない要素・CSV を前提とする公式マクロ例で、欠落を正しく報告している。ThrowError の例は caution どおり「実行すると必ずエラー」の設計。
- **cmd "set environmental variables"**：見出し項目で、caution が「見出し名は未対応として表示し、`set` 自体は基礎層で動く」旨を明示した登録済み設計。

## 5. Summarize パーサ拡張の波及確認（E2 重点）

`js/core/script.js` の `As` 受理は、`dialect === "fx"` かつ被呼名が Summarize の引数内でのみ発火する実装であることをコードで確認したうえで、実地プローブで裏を取った。

- fx 高度モード：`Summarize(..., Sum(ThisGroup, V) As T)` が正しく集計する（結果 `{A: 1, T: 30}`）。`Sum(1 As X)` は受理されない（既存テストで固定済み）。
- fx 簡易モード（高度化なし）：Summarize は「このPower Fx関数は説明に対応していません：Summarize」と名前を挙げて停止する（回帰テスト CONV-R1-OTH-04）。
- JavaScript 方言：`Summarize([1], x As y)` は構文エラーになり、As を受理しない（回帰テスト CONV-R1-OTH-05）。
- R 方言：`summarize(1, y as z)` は構文エラー。
- WDL：独自の ExpressionParser を持ち、共有パーサの経路自体が存在しない。

波及は確認されなかった。

## 6. PowerShell E2 スポット確認

- 自動変数（$PID、$PSHOME、$PROFILE、$Host）：いずれも「実行時に決まる」未検証値で返り、理由文が依存先を正しく述べる。値の捏造なし（RG-686 の登録設計どおり）。
- Get-Culture：返却オブジェクトのプロパティは収録8件ちょうど（Name/DisplayName/EnglishName/NativeName/IetfLanguageTag/TwoLetterISOLanguageName/ThreeLetterISOLanguageName/IsNeutralCulture）。収録外の Parent／LCID は値を作らず無出力（$null 相当）（回帰テスト CONV-R1-OTH-02）。名前照合は大文字小文字を区別せず、未収録名・-ListAvailable は入力を名指しした未検証停止。
- Get-PSCallStack：フレームのプロパティは Command のみ。入れ子呼び出しで `["B", "A", "<ScriptBlock>"]` と内側から並ぶ（回帰テスト CONV-R1-OTH-03）。

## 7. 退化入力・ファズ・テンプレート・到達可能性

- 退化入力バッテリー（空・空白のみ・コメントのみ・未閉じ文字列・括弧のみ等、8種別）：クラッシュ 0件、虚偽原因 0件。観測2点（欠陥ではない）：PAD／UI.Vision で空入力への文言が「JSONが途中で終わっています」（共有 JSON リーダの EOF 文言で、原因の指し先は正しい）、AHK の `if {` でレコード解析由来の文言が出る（実物でも構文エラーになる入力）。
- 変異ファズ：各
...[truncated 7686 chars]