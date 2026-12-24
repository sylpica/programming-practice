# 集中ラウンド F50 報告書（統括A）

- 対象ツリー：`repo-reffix`、起点 HEAD `3c36e844`（記録工程141確定時点）。製品コードはバッチ140最終ツリー `ca9202da` と同一（`git diff ca9202da HEAD -- js/` = 0行を実測）。
- 証拠ディレクトリ：`work/focus-f50-evidence/`（`a-` 接頭辞）。
- 担当範囲：バッチ140修正（RG-1616）の保持確認（RG-1616 家族 760+190／RG-1604 家族900／RG-1612 不変条件／カタログ全数再測定／新規回帰テスト）＋変異検証。
- 集中ラウンドは高速回転層であり、**収束判定は行わない**（新規／回帰／遷移の件数報告のみ）。
- 状態：**完了**（2026-12-16。全レーン完走）。

## §1 RG-1616 家族の保持確認（760+190）

（レーン a1、証跡 `work/focus-f50-evidence/a1-*`。測定器はバッチ140レーンAの正本＝A-app-run.mjs＋A-classify.py、オラクルは実 CPython 3.12.3 生成済みの保存値）

- **760件：保持成功**。分類は CLEAN 460／LOSS-PART 297／LOSS-STRICT 3／FAB **0**／UNDET 0 で、バッチ140レーンC確定値と完全一致。レーンCのアプリ提示集合・分類との per-case 差異は **0件**、悪化遷移 0件。
- **190件（境界拡張）：保持成功**。分類は CLEAN 133／LOSS-PART 55／LOSS-STRICT 2／FAB **0** で期待値と完全一致、per-case 差異 0件。
- RG-1616 の欠陥範囲21件（本体11＋拡張10）の捏造は再発なし（FAB は本体・拡張とも 0）。
- 測定入力の申し送り：生ケース定義ファイル（具体化プロローグ無し）を A-app-run.mjs へ直接渡すと全件 `ERR:NameError` になる（ツリーの退行ではないことを旧ベース 4b93699c との対照で切り分け済み）。正本のアプリ入力は appcases ファイル（本体 `afuzz-rg1612-part-appcases.json`、拡張 `A-ext-appcases.json`）であり、本レーンはそちらで再実走して上記の完全一致を得た。今後の再実行では appcases の明記を推奨する。

## §2 RG-1604 家族900件・RG-1612 不変条件

（レーン a2、証跡 `work/focus-f50-evidence/a2-*`。測定方式は fix133 正本方式＝c2-enum-run.mjs の SU 前置き＋c-compare.py の cat() 複製）

- **RG-1604 家族900件：解消保持を確認**。分類は FAB **0**／CLEAN 371／LOSS-STRICT 1／LOSS-PART 62／UNDET 466 で、バッチ140レーンC確定値と完全一致。レーンCのアプリ出力・分類との per-case 差異は **0件**（アプリ出力 JSON は順序含め完全一致）。解消した捏造27件の再発なし。
- **RG-1612（resid95）：不変条件の保持を確認**。分類は FAB **0**／CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1 で期待値と完全一致し、per-case 差異 0件。FAB 0 の維持と構成の保持が成立。

## §3 カタログ全数再測定

（レーン a3、証跡 `work/focus-f50-evidence/a3-*`。測定方式はバッチ140レーンFの正本＝cp0 run.mjs の15表面実走＋analyze2.py 分類＋RG-1570 調整）

- **欠陥総数（RG-1570 調整後）14,094** で、バッチ140レーンF確定値と完全一致。内訳：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994（primary 1,012 から RG-1570 控除18）／MISSING-ERR 11,722／CHECK 199。総ケース 64,024、id 集合一致。
- レーンFとの **遷移は 0件**（新規・解消・再分類いずれも 0）、**新規欠陥（clean→defect）は 0件**。
- 裏付け：app-all 生結果の対レーンF差分 0ケース、raw cls-list 変更 0、全15表面の出力がレーンFとバイト単位で一致。

## §4 新規回帰テスト・変異検証

（レーン a4、証跡 `work/focus-f50-evidence/a4-*`）

### 回帰テスト（正本ツリー、読み取り専用実行）

- `tests/fix140-python-rg1616.test.js`：**3/3 pass（UTC）／3/3 pass（Asia/Tokyo）**。
- `tests/muse-fix-batch117-len.test.js`：**38/38 pass（UTC）／38/38 pass（Asia/Tokyo）**（Fix-B の保持面も正常）。

### 変異検証（スクラッチコピー、各変異は独立適用）

対照：無変異スクラッチは js/ が正本と diff -rq 差分なし、両テストファイルとも正本と同一結果（コピー忠実性を確認）。

| 変異体 | 判定 | 根拠 |
|---|---|---|
| MUT-1（バッチ140両製品コミット fae510fe＋ca9202da の差分を逆適用＝修正前状態） | **KILLED** | fix140 テストが 2 fail（「FAB 21件オラクル完全一致」「波及確認 resid95（L6-C3-O6）」） |
| MUT-2a（Fix-B del ガード `!forkRec140` を除去＝常時記録化） | **KILLED** | len テストが 3 fail（DICT-delConc-A-11／C-11／D-23。Fix-B が是正対象とした形と完全一致） |
| MUT-2b（Fix-B popfork 立脚記録化の閾値 `>=2` → `>=1`） | **len テストに対しては SURVIVED（38/38 pass）／fix140 テストでは KILLED** | fix140 テストが 1 fail（resid95 L6-C3-O6）。閾値 >=2 の保持根拠は batch117 側ではなく RG-1616 側（未確定エントリ1つの形では無印記録を保持する設計）にあることが判明した |

- 変異差分は `a4-mut1.diff`／`a4-mut2a.diff`／`a4-mut2b.diff` に保存。検証後の正本ツリーは追跡ファイル変更ゼロ・HEAD 不変（未追跡は DELIVERY と本報告書等の開始時から存在するファイルのみ）。

## §5 集計

- **新規 0件／回帰 0件／遷移 0件**（統括A担当範囲の合計）。
  - RG-1616 家族（760+190）：FAB 0 を保持、per-case 差異 0、悪化遷移 0。
  - RG-1604 家族900件：FAB 0 を保持、per-case 差異 0（解消した捏造27件の再発なし）。
  - RG-1612（resid95）：FAB 0 と構成（CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1）を保持、per-case 差異 0。
  - カタログ全数：総数 14,094・内訳ともバッチ140確定値と完全一致、遷移 0、新規欠陥 0。
  - 回帰テスト：fix140（3/3）・batch117-len（38/38）とも両TZで全 pass。
- 変異検証：MUT-1（修正前への逆適用）＝KILLED、MUT-2a（Fix-B del ガード除去）＝KILLED、MUT-2b（Fix-B popfork 閾値 >=2→>=1）＝len テストに対しては SURVIVED だが fix140 テストで KILLED（閾値の保持根拠は RG-1616 側にあることを確認。テスト集合全体では全変異体が KILLED）。
- プロンプトインジェクション検知：全レーン 0件。未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は全レーンとも未読（存在の記録のみ）。
- 申し送り：RG-1616 家族の再実行では、アプリ入力に appcases ファイル（本体 `afuzz-rg1612-part-appcases.json`、拡張 `A-ext-appcases.json`）を明記すること（生ケース定義を直接渡すと具体化プロローグ欠落で全件 NameError になる。§1 参照）。
