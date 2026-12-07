# 拡張フェーズ3・ブロックY3 報告書（C++ 残部）

- 担当：拡張フェーズ3・ブロックY3 サブエージェント
- 作業ツリー：`work/exp3-y3/`（正本 `repo-reffix/` HEAD 6a12e5c のコピー）
- 日付：2026-11-20
- 検証環境：g++ 13.3.0-6ubuntu2~24.04.1（-std=c++23、libstdc++ 13）

## 結論

X3 残置252件のうち型・概念以外と、E7 分類で未着手だった群を再判定し、**174件を新規に対応化**した。内訳は <cstdio> 書式系36件（フェイリス裁定4：C のメモリ内 stdio モデルの再利用）、古典アルゴリズム32件、ranges 53件、関数オブジェクト型19件、関数オブジェクト返却16件、ポインタ（data／c_str）5件、デストラクタ11件、variant 一時オブジェクト2件。判定は全て自足プローブを実 g++ 13.3 で実走照合して行い（カタログ例の断片性には縛られない。計画書の裁定どおり）、反転した項目のうち例が断片のままでは利用者が詰まるもの・実物と異なるものは同じ教育点の自足な例へ置換した（22件、後掲）。libstdc++ 13 に実在しない *_range 群（25件）等は実物照合不能として従来どおり残置した。

## F-02 件数（C++、アプリ自身の方法で独立導出：loadAdvanced→mergeCatalog→countByStatus）

| 時点 | 総数 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| 開始時（6a12e5c） | 4,948 | 997 | 3,951 | 0 |
| 終了時 | 4,948 | **1,171** | **3,777** | 0 |

差分は +174件で、反転件数と一致する。カタログ差分はフィールド単位で検証し、変更は status（174）／caution（174）／example（22）のみで、name・syntax・description・source の変更は0件。

## 反転項目と実測根拠

照合方法：自足プログラム（`#include <bits/stdc++.h>`＋`using namespace std;`＋main 包み）をエンジンと g++ で実走し、stdout＋stderr 連結出力の一致を確認した（プローブ群：stdio 約33件、古典アルゴリズム約30件、ranges 約50件、関数オブジェクト約25件、ポインタ・デストラクタ・variant 約20件、いずれも全件一致。例外は下記の裁定分のみ）。

### <cstdio>（36件）
rename／tmpfile／fclose／fflush／fopen／freopen／setbuf／setvbuf／fprintf／fscanf／scanf／snprintf／sprintf／sscanf／fgetc／fgets／fputc／fputs／getc／getchar／putc／putchar／puts／ungetc／fread／fwrite／fseek／ftell／rewind／clearerr／feof／ferror／perror／stdin／stdout／stderr。
- 実装：C 側 `js/types/c/lib-stdio-advanced.js` の handlers／returnTypes を C++ 用に配線する新ファイル `js/types/cpp/library-advanced.js`＋`advanced-engine.js` を追加し、manifest に engineFile を登録。エンジン側は FILE 宣言・stdin／stdout／stderr の識別子読み・型名ゲートを C++ にも開いた（`js/core/c-family.js`）。
- caution は C カタログの実測文をそのまま再利用した（同一モデルのため）。マクロ（SEEK_SET 等）は C と同じく名前として解決せず数値で代替する。
- 実測で確定した境界：sscanf の長さ修飾子（%lf 等）は C モデルと同じく未対応（%f 形は一致）。`std::stdout` 等は **libstdc++ に実在しない**（g++ 実測でコンパイルエラー）ため、項目例は無修飾の stdout 等へ置換し、その旨を caution に明記した（エンジン側は std:: 付きでも動作する従来の寛容さは維持）。

### 古典アルゴリズム（32件）
copy_backward／move_backward／swap_ranges／replace_copy／remove_copy／unique_copy／reverse_copy／rotate_copy／shift_left／shift_right／is_sorted_until／adjacent_find／merge／inplace_merge／includes／set_union／set_intersection／set_difference／set_symmetric_difference／make_heap／push_heap／pop_heap／sort_heap／is_heap／is_heap_until／partial_sort_copy／minmax_element／find_end／search／search_n／reduce／transform。
- 実測で確定した意味論：swap_ranges の戻り値は第2範囲の終端イテレータ（pair ではない）。minmax_element は最小は最初の要素・最大は**最後**の要素を指す。集合演算の等しい要素は union／intersection のみ出力。make_heap は libstdc++ の __adjust_heap 再現（X3 の pq ヘルパ再利用）で配置まで一致。
- transform は関数オブジェクト（std::negate 等）を演算に取る形を実装。ラムダ形は式評価側で名指し停止する。
- move 系は値モデル上コピーとして再現する旨を caution に明記した。

### ranges（53件）
copy／copy_n／copy_backward／move／move_backward／swap_ranges／merge／set_union／set_intersection／set_difference／set_symmetric_difference／inplace_merge／replace_copy／remove_copy／reverse_copy／partial_sort_copy／remove／unique／rotate／find_end／search／search_n／find_last／mismatch／contains／contains_subrange／includes／lexicographical_compare／equal_range／minmax_element／minmax／next_permutation／prev_permutation／is_sorted_until／clamp／make_heap／push_heap／pop_heap／sort_heap／is_heap／is_heap_until／fill_n／advance／distance／next／prev／iter_swap／swap／iter_move／iota／rotate_copy／transform／data。
- 結果構造体は値モデルで再現：in_out_result／in_in_out_result／in_in_result／in_found_result はフィールド読み（.in／.out 等）、minmax 系は **min_max_result**（pair ではない。g++ 実測）、iota は iota_result{out, value}、部分範囲は subrange 値（begin／end／size／empty を実装）。
- 実測で確定した意味論：ranges::remove／unique の戻り部分範囲は **{新しい終端, 元の終端}**（消去用のはみ出し側）で、erase-remove イディオムが端から端まで一致した。
- ranges::shift_left／shift_right は **libstdc++ 13.3 に存在しない**（g++ 実測でコンパイルエラー）ため残置し、エンジン側も名指しで停止するよう揃えた（古典版は実在し対応済み）。

### 関数オブジェクト（型19件＋返却16件）
型：plus／minus／multiplies／divides／modulus／negate／equal_to／not_equal_to／greater／less／greater_equal／less_equal／logical_and／logical_or／logical_not／bit_and／bit_or／bit_xor／bit_not。構築はソース変換で内部形式へ書き換え、値モデル {__funobj} として保持・適用する。透過形（plus<> 等）・文字列・double・保持変数経由の呼び出しまで照合した。
返却：map／multimap／set／multiset の key_comp／value_comp（8件）、unordered_map／unordered_multimap／unordered_set／unordered_multiset の hash_function／key_eq（8件）。取得したオブジェクトの呼び出し（key_comp の比較、value_comp の pair 比較、key_eq の等価判定）まで照合した。
- std::hash は残置：hash\<string\> の実測値 4993892634952068457 級（2^53 超）で、モデルの安全整数範囲を超えるため正直に停止する（整数キーの恒等写像は再現できるが、カタログ例が文字列のため項目としては開かない）。

### ポインタ（5件＋ranges::data）
vector::data／array::data は要素配列を包むセルへのポインタとし、読み書き・別名・ポインタ等価まで実測一致。string::c_str は呼び出し時点の内容を指すポインタ（再呼び出しで等価）、string_view::data は終端なしのスナップショット、std::data はコンテナ／C 配列の両形を実装した。
- string::data は残置：文字列値がメモリ常駐でないため、書き込み別名を落とすスナップショットでは虚偽の再現になる（理由を caution に具体化済み）。

### デストラクタ（11件）
map／multimap／set／multiset／unordered_map／unordered_multimap／unordered_set／unordered_multiset／stack／queue／priority_queue。カタログ例は全件セミコロン欠落で無効な C++ だったため、修正した例へ置換した（下記）。list／forward_list はクラス自体が未実装（宣言が名指し停止）のため、そのデストラクタも残置。

### variant 一時オブジェクト（2件）
variant::operator=／variant::swap。`std::string{"a"}` 形式の一時オブジェクトをソース変換で括弧形へ寄せ、代入・swap とも実測一致した。

## 例置換の一覧（22件）

| 項目 | 置換内容 |
|---|---|
| std::fseek | `SEEK_SET` → 数値 `0`（マクロは名前として使えない。C と同じ割り切り） |
| std::setvbuf | `_IOFBF` → 数値 `0`（同上） |
| std::stdin／std::stdout／std::stderr | 例中の `std::stdin` 等 → 無修飾（libstdc++ に std:: 版は実在しない） |
| std::string::c_str | `const char* p = s.c_str();` → `auto p = s.c_str();`（const ポインタ宣言はエンジン全体で未対応の形） |
| std::data | 断片 `auto* p = std::data(v);`（auto* 宣言は未対応）→ 自足な `auto p` 形 |
| std::transform | ラムダ例 → `std::negate<int>()` を使う形（同じ教育点） |
| std::ranges::transform | ラムダ例 → `std::negate<int>()` を使う形（同上） |
| std::ranges::minmax | 範囲形式の例 → 実装した2引数の値形式 `minmax(3, 7)` |
| std::ranges::iota | 未宣言の `range` → `v` |
| デストラクタ11件 | セミコロン欠落の修正（`{ std::stack<int> st }` → `{ std::stack<int> st; }` 等） |

## 既存テストの是正（3ファイル）

機能追加に伴い、旧来の未対応を固定していたピンを実測根拠つきで是正した（テストの弱体化ではない）。
- `tests/muse-advanced-cpp-container.test.js`：`int* p = v.data();` の未対応ピン → 動作アサートへ（g++ 照合済み）。
- `tests/muse-fix-batch12-cpp.test.js`：`.c_str()` の名指し未対応ピン（要素・スカラー両形）→ 出力 "ab" の動作アサートへ。
- `tests/muse-lane-a8-regressions.test.js`：(1) transform＋negate の関数オブジェクト停止ピン → 実行結果 "-1-2-3" のアサートへ。(2) F-02 件数ピン 997／3,951 → 1,171／3,777（X3 の先例どおり是正分を反映し、経緯コメントを追記）。

## 残置と具体化した理由（主なもの）

- *_range 群25件＋span::at＋optional の begin／end（計27件）：libstdc++ 13.3 に未実装（コンパイルのみの存在確認で全件 NOEXIST を実測）。実物照合不能のため残置。
- va_list 形式7件（vfprintf 等）：C モデルでも未対応の形式。
- <cstdio> のマクロ・定数13件（SEEK_SET／SEEK_CUR／SEEK_END／_IOFBF／_IOLBF／_IONBF／EOF／BUFSIZ／FOPEN_MAX／FILENAME_MAX／L_tmpnam／TMP_MAX 等）と型2件（FILE／fpos_t）：C と同じく名前として解決しない割り切り。数値（SEEK_SET=0／SEEK_CUR=1／SEEK_END=2、_IOFBF=0／_IOLBF=1／_IONBF=2、glibc 実測）は fseek／setvbuf の caution に明記して代替可能にした。fgetpos／fsetpos は C モデルに無い。tmpnam は実装固有の名前生成＋ポインタ返却のため。
- 述語形アルゴリズム群（*_if、partition 系、fold 系、generate 系 等）：例がラムダ前提。関数オブジェクト述語は今回の applyFunobj 機構で技術的には適用可能なため、**任意の積み残しとして明示**する（実施は指示待ち）。本ブロックでは transform のみ関数オブジェクト形で開いた。
- 実装依存値29件（capacity／max_size／get_allocator／max_bucket_count 等）：値は実装定義であり、全変更操作にわたる割り当て履歴を追跡していないため、未検証の経路で値を捏造しないという裁定で残置。
- protected メンバ4件（stack::c 等）：ユーザー定義の派生クラスが必要な形式で未対応。
- ラムダ必須4件（optional::and_then 等、string::resize_and_overwrite）：ラムダ機構自体が未実装。
- std::complex 13件：型宣言を含む値モデルが未実装（parser の genericNames 停止＋型機構）。C の _Complex 型名とは別経路のため流用できない。
- デストラクタのうち未実装クラスのもの19件（list／forward_list／any／expected／unique_ptr 等）：クラス自体が未実装。
- key_compare／value_compare／key_equal の型項目12件：入れ子型（std::map<...>::key_compare）の宣言が未対応。flat 系コンテナ16件はクラス自体が未実装。
- format_to／format_to_n：出力イテレータのモデルが無い。

## ゲート結果

- 新規回帰テスト `tests/adv-y3-cpp-remainder.test.js`：10テスト全通過（期待値は全て g++ 13.3 実測）。
- 全スイート（`npm test`、TZ=Asia/Tokyo）：**8,030 通過／1 失敗**。唯一の失敗は precache 閉包テストで、新規ファイル `js/types/cpp/advanced-engine.js`／`library-advanced.js` が precache 未収載のため。本ブロックでは precache を再生成しない決裁（X2／X5 と同じ扱い。統合時に再生成される）であり、タイミング系の失敗は無かったため土台対照は不要だった。なお反転前の途中実行では、旧来の未対応を固定したピン3件（vector::data／c_str／transform の関数オブジェクト形）が失敗として現れ、いずれも実測根拠つきで是正した（上記「既存テストの是正」）。
- 検証の独立性：反転判定はカタログ例ではなく自足プローブで実施し、エンジン出力と g++ 出力を機械比較した。途中で見つけたエンジン側の不整合（set 演算の等要素規則、ranges::remove／unique の部分範囲の向き、minmax_element の結果型、swap_ranges の戻り値、hash\<string\> の型名正規化）は全て実測で切り分けて修正した。

## 注記

- コンテナ一時オブジェクトを式位置に置く形（例：`vector<int>{4}` を引数に渡す）は、エンジン全体の既存境界として名指し停止する（Y3 固有の制限ではない。ranges::includes は名前付き範囲では実測一致）。
- 作業は自ツリー `work/exp3-y3/` のみ。正本・他ブロック・台帳・precache には触れていない。GitHub 書き込みコール数：0件。
