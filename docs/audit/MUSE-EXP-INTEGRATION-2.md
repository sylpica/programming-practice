# 拡張統合バッチ2 統合報告（MUSE-EXP-INTEGRATION-2）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ22 統合ツリー（e6b3c8d、台帳 RG-685 まで）
- 対象： 拡張フェーズ第2ブロック E2（小種別の未検証解消）の成果コミット 8ea4eff（ブロック側コピー `work/exp-e2-small-unverified/`、土台 e6b3c8d の直接の子、20ファイル）を正本ツリーへ統合する。E2 の報告書は `docs/audit/EXP-E2-SMALL-UNVERIFIED.md`。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット e5a47d3、内容は 8ea4eff と同一）、台帳へ RG-686（85件）を新設した。4小種別の未検証は 83→42（対応化22／未対応化19／残置42）となり、総数は全種別不変である。アサーションの削除・弱体化は行っていない（旧ピン A5-F6 の追随は E2 裁定への期待値の更新のみ）。
- 台帳： RG-686 を新設。本バッチ後の累計は 1,675 件／686 グループ（RG-01〜RG-686）。

## 1. 変更ファイル

E2 取り込み分（cherry-pick、20ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E2-SMALL-UNVERIFIED.md | E2 報告書（新規） |
| js/core/script.js | fx 方言の Summarize 呼び出しに限定したパーサー拡張（「式 As 名前」の受理、+22行） |
| js/types/javascript/advanced-engine.js／index.js／reference-advanced.js | Date 現地時刻系のモデルTZ（Asia/Tokyo）固定実装と caution 開示、Array[Symbol.species] の未対応化、ロケール系6件の残置理由 |
| js/types/imagej/engine-advanced-pure.js／engine-advanced-state.js／reference-advanced.js | 画素・環境依存9件の未対応化（停止理由と caution の統一）、残置4件の理由精緻化 |
| js/types/powershell/engine-advanced-cmdlets.js／reference-advanced.js | Get-Culture／Get-UICulture（-Name・主要22カルチャ）と Get-PSCallStack（Command のみ）の対応化、9件の未対応化、残置の理由 |
| js/types/powerapps/semantics-advanced.js／reference-advanced.js | Summarize の ThisGroup 評価の実装と対応化 |
| tests/adv-b2-powerapps.test.js／tests/adv-b3-imagej-state.test.js／tests/adv-b3-powershell.test.js／tests/adv-b5-catalog.test.js／tests/adv-b5-javascript.test.js／tests/lane-a3-ijb.test.js／tests/lane-a3-psb.test.js／tests/muse-lane-a5-exec.test.js | 裁定への照合テストの追加・追随（A5-F6 の getHours 期待を JST の 9 へ更新を含む） |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| docs/audit/muse/consolidated-residual-register.md | RG-686 を新設し、累計を 1,675件／686グループへ更新 |
| PROGRESS.md | 「現在の状態（修正バッチ23 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ23までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-686 へ更新し、修正バッチ23の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成（E2 のエンジン・カタログ変更に伴うハッシュ更新） |
| docs/audit/MUSE-EXP-INTEGRATION-2.md | 本報告書（新規） |

## 2. 統合内容（E2 の処置）

対象は4小種別の未検証 83件（PowerShell 40／JavaScript 25／ImageJ 13／Power Apps 5）。各項目を一次資料／実ランタイムで1件ずつ裁定し、確定できたものを対応へ、意味論は確定するがモデルで再現できないものを未対応（理由つき）へ、決着できないものを未検証のまま理由を明記して残した。

- JavaScript（25件 → 対応18／未対応1／残置6）：Date 現地時刻系18件を、モデル上のタイムゾーンを Asia/Tokyo（UTC+9、夏時間なし）に固定する規約で対応化した（+9時間シフトした Date の UTC ゲッター／セッターへ委譲する純粋算術でホストTZ非依存に実装し、caution に開示文面を統一）。Node v24（TZ=Asia/Tokyo）との差分照合は代表10時点で 9/10 完全一致し、唯一の差異（西暦0年）は実 Asia/Tokyo の地方平均時による開示済みの歴史的オフセット非再現の範囲内。Array[Symbol.species] は意味論が確定するがモデルにコンストラクタ値が無いため未対応化した。残置6件は全てロケール依存で、TZ 固定の規約では確定できない。
- ImageJ（13件 → 未対応9／残置4）：画素・環境依存の9件（doWand、floodFill、imageCalculator、List.setMeasurements、List.setCommands、Roi.setPolygonSplineAnchors、Roi.setPolylineSplineAnchors、Plot.getFrameBounds、Image.paste）を、意味論は確定するがモデルの保持情報からは再現できないため未対応化した。Fit.plot（Fitter.java 本体が一次情報として取得できず）と IJ.getFullVersion（対象版 1.54p のビルド番号が一次情報で確認できず）は理由を精緻化して残置し、getImageInfo、Overlay.xor も理由明記で残置した。
- PowerShell（40件 → 対応3／未対応9／残置28）：Get-Culture／Get-UICulture は -Name 指定時に .NET カルチャデータから確定できる主要22カルチャに限り対応化した（収録プロパティは8件のみで caution で開示し、英語名・現地名は .NET（ICU）形式を Node の Intl 合成と突き合わせて収録。引数なしは未確定値、-ListAvailable と収録範囲外の名前は未検証で名指し停止）。Get-PSCallStack はフレームの Command のみを対応化した（位置情報は含めない旨を開示）。履歴系など9件を未対応化し、残置28件は cmdlet 14件（Get-Verb は一次情報が完全性を保証しないため裁定どおり）と自動変数14件（未確定値を返す方式が確立済みで現状維持）である。レジストリ実測（CMDLETS 250件）は run 56→59／unsupported 168→177／unverified 26→14。
- Power Apps（5件 → 対応1／残置4）：Summarize を Microsoft Learn の仕様で対応化した。パーサー拡張は fx 方言の Summarize 呼び出し引数内に限定され（`js/core/script.js` の +22行）、他方言・他呼び出し・簡易モードの挙動は不変である。集計式は ThisGroup を対象に評価し、グループの出現順は元データの初出順とし、Learn 公式例の形で照合した。型オブジェクト4件（AsType、IsType、RecordOf、Type）はモデル欠如のため対象外・現状維持とし、既存の未確認事項（Blank() = 0 等、RG-645）も変更していない。
- 旧ピンの追随1件：muse-lane-a5-exec の A5-F6（getHours の未確認停止を期待）は、E2 裁定への追随として JST の 9 を返す期待へ更新した。

## 3. 台帳登録（RG-686）

RG-686 は85件で構成する：JavaScript の対応化18件・未対応化1件・残置6件、ImageJ の未対応化9件・残置4件、PowerShell の対応化3件・未対応化9件・残置28件、Power Apps の対応化1件・残置4件、旧ピン（A5-F6）の追随1件、統合ゲートの結果1件。累計は元項目 1,590＋85＝**1,675件**、統合 **686グループ**（RG-01〜RG-686）。

## 4. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で実測した。

- 合成リファレンス総数： **24,592件**（バッチ22から不変）。内訳は対応 9,232／未対応 13,542／未検証 1,818（バッチ22時点の対応 9,210／未対応 13,523／未検証 1,859 から、対応 +22／未対応 +19／未検証 −41）。
- 対象種別の合成値： JavaScript 528件＝対応360／未対応162／未検証6、ImageJ 566件＝対応509／未対応53／未検証4、PowerShell 369件＝対応152／未対応189／未検証28、Power Apps 221件＝対応165／未対応52／未検証4。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 5. ゲート

全ての記録編集の完了後に実施した（RG-630 の教訓）。

- `npm test`（CI と同一コマンド）： TZ=UTC **7,588件・通過7,587・失敗0・スキップ1**、TZ=Asia/Tokyo **7,588件・通過7,587・失敗0・スキップ1**。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E2・本統合とは無関係である。
- native-audit： all_passed（stdin を閉じて実行。本環境では dotnet 不在のため C# ネイティブ照合はスキップされ、その旨の警告が出力された）。
- precache `--check`： 合格（再生成後）。
- F-02 系の合成突合せ： 総数 24,592・異常0（§4）。

## 6. 残存事項（未確認・現状維持）

- JavaScript のロケール系6件は未検証のまま残置した（実行環境のロケールデータで結果が決まり、TZ 固定の規約では確定できない）。
- ImageJ の Fit.plot は Fitter.java 本体の一次情報が取得できれば確定できる候補として残る。IJ.getFullVersion は対象版のビルド番号が一次情報で確認できれば確定できる。
- PowerShell の Get-Verb は一次情報（Learn）が承認済み動詞の完全な一覧を保証しないため残置した（実 pwsh があれば実測で確定できる）。自動変数14件は未確定値を返す方式で現状維持する。
- Power Apps の型オブジェクト4件は型を値として扱うモデル拡張が必要であり、対象外・現状維持とした。Learn 例の Concat 3引数（区切り文字）形は基礎 Concat の別件として範囲外に記録した。
- 実ブラウザ確認：E2 の変更は4種別のエンジン・カタログと fx 方言限定のパーサー拡張に閉じ、UI 変更を含まないため、本統合では実施していない（親側の確認対象として残す）。
- 本統合は拡張フェーズの途中経過であり、収束判定ではない。収束判定は拡張完了後の統合ビルドで全角度カタログのラウンドにより行う。
