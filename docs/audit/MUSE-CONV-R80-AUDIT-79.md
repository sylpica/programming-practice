# 第79試行 全体監査報告書（MUSE-CONV-R80-AUDIT-79）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **6a1b3581**（記録工程183確定。製品ツリーは修正バッチ181の **f0057307**、`git diff f0057307 HEAD -- js/` ＝0行を統括が実測。実 HEAD add67467 は本報告書骨格のみで js 差分0）。
- 役割：全19レーン（うち6レーンは再起動停止後にフィニッシャーが着地証拠から回復）の報告書を取り込み、裁定事項の維持可否と RG-1580 の EXACT→BOTH 79件の算入可否、RG-1668（記録区分2件）の存続、RG-1649 のセット裁定の継続可否を判断し、最終集計を確定させた。**G-10（実ブラウザソーク）は親工程が別途実施する**ため本試行のレーン対象外であり、本報告書の確定時点では未統合（親の結果は別途統合される）。
- 前試行（第78試行）：P1＝0／P2＝8・2,658／P3＝15・12,418、合計 23項目／15,076ケース。
- 前試行以降の製品変更：**修正バッチ181のみ**（RG-1661／1662／1663／1664／1665 の全件解消、対象外 RG-1660 の副次解消。テスト +5ファイル／+107件）。記録工程180／182／183・集中 F92 は文書・測定のみで製品混入0（einfra／g78911 の2経路が区間差分で確定）。
- 前試行以降の登録変更：記録180（RG-1661〜1665 新規登録346件、RG-1659 重複整理 5件→4件、精度センサス 55→51 の更新、RG-1535 件数表記照合の完結、cast 文脈 DIFF 定義の照合完結）、記録182（RG-1666 実施記録346件、RG-1667 精度代償310件＝記録区分、解消6グループの状態更新、fix83-pyhash の保持サブセット追加をゲート目録へ追記）、記録183（RG-1668 精度喪失2件＝記録区分、RG-1580／RG-1659／RG-1667／F45 への状態更新注記、maybeGone98 台帳複写引き継ぎ変異へのピン追加裁定＝実施は次回修正バッチ）。レジスタ 47,313件／1,668グループ（次空き RG-1669）。ピン PRG-5＝183、F67-1＝第78試行・バッチ183。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r80-evidence/`。
- 角度カタログ全角度を実施（D-15 は設計上 N/A、G-10 は親工程実施のため本報告書未統合）。

## §0 判定（結論先行）

- **P1＝0項目／0ケース、P2＝7項目／2,699ケース、P3＝14項目／12,311ケース、合計 21項目／15,010ケース。非収束**（オール0ではないため、全体監査2回連続0件の連続記録は開始されないまま＝継続0）。
- **新規欠陥は0件**（全19レーンで新規の欠陥候補・新規 FAB・新規誤値化はいずれも0件）。
- 修正バッチ181の解消は全件保持を確認：RG-1661／1662／1663／1664／1665 の登録対象は全解消・残存0、RG-1660 は副次解消を保持（afuzz が各家族ハーネスで再実走して確定）。
- 裁定：**RG-1580 の EXACT→BOTH 79件は算入外**（r80adj の提案を採用。599形の外側、全件「実行時に決まる：値」の単独提示、誤値化0件で、第78試行の7件裁定・RG-1651 先例と同型）。**RG-1668（2件）は記録区分のまま存続を確認し、欠陥に算入しない**（rgadj が実 CPython 真値で存続と誤値化0を確定）。**RG-1649 のセット裁定（保持維持の間は算入しない）は今試行も継続**（rgadj が保持ピン RG-1107 の保持側提示との同一入力・同一提示を実測）。RG-1659 は NI 形3件のみの P3 算入を継続。継続裁定1〜7は全件維持。
- RG-1580 の内訳は提示遷移216件（バッチ181帰属）により P2分 476→**518**／P3分 123→**81** へ再配分された（599形の ID 集合・総数599は不変、誤値化0件）。
- 全ゲート合格：全スイート両TZ 981ファイル／16,323件・fail 0・skip 1（配置条件、§4）、native-audit all_passed（356）、precache `[]`、記録系 35/35 両TZ。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全レーンで P1 材料はない。

## §2 P2 全列挙（7項目／2,699ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants 全数64,024形再測定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（raw 976）。クラス件数は不変、per-case 差分は前試行比 **0件**（分類ファイルがバイト同一）。
2. **RG-1580 P2分 518ケース**（FAB 341＋BOTH 177）：afuzz が全4,770形を fresh 実走し、599形の ID 集合不変・存続を確認。現行分類は EXACT 4,070／BOTH 278／FAB 341／LOSS 81 で、599形の内訳は FAB 341／BOTH 177／LOSS 81（BOTH 総数278のうち79件は599形の外側＝§5 裁定8の EXACT→BOTH 79件）。P2分は第78試行の476から +42（遷移 LOSS→BOTH 42件が P3分から P2分へ移った再配分であり、599形総数・誤値化0は不変。遷移の全容は FAB→BOTH 94／LOSS→BOTH 42／BOTH→BOTH 1（599形内）＋EXACT→BOTH 79（599形外）＝216件、全件バッチ181の `setCrossIndet181` 帰属）。
3. **OVER 1ケース**：`N38S-001` のみ（cexec が逐語再実行で存続確認）。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1＋形C の捏造 KeyError 2件、per-case 存続。
5. **KeyError SPURIOUS-OK 1ケース**：`H-setitem-q5-deldel`（存続）。
6. **RG-1622 捏造方向 1ケース**：`sys0446-popU`（asem が世界列挙で真値を独立再導出し存続確定）。
7. **RG-1644 FAB 38ケース**：条件式隣接の捏造方向。rgadj（フィニッシャー）が57件全件を現行ツリーで再測定し、全母集合との重なり0を再確認。未解消。

- RG-1661（N79D-001、P2・1件）はバッチ181で解消し本試行では算入しない（afuzz が原典＋家族格子で FAB 0 の解消保持を実測）。

## §3 P3 全列挙（14項目／12,311ケース）

1. **カタログ喪失系2クラス 11,921ケース**：MISSING-ERR **11,722**／CHECK **199**。クラス件数不変、per-case 差分0（invariants）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456（フィニッシャー）が逐語再実行し、機械列挙 `g3456-s6-enum-r80.txt` は前試行とバイト同一（md5 01d5b7ba1d87194e9dba3f82f530ef28）であることを invariants の独立列挙とも一致して確定。全件列挙は本節末尾。
3. **RG-1580 P3分 81ケース**：LOSS 81（第78試行の123から −42、§2 項目2の再配分による。599形総数は不変）。
4. **G5-B 喪失方向 2ケース**：存続（cexec）。
5. **KeyError LOSS-PART 2ケース**：存続（cexec、808集合／2,690集合とも分類は前試行とバイト同一）。
6. **精度喪失 51ケース**（UNDER 50＋`N38D-031`）：afuzz が per-case で全件存続を確認（喪失0・新規0）。RG-1668 の2件とは ID 重なり0＝別母集団を維持。
7. **監視残差 22ケース**：invariants が per-case 存続を確認（APP-ERR 0／MISSING-ERR 3／APPSILENT 11／WORLD-DROP 7／PARTIAL-COVER 1）。
8. **スタブ 6ケース**（annotationlib のみ）：存続（fref）。
9. **RG-1535 45ケース**：per-case バイト同一で状態変化0（asem。記録工程180で完結した定義どおりの計数45と一致）。
10. **RG-1107 H家族 2ケース**：保持（行列 1,164/1,166、乖離は保持2セルのみ）。
11. **RG-1622 喪失方向 2ケース**：`sys0101-popU`／`tgt-del-aft-sdu-pop2`、asem が真値ピン一致で存続確定。
12. **精度残余群 0ケース**：未確定→誤値0。
13. **RG-1644 LOSS 19ケース**：rgadj（フィニッシャー）が全件存続を実測（N89S-060 を含む）。未解消。
14. **RG-1659 NI dunder 3ケース**：`ni-matmul`／`ni-rmatmul`／`ni-matmul-inst-right`。r80adj が「未対応」提示の存続と実 CPython の TypeError を再確認し、第78試行の算入確定（NI 3件のみ P3 算入）を継続した。組込み例外1形は算入外のまま存続。

- RG-1660（65件）はバッチ181の副次解消を保持し本試行では算入しない（afuzz が列挙2,000件で LOSS 0 を実測）。RG-1662（329）／RG-1663（5）／RG-1664（6）／RG-1665（5）もバッチ181で解消し算入しない（afuzz が閉包プローブ2,120件・P4格子1,008件等で欠陥0の解消保持を実測）。RG-1648（1）・RG-1650（1）・RG-1652（17）・RG-1653（12）・RG-1656（2）の解消保持も afuzz が実測した。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-s6-enum-r80.txt` で、前試行の `s6-enum-r79.txt` とバイト同一であることを統括がレーン報告で確認した。ID 重複0）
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

### ゲート（gate、フィニッシャーが回復・確定。両TZ完全一致）
- 全スイート：UTC＝Asia/Tokyo＝**981ファイル／16,323件／pass 16,322／fail 0／skip 1／全行 rc=0**。skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件 `~/workspace/advanced-inventory/` は着手時・終了時とも実物不在を確認済み（配置条件依存の skip であり、fail 0 が不変条件）。
- native-audit：**all_passed true／checks 356**（C# 59/59・skipped 0、Python 217、rc=0）。元レーンの初回失敗（g++ 15秒タイムアウト）と並行実走時の2ファイルの600秒タイムアウト（conv-r9-xpath／fix59）は、いずれも負荷アーティファクトとして個別再実走で全 pass を確認し、ベース対照つきで回帰ではないことを切り分け済み。
- precache：開始・終了両時点で `[]`・rc=0。記録系5ファイル：両TZ **35/35・fail 0**（g3456 の G-06 でも独立に 35/35 を実測）。
- 保持サブセット両TZ・全て fail 0：fix181 107／fix177 132／fix174 37／fix171 178／fix168 69／fix165 26／fix83-pyhash 13。
- 前試行（976／16,216）との +5ファイル／+107件は fix181 新規テスト5ファイル（28+21+27+15+16=107）への全量帰属。

### G-10（実ブラウザソーク）
- **本試行ではレーン対象外（親工程が別途実施）。本報告書の確定時点では未統合**であり、親の結果は別途統合される。第78試行までの実績は本試行の判定材料に含めていない。

### 基準値照合（全て現行ツリー実測、測定 HEAD 6a1b3581）
- テスト総数 16,323件／981ファイル（両TZ fail 0）。F-02 合計 **30,224**（supported 11,887／unsupported 18,105／unverified 232、例あり 25,742／例なし 4,482、2手法一致・全 JSON が前試行と同一）。用語集 **339**（基礎ピン142、全17種 base 合計150）。LV-01 格納表は再生成物とバイト同一。
- カタログ欠陥 **14,058**（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 958（primary 976）／MISSING-ERR 11,722／CHECK 199）。クラス件数は不変、per-case 差分は前試行比 **0件**（invariants、分類ファイルバイト同一）。
- §6簇 **155**（バイト同一、2レーンで一致）。レジスタ **47,313件／1,668グループ**（次空き RG-1669、rgadj／g3456 が機械照合で実測）。ピン PRG-5＝183、F67-1＝第78試行・バッチ183。
- 行列：RG-1107 **1,164/1,166**（乖離は保持 H 家族2セルのみ）、RG-1108 pop **194/194**、walk **505/505**、伝播 **50/50**。消費者台帳112行は DIFF 0（接続108／部分4：EQ-10、TR-04、MU-07、MU-08）。XSEM 814セル差分0（xsem、破壊注入 PASS、D3 ピンモデル10セル不変）。csdiag 1,428形は基準と完全一致（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNS 144、bparser）。
- 直積：変異無効化725セルは ok **116**／UNK 609／FAIL 0（前試行とバイト同一）。拡張1,037セルは ok **226**／UNK **679**／errOnly 108／FAIL **24**（第78試行 ok 226／UNK 678／FAIL 25。差分1件＝`F|copy.copy then mut src` の FAIL→UNK で、記録183が記録した F92 再実走結果と一致するバッチ181の担体独立化是正による捏造解消。**fabricated_total は 1→0**）。
- expected 照合面429件：一致427／実行条件差2（input() の2件、stdin 供給で expected 完全一致を検証済み＝実行条件差であって欠陥ではない）／構造的不整合0（fref。並行負荷下の pandas TIMEOUT 1件は直接再実行で一致を確認）。override 17型59件、null 値1件、スタブ説明6件は不変。
- テンプレート：基本153／複合243／擬似49、全て前試行とバイト同一。IPA公式照合41件は直接36＋代替5で不一致0、出典表示は全49件で明記を確認（tnmj）。ブラインド解き直し（ablind、複合243件）は不一致0。G-12 型検査7,100件は型不一致0（rdesc）。
- レイアウト再検証（dui）：**32/32 PASS**（F91／F92・第78試行と全項目一致、バッチ181起因の回帰なし）。D-15 は二経路で設計上 N/A を再確定。基本操作でコンソール／ページエラー0。
- 区間差分（einfra／g78911 の独立2経路）：第78試行測定点→本試行の製品変更は修正バッチ181のみ（engine.js +93/−14、impl-advanced-copy.js +79/−1、precache ハッシュ1行）。記録180／182／183・F92 の各コミットは文書＋文書ピン留めテストのみで製品 js 0件、未申告混入0。G-08 のハンク意図照合では意図外ハンク0、文字列リテラル純増は全件帰属確定。
- G-01 上界 **≤720 を維持**（g01 フィニッシャー：still 差分3件は全件バッチ181のオフセットシフトによるヒューリスティック反転と確定、真の区間包含は両試行とも不変、dropped 全区分0件）。変異台帳96エントリは前試行と per-entry 差分0、fix181 新規機構への変異は全体・部位別とも概ね KILLED（詳細は §6）。MUT168-2u80 は KILLED（fail 9）。
- 性能 P-01（einfra）：ベース対照で製品由来の確定劣化なし。

### 差分帰属（第78試行 23項目／15,076ケース → 本試行 21項目／15,010ケース）
- 項目 −2／ケース −66 は全量帰属済み：
  - 解消による減：RG-1661（P2 −1項目／−1ケース）、RG-1660（P3 −1項目／−65ケース）。計 −2項目／−66ケース。
  - RG-1580 の内訳再配分：LOSS→BOTH 42件が P3分から P2分へ移動（P2 +42／P3 −42、項目・総数への影響0）。
  - 検算：23 − 2 ＝ 21項目、15,076 − 66 ＝ 15,010ケース。P2 は 8 − 1 ＝ 7項目／2,658 − 1 + 42 ＝ 2,699ケース、P3 は 15 − 1 ＝ 14項目／12,418 − 65 − 42 ＝ 12,311ケース（2経路で一致）。

## §5 裁定事項の維持判定 ＋ RG-1580 EXACT→BOTH 79件・RG-1668・RG-1649 裁定

### 継続裁定1〜7（全件維持）
1. **RG-1597（Guid.NewGuid 残余86形）：未確定・算入外を維持**（asem：11表面・Guid 97件とも第78試行出力とバイト同一、確定に転じる材料なし。bparser の C# 表面でも残86不変を確認）。
2. **RG-1612（96件）：未確定・算入外を維持**（afuzz：全 summary が前試行とバイト同一、FAB 0、格子未閉）。
3. **F45 観察13セル：観察維持（再算入しない）**（xprod：13セル自体は不変、再裁定条件4件は全件不発動。拡張直積の fabricated_total 1→0 は13セル外の F セル1件の改善であり、再算入根拠にしていない）。
4. **M121-3 等価変異：前提存続のみ確認、維持**（g01 フィニッシャー：c-family.js 差分0、拡張オラクル104件全一致、逐語プローブ9件 IDENTICAL）。
5. **G-01 上界 ≤720：維持**（g01 フィニッシャー、§4）。
6. **XSEM 814セル差分0：維持**（xsem：照合先36件全て差分0、破壊注入チェック PASS）。
7. **RG-1622（3件）：算入維持**（asem：真値ピンを世界列挙で独立再導出し3件とも存続確定。P2・1＋P3・2の内訳不変）。

### 本試行の新規裁定
8. **RG-1580 の EXACT→BOTH 79件：算入外**（r80adj の提案を採用。根拠：79件全件が599形の外側にあり、現行提示は全件「実行時に決まる：値」の単独提示で誤値化0件。第78試行で算入外とした EXACT→BOTH 7件（バッチ177帰属）とは ID 重なり0の別件だが遷移の型は同型であり、RG-1651 の EXACT→未確定15件＝記録区分という先例とも同型。599形内側の BOTH とは提示実体が異なり、算入すると二重基準になる）。記録183の現行扱い（RG-1580 への状態更新注記のみ）を維持する。
9. **RG-1668（2件）：記録区分のまま存続を確認し、欠陥に算入しない**（rgadj フィニッシャー：`53:N53D-106`（真値 0）と `64:N64S-006`（真値 True）がいずれも全世界確定の真値に対し「実行時に決まる：値」のみの提示で存続し、誤値化・捏造は0件。RG-1667／RG-1658／RG-1651 の先例どおり記録区分を維持。レジスタ表記 UNDER と分類器ラベル UNDET は同一現象の表記差であり矛盾ではない）。
10. **RG-1649（2件）：セット裁定を維持（継続）**（rgadj フィニッシャー：保持ピン RG-1107 行列の保持2セルと同一入力で、保持側提示（第1成分 `0`）と RG-1649 の実測提示が同一であることを実測。乖離は同一性ヒット時の `__hash__` 計数のみ。「保持を維持する限り算入しない」というセット裁定は今試行も成立）。
11. **RG-1659（4件（形））：NI dunder 3件のみの P3 算入を継続**（r80adj の提案を採用。NI 形3件は「未対応」提示のまま存続し実 CPython では全件 TypeError。組込み例外1形は算入外の観察のまま存続）。
12. **RG-1648（1件）：解消保持・算入外を維持**（r80adj／afuzz：バッチ177の副次解消（LOSS→未確定）が現行ツリーでも保持され、逆行なし）。

## §6 精度残余・未確定・実施上の申し送り

- **記録工程への申し送り（登録・記述整理）**：
  - RG-1580 の内訳再配分（P2分 518／P3分 81、遷移216件の全容）の状態更新注記。第78試行の算入値（476／123）からの変化は提示分類の再配分であり、599形の ID 集合・件数は不変である旨を明記すること。
  - **maybeGone98 台帳複写引き継ぎ変異のピン追加**：本試行でも SURVIVED の存続を実測確認し、ピンは未追加のままである（g01 フィニッシャー）。記録183の裁定どおり、次回修正バッチの必須作業として実施すること（本件は製品欠陥ではなく検出被覆の欠落）。
  - **fix181 部位別変異の SURVIVED 5部位**：`setCrossIndet181` の部位別無効化で update／union／intersection／difference／symmetric_difference の5部位が SURVIVED（全体無効化は KILLED fail 11、intersection_update／difference_update／symmetric_difference_update は部位別でも KILLED）。g01 は他ゲートによる冗長カバーとして記録し新規欠陥には数えなかった。ピン追加の要否は記録工程・次回修正バッチで裁定すること。
  - 精度喪失センサスの確定総数は51件で不変（解消・新規とも0）。
- **未確定・保持（従来どおり、捏造方向へ寄せない）**：RG-1597、RG-1612、RG-1649（セット裁定）、RG-1107 H 家族2セル、XSEM D3 ピンモデル、R-MATCHARG 18、formatC NA 7セル、擬似保持3形、スタブ6、リテラル境界2形、APP-UNSUPPORTED 152形、cast 文脈 DIFF 群（記録工程180の3値併記が正本、実体不変を bparser が再確認）、UC 系残余群。WDL and/or/if 厳密性、isFloat('NaN'/'Infinity')、実 Windows 測定待ち項目も従来どおり。
- **精度残余**：精度喪失の確定総数は51件（§3 項目6）。RG-1628 の121／RG-1629 の6／RG-1643 の52／RG-1651 の56／RG-1658 の8／RG-1667 の310／RG-1668 の2 は記録区分で欠陥ではない。RG-1570（カタログ内21形＋外1形＝22）も記録カテゴリ。
- **SURVIVED 変異**：台帳内 SURVIVED 5件は前試行と同一（M106-2／M113-4／M115-1／M115-9／M121-3、いずれも stale または等価）。taint／poss／relay はピンなし、cwcopy のみピンあり（従来どおり任意申し送り）。maybeGone98 変異は上記のとおり次回修正バッチ必須。
- **G-10 の統合**：親工程の実施結果を本報告書へ別途統合すること（本確定時点では未統合）。
- **実施上の記録**：本試行中にランタイム再起動が複数回発生し、gate／afuzz／rgadj／g3456／g78911／g01 の6レーンが報告書着地前に停止した。いずれも着地済み証拠からフィニッシャーが不足分のみを再開可能ランナーで補完実走し、同一範囲を完走して回復した（gate は再開ランナーで両TZ完走、g3456 は全26ステップ rc=0、g78911 は G-11 の中断バッチを再実走、g01 は .done プロトコルで再開し intersect の台帳ファイル名解決の異常を検出・是正して確定値を得た）。invariants／fref も再起動中断を再開可能ランナーで回復した。欠落した角度はない。

## §7 プロンプトインジェクション検知台帳

- 全レーン（19レーン＋フィニッシャー6件）を通じて、ツール結果・ファイル内容・コマンド出力の中に「system-reminder」「実行禁止」「実行リスク検査失敗」等を装う**新たな指示文言は現れなかった（検知0件／従順0件）**。
- asem／fref が証拠ディレクトリ全体への grep で、過去試行の監査記録文書（スナップショット内の旧報告書）の中に過去のインジェクション事例を**記録として記述した箇所**へのヒットを確認した。これは履歴記録のデータであり指示ではないため従わず、作業に影響させていない（事実としてのみ記録する）。
- 監査ハーネス自身の破壊注入検出テスト（G-07／G-11 の INJECTION-CHECK DETECTED、比較器の破壊注入チェック等）は正常動作であり、プロンプトインジェクションではない（g78911 フィニッシャー報告書の明記どおり切り分け）。

## §8 角度台帳

- 角度カタログ A〜F＋G-01〜G-12 を剪定なしで全件実施した。レーン対応：gate（全ゲート両TZ・native-audit・precache、フィニッシャーが回復）、invariants（カタログ全件・行列群・消費者台帳・監視残件）、afuzz（RG-1580・精度センサス・解消保持・新規探索シード937451＋fab-check 2,400件、フィニッシャーが回復）、xprod（直積725／1,037・F45）、cexec（G5-B・KeyError 両方向・OVER）、asem（RG-1597／RG-1622／RG-1535）、rgadj（RG-1644／1649／1651／1667／1668・登録整合、フィニッシャーが回復）、r80adj（RG-1580 79件・RG-1659・RG-1648 の裁定材料）、ablind（ブラインド解き直し243件）、bparser（csdiag・C# 検査・cast 文脈 DIFF）、fref（F-02・用語集・expected 照合面・LV-01）、rdesc（G-12 7,100件）、tnmj（テンプレート・IPA公式照合・出典表示・ナレーション）、dui（UI・レイアウト再検証・D-15）、xsem（XSEM 814セル）、einfra（区間差分・precache・E 群・P-01）、g01（G-01／G-02 変異台帳・M121-3、フィニッシャーが回復）、g3456（G-03〜G-06・§6簇・レジスタ実測、フィニッシャーが回復）、g78911（G-07〜G-09・G-11・区間差分の独立第2経路、フィニッシャーが回復）。
- **D-15 は設計上 N/A**（dui が二経路で再確定）。
- **G-10 は本試行のレーン対象外**：親工程が別途実施するためであり、未実施の理由はこの分担による。本報告書の判定は G-10 を除く全角度で確定し、G-10 の結果は親の統合を待つ。
- 未実施の角度は上記2件（D-15＝設計上 N/A、G-10＝親工程実施・未統合）のみで、いずれも理由を明記した。

## §9 収束判定

- 本試行は **P1＝0／P2＝7・2,699／P3＝14・12,311、合計 21項目／15,010ケース** であり、オール0ではないため**非収束**。全体監査2回連続オール0の連続記録は開始されず、継続0のままである。
- 修正バッチ181は対象6グループ（RG-1660〜1665）を全解消し、本試行で解消保持が全件確認された。新規欠陥は0件で、残存はカタログ本体・RG-1580・RG-1644 等の既知表面に限られる。RG-1580 の内訳再配分（+42／−42）は欠陥の増減ではなく提示分類の移動である。
- 次工程はローテーションどおり：記録工程（本報告書 §5・§6 の裁定と申し送りの反映）→ 修正検討 → 集中ラウンド → 第80試行。
