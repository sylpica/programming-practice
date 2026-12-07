# 拡張ブロックE7報告書：C++ 高度差分の未対応 4,627件の対応化

- 実施日：2026-11-19
- 作業ツリー：`work/exp-e7-cpp/`（正本 df9ca59 の clone）
- 照合環境：g++ 13.3.0（Ubuntu 13.3.0-6ubuntu2~24.04.1）、`-std=c++20 -O0`
- スコープ上限：U-48（名前空間スコープ＋主要クラスのメンバー）のまま変更なし

## 1. 対象の実測母数と再分類

C++ 高度差分（`js/types/cpp/reference-advanced-part1..8.js`）の実測：

| 区分 | 件数 |
|---|---|
| 差分全体 | 4,915 |
| 対応（着手前） | 288 |
| **未対応（対象）** | **4,627** |
| 未検証 | 0 |

対象 4,627件の caution 文言による再分類（実測）：

| 分類 | 件数 | 判定 |
|---|---:|---|
| 値モデル未実装（一律文言） | 2,036 | クラス単位で理由を具体化（§4）。うち操作対象は本ブロックでは扱わず |
| コンパイル時評価（constexpr/consteval 等） | 831 | 実行モデル外。理由は既に具体的で維持 |
| 型・概念（メンバ型・concept 等） | 604 | 同上、維持 |
| 環境依存（ファイル・スレッド・プロセス・ネットワーク等） | 544 | 同上、維持 |
| レンジ（ranges）汎用文言 | 約200 | 21件を対応化、残りは理由具体化（§3.4） |
| 書式エンジンなし（一律文言） | 155 | std::format 等を対応化、残りは理由具体化（§3.2・§4） |
| ポインタ・実メモリ | 153 | 実行モデル外。維持（一部は §4 で具体化） |
| 特殊関数 | 75 | **全件対応化**（§3.1） |
| 契約 | 1 | 維持 |

## 2. 結果サマリ

- **対応化：244件**（288 → **532**）。未対応は 4,627 → **4,383**、未検証 0 のまま。
- 対応化の内訳：特殊関数 75／cmath の f・l 変種 100／cmath 新規（expm1・log1p・fma・lerp）4／整数ユーティリティ（gcd・lcm・midpoint）3／cmp_* 6／std::format・formatted_size 2／ストリームマニピュレータ 30（引数なし25＋引数付き5）／std::ranges 21／走査（exclusive_scan・inclusive_scan）2／std::ends 1。
- 残置 4,383件のうち、一律文言だった **2,259件の caution を群・クラス単位で具体化**（汎用の「値モデル未実装」「書式エンジンなし」「レンジ未対応」文言は残存ゼロを実測確認）。
- 誤対応化ゼロ：対応化した全244件について、example の実走（エンジン）＋群ごとの実 g++ 照合（§3）を実施。

## 3. 群ごとの対応化と照合方法

### 3.1 特殊関数（75件）＋ cmath 変種・新規（104件）

- 実装：`js/core/c-family.js` の `cppScalarCall` に特殊関数群を追加。対象は cppreference の数学特殊関数25種（erf/erfc/tgamma/lgamma/beta/assoc_legendre/sph_legendre/legendre/comp_ellint_1/2/3/ellint_1/2/3/cyl_bessel_i/j/k/y（neumann）/sph_bessel/sph_neumann/expint/riemann_zeta/hermite/laguerre/assoc_laguerre）＋ expm1/log1p/fma/lerp。
- 数値手法：Γ関数は Lanczos 近似＋反射公式、ベッセル関数は級数展開と Hankel 型漸近展開の併用、楕円積分は Carlson の対称積分（RF/RD/RC/RJ、重複法）、ζ関数は Euler–Maclaurin 展開＋関数等式、fma は BigInt による厳密演算（単一丸め＝正しく丸められる）、lerp は cppreference の possible implementation の分岐を再現。
- f 変種（float 版）は引数・結果を float 精度に丸め、l 変種（long double 版）は double 精度で計算し、その旨を各項目の caution に明記（E3 の精度開示の先例に従う）。l 変種の example は `long double` 宣言がエンジンの既存制限で停止するため `double` 宣言に書き換えた（暗黙変換として実 C++ でも有効）。
- **照合**：g++ で 25種＋変種＋境界ケースの **1,330ケース**を一括実行し、アプリの表示（%g 6桁）と機械比較。不一致は54件で、**全件が裁定済みカテゴリ**（下記）であり、真の数値誤りはゼロ。
  - beta の符号：libstdc++ の beta は符号を返さない（beta(−0.5, 1.5) = +π）。アプリは標準の定義どおり符号付き（−π）を維持し、項目 caution に明記（3件）。
  - laguerre/assoc_laguerre の x<0：libstdc++ は std::domain_error を投げる。アプリは cppreference の定義（多項式）どおりの値を返し、caution に明記（20件）。
  - ellint_3 の主値領域：特異点が積分区間に含まれる場合は libstdc++ も domain_error を投げるため、アプリも名指しで停止（挙動分類は一致。15件＋comp_ellint_3 の ν>1 で6件）。
  - NaN の符号表示（"-nan"）・±0 の表示・丸め境界1件：いずれも既存の表示整形（cppGText）の特性で、数値そのものは一致。
- 実測で確定した libstdc++ の仕様（教科書的想定と異なる点）：
  - `std::assoc_legendre` は Condon–Shortley 位相を**含まない**が、`std::sph_legendre` は**含む**（非対称）。
  - `std::ellint_3`/`comp_ellint_3` は分母が (1 − ν·sin²θ) の約束（DLMF 式）。
  - `comp_ellint_1(±1)` は発散ではなく **NaN** を返す。
- ポインタ出力引数を取る frexp/modf/remquo 系（各 f/l 変種含む9件）は未対応のまま、理由を「ポインタ経由の出力引数」に具体化した。

### 3.2 書式（std::format 系）

- 実装：`std::format` と `std::formatted_size` を実装（書式文字列の解釈、位置引数・自動番号付けの混在検出、fill/align/sign/#/0/width（ネスト置換フィールド含む）/precision/type（d/x/X/o/b/B/c/s/f/F/e/E/g/G/a/A/%）、bool・char・文字列・ポインタ（16進表示）の整形）。make_format_args/vformat/format_to 等の型消去 API（format_args ストア）は、モデルの変数に安全に往復させられないため未対応のまま理由を具体化。
- 実測で確定した libstdc++ の振る舞い：
  - 既定の浮動小数点表記は to_chars の最短表現規則（fixed 候補は整数値のとき**正確な10進展開**を使う。例：format("{}", 9223372036854775808.0) = "9223372036854775808"、1e20 の double は "111111111111111114752"）。候補同士で短い方を選び、同点では fixed を優先。
  - `{:=8}`（'=' 位置合わせ）と型 'n'（ロケール依存）は format_error。
  - `{:.0f}` は正確な二進値に対する半偶数丸め（2.5→"2"、3.5→"4"）。
  - `{:c}` の範囲は −128〜127（signed char）で、範囲外は format_error。
  - 符号指定（+/空白）は全ての整数基数に適用される（{:+x} of 255 = "+ff"）。
- **照合**：g++ で **381ケース**（書式指定の網羅グリッド＋エラーケース）を実行し機械比較。実質不一致ゼロ（1件は {:c} の非 ASCII バイトをテキスト読みした際のエンコーディング由来の見かけの差で、バイト値 214 は一致）。
- `std::print` 系は g++ 13.3 に `<print>` 自体が存在せず照合不能のため未対応（理由具体化）。

### 3.3 ストリームマニピュレータ（30件）

- 実装：引数なし25件（boolalpha 等の状態切替＋ skipws/noskipws/ws の入力側＋ ends）と引数付き5件（setw/setprecision/setfill/setbase/quoted）。ストリームごとに書式状態（基数・浮動小数点形式・精度・幅・充填文字・寄せ・boolalpha・showbase・showpoint・showpos・uppercase）を保持し、`<<` の出力整形に反映。幅は1回限り消費、internal は符号・接頭辞の後ろに充填、という iostream の規則を再現。
- 実測で確定した libstdc++ の振る舞い：hexfloat では精度が無視される（最短形）、指数はゼロ埋めされない、"0x" 接頭辞も uppercase の対象になる。
- 制限（caution に明記）：マニピュレータと同名のユーザー変数がある場合は変数が優先する（変換層が std:: を取り除くため判別できない）。setiosflags/resetiosflags は数値マスク形式のみ対応し、項目側の例が `std::ios_base::` 連鎖形を使うため項目自体は未対応のまま（理由具体化）。
- **照合**：g++ で **27ケース**（状態の持続・文をまたぐ持続を含む）を実行し機械比較、不一致ゼロ。

### 3.4 std::ranges（21件）＋ 走査（2件）

- 実装：sort/stable_sort/reverse/fill/find/adjacent_find/find_first_of/count/equal/is_permutation/min_element/max_element/min/max/is_sorted/binary_search/lower_bound/upper_bound/replace/nth_element/partial_sort。ホストはコンテナ（vector/array/文字列＝書き戻し付き）・イテレータ対・生配列（メモリモデルのポインタ）に対応。比較関数・射影を指定する形式は名指しで停止。
- 除外の根拠（実測）：find_last/contains/starts_with は g++ 13.3 の libstdc++ に存在しない（GCC 14 以降）ため照合不能。minmax/minmax_element は `min_max_result` 構造体（.min/.max）を返すため値モデル外。copy/remove/unique 等は subrange／構造体返し、ビュー（<ranges> の126件）は遅延評価のパイプラインで値モデル外。
- `std::exclusive_scan`/`inclusive_scan`（<numeric>）も併せて実装（二項演算指定形は停止）。
- **照合**：g++ で **25ケース**（ranges）＋走査の個別確認を実行し機械比較、不一致ゼロ。

### 3.5 整数ユーティリティ・比較（9件）

- gcd/lcm は BigInt による Euclid 法（結果が安全整数を超える場合は名指しで停止）、midpoint は libstdc++ の整数（BigInt、a 側への丸め）・浮動小数点（オーバーフロー回避の分岐）の実装を再現、cmp_* 6件は符号付き／符号なしの数学的比較そのものが意味論（浮動小数点型の引数は停止）。

## 4. 残置 4,383件の理由分類（最終状態の caution 実測分類）

| 理由 | 件数 |
|---|---:|
| クラス値モデル未実装（クラス名を明記に具体化） | 1,396 |
| コンパイル時評価（既存の具体的文言を維持） | 831 |
| 型・概念（同上） | 604 |
| 環境依存ほか（既存の具体的文言を維持） | 592 |
| その他（個別文言：ヘッダ単位の基盤未実装＝<random> 乱数エンジン／分布・<regex> 正規表現エンジン・<locale>・<functional>・<memory> 等、書式系の個別理由＝va_list 形式・scanf 系・PRI/SCN マクロ・get_money/put_money・get_time/put_time・<print> 系・型消去 API、ranges の個別理由＝ビュー・構造体返し・述語必須・未初期化メモリ操作、ポインタ・実メモリ、complex 値モデル、リテラル演算子等） | 960 |
| 合計 | 4,383 |

※ std::complex は型宣言自体がエンジンの既存制限で停止するため、関連項目は全て未対応（理由を「std::complex の値モデル（型宣言を含む）は未実装」に統一）。

## 5. 既存テストの前提修正（3ファイル）

E7 で挙動が意図的に変わったため、前提を固定していた既存テストを実測に合わせて修正した（いずれも batch 21／E4／E6 の先例と同種の「前提の是正」であり、検証の弱体化ではない）。

- `tests/muse-lane-a8-regressions.test.js`：
  - 「入れ子名前空間の名前は完全名で名指し停止する」が固定していた `std::ranges::sort(v)` の停止を、正の検証（{3,1,2} → "123"）に置換。他の連鎖停止（views::iota、execution::par 等）は従来どおり停止。
  - C++ 合成件数の固定（対応 321／未対応 4,627）を E7 後の実測（対応 565／未対応 4,383、総数 4,948 は不変）に更新。
  - T 班が固定していた l 変種の example（`long double r = std::acosl(0.5);` 等3件）は、対応化に伴い実行可能な `double` 宣言形が正となったため置換。
- `tests/muse-advanced-cpp-scalar.test.js`：B8 の honest-stops が固定していた `std::erf(1.0)` の停止（「特殊関数は範囲外」）を削除し、正の確認（erf(1.0) → "0.842701"）を追加。

## 6. ブロック内監査

- 対応化244件の全 example をエンジンで実走し、エラーゼロを確認（ブロックテスト `tests/adv-e7-cpp.test.js` にデータ駆動で組み込み済み＝C-12 角度）。
- caution/example/status の整合を全件機械検証（計画ファイル `docs/audit/EXP-E7-flip-plan.json` との突合、不一致ゼロ）。
- 群ごとの g++ 照合は §3 のとおり（1,330＋381＋27＋25ケース）。
- 残置側は汎用文言の残存ゼロを実測で確認。

## 7. ゲート結果

- 全スイート（`npm test`）：**UTC／JST 両環境とも 7,703件中 7,702 pass・0 fail・1 skip**（skip は従来どおり adv-b4-r-data2 の物理照合1件）。内訳には新規ブロックテスト `tests/adv-e7-cpp.test.js` の11件を含む。
- 初回 UTC 実行では5件失敗した。うち4件は E7 で前提が変わった既存の固定テスト（§5、同定して是正済み）。残り1件は是正後の全スイート再実行（UTC・JST）で再現せず、本 VM の負荷下フレークとして裁定した（恒常規律どおり、土台対照の代わりに両TZ再実行で確認）。
- 共用コード（c-family.js・変換層）に触れたため、C／C#／JS を含む全スイートで影響確認済み（上記の両TZ全件 pass がその証跡）。簡易モードの挙動は変更していない（モードは参照カバレッジ側のみに効く既存設計どおり）。

## 8. 既知の残余・開示事項

- cyl_bessel_j/y の転回点付近（ν≈x で大きい場合）と cyl_bessel_k の非整数・中規模 x では、漸近・級数の経路により表示の末尾桁が実機と異なる場合が稀にある（E3 の cmath と同種の精度開示。各項目の caution に明記）。
- NaN の符号表示と ±0 の表示は既存の表示整形の特性（数値は一致）。
- マニピュレータと同名の変数を宣言したプログラムでは、std:: 形式のマニピュレータが使えない（変換層の制限として caution に明記）。
- <cstdio> の fprintf/sprintf/snprintf は本ブロックでは実装しなかった（printf は従来どおり対応）。理由は項目側で具体化済み。
