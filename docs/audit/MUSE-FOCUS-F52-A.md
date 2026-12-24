# 集中ラウンド F52 報告書（統括A）

- 対象ツリー：`repo-reffix`、起点 HEAD `5efe607f`（修正バッチ144確定時点）。実測 HEAD はその子コミット `a1a93ea3`（本報告書骨格）で、差分は `docs/audit/MUSE-FOCUS-F52-A.md` のみ、`git diff 5efe607f HEAD -- js/` = 0行を全レーンで実測。測定実体は起点と同一。
- 証拠ディレクトリ：`work/focus-f52-evidence/`（`a1-`〜`a5-` 接頭辞）。
- 担当範囲：バッチ144修正（RG-1618）の保持確認（RG-1618 解消保持／明示削除機構の保持／カタログ全数再測定／RG-1616 家族・RG-1604 家族・RG-1612 の不変条件）＋変異検証。
- 本ラウンドはユーザーの回転引き上げ指示（2026-12-17）で新設された「修正直後の1周目」の集中ラウンドである。
- 集中ラウンドは高速回転層であり、**収束判定は行わない**（新規／回帰／遷移の件数報告のみ）。
- 状態：**完了**（2026-12-17。全レーン完走）。

## §1 RG-1618 の解消保持（expected 全件照合の再実行）

（レーン a1、証跡 `work/focus-f52-evidence/a1-*`。測定方式はバッチ144レーンCの正本＝`c-extract-expected.mjs`＋`c-oracle_expected.py` を無改変で複製し現行ツリーで再実行。オラクルは実 CPython 3.12.3、独立サブプロセス、timeout 20s、handler スタブ追加、strip 完全一致）

- **保持成功**。対象は **429件**（python 214＋cloudformation 215、他15種類 0）でバッチ144確定値と一致。
- 結果内訳：**一致 427／実行条件差 2／構造的不整合 0**。構造的不整合は解消したまま再発なし。
- 実行条件差2件は `cloudformation / input`（idx 20）と `python / input`（idx 234）で、いずれも input() の標準入力待ち TIMEOUT、バッチ144時点と同一（悪化なし）。項目別結果（全429件）はバッチ144結果と差分 0件。
- 集合照合：バッチ144の対象集合（`work/fix144/c-expected.json`）と削除0・追加0・共通429件の内容変更0（バイト単位でも同一）。対象429件の内容不変を確認。
- 比較器の故障注入チェック：cloudformation/print の expected を改竄した注入実行で、改竄1件が不一致として正しく検出された（match 426／mismatch 3＝改竄1＋TIMEOUT 2）。比較器の感度を確認。

## §2 明示削除機構の保持（全17種類の合成カタログ・override 全59件）

（レーン a2、証跡 `work/focus-f52-evidence/a2-*`。合成ダンプはバッチ144レーンBの正本＝`b-dump-catalogs.mjs`）

- **全17種類の合成カタログ：バッチ144確定時と完全一致**。現行ツリーの新規ダンプと `work/fix144/b-after.json` は双方 21,487,757 bytes、SHA-256 `c3bff439…e8462` で一致し、`cmp` 差分 0。差分は open の expected 削除1点のみというバッチ144確定状態がそのまま保持されている。
- **override 全59件**（vba 10／imagej 33／python 11／csharp 5）：バッチ144レーンAの全件表との機械比較で差分は python open の1件のみ。これは比較元の全件表が是正前の診断スナップショット（null 値0件の記録）であるためで、当該1件はバッチ144の是正そのもの（open への `"expected": null` 追加）であり、バッチ144確定状態に対する不変は上記のバイト一致が証明する。保持失敗ではない。null 値を持つキーは全59件中 python open の expected の **1件のみ**。
- 個別確認：合成後 python open は expected キーなし・example `open("memo.txt")`・status unsupported のまま。**str.format の expected `2 + 3 = 5` は保持**（正しい expected 継承が消えていない）。合成済み Python カタログの expected 保有項目数は **214件**。mergeCatalog の problems は python を含め **全17種類すべて []**（failed も []）。

## §3 カタログ全数再測定

（レーン a3、証跡 `work/focus-f52-evidence/a3-*`。測定方式はバッチ140レーンF／F51-A レーン a3 の正本＝15表面実走＋analyze2.py 分類＋RG-1570 調整）

- **欠陥総数（RG-1570 調整後）14,094** で、バッチ144確定値・F51 再現値と完全一致。内訳：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994（primary 1,012 から RG-1570 控除18）／MISSING-ERR 11,722／CHECK 199。総ケース 64,024、id 集合一致。
- バッチ144確定値との **遷移は 0件**（新規・解消・再分類いずれも 0）、**新規欠陥（clean→defect）は 0件**。
- 裏付け：app-all 生結果の対レーンF差分 0件、対 F51-a3 差分も 0件、raw cls-list 変更 0、全15表面の出力がレーンF／F51 実測とバイト単位で一致。

## §4 RG-1616 家族・RG-1604 家族・RG-1612 の不変条件

（レーン a4、証跡 `work/focus-f52-evidence/a4-*`。測定方式は F51-A レーン a1／a2 の正本方式をそのまま再実行。RG-1616 は appcases 入力を明記して実走し、入力指定ミスによる破棄・再実行は発生しなかった）

- **RG-1616 家族（本体760件）：保持成功**。分類は CLEAN 460／LOSS-PART 297／LOSS-STRICT 3／FAB **0**／UNDET 0 でバッチ140レーンC確定値と完全一致、per-case 差異 0（アプリ・分類とも）、悪化遷移 0。
- **RG-1616 境界拡張（190件）：保持成功**。分類は CLEAN 133／LOSS-PART 55／LOSS-STRICT 2／FAB **0** で確定値と完全一致、per-case 差異 0。
- **RG-1604 家族900件：保持成功**。分類は FAB **0**／CLEAN 371／LOSS-STRICT 1／LOSS-PART 62／UNDET 466 で確定値と完全一致、per-case 差異 0（アプリ出力 JSON は順序含め完全一致）。解消した捏造27件の再発なし。
- **RG-1612（resid95）：不変条件の保持を確認**。分類は FAB **0**／CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1 で確定値と完全一致、per-case 差異 0。

## §5 変異検証

（レーン a5、証跡 `work/focus-f52-evidence/a5-*`。変異はスクラッチコピー内でのみ単独適用。検出テストは `tests/fix144-python-rg1618.test.js` 7件）

### 対照確認

- 正本ツリーで fix144 テスト 7/7 pass（UTC／Asia/Tokyo 両TZ）。無変異スクラッチでも 7/7 pass（UTC）し、コピー忠実性を確認。

### 変異体判定

| 変異体 | 判定 | 検出内訳 |
|---|---|---|
| MUT-1（catalog.js の null 明示削除分岐を除去＝null でも従来どおり代入） | **KILLED** | 4 pass／3 fail：(i) null 削除の単体テスト、(v) 合成 open の expected キー無し、(vii) Python expected 保有数 215≠214 |
| MUT-2（open override から `"expected": null` を除去＝バッチ144前の状態） | **KILLED** | 5 pass／2 fail：(v) 基礎 expected `hello` が継承残存（RG-1618 本体の再現）、(vii) 215≠214。(i)〜(iv) はテスト自身が null override を構成する単体テストのため pass（想定どおり） |
| MUT-3（delete せず `cloned[key] = null` を代入＝キーが残る変異） | **KILLED** | 4 pass／3 fail：(i)(v)(vii)、観測可能な失敗内訳は MUT-1 と同一 |

- バッチ144の2つの機構（mergeCatalog の null 明示削除分岐と open override の `"expected": null`）は、いずれも単独の除去・改変が独立に検出され、回帰テストでピン留めされていることを確認した。
- 終了時確認：スクラッチは復元後破棄。正本ツリーの追跡ファイル変更ゼロ（未追跡は `docs/audit/MUSE-DELIVERY-FINAL.md` のみ）、HEAD 不変。

## §6 集計

- **新規 0件／回帰 0件／遷移 0件**（統括A担当範囲の合計）。
  - RG-1618：解消保持を確認（expected 全件照合 429件で構造的不整合 0、対象集合・内容ともバッチ144確定時と不変、実行条件差2件も不変）。
  - 明示削除機構：全17種類の合成カタログがバッチ144確定時とバイト一致、override 59件の状態は是正1点を含め確定どおり、str.format の正しい expected 継承を保持。
  - カタログ全数：総数 14,094・内訳ともバッチ144確定値と完全一致、遷移 0、新規欠陥 0。
  - RG-1616 家族（760+190）・RG-1604 家族900件・RG-1612：いずれも FAB 0 を保持し、per-case 差異 0、悪化遷移 0。
- 変異検証：MUT-1（null 削除分岐の除去）＝KILLED、MUT-2（`"expected": null` の除去）＝KILLED、MUT-3（delete→null 代入への改変）＝KILLED。全変異体が KILLED。
- プロンプトインジェクション検知：全レーン 0件。未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は全レーンとも未読（存在の記録のみ）。
- GitHub 書き込み 0件、製品コード・テスト・レジスタの変更なし（測定と報告書のみ）。
