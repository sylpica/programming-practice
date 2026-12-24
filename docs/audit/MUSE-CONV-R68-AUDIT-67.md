# 第67試行 全体監査報告書（MUSE-CONV-R68-AUDIT-67）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **134bce13**（F73-B 確定コミット。製品コード js/ は修正バッチ145製品コミット **95ffb764** と同一であることを統括および各レーンが `git diff 95ffb764 HEAD -- js/` ＝0行で実測。報告書骨格コミット 80bc7d12 以後のツリー差分も js/・tests/・scripts/ について 0行であることを各レーンが実測）。
- 役割：全22レーンの報告書を取り込み、裁定事項1〜7の維持可否を判断し、最終集計を正本として確定させる。**G-10（ブラウザ層ソーク）は親工程が並行実施し、その結果（欠陥0件）を統括が本報告書の §4 へ統合済み**であり、本報告書は全角度完走の完成形である。
- 前試行（第66試行）の確定集計：P1＝0項目／0ケース、P2＝6項目／2,619ケース、P3＝12項目／12,334ケース、合計 18項目／14,953ケース。
- 第66試行以降の製品変更：なし（記録工程156・集中ラウンド F72／F73 は文書・測定のみ。区間 95ffb764→134bce13 の js/ 差分は g78911 が G-08 で 0バイトを実測し、全差分22ファイルは記録系 docs／PROGRESS／レジスタ＋ピンテスト2件のみ）。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r68-evidence/`（各レーンの `<lane>-report.md`／`<lane>-progress.md`、COORDINATION.md、親の `parent-g10-*`）。
- 角度カタログ：`~/workspace/programming-practice-audit/audit-angle-catalog.md`（A〜F 群＋G-01〜G-12、D-15 は設計上 N/A）の全角度を実施した。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝6項目／2,619ケース、P3＝12項目／12,334ケース、合計 18項目／14,953ケース。**
- **本試行の新規欠陥検出：0件**。全22レーンのいずれからも新規候補はなかった（afuzz の新規シード 193847・cases68 400件でも新規候補 0件、fab-check 2,400件で具体値 FAB 0）。
- **第66試行との差分は全項目で 0**（項目数・ケース数とも完全一致）であり、2経路検算（項目別加減算／合計差分）で一致を確認した。**説明の付かない差分は0件**（§4）。解消・新規算入・遷移はいずれも発生していない。
- **収束判定：非収束**。実質的欠陥（18項目／14,953ケース）が残存するため、「全体監査2回連続オール0件」のカウントは開始されない（連続0件は依然 0回）。
- 裁定事項1〜7は全件維持を確定した（§5）。g01 は第66試行で確定したセットアップ申し送り（ディレクトリも複製対象に含める／コーパス成否は各ステップの exit 値で確認する）を本試行で実施し、bパス単独 still は main 174／impl 266／occ 15 で確定値と完全一致した（裁定5）。
- プロンプトインジェクション検知は全レーン合計 **0件**（§7）。
- G-10（親実施）は**欠陥0件**（30回連続）で統合済みであり、本判定に含む（§4）。
- 実施経過の注記：本試行中、ランタイム再起動・ツール側タイムアウトによる中断が複数レーンで発生したが（afuzz／invariants／gate／cexec／fref1／g01／asem1／asem2／bparser）、いずれも着地済み成果を保持する再開可能ランナーで各レーン自身が回復し完走したため、フィニッシャー引き継ぎは不要だった。報告書は全22レーン分が着地した。gate のシャード timeout 抵触・fref2 の本走 TIMEOUT／EOFError 4件はいずれも直接再実行等で全件切り分け済みであり測定結果への影響はない（§6）。いずれも各レーン報告書に記録がある。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全22レーンのいずれも P1 相当の新規検出・存続項目を報告していない（G-10 も欠陥0件で P1 相当なし）。

## §2 P2 全列挙（6項目／2,619ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants が現行ツリーで 64,024件を全数再測定し確定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（primary raw 976、RG-1570 調整後）。第66試行値と完全一致し、F69-A・修正バッチ145確定値との per-case 分類差分・アプリ出力差分はともに 0件、r67→r68 の遷移は 0件（解消36件は全件保持、clean→defect 0件）。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz が 4,770形を再実行し、分類・方向別・家族別とも確定値と完全一致（summary バイト同一、回帰0件）。状態不変。
3. **OVER 1ケース**：`N38S-001` のみ存続（afuzz が cases38・over7 の双方で同一件を確認、mismatch ファイルもバイト同一）。状態不変。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1 `lit-delu_popx-refeed-items`＋形C 捏造 KeyError パス2件。per-case で存続・不変。
5. **KeyError SPURIOUS-OK 1ケース**（cexec 主担当／invariants 副確認、二重計上なし）：`H-setitem-q5-deldel`。808集合の分類は前試行とバイト同一。存続。
6. **RG-1622 捏造方向 1ケース（裁定7で算入済み）**：`sys0446-popU`。アプリ提示は **["20", "D"]** だが、実 CPython 3.12.3 の世界列挙では出力は **["D"] のみ**であり '20' は全世界で到達不能な誤値である（asem2 が現行ツリーで世界列挙により再導出し、前試行・バッチ145のオラクルと一致）。状態不変・未解消。

## §3 P3 全列挙（12項目／12,334ケース）

1. **カタログ喪失系2クラス 11,921ケース**（invariants 全数再測定）：MISSING-ERR **11,722**／CHECK **199**。第66試行と完全一致。悪化集合は247件が主クラス MISSING-ERR で存続し残り1件は解消済み OK（悪化一覧は r67 とバイト同一、md5 8d03f72f…、別パス同士の真の比較で確認）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し全件喪失方向のまま存続、捏造方向への変質0。全件列挙は本節末尾（機械列挙 `g3456-work/s6-enum-r68.txt` は前試行 `s6-enum-r67.txt` とバイト同一であることを統括自身が cmp で実測した。md5 01d5b7ba1d87194e9dba3f82f530ef28、5,419 bytes、ID 重複0）。
3. **RG-1580 P3分 123ケース**（LOSS）：afuzz 再実行で不変。
4. **G5-B 喪失方向 2ケース**（cexec）：`lit-delu-refeed-len`／`lit-popu-refeed-len`。存続・不変。
5. **KeyError LOSS-PART 2ケース**（cexec／invariants）：`G-od-q5-get5`／`G-od-q5-get7`。存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：afuzz 再測定で全件不変（mismatch-cases38 は前試行とバイト同一）。
7. **監視残差 22ケース**（invariants が per-case で全件不変を確認）：APP-ERR 0／MISSING-ERR 3（`B-update-delx-geti-x`／`B-update-popx-geti-x`／`B-update-delu-geti-u`）／APPSILENT 11（`A2-setitem-upd-del-geti`／`A2-setitem-del-upd-geti`／`B-update-delx-geti-u`／`B-update-popx-geti-u`／`B-update-delu-geti-x`／`B-update-delu-geti-5`／`B-odict-delx-geti-u`／`B-odict-popx-geti-u`／`E-od-delx-geti`／`F-set-r1-disc-rm`／`F-set-r2-disc-rm`）／WORLD-DROP 7（`N1-odict-delu-memitems`／`N1-odict-delu-memkeys`／`N1-odict-popu-memitems`／`N1-odict-popu-memkeys`／`N2-u9-disc9-eqempty`／`N2-u9-disc9-ge1`／`N2-u9-disc9-len`）／PARTIAL-COVER 1（`N2-x9-rmu-mem9`）。
8. **スタブ 6ケース**（annotationlib）：fref2／fref3 がオラクル不在のまま定型スタブ文で保持されることを確認。状態不変。
9. **RG-1535 45ケース**（差分44件＋集合外 N39R-019、付記 N40R-011）：afuzz が summary バイト同一を確認、asem3 も実 R 4.3.3 新規オラクルで副確認（差分44件の ID 集合・内容とも完全一致）。状態不変。
10. **RG-1107 H家族 2ケース**（H-dict-get-identity／H-dict-in-identity）：invariants の行列再測定で 1,164/1,166、乖離2セルは保持裁定のまま状態不変。
11. **RG-1622 喪失方向 2ケース（裁定7で算入済み）**：`sys0101-popU`（アプリ提示 ["a"]／真値 ["20", "a"]、u=2 の世界のみ '20' を取りこぼす。分岐基盤クラス＝削除記録×再追加の値運搬）と `tgt-del-aft-sdu-pop2`（アプリ提示 ["20"]／真値 ["20", "D"]、u=2 の世界のみ 'D' を取りこぼす。スナップショット del と pop 具体ヒット経路の削除記録非参照）。いずれも asem2 が現行ツリーで世界列挙により再導出し、前試行・バッチ145のオラクルと一致。状態不変・未解消。
12. **精度残余群 0ケース**：asem1／asem2／asem3 が安全側存続を確認（未確定→誤値0）。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r68.txt` で、前試行の `s6-enum-r67.txt` とバイト同一であることを統括自身が cmp で実測した。ID 重複0）
#### LOSS-WITH-UNDET 126件

1. updT-delx_refeed-getiu
2. updT-popx_refeed-getiu
3. updT-popxd_refeed-getiu
4. lit-delx_refeed-getiu
5. copy-delx_refeed-getiu
6. dictcall-delx_refeed-getiu
7. spread-delx_refeed-getiu
8. updT-delx_popuND_refeed-len
9. updT-delx_refeed_delu-len
10. updT-delx_refeed_delu-memx
11. updT-delx_refeed_refeed-getiu
12. updT-delu_delx_refeed-len
13. updT-delu_popx_refeed-len
14. updT-delu_refeed_popu-getix
15. updT-delu_refeed_popu-getiu
16. updT-delu_refeed_popuND-len
17. updT-delu_refeed_popuND-getix
18. updT-delu_refeed_popuND-getiu
19. updT-delu_refeed_popuND-memx
20. updT-popx_popuND_refeed-len
21. updT-popx_refeed_delu-len
22. updT-popx_refeed_delu-memx
23. updT-popx_refeed_refeed-getiu
24. updT-popu_delx_refeed-len
25. updT-popu_popx_refeed-len
26. updT-popu_refeed_popu-getix
27. updT-popu_refeed_popu-getiu
28. updT-popu_refeed_popuND-len
29. updT-popu_refeed_popuND-getix
30. updT-popu_refeed_popuND-getiu
31. updT-popu_refeed_popuND-memx
32. updT-popuND_delx_refeed-len
33. updT-popuND_popx_refeed-len
34. updT-popuND_refeed_popu-getix
35. updT-popuND_refeed_popu-getiu
36. updT-popuND_refeed_popuND-len
37. updT-popuND_refeed_popuND-getix
38. updT-popuND_refeed_popuND-getiu
39. updT-popuND_refeed_popuND-memx
40. updT-setx_delx_refeed-getiu
41. updT-setx_popx_refeed-getiu
42. updT-setdefu_delx_refeed-getiu
43. updT-setdefu_popx_refeed-getiu
44. lit-delx_refeed_delu-len
45. lit-delx_refeed_delu-memx
46. lit-delx_refeed_popuND-len
47. lit-delx_refeed_popuND-memx
48. lit-delx_refeed_refeed-getiu
49. lit-popx_refeed_popuND-len
50. lit-popx_refeed_popuND-memx
51. lit-setx_delx_refeed-getiu
52. lit-setdefu_delx_refeed-getiu
53. lit-updU_delx_refeed-getiu
54. upd1-delu_setdefu_delx_refeed-getiu
55. upd1-delu_setdefu_refeed_delx-getix
56. upd1-delu_setdefu_refeed_delx-getiu
57. upd1-delu_setdefu_refeed_delu-getix
58. upd1-delu_setdefu_refeed_delu-getiu
59. upd1-delu_setdefu_refeed_popx-getix
60. upd1-delu_setdefu_refeed_popx-getiu
61. upd1-delu_setdefu_refeed_popu-getix
62. upd1-delu_setdefu_refeed_popu-getiu
63. upd1-delu_updU_popx_refeed-getiu
64. upd1-popu_setdefu_delx_refeed-getiu
65. upd1-popu_setdefu_refeed_delx-getix
66. upd1-popu_setdefu_refeed_delx-getiu
67. upd1-popu_setdefu_refeed_delu-getix
68. upd1-popu_setdefu_refeed_delu-getiu
69. upd1-popu_setdefu_refeed_popx-getix
70. upd1-popu_setdefu_refeed_popx-getiu
71. upd1-popu_setdefu_refeed_popu-getix
72. upd1-popu_setdefu_refeed_popu-getiu
73. upd1-popu_updU_popx_refeed-getiu
74. lit-delx_refeed_delu_popu-len
75. lit-delx_refeed_delu_popu-memx
76. lit-delx_refeed_delu_setdefu-len
77. lit-delx_refeed_delu_setdefu-getiu
78. lit-delx_refeed_delu_setdefu-memx
79. lit-delx_refeed_delu_updU-len
80. lit-delx_refeed_delu_updU-getiu
81. lit-delx_refeed_delu_updU-memx
82. lit-delx_refeed_refeed_delu-len
83. lit-delx_refeed_refeed_delu-memx
84. lit-delx_refeed_refeed_refeed-getiu
85. lit-delu_delx_setdefu_refeed-len
86. lit-delu_delx_setdefu_refeed-getiu
87. lit-delu_delx_setdefu_refeed-memx
88. lit-delu_delx_updU_refeed-len
89. lit-delu_delx_updU_refeed-getiu
90. lit-delu_delx_updU_refeed-memx
91. lit-delu_setdefu_delx_refeed-getiu
92. lit-delu_setdefu_refeed_delx-getix
93. lit-delu_setdefu_refeed_delx-getiu
94. lit-delu_setdefu_refeed_delu-getix
95. lit-delu_setdefu_refeed_delu-getiu
96. lit-delu_setdefu_refeed_popx-getix
97. lit-delu_setdefu_refeed_popx-getiu
98. lit-delu_setdefu_refeed_popu-getix
99. lit-delu_setdefu_refeed_popu-getiu
100. lit-delu_updU_delx_refeed-getiu
101. lit-popu_delx_setdefu_refeed-len
102. lit-popu_delx_setdefu_refeed-getiu
103. lit-popu_delx_setdefu_refeed-memx
104. lit-popu_delx_updU_refeed-len
105. lit-popu_delx_updU_refeed-getiu
106. lit-popu_delx_updU_refeed-memx
107. lit-popu_setdefu_delx_refeed-getiu
108. lit-popu_setdefu_refeed_delx-getix
109. lit-popu_setdefu_refeed_delx-getiu
110. lit-popu_setdefu_refeed_delu-getix
111. lit-popu_setdefu_refeed_delu-getiu
112. lit-popu_setdefu_refeed_popx-getix
113. lit-popu_setdefu_refeed_popx-getiu
114. lit-popu_setdefu_refeed_popu-getix
115. lit-popu_setdefu_refeed_popu-getiu
116. lit-popu_updU_delx_refeed-getiu
117. lit-setdefu_delx_refeed_delu-len
118. lit-setdefu_delx_refeed_delu-memx
119. lit-setdefu_delx_refeed_refeed-getiu
120. lit-setdefu_setdefu_delx_refeed-getiu
121. lit-setdefu_updU_delx_refeed-getiu
122. lit-updU_delx_refeed_delu-len
123. lit-updU_delx_refeed_delu-memx
124. lit-updU_delx_refeed_refeed-getiu
125. lit-updU_setdefu_delx_refeed-getiu
126. lit-updU_updU_delx_refeed-getiu

#### DROP-DIRECTION 29件

1. updT-delx_refeed-memu
2. updT-delu_refeed-getix
3. updT-popx_refeed-memu
4. updT-popu_refeed-getix
5. updT-popuND_refeed-getix
6. updT-popxd_refeed-memu
7. updK-delu_refeed-getix
8. updK-popu_refeed-getix
9. updK-popuND_refeed-getix
10. updT-delx_popuND_refeed-memx
11. updT-delu_delx_refeed-memx
12. updT-delu_popx_refeed-memx
13. updT-delu_refeed_delx-memx
14. updT-delu_refeed_popx-memx
15. updT-delu_refeed_refeed-getix
16. updT-popx_popuND_refeed-memx
17. updT-popu_delx_refeed-memx
18. updT-popu_popx_refeed-memx
19. updT-popu_refeed_delx-memx
20. updT-popu_refeed_popx-memx
21. updT-popu_refeed_refeed-getix
22. updT-popuND_delx_refeed-memx
23. updT-popuND_popx_refeed-memx
24. updT-popuND_refeed_delx-memx
25. updT-popuND_refeed_popx-memx
26. updT-popuND_refeed_refeed-getix
27. updT-setdefu_delu_refeed-getix
28. updT-setdefu_popu_refeed-getix
29. updT-setdefu_popuND_refeed-getix

## §4 ゲート・ベースライン要約と G-10（測定 HEAD 134bce13）

### ゲート

（gate レーン実測、証拠 `gate-report.md`）全スイート（ファイル分割形）は UTC・Asia/Tokyo とも **968ファイル／15,770件／pass 15,769／fail 0／skip 1** で基準完全一致。skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみであり、その前提条件である `~/workspace/advanced-inventory/` の不在を gate レーンが開始時・終了時に実物確認した（配置条件：不在のためインベントリ照合が skip される。fail 0 が不変条件）。native-audit は rc=0・`all_passed: true`・checks 356・C# 59/59・python_execution 217。precache は開始時・終了時とも `[]`（rc=0）。記録系5ファイルは両TZとも 35/35、fix144 は両TZ 7/7、fix145 は両TZ 28/28。シャード timeout（600秒）抵触は fix59-py-reflevels（両TZ）と muse-conv-r2-pyengine（Tokyo のみ）で、単独再実行ではいずれも基準値どおり完走したためタイミング要因と切り分け、製品欠陥ではない（§6）。conv-r9-xpath は本試行では両TZともシャード内で 21/21 pass し再実行不要だった。実行中のランタイム再起動による全シャード SIGTERM 中断（着地済み UTC 417行／Tokyo 418行）は、既存行スキップ形の再開ランナーで回復し完走した（dupcheck：UTC 968一意／重複33・不一致0、Tokyo 968一意／重複27・不一致0）。

### G-10（親実施）

- 親工程が v3 ハーネスで実施し、結果は証拠 `parent-g10.md`（同ディレクトリの `parent-g10-results.json`／`parent-g10-python-warm.json`／`parent-g10-soak.log`）として着地。統括が内容を実物確認し本節へ統合した。
- 結果：**欠陥 0件**（30回連続）。
- ソーク（各エンジン120回）は再起動前に完走した（結果ファイル 02:53 JST 着地）。Excel VBA／JavaScript／IPA擬似言語は mismatches 0／watchdogs 0。longSession rerunHash `eaadaad628a0d248` 一致。consoleErrors 0／pageErrors 0。
- Python のコールドスタート現象が本試行では出現した：mismatches 103／watchdogs 17、ベースラインは honest-timeout（baselineWatchdog True）。誤値・破損はなく、ウォームチェックで回復した。恒常の観察として記録し、欠陥として算入しない（非出現をもって解消と扱わないのと対の扱い）。
- ウォームチェック：試行1で正規ハッシュ `e08fe43dd95ceedf` 到達・30/30 同一。
- Python の localStorage +22（1790→1812）が本試行でも再現した（他3エンジンは不変、破損・誤表示なし）。裁定材料としての観察として記録し、欠陥として算入しない。

### ベースライン要約

- レジスタ：**45,345件・1,622グループ（RG-01〜RG-1622、次の空き RG-1623）**。dui／g3456 が台帳・PROGRESS・DEVELOPMENT・記録系テストで一致確認（ドリフト 0件、RG 数値集合 1〜1622 に欠番なしを機械抽出で実測）。PRG-5 ピンは **156**、F67-1 は**第66試行・バッチ156**として記録されていることを dui がテスト実物で確認した。
- F-02 総数 **30,224**（対応 11,887／宣言範囲外 18,105／未検証 232）が分類規則を共有しない二手法で完全一致（fref1）、漏れ・到達不能 0・重複名の影 0・badName 0。用語集 **339**／基礎ピン **142** 保持。C-11 implTotal **7,992** が3経路で完全一致（fref1）。LV-01 は全17種別の再生成が格納表とバイト一致（sha256 `92ee9c23…`、75,177 bytes。L1 1,407／L2 2,516／L3 26,301＝合計 30,224）。
- カタログ欠陥 **14,058**（invariants が 64,024件を現行ツリーで全数再測定し基準と完全一致、per-case 分類差分・アプリ出力差分とも F69-A・バッチ145確定値と 0件）：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 958（primary raw 976）／MISSING-ERR 11,722／CHECK 199。r67→r68 の遷移は 0件で、バッチ145の解消36件は全件保持、新規欠陥（clean→defect）0。
- 行列群：RG-1107 1,164/1,166（乖離2セル＝H家族・保持）／RG-1108 194/194／walk 505/505／伝播 50/50。消費者台帳は MATCH 367／UNK 43／DIFF 0／APP-ERROR 0 で前試行とバイト同一（md5 1c96d3ea…。接続108／部分4＝EQ-10／TR-04／MU-07／MU-08／未接続0 の内訳は従来どおり）。XSEM 814セルは xsem が全件新規実走し、バッチ127是正後の基準を含む全24照合先と per-cell 差分0（裁定6）。csdiag 基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）は bparser が 1,428件の分類で完全一致を確認。
- 変更無効化直積725セル：ok 107／UNK 618／FAIL 0。拡張直積1,037セル：ok 197／UNK 708／errOnly 108／FAIL 24（裁定3参照）。
- G-01 被覆残件上限：**≤720 を維持**（裁定5。本試行は申し送りチェックリストを実施した正しいセットアップで bパス単独 still が確定値と完全一致）。G-02 変異台帳96エントリは判定変化0件（KILLED 87／SURVIVED 5／注入不能4）、別枠変異も全件 KILLED 保持を g01 が再確認した（バッチ145代表変異3件 fail 12／3／1 を含む）。
- 保存系は両TZ fail 0（einfra：UTC 131/131、Tokyo 163/163）。precache 613件不変、キャッシュ名は現行値。アイコンは実物 180×180 PNG を einfra が実物確認。
- **計数基準の注記（tnmj）**：python engine.js の一意リテラルは同一抽出器（r67／r68 で md5 一致）で **3,203件** であり、全14リビジョンで aff74df8 基準の対称差 0。区間 95ffb764→134bce13 の js/ 差分は 0行。

### 第66試行との差分帰属（全件・2経路検算）

#### 経路1：項目別加減算

| 項目 | 第66試行 | 変動 | 第67試行 | 帰属 |
|---|---:|---:|---:|---|
| P2 カタログ捏造系3クラス | 2,137 | 0 | 2,137 | 不変（invariants が per-case 差分0・遷移0で確定） |
| P2 RG-1580 | 476 | 0 | 476 | 不変 |
| P2 OVER | 1 | 0 | 1 | 不変 |
| P2 G5-B 捏造方向 | 3 | 0 | 3 | 不変 |
| P2 KeyError SPURIOUS-OK | 1 | 0 | 1 | 不変 |
| P2 RG-1622 捏造方向 | 1 | 0 | 1 | 不変（裁定7の維持） |
| **P2 小計** | **2,619（6項目）** | **0** | **2,619（6項目）** | |
| P3 カタログ喪失系2クラス | 11,921 | 0 | 11,921 | 不変 |
| P3 §6簇 | 155 | 0 | 155 | 不変（機械列挙バイト同一を統括が cmp で実測） |
| P3 RG-1580 | 123 | 0 | 123 | 不変 |
| P3 G5-B 喪失方向 | 2 | 0 | 2 | 不変 |
| P3 KeyError LOSS-PART | 2 | 0 | 2 | 不変 |
| P3 精度喪失 | 54 | 0 | 54 | 不変 |
| P3 監視残差 | 22 | 0 | 22 | 不変 |
| P3 スタブ | 6 | 0 | 6 | 不変 |
| P3 RG-1535 | 45 | 0 | 45 | 不変 |
| P3 RG-1107 H家族 | 2 | 0 | 2 | 不変 |
| P3 RG-1622 喪失方向 | 2 | 0 | 2 | 不変（裁定7の維持） |
| P3 精度残余群 | 0 | 0 | 0 | 不変 |
| **P3 小計** | **12,334（12項目）** | **0** | **12,334（12項目）** | |
| **合計** | **14,953（18項目）** | **0** | **14,953（18項目）** | |

#### 経路2：合計差分

- 14,953 − 14,953 ＝ **0**。内訳：解消 0件・新規算入 0件・新規検出 0件・遷移 0件。項目数は 18→18。経路1と完全一致。**説明の付かない差分は0件。**

#### 裁定対象で算入しなかったもの（差分に現れないことの確認）

- RG-1597 残り86件（裁定1で未確定・不算入を維持）。H09 は別機構の未確定候補として分離維持。
- RG-1612 の残存喪失62件（裁定2で未確定・不算入を維持）。
- F45 拡張直積の観察集合13件（裁定3で観察維持、欠陥化しない）。cexec probe5 形D の改善方向の状態も観察のまま。
- afuzz 新規シード 193847（400件）：オラクル外の具体値提示は0件で計数外。標準セット23セットの per-case 差分は全て 0件。
- fref2 の expected 照合における実行条件差2件（`cloudformation / input`・`python / input`）は欠陥としない（§5）。本試行の本走では不一致4件（input 2形は stdin 未供給で EOFError として出現、pandas.DataFrame 両形2件は TIMEOUT）があったが、pandas 両形は制限120秒の直接実行で rc=0・出力 `30` 一致、input 2形は stdin 供給で正出力・PTY 供給で expected と完全一致を確認済みであり、全件切り分け済み（§6）。
- G-10 の Python コールドスタート出現（mismatches 103／watchdogs 17）と localStorage +22 の再現は観察であり欠陥としない（§4）。

#### 是正保持の確定

- バッチ145是正そのもの：RG-1620 解消保持を asem2（家族 2,990件全数再実行で OK 1,318／FAB 1／LOSS 2／UNDET-EXTRA 1,669 が確定値と per-case 差分 0、残存は RG-1622 の3件のみ、原典ケースは提示 ["a"] でオラクル一致）・afuzz（原典ケース N65D-102 の fresh 再実行で ['a'] 一致を確認）が確認。fix145 新規テスト両TZ 28/28（gate）。バッチ145代表変異3件は全件 KILLED（g01、F68-A〜F73-A の確定値とも一致）。
- バッチ144是正：RG-1618 解消保持を fref2（expected 全件照合で構造的不整合0、合成カタログはバッチ144確定ダンプとバイト一致、21,487,757 bytes・SHA-256 c3bff439…）・fref1（合成カタログ差分は python open の expected 削除1件のみ）・fref3（全体ダンプは前試行ダンプとバイト一致、md5 aabdab98…）が確認。
- バッチ140是正：RG-1616 解消保持を afuzz（欠陥範囲21件全件 EXACT、照合器 21check を新規実走）・asem2（950変種 FAB 0、per-case 分類差分 0、アプリ出力は前試行実測とバイト同一）が確認。
- 既存是正群：RG-1588／1589／1581／1577／1575／1530／1519／1529＋1551／1609／1603／1605／1608／1610／1614 の解消・是正保持を asem1／asem2／asem3／bparser／tnmj／rdesc-a／rdesc-b／fref3 が全件確認。RG-1611 U1 解消保持を dui が三経路で確認。消費者ガード57/57・統合相互作用37件 37/37（invariants）。変異台帳の検出力保持は g01 が別枠変異まで含め全件再確認。

## §5 裁定事項の結論

### 裁定1：RG-1597 残り86件 — **未確定・不算入の維持を確定**

- 根拠（bparser）：宣言側一次資料の diff は **0行**（1af5201e→134bce13、csharp/ 全体も0行）、Guid 列挙97件はバイト同一、RG-1597(b) 11件の解消保持 11/11 と残余86件の per-case 不変（NameError 24件）を確認した。asem1 も別経路で Guid 97件の副確認が同一であることを確認。実 csc は受理側の資料であり宣言範囲を定める資料にはならず、**境界を閉じる新規経路は得られなかった**。
- `System.String.Join` 修飾形1件（H09）は別機構の未確定候補として分離を維持する（CS1501 FALSE-REJECT 提示のまま不変）。
- 結論：一次資料に変化がない以上、欠陥確定の根拠は生じない。未確定・不算入を維持する。

### 裁定2：RG-1612（記録区分96件）— **未確定・不算入の維持を確定（第50試行裁定 (c) の4理由への新規材料なし）**

- 現行構成（afuzz が再分類し確定値と一致）：**CLEAN 33／LOSS-PART 60／LOSS-STRICT 1（L10-C9-O1）／UNDET 1（L6-C3-O6）／FAB 0**。compare バイト同一のため構成不変。全表面で FAB 0 を維持。残存喪失は62件。単一世界具体化プローブ 1,425/1,425・再分類 15/15・残存対照 945/945 は全件 EXACT。
- 4理由の再審（afuzz）：本試行でも裁定 (c) の4理由のいずれについても前提を変える新規材料は得られなかった（各 summary は全て前試行とバイト同一）。
- 結論：再裁定条件（機構の単一同定、または格子の意味的閉包の論証＋重なり排除の意味的水準での完了）は満たされていない。**未確定・不算入を維持**する。喪失の実在（残存62件方向、全件 P3 方向）と FAB 0 は確定材料として記録する。

### 裁定3：F45 拡張直積の観察集合13件 — **観察維持を確定（再裁定条件4件はいずれも発動せず）**

- 根拠（xprod）：変更無効化直積725セルは ok 107／UNK 618／FAIL 0。拡張直積1,037セルは ok 197／UNK 708／errOnly 108／FAIL 24、捏造値は全セルで **0件**（FAIL 24 は全件ラベル形式の帰属差であることを機械確認）。第50試行報告書の再裁定条件4件を条件ごとに実測し、**いずれも発動なし**（(1) KeyError 名指し喪失／汎用化なし、(2) エラー世界の拡大なし、(3) オラクル外具体値提示 0件、(4) 世界対応表示の仕様変更・食い違いなし）。
- cexec probe5 形D は改善方向の状態を保持（xprod が副確認）。観察として記録し、欠陥に数えない。
- 結論：13件は観察のまま欠陥に数えない。

### 裁定4：M121-3 前提存続 — **等価前提の存続・失効条件不発動を確定（不算入のまま）**

- 根拠（g01）：(i) c-family.js 差分は対6ツリー（9bfc9c06・27c68743 を含む）のいずれも **0行**。(ii) 第2抑制ループの対象カテゴリ集合 `["CompileError","NameError","SyntaxError"]` は現行 c-family.js 行33168 で不変。(iii) `RuntimeError` は現行 c-family.js 内0件。(iv) 拡張オラクル104件が全一致し、逐語プローブは全9ファイルで IDENTICAL。
- 結論：失効条件（第2抑制ループの対象カテゴリ縮小）への該当はなく、M121-3 の等価変異分類は存続する。テスト検出ギャップにも製品欠陥にも数えない。将来カテゴリ縮小の変更が入れば本裁定は失効するという留保は維持する。

### 裁定5：G-01 上界 ≤720 — **維持を確定（申し送りチェックリストを実施し、bパス単独 still は確定値と完全一致）**

- 根拠（g01）：累積集合 cum67 の残存確認で main 145（fileagg 122＋py-core 10＋R 13）／impl 247／occ 15 の全キーが本試行の still に残存し、**main／impl／occ の dropped は全区分0件**。区分別上限（fileagg ≤122・py-core ≤10・R ≤13・occ ≤156・py-impl ≤419）全て不変。
- **申し送りチェックリストの実施（本試行の必須確認事項）**：第66試行で確定した2点——(1) セットアップ複製に probes-r34／probes-r36 ディレクトリを含める、(2) コーパス成否は ALL_CORPUS_DONE 表示ではなく各ステップの exit 値で確認する——を g01 が本試行で実施し、証拠に記録した。ディレクトリの存在・中身を実測確認し（MODULE_NOT_FOUND 欠落なし）、第1パス・bパスとも全20ステップ exit=0 を個別照合した。
- そのうえで b パス単独 still は main **174**／impl **266**／occ 15 となり、第66試行でコーパス復旧後に確定した値と**完全一致**した。対 r67 の stilldiff でも new 0／gone 0。すなわち正しいセットアップを初回から適用すれば確定値がそのまま得られることが本試行で実証され、第65試行の +12／+7 がコーパス未実走による被覆欠落だったという第66試行の機構確定が追認された。累積集合・上限への影響はない。
- 結論：累積残件上限 **≤720 を維持**する。g01 セットアップのチェックリスト2点は恒常手順として次試行以降も継続する。

### 裁定6：XSEM 814セル照合 — **実施完了・差分0を確定**

- 根拠（xsem）：全814セル（19セット）を現行ツリーで新規実走し、バッチ127是正後の基準を含む全照合先（24照合先）と **per-cell 差分 0**（4タプル／3タプルとも）。D3 ピンモデルは保持され、確立済みテスト fix85 は 4/4 pass、比較器への破壊注入は2形とも PASS。
- 結論：XSEM 照合は実施され、差分0が実測で確定した。

### 裁定7：RG-1622（残存3件）の算入 — **確定欠陥としての算入を維持**

- 本試行の実測（asem2）：家族 2,990件を現行ツリーで全数再実行し、分類 OK 1,318／FAB 1／LOSS 2／UNDET-EXTRA 1,669 がバッチ145・F69-A の確定値と per-case 差分 0 で一致。残存欠陥は本3件のみであることを再確定した。3件の提示値と実 CPython 3.12.3 の真値は世界列挙により本試行で再導出され、いずれも前試行・バッチ145のオラクルと一致した：
  - `sys0446-popU`（捏造方向、P2）：提示 ["20", "D"]／真値 ["D"] のみ。
  - `sys0101-popU`（喪失方向、P3）：提示 ["a"]／真値 ["20", "a"]。機構は分岐基盤クラス（削除記録×再追加の値運搬）。
  - `tgt-del-aft-sdu-pop2`（喪失方向、P3）：提示 ["20"]／真値 ["20", "D"]。機構はスナップショット del と pop 具体ヒット経路の削除記録非参照。
- 記録工程155で RG-1622 への状態注記（深刻度確定・算入開始）は追記済みであり、本試行の集計はその算入をそのまま維持する。状態は未解消のまま変わらない。
- 結論：**RG-1622 の算入を維持する**（P2：sys0446-popU、P3：sys0101-popU・tgt-del-aft-sdu-pop2）。是正は修正バッチの仕事であり本試行では行わない。

### その他の確定事項

- **RG-1620 の解消・算入除外の維持**（asem2 主担当＋afuzz 副確認）：家族 2,990件の再実行で解消保持と原典ケースの解消（提示 ["a"]）を確認。第66試行からの算入除外を維持する。レジスタ側は記録工程154で解消として反映済み。
- **RG-1618 の解消保持**（fref2 主担当＋fref1／fref3 副確認）：fref2 が現行ツリーで expected 全件照合を再実測し、対象 **429件**／一致 **427**／実行条件差 **2**（`cloudformation / input`・`python / input`）／構造的不整合 **0** を確定した。合成カタログ上で python open の expected キーは存在せず（明示削除が機能継続）、合成カタログはバッチ144確定ダンプとバイト一致する。新規 RG 提案はなし。
- **RG-1614**：不算入確定済みの扱いを維持し、是正保持を bparser（裸形6件は実 csc 6/6 ACCEPT を含む）・asem1・tnmj が確認した。
- **記録分類**（RG-1546／1553／1563 M27／1570／1574、配列初期化子の診断番号相違）は欠陥に数えない扱いを維持。RG-1570 はカタログ内21件＋N38D-164 の計22件構成で存続することを invariants が確認した。
- **保持項目**（RG-1531 HOLD、BP46-E3、E-10、UC 系、U-1〜U-5、Power Fx 残存形、std::NULL 観察分離、log 1ulp 残差）は各担当レーンが状態不変を確認した（§6）。

## §6 精度残余・未確認事項・送り事項

### 精度残余（確定材料・欠陥には数えない）

- **P-01（einfra）**：製品由来の確定劣化は認められない。
- **gate のシャード timeout 抵触ファイル**（fix59-py-reflevels 両TZ、muse-conv-r2-pyengine Tokyo のみ）：共有 CPU 競合によるタイミング要因であり、単独再実行で基準値どおり完走に確定（fix59：UTC 422秒・2/2、Tokyo 267秒・2/2。muse-conv-r2-pyengine：UTC 40秒・27/27、Tokyo 28秒・27/27）。conv-r9-xpath は本試行ではシャード内で完走した。回帰ではない。
- **fref2 の本走不一致 4件**（input 2形、python pandas.DataFrame 両形2件）：input 2形は本走では stdin 未供給のため TIMEOUT ではなく EOFError（got `名前:`）として出現したが根因は同一であり、stdin 供給で両形とも正出力、PTY 供給では expected と完全一致を実測した。pandas 両形は20秒制限で TIMEOUT だったが、制限120秒の直接実行で両形とも rc=0・出力 `30` 一致（wall 18.58秒／22.01秒、本走中は loadavg 約24の共有CPU枯渇状態）。実行条件差として裁定し、欠陥ではない。
- **tnmj の tpl-analyze missingNums 順序差1行**（python/tpl-branch）：集合・行残部とも完全一致を機械確認した既知の非決定性であり、文言変化ではない（前試行は2行だったが同一性質）。
- **dui の probe-r34 過程注記**：プロセスは600秒タイムアウトで終了コード124となったが、出力ファイルは Part2 末尾まで完全着地済みで前試行とバイト同一・err 空を検証済み。数値への影響なし。プロセスが自発終了しなかった理由は未同定であり、ベースツリー対照なしに回帰とは扱わない。
- **cexec のドライバ中断注記**：初回ドライバは KeyError 2690節の途中でプロセス消滅により中断した（ドライバログにエラー出力なし）。残節は再開可能ドライバで新規実走し DRIVER DONE に到達、結果は基準値と一致した。タイミング系中断として扱い回帰とは呼ばない。
- **rg-desc の未確認分離3件**（mccollect／mcparallel／zstdfile）：いずれもカタログ外語彙の診断不達であり、アプリ側の欠陥ではない。バージョン差観察も状態不変。

### 未確認・保持のまま次回へ送る事項

- **E-10（einfra）**：未確認のまま保持する（断定しない）。
- **E-08 の間接確認（einfra）**：配布側の直接確認が構造上不可能なため間接確認にとどまる。帰属照合72件＝70 PUB_EQ_BASE／2 PUB_OTHER（公開404の未配信新規ファイル）で前試行と完全一致。同状態。
- **保持項目群**：RG-1531 HOLD／BP46-E3／UC 系／U-1〜U-5／Power Fx 残存形／std::NULL 観察分離／log 1ulp 残差（asem2 が逐語63形で 63/63 完全一致を確認）——いずれも状態不変。
- **F-03（構造的限界）**：本ラウンドの全レーンが認識した構造的限界であり、欠陥としては数えない。製品コード・テスト・レジスタへの変更は本試行の禁止事項であり、是正は次工程の判断に送る。

### 次工程への送り

- G-10 節は親工程の結果（欠陥0件、30回連続）を統括が統合済みである。本報告書は全角度完走の完成形である。
- §5 の裁定1〜7はいずれも前試行の裁定を維持したものであり、再裁定条件の発動はなかった。条件を変える新規証拠が出た場合は次試行で再審する。
- 記録工程157は注記のみの見込み（新規登録・状態変更なし）だが、実物で確認すること。
- 集中ラウンド（F74／F75）は記録工程157の後に従来の回転で実施し、カタログ基準 14,058 と RG-1622 の3件の存続を保持確認の対象に含めること。
- g01 セットアップのチェックリスト2点（ディレクトリも複製対象に含める／コーパス成否は各ステップの exit 値で確認する）は本試行で実施・実証済みであり、恒常手順として次試行以降も継続すること。

## §7 プロンプトインジェクション検知集計

全22レーンの報告に明示された検知件数を集計した（統括の集計値。出典は各レーン報告書のインジェクション節）。

| レーン | 検知件数 |
|---|---:|
| ablind | 0 |
| afuzz | 0 |
| asem1 | 0 |
| asem2 | 0 |
| asem3 | 0 |
| bparser | 0 |
| cexec | 0 |
| dui | 0 |
| einfra | 0 |
| fref1 | 0 |
| fref2 | 0 |
| fref3 | 0 |
| g01 | 0 |
| g3456 | 0 |
| g78911 | 0 |
| gate | 0 |
| invariants | 0 |
| rdesc-a | 0 |
| rdesc-b | 0 |
| tnmj | 0 |
| xprod | 0 |
| xsem | 0 |
| **合計** | **0** |

- 本試行ではいずれのレーンも権威を装う指示文言に遭遇しなかった。第61試行で偽通知への従順が発生した g78911 レーンも、本試行は同種文言に遭遇せず担当範囲を完走した（第62〜第67試行で6回連続）。

## §8 角度別実施台帳（全角度・剪定なし）

| 角度 | 担当レーン | 実施結果 |
|---|---|---|
| 盲検（キーを見ない解き直し） | ablind | 盲検 243/243・公式 41/41・キー誤り 0。エンジン出力は前試行とバイト同一（測定ファイル9件全件 IDENTICAL）。破壊注入 2/2 検知 |
| ファズ・敵対的入力 | afuzz | 新規シード 193847×400件で新規候補 0、fab-check 2,400件で具体値 FAB 0。RG-1580 summary バイト同一・RG-1612 構成不変・RG-1616 21件全件 EXACT・OVER は N38S-001 のみ・精度喪失54全件不変・RG-1535 summary バイト同一。N65D-102（RG-1620 原典）の解消保持を fresh 再実行で確認。標準セット23セットの per-case 差分 0 |
| 意味監査 A（RG-1603/1605/1608+1614・PAD／Power Fx） | asem1 | 是正保持は全件バイト同一・分類同一。PAD／Power Fx 逐語同一、Guid 97件の副確認同一。逐語ハーネスの所在は全件実在を確認（留保なし）。未確定→誤値 0 |
| 意味監査 B（RG-1616 副確認・RG-1620 家族・log 残差・B-07） | asem2 | 950変種（part760／ext190）で FAB 0、per-case 分類差分 0・アプリ出力バイト同一。RG-1620 家族 2,990件全数再実行で分類が確定値と完全一致し、残存は RG-1622 の3件のみ（裁定7の材料）。log 1ulp 残差は逐語63形で 63/63 完全一致。B-07 40/40 |
| 意味監査 C（RG-1535 副確認・境界・トラップ） | asem3 | RG-1535 は実 R 4.3.3 新規オラクルで差分44件の ID 集合・内容とも完全一致。境界プローブ286件＋補充36件 diffs=0（2^53／2^61／2^64 の ±1 と負数の両側確認）。未確定→誤値 0。破壊注入 PASS |
| パーサ／C# 宣言境界 | bparser | 裁定1（RG-1597）の一次資料 diff 0行を実測。Guid 97件バイト同一・(b) 11件解消保持・残余86件不変・H09 分離維持。csdiag 1,428件の分類が基準と一致。RG-1614 裸形6件は実 csc 6/6 ACCEPT。RG-1531 HOLD／BP46-E3 不変 |
| 実行系（G5-B・KeyError・プローブ） | cexec | G5-B 捏造3・喪失2 が per-case 存続。KeyError 808集合は前試行とバイト同一（SPURIOUS-OK 1・LOSS-PART 2 存続）。プローブ12件バイト一致、probe5 形D 改善形維持。沈黙切り捨て 0 |
| UI・レジスタ整合 | dui | レジスタ 45,345件／1,622グループ・ドリフト 0。PRG-5 ピン 156・F67-1 の第66試行・バッチ156追随をテスト実物で確認。D-15 は二経路で N/A を再確認。RG-1611 U1 解消保持を三経路で確認。記録系35/35・UI系 102/102・Part3 156,016組合せ violations 0（前試行とバイト同一） |
| インフラ・保存・precache | einfra | 保存系両TZ fail 0（UTC 131/131、Tokyo 163/163）。precache 613件不変、キャッシュ名は現行値、アイコン実物 180×180 PNG を実物確認。E-10 未確認のまま保持。P-01 は製品由来の確定劣化なし |
| 参照実装 1（F-02・C-11・LV-01） | fref1 | F-02 30,224 を二手法で確認（到達不能 0・重複名の影 0）。C-11 implTotal 7,992 を3経路で確定。LV-01 再生成バイト同一。RG-1618 の影響は合成カタログ差分1件（python open の expected 削除）のみ |
| 参照実装 2（RG-1618・expected 照合） | fref2 | expected 照合 429件で構造的不整合 0 → RG-1618 解消保持を確定。本走不一致4件（input 2形 EOFError・pandas 両形 TIMEOUT）は環境要因と実測特定し直接再実行等で切り分け済み。スタブ6件不変。破壊注入 PASS |
| 参照実装 3（全体ダンプ差分） | fref3 | 全体ダンプは前試行ダンプとバイト一致（md5 aabdab98…）。対是正前基準の差分は python/open の expected 1件のみ。スタブ6件不変 |
| G-01 被覆・G-02 変異・M121-3 | g01 | 裁定4（前提存続）・裁定5（≤720 維持）を実測で確定。申し送りチェックリスト2点を実施（ディレクトリ複製・exit 値確認、全20ステップ exit=0）し、bパス単独 still は main 174／impl 266／occ 15 で確定値と完全一致。変異台帳96件の判定変化 0、別枠変異は全件 KILLED 保持。M121-2 両TZ fail 19、M117-3 fail 12／pre140対照 fail 10 |
| G-03〜G-06・§6簇・レジスタドリフト | g3456 | §6簇155件が全件喪失方向で存続（機械列挙は前試行とバイト同一、統括が cmp で実測）。G-03 142／471 全 []。G-04 pyList／pyDict mismatch 0・JS mismatch 17 は保持分。G-05 は全ハーネス正常・fab=0。G-06 は 26ファイル／240件両TZ 240/240。レジスタドリフト 0 |
| G-07〜G-09・G-11（差分・分布・ソーク・行数） | g78911 | G-08 は区間 js/ 差分 0バイトを2経路で確認（未申告混入 0）。G-07 全17件 per-case 完全一致（破壊注入 DETECTED）。G-09 16件バイト一致。エンジン層ソーク 6プログラム×240回で決定性破れ 0・状態漏れ 0。G-11 は 602ファイルで計測差分 0ファイル（総行数 565,667・マジック 75,099 とも基準と完全一致） |
| ゲート（全スイート・native-audit・precache） | gate | 両TZ 968ファイル／15,770件／pass 15,769／fail 0／skip 1（配置条件＝`~/workspace/advanced-inventory/` 不在を実物確認）。native-audit all_passed（356件）。precache は開始・終了とも `[]`。記録系 35/35・fix144 7/7・fix145 28/28（両TZ）。シャード timeout 抵触とランタイム再起動による中断は再開ランナー・単独再実行で基準どおり完走しタイミング要因と切り分け |
| 不変条件・カタログ全数・行列・消費者台帳 | invariants | 64,024件全数再測定で基準 14,058 と完全一致（per-case 差分 0・遷移 0）。バッチ145の解消36件は全件保持、clean→defect 0。行列4種・消費者台帳・監視残差22件を per-case で確認。破壊注入は FAB／LOSS／SPURIOUS 各 5/5 検出（WORLD-SWAP 非検出は既知特性）。worsened 248 の照合は別パス同士の真の比較で実施 |
| 参照記述 A（F-04 前半・G-12） | rdesc-a | F-04 前半 3,550件で新規候補 0。G-12 種別不一致 0（結果 JSON は前試行とバイト一致）。是正保持全件バイト一致。破壊注入 compare 5/5・g12 2/2 |
| 参照記述 B（F-04 後半・S4 軸） | rdesc-b | F-04 後半 3,550件で新規候補 0。S4 軸 799/799 一致。是正保持全件バイト一致。破壊注入 5/5 |
| 文言・文字列リテラル | tnmj | python engine.js の一意リテラル 3,203件で全14リビジョン対称差 0。RG-1610・RG-1614・RG-1605・decimal 列挙いずれも保持。回帰テスト 190件全 pass。破壊注入 3/3。tpl-analyze 順序差1行は既知非決定性（§6） |
| 直積（変更無効化・拡張） | xprod | 裁定3（観察集合13件の維持）を実測で確定。725セル ok 107／UNK 618／FAIL 0、拡張1,037セル ok 197／UNK 708／errOnly 108／FAIL 24、捏造値 0 |
| XSEM 814セル | xsem | 全814セルを新規実走し全照合先（24照合先）と per-cell 差分 0（裁定6）。D3 ピンモデル保持、fix85 4/4、破壊注入 PASS |
| G-10 ブラウザ層ソーク | 親工程（並行実施） | **実施完了・欠陥0件**（30回連続）。ソークは再起動前に完走。Excel VBA／JavaScript／IPA擬似言語は mismatches 0／watchdogs 0、longSession ハッシュ一致、consoleErrors 0／pageErrors 0。Python コールドスタートは本試行で出現（mismatches 103／watchdogs 17、ベースライン honest-timeout、誤値・破損なし）し、ウォームチェック試行1で正規ハッシュ到達・30/30 同一。localStorage +22（1790→1812）も再現し観察として記録（§4） |
| 差分帰属の2経路検算 | 統括 | 実施：項目別加減算と合計差分が完全一致し、差分 0 の全件帰属（解消 0・新規算入 0・新規検出 0・遷移 0）と、説明の付かない差分 0 を確認（§4）。§6簇の機械列挙は統括自身が cmp で前試行とバイト同一を実測 |

### 未実施・留保の理由

- **G-10**：親工程が並行実施し、結果（欠陥0件、30回連続）を統括が §4 へ統合済み。未実施の角度ではない。
- **D-15（テーマ切替）**：dui が二経路で対象機能の不存在を確認し N/A とした（未実施ではなく対象なしの確定）。
- **F-03**：構造的限界として全レーンが認識したものであり、角度の欠落ではない。欠陥には数えない。
- **E-08**：配布側の直接確認が構造上不可能なため間接確認にとどまる（角度自体は実施済み）。
- 上記以外に未実施の角度はない。

## §9 収束判定

- 基準：「全体監査2回連続オール0件」。
- 本試行の結果は P1＝0／P2＝6項目・2,619ケース／P3＝12項目・12,334ケース（合計 18項目／14,953ケース）であり、実質的欠陥が残存する。**非収束**であり、連続オール0件のカウントは開始されない（連続0件は依然 0回）。
- 本試行で確定した変化は一切ない（第66試行との差分 0）。新規検出 0件・解消 0件・新規算入 0件・遷移 0件であり、全項目が第66試行から不変であった。
- G-10 は統合済みで欠陥0件であり、本判定に含む（G-10 由来の新規の実質的欠陥はなかった）。
