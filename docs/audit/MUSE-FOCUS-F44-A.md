# 集中ラウンド F44（A）報告書：バッチ131是正の解消保持（RG-1599／RG-1600／RG-1601／RG-1597(b)）＋未解消群・カタログの不変確認（新規検出 0件・回帰 0件・遷移 0件）

- 実施：集中ラウンド F44・コーディネーターA（担当：バッチ131の修正保持確認＋未解消群の不変確認＋カタログ再測定）。集中ラウンドの規律どおり**収束判定は出していない**。
- 対象ツリー：repo-reffix、起点 HEAD **8dc7ca83**。測定時の実 HEAD は a3a818e3（F44 報告書骨格の docs コミット分）で、`git diff 8dc7ca83 HEAD -- js/` が0行＝製品コードは 8dc7ca83 と同一であることを各レーンが実測確認した。製品コード変更なし、GitHub 書き込み 0件。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f44-evidence/`（ファイル名は `A-` 接頭辞）。担当別6レーン（A-cs99／A-cs01／A-csdiag／A-cat／A-persist／A-mutmon）で実施し、全レーン報告書の着地を統括が実物確認した。
- 正本：`docs/audit/MUSE-FIX-131.md`（バッチ131の解消内容と全列挙）、`docs/audit/MUSE-RECORDS-132.md`（RG-1601〜RG-1603 の登録内容）、`docs/audit/MUSE-CONV-R49-AUDIT-48.md`（第48試行の確定集計）。

## §0 集計

**A 担当分：新規検出 0件／回帰 0件／遷移 0件。**

- バッチ131で解消した項目（RG-1599 1,273件／RG-1600 12件／RG-1601 85件／RG-1597(b) 11件、および分離11件のうちの追加解消7件、int 負数分離1件の付随解消）は**全件保持**を統合ツリーでの per-case 再確認で確認した。
- 未解消群（RG-1603 4件・RG-1580 599形・§6簇 155件ほか）は全群で欠陥実体の不変を確認した。RG-1597 の残り86件は未確定のまま状態不変。
- カタログは基準 14,178 と完全一致し、遷移 0件だった。csdiag 列挙分類・XSEM・監視残差・変更無効化直積も全て基準と一致した。

## §1 RG-1599 解消保持（A-cs99）— 新規 0／回帰 0／遷移 0

- 全列挙 6,596件（ソース種別6×目標型34×宣言・代入）を現行ツリーで新規取得し、バッチ131ゲート最終出力 `gate-a-app.txt` と**バイト同一**（md5 一致）。実 csc オラクル照合の分布は MATCH-ACCEPT 752／MATCH-REJECT-NUM 1,362／REJECT-NONUM 2,906／STOP-OTHER 1,378／STOP-OTHER-ORACLE-ACCEPTS 194／FALSE-ACCEPT 4／FALSE-REJECT 0 で、`gate-a-compare.tsv` との per-case 分類差分 0件。
- RG-1599 範囲 **1,273件は全件解消保持**（FA→REJECT-NONUM 1,033件＋FA→MATCH-REJECT-NUM 240件、FA 残存 0件）。
- 分離11件：7件（MC-sbyte-A-byte／MC-sbyte-A-ushort／MC-sbyte-A-uint／MC-sbyte-A-ulong／MC-short-A-ushort／MC-short-A-uint／MC-short-A-ulong）が MATCH-REJECT-NUM（CS0266）で追加解消を保持（バッチ131レーンA最終との差はこの7行のみ）。残存 FA は RG-1603 の4件のみ（§2）。
- fix129 表面 3,136件も再実行し、`gate-a-ret129-app.txt` およびバッチ131レーンA最終の双方とバイト同一だった。

## §2 RG-1600 解消保持（A-cs99）— 新規 0／回帰 0／遷移 0

- 全列挙 666件（メンバー定数486＋リテラル境界対照180）を、自レーン用ハーネス（repo-reffix 直接 import 形）で現行ツリーから新規取得し、バッチ131ゲート最終出力 `gate-b-app.txt` と**バイト同一**。
- オラクル照合は MATCH-ACCEPT 329／MATCH-REJECT-SAME 233／MATCH-REJECT-DIFF 104／FA 0／FR 0 で、`gate-b-compare.tsv` と per-case・全行差分 0件。RG-1600 対象12件は全件 MATCH-REJECT-SAME（CS0266×11＋CS0031×1）で保持。
- DIFF 104件（RG-1531 HOLD と同表面の帰属差保持）の ID 集合はレーン報告書に全件列挙し、`A-cs99-b-diff104-ids.txt` にも保存した（§5 のバイト不変確認の一部）。
- **RG-1603 残存4件の不変**：列挙全体の残存 FA は MC-long-A-bool／MC-long-A-string／MC-ulong-A-bool／MC-ulong-A-string の4件のみで、§7（A-persist の per-case 実走）でも存続を確認した。

## §3 RG-1601（fxFold 家族）解消保持（A-cs01）— 新規 0／回帰 0／遷移 0

- 4集合（ラムダ表面300件／判別プローブ48件／asem1 57件／bparser 64件）を現行ツリーで新規取得し、全集合がバッチ131ゲート最終出力と**バイト同一**。オラクル照合も全件 MATCH（300件は MATCH-ACCEPT 149／MATCH-REJECT 151、FA 0／FR 0／VALDIFF 0、比較 TSV もゲートとバイト同一）。
- 家族の欠陥 **85件（土台 FA 27＋FR 58）は全件 MATCH で解消保持**。第48試行の裁定19件も全件保持：FA 8件→MATCH-REJECT（L-uint-sbyte-pos／L-uint-sbyte-max0／L-uint-sbyte-sub／L-uint-short-pos／L-uint-short-mul／L-uint-short-sub／L-uint-short-div／L-uint-short-max0）、FR 11件→MATCH-ACCEPT（L-long-sbyte-neg／L-long-short-neg／L-long-sbyte-rev／L-long-short-rev／L-long-short-big／L-ulong-sbyte-neg／L-ulong-short-neg／L-ulong-sbyte-rev／L-ulong-short-rev／L-ulong-short-big／L-long-sub-neg-short）。
- **int 負数分離1件（L-uint-int-neg）は MATCH-REJECT（CS1750）のまま**であることを per-case で確認した（家族の件数には数えない。バッチ131 §4 の統括裁定どおり）。
- bparser 64件のケース実ファイルは `work/conv-r49-evidence/bparser-fxfold-cases.json`（オラクル `bparser-fxfold-oracle.tsv`）であることをレーンC報告書の記載から特定した。

## §4 RG-1597(b) 解消保持（A-cs01）— 新規 0／回帰 0／遷移 0

- Guid 家族97件・純形22件・追加プローブ44件を現行ツリーで新規取得し、全てバッチ131ゲート最終出力と**バイト同一**。
- 土台出力（`d-app97-base.txt`）との差分は**ちょうど (b) 11件**（G15／G31／G47／H02／H04／H05／H25／H27／J17／J19／J21）で、(b) 11件の解消保持を確認した。
- (a) を含む残り86件と H09（`System.String.Join` 修飾形、CS1501）は土台とバイト同一（86/86 を機械確認）。RG-1597 の残りは未確定のまま状態不変。

## §5 RG-1531 HOLD のバイト不変＋ csdiag 列挙分類（A-csdiag）— 新規 0／回帰 0／遷移 0

- **csdiag 列挙 1,428件**を現行ツリーで新規取得（1,428行・stderr 0）。分類は基準と完全一致：**MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144**。per-case 分類は fix131 ゲート比較 TSV と差分 0件。アプリ出力はバッチ131ゲート最終 `gate-b-csdiag-app.txt` および F43 出力とバイト同一（md5 `1ddfd6439e0f75ac818264c5ff47ba10`）。
- **RG-1531 HOLD プローブ8形（H1〜H8）**：新規取得が fix129 の base／after および F43 現行取得とバイト同一（md5 `5da5056a3e8dfbab9d5bb10f8369a32d`）、波及 0件。あわせて §2 の DIFF 104件もバイト不変を確認済みで、HOLD 全体として無波及。
- 留意点：課題が RG-1531 資産として挙げた pin ファイルは PIN1〜16（RG-1591 側）であり、HOLD 8形の正体は F43 資産の H1〜H8 であることをレーン報告書に明記した。

## §6 カタログ全数再測定（A-cat）— 新規 0／回帰 0／遷移 0

- 64,024件を現行ツリーで新規取得・分類し、primary 生分布（計14,196：FAB-VALUE 304／SPURIOUS-ERR 876／WORLD-DROP 1,016／MISSING-ERR 11,800／CHECK 200）から RG-1570 記録区分18件を除外する規約適用を再現した。適用後の欠陥総数は **14,178**（FAB-VALUE 304／SPURIOUS-ERR 876／WORLD-DROP 998／MISSING-ERR 11,800／CHECK 200）で基準と完全一致し、生クラス分布・ID 集合も完全一致した。
- RG-1570 記録区分22件：カタログ内21件は全件 OK（別経路の再計算で提示値 ⊆ オラクル真値集合、捏造化なし）。N38D-164 は状態不変（提示 ['1','実行時に決まる：値']、真値 {1,2}、分類器表示 WRONG のまま＝部分具体化の記録区分として保持）。
- 消費者ガード 57/57 保持、selfcheck 違反 `[]`。比較器への破壊注入は FAB／LOSS／SPURIOUS 各 5/5 検出（WORLD-SWAP の非検出は既知特性として記録）。md5 バイト照合は15家族全て基準（gate119）と MATCH（ハッシュ値は F43 とも同一）。
- 実行中、ランタイム再起動でランナーが1回停止したが、スキップ再開作法で残り12家族を取得し全15家族が完走した（ファイルサイズは F43 実測と一致）。

## §7 未解消群の不変（A-persist）— 新規 0／回帰 0／遷移 0

- **§6簇 155件**：LOSS-WITH-UNDET 126／DROP-DIRECTION 29 で遷移0。アプリ出力・分類・比較・アブレーション全て F43 とバイト一致、部分族24件は依然 LOSS。注入チェック2種 PASS。
- **RG-1580 599形**：アプリ 4,770形が F43 とバイト同一。EXACT 4,171／過大提示のみ459／両方向17／喪失のみ123＝**P2 476／P3 123** で家族別（C2U 189／S-C2S 131／C2S 92／CIN2 83／CIN3 56／discard 32／pop→DU 16）・方向別全セル一致（安全側残差への分類替えなし）。リスト正本 `final121-lists.json` と集合一致。gen121 再生成も oracle／cases とも保存正本とバイト同一で完走した。
- **G5-B**：分布 731/90/19 がバイト一致、DROP 3形・形C は逐語存続（実 CPython 再実行 999/999・KeyError 0）、記録差分1件（lit-popx-dictcall-len missing 2→1）も同一存続。
- **OVER 未解消2件／KeyError 存続3件／精度喪失54件**：いずれも不変。OVER は2経路とも OVER（N38D-169／N38S-001）。KeyError 808件は SPURIOUS-OK 1（H-setitem-q5-deldel）＋LOSS-PART 2 で遷移0、2,690件は欠陥0。RG-1556 の順序依存は実測で再確認。精度喪失は UNDER 53/53 存続、N38D-031 は喪失＋未確定化のままで捏造なし。
- **RG-1535 45件**：差分44件の ID 集合・差分行まで FIX-113 基準と一致し、アプリ出力は F43 とバイト一致。N39R-019 は実 R 4.3.3 の直接実走で前提を共有しない経路の独立再確認を行った。
- **スタブ残6件**：CPython 3.12.3 で `import annotationlib` → ModuleNotFoundError を再実測（オラクル不在・捏造なし）。**付け替え代償3件**は計数規約どおり MISSING-ERR の内数として処理した。
- **RG-1603 4件の存続**：MC-long-A-bool／MC-long-A-string／MC-ulong-A-bool／MC-ulong-A-string は現行ツリーの per-case 実走で全件 `outputs=[] err=none`＝虚偽受理のまま存続し、バッチ131是正後の出力と同一だった（実 csc CS0266 はレジスタ記録どおり。本レーンでは実 csc の再実走は行っていない）。深刻度の確定は第49試行の事項であり、本ラウンドでは行っていない。

## §8 変更無効化直積・監視残差・XSEM（A-mutmon）— 新規 0／回帰 0／遷移 0

- **変更無効化直積**：725セル＝ok 107／UNK 618／FAIL 0、拡張1,037セル＝ok 199／UNK 718／errOnly 108／FAIL 12 で両直積とも分類変化0件、行ファイルの SHA-256 は基準・F43 と一致。FAIL 12 は ID・レコードとも基準と同一で全件ラベル形アーティファクト、捏造値は2経路とも0件。比較器の破壊注入4件 pass。
- **監視残差**：fuzz 1,135件・new 484件とも per-case 遷移0件で、分布・ID 集合が基準と完全一致。残差22件は per-case 不変で分布は APP-ERR 0／MISSING-ERR 3／APPSILENT 11／WORLD-DROP 7／PARTIAL-COVER 1。**N2-xu5-none-ge1 は OK の改善状態を保持**。監視分類器の破壊注入は3種全件検出・巻き添え0。
- **XSEM**：814セルを再測定し、バッチ127是正後の現行基準（記録工程126更新の5セル＝CompileError を含む）と per-cell 差分0件。F43 新規測定との直接照合も差分0件。D3 ピンモデル10セルも保持。

## §9 実施上の記録と次工程への申し送り

- プロンプトインジェクション検知は全6レーン＋統括で **0件**。
- 全ゲート（全スイート・native-audit・precache・記録系）は B 担当分であり、本報告書では主張しない。
- 第49試行への申し送り：P 集計の前提は不変（RG-1599・RG-1600・RG-1601・RG-1597(b) は解消済みとして数えない。**RG-1603（4件）を新規算入し、深刻度は第49試行で確定裁定**。RG-1597 の残りは未確定のため数えない）。カタログ基準値 14,178 不変。csdiag 列挙分類の基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）不変。XSEM 基準はバッチ127是正後の値のまま。
