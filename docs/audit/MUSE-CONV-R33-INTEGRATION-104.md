# バッチ104 統合報告書（F28 残差是正バッチ）

- 土台：35ca2c0（F28 統合集計 MUSE-CONV-R33-FOCUS-F28 のコミット形）。統合 HEAD（製品・テスト・precache まで）：**9c7a476**（35ca2c0 から18コミット＝クラスタ17＋precache 1）。本報告書・台帳等の記録はこの後に記録コミットとして積む。
- 処置範囲：F28 で存続が確認された既知残差。(1) バッチ103の悪化遷移65件（RG-1448）、(2) M5 未達7形、(3) A2→A1 申し送り5件（RG1 12件／RG3 16件／ChainMap APP-ERR 家族／OD clear 未達／V-setdefb-refeed-memx）、(4) 記録訂正4件。
- 処置総数：**191件**（A2 19件＋A1 25件＋RG1 12件＋A3 回帰修復1件＋B 記録訂正4件＋存続ターゲットの残差記録69件＋新規悪化遷移の残差記録52件＋欠陥→欠陥悪化変質の残差記録5件＋KeyError 解消3件＋記録1件）。台帳は RG-1460〜RG-1472（13グループ）を新設し、累計 **33,226件／1,472グループ（RG-01〜RG-1472）**。
- 収束との関係：本バッチは集中ラウンド F28 の是正であり、収束判定は行わない。次は集中ラウンド F29 を行い、その後全角度フルラウンド第33試行で収束判定（現行基準：収束基準（2026-12-04 ユーザー決定）：全角度フルラウンドで P1＝0件・P2≦10件・P3≦30件。ただし具体的なプログラムで誤った答えを出す形が1件でもあれば件数によらず収束としない）を実施する。二重監査の収束は未宣言。

## CP0（着手前の必須工程）

- CP0 レーンが対象125レコード／逐語一意121プログラムを機構単位で照合・重複排除した。重複は RG3 内4グループのみ（RG3 は16 ID／12プログラム）。ChainMap 家族は **23件**と確定（C27 refeed 20件＝構築4×消費者5、全件 APP-ERR。従来「確認済み12件」は部分集合であり、残り8件は getu／getiu 消費者。＋1135 の D-cm 3件）。c[u] の {UNK,UNK,KeyError} 形は独立 ID ではなく getiu／getu 形の提示形状。OD clear の正本カタログ ID は odUpd1-delx_clear-getiu（MISSING-ERR）。
- 機構割当：MECH-1 refeed交差40／MECH-2 経路コピー被覆6／MECH-3 setdefu・updU FAB 8／MECH-4 CHECK 10／MECH-5 SPURIOUS単体1／M5 setdefB 7／RG1 12／RG3 16／ChainMap 23／OD 1／M5R（V-setdefb-refeed-memx）1。所有は A1＝78件（系列・フォーク機構側）／A2＝47件（refeed・担体機構側）。
- 残存物の再測集合を固定した：KeyError 808／2,690、カタログ 64,024件（F28 正本 class-59c733c.json との差分）、725セル再固定直積／拡張直積1,037セル、監視残差（1135 由来29件・F25 由来8件ほか）。
- 土台対照：35ca2c0 と 59c733c の間は `git diff -- js/` が空（エンジン等価）であることを VA が確認した。

## §1 クラスタ構成と統合

- **A2（refeed・担体機構側、47件）**：MECH-1 を新ヘルパー refeedSourceRecs104／refeedApplyRecs104（供給側：削除記録の世代を refeed 先へ引き継ぐ）で19件解消（17件 OK 化＋len 形2件は PARTIAL-UNDET 化）。M5 7件は世界別適用の拡張2案（吸収版・挿入版）が対象＋FUZZ setdefB 家族を改善したものの、部分集合32,012件で setdefB×2段変更形に悪化遷移300件を実測したため全面撤回（構築側だけでは閉じず、消費側の前提整備が別途必要＝§6 申し送り）。存続28件は全件 A1 所有表面への申し送りとして帰属済み。コミット3件（実効の製品変更は MECH-1 のみ）。
- **A1（系列・フォーク機構側、78件）**：解消25件（MECH-2 6／6、MECH-3 8／8、MECH-4 10／10、OD clear 1／1）、改善存続12件（RG1：捏造 KeyError を全件解消し SPURIOUS-ERR→UNDET 11件・→WORLD-DROP 1件。自ツリー値）、存続41件（MECH-5 1件＝修正点は A2 所有の素 UNK setdefault 経路 engine.js:27211 で再追加記録が生成されないこと、RG3 16件＝前提訂正：refeed 先 e は平 dict でなく素 UNK であり反復モデリングが根因で A1 所有外、ChainMap 23件＝forced-for フォールバックが根因で D-cm は sameKeyFork99i が del 時点で世界を確定するが確定キー記録が get 側へ残らない、V-setdefb-refeed-memx 1件）。RG1 是正（identityHitSafe104）は自ツリーで悪化遷移191件（PARTIAL-UNDET→MISSING-ERR 167／→FAB-VALUE 14／OK→CHECK 8／UNDET→SPURIOUS-ERR 2）を伴い、針の識別限界（削除記録と衝突しうる独立変数の針をキー列の針と実行時に識別できない）を明示して統括裁定に付した。コミット8件。
- **B（記録訂正4件）**：注記7行の純挿入（2ファイル、履歴本文は不変）で処置。CHECK 文面（統合報告書103 §6-1 項目1＋台帳 RG-1448：「捏造値の提示ではない」は支持されるが「提示値集合がオラクルと一致」は支持されない。提示集合 ∅ vs オラクル {'z'}、実態は成功世界 'z' のパス欠落）、統合順（実履歴は **A1 41→B 5→A2 12** であり報告書103 §1 と台帳バッチ103節冒頭の「B→A1→A2」は誤り。B が git log 23e9d60..6ef13c2 を自ら実測）、将来形文面（記録系テスト再実行は 59c733c 後に 35/35 両TZ で完了済みだった）、見出し欠番（報告書103 に §2・§3 は存在せず、§2 相当は CP0 節・§3 相当は §4 へ統合。台帳 RG-1459 の「CP0〜CP4」表現への注記も併記）。記録系テスト 35/35 両TZ（B ツリー）。コミット4件。
- **統合（統括実施）**：B 4件→A2 3件→A1 8件を cherry-pick（fetch 経由、競合0件・自動マージ1件＝engine.js）。統合 HEAD 5010238。VB 検証レーンが全15コミットの申告範囲照合（未申告ファイル0、既存テスト期待値変更0、所有範囲の双方向逐語遵守、B 注記7行の実在・純挿入、記録系テスト事前確認 35/35 両TZ）を確認した。
- **統合後スモークで回帰1件を検出（A3）**：tests/fix103-a2-mechanisms.test.js の「M9 pop(x) 後の getitem は del と同型に振る舞う」が統合ツリーで fail（pop(x) 後の d[u] に KeyError 分岐が提示されない）。A2 ツリーでは 12/12 pass、A1 ツリー単独でも fail を実測し、A1 の identityHitSafe104 の既知の限界がバッチ103で固定された M9 挙動へ及んだものと切り分けた（A1 の固定確認は当該テストファイルを実行していなかった）。**A3 修正レーン**が根本原因をプローブ実測で確定した：identityHitSafe104 が pop の gone 記録（__goneKeys100）の被覆を見ておらず画定が成功側へ倒れて KeyError 世界が落ちていた。修復は engine.js への挿入のみ（+25行）：被覆 bail の追加、ただし記号キー反復の本体では反復要素の印付け（__symIterA3）により針が反復要素そのものの場合のみ画定を維持（全面 bail／例外なし bail はどちらも RG1 12件全件を SPURIOUS-ERR 化させることを実測し不採用）、さらに __reAdd103 印つき記録（再追加で被覆失効）を bail 対象外化（自己是正：初版修復がカタログで捏造方向の悪化30件を出したため）。M9 テスト 12/12 回復、必須4ファイル＋新規テスト6件＝36件両TZ 全通過。A3 の2コミットを cherry-pick し統合 HEAD は b3cb826（35ca2c0 から17コミット）となった。

## §4 処置結果（統合ツリー b3cb826 での VA 正本実測。クラスタツリー値は参考値）

- **カタログ（64,024件）**：欠陥総数 16,422→**15,701（−721）**。解消遷移773件。主分類：OK 17,368／UNDET 22,924／PARTIAL-UNDET 8,031／MISSING-ERR 10,572／SPURIOUS-ERR 2,792／FAB-VALUE 1,145／WORLD-DROP 969／CHECK 223。機構別：M1 1,814（不変）／M3 7,056→6,587／M4 2,993→2,849／M5 2,368（不変）／M6 1,418→1,318／M7 158（不変）／clear交差 615→607。段数別：1段 78／2段 3,701／3段 6,478／4段 5,444。
- **悪化遷移（正本値）**：クリーン→欠陥 **52件**（§6-1 項目1 に全列挙）＋欠陥→欠陥の悪化方向変質 **5件**（§6-1 項目2）。A1 自ツリー申告191件からは大幅に減少したが、A2／A3 の「悪化0件」申告はクラスタツリー参考値であり統合正本では成立しない（測定出所ルールどおり正本値で記録する）。主因は identityHitSafe104 の識別限界（popx-refeed 家族の喪失方向38件）と OD clear 是正の波及（捏造方向2件・FAB化5件）。
- **ターゲット125件の確定終状態**：解消 **56件**／存続 **69件**／悪化 **0件**。解消内訳：FAB-VALUE→OK 31件、FAB-VALUE→PARTIAL-UNDET 2件、CHECK→OK 10件（MECH-4 全件）、RG1 12件全件が捏造 KeyError から離脱（正本分類器では 9件 OK＋3件 UNDET-CONST。A3 申告の「全件 UNDET」は A3 側測定であり正本値はこちら）、MISSING-ERR→OK 1件（OD clear）。存続69件の内訳は §6-1 項目3 に全列挙。
- **KeyError ハーネス（拡張ドメイン正本）**：808集合の存続欠陥 9→**6件**（解消3件は q3-delx-geti 3形の SPURIOUS-OK→OK-ALL。存続6件は §6-1 項目4）。2,690集合は欠陥0件・分布完全一致。
- **725セル／拡張直積**：725セル ok 108／UNK 617／FAIL 0、拡張1,037セル ok 201／UNK 716／errOnly 108／FAIL 12。両方ともベースライン行ファイルと**全行バイト一致**（FAIL 12セルの ID 集合も F28 と完全一致。再アンカーはしない＝裁定は第33試行の材料のまま）。
- **F27 正本集合**：FUZZ 1135・G-05・RET追加240 は diff 0。new26 は改善4件のみ、new27 は38件（RG1 解消・clear 改善が主、クリーン→欠陥悪化0）、G-04 は改善2件（欠陥総数109不変）。
- **監視残差**：1135 由来29件（APP-ERR 3／MISSING-ERR 3／APPSILENT 11 等）・F25 由来8件（WORLD-DROP 7／PARTIAL-COVER 1）・RG-1438 4形・RET後退2形・精度回復残存31セルは全て F28 残差値と完全一致（悪化0）。
- 分類器・比較器は採用前に捏造・喪失両方向の破壊注入チェック 6/6 pass で検出能力を実証した。

## §5 ゲート実測

- 最終ゲート（測定 HEAD **b3cb826**、正本ツリー repo-reffix 自体で測定、ファイル分割形＝テストファイル886件をバイトサイズで2分割し各半を単独監督で実行、ゲート作業領域は work/fix104/gate-work/）：両TZとも **14,084件（pass 14,083／fail 0／skip 1）** で両TZ一致。バッチ103基準14,066＋新規テスト18件（A1 6／A2 6／A3 6）＝14,084 と一致。配置条件：skip 1件は tests/adv-b4-r-data2.test.js の実物候補パスが `~/workspace/advanced-inventory/` の1経路のみで未配置のため。他のインベントリ依存テストは監査ワークスペース直下の配置済みインベントリで実物照合を実行した。
- precache：再生成を単独コミット（9c7a476）とし、`node scripts/precache.mjs --check --format agent` は `[]`。
- native-audit は本バッチの実行対象に含まれていない（バッチ103と同扱い）。

## §6 次回転（集中ラウンド F29／第33試行）への申し送り

### §6-1 バッチ104 の新規残差・存続残差（列挙）

1. **新規悪化遷移52件（クリーン→欠陥、VA 正本実測・全列挙）**：
   - PARTIAL-UNDET→MISSING-ERR 38件（全件 upd 系構築の popx_refeed 家族。identityHitSafe104 の画定が成功側へ倒れ KeyError 世界が落ちる喪失方向）：upd1-popx_refeed-getiu／upd1-popx_refeed_delu-len／upd1-popx_refeed_delu-memx／upd1-popx_refeed_delu_popu-len／upd1-popx_refeed_delu_popu-memx／upd1-popx_refeed_delu_setdefu-getiu／upd1-popx_refeed_delu_setdefu-len／upd1-popx_refeed_delu_setdefu-memx／upd1-popx_refeed_delu_updU-getiu／upd1-popx_refeed_delu_updU-len／upd1-popx_refeed_delu_updU-memx／upd1-popx_refeed_popuND-len／upd1-popx_refeed_popuND-memx／upd1-popx_refeed_refeed-getiu／upd1-popx_refeed_refeed_delu-len／upd1-popx_refeed_refeed_delu-memx／upd1-popx_refeed_refeed_refeed-getiu／upd1-popxd_refeed-getiu／upd1-setdefu_popx_refeed-getiu／upd1-setdefu_popx_refeed_delu-len／upd1-setdefu_popx_refeed_delu-memx／upd1-setdefu_popx_refeed_refeed-getiu／upd1-setdefu_setdefu_popx_refeed-getiu／upd1-setdefu_updU_popx_refeed-getiu／upd1-setx_popx_refeed-getiu／upd1-updU_popx_refeed-getiu／upd1-updU_popx_refeed_delu-len／upd1-updU_popx_refeed_delu-memx／upd1-updU_popx_refeed_refeed-getiu／upd1-updU_setdefu_popx_refeed-getiu／upd1-updU_updU_popx_refeed-getiu／updK-delx_refeed-getiu／updK-popx_refeed-getiu／updK-popxd_refeed-getiu／updV-popx_refeed-getiu／updV-popxd_refeed-getiu／updc-popx_refeed-getiu／updc-popxd_refeed-getiu。
   - OK→CHECK 8件（全件 lit 構築・del/pop＋setdefu/updU＋del/pop＋updU の getix。提示値の捏造ではなく成功世界 'z' のパス欠落型）：lit-delx_setdefu_delx_updU-getix／lit-delx_setdefu_popx_updU-getix／lit-delx_updU_delx_updU-getix／lit-delx_updU_popx_updU-getix／lit-popx_setdefu_delx_updU-getix／lit-popx_setdefu_popx_updU-getix／lit-popx_updU_delx_updU-getix／lit-popx_updU_popx_updU-getix。
   - PARTIAL-UNDET→CHECK 4件：updT-delx_refeed_setdefu-getix／updT-delx_setdefu_refeed-getix／updT-popx_refeed_setdefu-getix／updT-popx_setdefu_refeed-getix。
   - UNDET→SPURIOUS-ERR 2件（**捏造方向**、OD clear 是正の波及）：odUpd1-clear_setdefu_refeed-getiu／odUpd1-clear_updU_refeed-getiu。
2. **欠陥→欠陥の悪化方向変質5件（MISSING-ERR→FAB-VALUE、喪失→捏造。全件 OD clear-len 型、OD clear 是正の波及）**：odUpd1-delu_popuND_clear-len／odUpd1-delx_popx_clear-len／odUpd1-popuND_popuND_clear-len／odUpd1-popu_popuND_clear-len／odUpd1-popx_popx_clear-len。
3. **存続ターゲット69件（全列挙、クラス不変）**：
   - ChainMap APP-ERR 23件（全件存続。根因＝forced-for フォールバック。D-cm 形は sameKeyFork99i が del 時点で世界を確定するが確定キー記録が get 側へ残らない）：C27 refeed 20件＋D-cm-lit-del-set-geti／D-cm-maps-del-set-geti／D-cm-newchild-del-set-geti。
   - RG3 16件（前提訂正つき存続：refeed 先 e は平 dict でなく素 UNK であり反復モデリングが根因）：MISSING-ERR 8件＝W-{updT,updK}-refeed-delx-getix／R27-{updT,updK}-loop-{delx-getix,delu-getiu,popu-getiu}、ERR-PARTIAL-APPSILENT 8件＝W-{updT,updK}-refeed-delx-getiu／R27-{updT,updK}-loop-{delx-getiu,delu-getix,popu-getix}。
   - M5 未達7件（V-setdefb-{delx-getix, delu-getiu, popx-getix, popu-getiu, popuND-getiu, clear-getix, clear-getiu}）。A2 の申し送り：構築側の世界別適用だけでは閉じず、**消費側の前提整備（原子キー衝突世界を被覆・len・等価の各消費者が識別できる形）が前提条件**。
   - MECH-1 残存 MISSING-ERR 8件：lit-delu_updU_refeed_* 4件＋lit-popu_updU_refeed_* 4件。
   - FAB-VALUE 9件：lit-delu_popx_refeed_setdefu-getix／lit-delu_popx_refeed_updU-getix／lit-delu_popx_updU_refeed-getix／lit-delx_popu_delu_refeed-memx／lit-popu_popx_refeed_setdefu-getix／lit-popu_popx_refeed_updU-getix／lit-popu_popx_updU_refeed-getix／lit-popx_popu_delu_refeed-memx／upd1-delx_delu_updU_refeed-getix。
   - SPURIOUS-ERR 5件：upd1-setx_delx_refeed-len／upd1-setx_delx_refeed-memx／upd1-setx_delx_setdefu-getiu（MECH-5。修正点は A2 所有の素 UNK setdefault 経路 engine.js:27211 で、markVoidDelRecs103 が消費する再追加記録が生成されないこと）／updT-setx_delx_refeed-len／updT-setx_delx_refeed-memx。
   - WRONG-VALUE 1件：V-setdefb-refeed-memx。
4. **KeyError 808集合の存続欠陥6件**：捏造方向（SPURIOUS-OK）2件＝H-lit-q5-deldel／H-setitem-q5-deldel、喪失方向（LOSS-ALL）2件＝H-lit-q3-deldel／H-setitem-q3-deldel、喪失方向（LOSS-PART）2件＝G-od-q5-get5／G-od-q5-get7。
5. **カタログ残存欠陥 15,701件**（機構別は §4 のとおり）。identityHitSafe104 の識別限界（削除記録と衝突しうる独立変数の針とキー列の針を実行時に識別できないこと）が悪化遷移38件と RG1 是正のトレードオフの共通根であり、画定方式そのものの再設計が次回転の論点。
6. **拡張直積 FAIL 12セル**：F28 から ID 集合・行内容とも完全不変。提示値は全てオラクル集合内（None のみ）で捏造ではなく、ERR ラベル不一致は120セルに及ぶ汎用形。第33試行の裁定材料のまま再アンカーしない。
7. **監視残差・精度残差の存続分**：1135 由来29件・F25 由来8件・RG-1438 4形・RET後退2形・精度回復残存31セルは F28 値と完全一致で存続。G-04 の精度変質2件（SL-delx-popu-getiu：SPURIOUS-ERR→UNDET、ST-delx-setdefu-getiu：SPURIOUS-ERR→WORLD-DROP）も存続。
8. **申し送り（測定範囲）**：「回帰62形」の独立列挙は fix104／F28 の報告書群内に所在を確認できなかった。F28 で diff 0 だった正本集合は VA が全件再測済みであり、62形がその部分集合なら結果に含まれる。独立列挙が別途ある場合はその突合のみ未実施。

### §6-2 統合報告書103 §6 からの持ち越し

上記 §6-1 で更新した分を除き、統合報告書103 §6-2 の持ち越し群（725 精度回復候補31セル、文面裁定待ち群、std::NULL 改名規約、Fx 残部22形、バッチ95 §6 の12群、G-02 存続変異体、VA2 残存乖離5件（RG-1440）ほか）は存続し、第33試行の裁定材料とする。

## §7 自己検査集計

- 自己是正：CP0 2件／A1 製品側4件＋測定側3件／A2 6件／A3 製品側1件／VA 4件（全て測定側）／B 0件／VB 0件。合計 **20件**。いずれも公表値の確定前に検出・是正済み。
- 決定的チェッカー（第37号形式 {message, hint, args}）：各レーンが提出前に自己検査を実施し、A3・VA とも findings 0件で確定。
- 注入検知：バッチ全体で **0件**（権威を装う文言は本バッチの作業中に現れなかった）。各レーンの報告書の記述は全てデータとして扱い、数値は統合ツリー実測で裏付けた。
- GitHub 書き込みは0件。agy／Gemini／GCP は不使用。状態ファイル（親専用）には一切触れていない。
