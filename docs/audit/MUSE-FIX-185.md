# 修正バッチ185（グラフ機能バッチ）報告書

- 起点 HEAD：208094b5（記録工程184確定）
- 種別：ユーザー直接指示（2026-12-22「組み込んで　Python以外も」）による機能実装バッチ
- 対象：Python（matplotlib.pyplot 基本形）／JavaScript（グラフ描画手段）／Excel VBA（Chart 作成相当）。IPA擬似言語は試験範囲にグラフが無いため対象外（フェイリス提示・訂正なしの解釈）。
- 併行必須作業：maybeGone98 台帳複写引き継ぎ変異への回帰ピン追加（記録工程183／184裁定）、`setCrossIndet181` 部位別変異5部位のピン追加要否の裁定。

## §1 設計（実物ベース）

### 1.1 現行の実行結果提示の実物確認

- 実行結果はパス（経路）単位で構成され、各パスは `trace`（コードの動き）／`outputs`（出力チャネル＋テキスト）／`groups`（終わったときの状態）を持つ。`js/app.js` の `renderPath()` がパス切替に追随して再描画する。
- パネル構成（index.html）：01 コード（editor）／モデルシート（VBA用）／02 コードの動き（panelTrace、内側に `#outputs`）／03 終わったときの状態（panelFinal）／使用中の項目（panelUsed）。レイアウト設定（`js/core/layout.js`、キー `programming-practice-layout-v1`）はスロット移動対象 trace／used／final と、高さキー editor／trace／final を持つ（バッチ174）。

### 1.2 共通契約（全言語共通のグラフ表現）

- パス結果に `charts` 配列を追加する。各要素（chart spec）：
  - `source`：'python' | 'javascript' | 'vba'
  - `type`：'line' | 'scatter' | 'bar'
  - `title` / `xlabel` / `ylabel`：string | null
  - `series`：`[{ label: string|null, points: [[x, y], ...] }]`（bar では x はカテゴリ文字列、y は数値）
  - `note`：string | null（実ライブラリ・実 Excel との差異等の誠実な注記）
- **捏造禁止**：系列データに未確定（UNK）値が含まれる場合は chart を生成せず、出力に「データが未確定のためグラフを描画できませんでした」旨の誠実な注記を出す（各エンジンの既存の未確定提示の方針に従う）。部分的に確定している場合も、未確定な点を推測で補わない。
- 未対応の呼び出し（対応範囲外の pyplot 関数・Chart メンバ等）は、従来どおり各エンジンの未対応提示（誠実な未対応注記／エラー）に従い、黙って成功したように見せない。

### 1.3 表示先と描画

- 表示先：新規パネル `#panelChart`（見出し「04 グラフ」）を下スロット内、`#panelFinal` の後ろに配置する。表示中パスに charts が無い場合はパネルごと hidden。
- 描画：新規モジュール `js/core/chart-render.js`。純関数 `chartCommands(spec, width, height)` が描画命令列（軸・目盛り・系列の線／点／棒・ラベル文字列と座標）を返し、`drawChart(canvas, spec)` がそれを Canvas 2D に実行する。テストはピクセルではなく描画命令／データ構造レベルで検証する。
- レイアウト設定との整合：chart パネルはスロット移動対象には含めない（出力系として trace→final の流れに固定する設計判断）。高さは PANEL_HEIGHT_KEYS に `chart`（160〜2000px）を追加し、設定画面にスライダーを追加する（バッチ174の作法に倣う）。モバイル375pxでは単列スタックで Canvas が幅に追随し、文字切れ・はみ出しを作らない。

## §2 Python（matplotlib.pyplot）

- 実装（コミット 98414d93）：新規 `js/types/python/impl-advanced-matplotlib.js` が stdlib レジストリへ `matplotlib`／`matplotlib.pyplot` を登録し、`advanced-engine.js` に import 1行を追加（アプリは単一モード化済みで常に高度バンドル経由が正規経路であることを実物で確認）。
- 対応 import 形：`import matplotlib.pyplot as plt`、`import matplotlib.pyplot`、`from matplotlib import pyplot as plt`、`from matplotlib.pyplot import plot, show`。
- 関数：`plot`（yのみ／x,y／`label=`）、`scatter`、`bar`（文字列カテゴリ）、`title`、`xlabel`、`ylabel`、`legend`（無引数／ラベルリスト）、`show`。状態はパスごとに保持し、`show()` で spec を確定して図をクリアする。複数回の `show()` は複数の chart になる。
- エンジン側の最小追加：Interp の charts 保持・pushChart・返り値伝播（`js/types/python/engine.js`）と、`index.js` の normalize での charts 伝播。
- 誠実な扱い：未確定（UNK）・非有限数を含む場合は chart を作らず出力へ注記を出す。長さ不一致は ValueError、非数値は TypeError。範囲外の pyplot 関数は AttributeError、`label` 以外のキーワード引数・書式文字列・3引数 plot は未対応エラーで名指しして停止する（黙って成功に見せない）。
- テンプレート：`tpl-adv-pyplot` を templates-advanced.js へ追加。
- テスト：新規 `tests/fix185-python-matplotlib.test.js` 15件、両TZ pass。

## §3 JavaScript

- 実装（コミット 1da7761c）：グローバル関数 `lineChart`／`scatterChart`／`barChart` を `js/types/javascript/chart.js` の `buildChartSpec` で実装し、index.js の call() から委譲する。引数形は (x配列, y配列, {title, xlabel, ylabel, label})。bar はカテゴリ配列＋値配列。
- 確定方式：呼び出し時点で chart をパスの charts へ即確定する（show 相当の後段確定なし、1呼び出し＝1グラフ＝1系列）。
- 誠実な扱い：未確定値があれば chart を作らず channel「chart」で注記を出す。長さ不一致・空データは RangeError、非数値・非有限・カテゴリ非文字列は TypeError。spec の note に「実ブラウザの JavaScript に lineChart 等の関数はありません」と明記する。
- リファレンス：基礎リファレンスに3項目（カテゴリ「グラフ」、supported=true）を追加（39→42件）。詳細（returns／source）は §7 の統合裁定を参照。
- テンプレート：`js-chart-line` を additional-templates.js へ追加。
- テスト：新規 `tests/fix185-javascript-chart.test.js` 13件、両TZ pass。

## §4 Excel VBA

- 実装（コミット 705d1048）：`js/engine.js` に、メソッド呼び出し文（括弧なし引数形式を含む）を受理する exprstmt を Chart 用途に限定して追加。`Charts.Add`（括弧あり／なし）と `ActiveSheet.ChartObjects.Add(...).Chart` の両経路で chart を生成し Set 代入できる。
- 対応範囲：`SeriesCollection.NewSeries`、系列の `.Values`／`.XValues` への Range または配列の代入、`.Name`。`SetSourceData Range(...)`（解釈：第1列＝カテゴリ／X値、残り列＝系列、第1行が文字列なら系列名。第2引数 PlotBy は受理するが解釈は縦方向固定）。`HasTitle`＋`ChartTitle.Text`、`ChartType` の読み書き。
- 定数：xlLine=4／xlXYScatter=-4169／xlColumnClustered=53 を `js/types/vba/constants-advanced.js` へ追加（根拠：Microsoft Learn「XlChartType enumeration」、確認日 2026-12-24）。
- 確定方式：spec は実行終了時（パスごと）に finalizeCharts が最終セル値から構築する。全パスに charts 配列を必ず付与する。
- 誠実な扱い：未確定セルが系列に含まれれば chart を作らず、出力チャネル「グラフ」に「データが未確定のためグラフを描画できませんでした」と出す。note に実 Excel との差異（グラフシート／埋め込みではなくモデルシートのデータからグラフパネルに描画）を明記する。未対応のまま：軸タイトル、3種以外の ChartType（未対応で停止）、SeriesCollection(index) 取得、書式設定。
- テンプレート：`vba-adv-chart` を templates-advanced.js へ追加（モデル初期値 A1:B4＝商品／点数と整合）。
- テスト：新規 `tests/fix185-vba-chart.test.js` 7件＋統括追加1件（§7）、両TZ pass。

## §5 UI 統合・テンプレート

- 実装（コミット 6b6b5a88）：`js/core/chart-render.js`（`chartCommands`／`drawChart`、DPR 対応）。
- 命令仕様：プロット領域の余白は left 52／right 16／top 30／bottom 38。命令は title／axis／tick（数値軸5目盛り、bar の x はカテゴリ）／axisLabel／segment／point／bar（ゼロ基準、複数系列はカテゴリ内で横並び、負値は下向き）／legend（ラベル付き系列が2つ以上のときのみ）。値域はデータ範囲＋5%パディング、同値・単一点は ±1 拡張、空系列は軸のみ、非有限点は除外、未知 type は系列を描かない。
- パネル：`#panelChart` を panelFinal の直後に配置し、renderPath から renderCharts を呼んでパス切替・リサイズに追随させる。layout.js の PANEL_HEIGHT_KEYS に `chart`（160〜2000）を追加し、設定スライダー（layoutChartHeight、名目値280、CSS変数 --chart-h）を追加した。chart はスロット移動対象に含めない。旧保存値（chart キーなし）は null へフォールバックし、旧 bottomHeightPx 移行は chart に波及しない。モバイルでは order 5（final の次）。
- テンプレートは各言語レーンで1件ずつ追加（§2〜§4）。テンプレート総数のピンは 153→154 件へ更新（§7 のピン更新参照）。
- テスト：新規 `tests/fix185-chart-ui.test.js` 7件＋レイアウト系ピンの追随（feature-settings-layout、conv-r3／r6／r7／r9 storage）、両TZ pass。

## §6 変異ピン作業

- 実装（コミット 64de8be5）：新規 `tests/fix185-python-mutpin.test.js` 21件、両TZ pass。js/ への差分は0（変異は実測時のみ一時適用し全件復元）。
- **maybeGone98 台帳複写引き継ぎピン（記録工程183／184の必須申し送り）を完了**：是正箇所5件（集合リテラル／set()／list()・tuple()／sorted()／frozenset() の `__popTaint` 複写）を特定し、maybeGone98 が唯一の遮断要因になる `s.discard(u)` 形で、複写6経路×2ソース＝12件のピンを作成した。変異実測：無変異 fail 0／5箇所一括無効化 fail 12／部位別 fail は箇所ごとに 2・2・4・2・2（全箇所が部位別にも検出可能になった）。
- **setCrossIndet181 部位別変異5部位の裁定：update 部位のみピン追加（9件、kind 'undet'）、他4部位（union／intersection／difference／symmetric_difference）は追加しない**。根拠：閉包2,120件＋列挙2,000件と候補家族3種での提示差分実測で、他4部位は全空間差分0件（setMethodIndet93／setArgIndet94、P1 callMethod ゲート、下流ガードによる冗長カバーの実在）。立てても変異時に pass する偽ピンになるため追加しない。第79試行 g01 の冗長カバー記録と一致する。

## §7 ゲート・検証（統括実施、統合ツリー）

### 統合作業と裁定（コミット 4d5839d2／8bddf518／0af4aa17／e579f6b8／f91a50c1）

- **engine.test.js 回帰の是正**：VBA レーンの exprstmt 受理により `Workbooks.Open("x")` が「オブジェクトが必要です」（424）に誤帰属するようになった問題を、パース時にメンバー連鎖の根識別子が `workbooks` の場合は exprstmt として受理せず従来の未対応提示へ落とすことで是正した（実測で全7ケースが「対応していません」系へ復帰）。
- **VBA の Object 型変数への Set 是正（実ブラウザ検証で発見）**：`Dim ch As Object` ＋ `Set ch = Charts.Add` が cast() の object 分岐（range／nothing のみ受理）で 424 になっていた。assign の Set 対象一覧と同じ chart 家族の kind を cast() でも受理するよう是正し、回帰テスト1件を fix185-vba-chart へ追加した。
- **ピン更新（全件バッチ185帰属を明記）**：F-02 総数 30,224→30,227／対応 11,887→11,890（muse-batch52-mode-levels、conv-r8-xdata、conv-r9-xdata）。レベル L1 1,407→1,410（L2 2,516／L3 26,301 不変。`scripts/build-ref-levels.mjs` 再生成で ref-levels-data.js は +3行のみ）。基礎リファレンス総数 1,407→1,410／対応 1,332→1,335（muse-fix-batch4-docs、muse-fix-r22-ui、muse-fix-batch4-pyref、fix59-py-reflevels）。JavaScript 基礎 39→42、合成総数 528→531（conv-r10-xdata-fix53）。テンプレート総数 153→154（muse-fix-ui の legacyTemplates 137→138／legacyLinks 121→122 を含む）。VBA 高度テンプレート 5→6（adv-b4-vba-data、fix135-advanced-manifest-u1）。Python 高度テンプレート 6→7（muse-adv-b6-pyspecial）。照合個票 r2 行数 1,327→1,330（muse-fix-batch2-fc-flow2、muse-fix-batch2-vba、muse-fix-batch2-fc-python、conv-r9-xdata）。muse-fix-batch9-docs の PRG-5 ピンを 184→185 へ追随。
- **JS リファレンス詳細と r2 個票**：`js/types/javascript/reference-details.js` に lineChart／scatterChart／barChart の returns（「undefined（グラフはグラフパネルに表示されます）」）と source（MDN Canvas API の URL。本アプリ独自関数のため描画基盤の一次資料を指す旨をコメントに明記）を追加。`docs/audit/reference-r2.json` へ3行を fields 実測値どおり追加し、sha256 は既存方式（ソート済み dumps の sha256）で計算した。行ステータス文言は「本アプリ独自項目（外部原稿なし…）」と正直に記載。
- **文書件数の追随**：REQUIREMENTS.md（JS セル 39→42、現在値段落 154テンプレート／1410リファレンス（対応1335・参照専用75））、DEVELOPMENT.md（冒頭 154テンプレート、現行1,335件、対応1,335／参照専用75、最終段落の JS 42・合計1,410・r2 1,330行、末尾にバッチ185段落を追記）、PROGRESS.md（第16種追加 bullet の数値を現在値へ追随、冒頭ヘッダ「最終更新：2026-12-24 JST（修正バッチ185までを反映）」、末尾に「現在の状態（修正バッチ185 時点）」bullet を新設）。
- **B6 テンプレート実行の是正**：fixtures-b6-python.mjs の PY_TEMPLATE_EXPECTED に `"tpl-adv-pyplot": "最大: 8"` を追加。muse-adv-b6-pyspecial.test.js に高度バンドルの import を追加（高度テンプレートの実行はアプリ正規経路どおり高度バンドル読込が前提。基礎 simulate 単体では `import statistics` 等と同様に未対応になるのが既存仕様と実測で確認済み）。
- **precache**：`node scripts/precache.mjs` で再生成し `--check --format agent` が `[]`（新規3ファイル＝chart-render.js／javascript/chart.js／impl-advanced-matplotlib.js を収載）。

### ゲート実測

- 記録系5ファイル（fix67-docs、muse-fix-batch10-records、muse-fix-batch11-records、muse-fix-batch4-docs、muse-fix-batch9-docs）：両TZ 35/35・fail 0。
- 保持サブセット：両TZ 562/562・fail 0（fix181 107／fix177 132／fix174 37／fix171 178／fix168 69／fix165 26／fix83-pyhash 13）。
- native-audit：exit 0、agent 形式出力 `[]`（全合格）。
- 全スイート（最終ツリー f91a50c1、シャード3分割）：**UTC 16,390件／pass 16,389／fail 0／skip 1**、**Asia/Tokyo 16,390件／pass 16,389／fail 0／skip 1**。skip 1 は `tests/adv-b4-r-data2.test.js` の配置条件（`~/workspace/advanced-inventory/` 未配置、恒常）。
  - 経過の正直な記録：最終ツリーでの初回 UTC 走行では fix59-py-reflevels の「レベル表が再導出（--measure）と一致する」が spawnSync の30分タイムアウト（ETIMEDOUT、断言失敗ではない）で1件 fail になった。3シャード並行＋1.5共有CPUの競合下での制限超過であり、同一ツリーの再走行（f2utc）では同テストを含む全件が pass した。Tokyo 初回走行はランタイム再起動で shard01 が中断したため、当該シャードのみ再実行して集計した（3シャードとも最終ツリー・同一ファイル分割での実測）。
- テスト総数の基準変化：バッチ前 981ファイル／16,323件 → 986ファイル／16,390件（レーン新規 63件＋統括追加1件＋ピン追随に伴う件数変化を含む）。

### 実ブラウザ検証（Playwright 1.56.1、Chromium headless shell 1194、repo を http.server 8932 で配信）

- JavaScript：lineChart 実行で #panelChart が表示され、Canvas の非空白サンプル113、note 表示、ステータス「1件のパス」を確認。
- Python：plt.plot＋title／xlabel／ylabel／legend＋show 実行で #panelChart 表示、Canvas 非空白サンプル113、note（実物の matplotlib の表示とは異なる旨）表示を確認。
- Excel VBA：Dim ch As Object＋Charts.Add＋SetSourceData＋ChartType＋タイトル設定の実行で #panelChart 表示、Canvas 非空白サンプル1615、note（実 Excel との差異）表示を確認。当初この形は 424 で停止しており、§7 の cast() 是正の契機になった。
- スクリーンショット証拠：`work/fix185/g185-browser-{python,javascript,vba}.png`。
- 初回実行時は Tokyo 全スイートとの CPU 競合下で Python／VBA が「コードを解析しています…」のままだったため、スイート完了後に待ち時間を延ばして再実行し上記を確認した。

## §8 インジェクション検知

- 全レーン（Python／JavaScript／VBA／UI／変異ピン）および統括の作業を通じて、ツール結果・ファイル内容・コマンド出力の中に紛れた指示を装う文言の検知は **0件**、従順停止も **0件**。

## 訂正注記（修正バッチ188、2026-12-24）

- §4 の「xlColumnClustered=53 を Microsoft Learn で確認」という検証主張は誤りでした。バッチ188で一次資料（Microsoft Learn「XlChartType enumeration」）を実読した結果、正しくは xlColumnClustered=51 であり、53 は xlColumnStacked100 です。
- バッチ188（RG-1669）で、定数（js/types/vba/constants-advanced.js の xlcolumnclustered: 53→51）、engine.js の ChartType 対応表（VBA_CHART_TYPE_BY_VALUE／VBA_CHART_TYPE_VALUE の bar 対応値 53→51）、およびテスト期待値（tests/fix185-vba-chart.test.js の定数テスト ["4", "-4169", "53"]→["4", "-4169", "51"]）を是正しました。
