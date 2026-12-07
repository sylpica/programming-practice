# CONV-R6-VBAIJ — 収束判定ラウンド第5試行・VBA-IJ レーン監査報告書

- 土台: 修正バッチ47ビルド（65f4ec1）。作業ツリー `work/conv-r6-vbaij/`。
- 対象: Excel VBA と ImageJ マクロの全角度監査（角度カタログ A〜F 群＋固有角度）。
- 一次情報: MS-VBAL 仕様（v20240521 を主、v20200818 で照合）、VBA-Docs
  （Microsoft Learn）、ImageJ 公式ソース v1.54p 系（Interpreter.java /
  Functions.java / Variable.java）、ImageJ 公式 functions.html（2026-11-22
  取得、HTTP 200、189,607 バイト、アンカー 814 件＝`<a name=` 数え。
  `"></a>` 形の厳密抽出では 797 件）。

## 結論（正直な宣言）

**新規の実質的欠陥はゼロではない。** 欠陥5群（D-R6-1〜D-R6-4（4b を含む）、
D-R6-6）を新規に検出し、全て自ツリーで修正＋回帰テスト
（tests/conv-r6-vbaij.test.js、7 テスト）まで完了した。したがって本レーンは
本試行では**収束しない**。修正はいずれも一次情報で裏取りした。
一方、疑ったが一次情報でアプリ側が正しいと裁定した件が複数ある（後記
「裁定：アプリが正しく、監査側の期待値が誤り」）。

テスト: 全スイート（8,716 件）を両 TZ で完走。失敗はパス数上限テストの
実時間打ち切り（土台でも同一に失敗する対照確認済み）のみで、本ラウンドの
変更による回帰はない。

## 新規の実質的欠陥と修正

### D-R6-1: Empty を含む演算で VarType/TypeName が Double に落ちる（VBA・js/engine.js）

- 機構: VarType/TypeName ハンドラ内の由来解決 `resolveProvenance` に Empty の
  由来がなく、Empty リテラルと Empty を保持する Variant 変数は解決不能→
  Double フォールバックになっていた。
- 実測した誤値（正値）: VarType(-Empty) 5→**2**、VarType(Empty+Empty) 5→**2**、
  VarType(Not Empty) 5→**2**、VarType(Empty And Empty) 5→**2**、
  VarType(CByte(1)+Empty) 5→**17**、VarType(CSng(1)+Empty) 5→**4**、
  VarType(CCur(1)+Empty) 5→**6**、VarType(CDec(1)+Empty) 5→**14**、
  TypeName(Empty+Empty) "Double"→**"Integer"**、VarType(CSng(1) And Empty)
  5→**3**、VarType(Empty+CDate("2024/1/1")) 5→**7**、Dim v（Empty 保持）で
  VarType(v+v) 5→**2**、Abs(Empty) 5→**2**。
- 根拠: MS-VBAL 5.6.9.3 の二項実効値型表（Empty 行）、5.6.9.3.6 の \／Mod
  例外表、5.6.9.8 の論理表、単項表（Boolean or Integer or Empty → Integer）。
- 修正: `isEmptyOperand` を追加し resolveProvenance 先頭で "empty" を返す。
  単項 +／- と Not は Integer、二項は相手の型で表どおりに解決する分岐を追加。
  Abs/Int/Fix/CVar の "empty" は Integer へ写像。消費点にも防御を追加。
- 注意（裁定）: `Empty + True` は 11（Boolean）が正しい。+ 演算子には
  VBA-Docs の明示規則「片方が Empty ならもう一方をそのまま返す」があり、
  実効値型表の Boolean 行より優先する（アプリの値レベル挙動とも一致）。
  -／* では表どおり Integer（VarType(Empty - True) = 2 を実測で確認）。

### D-R6-2: `/` の 0/0 例外の欠落（VBA・js/engine.js）

- 仕様: MS-VBAL 5.6.9.3.5 — 0/0 は原則エラー6。ただし**左辺の元の値型が
  Single／Double／String／Date のいずれかで、かつ右辺が Empty のときだけ
  エラー11**。
- 従来は全てエラー6 だった（実測: CDbl(0)/Empty、CSng(0)/Empty、"0"/Empty、
  CDate(0)/Empty、0#/Empty、0!/Empty、Dim d As Double と Dim e（Empty）での
  d/e、DateSerial(1899,12,30)/Empty、-CDbl(0)/Empty、(0.5-0.5)/Empty）。
  `0/Empty`（左辺 Integer）はエラー6 のままが正しい。
- 修正: `binary()` に第4引数（例外フラグ）を追加し、expressionBinary の
  呼び出し点で「op が /、右辺が Empty、左辺が例外対象」を判定する
  `divExceptionLeft` ヘルパーを新設（文字列値は値で判別、それ以外は
  expressionType と変換・日付生成関数の戻り型で判別）。

### D-R6-3: 小数点・指数リテラルの型誤分類（VBA・js/engine.js）

- 仕様: MS-VBAL 3.3.2 の FLOAT トークン — 小数点または指数を含むリテラルは
  接尾辞が無ければ Double（! → Single、# → Double、@ → Currency）。
- 従来の誤り（実測）: VarType(2.0) → 2（正: 5）、VarType(1e3) → 2（正: 5）、
  VarType(32768.0) → 3（正: 5）、TypeName(2.0) → "Integer"（正: "Double"）。
  値レベルでも `32767 + 2.0` がエラー6 になっていた（正: 32769。静的型が
  Integer と誤分類され結果が Integer へ cast されていた）。
- 修正: 字句解析の10進リテラルに float フラグを付け、lit ノードの型を
  接尾辞 > float（Double）> 値域の順で決める。

### D-R6-4: Variant 変数の保持値を由来解決が無視し、値と矛盾する型を返す（VBA・js/engine.js）

- 前提（開示済みモデル）: VarType 項目の caution が「Variant 変数に代入された
  数値は Double として保持するモデル」を明示しており、VarType(v) 自体が 5 を
  返すのはこのモデルの帰結で欠陥ではない（土台でも同一挙動を実測）。
- 欠陥の本体: 由来解決が Variant 変数で null に落ち、式ごとに Double
  フォールバックと expressionType の静的型が混ざって、**値と矛盾する**
  サブタイプを返していた。実測: v=1.5 で VarType(v+1) = 2（値 2.5 を
  Integer と申告）、v=200 で VarType(v*300) = 2（値 60000 を Integer と
  申告）、v="5" で VarType(v+1) = 2、v=32767 で VarType(v+1) = 2
  （値 32768）。さらに値レベルでは `(v + 1) + 1` が実 VBA の 32769 ではなく
  エラー6 になっていた（合成式の静的型を宣言型と取り違え cast が発火）。
- 修正（3点）:
  1. resolveProvenance に Variant 変数の保持値の由来を追加（数値はモデル
     どおり "double"、文字列は "string"、Boolean は "boolean"）。これで
     v+1 → 5、Not v → 3（Not Double → Long）、v\1 → 3 など、モデル内で
     一貫した答えになる。
  2. 桁あふれ cast の条件を、被演算子の**宣言型**を合成からたどる
     `declaredTypeOf` で判定するよう変更（MS-VBAL 5.6.9.3 の値型決定は
     宣言型基準）。`(v + 1) + 1` = 32769 になり、宣言型つき変数の
     エラー6（Dim i As Integer の i + 1）は保持。
  3. （D-R6-4b）文字列を含む +／-／*／\／Mod の由来: 従来は expressionType
     への委譲で VarType("5" - 1) = 2、VarType("5" \ 2) = 2 等に落ちていた。
     MS-VBAL 5.6.9.3 の「Double or String」行（-／* は Double、+ の文字列
     同士だけ String）と 5.6.9.3.6 の例外表（文字列を含む \／Mod は Long）
     どおりに分岐を書き換え。

### D-R6-6: ImageJ の関数が本体の変数を読めない・更新できない（ImageJ・js/types/imagej/engine.js）

- 実測（修正前）: `x = 7; function g() { print(x); } g();` が
  「変数 x は、まだ値が代入されていません」で停止。`y = 1; function h()
  { y = 42; } h(); print(y);` が 1 のまま（実: 42）。関数内の `var` 宣言が
  局所変数になっていた（実: 全体変数）。エンジン内コメントも誤った意味論を
  「ImageJ の仕様」と主張していた。
- 一次情報: Interpreter.java の `lookupLocalVariable`（局所の区画の次に
  全体の区画を探す）、代入経路（同関数で既存の全体変数を更新）、
  `runUserFunction`（関数内で初めて作った変数は局所で、復帰時に切り捨て）、
  `doVar` とコンパイル時の全体変数登録（pushGlobals）。本体（関数の外）の
  代入で作った変数は全体変数である。
- 修正（4点）: readVar に本体フレーム（scopes[0]）へのフォールバック追加、
  writeVar に本体の全体変数への伝播追加、execVarDecl は場所によらず
  S.globals へ書く（ステップ文面も実意味論に修正）、preGlobals が関数定義内
  の var 名も全体変数として登録（初期化は宣言文の実行時）。readRef の解決順
  も readVar に一致させた。引数の局所性・関数内新規変数の局所性・再帰は保持
  （回帰テストで固定）。

## 裁定: アプリが正しく、監査側の期待値が誤っていた件（再論しない）

1. `Not 1 = 2` → True が正しい（MS-VBAL 5.6.9.1: 関係演算子 > Not）。
2. `VarType(CCur(5) + CDbl(1))` → 6（Currency）が正しい（5.6.9.3 の
   Currency 行。Decimal が絡む場合のみ Decimal が勝つ）。
3. `0/0` → エラー6 が原則として正しい（5.6.9.3.5。例外は D-R6-2 の形のみ）。
4. `32767 + 2`、`100000 * 100000`、`2000000000 + 2000000000` → エラー6 が
   正しい（5.6.9.3 の値型決定: 昇格は被演算子の宣言型が Variant の場合のみ。
   リテラルは Variant ではない）。Variant 変数経由（v = 32767 の v + 1）は
   昇格する（値レベルで実測済み）。
5. 単項 Not の実効値型: MS-VBAL 印刷上の単項論理の実行時表は同仕様の宣言型
   表・5.6.9.8.1 の前提・OLE Automation の VarNot と矛盾する。第4試行の
   是正（宣言型表の読み）を維持し、実行時表は仕様の誤記疑いとして記録する。
6. ImageJ の文字列連結 `"x" + 1 + 2` → "x3" が正しい。Interpreter.java の
   getString（1601）/ getStringTerm（1615）/ getStringExpression（1895）が
   「数値ラン」意味論を定めており、アプリの evConcat はこれを忠実に実装して
   いる（"a" + 1 + 2 + "b" → "a3b"、2 + 3 + "x" + 4 + 5 → "5x9" も一致）。
7. 素の `max(a, b)` / `min(a, b)` は ImageJ の関数ではない（Functions.java の
   doMath が示すとおり Math.min / Math.max のみ）。アプリの「定義されて
   いない関数」エラーと Math.max/Math.min の対応は正しい。
8. 文位置のメンバー呼び出し文（`o.ToString`、`r.Select` 等）は受け手に
   よらず一様に名前つき停止（構文のモデル範囲外）。D-VBA-1（評価位置での
   424/91 の帰属）は保持されており、その兄弟ではない。

## 観察（修正しない・申し送り）

- ImageJ の三項演算子: 実 ImageJ（ternaryOperatorValue）は選ばれなかった側も
  getExpression で評価するため、その中の関数呼び出しの副作用や未定義変数の
  エラーが現れる。アプリは値の意味論のみ再現し、非選択側の副作用・エラーは
  再現しない。値が正しいため欠陥とはしないが、エンジン内コメントの
  「（実 ImageJ の意味論）」という誤った主張は本ラウンドで訂正した。
- Math.sinh / Math.cosh / Math.tanh: カタログに未対応項目として在るが、
  v1.54p 系ソースの doMath と現行 functions.html のアンカーのどちらにも
  見当たらない。出所の確認は統合側の台帳作業への申し送り（SIM は名指し
  停止で正直）。
- `2.0%` は Integer として受理される（仕様では不正だが、既存の寛容さの
  範囲）。`1D3` の D 指数は字句解析が未対応（既存）。
- getImageInfo / Overlay.xor の未検証ステータスは再確認し、理由（実行環境・
  GUI 状態の混入／java.awt.geom.Area の exclusiveOr と trySimplify の
  再現不能）は今も妥当。どちらも名指し停止で正直に止まることを実測。

## 第4試行の是正の保持（再実測）

- 優先順位（Or/Xor、Not と関係演算子）、論理演算と Not の由来伝播、
  リテラル接尾辞（123&、123.456@、&O17&、-&HFF&、5# 等）、Debug.Print の
  Eqv/Imp 名指し停止、IIf/Choose/Switch の由来（入れ子・Null 選択を含む）、
  ImageJ 引数個数検証（log/toString の上書き撤去、プロトタイプ名の遮断）を
  第4試行と違うプローブ形で再実測し、全て保持。
- バッチ47の reference-r2.json 同期: vba/If 行（インデックス23）の caution =
  「複数行形式のみ対応します。条件がNullの場合はエラー94で停止します
  （Else側へは進みません）。」、sha256 =
  c21647b55bba3dc1afa002c0bc89a74ec090610995ec99dbc1a233170b0189d6 が
  正本に実在し、記録整合テスト（muse-fix-batch10-records）と一致。
- D-VBA-1（424）: 評価位置での帰属（Nothing → 91 の文面、Empty/Null/
  スカラー受け手 → 424、未初期化オブジェクトへの代入 → 91）を再実測し保持。

## 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| A-01 演算子優先順位 | MS-VBAL 5.6.9.1 と照合し兄弟面（Or/Xor の入れ子、Not と関係、^ の左結合、単項マイナス）を再実測。保持（裁定1を含む） |
| A-04 変換関数テーブル | 銀行丸め（CInt/CLng/CByte/Round の .5 境界）、Int/Fix、Val/Hex/Oct、CDate シリアル、Asc/Chr、数学関数を新しい値で再実測。全て合格 |
| A-05 由来・型伝播 | 本ラウンドの主戦場。D-R6-1/3/4 を検出・修正。保持面（サフィックス、二項論理、選択子）も再実測 |
| A-06 比較マトリクス | 文字列×数値、Empty=0/""、True=-1、Null 比較の VarType、大小区別（Binary 既定）、日付比較を再実測。全て合格 |
| A-07 truthy | VBA: If/Do While/Do Until の条件評価を再実測。IJ: && / \|\| の両辺評価と 0/1 検査を副作用で確認（公式ソース getLogicalExpression2 と一致） |
| A-08 非短絡 | False And (1/0=0) と True Or (1/0=0) が共にエラー11 で止まることを実測（VBA）。IJ は A-07 と一体で確認 |
| A-09/A-11 境界・除算 | D-R6-2 を検出・修正。Long 境界、Variant 経由の昇格、宣言型つきのエラー6、\/Mod の符号（実測は後記注記参照）を実施 |
| A-12 未初期化 | Long 0 / String "" / Variant Empty（IsEmpty True）/ Boolean False を実測。合格 |
| A-13 スコープ | VBA: モジュールレベル+複数 Sub は名前つき停止（単一 Sub モデルの開示範囲）。IJ: D-R6-6 を検出・修正（本体=全体、引数=局所、var=全体、再帰） |
| B-08 大小区別 | VBA: dIm X As LoNg / 全大文字の VARTYPE が動作（大小区別なし）。IJ: PRINT/Print/ABS は未定義関数エラー（大小区別あり）で正しい |
| B-13/14/15 退化入力 | 空・コメントのみ・空白のみ・タブ・CRLF・コロン連結（VBA）、空・コメント・セミコロンのみ（IJ）を実測。全角スペースは名前つき診断で停止。合格 |
| C-14 決定性 | 同一コード2回実行で出力一致（VBA の Rnd は「実行時に決まる」未確定値として一貫）。合格 |
| D-17 例文の実行 | テンプレート全28件（VBA 13 + IJ 15）をブラインド再実行し全てクリーン。リファレンス例文は保持プローブと一体で実施 |
| E-06 旧称走査 | 両レーンのリファレンス文面を走査。唯一のヒットは ImageJ 1.42 の版注記（正当な履歴記述） |
| F-02 公式リスト照合 | VBA: MS Learn 公式関数一覧139件（型変換ページ分を含む）がカタログ539件に全て存在。IJ: 公式アンカー814件とカタログ566件を差分し、差分241件は全て変種・小コマンド・節のアンカーと裁定（親項目でカバー）。Math.sinh 等の出所のみ申し送り |
| F-03 コピペ検出 | caution/example/description の他項目名言及を機械走査（素朴形＋D-R5-7 パターン形）。候補23件は全て正当な相互参照で、新規コピペ欠陥なし |
| F-04 用語集・通読 | 用語集は VBA 28件 / IJ 20件（件数照合済み）。変更項目（If の caution、VarType の caution）と本ラウンドで触れた文面を通読 |
| J-01 ImageJ 引数個数 | 純粋関数を中心に 0引数・過剰引数を拡大スイープ（sin/floor/round/lengthOf/toString/indexOf/substring/startsWith/endsWith/replace/parseInt/parseFloat/charCodeAt/fromCharCode/d2s/Array.sort/getTime 等）。全て公式シグネチャどおりの個数エラー |
| M-01 停止文の棚卸し | 未検証2件（getImageInfo/Overlay.xor）の名指し停止、未対応関数の名指し停止、構文停止（メンバー呼び出し文・Function 定義等の一様停止）を実測。いずれも対象を名指しする正直な停止 |
| N-01 ナレーション | execVarDecl のステップ文面を実意味論に修正（D-R6-6）。三項演算子のコメントの誤主張を訂正。その他のステップ文面は変更なし |
| P-01 プロトタイプ汚染 | constructor/hasOwnProperty/valueOf の呼び出しが未定義関数エラーになることを再実測（toString は実在の組み込み関数として正常動作）。保持 |
| S-01 状態・副作用 | IJ: && / \|\| の両辺評価、全体カウンタの伝播、doFit 裸呼び出しの保持を実測。VBA: 代入の副作用は保持プローブ群で確認 |
| T-01 テンプレート | D-17 と一体（全28件クリーン） |
| X-01 未検証の再確認 | getImageInfo / Overlay.xor の未検証理由を再検討し、今も妥当と裁定（観察節） |
| A-02/A-03/A-10, B群の残り, C群の残り, D群の残り, E群の残り, M-02 等 | 本レーン（VBA-IJ の意味論・リファレンス）の対象外。他レーン（エンジン基盤・UI・他言語）の担当範囲であり、本ラウンドの親割当（VBA と ImageJ の全角度監査）の外。VBA/IJ に関わる範囲では上記のとおり全て実施した |

注記（A-09）: 当初プローブは文中に全角括弧を含み字句解析の診断で止まったが、
書き直して再実測済み: -5 Mod 3 = -2、5 Mod -3 = 2、-5 \ 3 = -1、
5 \ -3 = -1、-5.5 Mod 3 = 0（銀行丸めで -6 にしてから剰余）で全て実 VBA
どおり。また D-R6-1 の裁定注記（Empty - True / Empty * True の VarType = 2）
も再実測で裏取り済み。

## 検証

- レーン回帰: tests/conv-r6-vbaij.test.js 7/7 合格。既存の VBA/IJ 関連
  13 ファイル 432/432 合格。
- 全スイート: TZ=UTC で 8,716 件（バッチ47の 8,709 + 本ラウンドの新規 7）/
  pass 8,714 / fail 1 / skip 1。TZ=Asia/Tokyo でも完走し、失敗は同系統の
  1 件のみが末尾に残った。失敗はいずれもパス数上限テスト
  （cmd / PowerShell の「2000 パス」系）で、各テストが約 10.0 秒の
  実時間上限で打ち切られていた（列挙できたパス数が 1024 等に留まる）。
  土台 65f4ec1（変更なし）でも同一の2テストが同一の形で失敗することを
  対照実測したため、本ラウンドの変更による回帰ではなく、この VM の
  CPU スロットリングに依存する既存の不安定さと裁定する（UTC 実行では
  PowerShell 側は合格しており、負荷で顔ぶれが変わることとも整合）。
- 共有ファイル（reference-r2.json 等）は変更していない。precache 再生成なし。
  GitHub 書き込みなし。本ラウンドの修正に伴う reference 文面の変更は不要
  （VarType の caution の開示モデルは不変で、実装がそれに一致するようになった）。
