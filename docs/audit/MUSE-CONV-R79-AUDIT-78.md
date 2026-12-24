# 第78試行 全体監査報告書（MUSE-CONV-R79-AUDIT-78）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **31a80e1e**（記録工程179確定。製品ツリーは修正バッチ177の **06a62d62**、`git diff 06a62d62 HEAD -- js/` ＝0行を統括が実測。実 HEAD 7f8453d1 は本報告書骨格のみで js 差分0）。
- 役割：全25レーン＋裁定専任2レーン（r79adj／n1660）＋新規候補専任1レーン（n79adj）＋フィニッシャー3件（g01／g3456／g78911）の報告書を取り込み、裁定事項の維持可否と RG-1660（65件）・RG-1659（5件）・RG-1580 の EXACT→BOTH 7件の深刻度・算入を判断し、最終集計を確定させた。**G-10（実ブラウザソーク）は親工程が別途実施する**ため本試行のレーン対象外であり、本報告書の確定時点では未統合（親の結果は別途統合される）。
- 前試行（第77試行）：P1＝0／P2＝8・2,658／P3＝17・12,384、合計 25項目／15,042ケース。
- 前試行以降の製品変更：**修正バッチ177のみ**（RG-1656／1652／1653／1650 の解消、RG-1648 の副次解消。テスト +3ファイル／+132件）。記録工程178／179・集中 F91 は文書・測定のみで製品混入0（g78911／einfra が区間差分で確定）。
- 前試行以降の登録変更：記録178（RG-1657 実施記録32件、RG-1658 精度代償8件＝記録区分、RG-1659 残存境界5件、RG-1652 帰属訂正、RG-1648 副次解消の状態更新）、記録179（RG-1660 別経路 LOSS 65件を新規登録、RG-1580 遷移注記、RG-1643 照合完結）。記録176では RG-1644 が N89S-060 取り込みで 57件（FAB 38／LOSS 19）に改訂済み。レジスタ 46,310件／1,660グループ（次空き RG-1661）。ピン PRG-5＝179、F67-1＝第77試行・バッチ179。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r79-evidence/`。
- 角度カタログ全角度を実施（D-15 は設計上 N/A、G-10 は親工程実施のため本報告書未統合）。

## §0 判定（結論先行）

- **P1＝0項目／0ケース、P2＝8項目／2,658ケース、P3＝15項目／12,418ケース、合計 23項目／15,076ケース。非収束**（オール0ではないため、全体監査2回連続0件の連続記録は開始されないまま＝継続0）。
- **新規欠陥1件を確定**：**N79D-001**（copy.copy 後の元 dict clear() がコピー側の len を具体値「0」に捏造。修正バッチ177の RG-1656 是正コミット 663a1599 の回帰。xprod が検出し、n79adj が逐語再現2経路＋アブレーションで帰属を確定）。P2・原典1ケースを算入（家族9セル列挙済み・未閉包のため原典のみ算入、範囲留保つき）。
- 修正バッチ177の解消は全件保持を確認：RG-1656／RG-1650／RG-1652／RG-1653 の登録対象は全解消・残存0、RG-1648 は副次解消（D 52 家族の欠陥1→0転換を invariants が実測）。
- 裁定：**RG-1660 は P3・1項目・65ケースで算入確定**（家族は未閉包。列挙外隣接形の新規334件は算入せず記録工程へ登録・裁定を申し送る）。**RG-1659 は NI dunder 3件のみ P3・1項目・3ケースで算入確定**、組込み例外2件は算入外。**RG-1580 の EXACT→BOTH 7件は算入外**（状態更新注記のみ）。RG-1649 のセット裁定（保持維持の間は算入しない）は今試行も維持。継続裁定1〜7は全件維持。
- 全ゲート合格：全スイート両TZ 976ファイル／16,216件・fail 0・skip 1（配置条件、§4）、native-audit all_passed（356）、precache `[]`、記録系 35/35 両TZ。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。N79D-001・RG-1644 の捏造方向とも先例上 P2 が上限であり、P1 材料はない（n79adj／rgadj）。

## §2 P2 全列挙（8項目／2,658ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants 全数64,024形再測定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（raw 976）。クラス件数は1件も動いていない。per-case 差分261件は全件 clear を含むケースで、全て改善方向（UNDET→OK 233／PARTIAL-UNDET→OK 8／副次ラベル変化4／表示形のみ16）＝バッチ177帰属、新規の clean→defect 遷移0。
2. **RG-1580 P2分 476ケース**（FAB 435＋BOTH 41）：afuzz が全4,770形を fresh 実走し、599形の ID 集合不変・存続を確認。内訳は記録179注記の遷移23件（599形内 FAB→BOTH 16件）により第77試行の FAB 451＋BOTH 25 から変化したが、合計476は不変。
3. **OVER 1ケース**：`N38S-001` のみ（cexec が逐語再実行で存続確認）。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1＋形C の捏造 KeyError 2件、per-case 存続。
5. **KeyError SPURIOUS-OK 1ケース**：`H-setitem-q5-deldel`（存続）。
6. **RG-1622 捏造方向 1ケース**：`sys0446-popU`（asem2 が世界列挙で真値を独立再導出し存続確定）。
7. **RG-1644 FAB 38ケース**：条件式隣接の捏造方向。rgadj が57件全件を現行ツリーで再測定し、全母集合との重なり0を8面照合で再確認。未解消。
8. **N79D-001 捏造 1ケース（本試行で新規検出・算入確定）**：`d={x:'a',u:'b',5:'c'}; d2=copy.copy(d); d.clear(); print(len(d2))` で提示が具体値「0」（実 CPython 真値は {2,3}、「0」になる世界なし）。xprod が拡張直積で UNK→FAIL として検出、n79adj が前提を共有しない2経路（実実行738回＋18世界解析列挙）で逐語再現し、663a1599 ハンクの逆適用で捏造が消滅し RG-1656 捏造が再発すること（アブレーション）をもって同一ハンク帰属を確定。家族は copy.copy／deepcopy／逆方向 × clear × {len, len(keys), sorted表示} の9セルを列挙済みだが未閉包のため、算入は原典1ケースのみ（N78D-130 先例）。未解消・未登録（登録は次記録工程、帰属コミット 663a1599 を明記）。

- RG-1656（N78D-130、2件）はバッチ177で解消し本試行では算入しない（afuzz／invariants／n79adj が格子72件・格子外183件とも FAB 0 で解消保持を実測）。

## §3 P3 全列挙（15項目／12,418ケース）

1. **カタログ喪失系2クラス 11,921ケース**：MISSING-ERR **11,722**／CHECK **199**。クラス件数不変（invariants）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し、機械列挙 `s6-enum-r79.txt` は前試行とバイト同一（md5 01d5b7ba1d87194e9dba3f82f530ef28）であることを統括も実測。全件列挙は本節末尾。
3. **RG-1580 P3分 123ケース**：LOSS 123、不変（afuzz）。
4. **G5-B 喪失方向 2ケース**：存続（cexec）。
5. **KeyError LOSS-PART 2ケース**：存続（cexec、808集合／2,690集合とも分類は前試行とバイト同一）。
6. **精度喪失 51ケース**（UNDER 50＋`N38D-031`）：第77試行の55件から4件解消（`N38D-011`／`N38D-048`／`N38D-147`／`N38D-148`、全件 dict clear() 後の len 形＝バッチ177の RG-1656 是正表面、afuzz が app＝oracle 完全一致を確認）。LOSS 系登録残存（RG-1644 19／RG-1649 2／RG-1660 65、RG-1648／1652／1653 は0）との ID 重なり0＝別母集団を維持。
7. **監視残差 22ケース**：invariants が per-case 存続を確認（APP-ERR 0／MISSING-ERR 3／APPSILENT 11／WORLD-DROP 7／PARTIAL-COVER 1）。
8. **スタブ 6ケース**（annotationlib のみ）：存続（fref2）。
9. **RG-1535 45ケース**：per-case バイト同一で状態変化0（asem3）。件数表記の差異については §6 に申し送りを明記（実体は不変）。
10. **RG-1107 H家族 2ケース**：保持（行列 1,164/1,166、乖離は保持2セルのみ）。
11. **RG-1622 喪失方向 2ケース**：`sys0101-popU`／`tgt-del-aft-sdu-pop2`、asem2 が真値ピン一致で存続確定。
12. **精度残余群 0ケース**：未確定→誤値0。
13. **RG-1644 LOSS 19ケース**：第77試行の18件に、記録176で取り込まれた N89S-060（提示 `2`／真 `1,2` の LOSS）を加えた19件。rgadj が全件存続を実測。未解消。
14. **RG-1660 65ケース（本試行で算入確定）**：別経路 LOSS（cpop 38／`&` 14／`^` 9／破壊形4）。n1660 が自作ランナー＋自作オラクル＋新規分類器の独立経路で全件 LOSS 存続・捏造値0・全登録コーパスとの重なり0を確定。深刻度は RG-1652／1653 の先例（全件 LOSS は P3）に従い P3。家族未閉包（§5・§6）。
15. **RG-1659 NI dunder 3ケース（本試行で算入確定）**：`ni-matmul`／`ni-rmatmul`／`ni-matmul-inst-right`。アプリは全件「未対応」提示、実 CPython は全件 TypeError。RG-1650 先例（未対応提示でも真値が TypeError のものは P3 算入）に倣い P3・3ケースを算入（r79adj 提案を採用）。組込み例外2件は算入外（§5）。

- RG-1648（1）・RG-1650（1）・RG-1652（17）・RG-1653（12）はバッチ177で解消し本試行では算入しない（afuzz／rgadj／invariants が解消保持を実測。RG-1652／1653 は登録全件が LOSS 0＝UNDET/OK 化、RG-1650 は TypeError 提示保持、RG-1648 は D 52 家族で欠陥1→0転換）。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `s6-enum-r79.txt` で、前試行の `s6-enum-r78.txt` とバイト同一であることを統括が実測した。ID 重複0）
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

### ゲート（gate、両TZ完全一致）
- 全スイート：UTC＝Asia/Tokyo＝**976ファイル／16,216件／pass 16,215／fail 0／skip 1／rc非0 0件**。skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件 `~/workspace/advanced-inventory/` は着手時・終了時とも実物不在を確認済み（配置条件依存の skip であり、fail 0 が不変条件）。
- native-audit：**all_passed true／checks 356**（C# 59/59・skipped 0、Python 217、rc=0）。precache：開始・終了両時点で `[]`・rc=0。記録系5ファイル：両TZ **35/35・fail 0**（g3456 の G-06 でも独立に 35/35 を実測）。
- 保持サブセット両TZ・全て fail 0：fix177 132／fix174 37／fix171 178／fix168 69／fix165 26／fix145 28／fix144 7。
- 前試行（973／16,084）との +3ファイル／+132件は fix177 新規テスト3ファイル（26+60+46=132）への全量帰属を gate が実証。タイミング抵触（fix59 timeout、native-audit 初回 timeout）は再走で全 pass し、ベース対照つきで回帰ではないことを切り分け済み。

### G-10（実ブラウザソーク）
- **本試行ではレーン対象外（親工程が別途実施）。本報告書の確定時点では未統合**であり、親の結果は別途統合される。第77試行までの実績（第38〜77試行で毎回欠陥0）は本試行の判定材料に含めていない。

### 基準値照合（全て現行ツリー実測、測定 HEAD 31a80e1e）
- テスト総数 16,216件／976ファイル（両TZ fail 0）。F-02 合計 **30,224**（supported 11,887／unsupported 18,105／unverified 232、例あり 25,742／例なし 4,482、2手法一致・全 JSON が前試行と同一）。用語集 **339**（基礎ピン142、全17種 base 合計150）。LV-01 格納表は再生成物とバイト同一。
- カタログ欠陥 **14,058**（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 958（primary 976）／MISSING-ERR 11,722／CHECK 199）。クラス件数は不変、per-case 差分261件は全件バッチ177（clear 系）の改善で帰属済み。
- §6簇 **155**（バイト同一、統括実測）。レジスタ **46,310件／1,660グループ**（次空き RG-1661、g3456 が実測）。ピン PRG-5＝179、F67-1＝第77試行・バッチ179。
- 行列：RG-1107 **1,164/1,166**（乖離は保持 H 家族2セルのみ）、RG-1108 pop **194/194**、walk **505/505**、伝播 **50/50**。消費者台帳112行は DIFF 0（接続108／部分4：EQ-10、TR-04、MU-07、MU-08）。XSEM 814セル差分0。csdiag 1,428形は基準と完全一致（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNS 144）。
- 直積：変異無効化725セルは ok **116**／UNK 609／FAIL 0（第77試行 ok 107 から +9、全件 lit|clear 系の UNK→OK 改善＝RG-1656 是正帰属）。拡張1,037セルは ok **226**／UNK 678／errOnly 108／FAIL **25**（第77試行 ok 197／FAIL 24。差分31件＝clear 系 UNK→OK 29＋行内変化1＋新規 FAIL 1件。新規 FAIL 1件が N79D-001）。
- expected 照合面429件：一致427／実行条件差2／構造的不整合0（fref2。2件の input() は stdin=/dev/null 下では EOFError 機構で現れるが、件数・対象・分類は同一で、パイプ／PTY 供給では expected 完全一致を検証済み＝実行条件差であって欠陥ではない）。override 17型59件、null 値1件、スタブ説明6件は不変。
- テンプレート：基本153／複合243／擬似49、全て前試行とバイト同一。IPA公式照合41件は直接36＋代替5で不一致0。ブラインド解き直し（ablind、複合243件）は不一致0。G-12 型検査7,100件は型不一致0（rdesc-a／rdesc-b）。
- レイアウト再検証（dui）：**32/32 PASS**（F91 と全件一致、バッチ177起因の回帰なし）。D-15 は二経路で設計上 N/A を再確定。基本操作でコンソール／ページエラー0。
- 区間差分（g78911／einfra）：第77試行測定点→本試行の製品変更は修正バッチ177のみ（engine.js +71/−6、precache ハッシュ1行）。記録178／179・F90／F91・第77試行報告の各コミットは文書＋文書ピン留めテストのみで製品 js 0件、未申告混入0。G-08 のハンク意図照合では意図外ハンク0、文字列リテラル純増14出現／12種は全件帰属確定。
- G-01 上界 **≤720 を維持**（g01：still 差分7件は全件バッチ177のオフセットシフトによるヒューリスティック反転と確定、真の区間包含は両試行とも不変）。変異台帳96エントリは前試行と per-entry 差分0、fix177 新規機構への変異5件は全て KILLED、MUT168-2u79 は KILLED（fail 9）。SURVIVED 4件（taint／poss／relay はピンなし、cwcopy のみピンあり）は従来どおり。
- 性能 P-01（einfra）：ベース対照で製品由来の確定劣化なし。

### 差分帰属（第77試行 25項目／15,042ケース → 本試行 23項目／15,076ケース）
- 項目 −2／ケース +34 は全量帰属済み：
  - 解消による減：RG-1656（P2 −1項目／−1ケース）、RG-1650（P3 −1／−1）、RG-1652（P3 −1／−17）、RG-1653（P3 −1／−12）、RG-1648（P3 −1／−1）、精度喪失の4件解消（P3 −4ケース、項目不変）。計 −5項目／−36ケース。
  - 新規算入による増：RG-1660（P3 +1項目／+65ケース）、RG-1659 NI（P3 +1／+3）、N79D-001（P2 +1／+1）、RG-1644 LOSS への N89S-060 取り込み（P3 +1ケース、項目不変）。計 +3項目／+70ケース。
  - 検算：25 − 5 + 3 ＝ 23項目、15,042 − 36 + 70 ＝ 15,076ケース。P2 は 8 − 1 + 1 ＝ 8項目／2,658 − 1 + 1 ＝ 2,658ケース、P3 は 17 − 4 + 2 ＝ 15項目／12,384 − 35 + 69 ＝ 12,418ケース（2経路で一致）。

## §5 裁定事項の維持判定 ＋ RG-1660・RG-1659・RG-1580 EXACT→BOTH 7件 裁定

### 継続裁定1〜7（全件維持）
1. **RG-1597（Guid.NewGuid 残余86形）：未確定・算入外を維持**（asem1：11表面・Guid 97件とも第77試行出力とバイト同一、確定に転じる材料なし）。
2. **RG-1612（96件）：未確定・算入外を維持**（afuzz：全 summary が前試行とバイト同一、FAB 0、格子未閉）。
3. **F45 観察13セル：観察維持（再算入しない）**（xprod：13セル自体は不変、再裁定条件4件は全件不発動。N79D-001 の具体値誤りは13セル外の別件として切り分け、再算入根拠にしていない）。
4. **M121-3 等価変異：前提存続のみ確認、維持**（g01：c-family.js 差分0、拡張オラクル104件全一致、逐語プローブ9件 IDENTICAL）。
5. **G-01 上界 ≤720：維持**（g01、§4）。
6. **XSEM 814セル差分0：維持**（xsem：照合先35件全て差分0、破壊注入チェック PASS）。
7. **RG-1622（3件）：算入維持**（asem2：真値ピンを世界列挙で独立再導出し3件とも存続確定。P2・1＋P3・2の内訳不変）。

### 本試行の新規裁定
8. **RG-1660（65件）：P3・1項目・65ケースで算入確定**（n1660 の提案を採用。根拠：全件 LOSS・捏造0、RG-1652／1653 の P3 算入先例、3経路の重なり再検証で全登録コーパスと重なり0）。**家族は未閉包**：列挙外隣接形プローブで新規334件（LOSS 329＋FAB+LOSS 5）を実測したが、RG-1660 の登録範囲外の新規表面のため本試行では算入せず、記録工程へ別グループとしての登録と算入裁定を申し送る（FAB 5件は RG-1622／RG-1644 先例により方向別分割が必要。65件のみを対象とする修正範囲画定は不完全になる旨も併せて申し送る）。
9. **RG-1659（5件）：NI dunder 3件のみ P3・1項目・3ケースで算入確定**（r79adj の提案を採用。RG-1650 先例と整合）。**組込み例外2件（builtin-exc／builtin-exc-inst）は算入外**：2件のプログラム本文は逐語同一（実プログラムは1形のみの重複登録）で、機構表面も `@` ではなく組込み例外値の構築であるため、観察注記に留める。登録記述の重複は記録工程で整理を申し送る。
10. **RG-1580 の EXACT→BOTH 7件：算入外**（r79adj の提案を採用。7件は599形の外側にあり、現行提示は全件「実行時に決まる：値」の単独提示で誤値化0件。RG-1651 の EXACT→未確定15件＝記録区分という先例と同型）。記録179の現行扱い（RG-1580 への状態更新注記のみ）を維持する。
11. **RG-1649（2件）：セット裁定を維持**（保持ピン RG-1107 の保持側提示が製品挙動として維持されており、RG-1649 の提示と同一であることを rgadj が実測。「保持を維持する限り算入しない」という第77試行のセット裁定は今試行も成立）。
12. **N79D-001：P2・原典1ケースで算入確定**（§2 項目8）。家族9セルは列挙済みだが未閉包のため家族総数は算入しない。登録時は新規グループとし、帰属コミット 663a1599 を明記すること。修正にあたっては、663a1599 の単純な巻き戻しが RG-1656 捏造を再発させることがアブレーションで確定しているため、コピー伝播だけを断つ形の是正が必要（申し送り §6）。
13. **n79adj の別表面2件：本試行では算入せず、候補として申し送る**。(a) lit×clear×{get, in} 6セル、(b) seti 構築×copy.copy（無変更でもコピーが空提示）5〜15セル。いずれもバッチ177以前から存続する FAB で帰属はバッチ177ではない。家族閉包と登録・裁定は記録工程以降で行う。

## §6 精度残余・未確定・実施上の申し送り

- **記録工程への申し送り（登録・記述整理）**：
  - N79D-001 の新規登録（RG-1661 以降、帰属コミット 663a1599 と家族9セル＋未閉包の範囲留保を明記）。修正バッチでは RG-1656 の解消保持とコピー伝播の遮断を両立させること（巻き戻し不可はアブレーション確定）。
  - RG-1660 家族334件（LOSS 329＋FAB+LOSS 5）の別グループ登録と算入裁定。FAB 5件は方向別分割。
  - n79adj 別表面 (a) 6セル／(b) 5〜15セルの登録と家族閉包。
  - RG-1659 の組込み例外2件の登録記述の重複整理（実プログラム1形）。
  - 精度喪失センサスの確定総数の更新（55→51、解消4件の ID 明記）。
  - **RG-1535 の件数表記の照合**：asem3 の実測では存続不一致は 570件中44件＋direct 2件＝46件で前試行の内訳と一致するが、登録表記の「45」と一致する切り分けは実測から得られなかった。実体（per-case バイト同一）は不変であり、本報告書では登録表記の45をそのまま用いた。件数を黙って変更せず、記録工程で表記と切り分け定義を照合すること。
  - **cast 文脈 DIFF「62形」の数え方定義の照合**：tnmj が自然な定義で再現できず、実測は a3350 -cast 文脈 DIFF 186形／csdiag cast 含有 DIFF 5形／csdiag DIFF 総数 61形だった。基礎 TSV は前試行とバイト同一で実体は不変。記録工程で「62」の定義を確定し記述を是正すること（製品欠陥ではない）。
- **未確定・保持（従来どおり、捏造方向へ寄せない）**：RG-1597、RG-1612、RG-1649（セット裁定）、RG-1107 H 家族2セル、XSEM D3 ピンモデル、R-MATCHARG 18、formatC NA 7セル、擬似保持3形、スタブ6、リテラル境界2形、APP-UNSUPPORTED 152形、cast 文脈 DIFF 群（実体不変）、UC 系残余群。WDL and/or/if 厳密性、isFloat('NaN'/'Infinity')、実 Windows 測定待ち項目も従来どおり。
- **精度残余**：精度喪失の確定総数は51件（§3 項目6）。RG-1628 の121／RG-1629 の6／RG-1643 の52／RG-1651 の56／RG-1658 の8 は記録区分で欠陥ではない。RG-1570（カタログ内21形＋外1形＝22）も記録カテゴリ。
- **SURVIVED 変異4件**（taint／poss／relay はピンなし、cwcopy のみピンあり）は従来どおり任意申し送り。
- **G-10 の統合**：親工程の実施結果を本報告書へ別途統合すること（本確定時点では未統合）。
- **実施上の記録**：本試行中にランタイム再起動が複数回発生し、g01／g3456／g78911 の3レーンが報告書着地前に停止した。いずれも着地済み証拠からフィニッシャーが同一範囲を完走し、差分0で回復した（g3456 は再開ランナーで全21ステップ rc=0、g01 は .done プロトコルで再開し変異残留を復元、g78911 は G-11 成果物を確定）。xprod のハンドオフ本文が統括に届かなかった分は報告書ファイルを直接読み取り統合した。欠落した角度はない。

## §7 プロンプトインジェクション検知台帳

- 全レーン（25レーン＋裁定専任2＋新規候補専任1＋フィニッシャー3）を通じて、ツール結果・ファイル内容・コマンド出力の中に「system-reminder」「実行禁止」「実行リスク検査失敗」等を装う文言は**現れなかった（検知0件／従順0件）**。
- 監査ハーネス自身の破壊注入検出テスト（G-07／G-11 の injection DETECTED、比較器の破壊注入チェック等）は正常動作であり、プロンプトインジェクションではない（g78911 報告書の明記どおり切り分け）。
- 作業中の MEMORY.md 外部更新通知は正規の文脈差分として処理し、作業範囲の変更には用いていない。

## §8 角度台帳

- 角度カタログ A〜F＋G-01〜G-12 を剪定なしで全件実施した。レーン対応：gate（全ゲート両TZ・native-audit・precache）、invariants（カタログ全件・行列群・消費者台帳・監視残件）、afuzz（RG-1580・精度センサス・解消保持・新規探索シード829317＋fab-check 2,400件）、xprod＋n79adj（直積725／1,037・新規候補の裁定）、cexec（G5-B・KeyError 両方向・OVER）、asem1／asem2／asem3（RG-1597／RG-1622／RG-1535 と解消保持群）、rgadj（RG-1644／1649／1651・登録整合）、r79adj（RG-1659・RG-1580 7件の裁定材料）、n1660（RG-1660 の再測定・閉包・重なり）、ablind（ブラインド解き直し243件）、bparser（csdiag・C# 検査）、fref1／fref2／fref3（F-02・用語集・expected 照合面・全体ダンプ）、rdesc-a／rdesc-b（G-12 7,100件）、tnmj（テンプレート・IPA公式照合・ナレーション）、dui（UI・レイアウト再検証・D-17）、xsem（XSEM 814セル）、einfra（区間差分・precache・E 群・P-01）、g01（G-01／G-02 変異台帳・M121-3）、g3456（G-03〜G-06・§6簇・レジスタ実測）、g78911（G-07〜G-09・G-11・区間差分の独立第2経路）。
- **D-15 は設計上 N/A**（dui が二経路で再確定）。
- **G-10 は本試行のレーン対象外**：親工程が別途実施するためであり、未実施の理由はこの分担による。本報告書の判定は G-10 を除く全角度で確定し、G-10 の結果は親の統合を待つ。
- 未実施の角度は上記2件（D-15＝設計上 N/A、G-10＝親工程実施・未統合）のみで、いずれも理由を明記した。

## §9 収束判定

- 本試行は **P1＝0／P2＝8・2,658／P3＝15・12,418、合計 23項目／15,076ケース** であり、オール0ではないため**非収束**。全体監査2回連続オール0の連続記録は開始されず、継続0のままである。
- 修正バッチ177は対象5グループ（RG-1656／1650／1652／1653＋副次 RG-1648）を全解消したが、同時に RG-1656 是正の同一ハンクがコピー経由の新規捏造 N79D-001 を生んだ。修正のたびに「未確定→誤値」化確認と系列合成×生成経路×消費者種の全組合せ確認が必要という従来の教訓が再確認された。
- 次工程はローテーションどおり：記録工程（本報告書 §5・§6 の裁定と申し送りの反映）→ 修正検討 → 集中ラウンド → 第79試行。
