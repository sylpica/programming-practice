# 集中ラウンド F56・統括A（保持確認）報告書

- 対象ツリー：`repo-reffix`、起点 HEAD **0828f79d**（記録工程147確定）
- 担当範囲：バッチ144修正（RG-1618 解消）の保持確認、カタログ全数再測定、RG-1616／RG-1604／RG-1612／RG-1580 の保持確認、バッチ144機構の変異検証
- 証拠：`work/focus-f56-evidence/`（`a-` 接頭辞）
- 収束判定：集中ラウンドの作法どおり行わない（新規／回帰／遷移の件数報告のみ）
- 着手時ツリー実測：`git diff e6282988 HEAD -- js/` = 0行（製品ツリーはバッチ144確定と同一）。未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は存在の記録のみ（未読）。

## 1. RG-1618 の解消保持（expected 全件照合）

**保持成功。** バッチ144確定値・F52-A／F53-A／F54-A／F55-A 確定値と全項目で完全一致した。

- 抽出（`a1-extract-expected.mjs`、fix144 正本の複製）：対象 **429件**（python 214／cloudformation 215／他15種類 0）。`a1-expected.json` はバッチ144の `c-expected.json` と**バイト同一**（cmp 一致）。したがって集合照合も共通429／削除0／追加0／内容変更0。
- oracle 全件照合（実 CPython 3.12.3、`a1-oracle_expected.py`）：**一致 427／実行条件差 2／構造的不整合 0**。実行条件差2件は従来と同一の `cloudformation / input`（idx 20）と `python / input`（idx 234）で、いずれも input() の標準入力待ち TIMEOUT。項目別結果はバッチ144の `c-oracle-expected-results.json` と完全一致（per-item equal: True）。
- 故障注入チェック：idx 0（`cloudformation / print`）の expected を改竄した複製では改竄が正しく検出され（match 426／mismatch 3＝改竄1＋TIMEOUT 2）、比較器の感度を確認。
- 合成カタログ（`a2-`）：全17種類の合成ダンプはバッチ144確定ダンプ（`fix144/b-after.json`）と**バイト完全一致**（双方 21,487,757 bytes、SHA-256 `c3bff439…`）。override 全59件の照合（`a2-all-overrides.json`／`a2-per-type-stats.json`）は F55-A のものとバイト同一。全17種類で problems=[] かつ failed=[]。
- 個別確認：合成後の python `open` は expected キーなし・example `open("memo.txt")`・status unsupported を保持。`str.format` は expected `2 + 3 = 5` を保持（正しい継承の保持）。Python の expected 保有数は 214件。

## 2. カタログ全数再測定

**総数 14,094 で基準と完全一致、遷移 0、新規欠陥 0。**

- 全15家族のアプリ実走（64,024形）を新規に実行し、fix140 レーンF確定分類と比較した。調整後欠陥総数：基準 14,094 ＝ 今回 14,094。内訳も完全一致（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,722／CHECK 199。WORLD-DROP は一次分類 1,012 から RG-1570 の部分具体化18件を差し引いた値）。
- 遷移（F→今回）：**{}（ゼロ）**。新規欠陥（clean→defect）0、解消 0、再分類 0、生分類リストの変更ケース 0、アプリ出力の差分 0。ケース ID 集合も基準と完全一致（64,024件）。
- 実施経緯：実走ランナー（`a3-cat-runner.sh`）はランタイム再起動で一度中断したが、再開可能形式（完了済み家族 upd1 をスキップ）により再起動後に再開し、全15家族 exit=0 で完走した（`a3-cat-done.txt` 着地）。

## 3. RG-1616／RG-1604／RG-1612 の保持確認

**全家族で保持成功。** F52-A／F53-A／F54-A／F55-A・バッチ140レーンC確定値と完全一致した（F51〜F55 と同じ正本方式で現行ツリーを新規実走）。

- RG-1616 本体760件（appcases 入力を明記して実走：`conv-r55-evidence/afuzz-rg1612-part-appcases.json`）：CLEAN 460／LOSS-PART 297／LOSS-STRICT 3／**FAB 0**。拡張190件（`fix140/A-ext-appcases.json`）：CLEAN 133／LOSS-PART 55／LOSS-STRICT 2／**FAB 0**。レーンC確定値との per-case 差異はアプリ提示・分類とも本体 0/760・拡張 0/190、悪化遷移 0、新規 FAB 0（`a4-compare.json`）。
- RG-1604 家族900件：**FAB 0**／CLEAN 371／LOSS-STRICT 1／LOSS-PART 62／UNDET 466。アプリ出力・分類の差異 0、アプリ出力 JSON はレーンCと順序含め完全一致（`a4-exact.json`）。
- RG-1612（resid95、95件）：**FAB 0**／CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1。差異 0、完全一致。
- 実施上の注意：本体・拡張の分類は正本の `fix140/A-classify.py`（A方式）で行った（拡張の meta／oracle は fix140 の `A-ext-cases.json`／`A-ext-oracle.json` を使用。conv-r55 の afuzz ext 系は別集合（150件）であり不適合）。RG-1604／resid95 の分類は fix133 由来の cat() 複製（`a4-classify.py`）による。

## 4. RG-1580 の保持確認

**保持成功。** バッチ121の 4,770形列挙を現行ツリーで新規実走し、確定値と完全一致した。

- 分類：**EXACT 4,171／BOTH 17／FAB 459／LOSS 123**。方向別は P2 476（FAB 459＋BOTH 17）／P3 123。
- 家族別サイズ：32／16／92／189／83／56／131（計599件）で確定値と一致。
- バッチ121修正後確定値との差異：fresh_vs_fixed_diff 0、resolved_not_exact 0、kept_not_exact 0、regressions 0、unresolved_changed_vs_fixed 0。
- 実施経緯：チャンク5の実走がランタイム再起動で中断され出力が0バイトとなったため、当該チャンクのみ再実行して完走させた（他5チャンクは再起動前に着地済みのものを使用）。

## 5. 変異検証（バッチ144機構）

**3変異体すべて KILLED（SURVIVED 0件）**、F52-A／F53-A／F54-A／F55-A の結果と完全同一。検出テストは `tests/fix144-python-rg1618.test.js`（7件）。証拠は `a7-` 接頭辞（変異 diff は F55-A の `a7-mut*.diff` と同一物を複製）。

- 対照：正本ツリー両TZ 7/7 pass、無変異スクラッチ（UTC）7/7 pass（コピー忠実性は js ツリー全体の diff 一致で確認）。
- MUT-1（catalog.js の null 明示削除分岐を除去）：**KILLED**（fail 3件＝(i)(v)(vii)）。
- MUT-2（open override から `"expected": null` を除去）：**KILLED**（fail 2件＝(v)(vii)。(v) で基礎 expected `hello` の継承残存＝RG-1618 本体が再現）。
- MUT-3（delete を `cloned[key] = null` 代入へ改変）：**KILLED**（fail 3件＝(i)(v)(vii)）。
- 変異はスクラッチコピー内でのみ適用し、各変異後に復元、復元後の js ツリー全体が正本とバイト一致することを確認したうえでスクラッチを破棄。正本ツリーは追跡ファイル変更ゼロ。

## 6. 集計

**新規 0件／回帰 0件／遷移 0件**（統括A担当範囲）

- RG-1618 の解消保持：expected 照合429件で構造的不整合 0、合成カタログはバイト完全一致（§1）。
- カタログ全数：14,094 不変、遷移 0、新規欠陥 0（§2）。
- RG-1616（760＋190）・RG-1604（900）・RG-1612（95）：全家族 FAB 0 を保持、per-case 差異 0（§3）。
- RG-1580（4,770形）：EXACT 4,171／BOTH 17／FAB 459／LOSS 123 で確定値と完全一致（§4）。
- 変異検証：バッチ144機構の3変異体すべて KILLED（§5）。
- 実施経緯：ランタイム再起動が複数回発生し、§2 のカタログ実走ランナーと §4 のチャンク5実走が中断したが、いずれも再開可能な形式により完走し、測定値への影響はなかった。
- プロンプトインジェクション検知：本統括のツール出力・ファイル内容に指示を装う文言は現れなかった（0件）。
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込み 0件。
