# EXP-E4：C# 高度差分 未対応156件の対応化（拡張ブロック E4 報告書）

## 0. 引き継ぎ経緯

前任エージェントが報告書とコミットを残さずに終了したため、本報告書は
引き継ぎ担当が作業ツリー（土台 34f08e9＋未コミット変更）を引き継ぎ、
全 diff を精読して実装意図を復元し、不足していた検証（独立再照合・
両TZゲート・フレーク裁定）を実施した上で作成した。
前任の変更に誤りは見つからず、差し戻し・復元は行っていない。

## 1. 対象の実測母数

C# 高度差分は棚卸し 445件（高度参照リスト 440件＋referenceOverrides 5件）。

| | 対応 | 未対応 | 未検証 | 合計 |
|---|---|---|---|---|
| 実施前（高度リスト） | 284 | 156 | 0 | 440 |
| 実施後（高度リスト） | 302 | 138 | 0 | 440 |
| 実施後（合成・上書き5件は全て対応で無変更） | 307 | 138 | 0 | 445 |

ステータス反転は正確に **18件**（unsupported→supported のみ。新規に
未対応化した項目は0件）。前任が残した実施前の未対応一覧
（/tmp/e4-unsupported.txt、156行）と実施後の一覧の集合差分で機械確認した。

## 2. 対応化した18件の内訳

- **TryParse 11種**：Byte／SByte／Int16／UInt16／UInt32／Int64／UInt64／
  Single／Boolean／Char／TimeSpan（int／double は B5 で対応済み）。
  整数型は NumberStyles.Integer の受理形（前後空白と先行符号のみ、
  桁区切り不可、BigInt で範囲判定）。安全な精度範囲を超える64ビット
  成功値は Int64.Parse と同じく未確定値として out に書く（成否は true）。
  Single は double と同じ受理形を float に丸め、溢れは ±Infinity、
  下方溢れは 0 で true。Boolean は空白除去後の True／False のみ。
  Char は空白を除かず長さ1のみ。TimeSpan は Parse と文法を共有。
- **静的定数 5件**：Math.Tau（6.283185307179586）、UInt64.MinValue
  （実値 0。従来は表に無いことだけを理由に停止していた）、
  DateTime.MaxValue／MinValue（成分オブジェクトで正確に表現）、
  TimeSpan.Zero。
- **配列プロパティ 2件**：Array.LongLength（矩形は全要素数、ジャグは
  外側の長さ）、Array.Rank（宣言型から次元数。宣言型不明で入れ子の
  場合は矩形／ジャグを区別できないため名前付き停止を維持し、
  caution に明記）。

## 3. 実装変更

### js/types/csharp/advanced-engine.js
- **TimeSpan 文法の実測是正**（parseTimeSpanValue の書き換え）：
  符号は '-' のみ（'+' は FormatException）、要素1つだけの形は
  整数の日数のみ（"2.5" は FormatException）、2要素 h:mm は h<=23、
  3要素は先頭が23以下なら h:mm:ss・24以上なら d:h:m（日:時:分、
  小数不可）、d.h:mm:ss 形は h<=23、分・秒は59以下、秒の小数は
  7桁まで、全体の範囲は MaxValue／MinValue（10675199日＋
  10,085,477ms＋端数 .5807／負側 .5808）まで。すべて実 .NET 実走で確定。
- **-0 正規化の根本修正**（makeTimeSpan）：負の区間のゼロ成分が
  JS の -0 になり「-0」と表示されていた既存欠陥（土台 34f08e9 でも
  再現。実 .NET は 0）を修正。
- tryParseTimeSpanValue（非例外版）と advancedStaticMember
  （DateTime.MaxValue／MinValue、TimeSpan.Zero の値工場）を新設。
  TimeSpan.MaxValue／MinValue はミリ秒倍精度モデルで端数
  （.4775807）を正確に保持できないため返さず未対応を維持。
- dispatchStatic の TryParse は c-family.js 側の一般化ブロックへ
  委譲（return null）に変更。

### js/core/c-family.js（C／C++／JS と共用ファイル）
E4 ブロックは6箇所。いずれも `managed`（`id === "csharp"`）の
ガード内、または B5 以来の C# 専用型推論テーブル内であり、
他言語の経路には到達しないことを文脈で確認した。実証は
全スイート（C／C++／JS のテストを含む）が両TZとも fail 0
（JST の1件は §6 のフレーク裁定）であることによる。
- 静的定数の型推論テーブルへ Math.Tau／DateTime.MaxValue／
  MinValue／TimeSpan.Zero を追加。
- __adv 値（DateTime／TimeSpan 等）の同名型変換を通す
  （従来は「数値型が一致しません」と誤って停止していた）。
- 静的定数表へ Math.Tau／ulong.MinValue／UInt64.MinValue を追加し、
  DateTime／TimeSpan の静的定数を advancedStaticMember へ委譲。
- Array.Rank／LongLength のメンバー読み取りを実装。
- TryParse 型別意味論ブロックを新設（§2 の11種）。
- B5 の TryParse 停止ブロックに残る Decimal／DateTime は、
  型ごとの理由（decimal 型はモデルに無い／解釈が現在のカルチャに
  依存）を挙げる文言に変更。

### js/types/csharp/reference-advanced.js
18件のステータス反転と、それに伴う caution／example の追随。
Decimal.TryParse／DateTime.TryParse は未対応のまま理由文を是正。

## 4. テスト変更の照合（弱体化の有無）

- tests/adv-b5-catalog.test.js：分布ピン 284/156 → 302/138。
  実測の反転18件と完全一致する正当な追随。
- tests/adv-b5-csharp.test.js：4箇所。
  (1) 「生成経路のない型」テストの long.TryParse エラー期待を
  DateTime.TryParse に差し替え（long.TryParse は実装されたため。
  同テストの未対応検証自体は存続）。
  (2) UInt64.MinValue の expectErr を expectOut "0" に変更
  （実値 0 の実装に伴う追随）。
  (3) TimeSpan.Zero の expectErr を除去（MaxValue／MinValue の
  expectErr は存続）。
  (4) TryParse 名前付き停止テストから実装済み6型分の expectErr を
  除去し、Decimal／DateTime の型別理由文で存続。
  (1)〜(4) で除去された検証は、新規 tests/adv-e4-csharp.test.js
  （11テスト）が正の照合として置き換えており、根拠のない
  弱体化は無いと裁定した。復元した項目は無い。

## 5. 照合証拠

- **前任の差分照合バッチ**：/tmp/e4-app.tsv（アプリ側）と
  /tmp/e4-dotnet.tsv（実 .NET 側）が **432行・バイト同一**。
  内訳は整数 TryParse 8種×36入力、float 27入力、bool 15入力、
  char 9入力、TimeSpan TryParse／Parse 各55入力。
  （ファイルは /tmp の作業証拠でありコミットには含めない。）
- **引き継ぎ担当の独立再照合**：SDK 8.0.428・不変カルチャで
  新規に書いた実 .NET プログラムで、TSV 対象外の領域
  （DateTime.MaxValue／MinValue の表示・成分・DayOfWeek・Kind・
  ToString("o")・Subtract の TotalDays 3652059・AddDays、
  TimeSpan.Zero、Rank／LongLength の矩形・ジャグ、TimeSpan 文法の
  例外種別と境界 ±5807／5808、float／long／bool／char／byte の
  端ケース）を実走し、アプリ側テストの期待値と全件一致を確認した。

## 6. ゲート結果

- UTC 全スイート：**7,602件・pass 7,601・fail 0・skip 1**
  （skip は従来の adv-b4-r-data2 物理照合スキップ。新規 E4 テスト
  11件を含む。土台 7,591件＋11件）。
- JST 全スイート：7,602件・pass 7,600・**fail 1**・skip 1。
  失敗は `powershell path explosion emits a notice at the shared
  2000 path cap`（actual 1 !== 2000、当該テスト所要 10,029ms、
  スイート所要 413秒＝UTC の255秒を大きく上回る並行負荷下）で、
  解析の壁時計上限で打ち切られたタイミング依存の既知フレーク型。
  裁定根拠：同ツリーの JST 単独再実行（tests/powershell.test.js）
  **104/104 全通過**、土台 34f08e9 の新規クローンでの対照も
  **104/104 全通過**。C# 変更とは無関係の環境要因と裁定する
  （バッチ20／21／24／25 の同型記録と同型）。
- 途中でサービス再起動によりフォアグラウンド実行が1回中断された
  ため、ゲートはバックグラウンドで再実行して完走させた。
- native-audit は統合側（親）の実施対象として申し送る。

## 7. 残置138件の理由分類（caution の主因で1件1分類）

| 理由 | 件数 | 内訳 |
|---|---|---|
| 値の生成経路（宣言・new）が未対応の型 | 59 | StringBuilder 16、Dictionary 15、Queue 11、Stack 11、Random 6（Random は非決定性も併せ持つ） |
| ラムダ式・デリゲート依存 | 33 | Array 述語系 7、List 述語系 9、HashSet.RemoveWhere 1、Enumerable 16 |
| CultureInfo 型・カルチャ依存 | 15 | CultureInfo 13、DateTime.TryParse、Convert.ToDecimal |
| 実コンソール依存 | 11 | Console の画面・音・ウィンドウ・カーソル制御 |
| 実行時値・参照同一性 | 6 | DateTime.Now／Today／UtcNow、String.GetHashCode／Intern／IsInterned |
| decimal 型がモデルに無い | 4 | Decimal.MaxValue／MinValue／Parse／TryParse |
| 64ビット精度で正確に表せない | 3 | DateTime.Ticks、TimeSpan.MaxValue／MinValue |
| 型変換・読み取り専用ビュー | 3 | Enumerable.Cast／OfType、List.AsReadOnly |
| ref 引数の形 | 2 | Array.Resize、HashSet.TryGetValue（Dictionary.TryGetValue は生成経路側に計上） |
| typeof 演算子依存 | 2 | Array.CreateInstance、Convert.ChangeType |
| **合計** | **138** | |

## 8. 申し送り

- precache は触っていない（統合時に親が再生成）。
- DateTime.MaxValue は caution に、内部キー（ミリ秒倍精度）の都合で
  最終日の境界付近の加減算では端数が丸められる場合がある旨を
  開示済み。
- Array.Rank は宣言型不明の入れ子配列で名前付き停止する仕様を
  caution に明記済み。
