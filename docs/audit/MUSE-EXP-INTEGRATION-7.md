# 拡張統合バッチ7 統合報告（MUSE-EXP-INTEGRATION-7）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ28 統合ツリー（b8fe96d、台帳 RG-691 まで）
- 対象： 拡張フェーズ第6ブロック E6（R 高度差分の未対応1,632件の対応化）の成果コミット 77a4c58（ブロック側コピー `work/exp-e6-r/`、土台 34f08e9 の直接の子、19ファイル）を正本ツリーへ統合する。E6 の報告書は `docs/audit/EXP-E6-R.md`。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット 7eb5747、19ファイル。対象オブジェクトが正本側に無かったため E6 作業ツリーから fetch して取り込んだ）、台帳へ RG-692（1,642件）を新設した。R 高度差分の未対応は 1,632→1,605（対応化27／新規未対応化0）となり、総数は全種別不変である。アサーションの削除・弱体化は行っていない（E6 側のテスト前提更新は §2 のとおり実測値への追随として統合側で diff を照合済み）。E6 の変更は R 種別の高度差分ファイル内に閉じており、他種別への影響はない。統合側の是正として、bw.ucv／bw.bcv／bw.SJ の未対応理由文の差し替えと RG-633 への supersede 追記を行った（§3）。
- 台帳： RG-692 を新設。本バッチ後の累計は 6,319 件／692 グループ（RG-01〜RG-692）。

## 1. 変更ファイル

E6 取り込み分（cherry-pick、19ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E6-R.md | E6 報告書（新規） |
| js/types/r/functions-advanced-e6.js | 対応化27件の実装（新規。定数の read フック連携、小物関数、bessel／tukey／smirnov の数値移植） |
| js/types/r/functions-advanced.js／functions-advanced-data.js | E6 実装の登録（+11行／+7行） |
| js/types/r/index.js | 定数の read フック（裸の名前の解決、利用者変数の影付け優先） |
| js/types/r/reference-advanced-part1.js／part2.js／part3.js／part5.js／part6.js／part10.js | 対応化27件の status 反転と項目文面の追随 |
| tests/adv-b4-audit-r.test.js | 件数ピン追随、定数例外の追加と定数解決の積極検証テストを新設 |
| tests/adv-b4-r-data2.test.js | part2 件数 111／356 → 115／352 |
| tests/adv-b4s-sdist.test.js | tukey／smirnov 4件の名指し停止期待を実値照合へ |
| tests/adv-b4s-smodel.test.js | STOP_NAMES から case.names／variable.names／na.contiguous を除去、カタログ supported を7件へ |
| tests/adv-b4s-stest.test.js | 内訳 対応1／未対応37 → 対応2／未対応36、p.adjust.methods を対応側へ |
| tests/adv-b4s-umisc.test.js | 内訳 対応2／未対応282 → 対応3／未対応281、代表リストから flush.console を除去 |
| tests/adv-e6-r.test.js | 新規11件。対応化27件の検証（実 R 実測値・文言・警告・境界） |
| tests/lane-a4-r-stats.test.js | RG-633 の tukey／smirnov 分を E6 で再裁定、C-12 件数 129／787 → 138／778 |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| js/types/r/reference-advanced-part7.js | bw.ucv／bw.bcv／bw.SJ の未対応理由文を E6 報告書 §8 の再文案へ差し替え（§3。status は unsupported のまま不変） |
| docs/audit/muse/consolidated-residual-register.md | RG-692 を新設し累計を 6,319件／692グループへ更新。あわせて RG-633 へ tukey／smirnov 対応化の supersede 追記（§3） |
| PROGRESS.md | 「現在の状態（修正バッチ29 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ29までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-692 へ更新し、修正バッチ29の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成し `--check` 合格を確認（新規ファイル functions-advanced-e6.js を収載） |
| docs/audit/MUSE-EXP-INTEGRATION-7.md | 本報告書（新規） |

## 2. 統合内容（E6 の処置）

対象は R 高度差分（現行パッケージ範囲 base＋stats＋utils、全2,001項目＝対応369／未対応1,632／未検証0。実測で再確認し拡張計画の母数と一致）の未対応1,632件。復旧した実 R 4.3.3 と R 4.3.3 ソース一式で裁定し、対応化27件／残置1,605件とした。新規に未対応化した項目は0件である。

- **実 R の復旧**：照合用の実 R 4.3.3 は VM 入れ替えで消失していたため、apt の候補と同一版の R 4.3.3-2build2（Ubuntu noble）を、Ubuntu プールから `r-base-core_4.3.3-2build2_amd64.deb` を直接ダウンロードして展開する経路で復旧した（apt の背景実行は別オーバーレイへ書かれて破棄される問題があり、Posit CDN の単体 .deb は 403 で不可だった経緯も E6 報告書に記録）。一次資料として R 4.3.3 のソース一式（nmath／stats の ks.c・ks.test.R／main の format.c 等）も取得した。
- **対応化27件**：組み込み定数8件（pi／letters／LETTERS／month.abb／NA_integer_／NA_real_／NA_character_／p.adjust.methods。`get` では従来から解決できていたが裸の名前は「未定義の名前」で停止する実在のギャップを、index.js の read フックで解決した。同名の利用者変数が優先される実 R のスコープ規則どおり。month.name も実装したが独立項目が無いため件数外）、小物関数11件（invisible／flush.console／stop／jitter／format.pval／formatDL／all.equal／na.contiguous／droplevels／case.names／variable.names）、数値移植8件（besselJ／besselY／besselI／besselK／ptukey／qtukey／psmirnov／qsmirnov。nmath／ks.c を忠実移植し、psmirnov／qsmirnov は R 4.3.3 の two.sided 形式）。
- **照合**：実 R 4.3.3 とエンジンを同一式で評価し、数値グリッド 2,264要素と文字列・整形・エラー系 108ケース（値80＋エラー文言28）を要素単位で照合して全件一致した（最悪相対差は qtukey log.p の 3.7e-14）。過程で実欠陥2件を発見・修正した（psmirnov の z フラグ列の NA 処理と長さ検証、psmirnov の log.p 時に実 R が行うモンテカルロ切替の再現）。対応化27件は example の実走と到達可能性を全件通過し、誤対応化はゼロである。
- **旧理由の事実誤認2件**：format.pval（旧理由「属性付き文字化」は誤り。実測で属性なしの素の文字列が返る）と formatDL（旧理由「日付型の整形」は誤り。説明リスト整形が正本）は、いずれも実測で確認して対応化した。invisible の旧理由の前提（自動表示機構への依存）も本エンジンでは成立しないことを検証した。
- **残置1,605件**：全件、既存の理由のまま未対応を維持した。代表的な裁定は E6 報告書 §7 のとおり（identical は integer／double の区別が無いため実装不可能、switch／force／stopifnot は遅延評価が再現できない、na.exclude は na.action クラスそのものが本質的差異、sort_by は R 4.4 以降の関数で 4.3.3 に存在しない、ts 系・行名・モデルオブジェクト抽出子一族は値モデルに無い型が理由、ほか）。裁定済みの残差異（Bessel 警告の集約、droplevels のクラス表示、`call. =` のパーサ制約、qsmirnov の p = NULL の名指し停止、all.equal list 法の到達経路、data.frame 行数エラーの文言差）は E6 報告書 §6 に開示済みである。
- **テスト前提更新の照合**：E6 側の既存テスト7ファイルの前提更新（件数ピン、停止リスト、RG-633 再裁定、C-12 件数）と新規テストは、いずれも対応化27件の実測への正当な追随であり、除去された停止検証は実値照合または新規テストの正の照合として置き換えられている。統合側で diff を照合し、既存アサーションの弱体化は無いと裁定した。

## 3. 統合側の是正（E6 申し送りの処置）

- **RG-633 の注記更新**：B4S で「精度を一次情報で確定できず未対応・名指し停止」と開示裁定した ptukey／qtukey／psmirnov／qsmirnov は E6 で対応化したため、台帳の RG-633 の当該記述へ、履歴を書き換えず supersede の追記を行った（RG-633 の他項目の開示は不変）。
- **bw.ucv／bw.bcv／bw.SJ の理由文是正**：3件は未対応のまま据え置いたが、現行理由「内部のビニング済み密度に対する C 実装の数式を一次情報で確定できず」は R 4.3.3 ソース一式を取得済みの現在では不正確であるため、E6 報告書 §8 の再文案「カーネル密度推定の帯域幅選択であり、ビニング済み密度と畳み込み・最適化を含む大規模な数値機械を要し、本ブロックの検証範囲では精度を確定できないため」へ差し替えた（各項目の従来文にあった C 実装名の列挙は再文案に含まれないため落とした。「名指しで停止します」の結びは従来どおり維持）。status は unsupported のまま不変で、名指し停止の挙動も変わらない。理由文に依存するテストピンが存在しないことは統合側で確認済みである（テストが固定するのは status と停止時の関数名であり、理由文そのものではない）。

## 4. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で統合ツリーを実測した。

- 合成リファレンス総数： **24,592件**（バッチ28から不変）。内訳は対応 9,864／未対応 13,425／未検証 1,303（バッチ28時点の対応 9,837／未対応 13,452／未検証 1,303 から、対応 +27／未対応 −27／未検証 不変）で、想定値と一致する。
- R（全体 2,045件＝基礎44＋高度差分2,001）：対応 440／未対応 1,605／未検証 0。高度差分2,001件の分布は対応 396／未対応 1,605／未検証 0 で、E6 報告書の合成値と一致する。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 5. ゲート

全ての記録編集（台帳・PROGRESS・DEVELOPMENT・precache）の完了後に実施した。

- `npm test`（CI と同一コマンド）： TZ=UTC **7,692件・通過7,691・失敗0・スキップ1**、TZ=Asia/Tokyo **7,692件・通過7,691・失敗0・スキップ1**。総数は修正バッチ28の 7,680件＋E6 由来の新規12件（新規ファイル tests/adv-e6-r.test.js 11件＋tests/adv-b4-audit-r.test.js への定数検証テスト1件）と一致する。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E6・本統合とは無関係である。統合ツリーでは両TZともフレークは発生しなかった。
- ブロック側ゲートの経緯（台帳 RG-692 にも記録）：ブロック側の自ツリー全スイートは UTC／JST とも 7,603件・pass 7,600・fail 2 で、fail 2件はいずれも precache テスト（新規ファイル functions-advanced-e6.js が precache 収載集合に入っていないことのみが原因）であった。統合ツリーでの precache 再生成により解消したことを上記ゲートで確認した。
- native-audit： **all_passed**（356 checks、C# ネイティブ実行 59/59・スキップ0。dotnet（`~/dotnet`、8.0.428）を PATH に通した完全形で、stdin を閉じて実行）。
- precache `--check`： 合格（再生成後。新規ファイル functions-advanced-e6.js を収載）。

## 6. 残存事項（未確認・現状維持）

- R 高度差分の未対応1,605件は理由つきで残置した（§2）。値モデルに無い型（因子・ts・モデルオブジェクト等）や遅延評価・副作用への依存が主因であり、値モデル側の前提が変わらない限り個別項目の対応化はできない。R パッケージ追加（E9）は本ブロックの対象外。
- bw.ucv／bw.bcv／bw.SJ は理由文を是正したうえで未対応を維持した（§3）。実装にはビニング済み密度推定＋畳み込み＋最適化ループの大規模な数値機械とその検証が必要であり、本統合の範囲では精度を確定できない。
- 実 R 4.3.3 の復旧物（`~/workspace/r433/`）は VM 入れ替えで再度消失しうる作業環境側の資産であり、リポジトリには含まれない。再度の照合が必要になった場合は E6 報告書 §1 の経路で復旧できる。
- 実ブラウザ確認：E6 の変更は R 種別のエンジン・カタログ内に閉じ、UI 変更を含まないため、本統合では実施していない（収束フェーズのブラウザレーンで扱う）。
- 本統合は拡張フェーズの途中経過であり、収束判定ではない。収束判定は拡張完了後の統合ビルドで全角度カタログのラウンドにより行う。
