# 拡張統合バッチ4 統合報告（MUSE-EXP-INTEGRATION-4）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ25 統合ツリー（34f08e9、台帳 RG-688 まで）
- 対象： 拡張フェーズ第4ブロック E4（C# 高度差分の未対応156件の対応化）の成果コミット 655001a（ブロック側コピー `work/exp-e4-csharp/`、土台 34f08e9 の直接の子、7ファイル）を正本ツリーへ統合する。E4 の報告書は `docs/audit/EXP-E4-CSHARP.md`。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット 9a1eafb、7ファイル、内容は 655001a と同一）、台帳へ RG-689（163件）を新設した。C# 高度差分の未対応は 156→138（対応化18／新規未対応化0）となり、総数は全種別不変である。アサーションの削除・弱体化は行っていない（E4 側のテスト変更4箇所は §2 のとおり正の照合への置換として検証済み）。`js/core/c-family.js` の変更は全て C# 専用ガード内に限定され、他言語への影響はない。
- 台帳： RG-689 を新設。本バッチ後の累計は 3,633 件／689 グループ（RG-01〜RG-689）。

## 1. 変更ファイル

E4 取り込み分（cherry-pick、7ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E4-CSHARP.md | E4 報告書（新規） |
| js/types/csharp/advanced-engine.js | TimeSpan 文法の実測是正（parseTimeSpanValue の書き換え）、-0 正規化の根本修正（makeTimeSpan）、tryParseTimeSpanValue と advancedStaticMember の新設 |
| js/core/c-family.js | C# 専用ガード内のみ6箇所：静的定数の型推論テーブル追加、__adv 値の同名型変換、静的定数表への追加と advancedStaticMember への委譲、Array.Rank／LongLength のメンバー読み取り、TryParse 型別意味論ブロックの新設、Decimal／DateTime の型別理由文への変更 |
| js/types/csharp/reference-advanced.js | 18件のステータス反転と caution／example の追随、Decimal.TryParse／DateTime.TryParse の理由文是正 |
| tests/adv-b5-catalog.test.js | 分布ピン 284/156 → 302/138（実測の反転18件と一致） |
| tests/adv-b5-csharp.test.js | 変更4箇所（§2 のテスト変更の照合を参照） |
| tests/adv-e4-csharp.test.js | 新規11件。対応化18件の正の照合 |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| docs/audit/muse/consolidated-residual-register.md | RG-689 を新設し、累計を 3,633件／689グループへ更新 |
| PROGRESS.md | 「現在の状態（修正バッチ26 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ26までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-689 へ更新し、修正バッチ26の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成し `--check` 合格を確認（生成ハッシュ1行のみ追随。E4 の変更は遅延資産の内容変更であり、ファイル集合と起動閉包に変化はない） |
| docs/audit/MUSE-EXP-INTEGRATION-4.md | 本報告書（新規） |

## 2. 統合内容（E4 の処置）

対象は C# 高度差分（棚卸し445件＝高度参照リスト440件＋referenceOverrides 5件）の未対応156件。実 .NET 8.0.428 との差分照合で裁定し、対応化18件／残置138件とした。ステータス反転は実施前後の未対応一覧の集合差分で機械確認し、新規に未対応化した項目は0件である。

- **対応化18件**：TryParse 11種（Byte／SByte／Int16／UInt16／UInt32／Int64／UInt64／Single／Boolean／Char／TimeSpan。int／double は B5 で対応済み）、静的定数5件（Math.Tau、UInt64.MinValue、DateTime.MaxValue／MinValue、TimeSpan.Zero）、配列プロパティ2件（Array.LongLength、Array.Rank）。
- **TimeSpan 文法の実測是正**：符号は '-' のみ（'+' は FormatException）、要素1つだけの形は整数の日数のみ、2要素 h:mm は h<=23、3要素は先頭が23以下なら h:mm:ss・24以上なら d:h:m（小数不可）、d.h:mm:ss 形は h<=23、分・秒は59以下、秒の小数は7桁まで、全体の範囲は MaxValue／MinValue まで。すべて実 .NET 実走で確定した。
- **既存欠陥の根本修正**：負の区間のゼロ成分が JS の -0 になり「-0」と表示されていた既存欠陥（土台 34f08e9 でも再現。実 .NET は 0）を makeTimeSpan の -0 正規化で修正した。
- **残置138件の理由分類**（主因で1件1分類）：生成経路（宣言・new）が未対応の型 59／ラムダ・デリゲート依存 33／カルチャ依存 15／実コンソール依存 11／実行時値・参照同一性 6／decimal 型なし 4／64ビット精度 3／型変換・ビュー 3／ref 引数 2／typeof 依存 2。
- **共用ファイルの限定**：`js/core/c-family.js` の E4 変更6箇所は全て `managed`（C#）ガード内または B5 以来の C# 専用型推論テーブル内であり、他言語経路に到達しないことを文脈で確認した。統合ゲートの全スイート（C／C++／JS のテストを含む）両TZ fail 0 が実証である。
- **テスト変更の照合**：tests/adv-b5-csharp.test.js の変更4箇所（未対応検証対象の long.TryParse → DateTime.TryParse への差し替え、UInt64.MinValue の実値 0 への期待変更、TimeSpan.Zero の停止期待の除去、TryParse 停止テストからの実装済み6型分の除去と Decimal／DateTime の型別理由文での存続）で除去された検証は、新規 tests/adv-e4-csharp.test.js（11件）が正の照合として置き換えており、根拠のない弱体化は無いと裁定した。
- **照合証拠**：前任の差分照合バッチ（アプリ側 TSV と実 .NET 側 TSV が432行・バイト同一）を確認し、引き継ぎ担当が TSV 対象外の領域（DateTime 境界値の表示・成分・曜日、Rank／LongLength、TimeSpan 文法の例外種別と ±1tick 境界等）を実 .NET 8.0.428 で独立に再照合して全件一致を確認した。
- **引き継ぎ経緯**：E4 の前任エージェントは報告書とコミットを残さずに終了したため、引き継ぎ担当が作業ツリーを引き継ぎ、全 diff の精読による実装意図の復元、不足していた検証（独立再照合・両TZゲート・フレーク裁定）を実施したうえで報告書とコミットを作成した。前任の変更に誤りは見つからず、差し戻し・復元は行っていない。

## 3. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で統合ツリーを実測した。

- 合成リファレンス総数： **24,592件**（バッチ25から不変）。内訳は対応 9,763／未対応 13,526／未検証 1,303（バッチ25時点の対応 9,745／未対応 13,544／未検証 1,303 から、対応 +18／未対応 −18／未検証 不変）。
- C#（全体 493件＝基礎48＋高度差分445）：対応 355／未対応 138。高度差分445件の分布は対応 307／未対応 138 で、E4 報告書の合成値と一致する。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 4. ゲート

全ての記録編集（台帳・PROGRESS・DEVELOPMENT・precache）の完了後に実施した。

- `npm test`（CI と同一コマンド）： TZ=UTC **7,602件・通過7,601・失敗0・スキップ1**、TZ=Asia/Tokyo **7,602件・通過7,601・失敗0・スキップ1**。総数は修正バッチ25の 7,591件＋新規 E4 テスト11件と一致する。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E4・本統合とは無関係である。統合ツリーでは両TZとも1回の実行で全通過し、フレークは発生しなかった。
- ブロック側ゲートの経緯（台帳 RG-689 にも記録）：ブロック側の JST 実行では `powershell path explosion emits a notice at the shared 2000 path cap` が1件失敗したが、並行負荷下（スイート所要413秒）の壁時計打ち切りであり、同ツリーの単独再実行 104/104・土台対照 104/104 の全通過により環境要因と裁定済みである。統合ツリーの JST 実行では再現しなかった。
- native-audit： **all_passed**（356 checks、C# ネイティブ実行 59/59・スキップ0。dotnet（`~/dotnet`、8.0.428）を PATH に通した完全形で、stdin を閉じて実行。E4 側からの申し送り事項を実施）。
- precache `--check`： 合格（再生成後）。

## 5. 残存事項（未確認・現状維持）

- C# 高度差分の未対応138件は理由分類つきで残置した（§2）。最大の群は、値の生成経路（宣言・new）自体が未対応の型（StringBuilder／Dictionary／Queue／Stack／Random）であり、当該型の生成対応が先行しない限り個別項目の対応化はできない。
- C# のスコープ自体（代表項目のみという U-44 の上限）は本ブロックでは広げていない。スコープ拡大は拡張フェーズ後段の判断事項である。
- TimeSpan.MaxValue／MinValue はミリ秒倍精度モデルで端数を正確に保持できないため未対応を維持し、DateTime.MaxValue の境界付近の加減算で端数が丸められる場合がある旨は caution に開示済みである。
- Array.Rank は宣言型不明の入れ子配列では名前付き停止する仕様を caution に明記済みである。
- 実ブラウザ確認：E4 の変更は C# 種別のエンジン・カタログと比較的小さい共用ガード内に閉じ、UI 変更を含まないため、本統合では実施していない（収束フェーズのブラウザレーンで扱う）。
- 本統合は拡張フェーズの途中経過であり、収束判定ではない。収束判定は拡張完了後の統合ビルドで全角度カタログのラウンドにより行う。
