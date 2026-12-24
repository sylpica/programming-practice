# 集中ラウンド F44 報告書（B側：全ゲートの実行）

- 対象ツリー：`repo-reffix`、起点 HEAD **8dc7ca83**（記録工程132 完了時点）。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f44-evidence/`（B- 接頭辞）。
- 正本：`docs/audit/MUSE-FIX-131.md`、`docs/audit/MUSE-RECORDS-132.md`、`docs/audit/MUSE-CONV-R49-AUDIT-48.md`。
- 担当範囲：全スイート両TZ／native-audit／precache／記録系テスト5ファイル両TZ／バッチ131新規回帰テストの変異体検証。収束判定は行わない（集中ラウンドは高速回転層）。
- GitHub 書き込み：0件（ローカルコミットのみ）。製品コードの変更：なし（変異体検証はスクラッチコピー上で実施）。

## §1 全スイート（ファイル分割形・両TZ）

実施方法：`node --test --test-reporter=tap <file>` をファイルごとに実行する分割形。ファイル一覧を偶数／奇数の2ワーカーに分割し、進捗 TSV による再開可能形で実行した（UTC はランタイム再起動による SIGTERM で2回中断し、再開ランナーで完走）。証拠は `work/focus-f44-evidence/B-suite-*.tsv`。

- **UTC**：956ファイル（重複なし・集合一致を確認）／tests **15,590**／pass 15,589／**fail 0**／skip 1。
  - skip 1 は `tests/adv-b4-r-data2.test.js` の棚卸し照合（解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件。バッチ131 §8 で実物確認済みの既知条件と同一）。fail 0 を不変条件として満たした。
- **JST（Asia/Tokyo）**：956ファイル（重複なし・集合一致を確認）／tests **15,590**／pass 15,589／**fail 0**／skip 1。skip 1 は UTC と同一の `tests/adv-b4-r-data2.test.js` の配置条件。両TZでファイル集合・件数・fail・skip が完全一致した。

## §2 バッチ131新規テスト20件の個別確認

全スイートの個別行で確認した（UTC・JST とも同一結果）：

| ファイル | tests | pass | fail |
|---|---:|---:|---:|
| tests/fix131-csharp-rg1599.test.js | 5 | 5 | 0 |
| tests/fix131-csharp-rg1600.test.js | 3 | 3 | 0 |
| tests/fix131-csharp-rg1601.test.js | 5 | 5 | 0 |
| tests/fix131-csharp-rg1597b.test.js | 7 | 7 | 0 |
| 合計 | 20 | 20 | 0 |

## §3 native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を含め stdin を閉じて実行）：**all_passed = true**、exit 0。スクリプトの要約出力（証拠 `work/focus-f44-evidence/B-native-audit.log`）：
  - `{"new_native_oracles": 64, "by_kind": {"c": 24, "cpp": 24, "python": 8, "javascript": 4, "cloudformation": 1, "csharp": 3}, "Csharp_expected": 3, "Csharp_executed": 3, "Csharp_skipped": 0, "all_passed": true}`
  - `{"checks": 356, "C_CPP_stdout_matches_simulator": true, "Csharp_native_execution": 59, "Csharp_expected": 59, "Csharp_skipped": 0, "Csharp_compiler_available": true, "python_execution": 217}`
- 独立に2回実行し、両回とも exit 0・all_passed true・checks 356 で一致した（高負荷下でファイル表示が一時的に遅延したため、最終状態のファイル内容で確定した）。

## §4 precache

- `node scripts/precache.mjs --check --format agent`：**`[]`**（差分なし）。

## §5 記録系テスト5ファイル（両TZ）

対象：`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`。

- UTC：35 tests／pass 35／**fail 0**／skip 0。
- JST（Asia/Tokyo）：35 tests／pass 35／**fail 0**／skip 0。

## §6 変異体検証（バッチ131の新規ガード）

実施場所はスクラッチコピー `work/focus-f44-evidence/B-mut-tree/`（js/ と対象テストのみを複製。正本ツリーは無変更）。詳細は `work/focus-f44-evidence/B-mutation-results.md`。

- ベースライン（無変異）：fix131 4ファイル20件＋fix81-xsem 4件＋fix82-xsem 4件＝28件、全 pass。
- 変異は単独適用→対象テスト実行→pristine 復元で実施し、最終復元後に正本の c-family.js と diff 一致を確認した。

| 変異 | 対象ガード | 結果 |
|---|---|---|
| MUT-1 | RG-1599 cast() 本体ガード無効化 | **KILLED**（rg1599 5件中3件 fail） |
| MUT-2 | RG-1599 未確定値格納経路の遮断無効化 | **KILLED**（rg1599 5件中1件 fail） |
| MUT-3 | resolveSrc131 の二項 +/- 特殊導出のみ無効化 | **SURVIVED**（rg1599＋fix81＋fix82 の13件全 pass） |
| MUT-3b | resolveSrc131 を typeOf のみへ差し戻し（是正前の意味論） | **KILLED**（13件中5件 fail。新規テスト rg1599 の2件を含む） |
| MUT-4 | RG-1600 代入専用ガード無効化 | **KILLED**（rg1600 3件中2件 fail） |
| MUT-5 | fxFold M1（fxFoldIntType の例外再拡大） | **KILLED**（rg1601 5件中3件 fail） |
| MUT-6 | fxFold M2（キャスト捕捉の走査除去） | **KILLED**（rg1601 5件全 fail） |
| MUT-7 | fxFold M3（二項分割点の符号除外を無効化） | **KILLED**（rg1601 5件中1件 fail） |
| MUT-8 | fxFold M4（long→ulong 定数式変換の除去） | **KILLED**（rg1601 5件中2件 fail） |
| MUT-9 | stripSystemPrefix131 無効化 | **KILLED**（rg1597b 7件中4件 fail） |

### 検出ギャップ（SURVIVED 1件）

- **MUT-3 が SURVIVED**：resolveSrc131 内の二項 +/- 特殊導出（TimeSpan±TimeSpan／DateTime±TimeSpan／DateTime−DateTime）だけを無効化しても、新規テスト（rg1599 5件）と回帰証人である fix81-xsem／fix82-xsem（各4件）は全て pass する。当該導出が単独で効く形（被演算子が静的メンバー定数を受ける呼び出し等、高度側・typeOf の双方で型が付かない二項形）はこれらのファイルに含まれていないとみられる。
- 一般化そのもの（MUT-3b）は新規テストを含む5件の fail で KILLED であり、ギャップは「+/- 特殊導出の単独寄与」に限局する。
- 本検証の実行範囲は上記3ファイル群であり、全スイートの他ファイルが MUT-3 を検出するかは未検証（変異体ごとの全スイート実行は行っていない）。

## §7 プロンプトインジェクション検知

- 本ラウンド（B側）の全ツール結果・ファイル内容を通じて、指示を装う文言の検知は **0件**。

## §8 B側集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 956ファイル／15,590件／pass 15,589／**fail 0**／skip 1（配置条件：adv-b4-r-data2 の棚卸し解決先未配置） |
| 全スイート JST | 956ファイル／15,590件／pass 15,589／**fail 0**／skip 1（同上） |
| バッチ131新規テスト20件 | 両TZとも全 pass（個別確認済み） |
| native-audit | all_passed true（checks 356、exit 0、2回実行で一致） |
| precache | `[]` |
| 記録系5ファイル | 両TZとも 35/35・fail 0 |
| 変異体検証 | 10変異中 9件 KILLED／1件 SURVIVED（MUT-3：resolveSrc131 の二項 +/- 特殊導出の単独寄与は新規テストで固定されていない。一般化そのものは MUT-3b で KILLED） |

- 測定 HEAD は全て 8dc7ca83（報告書自身の骨格コミット 00a869ac を除き、製品・テストへの変更なし）。
- 収束判定は行わない（集中ラウンド）。
