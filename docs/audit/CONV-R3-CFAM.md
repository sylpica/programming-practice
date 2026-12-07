# 収束判定ラウンド第2試行 CFAM レーン報告書（C／C++／C#）

- 対象ビルド: b0511d9（バッチ44 統合済み）。作業ツリー `work/conv-r3-cfam`。
- 実物照合: g++ 13.3.0（`-std=c++23` を常時明示）、.NET SDK 8.0.428
  （`$HOME/dotnet`、カルチャは裁定済み前提＝モデルは ja-JP 固定）。
- 結論: **新規の実質的欠陥 4 件**（うち 1 件は担当課題2の残余そのもの）。
  いずれも自ツリー内で修正＋回帰テスト済み。したがって本試行は収束判定
  （新規実質的欠陥ゼロ）にはならず、統合はバッチ45 側の判断となる。
- F-02 への影響: なし（カタログ状態の反転なし。挙動・文言の是正のみ）。
- GitHub 書き込み: 0 件。

## 実行角度（カタログ `audit-angle-catalog.md`）

実施: A-01（一次情報照合：g++／dotnet 実走との突合）、A-03（実ランタイム
プローブによる保持判定。ピンの目視で代替しない）、B-09／B-10／B-11
（境界値・飽和・例外経路：TimeSpan tick 境界、Math decimal 家族）、
C-10／C-12（未対応の正直さ：名指し停止の理由文の真偽、NOEXIST 理由文の
現行性）、F-01／F-04（家族横断の同根欠陥探索：Math 静的メソッド群、
DateTime 書式群）、M-01（第1試行の修正保持の再実測）。

対象外（理由）: 他言語固有の角度群（Python／R／JavaScript／PowerShell／
WDL／ImageJ は各担当レーン）、D 群（UI・実ブラウザ操作は BROWSER レーン）、
E 群（保存・公開・precache は統合工程。レーン規律で precache 再生成禁止）、
N-01（ナレーションはレーン範囲外）、D-15（カタログ自体で N/A 指定）。

## 課題1: 第1試行の修正保持の再実測 — 全件保持

実物プローブ（アプリ実行 vs 実ランタイム）で判定し、全件保持を確認した。

- TimeSpan From*: 切り捨て方向（1.9e-7→1、2.5e-7→2、−1.5e-7→−1）、
  FromHours(0.5)=18000000000、FromDays(1.5)=1296000000000、
  FromDays(10675199.116730064)=9223372036854775807（飽和）、
  FromSeconds(±922337203686) は OverflowException、
  FromSeconds(−922337203685.4775808)=−9223372036854775808（飽和）、
  ==／Equals／Compare／加算／大小比較、DateTime.TimeOfDay.Ticks の
  1 ティック精度まで、実 .NET と全件一致。
- CFAM-1: `using namespace std::placeholders;`＋裸の `_1` → 15、
  修飾形 `std::placeholders::_1` → 15。両形とも保持。
- CFAM-4: 比較子付き min は名指し停止（noComp）、equal 4 引数二範囲形は
  動作維持（→1）、mismatch 二範囲形は
  「mismatch の引数の組み合わせが未対応の形式です」で停止。保持。
- bind_back は libstdc++ NOEXIST 理由つき名指し停止を保持。対照の
  bind_front→15、bind→15、not_fn(bind_front(less,10))(5)→1 も保持。

## 課題2: バッチ44 残余 (e) — 是正済み（欠陥 D-1）

`Math.Max(1.5m, 2.5m)` 等が CompileError「Math.Max の引数は数値です」
（虚偽原因）のまま残っていた。実 .NET には decimal オーバーロードが
存在し 2.5／1.5／−1 等を返す。第1試行で是正した Round／Floor／Abs と
同じ作法で、`staticMath`（`js/types/csharp/advanced-engine.js`）に
isDecimal ガードを追加し「Math.Max の decimal オーバーロード
は未対応です」等の名指し停止へ是正した。対象: Max／Min／Sign
（混在形 Max(1.5m, 2) も実 .NET では decimal オーバーロードになるため
同じ停止になる）。回帰テスト: `tests/conv-r3-cfam.test.js` R3-1。

## 課題3: NOEXIST 理由文の現行性 — 全件正確

- 是正済み9件（ranges fold 系 6 件、find_last_if、find_last_if_not、
  for_each_n）: 実 g++ 13.3（-std=c++23）でコンパイル＋実行を確認
  （fold 系は全て 10、find_last_if は index 3、find_last_if_not は
  index 4、for_each_n は "10 20 3"）。caution の
  「実物の libstdc++ 13 には存在しますが、本アプリのエンジンでは
  未対応です」は真実のまま。
- 真の NOEXIST 群: bind_back、ranges::shift_left、span::at、
  optional::begin はいずれも `-std=c++23` でコンパイル失敗（no member /
  not declared）を再確認。caution の未実装主張は正確。
- *_range 群: メンバ関数 12 件（vector の append_range／assign_range／
  insert_range、string の append_range／replace_with_range、deque の
  prepend_range、map／set／unordered_set の insert_range、stack／queue／
  priority_queue の push_range）を実測し全件不在を確認。
  「照合ができていないため未対応として扱います」の caution は、
  保守的な理由文として正確（実態も未対応で一致）。

## 課題4: F5 家族・カルチャ・非対称 — 裁定どおり

- F5: C++ `v.push_back(1)`、C／C++ `p->x`、C# `list.Add(1)`、
  `sb.Append(...)` の未宣言レシーバは全て変数名を挙げた NameError で
  停止。再現せず（既に正しい）。
- カルチャ provider 指定オーバーロード: Double.Parse 2 引数形は
  バッチ44 の是正文言で名指し停止（実値は 1234.5 で範囲外の開示どおり）。
  DateTime.ToString("d", culture)、Decimal.ToString("C", culture) も
  名指し停止（実 ja-JP 値は 2026/01/02、￥1,235。範囲外として正直な停止）。
- transform_reduce（関数オブジェクト形）→ −10（実 g++ と一致）、
  accumulate 演算子形は名指し停止。非対称は E7 の開示済み裁定どおりで
  欠陥ではない。

## 課題5: 段階3フリップ抽出照合 — 全件実物と一致

- C++（実 g++ と突合）: count_if(bind_front(greater,6))=2、find_if=5、
  ranges::mismatch "2 9"、ranges::unique オフセット "3 5"、
  ranges::for_each の .fun(5)=−5、default_searcher=6、
  gcd／lcm／midpoint "6 12 5"、sort／is_sorted、optional::transform
  （関数オブジェクト形）=−4。全件一致。
- C#（実 dotnet と突合）: Where "12,7,20"、Select、Aggregate（seed＋
  ラムダ）=47、Find=12、FindAll "5,7,3"、ConvertAll "101,102,103"、
  1m/3m=0.3333333333333333333333333333（28 桁）、
  Decimal.MaxValue−1m=79228162514264337593543950334、
  0.1m+0.2m=0.3。全件一致。

## 新規の実質的欠陥（本試行で発見・修正済み）

### D-1（課題2）Math.Max／Min／Sign の decimal 虚偽原因 — 上記課題2参照。

### D-2: Math.Clamp の decimal 形が "NaN" を黙って出力していた

- 証拠: アプリ `Math.Clamp(5m, 1m, 3m)` → 出力 "NaN"（2m／0m／混在形
  でも同じ）。実 .NET は decimal オーバーロードで 3／2／1 を返す。
- 原因: staticMath の Clamp 節に型ガードがなく、JS の Math.min/max が
  decimal オブジェクトを NaN に化かしていた。
- 修正: isUnk 判定の後に isDecimal ガードを追加し
  「Math.Clamp の decimal オーバーロード は未対応です」で名指し停止。
  double 形（→3）は不変。回帰テスト R3-1。

### D-3: Math.Atan2／Pow／Log／BigMul の decimal 形が "NaN" を出力／不適切な停止

- 証拠: アプリ Atan2(1.5m, 2.5m)→"NaN"、Pow(2m, 3m)→"NaN"、
  Log(10m)→"NaN"。実 C# にはこれらの decimal オーバーロードは存在せず
  コンパイルエラーになるのが正しい挙動。BigMul(2m, 3m) は汎用の
  「値が大きすぎて処理できませんでした」で止まっており原因が虚偽だった。
- 修正: fns1（Sqrt 等）と同じ作法で、非数値引数を
  CompileError「Math.○○ の引数は数値です」で停止するよう型ガードを
  追加（Log 2 引数形は未確定値の伝播も fns 形に合わせて追加）。
  double 形は全て不変（Pow=8、Log=2、Atan2=0.4636476090008061）。
  回帰テスト R3-1。

### D-4: DateTime 標準書式が不変カルチャ形式で、宣言済み ja-JP 前提と矛盾

- 証拠: アプリ ToString()→"01/02/2026 00:00:00"、"d"→"01/02/2026"、
  "D"→"Friday, 02 January 2026"、カスタム "dddd"→"Friday"、
  "MMMM"→"January"、"tt"→"PM"。実 .NET（ja-JP）は ToString()=
  "2026/01/02 0:00:00"、"d"="2026/01/02"、"D"="2026年1月2日金曜日"、
  "G"="2026/01/02 0:00:00"、"g"="2026/01/02 0:00"、
  "f"="2026年1月2日金曜日 0:00"、"F"="2026年1月2日金曜日 0:00:00"、
  "t"="0:00"、"T"="0:00:00"、dddd=金曜日、ddd=金、MMMM／MMM=1月、
  tt=午後。アプリ自身が CurrentCulture.Name="ja-JP"、
  ShortDatePattern="yyyy/MM/dd" と報告し、カタログも
  「モデルでは現在のカルチャを ja-JP に固定します」と開示しているため、
  不変カルチャ出力は開示のない誤値だった（ToString の caution は
  「既定の書式は現在のカルチャに依存します」と述べるのみ）。
- 修正: `dateTimeToString` の標準書式を ja-JP パターン
  （エンジン内のカルチャ表と同一）へ展開して既存のカスタム描画経路で
  描くよう変更し、名前トークン（dddd／ddd／MMMM／MMM／tt）を ja-JP
  名称化した。"s"／"o"／"u" と名指し停止群（R／r／U／y／Y／m／M）は
  不変。DayOfWeek 列挙値の表示名は文化非依存のため "Friday" のまま
  （既存ピン adv-e4 の ["Friday", ...] は正しく不変）。
  回帰テスト R3-2。
- ピン是正（実 ja-JP 実測に基づき、誤っていた既存ピンのみ是正）:
  - tests/conv-r1-csharp.test.js: MaxValue 加減 9 件＋算術 2 件の
    表示ピンを "9999/12/31 23:59:59" 形式へ。
  - tests/adv-e4-csharp.test.js: MaxValue／MinValue 表示 2 件。
  - tests/adv-b5-csharp.test.js: 書式 3 件＋.Date 表示 1 件＋直接
    WriteLine 2 件＋連結・補間 5 件。前提コメント（不変カルチャ採取）
    も ja-JP 再実測の旨に是正。
  いずれも演算結果自体は従来どおり正しく、表示文字列のみの是正。

## 観察（欠陥ではない）

- TimeSpan.FromTicks(−9223372036854775808) は安全整数リテラルの
  モデル境界で正直に停止する（実物は MinValue を返す）。誤値ではない。
- 安全範囲外の long リテラルはリテラル段階で正直に停止するため、
  Math.* が Int64 リテラル値を受ける経路は存在しない。
- C の未宣言の裸関数呼び出し `foo(1);` は汎用の未知関数停止になる。
  F5 型の誤帰属ではない。
- 課題3の *_range／span::at／optional::begin の caution は
  「未照合」を理由とする保守形のまま据え置いた（本試行の実測で
  NOEXIST の裏付けは取れている。文言の強化は任意の改善であり、
  誤値・虚偽には当たらないため本レーンでは変更しない）。

## 未確認

- TimeSpan.From* の NaN 経路は、`double.NaN` へのメンバアクセス自体が
  名指し停止になるためアプリ内では到達不能（第1試行からの継続事項）。

## ゲート

- 新規回帰テスト `tests/conv-r3-cfam.test.js`: 10 件全合格。
- 対象既存スイート（C／C++／C# 関連＋統合系 30 ファイル）: 428 件全合格
  （ピン是正前は DateTime 表示ピン 7 件が失敗し、全て D-4 の是正に
  伴うピン側の誤りと切り分け済み）。
- 全スイートのゲート（両 TZ）は統合工程（親側）で実施する。
