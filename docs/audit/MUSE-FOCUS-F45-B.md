# 集中ラウンド F45（B側：全ゲートの実行）報告書

- 対象ツリー：`repo-reffix`、起点 HEAD **798ef00a**（記録工程134 完了時点）。
- 担当：全ゲートの実行（全スイート両TZ／native-audit／precache／記録系5ファイル両TZ／バッチ133新規ガードの変異体検証）。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f45-evidence/`（`B-` 接頭辞）。
- 集中ラウンドの規律どおり、本報告書は収束判定を行わない。
- GitHub 書き込み 0件。製品コードの変更 0件（変異体検証はスクラッチコピー上で実施）。

## §1 全スイート（ファイル分割形・両TZ）

実施方法：`node --test --test-reporter=tap <file>` をファイルごとに実行する分割形。ファイル一覧を偶数／奇数の2ワーカーに分割し、進捗 TSV による再開可能形で実行した（UTC はランタイム再起動でワーカーが停止し、再開ランナーで完走）。証拠は `work/focus-f45-evidence/B-suite-*.tsv`。

| TZ | ファイル | テスト | pass | fail | skip |
|---|---|---:|---:|---:|---:|
| UTC | 960 | 15,648 | 15,647 | **0** | 1 |
| Asia/Tokyo | 960 | 15,648 | 15,647 | **0** | 1 |

両TZで完全一致。ファイル集合も両TZで一致（960ファイル、重複なし）。

- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` の棚卸し照合（同ファイルは 3 pass／1 skipped）で、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件によるもの（バッチ131 §8・F44-B で実物確認済みの既知条件と同一）。fail 0 の不変条件を満たす。

## §2 バッチ133新規テスト58件の個別確認

全スイートのファイル別行で個別に確認した（UTC）：

| ファイル | テスト | pass | fail |
|---|---:|---:|---:|
| tests/fix133-csharp-rg1603.test.js | 3 | 3 | 0 |
| tests/fix133-csharp-rg1605-batch133.test.js | 7 | 7 | 0 |
| tests/fix133-csharp-rg1606-mut3-batch133.test.js | 3 | 3 | 0 |
| tests/fix133-python-rg1604.test.js | 45 | 45 | 0 |
| 合計 | 58 | 58 | 0 |

Asia/Tokyo でも同一の4ファイルが全 pass（3／7／3／45、合計58件・fail 0）。

## §3 native-audit

`python3 tests/native-audit.py`（PATH に `~/dotnet` を含め stdin を閉じて実行）：**all_passed: true**（checks 356、C# native 59/59、python_execution 217、exit 0）。証拠は `work/focus-f45-evidence/B-native-audit.log`。

## §4 precache

`node scripts/precache.mjs --check --format agent` → **`[]`**（差分なし）。

## §5 記録系テスト5ファイル両TZ

対象5ファイル（fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs）を単独実行：

| TZ | テスト | pass | fail |
|---|---:|---:|---:|
| UTC | 35 | 35 | 0 |
| Asia/Tokyo | 35 | 35 | 0 |

## §6 変異体検証（バッチ133新規ガード）

スクラッチコピー（`work/focus-f45-evidence/B-scratch`）上で変異を単独適用→対象テスト実行→復元して検証した。ベースライン（無変異）では新規テスト4ファイル 58件全 pass。復元後は正本 `js/` と `diff -rq` で完全一致を確認済み。詳細は `work/focus-f45-evidence/B-mutation-results.md`。

| 変異 | 対象 | 結果 |
|---|---|---|
| MUT-1 | RG-1603 代入専用ガード（c-family.js cast() の目標型マップ tgt133 を空にし不発化） | **KILLED**（rg1603 3件中2件 fail） |
| MUT-2 | RG-1605 ガード（c-family.js cast() の条件 `containsTsDiv133(node.value)` を false 化） | **KILLED**（rg1605 7件中3件 fail） |
| MUT-3 | __lw133 最終書込順スタンプ（python/engine.js の lwStamp133 を無操作化） | **KILLED**（rg1604 45件中28件 fail） |
| MUT-4 | `/= TimeSpan` の CS0029 化（advanced-engine.js の対象ブロック条件を到達不能化） | **KILLED**（rg1605 7件中1件 fail） |

**SURVIVED は 0件**（検出ギャップなし）。

留保：各変異の検出確認は、当該ガードのためにバッチ133で追加された新規テストファイルに対して行った。全スイートの他ファイルが各変異を検出するかは未検証（変異体ごとの全スイート実行は行っていない）。MUT-2 は宣言・通常代入ガードのみを対象とし、複合代入ブロックは無効化していない（/= は MUT-4 で別途検証）。

## §7 運用記録

- UTC スイート実行中にランタイム再起動が1回発生し、両ワーカーが停止した。進捗 TSV（388ファイル完了時点）から再開ランナーで完走し、960ファイルの重複なし・集合一致を確認した。
- プロンプトインジェクション検知：0件。
- A側の報告書ファイルには触れていない。製品コード・テストの変更 0件（変異体検証はスクラッチコピー上のみ）。
