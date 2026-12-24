# 集中ラウンド F84・統括A 報告書（保持確認）

- ラウンド：F84（現行サイクルの集中ラウンド、統括A＝保持・測定側）
- 起点 HEAD：3f90ea46（記録工程162 完了）
- 製品ツリー確認：`git diff 95ffb764 HEAD -- js/` ＝ 0行（修正バッチ145製品コミット以降、製品コード不変を着手時に実測）
- 証拠：`~/workspace/programming-practice-audit/work/focus-f84-evidence/`（`a-` 接頭辞）
- 収束判定：集中ラウンドの作法により行わない（新規／回帰／遷移の件数のみ報告）
- 基準値：F83／第72試行の確定値（カタログ欠陥 14,058＝FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 調整後 958（primary 976）／MISSING-ERR 11,722／CHECK 199、レジスタ 45,345件／1,622グループ）

## 1. カタログ全件照合（基準 14,058）

**基準と完全一致（総数 14,058、内訳5クラスも完全一致）。** 全15家族・64,024形を新規実走した（fix103 cp0-work の `run.mjs`、家族別出力 `a3-cat-app-*.json`、全15家族完走）。

- primary 分類分布：UNDET 25,385／OK 18,062／PARTIAL-UNDET 6,501／WORLD-DROP 976／MISSING-ERR 11,722／CHECK 199／SPURIOUS-ERR 876／FAB-VALUE 303 — 修正バッチ145確定値・F83-A 確定値と全区分で完全一致。分類ファイル（`a3-cat-class.json`）とアプリ出力統合ファイル（`a3-cat-app-all.json`）は F83-A のものと**バイト同一**。
- RG-1570 調整（primary WORLD-DROP のうち記録カテゴリ分 18件を控除）後の欠陥総数：**14,058**（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 958／MISSING-ERR 11,722／CHECK 199）で基準と完全一致。差分のある項目は **0件**（全件列挙を要する差分なし）。
- バッチ145確定値（`work/fix145/a3-cat-class.json`）および F83-A 確定値との per-case 突合（`a3-compare.py`）：ケース ID 集合は完全一致（64,024件）、分類の差分 **0件**、アプリ出力の差分 **0件**。
- **比較子の破壊注入チェック（`a3-injection.py`）**：未改竄の現行結果では分類差分 0・アプリ出力差分 0。分類1件（`cmUpd1-clear-eq` の cls を改竄）では検出差分は当該1件のみ（余分な差分 0）、アプリ出力1件の改竄でも検出差分は当該1件のみ（余分な差分 0）。比較子が実際に差分を検出できることを確認した。
- 参考（バッチ140＝修正前基準との比較）：遷移77件はバッチ145自身の確定遷移集合と完全に同一（遷移ファイル `a3-cat-transitions.json` も F83-A とバイト同一）。新規欠陥（clean→defect）**0件**。
- 本ラウンド基準（バッチ145確定値）からの遷移：**0件**。
- 実行上の注記：初回起動の a3 ドライバは lit 家族の実走途中（進捗カウンタ 8,700 時点）でランタイム再起動により停止した。再開可能ランナーの作法どおりドライバを再起動し、完走済みの upd1 家族（出力は F83-A とバイト同一）をスキップして残り14家族を完走させた。部分成果の喪失なし、最終値への影響なし（分類・アプリ出力とも F83-A とバイト同一であることが完全性の裏付け）。

## 2. 解消保持の再確認（RG-1620／RG-1616／RG-1618／RG-1604）

### RG-1620（家族全数 2,990件の再実行）

**保持成功。** 家族列挙（ケースファイル `a0-family-cases.json` は F83-A のものと同一）を現行ツリーで新規実走し、バッチ145最終確定値（`work/fix145/verdicts-post7.json`）および F83-A 確定値（`work/focus-f83-evidence/a0-verdicts.json`）と per-case で完全一致した。

- アプリ実走（`a0-apprun.mjs`、2,990件完走）＋実 CPython 3.12.3 のオラクル（バッチ145の `oracle-out.json` を正本として使用）で分類（`a0-classify.py`）：**OK 1,318／FAB 1／LOSS 2／SPURIOUS-ERR 0／MISSING-ERR 0／UNDET-EXTRA 1,669／HARNESS 0**、非OK 1,672件 — バッチ145最終値・F83-A 確定値と全区分で完全一致。判定ファイル（`a0-verdicts.json`）とアプリ出力（`a0-app-out.json`）は F83-A のものと**バイト同一**。
- per-case 突合（`a0-compare.py`）：非OK 判定 1,672件の ID 集合はバッチ145確定値・F83-A 確定値の双方と完全一致し、各件の判定内容の差分は **0件**。
- 残存欠陥は **RG-1622 登録の3件のみ**（§3）。原典ケース（`orig-verbatim`）：アプリ提示 **["a"]**・nPaths 1 でオラクルと一致（解消保持）。同形の `tgt-orig-shape-popU` も ["a"] で一致。

### RG-1616／RG-1604

**保持成功（全家族 PASS）。** F83-A 確定値およびバッチ140レーンC確定値と完全一致した。

- **RG-1616 本体 760件**：CLEAN 460／LOSS-PART 297／LOSS-STRICT 3／**FAB 0**。レーンC確定値との per-case 差異はアプリ提示 0／分類 0、悪化遷移 0、新規 FAB 0（`a4-compare.py`）。
- **RG-1616 境界拡張 190件**：CLEAN 133／LOSS-PART 55／LOSS-STRICT 2／**FAB 0**。per-case 差異 0／0、悪化遷移 0、新規 FAB 0。
- **RG-1604 家族 900件**：CLEAN 371／UNDET 466／LOSS-PART 62／LOSS-STRICT 1／**FAB 0**。per-case 分類差分 0件、アプリ出力は exact list equal = True（`a4-exact.py`）。なお分類スクリプトの生形式比較行は F83-A の同一ログと同型の不変アーティファクトであり、正本の照合（分類差分 0・exact 一致）が判定根拠である。
- 参考（担当範囲外だが同一レーンで実走）：**RG-1612（resid95）95件**：CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／**FAB 0**、exact list equal = True、差異 0件。

### RG-1618

**保持成功。** バッチ144確定値・F83-A 確定値と全項目で一致した。

- 抽出（`a1-extract-expected.mjs`）：対象 **429件**（python 214／cloudformation 215／他15種類 0）。`a1-expected.json` はバッチ144の `c-expected.json` および F83-A の抽出と**バイト同一**（cmp 一致）。
- oracle 全件照合（実 CPython 3.12.3、`a1-oracle_expected.py`）：**一致 427／実行条件差 2／構造的不整合 0**。実行条件差2件は従来と同一の `cloudformation / input`（idx 20）と `python / input`（idx 234、input() の TIMEOUT として出現）。
- 故障注入チェック：idx 0 の expected を `__TAMPERED__` に改竄した複製では改竄が正しく検出された（mismatch 3＝改竄1＋実行条件差2）。
- 合成カタログ（`a2-`）：全17種類の合成ダンプ（`a2-dump-catalogs.mjs`）はバッチ144確定ダンプ（`fix144/b-after.json`）と**バイト完全一致**。override 全59件の照合ファイル（`a2-all-overrides.json`／`a2-per-type-stats.json`／`a2-individual.json`）は F83-A のものとバイト同一。

## 3. RG-1622 の存続確認（3件）

**3件とも真値ピンどおりに存続（解消・悪化いずれもなし）。** §2 の家族全数再実行の残存として実測：

- `sys0101-popU`（LOSS、missing '20'）：アプリ提示 ["a"]、オラクル ["20","a"]。
- `sys0446-popU`（FAB、fab '20'）：アプリ提示 ["20","D"]、オラクル ["D"]。
- `tgt-del-aft-sdu-pop2`（LOSS、missing 'D'）：アプリ提示 ["20"]、オラクル ["20","D"]。

いずれも真値ピン・レジスタ登録内容・第65試行の裁定（P2・1ケース／P3・2ケース）と完全一致。

## 4. RG-1580 の 599形

**保持成功（599形は同一）。** バッチ121の 4,770形列挙を新規実走し、確定値と全項目で完全一致した。

- 分類集計：**EXACT 4,171／BOTH 17／FAB 459／LOSS 123**（基準と完全一致）。
- 方向別：**P2 476**（FAB 459＋BOTH 17）／**P3 123**（LOSS）。
- 家族別サイズ：組成破棄 32／pop→DU 16／C2S 92／C2U 189／CIN 83＋56＝139／S-C2S 131（計 **599**、基準の構成内訳と完全一致）。
- バッチ121確定ツリー（fixed）との差分：fresh_vs_fixed_diff **0件**、regressions **0件**、resolved_not_exact 0件、kept_not_exact 0件、unresolved_changed_vs_fixed 0件。

## 5. 変異テスト（MUT-1/2/3）

**3変異体すべて KILLED（SURVIVED 0件）**。検出テストは `tests/fix145-python-rg1620.test.js`（28件）。証拠は `a7-` 接頭辞。スクラッチコピーはワークスペース配下（`work/focus-f84-scratch/tree`）。

- 対照：正本ツリー（スクラッチ無変異）両TZ（UTC／Asia/Tokyo）28/28 pass。
- MUT-1（勝者規則 `sdForkVal145` を最終書込み順のみの判定へ戻す）：**KILLED**（fail 12件）。
- MUT-2（標識失効を無効化）：**KILLED**（fail 3件）。
- MUT-3（get の `candSd105` ガード無効化）：**KILLED**（fail 1件）。
- fail 集合は F83-A の確定値と完全一致（fail ファイルのソート後 diff で実測）。変異はスクラッチコピー内でのみ適用し、各変異後に復元、復元後の js ツリー全体が正本とバイト一致（restore-diff-lines=0）。

## 6. XSEM ラティス 814セル

**差分 0（保持成功）。** 814セルを新規実走（`a8-xsem-run.sh`、証拠は `a8-` 接頭辞・`xsem-cells/`）し、バッチ127後の基準26件（F42〜F49・第51〜69試行分）すべてと照合した（`a8-xsem-compare.py`）。

- 全26照合元で 4タプル・3タプルとも差分 **0**。
- 破壊注入チェック2形 PASS：基準側への改竄（victim 3件）では clean_diff=0／injected_diff=3 で改竄箇所のみ検出、現行側出力への改竄（victim 1件）でも当該1件のみ検出。
- record126 セル・D3 ピンセル（10セル）の提示内容も基準と同一。

## 7. 集計

- **新規 0件／回帰 0件／遷移 0件**（本ラウンド基準＝バッチ145確定値）。
- カタログ欠陥 14,058（内訳5クラスとも基準と完全一致、比較子の破壊注入チェック PASS）。
- 解消保持：RG-1620／RG-1616／RG-1618／RG-1604 すべて保持成功。RG-1622 の3件は真値ピンどおり存続。RG-1580 の599形は同一。MUT-1/2/3 は全件 KILLED。XSEM ラティス814セルは差分 0。
- プロンプトインジェクション検知：**0件**（本統括の作業範囲のツール出力・ファイル内容に指示を装う文言は現れなかった）。
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込み 0件。`MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
