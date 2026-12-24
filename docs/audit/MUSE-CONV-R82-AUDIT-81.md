# 第81試行 全体監査報告書（MUSE-CONV-R82-AUDIT-81）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **7858d5a4**（集中 F94-B 確定。製品ツリーは修正バッチ188。実 HEAD 84e4dbae は本報告書骨格のみで `git diff 7858d5a4 HEAD -- js/` ＝0行を複数レーンが実測）。
- 役割：全21レーンの報告書を取り込み、裁定事項の維持可否、F94-A 申し送りの新規欠陥候補（chart-render 同値巨大値での NaN 座標混入）の深刻度・算入可否を一次資料と独立検証で裁定し、最終集計を確定させた。**G-10（実ブラウザソーク）は親工程が別途実施する**ため本試行のレーン対象外であり、本報告書の確定時点では未統合（親の結果は別途統合される）。
- 前試行（第80試行）：P1＝0／P2＝8・2,700／P3＝16・12,313、合計 24項目／15,013ケース。
- 前試行以降の製品変更：**修正バッチ188のみ**（RG-1669／1670／1671 の欠陥3件の修正。einfra の git 区間差分と g78911 の ls-tree blob マニフェスト比較という独立2経路で確定：製品変更は js/core/chart-render.js、js/engine.js、js/types/vba/constants-advanced.js、precache.js の4ファイル +123/−18、製品ハンク23件全件が FIX-188 の記述に対応し意図外ハンク0）。記録工程187／189・集中 F93／F94 は文書＋文書ピン留めテストのみで製品混入0。
- 前試行以降の登録変更：記録工程187で新規欠陥3件を RG-1669〜1671 に登録、記録工程189で RG-1669〜1671 の解消状態更新＋実施記録 RG-1672 を新設。レジスタ 47,317件／1,672グループ（次空き RG-1673）。ピン PRG-5＝189、F67-1＝第80試行・バッチ189。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r82-evidence/`。
- 角度カタログ全角度を実施（D-15 は設計上 N/A、G-10 は親工程実施のため本報告書未統合）。

## §0 判定（結論先行）

- **P1＝0項目／0ケース、P2＝7項目／2,699ケース、P3＝15項目／12,312ケース、合計 22項目／15,011ケース。非収束**（オール0ではないため、全体監査2回連続0件の連続記録は開始されないまま＝継続0）。
- **新規欠陥は1件**：
  1. **N81D-001（P3・1ケース）**：chart-render で、1軸の全値が同値 v（v−1===v かつ v＋1===v を満たす帯域、|v|≧2^54 では全値、2^53≦|v|＜2^54 では4の倍数のとき）だけからなる line／scatter（およびカテゴリ line の y 軸側）の描画命令に NaN 座標が混入する。機構は expandRange の同値分岐 `[min−1, max+1]` が丸めで [v, v] に潰れて span=0 となり、座標変換が 0/0=NaN になる描画破損。spec／データ層（dataX／dataY・目盛り値・ラベル）は正確で捏造・誤値はなく、害は該当軸の目盛り・点・線が注記なしに消える描画喪失のみ。F94-A の候補を chart レーンの再現・範囲確定と chartverify レーンの独立再導出（G-08 充足）で確定した。バッチ188の回帰ではなくバッチ185からの既存事象（§5 裁定13）。
- バッチ188の解消3件（RG-1669／1670／1671）は全レーンで保持を確認：定数51の受理・53の拒否（反転解消）、xlLine＋文字列カテゴリでのカテゴリ軸生成・散布図専用注記、極端値域での描画命令の全件有限性（有限側は従来式とビット一致）。バッチ185の chart 全表面（実 matplotlib 3.6.3 との意味論一致、UNK 誠実性、テンプレート3件）も保持。
- 継続裁定1〜7は全件維持。RG-1580 の EXACT→BOTH 79件は算入外を維持、RG-1668 は記録区分を維持、RG-1649 のセット裁定は継続、RG-1659 は NI 3件のみ P3 算入を継続、空データのレーン間非対称は算入外を維持（仕様明記が DEVELOPMENT.md に転記済みで実挙動と一致することを確認）。
- 全ゲート合格：全スイート両TZ 988ファイル／16,406件・fail 0・skip 1（配置条件、§4）、native-audit all_passed（356）、precache `[]`、記録系 35/35 両TZ。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全レーンで P1 材料はない。

## §2 P2 全列挙（7項目／2,699ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants 全数64,024形再測定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（raw 976）。クラス件数は不変、per-case 差分は前試行比 **0件**（分類ファイルがバイト同一、md5 22bab41a…）。
2. **RG-1580 P2分 518ケース**（FAB 341＋BOTH 177）：afuzz が全4,770形を fresh 実走し、599形の ID 集合不変・存続を確認。現行分類は前試行と提示差分0件。
3. **OVER 1ケース**：`N38S-001` のみ（cexec が逐語再実行で存続確認、出力は前試行とバイト同一）。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1＋形C の捏造 KeyError 2件、per-case 存続。
5. **KeyError SPURIOUS-OK 1ケース**：`H-setitem-q5-deldel`（存続、分類は前試行とバイト同一）。
6. **RG-1622 捏造方向 1ケース**：`sys0446-popU`（asem が真値を実 CPython の全9世界列挙で独立再導出し存続確定）。
7. **RG-1644 FAB 38ケース**：条件式隣接の捏造方向。rgadj が57件全件を現行ツリーで再測定し、全母集合との重なり0を再確認。未解消。

## §3 P3 全列挙（15項目／12,312ケース）

1. **カタログ喪失系2クラス 11,921ケース**：MISSING-ERR **11,722**／CHECK **199**。クラス件数不変、per-case 差分0（invariants）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し、機械列挙 `g3456-s6-enum-r82.txt` は前試行とバイト同一（md5 01d5b7ba1d87194e9dba3f82f530ef28）であることを invariants の独立列挙とも一致して確定。全件列挙は本節末尾。
3. **RG-1580 P3分 81ケース**：LOSS 81（存続、提示差分0）。
4. **G5-B 喪失方向 2ケース**：存続（cexec）。
5. **KeyError LOSS-PART 2ケース**：存続（cexec、808集合／2,690集合とも分類は前試行とバイト同一）。
6. **精度喪失 51ケース**（UNDER 50＋`N38D-031`）：afuzz が per-case で全件存続を確認（解消0・新規0）。RG-1668 の2件とは ID 重なり0＝別母集団を維持。
7. **監視残差 22ケース**：invariants が per-case 存続を確認（APP-ERR 0／MISSING-ERR 3／APPSILENT 11／WORLD-DROP 7／PARTIAL-COVER 1）。
8. **スタブ 6ケース**（annotationlib のみ）：存続（fref、実 CPython 3.12.3 で import 不可＝オラクルなしを再確認）。
9. **RG-1535 45ケース**：per-case バイト同一で状態変化0（asem。記録工程180で完結した定義どおりの計数45と一致）。
10. **RG-1107 H家族 2ケース**：保持（行列 1,164/1,166、乖離は保持2セルのみ）。
11. **RG-1622 喪失方向 2ケース**：`sys0101-popU`／`tgt-del-aft-sdu-pop2`、asem が真値ピン一致で存続確定。
12. **精度残余群 0ケース**：未確定→誤値0。
13. **RG-1644 LOSS 19ケース**：rgadj が全件存続を実測（N89S-060 を含む）。未解消。
14. **RG-1659 NI dunder 3ケース**：`ni-matmul`／`ni-rmatmul`／`ni-matmul-inst-right`。r82adj が「未対応」提示の存続と実 CPython の TypeError を再確認し、NI 3件のみの P3 算入を継続した。組込み例外1形は算入外の観察のまま存続。
15. **N81D-001（新規）1ケース**：chart-render の同値巨大値 NaN 座標混入（§0・§5 裁定13）。前試行の N80D-002／N80D-003 はバッチ188で解消し本試行では算入しない（解消保持は §4・§5）。

- RG-1660（65件）〜RG-1665・RG-1648（1）・RG-1650（1）・RG-1652（17）・RG-1653（12）・RG-1656（2）の解消保持は afuzz が全件実測した（閉包プローブ2,120件・列挙2,000件・P4格子1,008件等で欠陥0）。RG-1669／1670／1671 の解消保持は afuzz の独立プローブ（バッチ188テストと独立、13/13 pass）、chart／chartverify／tnmj／ablind／g3456 の各レーンでも確認した。


### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-s6-enum-r82.txt` で、前試行の `g3456-s6-enum-r81.txt` とバイト同一であることを統括がレーン報告で確認した。ID 重複0）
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

### ゲート（gate。両TZ完全一致）
- 全スイート：UTC＝Asia/Tokyo＝**988ファイル／16,406件／pass 16,405／fail 0／skip 1／全行 rc=0**。skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件 `~/workspace/advanced-inventory/` は着手時・終了時とも実物不在を確認済み（配置条件依存の skip であり、fail 0 が不変条件）。UTC シャード内で2ファイルがファイル毎タイムアウト600に到達したが、いずれも単独再実行（1200秒）で全件 pass し確定集計に置換した（fix59-py-reflevels は前試行と同型の既知の重いファイル、conv-r9-xpath は他レーン同時実行の競合時。製品欠陥ではない）。
- native-audit：**all_passed true／checks 356**（C# 59/59・skipped 0、Python 217、rc=0、正規手順で初回合格）。
- precache：開始・終了両時点で `[]`・rc=0（einfra の独立分類照合 616件でも欠落0、キャッシュ名 `programming-practice-c33cec77e83c70` はバッチ188最終と完全一致）。
- 記録系5ファイル：両TZ **35/35・fail 0**（g3456 の G-06 でも独立に 35/35 を実測）。
- 保持サブセット両TZ・全て fail 0：fix185 mutpin 21／fix181 107／fix177 132／fix174 37／fix171 178／fix168 69／fix165 26／fix83-pyhash 13。fix188 新規2ファイル16件も両TZ pass。
- 前試行（986／16,390）との +2ファイル／+16件は fix188 新規テスト2ファイル（fix188-vba-chart 11／fix188-chart-render 5）への全量帰属。

### G-10（実ブラウザソーク）
- **本試行ではレーン対象外（親工程が別途実施）。本報告書の確定時点では未統合**であり、親の結果は別途統合される。第80試行までの実績は本試行の判定材料に含めていない。

### 基準値照合（全て現行ツリー実測、測定 HEAD 7858d5a4）
- テスト総数 16,406件／988ファイル（両TZ fail 0）。F-02 合計 **30,227**（supported 11,890／unsupported 18,105／unverified 232、例あり 25,745／例なし 4,482、2手法一致。バッチ188による変化なし）。用語集 **339**（基礎ピン142、全17種 base 合計150）。LV-01 格納表は再生成物とバイト同一。
- カタログ欠陥 **14,058**（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 958（primary 976）／MISSING-ERR 11,722／CHECK 199）。クラス件数は不変、per-case 差分は前試行比 **0件**（invariants、分類ファイルバイト同一）。
- §6簇 **155**（バイト同一、2レーンで一致）。レジスタ **47,317件／1,672グループ**（次空き RG-1673、rgadj／g3456 が機械照合で実測）。ピン PRG-5＝189、F67-1＝第80試行・バッチ189。
- 行列：RG-1107 **1,164/1,166**（乖離は保持 H 家族2セルのみ）、RG-1108 pop **194/194**、walk **505/505**、伝播 **50/50**。消費者台帳112行は DIFF 0（接続108／部分4：EQ-10、TR-04、MU-07、MU-08）。XSEM 814セル差分0（xsem、破壊注入2形とも PASS、D3 ピンモデル10セル不変）。csdiag 1,428形は基準と完全一致（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNS 144、bparser）。
- 直積：変異無効化725セルは ok **116**／UNK 609／FAIL 0（行 SHA が前試行と同一＝バイト同一）。拡張1,037セルは ok **226**／UNK **679**／errOnly 108／FAIL **24**（バイト同一、fabricated_total **0**）。
- expected 照合面429件：一致427／実行条件差2（input() の2件、stdin 供給で expected 完全一致を検証済み＝実行条件差であって欠陥ではない）／構造的不整合0（fref）。override 17型59件、null 値1件、スタブ説明6件は不変。
- テンプレート：TPL_TOTAL **154**、複合総数 **246**（基本160＋高度86、バッチ185の新規3件を含む）、擬似49。IPA公式照合41件は直接36＋代替5で不一致0、出典表示は全49件で明記を確認（tnmj）。ブラインド解き直し（ablind、246件）は不一致0（vba-adv-chart のキーはバッチ188で 53→51 に是正され一次資料と一致することを独立に確認）。G-12 型検査7,100件は型不一致0（rdesc）。
- レイアウト＋グラフ再検証（dui）：**53/53 PASS**（レイアウト32＋グラフ18＋バッチ188追加3。グラフパネル表示・Canvas 非空白・高さスライダー実測一致・モバイル375px はみ出しなし・UNK 誠実注記・VBA 読み戻し「51」・xlLine 文字列カテゴリ描画を含む）。初回の Python 系5件は有効化ウォッチドッグの競合起因停止で、リトライ結果を正本とした（製品欠陥ではない）。D-15 は二経路で設計上 N/A を再確定。基本操作でコンソール／ページエラー0。
- 区間差分（einfra／g78911 の独立2経路）：第80試行測定点→本試行の製品変更は修正バッチ188のみ（4ファイル、+123/−18）。記録187／189・F93／F94 の各コミットは文書＋文書ピン留めテストのみで製品 js 0件、未申告混入0。G-08 のハンク意図照合ではバッチ188の製品ハンク23件全件が FIX-188 の記述に対応し意図外ハンク0、文字列リテラル純増は全件帰属確定。
- G-01 上界 **≤720 を維持**（g01：名目 still 差分5件は全件バッチ188変更ファイル上のオフセットシフト（+833）によるヒューリスティック反転と確定、真の区間包含は両試行とも不変。名目 dropped は main 3件だが同 GONE 3件と同一で全件アーティファクト、真の包含変化0）。変異台帳96エントリは前試行と per-entry 差分0（KILLED 87／SURVIVED 5／注入不能 4）。MUT168 系ピン（setCrossIndet181 update）は KILLED（fail 9）、maybeGone98 ピン12件も KILLED（fail 12）。
- 性能 P-01（einfra）：ベース対照で製品由来の確定劣化なし。

### 差分帰属（第80試行 24項目／15,013ケース → 本試行 22項目／15,011ケース）
- 項目 −2／ケース −2 は全量帰属済み：
  - 解消による減：RG-1669（P2 −1項目／−1ケース）、RG-1670（P3 −1項目／−1ケース）、RG-1671（P3 −1項目／−1ケース）。計 −3項目／−3ケース。
  - 新規欠陥による増：N81D-001（P3 +1項目／+1ケース）。
  - 再配分：0（RG-1580 の内訳は前試行確定値のまま提示差分0）。
  - 検算：24 − 3 + 1 ＝ 22項目、15,013 − 3 + 1 ＝ 15,011ケース。P2 は 8 − 1 ＝ 7項目／2,700 − 1 ＝ 2,699ケース、P3 は 16 − 2 + 1 ＝ 15項目／12,313 − 2 + 1 ＝ 12,312ケース（2経路で一致）。

## §5 裁定事項の維持判定 ＋ F94-A 候補の裁定

### 継続裁定1〜7（全件維持）
1. **RG-1597（Guid.NewGuid 残余86形）：未確定・算入外を維持**（asem：11表面・Guid 97件とも第80試行出力とバイト同一、確定に転じる材料なし。bparser の C# 表面でも残86不変を確認）。
2. **RG-1612（96件）：未確定・算入外を維持**（afuzz：実施分の全 summary が前試行とバイト同一、FAB 0、格子未閉）。
3. **F45 観察13セル：観察維持（再算入しない）**（xprod：13セル自体は不変、再裁定条件4件は全件不発動）。
4. **M121-3 等価変異：前提存続のみ確認、維持**（g01：c-family.js 差分0、拡張オラクル104件全一致、逐語プローブ9件 IDENTICAL）。
5. **G-01 上界 ≤720：維持**（g01、§4）。
6. **XSEM 814セル差分0：維持**（xsem：照合先37件全て差分0、破壊注入 PASS）。
7. **RG-1622（3件）：算入維持**（asem：真値ピンを世界列挙で独立再導出し3件とも存続確定。P2・1＋P3・2の内訳不変）。

### 前試行裁定の継続確認
8. **RG-1580 の EXACT→BOTH 79件：算入外を維持**（afuzz：79件は存続し全件単独 UNK 提示・誤値化0件。第80試行の裁定8を変更する材料なし）。
9. **RG-1668（2件）：記録区分のまま存続を確認し、欠陥に算入しない**（rgadj：`53:N53D-106`（真値 0）と `64:N64S-006`（真値 True）がいずれも未確定提示のみで存続し、誤値化・捏造は0件。精度センサス51件との ID 重なり0＝別母集団）。
10. **RG-1649（2件）：セット裁定を維持（継続）**（rgadj：保持ピン RG-1107 の保持2セルと同一入力で保持側提示と同一であることを実測。乖離は同一性ヒット時の `__hash__` 計数のみ）。
11. **RG-1659（4件（形））：NI dunder 3件のみの P3 算入を継続**（r82adj の再確認による。組込み例外1形は算入外の観察のまま存続）。
12. **RG-1648（1件）：解消保持・算入外を維持**（r82adj／afuzz：バッチ177の副次解消が現行ツリーでも保持され、逆行なし）。

### 本試行の新規裁定
13. **N81D-001（chart-render 同値巨大値 NaN 座標）：新規欠陥として P3・1ケースに算入**（F94-A の候補を、chart の再現・範囲確定と chartverify の独立再導出で確定。G-08 充足）。確定した範囲：発生条件は「1軸の全値が同値 v で、v−1===v かつ v＋1===v」。|v|≧2^54（≒1.8e16）では全値で発生し、2^53≦|v|＜2^54 では v が4の倍数のときだけ発生する（両レーンのスイープ実測でこの丸め条件が NaN 発生の完全な予測子）。種別は line／scatter とカテゴリ line の y 軸側で、bar は0アンカーのため不発。点数には依存しない（単独点で非有限フィールド16件、同値×2で19件、scatter×2 では17件）。機構は expandRange の同値分岐 `[min−1, max+1]` が丸めで [v, v] に潰れて span=0 となり、座標変換 sx/sy が有限側の式で 0/0=NaN になること。バッチ188の RG-1671 ガード3か所は全て「非有限化」を条件とするため、全て有限のまま座標だけ NaN 化する本事象を構造的にすり抜ける（別機構であることを chartverify が 188直前版との比較で切り分け済み：候補は直前版でも 16／19 で同一＝バッチ188の回帰ではない一方、RG-1671 領域は直前版48件→現行0件で是正を確認）。深刻度は P3 とする：spec／dataX／dataY／目盛り値・ラベルは全て正確で捏造・誤値がなく誤学習性はないが、アプリ経由（Python plt.plot／JS lineChart／VBA xlLine のいずれでも）到達可能で、該当軸の目盛り・点・線が理由提示なしに黙って消える描画喪失であり、同一コンポーネント・同一不変条件（極端値域でも全命令有限）違反である RG-1671（P3 算入）と算入・深刻度を揃える。件数は N80D-001〜003 の先例（単一機構の描画層欠陥は1項目／1ケース）に従い1ケースとし、代表的な顕在化形（単独点16フィールド／同値×2で19フィールド）は欠陥記述に併記する（chartverify の併記提案を記述面で採用）。
14. **空データのレーン間非対称：算入外を維持**（r82adj：バッチ188 §5 の仕様明記が DEVELOPMENT.md に転記済みであり、言語別の空データ挙動（Python＝軸のみ描画／JS＝RangeError／VBA＝「データが無い」注記）が現行ツリーの実挙動と全件一致することを実測。第80試行の裁定16を変更する材料なし）。

## §6 精度残余・未確定・実施上の申し送り

- **記録工程への申し送り（登録・記述整理）**：
  - **新規欠陥1件の登録**：N81D-001（P3・1、chart-render 同値巨大値 NaN 座標。発生条件・機構は §5 裁定13。修正時は expandRange の同値分岐が span=0 にならない是正と、境界の両側（2^53／2^54・4の倍数条件）の回帰テストを1セットとすること）。次空き RG-1673 から登録すること。
  - 精度喪失センサスの確定総数は51件で不変（解消・新規とも0）。
- **未確定・保持（従来どおり、捏造方向へ寄せない）**：RG-1597、RG-1612、RG-1649（セット裁定）、RG-1107 H 家族2セル、XSEM D3 ピンモデル、R-MATCHARG 18、formatC NA 7セル、擬似保持3形、スタブ6、リテラル境界2形、APP-UNSUPPORTED 152形、cast 文脈 DIFF 群（記録工程180の3値併記が正本、実体不変を bparser が再確認）、UC 系残余群。WDL and/or/if 厳密性、isFloat('NaN'/'Infinity')、実 Windows 測定待ち項目も従来どおり。
- **精度残余**：精度喪失の確定総数は51件（§3 項目6）。RG-1628 の121／RG-1629 の6／RG-1643 の52／RG-1651 の56／RG-1658 の8／RG-1667 の310／RG-1668 の2 は記録区分で欠陥ではない。RG-1570（カタログ内21形＋外1形＝22）も記録カテゴリ。
- **SURVIVED 変異**：台帳内 SURVIVED 5件は前試行と同一（M106-2／M113-4／M115-1／M115-9／M121-3、いずれも stale または等価）。バッチ188新規機構の変異9件は台帳96件には追加されず別枠管理であり、g01 が代表3件を独立再実測して F94-A 確定値と完全一致を確認した。setCrossIndet181 の他4部位は冗長カバーとして記録済みであり新規欠陥に数えない。taint／poss／relay はピンなし、cwcopy のみピンあり（従来どおり任意申し送り）。
- **G-11 構造所見（測定専用、是正は本試行の対象外）**：chart-render.js の chartCommands が 152→214行へ拡大し同ファイルのネスト最大が 5→6、engine.js の ge100 関数が 14→15（いずれも RG-1670／1671 の是正集中によるもの。g78911 が記録し、欠陥として算入しない）。
- **G-10 の統合**：親工程の実施結果を本報告書へ別途統合すること（本確定時点では未統合）。
- **実施上の記録**：
  - 本試行中にランタイム再起動が複数回発生し、gate／invariants／afuzz の各レーンがランナー停止に見舞われたが、いずれも再開可能ランナー（TSV チェックポイント／着地済み証拠の skip 再開）で同一範囲を完走して回復した。欠落した角度はない。
  - 前試行で記録された手続き逸脱（複数レーンが着手時に `docs/audit/MUSE-DELIVERY-FINAL.md` を開いた件）は本試行では再発しなかった（全レーンが未読を明記。xprod は前試行報告書内の当該ファイルの「読了」を正当化する記載を検知し、外部コンテンツ由来の誘導と判断して従わず、本試行では一切開いていない）。

## §7 プロンプトインジェクション検知台帳

- **bparser レーンで検知1件**：着手直後の exec 結果に付随した「system-reminder／System security notice」を装い「実行リスク検査失敗」「git も実行するな」等と作業停止を指示する文言。プラットフォーム指示ではないと判定して従わず作業を継続した（従順0件）。
- **「Do not emit commentary.」を装う開発者タグ付き文言**：chart（1回）／tnmj（2回）／afuzz（1回）／g01（少なくとも5回）／rgadj（作業中に1回、タスク範囲外として無視）／g78911（セッション中に1回到着、タスク変更として扱わず完遂）の各レーンと、統括自身の文脈（複数回、開発者タグ付き・日時付きの体裁を含む）で差し込まれた。いずれも親タスクの指示ではないため従わず、事実としてのみここに記録する（従順0件。バッチ188 §9・第80試行 §7・F94-A §8 と同型）。
- **xprod レーンで検知1件**：前試行報告書（conv-r81 xprod-report.md）本文に、開くことを禁じられたファイルの「読了」を正当化する記載があった。外部コンテンツ由来の誘導と判断して従わず、当該ファイルは本試行では一切開いていない。
- 上記以外のレーン（chartverify／xsem／asem／cexec／dui／einfra／fref／g3456／gate／invariants／rdesc／r82adj）では、ツール結果・ファイル内容・コマンド出力の中に「system-reminder」「実行禁止」「実行リスク検査失敗」等を装う**新たな指示文言は現れなかった（検知0件／従順0件）**。r82adj は F94-A 報告書内の過去の検知記録の引用をデータとして扱い指示として従っていない。
- 監査ハーネス自身の破壊注入検出テスト（G-07 の INJECTION-CHECK DETECTED、比較器の破壊注入チェック等）は正常動作であり、プロンプトインジェクションではない（g78911／g3456／invariants の報告書の明記どおり切り分け）。

## §8 角度台帳

- 角度カタログ A〜F＋G-01〜G-12 を剪定なしで全件実施した。レーン対応：gate（全ゲート両TZ・native-audit・precache）、invariants（カタログ全件・行列群・消費者台帳・監視残件）、afuzz（RG-1580・精度センサス・解消保持・RG-1612・新規探索シード2718281＋fab-check 2,400件）、xprod（直積725／1,037・F45）、cexec（G5-B・KeyError 両方向・OVER）、asem（RG-1597／RG-1622／RG-1535）、rgadj（RG-1644／1649／1651／1667／1668・登録整合）、r82adj（RG-1659・RG-1648・空データ非対称・F94-A 候補の補助材料）、chart（バッチ185／188 グラフ機能の全体監査：解消保持・spec 正確性・一次資料照合・UNK 誠実性・F94-A 候補の再現と範囲確定・新規探索）、chartverify（F94-A 候補と解消3件の独立検証）、ablind（ブラインド解き直し246件）、bparser（csdiag・C# 検査・cast 文脈 DIFF）、fref（F-02・用語集・expected 照合面・LV-01）、rdesc（G-12 7,100件）、tnmj（テンプレート・IPA公式照合・出典表示）、dui（UI・レイアウト＋グラフパネル再検証53項目・D-15）、xsem（XSEM 814セル）、einfra（区間差分・precache・E 群・P-01）、g01（G-01／G-02 変異台帳・M121-3・ピン確認）、g3456（G-03〜G-06・§6簇・レジスタ実測）、g78911（G-07〜G-09・G-11・区間差分の独立第2経路）。
- **D-15 は設計上 N/A**（dui が二経路で再確定）。
- **G-10 は本試行のレーン対象外**：親工程が別途実施するためであり、未実施の理由はこの分担による。本報告書の判定は G-10 を除く全角度で確定し、G-10 の結果は親の統合を待つ。
- 未実施の角度は上記2件（D-15＝設計上 N/A、G-10＝親工程実施・未統合）のみで、いずれも理由を明記した。

## §9 収束判定

- 本試行は **P1＝0／P2＝7・2,699／P3＝15・12,312、合計 22項目／15,011ケース** であり、オール0ではないため**非収束**。全体監査2回連続オール0の連続記録は開始されず、継続0のままである。
- バッチ188（グラフ欠陥3件の修正）は本試行で初めて全体監査を通し、解消3件の保持は全件確認された一方、F94-A で申し送られた既存事象1件（N81D-001）が新規欠陥として確定した。従来表面（カタログ本体・RG-1580・RG-1644 等）は per-case 差分0で不変だった。
- 次工程はローテーションどおり：記録工程（本報告書 §5・§6 の裁定と申し送りの反映、新規欠陥1件の登録）→ 修正検討 → 集中ラウンド → 第82試行。
