# 修正バッチ48 統合報告書（MUSE-CONV-R6-INTEGRATION-48）

収束判定ラウンド第5試行（土台＝修正バッチ47ビルド 65f4ec1）に対する16レーン全面監査（角度カタログ全角度を初回から並行実施）の成果を正本ツリーへ統合した記録。台帳の登録は RG-770〜RG-786（累計 28,452件／786グループ）。本ラウンドは新規の実質欠陥があったため**収束とは判定しない**。

## 1. cherry-pick 一覧

推奨順（報告書のみのレーン→製品変更レーン）で16レーンの1コミットずつを適用した。

| 順 | レーン | レーン側コミット | 統合後コミット | 内容 |
|---|---|---|---|---|
| 1 | DOCS | 35d04a5 | a3d6063 | 報告書のみ（README 件数の陳腐化を指摘） |
| 2 | XDATA | e53c766 | 225b247 | 報告書のみ（新規ゼロ） |
| 3 | XPLAT | ffc405a | 9ac7aa7 | 報告書のみ（新規ゼロ、観察1件） |
| 4 | BROWSER | 6acefbe | 88cd212 | 報告書のみ（積み残し優先5項目を決着） |
| 5 | STORAGE | 444bdf0 | 042c28b | 値側 "__proto__" の是正 |
| 6 | XPATH | 0c221a2 | 290e9be | ImageJ パス虚偽帰属＋重複排除 |
| 7 | XSEM | 336ca35 | 3f4c2ea | R 論理・単項演算子の型規則 |
| 8 | R-JS | 527d911 | c4d0b69 | R match 家族・formatRNum・is.na 等（競合解決は §2(c)） |
| 9 | VBA-IJ | 8d862f5 | 41b3f84 | VBA Empty 由来4群＋ImageJ 全体変数 |
| 10 | CFAM | a9a0519 | 721be4b | C# C書式／C++ bool NaN／キャスト -0 |
| 11 | PY-REF | 08cb999 | e9a18d0 | F-A〜F-J 10家族 |
| 12 | CATALOG | b827565 | f826b4b | unittest getDescription 復元＋報告書 |
| 13 | PY-ENGINE | c35385e | 1d6754b | 独自 __init__ 例外4件 |
| 14 | XPARSE | 9055a03 | 24dacbd | Python 文レベルパーサ5群 |
| 15 | XFUNC | 67b1e20 | 856fd15 | CFN Tag 128件／Power Fx スカラー行正規化 |
| 16 | SMALL | 3f8cc5d | 67dc9c2 | PS スイッチ表再生成・捏造パラメータ除去・AHK 名前指し停止・PA 開示 |

その後に統合コミット（本書を含む）を1件追加した。GitHub 書き込みは行っていない。

## 2. 衝突・重複の処理

### (a) PY-REF F-E × CATALOG の getDescription 重複修正
両レーンが `js/types/python/impl-advanced-unittest.js` で TextTestResult.getDescription を TextTestResultDef へ同型に復元していた。統合では CATALOG 側の版（機能的に同一で、整形と注記が良い方）を採用した。検証：統合結果で `getDescription(ctx` の定義は TextTestResultDef 内の**ちょうど1つ**（391行）のみで、TestResultDef 側には説明注記だけが残ることを確認した。両レーンの回帰テスト（tests/muse-conv-r6-pyref.test.js、tests/conv-r6-catalog.test.js）は両方残し、全件合格した。

### (b) PY-REF F-D（tempfile peek）の含有確認
CATALOG ツリーには含まれない PY-REF 側の是正が統合結果に入っていることを確認した：`js/types/python/impl-advanced-vfs.js` 780〜784行（SpooledTemporaryFile.peek が両状態で AttributeError になる実測注記つきの是正）。

### (c) XSEM × R-JS の `js/types/r/index.js` 併合
両レーンが &&／|| の被演算子検証・単項演算子・binary() 周辺を触り、9ハンクが競合した。意味論の上位集合である XSEM 側を正としてハンク単位で解決し（全要素文字列チェックを長さチェックより前に置く実 R の順序、汎用オブジェクトのガード、%*%／%o%／%x% のリスト素通しを含む）、R-JS 側の `v === undefined` 検査を logicOperand のガードへ追加で取り込んだ。テストファイル2件の競合は注記のみ（両レーンが同じピンを同じ実 R 文言 `invalid 'x' type in 'x && y'` へ是正していた）で、両レーンに帰属する注記へ併合した。
併合後の再実測：両レーンの回帰テスト群（conv-r6-xsem、conv-r6-rjs、conv-r5／r4／r3／r2-rjs、conv-r1-r、muse-fix-batch2-fc-rjs の計198件）が全件合格。さらに統合側で実 R 4.3.3 との照合プローブ34件（truth()／&&／||／単項／match 家族）を実施し、**エラー文言は全件完全一致**、残る差異7件は長さ1ベクトルを `c(...)` で包む表示規約のみだった。
この再実測で**統合時に新規発見した欠陥**が1件ある：R の単項マイナス／プラスを文字列へ適用したときの文言で、実 R 4.3.3 は `-"a"`／`+"a"`／`-"1"` のいずれも **"invalid argument to unary operator"** と返すのに、アプリは "non-numeric argument to unary operator" と表示していた（両レーンとも既存文言を保持していた。なお `!"a"` は "invalid argument type" で従来から一致）。mapUnaryVec の文言を実測どおり是正し、回帰テストを tests/muse-conv-r6-integration48.test.js に追加した。旧文言を固定したテストピンは存在しなかった（functions-advanced-e6.js の jitter は従来から正しい文言を使っており傍証になった）。

### (d) PY-ENGINE × XPARSE の `js/types/python/engine.js` 併合
例外機構（PY-ENGINE）とパーサ／字句（XPARSE）は別領域で、自動マージされた。両レーンの回帰テスト（muse-conv-r6-pyengine、conv-r6-xparse、conv-r5-xparse）を併せて実行し全件合格で両意図の保持を確認した。

### (e) その他の重なり
script.js／app.js 等の共有ファイルは自動マージ後に、関係するレーンの回帰テスト（STORAGE、SMALL、AHK／JS／C# の各家族）で両意図の保持を確認した。統合裁定 (D)(E) の共有字句基盤への変更については §3 を参照。

## 3. 統合裁定 (A)〜(G) の処理結果

### (A) README 件数と F-02 再導出
全 cherry-pick 後の最終ツリーで F-02 を再導出した（全17種別、loadAdvanced→mergeCatalog→countByStatus、merge problems 0）。実測値：

- **合計 30,177件 ＝ 対応 11,893 ／ 未対応 18,052 ／ 未検証 232**
- Python：11,125件 ＝ 対応 4,929 ／ 未対応 5,996 ／ 未検証 200

予想どおりで、バッチ47（対応 11,894／未対応 18,051）からの差分（対応 −1／未対応 +1）は PY-REF F-J（doctest.TestResults.skipped は 3.13 の属性で、3.12.3 では未対応が正）の1件で全て説明できる。README.md の「合成30,174件」を 30,177件へ是正した。テスト側に件数のハードコードピンは無く（各テストが動的に導出する）、PROGRESS.md／DEVELOPMENT.md のバッチ48節へ実測値を記録した。

### (B) EXTENDING.md
リファレンス項目例へ必須フィールド `returns`／`source` を追加した（実項目の形どおり文字列フィールドとして）。

### (C) 台帳の D-5 来歴訂正
RG-760 の bullet へ来歴訂正を追記した：合体名 `CmafIngestFrameCaptureOutputSettings` は AWS 公式仕様 v272 に実在した型でカタログは忠実な複写であり、AWS が v273 で2型へ分離したため追随したもの。到達状態（2型分離）は変更しない。あわせて第4試行の XFUNC 報告書（docs/audit/CONV-R5-XFUNC.md）の D-5 節へ訂正注記を追記した（履歴自体は書き換えない）。E8 テストのコメントには第5試行 XFUNC の追記で訂正が明記済みだった。

### (D) AutoHotkey ?? ／ ??= の実装（実施）
SMALL 報告書の実装仕様どおり、共有 `js/core/script.js` と `js/types/autohotkey/index.js` へ実装した：
- 字句：`??=` は ahk 方言では単一トークンのまま保持する（従来は全方言で `??`＋`=` へ分割していた。&&=／||= は AHK に無いため分割を維持）。
- パーサ：nullish 演算子を許可する方言へ "ahk" を追加。式位置・文位置の代入演算子へ ahk の `??=` を追加。
- 評価器：nullish 節で、左辺が名前参照（k === "var"）かつ ahk の場合に限り、未設定の名前の例外（PracticeError「未定義の名前：…」）を捕捉して右辺を評価する。設定済みの値（"" や 0 を含む）はそのまま返す。複合式の左辺は救済しない（実 AHK どおり）。`??=` は未設定なら代入してその値を返し、設定済みなら現在値を返して何もしない。
- prescanAHK の ??／??= の名前指し停止は撤去した（=> と maybe の停止は維持）。
検証：統合側プローブ15件（未設定→右辺、設定済み 5／""／0 の保持、??= の代入と不発、括弧、三項演算子と文字列中の ?? の不変、未知の右辺の伝播、複合左辺の非救済）が全件仕様どおり。回帰テストを tests/muse-conv-r6-integration48.test.js に追加し、SMALL の AHK-1 テストは実装済み挙動へ追随させた（=>／maybe の停止主張は維持）。JS／C#／AHK の既存テスト家族に回帰は無かった。

> **修正バッチ49による訂正（2026-11-22）**：本裁定のうち `??=` の実装部分は誤りだった。AutoHotkey v2 の公式ドキュメント（Variables.htm の代入演算子一覧 `:= += -= *= /= //= .= |= &= ^= >>= <<= >>>=`、変更履歴全文）を修正バッチ49の統合側が直接再照合したところ、`??=` はいずれにも存在しない（出現0件）。前提となった第5試行 SMALL 報告書の「??= は実在構文」は誤りであり、第6試行 SMALL レーンが原典再照合で撤回した。修正バッチ49で `??=` の実装を取り下げ、prescan の名前指し停止へ戻した。`??`（or-maybe）自体の実装は公式どおり（左辺は変数でなければならない）で維持する。詳細は台帳 RG-802／RG-803 と統合報告書 MUSE-CONV-R7-INTEGRATION-49 を参照。

### (E) R の引数末尾ドット名（実施）
根本原因は共有字句基盤の R 方言の識別子規則だったため、**R 方言限定**で規則を拡張した（`js/core/script.js`）：先頭ドット（`.x`。ただし数字が続く場合は数値リテラル側が先に照合するため境界は不変）と、末尾・連続ドット（`na.`、`x.`、`a..b`）を受理する。数値リテラル（`1.`、`.5`）は識別子より前に照合されるため影響しない。
検証：実 R 4.3.3 との12プローブで全件一致した（`mean(c(1, 2, NA), na. = TRUE)` は引数の部分一致で na.rm へ解決され 1.5 を返す。`x. <- 5`、`.x <- 2`、`a..b <- 7` が動作し、`x.5` は両者とも未定義名で止まる）。
副次効果として、先頭ドット名の未対応関数12件が「式を解釈できません」のパーサ停止から**名前指し停止**へ改善された。これに伴い旧前提を固定していたテストピン3箇所を、実 R の名前解決の挙動を根拠に更新した：tests/adv-b4s-smisc.test.js（.preformat.ts）、tests/adv-b4s-smodel.test.js（ドット名5件のテストを「名前指し停止」へ）、tests/lane-a4-r-stats.test.js（C-12 の内訳 named 725→737／parserStop 12→0）。

### (F) 台帳登録と記録
台帳へ修正バッチ48の節（RG-770〜RG-786、17グループ）を追加し、累計を **28,452件／786グループ** と算術で閉じた（28,141＋311件）。PROGRESS.md へ「現在の状態（修正バッチ48 時点）」bullet を追加し、冒頭の最終更新をバッチ48へ進めた。DEVELOPMENT.md の冒頭の RG 範囲を RG-87〜RG-786 へ更新し、バッチ48の段落を追加した。記録整合ピン（PRG-5／PRG-H／REG-H／DEV-H）は全て合格した。

### (G) precache
全ファイル変更の後に `node scripts/precache.mjs` で再生成し、`--check` が合格した。

## 4. ゲート結果（最終状態）

- `npm test`（TZ=UTC）：8,900件・pass 8,899・fail 0・skip 1（RG-684 の既知 skip）
- `npm test`（TZ=Asia/Tokyo）：8,900件・pass 8,899・fail 0・skip 1（同上）
- native-audit（`python3 tests/native-audit.py < /dev/null`、dotnet を PATH に追加）：all_passed: true（356 checks、C# 59/59 実行）
- precache `--check`：合格
- F-02 再導出：30,177件（対応 11,893／未対応 18,052／未検証 232）、merge problems 0

事前実行（記録更新前、TZ=Asia/Tokyo）では 8,900件中 fail 3件があり、全て裁定(E) の字句変更に伴う旧前提ピンの陳腐化（§3(E)）と特定して実測根拠つきでピンを更新した。パス上限・壁時計系の失敗は無かったため、土台対照は不要だった。

## 5. 残件・未確認（捏造せず保持）

- BROWSER レーンの保持再実測の未実施分（F11 の11件、E-02 オフライン、D-05/06/10/11/12、D-13/14/16、D-07/08/09 のテンプレート走査、E-03）は、ブラウザ基盤の複合崩壊のため第6試行へ申し送る（いずれも第4試行で合格済みの保持再実測。実施用スクリプトは監査ワークスペース work/conv-r6-evidence/ に保存済み）。
- R の meanabsdev は再調査でも実在未確認のため未確認のまま保持。WDL の評価厳密性、AHK Mod(-7, 2) の符号も未確認のまま保持する。
- 本ラウンドは新規の実質欠陥があったため収束とは判定しない。次は本統合ビルド（修正バッチ48）を対象に収束判定ラウンド第6試行を行う。
