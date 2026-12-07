# CONV-R7-XPARSE — 収束判定ラウンド第6試行・XPARSE レーン報告書

対象ツリー：`work/conv-r7-xparse/`（土台＝修正バッチ48 統合ビルド 584332a）
範囲：Python のパーサ／字句解析＋横断の構文受理。正は実 CPython 3.12.3（/usr/bin/python3、compile＋exec 実測）。

## 判定

**新規の実質的欠陥ゼロではない。9 家族を検出し、全て自ツリーで修正＋回帰テスト固定した（R7-1〜R7-9）。**
第5試行是正（R6-1〜R6-5）・第4試行是正は全構文位置で保持を確認した。ファズ 600 件は修正後に実 CPython と実質 600/600 一致（THREW 0／TIMEOUT 0／受理不一致 0／虚偽拒否 0／出力不一致 0）。

## 新規欠陥と修正（全て `js/types/python/engine.js`）

### R7-1 import 行の「;」後続文の消失
parseStatement の import／from 分岐が行全体を 1 ノードとして取り込んでいた。
- `import os; print(1)`：後続文が無言で消え、import 自体も汚染テキストで虚偽の未対応になっていた。
- `import os; import sys as 5`：末尾のジャンクが検証されなかった。
- `import os. path`：生テキスト解析のため失敗していた。
修正：parseSimpleStmts（parseSimple のトークン再構成テキスト）へ委譲。修正後、後続文は実行され、ジャンクは原因を名指しする SyntaxError、`import os. path` も受理（os.path.sep = '/'）。

### R7-2 デコレータ行の末尾ジャンク受理
`@deco; print(1)`、`@deco junk`、`@deco;` を無言で受理し末尾を捨てていた。修正：式の後にトークンが残れば SyntaxError（「デコレータの行には「@式」だけを書いてください」）。

### R7-3 global／nonlocal のスコープ整合性検査の欠落
実 CPython がコンパイル時に SyntaxError とする以下を全て無言で受理していた（うち一部は意味論まで乖離）。
- 宣言前の代入・使用（束縛形は実測で確定：通常代入／拡張代入／注釈付き代入（値なし含む）／for 対象／with as／except as／del／ウォルラス／同一スコープ内の def・class 名。モジュール・関数・クラス各スコープ、入れ子ブロック・try 本体内の代入も対象）
- 引数と同名の global／nonlocal、global∩nonlocal の衝突、モジュール直下の nonlocal
実測で確定した適用除外：import 束縛は数えない（宣言前 import は合法）、内包表記の対象と内側の読みは数えない（最初のジェネレータの iterable の読みのみ数える）。
修正：parseProgram 末尾に validateScopeDecls（スコープ別 AST 走査）を新設。文言は名前と理由を日本語で名指し（「実 Python では SyntaxError になります」付き）。
既知の制限：raise の from 原因式は AST に保持されない（連鎖はモデル化しない既存設計）ため、その中の読みは検査対象外。

### R7-4 タプル添字のスライス要素の虚偽拒否
`a[1:2, 0]`、`a[1:3, 0:1]`、`a[*[1], 2:3]` が虚偽の SyntaxError だった（実 CPython ではタプル添字として受理され、リストでは TypeError）。`a[0, 1:3]` は偶然の経路でのみ動いていた。
修正：parsePostfix2 の添字を parseSubItem 単位に再構成し、要素を slicelit ノードで保持（単一要素は従来の slice ノード、多要素は tuple 添字）。評価側に slicelit の評価、exprSrc／annSourceOf、dictKeyId の slice 形（'sl:' 接頭辞）を追加。空要素 `a[1,,2]`／`a[,]` は「添字の要素が空です」で SyntaxError。
修正後の実測一致：`a[1:2, 0]` → TypeError、`d[(slice(1,2), 3)] = 'x'` 後に `d[1:2, 3]` → 'x'、`d[0, 1:3]` と (0, slice) キーの相互参照 → 'y'（従来は「tuple はキーにできない」という虚偽原因の TypeError）。

### R7-5 識別子へのゼロ幅接合子（U+200D）／非接合子（U+200C）の混入受理
lexText の isNameC に \u200c\u200d が含まれていた。実 CPython 3.12.3 は両方を拒否し（エスケープ明示で実測）、アプリ自身の str.isidentifier 実装も除外していたため字句側だけが不整合だった。修正：isNameC から除去。修正後は charLabel が「ゼロ幅接合子（U+200D）」と名指しして SyntaxError。

### R7-6 星付きオペランドの文法と配置検査のタイミング
- `[*a if c else b]`、`[*a and b]`、`[*x == [1]]`、`[*not x]`、`{*[1] if False else [9, 8]}` を無言で受理していた（実 CPython は SyntaxError。オペランドは bitwise_or レベルまでで、`[*[1] + [2]]`、`[*x * 2]` は両者とも合法）。
- 裸の星 `x = *[2]` が評価時まで SyntaxError にならず、前の文の出力が先に出ていた（実 CPython は何も出力しない）。
修正：(i) parseAtom と parseCompItem の星オペランドを parseBitOr に変更（呼び出し引数の星は実測で三項が合法なため parseExpr のまま）。(ii) parseProgram 末尾に validateStarPlacement を新設し、tuple／set の items 直下以外の star ノードをパース時に SyntaxError。星付き代入先（ttuple 内の starred）は別ノードで影響なし（AST 実測で確認）。

### R7-7 return／break／continue の文脈検査が実行時のみ（ファズで検出）
- 実行されない分岐の中のモジュール直下 break／continue／return を無言で受理していた（例：`else:` 節の中の break、fz361 の `print('small'); return`）。
- 実行される場合も、同じ行の先行文が出力されてからエラーになっていた（`print(1); break` で '1' が出る）。
修正：parseProgram 末尾に validateStmtContext を新設し、パース時に検証。文言は実行時の診断と同一（「return は関数の外では使えません」等）。ループの else 節はループの外、def でループ文脈をリセット、class で return・ループ文脈の両方をリセット（いずれも実 CPython の規則どおりで、境界ケースは compile で実測確認）。

### R7-8 先頭行のインデントの無言吸収（ファズで検出）
parseBlock が先頭の論理行のインデントをブロック基準として取り込むため、`    global x` で始まるプログラムやインデントの崩れた貼り付け（fz097）が、実 CPython の IndentationError（unexpected indent）にならず実行されていた（fz097 は出力なし・エラーなしの無言乖離）。
修正：parseProgram で先頭の論理行のインデント > 0 を IndentationError（「インデントが想定より深くなっています」）。splitLines が空行・コメント行を落とすため lines[0] が最初の文のある行になる。parseProgram の呼び出し元は全文プログラムのみ（python/index.js の scan／simulate、engine 内 simulate）で、断片の呼び出しはないことを確認した。

### R7-9 式文のタプル表示の虚偽拒否（ファズ fz289 で検出）
`print(x) ,`、`1,`、`x,`、`print(x) , print(2)` は実 CPython では正当な式文（タプル表示）だが、「文の終わり方が正しくありません」で拒否していた。
修正：parseSimple の式文を parseExprList で読むよう変更。裸の `*a` の式文はタプルに入らないため配置検証（R7-6）で従来どおり SyntaxError になる。

## 保持検証（是正の再確認）

- 第5試行 R6-1〜R6-5（global／import／from の厳密文法、raise の末尾検証、PEP 646 星付き添字、NFKC 正規化、行端 Unicode 空白の名指し）は全構文位置のバッテリーで保持。回帰ファイル `tests/conv-r5-xparse.test.js`＋`tests/conv-r6-xparse.test.js` は修正後も全合格。
- 第4試行是正（接頭演算子の検証順序、星形代入の拒否、`print(* input())` の出力行）も保持。
- Unicode 空白（行中・継続行・名前隣接・行端の U+00A0／U+3000／U+FEFF／U+202F／U+1680／U+2028／U+0085）、NFKC（合字 ﬁ→fi、半角 ｱ→ア、全角数字 x１→x1、上付き x² と結合文字開始の拒否）は実 CPython と一致。
- 修正前バッテリー（cases1〜7、約150件）は R7-7〜R7-9 修正後も出力が完全一致（回帰なし）。

## ファズ（B-01）

- 生成器：scratch-r7/genfuzz.mjs（決定論シード 20261122、mulberry32。Python 版は当環境の書き込み障害で open().write() が安定して EPERM になったため Node 移植。設計・件数は同一）。
- 構造変異 420 件（「;」末尾へのジャンク文挿入／Unicode 空白の任意位置挿入／星の任意位置挿入／global・nonlocal 行の挿入／スパン削除・複製／行末ジャンク、基底プログラム 12 種）＋トークンスープ 180 件。
- 結果（修正後）：**THREW 0／TIMEOUT 0**。実 CPython との分類：直接一致 551 件＋IndentationError の種別まで一致 49 件＝**実質 600/600 一致**。受理不一致 0／虚偽拒否 0／出力不一致 0／「実 SyntaxError・アプリ未対応」0。
- 修正前は受理不一致 2 件（fz097・fz361、いずれも R7-7／R7-8 で是正）と虚偽拒否 1 件（fz289、R7-9 で是正）があった。

## 観察（自レーンでは修正せず、担当レーンへ申し送り）

- O-1：三項式で作った例外の `raise` が未対応になる（評価器の意味論、PY-ENGINE 領域）。
- O-2：except 外の裸 `raise` が未対応（実 CPython は RuntimeError）。正直な停止であり虚偽ではない。
- O-3：**import 束縛が global 宣言の実行位置に依存する**（評価器）。`global os` を import より前に書けば実 CPython と完全一致（モジュール側でも見える）。後に書くと、宣言が効く前の import がローカルに束縛され、後の読みが NameError になる（実 CPython は宣言がスコープ全体に効き正常動作）。R7-3 のパース時検査では合法形として正しく受理される。PY-ENGINE 領域の実質的乖離として申し送る。
- O-4：lambda は出現位置によらず未対応で正直に止まる（`[*lambda: 1]` は実 CPython では SyntaxError だが、アプリは lambda を名指しして未対応で止めるため虚偽受理ではない）。
- O-5：リスト形の星付き代入先 `[*a, b] = ...` は未対応（タプル形は動作）。
- O-6：`del (a, b)` 等のタプル形 del は一律未対応（モデルの明示的上限）。
- O-7：辞書への `d[1:2]` は未対応（実 CPython は KeyError）。評価器の sliceGet の上限。
- O-8：async def 本体は丸ごと未対応として読み飛ばされるため、本体内のスコープ整合検査は適用できない（未対応の宣言範囲内）。
- O-9：`raise X from Y` の原因式は妥当性のみ検証し評価しない（「連鎖はモデル化しない」の既存宣言どおり）。
- O-10（第5試行からの継続観察、CFAM 領域・本ラウンドでは再プローブせず記録のみ）：C# `using Nonexistent.Foo;` の無言受理（#include 無操作の前例家族）、C のラベル定義エラー文言（「; が必要です」が goto 側の構成名指しより弱い）。

## 角度別台帳（カタログ準拠）

| 角度 | 実施 | 内容・結果 |
|---|---|---|
| B-01 パーサ受理構文の全数ファズ | 実施 | 600 件（上記）。R7-7／R7-8／R7-9 を検出 |
| B-02 パーサのコードリーディング | 実施 | parseStatement／parseSimple／parseSimpleStmts／parsePostfix2／lexText／splitLines／parseProgram の列挙箇所へ到達プローブ。R7-1〜R7-6 の検出経路 |
| B-03 位置マトリクス | 実施 | 星・スライス・global・import・デコレータ等を代入／引数／条件／添字／表示要素／文頭等の位置に配置するバッテリー約150件（cases1〜7）＋ cases8〜10 |
| B-04 エスケープ・文字列リテラル形式 全表 | 対象外 | 文字列リテラルの意味論は PY-ENGINE の範囲。本レーンは字句境界（B-06）のみ |
| B-05 コメントの扱い 全表 | 部分実施 | コメント行・行末コメントの splitLines での扱い、先頭コメント＋空行の正常系を確認（R7-8 回帰テスト内）。形式全表は字句受理の範囲外 |
| B-06 字句レベル境界 | 実施 | 識別子境界（NFKC・ZWJ／ZWNJ・結合文字・上付き・半角カナ・全角数字）を実 CPython と照合。R7-5 を検出 |
| B-07 文字列インデックス／スライス境界 | 部分実施 | 添字・スライスの構文受理のみ（R7-4）。値の境界意味論は PY-ENGINE の範囲 |
| B-08 キーワード・識別子の大小文字規則 | 部分実施 | KEYWORDS 照合と識別子の Unicode 規則を実施。大小文字の全数照合は他言語分が各レーンの範囲 |
| B-09 構文エラーバッテリー | 実施 | 全バッテリーで SyntaxError／IndentationError の種別帰属を実 CPython と照合 |
| B-10 エラーメッセージ全数カタログ | 対象外 | 全数列挙は M-01 と対で統合ラウンド側。本レーンは新規・変更文言のみ照合（下記 M-01） |
| B-11 エラー帰属バッテリー・不変条件 | 実施 | 出力漏れ（R7-7 是正前）、import 行汚染の虚偽未対応（R7-1）、行端空白の名指し等、帰属の正確さと「パース時エラーでは出力が一切出ない」不変条件を照合 |
| B-12 複合エラー・部分実行の意味論 | 実施 | パース時検証の追加により、構文エラー時は部分実行が起きないことをバッテリーで確認。最初の真因を最初の SimDiag が指す |
| B-13 退化入力 | 実施 | トークンスープ 180 件に空・断片・区切りのみ等を含む。THREW 0 |
| B-14 貼り付け由来の入力文字 | 実施 | Unicode 空白・NFKC・ZWJ／ZWNJ・全角・合字・半角カナの混入バッテリー |
| B-15 行末・空白・文字コードの堅牢性 | 実施 | 行端空白・行継続・タブ／空白混在（RG-36 の保持）・CRLF 正規化を確認 |
| B-16 Unicode・日本語文字列 | 部分実施 | 識別子・字句レベルのみ。文字列値の意味論は対象外 |
| B-17 制御フローの脱出・継続バッテリー | 実施 | break／continue／return の文脈マトリクス（分岐内・ループ else・def／class 入れ子）。R7-7 を検出 |
| M-01 エラーメッセージ全数監査 | 部分実施 | 本レーンで新規追加・変更した文言は全て実 CPython の原因と一致することを再現で確認。全数列挙は統合側 |
| E-07 テスト実測 | 実施 | 下記ゲート結果のとおり（レーン内実測） |
| A群・C群・D群・E群（E-07除く）・F群・T-01・J-01・A-01・P-01・S-01・D-17・N-01・X-01 | 対象外 | 本レーンの範囲は Python パーサ／字句＋横断の構文受理。意味論・実行モデルは PY-ENGINE、UI・表示は BROWSER、カタログ完全性は CATALOG／PY-REF 等の担当レーンで実施 |

## 変更ファイル

- `js/types/python/engine.js`（R7-1〜R7-9 の修正）
- `tests/conv-r7-xparse.test.js`（新規、回帰テスト 10 件）
- `docs/audit/CONV-R7-XPARSE.md`（本報告書）
- precache は再生成していない（統合工程の担当）。共有ファイルには触れていない。GitHub 書き込みなし。

## ゲート結果

最終ツリー（修正＋回帰テスト込み）でフルスイートを両 TZ 実測した（`npm test`）。

- 総数：**8,910 件**（土台 584332a の 8,900 件＋本レーンの新規回帰テスト 10 件）。
- **JST（Asia/Tokyo）：pass 8,909／fail 0／skip 1**（skip は既知の adv-b4-r-data2、RG-684）。
- **UTC：pass 8,908／fail 1／skip 1**。fail 1 件は `tests/cmd.test.js` の「cmd path cap is explicit and never exceeds the common 2000 paths」（10,026ms で壁時計予算に当たり、列挙 1／2000 件で停止）。**土台ツリー（repo-reffix @ 584332a・無変更）での対照実行でも同一テストが同一に失敗した（cmd 40/41、engine 42/43、powershell 103/104）ことを確認済み**で、本レーンの変更（Python パーサのみ）とは無関係な環境性フレーク（当 VM の強い CPU スロットリング下で再現する既知家族）。同家族の他テスト（engine／powershell のパス上限、CFN の深い入れ子）も単独再実行では合格した（CFN は 23/23）。
- レーン関連ファイル単独：`tests/conv-r7-xparse.test.js`（10 件）＋`tests/conv-r6-xparse.test.js`＋`tests/conv-r5-xparse.test.js` ＝ **24/24 合格**（UTC）。
