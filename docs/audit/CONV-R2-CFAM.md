# 収束判定ラウンド2・CFAMレーン報告書（C／C++／C#）

- 土台：`~/workspace/programming-practice-audit/repo-reffix/` HEAD 9864d32
- 作業コピー：`~/workspace/programming-practice-audit/work/conv-r2-cfam/`
- 実ランタイム：g++ 13.3.0（libstdc++ 13）／.NET SDK 8.0.428／Node v24.22.1
- 判定日：2026-11-21
- 結論：**実質的欠陥 4件を発見し、全て修正済み**（CFAM-1〜CFAM-4）。保持候補2件は (a) 欠陥確定・修正済み、(b) 観察・是正不要。

## 1. F5 の再裁定と掃引結果 — 再現せず（是正済み）

CLAUDE-R1 の F5（C++ で未宣言変数へのメソッド呼び出し `v.push_back(1)`（v 未宣言）が「この関数は説明に対応していません：v.push_back」と誤帰属）は、現行ビルドで**再現しない**。両モードで全て正しく「NameError：未定義の名前：v」になることを確認した（`v.push_back(1)`／`s.size()`／`v.begin()`／矢印形／添字／範囲 for／引数位置／条件式内／宣言済みと未宣言の混在／C の `p->x`／C# の `list.Add`／`sb.Append`／インデクサ／式内使用）。

- バッチ42の bind_back 名指し停止は正常動作（直接形・not_fn 合成形とも項目固有理由で停止）。対照の bind_front（→15）、bind（`std::placeholders::_1` 修飾形→15）は正常。
- 観察（欠陥としない）：`int n; n.push_back(1);` は「この関数は説明に対応していません：n.push_back」になる（宣言済み vector の未知メソッドと同文。CLAUDE-R1 自身の F5 の範囲外）。未宣言クラス型 `Foo f;` は「型 Foo の宣言は未対応です」で正直に停止。
- F5 のピンは回帰テスト `tests/conv-r2-cfam.test.js` の CFAM-4 に入れた。

## 2. 保持候補2件の裁定

### (a) TimeSpan の From* 系が生成する値の厳密 tick 統一 — **実質的欠陥（確定・修正済み）**

実 .NET 8.0.428 の実測：From* は **double 積（値×単位あたり tick 数）のゼロ方向への切り捨て**で tick 化する（判別例：FromSeconds(1.9e-7)→1、0.29999999999→2999999、1.5e-7→1、-1.5e-7→-1、2.5e-7→2）。境界：FromDays(10675199.116730064)→MaxValue（9223372036854775807）、FromSeconds(922337203685.4775807)→MaxValue、FromSeconds(922337203686)／FromDays(10675199.12)→OverflowException。FromSeconds(NaN)→ArgumentException、FromSeconds(±922337203685.4775808)→±MaxValue へ飽和（積が ±2^63 を超えた場合のみ Overflow）。

アプリ側の誤り（全て修正前実測）：
- `FromSeconds(0.0000001).Ticks` が「実行時に決まる」（実：1）
- `FromSeconds(1e-7) == FromTicks(1)` が **False**（実：True）、`.Equals` も False、`Compare` が **-1**（実：0）＝誤答
- `(FS(1e-7)+FS(1e-7)).Ticks` 未確定（実：2）、`FromTicks(3).Ticks`／`FromTicks(29).Ticks` 未確定（実：3／29）
- `FromDays(10675199.116730064)` が OverflowException（実：MaxValue）

真因：`js/types/csharp/advanced-engine.js` の `staticTimeSpan` が From* を ms の double で作り `makeTimeSpan(ms)` に exactTicks を渡さないため、Ticks が safe-integer 検査で未確定化し、Equals／Compare も TotalMilliseconds の double でずれる。FromTicks の数値経路も同根。DateTime の Parse 由来経路は正確で正常（AddSeconds(1e-7).Ticks=638396640000000001 等は一致）。

修正（CFAM-2）：From* は単位あたり tick 数 {FromDays:864000000000, FromHours:36000000000, FromMinutes:600000000, FromSeconds:10000000, FromMilliseconds:10000} で `t = v*per` を切り捨てて BigInt 化し、`makeTimeSpan(Number(big)/10000, big)` を返す。境界は `t > ±2^63` のとき Overflow（ちょうど 2^63 は Max/Min へ飽和）、NaN は ArgumentException。FromTicks は `Number.isSafeInteger(v)` なら exactTicks を渡す。比較は `tsCmp` ヘルパを新設し、両方が正確ティックを持つ場合は BigInt で比較（`==`／`!=`／関係演算／`TimeSpan.Compare`／`.Equals`／静的 Equals の全経路に適用）。あわせて `DateTime.TimeOfDay` も正確ティックを渡し、サブミリ秒の `TimeOfDay.Ticks`（例：`2026-01-01 00:00:00.0000001` → 1）が実 .NET と一致するようにした。C# 系テスト（exp3-y2-csharp 17件を含む対象群）は全合格。

### (b) transform_reduce と accumulate の演算子形の非対称 — **観察（欠陥でない）**

実測：transform_reduce は関数オブジェクト形が動作（plus/negate→-10、multiplies/identity→24、実 g++ と一致）。accumulate／reduce／inner_product の演算指定形は未対応で、カタログ caution がその旨を明示（E7 の宣言済み裁定）。非対称は開示済みの設計判断として**観察**と判定する。是正するなら accumulate 側へ演算子形を実装する（統合判断）。将来の拡張候補として親へ報告する。
付随観察：accumulate の caution「既定の加算／乗算のみ」は accumulate 単体では「乗算」が紛らわしい（軽微な文面観察）。

## 3. C++ 残置理由の現行性チェック — **9件の理由が虚偽（実質的欠陥・修正済み）**

実 g++ 13.3.0 で全件再検証：

- **真（NOEXIST 確定）**：`std::bind_back`（c++20／23 とも不可）、`std::ranges::shift_left`／`shift_right`（両標準とも「not a member of std::ranges」）、コンテナ `*_range` 群＋`std::span::at`＋`std::optional::begin/end`（サンプル実測＋規格版数から確定）。これらの caution は正しい。
- **偽（9件）**：`std::ranges::for_each_n`（C++20 でも実在）、`find_last_if`、`find_last_if_not`、`fold_left`、`fold_left_first`、`fold_right`、`fold_right_last`、`fold_left_with_iter`、`fold_left_first_with_iter`（いずれも **-std=c++23 でコンパイル＋実行成功**、all.cpp の出力 `101010101010111` で値も確認）。Y3／Y3B の宣言した照合標準は -std=c++23 であり、その基準で caution「検証環境の標準ライブラリ（libstdc++ 13）に未実装で、実物との照合ができないため未対応として扱います」は虚偽。該当 caution は `js/types/cpp/reference-advanced-part4.js` にある。なお実行時の停止文言は汎用の「未対応です」で正直（虚偽はカタログ文面のみ）。`std::ranges::find_last`（値形）は対応済みで無関係。

修正（CFAM-3）：9件の caution を「実物の libstdc++ 13（g++ 13.3、-std=c++23）には存在しますが、本アプリのエンジンでは未対応です」へ書き換えた。status は unsupported のまま（対応化は拡張判断として親へ候補報告する）。bind_back と shift_left／shift_right の caution は検証済みの真のため不変。

## 4. 抽出照合（フェーズ3対応化範囲からの差分プローブ）

### C++ 述語形・ranges・cstdio

- **古典アルゴリズム基本形の全数掃引**：カタログ対応の古典 `<algorithm>`／`<numeric>` 103項目について、基本形を実 g++ と照合。45項目の抽出バッチは全て一致（all_of／any_of／none_of、copy_backward、count、find_end、gcd／lcm／midpoint、is_heap／is_heap_until、is_partitioned、iter_swap、move_backward、partition_copy、partition_point、pop_heap／push_heap／sort_heap、remove_copy_if、replace_if／replace_copy_if、reverse_copy、rotate_copy、search_n、shift_left／shift_right、swap_ranges、transform_inclusive／exclusive_scan、find_if_not、copy_if、stable_partition、remove、replace、rotate、move、copy、copy_n、fill、count_if）。generate／generate_n はラムダで名指し停止（宣言済み・正常）。**find_first_of と古典 is_permutation はカタログでも未対応で一貫**（汎用停止は正常。調査中に「対応」と誤読したが、マージドカタログで未対応と確認し訂正した）。
- **ranges 結果構造体**：ranges::mismatch の `.in1`／`.in2`、ranges::unique の subrange（`.begin()`／`.end()`）、ranges::for_each の `.fun`、ranges::find_if は全て実 g++ と一致。探索子形 `std::search(..., std::default_searcher(...))` も正常動作。
- **cstdio**：snprintf の切詰（戻り値 11・"hello-1"）と fprintf→fclose→fseek／ftell の往復（3）は一致。sscanf の `%lf` は「長さ修飾子はモデルで扱えません」で名指し停止（開示済みモデル・観察）。SEEK_END は「未定義の名前」で止まる（マクロは名前解決せず数値代替、という C／C++ 共通の開示済みモデル・観察）。
- **その他**：optional::transform、invoke_r は一致。C++ 述語形の bind_front／bind 合成（バッチ42 対照）も正常。

### C# ラムダ前提33件・decimal・カルチャ

- **ラムダ前提**：Enumerable.Where／Select、Aggregate（seed＋lambda）、List.Find／FindAll／Exists、Array.ConvertAll は全て実 dotnet と一致（Where→"12,7,20"、Select→"10,24,14,40,6"、Aggregate→47、Find→12、FindAll→"5,7,3"、Exists→True、ConvertAll→"101,102,103"）。`var` はモデルで未対応の名指し停止（宣言済み）。
- **decimal**：`1m / 3m` → 0.3333333333333333333333333333（28桁）一致、`0.1m + 0.2m` → 0.3、`Decimal.MaxValue - 1m` → 79228162514264337593543950334、`（decimal)1.5` → 1.5、すべて一致。Decimal.Round／Truncate／Floor／Ceiling／GetBits はカタログに項目が無く汎用停止（代表項目の範囲外・一貫）。
- **カルチャ**：`Double.Parse("1234.5")`（1引数）→1234.5 一致、`DateTime.ToString("yyyy/MM/dd")` → 2026/01/02 一致。`DateTime.ToString("d", culture)` と `Decimal.ToString("C", culture)` は「このオーバーロードは未対応です」の名指し停止（宣言済みの範囲外・観察）。
- **観察（C# 側、修正せず）**：`Double.Parse(string, IFormatProvider)` の2引数形は CompileError「引数の数が違います（2個）」で止まる（カタログ syntax は1引数のみで caution が他オーバーロードの存在に言及）。`Math.Round`／`Math.Floor`／`Math.Abs` の decimal オーバーロードは「引数は数値です」で止まる（decimal は数値なのに数値でないと言っている虚偽原因だが、Math.* の decimal オーバーロードは代表項目の範囲外であり、共用の数値ガードに触る変更は本レーンの最小変更の範囲外と判断し、観察として報告する。両者とも推奨は「未対応のオーバーロードです」への文言是正）。

## 5. 新規発見（実質的欠陥 2件・修正済み）

### CFAM-1：`using namespace std::placeholders;` が黙って無効

両モードで、`using namespace std::placeholders;` を書いても裸の `_1` が「未定義の名前：_1」になる（実 C++ では有効な正しいコードへの虚偽原因停止）。`using namespace std;`＋`placeholders::_1` と完全修飾形は動作する。真因：`js/core/c-family.js` の `transformSource` が using 行を一律削除し、`std::placeholders::_N` の書き換えしかない。

修正：transformSource で当該 using 行（`using namespace std::placeholders;` と `using std::placeholders::_N;`）を検出してフラグ化し、単語スキャナで裸の `_N` を `placeholder__N()` へ書き換える。ガード：直前が `.`／`:` の場合は除外、`_N` 自身を変数宣言している場合はその N を除外。検証：`bind(plus<int>(), _1, 10)(5)` → 15（実 g++ と一致）、`using _2` だけの場合は `_2` のみ有効で `_1` は未定義のまま、宣言 `int _1 = 42;` は宣言が優先される。

### CFAM-4（新規発見2件目）：古典アルゴリズムの比較子・述語形式が虚偽の arity 停止になる（一族）

実 C++ で有効なオーバーロードが「CompileError：○○ の引数の数が違います」で止まる（真の理由は形式未対応）。同根の正しい先例は sort／stable_sort／merge／accumulate／inner_product／partial_sum／adjacent_difference／inclusive_scan／exclusive_scan で、いずれも「未対応：比較関数や演算を指定する形式は未対応です」（`noComp()`）で止まる。カタログ syntax は全件とも既定形のみを宣言しており、停止自体は正当で文言だけが虚偽。

修正：`js/core/c-family.js` の cppCall に汎用ガードを追加。対象（各 case の既定 arity は不変。該当引数数で `noComp()` を呼ぶ）：min／max [1,2]→3、minmax [2]→3、clamp [3]→4、binary_search [3]→4、lower_bound／upper_bound [3]→4、equal_range [3]→4、is_sorted [2]→3、is_sorted_until [2]→3、nth_element [3]→4、partial_sort [3]→4、partial_sort_copy [4]→5、min_element／max_element [2]→3、minmax_element [2]→3、lexicographical_compare [4]→5、next_permutation／prev_permutation [2]→3、unique [2]→3、unique_copy [3]→4、inplace_merge [3]→4、includes [4]→5、set_union／set_intersection／set_difference／set_symmetric_difference [5]→6、make_heap／push_heap／pop_heap／sort_heap [2]→3、is_heap／is_heap_until [2]→3、find_end [4]→5、search [4]→5、search_n [4]→5、adjacent_find [2]→3、reduce [2,3]→4。特殊扱い：`equal`（4引数は二範囲形と述語形が同数）→ 4引数時は末尾が funobj なら noComp、5引数（述語付き）は noComp（4引数二範囲形は動作を確認）。`mismatch` → 4／5引数で末尾が funobj なら noComp、二範囲形は「mismatch の引数の組み合わせが未対応の形式です」で停止。`is_permutation` の述語形は未対応項目のため汎用停止のまま（観察に留める）。

## 6. 修正コミットと回帰テスト

- 変更ファイル（4件）：
  - `js/core/c-family.js` — CFAM-1（placeholders の using 指令）＋ CFAM-4（arity 一族の名指し停止ガード）
  - `js/types/csharp/advanced-engine.js` — CFAM-2（TimeSpan 厳密ティック／tsCmp／TimeOfDay 正確ティック）
  - `js/types/cpp/reference-advanced-part4.js` — CFAM-3（虚偽 NOEXIST 理由文9件の是正）
  - `tests/conv-r2-cfam.test.js` — 新規回帰テスト 14件（CFAM-1×4、CFAM-2×4、CFAM-3×4、CFAM-4×2）
  - `docs/audit/CONV-R2-CFAM.md` — 本報告書
- 共有ファイル（台帳、PROGRESS.md、DEVELOPMENT.md、precache.js）には触れていない。precache 再生成なし。GitHub 書き込みなし。
- テスト結果（対象ファイル中心。`npm test` 全連打は実施していない）：
  - 新規 `tests/conv-r2-cfam.test.js`：14/14 合格
  - C# 系（exp3-y2-csharp、adv-b5/e4/x7-csharp、conv-r1-csharp、adv-y3-cpp-remainder、adv-e7-cpp、conv-r1-c-cpp）：145/145 合格
  - c-family／C++ 系（muse-advanced-cpp-container／scalar、muse-fix-batch2〜13-cfamily／batch12-cpp、muse-fix-cfamily、muse-fix-ref-cfamily）：194/194 合格
  - adv-y3b-cpp-predicates（CFAM-3 のピン確認）：21/21 合格
  - 合計 374件・fail 0。両モード（simple／advanced）で検証プローブを再実行し、修正の有効性を確認した。
- 修正コミット：本レーンの作業コピーに1コミットで含める（報告書を含む）。

## 7. 実行した角度ID

- A-01 一次情報照合（関数・意味論）：F5、TimeSpan 境界、NOEXIST 群、抽出照合全般
- A-03 差分ファジング対実物：C++ 古典アルゴリズム基本形 45項目、ranges 結果構造体、cstdio、C# ラムダ／decimal／カルチャの実ランタイム照合
- B-09 構文エラーバッテリー：F5 掃引、未宣言掃引、arity 一族
- B-10 エラーメッセージ全数カタログ：停止文言の照合（虚偽原因の洗い出し）
- B-11 エラー帰属バッテリー・不変条件：F5 の再裁定、未宣言が真の原因のケース全般
- C-10 組み込み関数バッテリー：古典アルゴリズム全数掃引（103項目のうち抽出45項目＋既往テスト）
- C-12 宣言と振る舞いのマトリクス：カタログ status とエンジン挙動の突き合わせ（is_permutation／find_first_of の訂正を含む）
- F-01 関数挙動の全数検証：C++ 古典アルゴリズム基本形の実物照合
- F-04 リファレンス文面の正確性チェック：NOEXIST 理由文9件の虚偽発見
- M-01 エラーメッセージ全数監査：arity 失敗・「引数は数値です」等の虚偽原因文言の洗い出し

対象外にした角度と理由：C／C++／C# 以外の言語の角度（他レーン管轄）、D群（UI・表示・連携）・E群（保存・公開・基盤）は本レーンの対象言語の実行・カタログ検証の範囲外、N-01（処理結果の日本語説明の正確性）は正常系 narration の監査であり本レーンの課題に含まれない。RG-645、ImageJ doFit NaN（RG-708）、PS $? 模型には触れていない。

## 8. 未確認事項

- **TimeSpan.From* の NaN 経路**：実 .NET では ArgumentException だが、アプリのモデルでは `double.NaN` のメンバー参照自体が未対応停止になるため、NaN 入力の経路は到達確認していない（実装は NaN→ArgumentException を入れてある）。
- **古典アルゴリズムの残りの述語形**：`min`／`max` の初期化子リスト＋比較子形（2引数で比較子と同数）は現行のまま（同数衝突のため本ラウンドでは対象外。観察として記録）。
- **C# Math.* の decimal オーバーロードと Double.Parse の2引数形**：観察として報告（§4 参照）。文言是正は統合判断に回す。
- **accumulate 演算子形・ranges fold 系9件の対応化**：拡張判断として親へ候補報告する（本ラウンドでは status 不変）。
- **UI／ブラウザ実機での表示確認**：本レーンの検証はエンジン・カタログ層のプローブと Node テストのみ。画面表示の確認は他レーン／統合の範囲。
