# EXP3-Y3B：C++ 述語形アルゴリズム（拡張フェーズ3・追加ブロック）

実施：2026-11-20。土台は Y3 完了ツリー（ced4b2b）のコピー。ユーザーが
2026-11-20 に Y3 報告書の任意残件（述語形アルゴリズム）へ実施を明示
指示した追加ブロック。作業は本ツリー内のみ。正本・台帳・PROGRESS・
DEVELOPMENT・precache には触れていない。GitHub 書き込みはゼロ。

## F-02 件数（アプリ自身の方法＝loadAdvanced→mergeCatalog→countByStatus で独立導出、C++ 分）

- 開始時（Y3 終了時と一致）：総数 4,948 ＝ 対応 1,171 ／ 未対応 3,777 ／ 未検証 0、problems []
- 終了時：総数 4,948 ＝ **対応 1,231 ／ 未対応 3,717 ／ 未検証 0**、problems []
- 差分は反転 +60 件のみ（内訳は下記）。caution のみの具体化は 24 件。

## 前提の確定（実測）

- ユーザー定義関数の定義とラムダはエンジンの対象外（パーサ／変換層が
  名指し停止する）。したがって適用可能な呼び出し可能値は、標準関数
  オブジェクト値（Y3 の19種＋メンバ返却）と、その合成だけである。
  本ブロックはこの範囲で述語・生成子・演算を表現した。
- 述語の等価表現：x>0 ＝ bind_front(less<int>(), 0)、x<0 ＝
  bind_front(greater<int>(), 0)、x>10 ＝ bind_front(less<int>(), 10)、
  x==0 の否定等は logical_not、偶数判定は not_fn(bind_back(modulus,2))
  の合成でも照合した（bind_back は後述のとおり NOEXIST のためカタログ
  例には使わず、テストでも状態固定のみ）。

## 反転 60 件と根拠

全件について、カタログ例（置換後）を含む自足プログラムを実 g++ 13.3
（-std=c++23、libstdc++ 13）とエンジンで差分照合し、全て一致した
（古典・ranges・numeric・functional・探索子・optional の各群、90本超
のプローブ）。partition の要素順は libstdc++ の双方向アルゴリズムを
手トレース＋実走の2入力で固定した。

- 古典述語アルゴリズム（20）：all_of／any_of／none_of／for_each／
  for_each_n／find_if／find_if_not／count_if／copy_if／replace_if／
  replace_copy_if／generate／generate_n／remove_if／remove_copy_if／
  is_partitioned／partition／stable_partition／partition_point／
  partition_copy
- ranges 述語アルゴリズム（19）：同名の ranges 版（partition_copy の
  {in, out1, out2}、for_each の {in, fun}、remove_if の subrange 返却
  を含む）
- <numeric>（3）：transform_reduce（4引数＝内積形／5引数＝単一範囲／
  6引数＝二範囲の3形式）、transform_inclusive_scan（初期値あり・なし）、
  transform_exclusive_scan
- <functional>（15）：invoke／invoke_r（戻り値の型変換・void を含む）／
  not_fn／bind_front／bind（プレースホルダ _1／_2 の順序入替・不足時
  エラーを含む）／identity／placeholders::_1／placeholders::_2／
  ranges 関数オブジェクト型6種（equal_to／not_equal_to／greater／less／
  greater_equal／less_equal）
- 探索子（3）：default_searcher／boyer_moore_searcher／
  boyer_moore_horspool_searcher（std::search の3引数形。3種とも観測
  結果は同一で、未発見＝末尾・空パターン＝先頭を照合）
- optional::transform（1）：値あり・空・連鎖を照合

## 例置換の一覧と開示

ラムダ前提だったカタログ例は、関数オブジェクトで書いた自足な等価例
へ置換した（先例：X6・収束ラウンド1 Rレーン・Y3 の22件）。置換した
のは上記の反転項目のうち例がラムダ形だった全件で、置換の要点は次の
とおり。caution には各項目の対応範囲（ラムダ形は未対応、ranges は
射影 proj の指定も未対応）を明記した。

- 述語は bind_front 合成（x>0／x<0／x>10）または logical_not
  （count_if の 0 の個数）で置換。
- for_each／for_each_n の「要素を変更するラムダ」は negate の適用へ
  置換（関数オブジェクトでは要素を変更できない。実物でも negate
  適用ではコンテナは不変で、戻り値の呼び出し可能値が返ることを照合）。
- generate／generate_n の「カウンタを捕捉する生成子」は定数生成子
  bind_front(plus<int>(), 1, 2) へ置換。状態を持つ生成子は未対応の
  まま caution に明記した。
- invoke／invoke_r／not_fn／bind／bind_front／placeholders／探索子／
  optional::transform は関数オブジェクト形の例へ置換。
- 例を変えなかった反転：transform_reduce（既存例が既定形で実施可能）、
  identity と ranges 関数オブジェクト型6種（既存例が元から関数
  オブジェクト形）。

## エンジン変更（js/core/c-family.js のみ）

- 変換層：ranges アルゴリズム名16件を追加。ranges 関数オブジェクト
  型6種の構築（{}／()）を funobj 構築へ変換。std::identity の構築、
  std::placeholders::_N、invoke_r の型引数形を疑似名へ変換。
- applyFunobj：合成値（not_fn／bind_front／bind_back／bind）と
  identity の適用を追加。bind はプレースホルダを呼び出し引数へ
  対応付け、不足はエラーにする（実物はコンパイルエラー）。
- cppCall：placeholder／invoke／invoke_r／not_fn／bind_front／
  bind_back／bind の構築、探索子の構築、std::search の探索子形、
  古典述語アルゴリズム22ケース、<numeric> transform 系3ケース。
- cppRangesCall：述語ヘルパと19ケース（remove_if は既存分岐へ実装）。
- cppClassMemberCall：optional::transform。
- cppMemberCall：ranges 結果構造体の callable フィールド（for_each
  の fun）の呼び出し——**実測で見つけたエンジン欠陥の修正1**。
- 宣言の auto 推論：optional 値（transform 等のメンバ呼び出し結果）
  を対象 optional の宣言型で受ける分岐を追加——**同・欠陥の修正2**
  （従来は「auto の型推論はコンテナ・イテレータ・pair の初期化子
  だけ対応します」で停止した。要素型が変わる変換では型表示が元の
  optional のままになる近似を含む。値そのものは実測一致）。
- transformDisplay：プレースホルダ値と探索子値の表示。

## 残置と理由の具体化（caution を訂正した24件を含む）

### libstdc++ 13.3 に未実装（NOEXIST を存在確認プローブで再実測）

- ranges::fold_left／fold_left_first／fold_right／fold_right_last／
  fold_left_with_iter／fold_left_first_with_iter（6件）：汎用 caution
  および述語 caution から NOEXIST の理由へ具体化した。
- ranges::find_last_if／find_last_if_not、ranges::for_each_n（3件）：
  同上。
- ranges::shift_left／shift_right（2件）：従来 caution の「戻り値が
  構造体のため」という理由は誤りで、真の理由は NOEXIST（エンジンの
  停止文言とも一致）。caution を訂正した。
- **std::bind_back（1件）**：存在確認プローブと行為プローブの2経路で
  「'bind_back' is not a member of 'std'」を確認（libstdc++ への実装
  は GCC 14 以降）。反転を取りやめ NOEXIST の理由へ具体化した。
  なおエンジン側には規格どおりの bind_back 合成を実装してあるが、
  カタログ状態は未対応のままなので、RG-705 と同じ「状態と実行
  ディスパッチの不一致」が残る。統合時に親側で（B6 の4件と同様に
  ディスパッチ側を名指し停止へ寄せるか）判断されたい。

### 基盤不在（構築だけの再現は誤値を生むため開かない）

- std::function／move_only_function／copyable_function／function_ref
  と、そのメンバ9件、bad_function_call：関数シグネチャを型引数に取る
  型消去ラッパで、宣言自体がエンジンの型モデルで解析できないことを
  実測した（「代入先が不正です」）。4つの型項目と bad_function_call
  の caution をこの理由へ具体化した。
- std::ref／std::cref／std::reference_wrapper：参照の別名意味論
  （参照先の変更への追随・参照経由の代入・コンテナ格納時の参照共有）
  が値モデルに無い。宣言も解析できないことを実測した。
- std::mem_fn：メンバポインタの値モデルが無く、カタログ例は
  ユーザー定義クラス前提（クラス定義自体も対象外）。

### ラムダ／呼び出しの形が必須

- optional::and_then／or_else：戻り値自体が optional の呼び出しが
  必要で、関数オブジェクトでは戻り値の optional を作れない。
- string::resize_and_overwrite：呼び出しが文字列バッファへ直接
  書き込む形式。

### 本ブロックの対象外として記録する観察

- sort 等の比較子形：比較子オーバーロードは独立したカタログ項目
  ではなく、既定形で対応済みの単一項目のため反転対象は存在しない。
- accumulate 等の演算形：E7 の「加算のみ」決定で固定された対応済み
  項目であり、本ブロックでは変更しない。transform_reduce が演算を
  受けることとの非対称は残る（収束ラウンドの判断候補として記録）。
- 古典 find_first_of／is_permutation は述語ではなくイテレータ対形が
  停止理由。sample／shuffle は乱数エンジンの値モデル（別系統）。
  lexicographical_compare_three_way は三方比較の結果型が未実装。

## テストとゲート

- 新規回帰テスト tests/adv-y3b-cpp-predicates.test.js：21件、全通過
  （カタログ状態と F-02 件数の固定を含む。期待値は全て g++ 実測）。
- 既存ピンの更新：tests/muse-lane-a8-regressions.test.js の C++ F-02
  件数を 1,171／3,777 → 1,231／3,717 へ更新。根拠は本報告書の独立
  導出（countByStatus）と当該テスト自身の実測値の一致。コメントの
  件数変遷にも Y3B の行を追加した。これ以外の既存テスト変更はない。
- 全スイート npm test：JST 8,053件・fail 1／UTC 8,053件・fail 1。
  唯一の失敗は precache 閉包（js/types/cpp/advanced-engine.js の
  収載／遅延の振り分け）で、土台ツリー（exp3-y3）でも同一に失敗
  する既存分であることを対照実行で確認した。Y3 の新規ファイルの
  分類は統合時の precache 再生成で解消される分であり、本ツリーでは
  precache を再生成していない（規律どおり）。
- 使った書き込みコール数：0件
