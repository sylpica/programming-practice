# 集中ラウンド F46（B側：全ゲートの実行）報告書

- 対象ツリー：`repo-reffix`、起点 HEAD **63cd51be**（記録工程136 完了時点）。
- 担当：全ゲートの実行（全スイート両TZ／native-audit／precache／記録系5ファイル両TZ／バッチ135新規機構の変異体検証）。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f46-evidence/`（`B-` 接頭辞）。
- 集中ラウンドの規律どおり、本報告書は収束判定を行わない。
- GitHub 書き込み 0件。製品コードの変更 0件（変異体検証はスクラッチコピー上で実施）。

## §1 全スイート（ファイル分割形・両TZ）

実施方法：`node --test --test-reporter=tap <file>` をファイルごとに実行する分割形。ファイル一覧を偶数／奇数の2ワーカーに分割し、進捗 TSV による再開可能形で実行した。証拠は `work/focus-f46-evidence/B-suite-*.tsv`。

| TZ | ファイル | テスト | pass | fail | skip |
|---|---|---:|---:|---:|---:|
| UTC | 964 | 15,726 | 15,725 | **0** | 1 |
| Asia/Tokyo | 964 | 15,726 | 15,725 | **0** | 1 |

両TZで完全一致。ファイル別行（テスト数／pass／fail／skip／終了コード）も両TZで全行一致し、ファイル集合も一致（964ファイル、重複なし）。

- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` の棚卸し照合（同ファイルは 3 pass／1 skipped）で、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件によるもの（ディレクトリ `~/workspace/advanced-inventory/` 自体の不在を本ラウンドでも実物確認済み。バッチ131 §8・F44-B・F45-B で確認済みの既知条件と同一）。fail 0 の不変条件を満たす。

## §2 バッチ135新規テスト78件の個別確認

全スイートのファイル別行で個別に確認した（UTC）：

| ファイル | テスト | pass | fail |
|---|---:|---:|---:|
| tests/fix135-csharp-rg1608.test.js | 5 | 5 | 0 |
| tests/fix135-python-decimal-context.test.js | 64 | 64 | 0 |
| tests/fix135-advanced-manifest-u1.test.js | 5 | 5 | 0 |
| tests/fix135-csharp-rg1610-wording.test.js | 4 | 4 | 0 |
| 合計 | 78 | 78 | 0 |

Asia/Tokyo でも同一の4ファイルが全 pass（5／64／5／4、合計78件・fail 0）。

## §3 native-audit

`python3 tests/native-audit.py`（PATH に `~/dotnet` を含め stdin を閉じて実行）：**all_passed: true**（checks 356、C# native 59/59、python_execution 217、exit 0）。証拠は `work/focus-f46-evidence/B-native-audit.log`。

## §4 precache

`node scripts/precache.mjs --check --format agent` → **`[]`**（差分なし）。

## §5 記録系テスト5ファイル両TZ

対象5ファイル（fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs）を単独実行：

| TZ | テスト | pass | fail |
|---|---:|---:|---:|
| UTC | 35 | 35 | 0 |
| Asia/Tokyo | 35 | 35 | 0 |

全スイート内のファイル別行でも両TZとも同5ファイルが全 pass（両TZとも 3／12／3／3／14、合計35件・fail 0）。

## §6 変異体検証（バッチ135新規機構）

スクラッチコピー（`work/focus-f46-evidence/B-scratch`）上で変異を単独適用→対象テスト実行→復元して検証した。ベースライン（無変異）では新規テスト4ファイル 78件全 pass。復元後は正本 `js/` と `diff -rq` で完全一致を確認済み。詳細は `work/focus-f46-evidence/B-mutation-results.md`。

| 変異 | 対象 | 結果 |
|---|---|---|
| MUT-A | メンバー定数解決器 `memberConstSrc135`（c-family.js、RG-1608）を先頭で `return null` とし不発化 | **KILLED**（rg1608 5件中4件 fail） |
| MUT-B | decimal `needInt` の `__exact` BigInt 解釈（impl-advanced-decimal.js、RG-1609）を除去し非安全整数は null を返す是正前の意味論へ差し戻し | **KILLED**（decimal-context 64件中42件 fail） |
| MUT-C | RG-1610 の静的記録（c-family.js の walk1610）を不発化（記録代入を `null` 代入へ変更） | **KILLED**（rg1610-wording 4件中2件 fail） |

**SURVIVED は 0件**（検出ギャップなし）。

留保：各変異の検出確認は、当該機構のためにバッチ135で追加された新規テストファイルに対して行った。全スイートの他ファイルが各変異を検出するかは未検証（変異体ごとの全スイート実行は行っていない）。MUT-C は静的記録側のみを無効化したもので、後処理側（提示文言の差し替え）単独の無効化は行っていない（記録がなければ後処理は発火しないため、機構全体の検出としては記録側の変異で代表させた）。U1 の manifest 新設（RG-1611）はファイル新設であり無効化変異の形を取らないため、本ラウンドの変異対象に含めていない。

## §7 運用記録

- UTC スイートは A側ラインとの CPU 競合下で約45分かけて完走した（再起動による中断なし、進捗 TSV で 964ファイルの重複なし・集合一致を確認）。
- JST スイートは実行中にランタイム再起動による SIGTERM で両ワーカーが停止した（652ファイル完了時点）。進捗 TSV からの再開ランナーで完走し、964ファイルの重複なし・集合一致と、UTC とのファイル別行の全行一致を機械確認した。
- プロンプトインジェクション検知：0件。
- A側の報告書ファイルには触れていない。製品コード・テストの変更 0件（変異体検証はスクラッチコピー上のみ）。
