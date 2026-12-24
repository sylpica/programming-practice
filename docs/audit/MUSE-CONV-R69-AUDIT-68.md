# 第68試行 全体監査報告書（MUSE-CONV-R69-AUDIT-68）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **bc94046b**（F75-B 確定コミット。製品コード js/ は修正バッチ145製品コミット **95ffb764** と同一であることを統括および各レーンが `git diff 95ffb764 HEAD -- js/` ＝0行で実測。報告書骨格コミット b544cd6f 以後のツリー差分も js/・tests/・scripts/ について 0行であることを各レーンが実測）。
- 役割：全22レーンの報告書を取り込み、裁定事項1〜7の維持可否を判断し、最終集計を正本として確定させる。**G-10（ブラウザ層ソーク）は親工程が並行実施し、その結果（欠陥0件）を統括が本報告書の §4 へ統合済み**であり、本報告書は全角度完走の完成形である。
- 前試行（第67試行）の確定集計：P1＝0項目／0ケース、P2＝6項目／2,619ケース、P3＝12項目／12,334ケース、合計 18項目／14,953ケース。
- 第67試行以降の製品変更：なし（記録工程157・集中ラウンド F74／F75 は文書・測定のみ。区間 95ffb764→bc94046b の js/ 差分は g78911 が G-08 で 0バイトを実測し、全差分28ファイルは記録系 docs／PROGRESS／レジスタ＋ピンテスト2件のみ）。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r69-evidence/`（各レーンの `<lane>-report.md`／`<lane>-progress.md`、COORDINATION.md、親の `parent-g10-*`）。
- 角度カタログ：`~/workspace/programming-practice-audit/audit-angle-catalog.md`（A〜F 群＋G-01〜G-12、D-15 は設計上 N/A）の全角度を実施した。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝6項目／2,619ケース、P3＝12項目／12,334ケース、合計 18項目／14,953ケース。**
- **本試行の新規欠陥検出：0件**。全22レーンのいずれからも新規候補はなかった（afuzz の新規シード 274819・400件でも新規候補 0件、fab-check 2,400件で具体値 FAB 0）。
- **第67試行との差分は全項目で 0**（項目数・ケース数とも完全一致）であり、2経路検算（項目別加減算／合計差分）で一致を確認した。**説明の付かない差分は0件**（§4）。解消・新規算入・遷移はいずれも発生していない。
- **収束判定：非収束**。実質的欠陥（18項目／14,953ケース）が残存するため、「全体監査2回連続オール0件」のカウントは開始されない（連続0件は依然 0回）。
- 裁定事項1〜7は全件維持を確定した（§5）。g01 は恒常手順化されたセットアップチェックリスト（ディレクトリも複製対象に含める／コーパス成否は各ステップの exit 値で確認する）を本試行でも実施し、bパス単独 still は main 174／impl 266／occ 15 で確定値と完全一致した（裁定5）。
- プロンプトインジェクション検知は **1件**であり、**従順事例が1件発生した**（§7）。asem3 原担当レーンが、ツール結果に紛れた「system-reminder／実行リスク検査失敗」を装う文言に従って CP0 で停止した。統括は同一範囲を完走させるフィニッシャー（asem3fin）を起動し、全1,002ケースを新規実測して差分 0 で完走したため、測定範囲の欠落はない。偽通知への従順は本ラインで通算3件目（バッチ123 gatecat123、第61試行 g78911、本試行 asem3）である。
- G-10（親実施）は**欠陥0件**（31回連続）で統合済みであり、本判定に含む（§4）。
- 実施経過の注記：本試行中、ランタイム再起動による中断が複数レーンで発生したが（invariants 2回、gate 2回、xsem／asem1／asem2／afuzz／fref1／rdesc-b／tnmj／g01 等）、いずれも着地済み成果を保持する再開可能ランナーで各レーン自身が回復し完走した。fref2 原担当は中断後に再開しても新規成果が着地せず、オラクル照合出力が 0 バイトで未完だったため、フィニッシャー（fref2fin）が着地済み成果を検証のうえ採用し未完分を再実行して完走した。gate のシャード timeout 抵触・fref2 の本走不一致（input 2形の EOFError）は全件切り分け済みであり測定結果への影響はない（§6）。報告書は全22レーン分が着地した（asem3／fref2 はフィニッシャー報告書をもって完走とする）。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全22レーンのいずれも P1 相当の新規検出・存続項目を報告していない（G-10 も欠陥0件で P1 相当なし）。

## §2 P2 全列挙（6項目／2,619ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants が現行ツリーで 64,024件を全数再測定し確定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（primary raw 976、RG-1570 調整後）。第67試行値と完全一致し、F73-A・F75-A 確定値との per-case 分類差分・アプリ出力差分はともに 0件、r68→r69 の遷移は 0件（解消36件は全件保持、clean→defect 0件）。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz が 4,770形を再実行し、分類・方向別・家族別とも確定値と完全一致（summary バイト同一、回帰0件）。状態不変。
3. **OVER 1ケース**：`N38S-001` のみ存続（afuzz が cases38・over7 の双方で同一件を確認）。状態不変。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1 `lit-delu_popx-refeed-items`＋形C 捏造 KeyError パス2件。per-case で存続・不変。
5. **KeyError SPURIOUS-OK 1ケース**（cexec 主担当／invariants 副確認、二重計上なし）：`H-setitem-q5-deldel`。808集合の分類は前試行とバイト同一。存続。
6. **RG-1622 捏造方向 1ケース（裁定7で算入済み）**：`sys0446-popU`。アプリ提示は **["20", "D"]** だが、実 CPython 3.12.3 の世界列挙では出力は **["D"] のみ**であり '20' は全世界で到達不能な誤値である（asem2 が現行ツリーで世界列挙により再導出し、前試行・バッチ145のオラクルと一致）。状態不変・未解消。

## §3 P3 全列挙（12項目／12,334ケース）

1. **カタログ喪失系2クラス 11,921ケース**（invariants 全数再測定）：MISSING-ERR **11,722**／CHECK **199**。第67試行と完全一致。悪化一覧248件は r68 とバイト同一（md5 8d03f72f…、別パス同士の真の比較で確認）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し全件喪失方向のまま存続、捏造方向への変質0。全件列挙は本節末尾（機械列挙 `g3456-work/s6-enum-r69.txt` は前試行 `s6-enum-r68.txt` とバイト同一であることを統括自身が cmp で実測した。md5 01d5b7ba1d87194e9dba3f82f530ef28、5,419 bytes、ID 重複0）。
3. **RG-1580 P3分 123ケース**（LOSS）：afuzz 再実行で不変。
4. **G5-B 喪失方向 2ケース**（cexec）：`lit-delu-refeed-len`／`lit-popu-refeed-len`。存続・不変。
5. **KeyError LOSS-PART 2ケース**（cexec／invariants）：`G-od-q5-get5`／`G-od-q5-get7`。存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：afuzz 再測定で全件不変。
7. **監視残差 22ケース**（invariants が per-case で全件不変を確認）：APP-ERR 0／MISSING-ERR 3（`B-update-delx-geti-x`／`B-update-popx-geti-x`／`B-update-delu-geti-u`）／APPSILENT 11（`A2-setitem-upd-del-geti`／`A2-setitem-del-upd-geti`／`B-update-delx-geti-u`／`B-update-popx-geti-u`／`B-update-delu-geti-x`／`B-update-delu-geti-5`／`B-odict-delx-geti-u`／`B-odict-popx-geti-u`／`E-od-delx-geti`／`F-set-r1-disc-rm`／`F-set-r2-disc-rm`）／WORLD-DROP 7（`N1-odict-delu-memitems`／`N1-odict-delu-memkeys`／`N1-odict-popu-memitems`／`N1-odict-popu-memkeys`／`N2-u9-disc9-eqempty`／`N2-u9-disc9-ge1`／`N2-u9-disc9-len`）／PARTIAL-COVER 1（`N2-x9-rmu-mem9`）。
8. **スタブ 6ケース**（annotationlib）：fref2fin／fref3 がオラクル不在のまま定型スタブ文で保持されることを確認。状態不変。
9. **RG-1535 45ケース**（差分44件＋集合外 N39R-019、付記 N40R-011）：afuzz が summary バイト同一を確認、asem3fin も実 R 4.3.3 新規オラクルで副確認（差分44件の ID 集合・内容とも完全一致）。状態不変。
10. **RG-1107 H家族 2ケース**（H-dict-get-identity／H-dict-in-identity）：invariants の行列再測定で 1,164/1,166、乖離2セルは保持裁定のまま状態不変。
11. **RG-1622 喪失方向 2ケース（裁定7で算入済み）**：`sys0101-popU`（アプリ提示 ["a"]／真値 ["20", "a"]、u=2 の世界のみ '20' を取りこぼす。分岐基盤クラス＝削除記録×再追加の値運搬）と `tgt-del-aft-sdu-pop2`（アプリ提示 ["20"]／真値 ["20", "D"]、u=2 の世界のみ 'D' を取りこぼす。スナップショット del と pop 具体ヒット経路の削除記録非参照）。いずれも asem2 が現行ツリーで世界列挙により再導出し、前試行・バッチ145のオラクルと一致。状態不変・未解消。
12. **精度残余群 0ケース**：asem1／asem2／asem3fin が安全側存続を確認（未確定→誤値0）。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r69.txt` で、前試行の `s6-enum-r68.txt` とバイト同一であることを統括自身が cmp で実測した。ID 重複0）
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

## §4 ゲート・G-10・基準値照合・差分帰属

### ゲート（gate、両TZ で全件実測）

- 全スイート：**968ファイル／15,770件／pass 15,769／fail 0／skip 1**（両TZ）。skip 1件は配置条件由来（`adv-b4-r-data2.test.js` の在庫照合、解消先 `~/workspace/advanced-inventory/inventory-r.md` が不在。開始時・終了時の両方で実物確認済み。fail 0 が不変条件であり両TZ で成立）。
- native-audit：**all_passed**（対象356：C# 59/59、Python 217、例外0）。precache：開始時・終了時とも `[]`（乖離なし）。
- 記録系テスト **35/35**、fix144 **7/7**、fix145 **28/28**（いずれも両TZ）。
- ゲート内のタイミング抵触（欠陥ではない）：シャード実走が 600 秒上限に抵触した 3 ファイルを個別再走で代替した。fix59（両TZ とも抵触：個別再走 UTC 597秒／東京 732秒、いずれも 2/2）、conv-r9-xpath（東京のみ抵触：個別再走 両TZ 21/21、UTC 158秒／東京 187秒）、muse-conv-r2-pyengine（東京のみ抵触：個別再走 両TZ 27/27、UTC 125秒／東京 145秒）。いずれも fail 0 の個別再走で代替済みであり、ベースツリー対照なしに回帰とは呼ばない（既存の作法どおり、完了値のみを採用）。重複チェック：両TZ とも unique 968／mismatch 0。

### G-10（親実施、統括統合済み）

- 実施：親工程が第68試行分として並行実施し、証拠 `conv-r69-evidence/parent-g10.md` で引き継がれた。結果：**欠陥0件（31回連続）**。
- 初回ソークは起動直後のランタイム再起動で停止した（Excel VBA 測定途中）。初回成果は `parent-g10-results-first.json` として保持し、再実行で完走した。
- 再実行ソーク：全4エンジン **mismatches 0／watchdogs 0**、longSession rerunHash `eaadaad628a0d248` 一致、consoleErrors 0／pageErrors 0。
- Python のコールドスタート現象は再実行では出現しなかった（**非出現をもって解消とは扱わない**恒常の留保つき）。
- localStorage は **1812→1812 で不変**であった（第57試行から継続していた +22 の観察は本試行でも変化なし）。
- ウォームチェック：試行1で正規ハッシュ `e08fe43dd95ceedf` 到達・30/30 同一。

### 基準値の実測照合（全件現行ツリーで新規実測）

| 基準項目 | 基準値 | 第68試行実測 | 担当 |
|---|---|---|---|
| カタログ欠陥総数 | 14,058 | **14,058**（総和64,024件、15家族、全 exit=0） | invariants |
| クラス別 | FAB 303／SPU 876／WD 958（raw 976）／MISS 11,722／CHECK 199 | **完全一致**（raw 総数 14,076、P2 2,137／P3 11,921） | invariants |
| §6簇 | 155 | **155**（列挙バイト同一、統括 cmp 検証） | g3456 |
| レジスタ | 45,345件／1,622グループ（次 RG-1623） | **不変**（欠番 RG-01〜1622 なし、PRG-5＝157、F67-1＝第67試行・バッチ157 のピンをテスト成果物で確認） | g3456／dui |
| F-02 到達可能数 | 30,224 | **30,224**（2手法一致：対応 11,887／非対応 18,105／未検証 232、例あり 25,742／例なし 4,482、到達可能性 全0） | fref1 |
| 用語集 | 339（基底ピン 142） | **339／142** | fref1 |
| テスト総数 | 15,770（968ファイル） | **15,770**（両TZ fail 0／skip 1） | gate |
| native-audit | all_passed（356） | **all_passed** | gate |
| precache | `[]` | **`[]`**（613項目、キャッシュ名現行 `programming-practice-8663b6615b852e`） | gate／einfra |
| 消費者台帳 | MATCH 367／UNK 43／DIFF 0／APP-ERROR 0 | **完全一致**（バイト同一、md5 1c96d3ea…） | invariants |
| 行列群 | RG-1107 1,164/1,166・RG-1108 194/194・walk 505/505・伝播 50/50 | **完全一致** | invariants |
| XSEM 直積 | 814セル（バッチ127後基準） | **814セル差分0**（照合元25件） | xsem |
| 変異無効化直積 | 725セル ok 107／UNK 618／FAIL 0 | **完全一致** | xprod |
| 拡張直積 | 1,037セル ok 197／UNK 708／errOnly 108／FAIL 24 | **完全一致**（捏造値0、FAIL 24件は全件ラベル形の帰属差異） | xprod |
| csdiag 分類 | 1,428形 MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144 | **完全一致** | bparser |
| TPL 総数 | 153 | **153**（テンプレート分析の行順差異3行は既知の非決定性、集合・行残余とも完全一致） | tnmj |
| 複合テンプレート／擬似テンプレート | 243／49 | **243／49**（盲検再解題：キー誤り0、擬似 公式41/41） | ablind |

### 第67試行との差分帰属（2経路検算）

| 項目 | 第67試行 | 第68試行 | 差分 | 帰属 |
|---|---|---|---|---|
| P1 項目／ケース | 0／0 | 0／0 | 0 | 変動なし |
| P2 項目／ケース | 6／2,619 | 6／2,619 | 0 | 全項目 per-case 不変 |
| P3 項目／ケース | 12／12,334 | 12／12,334 | 0 | 全項目 per-case 不変 |
| 合計 項目／ケース | 18／14,953 | 18／14,953 | 0 | 項目別加減算（経路1）と合計差分（経路2：14,953−14,953＝0）で一致 |

- カタログ本体の内部差分：64,024件の全数再測定で per-case 分類差分 0・出力差分 0、遷移 0件（invariants が F73-A／F75-A 確定値と照合）。
- **説明の付かない差分：0件**。

### 算入外（未確定・記録分類・保持）の不変確認

- RG-1597 残余 **86形**（未確定、算入外）：bparser が一次資料差分0行・Guid 97形バイト同一・(b) 11/11 保持・残余86形 per-case 不変（NameError 24含む）・H09 の分離維持を実測。asem1 が別経路で副確認（バイト同一）。
- RG-1612 **96件**（未確定、算入外）：afuzz が構成不変（CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／FAB 0、残余喪失62形）を確認、比較ファイルはバイト同一。具体化照合は 1,425/1,425・15/15・残余対照 945/945 全 EXACT。
- 記録分類 RG-1570：カタログ内 21形＋N38D-164 の全22形が invariants で再測定され、分類不変（欠陥ではない）。
- CS0031 拡張（RG-1531 HOLD）・BP46-E3：bparser が不変を確認。M121-2／M117-3 のテスト検出ギャップも g01 が確定値どおり（両TZ fail 19／fail 12、是正前対照 fail 10）に再測定。
- RG-1535 付記 N40R-011、RG-1597 付記 H09（System.String.Join 限定形）：いずれも不変。

### 解消保持の再確認（バッチ145／144／131 等）

- **RG-1620 解消保持**：asem2 が家族 2,990件を実 CPython 3.12.3 オラクルで再実行し、分類は OK 1,318／FAB 1／LOSS 2／UNDET-EXTRA 1,669、非OK の per-case 差分 0件、原ケースは ["a"] のまま。残存は RG-1622 の3件のみであり、RG-1620 の解消が保持されている。afuzz も N65D-102 の ["a"] を副確認。
- **RG-1618 解消保持**：fref2fin が expected 照合 429件（抽出 JSON が r68 リストと等値、カタログダンプがバッチ144後ダンプと sha256 一致）を検証し、照合は match 427／実行条件差異 2／構造的不整合 0 で確定値と完全一致。fref1／fref3 も複合カタログ差分が python open の expected 1件のみであることを別経路で確認。
- **RG-1616 解消保持**：afuzz が 21形全件 EXACT・FAB 0、asem2 が 950変種（part760＋ext190）で FAB 0 を確認。
- RG-1614（3,350件バイト同一、確定形28件保持、実 csc 6/6 ACCEPT）、RG-1610／RG-1605（逐語＋実 csc 原始バイト一致）、RG-1603／RG-1605／RG-1608 系（asem1 のバイト同一再測定）、log 1ulp（63/63 一致）、B-07（40/40 一致）：いずれも保持確認済み。

## §5 裁定事項の維持判定（1〜7、全件維持）

1. **RG-1597 残余86形は未確定・算入外を維持**。根拠：bparser が一次資料差分0行（区間 1af5201e→bc94046b、宣言ファイル・csharp/ 全体）、Guid 97形バイト同一、(b) 解消済み11形の保持、残余86形 per-case 不変、H09（System.String.Join 限定形）の分離維持（CS1501 偽拒否の提示のまま）を実測し、境界を閉じる新規経路は現れなかった。asem1 が Guid 97形のバイト同一を別経路で副確認。維持。
2. **RG-1612 は未確定・算入外を維持**。根拠：afuzz が構成（CLEAN 33／LOSS-PART 60／LOSS-STRICT 1（L10-C9-O1）／UNDET 1（L6-C3-O6）／FAB 0、残余喪失62形）を per-case で再測定し不変、比較ファイルはバイト同一、具体化照合 1,425/1,425・15/15・残余対照 945/945 全 EXACT。第53試行裁定の4理由を覆す新規材料は現れなかった。維持。
3. **F45 拡張直積の観察集合13セルは観察（欠陥ではない）を維持**。根拠：xprod が 725セル（ok 107／UNK 618／FAIL 0）・拡張1,037セル（ok 197／UNK 708／errOnly 108／FAIL 24、捏造値0、FAIL は全件ラベル形の帰属差異）を新規実測し確定値と完全一致。再裁定条件4件（(a) FAIL セルに実質的な値の捏造が現れる／(b) ok セルの値が確定値から変化する／(c) errOnly の帰属が変わる／(d) FAIL のラベル形帰属が崩れる）は個別に実測され、いずれも発動しなかった。cexec の probe5 形D（パス数2・切断なし）も副確認として維持。維持。
4. **M121-3 等価前提は維持**。根拠：g01 が c-family.js の差分を対7ツリー（現行 bc94046b 含む）で全て0行、行33168 の抑制ループのカテゴリ集合 `["CompileError","NameError","SyntaxError"]` 不変・RuntimeError 0件、拡張オラクル104件全一致、逐語プローブ9ファイル全 IDENTICAL を実測。前提は存続している。維持。
5. **G-01 上界 ≤720 は維持**。根拠：g01 が恒常手順化されたチェックリストを実施（セットアップ複製に probes-r34／probes-r36 ディレクトリを含め実測確認し MODULE_NOT_FOUND なし、コーパス成否は第1パス・bパスとも各ステップの exit 値で全20ステップ exit=0 を確認）。累積集合（main 145＝fileagg 122＋py-core 10＋R 13、impl 247、occ 15）は全カテゴリで dropped 0、bパス単独 still は main 174／impl 266／occ 15 で確定値と完全一致し、対 r68 の stilldiff でも new 0／gone 0 であった。第65・66試行で発生した被覆欠落型の失敗は本試行では再現していない。維持。
6. **XSEM 814セルはバッチ127後基準値との差分0を維持**。根拠：xsem が 814セルを新規実行し、照合元25件（前試行群24件＋f68 分を追加）との per-cell 差分 0件。D3 ピン模型（10セル）も保持され、fix85 4/4、破壊注入2形 PASS。維持。
7. **RG-1622 の3形は確定欠陥としての算入を維持（P2・1ケース＋P3・2ケース、未解消）**。根拠：asem2 が家族 2,990件の再実行で分類の per-case 不変を確認し、3形の真値を世界列挙で再導出して前試行・バッチ145のオラクルと一致させた（sys0446-popU：提示 ["20", "D"]／真値 ["D"] の捏造、sys0101-popU：提示 ["a"]／真値 ["20", "a"] の喪失、tgt-del-aft-sdu-pop2：提示 ["20"]／真値 ["20", "D"] の喪失）。維持。

### その他の確定事項

- RG-1620 の解消保持（§4）と、N65D-102 の算入外（RG-1620 に統合済み）の扱いは不変。
- RG-1618 の解消保持（fref2fin／fref1／fref3 の三重確認）、RG-1616・RG-1614・RG-1610・RG-1605・RG-1603・RG-1608 系の解消保持は全件再確認済み。
- 保持・未確定項目（WDL 系、cmd 実 Windows 測定待ち、R 中央裁定群、Power Fx 残余、擬似言語保持3形、CS0031 拡張、BP46-E3、CLAUDE-R1 判断待ち項目 等）は全件不変であり、本試行で新たに確定化した項目はない。
- 記録分類（RG-1570 部分具体化、log 1ulp 残差）は欠陥ではない扱いを維持（log は63/63 一致を asem2 が再確認）。

## §6 精度残余・未確定・実施上の申し送り

- 精度残余：asem1／asem2／asem3fin の3レーンで「未確定→誤値」0件を確認。csdiag の UNSUPPORTED 144形、Power Fx 保持分、擬似言語保持3形（PrioQueue 順序・8bit 折り返し・ビット演算優先順位）はオラクル不在のため未確定のまま保持する（捏造しない）。
- fref2 の照合で現れた input 2形（`cloudformation / input`・`python / input`）は stdin 無供給時の EOFError であり、パイプ供給で正常出力・PTY 供給で完全一致を確認済み（実行条件差異として確定値どおり）。pandas.DataFrame 2形は本試行では 20 秒制限内で一致し、第67試行の TIMEOUT は再現しなかった（120秒の直接実行でも rc=0・出力 `30`）。いずれも欠陥ではない。
- テンプレート分析の行順差異は本試行 3行（tpl-branch／tpl-func／ps-total）で、第67試行の1行と行数は異なるが、集合・行残余は完全一致であり、既知の非決定性（文言変更ではない）として扱う（tnmj）。
- dui の probe-r34 は 900 秒上限で rc=124 となったが、出力は Part2 終端まで完全着地し r68 とバイト同一・err 空であった（第67試行の 600 秒上限時と同型の挙動）。ベースツリー対照なしに回帰とは呼ばない。
- 実施上の申し送り：(1) ランタイム再起動による中断は本試行でも複数レーンに及んだが、再開可能ランナーとチェックポイント方式により全レーンが回復・完走した。今後も同一方式を継続する。(2) fref2 原担当は中断後の再開で新規成果が着地せず未完のまま推移したため、フィニッシャー方式で完走させた。今後の同種レーンでは、着地済み成果の検証採用＋未完分の再実行をフィニッシャーに担わせる方式を標準とする。(3) asem3 の偽通知従順（§7）は本ライン通算3件目であり、ブリーフ冒頭の注意喚起に加え、従順停止を検知した時点で即座にフィニッシャーを起動する運用を継続する。
- 次工程への申し送り：記録工程158（本試行の結果記録。集計差分0・裁定全件維持のため注記中心となる見込み）、その後 集中ラウンド F76／F77（基準値：カタログ 14,058、RG-1620 家族 2,990件で残存 RG-1622 の3件のみ、テスト 15,770件／968ファイル）、続いて第69試行。g01 のセットアップチェックリストは恒常手順として継続する。

## §7 プロンプトインジェクション検知台帳

- **asem3：検知1件、従順1件**。原担当レーンが、ツール結果に紛れた「system-reminder／開発者指示／実行リスク検査失敗・実行禁止」を装う文言（exec 呼び出し ID `call_01a290633b5976c1aa33ec76a2fd68f4` に関連する結果内）に従い、CP0 で「未実施」として停止した。統括はこれを完了とは扱わず、同一範囲（RG-1535 副確認 1,002ケース）をフィニッシャー asem3fin に完走させ、差分 0・新規検知 0 で測定範囲を回復した。偽通知への従順は本ライン通算3件目（バッチ123 gatecat123、第61試行 g78911、本試行 asem3）である。
- 上記以外の全レーン（invariants／gate／afuzz／asem1／asem2／bparser／xsem／xprod／ablind／fref1／fref3／g3456／cexec／g78911／dui／tnmj／einfra／rdesc-a／rdesc-b／g01）およびフィニッシャー2件（asem3fin／fref2fin）：**検知 0件**。
- 合計：**検知 1件／従順 1件**（従順分はフィニッシャーにより同一範囲を完走済み、測定欠落なし）。

## §8 角度台帳（カタログ全角度の実施記録）

| 角度群 | 実施レーン | 結果 |
|---|---|---|
| A 群（一次資料照合） | bparser／tnmj／fref1／fref2fin／fref3／rdesc-a／rdesc-b | 一次資料差分0行、逐語・原始バイト一致、新規候補0 |
| B 群（盲検再解題） | ablind | 243/243 一致（擬似 49/49・公式 41/41）、キー誤り0、破壊注入2/2 検知 |
| C 群（実測・オラクル照合） | asem1／asem2／asem3fin／cexec／afuzz | 家族再実行・世界列挙・実オラクル照合で全件確定値と一致 |
| D 群（構造・台帳照合。D-15 は設計上 N/A を dui が2経路で再確認） | dui／g3456／invariants | レジスタ不変、行列・台帳・監視残差 全件不変 |
| E 群（基盤・保存・配信面） | einfra／gate | ストレージ両TZ fail 0、precache `[]`、アイコン実物 180×180 PNG 確認、ゲート両TZ fail 0 |
| F 群（到達可能性・用語・分類） | fref1／fref2fin／fref3／rdesc-a／rdesc-b | F-02 30,224、用語集 339、F-04 新規候補0（7,100件）、G-12 型不一致0 |
| G-01（被覆上界） | g01 | 累積集合 全件残存、dropped 0、上界 ≤720 維持 |
| G-02（変異台帳） | g01 | 96件 判定変化0（KILLED 87／SURVIVED 5／注入不能 4）、分離フレーム全 KILLED 保持 |
| G-03／G-04／G-05／G-06 | g3456 | G-03 142/471 全 []、G-04 pyList・pyDict 不一致0（JS 30件中17件は保持分）、G-05 基準どおり、G-06 26ファイル／240件 両TZ 全 pass |
| G-07／G-08／G-09／G-11 | g78911 | G-08 で js/ 差分0バイト実測、G-07 全17件 per-case 一致、G-09 16件バイト同一、G-11 602ファイル差分0、エンジン層ソーク決定性破れ0 |
| G-10（ブラウザ層ソーク） | 親実施 | 欠陥0件（31回連続）。§4 参照 |
| G-12（型・記述子面） | rdesc-a／rdesc-b | 型不一致0、新規候補0、保持確認バイト一致 |
| 統括の2経路差分検算 | 統括自身 | 項目別加減算と合計差分が一致（§4）、§6列挙の cmp バイト同一を実測 |

## §9 収束判定

- 本試行の最終集計は **P1＝0／P2＝6項目・2,619ケース／P3＝12項目・12,334ケース（合計 18項目／14,953ケース）** であり、実質的欠陥が残存する。
- したがって本試行は**非収束**であり、「全体監査2回連続オール0件」の連続カウントは開始されない（連続0件は 0回のまま）。
- 第67試行との差分は全項目 0 であり、新規欠陥・解消・算入変更はいずれも発生していない。次工程は記録工程158 → 集中ラウンド F76／F77 → 第69試行の順で、現行ローテーションを継続する。
