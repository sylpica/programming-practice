# CONV-R3-VBAIJ 収束判定ラウンド第2試行 VBA-IJ レーン報告書

- 土台：b0511d9（修正バッチ44）。作業コピー `work/conv-r3-vbaij`、自ツリー内で完結。
- 実施日：2026-11-21（JST）。
- 担当：(1) F6 是正の保持と網羅 (2) doFit NaN 是正の保持と兄弟面 (3) bare 呼び出し是正の兄弟面 (4) GetAttr／SetAttr／Dir の意味論・caution 現行性と未検証2件 (5) 全数突合の再実行。
- 正：VBA は VBA-Docs／MS-VBAL、ImageJ はソース（タグ v1.54p の CurveFitter.java を取得して照合）。実 VBA／実 ImageJ のランタイムはこの VM に無いため、照合は一次情報文書＋実物の Java ソース＋手計算で代替した（該当箇所に明記）。

## 結論

**本レーンは「新規の実質的欠陥ゼロ」ではない。** F6（VarType／TypeName の由来解決）と同根の残余4群を新規に確認し、自レーンで是正した（§1）。第1試行の是正分（F6 本体・doFit NaN・bare 呼び出し・基礎 caution 7件）はすべて再実測で保持を確認した（§1〜§4）。したがって第2試行は本レーンの欠陥により収束判定には使えず、是正分は統合バッチ45へ送る。

## §1 課題1：F6 の保持と網羅 — 新規欠陥4群（いずれも F6 と同根＝由来解決の不完全）

### 保持の確認（再実測）

第1試行で是正した範囲は新ビルドでも全て一致した：リテラル境界（42→2、42000→3、1.5→5、32767→2、32768→3）、変換関数（CInt／CLng／CDbl／CSng／CByte／CCur／CDate）、DateSerial／DateValue／TimeSerial／TimeValue→7、Len／InStr／DateDiff→3（Long）、Weekday→2、Val／Atn／Sqr→5、CVErr→10／"Error"、Array()→8204／"Variant()"、宣言配列（8195／8196／8197／8200／8203、要素 a(0)→2）、宣言 Integer への代入後も 2。回帰テスト `tests/conv-r2-vba-f6.test.js` も全通過（§6）。

### 新規欠陥 R3-VBAIJ-1：固定戻り型を持つ関数の欠落（アプリ 5／"Double"、実 VBA が正）

VarType／TypeName の局所表（`extra`）に無かったため Double に倒れていたもの：

| 式 | アプリ（是正前） | 実 VBA（VBA-Docs／MS-VBAL） |
|---|---|---|
| CDec(5) | 5 | 14／"Decimal" |
| DateAdd(...) | 5 | 7／"Date" |
| InStrRev(...) | 5 | 3／"Long" |
| DatePart(...) | 5 | 2／"Integer" |
| Year／Month／Day／Hour／Minute／Second | 5 | 2／"Integer" |
| Asc("A") | 5 | 2／"Integer" |
| RGB／QBColor | 5 | 3／"Long" |
| Sgn(-5) | 5 | 2／"Integer"（VBA-Docs Sgn ページで直接確認） |
| StrComp(...) | 5 | 2／"Integer" |
| GetAttr(...) | 5 | 2／"Integer" |
| FileLen／LOF／Loc／Seek | 5 | 3／"Long" |
| FileAttr(1, 1) | 5 | 3／"Long"（VBA-Docs FileAttr ページで直接確認） |
| FreeFile／FreeFile() | 5（値は 1 を具体値で返す） | 2／"Integer" |

是正：`js/engine.js` の VarType／TypeName 分岐の固定戻り型表を拡張（上記すべて）。FreeFile は括弧なし形が id ノードになるため、同名変数の宣言・代入が無い場合に限る id 規則も追加した。

### 新規欠陥 R3-VBAIJ-2：引数のサブタイプを保存する関数の未対応

- Abs：VBA-Docs は「引数と同じ型を返す」と明記。Abs(-5) は実 2（是正前アプリ 5）、Abs(CLng(-5)) は実 3（同 5）、Abs(-1.5) は実 5（一致）。
- Int／Fix：型保存が VBA の意味論。Int(5)／Fix(5) は実 2（是正前 5）、Int(1.5) は実 5（一致）、Int(CByte(5)) は実 17。
- CVar(5)：実 2（Variant 包みの Integer、是正前 5）。CVar(CDate(...)) は実 7。

是正：同分岐に再帰的な解決（abs／int／fix／cvar は第1引数の由来を引く）を追加した。

### 新規欠陥 R3-VBAIJ-3：符号つきリテラルの境界（expressionType の単項マイナス）

-32768 → 是正前アプリ 3（Long）、実 2（Integer）。-2147483648 → 是正前 5（Double）、実 3（Long）。対照の -32769→3、-2147483649→5、32767→2、32768→3 は是正前から一致。原因は `expressionType` が単項マイナスを素通しし、正の境界値だけで分類していたこと。是正：数値リテラル直付けの単項マイナスは符号込みの値でリテラル分類する（他の消費先＝比較・Select Case 等は integer／long を数値として等価に扱うため影響なし。対象スイートで回帰なしを確認 §6）。

### 新規欠陥 R3-VBAIJ-4：Split／Filter の配列要素型の欠落

VarType(Split(...)) → 是正前 8204／"Variant()"、実 8200／"String()"。Filter も同じ。原因は `js/types/vba/functions-advanced.js` の hSplit／hFilter が宣言配列と違い `type` を持たない配列オブジェクトを返していたこと。是正：戻り配列（4箇所）に `type: "string"` を付けた。実 VBA の文字列配列では要素への代入も文字列化されるため、宣言配列と同じ `type` の付与が意味論として正確（是正後に `a = Split("x,y", ","): a(0) = 5` → a(0) は "5"／TypeName "String" になることを実測で確認。宣言した文字列配列の従来挙動とも一致）。

### 残余（修正しない。開示済み残余と同類）

- Choose／IIf：Variant セレクタで、選ばれる値のサブタイプは静的には決まらない。現行は由来不明として Double に倒れる（実測 Choose(1, 5, 6) → 5）。VarType 項目の caution が開示する「由来が分からない数値」の範囲として扱う。
- CLngLng：64bit VBA7 専用。アプリは 5 のまま（対象外の版差異）。
- Variant 変数の保持値（由来不明の数値→5）は第1試行で caution 開示済みの残余のまま。
- Timer／Rnd／Now／FileDateTime は実行時に決まる値で、VarType は正直に未確定を返す（A-14 の模型どおり。誤値ではない）。

caution 文言は変更していない：VarType／TypeName の caution は「リテラル・宣言した型・変換関数の結果**など**、値の由来が分かる場合は実 VBA どおり」と非網羅な列挙であり、今回の是正後も虚偽にならない。よって reference-r2.json の同期は不要（文面・分類の変更なし）。

## §2 課題2：doFit NaN 是正の保持と兄弟面 — 保持を確認

一次情報（CurveFitter.java v1.54p）を再取得して照合した：コンストラクタが NaN ペアを事前除去し（xData＋yData の NaN 判定）、`setWeights` は渡された生配列をそのまま保持し、`doRegression`／`calculateSumYandY2`／`getResidualsSqr` はすべて除去済み添字 `i` で `weights[i]` を引く（＝重みは点に追随せず、除去済み位置で生の重み配列を引く実物の癖）。アプリの `fitDoFit`／`fitPolyParams`／`fitRSquared` は同じ規約で実装されていることをコードリーディングで確認した。

識別プローブ（実測）：xs=(0,1,2,3)、ys=(1,NaN,4,7)、ws=(10,100,1,1)、doWeightedFit("Straight Line")。

- 実物規約（w=(10,100,1) を除去済み点へ）の手計算：offset=0.928401、slope=1.546539、rSquared=0.97676。
- 点追随規約（w=(10,1,1)）なら offset=0.977099、slope=1.854962。
- **アプリ出力：offset=0.9284、slope=1.5465、rSquared=0.9768 → 実物規約と一致。**

兄弟面：多項式（除去済み3点の完全補間 1／0.5／0.5、Fit.f(2)=4）、x 側 NaN（(0,1),(2,5) → offset 1／slope 2）、Fit.plot のデータ点数（除去済み 3 点を trace が表示）、Fit.p／Fit.rSquared／Fit.logResults は保存済み fit（除去済み合計）を読む一貫性を確認。全 NaN・除去後1点では係数が NaN になり trace にも NaN と正直に出る（具体値の捏造なし。実物も退化入力では NaN 係数になる）。

## §3 課題3：bare 呼び出し是正の兄弟面 — 保持を確認、観察1件

ImageJ のドットつき名前全数（基礎カタログ 83件・高度マージ 376件）について `N;`（bare）と `N();`（括弧形）の結果を機械比較した。差分は2件のみで、いずれも欠陥ではない：

- File.separator：bare は定義済み変数として評価される（正）。括弧形は実 ImageJ でも無効な形で、アプリは自名の未対応停止を返す（正直）。
- File.length：括弧形（唯一の有効な形）は高度ハンドラに正しく届く（arity 検査・値の未確定返しを確認）。bare 形はパーサの `.length`（配列長プロパティ）規則に吸われ「変数 File は、まだ値が代入されていません」というエラーで停止する。実 ImageJ でも引数必須関数の bare 形は無効なコードであり、素通り・値の捏造は起きていないため、課題の判定基準（素通り／未確定値の残り）では問題なし。文言の帰属が真因（引数不足）を指していない点は M-01 の観察として記録するに留める（修正はしない：`.length` 規則は配列長の正規の構文であり、File.length のためだけの例外は別の誤認を招く）。

VBA 側：両カタログの使用例・テンプレート全文を走査し、行全体がドットつき bare 名だけの文は 0 件（VBA の文法ではドットつき呼び出しは通常の文として処理され、第1試行の ImageJ パーサ固有の問題は存在しない）。File.separator 等の定義済み変数形は値として読めることを対照確認した。第1試行の回帰テスト（bare の自名停止・Fit.plot の bare 実行）も全通過。

## §4 課題4：GetAttr／SetAttr／Dir と未検証2件 — 現行一致を確認

- 基礎 caution 7件（StrConv／GetAttr／SetAttr／Dir／FormatDateTime／VarType／Weekday）＋高度 override の caution（VarType／Dir／GetAttr／SetAttr）＋高度 TypeName の caution を現行の挙動と全件突き合わせた。すべて一致：GetAttr の新規ファイル属性は vbArchive（32、実測 32→SetAttr 後に 1）、Dir の列挙はメモリ内模型・名前順、VarType／TypeName の caution は §1 の残余開示として正確。
- 未検証2件の理由文は現行ソースでも正確：getImageInfo（ij/plugin/ImageInfo.java 由来の生成手順は確定するが、インスタンス行・画面位置・倍率・画像 ID・EXIF 等の環境値が混入し確定できない）と Overlay.xor（Overlay.java→Roi.xor→ShapeRoi＋AWT Area.exclusiveOr＋trySimplify で、輪郭が AWT 幾何演算そのものに決まる）。両者とも呼び出し時に「未検証」として自名で停止することを実測した（getImageInfo は例文なし、Overlay.xor は選択の有無によらず未検証停止）。

## §5 課題5：全数突合の再実行 — 宣言／挙動の不一致は裁定済み集合のみ

第1試行と同じ方法（カタログ項目の使用例を実行し、宣言 status と挙動を突合）を新ビルドで再実行した。是正前後で分類は完全一致（§1 の修正による分類変動なし）。

| 集合 | 件数 | 結果 |
|---|---|---|
| VBA 基礎 | 338 | 対応項目の自名停止 0。未対応なのに完走 5件＝F6 系の裁定済み集合（StrConv／Dir／FormatDateTime／VarType／Weekday。caution が実行可能性を開示し分類は RG-668 の裁定で参照専用を維持）。GetAttr／SetAttr は例文がファイル不在エラー53 で停止（＝実行される側。caution と一致）。Workbook の 424 相当エラーは第1試行で caution と一致と裁定済み。その他の未対応項目はすべて構文・名前つきの正直な停止 |
| VBA 高度マージ | 539 | 対応項目の自名停止 0、未対応の完走 0（基礎の裁定済み集合は高度側で対応に上書きされ一致） |
| ImageJ 基礎 | 201 | 不一致は drawLine の例文が先行する setColor（未対応）で自名停止する1件のみ。drawLine 自体を直接呼べば自名停止することを実測（例文構成のアーティファクト。第1試行の高度側5件と同類） |
| ImageJ 高度マージ | 566 | 未対応の完走 0。第1試行のアーティファクト5件（Array.show／Plot.getFrameBounds／Plot.drawBoxes／Roi.setPolygonSplineAnchors／Roi.setPolylineSplineAnchors）は自己完結引数で全て自名停止を再確認。対応項目の例文が実行時エラーになる 147 件は、前提状態（選択・オーバーレイ・プロット・結果表）を欠く断片例文か未定義変数を使う断片で、エンジンは前提不足を正直にエラーとして返す（値を捏造しない）。前提を満たせば動くことを Array.concat で実測（なお newArray(3) は実 ImageJ でも長さ3のゼロ配列であり、concat の結果 (1,2,0,0,0) は正しい。検証側の思い違いを実測で棄却した記録として残す）。例文なし 55 件は実行突合の対象外（F-02 完全性は CATALOG レーンの担当） |

## §6 テスト実測（E-07）

- 新規回帰テスト `tests/conv-r3-vbaij.test.js`（8件）：§1 の是正4群（固定戻り型・ファイル模型・保存型・境界・Split／Filter）、§2 の Fit 識別ケース＋多項式＋x側 NaN、§3 の bare 保持。全通過。
- 第1試行の自レーン回帰（conv-r2-vba-f6／conv-r2-imagej-fit-bare）と合わせ 25 件全通過。
- 対象スイート（VBA／ImageJ／engine／types／audit／カタログ／ローダ／統合44 の 44 ファイル、2,668 件）を両 TZ で実行：
  - UTC：pass 2,666／fail 1／skip 1（既知 RG-684）。
  - Asia/Tokyo：pass 2,665／fail 2／skip 1。
  - fail はすべて「2000 パス上限」系のタイミング依存テスト（engine.test.js の "default maximum is exactly 2000 paths"、audit.test.js の "audit nested macro cross product reports the 2000 path cap"）。**未修正の土台 b0511d9 でも同一テストが同一署名で失敗することを対照実行で確認した**（engine は両 TZ 相当、audit は JST）。10 レーン並行実行による CPU 競合下で operations 予算が先に尽きる環境アーティファクトであり、本レーンの変更による回帰ではない。
- 追加の基盤ファイル（round2／round3／muse-fix-core／muse-fix-batch4-shared／lane-seam-fixes／muse-lane-a8-regressions、298 件、UTC）は全通過。
- 変更の影響範囲：`js/engine.js` は VBA 種別のモジュールからのみ import され、`js/types/vba/functions-advanced.js` は VBA 専用であることを import グラフで確認した。全スイート（8,279 件＋新規分）の両 TZ 実行は、並行レーンとの CPU 競合で2回とも進捗がほぼ止まったため本レーンでは完了できなかった。統合バッチ45 のゲートで再実行されたい（対象スイート＋土台対照の証拠は上記のとおり揃えてある）。

## §7 実行角度と対象外

実行：A-01（一次情報照合：VBA-Docs／MS-VBAL、CurveFitter.java v1.54p）、A-04（型変換テーブル：VarType／TypeName のサブタイプ表を由来の種類×関数の行列で再検証）、A-10／A-11（数値境界：リテラル境界・NaN 伝播）、A-14（非決定要素の一貫性：Timer／Rnd／Now の未確定、全 NaN フィットの NaN の正直さ）、A-16（日付関数の戻り型）、B-01／B-02（bare 形の受理して捨てる経路の全数検出）、B-06（字句境界：符号つきリテラル）、C-10（組み込み関数バッテリー：VarType 行列・Fit 系）、C-12（宣言と振る舞いのマトリクス：§5 の全数突合）、F-01（担当表面に限り：典型値・境界値・異常値・入れ子のケース分類で実施）、F-04（担当項目の caution／理由文の正確性）、E-07（テスト実測）、M-01（部分実施：File.length の bare エラー文言を観察として記録）。

対象外（理由）：A-03（実 VBA／ImageJ ランタイムが VM に無い。文書・Java ソース照合で代替し、その旨を明記）、A-02／A-05〜A-09／A-12／A-13／A-15／A-17／A-18／B-03〜B-05／B-07〜B-17／C-01〜C-09／C-11／C-13〜C-16／F-03／T-01／J-01／N-01／X-01（他レーンの担当表面。本レーンの変更は VBA／ImageJ の意味論表面に閉じる）、D 群（BROWSER-UI レーン）、E-01〜E-06／E-08〜E-11（STORAGE-DATA レーンおよび統合・配信工程。precache はレーン規律により再生成しない）、F-02（CATALOG-SWEEP レーン）。

## §8 変更ファイル

- `js/engine.js`：VarType／TypeName の固定戻り型表の拡張＋保存型の再帰解決＋FreeFile の id 規則（§1 R3-VBAIJ-1／2）、expressionType の符号つきリテラル分類（§1 R3-VBAIJ-3）。
- `js/types/vba/functions-advanced.js`：hSplit／hFilter の戻り配列に `type: "string"`（§1 R3-VBAIJ-4）。
- `tests/conv-r3-vbaij.test.js`：新規回帰テスト 8 件。
- `docs/audit/CONV-R3-VBAIJ.md`：本報告書。
- カタログ文面・分類の変更はないため reference-r2.json の同期は不要。precache は触っていない（統合時に再生成）。

## §9 未確認・残余

- 実 VBA ランタイムでの照合は不可能なため、§1 の実 VBA 値は VBA-Docs／MS-VBAL の文書値である（Sgn と FileAttr はページを直接取得して確認済み、その他は文書の型表記からの導出）。実 Excel 環境が使える場面があれば同じ行列での実測が望ましい。
- Choose／IIf／CLngLng と Variant 保持値の残余（§1）は、caution 開示済みの範囲として統合裁定に委ねる。
- File.length の bare 形のエラー文言（§3）は観察として記録。修正する場合は `.length` プロパティ規則との兼ね合いの検討が要るため、統合裁定に委ねる。
