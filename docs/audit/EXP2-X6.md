# EXP2-X6 報告書：拡張フェーズ2・ブロックX6（未検証の横断スイープ：Python 以外）

- 実施日：2026-11-20
- 土台：`repo-reffix` HEAD **ed2b80c**（修正バッチ36 統合済み）を `work/exp2-x6/` へコピーした自ツリーで作業。共有ファイル（台帳・PROGRESS.md・DEVELOPMENT.md・precache・状態ファイル）には一切触れていない。GitHub 書き込みなし。
- 対象：開始時に再実測した未検証 **42件**（全体 1,303 件のうち Python 1,261 件はブロックX1 の担当で本ブロックの対象外）。

## 結果サマリ

| 種別 | 開始時 | 終了時 | 決着（対応化） | 据え置き（理由を具体化） |
|---|---|---|---|---|
| JavaScript（ロケール依存） | 6 | **0** | 6 | 0 |
| ImageJ | 4 | **2** | 2 | 2 |
| PowerShell | 28 | **26** | 2 | 26 |
| Power Apps | 4 | **4** | 0 | 4 |
| **合計（本ブロック範囲）** | **42** | **32** | **10** | **32** |

全体の未検証は 1,303 → **1,293**（本ブロックで −10。Python 分 1,261 は不変）。

決着の内訳：JS 6件は裁定済みの「固定ロケール ja-JP＋項目内開示」規約で全件対応化。ImageJ は IJ.getFullVersion と Fit.plot を一次資料（公式ソース）で確定し実装。PowerShell は Get-Verb（コマンドレット未検証 14→13）と $PSCmdlet（自動変数未検証 14→13）を対応化。据え置き分は、いずれも「なぜ確定できないか」を項目ごとに具体化し、リファレンスの caution とエンジンの停止文に反映した（虚偽の確定はしていない）。

---

## 1. JavaScript（6 → 0）

### 裁定と裏付け方法
- 規約：固定ロケール **ja-JP**＋項目内開示（既存の TZ=Asia/Tokyo 規約と同型）。ja-JP 以外の明示ロケールは、実測で裏付けられる範囲のみ実装し、それ以外は名前付きで正直に停止する。
- 裏付け：実 Node **v24.22.1**（ICU **78.3**、Unicode 17.0、full-ICU）で ja-JP の実挙動を測定バッテリ（/tmp 作業領域に保存した measure1–11）で実測し、実装後に差分ハーネスで照合：数値・BigInt・配列・TypedArray・Object 系 **1,539/1,539 完全一致**、日付・localeCompare・ケース変換系 **2,472 件完全一致**（54件は意図した名前付き停止、115件の不一致は全て西暦999年のタイムスタンプ＝LMT 時代に起因し、E2 規約「歴史的オフセットは再現しない」の範囲外）。ホスト TZ 非依存も TZ=America/New_York でスポット確認した。

### 決着した6件（すべて supported へ）
対象は `js/types/javascript/reference-advanced.js` の6件：(1) toLocaleString 一括項目（%TypedArray%/Array/BigInt/Date/Number/Object の toLocaleString）、(2) Date.prototype.toLocaleDateString、(3) Date.prototype.toLocaleTimeString、(4) String.prototype.localeCompare、(5) String.prototype.toLocaleLowerCase、(6) String.prototype.toLocaleUpperCase。実装は `js/types/javascript/advanced-engine.js`（EXP2-X6 ブロック、約760行）。

実測で確定した主要な意味論：
- **数値の丸め**：ICU は最短往復10進表現（String(x)）を **halfExpand**（絶対値方向への切り上げ）で丸める。決定的ケース：1.005→"1.01"、2.675→"2.68"、0.5→"1"、2.5→"3"（half-even でも厳密二進丸めでもない）。パーセントは ×100 の二進演算ではなく10進の桁移動（最大有限数でも有限のまま）。-0→"-0"、NaN→"NaN"、±Infinity→"∞"/"-∞"。
- **通貨表**：36通貨（JPY USD EUR GBP CNY KRW AUD CAD CHF NZD SGD HKD TWD INR THB VND PHP IDR MYR KWD BHD OMR ISK CLP SEK NOK DKK PLN TRY ZAR BRL MXN RUB AED SAR）を桁数・記号・狭記号・名称まで実測して表化。表に無い通貨コードは名前付き停止。
- **日付**：既定は `y/M/d`＋`H:mm:ss`（時は無パディング）。dateStyle/timeStyle の各段階、要素指定の合成規則、era の扱い（既定を抑制しない）、曜日の合成規則をグリッド実測。**メソッド側の規則（ECMA-402）**：toLocaleDateString に timeStyle → TypeError、toLocaleTimeString に dateStyle → TypeError、スタイルと要素オプションの併用 → TypeError（ただし hour12/hourCycle は併用可で実際に効く）。時刻帯名は Asia/Tokyo の名称（JST／日本標準時）が **Unix エポック以降でのみ** 適用され、それ以前は GMT+9／GMT+09:00 にフォールバックする（実測）。対応する時刻帯は Asia/Tokyo（既定）と UTC のみ。
- **名前付き停止（正直な打ち切り）**：曜日だけ＋時刻側の組み合わせ（骨格依存で不安定なため）、year+day（month なし）等のフォールバックパターン、dayPeriod（hour なし）、fsd（second なし）、era（month/day のみ）など、実測で安定確定できない合成は名前を挙げて停止する。
- **localeCompare**：ASCII 英数字のみ対応（数字＜英字が主順位、大文字小文字は第3順位で小文字先行、numeric:true は数字列を値で比較）。[0-9A-Za-z] の範囲外（かな・漢字の照合は CLDR の読み表が必要）は名前付き停止。
- **toLocaleLowerCase/UpperCase**：ja-JP は Unicode 既定変換と同一（SpecialCasing.txt に ja の項目なし。İ／ß／Σ の語末形・かなで検証）であることを確認し、検証済みロケールでのみホスト変換へ委譲。'tr' 等の非 ja ロケールは名前付き停止。

### テスト
- 新規 `tests/exp2-x6-javascript.test.js`（12件 X6-JS1..JS12）。
- 既存ピンの是正：`tests/adv-b5-javascript.test.js`（localeCompare の失敗期待→成功、Date 文字列化、FIX2a JS-B5-05 の再記述）、`tests/adv-b5-catalog.test.js`（JS 状態ピン {supported: 322, unsupported: 161, unverified: 6} → {supported: 328, unsupported: 161}）、`tests/muse-lane-a5-exec.test.js` の A5-F6（toLocale* の停止期待を、ja-JP での実行結果＋非 ja ロケールの名前付き停止へ書き換え。全スイート初回実行で検出した唯一の失敗で、土台対照ではなく本ブロックの変更が原因と特定し是正した）。
- ゲート：上記＋`tests/conv-r1-javascript.test.js` で **83/83 pass**（TZ=Asia/Tokyo）。

---

## 2. ImageJ（4 → 2）

### 一次資料
公式リポジトリ **imagej/ImageJ**（raw.githubusercontent.com）から 2026-11-20 に取得：CurveFitter.java、Fitter.java、IJ.java、ImageJ.java（master およびタグ **v1.54p**）、Functions.java、ImageInfo.java、Overlay.java、Roi.java、ShapeRoi.java。

### 決着した2件
- **IJ.getFullVersion → "1.54p99"**（supported）。IJ.java の `getFullVersion()`：build = ImageJ.BUILD、空なら "99"、1文字なら 0 埋めし、VERSION+build を返す。タグ v1.54p では VERSION = "1.54p"、BUILD = "" → "1.54p99"。`js/types/imagej/engine-advanced-pure.js` にハンドラを実装し、リファレンスを開示付き caution で supported へ。
- **Fit.plot → 実装**（supported）。意味論は Fitter.java（`Fitter.plot` = `cf.getPlot(100)`＋表示）と CurveFitter.java の `getPlot(int points)` から確定：点数は 100 から始め、x.length 未満なら引き上げ、1000 で頭打ち。px は inc=(xmax−xmin)/(npoints−1) の逐次加算で構築し各点 (float) 化、py[i] は float 化した px における (float) f(params, px[i])。軸範囲：x はデータ [xmin, xmax]、ymin = max(yminData − dataRange, min(yminData, pyMin))、ymax = min(ymaxData + dataRange, max(ymaxData, pyMax))。データセット0＝フィット曲線（線、ラベル "fit"）、1＝データ点（CIRCLE、ラベル "data"）、フレーム 600×350、タイトル = getFormula()、軸ラベル "X"/"Y"、凡例は (0.02, 0.1) に getName()＋getFormula()＋各パラメータ `"<a,b,…> = " + IJ.d2s(p, 5, 9)` ＋ `"R^2 = " + IJ.d2s(getRSquared(), 4)`。IJ.d2s の桁規則（df[k] は小数 k 桁固定、df[0] のみ HALF_UP・他は HALF_EVEN、Float.MAX_VALUE→"3.4e38" 等）も同ソースで確認。実装上の注意：プロット対象のデータ配列は CurveFitter コンストラクタが NaN ペアを除去したものであるため、`engine-advanced-state.js` の fitDoFit に除去済みコピーの保持を追加した（回帰計算自体は不変更）。凡例文字列はモデルでは表示専用情報のため、観測可能な部分（点列・範囲・ラベル・タイトル）を厳密に再現し、凡例の数値書式は同ソースの規則に沿う近似である旨を caution に開示した。

### 据え置き2件（理由を具体化）
- **getImageInfo**：ImageInfo.java を全文確認。出力には ImageJ インスタンスのヘッダ行（Java バージョン＋ヒープ使用量、IJ.getInstance().getInfo() 由来）、"Screen location"、キャンバスの Magnification/ScaleToFit 行、セッションで割り当てられる画像 ID、"Macro is running" 行、任意の "Info" プロパティ／DICOM 要約／EXIF ブロックが含まれ、いずれもモデルでは再現不能。リファレンス caution とエンジン停止文をこの具体的内容に書き換えた。
- **Overlay.xor**：Functions.java → `imp.setRoi(Roi.xor(overlay.toArray(indexes)))`、Roi.java の `Roi.xor(Roi[])` は各 ROI を ShapeRoi 化し `java.awt.geom.Area.exclusiveOr` を適用後 `trySimplify()` する。結果の輪郭は AWT Area の幾何（曲線の平坦化を含む）に依存し、モデルの点列 ROI 表現では再現不能。同様に文面を具体化した。

### テスト
- 新規 `tests/exp2-x6-imagej.test.js`（8件 X6-IJ1..IJ8）。ピンは `tests/lane-a3-ijb.test.js`、`tests/adv-b3-imagej-pure.test.js` を格上げ注記付きで更新。
- ゲート：上記＋`tests/adv-b3-imagej-state.test.js` で **193/193 pass**（TZ=Asia/Tokyo）。

### 付随観察（本ブロックでは修正しない）
アプリ側 fitDoFit の回帰計算は生の xs/ys を使う（fitNumArr は NaN を素通しする）が、実 CurveFitter は回帰前に NaN ペアを除去する。NaN を含むデータでの doFit は実 ImageJ と乖離しうる。収束ラウンドでの欠陥候補として記録する。

---

## 3. PowerShell（28 → 26）

前提の開示：この環境には **pwsh/powershell の実バイナリが無い**（2026-11-20 に確認）。確定は Microsoft Learn と PowerShell 公式ソース（PowerShell/PowerShell、タグ **v7.4.6**）に基づく。

### 決着した2件
- **Get-Verb → 実装**（コマンドレット未検証 14→13）。Learn の Get-Verb ページ自体が「一覧は完全でない場合がある」と明記するため、確定は**ソース**に基づく。GetVerbCommand.cs（v7.4.6）：動詞型を **VerbsCommon, VerbsCommunications, VerbsData, VerbsDiagnostic, VerbsLifecycle, VerbsOther, VerbsSecurity** の順に走査し、リテラルフィールドを宣言順に反射する。-Verb はワイルドカード（大文字小文字を区別しない）、-Group は7グループ名の ValidateSet。VerbInfo = {Verb, AliasPrefix（VerbAliasPrefixes 表）, Group（型名から "Verbs" を除いたもの）, Description（resx 由来）}。**全100動詞**：Common 34（Add, Clear, Close, Copy, Enter, Exit, Find, Format, Get, Hide, Join, Lock, Move, New, Open, Optimize, **Push, Pop** ← 宣言順でありアルファベット順ではない, Redo, Remove, Rename, Reset, Resize, Search, Select, Set, Show, Skip, Split, Step, Switch, Undo, Unlock, Watch)、Communications 6、Data 24、Diagnostic 7、Lifecycle 22、Other 1（Use）、Security 6。実装は `js/types/powershell/engine-advanced-cmdlets.js` の EXP2-X6 ブロック（動詞表＋ワイルドカード照合＋ValidateSet 検証は基礎の流儀に合わせた）。パイプライン入力の束縛（スカラーは値で -Verb、オブジェクト／ハッシュテーブルはプロパティ名で Verb/Group、$null は束縛なし、どちらのプロパティも無いオブジェクトは名前付き未検証停止、配列要素は1段平坦化）も実装した。レジストリは CMDLETS 全250 = **run 60 / unsupported 177 / unverified 13**。
- **$PSCmdlet → supported（分割確定）**。パーサは [CmdletBinding()] 属性を読んで捨てるため、モデルでは高度な関数と通常の関数を区別できない。フレームの仕組み上、関数本体内では `s.ps.calls.length > 0`、トップレベルでは 0。規則：calls.length === 0 → **$null**、> 0 → 理由を具体化した未知のまま（$foreach／$switch の分割先例と同型）。`js/types/powershell/engine-advanced-vars.js` に実装（AUTOVARS のキー数 35 は不変）。

### 据え置き26件（理由の所在）
- **Get-ExperimentalFeature**：EngineExperimentalFeatures（7.4.6 では6件：PSCommandNotFoundSuggestion, PSSubsystemPluginModel, PSLoadAssemblyFromNativeCode, PSModuleAutoLoadSkipOfflineFiles, PSFeedbackProvider, PSCommandWithArgs）を列挙するだけでなく、モジュールパス配下のモジュールマニフェストを走査するため環境依存。モデルの仮想 FS は利用者が書けるため閉世界を仮定できない。エンジン文とリファレンス文を整合させ、登録パラメータの誤り（`["name","listavailable"]` → `["name"]`）も是正した。
- **自動変数13件**（$$, $^, $Error, $ExecutionContext, $Host, $input, $MyInvocation, $PID, $PROFILE, $PSCulture, $PSUICulture, $PSHOME, $StackTrace）：Learn の about_Automatic_Variables（powershell-7.4 ビュー）を全文確認済み。対話行履歴・ホスト・実行環境に依存するものは従来の未知理由が既に具体的で、そのまま据え置いた。個別の注記：$input は関数内での値が基礎エンジンで確定している旨を開示（列挙子・スクリプトブロック文脈は確定不能）。$MyInvocation は基礎が MyCommand.Name のみを設定している旨を開示（基礎オブジェクトの拡張は X6 の範囲外）。**$PSCulture/$PSUICulture への JS の ja-JP 裁定の拡張は検討のうえ不採用**（PowerShell のカルチャはホスト／OS 由来であり、JS ロケール規約の射程外）。
- **コマンドレット12件**（Get-Help, Get-Module, Get-PSSubsystem, Out-Default, Out-Host, Get-FormatData, Get-TypeData, Get-Member, Export-Clixml, Import-Clixml, ConvertFrom-Markdown, ConvertTo-Xml）：従来の未検証理由が既に具体的（ヘルプ／モジュール／書式データ等の環境・ホスト依存）で、変更なし。

### テスト
- 新規 `tests/exp2-x6-powershell.test.js`（10件 X6-PS1..PS10）。
- ピン更新：`tests/adv-b3-powershell.test.js`（{run: 59→60, unverified: 14→13}、$PSCmdlet を未検証自動変数リストから除去）、`tests/lane-a3-psb.test.js`（レジストリピン {60, 177, 13}、Get-Verb と $PSCmdlet を caution 照合ケースから除去）。いずれも EXP2-X6 注記付き。
- ゲート：上記＋`tests/lane-a3-psa.test.js`、`tests/adv-b3-ps-operators.test.js` で **101/101 pass**（TZ=Asia/Tokyo）。

---

## 4. Power Apps（4 → 4、理由を具体化）

### 一次資料（Microsoft Learn、2026-11-20 取得）
- `function-astype-istype`（AsType/IsType）：2形の構文、レコード参照が Blank のとき IsType→false／AsType→blank、Pac CLI REPL の Dynamic 変換例。
- `function-type`（RecordOf/Type）：「RecordOf は Type 関数の中でだけ使える」「RecordOf の引数は型指定ではなく事前に定義されたテーブル型の名前」「Type 関数とそれが返す型値は ParseJSON の第2引数のような特定の場所でだけ使える」「Canvas では App.Formulas の名前付き定義で使える」。
- `function-parsejson`：型変換規則（型にあって JSON に無い列→Blank、JSON にあって型に無い列→無視、両方にある列は強制可能でなければならない）は **ParseJSON の第2引数**の規則として文書化されている。

### 裁定：4件とも unverified のまま（状態変更なし）
- **AsType**：(1) レコード参照の形は Dataverse のデータソースと多態ルックアップが前提で、モデルには無い。(2) Dynamic 値の形は Type 関数の型値を必要とし、変換規則は ParseJSON 第2引数の規則としてのみ文書化されているが、モデルの ParseJSON は型引数を取らず（arity 1）、Dynamic という値種も無い（ParseJSON は通常のレコードを返す）。よってキャスト成否を確定できない。
- **IsType**：前提の不在は AsType と同じ。さらに Dynamic 形の**適合の判定基準**（強制変換できれば真か、余分／不足列がある場合の真偽）は両ページのどこにも定義がなく、確定できるのは Blank レコード参照→false の規則と REPL 成功例1件のみ。
- **RecordOf**：Learn が「Type 関数の中でだけ」「引数は定義済み型の名前」と明記する App.Formulas の名前付き型定義（:=）が前提で、モデルには存在しない。
- **Type**：型値それ自体に観測可能な値は無く、使用箇所（ParseJSON 第2引数、AsType/IsType、App.Formulas）がいずれもモデルに存在しない。

4件のリファレンス caution を上記の具体化した理由に書き換えた。**RG-645**（Blank() の等式・暗黙変換）は今回の一次資料では決着がつかないため、従来どおり動かしていない。

### 採用しなかった案
実行時の停止メッセージを項目別の具体文にする案（専用の停止ハンドラ登録）は、B2 ブロックの構造不変条件「未対応／未検証にはハンドラが無く、基礎の default で名前を挙げて停止する」（`tests/adv-b2-powerapps.test.js` (a)）と衝突するため採用しなかった。停止挙動（名前を挙げて停止）は開始時から不変で、理由の具体化はリファレンス caution と本報告書に集約した。

### テスト
- 新規 `tests/exp2-x6-powerapps.test.js`（3件 X6-PA1..PA3：caution の具体化、ハンドラ不在と名前付き停止、前提不在の裏付け）。
- ゲート：上記＋`tests/adv-b2-powerapps.test.js` で **61/61 pass**（TZ=Asia/Tokyo）。

---

## 5. ゲート結果

種別別の対象ゲート（いずれも TZ=Asia/Tokyo）：

| ゲート | 結果 |
|---|---|
| ImageJ 系（新規＋lane-a3-ijb＋adv-b3-imagej-pure/state） | 193/193 pass |
| PowerShell 系（新規＋adv-b3-powershell＋lane-a3-psa/psb＋adv-b3-ps-operators） | 101/101 pass |
| JavaScript 系（新規＋adv-b5-javascript＋adv-b5-catalog＋conv-r1-javascript） | 83/83 pass |
| Power Apps 系（新規＋adv-b2-powerapps） | 61/61 pass |
| 全スイート `npm test`（TZ=Asia/Tokyo）1回目 | 7,893件：7,891 pass／1 fail／1 skipped。唯一の fail は A5-F6（本ブロックの JS 対応化で旧い停止期待が陳腐化したもの。本ブロック起因と特定しピンを是正）。skipped は棚卸しファイル不在による環境条件スキップ（adv-b4 VBA、従来どおり） |
| 全スイート `npm test`（TZ=Asia/Tokyo）2回目（A5-F6 是正後） | 7,893件：7,890 pass／2 fail／1 skipped。2件ともパス数上限のタイミング系（`tests/cmd.test.js` の path cap と `tests/powershell.test.js` の path explosion、いずれも約10.0秒＝エンジンの時間予算で打ち切られていた）。土台対照による裁定：両ファイルは自ツリー単独実行（cmd 41/41）・自ツリー同時実行の再実行（145/145）・土台ツリー（repo-reffix）同時実行（145/145）のすべてで合格したため、負荷起因の環境失敗であり本ブロックの変更とは無関係と裁定する。A5-F6 は2回目で合格 |

## 6. 変更ファイル

- JavaScript：`js/types/javascript/advanced-engine.js`、`js/types/javascript/reference-advanced.js`、`tests/exp2-x6-javascript.test.js`（新規）、`tests/adv-b5-javascript.test.js`、`tests/adv-b5-catalog.test.js`、`tests/muse-lane-a5-exec.test.js`
- ImageJ：`js/types/imagej/engine-advanced-pure.js`、`js/types/imagej/engine-advanced-state.js`、`js/types/imagej/reference-advanced.js`、`tests/exp2-x6-imagej.test.js`（新規）、`tests/lane-a3-ijb.test.js`、`tests/adv-b3-imagej-pure.test.js`
- PowerShell：`js/types/powershell/engine-advanced-cmdlets.js`、`js/types/powershell/engine-advanced-vars.js`、`js/types/powershell/reference-advanced.js`、`tests/exp2-x6-powershell.test.js`（新規）、`tests/adv-b3-powershell.test.js`、`tests/lane-a3-psb.test.js`
- Power Apps：`js/types/powerapps/reference-advanced.js`、`tests/exp2-x6-powerapps.test.js`（新規）
- 本報告書：`docs/audit/EXP2-X6.md`

コミット：本報告書を含む全変更を自ツリー（work/exp2-x6）に1コミット（著者 r22fix <fix@local>）。
