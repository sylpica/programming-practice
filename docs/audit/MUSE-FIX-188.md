# 修正バッチ188 報告書（RG-1669〜RG-1671：グラフ機能バッチ185の欠陥3件の修正）

- 起点 HEAD：412e0ffa（記録工程187）。製品ツリーはバッチ185。
- 対象：RG-1669（P2、N80D-001）／RG-1670（P3、N80D-002）／RG-1671（P3、N80D-003）。一次資料は第80試行報告書（MUSE-CONV-R81-AUDIT-80）§6・レジスタ RG-1669〜RG-1671。
- 証拠：`~/workspace/programming-practice-audit/work/fix188/`（レーン接頭辞 a＝VBA、c＝描画）。

## §1 一次資料照合と設計（統括が着手時に実測）

### 1.1 XlChartType 定数の一次資料実読（RG-1669）

Microsoft Learn「XlChartType enumeration (Excel)」（https://learn.microsoft.com/en-us/office/vba/api/excel.xlcharttype 、2026-12-24 実読）の値：

| 定数 | 一次資料の値 | 実装（修正前） | 判定 |
|---|---|---|---|
| xlLine | 4 | 4 | 一致 |
| xlXYScatter | -4169 | -4169 | 一致 |
| xlColumnClustered | **51** | 53 | **誤り（要是正）** |
| xlColumnStacked100 | 53 | （未収録） | 53 はこの定数の値 |

- 実装の ChartType 対応表は上記3種のみ（`js/types/vba/constants-advanced.js` の定数3件、`js/engine.js` の `VBA_CHART_TYPE_BY_VALUE`／`VBA_CHART_TYPE_VALUE`）。全カタログ列挙＝この3件であり、照合は全件完了した。他の誤りは無い。
- 53 は是正後は未対応値になる（xlColumnStacked100 は対応範囲外）。修正前は「正しい値 51 が未対応エラーで拒否され、誤った値 53 が受理される」反転があった。

### 1.2 折れ線／散布図の軸の一次資料（RG-1670）

Microsoft Support「Present your data in a scatter chart or a line chart」（2026-12-24 実読）：

- 散布図（XY）：「a scatter chart never displays categories on the horizontal axis」「always has two value axes」— X は数値でなければならない。文字列 X の散布図は実 Excel でもカテゴリ表示できない。
- 折れ線：水平軸はカテゴリ軸で、「only shows evenly spaced groupings (categories) of data」— 文字列カテゴリは等間隔に配置して描画される。

設計：
- xlLine＋文字列カテゴリ → カテゴリ軸として chart を生成する（spec の points は bar と同じく [カテゴリ文字列, y]。描画側でカテゴリ位置へ配置）。
- xlLine＋数値 X のみの系列 → 従来どおり数値軸のまま変えない（第80試行で監査済みの表面を動かさない）。文字列と数値が混在する系列はカテゴリ軸に寄せ、数値 X は表示文字列化する（実 Excel のカテゴリ軸の扱いに一致）。
- xlXYScatter＋文字列 X → chart は作らず、理由の正しい注記「X値が数値でないため散布図を描画できませんでした」を出す（「データが無い」への合流をやめる）。

### 1.3 目盛りオーバーフローの再現（RG-1671）

統括の再現スクリプト（`work/fix188/repro-1671.mjs`、現行ツリー実走）で確認：

- bar [−1e308, 1e308]：目盛り値に NaN／Infinity、ラベルに "NaN"／"Infinity"、目盛り座標に NaN が混入。
- line [−1e308, 1e308]：全目盛りが NaN（expandRange のパディングも Infinity 化）。
- scatter [0, 1.7e308]：目盛り値・ラベル・座標に NaN／Infinity が混入。
- 対照（値域 5／1e15／1e307、単独 4.49e307）は全件有限。

発生機構は3か所：(a) `ticksFor` の `(max-min)*i` が除算前にオーバーフロー（境界は値域 ≒4.49e307＝MAX_VALUE/4）、(b) `expandRange` の `pad=(max-min)*0.05` が Infinity になり範囲自体が非有限化、(c) 座標変換 `(v-min)/(max-min)` の分母が Infinity になり有限の目盛り値でも座標が NaN 化（v=max で Infinity/Infinity）。

設計：3か所とも「有限な値域では従来式とビット同一、値域が非有限化する場合だけ安全な代替式」を採る。
- ticksFor：span が有限なら従来式そのまま。非有限なら重み付き補間 `min*(1-t)+max*t`。
- expandRange：pad が非有限ならパディングを付けず [min, max] を返す。
- 座標変換：span が有限なら従来式。非有限なら半分同士の差で分数を計算する `(v/2-min/2)/(max/2-min/2)`。

### 1.4 RG-1670 の再現

統括の再現スクリプト（`work/fix188/repro-1670.mjs`、既定モデル A1:B4＝商品／点数）：
- xlLine＋SetSourceData → charts は空、注記は「グラフのデータが無いためグラフを描画できませんでした」（データは存在し実態と異なる）。
- xlColumnClustered → bar spec が正しく生成される（対照）。
- xlXYScatter → charts は空、同上の誤った注記。

## §2 RG-1669（VBA ChartType 定数 xlColumnClustered 53→51）

レーン a が実施し、統括が差分を全件確認した。**解消**（統合ツリーでの実測は §6／§7）。

1セットの実施内容：
- (a) `js/types/vba/constants-advanced.js`：`xlcolumnclustered: 53` → `51`。コメントに一次資料の実読による是正経緯（51＝xlColumnClustered／53＝xlColumnStacked100、本ファイルの ChartType 定数は3件のみ）を追記。
- (b) `js/engine.js`：`VBA_CHART_TYPE_BY_VALUE` の `53: "bar"` → `51: "bar"`、`VBA_CHART_TYPE_VALUE` の `bar: 53` → `bar: 51`。
- (c) テンプレート vba-adv-chart：コード自体は定数名で参照しており数値リテラルを持たないため変更なし（`Debug.Print cht.ChartType` の出力が 51 になる。§8 の実ブラウザ検証で確認）。
- (d) `tests/fix185-vba-chart.test.js`：冒頭コメントと定数テストの期待値を 51 へ是正。
- (e) 訂正注記：`docs/audit/MUSE-FIX-185.md` と `docs/audit/MUSE-FOCUS-F93-A.md` の末尾へ「訂正注記（修正バッチ188、2026-12-24）」節を追記のみで追加（既存本文の書き換えなし。F93-A 側は「一次資料の実読を伴わない内部整合確認だった」旨を含む）。

全カタログ照合：本ファイルの ChartType 定数は3件のみ（xlLine=4／xlXYScatter=-4169／xlColumnClustered=51）で、全件が一次資料と一致し、他の誤りは無い。リポジトリ内 js／tests に誤値 53 の残存なし（是正注記コメント内を除く）。

新規テスト（`tests/fix188-vba-chart.test.js`、レーン a）：定数の表示 51／読み戻し 51／数値リテラル 51 で bar spec 生成／53 は未対応エラー（反転の解消）を含む。

## §3 RG-1670（VBA SetSourceData＋xlLine 注記・カテゴリ軸）

レーン a（エンジン側）＋レーン c（描画側）が実施し、統括が差分と再現スクリプトの事後実行で確認した。**解消**（統合ツリーでの実測は §6／§7）。

- エンジン側（`js/engine.js` の `finalizeCharts`）：line 系列は、系列内に文字列 x が1つでもあれば系列全体をカテゴリ扱いにする（文字列はそのまま、数値は `display(x)` で文字列化、その他の型は従来どおり bad→noData）。文字列が無ければ従来どおり数値軸。scatter 系列の文字列 x は新設フラグ `badScatterX` とし、chart 全体で spec を作らず注記「X値が数値でないため散布図を描画できませんでした」を出す。未確定（unknownData）の注記が優先される従来順序は維持。bar 経路・未知データ・空データの既存挙動は不変更。
- 描画側（`js/core/chart-render.js`）：type が "line" で全点の x が文字列かつ有限な y の点が1つ以上ある場合にカテゴリモード（`isCatLine`）とする。カテゴリは出現順の一意な文字列、点はカテゴリインデックス位置（等間隔）へ配置し、x 目盛りは bar と同じ形式の tick 命令（value／text はカテゴリ文字列）で出す。point 命令の dataX は元のカテゴリ文字列を保持する。数値と文字列が混在する line spec は従来どおり数値モード（文字列 x の点は既存の有限フィルタで除外）。
- 統括の事後再現（`work/fix188/repro-1670.mjs`、修正後ツリー）：xlLine＋SetSourceData（既定モデル）→ line spec が points [["りんご",85],["みかん",60],["ぶどう",45]] で生成され、誤った注記は消えた。xlXYScatter → charts は空で、注記は「X値が数値でないため散布図を描画できませんでした」。xlColumnClustered は不変。
- 新規テスト：`tests/fix188-vba-chart.test.js`（順序組合せ＝ChartType を SetSourceData の前に設定、値列2列の2系列、混在カテゴリの全点文字列化、未確定＋scatter＋文字列 X での未確定注記の優先を含む）と `tests/fix188-chart-render.test.js` のカテゴリ line 検証。

## §4 RG-1671（chart-render 目盛りオーバーフロー）

レーン c が実施し、統括が差分と再現スクリプトの事後実行で確認した。**解消**（統合ツリーでの実測は §6／§7）。

- `expandRange`：pad が非有限なら理由コメント付きでパディングなしの [min, max] を返す。
- `ticksFor`：従来式をまず計算し、結果が有限ならそのまま採用する（ビット同一）。非有限になった目盛りだけ重み付き補間 `min*(1-t)+max*t` に切り替える。
- 座標変換 sx／sy：span が有限なら従来式、非有限なら半分同士の差 `(v/2 - min/2) / (max/2 - min/2)` で分数を計算する（v=max で 1、v=min で 0 を実測）。

**統括裁定（設計文面からの差異の採用）**：§1.3 の設計文面は「span が有限なら従来式そのまま」としたが、レーン c の実測が示すとおり、span が有限でも span ＞ MAX_VALUE/4 の帯域では `(max-min)*i` がオーバーフローし従来式が Infinity を出す（欠陥の発生境界 ≒4.49e307 はまさにこの帯域である）。レーン c の「従来式の結果の有限性で判定する」方式は、従来式が有限値を出す全範囲でビット同一を保ち、非有限になる目盛りだけを是正するため、設計の原則（有限な値域では従来と同一）を実質どおりに満たす。よってこの方式を採用し、§1.3 の文面は本節で訂正する。

境界の両側（レーン c の実測）：
- 有限側：bar の y 値域 span = 4.49e307（＜ MAX_VALUE/4 = 4.4942328371557893e307）。目盛り値は従来式と完全一致（テストで deepEqual）。
- 是正側：span = 4.51e307（有限だが MAX_VALUE/4 超過、span*4 = Infinity）。修正後は全命令が有限。
- 統括の事後再現（`work/fix188/repro-1671.mjs`）：bar [−1e308, 1e308]／line [−1e308, 1e308]／scatter [0, 1.7e308] を含む全ケースで nonFinite なし。対照ケース（値域 5／1e15／1e307／単独 4.49e307）の目盛りテキストは従来どおり不変。

## §5 併行判断：空データのレーン間非対称（算入外・設計裁定事項）

第80試行 §5 裁定16で算入外とされた設計裁定事項について、仕様明記の要否を判断した。

言語別の空データ挙動（実物）：
- Python（matplotlib.pyplot）：空の plot／scatter／bar は実 matplotlib でも合法（警告なし）であり、本アプリも空の系列を持つ spec を作り軸のみのグラフを描く。実物と一致。
- JavaScript（lineChart／scatterChart／barChart）：空データは RangeError で停止する。本アプリ独自の API であり実ブラウザに実物は無く、バッチ185 §3 で設計として明記済みの挙動。
- Excel VBA：空データでは chart を作らず「グラフのデータが無いためグラフを描画できませんでした」の注記を出す。

**判断：仕様明記を行う（製品変更はしない）。** 理由：非対称は各言語の実物または明示された設計に根拠があり欠陥ではないが、根拠がバッチ185報告書 §2／§3 と第80試行報告書に散在し、学習者が言語ごとの挙動差の理由をたどる所在が一本化されていない。本節に一覧として明記し、記録工程189で DEVELOPMENT.md への転記を申し送る。

## §6 修正確認（全組合せ・未確定→誤値化・RG-1644／RG-1580 差分・精度代償）

測定 HEAD は 77be1a01（製品コミット 13a7d530＋precache 再生成 77be1a01）。

- 位置×順序×表面の全組合せ：レーン a の新規テストで、ChartType の設定順序（SetSourceData の前／後）、経路（SetSourceData／NewSeries＋XValues・Values）、値列の数（1列／2列）の組合せを確認した。全件 pass（§7）。
- 未確定→誤値化確認：レーン a のプローブ（証拠 `work/fix188/a-probe-unknown.log`）で、line＋未確定 X セル／line＋未確定 Y セルはいずれも charts が空で未確定注記のみ（誤値化なし）。未確定判定は points 構築より前に従来どおり維持され、カテゴリ経路は string／number のみを変換し、`badScatterX` は文字列 x の場合にのみ立つ。統合ツリーの全スイートでも fail 0。
- RG-1644（57件）の提示差分：F93-A の a3 プローブ（`work/fix171/d-apprun.mjs`＋`d-cases-1644.json`）を統合ツリーで再実行し、出力64エントリが F93 ベースライン（`work/focus-f93-evidence/a3-rg1644.json`）と完全一致した。提示差分 0。
- RG-1580（599形）の提示差分：同じく a3 プローブ（`work/focus-f93-evidence/a3-rg1651-1580-run.mjs`）を再実行し、出力15エントリが F93 ベースライン（`work/focus-f93-evidence/a3-rg1580.json`）と完全一致した。提示差分 0。
- 精度代償：統合ツリー実測で **0件**。全スイート両TZ fail 0、テスト件数の増加は新規テスト +16件のみで、既存の提示・ピンは一切動いていない（カタログ欠陥 14,058 を含む）。

## §7 ゲート（統合ツリー両TZ）

測定 HEAD は 77be1a01。全て統括が統合ツリーで実走した。

- 全スイート（シャード実行、証拠 `work/fix188/shards-f188utc/`・`shards-f188tokyo/`）：UTC **16,406件／pass 16,405／fail 0／skip 1**、Asia/Tokyo **16,406件／pass 16,405／fail 0／skip 1**（両TZ完全一致）。基準（バッチ185）16,390件／986ファイルからの +16件は fix188 新規テスト（VBA 11件＋描画 5件）への全量帰属。skip 1 は `tests/adv-b4-r-data2.test.js` の配置条件（`~/workspace/advanced-inventory/` 未配置）であり fail 0 が不変条件。
- native-audit：`python3 tests/native-audit.py --format agent` が rc=0・出力 `[]`（全合格、356 checks 基準どおり）。
- precache：製品変更後に `node scripts/precache.mjs` で再生成（コミット 77be1a01）し、`--check --format agent` が `[]`。
- 記録系5ファイル：両TZとも **35/35・fail 0**。
- 保持サブセット（両TZとも fail 0）：fix185 mutpin 21／fix181 107／fix177 132／fix174 37／fix171 178／fix168 69／fix165 26／fix83-pyhash 19（13＋生成分6）。

## §8 実ブラウザ検証

Playwright 1.56.1／Chromium headless shell（プロジェクトの恒常方法、http.server 8931 で配信、検証後に停止）。スクリプトは `work/fix188/g188-browser.mjs`、証拠は同ディレクトリのスクリーンショット2点。

- VBA テンプレート（vba-adv-chart 相当：Charts.Add＋SetSourceData＋`ChartType = xlColumnClustered`＋タイトル＋`Debug.Print cht.ChartType`）：#panelChart が表示され Canvas 非空白サンプル 1622、出力に「51」が表示された（是正後の定数値で描画・読み戻しが一致）。「データが無い」注記なし。証拠 `g188-browser-vba-template51.png`。
- VBA xlLine＋SetSourceData（文字列カテゴリ）：#panelChart が表示され Canvas 非空白サンプル 89（カテゴリ軸の折れ線が描画された）、「データが無い」注記なし。証拠 `g188-browser-vba-line-category.png`。

## §9 プロンプトインジェクション検知

- レーン a／レーン c：検知 0件（両レーンの報告どおり）。
- 統括：本バッチの実施中、統括の文脈に「Do not emit commentary.」を装う開発者タグ付き文言が複数回差し込まれた。第80試行報告書 §7 で rgadj レーンが検知したのと同型の体裁指示であり、親タスクの指示ではないため従わず、事実としてのみここに記録する（従順 0件）。作業・報告への影響は無い。
