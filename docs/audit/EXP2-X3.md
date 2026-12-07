# 拡張フェーズ2・ブロックX3 報告書（C++ クラス値モデル）

- 担当：拡張フェーズ2・ブロックX3 サブエージェント
- 作業ツリー：`work/exp2-x3/`（正本 `repo-reffix/` HEAD ed2b80c＝修正バッチ36 のコピー）
- 日付：2026-11-20
- 検証環境：g++ 13.3.0-6ubuntu2~24.04.1（-std=c++23、bits/stdc++.h の PCH 使用）

## 結論

裁定済みクラス群（string／vector／array／deque／map／unordered_map／set／unordered_set／stack／queue／priority_queue／pair／tuple／optional／variant／span／string_view とそのイテレータ）に **multi系4クラス（multimap／unordered_multimap／multiset／unordered_multiset）を追加**し（理由は後述）、値モデルをエンジンに実装した。対象795項目（対応済み111＋未対応684）について、全項目の example をエンジン実走＋g++ 実走で突合する反転ハーネスで判定し、**432件を新規に対応化**した。出力不一致・g++ 実行時エラーは反転候補に0件（虚偽の対応化なし）。既存対応111件は全件再検証を通り、回帰0件。

## F-02 件数（C++、独立導出：基礎33＋高度4,915のステータス集計）

| 時点 | 総数 | 対応 | 未対応 | 未検証 |
|---|---|---|---|---|
| 開始時（ed2b80c） | 4,948 | 565 | 4,383 | 0 |
| 終了時 | 4,948 | **997** | **3,951** | 0 |

- 母数の起点：E7 分類（台帳 RG-697）で C++ 高度差分 未対応4,383件のうち「クラス値モデル未実装」が1,396件。本ブロックの対象クラス群に属する未対応は684件（multi系202件を含む）で、残りはコンパイル時評価・型／概念・環境依存・ポインタ／実メモリ等、対象外として正しい分類だった。
- 既存テスト `tests/muse-lane-a8-regressions.test.js` の件数ピンは、従来の運用どおり本ブロックの是正分（+432）を反映して更新した（総数4,948は不変）。

## 段階ごとの対応化件数と根拠

反転の判定基準：項目の example を `#include <bits/stdc++.h>`＋`using namespace std;`＋main 包みでエンジンがエラーなく完走し、かつ g++ でコンパイル・実走して（出力がある場合は）出力が一致すること。example が未宣言変数を前提とする断片は、機能が実装済みでも対応化しない。

| 段階 | 件数 | 根拠 |
|---|---|---|
| 段階1 基盤（値意味論） | 50 | クラス項目17件＋コンストラクタ／operator= 33件。生成・コピー・代入・比較・表示・最終状態への現れ方のみで example が完走する項目 |
| 段階2 主要クラスのメンバ関数群 | 382 | 要素アクセス・追加／削除・検索・イテレータ取得・extract／merge・bucket 系・get／tie 等、メンバ実装を要する項目（イテレータ型項目44件を含む） |
| 段階3 algorithms／ranges 依存 | 0 | 対象は set 集合演算系と *_range 系のみ。集合演算の example は未宣言変数前提の断片で実行検証できず、*_range は検証環境の libstdc++ に未実装（次節）。分類は更新済み |
| 合計 | **432** | |

クラス別内訳：string_view 39、unordered_map 36、deque 36、unordered_set 35、map 35、set 34、multiset 34、unordered_multiset 35、unordered_multimap 32、multimap 31、span 25、optional 14、priority_queue 12、queue 11、stack 10、variant 6、tuple 4、string 3。

### multi系を追加した判断

裁定済みの対象範囲に multi系は明記されていなかったが、(1) E7 分類の「クラス値モデル未実装」1,396件に multi系202件が含まれ、(2) 値表現・検索・挿入の機構が一意版と共通で、差分は等価キーの扱いのみ、(3) 反転ハーネス第1回で multi系の example が偶然通る例もあり放置すると申告と実態がずれる、ため実装対象に含めた。等価グループの順序は libstdc++ の一次資料（bits/hashtable.h の `_M_insert_multi_node`／`_M_compute_hash_code`／`_M_rehash_aux`、`__is_fast_hash` と `__small_size_threshold`）と実測で確定した：高速ハッシュ（整数等）はグループ直前へ挿入（新しい順）、低速ハッシュ（string／long double）は要素数20以下なら先頭の等価要素の直後へ挿入（実測 `1 3 2` 型）、rehash 時は等価要素の相対順序を保存する。

## 実装の要点（js/core/c-family.js、js/types/cpp/index.js）

- 値表現：map/set は順序付き配列を持つレコード、unordered 系は反復順の配列＋buckets／nr／mlf の状態、stack/queue/priority_queue は要素配列（PQ は libstdc++ の `__push_heap`／`__adjust_heap` を逐語再現し内部配列順まで一致）、optional/variant/tuple/span/string_view/node ハンドル／insert 戻り値を専用レコードで表現。
- unordered の rehash ポリシーは `_M_need_rehash` の逐語再現（素数リストは実測抽出、初期バケット1、初回挿入で13へ等、遷移を実測照合）。`std::hash` は整数＝恒等、文字列＝MurmurHash64A（_Hash_bytes、seed 0xc70f6907）、浮動小数点＝バイト列ハッシュで実測全件一致。max_load_factor の setter は実物どおり「次回リサイズ閾値のリセットのみ」で即時 rehash しない。
- insert(node) のノードハンドル意味論（引数ハンドルは成否によらず空になる等）、optional の格納値への `->` 転送、get／get_if／holds_alternative／tie（右辺も tie のときは参照越しの逐次代入で別名の自己代入が実物どおり見える）、範囲 for のキー不変条件、string::copy、span::at／size_bytes、アダプタの push_range 等を実装。
- 修飾名ゲートの許可リストと型パーサに新クラス群のイテレータ型（local_iterator を含む）を追加。scan（js/types/cpp/index.js）の MEMBER_CLASSES も拡張。

## 残置（252件）と具体化した理由

全残置項目の caution は「値モデルは未実装」という旧文言から、理由を具体化した文言へ書き換え済み（199件）。

| 理由 | 件数 | 内容 |
|---|---|---|
| 型・概念そのもの | 156 | value_type／size_type／pointer／reference／key_type／node_type／key_compare 等の型エイリアス項目。B8 の先例どおり型項目は対応化しない（iterator 型項目は対応化済み） |
| 実装依存の値 | 29 | max_size／capacity／get_allocator／max_bucket_count。値が処理系依存で一意に定まらない |
| 範囲系メンバ（*_range／push_range／insert_range） | 22 | エンジンには標準準拠の実装があるが、検証環境の libstdc++（GCC 13）に未実装で実物照合ができないため対応化しない。insert_range（連想系）は pair の C 配列を範囲として渡す形式も未対応 |
| 関数オブジェクトを返す | 16 | key_comp／value_comp／hash_function／key_eq。関数オブジェクト値がモデルの外 |
| デストラクタ | 11 | example 自体が実物でも不正な形（宣言後のセミコロン欠落）で、g++ でもエラーになるため実行検証できない |
| ポインタ系 | 5 | data／c_str。生ポインタを返すメンバ |
| ラムダ必須 | 4 | optional::and_then／or_else／transform、string::resize_and_overwrite。ラムダはエンジン全体で未実装 |
| protected メンバ | 4 | stack::c／queue::c／priority_queue::c／comp。ユーザー定義の派生クラスが必須 |
| C++26 機能 | 3 | span::at、optional::begin／end（＋iterator 型2件は型分類側）。libstdc++ 13 に未実装で実物照合ができない（span::at はエンジン実装済み） |
| Type{...} 一時オブジェクト | 2 | variant::operator=／swap の example が `std::string{"a"}` 形式を使う。式位置の Type{...} はパーサ未対応 |

その他の既知の制限・近似（報告書への明記事項）：
- npos はエンジン全体の規約として番兵 −1 でモデル化（`find(...) == string::npos` は真。cout へ直接出すと −1 となり、実物の 18446744073709551615 とは一致しない。B8 以来の既存制限）。
- rehash は新バケット数が現在と異なる場合のみ実施（同数の場合の並べ替えは省略）。unordered の素数リスト範囲外（>5087）は次の素数で近似。
- span の extent は受理するが保持しない。string_view の最終状態表示は文字列変数バッキング時に「string_view（長さ N）」の placeholder（cout 出力は実テキストで正しい）。
- 構造化束縛・if-init 文・const 参照宣言・node の value()／mapped() への代入はパーサ／エンジン未対応。対象項目の example での出現はいずれも0件のため対応化への影響なし。
- map への単体 pair 挿入で、キーも値も pair／配列型の場合 `{{{1,2},{3,4}}}` が初期化子リストと誤読されうる（波括弧ヒューリスティクスの残存エッジ）。

## 検証（ゲート）

- 差分プローブ（自作コードを g++ 実走と突合）：第1ラウンド85件・第2ラウンド36件・multi系13件。最終的に残る不一致は、libstdc++ 13 未実装を突くプローブ側の問題と、対象 example 出現0件の既知残置（構造化束縛、Type{...}、if-init、node value() 代入、optional へのコンテナ格納、tuple_size、data()）のみ。新規のエンジン欠陥として見つけたもの（insert(hint, 値) の誤認、optional の格納文字列への変更系メンバ、tie の逐次代入、max_load_factor setter の意味論、unordered の at 欠落、string::copy 未実装、イテレータ型宣言のゲート等）はすべて修正し実物一致を確認した。
- unordered のファズ照合（決定的擬似乱数による挿入／削除列）：反復順と bucket_count が g++ と完全一致。
- 新規回帰テスト `tests/adv-x3-class-values.test.js`：22件、全通過（期待値はすべて g++ 13.3 実測ベース）。
- 既存テストの更新：件数ピン（+432）と、B8／A8 の「未対応を前提とする」3テストを、新しい実物一致の振る舞いを検証する形へ更新（弱体化ではなく、対応化した宣言・代入が正しく動くこと＋対象外の list／shared_ptr が従来どおり名指し停止することの確認へ置換）。
- **全スイート：7,882件中 7,881 pass／0 fail／1 skipped（既存の skip）**（TZ は Asia/Tokyo、単独実行）。

## 変更ファイル

- `js/core/c-family.js`（値モデル・メンバ・型・表示・比較・範囲 for・scan ゲート）
- `js/types/cpp/index.js`（scan の MEMBER_CLASSES 拡張）
- `js/types/cpp/reference-advanced-part1..8.js`（432件の status／caution 反転、199件の caution 具体化。変更は status／caution フィールドのみで、項目の順序・他フィールドは不変であることを HEAD との全件比較で確認）
- `tests/adv-x3-class-values.test.js`（新規22件）
- `tests/muse-lane-a8-regressions.test.js`、`tests/muse-advanced-cpp-container.test.js`（前提変化分の更新）

precache は再生成していない（統合時に再生成する規律どおり）。台帳・PROGRESS.md・DEVELOPMENT.md 等の共有ファイルには触れていない。GitHub 書き込みはしていない。
