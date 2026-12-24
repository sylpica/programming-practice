# 集中ラウンド F62・統括A 報告書（保持確認）

- ラウンド：F62（新ローテーション第61試行サイクルの集中ラウンド1周目、統括A＝保持確認）
- 起点 HEAD：5f3ca6b4（記録工程150確定）
- 製品ツリー確認：`git diff e6282988 HEAD -- js/` ＝ 0行（バッチ144確定以降、製品コード不変を着手時に実測）
- 証拠：`~/workspace/programming-practice-audit/work/focus-f62-evidence/`（`a-` 接頭辞）
- 収束判定：集中ラウンドの作法により行わない（新規／回帰／遷移の件数のみ報告）

## 1. RG-1618 の解消保持（expected 全件照合）

**保持成功。** バッチ144確定値・F52-A〜F61-A 確定値と全項目で一致した。

- 抽出（`a1-extract-expected.mjs`、fix144 正本の複製）：対象 **429件**（python 214／cloudformation 215／他15種類 0）。`a1-expected.json` はバッチ144の `c-expected.json` と**バイト同一**（cmp 一致）。したがって集合照合も共通429／削除0／追加0／内容変更0。
- oracle 全件照合（実 CPython 3.12.3、`a1-oracle_expected.py`）：**一致 427／実行条件差 2／構造的不整合 0**。実行条件差2件は従来と同一の `cloudformation / input`（idx 20）と `python / input`（idx 234）。本ラウンドでは stdin が閉じた状態で実走したため、両件は TIMEOUT ではなく EOFError として現れた（第59試行でも同型の出現形態が記録されている）。ペア自体の正しさは、入力「タロウ」を供給する独立経路で確認した：プログラムは供給名で挨拶文を正しく生成し、差異は対話端末のエコー（入力行の反響と改行）の有無のみである。項目別結果のバッチ144確定値との差分はこの2件の err 表現のみ。
- 故障注入チェック：idx 0（`cloudformation / print`）の expected を `__TAMPERED__` に改竄した複製では改竄が正しく検出され（match 426／mismatch 3＝改竄1＋実行条件差2）、比較器の感度を確認。
- 合成カタログ（`a2-`）：全17種類の合成ダンプはバッチ144確定ダンプ（`fix144/b-after.json`）と**バイト完全一致**（双方 21,487,757 bytes、SHA-256 `c3bff43945763e9b77d46413ba3666c84fab92c90771a5cb0d0b3ea4157e8462`）。override 全59件の照合（`a2-all-overrides.json`／`a2-per-type-stats.json`）は F61-A のものとバイト同一。全17種類で problems=[] かつ failed=[]。
- 個別確認：合成後の python `open` は expected キーなし・example `open("memo.txt")`・status unsupported を保持。`str.format` は expected `2 + 3 = 5` を保持（正しい継承の保持）。Python の expected 保有数は 214件。

## 2. カタログ全数再測定

**基準と完全一致（総数 14,094）。** 全15家族・64,024形を新規実走した（fix103 cp0-work の `run.mjs`、家族別出力 `a3-cat-app-*.json`、全家族 exit=0 で完走。実走ランナーは前任統括が起動し、フィニッシャーが完了まで引き継いだ）。分類・突合は `a3-cat-analyze.py`（fix140 F-cat-analyze の複製）で実施し、突合先はバッチ140レーンF確定値（`F-cat-class.json`）。

- primary 分類分布：UNDET 25,387／OK 18,022／PARTIAL-UNDET 6,503／WORLD-DROP 1,012／MISSING-ERR 11,722／CHECK 199／SPURIOUS-ERR 876／FAB-VALUE 303 — バッチ140確定値と全区分で完全一致。raw 分布も完全一致。
- RG-1570 調整（primary WORLD-DROP のうち記録カテゴリ分 18件を控除）後の欠陥総数：**14,094**（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,722／CHECK 199）で基準と完全一致。
- 遷移：**{}（ゼロ）**。新規欠陥（clean→defect）**0件**、解消 0件、再分類 0件、raw cls-list 変更 0件、アプリ出力差分 0件、ケース ID 集合は完全一致（64,024件）。

## 3. RG-1616／RG-1604／RG-1612 の保持確認

**保持成功（全家族 PASS）。** F52-A〜F61-A 確定値と完全一致した。測定方式は正本方式の再実行（RG-1616＝fix140 レーンA方式＋appcases 入力を明記、RG-1604／RG-1612＝fix133 `c2-enum-run.mjs`＋`cat()` 複製分類）。突合先はいずれもバッチ140レーンC確定ファイル。

- **RG-1616 本体 760件**：CLEAN 460／LOSS-PART 297／LOSS-STRICT 3／**FAB 0**。レーンC確定値との per-case 差異はアプリ提示 0／分類 0、悪化遷移 0、新規 FAB 0。
- **RG-1616 境界拡張 190件**：CLEAN 133／LOSS-PART 55／LOSS-STRICT 2／**FAB 0**。per-case 差異 0／0、悪化遷移 0、新規 FAB 0。
- **RG-1604 家族 900件**：CLEAN 371／UNDET 466／LOSS-PART 62／LOSS-STRICT 1／**FAB 0**。アプリ出力・分類の差異 0件。アプリ出力 JSON はレーンCファイルと順序含め完全一致（exact list equal = True）。なおバッチ133レーンCのアプリ出力ファイルとの比較では36件の差異が出るが、これはバッチ140で 'D' ワールドが回復した既知の構成変化（記録工程141で記録済み）であり、分類は完全一致する。
- **RG-1612（resid95）95件**：CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／**FAB 0**。アプリ出力・分類の差異 0件。アプリ出力 JSON はレーンCファイルと順序含め完全一致（exact list equal = True）。

## 4. RG-1580 の保持確認

**保持成功。** バッチ121の 4,770形列挙を新規実走し、確定値と全項目で完全一致した。

- 分類集計：**EXACT 4,171／BOTH 17／FAB 459／LOSS 123**（基準と完全一致）。
- 方向別：**P2 476**（FAB 459＋BOTH 17）／**P3 123**（LOSS）。
- 家族別サイズ：32／16／92／189／83／56／131（計 **599**、基準と完全一致）。
- バッチ121確定ツリー（fixed）との差分：fresh_vs_fixed_diff **0件**、regressions **0件**、resolved_not_exact 0件、kept_not_exact 0件、unresolved_changed_vs_fixed 0件。

## 5. 変異検証（バッチ144機構）

**3変異体すべて KILLED（SURVIVED 0件）**、F52-A〜F61-A の結果と完全同一。検出テストは `tests/fix144-python-rg1618.test.js`（7件）。証拠は `a7-` 接頭辞（変異 diff は F61-A の `a7-mut*.diff` と同一物を複製）。スクラッチコピーはワークスペース配下（`work/focus-f62-scratch/tree`）に置いた。

- 対照：正本ツリー両TZ 7/7 pass、無変異スクラッチ（UTC）7/7 pass（コピー忠実性は js ツリー全体の diff 一致で確認）。
- MUT-1（catalog.js の null 明示削除分岐を除去）：**KILLED**（fail 3件＝(i)(v)(vii)）。
- MUT-2（open override から `"expected": null` を除去）：**KILLED**（fail 2件＝(v)(vii)。(v) で基礎 expected `hello` の継承残存＝RG-1618 本体が再現）。
- MUT-3（delete を `cloned[key] = null` 代入へ改変）：**KILLED**（fail 3件＝(i)(v)(vii)）。
- 変異はスクラッチコピー内でのみ適用し、各変異後に復元、復元後の js／tests ツリー全体が正本とバイト一致することを確認したうえでスクラッチを破棄。正本ツリーは追跡ファイル変更ゼロ。

## 6. 集計

**新規 0件／回帰 0件／遷移 0件**

- §1 RG-1618 解消保持：成功（構造的不整合 0、合成カタログはバイト完全一致）。
- §2 カタログ全数再測定：総数 14,094 で基準と完全一致、遷移 0、新規欠陥 0。
- §3 RG-1616／RG-1604／RG-1612：全家族保持成功（いずれも FAB 0、per-case 差異 0）。
- §4 RG-1580：保持成功（EXACT 4,171／BOTH 17／FAB 459／LOSS 123、確定値と完全一致）。
- §5 変異検証：MUT-1／MUT-2／MUT-3 すべて KILLED（SURVIVED 0）。
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込み 0件。
- プロンプトインジェクション検知：フィニッシャーの作業範囲では 0件（ツール出力・ファイル内容に指示を装う文言は現れなかった）。
- 実施上の経緯（事実記録）：前任の統括Aは §1・§3・§4・§5 までをコミット（最終コミット 3c32d49a）した時点で最終回答なく終了した。§2 のカタログ実走ランナー（`a3-cat-runner.sh`）はその後も稼働を継続しており、フィニッシャーが引き継いで完走を確認し、分析（`a3-cat-analyze.py`）を実行して §2 と本集計を確定させた。測定値への影響はない。
