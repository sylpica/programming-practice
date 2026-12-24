# 集中ラウンド F47（A側）報告書

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **e2ff491e**（記録工程137確定時点）。製品コードはバッチ136最終統合ツリー f6835d94 と同一であることを `git diff f6835d94 HEAD -- js/` = 0行で確認する（各レーンが開始・終了時に実測）。
- 正本：`docs/audit/MUSE-FIX-136.md`、`docs/audit/MUSE-RECORDS-137.md`、第51試行報告書 `docs/audit/MUSE-CONV-R52-AUDIT-51.md`
- 証跡：`~/workspace/programming-practice-audit/work/focus-f47-evidence/`（`A-` 接頭辞、レーン報告書：A-cs／A-dec／A-u1w／A-py／A-cat／A-mut）
- 集中ラウンドは高速回転層であり、本報告書は収束判定を行わない。判定は「新規／回帰／遷移」の件数のみ。
- GitHub 書き込み：0件（ローカルコミットのみ）。agy／Gemini／GCP：使用なし。`~/workspace/vba-app/`・統合レジスタへの書き込みなし。製品コード・テストの変更なし。

## §1 件数集計（A担当分）

**新規検出 0件／回帰 0件／遷移 0件**

| 担当 | 新規 | 回帰 | 遷移 |
|---|---:|---:|---:|
| RG-1614／RG-1608 全列挙（A-cs） | 0 | 0 | 0 |
| decimal 家族（A-dec） | 0 | 0 | 0 |
| U1＋文言＋RG-1605（A-u1w） | 0 | 0 | 0 |
| RG-1604 家族＋RG-1612（A-py） | 0 | 0 | 0 |
| カタログ＋未解消群（A-cat） | 0 | 0 | 0 |
| 監視残件＋直積＋XSEM（A-mut） | 0 | 0 | 0 |

- 全レーンが開始・終了時に `git diff f6835d94 HEAD -- js/` = **0行** を実測確認した（製品コードはバッチ136最終統合ツリー f6835d94 と同一。測定中の HEAD 前進は統括の報告書 docs コミットのみ）。

## §2 RG-1614 の解消保持（全列挙 3,350件、A-cs レーン）

- アプリ列挙 3,350件を現行ツリーで新規取得し、バッチ136レーンE最終（`work/fix136/e-app.txt`）と**バイト同一**（3,350行、stderr 0）。分類は期待値と完全一致：MATCH-ACCEPT 1,373／MATCH-REJECT-SAME 1,244／MATCH-REJECT-DIFF 579／APP-UNSUPPORTED 152／FALSE-REJECT 2／**FALSE-ACCEPT 0**。分類 TSV も `e-compare.tsv` とバイト同一で、per-case 差分 0件。
- **RG-1614 確定範囲28件は全件解消保持**：虚偽拒否6件は全件 MATCH-ACCEPT、番号ずれ22件は全件 CS0031 で MATCH-REJECT-SAME。悪化 0件。
- 実 csc オラクル（Roslyn 8.0.428）を再実行し、生成 TSV は保存オラクル（`work/fix136/a-oracle.tsv`）とバイト同一（3,350件／rejects 1,823）。
- 範囲外分離表面は不変：キャスト文脈 DIFF 62件、APP-UNSUPPORTED 152件（object 目標）、リテラル境界対照 FR 2件（litlmax→ulong 宣言・代入）のみ残存し、全て土台と不変。
- A-cs レーン：新規 0件／回帰 0件／遷移 0件。

## §3 RG-1608 の解消保持と csdiag・fix131 のバイト不変（A-cs レーン）

- **RG-1608 の62件は全件 MATCH-REJECT-SAME** で、番号分布は正本と完全一致（CS0221 31／CS0030 12／CS0266 11／CS0029 7／CS0031 1）。FALSE-ACCEPT 0 により解消135件の保持も確認した。
- csdiag 1,428件：アプリ出力は `work/fix136/e-hold-csdiag.txt` とバイト同一。分類は MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144 で基準と一致し、per-case TSV は F46（F45系譜）の保持出力とバイト同一、ゲート差分 0件。
- fix131 列挙666件：アプリ出力は `work/fix136/e-hold-b666.txt` とバイト同一。RG-1531 HOLD の DIFF 104件サブセットも全件バイト同一で、**RG-1531 HOLD は無波及**。

## §4 decimal 家族（RG-1609）の解消保持（全列挙 286件、A-dec レーン）

- アプリプローブ 286件の stdout（20,225 bytes）と `b-probe.json` はバッチ135最終（`b-probe-post.txt`／`b-probe.json`）と**バイト同一**（sha256 一致）。
- 実 CPython 3.12.3 オラクルを再生成し正本とバイト同一。比較は **total=286 diffs=0** で、解消179件（範囲内読戻し誤値38／ValueError 欠落106／OverflowError 欠落35、対照属性 capitals／clamp の38件を含む）は全件保持・再発0。
- コンストラクタ形の付随変化（b-extra 18件）もバイト同一で実 CPython 一致の状態を保持。localcontext の RG-735 模型限界の提示も不変。
- traps プローブ23件（RG-1529＋RG-1551）もバイト同一で不変。
- A-dec レーン：新規 0件／回帰 0件／遷移 0件。

## §5 U1（RG-1611）の解消保持（A-u1w レーン）

- `js/types/vba/advanced-manifest.js` と `js/types/r/advanced-manifest.js` は現行ツリーに存在する。
- c-probe を複製し TREE を repo-reffix へ向けて全17種別を実行：**全種別で missing=[]／failed=[]**。集約内容ハッシュ（68値）と件数が `work/fix135/c-before.json` と全件一致し、出力 JSON 全体が `c-after.json` と完全一致（バイト同一）。バッチ135最終と同一の実効構成を保持。

## §6 文言残存（RG-1610）の解消保持と RG-1605 のバイト不変（A-u1w レーン）

- 文言7形（対象3形＋一般化4形）：e-d-probe（9形）は `d-probe-after1.txt` と、e-d-probe4（14形）は `d-probe4-after.txt` と**バイト同一**。probe3 の7形も結果行が `d-probe3-after1.txt` と全件一致。全7形が「double から char・CS0266」を保持。
- RG-1605 全列挙 1,242件：現行ツリー出力は `work/fix135/d-enum1242-after.txt` と**バイト同一**。分類は FALSE-ACCEPT 0／match 1,135／FALSE-REJECT 107 で期待値と完全一致。
- `resolveSrc133`（4,165字）／`containsTsDiv133`（1,180字）の関数本体はバッチ133確定時点（d4e8687c）と現行で **IDENTICAL**。
- A-u1w レーン：新規 0件／回帰 0件／遷移 0件。

## §7 RG-1604 家族と RG-1612（記録区分）の不変（A-py レーン）

- アプリ列挙 900件を現行ツリーで再実行し、F46 取得（`A-py-enum-app.json`）と **per-case 差分 0件**（対レーンC最終・対レーンE統合最終とも差分0）。
- 実 CPython 3.12.3 オラクル再実行も F46 取得と差分0。分類は **FAB 0／CLEAN 338／LOSS-STRICT 34／LOSS-PART 61／UNDET 467** で F46 と完全一致し、土台比の解消91件（捏造27件の全件解消を含む）・悪化0を保持。元のケース L1-C4-O1 は `["D", "b"]` でオラクル一致。
- **RG-1612（記録区分96件）の不変**：残存不一致95件（LOSS-STRICT 34＋LOSS-PART 61）は ID 集合・per-case 分類とも F46 と同一。再分類1件 `lit-delx_popuND_refeed-len` も単件再実行でアプリ出力・再生成オラクル（15世界）・分類（WORLD-DROP＋PARTIAL-UNDET）が F46 と完全一致。
- A-py レーン：新規 0件／回帰 0件／遷移 0件。

## §8 未解消グループの不変確認（A-cat／A-mut レーン）

- **カタログ全数再測定（64,024件）**（A-cat）：調整後 **14,098**（FAB-VALUE 304／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,725／CHECK 199）、primary raw 14,116 で基準と完全一致。バッチ136最終の保存結果（`work/fix136/e-cat/`）との per-case 照合では、primary 遷移0件・分類変更0件・アプリ出力差分0件。アプリ出力 md5 は15家族全て MATCH。破壊注入は FAB／LOSS／SPURIOUS 各 5/5 検出（WORLD-SWAP 非検出は既知の同値ペア特性）。RG-1570 はカタログ内 21/21 OK、消費者ガード 57/57、相互作用37件は 37/37 保持、selfcheck `[]`。
- **RG-1580（599形）**（A-cat）：アプリ出力バイト同一、EXACT 4,171／FAB 459／BOTH 17／LOSS 123、家族別・方向別全セル一致（P2 476／P3 123）。再生成オラクルも保存正本とバイト同一。
- **持続グループ全群不変**（A-cat）：§6簇 155件（126／29、遷移0）、G5-B、OVER 2件存続、KeyError（存続分は遷移0）、精度喪失 UNDER 53/53 存続＋N38D-031 不変、RG-1535 45件、スタブ残6件、付け替え代償3件は MISSING-ERR 内数のまま。RG-1608 の System 宣言形プローブ `Q-sys-long-to-bool-decl` は F46 で記録された解消状態（CS0029）を保持。

- **監視残件**（A-mut）：fuzz 1,135件＋new 484件とも per-case 遷移 **0件**、分布・分類別 ID 集合は基準と完全一致。残差22件は per-case 不変（残差詳細ファイル・アプリ出力とも F46 実測とバイト同一）。`N2-xu5-none-ge1` は OK を保持。分類器への破壊注入3種は全件検出・巻き添え0。
- **変更無効化直積**（A-mut）：725セルは ok 107／UNK 618／FAIL 0、行ファイル SHA-256 が基準・F46 実測と一致し**行単位までバイト同一**。拡張1,037セルは ok 197／UNK 714／errOnly 108／FAIL 18 を再現し、行 SHA-256 が run1・run2・F46 実測で一致。**F45 で観察された7件の変化は per-case で同一**（回帰6件：`A|lit|del[x]>pop(u)|` 系列の len(d)／get(x)／`x in d`／`u in d`／`9 in d`／len(keys) の FAIL 化、遷移1件：`H|pop(u)-return refeed` の OK→UNK）。FAIL 全18件は2経路ともラベル形（ERR:Error と ERR:KeyError の帰属差）・捏造0で、基準 FAIL 12 本体は全レコード同一。比較器の破壊注入4件は全件検出（検出漏れ0）。
- **XSEM 814セル**（A-mut）：バッチ127是正後の基準（F42）・F46 測定・第51試行 conv-r52 の xsem 成果物のいずれとも per-cell 差分 **0**。記録工程126更新5セル・ピン8件 CS0266 を保持し、D3 ピンモデル保持を確認。
- A-mut レーン：新規 0件／回帰 0件／遷移 0件。

## §9 新規検出

- **新規欠陥・回帰は検出されなかった**（新規 0件／回帰 0件／遷移 0件）。バッチ136の解消（RG-1614 の28件）は全件保持され、バッチ135の解消保持の要点（RG-1608 の135件、decimal 家族286件の diffs=0、U1 の manifest、文言残存7形）も全て保持された。
- 全ゲート（全スイート両TZ・native-audit・precache・記録系）は B 担当分であり、本報告書では主張しない。

## §10 プロンプトインジェクション検知

- 全6レーン＋統括：検知 **0件**。ツール出力・ファイル内容の中に「システム通知」「実行禁止」等を装う文言は現れなかった。
