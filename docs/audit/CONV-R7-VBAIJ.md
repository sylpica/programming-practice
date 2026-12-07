# CONV-R7-VBAIJ: 収束判定ラウンド第6試行 — VBA／ImageJ レーン監査報告書

- 対象ビルド: 修正バッチ48統合ビルド（584332a）のコピー `work/conv-r7-vbaij/`
- 監査範囲: Excel VBA（基本＋高度）／ImageJマクロ（基本＋高度 pure/state）
- 正: MS-VBAL 仕様書、VBA-Docs（Microsoft Learn）、ImageJ 公式ソース
  `Functions.java`／`Interpreter.java`／`Tokenizer.java`（タグ v1.54p と
  master の両方を取得して照合）、現行 functions.html（imagej.net、2026-11-22 取得）
- 前ラウンド: `docs/audit/CONV-R6-VBAIJ.md`（第5試行）

## 判定

**新規の実質的欠陥はゼロではない。** ImageJ エンジンに4群＋1件の新規欠陥
（D-R7-1〜D-R7-5、いずれも確定した入力に対する誤値・誤表示・誤った停止理由）
を見つけ、全て自ツリーで修正し回帰テストを追加した。VBA 側に新規欠陥は
なかった。したがって本レーンは収束を支持しない（統合側で修正バッチ49の
対象）。第5試行の是正（D-R6-1〜4・6）の保持は別形プローブと既存回帰で
確認した。申し送りの Math.sinh／cosh／tanh 来歴は一次情報で決着した
（§3）。

## 1. 新規欠陥と修正（全て ImageJ・`js/types/imagej/engine.js`）

### D-R7-1: `toString(x, 桁数)` の第2引数が無視され誤った文字列を返していた

- 実物: `Functions.java` の doToString（v1.54p／master とも同一）は数値の
  第1引数を `IJ.d2s(n, digits)` で整形し、第1引数が文字列の場合は
  `Tools.parseDouble` で読んで（読めなければ NaN）同じく d2s する。
- 従来のアプリ: 第2引数を完全に無視し `simFmt(args[0])` を返していた
  （`toString(3.14159, 2)` → "3.1416"、実物は "3.14"）。項目 note に
  「モデル化されず」と開示はあったが、公式に存在する引数を黙って
  捨てて誤値を返すのは F-01 の誤値パターンであり欠陥と判定した。
- 修正: 2引数形を既検証の d2s 機構（simFmtFixed／simSci2、負の桁数→
  指数表記、桁数上限9）に委譲。文字列の第1引数は数値として読み、
  読めなければ "NaN"。項目 note も実態に合わせて更新した
  （`js/types/imagej/reference-data.js`）。あわせて個票
  `docs/audit/reference-r2.json` の toString 行（fields.caution と
  sha256、正規方式＝Python json.dumps の sort_keys・ensure_ascii=False
  で再計算し、無変更行での照合一致を確認済み）を同期した
  （round3.test.js の全項目同期テストが要求するため）。
  なお `docs/audit/ref-r22/imagej-r2.json` は当時の作業記録として
  凍結されたスナップショットと判断し、変更していない。

### D-R7-2: 配列でない確定値への添字読みが（実行時に決まる値）になっていた

- 実物: `Interpreter.getArrayElement` は添字の対象が配列でなければ
  "Array expected" エラー。
- 従来のアプリ: 要素への代入側は正しくエラーにしていたが、読み側は
  確定した文字列・数値でも SIM_UNK に落ち、`s[0]` や `s[0]+1` が
  「（実行時に決まる値）」と表示されていた。
- 修正: 確定した文字列／数値／真偽値への添字読みを
  「配列でないものを添字で読むことはできません」（原因に "Array expected"
  と substring／charAt への案内）で止める。未確定の対象は従来どおり素通し。

### D-R7-3: 関数形式 `matches(...)` が「引数の数が違います」と誤った理由で止まっていた

- 公式には `matches(string, regex)` という関数形式が存在し、本アプリは
  メソッド形式 `s.matches(regex)` のみ対応（項目 note で開示済み）。
  しかし停止理由はメソッド形式のシグネチャから導いた引数個数エラー
  「matches の引数の数が違います」で、学習者に誤った原因を伝えていた。
- 修正: R23-N13 の charAt／contains と同じ方式で、静的検査と実行時の
  両方に特別扱いを追加し「matches は関数形式では使えません／公式には
  matches(string, regex) という関数形式もありますが、このアプリで
  対応するのは文字列メソッド s.matches(regex) の形式だけです。」で止める。

### D-R7-4: 複合代入が右辺の型を無視して常に数値計算していた

- 実物: `Interpreter.doAssignment` は右辺式の型で振り分ける。右辺が
  文字列式なら `doStringAssignment`（+= は連結、-=／*=／/= は
  "'=' or '+=' expected" エラー）、数値式なら数値の複合代入。
  左辺変数の現在の型は関係ない。配列要素への複合代入は
  `doArrayElementAssignment` が常に数値処理する。
- 従来のアプリ: 常に数値計算していたため、次が全て誤っていた。
  - `s="a"; s+="b"` → NaN（実物 "ab"）
  - `s="5"; s+="2"` → 7（実物 "52"）
  - `n=1; n+="2"` → 3、その後 `n+1` → 4（実物は n が文字列 "12" になり
    `n+1` は "121"）
  - `s="a"; s-="b"` → NaN（実物はエラー）
- 修正: 既存の文字列式判定 `simStartsStringy`（Interpreter の文字列式
  検出のモデル）で右辺を判定し、プレーン変数への複合代入を実物どおり
  振り分けた。配列要素・数値式の右辺・連鎖代入は従来どおりで回帰なし。

### D-R7-5: 未定義変数への複合代入が数値側でも止まっていた

- 実物: 数値側の `getAssignmentExpression` は左辺の変数が無ければ
  0.0 で変数を作ってから演算する（`q += 1` → q=1）。文字列側の
  `doStringAssignment` は変数が無ければ "Undefined identifier" エラー。
- 従来のアプリ: どちらの場合も「まだ値が代入されていません」で停止。
- 修正: 定義済み判定ヘルパ `simVarDefined`（readVar と同じ解決順）を
  追加し、未定義＋数値式なら 0 から開始、未定義＋文字列式なら従来の
  停止（原因文に "Undefined identifier" を明記）とした。通常の未定義
  変数の読みは従来どおりエラー。

## 2. 保持確認（第5試行・第4試行の是正）

- D-R6-1（Empty 由来の VarType／TypeName）: `VarType(CDec(1) - Empty)`=14、
  `VarType(Empty Xor Empty)`=2 など別形で再確認。
- D-R6-2（`/` の 0/0 例外条件）: `CSng(0) / Empty` がエラー11で停止
  （Single 左辺＋Empty 右辺の例外）を確認。
- D-R6-3（リテラル型分類）: `VarType(1.5e2)`=5（Double）。
- D-R6-4（Variant 格納値の由来）: 既存回帰（conv-r6-vbaij）全合格。
- D-R6-6（ImageJ 本体変数の読み書き）: 関数からの全体カウンタ加算、
  `var` 宣言の全体化と遮蔽、関数内ローカル生成が本体へ漏れないこと、
  を別形で再確認（公式 Interpreter.java の意味論どおり）。
- 第4試行是正（Or／Xor 優先順位、接尾辞、IIf／Choose／Switch 由来、
  arity 穴）: 既存回帰群（conv-r3〜r6-vbaij、adv-b4 系）で保持。
- **Len の裁定（積み残しの解消）**: 従来「Len(True) のリテラル形は
  未確認」とされていた件は、VBA-Docs の Len 項目の規則で確定した。
  「引数が Variant なら文字列として扱い文字数を返す」「型付き変数は
  格納バイト数（Integer=2、Currency=8 等）」。アプリは両規則とも
  正しく実装していた（`Len(123)`=3、`Len(True)`=4、型付き
  `Dim i As Integer` の `Len(i)`=2、`Len(CLng(5))`=1）。欠陥なし。

## 3. 申し送りの追跡: ImageJ Math.sinh／cosh／tanh の来歴

結論: **実在しない関数の項目であり、現在のアプリの扱い（未対応として
名前で止め、note で不在を明示）は正しい。学習者向けの欠陥はない。**

- 現行 functions.html（imagej.net、2026-11-22 取得）: "sinh" の出現は
  0件。Math 節の一覧は abs／acos／asin／atan／atan2／ceil／cos／erf／
  exp／floor／log／log10／min／max／pow／round／sin／sqr／sqrt／tan／
  toRadians／toDegrees／constrain／map のみ。
- `Functions.java` タグ v1.54p: sinh／cosh／tanh の出現0件。doMath が
  受ける名前は上記と同範囲の24種。
- `Functions.java` master（現行）: 同様に出現0件、doMath も同一範囲。
- アプリ側の現状: 3項目は `unmodeledReferences` にあり、note で
  「実在の ImageJ には無い」旨を明示して名前で止める（第5試行で確認
  済みの状態を本試行でも再確認）。
- 来歴そのもの（なぜカタログに入ったか）は一次情報からは確定できな
  かった。java.lang.Math には sinh／cosh／tanh が実在するため、その
  混同が有力な推測だが、**推測として記録し断定しない**。

## 4. 監査側の期待が一次情報で否定された例（欠陥としない）

この範囲は前例どおり、アプリ側が正しいケースが多かった。

- `parseInt("10.9")` → 11: 実物 parseInt は parseDouble の後に
  Math.round する（v1.54p／master とも同一）ため切り捨てではない。
  アプリ正しい。
- `!5` のエラー: Interpreter.getFactor の '!' は値が 0.0／1.0 以外を
  "Boolean expected" エラーにする。アプリ正しい。
- 連鎖代入 `x = y = 3`: getAssignmentExpression が再帰で処理する実物の
  仕様。アプリ正しい（`x = y += 2` も同様）。
- do-while 文: Interpreter に `case DO: doWhile()` が実在。アプリの
  後判定（i=10 → 11）正しい。
- `%=` 演算子と `>>>`: 実物の複合代入は =／+=／-=／*=／/= のみ、
  Tokenizer にも符号なしシフトはない。アプリの構文エラーは一致。
- `String.format("%d", 42)` のエラー: 実物は全引数を Double として
  集め Java の String.format に渡すため %d は変換エラーになる。
  `String.format("%s", "x")` が "NaN" になるのも同じ理由で一致。
- VBA `IIf` の両分岐評価（選択されない側の 1/0 でもエラー）、
  `Choose` の範囲外 → Null、`"a" & Null` の連結規則、`-2^2 = -4` の
  優先順位、文字列と数値の比較の型順位、表示精度（0.1+0.2 → 0.3、
  1/3 の15桁、CSng の単精度表示）: いずれも MS-VBAL／実測整合で
  アプリ正しい。

## 5. 観察（欠陥ではない）

- `Dim x As Currency／As Date／As Byte` の宣言は型名を挙げて停止する
  （CCur／CDate の値そのものは Variant 経由で動作）。正直な停止であり
  誤値ではないが、宣言できる型の範囲は項目側の開示事項として統合側の
  判断に委ねる。
- ImageJ の関数戻り値への直接添字 `Split(...)` 相当の
  `f()(i)` 形（VBA の `Split("a,b",",")(1)` も同様）はパーサ族の
  名前で停止する。正直な停止だが、学習者の書いた構文そのものの名前
  ではない（M-01 系の観察として記録）。
- VBA の AscW／ChrW はカタログ自体に存在しない（エンジンは名前で
  正直に止める）。振る舞いの欠陥ではなく収録範囲の話として
  CATALOG／統合側へ申し送る。
- ImageJ `"" + 配列` は未確定表示（print(配列) 自体は具体値）。
  保守的な側に倒れた表示であり誤値ではない。
- ImageJ `exit("msg")` のメッセージは実物ではダイアログ表示であり、
  アプリのダイアログ系（showMessage／waitForUser 等）と同じく出力面に
  現れないモデルで一貫している。終了そのものは正しく起きる。
- VBA の Debug.Print のカンマ区切りは ", " 連結というコード明記の
  規約（ファイルへの Print # は14文字ゾーン）。第5試行に続き再確認。

## 6. 検証

- 新規回帰: `tests/conv-r7-vbaij.test.js`（5件、D-R7-1〜5）＋
  第5試行回帰 `tests/conv-r6-vbaij.test.js`（7件）= 12件全合格。
- VBA／IJ 関連13ファイル: 259件中 合格258・失敗0・スキップ1
  （既知の RG-684 物理照合スキップ）。
- フルスイート（本レーンで両TZとも実施）: 両TZとも 8,905件中
  合格8,903・失敗1・スキップ1（既知の RG-684）。
  - UTC の失敗1件は powershell.test.js の経路上限テスト
    （path cap 2000、実測 10,016ms で壁時計予算に到達）、JST の
    失敗1件は cmd.test.js の同種テスト（10,071ms）。
  - 裁定: 両ファイルを本ツリーで単独再実行すると 145件全合格。
    無変更の土台ツリー（584332a）で同じ2ファイルを単独実行すると
    逆に2件失敗した。したがって両件とも本レーンの変更とは無関係な
    環境（CPUスロットリング下の壁時計）アーティファクトであり、
    回帰ではない（第2〜5試行で繰り返し観測された同型パターン）。
  - なお個票同期の前に走らせた UTC フルスイートでは round3.test.js
    の全項目同期テストが toString 行で落ちたため、§1 のとおり個票を
    同期し、影響ファイル群（212件全合格）で是正を確認した上で
    上記の両TZ結果を得た。
- precache は再生成していない（統合側で実施）。GitHub 書き込みなし。

## 7. 角度別台帳

凡例: 実施＝本試行で新規プローブ／照合を実施。保持＝既存回帰＋別形
スポットで確認。対象外＝本レーン範囲外（理由を明記）。

| 角度 | 扱い | 実施方法と結果 |
|---|---|---|
| A-01 仕様照合 | 実施 | MS-VBAL／VBA-Docs と VBA プローブ約110件を照合。新規欠陥なし。Len の Variant／型付き規則を一次情報で確定（§2） |
| A-04 境界値 | 実施 | Hex／Oct の負数・丸め、Exp(1000) 溢れ、parseInt の基数形、d2s／toString の桁数境界（負・0・上限）等。D-R7-1 を発見 |
| A-05 演算子意味論 | 実施 | VBA 優先順位・型順位比較、ImageJ ビット演算・複合代入・連鎖代入。D-R7-4／D-R7-5 を発見 |
| A-06 Null／Empty／NaN 伝播 | 実施 | &／+ と Null、Len(Null)、0/0 の例外条件、NaN の伝播と表示。保持確認 |
| A-07 型変換 | 実施 | CByte 昇格、Hex の銀行丸め、文字列⇔数値の相互変換、Single 表示精度 |
| A-08 文字列操作 | 実施 | InStr／Mid／Replace／StrConv（かな変換含む）／Split／Join／Filter |
| A-09 日付 | 実施 | DateSerial の繰り上がり、DateDiff／DatePart／Format。シリアル表示モデルは開示済み |
| A-11 制御構造 | 実施 | Select Case（範囲・Is・文字列・日付）、Do 後判定、For Each、再帰・相互再帰 |
| A-12 作用の順序 | 実施 | IIf 両分岐評価、複合代入の左辺先行読み（D-R7-4 の前提として確認） |
| A-13 エラー番号・文面 | 実施 | エラー5／11／13 の条件と文面、Err／CVErr、On Error Resume Next |
| B-08 状態・スコープ | 実施 | ImageJ 本体変数の読み書き（D-R6-6 保持）、var の全体化、引数の遮蔽 |
| B-13 配列 | 実施 | 固定長・1 To 形・多次元停止、Array()、UBound(Array())=-1、添字読み書き。D-R7-2 を発見 |
| B-14 ファイルモデル | 実施 | Open／Write #／Input # の往復、EOF、FreeFile。往復正常 |
| B-15 財務関数 | 実施 | Pmt／FV／PV／NPV／IRR／DDB／SYD／NPer／Rate（NPer の発散条件は実物もエラー5） |
| C-14 例外クラス等 | 対象外 | Python 側の角度。本レーンは VBA の Error／Err のみ A-13 で実施 |
| D-07／D-17 テンプレート | 保持 | フルスイートのテンプレート実行テストで担保（本レーン28本は第5試行で全数ブラインド実施済み） |
| D-15 テーマ | 対象外 | テーマ機能なし（設計上 N/A） |
| E-06 旧名称走査 | 保持 | 第5試行で実施済み。本試行の変更は名称を含まない |
| F-01 公式例・全関数 | 実施 | VBA／ImageJ の関数バッテリー（各約50〜110形）。D-R7-1／D-R7-3 を発見 |
| F-02 公式リスト照合 | 実施 | functions.html と Functions.java（v1.54p／master）で Math 一族の所在を確定（§3）。IJ 項目総数・状態に変更なし（note 文面のみ） |
| F-03 用語集 | 保持 | 本試行で変更した項目は新規用語を生まない。第5試行の329項目・欠陥ゼロを保持として扱う |
| J-01 arity 走査 | 実施 | toString／matches／String.format 等の引数個数境界。D-R7-3 を発見 |
| M-01 停止理由の正確さ | 実施 | 停止文面の棚卸し（Like／日付リテラル／多次元／ReDim／GoTo／With／$接尾辞／ホスト関数等は全て正直な名前挙げ）。D-R7-3 を発見。関数戻り値への直接添字の文面は観察として記録 |
| N-01 数値表示 | 実施 | 15桁表示、1E+20、CSng 精度、d2s の指数表記境界 |
| P-01 プロトタイプ名 | 実施 | `"__proto__"` 等の特殊名は他レーン（STORAGE）の所管だが、VBA／IJ の変数・項目名としての衝突がないことをスポット確認 |
| S-01 兄弟面の横展開 | 実施 | D-R7-2 は代入側の既存是正の読み側兄弟面として発見・修正。D-R7-4 は += の全演算子・配列要素・連鎖代入へ横展開して検証 |
| T-01 状態遷移 | 保持 | 高度 state エンジンの既存回帰（adv-b3-imagej-state）で担保 |
| X-01 未検証の正当性 | 保持 | getImageInfo／Overlay.xor の未検証は第5試行で再確認済み。本試行で事情の変化なし |
| その他（他言語・UI・保存・ブラウザ） | 対象外 | 本レーン範囲外。各担当レーンの所管 |
