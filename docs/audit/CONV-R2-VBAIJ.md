# CONV-R2-VBAIJ — 収束ラウンド VBA-IJ レーン報告書

- 対象：プログラミング練習アプリ（Excel VBA／ImageJ マクロ）
- 土台：`repo-reffix` HEAD `9864d32`（修正バッチ43）
- 実施日：2026-11-21
- 担当：VBA-IJ レーン（subagent）
- 判定区分：実質的欠陥／観察／再現せず（是正済み）／未確認

## 概要

本レーンの4課題のうち、**F6 は実質的欠陥として確定・是正**、**RG-708（doFit の NaN 乖離）は実質的欠陥として確定・是正**、ImageJ の未検証2件は据え置きが正当と再確認、宣言／挙動の掃引では F6 関連の新規3件に加え、**ドットつき bare 呼び出しがパーサを素通りする新規の実質的欠陥**（対応・未対応の両方向に影響）を発見・是正した。修正はすべて本ツリーで実施し、回帰テストを追加して 1 コミットにまとめた。

## 1. F6 の再裁定 — 実質的欠陥（是正済み）

### 1.1 測定結果（現行ビルド）

CLAUDE-R1 F6 は完全に再現し、同じ型に属する新規3件も現行ビルドで確認した。

**虚偽の停止説明（基礎カタログ）**：StrConv／FormatDateTime／VarType／Weekday の4件は、基礎カタログの caution が「このアプリでは未対応です（参照専用の項目です）。呼び出すと関数名を挙げて停止します。」と述べるが、実際はすべて実行される。共有エンジン（`js/engine.js` が高度側を静的に import しているため実行はモード非依存）による。

**VarType／TypeName の誤値**：実測（修正前）は次のとおり。

| 入力 | 修正前（アプリ） | 実 VBA |
|---|---|---|
| `VarType(42)` | 5 | 2（vbInteger） |
| `Dim i As Integer` → `VarType(i)` | 5 | 2 |
| `TypeName(1)` | "Double" | "Integer" |
| `VarType`（Long 変数） | 5 | 3 |
| `VarType`（Single 変数） | 5 | 4 |
| `TypeName`（Long 変数） | "Double" | "Long" |
| `VarType(Dim a(2) As Integer)` | 8204 | 8194（vbArray + vbInteger） |
| `TypeName(Dim a(2) As Integer)` | "Variant()" | "Integer()" |
| `VarType(CInt(5))`／`CLng`／`CDbl` | すべて 5 | 2／3／5 |
| `VarType(2+3)` | 5 | 2 |
| `VarType`／`TypeName(DateSerial(...))` | 5／"Double" | 7／"Date" |

一方で正しかったもの：String 8、Boolean 11、Empty 0、Null 1、Array() 8204／"Variant()"、`Range("B2").Value` → 5（実 Excel のセル数値は Double なので正しい）。

**根拠（一次情報）**：VBA-Docs の VarType／TypeName 関数ページと VbVarType 列挙。`Dim … As Date/Currency/Byte` の宣言自体が未対応構文で止まるのは別途の宣言済み制限であり、F6 の欠陥とは別件。

**根因**：高度ハンドラ `typeInfoOf`（`js/types/vba/functions-advanced.js`）は評価済みの値だけを受け取るため、数値を一律 Double（5）としか答えられない。ただしエンジン自身はリテラルの型規則・宣言型（`s.types`）・変換関数の戻り型を `expressionType` として既に保持しており、Len ハンドラに同種の前例があった。

### 1.2 裁定（修正方針）

統治上の先例は RG-668／CONV-A6-01（Python `str.format`）の裁定で、**参照専用の分類は維持し、虚偽の caution 文面だけを是正する**。ただし F6 は文面だけでなく誤値そのものも実質的欠陥であるため、両方を是正した。

1. **型モデルの是正**（`js/engine.js`）：高度ディスパッチ直前で `vartype`／`typename` を特別扱いし、引数が1個で値が数値または配列のときだけ、`expressionType`（リテラル規則・宣言型・変換関数）＋局所の戻り型表（`cdate`／`csng`／`ccur`／`cbyte`／`dateserial`／`datevalue`／`timeserial`／`timevalue` → date、Len／LBound／UBound／InStr／DateDiff → long、Weekday → integer）から実 VBA のサブタイプを返す。配列はラッパの `.type` から 8192+コード／"Name()" を返す。それ以外（Empty／Null／文字列／真偽／Nothing／Range／エラー値）は従来どおり高度ハンドラへ委ねる。
2. **caution の是正**（基礎カタログ `js/content.js`、高度側 `js/types/vba/reference-advanced.js`）：7件の基礎 caution を「未対応分類の参照専用として残すが、関数自体は実行できる」という真実の文面に書き換え。分類（`supported=false`）は維持し、不変条件「『未対応』を含む／『未確認』を含まない」を守る。高度側 VarType／TypeName の caution は新しい実態に合わせて書き換え、既存ピン（SP-21／F-04）の部分文字列「Double として保持」「vbDouble（5）」は維持した。
3. **残余の開示**：Variant 変数に代入された数値など、値の由来が分からない数値は引き続き Double（5）／"Double" を返す。caution にその旨を明記した（`tests/conv-r2-vba-f6.test.js` で回帰固定）。
4. **欠陥を符号化していたピンの是正**：`tests/adv-b4-vba-eng.test.js:185`（`VarType(1)` = "5"）と `tests/muse-fix-batch8-vbasweep.test.js:148`（同）を "2" に是正し、コメントに裁定の変遷を記録した。保存対象のピン（`lane-a4-vba-const.test.js:318` の組み込み定数の VarType = "5"、`exp2-x4-vba-random-binary.test.js` のファイルから読んだ Variant 数値 = 5）は変更せず、すべて通過を確認した。

### 1.3 掃引で見つかった F6 同族の新規3件（実質的欠陥・是正済み）

宣言／挙動の掃引（§4）で、基礎カタログの虚偽の停止説明がさらに3件見つかった。いずれも高度側の項目は既に真実の文面（対応・ファイルモデル）で、基礎側だけが E11／X4 の対応化に追従していなかった。

- **GetAttr**：メモリ内ファイルモデルで実行される（存在しないファイルではエラー53）。基礎 caution は「ファイル属性は取得しません。呼び出すと関数名を挙げて停止します。」と虚偽。
- **SetAttr**：同上（存在しないファイルではエラー53）。
- **Dir**：同上（空のモデルで "" を返す）。

3件とも基礎 caution を是正した（メモリ内ファイルモデルの説明付き）。

## 2. RG-708 doFit の NaN 乖離 — 実質的欠陥（是正済み）

### 2.1 実挙動の確認（一次情報）

実 ImageJ v1.54p の `ij/measure/CurveFitter.java` コンストラクタ（158–182行）は、`Double.isNaN(xData[jj] + yData[jj])` であるペアをすべて除去してから当てはめる。`ij/macro/Functions.java` の `fitCurve` は生配列に対する長さ・ゼロ検査ののち `new CurveFitter(x, y)` を作り、重みは元の配列のまま保持される。重みは除去済み点列の位置で元の重み配列を引く（実物の位置ずれの癖をそのまま再現し、「修正」しない）。

### 2.2 測定結果（現行ビルド・修正前）

アプリの `fitDoFit`（`js/types/imagej/engine-advanced-state.js`）は除去済み点列 `cxs`／`cys` を既に計算していたが、回帰の3分岐（Straight Line、対数線形 15／16、多項式）すべてが生の `xs`／`ys` を使っていた。

- 直線回帰、xs = 0,1,2,3／ys = 1,NaN,5,7 → Fit.p(0)／p(1)／rSquared がすべて NaN。実 ImageJ では除去後の点（0,1）（2,5）（3,7）は直線 y=2x+1 上にあり 1／2／1（アプリ自身の NaN なし対照と同一）。
- 多項式・加重・x 側 NaN でも同様に NaN に汚染された。全 NaN 入力は実物でも NaN（0/0）になるため修正後も変わらない。

### 2.3 修正

回帰の全分岐と合計（sumW／sumY／sumY2／sse）を `cxs`／`cys` に切り替え、重みは除去済み位置で元の重み配列から引く。多項式の点数チェックも除去済み長さで行う。`Fit.plot` は従来どおり除去済み点列を使う。

## 3. ImageJ 未検証2件の再確認 — 未確認（据え置きが正当）

- **getImageInfo**：caution は、出力に実行時・GUI・セッション依存の値（Java バージョンとヒープを含む instance 行、画面位置、キャンバス倍率／ScaleToFit、セッション画像 ID、Info プロパティ／DICOM／EXIF ブロック）が埋め込まれるため、一次情報で決着できないと述べる。v1.54p の `ImageInfo.java` に "Java home:"／"Java version:"／"Screen location:" の行があることを現行ソースでスポット確認した。理由は具体的で現行でも正確。
- **Overlay.xor**：caution は、Overlay.java → Roi.xor(Roi[]) → ShapeRoi ＋ `java.awt.geom.Area.exclusiveOr` ＋ trySimplify の輪郭を、モデルの ROI 表現（種類＋座標列）では正確に再現できないと述べる。v1.54p の `Roi.java:2896` の `xor` と `ShapeRoi.java:227` の `a1.exclusiveOr(a2)` をスポット確認した。理由は具体的で現行でも正確。

両件とも **未確認（据え置きが正当）**。変更なし。

## 4. 宣言／挙動の掃引と抽出照合

掃引方法：カタログ項目の使用例をエンジンで実行し、宣言状態（`js/core/catalog.js` の `itemStatus()`。status 文字列が勝ち、無ければ `supported===false` を未対応とする）と実挙動（未対応名指し停止／実行成功／実行時エラー）を突合した。最初の高度側掃引で `it.supported` を使って165件の不一致を出した回はプローブの誤りであり破棄した（正しい高度側不一致は1件のみ。以下）。

### 4.1 結果

| 範囲 | 項目数 | 不一致 |
|---|---|---|
| VBA 基礎 | 338 | 8件（F6 の4件＋GetAttr／SetAttr／Dir＋Workbook＝誤検出） |
| VBA 高度マージ | 539 | 1件（Workbook＝誤検出） |
| ImageJ 基礎（簡易） | 201 | 0件 |
| ImageJ 高度マージ | 566 | 7件（内、実質的欠陥1件＋doCommand 例の1件、残り5件は掃引アーティファクト） |

- **Workbook（VBA、観察）**：使用例が実行時エラー424になるが、caution は「宣言と未設定エラーのみ対応します。ブック操作は未対応です。」と述べており、名指し停止を約束していない。挙動は開示と一致するため欠陥ではない。修正なし。
- **掃引の限界**：本掃引は「止まる／動く」の宣言一致を見るもので、戻り値の正しさ自体は検出しない（例：`Image.width` の使用例はエラーなく「動く」ため掃引では一致扱いになった）。値の誤りは §4.2 のとおり対象プローブ（F-01／F-04 の範囲）で検出した。
- **ImageJ 高度マージの5件（アーティファクト）**：Array.show、Roi.setPolygonSplineAnchors、Roi.setPolylineSplineAnchors、Plot.getFrameBounds、Plot.drawBoxes は、自己完結した引数で直接呼ぶと正しく名指し停止する。掃引時の例が未定義変数・長さ不一致などを含んでいたため誤って検出された。欠陥ではない。

### 4.2 新規発見 — ドットつき bare 呼び出しがパーサを素通りする（実質的欠陥・是正済み）

`List.setMeasurements` は未対応として宣言され、括弧付き `List.setMeasurements("limit");` は名指し停止する。しかし ImageJ の正規の書き方である **括弧なしの bare 形 `List.setMeasurements;`（カタログ自身の使用例と同じ形）は無言で通過**し、`x = List.setMeasurements;` は無言で未確定値になった。`List.setCommands;` も同様。

根因：パーサ `parsePostfix`（`js/types/imagej/engine.js`）は素の名前の bare 呼び出しだけを変換し、ドットつき名前は `{t:"path"}` ノードになり、評価側 `case "path"` が `File.separator` 以外をすべて未確定値として返す。

同じ穴が**対応している関数側**も壊していることをプローブで確認した（修正前）：

- `List.clear;`（bare）はクリアしない（`List.get("a")` が "1" のまま）。括弧付きはクリアする。
- `String.buffer;`（bare）はバッファ内容ではなく「（実行時に決まる値）」を返す。
- `String.resetBuffer;`（bare）はリセットしない。

さらに、高度レジストリにのみ登録されたドットつきアクセサ（基礎の関数表に無い名前）も同じ穴にはまっていた。実 ImageJ の公式リファレンスが括弧なしで載せる `Fit.rSquared`／`Fit.nParams`／`Fit.nEquations` は bare 形で「（実行時に決まる値）」を返し、**カタログ自身が bare 形で教える使用例** `w = Image.width;`／`n = List.size;` も 512／要素数ではなく未確定値を返していた（対応宣言と使用例の自己矛盾）。`Plot.appendToStack;`（未対応）は bare 形では止まらなかった。静的診断の既知リストにあるドットつき高度名21件を bare／括弧付きの両形で全数プローブし、File.directory／File.name／File.nameWithoutExtension（両形とも未確定値で一致する、実行時依存値）を除く全件で bare 形の素通りを確認した。

**修正**：`parsePostfix` のループ末尾で、`e.t === "path"` かつ結合名が既知の関数（`funcByName`／`SIM_OFFICIAL`／`SIM_EXTRA`、および高度モード有効時は高度レジストリ `advancedNames()`）で、次トークンが代入・添字・後置演算子・`(` でない場合に `{t:"call", name, args:[], bare:1}` へ変換する（素の名前の規則と同条件。静的チェックが既に使う `advancedActive()`／`advancedNames()` と同じ情報源）。`File.separator` はドットつきの定義済み「変数」（関数表にも変数として載る）で値として評価されるため変換から除く。なお初版の修正で `File.separator` を誤って変換し `print(File.separator);` が停止する回帰を出したため、土台ツリーとの対照実行で検出して除外を追加し、再確認した。修正後は上記21件すべてで bare 形と括弧付き形の結果が一致する。

### 4.3 doCommand の使用例（実質的欠陥・是正済み）

`doCommand` は対応項目だが、使用例 `doCommand("Start Animation");` は run() モデル未実装のメニューコマンドのため停止する。`doCommand("Measure");` はモデルで実行できるため、使用例を差し替えた。説明文中の "Start Animation" への言及は実 ImageJ のスレッド挙動の説明として事実どおりなので残した。

### 4.4 観察 — Dir／SetAttr の意味論（一次情報で裁定、修正なし）

回帰テスト作成中に検討した2点は、VBA-Docs の文面どおりでありアプリの裁定済み意味論と一致するため欠陥ではない。

- **SetAttr は属性を指定値に置き換える**：`SetAttr "a.txt", vbReadOnly` のあと `GetAttr` は 1（`vbNormal` で外す CONV-R1 のピンと同義）。
- **Dir の属性マッチ**：属性引数なしでは読み取り専用・隠し・システムのファイルは返さない（VBA-Docs Dir：「vbReadOnly は属性なしファイルに加えて読み取り専用ファイルを指定する」という加算の意味論）。`Dir("*.txt", vbHidden)` は隠しファイルも返す。Archive ビットは常に許容される（新規ファイルは vbArchive=32 のまま列挙される）。

## 5. 修正一覧（本ツリー、1コミット）

| 変更 | ファイル | 内容 |
|---|---|---|
| 1 | `js/engine.js` | VarType／TypeName の由来解決（§1.2-1） |
| 2 | `js/types/vba/functions-advanced.js` | `typeInfoOf` のコメントをフォールバック役割に修正 |
| 3 | `js/content.js` | 基礎 caution 7件の是正（StrConv／FormatDateTime／VarType／Weekday／GetAttr／SetAttr／Dir） |
| 4 | `js/types/vba/reference-advanced.js` | 高度側 VarType／TypeName の caution 是正（ピン部分文字列を維持） |
| 5 | `js/types/imagej/engine-advanced-state.js` | `fitDoFit` を除去済み点列で回帰（RG-708） |
| 6 | `js/types/imagej/engine.js` | ドットつき bare 呼び出しの変換（基礎の関数表＋高度レジストリ。`File.separator` を除外） |
| 7 | `js/types/imagej/reference-advanced.js` | doCommand の使用例を `doCommand("Measure");` に変更 |
| 8 | `docs/audit/reference-r2.json` | 変更した基礎項目7行の caution＋sha256 を同期（バッチ9／バッチ10 の前例どおり。往復整形一致を確認） |
| 9 | `tests/adv-b4-vba-eng.test.js`、`tests/muse-fix-batch8-vbasweep.test.js` | 欠陥を符号化していたピン `VarType(1)`／`VarType(42)` = 5 → 2 に是正（裁定の変遷をコメントに記録） |
| 10 | `tests/conv-r2-vba-f6.test.js`（新規）、`tests/conv-r2-imagej-fit-bare.test.js`（新規） | 回帰テスト 16件 |

共有ファイル（台帳、PROGRESS.md、DEVELOPMENT.md、precache.js）には触れていない。precache 再生成なし。GitHub 書き込みなし（書き込みコール数：0件）。

## 6. 回帰テストと実行ゲート

新規回帰テスト 17件（`tests/conv-r2-vba-f6.test.js` 9件、`tests/conv-r2-imagej-fit-bare.test.js` 8件）。内容：VarType／TypeName のサブタイプ行列（リテラル・宣言型・変換関数・配列・Variant 残余・非数値）、基礎 caution 7件の不変条件（「未対応」を含み「未確認」を含まず「実行できます」を含む）、高度 caution のピン部分文字列、GetAttr／SetAttr／Dir のファイルモデル、doFit の NaN（直線・x 側・多項式・加重・対照一致）、bare 呼び出し（未対応の停止、対応関数の実行、高度アクセサの実値、File.separator の値維持）、doCommand の使用例の実行。

実行した対象スイート（全スイート連打は避け、対象中心）：

- VBA／ImageJ 関連テスト 34ファイル＋共有エンジン（`js/engine.js`）の他消費者（engine／python／cmd／powershell／pseudo 関連）：**合計 1,831件中 1,830件通過、失敗0、skip 1**（skip は既存の RG-684）。
- 同期関連（reference-r2.json の照合を含む）8ファイル：**279件中 279件通過、失敗0**（上記34ファイルと重複するファイルを含む）。

実行中の発見：ピン是正の過程でさらに2件の欠陥符号化ピンを検出して是正した（§5-9）。`File.separator` の回帰は土台ツリーとの対照実行で検出・修正した（§4.2）。

## 7. 実行した角度ID（角度カタログ `audit-angle-catalog.md`）

本レーンの割当範囲（VBA＋ImageJ、F6／RG-708／未検証2件／宣言・挙動掃引）で実施した角度：

- **A-01 一次情報照合（関数・意味論）**：VBA-Docs／MS-VBAL（VarType／TypeName／Dir／SetAttr）、ImageJ 公式ソース v1.54p（CurveFitter／Functions／ImageInfo／Roi／ShapeRoi）＋公式マクロ関数リファレンスで裁定。
- **A-02 ブラインド再導出**：RG-708 の期待値（1／2／1 など）を CurveFitter.java から事前に独立導出し、実行結果と機械突合せ。
- **A-04 演算子・型変換テーブル（実物のない言語）**：VBA の型変換・サブタイプ表と VarType／TypeName の全数照合。
- **A-16 日付・時刻と書式化**：Weekday／FormatDateTime／DateSerial の F6 範囲で照合。
- **B-01 パーサ受理構文の全数ファズ**：ImageJ の bare 呼び出し形（受理して捨てる経路）を検出・是正。
- **B-02 パーサのコードリーディング**：`parsePostfix`／`evExpr` の path 扱いを読み、プローブで到達確認。
- **C-08 慣用形・逐語例コーパス**：カタログ項目の使用例をそのまま実行して照合（掃引の本体）。
- **C-10 組み込み関数バッテリー**：VarType 系・Fit 系・List／String の bare 形を体系照合。
- **C-12 宣言と振る舞いのマトリクス**：VBA 基礎338／高度マージ539、ImageJ 基礎201／高度マージ566 の全数突合。
- **F-01 関数挙動の全数検証**：レーン範囲で、使用例の全数実行＋境界（NaN ペア、サブタイプ境界、属性ビット）プローブ。
- **F-04 リファレンス文面の正確性チェック**：是正した7件の基礎 caution、高度側 VarType／TypeName、doCommand の使用例、未検証2件の理由文を一次情報で照合。
- **E-07 テスト実測**：対象スイートの件数・失敗を実測で報告（上記 §6）。

## 8. 対象外にした角度と理由

- **A-03 差分ファジング対実物**：VBA／ImageJ の実ランタイムはこの VM に無い（課題の前提）。一次情報による照合（A-01／A-04）で代替した。
- **A-05〜A-15、B-03〜B-17、C-01〜C-07、C-09、C-11、C-13〜C-16、F-02、F-03、T-01、M-01、J-01、A-01（アクセシビリティ）、P-01、S-01、D-17、N-01、X-01**：本レーンの割当外（他レーン／統合ラウンドで実施）。F-02（リファレンス完全性）は本レーンで項目数の変化がないため対象外（項目の増減なし）。
- **D群（D-01〜D-17）**：UI・表示・連携の角度は本レーンの範囲外（エンジン／カタログ意味論が対象）。実ブラウザ確認は統合ラウンドの責務。
- **E-01、E-02、E-03、E-04、E-05、E-06、E-09、E-10、E-11**：保存・公開・基盤の角度は本レーンの範囲外。特に E-02（precache）と E-08（公開サイト整合）はレーンに禁じられている操作・統合／配信ゲートの責務のため実施しない。
- **E-07 の全スイート実行**：指示どおり全スイート連打は行わず、対象スイート＋共有エンジン消費者＋同期関連に限定した。全スイートのゲートは統合時に親が実施すること。

## 9. 未確認事項

- **getImageInfo、Overlay.xor**（§3）：一次情報で決着できない理由が具体的で現行でも正確なため、未確認のまま据え置き。実ランタイムでの出力照合ができれば決着できるが、この VM には実 ImageJ ランタイムが無い。
- **VarType／TypeName の残余**：Variant 変数に代入された数値など、値の由来が分からない数値は Double（5）／"Double" のまま。caution で開示し、回帰テストで固定した。完全な是正には値へのサブタイプ付帯（値モデルの変更）が必要で、本ラウンドの範囲外。
- **SetAttr の置換意味論の実機確認**：アプリの置換意味論は CONV-R1 のピンと VBA-Docs の文面に整合するが、実 VBA ランタイムでの GetAttr 値（Archive ビットの扱いを含む）はこの VM では実測できない。Dir の属性マッチについても同様に文書裁定である。
- **ドットなし（素の）高度専用名の bare 文**：素の名前は変数参照として解釈され、未代入なら正直に停止するため、無言で素通りする穴はドットつき path ノードに固有だった（掃引で ImageJ 基礎の不一致0件、対照として `saveSettings;` の名指し停止を確認）。本修正の対象はドットつき名のみ。
- **破棄した掃引結果**：高度側の初回掃引で `it.supported` を誤用して出した165件の不一致はプローブの誤りであり破棄した（正しい高度側不一致は VBA 1件・ImageJ 7件の上記結果）。
