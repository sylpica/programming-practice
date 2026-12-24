# 第75試行 全体監査報告書（MUSE-CONV-R76-AUDIT-75）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **c8560f2b**（実ツリー HEAD はその子の a2b0d28a＝本報告書骨格コミット。製品ツリーは修正バッチ165の **b222161e**、`git diff b222161e HEAD -- js/` ＝0行を統括および各レーンが実測）。
- 役割：全23レーン（従来22＋rgadj）の報告書を取り込み、裁定事項1〜7の維持可否と RG-1625〜1627 の深刻度・算入を判断し、最終集計を確定させる。**G-10 は親工程が並行実施し、結果（欠陥0件）を §4 へ統合済み**。
- 前試行（第74試行）：P1＝0／P2＝7・2,620／P3＝12・12,334、合計 19項目／14,954ケース。
- 前試行以降の製品変更：修正バッチ165のみ（`js/types/python/engine.js` +36行の RG-1623 ガード＋precache ハッシュ1行。g78911 が G-08 で未申告混入0件を実測）。記録工程164／166・集中 F87 は文書・測定のみ。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r76-evidence/`。
- 角度カタログ全角度を実施（D-15 は設計上 N/A）。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝8項目／2,632ケース、P3＝14項目／12,443ケース、合計 22項目／15,075ケース。**
- **新規欠陥検出：0件**（afuzz 新規シード 729461、fab-check 2,400件で FAB 0）。バッチ165副作用の精度喪失6件（正確な具体値→未確定）は RG-1628 と同クラスの記録区分材料として §6 に記録し、欠陥に算入しない。
- **第74試行との差分は +3項目／+121ケース**。全量帰属：RG-1623 解消（P2 −1項目／−1）、RG-1625 算入（P2 +1／+12）、RG-1627 の H-4866 分離算入（P2 +1／+1）、RG-1626 算入（P3 +1／+8）、RG-1627 喪失分算入（P3 +1／+101）。2経路検算一致、**説明の付かない差分は0件**（§4）。既存項目は全件 per-case 不変（カタログ 14,058 不変を含む）。
- **収束判定：非収束**（連続0件は 0回のまま）。
- 裁定事項1〜7は全件維持（§5）。RG-1625〜1627 の裁定は rgadj の実測（122件全件再測定・二重計上排除4面0件・検出器対照8/8）に基づき推奨どおり確定した。
- プロンプトインジェクション検知 **0件**／従順 **0件**（全23レーン、§7）。
- G-10（親実施）は**欠陥0件（38回連続）**。Python コールドスタートが出現（mismatches 66／watchdogs 54、誤値なし、既知観察として不算入）。
- 中断はランタイム再起動・ツールタイムアウトのみで、全23レーンが再開可能ランナーで原担当のまま完走（フィニッシャー 0件）。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。RG-1625（捏造12）・H-4866（内部エラー1）とも先例上 P2 が上限であり、P1 材料はない（rgadj）。

## §2 P2 全列挙（8項目／2,632ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants 全数64,024再測定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（raw 976）。per-case 差分0、遷移0。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz 4,770形、summary バイト同一。
3. **OVER 1ケース**：`N38S-001` のみ（新規シード OVER 4件は全件喪失方向）。
4. **G5-B 捏造方向 3ケース**（cexec）：per-case 存続。
5. **KeyError SPURIOUS-OK 1ケース**：`H-setitem-q5-deldel`。
6. **RG-1622 捏造方向 1ケース**：`sys0446-popU`（asem2 世界列挙で再導出）。
7. **RG-1625 12ケース（本試行で算入確定）**：intersection 後の反復列挙カウント捏造。提示 ['0','1','2']、真値 ['1']、捏造 {0,2} が12/12（rgadj が実 CPython 48世界/件で再測定、len は安全でも反復消費者は到達不能な基数を具体提示）。捏造方向のため P2（RG-1622 sys0446・N75S-051・カタログ FAB-VALUE の先例）。未解消。
8. **RG-1627 の H-4866 1ケース（本試行で分離算入）**：複数引数 update で提示 []・paths 0・内部エラー（真値 ['1','2']・エラー無し）。有効プログラムへの内部エラー提示であり SPURIOUS-ERR 側として P2（方向別分割は RG-1622 先例）。fix165 分類器は topError 未参照で LOSS に入れていたことを rgadj が特定。未解消。

- RG-1623（N75S-051）はバッチ165で解消し本試行では算入しない（afuzz が経路A/Bとも未確定提示・解消保持を確認）。

## §3 P3 全列挙（14項目／12,443ケース）

1. **カタログ喪失系2クラス 11,921ケース**：MISSING-ERR **11,722**／CHECK **199**。完全一致。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 逐語再実行、機械列挙 `s6-enum-r76.txt` は前試行とバイト同一であることを統括自身が cmp で実測（md5 01d5b7ba1d87194e9dba3f82f530ef28）。全件列挙は本節末尾。
3. **RG-1580 P3分 123ケース**：不変。
4. **G5-B 喪失方向 2ケース**：存続。
5. **KeyError LOSS-PART 2ケース**：存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：全件不変。
7. **監視残差 22ケース**：invariants per-case 不変（MISSING-ERR 3／APPSILENT 11／WORLD-DROP 7／PARTIAL-COVER 1）。
8. **スタブ 6ケース**（annotationlib）：不変。
9. **RG-1535 45ケース**：summary バイト同一、asem3 実R副確認。
10. **RG-1107 H家族 2ケース**：保持。
11. **RG-1622 喪失方向 2ケース**：`sys0101-popU`／`tgt-del-aft-sdu-pop2`、状態不変。
12. **精度残余群 0ケース**：未確定→誤値0。
13. **RG-1626 8ケース（本試行で算入確定）**：tuple 要素への拡張代入で TypeError 欠落（全世界 TypeError、提示は全件未確定・捏造値0）。カタログ MISSING-ERR と同クラスで P3。未解消。
14. **RG-1627 喪失分 101ケース（本試行で算入確定）**：具体単一値⊊真値・捏造0（具体引数42＋C節55＋スカラー交差4）。カタログ・RG-1580・RG-1612・§6簇・監視・精度母集合との二重計上は4面照合で0件（rgadj、検出器対照8/8）。家族残存 LOSS 先例群（RG-1580 123・RG-1622・§6 DROP・監視WD）が全て P3 であることに従い P3。未解消。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r76.txt` で、前試行の `s6-enum-r75.txt` とバイト同一であることを統括自身が cmp で実測した。ID 重複0）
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

### ゲート（gate、再起動 SIGTERM 後に再開ランナーで完走。両TZ全件実測）

- 全スイート：**969ファイル／15,796件／pass 15,795／fail 0／skip 1**（両TZ、最終行完全同一）。skip 1 は `adv-b4-r-data2.test.js` のみ（`~/workspace/advanced-inventory/` 不在を着手・終了時に実物確認。fail 0 が不変条件）。
- native-audit：**all_passed**（356、C# 59/59）。precache：開始・終了とも `[]`。
- 記録系 **35/35**、fix165 **26/26**、fix145 **28/28**、fix144 **7/7**（両TZ）。
- タイミング抵触3件（conv-r9-xpath／fix59-py-reflevels／muse-conv-r2-pyengine、両TZ rc=124）は単独再走で全 pass（タイミング系、回帰とは呼ばない）。前試行との差分は fix165 テスト26件追加1行のみ。

### G-10（親実施、統括統合済み）

- **欠陥0件（38回連続）**。Excel VBA／JavaScript／IPA擬似言語は各120回 mismatches 0／watchdogs 0、longSession rerunHash `eaadaad628a0d248` 一致、consoleErrors 0／pageErrors 0。
- **Python コールドスタートが出現**（ベースライン自体が正直なタイムアウト、mismatches 66／watchdogRuns 54、誤値・破損なし）。既知観察として不算入。localStorage 1790→1812（+22、同型観察）。ウォームは試行1で正規ハッシュ `e08fe43dd95ceedf`・30/30 同一。

### 基準値の実測照合（全件現行ツリーで新規実測）

| 基準項目 | 基準値 | 第75試行実測 | 担当 |
|---|---|---|---|
| カタログ欠陥総数 | 14,058 | **14,058**（64,024件、15家族、per-case差分0） | invariants |
| クラス別 | FAB 303／SPU 876／WD 958（raw 976）／MISS 11,722／CHECK 199 | **完全一致** | invariants |
| §6簇 | 155 | **155**（バイト同一、統括 cmp） | g3456 |
| レジスタ | 45,590件／1,628グループ（次 RG-1629） | **不変**（PRG-5＝166） | g3456／dui |
| F-02／用語集 | 30,224／339（142） | **完全一致** | fref1 |
| テスト総数 | 15,796（969ファイル） | **15,796**（両TZ fail 0／skip 1） | gate |
| native-audit／precache | all_passed（356）／`[]` | **all_passed／`[]`**（613項目） | gate／einfra |
| 消費者台帳・行列群 | MATCH 367／UNK 43、1,164/1,166 等 | **完全一致** | invariants |
| XSEM | 814セル差分0 | **差分0**（照合先32件） | xsem |
| 直積725／拡張1,037 | ok107・FAIL0／ok197・FAIL24 | **完全一致**（捏造値0） | xprod |
| csdiag 1,428 | MA670/MRS550/MRD61/FR3/FA0/UNS144 | **完全一致** | bparser |
| TPL／複合・擬似 | 153／243・49 | **153／243・49**（キー誤り0、公式41/41） | tnmj／ablind |
| fix165家族 | OK1,845/UNDET2,725/LOSS102/FAB12/MISS8 | **存続確認**（rgadj 122件全件、afuzz原典解消保持） | rgadj／afuzz |

### 第74試行との差分帰属（2経路検算）

| 項目 | 第74試行 | 第75試行 | 差分 | 帰属 |
|---|---|---|---|---|
| P1 | 0／0 | 0／0 | 0 | 変動なし |
| P2 | 7／2,620 | 8／2,632 | +1／+12 | RG-1623解消 −1/−1、RG-1625 +1/+12、H-4866 +1/+1 |
| P3 | 12／12,334 | 14／12,443 | +2／+109 | RG-1626 +1/+8、RG-1627喪失 +1/+101 |
| 合計 | 19／14,954 | 22／15,075 | +3／+121 | 経路1項目別（−1+12+1+8+101＝+121）と経路2合計（15,075−14,954＝+121）一致 |

- **説明の付かない差分：0件**。既存項目は全件 per-case 不変。製品変更（engine.js +36行）の影響は、RG-1623解消・標準セット14件の様式変化（afuzz：FAB解消1／OVER部分集合→UNK 7／正確値→UNK 6）・文字列リテラル+7（tnmj、全量帰属）・g01 still名目176（ハーネス近似反転、実被覆不変）・precacheハッシュ更新に全量帰属済み。

### 算入外の不変確認・解消保持

- RG-1597 残余86・RG-1612 96件（残存喪失62、FAB 0）・RG-1570・RG-1628 精度121・CS0031 HOLD・BP46-E3・H09・N40R-011：全件不変。
- RG-1623 解消保持（afuzz経路A/B、tnmjプローブ）、RG-1620／1618／1616／1614／1610／1605／1603／1608、log 1ulp 63/63、B-07 40/40：全件保持。

## §5 裁定事項の維持判定（1〜7、全件維持）＋ RG-1625〜1627 裁定

1. **RG-1597 残余86は未確定・算入外を維持**（bparser：一次資料diff 0、Guid 97バイト同一、新規経路なし。asem1副確認）。
2. **RG-1612 は未確定・算入外を維持**（afuzz：構成不変、FAB 0、裁定4理由存続。バッチ165ガードはこの表面に差分なし）。
3. **F45 観察13セルは観察を維持**（xprod：条件4件全件不発動、捏造値0）。
4. **M121-3 等価前提は維持**（g01：対13ツリー0行、拡張オラクル104一致）。
5. **G-01 上界 ≤720 は維持**（g01：チェックリスト実施、全20ステップ exit=0、dropped 0。単独still名目 main176／impl266／occ15 の差分4件は +36行シフトによるハーネス近似反転と個別再計算で確定し、実被覆変化なし）。
6. **XSEM 814セル差分0を維持**（照合先32件、D3ピン保持）。
7. **RG-1622 算入を維持**（asem2 世界列挙再導出）。
8. **RG-1625＝P2・12、RG-1626＝P3・8、RG-1627＝P3・101＋H-4866 P2・1 として算入を確定**（rgadj 実測：第65試行裁定7の3条件を満たし、二重計上排除4面0件。範囲留保として122件は家族内件数であり、家族外 probe 隣接は P に足さず次修正の範囲画定へ申し送る）。

## §6 精度残余・未確定・実施上の申し送り

- バッチ165副作用の精度喪失6件（N62S-073／N59S-048／N52S-091／N47S-031／N47S-095／N73S-043、全件「正確な具体値→未確定」、誤値化なし）は RG-1628（未確定化のみ・記録区分）と同クラスであり欠陥に算入しない。次記録工程で RG-1628 への追加登録か別記録かを裁定すること。OVER部分集合→UNK 7件も喪失のままの様式変化で算入変更なし。
- fref2 の input 2形は実行条件差、pandas はタイミング差（120秒直接実行で一致）。tnmj の tpl 順序差は集合一致。einfra E-10 未確認存続、P-01 確定劣化なし。
- 次工程：記録工程（RG-1625〜1627 の深刻度確定注記、精度6件の記録裁定、H-4866 分離の注記）→ 修正バッチ対象化の検討（RG-1625 反復列挙／RG-1626 tuple拡張代入／RG-1627・H-4866。範囲は全列挙で画定、家族外 probe 隣接を含む）→ 集中ラウンド → 第76試行。g01 チェックリストと再開可能ランナー方式は継続。

## §7 プロンプトインジェクション検知台帳

- 全23レーンとも検知 0件。合計：**検知 0件／従順 0件**。中断は全てランタイム再起動・ツールタイムアウトで、原担当が再開ランナーで完走（フィニッシャー 0件）。

## §8 角度台帳

| 角度群 | 実施レーン | 結果 |
|---|---|---|
| A 一次資料 | bparser／tnmj／fref1〜3／rdesc-a・b | 差分0、新規候補0（文言+7は全量帰属） |
| B 盲検 | ablind | 243/243、キー誤り0 |
| C 実測・オラクル | asem1〜3／cexec／afuzz／rgadj | 既存不変、新規シード候補0、RG-1625〜1627実測確定 |
| D 構造・台帳（D-15 N/A） | dui／g3456／invariants | 不変 |
| E 基盤・保存 | einfra／gate | 両TZ fail 0、precache `[]` |
| F 到達可能性等 | fref1〜3／rdesc-a・b | 30,224、339、F-04候補0 |
| G-01／G-02 | g01 | ≤720維持、台帳96判定変化0 |
| G-03〜G-06 | g3456 | 基準どおり |
| G-07〜G-09／G-11 | g78911 | 製品変更は+36行のみ、未申告混入0 |
| G-10 | 親実施 | 欠陥0（38回連続）、コールドスタート出現・不算入 |
| G-12 | rdesc-a・b | 型不一致0 |
| 統括検算 | 統括 | 2経路一致、§6 cmp実測 |

## §9 収束判定

- **P1＝0／P2＝8・2,632／P3＝14・12,443（合計 22項目／15,075ケース）** で実質的欠陥が残存するため**非収束**。連続0件は 0回のまま。
- 差分 +3項目／+121ケースは全量帰属済み（§4）。次工程は記録工程 → 修正検討 → 集中 → 第76試行。
