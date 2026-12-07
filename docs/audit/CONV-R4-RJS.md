# CONV-R4-RJS 報告書（収束判定ラウンド第3試行・R-JS レーン）

- 対象ビルド：統合バッチ45（HEAD 2500b18）
- 作業ツリー：`work/conv-r4-rjs/`（本レーンの変更のみ。共有ファイル・台帳・PROGRESS・precache には未接触。reference-r2.json とカタログ文面は変更なし＝同期ピンの移動なし）
- 検証方法：保持確認は全てピンの読み合わせではなく、実 R 4.3.3（`~/workspace/r433/root/usr/lib/R/bin/exec/R`）／実 Node v24.22.1 との再実測（差分バッテリー）で行った。
- GitHub 書き込み：0件。

## 実施角度（角度カタログ）

| ID | 実施内容 |
|---|---|
| A-01 | 一次情報照合：R の [[／[／data.frame／行列意味論と JS の記述子・整合性レベル意味論を実ランタイムと項目単位で照合（本レーン全体） |
| A-03 | 差分照合（対象を絞った体系的バッテリーとして実施。ランダム文法ファズではなく、是正点とその兄弟面を格子状に列挙して実物と突合せ） |
| A-17 | 値表示形式：ベクトル・行名・NULL 等の表示を全バッテリーで照合 |
| A-18 | 警告文言：実 R の警告文（"row names were found from a short variable and have been discarded"、"named arguments other than 'exact' are discouraged" 等）が trace に逐語で現れることを確認 |
| B-09／B-10 | エラー文言：実 R のエラー文（get1index／vectorIndex 系、"incorrect number of subscripts"、"[[]] improper number of subscripts"、"unused argument" 等）の逐語一致を確認 |
| B-11 | エラー帰属：停止理由が真因を指すか（虚偽原因の検出が D06 の再判定につながった） |
| C-07 | 合成プログラム：複数機能を組み合わせたコードで干渉がないか（各バッテリー） |
| C-10 | 組み込み関数バッテリー：data.frame／[[／Object 記述子家族を体系照合 |
| C-12 | 宣言と振る舞いのマトリクス：caution（開示）と実挙動の食い違いを全数照合（担当2・3） |
| E-07 | テスト実測：後述（計536件・失敗0） |

対象外（理由）：A-02（ブラインド再導出はクイズ系レーンの角度。本レーンは実ランタイム差分で代替）、A-04〜A-16 の他言語分（他レーン担当。R／JS 分はバッテリー内で抽出実施）、B-01／B-02 のパーサ全数ファズ（本レーン担当外。括弧内名前付き引数の保持のみ実施）、C-01〜C-06／C-08／C-09／C-11／C-13〜C-16（パス・UI 系レーン担当）、D 群（UI／BROWSER レーン担当）、E-01〜E-06／E-08〜E-11（基盤レーン担当。E-08 は統合後の親担当）。

## 担当1：第2試行の是正6件の保持（実測）

- [[ の複数添字（読み書き）：バッテリー43ケース全件が実 R と一致（値・逐語エラーの双方）。行列 [[i, j]]、df の再帰選択、リスト／ベクトルの "incorrect number of subscripts"、書き込み側の "[[]] improper number of subscripts" を含む。**保持**。
- 括弧内名前付き引数（exact／drop）：実 R どおり受理・解釈される。**保持**。
- [[ の文字キー不一致→NULL：df／リストで実 R と一致（最終キーは NULL、途中キーは停止）。**保持**。
- data.frame 行名引き継ぎ：部品（df／行列）からの引き継ぎ、短い部品の警告つき破棄（警告文逐語）まで一致。**保持**（ただし明示 NULL の扱いに新規欠陥1を発見。下記）。
- 開示拡張：整数風列名の caution が data.frame 項目・cbind／cbind.data.frame 項目の双方に存在し、文面は同期ピン（reference-r2.json）と一致。**保持**。
- JS 記述子理由文：{get: undefined} はアクセサリ記述子である旨の理由文で停止（裁定どおり）。**保持**。

## 担当2：バッチ45裁定(vi)（data.frame caution 新文面）の正確さ

文面（`js/types/r/index.js` と `docs/audit/reference-r2.json` で同一）：「列長は整数倍ならリサイクルします。行名はデータフレーム・行列の部品から引き継ぎます（明示の row.names が優先します）。row.names への列番号の指定と因子の詳細は未対応です。」

実測との対応：
- 部品引き継ぎ：一致（担当1で再実測）。
- 明示 row.names の優先：一致（ベクトル指定が部品行名に優先）。
- row.names=1／=2 の列番号形：実 R は当該列を行名に消費するが、アプリは "row names supplied are of the wrong length" で停止。文面が「未対応」と開示している範囲内の停止であり、無言の誤値・虚偽原因ではない。**開示どおり**。
- 付随して見つかった明示 row.names=NULL の乖離（新規欠陥1）は、修正により実 R と一致させたため開示の追加は不要。**判定：文面は正確**。

## 担当3：整数風列名の順序（開示済みモデル限界）の正確さ

実測した乖離の範囲：表示順、[[ ]]・[ ]・[ , ] の位置参照、並べ替え（df[c(3,1)]）、負添字（df[-1]）、names<- で生じる順序。いずれも caution の文面「列の表示順と、[[ ]]・[ ]・[ , ] による位置参照が実 R と異なることがあります」の範囲内。列名による参照は実 R と完全一致（実測）。**判定：開示は正確**（乖離の範囲外への拡大なし）。

## 担当4：文言・警告のみの残差4件の再確認

1. df[[drop=FALSE]] 単独形：実 R・アプリともエラー。文言のみ相違（実 R "unused argument (drop = FALSE)"／アプリ "subscript out of bounds"）。**現状維持（文言のみ）**。
2. [[ 再帰途中の文字キー不一致：最終キーは NULL で実 R と一致するようになった（第2試行の是正が及んでいた）。途中キー（D03系）は双方エラーで文言のみ相違（実 R "no such index at level N"／アプリ "subscript out of bounds"）。**現状維持（文言のみ）**。
3. 行列 [[ の exact=FALSE 前方一致：**判定を変更**。実 R は一意な前方一致で値を返す（列・行とも実測）ため、「双方エラー・文言のみ」は誤りで、実質的欠陥（虚偽原因の停止）だった。新規欠陥2として是正した。
4. df [ の drop 警告：df[1, drop=TRUE]（単独添字形）の値は実 R と一致（1列のデータフレームを返すことを ncol で確認）。実 R の警告 "'drop' argument will be ignored" がアプリに無いのみ。**現状維持（警告のみ）**。

## 担当5：兄弟面

- JS 記述子家族：データ記述子の各形・freeze／seal／preventExtensions との相互作用を、配列変更メソッド10種×整合性3レベルの格子＋境界（splice 置換／拡大、length 拡大／縮小、defineProperty による length 縮小）で実 Node と照合。新規欠陥3を発見・是正（下記）。アクセサリ記述子（実関数を伴う get/set）は、関数式・アロー関数そのものがアプリの JS 構文モデルの対象外であり名指しの未対応停止になるため、記述子以前の正直なモデル境界（欠陥ではない）。
- R Y1 フリップ抽出：qr.solve／determinant（modulus）／複素数演算／acosh の分枝／is.numeric(complex)=FALSE／split／rle／approx／qtukey／ptukey の全件が実 R と一致（表示桁数の差のみで値は等しい）。**保持**。

## 新規欠陥と処置（3件、全て自ツリーで修正＋回帰テスト）

1. **R：data.frame の明示 row.names=NULL が部品行名を引き継ぐ（無言の誤値）**。実 R は明示 NULL では引き継がず既定の行名 "1","2" を返す（リテラル・変数経由の双方で実測）。原因は `js/types/r/index.js` の data.frame 実装が「引数なし（undefined）」と「明示 NULL」を同一視していたこと。`named` は指定された名前付き引数のみを含むため、キーの有無で区別するよう修正。
2. **R：行列 [[ の exact=FALSE 前方一致が次元名に効かない（虚偽原因の停止）**。`resolveGet1` にベクトル側（extractSingle）と同じ一意候補の前方一致を実装。候補複数・皆無では実 R どおり "subscript out of bounds"。
3. **JS：配列変更メソッドと length 縮小が整合性レベルを部分的に無視（無言の誤挙動、11セル＋length 経路）**。実 Node が TypeError になるのに成功していた：push（凍結・封印・拡張不可）、pop（凍結・封印）、shift（封印）、unshift（封印・拡張不可）、splice（縮小は封印、拡大は拡張不可）、封印配列の length 縮小（代入・defineProperty の双方）。是正：`advanced-engine.js` で整合性ヘルパを公開し、shift／unshift／splice に削除系・追加系チェックを追加（splice は純粋な置換＝挿入数と削除数が等しい場合は実 Node どおり成功させる）、`truncateArrayLength` が封印要素を遮断要素として扱うよう拡張。`index.js` では push／pop に整合性チェックを追加し、封印配列の length 縮小代入を truncate 経路へ流すよう修正。fill／reverse／copyWithin／sort は封印・拡張不可でも成功する実 Node の挙動を壊していないことを格子で再確認済み。

## テスト実測（E-07）

- 新規：`tests/conv-r4-rjs.test.js`（11件、全合格）
- 既存スイート（本レーン関連）：conv-r3-rjs／conv-r2-rjs／conv-r1-r／conv-r1-javascript／adv-y1-r-list／adv-e6-r／adv-e10-r-matrix／adv-e9-r-packages／adv-b4-r-*／adv-b5-javascript／adv-b5-catalog／exp2-x6-javascript／exp3-y6-javascript／muse-fix-r／muse-fix-batch13-r／muse-fix-batch2-fc-rjs／muse-fix-batch3-r／同 batch4／5／6-r／batch12-r／batch12-js／batch8-ahkjs／muse-exp3-y4
- 合計 536件・失敗 0（実測。内訳：新規11＋第1群168＋第2群330＋第3群27）

## 残存事項と収束への所見

- 本レーン範囲の既知の実質的欠陥は、新規3件の是正をもって残存なし。残るは文言のみ2件（df[[drop=FALSE]]、[[ 途中キーの "no such index at level N"）と警告のみ1件（df [ の drop 警告）で、いずれも値・成否は実物と一致する。
- 本レーンの担当角度は全て実施済み。本レーン範囲については収束条件（新規の実質的欠陥ゼロ＋既知の実質的欠陥の残存なし＋全角度実施）を満たすと判断する（ラウンド全体の収束判定は統合側）。
