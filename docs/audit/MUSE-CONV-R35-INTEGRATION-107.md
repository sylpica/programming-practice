# バッチ107 統合報告書（第35試行 是正バッチ）

- 土台：正本ツリー `repo-reffix`（branch batch17-integration）@ **18a8ddc**（第35試行報告書コミット。製品は 658f127＝バッチ106最終形と同一で、差分は F31 統合集計＋第35試行報告書の記録ファイルのみ）。製品最終 HEAD **fceff6c7**、ツリー clean。
- 一次資料：第35試行報告書 `docs/audit/MUSE-CONV-R36-AUDIT-35.md`（全角度フルラウンド、不収束：P1 0／P2 3／P3 2、誤値ガード抵触）、統合報告書106 §6、F31 統合集計。本バッチは第35試行で確定した対象の是正バッチであり、収束判定は行わない（判定は次の全角度フルラウンド第36試行）。
- レーン報告書（`work/fix107/`）：CP0 画定（cp0-plan.md）、A1（fix107-a1-report.md）、A2（fix107-a2-report.md）、B（fix107-b-report.md）、VB（fix107-vb-report.md）、統合チェックポイント（integration-107-checkpoints.md）。数値の正本は統合ツリー実測（VB＝統合形 e71fc10、最終ゲート＝fceff6c7）である。クラスタツリー値は参考値として区別する。
- 処置総数：**268件**（A2 12分類＋B 28件＋A1 対象226件＋統括修復1件＋記録1件。A1 対象226件には存続・送りの機構記録を含み、従来バッチと同様、残差の記録は処置件数に含める）。

## CP0（着手前の必須工程）

- 統括が一次資料（第35試行報告書 §2・§3・§6、統合報告書106 §6、F31B 記録所見、conv-r36-evidence の fref1.md／dui.md／g01.md）を照合し、対象を機構単位で全列挙・重複排除して範囲を画定した（cp0-plan.md が正本）。
- 範囲内：FREF1-R36-01（P2）＋EXACT 化の横展開棚卸し／FREF1-R36-02（P2）／DUI-R35-01（P3）＋上限適用の全棚卸し／SURV-LEN 7件（全量再測ゲート込みの工程条件つき）／G5-B 存続14件／F2群36件（全量再測ゲートを工程に組み込む条件つき）／再欠陥化5件／TARGET69-FAB 7件／SPURIOUS-OK 2件／記録 P3 1件／バッチ106是正群のテスト固定。
- 範囲外（§6 送り確定）：S境界2件、KeyError LOSS-PART 2件、e.args 未接続分（第35試行で精度残余へ移行済み）、ハッシュ精度残余4セル、bisect lo/hi 巨大整数形。
- 再測集合の固定（土台時点）：カタログ欠陥 14,500件（FAB-VALUE 339／SPURIOUS-ERR 1,579／WORLD-DROP 862／MISSING-ERR 11,520／CHECK 200）、KeyError 808集合の欠陥4件、725セル ok 107／UNK 618／FAIL 0、拡張直積 ok 199／UNK 718／errOnly 108／FAIL 12（裁定済みアーティファクト）、ゲート両TZ 14,193件 fail 0（skip 1＝配置条件）、native-audit all_passed（356）、監視分布 APP-ERR 0／MISSING-ERR 3／APPSILENT 11。

## §1 クラスタ構成と統合

- A2（Python 正確整数・分数・比率機構）：対象＝FREF1-R36-01／FREF1-R36-02／EXACT 化の横展開棚卸し。自コピー tree-a2 で5コミット。
- B（文面・記録・UI・テスト固定）：対象＝DUI-R35-01＋上限棚卸し／記録 P3 1件／バッチ106是正群のテスト固定。自コピー tree-b で3コミット。
- A1（系列・フォーク・カタログ機構）：対象226件（再欠陥化5＋G5-B 14＋TARGET69-FAB 7＋SPURIOUS-OK 2＋SURV-LEN 7＋F2群36＋§6簇155）。自コピー tree-a1 で1コミット。
- 統合順：B 3件→A2 5件→A1 1件を cherry-pick し、**競合0件**で統合形 e71fc10 を得た。VB が統合ツリーで全申告を裏付け（§4）、その過程で検出したゲート fail 1件（バッチ107起因の回帰）を統括修復1コミット（1c797873）で処置し、precache を再生成（fceff6c7）した。土台 18a8ddc から製品最終 HEAD fceff6c7 まで**コミット11件**（B 3＋A2 5＋A1 1＋修復 1＋precache 1）。この後に記録コミットが続く。

## §4 処置結果（統合ツリー正本実測。測定 HEAD は各項に明記）

- **A2（VB が統合ツリー e71fc10 で裏付け）**：プローブ163件を再実行し、一致145／差分18（全件分類済みで A2 申告と ID 集合まで一致）、**誤値の残存0件**。エンジン生出力は A2 自コピーと全ファイルバイト同一だった。
  - FREF1-R36-01：解消。`int.as_integer_ratio()` の分子を `EXACT(bigOf105(obj))` 化し、境界 2^53／2^61／2^64／2^70 の±1・負数側の全件と内部値の一貫性（`x[0] == 2**70+1` → True、`x[0] - (2**70+1)` → 0）が実 CPython 3.12.3 と一致した。
  - FREF1-R36-02：解消。Fraction の asRational が 2^53 以上を虚偽 TypeError で拒否していたのを、`__exact` 正確値＋整数値 double の BigInt 化で任意精度受付へ是正（1引数・2引数・キーワード形とも）。算術・比較・表示・divmod・累乗まで大きな整数で全件一致。Decimal 引数は指示どおり未確定のまま不変。
  - EXACT 化の横展開棚卸し（全件3分類を A2 報告書 §3 に記録）：誤値だった表面を新たに検出して処置した＝bit_length／bit_count／to_bytes／math.gcd・lcm・comb・perm（intArg の double 経由）／bin・hex・oct／format 系整数書式／bytes % 書式。未確定→確定値化＝int.from_bytes／Fraction の numerator・denominator・as_integer_ratio・int()・__floor__・__ceil__／Decimal.as_integer_ratio。正確と実測した対照（float.as_integer_ratio、int 属性、math.isqrt、format の f/e/g/%＝実 CPython 自体が double 経由桁、hash 縮約・比較ハブの解消形）は保持。自己是正1件（fmtSpec 'g' 系の EXACT 化は実 CPython の double 経由桁と食い違ったため取り消し）。
- **B（VB が統合ツリー e71fc10 で裏付け）**：
  - DUI-R35-01：上限未適用は擬似言語だけでなく **cloudformation・powerautomate・uivision・powerautomatecloud の計5種別**だった（17種別×全入口の棚卸しを静的分類＋動的プローブ2段で実測し、有効入力の水増し形でも通常実行されることを確定）。5種別すべてに各入口の構造に合う形で LIMITS.source を適用し、再棚卸しで17種別全て適用済みを確認した。固定確認3点（100,000字＝通常実行／100,001字・100,176字＝上限エラー）は統合ツリーでも再現した。scan 入口の上限なしは全種別一律の現況として記録し、対象外とした理由を B 報告書に明記した。
  - 既存テストとの衝突1件（fix99-a2 G05-05 群：122,016字の生成プログラムで予算境界を検証）は、ノード構造・演算回数・結果値が不変な空白詰め同等形（64,110字）への宣言つきピン追随で処置した。
  - 記録 P3 1件：統合報告書106 §1・§4 の A1 見出し総数を「対象88件＝実施52（解消22／存続30）＋F2群36」へ訂正注記つきで訂正した（本報告書冒頭の一次資料でもある統合報告書106には、訂正後の数値と訂正注記が実在することを統括も確認した）。fix106-a1-report.md §0 の同表記は証跡のため書き換えず、訂正注記内に所在を記録した。
  - テスト固定：新規 `tests/fix107-b-m106-regression.test.js` に21件追加（M106-1：4／M106-2：3／M106-3：2／M106-4：4／M106-5：3／M106-5b：2／PY-BIGHASH-01：3）。期待値は実 CPython 3.12.3 と実エンジンの双方で突合済み。両TZ 21/21 pass を統合ツリーでも確認した。製品変更はこの家族では0件。hash の精度残余形は正確値で固定せず、その旨をテスト内と報告書に明記した。
- **A1（VB が統合ツリー e71fc10 で裏付け）**：対象226件は **解消6／変質2／存続218**。
  - G5-B 処置（コミット 305462d→統合 e71fc10）：機構を特定した（`lit-delu/popu-refeed-*` の捏造 KeyError は refeed 本体 `d[k]` の getdel98 フォーク由来で、その世界では反復自体が該当エントリを供給しないため KeyError 世界は実在しない）。getdel98 フォーク条件へ `!symIterHit106(obj, idx)` を追加し、生存保証をスナップショット引きのフォーク判定へ接続した。g05 lit 200 では FAB-CAND 13→5（解消6＝UNDET 化、変質2＝len が FAB→DROP で捏造は消滅）、対象外192件は不変。固定テスト新規8件（`tests/fix107-a1-g5b-refeed.test.js`）は統合ツリーで 8/8 pass。不採用案2件（isUnk 条件除去→DROP 悪化で撤回／delAmb 側 __reAdd103 免除→効果なし、mutAmb 側は不在証明を誤らせるため不採用）も実測つきで A1 報告書に記録した。
  - 存続218件の内訳：再欠陥化5（pop 担体処理が削除記録のエントリ同一性を切る疑いまで特定。保持基盤書き換えが必要）、TARGET69-FAB 7（refeed の unmatched 削除記録の保持規則＝保持基盤変更が必要）、F2群36（担体側 secondDel 被覆規則が未達）、SPURIOUS-OK 2（delFork97 taken パスが無記録＝del フォーク全般の意味論に触れる）、SURV-LEN 7（分岐相関の導入は「条件なしフォーク」前提の全パス列挙と衝突する旨を実測つきで記録）、G5-B 存続6（setdefu 群5＝mutAmb 側の不在証明、items DROP 1）、§6簇155（G5-B 処置後も遷移0）。範囲外の S境界2件／KeyError LOSS-PART 2件は現況維持を確認した。
- **カタログ全量再測（VB、正本分類器 analyze2.py、統合形 e71fc10）**：総欠陥 **14,500 → 14,393（−107）**。分布：FAB-VALUE 339→339／SPURIOUS-ERR 1,579→**1,039**／WORLD-DROP 862→**1,020**／MISSING-ERR 11,520→**11,795**／CHECK 200→200。捏造系総数（FAB＋SPURIOUS＋WORLD-DROP）は 2,780→**2,398**。
  - **A1 ランナー差分の裁定**：A1 は自ランナーで土台を 14,570件と数えたが、正本値は **14,500**。差分70件は旧 `analyze.py` が「省略します」を確定値扱いした FAB-VALUE の過大計数であり、70件全件が TRUNC マーカー含有を VB が機械確認した。A1 のアプリ出力データ自体は VB 実測と 64,024件全件同一（ランナーは健全、分類器の版差のみ）。A1 の絶対値 14,463 も同様に +70 を含み、正本では 14,393。
  - **遷移（A1 変更分、正本分類で ID 集合まで一致を VB が確認）**：815件＝改善355（SPURIOUS→清浄側。捏造フォーク除去）／欠陥→欠陥 212／**悪化248（OK／PARTIAL→MISSING-ERR、全件 delu/popu×refeed 系列）**。悪化248件は、オラクルに実在する KeyError の唯一の提示が行違いの捏造フォークだった形で、除去により後段消費側の既存 MISSING-ERR が露呈したもの（意味的には捏造除去＋既存欠陥の露出だが、分類上の悪化として全件列挙する。全 ID は `work/fix107/a1-work/gate-transitions.json` が正本）。免除の狭窄案は実測で無効を確認し撤回済み。§6簇155件は全量ゲートでも遷移0件。
  - 比較器の破壊注入チェックは3件とも PASS。
- **KeyError 正本ハーネス（VB、e71fc10）**：808集合の存続欠陥4件は現況維持（SPURIOUS-OK 2＝H-lit-q5-deldel／H-setitem-q5-deldel、LOSS-PART 2＝G-od-q5-get5／G-od-q5-get7）、2,690集合は欠陥0。バッチ106 VC と分類・生出力とも差分0で、新規破壊なし（捏造・喪失の両方向）。
- **直積・監視・基準系（VB、e71fc10）**：725セル ok 107／UNK 618／FAIL 0、拡張 ok 199／UNK 718／errOnly 108／FAIL 12（行出力はバッチ106 VC とバイト同一）。監視集合は変動0件（FUZZ1135 は APP-ERR 0／MISSING-ERR 3／APPSILENT 11、new484 は WORLD-DROP 7／PARTIAL-COVER 1、生出力も差分0）。SURV-LEN 7件は全件存続（アプリ {0,1,2} vs オラクル {0,1}）。

## §5 ゲート実測

- **最終ゲート（測定 HEAD fceff6c7、ファイル分割形・バイト均衡二分、ユニオン機械確認済み＝908ファイルで A∪B＝全件・交わり空）**：両TZとも **14,222件・fail 0**（pass 14,221／skip 1）。skip 1件は adv-b4-r-data2 の候補パス `~/workspace/advanced-inventory/` 未配置という配置条件によるもの（VB が e71fc10 で単独実行の pass 化も確認済み）。ベースライン 14,193件からの増加29件は本バッチの追加テスト（B 21件＋A1 8件）。
- native-audit：**all_passed（356 checks）**（最終形 fceff6c7 で再実行）。precache チェック：`[]`。ツリー clean。
- 経緯：統合形 e71fc10 の VB ゲートでは両TZとも 14,222件・**fail 1**・skip 1 だった。fail 1件は **バッチ107起因の回帰**と統括が裁定した：`tests/muse-fix-batch4-cfn.test.js` の R25-N4（深いネスト depth=1000、生成ソース約100万字）が B の cloudformation 上限追加で上限エラーに転落したもの（土台 18a8ddc では同ファイル 23/23 pass を VB が実測。B の関連テスト確認範囲にこのファイルが含まれていなかった＝fix99-a2 衝突と同型の見落とし）。処置は統括修復（1c797873）：検証対象の性質は「深いネストでも壊れない」ことであり、ブロック形 depth=1000 の生成ソースはインデント累積で約100万字と上限外だが、フロー形（7,897字）では同一のパーサ深度経路を通ることを統括が実測したうえで、depth=1000 をフロー形で固定する宣言つきピン追随とした（depth 50／200 のブロック形は不変）。修復後に同ファイルを両TZ 23/23 pass で確認し、最終形の全量ゲートで上記の結果を得た。

## §6 次回転（集中ラウンド F32／第36試行）への申し送り

- **A1 存続群（全 ID は A1 報告書と統合報告書106 §6-1 が正本）**：再欠陥化5件（最優先は FAB-VALUE 復帰の `upd1-updU_popx_delu_updU-getix`）、TARGET69-FAB 7件、F2群36件、SPURIOUS-OK 2件（`H-lit-q5-deldel`／`H-setitem-q5-deldel`）、SURV-LEN 7件（`RNDC-001`／`039`／`042`／`060`／`067`／`068`／`071`。分岐相関と全パス列挙の不変条件の衝突を解く設計変更が前提）、G5-B 存続8件（setdefu 群5＝`lit-delx_setdefu-{none,dictcall,copy,star}-getiu`、`lit-delu_updU-copy-getiu`、len 変質2＝`lit-{delu,popu}-refeed-len`、items DROP 1＝`lit-delu_popx-refeed-items`）。
- **悪化248件（全 ID は `work/fix107/a1-work/gate-transitions.json` が正本）**：A1 の捏造フォーク除去で露呈した既存 MISSING-ERR（全件 delu/popu×refeed 系列）。後段消費側が正当な KeyError 世界を提示できない既存欠陥であり、G5-B 存続機構と同一域。
- **§6簇155件**：refeed 系列の喪失方向（MISSING-ERR 152＋WORLD-DROP 3）。本バッチでも遷移0。G5-B 機構と分離不能という現況は不変。
- **カタログ残量**：総欠陥 14,393件（FAB-VALUE 339／SPURIOUS-ERR 1,039／WORLD-DROP 1,020／MISSING-ERR 11,795／CHECK 200）。捏造系 2,398ケース。証跡は `work/fix107/vb-work/vb-catalog-transitions.json` が正本。
- **KeyError 存続4件**：SPURIOUS-OK 2件＋LOSS-PART 2件（後者は範囲外のまま）。
- **A2 残件（観測事項3件、いずれも既存）**：math.floor(Fraction)／round(Fraction) のディスパッチ欠落（小さい Fraction でも土台で同一失敗の既存欠陥。大小無関係のため A2 範囲外。直接の __floor__／__ceil__ 呼び出しは本バッチの処置で大きな値でも一致）、random.indexArg の大きな整数 TypeError（観測のみ）、int.to_bytes の signed 位置引数受理（既存差異。キーワード形のバイト内容は処置後一致）。
- **範囲外のまま現況維持**：S境界2件（`lit-popx_setx_refeed-getiu`／`lit-popx_setx_refeed-len`）、e.args 未接続分（精度残余）、ハッシュ精度残余4セル、bisect lo/hi 巨大整数形、B の scan 入口の上限なし（全種別一律の現況として記録済み）。

## §7 自己検査集計

- 自己是正の通算（各レーン報告書の合計＋統括分）：**6件**。内訳：A2 1件（fmtSpec 'g' 系の EXACT 化取り消し）、B 2件、A1 1件（狭窄案の無効を自己検査中に実測で検出し撤回。不採用案2件の実測記録は A1 報告書 §4 に別途記録）、VB 1件（スクリプト移植時の相対パス解決ミスを自己検出・解消。測定値への影響なし）、統括 1件（VB 検出のゲート fail 1件を統括修復で処置。クラスタ側の見落としとして記録）。いずれも製品側の欠陥として残ったものではない（測定・報告書・テスト側を含む）。
- 注入検知：バッチ107通算**0件**（全レーンで、ツール出力・ファイル内容に権威を装う指示文言は現れなかった）。
- GitHub 書き込みは0件。状態ファイル（親専用）には一切触れていない。
- 収束との関係：本バッチは第35試行の是正であり、収束判定は行わない。次は集中ラウンド F32 を行い、その後全角度フルラウンド第36試行で収束判定（現行基準：収束基準（2026-12-04 ユーザー決定）：全角度フルラウンドで P1＝0件・P2≦10件・P3≦30件。ただし具体的なプログラムで誤った答えを出す形が1件でもあれば件数によらず収束としない）を実施する。二重監査の収束は未宣言。
