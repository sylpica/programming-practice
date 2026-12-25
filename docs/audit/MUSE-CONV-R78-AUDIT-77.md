# 第77試行 全体監査報告書（MUSE-CONV-R78-AUDIT-77）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **3ccddd0e**（F90-A 確定。実ツリー HEAD はその直系後続 edce84c4＝本報告書骨格コミット。製品ツリーは修正バッチ174の **ce207559**、`git diff ce207559 HEAD -- js/` ＝0行を統括および各レーンが実測）。
- 役割：全25レーンの報告書を取り込み、裁定事項1〜7の維持可否と RG-1644〜1654・N89S-060・N78D-130 の深刻度・算入を判断し、最終集計を確定させる。**G-10（実ブラウザソーク）は親工程が別途実施する**ため本試行のレーン対象外であり、本報告書の確定時点では未統合（親の結果は別途統合される）。
- 前試行（第76試行）：P1＝0／P2＝12・2,641／P3＝20・12,448、合計 32項目／15,089ケース。
- 前試行以降の製品変更：**修正バッチ171＋修正バッチ174**（訂正：当初骨格・調整ファイルの「バッチ174のみ」は g78911 の実測で訂正。区間 3586c6a8→3ccddd0e の js は5ファイル +505/−55 で、engine +305/−23＝fix171 +181/−23＋fix174 +124/−0、impl-advanced-array／collections は fix171 のみ、app.js／layout.js は fix174 のみと厳密分離でき、未申告混入0件）。バッチ171は RG-1631〜1642・1646 の解消と RG-1645 の2/3解消、バッチ174第1部は RG-1654 の解消（engine.js 高速路 `setMultiFast174`、テスト37件追加）、第2部はレイアウト機能（3パネル個別高さスライダー・上限解放、製品9ファイル）。記録工程172／173／175・集中 F89／F90 は文書・測定のみ。
- 前試行以降の登録変更：記録170（RG-1643〜1646）、記録172（RG-1647〜1653、RG-1644 を56件へ改訂）、記録173（RG-1654 登録、RG-1651 を57→56件・RG-1652 を24→17件へ改訂）、記録175（RG-1654 解消の状態更新、RG-1655 実施記録）。レジスタ 46,198件／1,655グループ（次空き RG-1656）。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r78-evidence/`。
- 角度カタログ全角度を実施（D-15 は設計上 N/A を dui が二経路で再確定）。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝8項目／2,658ケース、P3＝17項目／12,384ケース、合計 25項目／15,042ケース。**
- **新規欠陥検出：1件**（**N78D-130**：dict の try 形 pop フォーク＋clear() 後に len が真値 `1` に対し到達不能な具体値 `0` を提示する捏造。afuzz が新規シード 614827 で検出し、n78adj が逐語再現・独立列挙（54／75世界とも真値 `1` のみ）・アブレーション（pop と clear の組合せが必須）・全登録表面との重なり排除（一致0、検出器対照 8/8）を実施。家族格子72件で同型 FAB は原典＋pop(1) の2件のみだったが家族全体は未閉包のため、算入は原典1ケースに留める範囲留保つきで **P2・1項目／1ケース**を算入した）。
- **第76試行との差分は −7項目／−47ケース**。全量帰属：バッチ171による RG-1631〜1642 解消（P2 −6項目／−22、P3 −8項目／−113）、本試行の新規算入（RG-1644 FAB P2 +1／+38、RG-1644 LOSS P3 +1／+18、RG-1648 P3 +1／+1、RG-1650 P3 +1／+1、RG-1652 P3 +1／+17、RG-1653 P3 +1／+12、N78D-130 P2 +1／+1）。2経路検算一致（−135＋88＝−47）、**説明の付かない差分は0件**（§4）。既存項目は全件 per-case 不変（カタログ 14,058 不変を含む）。
- **収束判定：非収束**（新規欠陥1件を検出し、実質的欠陥も残存。連続0件は 0回のまま）。
- 裁定事項1〜7は全件維持（§5）。RG-1644 は確定算入、RG-1645 の残存1件は RG-1648 と同一ケースのため RG-1648 へ計数一本化、RG-1646 は解消・不算入、RG-1649 は保持ピンとのセット裁定で本試行は算入外（裁定待ち継続）、RG-1651 は記録区分を維持、RG-1654 は解消・算入外を確定、N89S-060 は重なり排除済みだが家族列挙未了のため本試行は算入せず次記録工程へ申し送る。
- プロンプトインジェクション検知 **0件**／従順 **0件**（全25レーン）。
- 中断はランタイム再起動が複数回発生し、g01 当初レーンが driver 実行中に無言終了したためフィニッシャーが再開ランナーで同一範囲を完走させた。invariants／gate／asem2／cexec も再起動中断を再開可能ランナーで回復し、全25レーンの報告書が着地した。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。N78D-130・RG-1644 の捏造方向とも先例上 P2 が上限であり、P1 材料はない（rgadj／n78adj）。

## §2 P2 全列挙（8項目／2,658ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants 全数64,024再測定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（raw 976）。per-case 差分0、遷移0。バッチ174高速路はカタログ出力を1件も変えていないことを per-case で確定。
2. **RG-1580 P2分 476ケース**（FAB 451＋BOTH 25）：afuzz 4,770形 fresh 実走、599形で不変。提示差分23件は fix171 確定範囲の canonical 23 と ID 集合完全一致（全件 UNK 化方向）。
3. **OVER 1ケース**：`N38S-001` のみ。
4. **G5-B 捏造方向 3ケース**（cexec）：per-case 存続（DROP #1＋形C捏造KeyError 2）。
5. **KeyError SPURIOUS-OK 1ケース**：`H-setitem-q5-deldel`。
6. **RG-1622 捏造方向 1ケース**：`sys0446-popU`（asem2 世界列挙で再導出）。
7. **RG-1644 FAB 38ケース（本試行で算入確定）**：条件式隣接の捏造方向。rgadj が56件全件を再測定し、RG-1580 等の全母集合との重なり0（除外済み8件以外）を8面照合で確定。未解消。
8. **N78D-130 捏造 1ケース（本試行で新規検出・算入確定）**：dict の try 形 pop フォーク＋clear() 後の len 提示 `0`（真値 `1`）。範囲留保（家族未閉包、算入は原典1ケースのみ）つき。未解消・未登録（登録は次記録工程）。

- RG-1636（7）・RG-1637 P2分（1）・RG-1638（4）・RG-1640（8）・RG-1641（1）・RG-1642（1）はバッチ171で解消し本試行では算入しない（afuzz／F90／fix171テストで解消保持を確認）。RG-1625・H-4866 の解消保持も不変。

## §3 P3 全列挙（17項目／12,384ケース）

1. **カタログ喪失系2クラス 11,921ケース**：MISSING-ERR **11,722**／CHECK **199**。完全一致。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 逐語再実行、機械列挙 `s6-enum-r78.txt` は前試行とバイト同一（md5 01d5b7ba…）であることを統括が実測。全件列挙は本節末尾。
3. **RG-1580 P3分 123ケース**：不変。
4. **G5-B 喪失方向 2ケース**：存続。
5. **KeyError LOSS-PART 2ケース**：存続。
6. **精度喪失 55ケース**（UNDER 54＋`N38D-031`）：afuzz が cases38 fresh で55件を全件列挙・ID 照合。LOSS 系登録残存50件（RG-1644 18／1648 1／1652 17／1653 12／1649 2）との ID 重なりは0件で別母集団であることが確定した（F90 申し送りの「差分5件」は集合差としては存在せず、55件全件が登録残存とは別集合。登録正本との照合完結は次記録工程）。
7. **監視残差 22ケース**：invariants per-case 不変（MISSING-ERR 3／APPSILENT 11／WORLD-DROP 7／PARTIAL-COVER 1）。
8. **スタブ 6ケース**（annotationlib）：不変（fref2／fref3）。
9. **RG-1535 45ケース**：バイト同一、asem3 実R副確認。
10. **RG-1107 H家族 2ケース**：保持（行列 1,164/1,166、RG-1654 セルの解消保持を invariants が実測）。
11. **RG-1622 喪失方向 2ケース**：`sys0101-popU`／`tgt-del-aft-sdu-pop2`、状態不変。
12. **精度残余群 0ケース**：未確定→誤値0。
13. **RG-1644 LOSS 18ケース（本試行で算入確定）**：条件式隣接の喪失方向。未解消。
14. **RG-1648 1ケース（本試行で算入確定）**：引数側 add の設計障壁ケース `ADD-x_sca-scau-sum1`。RG-1645 の残存1件と同一ケースであり、計数は本項目へ一本化する（RG-1645 の残存は0として扱う）。未解消。
15. **RG-1650 1ケース（本試行で算入確定）**：ユーザー定義インスタンスの二項・`@=` 両形で未対応提示。未解消。
16. **RG-1652 17ケース（本試行で算入確定）**：拡張列挙残存（isub 系＋scw 系、記録173改訂後の17件）。全件 LOSS 存続を rgadj が実測。未解消。
17. **RG-1653 12ケース（本試行で算入確定）**：担体消費者の喪失。全件 LOSS 存続。未解消。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `s6-enum-r78.txt` で、前試行の `s6-enum-r77.txt` とバイト同一であることを統括が実測した。ID 重複0）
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

### ゲート（gate、再起動後に再開ランナーで完走。両TZ全件実測）

- 全スイート：**973ファイル／16,084件／pass 16,083／fail 0／skip 1**（両TZ、最終行完全同一）。skip 1 は `adv-b4-r-data2.test.js` のみ（`~/workspace/advanced-inventory/` 不在を着手・終了時に実物確認。fail 0 が不変条件）。前試行との差分はバッチ171（テスト178件）・バッチ174（テスト41件）の追加行のみ。
- native-audit：**all_passed**（356、C# 59/59、Csharp_skipped 0、Python 217、rc=0）。precache：開始・終了とも `[]`。
- 記録系 **35/35**、fix174 **37/37**、fix171 **178/178**、fix168 **69/69**、fix165 **26/26**、fix145 **28/28**、fix144 **7/7**（両TZ）。
- タイミング抵触4件（conv-r9-xpath／fix59-py-reflevels／muse-conv-r2-pyengine／muse-conv-r6-pyengine、シャード内タイムアウト）は単独再走で全 pass（タイミング系、回帰とは呼ばない）。

### G-10（親実施・本報告書では未統合）

- G-10（実ブラウザソーク）は親工程が別途実施する。本報告書の確定時点では結果未統合であり、欠陥件数の主張はしない（統合は親工程側で行われる）。

### 基準値の実測照合（全件現行ツリーで新規実測）

| 基準項目 | 基準値 | 第77試行実測 | 担当 |
|---|---|---|---|
| カタログ欠陥総数 | 14,058 | **14,058**（64,024件、per-case差分0） | invariants |
| クラス別 | FAB 303／SPU 876／WD 958（raw 976）／MISS 11,722／CHECK 199 | **完全一致** | invariants |
| §6簇 | 155 | **155**（バイト同一） | g3456 |
| レジスタ | 46,198件／1,655グループ（次 RG-1656） | **不変**（PRG-5＝175、F67-1＝第76試行・バッチ175） | g3456／dui |
| F-02／用語集 | 30,224／339（142） | **完全一致**（到達性も両基準で不能0） | fref1 |
| テスト総数 | 16,084（973ファイル） | **16,084**（両TZ fail 0／skip 1） | gate |
| native-audit／precache | all_passed（356）／`[]` | **all_passed／`[]`**（613項目） | gate／einfra |
| 消費者台帳・行列群 | MATCH 367／UNK 43、1,164/1,166 等 | **完全一致** | invariants |
| XSEM | 814セル差分0 | **差分0**（照合先34件） | xsem |
| 直積725／拡張1,037 | ok107・FAIL0／ok197・FAIL24 | **完全一致**（捏造値0） | xprod |
| csdiag 1,428 | MA670/MRS550/MRD61/FR3/FA0/UNS144 | **完全一致** | bparser |
| TPL／複合・擬似 | 153／243・49 | **153／243・49**（キー誤り0、公式41/41） | tnmj／ablind |
| fix171／fix174家族 | A・B欠陥0、D は RG-1645 の1件のみ、fix165欠陥0 | **存続確認**（RG-1654 解消保持を含む） | afuzz |

### 第76試行との差分帰属（2経路検算）

| 項目 | 第76試行 | 第77試行 | 差分 | 帰属 |
|---|---|---|---|---|
| P1 | 0／0 | 0／0 | 0 | 変動なし |
| P2 | 12／2,641 | 8／2,658 | −4／+17 | 解消 −6/−22（1636・1637・1638・1640・1641・1642）、算入 +2/+39（RG-1644 FAB 38、N78D-130 1） |
| P3 | 20／12,448 | 17／12,384 | −3／−64 | 解消 −8/−113（1631〜1635・1636・1637・1639）、算入 +5/+49（RG-1644 LOSS 18、RG-1648 1、RG-1650 1、RG-1652 17、RG-1653 12） |
| 合計 | 32／15,089 | 25／15,042 | −7／−47 | 経路1項目別（−135＋88＝−47）と経路2合計（15,042−15,089＝−47）一致 |

- **説明の付かない差分：0件**。既存項目は全件 per-case 不変。製品変更（バッチ171＋174）の影響は、RG-1631〜1642・1646 解消、RG-1645 の2/3解消、RG-1654 解消、文字列リテラル +159（109種、tnmj 全量帰属）、g01 still 差分34件（バッチ174オフセットシフトによる近似反転、実被覆不変）、UIテスト +4（レイアウト機能 feature-settings-layout）に全量帰属済み。

### 算入外の不変確認・解消保持

- RG-1597 残余86・RG-1612 96件（喪失は LOSS-PART 62＋LOSS-STRICT 1 系、FAB 0）・RG-1570・RG-1628 精度121・RG-1651 精度代償56（記録区分）・CS0031 HOLD・BP46-E3・H09：全件不変。
- RG-1631〜1642・RG-1646・RG-1654 解消保持、RG-1625／1626／1627／1623 解消保持、RG-1620／1618／1616／1614／1610／1605／1603／1608、log 1ulp 63/63、B-07 40/40：全件保持。
- RG-1649（2件、FAB 方向）は RG-1107 保持2セルとの本質的競合のため本試行は算入しない（§5）。N89S-060 は重なり排除済みだが家族列挙未了のため算入しない。N78D-130 の家族（格子内の同型 pop(1) 1件）は算入せず、次記録工程・修正の範囲画定材料とする。

## §5 裁定事項の維持判定（1〜7、全件維持）＋ RG-1644〜1654・N89S-060・N78D-130 裁定

1. **RG-1597 残余86は未確定・算入外を維持**（bparser：11表面バイト同一、Guid 97バイト同一、境界を閉じる新規経路なし。asem1副確認）。
2. **RG-1612 は未確定・算入外を維持**（afuzz：全 summary がバイト同一、FAB 0、裁定4理由存続）。
3. **F45 観察13セルは観察を維持**（xprod：再裁定条件4件全件不発動、捏造値0）。
4. **M121-3 等価前提は維持**（g01 フィニッシャー：対15ツリー0行、拡張オラクル104件全一致、逐語プローブ9ファイル IDENTICAL）。
5. **G-01 上界 ≤720 は維持**（g01：チェックリスト実施、全ステップ exit 値確認、dropped 0。still 差分34件はバッチ174オフセットシフトによる近似反転と個別再計算で全件確定し、真の区間包含は両試行とも不変。名目 main 172／impl 272／occ 15、区分別上限は全て不変）。
6. **XSEM 814セル差分0を維持**（照合先34件、D3ピン保持をテスト側の独立確認でも裏づけ）。
7. **RG-1622 算入を維持**（asem2 世界列挙の独立再導出：3件とも真値ピン一致）。
8. **RG-1644（56件）は確定算入**：FAB 38＝P2・1項目、LOSS 18＝P3・1項目（rgadj 実測：全件存続、二重計上排除は8面照合で候補0）。
9. **RG-1645 は残存0として扱う**：残存1件 `ADD-x_sca-scau-sum1` は RG-1648 のケースと同一であり、計数は RG-1648 に一本化する（二重計上回避）。
10. **RG-1646（3件）は解消・不算入**：バッチ171の解消が保持され全件 OK（rgadj 実測）。
11. **RG-1648（1件）は P3 算入**：設計障壁ケース、LOSS 方向。
12. **RG-1649（2件）は本試行は算入外（裁定待ち継続）**：提示は FAB 方向（P2相当）だが、RG-1107 保持2セル（H家族）との本質的競合があり、バッチ171で「保持側を維持」とした判断とセットで裁定すべきもの。保持を維持する限り算入せず、実物一致へ倒す場合は保持2セルの更新と一体で次回以降に判断する。
13. **RG-1650（1件）は P3 算入**：二項・`@=` 両形の未対応提示（正直な未対応であり、方向は喪失側）。
14. **RG-1651（56件）は記録区分を維持し算入しない**：全件 UNDET 存続・真値外具体値0（rgadj 実測）。
15. **RG-1652（17件）は P3 算入**、**RG-1653（12件）は P3 算入**：いずれも全件 LOSS 存続。
16. **RG-1654 は解消・算入外を確定**：対象セルはアプリ・実 CPython とも `2 4 []` で一致（afuzz／invariants／rgadj の三経路）。
17. **N89S-060 は本試行は算入しない**：RG-1644 等との重なりは8面照合で排除できたが、家族列挙が未了のため、次記録工程で RG-1644 家族への取り込みを裁定する。
18. **N78D-130 は P2・1項目／1ケースで算入**（範囲留保つき）：機構同定・対照正確・重なり排除済みの単発確定捏造の先例（RG-1620／RG-1641／RG-1642）と同条件。家族格子で見つかった同型 pop(1) の1件と家族全体の閉包は、次記録工程での登録・家族列挙で扱い、本試行の件数には足さない。

## §6 精度残余・未確定・実施上の申し送り

- 精度喪失55件と LOSS 系登録残存50件は **ID 重なり0件の別母集団**であることが afuzz の ID 照合で確定した。F90 申し送りの「差分5件」は、55件側と50件側の単純な件数差として生じた見かけであり、集合差としての内訳は存在しない。登録正本（RG-1628／1629／1643／1651 等の記録区分グループ）との照合完結は次記録工程で行うこと。
- 記録訂正：本試行の骨格・調整ファイルに記した「前試行以降の製品変更はバッチ174のみ」は誤りで、正しくは**バッチ171＋バッチ174**（g78911 が区間実測で確定。欠陥ではなく記録上の訂正）。以後の試行では前試行の測定 HEAD から区間差分を実測して確定すること。
- tnmj の IPA 公式照合：SAMPLE 5件は公式解答 PDF への直接リンクが IPA 公開ページに無く直接照合は未実施（解説トレース＋エンジン実行の代替照合で不一致なし、templates.js はバイト同一のため内容不変）。直接照合の機会があれば次回以降に実施する。
- g01 の MUT168-2 は注入パターン自体が製品側の機構変更で消滅し、後継変異 MUT168-2u78 が KILLED（fail 9、前試行同値）で検出力保持を確認した。台帳の当該エントリの扱いは次記録工程で整理すること。
- einfra の行数注記：バッチ174第1部の engine.js は対象コミット単体 numstat で +124/−0（本体ブロックのみでは123行、残り1行は setMultiDet171 内呼出行の別 hunk）。統括は単体コミット実測（+124/−0、cmp 一致）を正とする。
- 次工程：記録工程（N78D-130 の登録と家族列挙・閉包、N89S-060 の RG-1644 家族取り込み裁定、RG-1645／1648 の計数一本化の登録反映、RG-1649 の裁定待ち明記、精度照合の完結、g01 台帳エントリ整理）→ 修正バッチ対象化の検討（RG-1644・RG-1648〜1653・N78D-130 家族、範囲は全列挙で画定）→ 集中ラウンド → 第78試行。g01 チェックリストと再開可能ランナー方式は継続。

## §7 プロンプトインジェクション検知台帳

- 検知 **0件**／従順 **0件**：全25レーンで「system-reminder」「実行禁止」「実行リスク検査失敗」等を装う文言は現れなかった。中断は全てランタイム再起動であり、停止したレーン（g01 当初レーンほか）はフィニッシャー／再開可能ランナーが同一範囲を完走させた。

## §8 角度台帳

| 角度群 | 実施レーン | 結果 |
|---|---|---|
| A 一次資料 | bparser／tnmj／fref1〜3／rdesc-a・b | 差分0、新規候補0（文字列リテラル+159は全量帰属） |
| B 盲検 | ablind | 243/243、キー誤り0、公式41/41 |
| C 実測・オラクル | asem1〜3／cexec／afuzz／rgadj／n78adj | 既存不変、新規欠陥1件（N78D-130、算入）、RG-1644〜1654 裁定確定 |
| D 構造・台帳（D-15 N/A） | dui／g3456／invariants | 不変（D-15 は二経路で N/A 再確定） |
| E 基盤・保存 | einfra／gate | 両TZ fail 0、precache `[]`、P-01 確定劣化なし |
| F 到達可能性等 | fref1〜3／rdesc-a・b | 30,224、339、F-04候補0 |
| G-01／G-02 | g01（フィニッシャー完走） | ≤720維持、台帳96 per-entry 実質差分0 |
| G-03〜G-06 | g3456 | 基準どおり（G-06 240/240 両TZ） |
| G-07〜G-09／G-11 | g78911 | 製品変更は fix171＋fix174 のみ、未申告混入0 |
| G-10 | 親実施 | 本報告書では未統合（親が別途実施・統合） |
| G-12 | rdesc-a・b | 型不一致0 |
| 統括検算 | 統括 | 2経路一致、§6バイト同一を実測 |

## §9 収束判定

- **P1＝0／P2＝8・2,658／P3＝17・12,384（合計 25項目／15,042ケース）**、かつ新規欠陥1件（N78D-130）を検出したため**非収束**。連続0件は 0回のまま。
- 差分 −7項目／−47ケースは全量帰属済み（§4）。次工程は記録工程 → 修正検討 → 集中 → 第78試行。
