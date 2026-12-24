# 集中ラウンド F61・統括A 報告書（保持確認）

- ラウンド：F61（新ローテーション第61試行サイクルの集中ラウンド2周目、統括A＝保持確認）
- 起点 HEAD：0280cd76（F60-B 確定。着手時点の実 HEAD は F61-B 骨格コミット 260770e6 で、その下に 0280cd76 を含む）
- 製品ツリー確認：`git diff e6282988 HEAD -- js/` ＝ 0行（バッチ144確定以降、製品コード不変を着手時に実測）
- 証拠：`~/workspace/programming-practice-audit/work/focus-f61-evidence/`（`a-` 接頭辞）
- 収束判定：集中ラウンドの作法により行わない（新規／回帰／遷移の件数のみ報告）

## 1. RG-1618 の解消保持（expected 全件照合）

**保持成功。** バッチ144確定値・F52-A〜F60-A 確定値と全項目で完全一致した。

- 抽出（`a1-extract-expected.mjs`、fix144 正本の複製）：対象 **429件**（python 214／cloudformation 215／他15種類 0）。`a1-expected.json` はバッチ144の `c-expected.json` および F60-A の対象リストと**バイト同一**（cmp 一致）。したがって集合照合も共通429／削除0／追加0／内容変更0。
- oracle 全件照合（実 CPython 3.12.3、`a1-oracle_expected.py`）：**一致 427／実行条件差 2／構造的不整合 0**。実行条件差2件は従来と同一の `cloudformation / input`（idx 20）と `python / input`（idx 234）で、いずれも input() の標準入力待ち TIMEOUT。項目別結果は F60-A の結果と完全一致（per-item equal: True）。
- 故障注入チェック：idx 0（`cloudformation / print`）の expected を `__TAMPERED__` に改竄した複製では改竄が正しく検出され（match 426／mismatch 3＝改竄1＋TIMEOUT 2）、比較器の感度を確認。
- 合成カタログ（`a2-`）：全17種類の合成ダンプはバッチ144確定ダンプ（`fix144/b-after.json`）と**バイト完全一致**（双方 21,487,757 bytes、SHA-256 `c3bff43945763e9b77d46413ba3666c84fab92c90771a5cb0d0b3ea4157e8462`）。override 全59件の照合（`a2-all-overrides.json`／`a2-per-type-stats.json`）は F60-A のものとバイト同一。全17種類で problems=[] かつ failed=[]。
- 個別確認：合成後の python `open` は expected キーなし・example `open("memo.txt")`・status unsupported を保持。`str.format` は expected `2 + 3 = 5` を保持（正しい継承の保持）。Python の expected 保有数は 214件。

## 2. カタログ全数再測定

**基準と完全一致。** 全15家族・64,024形を新規実走し、fix140 レーンF確定分類と比較した。ケース ID 集合は基準と完全一致。

- 調整後欠陥総数 **14,094 ＝ 基準 14,094**、内訳も完全一致：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994（一次分類 1,012 − RG-1570 部分具体化18件）／MISSING-ERR 11,722／CHECK 199。
- 遷移 {}（ゼロ）、新規欠陥（clean→defect）0、解消 0、再分類 0、生分類リスト変更 0、アプリ出力差分 0。

## 3. RG-1616／RG-1604／RG-1612 の保持確認

**保持成功（全家族 PASS）。** F52-A〜F60-A 確定値と完全一致した。測定方式は正本方式の再実行（RG-1616＝fix140 レーンA方式＋appcases 入力を明記、RG-1604／RG-1612＝fix133 `c2-enum-run.mjs`＋`cat()` 複製分類）。突合先はいずれもバッチ140レーンC確定ファイル。

- **RG-1616 本体 760件**：CLEAN 460／LOSS-PART 297／LOSS-STRICT 3／**FAB 0**。レーンC確定値との per-case 差異はアプリ提示 0／分類 0、悪化遷移 0、新規 FAB 0。
- **RG-1616 境界拡張 190件**：CLEAN 133／LOSS-PART 55／LOSS-STRICT 2／**FAB 0**。per-case 差異 0／0、悪化遷移 0、新規 FAB 0。
- **RG-1604 家族 900件**：CLEAN 371／UNDET 466／LOSS-PART 62／LOSS-STRICT 1／**FAB 0**。アプリ出力・分類の差異 0件。アプリ出力 JSON はレーンCファイルと順序含め完全一致（exact list equal = True）。
- **RG-1612（resid95）95件**：CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／**FAB 0**。アプリ出力・分類の差異 0件。アプリ出力 JSON はレーンCファイルと順序含め完全一致（exact list equal = True）。

## 4. RG-1580 の保持確認

**保持成功。** バッチ121の 4,770形列挙を新規実走し、確定値と全項目で完全一致した。

- 分類集計：**EXACT 4,171／BOTH 17／FAB 459／LOSS 123**（基準と完全一致）。
- 方向別：**P2 476**（FAB 459＋BOTH 17）／**P3 123**（LOSS）。
- 家族別サイズ：32／16／92／189／83／56／131（計 **599**、基準と完全一致）。
- バッチ121確定ツリー（fixed）との差分：fresh_vs_fixed_diff **0件**、regressions **0件**、resolved_not_exact 0件、kept_not_exact 0件、unresolved_changed_vs_fixed 0件。

## 5. 変異検証（バッチ144機構）

**3変異体すべて KILLED（SURVIVED 0件）**、F52-A〜F60-A の結果と完全同一。検出テストは `tests/fix144-python-rg1618.test.js`（7件）。証拠は `a7-` 接頭辞（変異 diff は F60-A の `a7-mut*.diff` と同一物を複製）。スクラッチコピーはワークスペース配下（`work/focus-f61-scratch/tree`）に置いた。

- 対照：正本ツリー両TZ 7/7 pass、無変異スクラッチ（UTC）7/7 pass（コピー忠実性は js ツリー全体の diff 一致で確認）。
- MUT-1（catalog.js の null 明示削除分岐を除去）：**KILLED**（fail 3件＝(i)(v)(vii)）。
- MUT-2（open override から `"expected": null` を除去）：**KILLED**（fail 2件＝(v)(vii)。(v) で基礎 expected `hello` の継承残存＝RG-1618 本体が再現）。
- MUT-3（delete を `cloned[key] = null` 代入へ改変）：**KILLED**（fail 3件＝(i)(v)(vii)）。
- 変異はスクラッチコピー内でのみ適用し、各変異後に復元、復元後の js／tests ツリー全体が正本とバイト一致することを確認したうえでスクラッチを破棄。正本ツリーは追跡ファイル変更ゼロ。

## 6. 集計

- **新規 0件／回帰 0件／遷移 0件**（統括A担当範囲）
- §1 RG-1618 解消保持：保持成功（expected 照合 429件で構造的不整合 0、合成カタログはバッチ144確定ダンプとバイト一致）
- §2 カタログ全数再測定：総数 14,094・内訳とも基準と完全一致、遷移 0
- §3 RG-1616／RG-1604／RG-1612：全家族で FAB 0 を保持、per-case 差異 0
- §4 RG-1580：EXACT 4,171／BOTH 17／FAB 459／LOSS 123 で確定値と完全一致
- §5 変異検証：バッチ144機構の3変異体すべて KILLED
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込み 0件。プロンプトインジェクション検知 0件。
