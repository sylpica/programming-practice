# EXP3-Y2：拡張フェーズ3 ブロックY2（C# 残部）報告書

## 0. 引き継ぎ経緯

- 前任エージェントは 2026-11-20 16:32 に報告・コミットなしで停止し、`js/types/csharp/advanced-engine.js`（約+1,860行）と `js/core/c-family.js`（約+416行）の未コミット実装だけが残った。ツリー内の `scratch/` は他ブロック由来の tracked な土台コンテンツであり、前任のプローブ成果物（/tmp/y2/ 配下）は VM 再起動で消失していたため、**検証はすべて本担当が再導出した**（前任の主張は一切鵜呑みにしていない）。
- 本担当は (1) 前任 diff の全量精査、(2) 実 dotnet との差分照合による欠陥の洗い出しと修正、(3) カタログ反転、(4) 既存ピンの裁定、(5) 回帰テスト新設、までを完遂した。

## 1. 件数（アプリ自身の方法 loadAdvanced→mergeCatalog→countByStatus で独立導出）

| | 合計 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| 開始時（土台 6a12e5c で再導出） | 493 | 412 | 81 | 0 |
| 終了時 | 493 | **468** | **25** | 0 |

- 高度差分配布（tests/adv-b5-catalog.test.js の固定値）：supported 359→415、unsupported 81→25。
- merged.problems は開始・終了とも []。

## 2. 検証方法（一次情報との照合）

1. **実 dotnet 8.0.428（~/dotnet、SDK 8.0.428）との差分バッテリー**：同一の Main 本文 81 ケースを実 .NET（CurrentCulture／CurrentUICulture = ja-JP）とアプリの双方で実行し、出力行＋例外型を機械比較 → **81/81 一致**（`scratch-y2/battery-cases.mjs`、`dotnet-battery.txt`）。
2. **カルチャ表の全フィールド照合**：5 カルチャ（ja-JP／ja／en-US／en／不変）× 36 フィールド（Name〜NumberFormat 全項目）を実 .NET ダンプとアプリで比較 → **全一致**。NumberDecimalDigits は ja-JP／en-US とも実測 3 で、前任の表が正しかった（「2 が正しい」という本担当の疑念は実測で棄却し、表は変更していない）。
3. **反転56件の例題機械検証**：反転した全項目のカタログ例題をエンジンで実行 → **56/56 エラーなし**。
4. **全スイート**：後述 §7。

## 3. 前任実装の監査結果

骨格（decimal 値型＝BigInt 仮数＋スケール、式形式ラムダ、CultureInfo 測定表、typeof／Type 値、正確ティック、Int64 ラッパー）は実測と一致し健全だった。一方、以下の **実欠陥13件** を発見し、本担当が修正した（いずれも実 .NET 実測で裁定）。

| # | 欠陥 | 実 .NET の正しい振る舞い | 修正 |
|---|---|---|---|
| 1 | 複数引数ラムダ `(a, b) => …` がタプルとして誤解析され名指し停止（Aggregate／Join／Zip／索引付きセレクタが到達不能） | 合法なラムダ | c-family.js：タプル判定に「閉じ括弧の直後が `=>` ならラムダ」免除を追加 |
| 2 | `Decimal.ToString("E")` の指数が過大（12345.678m → E+005） | E+004 | decFormatExp：丸め時の指数加算を繰り上がり時の +1 のみに |
| 3 | `Convert.ToDecimal('a')` が 97 を返した | InvalidCastException（char オーバーロードなし。キャスト (decimal)'a' = 97 とは別規則） | staticConvert の char 分岐を InvalidCastException に |
| 4 | 整数値 double（1e29 等）→decimal のキャスト／Convert が範囲検査を素通しし巨大値を返した | OverflowException | advancedDecimalCast／staticConvert の整数分岐に BigInt 境界判定 |
| 5 | `TimeSpan.Zero` に正確ティックが無く、`MaxValue + Zero` が倍精度へ劣化（Ticks が未確定値・表示が丸め値） | MaxValue のまま | Zero 生成3箇所（定数・TryParse 失敗値・CreateInstance 既定値）に 0n を付与 |
| 6 | 正確ティック演算の範囲検査が無く、`-TimeSpan.MinValue` 等が範囲外の値を返した | OverflowException | tsExactChecked を二項＋／−・単項−・Add／Subtract／Negate／Duration に適用 |
| 7 | `DateTime.Subtract(DateTime)` メソッドだけ倍精度ミリ秒経路で、演算子 `-` と結果が食い違った | 両形とも 3652058.23:59:59.9999999 | Subtract にも正確ティック差を保持（演算子と同形に） |
| 8 | `typeof(int) == typeof(int)` が False | True（同一 RuntimeType） | advancedBinaryOp に Type の等価性分岐（valueEquals へ委譲）＋ c-family 委譲ゲート拡張 |
| 9 | ラムダ値を値として使う形で内部表現が漏れた（WriteLine で AST の JSON、文字列連結で "[object Object]"） | コンパイルエラー | WriteLine／文字列連結／Format／Concat／Join／ChangeType(String) の消費点で「ラムダ式」を名指して停止 |
| 10 | `Array.CreateInstance(typeof(DateTime), …)` 等の要素既定値が null（sysToAlias の "dateTime" と defaultOf の "DateTime" の大文字小文字不一致） | default(DateTime)＝MinValue、default(TimeSpan)＝Zero | defaultOf の照合を大小無区別に |
| 11 | 29桁の decimal リテラル（12345678901234567890123456789m）が安全整数ガードで未確認停止 | 合法な decimal リテラル | (decimal) キャスト評価で数値リテラルは原文から直接生成（16進原文は従来経路） |
| 12 | `Array.CreateInstance` の結果を受ける `Array` 型宣言がパーサで停止 | 正規の宣言形 | 宣言可能型に Array を追加＋ cast() に配列のパススルーを追加 |
| 13 | `CultureInfo.GetCultureInfo` が毎回別インスタンスを返し `==` が False | キャッシュされた同一インスタンス（== True、ReferenceEquals も True） | 正準名キーでインスタンスをキャッシュ（new は従来どおり毎回新規＝ == False、Equals は True） |

## 4. 反転56件（全件 §2 の照合で裏付け）

- **ラムダ必須 33**：Array.ConvertAll／Exists／Find／FindAll／FindIndex／ForEach／TrueForAll、List<T>.ConvertAll／Exists／Find／FindAll／FindIndex／FindLast／FindLastIndex／ForEach／RemoveAll、HashSet<T>.RemoveWhere、Enumerable.Aggregate／All／GroupBy／Join／OrderBy／OrderByDescending／Select／SelectMany／SkipWhile／TakeWhile／ThenBy／ThenByDescending／ToDictionary／ToLookup／Where／Zip。
  - 基盤の成立条件：式形式ラムダのみ（文形式は名指し停止）、捕捉は参照渡しで実 .NET と一致、述語の非 bool 戻りはエラー。LINQ の遅延実行はモデルでは即時評価（結果は一致。X7 の Cast／OfType と同じ開示を caution に明記）。
  - 例題の是正：`var` 宣言は基底パーサ未対応のため型付き宣言／インライン消費形へ書き換え。Array／List の ConvertAll 例題は `n.ToString()`（int 変数の ToString は基底未対応）が動かないため文字列連結形 `n => "v" + n` へ（実 .NET でも同値）。
- **カルチャ依存 14**：CultureInfo.CurrentCulture／CurrentUICulture／DateTimeFormat／DisplayName／EnglishName／InvariantCulture／Name／NumberFormat／ThreeLetterISOLanguageName／TwoLetterISOLanguageName／CreateSpecificCulture／GetCultureInfo、DateTime.TryParse、Convert.ToDecimal。
  - 裁定どおり **ja-JP 固定＋項目内に開示**。生成できるのは実測表の5カルチャのみで、それ以外の名前は理由を挙げて名指し停止（構造的にあり得ない名前は CultureNotFoundException）。
- **decimal型不在 4**：Decimal.MaxValue／MinValue／Parse／TryParse（128ビット意味論を全域で実測照合）。
- **型オブジェクト依存 2**：Convert.ChangeType、Array.CreateInstance（typeof を値基盤として実装。1次元のみ・長さ上限10000は caution に開示）。
- **64bit精度 3**：DateTime.Ticks、TimeSpan.MaxValue、TimeSpan.MinValue（正確ティックで保持し、Ticks／ToString／演算まで一貫）。

## 5. 残置25件と理由（全件 caution 具体化済み・名指し停止を確認）

- **実ホスト 11**：Console.BackgroundColor／Beep／Clear／CursorLeft／CursorTop／ForegroundColor／ResetColor／SetCursorPosition／Title／WindowHeight／WindowWidth（実コンソールの画面制御・音・ウィンドウであり再現不能）。
- **実行時値・非決定 9**：DateTime.Now／Today／UtcNow（実行時の値 3 件）と Random.Next／NextBytes／NextDouble／NextInt64／NextSingle／Shuffle（無シード Random は時刻依存の実行時値 6 件。宣言・生成自体を名指し停止）。
- **ランダム化・参照同一性 3**：String.GetHashCode（プロセスごとにランダム化）、String.Intern／IsInterned（プール状態と参照同一性は再現不能）。
- **カルチャ依存の残り 1**：CultureInfo.GetCultures（返る集合が実行環境の ICU データ依存で固定再現不能）。
- **型オブジェクト依存の残り 1**：Dictionary<TKey,TValue>.Comparer（比較子オブジェクトは値としてモデル化できない）。

（内訳：11＋9＋3＋1＋1＝25）

## 6. 既存テストのピン更新（全て実測証拠つき。弱体化なし）

対象14テスト（adv-b5-catalog／adv-b5-csharp の Parse・Convert・Array 静的・LINQ 変換集合・生成経路のない型カルチャ・修正2A 静的定数・修正2A TryParse・CS-F09-4／adv-e4 静的定数／adv-x7 残置／conv-r1 CSN-4／RG-367／RG-11）。いずれも「未対応停止」の固定が Y2 の実装で陳腐化したもので、新期待値は §2 のバッテリー／プローブで実測した値に置き換えた。特記：

- **conv-r1 CSN-4**：旧ピン "3652059.00:00:00" は倍精度ミリ秒の丸めを固定した誤り。実 .NET の正確値は "3652058.23:59:59.9999999"（バッテリー tk-diff）であり、演算子・Subtract メソッドの両ピンを是正した（あわせて §3-7 のとおりメソッド側の実装も演算子と同値に修正）。
- **RG-367**：typeof(int) は成功（"System.Int32"）へ。typeof(Foo)／typeof(List<int>) は「typeof を名指し、未定義の名前と誤帰属させない」という本旨を維持した形で再固定した。
- **RG-351**（muse-fix-batch11-cfamily）：**ピンは無変更で合格**。ラムダ漏れの停止文言が当該ピンの期待（「この構文は説明に対応していません」＋「ラムダ式」）と一致するよう実装側を合わせた。
- **RG-11**：decimal リテラルのエラー固定を成功固定（出力 "1.5"）へ。

## 7. ゲート結果

- 差分バッテリー：81/81 一致。カルチャ表：5×36 フィールド全一致。反転例題：56/56 実行可。
- 新規回帰テスト `tests/exp3-y2-csharp.test.js`：17 テスト新設。
- 全スイート（`npm test`）：TZ=Asia/Tokyo **8,039 件／fail 0／skip 1**、TZ=UTC **8,039 件／fail 0／skip 1**（skip は従来の adv-b4-r-data2 物理照合）。タイミング依存の失敗は両 TZ とも発生しなかった。
- precache は再生成していない（ブロック規約どおり統合時に実施）。本ブロックは新規ファイルを追加していないため、スイート内の precache 検査も含め fail 0 だった。

## 8. 観察・申し送り（統合・収束ラウンド向け）

1. **CultureInfo.GetCultures の名指し停止は到達不能**：引数 `CultureTypes.AllCultures` の評価（列挙型名は未定義名として停止）が先に失敗するため、dispatchStatic 内の用意した停止理由には届かない。項目の未対応自体は不変。列挙型引数一般の扱いは収束ラウンドの判断事項。
2. **CultureInfo の == は参照同一性**（実 .NET どおり）：GetCultureInfo 同士はキャッシュで True、new 同士は False、Equals は名前で True。これで裁定した。
3. **宣言の初期化子では「ラムダ内に > を含むメソッドチェーン（配列リテラル直結）」が解析できない**（基底パーサの制約。WriteLine 内や変数経由では可）。Aggregate／All の例題は変数経由形に統一した。同根は X7 期の例題（変数経由形）とも整合する。
4. **(DateTime) 等へのキャスト文法は無い**（基底パーサ。(decimal) のみ Y2 で追加）。CreateInstance の DateTime 要素検証は Equals 経由で行った。
5. **GetType は全型で名指し停止の既存設計**であり、typeof が型オブジェクトの表面。CreateInstance の例題・検証から GetType 形は外した。
6. **DateTime の成分コンストラクタ `new DateTime(y,m,d,…)` は名指し停止のまま**（81件の対象外。Ticks の検証は Parse 経由で代替した）。
7. **定数畳み込みの規約差**：実 C# ではコンパイル時エラーになる定数式（1/0 等）を、アプリは実行時例外として出す（基底エンジン全体の既存規約であり Y2 の欠陥ではない）。
8. **TimeSpan の From* 生成値への正確ティック付与は見送った**：Zero（定義上 0）だけを是正し、FromDays 等の倍精度ミリ秒由来の値へ一律に正確ティックを付ける変更は、影響範囲の検証が別途必要なため収束ラウンドの候補とする。
9. advanced-engine.js 冒頭（14〜30行）の到達可能性コメントは B5 期の記述で、現状（X7／Y2 後）とは一部ずれている（ラムダ・TryParse 等）。統合時の整理候補として報告する（本ブロックでは変更していない）。

## 9. 変更ファイル

- `js/types/csharp/advanced-engine.js`（前任実装＋本担当の修正 §3）
- `js/core/c-family.js`（前任実装＋本担当の修正 §3-1, 8, 9, 11, 12）
- `js/types/csharp/reference-advanced.js`（反転56件の status／caution／example）
- `tests/exp3-y2-csharp.test.js`（新規）
- 既存テスト7ファイルのピン更新（§6）
- `docs/audit/EXP3-Y2.md`（本報告書）

使った書き込みコール数：0件
