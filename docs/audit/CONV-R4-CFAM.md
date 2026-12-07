# CONV-R4-CFAM（収束判定ラウンド第3試行 CFAM レーン報告書）

対象ビルド：統合バッチ45（HEAD 2500b18）。作業ツリー：`work/conv-r4-cfam/`。

> 本報告書は、レーン担当が最終報告を出す前に終了したため、親（Muse）がツリーの差分・新規テスト・実測ハーネス（/tmp/csfuzz、実 .NET 比較 5,933 行）を直接検証して補完した。検証内容：新規テスト tests/conv-r4-cfam.test.js（14件）＋ tests/adv-b5-csharp.test.js を親が再実行し 58件全合格。実 .NET 側の数値主張は、レーンの実測ハーネスとコード内コメントの記録に基づく（親の独立 dotnet スポットチェックは、実行環境の不調（dotnet のセグメンテーション障害）によりバッチ46統合検証へ送る）。

## 判定：新規の実質的欠陥1家族（C# 標準数値書式の文化・丸め）を是正。保持確認は全て合格

## 保持確認（担当1・再実測）

- 第2試行の是正（Math.Max/Min/Sign decimal の名指し停止、Math.Clamp decimal、Math.Atan2/Pow/Log decimal の停止形、TimeSpan From* の ticks 切り捨て、CFAM-1 placeholders 変換、CFAM-4 汎用ガード、bind_back の名指し停止）は全て保持（新規テスト R4-1 で固定）。
- NOEXIST 注意書き（bind_back、ranges::shift_left/right、*_range、span::at、optional::begin/end）は g++ 13.3 -std=c++23 の負例コンパイルで現行性を確認。
- 拡張候補（ranges fold 家族、accumulate 述語形、C# 文化プロバイダ過負荷）は未対応のまま正直に停止（R4-4）。F5 家族（未定義レシーバの帰属）は C 系で再発なし（R4-4）。

## 新規欠陥：C# 標準数値書式（F／N／P／E／G）が不変文化圏の既定値と誤った丸めを返していた

DateTime 文化の兄弟面掃引（担当2）で発見。実 .NET（ja-JP）との実測で確定した相違は5点で、いずれも無言の誤値：

1. **F／N の既定小数桁**：アプリは不変文化圏の 2 桁。ja-JP の NumberDecimalDigits は **3**。double 経路・decimal 経路の双方を是正。
2. **P の形**：アプリは "25 %"（空白あり）。ja-JP の PercentPositivePattern=1 は **"25%"**（空白なし）。既定桁も 3 に是正。
3. **丸め規則**：アプリは JS の toFixed／toExponential（最短表現に対する tie の away-from-zero）。実 .NET の標準書式は **double の正確な10進展開に対する half-to-even**（実測：0.125 の F2 は "0.12"、2.5 の F0 は "2"、3.5 の F0 は "4"）。是正はビットパターンから正確な10進展開を BigInt で構成する実装（csExactDigits／csRoundSig／csFixedText／csSciText／csGeneralText）。
4. **G の精度指定が無視されていた**：桁数指定つき G は有効数字として効くよう是正（実測：G5 の π は "3.1416"、G3 の 123456 は "1.23E+05"、G17 の 0.1 は "0.10000000000000001"）。
5. **小文字指定子の描画**：e 指定でも指数部が大文字 E になっていた（double・decimal 双方）、x 指定でも16進が大文字化していた（大文字化済み spec との比較バグ）。生の指定子で判定するよう是正。

対照確認：カスタム書式（formatCustomNumeric）は最短桁への half-away-from-zero が実測規則（CS-F07）であり、標準書式の規則に合わせないことを明示的に維持した（R4-2対照テスト）。

ピン修正：tests/adv-b5-csharp.test.js の "{0:P0}" 期待値 "25 %" → "25%"（1行。実 .NET ja-JP の実測に基づく）。

## 文化の他の面（担当2の残り、R4-3）

- DateTime の文化依存面は第2試行の是正のまま ja-JP で保持。
- TimeSpan の標準書式 c／g／G は実 .NET と一致。
- Parse 系（日付・数値）の解釈は ja-JP の実測と一致。

## 変更ファイル

- js/types/csharp/advanced-engine.js（是正本体）
- tests/adv-b5-csharp.test.js（ピン修正1行）
- tests/conv-r4-cfam.test.js（新規14件）
- 本報告書

GitHub 書き込みコール数：0件。コミットは書き込み障害（EPERM）のため親が解消後に実施する。
