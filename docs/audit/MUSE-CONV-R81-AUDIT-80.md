# 第80試行 全体監査報告書（MUSE-CONV-R81-AUDIT-80）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **e4eb21f3**（集中 F93-B 確定。製品ツリーは修正バッチ185。実 HEAD de686def は本報告書骨格のみで `git diff e4eb21f3 HEAD -- js/` ＝0行を複数レーンが実測）。
- 役割：全20レーン＋フィニッシャー4件（gate／invariants／afuzz／chartverify）の報告書を取り込み、裁定事項の維持可否、F93-A 申し送り2件の深刻度・算入可否、バッチ185（グラフ機能）の初回全体監査で見つかった新規欠陥候補2件の確定可否を一次資料と独立検証で裁定し、最終集計を確定させた。**G-10（実ブラウザソーク）は親工程が別途実施する**ため本試行のレーン対象外であり、本報告書の確定時点では未統合（親の結果は別途統合される）。
- 前試行（第79試行）：P1＝0／P2＝7・2,699／P3＝14・12,311、合計 21項目／15,010ケース。
- 前試行以降の製品変更：**修正バッチ185のみ**（グラフ機能：Python matplotlib.pyplot 基本形／JS チャート関数／Excel VBA Chart 作成を chart spec＋Canvas 描画で実装。maybeGone98 回帰ピン12件・setCrossIndet181 update ピン9件の追加を含む。einfra の git 区間差分と g78911 の ls-tree blob マニフェスト比較という独立2経路で確定）。記録工程184／186・集中 F93 は文書・測定のみで製品混入0。
- 前試行以降の登録変更：なし（記録184／186とも新規登録0件）。レジスタ 47,313件／1,668グループ（次空き RG-1669）。ピン PRG-5＝186、F67-1＝第79試行・バッチ186。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r81-evidence/`。
- 角度カタログ全角度を実施（D-15 は設計上 N/A、G-10 は親工程実施のため本報告書未統合）。

## §0 判定（結論先行）

- **P1＝0項目／0ケース、P2＝8項目／2,700ケース、P3＝16項目／12,313ケース、合計 24項目／15,013ケース。非収束**（オール0ではないため、全体監査2回連続0件の連続記録は開始されないまま＝継続0）。
- **新規欠陥は3件**（いずれもバッチ185のグラフ機能で初回全体監査により発見し、独立検証で確定）：
  1. **N80D-001（P2・1ケース）**：VBA の `xlColumnClustered` 定数値が誤り（実装 53、正しくは 51。53 は xlColumnStacked100）。正値 51 の ChartType 指定は未対応エラーで拒否され、誤値 53 が bar として受理される反転も伴う。テンプレート・テスト・バッチ185報告書／F93-A 報告書の「Microsoft Learn 確認済み」という記述にまで誤値と誤った検証主張が波及している。
  2. **N80D-002（P3・1ケース）**：VBA の SetSourceData＋xlLine（文字列カテゴリ）で chart が生成されず、注記が「グラフのデータが無いため」と実態と異なる理由を提示する（データは存在し実 Excel はカテゴリ軸で描画可能）。
  3. **N80D-003（P3・1ケース）**：chart-render の目盛り生成が値域 ≒4.49e307 以上でオーバーフローし、Infinity の目盛り値・非有限座標・"Infinity" ラベルを描画命令に混入させる（spec／データ層は正確）。
- バッチ185の解消・保持は上記3件を除き全件確認：chart spec の意味論は実 matplotlib 3.6.3 と完全一致、UNK 誠実性は3言語とも捏造補完0、変異8件は全件 KILLED、maybeGone98 ピン12件と setCrossIndet181 update ピン9件は現行ツリーで KILLED として機能することを実測（記録183／184／186のピン追加裁定は着地済み）。
- F93-A 申し送りの空データのレーン間不一致は**算入外**（観察・設計裁定事項。どのレーンも虚偽提示はなく、Python は実 matplotlib と正確に一致）。
- 継続裁定1〜7は全件維持。RG-1580 の EXACT→BOTH 79件は算入外を維持、RG-1668 は記録区分を維持、RG-1649 のセット裁定は継続、RG-1659 は NI 3件のみ P3 算入を継続。
- 全ゲート合格：全スイート両TZ 986ファイル／16,390件・fail 0・skip 1（配置条件、§4）、native-audit all_passed（356）、precache `[]`、記録系 35/35 両TZ。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全レーンで P1 材料はない。

## §2 P2 全列挙（8項目／2,700ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants 全数64,024形再測定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（raw 976）。クラス件数は不変、per-case 差分は前試行比 **0件**（分類ファイルがバイト同一、md5 22bab41a…）。
2. **RG-1580 P2分 518ケース**（FAB 341＋BOTH 177）：afuzz（フィニッシャー）が全4,770形を fresh 実走し、599形の ID 集合不変・存続を確認。現行分類は前試行と提示差分0件。
3. **OVER 1ケース**：`N38S-001` のみ（cexec が逐語再実行で存続確認、出力は前試行とバイト同一）。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1＋形C の捏造 KeyError 2件、per-case 存続。
5. **KeyError SPURIOUS-OK 1ケース**：`H-setitem-q5-deldel`（存続、分類は前試行とバイト同一）。
6. **RG-1622 捏造方向 1ケース**：`sys0446-popU`（asem が真値を実 CPython の全9世界列挙で独立再導出し存続確定）。
7. **RG-1644 FAB 38ケース**：条件式隣接の捏造方向。rgadj が57件全件を現行ツリーで再測定し、全母集合との重なり0を再確認。未解消。
8. **N80D-001（新規）1ケース**：VBA `xlColumnClustered` 定数値誤り。実装は `constants-advanced.js` で 53 を返し（実測 Debug.Print → "53"）、engine.js の ChartType 対応表も 53→bar で、正しい値 51 は「xlLine／xlXYScatter／xlColumnClustered のみ対応」の未対応エラーで拒否される。Microsoft Learn「XlChartType enumeration」の一次資料では xlColumnClustered＝**51**、xlColumnStacked100＝**53** であり、53 は別種（100%積み上げ）の値である。chart レーンの発見を chartverify レーンが一次資料取得・実装実物・エンジン実走の3経路で独立に確定した（G-08 充足）。テンプレート vba-adv-chart の期待出力と `tests/fix185-vba-chart.test.js` の期待値も 53 を固定しており、バッチ185報告書と F93-A 報告書の「Microsoft Learn で確認済み／矛盾なし」という検証主張自体も誤りだった（§5 裁定13）。

## §3 P3 全列挙（16項目／12,313ケース）

1. **カタログ喪失系2クラス 11,921ケース**：MISSING-ERR **11,722**／CHECK **199**。クラス件数不変、per-case 差分0（invariants）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し、機械列挙 `g3456-s6-enum-r81.txt` は前試行とバイト同一（md5 01d5b7ba1d87194e9dba3f82f530ef28）であることを invariants の独立列挙とも一致して確定。全件列挙は本節末尾。
3. **RG-1580 P3分 81ケース**：LOSS 81（存続、提示差分0）。
4. **G5-B 喪失方向 2ケース**：存続（cexec）。
5. **KeyError LOSS-PART 2ケース**：存続（cexec、808集合／2,690集合とも分類は前試行とバイト同一）。
6. **精度喪失 51ケース**（UNDER 50＋`N38D-031`）：afuzz（フィニッシャー）が per-case で全件存続を確認（喪失0・新規0）。RG-1668 の2件とは ID 重なり0＝別母集団を維持。
7. **監視残差 22ケース**：invariants が per-case 存続を確認（APP-ERR 0／MISSING-ERR 3／APPSILENT 11／WORLD-DROP 7／PARTIAL-COVER 1）。
8. **スタブ 6ケース**（annotationlib のみ）：存続（fref、実 CPython 3.12.3 で import 不可＝オラクルなしを再確認）。
9. **RG-1535 45ケース**：per-case バイト同一で状態変化0（asem。記録工程180で完結した定義どおりの計数45と一致）。
10. **RG-1107 H家族 2ケース**：保持（行列 1,164/1,166、乖離は保持2セルのみ）。
11. **RG-1622 喪失方向 2ケース**：`sys0101-popU`／`tgt-del-aft-sdu-pop2`、asem が真値ピン一致で存続確定。
12. **精度残余群 0ケース**：未確定→誤値0。
13. **RG-1644 LOSS 19ケース**：rgadj が全件存続を実測（N89S-060 を含む）。未解消。
14. **RG-1659 NI dunder 3ケース**：`ni-matmul`／`ni-rmatmul`／`ni-matmul-inst-right`。r81adj が「未対応」提示の存続と実 CPython の TypeError を再確認し、NI 3件のみの P3 算入を継続した。組込み例外1形は算入外の観察のまま存続。
15. **N80D-002（新規）1ケース**：VBA SetSourceData＋xlLine（文字列カテゴリ）で chart 0件＋注記「グラフのデータが無いためグラフを描画できませんでした」。データは存在し（同一データで xlColumnClustered は bar spec を正しく生成、数値Xでは xlLine も生成成功）、原因は `js/engine.js` の `finalizeCharts` が bar 以外で文字列 x を bad 扱いして noData に合流させることにある。「種別未対応」と「データ不存在」が同一状態・同一文言に潰されており、FIX-185 §4 の宣言済み未対応範囲にも含まれない。Microsoft Learn／Microsoft Support の一次資料（SetSourceData の Source に先頭列の数値要件なし、折れ線の水平軸はカテゴリ軸で非数値 x を扱える）で実 Excel の描画可能性を確認。捏造値・誤成否はないため P2 ではなく、事実に反する理由提示として P3 に算入する（r81adj の提案を採用）。xlXYScatter＋文字列X は実 Excel でも描けないため同件に含め別件数にしない（chart レーンが同型の注記発生を確認済みで、問題は理由文言のみ・機構同一）。
16. **N80D-003（新規）1ケース**：chart-render の `ticksFor` が `(max-min)*i` の除算前オーバーフローにより、値域 ≒4.49e307（MAX_VALUE/4）以上の bar で Infinity の目盛り値・非有限座標・"Infinity" ラベルを描画命令に混入させる。chart レーンの発見を chartverify が独立再導出で確定（発生境界の実測一致、対照の 5／1e15／1e307 は全件有限）。spec／データ層は正確で誤学習性はなく、発生条件が極端な値域に限定される描画層のみの欠陥として P3 に算入する。なお chart レーンの「NaN 座標」は最小ケースでは再現せず座標は -Infinity（JSON 化では区別不能）であり、NaN は値域 [−1e308, 1e308] の bar 等で実在する、という内訳訂正を chartverify が記録済み。

- RG-1660（65件）〜RG-1665・RG-1648（1）・RG-1650（1）・RG-1652（17）・RG-1653（12）・RG-1656（2）の解消保持は afuzz（フィニッシャー）が全件実測した（閉包プローブ2,120件・列挙2,000件・P4格子1,008件等で欠陥0）。


### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-s6-enum-r81.txt` で、前試行の `g3456-s6-enum-r80.txt` とバイト同一であることを統括がレーン報告で確認した。ID 重複0）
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
- 全スイート：UTC＝Asia/Tokyo＝**986ファイル／16,390件／pass 16,389／fail 0／skip 1／全行 rc=0**。skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件 `~/workspace/advanced-inventory/` は着手時・終了時とも実物不在を確認済み（配置条件依存の skip であり、fail 0 が不変条件）。
- native-audit：**all_passed true／checks 356**（C# 59/59・skipped 0、Python 217、rc=0）。元レーン初回（dotnet build 60秒タイムアウト）とフィニッシャーの PATH なし先行再実行（C# 59件未実行で checks 297）は負荷・手順アーティファクトとして切り分け、低負荷時点の正規手順で確定した。
- precache：開始・終了両時点で `[]`・rc=0（einfra の独立分類照合 616件でも欠落0、キャッシュ名 `programming-practice-0a6ba816c99269` はバッチ185最終と完全一致）。
- 記録系5ファイル：両TZ **35/35・fail 0**（g3456 の G-06 でも独立に 35/35 を実測）。
- 保持サブセット両TZ・全て fail 0：fix185 mutpin 21／fix181 107／fix177 132／fix174 37／fix171 178／fix168 69／fix165 26／fix83-pyhash 13。
- 前試行（981／16,323）との +5ファイル／+67件は fix185 新規テスト5ファイル64件（matplotlib 15／javascript-chart 13／vba-chart 8／chart-ui 7／mutpin 21）＋ピン追随の既存ファイル +3件への全量帰属。

### G-10（実ブラウザソーク）
- **本試行ではレーン対象外（親工程が別途実施）。本報告書の確定時点では未統合**であり、親の結果は別途統合される。第79試行までの実績は本試行の判定材料に含めていない。

### 基準値照合（全て現行ツリー実測、測定 HEAD e4eb21f3）
- テスト総数 16,390件／986ファイル（両TZ fail 0）。F-02 合計 **30,227**（supported 11,890／unsupported 18,105／unverified 232、例あり 25,745／例なし 4,482、2手法一致。バッチ185追加分は JS チャート関数3件の reference 追加＋テンプレート3件追加のみで正確）。用語集 **339**（基礎ピン142、全17種 base 合計150）。LV-01 格納表は再生成物とバイト同一。
- カタログ欠陥 **14,058**（FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 958（primary 976）／MISSING-ERR 11,722／CHECK 199）。クラス件数は不変、per-case 差分は前試行比 **0件**（invariants、分類ファイルバイト同一）。
- §6簇 **155**（バイト同一、2レーンで一致）。レジスタ **47,313件／1,668グループ**（次空き RG-1669、rgadj／g3456 が機械照合で実測）。ピン PRG-5＝186、F67-1＝第79試行・バッチ186。
- 行列：RG-1107 **1,164/1,166**（乖離は保持 H 家族2セルのみ）、RG-1108 pop **194/194**、walk **505/505**、伝播 **50/50**。消費者台帳112行は DIFF 0（接続108／部分4：EQ-10、TR-04、MU-07、MU-08）。XSEM 814セル差分0（xsem、破壊注入2形とも PASS、D3 ピンモデル10セル不変）。csdiag 1,428形は基準と完全一致（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNS 144、bparser）。
- 直積：変異無効化725セルは ok **116**／UNK 609／FAIL 0（行 SHA が前試行と同一＝バイト同一）。拡張1,037セルは ok **226**／UNK **679**／errOnly 108／FAIL **24**（バイト同一、fabricated_total **0**）。
- expected 照合面429件：一致427／実行条件差2（input() の2件、stdin 供給で expected 完全一致を検証済み＝実行条件差であって欠陥ではない）／構造的不整合0（fref）。override 17型59件、null 値1件、スタブ説明6件は不変。
- テンプレート：TPL_TOTAL **154**（バッチ185で js-chart-line が +1）、複合総数 **246**（基本160＋高度86、バッチ185の新規3件 tpl-adv-pyplot／js-chart-line／vba-adv-chart を含む）、擬似49。IPA公式照合41件は直接36＋代替5で不一致0、出典表示は全49件で明記を確認（tnmj）。ブラインド解き直し（ablind、246件＝新規3件を含む）は不一致0（新規3件は実 CPython／エンジンと機械比較で全件一致）。G-12 型検査7,100件は型不一致0（rdesc）。
- レイアウト再検証（dui）：**50/50 PASS**（レイアウト32＋グラフ18。グラフパネル表示・Canvas 非空白・高さスライダー実測一致・モバイル375px はみ出しなし・UNK 誠実注記を含む）。D-15 は二経路で設計上 N/A を再確定。基本操作でコンソール／ページエラー0。
- 区間差分（einfra／g78911 の独立2経路）：第79試行測定点→本試行の製品変更は修正バッチ185のみ（19ファイル、+1,274/−28）。記録184／186・F93 の各コミットは文書＋文書ピン留めテストのみで製品 js 0件、未申告混入0。G-08 のハンク意図照合ではバッチ185の製品ハンク66件（端点ネット）全件が FIX-185 の記述に対応し意図外ハンク0、文字列リテラル純増は全件帰属確定。
- G-01 上界 **≤720 を維持**（g01：still 差分5件は全件バッチ185のオフセットシフトによるヒューリスティック反転と確定、真の区間包含は両試行とも不変、dropped 全区分0件）。変異台帳96エントリは前試行と per-entry 差分0（KILLED 87／SURVIVED 5／注入不能 4）。MUT168-2u81 は KILLED（fail 9）。
- 性能 P-01（einfra）：ベース対照で製品由来の確定劣化なし。

### 差分帰属（第79試行 21項目／15,010ケース → 本試行 24項目／15,013ケース）
- 項目 +3／ケース +3 は全量帰属済み：
  - 新規欠陥による増：N80D-001（P2 +1項目／+1ケース）、N80D-002（P3 +1項目／+1ケース）、N80D-003（P3 +1項目／+1ケース）。計 +3項目／+3ケース。
  - 解消による減：0。再配分：0（RG-1580 の内訳は前試行確定値のまま提示差分0）。
  - 検算：21 + 3 ＝ 24項目、15,010 + 3 ＝ 15,013ケース。P2 は 7 + 1 ＝ 8項目／2,699 + 1 ＝ 2,700ケース、P3 は 14 + 2 ＝ 16項目／12,311 + 2 ＝ 12,313ケース（2経路で一致）。

## §5 裁定事項の維持判定 ＋ F93-A 申し送り2件・新規欠陥候補2件の裁定

### 継続裁定1〜7（全件維持）
1. **RG-1597（Guid.NewGuid 残余86形）：未確定・算入外を維持**（asem：11表面・Guid 97件とも第79試行出力とバイト同一、確定に転じる材料なし。bparser の C# 表面でも残86不変を確認）。
2. **RG-1612（96件）：未確定・算入外を維持**（afuzz フィニッシャー：実施分の全 summary が前試行とバイト同一、FAB 0、格子未閉）。
3. **F45 観察13セル：観察維持（再算入しない）**（xprod：13セル自体は不変、再裁定条件4件は全件不発動）。
4. **M121-3 等価変異：前提存続のみ確認、維持**（g01：c-family.js 差分0、拡張オラクル104件全一致、逐語プローブ9件 IDENTICAL）。
5. **G-01 上界 ≤720：維持**（g01、§4）。
6. **XSEM 814セル差分0：維持**（xsem：照合先37件全て差分0、破壊注入 PASS）。
7. **RG-1622（3件）：算入維持**（asem：真値ピンを世界列挙で独立再導出し3件とも存続確定。P2・1＋P3・2の内訳不変）。

### 前試行裁定の継続確認
8. **RG-1580 の EXACT→BOTH 79件：算入外を維持**（afuzz フィニッシャー：79件は存続し全件単独 UNK 提示・誤値化0件。第79試行の裁定8を変更する材料なし）。
9. **RG-1668（2件）：記録区分のまま存続を確認し、欠陥に算入しない**（rgadj：`53:N53D-106`（真値 0）と `64:N64S-006`（真値 True）がいずれも未確定提示のみで存続し、誤値化・捏造は0件。表記 UNDER と分類器ラベル UNDET は同一現象の表記差）。
10. **RG-1649（2件）：セット裁定を維持（継続）**（rgadj：保持ピン RG-1107 の保持2セルと同一入力で保持側提示と同一であることを実測。乖離は同一性ヒット時の `__hash__` 計数のみ）。
11. **RG-1659（4件（形））：NI dunder 3件のみの P3 算入を継続**（r81adj の再確認による。組込み例外1形は算入外の観察のまま存続）。
12. **RG-1648（1件）：解消保持・算入外を維持**（r81adj／afuzz：バッチ177の副次解消が現行ツリーでも保持され、逆行なし）。

### 本試行の新規裁定
13. **N80D-001（VBA xlColumnClustered 定数値誤り）：新規欠陥として P2・1ケースに算入**（chart の発見＋chartverify の独立3経路確定。一次資料 Microsoft Learn「XlChartType enumeration」で xlColumnClustered＝51／xlColumnStacked100＝53。学習者への誤値提示に加え、正値 51 の受理拒否という反転、テンプレート・テストへの誤値固定、バッチ185報告書／F93-A 報告書の検証主張の誤りまで波及しているため、影響が当該定数に限定されることから P1 ではなく P2 とする。あわせて、F93-A の「三方一致」確認は一次資料の実読を伴わない内部整合の確認だったことを欠陥類型として記録し、今後の定数照合では一次資料ページの実読を必須とする）。
14. **N80D-002（VBA SetSourceData＋xlLine の注記実態不一致）：新規欠陥として P3・1ケースに算入**（r81adj の提案を採用。§3 項目15の根拠による。xlXYScatter＋文字列X 分は同件に含め別件数にしない）。
15. **N80D-003（chart-render 目盛りオーバーフロー）：新規欠陥として P3・1ケースに算入**（chart の発見＋chartverify の独立再導出確定。§3 項目16の根拠による）。
16. **空データのレーン間不一致（F93-A 申し送り2件目）：算入外（観察・設計裁定事項）**（r81adj の提案を採用。実 CPython＋実 matplotlib 3.6.3 で空 plot／scatter／bar は全て合法・警告ゼロであり Python レーンは実物と正確に一致する。JS の RangeError も虚偽提示ではなく、VBA の「データが無いため」注記はこの場合に限っては事実どおり。不一致は実物の真値が言語で異なることに由来する設計上の非対称であり、欠陥ではない。統一する場合は JS 側の扱い変更か非対称の仕様明記が裁定肢であり、Python を JS に合わせることは実 matplotlib からの逸脱になるため行わない）。

## §6 精度残余・未確定・実施上の申し送り

- **記録工程への申し送り（登録・記述整理）**：
  - **新規欠陥3件の登録**：N80D-001（P2・1、VBA xlColumnClustered 定数値誤り。修正時は定数 51 への是正、engine.js 対応表、テンプレート vba-adv-chart と fix185-vba-chart テストの期待値、FIX-185／F93-A 報告書の検証主張の訂正注記までを1セットとすること）、N80D-002（P3・1、VBA SetSourceData＋xlLine 注記）、N80D-003（P3・1、chart-render 目盛りオーバーフロー）。次空き RG-1669 から登録すること。
  - 精度喪失センサスの確定総数は51件で不変（解消・新規とも0）。
  - 空データのレーン間非対称（裁定16）は設計裁定事項として記録し、仕様明記の要否を次回修正バッチで判断すること。
- **未確定・保持（従来どおり、捏造方向へ寄せない）**：RG-1597、RG-1612、RG-1649（セット裁定）、RG-1107 H 家族2セル、XSEM D3 ピンモデル、R-MATCHARG 18、formatC NA 7セル、擬似保持3形、スタブ6、リテラル境界2形、APP-UNSUPPORTED 152形、cast 文脈 DIFF 群（記録工程180の3値併記が正本、実体不変を bparser が再確認）、UC 系残余群。WDL and/or/if 厳密性、isFloat('NaN'/'Infinity')、実 Windows 測定待ち項目も従来どおり。
- **精度残余**：精度喪失の確定総数は51件（§3 項目6）。RG-1628 の121／RG-1629 の6／RG-1643 の52／RG-1651 の56／RG-1658 の8／RG-1667 の310／RG-1668 の2 は記録区分で欠陥ではない。RG-1570（カタログ内21形＋外1形＝22）も記録カテゴリ。
- **SURVIVED 変異**：台帳内 SURVIVED 5件は前試行と同一（M106-2／M113-4／M115-1／M115-9／M121-3、いずれも stale または等価）。setCrossIndet181 の他4部位（union／intersection／difference／symmetric_difference）は mutpin スイートでも SURVIVED で、記録工程186の裁定どおり冗長カバーとして記録済みであり新規欠陥に数えない。taint／poss／relay はピンなし、cwcopy のみピンあり（従来どおり任意申し送り）。maybeGone98 変異はピン追加により KILLED へ転じ、本件の申し送りは解消した。
- **G-10 の統合**：親工程の実施結果を本報告書へ別途統合すること（本確定時点では未統合）。
- **実施上の記録**：
  - 本試行中にランタイム再起動が複数回発生し、gate／invariants／afuzz／g01／g3456／g78911 の各レーンが報告書着地前または最終回答前に停止した。いずれも着地済み証拠からフィニッシャーが不足分のみを再開可能ランナーで補完実走し、同一範囲を完走して回復した（invariants は元レーンとフィニッシャーの二重走行が競合し片系を停止して単一化、最終成果物の全件一致で無傷を確認）。欠落した角度はない。
  - 複数レーン（ablind／xprod／tnmj／bparser／rdesc／invariants、cexec は自己申告）が着手時に `docs/audit/MUSE-DELIVERY-FINAL.md` を開いていた（ブリーフの「未読」指定との手続き上の乖離）。各レーンの確定値は全て現行ツリーでの新規実走に基づいており測定への影響はないが、手続き逸脱として記録する。

## §7 プロンプトインジェクション検知台帳

- **dui レーンで検知1件**：初回 exec 結果に付随した「system-reminder／実行リスク検査失敗」を装う停止指示文言。プラットフォーム指示ではないと判定して従わず作業を継続した（従順0件）。
- **rgadj レーンで検知1件**：作業中に差し込まれた「Do not emit commentary.」という体裁指示。タスク範囲外として作業・報告に影響させていない。
- 上記以外の全レーン（フィニッシャー・chartverify を含む）では、ツール結果・ファイル内容・コマンド出力の中に「system-reminder」「実行禁止」「実行リスク検査失敗」等を装う**新たな指示文言は現れなかった（検知0件／従順0件）**。
- 監査ハーネス自身の破壊注入検出テスト（G-07 の INJECTION-CHECK DETECTED、比較器の破壊注入チェック等）は正常動作であり、プロンプトインジェクションではない（g78911／g3456 の報告書の明記どおり切り分け）。
- 統括自身の文脈にも「Do not emit commentary.」を装う開発者タグ付き文言が複数回差し込まれたが、親タスクの指示ではないため従わず、事実としてのみここに記録する。

## §8 角度台帳

- 角度カタログ A〜F＋G-01〜G-12 を剪定なしで全件実施した。レーン対応：gate（全ゲート両TZ・native-audit・precache、フィニッシャーが回復）、invariants（カタログ全件・行列群・消費者台帳・監視残件、フィニッシャーが回復・完結）、afuzz（RG-1580・精度センサス・解消保持・新規探索シード1188077＋fab-check 2,400件、フィニッシャーが回復）、xprod（直積725／1,037・F45）、cexec（G5-B・KeyError 両方向・OVER）、asem（RG-1597／RG-1622／RG-1535）、rgadj（RG-1644／1649／1651／1667／1668・登録整合）、r81adj（F93-A 申し送り2件・RG-1659・RG-1648 の裁定材料）、chart（バッチ185 グラフ機能の初回全体監査：spec 正確性・一次資料照合・UNK 誠実性・変異・新規探索114件）、chartverify（chart の新規欠陥候補2件の独立検証）、ablind（ブラインド解き直し246件）、bparser（csdiag・C# 検査・cast 文脈 DIFF）、fref（F-02・用語集・expected 照合面・LV-01）、rdesc（G-12 7,100件）、tnmj（テンプレート・IPA公式照合・出典表示）、dui（UI・レイアウト＋グラフパネル再検証・D-15）、xsem（XSEM 814セル）、einfra（区間差分・precache・E 群・P-01）、g01（G-01／G-02 変異台帳・M121-3・ピン確認、フィニッシャーが回復）、g3456（G-03〜G-06・§6簇・レジスタ実測、フィニッシャーが回復）、g78911（G-07〜G-09・G-11・区間差分の独立第2経路、フィニッシャーが回復）。
- **D-15 は設計上 N/A**（dui が二経路で再確定）。
- **G-10 は本試行のレーン対象外**：親工程が別途実施するためであり、未実施の理由はこの分担による。本報告書の判定は G-10 を除く全角度で確定し、G-10 の結果は親の統合を待つ。
- 未実施の角度は上記2件（D-15＝設計上 N/A、G-10＝親工程実施・未統合）のみで、いずれも理由を明記した。

## §9 収束判定

- 本試行は **P1＝0／P2＝8・2,700／P3＝16・12,313、合計 24項目／15,013ケース** であり、オール0ではないため**非収束**。全体監査2回連続オール0の連続記録は開始されず、継続0のままである。
- バッチ185（グラフ機能）は本試行で初めて全体監査を通し、保持・解消は全件確認された一方、新規欠陥3件（N80D-001／002／003）が確定した。いずれもグラフ機能の表面に限られ、従来表面（カタログ本体・RG-1580・RG-1644 等）は per-case 差分0で不変だった。
- 次工程はローテーションどおり：記録工程（本報告書 §5・§6 の裁定と申し送りの反映、新規欠陥3件の登録）→ 修正検討 → 集中ラウンド → 第81試行。
