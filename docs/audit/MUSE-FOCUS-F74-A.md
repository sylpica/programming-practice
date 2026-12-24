# 集中ラウンド F74・統括A 報告書（保持確認）

- ラウンド：F74（現行サイクルの集中ラウンド1回目、統括A＝保持確認）
- 起点 HEAD：bc448b92（記録工程157確定）
- 製品ツリー確認：`git diff 95ffb764 HEAD -- js/` ＝ 0行（修正バッチ145製品コミット以降、製品コード不変を着手時に実測）
- 証拠：`~/workspace/programming-practice-audit/work/focus-f74-evidence/`（`a-` 接頭辞）
- 収束判定：集中ラウンドの作法により行わない（新規／回帰／遷移の件数のみ報告）

## 1. RG-1620 の解消保持＋RG-1622 の存続（家族全数 2,990件の再実行）

**保持成功。** 修正バッチ145の家族列挙（ケースファイルはバッチ145の `family-cases.json` とバイト同一を cmp で確認）を現行ツリーで新規実走し、バッチ145最終確定値（`work/fix145/verdicts-post7.json`）および F73-A 確定値（`work/focus-f73-evidence/a0-verdicts.json`）と per-case で完全一致した。

- アプリ実走（`a0-apprun.mjs`、2,990件完走）＋実 CPython 3.12.3 のオラクル（バッチ145の `oracle-out.json` を正本として使用）で分類（`a0-classify.py`）：**OK 1,318／FAB 1／LOSS 2／SPURIOUS-ERR 0／MISSING-ERR 0／UNDET-EXTRA 1,669／HARNESS 0**、非OK 1,672件 — バッチ145最終値・F73-A 確定値と全区分で完全一致。
- per-case 突合（`a0-compare.py`）：非OK 判定 1,672件の ID 集合はバッチ145確定値・F73-A 確定値の双方と完全一致し、各件の判定内容（class／fab／missing／presented）の差分は **0件**。解消した68件は全件保持されている。
- 残存欠陥は **RG-1622 登録の3件のみ**：`sys0101-popU`（LOSS、missing '20'）／`sys0446-popU`（FAB、fab '20'）／`tgt-del-aft-sdu-pop2`（LOSS、missing 'D'）— バッチ145確定値・レジスタ登録内容・第65試行の裁定（P2・1ケース／P3・2ケース）と完全一致し、3件とも存続を確認。
- 原典ケース（`orig-verbatim`）：アプリ提示 **["a"]**・nPaths 1 でオラクルと一致（解消保持）。同形の `tgt-orig-shape-popU` も ["a"] で一致。

## 2. カタログ全数再測定（新基準 14,058）

**新基準と完全一致（総数 14,058）。** 全15家族・64,024形を新規実走した（fix103 cp0-work の `run.mjs`、家族別出力 `a3-cat-app-*.json`、全15家族 exit=0 で完走。初回起動はサービス再起動で upd1 の途中に中断したが、再開可能ランナーの作法どおり再起動後に再実行し全家族を完走した。ランナー記録 HEAD は報告書コミット 923fb6c0 で、製品 js/ は起点 bc448b92 と同一）。分類・突合は `a3-cat-analyze.py`（fix140 F-cat-analyze の複製）で実施した。

- primary 分類分布：UNDET 25,385／OK 18,062／PARTIAL-UNDET 6,501／WORLD-DROP 976／MISSING-ERR 11,722／CHECK 199／SPURIOUS-ERR 876／FAB-VALUE 303 — 修正バッチ145確定値・F73-A 確定値と全区分で完全一致。raw 分布も完全一致。
- RG-1570 調整（primary WORLD-DROP のうち記録カテゴリ分 18件を控除）後の欠陥総数：**14,058**（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 958／MISSING-ERR 11,722／CHECK 199）で新基準と完全一致。
- バッチ145確定値（`work/fix145/a3-cat-class.json`）および F73-A 確定値（`work/focus-f73-evidence/a3-cat-class.json`）との per-case 突合（`a3-compare.py`）：ケース ID 集合は完全一致（64,024件）、分類の差分 **0件**、アプリ出力の差分 **0件**。
- 参考（バッチ140＝修正前基準との比較）：遷移は WORLD-DROP→UNDET 36／UNDET→OK 37／PARTIAL-UNDET→OK 3／UNDET→PARTIAL-UNDET 1（計77件）で、バッチ145自身の確定遷移集合と完全に同一（解消36件は全件保持）。新規欠陥（clean→defect）**0件**、再分類 0件。
- 本ラウンド基準（バッチ145確定値）からの遷移：**0件**。

## 3. RG-1616／RG-1604／RG-1612 の保持確認

**保持成功（全家族 PASS）。** F52-A〜F73-A 確定値およびバッチ140レーンC確定値と完全一致した。測定方式は正本方式の再実行（RG-1616＝fix140 レーンA方式＋appcases 入力をアプリ入力として使用、RG-1604／RG-1612＝fix133 `c2-enum-run.mjs`＋`cat()` 複製分類）。

- **RG-1616 本体 760件**：CLEAN 460／LOSS-PART 297／LOSS-STRICT 3／**FAB 0**。レーンC確定値との per-case 差異はアプリ提示 0／分類 0、悪化遷移 0、新規 FAB 0（`a4-compare.py`）。
- **RG-1616 境界拡張 190件**：CLEAN 133／LOSS-PART 55／LOSS-STRICT 2／**FAB 0**。per-case 差異 0／0、悪化遷移 0、新規 FAB 0。
- **RG-1604 家族 900件**：CLEAN 371／UNDET 466／LOSS-PART 62／LOSS-STRICT 1／**FAB 0**。アプリ出力・分類の差異 0件。アプリ出力 JSON はレーンCファイルと順序含め完全一致（exact list equal = True、`a4-exact.py`）。
- **RG-1612（resid95）95件**：CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／**FAB 0**。アプリ出力・分類の差異 0件。アプリ出力 JSON はレーンCファイルと順序含め完全一致（exact list equal = True）。

## 4. RG-1580 の保持確認

**保持成功。** バッチ121の 4,770形列挙を新規実走し、確定値と全項目で完全一致した。

- 分類集計：**EXACT 4,171／BOTH 17／FAB 459／LOSS 123**（基準と完全一致）。
- 方向別：**P2 476**（FAB 459＋BOTH 17）／**P3 123**（LOSS）。
- 家族別サイズ：32／16／92／189／83／56／131（計 **599**、基準と完全一致）。
- バッチ121確定ツリー（fixed）との差分：fresh_vs_fixed_diff **0件**、regressions **0件**、resolved_not_exact 0件、kept_not_exact 0件、unresolved_changed_vs_fixed 0件。

## 5. RG-1618 の解消保持（expected 全件照合）

**保持成功。** バッチ144確定値・F52-A〜F73-A 確定値と全項目で一致した。

- 抽出（`a1-extract-expected.mjs`、fix144 正本の複製）：対象 **429件**（python 214／cloudformation 215／他15種類 0）。`a1-expected.json` はバッチ144の `c-expected.json` および F73-A の抽出と**バイト同一**（cmp 一致）。したがって集合照合も共通429／削除0／追加0／内容変更0。
- oracle 全件照合（実 CPython 3.12.3、`a1-oracle_expected.py`、独立サブプロセス実走）：**一致 427／実行条件差 2／構造的不整合 0**。実行条件差2件は従来と同一の `cloudformation / input`（idx 20）と `python / input`（idx 234）で、本ラウンドでは stdin 継承下で TIMEOUT として出現した（出現形態は環境依存。ペア自体の正しさは従来ラウンドで入力供給の独立経路により確認済みのものと同一ペア・同一内容である）。
- 故障注入チェック：idx 0（`cloudformation / print`）の expected を `__TAMPERED__` に改竄した複製では改竄が正しく検出され（match 426／mismatch 3＝改竄1＋実行条件差2）、比較器の感度を確認。
- 合成カタログ（`a2-`）：全17種類の合成ダンプ（`a2-dump-catalogs.mjs`）はバッチ144確定ダンプ（`fix144/b-after.json`）と**バイト完全一致**（双方 21,487,757 bytes、SHA-256 `c3bff43945763e9b77d46413ba3666c84fab92c90771a5cb0d0b3ea4157e8462`）。override 全59件の照合（`a2-all-overrides.json`／`a2-per-type-stats.json`／`a2-individual.json`）は F73-A のものとバイト同一。全17種類で problems=[] かつ failed=[]。
- 個別確認：合成後の python `open` は expected キーなし・example `open("memo.txt")`・status unsupported を保持。`str.format` は expected `2 + 3 = 5` を保持（正しい継承の保持）。Python の expected 保有数は 214件。

## 6. 変異検証（バッチ145機構）

**3変異体すべて KILLED（SURVIVED 0件）**。検出テストは `tests/fix145-python-rg1620.test.js`（28件）。証拠は `a7-` 接頭辞（変異は `a7-mutate.py` で適用、diff を保存）。スクラッチコピーはワークスペース配下（`work/focus-f74-scratch/tree`、js／tests／package.json のみ複製し、コピー忠実性は js／tests ツリー全体の diff 一致で確認）に置いた。

- 対照：正本ツリー両TZ 28/28 pass、無変異スクラッチ（UTC）28/28 pass。
- MUT-1（勝者規則 `sdForkVal145` を最終書込み順のみの判定へ戻す＝被覆・条件付き側の規則を無効化）：**KILLED**（fail 12件。原典ケース `orig-verbatim` を含む）。
- MUT-2（標識失効を無効化：`dictSetEq`／`dictSetIndet94` 両集約点の `__sdAmb98` フィルタを不発化）：**KILLED**（fail 3件＝tgt-owr-conc-popU／tgt-owr-conc-pop2／sys0131-popU）。
- MUT-3（get の `candSd105` ガード無効化：条件付きヒットの単一化条件から削除被覆の除外 `!delAmbGet99i` を除去）：**KILLED**（fail 1件＝sys0517-getU）。
- 変異はスクラッチコピー内でのみ適用し、各変異後に復元、復元後の js ツリー全体が正本とバイト一致することを確認した。正本ツリーは追跡ファイル変更ゼロ。
- fail 件数・対象はいずれも F68-A・F69-A・F70-A・F71-A・F72-A・F73-A の確定値と完全一致（fail 集合の diff で実測）。

## 7. 集計

**新規 0件／回帰 0件／遷移 0件**

- §1 RG-1620 解消保持＋RG-1622 存続：成功（家族 2,990件の判定がバッチ145確定値・F73-A 確定値と per-case 完全一致、残存は RG-1622 の3件のみ、原典ケースは ["a"] で一致）。
- §2 カタログ全数再測定：総数 14,058 で新基準と完全一致、バッチ145確定値・F73-A 確定値との per-case 差分 0、新規欠陥 0。
- §3 RG-1616／RG-1604／RG-1612：全家族保持成功（いずれも FAB 0、per-case 差異 0）。
- §4 RG-1580：保持成功（EXACT 4,171／BOTH 17／FAB 459／LOSS 123、確定値と完全一致）。
- §5 RG-1618 解消保持：成功（構造的不整合 0、合成カタログはバイト完全一致）。
- §6 変異検証：MUT-1／MUT-2／MUT-3 すべて KILLED（SURVIVED 0、fail 内訳も F68-A・F69-A・F70-A・F71-A・F72-A・F73-A と一致）。
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込み 0件。
- プロンプトインジェクション検知：本統括の作業範囲では 0件（ツール出力・ファイル内容に指示を装う文言は現れなかった）。
