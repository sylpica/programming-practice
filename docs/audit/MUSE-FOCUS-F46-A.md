# 集中ラウンド F46（A側）報告書

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **63cd51be**（記録工程136確定時点）。測定時の実 HEAD は 496eece6（本報告書骨格コミット）〜40706a19（測定中の他ラインの docs コミット）で、全レーンが開始・終了時に `git diff 7f2287ca HEAD -- js/` = **0行** を実測確認した（製品コードはバッチ135最終統合ツリー 7f2287ca と同一）。
- 正本：`docs/audit/MUSE-FIX-135.md`、`docs/audit/MUSE-RECORDS-136.md`、第50試行報告書 `docs/audit/MUSE-CONV-R51-AUDIT-50.md`
- 証跡：`~/workspace/programming-practice-audit/work/focus-f46-evidence/`（`A-` 接頭辞、レーン報告書6件：A-cs／A-dec／A-u1w／A-py／A-cat／A-mut）
- 集中ラウンドは高速回転層であり、本報告書は収束判定を行わない。判定は「新規／回帰／遷移」の件数のみ。
- GitHub 書き込み：0件（ローカルコミットのみ）。agy／Gemini／GCP：使用なし。`~/workspace/vba-app/`・統合レジスタへの書き込みなし。製品コード・テストの変更なし。

## §1 件数集計（A担当分）

**新規検出 0件／回帰 0件／遷移 1件**（遷移1件は解消方向：§7 の RG-1608 宣言形プローブ。F45 の持続プローブ観測との差分であり、帰属はバッチ135の RG-1608 是正そのもの。現行ツリーの per-case 実測は §2 の全件確認と一致する）

| 担当 | 新規 | 回帰 | 遷移 |
|---|---:|---:|---:|
| RG-1608 全列挙（A-cs） | 0 | 0 | 0 |
| decimal 家族（A-dec） | 0 | 0 | 0 |
| U1＋文言＋RG-1605（A-u1w） | 0 | 0 | 0 |
| RG-1604 家族＋RG-1612（A-py） | 0 | 0 | 0 |
| カタログ＋未解消群（A-cat） | 0 | 0 | 1（解消方向） |
| 監視残件＋直積＋XSEM（A-mut） | 0 | 0 | 0 |

## §2 RG-1608 の解消保持（全列挙 3,350件、A-cs レーン）

- アプリ列挙 3,350件を現行ツリーで新規取得し、`work/fix135/a-app-fixed.txt` と**バイト同一**（stderr 0）。
- 分類は期待値と完全一致：MATCH-ACCEPT 1,367／MATCH-REJECT-SAME 1,222／MATCH-REJECT-DIFF 601／APP-UNSUPPORTED 152／FALSE-REJECT 8／**FALSE-ACCEPT 0**。分類 TSV も `a-compare-fixed.tsv` とバイト同一。
- **RG-1608 の62件は全件 MATCH-REJECT-SAME** で、番号分布は正本と完全一致（CS0221 31／CS0030 12／CS0266 11／CS0029 7／CS0031 1）。解消135件（62件を含む）＋番号一致化99件の保持を per-case で確認した。
- 実 csc オラクル（Roslyn 8.0.428）を再実行し、生成 TSV は保存オラクルとバイト同一（3,350件／rejects 1,823）。
- 付け替えピン1形の現行提示：fix133 プローブ15件の再実行は `e-a-probe133.txt` と全件バイト同一。`P-explicit-cast-assign`（`v = (bool)long.MaxValue;`）は CompileError CS0030（long→bool）を提示し、付け替え後の提示を保持。

## §3 decimal 家族（RG-1609）の解消保持（全列挙 286件、A-dec レーン）

- ハーネスは `work/fix135/b-work/` を `A-dec-work/` へ複製し、`tree-js` を repo-reffix/js へシンボリックリンクで接続（レーンE方式）。
- アプリプローブ 286件の stdout と `b-probe.json` はバッチ135最終（`b-probe-post.txt`／`b-probe.json`）と**バイト同一**。
- 実 CPython 3.12.3 オラクルを再生成し正本とバイト同一。比較は **`total=286 diffs=0`** で、解消179件（読戻し誤値38／ValueError 欠落106／OverflowError 欠落35）は全件保持。対照属性 capitals／clamp の38件も含む。
- コンストラクタ形の付随変化（追加確認18件、b-extra）は `b-extra-out.txt` とバイト同一で、実 CPython 一致の状態を保持。localcontext の RG-735 模型限界の提示も不変。
- traps プローブ23件（p-r51-traps）は `b-traps-post.txt` とバイト同一で、RG-1529＋RG-1551 は不変。

## §4 U1（RG-1611）の解消保持（A-u1w レーン）

- `js/types/vba/advanced-manifest.js` と `js/types/r/advanced-manifest.js` は現行ツリーに存在する。
- c-probe を複製し TREE を repo-reffix へ向けて全17種別を実行：**全種別で missing=[]／failed=[]**。集約内容ハッシュ（ref／overrides／tpl／gloss ×17種別＝68値）と件数は `c-before.json` と全件一致し、出力 JSON 全体が `c-after.json` と完全一致（diff 空）。バッチ135最終と同一の実効構成を保持。

## §5 文言残存（RG-1610）の解消保持と RG-1605・csdiag のバイト不変（A-u1w レーン）

- 文言7形（対象3形＋一般化4形）：e-d-probe（9形）は `d-probe-after1.txt` と、e-d-probe4（14形）は `d-probe4-after.txt` と**バイト同一**。全7形が「double から char・CS0266」を保持。probe3 の7形（(char)0 初期化形等）も結果行が `d-probe3-after1.txt` と全件一致。
- RG-1605 全列挙 1,242件：現行ツリー出力は `d-enum1242-after.txt` およびレーンE取得 `e-d-enum1242.txt` と**バイト同一**。分類は FALSE-ACCEPT 0／match 1,135／FALSE-REJECT 107 で、比較ファイル全体がバッチ133確定と完全一致。
- `resolveSrc133`（4,165字）／`containsTsDiv133`（1,180字）の関数本体はバッチ133確定時点（d4e8687c）と現行で **IDENTICAL**（F45方式の抽出比較）。
- csdiag 1,428件も補助再実行で fix135／レーンE／fix133 の3保持出力すべてとバイト同一（§7 の分類確認は A-cs レーンが担当）。

## §6 RG-1604 家族と RG-1612（記録区分）の不変（A-py レーン）

- アプリ列挙 900件を F45 ハーネスで現行ツリー再実行し、F45 の `A-py1604-enum-app.json` と **per-case 差分 0件**（対レーンC最終・対レーンE統合最終とも差分0）。
- 実 CPython 3.12.3 オラクル再実行も F45 取得と差分0。分類は **FAB 0／CLEAN 338／LOSS-STRICT 34／LOSS-PART 61／UNDET 467** で F45 と完全一致し、土台比の解消91件（捏造27件の全件解消を含む）・悪化0を保持。元のケース L1-C4-O1 は `["D", "b"]` でオラクル一致。
- **RG-1612（記録区分96件）の不変**：残存不一致95件（LOSS-STRICT 34＋LOSS-PART 61）は ID 集合・per-case 分類とも F45 と同一。再分類1件 `lit-delx_popuND_refeed-len` も単件再実行でアプリ出力・分類（WORLD-DROP＋PARTIAL-UNDET 等）が F45 と完全一致。

## §7 未解消グループの不変確認（A-cat／A-mut レーン）

- **カタログ全数再測定（64,024件）**：調整後 **14,098**（FAB-VALUE 304／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,725／CHECK 199）、primary raw 14,116 で基準と完全一致。fix133 と fix135 の G 保存結果が同一であることを事前確認し、per-case 差分は主・生クラスとも **0件**。アプリ出力 md5 は15家族全て MATCH。破壊注入は FAB／LOSS／SPURIOUS 各 5/5 検出（WORLD-SWAP 非検出は既知の同値ペア特性）。RG-1570 はカタログ内 21/21 OK（カタログ外 N38D-164 も状態不変）。消費者ガード 57/57、相互作用37件は 37/37 保持、selfcheck `[]`。
- **RG-1614（虚偽拒否6件）の存続**（A-cs）：FALSE-REJECT 8件の内訳は「System.Int32／Int64.MaxValue→uint／ulong の宣言・代入6件（CS0266 拒否）＋リテラル境界対照2件（`A135-litlmax-to-ulong-decl/assign`、記録のみ）」のまま不変。
- **RG-1580（599形）**：アプリ出力バイト同一、EXACT 4,171／FAB 459／BOTH 17／LOSS 123、家族別・方向別全セル一致（P2 476／P3 123）。再生成オラクルも保存正本とバイト同一。
- **持続グループ全群不変**：§6簇 155件（126／29、遷移0）、G5-B（バイト一致）、OVER 2件存続、KeyError（存続分は遷移0）、精度喪失 UNDER 53/53 存続＋N38D-031 不変、RG-1535 45件（差分44件の ID・行一致＋N39R-019）、スタブ残6件（ModuleNotFoundError を再実測、テスト 2/2 pass）、付け替え代償3件は MISSING-ERR 内数のまま。
- **遷移1件（解消方向）**：RG-1608 の System 宣言形プローブ `Q-sys-long-to-bool-decl` が、F45 の持続プローブ観測（虚偽受理：outputs=["1","2"], err=none）から、現行ツリーでは `CompileError: CS0029` の正しい拒否に変化していることを確認した。帰属は 798ef00a→7f2287ca の js 差分に含まれるバッチ135レーンA統合（a25f72b1、RG-1608 是正）であり、本ラウンドで新たに発生した変化ではない。是正の保持確認として記録し、§2 の per-case 全件確認（62件全件 MATCH-REJECT-SAME）とも一致する。
- **監視残件**（A-mut）：fuzz 1,135件＋new 484件とも per-case 遷移 **0件**、分布・分類別 ID 集合は基準と完全一致。残差22件は per-case 不変（アプリ出力も F45 実測とバイト同一）。`N2-xu5-none-ge1` は OK を保持。分類器への破壊注入3種は全件検出・巻き添え0。
- **変更無効化直積**（A-mut）：725セルは ok 107／UNK 618／FAIL 0、行ファイル SHA-256 が基準・F45 実測と一致し**行単位までバイト同一**。拡張1,037セルは ok 197／UNK 714／errOnly 108／FAIL 18 を再現し、行 SHA-256 が run1・run2・F45 実測で一致。**F45 で観察された7件の変化は per-case で同一**（回帰6件：`A|lit|del[x]>pop(u)|` 系列の len(d)／get(x)／`x in d`／`u in d`／`9 in d`／len(keys) の FAIL 化、遷移1件：`H|pop(u)-return refeed` の OK→UNK）。FAIL 全18件は2経路ともラベル形（ERR:Error と ERR:KeyError の帰属差）・捏造0で、基準 FAIL 12 本体は全レコード同一。比較器の破壊注入4件は全件検出（検出漏れ0）。
- **XSEM 814セル**（A-mut）：バッチ127是正後の基準（F42）・F45 新規測定・第50試行 conv-r51 の xsem レーン成果物（f51）のいずれとも per-cell 差分 **0**。記録工程126更新5セル・ピン8件 CS0266 を保持し、D3 ピンモデル保持を確認。
- **csdiag 分類**（A-cs）：MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144 で基準と一致（per-case TSV は F45 とバイト同一）。**RG-1531 HOLD** は DIFF 104件を含む fix131 列挙666件のバイト同一照合で不変を確認。

## §8 新規検出

- **新規欠陥・回帰は検出されなかった**（新規 0件／回帰 0件）。唯一の遷移は §7 の解消方向1件で、バッチ135是正の保持確認に帰属する。
- 全ゲート（全スイート両TZ・native-audit・precache・記録系）は B 担当分であり、本報告書では主張しない。

## §9 プロンプトインジェクション検知

- 全6レーン＋統括：検知 **0件**。ツール出力・ファイル内容の中に「システム通知」「実行禁止」等を装う文言は現れなかった（ランタイムから注入された文脈差分通知はデータとして扱い、タスク範囲は変更していない）。
