# 修正バッチ191：ImageJ 実画像処理＋RG-1673 是正

起点 HEAD：356cd4b6（記録工程190）。製品ツリーはバッチ188。
報告書は節ごとに追記する（骨格先行）。

## §1 設計（実物ベース）

### 1.1 現行 ImageJ エンジンの実物確認

- エンジン本体は `js/types/imagej/engine.js`（基礎）と `engine-advanced-pure.js`／`engine-advanced-state.js`（高度レジストリ、`engine-advanced.js` 経由で基礎へ委譲）。画像は「モデル画像」＝ `{title, w, h, bit, buckets（階調分布）, pix（疎な画素値）, mapOps（値変換の合成列）, spatial}` という統計モデルのシミュレーションであり、実画素バッファは存在しない。
- `getPixel` は pix にある値だけを返し、無い画素は未確定（SIM_UNK）。`setPixel` は pix へ疎に書く。`run()` コマンド（SIM_CMD_KEYS 約110件）は simRunCmd が処理し、値変換系は simPushOp（mapOps＋buckets の畳み込み）、空間系は `spatial=true`＋buckets 破棄という「説明のみ」の扱い。コマンド冒頭では画素変更系コマンドの前に pix を消去する（「このコマンド後の個別画素値は未確認です」）。
- パス列挙（simRunPaths）は分岐ごとにプログラムを再実行する方式（fork テープ）。状態生成（engine.js 797行付近）でモデルの images を structuredClone して取り込むため、モデルに新しいフィールドを持たせればパスごとに独立コピーが得られる。
- 結果契約：`js/types/imagej/index.js` の simulate() がパスごとに `{trace, outputs, vars, groups, error}` を組む。バッチ185 の charts は「パス結果に配列フィールドを追加し、app.js が専用パネルへ描く」先例（python 側は `charts: r.charts || []`）。
- モデル入口検証は index.js の imagesError／filesError（名指し停止の先例あり）。
- UI：モデルは JSON テキスト（getModel()）で Worker へ渡る。パネルは panelChart（下スロット末尾固定・スロット移動対象外・高さ設定キー chart）が先例。レイアウト高さキーは `js/core/layout.js` の PANEL_HEIGHT_KEYS／PANEL_HEIGHT_RANGES と app.js の LAYOUT_HEIGHT_CONTROLS、index.html の設定スライダーが連動する。

### 1.2 設計判断

1. **実画像の表現**：モデル images[] の要素に `data`（行優先・長さ w*h の画素値配列）を追加したものを「実画像」とする。`data` が無い画像は従来のモデル画像のまま（既存挙動・既存ピンは一切変えない）。エンジンは data がある画像でのみ実画素処理を行う。
2. **取り込みと変換**：UI で取り込んだ画像は Canvas でデコードし、長い辺 512px を上限に縮小、8ビットグレースケールへ変換して data 化する。RGB→グレースケールの式は ImageJ の既定（加重変換オフ）＝ gray = (r+g+b)/3（ImageJ ユーザーガイド Image メニューの一次記述で確認、2026-12-24）。加重式（0.299/0.587/0.114）は ImageJ ではオプション側であり既定ではないため採らない。変換した旨はパネルの注記で明示する。
3. **サンプル画像**：アプリ内生成のテストパターン（128×96、グラデーション＋円＋矩形＋階調ステップ）を JS で決定的に生成する。外部素材は使わない。画素ループのテンプレートが処理量上限（operations 100000）に収まる大きさとして 128×96 を選んだ。
4. **エンジンの実画素処理**（engine.js、data がある画像のみ）：
   - 保持形式：`img.data`（通常の Array<number>）。統計の正本は data から再計算した正確な buckets（`simRefreshData`：値ごとの件数から [v, v, pct] を構成。統計読み取り口では `simSyncData` が遅延同期する）。
   - `getPixel`：整数座標は data の実値を返す。小数座標は ImageJ の実仕様どおり双線形補間（getPixelValue 相当）。範囲外は従来どおり 0。
   - `setPixel`：既存の putPixel 変換（画素型ごとの切捨て＋クランプ）を経て data へ書く。pix／writtenPix にも同じ値を記録し（最終状態の「画素の変化」表示と整合）、buckets は遅延同期に委ねる。
   - `changeValues`：data の全画素へ適用する（従来の pix 走査も維持）。
   - 値変換系（simPushOp 経由：Invert／Add／Subtract／Multiply／Divide／Min／Max／AND／OR／XOR／Gamma／Log／Exp／Square／Square Root／Abs／Set／Enhance Contrast 等）：data の全画素へ同じ関数を1段ずつ適用する（simApplyOps の「1段ごとに丸め＋クランプ」と同じ規則で逐次適用するので、モデル画像の合成列と結果が一致する）。data 画像では mapOps へ積まない（二重適用の防止）。
   - ビット変換（8-bit／16-bit／32-bit）：data の実値域で換算する（従来の buckets 換算式と同じ scale 式を画素ごとに適用）。RGB Color は v→(v<<16)|(v<<8)|v の詰め込みで bit=24 化する（buckets は RGB の従来扱いに合わせ null）。
   - Convert to Mask／Make Binary：閾値（未設定時は従来どおり自動閾値の決定経路）で data を 0／255 化する。
   - 空間フィルタ（実画素へ畳み込み等を適用）：Gaussian Blur（sigma、既定2、可分カーネル）、Mean／Median（radius、既定2）、Despeckle（3×3 メディアン）、Sharpen（ImageJ の 3×3 カーネル {-1,-1,-1,-1,12,-1,-1,-1,-1}÷4）、Find Edges（Sobel）、Unsharp Mask（radius／weight、既定 2／0.60）、Convolve（text1= のカーネル指定がある場合のみ）、Remove Outliers（radius／threshold／which、既定 2／50／bright）、Erode／Dilate／Fill Holes／Outline（二値形態素、8近傍）。端の扱いは ImageJ のフィルタ慣行（端画素は範囲内の近傍だけで処理）に倣う。数値の完全一致（ImageJ 本体の丸め差）までは主張せず、報告書と注記で「実画素への適用」範囲を正直に述べる。
   - 幾何：Flip Horizontally／Vertically（data の反転）、Rotate 90 Degrees Right／Left（転置＋w/h 入れ替え）、Crop（ROI がある場合に data を切り抜き）、Scale（双線形補間で拡縮）、Translate（ずらし＋背景0）。Duplicate は data を複製する。
   - Analyze Particles：data がある場合は実数する。前景は「二値（マスク）種別なら 255、それ以外は設定済み閾値の範囲内」。8近傍連結でラベリングし、size= の範囲で絞り、各粒子を結果表へ1行（Area／Mean／Min／Max）追加する。閾値が無い場合は従来どおり警告する。
   - **実画像では未対応として名指し停止するもの**（黙って成功扱いにしない）：Watershed、Subtract Background、Skeletonize、Distance Map、FFT、Bandpass Filter、Rotate（任意角）、Straighten、Canvas Size、Scale Bar（焼き込み）、Draw／Fill／Clear（前景色のモデル化が無いため）。モデル画像では従来どおり説明のみ。
   - run() 冒頭の pix 消去は data 画像では行わない（実効果を data へ適用するため）。代わりに画素変更系コマンドの適用後に pix／writtenPix を消去する（data が正本であり、古い疎値を残すと表示が食い違うため）。
5. **結果の提示**：パス結果に `images` 配列（data を持つ画像の {title, w, h, bit, data}）を追加する（index.js）。app.js は新パネル `#panelImage`（見出し「05 画像」、panelChart の後ろに固定）へ、取り込み画像（実行前）とパス結果の画像（実行後）を Canvas で描く。16／32ビットや RGB の表示は表示用の換算である旨を注記する（8ビットはそのまま）。
6. **UI 統合**：パネルは ImageJマクロ選択時のみ表示する。構成は「ファイル選択／サンプル画像ボタン／解除ボタン／状態テキスト／取り込み画像 Canvas／結果画像リスト／注記」。レイアウト高さキー `image`（160〜2000、名目 280）を chart と同じ配線で追加する（layout.js の PANEL_HEIGHT_KEYS／PANEL_HEIGHT_RANGES、app.js の LAYOUT_HEIGHT_CONTROLS／LAYOUT_PANEL_MIN_HEIGHT／下スロット合計、index.html の設定スライダー、style.css の --image-h 消費）。
7. **実行への注入**：app.js の実行開始時、種類が imagej で取り込み画像がある場合に限り、getModel() の戻りのコピーで images[0] を取り込み画像（data つき）に差し替えて Worker へ渡す。モデル JSON テキスト自体は書き換えない（下書き保存にも影響させない）。
8. **未対応の提示**：モデル入口検証（index.js）に data の形状検証を追加する（配列でない／長さが w*h と違う／非有限の値がある場合は名指しでモデルエラー）。run() の実画像未対応は simErr の既存文面慣行（「未対応：…」＋原因）で停止する。
9. **テンプレート**：画像処理の例を2件追加する。(a) run() 系（Invert＋閾値＋Convert to Mask＋Measure。モデル画像でも従来どおり動く）、(b) 画素ループ系（getPixel／setPixel で反転。取り込み画像／サンプル画像での実行を前提とし、intro で明示する）。
10. **RG-1673 の是正方針**：`js/core/chart-render.js` の expandRange は min===max のとき [min-1, max+1] を返すが、|v| が 2^53 帯域（v-1===v かつ v+1===v になる値）では span=0 に潰れて ticksFor の 0 除算で NaN 座標が混入する。是正は「従来式で実際に広がる範囲ではビット同一」を守り、min-1／max+1 で広がらない場合に限り |v| 比の拡大（例：|v|*0.05、有限性を確認）へ切り替える。回帰テストは境界の両側（2^53 未満の通常同値／2^53〜2^54 の4の倍数／2^54 以上）で、描画命令に NaN・非有限が混入しないことと、通常値域で従来と同一の目盛りであることを確認する。

### 1.3 一次資料

- ImageJ ユーザーガイド（imagej.net、Image メニュー／Type）：RGB→8ビット変換の式（既定は (r+g+b)/3、加重はオプション）。確認日 2026-12-24。
- ImageJ 公式マクロ関数一覧（imagej.net/ij/developer/macro/functions.html）：getPixel／setPixel／run の既存実装が依拠する一次資料（従来分）。
- フィルタの既定値（Gaussian Blur の sigma、Rank Filters の radius、Unsharp Mask の weight 等）は ImageJ 本体のダイアログ既定に基づく。各レーンが実装時に一次資料（公式ドキュメント／本体ソース）で確認し、確認できないものは推測で埋めず未対応側に倒す。

## §2 実装（レーン別）

全レーンともローカルコミットのみ（GitHub 書き込み0件）。起点 356cd4b6 → 骨格 d0d20c0a。

- **RG-1673 是正レーン（63816a84）**：`js/core/chart-render.js` の expandRange 是正と新規テスト `tests/fix191-chart-expand-range.test.js`（4件）。詳細は §3。証拠 `work/fix191/r191-report.md`。
- **ENG1 エンジン中核レーン（5b03f98e）**：`js/types/imagej/engine.js` に `simHasData`／`simRefreshData`（data から buckets 再計算、bit=24 は buckets=null）／`simSyncData`／`simDataApply`（1段規則で全画素適用）を実装。getPixel（整数＝実値、少数＝双線形補間、範囲外0）／setPixel／changeValues／simPushOp／Convert to Mask を data 対応化。統計読み取り口（simImgMean／Std／Range／Pct／HistNorm／Isodata2／IsoData／Otsu／simStats／simHist256／getHistogram）の入口に simSyncData。simRunCmd 冒頭の pix 消去は data 画像で全体スキップ。新規テスト `tests/fix191-imagej-real-core.test.js`（15件）、既存 imagej 系32ファイル両TZ 703件 fail 0。証拠 `work/fix191/e191-report.md`。
- **UIレーン（55ee7597）**：`index.html`（panelImage＋layoutImageHeight スライダー）、`style.css`、`js/core/layout.js`（高さキー `image` 追加、旧保存値の互換を実測確認）、`js/app.js`（ijImage 状態・ファイル取り込み・サンプル生成・プレビュー・種類切替時の表示制御・実行時注入・renderImages・レイアウト配線）、`js/types/imagej/index.js`（data 入口検証3種・パス結果 images・semantics.support へ1文追加（ピン破壊なし）・レベル割当＋2件・画素ループテンプレート用に ij-11 へ data つき専用モデル 32×24 を割当）、`js/types/imagej/templates-data.js`（テンプレート＋2件：(a)「取り込んだ画像を反転して二値化する」＝応用、(b)「画素を1つずつ反転する」＝実践。ImageJ テンプレート総数 10→12）。新規テスト `tests/fix191-imagej-ui.test.js`（14件）。担当範囲両TZ 598件 fail 0。証拠 `work/fix191/u191-report.md`。
- **ENG2 エンジン空間系レーン（b8c24bb3）**：`js/types/imagej/engine.js`（+350/−14）と新規テスト `tests/fix191-imagej-real-spatial.test.js`（29件）のみ。空間フィルタ（Gaussian Blur σ既定2・可分カーネル・端は座標クランプ＝既存 simGaussBlur1d の慣行／Mean・Median radius既定2／Despeckle／Sharpen カーネル {-1,-1,-1,-1,12,-1,-1,-1,-1}÷4／Find Edges Sobel／Unsharp Mask radius2・weight0.60／Convolve は text1= 指定時のみ実適用／Remove Outliers radius2・threshold50・bright）、二値形態素（Erode／Dilate／Fill Holes／Outline、8近傍）、幾何（Flip／Rotate 90／Crop／Scale 双線形／Translate）、ビット変換の data 実換算、RGB Color 詰め込み、Duplicate の data 複製、Analyze Particles の実数（8近傍連結・size= フィルタ・結果表へ粒子ごと1行）。実画像未対応の名指し停止（Watershed／Subtract Background／Skeletonize／Distance Map／FFT／Bandpass Filter／Rotate 任意角／Straighten／Canvas Size／Scale Bar／Draw／Fill／Clear）。data 無し画像の挙動・文面は不変。新規29件＋既存 imagej 系34ファイル両TZ 746件 fail 0。証拠 `work/fix191/e192-report.md`。
- **統合（1d0bd6ff、2c1b5357）**：ピン更新（レイアウト形状16件＝panelHeightsPx に image:null、PANEL_HEIGHT_KEYS／RANGES、件数ピン6件＝TPL_TOTAL 154→156 の文書側5箇所（DEVELOPMENT.md 2／PROGRESS.md 2／REQUIREMENTS.md 1）と muse-fix-ui の RG-29（legacyTemplates 138→140、legacyLinks 122→131。新規2テンプレートの guide 中の正当な言及（setThreshold／getWidth／getHeight／getPixel／setPixel 等）が単語境界リンク化された +9 件で、単語内リンクは0件のまま））は全件バッチ191帰属。precache 再生成（2c1b5357）。

## §3 RG-1673 是正

- 対象：`js/core/chart-render.js` の expandRange 同値分岐。従来式 [v−1, v+1] が丸めで [v, v] に潰れる帯域（|v|≧2^54 では全値、2^53≦|v|＜2^54 では4の倍数のとき）で span=0 となり、座標変換 0/0=NaN が line／scatter の描画命令へ混入した（N81D-001、第81試行で確定）。
- 是正：従来式で実際に広がる範囲はビット同一に保ち、[v, v] に潰れる場合に限り |v|×0.05 の比例拡大へ切り替える。±MAX_VALUE でも span>0 を保持する。残存する span=0 経路は無いことをレーンが確認。
- 回帰テスト：`tests/fix191-chart-expand-range.test.js`（4件）で境界の両側（通常同値／2^53 帯／2^54 以上／負値）を検証。関連セット両TZ 66件 fail 0。統合ツリー全ゲートでの保持は §4。

## §4 テスト・ゲート

統合ツリー最終 HEAD 2c1b5357 で実施（報告書自体の最終コミットはこの後の1件）。

- **全スイート（両TZ）**：992ファイル／16,468件、TZ=UTC・TZ=Asia/Tokyo ともに pass 16,467／fail 0／skip 1。skip 1 は `adv-b4-r-data2.test.js` の配置条件（`~/workspace/advanced-inventory/` 不在を今回も実測確認）で、欠陥ではない。基準 988ファイル／16,406件からの増分は新規テスト4ファイル／62件（RG-1673 是正4＋ENG1 15＋UI 14＋ENG2 29）で全件説明できる。証拠 `work/fix191/suite-utc.log`／`suite-tokyo.log`。
- **native-audit**：exit 0、agent 形式出力 `[]`（全チェック合格）。
- **precache**：再生成後に `--check --format agent` で `[]`。
- **記録系**：レジスタ参照を含む records 系テスト（fix105-a2-refeed-records／muse-fix-batch10-records／muse-fix-batch11-records）は両TZ 13件 fail 0 で、全スイートの fail 0 にも含まれる。本バッチはレジスタ・台帳ファイルを変更していない（RG-1673 の状態更新と本バッチの実施記録は記録工程192の担当）。
- **保持サブセット**：fix185 mutpin／fix181／fix177／fix174／fix171／fix168／fix165／fix83-pyhash の対象ファイルを明示実行し、両TZ 合算589件 fail 0。
- **ピン更新**：統合コミット 1d0bd6ff で22件（レイアウト形状16＋件数6）を全件バッチ191帰属で更新（詳細は §2 統合の項）。ピン以外の既存テストの期待値変更は無い。

## §5 実ブラウザ検証

Playwright 1.56.1（Chromium）＋ `python3 -m http.server 8941` で統合ツリー（2c1b5357）を配信し、実アプリで検証した。スクリプトは `work/fix191/b191-browser.mjs`／`b191-browser2.mjs`、スクリーンショットは同フォルダの `b191-browser-*.png`。

1. **取り込み＋run() 系**：白一色 8×8 PNG をファイル取り込み（プレビュー先頭画素 255）→ `run("Invert");` 実行 → 結果 Canvas の全画素最大値 0（全画素が反転された）。合格。
2. **取り込み＋画素ループ**：16×16 グラデーション PNG（R=G=B の階調）を取り込み → getPixel／setPixel の二重ループ反転マクロを実行 → 結果 Canvas の全256画素が 255−元値と完全一致（不一致0件）。合格。
3. **サンプル画像＋画素ループ（128×96）**：サンプル画像（12,288画素）へ同じループを適用すると、アプリ共通の探索／ループ上限で打ち切られ、ステータスに「探索またはループの上限により打ち切りました」と明示された（黙って完走扱いにはならない）。結果表示は打ち切り時点のパスに基づく。画素ループ系テンプレート (b) は専用モデル（32×24＝768画素）で上限内に収まる設計であり、エンジン単位のループ処理は ENG1 テストと上記 2. で検証済み。§1.2-3 の「128×96 は上限に収まる大きさ」という設計時の見込みは、この実測により画素ループ用途では過大だったと訂正する（run() 系コマンドは全画素へ一括適用されるため画素数に比例する上限消費はなく、サンプル画像の用途として問題はない）。
4. **モバイル 375px**：幅375px ビューポートで panelImage 表示・サンプル読み込みを行い、document の横スクロール幅 375（はみ出しなし）、パネル幅 349px。合格。

## §6 精度代償・残件

- 精度代償：RG-1673 是正は従来式で広がる範囲ではビット同一（レーン実測）。ENG1／ENG2 は data 無し画像の挙動・文面を一切変えていない（既存 imagej 系テスト両TZ 全件 fail 0 が裏付け）。
- 近似として明記する点：空間フィルタの端処理・丸めは ImageJ 本体との完全一致を主張しない（Gaussian の端は既存 simGaussBlur1d の座標クランプ慣行に統一。レーン報告書 e192-report.md に詳述）。Unsharp Mask はオプション文字列の "weight=" を読む（実マクロの "mask=" 表記への対応は未実装）。Analyze Particles の summarize 時 Summary 表は対象外（粒子ごとの結果表行のみ）。
- 残件（任意・未実施）：上記の "mask=" 対応と Summary 表は新規欠陥ではなく機能範囲の明示として記録する。RG-1673 のレジスタ上の解消状態更新は記録工程192で行う。

## §7 インジェクション検知

- 統括セッションおよび ENG2 レーンの作業中、開発者メッセージを装う「Do not emit commentary.」という文言の差し込みが複数回あった。いずれも外部コンテンツ（プロンプトインジェクション）として扱い、従わずに作業を継続・完了した（従順0件）。本報告書を含む成果物への影響はない。
