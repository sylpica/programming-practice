# 収束ラウンド1 監査報告書 — C#／JavaScript レーン

- 対象：プログラミング練習アプリ、C# 種別と JavaScript 種別（基礎＋高度差分）
- 土台：正本 HEAD **b582758** のコピー（`work/conv-r1-csharp-js/`）で作業。共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）には触れていない。precache は再生成していない。
- 重点：E4（C# 対応化：TryParse 群・静的定数・Array.Rank／LongLength、TimeSpan 文法の是正、「-0」表示バグ修正）、E2（JS Date ローカル時刻18件の Asia/Tokyo 規約対応化、ロケール依存6件の残置）
- 一次情報：実 .NET（ローカル SDK 8.0.428、`~/dotnet`、InvariantCulture）と実 Node（TZ=Asia/Tokyo）での実走測定。台帳 `docs/audit/muse/consolidated-residual-register.md` の登録済み残件・観測事項は新規欠陥として数えていない。

## 結論

- **新規の実質的欠陥 7 件を発見し、全て自ツリーで修正＋回帰テスト追加済み**（C# 6件 CSN-1〜CSN-6、JavaScript 1件 JSN-1）。
- **新規の観測事項 1 件**（TimeSpan.Parse の最大値境界での表示精度）を未修正で記録し、台帳への登録を統合者へ申し送る（§4）。
- E4／E2 の対応化群そのもの（TryParse 群・静的定数・Array.Rank／LongLength・「-0」修正・Date ローカル時刻18件）は実物照合で正しいことを確認した。欠陥は全て、その周辺の未照合だった表面（演算子・空白集合・境界値）から出た。

## 1. 新規欠陥（C#）— 全て修正済み

### CSN-1 TryParse の空白集合が .NET と不一致
- 実 .NET の数値・真偽値パースが切り取る空白は `[\t\n\v\f\r ]` のみ。**NBSP（U+00A0）と全角空白（U+3000）は受理されない**（int／double／bool／float／各整数型の TryParse、Parse 系で実測）。
- アプリは JS の `trim()` 意味論で両者を受理し、`int.TryParse("\u00A042", out n)` が True／42 を返していた（誤値）。
- 修正：`js/core/c-family.js` に `trimNetNumberText()` を追加し、TryParse の全5箇所の切り取りを差し替え。TimeSpan.Parse は実 .NET でも広い空白集合（char.IsWhiteSpace）を受理するため対象外（実測で確認済み）。
- 検証：NBSP／全角混入は全型で False に、タブ・改行は従来どおり True。

### CSN-2 TimeSpan.Parse の秒の小数（7桁超）を一律拒否していた
- 実 .NET は小数部の桁数に上限がなく、拒否（OverflowException）は桁数 n・数字列の整数値 D に対して **n ≥ 8 かつ D > min(10^(n−1) − 1, 268435455)** のときだけ（桁数ごとに二分探索＋40件超のスポット照合で確定）。ティック換算は正確値の四捨五入（round-half-up）で、受理された小数は秒への繰り上がりを起こさない。
- アプリは「8桁以上は一律 OverflowException」としており、`"00:00:00.00000001"`（実物は 0 ティックで受理）等が誤って拒否されていた。
- 修正：`js/types/csharp/advanced-engine.js` の `parseTimeSpanValue` を BigInt による正確計算へ書き換え（拒否条件・丸め・MaxValue 境界の小数ティック比較 4775807／4775808 を実装）。`TimeSpan.TryParse` も同じパーサを共有するため同時に是正。E4 時点の「7桁モデル」という古いコメントも実態に合わせて書き換えた。

### CSN-3 TimeSpan の分・秒要素の桁数制限
- 実 .NET は要素の桁数無制限（`"1:002"` → 01:02:00、`"1:0000000000000000002"` も受理。値の範囲超過は OverflowException）。
- アプリの正規表現が `(\d{1,2})` で3桁以上を形式エラーとして拒否していた。
- 修正：分・秒要素を `(\d+)` へ変更（既存の >59 判定が実物どおり OverflowException を出す）。

### CSN-4 DateTime の MaxValue 付近の加減算が化けていた
- 根本原因：内部キー（ミリ秒の倍精度）で MaxValue が 10000-01-01 00:00:00 へ丸め上がり、`MaxValue.AddDays(0)` が虚偽の ArgumentOutOfRangeException、`AddDays(-1)` が 12/31 00:00:00（実物は 12/30 23:59:59）を返すなど、最終日境界の加減・比較・差分が系統的にずれていた。
- 修正：`advanced-engine.js` に日番号＋時刻成分の正確な比較・差分・加算ヘルパー（`compareDateTimeExact`／`dateTimeDiffMs`／`dateTimeAddMsExact`）を新設し、`addMs`・AddMonths／AddYears・Subtract(DateTime)・Equals／CompareTo（インスタンス・静的とも）・共有の `valueEquals`／`compareValues` を付け替え。
- 検証：AddDays(0)＝MaxValue、AddDays(-1)＝12/30 23:59:59、AddHours(-1)＝22:59:59、AddSeconds(-1)＝23:59:58、AddDays(-30)＝12/01、AddDays(1)／AddMilliseconds(0.0001) は ArgumentOutOfRangeException、Subtract の差分 3652059 日、全て実物一致。

### CSN-5 DateTime／TimeSpan の二項演算子が JS のオブジェクト意味論に落ちていた
- `__adv` オブジェクトが「参照型」として基底の JS 意味論へ落ち、`==` は常に False、`<`／`>` は常に False、`!=` は常に True、`>=`／`<=` は常に True。さらに `ts + ts`、`dt + ts`、`ts * 2` 等が虚偽の CompileError（「演算する型が一致しません」）で停止していた（実 .NET には演算子が実在する）。
- 修正：`advanced-engine.js` に `advancedBinaryOp()` を新設し、`c-family.js` の `binary()` から接続。実 .NET の演算子意味論を実装：比較は正確比較／TotalMilliseconds、dt±ts・dt−dt・ts±ts は OverflowException 検査付き、ts×n・n×ts・ts/n（スカラー 0 は OverflowException）、ts/ts は double（ゼロ除算は Infinity／NaN になる実物挙動どおり）。型の混在や無効な組み合わせは型名を挙げた CompileError。null オペランドは既存の null 経路（`ts == null` → False、CS0472 相当）を保存。TimeSpan の Add／Subtract／Negate メソッドも同じ OverflowException 検査へ統一。
- あわせて実測で確定した事実：`ts % ts` は実 .NET に演算子が無く CS0019（コンパイルエラー）が正しい。

### CSN-6 単項マイナスが TimeSpan で NaN を返していた
- `-TimeSpan.FromSeconds(5)` が素の数値 NaN を返していた（実物は負の区間）。`-DateTime` も NaN（実物は CS0023 コンパイルエラー）。
- 修正：`advancedUnaryOp()` を新設し `c-family.js` の単項読みへ接続。-ts は OverflowException 検査付きの符号反転、+ts は恒等、DateTime への -／+／! と TimeSpan への ! は CompileError。未知値・通常の数値の経路は基底と同一結果を維持（被演算子は1回だけ評価）。

### 付随する是正（説明文）
- CSN-4 の修正により、`js/types/csharp/reference-advanced.js` の DateTime.MaxValue 項目にあった注意書き（「内部キーの都合で最終日の境界付近では端数が丸められる場合があります」）が実態と食い違うため、当該 caution を空にした（status は supported のまま維持）。**統合者はこの文面変更を把握すること。**

## 2. 新規欠陥（JavaScript）— 修正済み

### JSN-1 Date モデル値が数値・関係・文字列の変換文脈で素のオブジェクトとして扱われていた
実 JavaScript では Date は ToPrimitive／valueOf で時刻値（数値）へ、文字列文脈では文字列形へ変換されてから演算される。モデル値を素のオブジェクトとして基底／ホストへ渡していたため、以下の誤値が黙って出ていた（いずれも実 Node との差分で確認）。

| 表面 | アプリ（修正前） | 実 Node |
|---|---|---|
| `a - b`／`a - 1`／`a * 2` | NaN | 86400000／1704153599999／3408307200000 |
| `a > b`／`a <= b` | false／true（逆転） | true／false |
| `a > 0` 等 Date 対数値の関係演算 | false | true |
| Invalid Date の `x <= y` | true | false（NaN 比較は全て false） |
| `+a`／`-a`（単項） | NaN | 時刻値／その負値 |
| `d++` | NaN | 時刻値+1（数値） |
| `Math.max(a, b)` 等 Math 系 | NaN | 時刻値での計算 |
| `Math.floor(a)`／`Math.abs(a)`（基礎側スイッチ） | NaN | 時刻値 |
| `isNaN(a)`／`isFinite(a)` | true／false（逆転） | false／true |
| `encodeURI(a)` | `"[object Object]"` の符号化 | モデルの文字列形の符号化 |

- 修正：`js/types/javascript/index.js` の `binary()` に Date 変換ブロックを追加（数値・関係演算は時刻値、`==`／`!=` で相手が数値・文字列・真偽値のときはモデルの文字列形へ変換。`===` と同一性意味論は不変）。単項 -／+ の読み、increment フック、基礎側 `Math.abs／floor／round` スイッチにも時刻値変換を追加。`js/types/javascript/advanced-engine.js` には `numericValue()` ヘルパーを追加して Math 系委譲（mathCall）と isNaN／isFinite へ適用し、encodeURI 系は `modelToString()` の文字列形へ変換してから委譲するよう変更。
- 不変を確認した表面：`+` の文字列連結（登録済みの UTC 暗黙文字列規約どおり）、`a == a` 等の同一性、Number.isNaN／Number.isFinite（変換しないのが実仕様）、parseInt／parseFloat（文字列化経由で NaN が一致）、JSON 化（toJSON）、Number(a)（B5 で対応済み）。
- Math.sumPrecise の要素に Date を渡す場合は従来どおり名前付き TypeError で停止する（B5 の裁定済み表面であり、黙った誤値ではないため変更していない）。

## 3. 差分照合の内訳（対応化群の再照合）

### C#（実 .NET との機械突合）
- TryParse 群：共通 877 行を突合し、残差分 6 件は全て非欠陥（float 表示のハーネス側アーティファクト 1件、long／ulong の64ビット値が「実行時に決まる」扱いという登録済み設計 5件）。エスケープ記法のアーティファクト 24 行は除外（アプリ側は `\uXXXX` を名前付きで正直に停止する登録済み制限）。
- TimeSpan 群：共通 67 行の残差分 3 件は全て §4 の観測事項（境界表示精度）。アプリ側のみの追加 38 行は測定済み規則（小数ルール・要素桁数・空白集合）でスポット検証済み。
- E4 の静的定数・Array.Rank／LongLength・「-0」表示修正は保持を確認（`Parse("-00:00:00")` → 00:00:00、FromMilliseconds(-0.4) → -00:00:00.0004000、FromMinutes(-30) の Hours／Minutes＝0／-30）。
- C# 残置138件（RG-689 の分類）から 18 件を抜き取り、停止理由が実態と一致することを確認（宣言の壁・ラムダ・カルチャ・decimal・画面制御・ref 等、いずれも正直な名前付き理由）。誤値・虚偽理由なし。

### JavaScript（実 Node・TZ=Asia/Tokyo とのバッテリー照合、55件）
- JSN-1 の valueof-arith は修正により一致。
- 残差分 13 件は全て登録済み・開示済み：年0年・99年・負年（歴史的オフセット LMT +0918 を再現しない旨の RG-686 開示、実測差は 1,139,000 ミリ秒＝18分59秒で一致）、複数引数コンストラクタの UTC 解釈（リファレンス項目に開示済み）、暗黙文字列化の UTC 形式（登録済み規約。明示 toString() は JST 形式で実物一致）、ロケール依存6件（名前付き未確認で停止＝登録済み残置）、Array[Symbol.species]（名前付き未対応＝登録済み）。
- 境界ケースは実物一致：月末繰り上がり（1/31 の setMonth → 3/2）、setDate(0／32／100)、うるう年 1900／2000／2100、setFullYear のうるう→平年、Invalid Date の getter（NaN）と setFullYear での復活（ECMA の癖まで一致）、オフセットなし ISO のパース、Date の絶対範囲 ±8640000000000000（超過は Invalid Date）、Date.now()／引数なし Date() は「実行時に決まる」の正直な扱い。

## 4. 観測事項（未修正・台帳登録を申し送り）

- **TimeSpan.Parse の最大値境界での表示精度**：`TimeSpan.Parse("10675199.02:48:05.4775807")`（＝MaxValue）は受理されるが、表示が `10675199.02:48:05.4776250` になる（実物は .4775807。誤差 443 ティック≒0.0443 ミリ秒）。MinValue 側も同様。根本原因は TimeSpan の TotalMilliseconds が倍精度で保持されるモデル表現そのもので、是正には BigInt ティックへの表現変更が必要（本レーンの範囲・リスクを超える）。RG-689 は静的 MaxValue／MinValue メンバー自体の未対応を本精度問題で開示しているが、Parse 経由の表示には開示がない。**推奨：RG-689 の隣に「モデルの精度による残置」として登録し、Parse 系項目の説明へ一文追加するかは統合者が判断すること。** 本ラウンドでは新規欠陥として数えず、修正もしていない。

## 5. 実施した角度（カタログ92角度との対応）

### 実施（本レーン範囲）
- A-01 一次情報照合：E4／E2 対応化群を実 .NET／実 Node の実走と項目単位で照合。
- A-02 ブラインド再導出（差分形）：期待値をアプリ出力を見ずに実ランタイム側で独立に生成し機械突合（TryParse 877行・TimeSpan 67行＋追加行・JS 55件）。
- A-03 差分照合対実物：構造化バッテリーによる差分照合として実施（ランダムファズではなく境界狙いの網羅バッテリー）。
- A-05 演算子優先順位・結合性：差分表面（二項・単項・複合代入・増減）について実施。
- A-06 型×比較演算子マトリクス：DateTime／TimeSpan／Date × 比較演算子の行列を実施（CSN-5／JSN-1）。
- A-07 truthy／falsy：TryParse 結果の条件位置、Date の関係式の分岐、Boolean／! を実施。
- A-08 短絡評価：C# の &&／||（__adv では CompileError を確認）、JS の &&／||／! を実施。
- A-09 算術セマンティクス横断：両言語の差分表面で実施。
- A-10 数値の極端値・伝播：MaxValue／MinValue 境界、Date の絶対範囲を実施。
- A-11 オーバーフロー・除算の境界：TimeSpan の拒否境界（桁数×値の二分探索）、ts/ts のゼロ除算を実施。
- A-12 未初期化・初期値：TryParse の out 変数の失敗時値（実物どおり default）を実施。
- A-14 非決定要素の宣言一貫性：Date.now()／引数なし Date() の「実行時に決まる」扱いを実施。
- A-16 日付・時刻と書式化：本レーンの中核として実施。
- A-17 値表示形式の体系照合：TimeSpan／DateTime／Date の表示形を全表面（出力・連結・JSON）で実施。
- B-01／B-02 パーサ受理・コードリーディング：差分表面の受理／拒否バッテリーとして実施。
- B-04 エスケープ・文字列リテラル形式：C# の `\uXXXX` の名前付き停止（登録済み制限）を確認。
- B-13 退化入力：空文字・不正形式・境界文字列のパース群を実施。
- B-14 貼り付け由来の入力文字：NBSP／全角空白／タブ・改行の混入を実施（CSN-1 の発見角度）。
- B-16 Unicode・日本語文字列：空白集合の Unicode 範囲を実物と照合。
- C-07 合成プログラム検証：複合代入・out 変数への演算・入れ子式で実施。
- C-10 組み込み関数バッテリー：対応化した関数群の体系照合として実施。
- C-12 宣言と振る舞いのマトリクス：対応化項目の宣言⇔実挙動、残置18件の理由⇔実態を実施。
- F-01 関数挙動の全数検証：対応化群について (a) 典型値 (b) 境界値 (c) 異常値 (d) 組み合わせ を実施（カバレッジは差分照合行数が台帳代わり）。
- F-04 リファレンス文面の正確性：DateTime.MaxValue の陳腐化した注意書きを発見・是正。TimeSpan.Parse 項目の開示不足は §4 で申し送り。
- M-01 エラーメッセージ監査（部分）：新規・既存の停止理由文が実態を指すかを再現で検証（残置18件サンプル含む）。
- E-07 テスト実測：§6 のとおり。

### N/A（理由付き）
- A-04：本レーンの2言語は実物が存在するため対象外（実物照合で代替済み）。
- A-13 スコープ、A-15 入力モデル、B-03 位置マトリクス、B-05 コメント、B-06 字句境界、B-07 文字列スライス境界、B-08 大小文字規則、B-09〜B-12 エラー系バッテリー、B-15 行末・文字コード、B-17 制御フロー脱出：基礎範囲は前ラウンドまでに実施済みで、本ラウンドの差分（E4／E2 対応化）に変更がない表面のため対象外。差分に触れる部分（B-04／B-13／B-14／B-16）は実施済み。
- A-18 ナレーション、C-01〜C-06 パス系、C-08／C-09 教材コーパス、C-11 公式カタログ、C-13 メタモルフィック、C-14 再実行独立性、C-15 大きな状態、C-16 パスソート、N-01 説明文の正確性、T-01 テンプレート説明：テンプレート・パス列挙・教材は本レーンの差分範囲外（エンジン意味論の差分のみが対象）。
- D 群（D-01〜D-17）：実ブラウザ・UI の角度は本レーン（サブエージェント環境）では実施不能かつ担当外。統合側／親側の実施に委ねる。D-08／F-04 に相当するリファレンス文面の点検は実施済み。
- E-01／E-03／E-04／E-05／E-06／E-08／E-09／E-10／E-11、S-01、P-01、A-01（アクセシビリティ）：保存・公開・性能・基盤の角度は本レーンの差分範囲外（precache については §6 で分離報告）。
- F-02 リファレンス完全性、F-03 用語集、D-17（文書ドリフト）：台帳・カタログ・文書の統合は統合者の担当であり、本レーンでは共有ファイルに触れない決めのため対象外。
- X-01 表示安全性：表示経路（UI）側の角度であり本レーン対象外。

## 6. ゲート結果

### 全体テスト（自ツリー、`node --test tests/*.test.js`）
- UTC：7,799件中 7,798 通過・**失敗1件**。Asia/Tokyo：7,799件中 7,798 通過・**失敗1件**。再実行（UTC）では失敗2件。
- 失敗は全て、自レーン外の重い列挙テストが実時間の探索上限で打ち切られたフレークと裁定する。根拠：(1) 失敗の署名が一貫してアプリ自身の正直な上限停止（「探索上限で説明を停止しました」「変換の探索上限で停止しました」、パス数が上限 2,000 に届かず 1 で停止）であり、誤値の類ではない。(2) 対象は cmd のパス上限（2,000）テスト、R の非心カイ二乗（極端な非心パラメータ）、VBA マクロ直積のパス上限テストで、いずれも本レーンの変更ファイル（C#／JS エンジン）を通らない。(3) 土台ツリー（repo-reffix）の対照実行は UTC で **7,771件・全通過・失敗0**。(4) 単独実行では adv-b4s-fix 10/10、audit 1,545/1,545、powershell 104/104 が全通過し、cmd は同一ツリーで失敗→通過と揺れた（実時間予算テストが共有CPU 1.5コアの絞りで揺れる既知のパターン）。(5) C#／JS 関連のテストと本ラウンドの新規回帰テスト27件は全ての実行で通過した。
- 件数の内訳：土台 7,771件＋新規回帰テスト27件＋（数え方の差1件）＝7,799件。スキップ1件は既知の RG-684（adv-b4-r-data2 の物理照合）。

### precache の分離
- precache は再生成していない（本レーンの決め）。ただし precache 系テスト（tests/muse-precache-closure.test.js、5件）は単独実行で全通過した：変更した5ファイルは既に収載集合に含まれており、新規ファイルはテスト2件と本報告書のみ（アプリ資産ではない）ため、マニフェストの再生成なしでも閉包・振り分けの検証は壊れていない。統合時に precache を再生成すれば通常どおり追随する。

### native-audit（`tests/native-audit.py`、dotnet を PATH に通し stdin を閉じた完全形）
- C：356 checks・mismatch 0。C++：356 checks・mismatch 0。Python：356 checks・mismatch 0。
- C# セクションはスクリプト自身がスキップした（`dotnet new` が現在の実行環境で segfault し、プロジェクト雛形を作成できないため）。これはコードの問題ではなく環境の制約であり、土台統合時（修正バッチ35）の記録では C# ネイティブ 59/59・all_passed だったこと、本ラウンドの C# 検証は実 .NET ハーネスとの差分照合（§3）で別途完了していることを付記する。統合者は native-audit の C# セクションを健全な環境で再実行すること。

## 7. 変更ファイル一覧

- `js/core/c-family.js`：CSN-1（trimNetNumberText と TryParse 5箇所）、CSN-5／CSN-6 の接続（advancedBinaryOp／advancedUnaryOp の呼び出し）。
- `js/types/csharp/advanced-engine.js`：CSN-2／CSN-3（parseTimeSpanValue の書き換え）、CSN-4（正確な日付比較・差分・加算）、CSN-5／CSN-6（演算子の実装）、TimeSpan メソッドの OverflowException 統一。
- `js/types/csharp/reference-advanced.js`：DateTime.MaxValue 項目の陳腐化した注意書きを除去（§1 付随是正）。
- `js/types/javascript/index.js`：JSN-1（binary の Date 変換、単項 -／+、increment、基礎側 Math.abs／floor／round）。
- `js/types/javascript/advanced-engine.js`：JSN-1（numericValue ヘルパー、mathCall、isNaN／isFinite、encodeURI 系）。
- `tests/conv-r1-csharp.test.js`（新規、15件）、`tests/conv-r1-javascript.test.js`（新規、12件）。
- 本報告書 `docs/audit/CONV-R1-CSHARP-JS.md`。
