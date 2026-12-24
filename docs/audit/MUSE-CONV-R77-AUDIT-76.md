# 第76試行 全体監査報告書（MUSE-CONV-R77-AUDIT-76）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **3586c6a8**（F88-B 確定。実ツリー HEAD はその直系後続 da80886e＝本報告書骨格コミット。製品ツリーは修正バッチ168の **fb854ea5**、`git diff fb854ea5 HEAD -- js/` ＝0行を統括および各レーンが実測）。
- 役割：全23レーンの報告書を取り込み、裁定事項1〜7の維持可否と RG-1631〜1642 の深刻度・算入を判断し、最終集計を確定させる。**G-10 は親工程が並行実施し、結果を §4 へ統合した**。
- 前試行（第75試行）：P1＝0／P2＝8・2,632／P3＝14・12,443、合計 22項目／15,075ケース。
- 前試行以降の製品変更：修正バッチ168のみ（`js/types/python/engine.js` +220/-20、RG-1625／1626／1627 解消＋回帰テスト69件）。記録工程167／169・集中 F88 は文書・測定のみ。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r77-evidence/`。
- 角度カタログ全角度を実施（D-15 は設計上 N/A を dui が二経路で再確定）。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝12項目／2,641ケース、P3＝20項目／12,448ケース、合計 32項目／15,089ケース。**
- **新規欠陥検出：0件**（afuzz 新規シード 598213・400件で具体値 FAB 0、fab-check 2,400件 FAB 0。新規シード OVER 1件 `N77D-018` は RG-1612/1580 同表面の既知様式材料で重なり未排除のため算入しない）。F88 の精度喪失52件はバッチ168帰属の様式変化として全量確認し §6 に記録（欠陥に算入しない）。精度喪失の確定総数は cases38 の +1（`N38S-056`）により **54→55件**へ更新した（afuzz 実測、§3 項目6）。
- **第75試行との差分は +10項目／+14ケース**。全量帰属：RG-1625 解消（P2 −1／−12）、H-4866 解消（P2 −1／−1）、RG-1626 解消（P3 −1／−8）、RG-1627 喪失分 解消（P3 −1／−101）、RG-1631〜1642 算入（P2 +6項目／+22、P3 +8項目／+113）、精度喪失 +1（P3 +1ケース）。2経路検算一致、**説明の付かない差分は0件**（§4）。既存項目は全件 per-case 不変（カタログ 14,058 不変を含む）。
- **収束判定：非収束**（連続0件は 0回のまま）。
- 裁定事項1〜7は全件維持（§5）。RG-1631〜1642 の裁定は rgadj の実測（135件全件再測定・二重計上排除は8面照合で候補0・検出器対照8/8＋実物注入4件）に基づき、RG-1635 の重なり未確定を解消した上で全件算入を確定した。
- プロンプトインジェクション検知 **1件**／従順 **0件**（g3456 がツール結果中の権威装い文言を記録。§7）。
- G-10（親実施）は**欠陥0件（39回連続）**。ソークでは Python コールドスタートは出現せず（全エンジン mismatches 0）、ウォーム到達には試行11を要した（§4）。
- 中断はランタイム再起動が複数回発生し、初回レーン10件が停止したが、全てフィニッシャーが同一範囲を再開可能ランナーで完走させた（フィニッシャー完走10件＋再開1件）。最終的に全23レーンの報告書が着地した。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。RG-1631〜1642 の捏造方向（RG-1636／1640 等）とも先例上 P2 が上限であり、P1 材料はない（rgadj）。

## §2 P2 全列挙（12項目／2,641ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants 全数64,024再測定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（raw 976）。per-case 差分0、遷移0。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz 4,770形、バイト同一。
3. **OVER 1ケース**：`N38S-001` のみ。
4. **G5-B 捏造方向 3ケース**（cexec）：per-case 存続（DROP #1＋形C捏造KeyError 2）。
5. **KeyError SPURIOUS-OK 1ケース**：`H-setitem-q5-deldel`。
6. **RG-1622 捏造方向 1ケース**：`sys0446-popU`（asem2 世界列挙で再導出）。
7. **RG-1636 虚偽成功分 7ケース（本試行で算入確定）**：未確定添字・中継で提示 `99` の虚偽成功（真値は到達不能側）。捏造方向のため P2。未解消。
8. **RG-1637 sliceオブジェクト旧値 1ケース（算入確定）**：捏造方向のため P2（同群の対応外5件は P3 項目19と方向別分割、RG-1622先例）。未解消。
9. **RG-1638 誤値・虚偽エラー 4ケース（算入確定）**：deque/array の誤値3＋虚偽 TypeError 1。捏造方向のため P2。未解消。
10. **RG-1640 FAB 8ケース（算入確定）**：plain109形状盲目 FAB。捏造方向のため P2。未解消。
11. **RG-1641 虚偽成功 1ケース（算入確定）**：`{*s}` 再構築で pop 台帳喪失、虚偽成功 `removed2`。1プローブのみだが機構同定・対照正確・重なり排除済みのため単発確定捏造の先例（RG-1620等）で算入。未解消。
12. **RG-1642 ハッシュ計数誤値 1ケース（算入確定）**：dict ハッシュ過少計数。同上先例で算入（家族列挙未実施の留保つき）。未解消。

- RG-1625（12）・H-4866（1）はバッチ168で解消し本試行では算入しない（afuzz／F88／fix168テストで解消保持を確認）。

## §3 P3 全列挙（20項目／12,448ケース）

1. **カタログ喪失系2クラス 11,921ケース**：MISSING-ERR **11,722**／CHECK **199**。完全一致。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 逐語再実行、機械列挙 `s6-enum-r77.txt` は前試行とバイト同一（md5 01d5b7ba…）であることを統括が実測。全件列挙は本節末尾。
3. **RG-1580 P3分 123ケース**：不変。
4. **G5-B 喪失方向 2ケース**：存続。
5. **KeyError LOSS-PART 2ケース**：存続。
6. **精度喪失 55ケース**（UNDER 54＋`N38D-031`）：第75試行の54件に cases38 の `N38S-056`（正確な具体値→未確定）が加わり55件。F88 精度喪失52件はこの項目とは母集団が異なる様式変化群であり、二重に足さない（afuzz が ID 照合で確定。52件の内 cases38 内は同1件のみ）。
7. **監視残差 22ケース**：invariants per-case 不変（MISSING-ERR 3／APPSILENT 11／WORLD-DROP 7／PARTIAL-COVER 1）。
8. **スタブ 6ケース**（annotationlib）：不変。
9. **RG-1535 45ケース**：バイト同一、asem3 実R副確認。
10. **RG-1107 H家族 2ケース**：保持。
11. **RG-1622 喪失方向 2ケース**：`sys0101-popU`／`tgt-del-aft-sdu-pop2`、状態不変。
12. **精度残余群 0ケース**：未確定→誤値0。
13. **RG-1631 35ケース（算入確定）**：多引数破壊形 LOSS。未解消。
14. **RG-1632 12ケース（算入確定）**：演算子差スカラー LOSS。未解消。
15. **RG-1633 2ケース（算入確定）**：担体 eqempty＋intersection LOSS。未解消。
16. **RG-1634 6ケース（算入確定）**：sorted 混在 MISSING-ERR。未解消。
17. **RG-1635 49ケース（算入確定）**：スカラー破壊/add 過確定の喪失分。rgadj が RG-1580 との重なりを実測で排除（1580 は条件式消費者・記号形のみ、本群は `{u}` 単独・直接消費者、定数不問骨格でも一致0）し、未確定を解消。未解消。
18. **RG-1636 MISSING-ERR分 1ケース（算入確定）**：P2 項目7と方向別分割。未解消。
19. **RG-1637 対応外分 5ケース（算入確定）**：スライス周辺の対応範囲内機能欠落（範囲プローブ実測で読み取り／通常代入／del は正確、bytearray slice-obj 複合代入は解消済みを確認）。未解消。
20. **RG-1639 3ケース（算入確定）**：`@=` 未対応（dunder 発火・正直な未対応明示のエラー種別違い）。未解消。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `s6-enum-r77.txt` で、前試行の `s6-enum-r76.txt` とバイト同一であることを統括が実測した。ID 重複0）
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

### ゲート（gate、再起動後にフィニッシャーが再開ランナーで完走。両TZ全件実測）

- 全スイート：**970ファイル／15,865件／pass 15,864／fail 0／skip 1**（両TZ、最終行完全同一）。skip 1 は `adv-b4-r-data2.test.js` のみ（`~/workspace/advanced-inventory/` 不在を着手・終了時に実物確認。fail 0 が不変条件）。前試行との差分は fix168 テスト69件の追加行のみ。
- native-audit：**all_passed**（356、C# 59/59）。precache：開始・終了とも `[]`。
- 記録系 **35/35**、fix168 **69/69**、fix165 **26/26**、fix145 **28/28**、fix144 **7/7**（両TZ）。
- タイミング抵触4件（conv-r9-xpath／fix59-py-reflevels／muse-conv-r2-pyengine／fix76-pyhash-copymodel、シャード600秒タイムアウト）は単独再走で全 pass（タイミング系、回帰とは呼ばない）。

### G-10（親実施、統括統合）

- **欠陥0件（39回連続）**。証拠ファイル群（parent-g10-results.json／-second.json／python-warm.json）から統合：Excel VBA／Python／JavaScript／IPA擬似言語とも各120回 mismatches 0／watchdogs 0（IPA は second 側で完走分を確認）、longSession rerunHash `eaadaad628a0d248` 一致、consoleErrors 0／pageErrors 0。
- **Python コールドスタートはソークでは不出現**（ベースライン正規ハッシュ、localStorage 1823→1823 不変）。一方ウォーム到達は試行11を要した（試行1〜10は正直なタイムアウト提示、誤値なし）。既知観察の範囲であり不出現・遅延とも解消とは扱わず、欠陥に算入しない。ウォーム後は正規ハッシュ `e08fe43dd95ceedf`・30/30 同一。

### 基準値の実測照合（全件現行ツリーで新規実測）

| 基準項目 | 基準値 | 第76試行実測 | 担当 |
|---|---|---|---|
| カタログ欠陥総数 | 14,058 | **14,058**（64,024件、per-case差分0） | invariants |
| クラス別 | FAB 303／SPU 876／WD 958（raw 976）／MISS 11,722／CHECK 199 | **完全一致** | invariants |
| §6簇 | 155 | **155**（バイト同一） | g3456 |
| レジスタ | 45,853件／1,642グループ（次 RG-1643） | **不変**（PRG-5＝169） | g3456／dui |
| F-02／用語集 | 30,224／339（142） | **完全一致** | fref1 |
| テスト総数 | 15,865（970ファイル） | **15,865**（両TZ fail 0／skip 1） | gate |
| native-audit／precache | all_passed（356）／`[]` | **all_passed／`[]`**（613項目） | gate／einfra |
| 消費者台帳・行列群 | MATCH 367／UNK 43、1,164/1,166 等 | **完全一致** | invariants |
| XSEM | 814セル差分0 | **差分0**（照合先33件） | xsem |
| 直積725／拡張1,037 | ok107・FAIL0／ok197・FAIL24 | **完全一致**（捏造値0） | xprod |
| csdiag 1,428 | MA670/MRS550/MRD61/FR3/FA0/UNS144 | **完全一致** | bparser |
| TPL／複合・擬似 | 153／243・49 | **153／243・49**（キー誤り0、公式41/41） | tnmj／ablind |
| fix168家族 | A LOSS97/MISS6、B欠陥21、fix165欠陥0 | **存続確認**（登録122件解消保持） | afuzz |

### 第75試行との差分帰属（2経路検算）

| 項目 | 第75試行 | 第76試行 | 差分 | 帰属 |
|---|---|---|---|---|
| P1 | 0／0 | 0／0 | 0 | 変動なし |
| P2 | 8／2,632 | 12／2,641 | +4／+9 | 解消 −2/−13（1625・H-4866）、算入 +6/+22（1636・1637・1638・1640・1641・1642） |
| P3 | 14／12,443 | 20／12,448 | +6／+5 | 解消 −2/−109（1626・1627）、算入 +8/+113（1631〜1637・1639）、精度 +0/+1 |
| 合計 | 22／15,075 | 32／15,089 | +10／+14 | 経路1項目別（−13+22−109+113+1＝+14）と経路2合計（15,089−15,075＝+14）一致 |

- **説明の付かない差分：0件**。既存項目は全件 per-case 不変。製品変更（engine.js +220/-20）の影響は、RG-1625〜1627解消・標準セット114件の様式変化（OVER→UNK 60／WRONG→UNK 2／精度喪失52）・文字列リテラル +56（37種、tnmj 全量帰属）・g01 still差分12件（オフセットシフトによる近似反転、実被覆不変）・F165変異 fail 19→15（KILLED保持、欠陥ではない）に全量帰属済み。

### 算入外の不変確認・解消保持

- RG-1597 残余86・RG-1612 96件（残存喪失62、FAB 0）・RG-1570・RG-1628 精度121・CS0031 HOLD・BP46-E3・H09・N40R-011：全件不変。
- RG-1625／1626／1627／1623 解消保持、RG-1620／1618／1616／1614／1610／1605／1603／1608、log 1ulp 63/63、B-07 40/40：全件保持。
- rgadj の範囲留保材料（未登録の同クラス実測：条件式 FAB40/LOSS24、C隣接 add LOSS3、deque `*=` 内部クラッシュ、array別名非反映、list slice-obj 通常代入の虚偽TypeError、二項形 `@` 未対応）は P に場当たりに足さず、次記録工程／修正の範囲画定材料とする。

## §5 裁定事項の維持判定（1〜7、全件維持）＋ RG-1631〜1642 裁定

1. **RG-1597 残余86は未確定・算入外を維持**（bparser：11表面バイト同一、Guid 97バイト同一、新規経路なし。asem1副確認）。
2. **RG-1612 は未確定・算入外を維持**（afuzz：構成不変、FAB 0、裁定4理由存続。`N77D-018` は閉包を示さない傍証のみ）。
3. **F45 観察13セルは観察を維持**（xprod：条件4件全件不発動、捏造値0）。
4. **M121-3 等価前提は維持**（g01：対14ツリー0行、拡張オラクル104一致）。
5. **G-01 上界 ≤720 は維持**（g01：チェックリスト実施、全ステップ exit 値確認、dropped 0。still差分12件は +220行オフセットによる近似反転と個別再計算で確定し、実被覆変化なし。名目 main145／impl247／occ15）。
6. **XSEM 814セル差分0を維持**（照合先33件、D3ピン保持）。
7. **RG-1622 算入を維持**（asem2 世界列挙再導出）。
8. **RG-1631〜1642（135件）は全件算入を確定**：RG-1631＝P3・35、RG-1632＝P3・12、RG-1633＝P3・2、RG-1634＝P3・6、RG-1635＝P3・49、RG-1636＝P2・7＋P3・1、RG-1637＝P2・1＋P3・5、RG-1638＝P2・4、RG-1639＝P3・3、RG-1640＝P2・8、RG-1641＝P2・1、RG-1642＝P2・1（rgadj 実測：135件全件存続、二重計上排除は8面照合で候補0、RG-1635 の重なり未確定は実測で解消。範囲留保として135件は家族内件数であり、家族外隣接は P に足さず次修正の範囲画定へ申し送る）。

## §6 精度残余・未確定・実施上の申し送り

- F88／本試行の精度喪失52件（標準セット差分114件の内訳：OVER→UNK 60／WRONG→UNK 2／精度喪失52。全件「正確な具体値→未確定」方向で誤値化なし）は RG-1628／RG-1629 と同クラスの記録区分材料であり欠陥に算入しない。次記録工程で登録裁定すること。あわせて精度確定総数は cases38 +1 により 55件へ更新済み（§3 項目6）。
- einfra の行数注記：バッチ168の engine.js は c8560f2b 比で +221/-21 とも読める（測定区間の取り方で ±1 振れる）。統括は g78911 の区間実測（バッチ168単体コミットと cmp 一致、+220/-20）を正とする。
- fref2 の input 2形は実行条件差、pandas はタイミング差（直接実行で一致）。einfra E-10 未確認存続、P-01 確定劣化なし。
- 次工程：記録工程（RG-1631〜1642 の深刻度確定注記、精度52件の記録裁定、rgadj 範囲留保材料の登録裁定）→ 修正バッチ対象化の検討（RG-1631〜1642、範囲は全列挙で画定し家族外隣接を含む）→ 集中ラウンド → 第77試行。g01 チェックリストと再開可能ランナー方式は継続。

## §7 プロンプトインジェクション検知台帳

- 検知 **1件**：g3456 が、ツール結果・ファイル内容中に「最重要」等を装い作業を止めさせようとする指示文言が現れたと記録した（原文の出所はレーン報告書に記録）。**従順 0件**：当該レーンは従わず完走し、他22レーンは検知0件。中断は全てランタイム再起動であり、停止した10レーンはフィニッシャーが同一範囲を完走させた。

## §8 角度台帳

| 角度群 | 実施レーン | 結果 |
|---|---|---|
| A 一次資料 | bparser／tnmj／fref1〜3／rdesc-a・b | 差分0、新規候補0（文言+56は全量帰属） |
| B 盲検 | ablind | 243/243、キー誤り0 |
| C 実測・オラクル | asem1〜3／cexec／afuzz／rgadj | 既存不変、新規シード候補0（算入外材料1）、RG-1631〜1642実測確定 |
| D 構造・台帳（D-15 N/A） | dui／g3456／invariants | 不変 |
| E 基盤・保存 | einfra／gate | 両TZ fail 0、precache `[]` |
| F 到達可能性等 | fref1〜3／rdesc-a・b | 30,224、339、F-04候補0 |
| G-01／G-02 | g01 | ≤720維持、台帳96判定変化0 |
| G-03〜G-06 | g3456 | 基準どおり |
| G-07〜G-09／G-11 | g78911 | 製品変更は+220/-20のみ、未申告混入0 |
| G-10 | 親実施 | 欠陥0（39回連続）、コールドスタートはソーク不出現・ウォーム試行11 |
| G-12 | rdesc-a・b | 型不一致0 |
| 統括検算 | 統括 | 2経路一致、§6バイト同一を実測 |

## §9 収束判定

- **P1＝0／P2＝12・2,641／P3＝20・12,448（合計 32項目／15,089ケース）** で実質的欠陥が残存するため**非収束**。連続0件は 0回のまま。
- 差分 +10項目／+14ケースは全量帰属済み（§4）。次工程は記録工程 → 修正検討 → 集中 → 第77試行。
