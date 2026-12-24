# 集中ラウンド F49（A側）報告書

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **387dcbdb**（記録工程139確定時点）。製品コードはバッチ136最終統合ツリー f6835d94 と同一であることを `git diff f6835d94 HEAD -- js/` = 0行で確認した（各レーンが開始・終了時に実測。測定中の HEAD 前進は統括・B側の報告書 docs コミットのみ）。
- 正本：`docs/audit/MUSE-CONV-R54-AUDIT-53.md`、`docs/audit/MUSE-FIX-136.md`、`docs/audit/MUSE-RECORDS-139.md`
- 証跡：`~/workspace/programming-practice-audit/work/focus-f49-evidence/`（`A-` 接頭辞、レーン報告書6件の着地を統括が実物確認済み：A-cs／A-dec／A-u1w／A-py／A-cat／A-mut）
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

- 全レーンが開始・終了時に `git diff f6835d94 HEAD -- js/` = **0行** を実測確認した（製品コードはバッチ136最終統合ツリー f6835d94 と同一）。

## §2 RG-1614 の解消保持（全列挙 3,350件、A-cs レーン）

- アプリ列挙 3,350件を現行ツリーで新規取得し、バッチ136レーンE最終（`work/fix136/e-app.txt`）と**バイト同一**（md5 `7059049bd24e345caa17419a23d2eaeb`、統括も実物で照合済み）。分類は期待値と完全一致：MATCH-ACCEPT 1,373／MATCH-REJECT-SAME 1,244／MATCH-REJECT-DIFF 579／APP-UNSUPPORTED 152／FALSE-REJECT 2／**FALSE-ACCEPT 0**。分類 TSV も `work/fix136/e-compare.tsv` とバイト同一（md5 `41fc95271edf43f6c42001792dc4978b`）で、per-case 差分 0件。
- **RG-1614 確定範囲28件は全件解消保持**：虚偽拒否6件は全件 MATCH-ACCEPT、番号ずれ22件は全件 CS0031 で MATCH-REJECT-SAME。悪化 0件。
- 実 csc オラクル（Roslyn 8.0.428）を再実行し、生成 TSV は保存オラクル（`work/fix136/a-oracle.tsv`）とバイト同一（md5 `afe1760d2fc9b392ef1c22425e4946bd`、3,350件／rejects 1,823）。
- 範囲外分離表面は不変：キャスト文脈 DIFF 62件、APP-UNSUPPORTED 152件、リテラル境界対照 FR 2件（`A135-litlmax-to-ulong-decl`／`-assign` のみ残存）。
- A-cs レーン：新規 0件／回帰 0件／遷移 0件。

## §3 RG-1608 の解消保持と csdiag・fix131 のバイト不変（A-cs レーン）

- **RG-1608**：62件は全件 MATCH-REJECT-SAME、番号分布は正本と完全一致（CS0221 31／CS0030 12／CS0266 11／CS0029 7／CS0031 1）。FALSE-ACCEPT 0 により解消135件の保持も確認。System 宣言形プローブ `Q-sys-long-to-bool-decl` は `outputs=[] / CompileError CS0029` で解消状態を保持。
- **csdiag 1,428件**：アプリ出力が保持出力とバイト同一（md5 `1ddfd6439e0f75ac818264c5ff47ba10`）。分類 MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144 で基準一致。per-case TSV は F48 保持出力とバイト同一（md5 `07ca77fe3d3fa1e8bf99f65d7cd6afc7`）、ゲート差分0、欠落・余分0。
- **fix131 列挙666件**：保持出力とバイト同一（md5 `0bf6c892345e7ed19ba496fbf5fb2c27`）。DIFF 104件サブセットも全件バイト同一・欠落0で、**RG-1531 HOLD は無波及**。

## §4 decimal 家族（RG-1609）の解消保持（全列挙 286件、A-dec レーン）

- 全列挙286件のプローブ出力（stdout 20,225B、sha256 `c6c713ea…`）と JSON（sha256 `bb071d60…`）がバッチ135 decimal レーン最終とバイト同一。実 CPython 3.12.3 オラクルの再生成もバイト同一（sha256 `98ab5b86…`）。比較は **total=286 diffs=0**。
- **解消179件は全件保持**（held 179/179、bad 0）：読戻し誤値38／ValueError 欠落106／OverflowError 欠落35、対照属性 capitals／clamp の38件を含む。per-case 照合の詳細は `A-dec-percase.txt`。
- コンストラクタ形の付随変化（b-extra 18件）もバイト同一で保持（sha256 `9f472841…`）、localcontext の RG-735 模型限界は不変、traps 23件で RG-1529＋RG-1551 も不変（sha256 `519a3184…`）。
- A-dec レーン：新規 0件／回帰 0件／遷移 0件。

## §5 U1（RG-1611）の解消保持（A-u1w レーン）

- vba（798B）・r（976B）の advanced-manifest.js が存在し、全17種別で missing=[]／failed=[]。集約内容ハッシュ＋件数136値（68ハッシュ＋68件数）が基準 c-before.json と全件一致（mismatch 0）、出力 JSON 全体が c-after.json と完全一致し、F48 出力ともバイト同一。

## §6 文言残存（RG-1610）の解消保持と RG-1605 のバイト不変（A-u1w レーン）

- 文言残存7形（対象3形＋一般化4形）の再実行はバッチ135最終とバイト同一で、全形「double から char・CS0266」を保持（probe 9形・probe4 14形はバッチ135最終とバイト同一、probe3 7形は結果行全件一致。3出力とも F48 とバイト同一）。
- RG-1605 全列挙1,242件もバイト同一（total=1,242／match 1,135／FALSE-ACCEPT 0／FALSE-REJECT 107）。`resolveSrc133`（4,165 chars）／`containsTsDiv133`（1,180 chars）の関数本体はバッチ133確定時点と IDENTICAL。
- A-u1w レーン：新規 0件／回帰 0件／遷移 0件。

## §7 RG-1604 家族と RG-1612（記録区分）の不変（A-py レーン）

- RG-1604 家族の全列挙900件は F48 取得と per-case 差分0（対レーンC最終・対レーンE統合最終とも差分0）、実 CPython オラクル再実行も差分0。分類は FAB 0／CLEAN 338／LOSS-STRICT 34／LOSS-PART 61／UNDET 467 で、解消91件（捏造27件の全件解消を含む）・悪化0を保持、元のケースは `["D", "b"]` でオラクル一致。
- RG-1612（記録区分96件）：残存不一致95件（LOSS-STRICT 34＋LOSS-PART 61）は ID 集合・per-case 分類とも F48 と同一。再分類1件（`lit-delx_popuND_refeed-len`）も単件再実行でアプリ出力・再生成オラクル（15世界）・分類とも F48 と完全一致。
- 備考：列挙の初回実行は共有CPU競合で timeout に到達したが、タイミング失敗として再実行し完走した（回帰ではない）。初回のバックグラウンド完了通知に出力先パスの表示不一致があったため、その通知は実測として採用せず、再取得してファイル実在と内容で検証した（経緯は A-py-progress／report に記録済み）。
- A-py レーン：新規 0件／回帰 0件／遷移 0件。

## §8 未解消グループの不変確認（A-cat／A-mut レーン）

- **カタログ全数再測定（64,024件）**：調整後 **14,098**（FAB-VALUE 304／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,725／CHECK 199）、primary raw 14,116 で基準と完全一致。対バッチ136最終・対 F48 とも per-case 差分は主・生クラスとも 0件。アプリ出力 md5 は15家族全て MATCH。破壊注入は FAB／LOSS／SPURIOUS 各 5/5 検出。RG-1570 はカタログ内 21/21 OK、消費者ガード 57/57、相互作用37件は 37/37 保持、selfcheck `[]`。
- **RG-1580（599形）**：アプリ出力バイト同一、EXACT 4,171／FAB 459／BOTH 17／LOSS 123、家族別・方向別全セル一致（P2 476／P3 123）、再生成オラクルも保存正本とバイト同一。
- **持続グループ全群不変**：§6簇 155件（LOSS-WITH-UNDET 126／DROP-DIRECTION 29、遷移0）、G5-B、OVER 2件、KeyError 存続分（808件・2,690件とも遷移0）、精度喪失 UNDER 53/53＋N38D-031、RG-1535 45件、スタブ残6件、付け替え代償3件（MISSING-ERR 内数）。
- **監視残件**：fuzz 1,135件＋new 484件とも per-case 遷移 0件、残差22件は不変（残差詳細は F48 とバイト同一）、`N2-xu5-none-ge1` は OK 保持。分類器の破壊注入3種は全件検出・巻き添え0。
- **変更無効化直積**：725セルは ok 107／UNK 618／FAIL 0 で行単位までバイト同一。拡張1,037セルは ok 197／UNK 714／errOnly 108／FAIL 18 を再現し、**F45 で観察された7件の変化は per-case で同一**（回帰6件の FAIL 化＋遷移1件 OK→UNK）。FAIL 全18件は2経路ともラベル形・捏造0、比較器の破壊注入4件は全件検出。
- **XSEM 814セル**：バッチ127是正後の基準・F48 測定・第53試行 conv-r54 の xsem 成果物のいずれとも per-cell 差分 0、D3 ピンモデル保持。
- 備考：A-cat の両 runner は実行基盤の再起動で一度停止したが再起動して完走し、最終成果物は全て再起動後の完走分である。selfcheck 初回実行の head 不一致表示は F48 ハーネス由来の期待 HEAD 定数の残存が原因で、定数を F49 開始時 HEAD へ是正して再実行し `[]` を確認した（ハーネス定数の是正であり測定結果の変更ではない）。A-mut の監視 new484 run2 初回実行もサービス再起動で未着地となり、ファイル不在を確認して1回だけ再実行し正常着地した（run1 と差分0）。
- A-cat／A-mut レーン：新規 0件／回帰 0件／遷移 0件。

## §9 新規検出

- A担当分の全レーンで新規欠陥の検出は **0件**。回帰 0件、遷移 0件。
- 全ゲート（全スイート両TZ・native-audit・precache・記録系）は B 担当分であり本報告書では主張しない。

## §10 プロンプトインジェクション検知

- 全6レーン＋統括で検知 **0件**。ツール結果・ファイル内容に「システム通知」「実行禁止」等を装い作業を止めようとする文言は現れなかった（exec ラッパーの外部コンテンツ境界表示はデータとして扱った）。
