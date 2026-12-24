# 集中ラウンド F51 報告書（統括A）

- 対象ツリー：`repo-reffix`、起点 HEAD `eb7e7218`（記録工程142確定時点）。製品コードはバッチ140最終ツリー `ca9202da` と同一（`git diff ca9202da HEAD -- js/` = 0行を全レーンで実測）。
- 証拠ディレクトリ：`work/focus-f51-evidence/`（`a1-`〜`a5-` 接頭辞）。
- 担当範囲：バッチ140修正（RG-1616）の保持確認（RG-1616 家族 760+190／RG-1604 家族900／RG-1612 不変条件／カタログ全数再測定／RG-1580 599件の不変）＋変異検証。
- 集中ラウンドは高速回転層であり、**収束判定は行わない**（新規／回帰／遷移の件数報告のみ）。
- 状態：**完了**（2026-12-17。全レーン完走）。

## §1 RG-1616 家族の保持確認（760+190）

（レーン a1、証跡 `work/focus-f51-evidence/a1-*`。測定器はバッチ140レーンAの正本＝A-app-run.mjs＋A-classify.py、アプリ入力は appcases（本体 `afuzz-rg1612-part-appcases.json`、拡張 `A-ext-appcases.json`）、オラクルは実 CPython 3.12.3 生成済みの保存値）

- **760件：保持成功**。分類は CLEAN 460／LOSS-PART 297／LOSS-STRICT 3／FAB **0**／UNDET 0 で、バッチ140レーンC確定値と完全一致。レーンCのアプリ提示・分類との per-case 差異は **0件**、悪化遷移 0件。
- **190件（境界拡張）：保持成功**。分類は CLEAN 133／LOSS-PART 55／LOSS-STRICT 2／FAB **0** で期待値と完全一致、per-case 差異 0件。
- RG-1616 の欠陥範囲21件（本体11＋拡張10）の捏造は再発なし（FAB は本体・拡張とも 0）。

## §2 RG-1604 家族900件・RG-1612 不変条件

（レーン a2、証跡 `work/focus-f51-evidence/a2-*`。測定方式は fix133 正本方式＝c2-enum-run.mjs の SU 前置き＋c-compare.py の cat() 複製）

- **RG-1604 家族900件：解消保持を確認**。分類は FAB **0**／CLEAN 371／LOSS-STRICT 1／LOSS-PART 62／UNDET 466 で、バッチ140レーンC確定値と完全一致。レーンCのアプリ出力・分類との per-case 差異は **0件**（アプリ出力 JSON は順序含め完全一致）。解消した捏造27件の再発なし。
- **RG-1612（resid95）：不変条件の保持を確認**。分類は FAB **0**／CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1 で期待値と完全一致し、per-case 差異 0件。FAB 0 の維持と構成の保持が成立。
- 透明性メモ：resid95 分類の予備実行1回でレーンCアプリ入力を誤指定したため当該予備実行を破棄し、正しい入力で再実行した結果が上記の最終数値である（レーン報告書・progress に明記済み）。

## §3 カタログ全数再測定

（レーン a3、証跡 `work/focus-f51-evidence/a3-*`。測定方式はバッチ140レーンFの正本＝cp0 run.mjs の15表面実走＋analyze2.py 分類＋RG-1570 調整）

- **欠陥総数（RG-1570 調整後）14,094** で、バッチ140レーンF確定値・F50-A 再現値と完全一致。内訳：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994（primary 1,012 から RG-1570 控除18）／MISSING-ERR 11,722／CHECK 199。総ケース 64,024、id 集合一致。
- レーンFとの **遷移は 0件**（新規・解消・再分類いずれも 0）、**新規欠陥（clean→defect）は 0件**。
- 裏付け：app-all 生結果の対レーンF差分 0ケース、raw cls-list 変更 0、全15表面の出力がレーンFとバイト単位で一致。

## §4 RG-1580 の599件の不変確認

（レーン a5、証跡 `work/focus-f51-evidence/a5-*`。測定方式は第53試行 afuzz レーンの正本＝バッチ121列挙 4,770 件（cases121.json）の新規実走＋afuzz-rg1580.py 比較。オラクルは実 CPython 3.12.3）

- **599件は不変**。fresh（現行ツリー）の分類集計は EXACT 4,171／BOTH 17／FAB 459／LOSS 123 で第53試行の確定値と完全一致。fresh と app121-fixed の差分は全 4,770 件で **0件**、未解消599件の対 fixed 変更も 0件。
- 方向内訳：捏造方向（FAB 459＋BOTH 17）＝ **P2 476**、喪失方向（LOSS）＝ **P3 123** で不変。家族別も全て期待値どおり（C2-discard-origin 32／C2-popDU 16／C2S 92／C2U 189／CIN2 83／CIN3 56／S-C2S 131、各家族の FAB／BOTH／LOSS 内訳まで一致）。
- resolved 全件・kept_exact 全件が EXACT を保持し、回帰（baseline EXACT → fresh 非EXACT）は 0件。

## §5 変異検証

（レーン a4、証跡 `work/focus-f51-evidence/a4-*`。変異はスクラッチコピー `a4-tree/` 内でのみ適用し、各変異は正本状態へ復元したスクラッチから単独適用）

### 対照確認

- 正本ツリー（HEAD eb7e7218、開始・終了とも実測）で `tests/fix140-python-rg1616.test.js` 3/3・`tests/muse-fix-batch117-len.test.js` 38/38 が両TZ（UTC／Asia/Tokyo）全 pass。
- 検出テスト集合は範囲限定検索で同定した4ファイル（fix140-python-rg1616／muse-fix-batch117-len／fix100-a1-fuzz-e1e2／batch119-core）。無変異スクラッチでも全ファイル pass（3/3・38/38・4/4・10/10）し、コピー忠実性を確認。

### 変異体判定

| 変異体 | 判定 | 検出内訳 |
|---|---|---|
| MUT-1（削除記録 `snapDelRecord98` の no-op 化＝バッチ140の記録追加を無効化） | **KILLED** | fix140 0/3（3 fail）、batch117-len 30/38（8 fail）、batch119-core 9/10（1 fail）、fix100 4/4 |
| MUT-2a（Fix-B(1) del ガード `!forkRec140` を除去＝常時記録化） | **KILLED** | batch117-len 35/38（DICT-delConc-A-11／C-11／D-23 の3件 fail。F50 と完全一致）、他3ファイル全 pass |
| MUT-2b（Fix-B(2) popfork99 成功側の立脚記録化閾値 `>=2` → `>=1`） | **KILLED（集合全体）** | fix140 2/3（RG-1616 波及確認 L6-C3-O6 が fail）。ただし batch117-len 単独では 38/38 で SURVIVED（F50 の内訳を再現） |

- MUT-2b の内訳は F50 と同一の所見を裏付ける：閾値 >=2 の保持根拠は batch117 側ではなく RG-1616 側（未確定エントリ1つの形では無印記録を保持する設計）にある。
- 変異差分は `a4-mut1.diff`／`a4-mut2a.diff`／`a4-mut2b.diff` に保存。終了時確認：スクラッチ js/ と正本 js/ の `diff -rq` 差分なし、正本ツリーの追跡ファイル変更ゼロ（未追跡は `docs/audit/MUSE-DELIVERY-FINAL.md` のみ）。

## §6 集計

- **新規 0件／回帰 0件／遷移 0件**（統括A担当範囲の合計）。
  - RG-1616 家族（760+190）：FAB 0 を保持、per-case 差異 0、悪化遷移 0。
  - RG-1604 家族900件：FAB 0 を保持、per-case 差異 0（解消した捏造27件の再発なし）。
  - RG-1612（resid95）：FAB 0 と構成（CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1）を保持、per-case 差異 0。
  - カタログ全数：総数 14,094・内訳ともバッチ140確定値と完全一致、遷移 0、新規欠陥 0。
  - RG-1580（599件）：方向（P2 476／P3 123）と家族別内訳が不変、対 fixed 差分 0、回帰 0。
- 変異検証：MUT-1（snapDelRecord98 無効化）＝KILLED、MUT-2a（Fix-B del ガード除去）＝KILLED、MUT-2b（Fix-B popfork 閾値 >=2→>=1）＝batch117-len 単独では SURVIVED だが検出テスト集合全体では KILLED（fix140 が検出）。全変異体が集合全体で KILLED。
- プロンプトインジェクション検知：全レーン 0件。未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は全レーンとも未読（存在の記録のみ）。
- 申し送り：RG-1616 家族の再実行では、アプリ入力に appcases ファイル（本体 `afuzz-rg1612-part-appcases.json`、拡張 `A-ext-appcases.json`）を明記すること（生ケース定義を直接渡すと具体化プロローグ欠落で全件 NameError になる。F50-A §1 の申し送りを継承）。
