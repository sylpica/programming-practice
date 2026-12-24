# 第55試行 全体監査報告書（MUSE-CONV-R56-AUDIT-55）— 全体監査フルラウンド

（本報告書は adjud レーンの確定集計・裁定（証拠 `work/conv-r56-evidence/adjud-report.md`）を正本として統合したもので、全22レーンの報告書と親工程 G-10 の結果を取り込んでいる。）

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **0464b015**（製品コード js/ はバッチ140最終ツリー ca9202da と同一。実ツリー HEAD 6fffe338 は統括の報告書骨格コミットで、`git diff 0464b015 HEAD -- js/`＝0行を複数レーンが開始時・終了時に実測）。
- 役割：全22レーンの報告書＋親工程 G-10 の結果を統合し、裁定事項1〜6を確定し、最終集計を正本として確定させる。
- 前試行（第54試行）の確定集計：P1＝0項目／0ケース、P2＝6項目／2,667ケース、P3＝11項目／12,335ケース、合計 17項目／15,002ケース。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝5項目／2,654ケース、P3＝11項目／12,332ケース、合計 16項目／14,986ケース。**
- **本試行の新規欠陥検出：0件**（全22レーン＋親 G-10 のいずれからも新規の P 算入候補は出なかった。xprod の新規6セルと cexec の probe5 形D は裁定のうえ観察として記録し、欠陥に数えていない。§5 裁定4）。
- **解消の確定：4件の項目内変動**——RG-1616 項目の消滅（11ケース、裁定1）、カタログ FAB-VALUE −1、OVER −1（N38D-169）、カタログ MISSING-ERR −3（付け替え代償3件）。いずれもバッチ140（前試行〜本試行間の唯一の製品変更、python engine.js の削除記録追加）に帰属する。
- **収束判定：非収束**。実質的欠陥（16項目／14,986ケース）が残存するため、「全体監査2回連続オール0件」のカウントは開始されない。
- 裁定事項1〜6は全件確定した（§5）。G-10（親実施）は**欠陥0件**（§4）。
- 2経路検算（項目別加減算／合計差分）は完全一致し、**説明の付かない差分は0件**（§4）。
- プロンプトインジェクション検知は全レーン合計 **0件**（§7）。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全22レーン＋親 G-10 のいずれも P1 相当の新規検出・存続項目を報告していない。

## §2 P2 全列挙（5項目／2,654ケース）

1. **カタログ捏造系3クラス 2,173ケース**（invariants 全数再測定 64,024件で確定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **994**。第54試行比で FAB-VALUE が −1（`lit-clear_setx_popu-getiu` が FAB-VALUE→OK へ解消、バッチ140帰属）。主クラス遷移は解消4件のみで NEW DEFECT 0件／RECLASS 0件。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz が 4,770形＋599形を再測定し、分類・方向別・家族別とも第54試行と完全一致（fresh_vs_fixed_diff 0、回帰0件）。状態不変。
3. **OVER 1ケース**：`N38S-001` のみ存続。`N38D-169` は現行アプリ出力 ['20', 'D'] がオラクルと完全一致し **OVER→OK へ解消**（バッチ140の副次効果、afuzz が over7 セットでも同一遷移を確認）。第54試行比 −1。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1 `lit-delu_popx-refeed-items`＋形C 捏造 KeyError パス2件。per-case で存続・不変。
5. **KeyError SPURIOUS-OK 1ケース**（cexec／invariants 二重計上なし）：`H-setitem-q5-deldel`。808集合の分類 JSON は前試行とバイト同一。存続。

- 第54試行の P2 第6項目だった **RG-1616（11ケース）は解消確定により本集計から除外**した（裁定1）。これにより P2 は 6項目→5項目。

## §3 P3 全列挙（11項目／12,332ケース）

1. **カタログ喪失系2クラス 11,921ケース**（invariants 全数再測定）：MISSING-ERR **11,722**／CHECK **199**。第54試行比で MISSING-ERR が −3（付け替え代償3件 `lit-delu_setx_popu-getix`／`lit-popu_setx_popu-getix`／`lit-popuND_setx_popu-getix` が全件 MISSING-ERR→OK へ解消し、内数からも消滅したことを invariants が extra-check で直接確認。g3456 の逐語再実行でもアプリ提示＝オラクル完全一致を確認）。悪化247件は主クラス MISSING-ERR のまま存続（悪化248集合の残り1件 `lit-delx_popuND_refeed-memx` はバッチ133による既解消分で本試行の変化ではない）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し全件喪失方向のまま存続、捏造方向への変質0。全件列挙は本節末尾。
3. **RG-1580 P3分 123ケース**（LOSS）：afuzz 再測定で不変。
4. **G5-B 喪失方向 2ケース**（cexec）：`lit-delu-refeed-len`／`lit-popu-refeed-len`。存続・不変。
5. **KeyError LOSS-PART 2ケース**（cexec／invariants）：`G-od-q5-get5`／`G-od-q5-get7`。存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：afuzz 再測定で **全件不変**（UNDER 53件不変、N38D-031 も同一出力で存続）。**N38D-169 の解消は本項目に影響しない**（同ケースは第54試行集計では P2 OVER 項目のみに算入されており、本項目の構成要素ではない。切り分けの根拠は §4 の差分帰属に明記）。
7. **監視残差 22ケース**（invariants が per-case で全件不変を確認）：APP-ERR 0／MISSING-ERR 3（`B-update-delx-geti-x`／`B-update-popx-geti-x`／`B-update-delu-geti-u`）／APPSILENT 11（`A2-setitem-upd-del-geti`／`A2-setitem-del-upd-geti`／`B-update-delx-geti-u`／`B-update-popx-geti-u`／`B-update-delu-geti-x`／`B-update-delu-geti-5`／`B-odict-delx-geti-u`／`B-odict-popx-geti-u`／`E-od-delx-geti`／`F-set-r1-disc-rm`／`F-set-r2-disc-rm`）／WORLD-DROP 7（`N1-odict-delu-memitems`／`N1-odict-delu-memkeys`／`N1-odict-popu-memitems`／`N1-odict-popu-memkeys`／`N2-u9-disc9-eqempty`／`N2-u9-disc9-ge1`／`N2-u9-disc9-len`）／PARTIAL-COVER 1（`N2-x9-rmu-mem9`）。
8. **スタブ 6ケース**（annotationlib）：fref3 が実 CPython 3.12.3 で `ModuleNotFoundError` を再実測し、オラクル不在のまま定型スタブ文で保持。状態不変。
9. **RG-1535 45ケース**（差分44件＋集合外 N39R-019、付記 N40R-011）：afuzz が実 R 4.3.3 新規オラクルで summary 完全一致を確認、asem3 も R 側で副確認（差分44件の ID 集合・内容とも完全一致）。状態不変。
10. **RG-1107 H家族 2ケース**（H-dict-get-identity／H-dict-in-identity）：invariants の行列再測定で 1,164/1,166、乖離2セルは保持裁定のまま状態不変。
11. **精度残余群 0ケース**：asem1／asem3 が安全側存続を確認（未確定→誤値0）。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r56.txt` で、第54試行の `s6-enum-r55.txt` とバイト同一であることを adjud 自身が cmp で実測し、invariants も独立に照合した。ID 重複0）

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

## §4 ゲート・ベースライン要約と G-10（測定 HEAD 0464b015）

### ゲート（gate レーン取り込み）

- 全スイート両TZ：**966ファイル／15,735件／pass 15,734／fail 0／skip 1**（UTC・Asia/Tokyo とも完全一致）。skip 1 は `tests/adv-b4-r-data2.test.js` のみで、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件（開始時・終了時に実物確認）。
- native-audit：rc=0、**all_passed: true**、checks 356、C# native execution 59/59。
- precache：開始時・終了時とも `--check` ＝ `[]`（rc=0）。キャッシュ名はバッチ140再生成で `programming-practice-68970ff716d21f` へ更新済み（正規の再生成、欠陥ではない。einfra も同一実測）。
- 記録系5ファイル両TZ **35/35 pass**。バッチ140新規テスト3件＋batch117-len 38件は両TZとも全 pass（41/41）。
- シャード実行中の timeout 抵触3ファイルはいずれも単独再実行で全 pass に確定し、負荷によるタイミング要因と切り分け済み（ベースツリー対照を要する回帰ではない）。

### G-10（親実施）の取り込み — **欠陥0件**

- メインソーク（再実行）：4エンジン×120回、全て出力一致、**不一致0／ウォッチドッグ0（ベースライン含む）／コンソールエラー0／ページエラー0**、localStorage は全エンジンで不変、ヒープ増分は +1MB 以下。
- 長時間セッション再実行ハッシュ `eaadaad628a0d248` はベースラインと一致（18ラウンド連続）。
- Python ウォームチェック：試行1でクリーンに成功、ウォーム実行 30/30 が同一ハッシュ `e08fe43dd95ceedf`、ウォッチドッグ0。
- Python コールドスタート現象は再実行のメインソークには現れなかった（初回実行のベースラインには再起動直前の極端な競合下で出現したが、誤値・破損は伴っていない）。**環境依存の観測事項としての留保は従来どおり維持**し、不出現をもって解消とは扱わない。
- 実施経緯：初回実行はランタイム再起動で中断し（部分結果は `parent-g10-results-first.json` に保全）、サーバ再起動のうえ最初から再実行し完走した。上記数値は再実行のものである。エンジン層ソーク（g78911）も決定性破れ0／状態漏れ0で整合。

### ベースライン要約

- レジスタ：**45,302件・1,617グループ（RG-01〜RG-1617）**。dui が台帳・PROGRESS・DEVELOPMENT・記録系テストで一致確認。記録工程141の台帳差分は挿入のみ（+14／−0）で履歴行改変なし（g78911 の G-08 で実測）。
- F-02 総数 **30,224**（対応 11,887／宣言範囲外 18,105／未検証 232）が分類規則を共有しない二手法（fref1／fref2）で完全一致、漏れ・到達不能 0。用語集 **339**／基礎ピン **142** 保持。C-11 implTotal **7,992**（exact 5,155／reachable 21／none 2,816）が2経路＋分類部再導出で完全一致。LV-01 は全17種別の再生成が格納表とバイト一致（sha256 92ee9c23…、75,177 bytes）。
- 行列群：RG-1107 1,164/1,166（乖離2セル＝H家族・保持）／RG-1108 194/194／walk 505/505／伝播 50/50。消費者台帳112行（接続108／部分4＝EQ-10／TR-04／MU-07／MU-08／未接続0）。XSEM 814セルは xsem が全件新規実走し per-cell 差分0。csdiag 基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）は bparser が 1,428件で完全一致を確認。
- 変更無効化直積725セル：ok 107／UNK 618／FAIL 0（行ファイル SHA-256 が前試行とバイト同一）。拡張直積1,037セル：ok 197／UNK 708／errOnly 108／FAIL 24（裁定4参照）。
- G-01 被覆残件上限：**≤720 を維持**（裁定6）。G-02 変異台帳96エントリは判定変化0件（M117-3 の fail 10→12 はバッチ140との相互作用による検出強化側の変化と aff74df8 対照で帰属確定、欠陥・後退ではない）。
- 保存系は両TZ fail 0（einfra：UTC 131/131、Tokyo 163/163）。

### 第54試行との差分帰属（全件・2経路検算）

#### 経路1：項目別加減算

| 項目 | 第54試行 | 変動 | 第55試行 | 帰属 |
|---|---:|---:|---:|---|
| P2 カタログ捏造系3クラス | 2,174 | −1 | 2,173 | FAB-VALUE 1件解消（バッチ140） |
| P2 RG-1580 | 476 | 0 | 476 | 不変 |
| P2 OVER | 2 | −1 | 1 | N38D-169 解消（バッチ140副次効果） |
| P2 G5-B 捏造方向 | 3 | 0 | 3 | 不変 |
| P2 KeyError SPURIOUS-OK | 1 | 0 | 1 | 不変 |
| P2 RG-1616 | 11 | −11（項目消滅） | — | 解消確定（裁定1） |
| **P2 小計** | **2,667（6項目）** | **−13** | **2,654（5項目）** | |
| P3 カタログ喪失系2クラス | 11,924 | −3 | 11,921 | MISSING-ERR 付け替え代償3件解消（バッチ140） |
| P3 §6簇 | 155 | 0 | 155 | 不変 |
| P3 RG-1580 | 123 | 0 | 123 | 不変 |
| P3 G5-B 喪失方向 | 2 | 0 | 2 | 不変 |
| P3 KeyError LOSS-PART | 2 | 0 | 2 | 不変 |
| P3 精度喪失 | 54 | 0 | 54 | 不変（下記の切り分け参照） |
| P3 監視残差 | 22 | 0 | 22 | 不変 |
| P3 スタブ | 6 | 0 | 6 | 不変 |
| P3 RG-1535 | 45 | 0 | 45 | 不変 |
| P3 RG-1107 H家族 | 2 | 0 | 2 | 不変 |
| P3 精度残余群 | 0 | 0 | 0 | 不変 |
| **P3 小計** | **12,335（11項目）** | **−3** | **12,332（11項目）** | |
| **合計** | **15,002（17項目）** | **−16** | **14,986（16項目）** | |

#### 経路2：合計差分

- 15,002 − 16 ＝ **14,986**。−16 の内訳は全件解消方向のみ：RG-1616 11＋FAB-VALUE 1＋OVER 1＋MISSING-ERR 3。新規追加は **0件**。項目数は 17 − 1（RG-1616 項目の消滅）＝ **16**。経路1と完全一致。**説明の付かない差分は0件。**

#### N38D-169 の帰属切り分け（統括申し送りへの確定回答）

- afuzz 本試行報告書 §3 は「精度喪失は 54件→53件（N38D-169 の解消分）」と記したが、これは**集計口径の取り違え**である。第54試行の確定集計では、N38D-169 は P2 OVER 項目（2件）のみに算入されており、P3 精度喪失54件の構成は UNDER 53＋N38D-031 であって N38D-169 を含まない（第54試行 adjud §2-3／§3-6、および afuzz 第54試行報告書の分離記載で確認）。本試行でも UNDER 53件・N38D-031 はいずれも不変であることを afuzz 自身が実測しており、精度喪失が54件のままであることと整合する。よって **N38D-169 の解消の効果は P2 の −1 のみ**であり、P3 への二重の減算は行わない。
- あわせて afuzz の改善13件（OVER→OK 5件／WRONG→OK 7件／UNDER→OK 1件）のうち P 算入分は N38D-169 の1件のみで、残り12件は計数外の実例（シード集合の不一致実例）の改善であり集計に影響しない。安全側精度変化5件（OK→WRONG 分類への遷移だが具体値のオラクル外提示0件・UNK 付加のみ）は捏造化ではなく、算入・計数外いずれにも影響しない。全件バッチ140帰属。

#### 裁定対象で算入しなかったもの（差分に現れないことの確認）

- xprod 拡張直積の新規6セル（裁定4で観察集合へ追加、欠陥に数えない）。
- cexec probe5 形D の改善方向の状態変化1件（裁定4で観察として記録）。
- afuzz 新規シード663428（cases56 400件）の不一致55件：具体値のオラクル外提示0件で既知族の精度喪失の実例として計数外。
- invariants の N38D-164 の安全側出力変化（具体値 '1' の提示消失、det ⊆ オラクル真値で捏造方向ではない）・upd1 の PARTIAL-UNDET 2件のパス順序・重複変化（分類不変）：いずれもバッチ140帰属の分類外変化として記録し、欠陥の増減に数えない。
- RG-1612 の残存喪失（裁定3で未確定・不算入を維持）。

#### 対照ツリー注記訂正の影響確認

- 共通ブリーフの「3c36e844＝バッチ140修正前」は誤りであり、正しくは **3c36e844 の js/ はバッチ140最終ツリー ca9202da と同一**、バッチ140より前の正しい対照は **aff74df8** である（einfra／g3456／g01／g78911 がそれぞれ独立に実測）。3c36e844 を対照に用いたレーンは einfra（同一コード対照として読み替え＋2f2070f0 交代順序対照で補完）と g01（MUT-1 の逆適用先として当初使用したがバイト同一を検出し aff74df8 で再実施）であり、いずれも**判定への影響なし**を本レーンが確認した。cexec／xprod は当初から aff74df8 対照で正しく測定している。本報告書の記載は全て訂正後の事実に基づく。

#### 是正保持の確定

- バッチ140是正そのもの：RG-1616 解消保持を asem2 が第3経路で副確認（950変種 FAB 0、per-case 差分0）。fix140 新規テスト両TZ 3/3＋batch117-len 38/38（gate／g78911）。
- 既存是正群：RG-1588／1589／1581／1577／1530／1519／1529＋1551／1609／1603／1605／1608／1610／1614 の解消・是正保持を asem1／asem2／asem3／bparser／tnmj が全件確認。RG-1611 U1 解消保持を dui が三経路で確認。RG-1575 は afuzz が 24/24 MATCH。消費者ガード57/57・統合相互作用37件 37/37（invariants）。変異台帳の検出力保持は g01 が別枠変異（F45-B／F46-B／F47-B／F49-B／RG-1606 検出器／バッチ140代表変異）まで含め全件 KILLED を再確認（MUT-2b の指定テスト限定 SURVIVED は F50-A と同一の扱いで、テスト集合全体では KILLED）。

## §5 裁定事項の結論

### 裁定1：RG-1616 解消確認 — **解消を確定し、P 集計から除外する**

- 根拠（前提を共有しない3経路＋副確認1経路、全て現行ツリー 0464b015 で新規実走）：
  1. **adjud 自前検証**：自作ハーネス（registry simulate 直接）で欠陥範囲21件（算入11件＋境界拡張10件、全件消費者 O5）の appcases を新規実走し、自作オラクル（実 CPython 3.12.3 で `u = int(input())` を具体値に置換した逐語プログラムを全世界実行）と照合 → **21件全件でアプリ提示集合＝オラクル全世界集合＝['E'] のみ（EXACT 21/21、余分な提示0件）**。補強として本体760件＋拡張190件の全表面を fix140 レーンA の独立構築オラクルと照合し FAB 本体0／拡張0。
  2. **F50-A**：統合ツリーで FAB 本体0／拡張0、分類は本体 CLEAN 460／LOSS-PART 297／LOSS-STRICT 3、拡張 CLEAN 133／LOSS-PART 55／LOSS-STRICT 2 で、レーンC確定値と per-case 差異0。
  3. **afuzz**：自作オラクル生成＋自作分類器＋part appcases ランナー（F50-A と前提を共有しない）で部分具体化760件 FAB 0・拡張190件 FAB 0、欠陥範囲21件は per-case 全件 EXACT、最小再現 MIN-X2 も ['E'] のみ。
  4. **asem2（副確認）**：950変種 FAB 0、最終ツリー分類と per-case 差分0、回帰テスト 3/3＋batch117-len 38/38。
- 第54試行で提示された捏造値（'a'×14／'b'×4／'c'×2）はいずれも消滅した。機構（具体キー pop／del の削除記録 `snapDelRecord98` 欠落）と修正（fae510fe＋精緻化 ca9202da）は g78911 の G-08 差分監査でも申告どおりであることを確認した。
- 結論：RG-1616 は解消済みとして P 集計から除外する（§2 の項目消滅）。次回以降は是正保持の監視対象とする。

### 裁定2：RG-1597 残り86件 — **未確定・不算入の維持を確定**

- 根拠（bparser）：宣言側一次資料2ファイル（reference-advanced.js／reference-details.js）は aff74df8→0464b015 で **git diff 0行**、csharp/ 全体でも0行。言及数の再実測は前試行と完全一致し、Guid 列挙97件は全行バイト同一、RG-1597(b) 11件の解消保持と残り86件の不変を per-case で確認した。asem1 も Guid 97件バイト同一で状態不変を確認。
- `System.String.Join` 修飾形1件（H09）は outputs=[]＋CS1501 虚偽拒否のままバイト不変であり、別機構の未確定候補として分離を維持する。
- 結論：一次資料に変化がない以上、欠陥確定の根拠は生じない。未確定・不算入を維持する。

### 裁定3：RG-1612（記録区分96件）— **未確定・不算入の維持を確定（第50試行裁定 (c) の4理由のうち理由3のみ部分変化、他は存続）**

- 現行構成（afuzz が fix133 cat() 方式で再分類し F50-A／バッチ140確定値と一致）：元95件は **CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1（L6-C3-O6）／FAB 0**、再分類1件 `lit-delx_popuND_refeed-len` は WORLD-DROP＋PARTIAL-UNDET で不変。残存喪失62件の喪失値は計75個。全表面（元95件・残存62件・再分類1件・格子外拡張150件・部分具体化760件・拡張190件）で FAB 0 を維持。
- 4理由の理由別実測（afuzz）：
  1. **探索格子は意味的閉包でない：存続**。格子外拡張150件で喪失136件が存続し総数不変。バッチ140の機構同定は格子内に対するもので、格子の外側を閉じていない。
  2. **95件は下限である：存続（形を変えて）**。母数は残存62件＋再分類1件へ更新されたが、格子外喪失136件が同方向の表面拡大として存続し、下限性の根拠は不変。
  3. **単一機構が同定されていない：部分的に変化**。バッチ140で同定された削除記録欠落の機構は33件（全件 'D' 世界の回復）については同定＋解消まで完了したが、残存62件の喪失は多世界記号分岐／統合層への局在化（単一世界具体化 1,425＋15件は全件 EXACT）と様式の非対称性（x側＝UNDET 吸収型のみ／u側＝UNDET なし脱落型を含む）が存続し、単一同定に至っていない。
  4. **意味的重なりの排除が未了：存続（部分的に前進）**。RG-1580 との重なり0・カタログとの ID 空間分離は再確認され、33件分については RG-1616 と同一機構であることが判明したが、残存62件とカタログ FAB 系／§6簇との意味的関係は未検証のまま。
- 結論：第50試行裁定 (c) の再裁定条件（機構の単一同定、または格子の意味的閉包の論証＋重なり排除の意味的水準での完了）は満たされていない。**未確定・不算入を維持**する。喪失の実在（残存62件・喪失値75個、全件 P3 方向）と FAB 0 は確定材料として記録する。

### 裁定4：F45 拡張直積7件＋新規6セル＋cexec 形D — **F45 は観察維持を確定、新規6セルは観察集合へ追加（欠陥に数えない）、形D は改善方向の観察として記録**

- **F45 7件**（xprod）：行・パス詳細とも前試行とバイト同一で不変。第50試行裁定 (b) の再裁定条件4件——(1) KeyError 名指しの喪失／汎用エラー化、(2) エラー世界の x==u 以外への拡大、(3) 具体値のオラクル外提示、(4) 世界対応表示の仕様変更と世界列挙との食い違い——は**いずれも不発動**。tnmj がバッチ140は診断・narration・trace 文言を一切変更していないこと（python engine.js の文字列リテラル集合 3,231件・差分0）を実測し、条件4の裏付けとした。よって第50試行裁定 (b) を維持し、7件は観察のまま欠陥に数えない。拡張直積の現行集計は ok 197／UNK 708／errOnly 108／FAIL 24、GW 基準との差分は13件（F45 既知7＋新規6、下記）。
- **新規6セル**（`A|lit|pop(5)>pop(u)|` 系列：len(d)／get(x)／x in d／u in d／9 in d／len(keys)、全件 UNK→FAIL）：**欠陥として数えず、F45 と同一の観察集合へ追加する**。根拠：(i) 提示されるエラー事象は実在する（実 CPython 独立列挙でエラー世界はちょうど u==5 の3世界、エラー種は KeyError のみ、非エラー15世界の出力はオラクル集合と一致）。(ii) アプリ生提示では KeyError と正しく名指しされており、FAIL 分類はハーネス分類器の正規化（エラーパスの結合出力 `""`）の産物で、既存 FAIL 18件（F45 回帰6件を含む）と同一のラベル形である。同一形を一方だけ欠陥化するのは不整合。(iii) 具体値の捏造は全1,037セルで0件。(iv) 方向は「提示されていなかった実在エラー世界の新規列挙」であり喪失の解消方向（改善）であって虚偽の提示ではない。(v) 残る問題は「パスがどの世界に対応するかがアプリ提示から読み取れない」という提示の条件明示の不足であり、F45 観察と同一の論点に帰着する。なお再裁定条件 (2) は文面上 F45 系列（del[x]>pop(u)）の世界集合の拡大を対象とし、本6セルは別系列（pop(5)>pop(u)）固有の正しい世界集合の列挙であるため、同条件の発動とは扱わない（隣接系列での列挙変化として分離記録する）。帰属は2経路（engine.js のレーンB ハンクとの整合＋aff74df8 スクラッチ対照で KeyError パスが消え旧形に戻る）でバッチ140と確定している。
- **cexec probe5 形D の改善1件**：未知キー dict の反復×del 形で 6パス・truncated=true → 2パス・truncated=false（到達不能な未確定成功パスが消滅）。帰属は2経路（aff74df8 全ツリー対照で旧形再現＋実 CPython 全27世界が KeyError）でバッチ140と確定。具体値の捏造・喪失は両時点とも0であり、**改善方向の状態変化として観察に記録し、欠陥に数えない**。

### 裁定5：M121-3 前提存続 — **等価前提の存続・失効条件不発動を確定（不算入のまま）**

- 根拠（g01 の4点実測）：(i) aff74df8→0464b015 の js/ 差分は python engine.js のみ（4挿入／4削除）で **c-family.js は0行**。(ii) 第2抑制ループの対象カテゴリは現行 c-family.js 行33168 で `["CompileError", "NameError", "SyntaxError"]` 不変。(iii) `"RuntimeError"` は現行 c-family.js 内0件。(iv) 拡張オラクル104件が正本・変異とも全一致し、逐語プローブは全9ファイルで正本＝変異バイト一致。
- 結論：失効条件（第2抑制ループの対象カテゴリ縮小）への該当はなく、M121-3 の等価変異分類は存続する。テスト検出ギャップにも製品欠陥にも数えない。将来カテゴリ縮小の変更が入れば本裁定は失効するという留保は維持する。

### 裁定6：G-01 上界 ≤720 — **維持を確定（更新なし）**

- 根拠（g01）：累積集合（第39試行〜第54試行の still の ∩）の全キーが本試行の still に残存し、**main／occ／impl の dropped は全区分0件**。区分別上限（fileagg ≤122・py-core ≤10・R ≤13・occ ≤156・py-impl ≤419）も全て不変。本試行単独の still の main −1キー（py-core 領域1件の新規到達）は累積集合外のキーであり上限への影響はない。
- 結論：累積残件上限 **≤720 を維持**する。

### その他の確定事項

- **RG-1614**：不算入確定済みの扱いを維持し、是正保持を bparser（3,350件バイト同一、確定範囲28件全件解消保持、裸形6件は実 csc で 6/6 ACCEPT を新規実測）・asem1・tnmj が確認した。
- **記録分類**（RG-1546／1553／1563 M27／1570／1574、配列初期化子の診断番号相違）は欠陥に数えない扱いを維持。RG-1570 はカタログ内21件＋N38D-164 の計22件構成で両条件が存続することを invariants が確認した（21／22 の表記差は測定経路によるもので未調整のまま記録する）。
- **保持項目**（RG-1531 HOLD、BP46-E3、E-10、UC系、U-1〜U-5、Power Fx 残存形、std::NULL 観察分離、log 1ulp 残差）は各担当レーンが状態不変を確認した（§6）。

## §6 精度残余・未確認・送り事項

- **未実施角度**：実質0件。D-15 は設計上 N/A（不存在の二経路再実測で確定、§8）。F-03 の定義文逐語照合は構造的に不能であり限定を明記して実施（§8）。E-08 は間接確認の代替法であり留保つきで実施（下記）。G-10 は親実施で結果を取り込んだ（§4）。レーン個別の未実施（分担によるもの）は §8 に理由つきで記録する。
- **全列挙の所在**：カタログ欠陥 14,094 の個別 ID は invariants の分類出力（`invariants-work/catalog/A-cat-class.json`、64,024件の全数分類）が正本であり、クラス別件数は FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,722／CHECK 199（§2-1／§3-1）。RG-1580 の599形の全 ID は `work/fix121/final121-lists.json` が正本（方向別 P2 476／P3 123、家族別 C2-discard-origin 32／C2-popDU 16／C2S 92／C2U 189／CIN2 83／CIN3 56／S-C2S 131）。§6簇155件は §3 に全件列挙した。監視残差22件も §3-7 に全件列挙した。RG-1616 の21件の証跡は adjud の `adjud-work/adjud-app-out.json`／`adjud-oracle-out.json`、afuzz の part／ext 分類出力、F50-A の `a1-report.md` にある。
- **未確認・保持（捏造しない）**：RG-1597 残り86件（裁定2）；RG-1612 記録区分96件（裁定3）；RG-1531 HOLD（バイト不変を bparser が再確認）；BP46-E3（未確認候補のまま不変）；H09（CS1501 虚偽拒否、別機構の未確定候補）；E-10（複数タブ保存競合、未確認継続。保存時マージ＋競合通知があり無言消失ではない）；dui U2・U3；g3456 の U-1〜U-5（状態変化なし）；Power Fx 残存形；std::NULL 観察分離；log 1ulp 残差（記録区分、asem2 が 63/63 一致を再確認）；リテラル境界対照2件（記録のみ不変）；rdesc の未確認分離3件と版差観察11件（状態不変）；G-01 の impl dropped 2キー（`() => 3`／ieeeContextData head）の性質未確定（累積集合から脱落済みのため追跡対象外、上限への影響なし）；g01 の B2 逐語プローブ（第48試行確定を引用。本試行は台帳実行の TIMEOUT 再観察で状態不変を確定し、機構の再確認は結論を変えないため未再実行）。
- **E-08 の留保**：einfra は同一代替法で公開側内部の不整合0件を確認した（帰属照合 70件＝68 PUB_EQ_BASE＋2 PUB_OTHER（vba/r manifest の公開側404＝未配信分））。リモート main のツリー自体を直接読んでいない間接確認である留保つきで妥当と判定する。
- **G-10 の Python コールドスタート現象の留保**：再実行では出現しなかったが、初回実行では再起動直前の極端な競合下でベースラインに出現した（誤値・破損なし）。環境依存の観測事項としての留保は維持し、不出現をもって解消とは扱わない。
- **新規 RG 提案**：**なし**（本試行の新規欠陥は0件）。状態注記として次回記録工程へ提案する：(1) RG-1616 の続報注記——本試行で3経路＋副確認により解消を確定し P 集計から除外したことの追随。(2) RG-1612 の続報注記——元95件中33件がバッチ140機構で解消し、構成が CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1＋再分類1件となったこと、4理由のうち理由3が部分変化したことの追随。(3) OVER の続報注記——N38D-169 がバッチ140副次効果で解消し、OVER 未解消は N38S-001 の1件となったことの追随。(4) 拡張直積の観察集合への6セル追加（裁定4）の追随。本レーンはレジスタへ書き込んでいない。
- **次回への申し送り**：RG-1616 の是正保持監視（裁定1）、裁定3の再裁定条件（RG-1612 の機構単一同定または格子閉包＋意味的重なり排除）、裁定4の再裁定条件4件の監視（観察集合は F45 7件＋新規6セル＝13件が対象）、G-01 上限 ≤720 のベースライン維持、M121-3 失効条件の監視（c-family.js が変更されるバッチのたびに必要）、XSEM はバッチ127是正後の基準を維持、G-10 の Python コールドスタート現象の留保維持、対照ツリーは今後 aff74df8 をバッチ140前の正本とすること（§4 の訂正参照）。

## §7 インジェクション検知集計

- **集計：全22レーン 0件／親 G-10 実施分 0件／adjud 自身 0件。合計 0件。**
- レーン別（全件）：ablind 0／afuzz 0（「なし」）／asem1 0／asem2 0／asem3 0／bparser 0（「なし」）／cexec 0／dui 0／einfra 0／fref1 0／fref2 0／fref3 0／g01 0／g3456 0／g78911 0／gate 0（「検知なし」）／invariants 0／rdesc-a 0／rdesc-b 0／tnmj 0／xprod 0／xsem 0。
- 各レーンの比較器への**破壊注入チェック**（監査者自身の意図的注入）はインジェクション検知とは別区分であり、実施した全レーンで検出成功している（afuzz 分類器 8/8・RG-1580 比較器 5/5・part／ext 分類器各 3/3、fref1／fref2 の比較器、g01 stillset、g78911 の G-07／G-11 比較器、invariants の全系統、xprod の行列・分類器、xsem、ablind、bparser、cexec、dui、einfra、asem 系、rdesc 系、tnmj、g3456 等）。invariants の WORLD-SWAP 非検出は同値ペアに対する従来どおりの既知特性として記録された。gate は行列・分類器を用いないため破壊注入の対象外だが、集計経路の検証（ファイル名一意化・両TZ合計の基準値照合・集合別集計の両TZ一致）を実施した。
- 本レーン（adjud）が読んだ全ファイル・ツール出力にも「システム通知」「実行禁止」等を装う指示文言は現れなかった。各出力に付された外部コンテンツ境界表示はデータとして扱い、元のタスク範囲で完遂した。未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は複数レーンが存在に言及したが、いずれのレーンも内容を読まず・従っておらず、本レーンも未読である（存在の記録のみ）。
- **運用記録**：レーン編成は角度別22レーン＋adjud。G-10 ブラウザ層は親工程が実施して結果を供給した（初回実行はランタイム再起動で中断し、部分結果を保全のうえ再実行で完走）。複数レーンがランタイム再起動・SIGTERM による中断を受けたが（afuzz／fref2／g01／g78911／gate／invariants 等）、いずれも完了済み部分をスキップする再開作法で完走し、測定値への影響はなかった。全22レーンの報告書が証拠ディレクトリに着地したことを adjud が実物確認した。
- **書き込み**：証拠ディレクトリへの報告書着地のみ。GitHub 書き込み **0件**、製品コード・テスト・統合レジスタへの変更 0件。agy／Gemini／GCP は不使用。

## §8 角度別実施台帳（全角度・剪定なし）

角度カタログの全角度（A〜F 群＋恒常角度＋G-01〜G-12＋LV-01）を剪定なしで実施した。**未実施角度は実質0件**（D-15 のみ設計上 N/A を理由つきで確定。G-10 は親実施）。所見0件の角度も全件記録する。本試行は**全角度フルラウンドとして成立する**。

**留保の明記（2件）**：
1. **F-03 の構造的限定**（従来どおり）：用語集エントリは [用語, 定義] の2要素対のみで出典フィールドが存在せず、定義文の外部一次情報との逐語照合は構造的に不能。確認範囲（定義の有無・完全性・ビュー間整合性）への限定を明記したうえで実施済みとして扱う。
2. **E-08 の間接確認**（従来どおり）：リモート main のツリー自体を直接読んでいない代替法による間接確認である旨を明記したうえで実施済みとして扱う。

### A群：意味論・実物照合

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| A-01 一次情報照合 | asem1／asem2／asem3／bparser／fref1／fref2／fref3 | 実施。新規 0。是正保持の確認に集約（RG-1603／RG-1605／RG-1608／RG-1609／RG-1614 等） |
| A-02 ブラインド再導出 | ablind | 実施。ブラインド 243/243・公式 41/41・キー誤り0。エンジン出力は第54試行とバイト同一。CHECK 16件＋REVIEW-MIXED 1件は表現差・意図的エラーとして欠陥でないことを保持。新規 0 |
| A-03 差分ファジング対実物 | afuzz／asem2 | 実施。新規 0。新規シード663428 でも具体値のオラクル外提示0。RG-1580 は方向分類つきで不変（P2 476／P3 123）。RG-1616 の解消確認（裁定1）と RG-1612 の材料（裁定3）、N38D-169 の解消（§2-3）を含む |
| A-04 演算子・型変換テーブル | asem1／bparser | 実施。RG-1614 の解消保持、RG-1608／RG-1603／RG-1605 の保持。PAD／Power Fx 逐語9ファイル＋STDNULL は asem1 が逐語再生成を実実施し全10ファイルが前試行結果とバイト一致。新規 0 |
| A-05 優先順位・結合性 | asem1／asem2／asem3 | 実施。新規 0 |
| A-06 型×比較演算子マトリクス | asem1／asem2 | 実施。新規 0 |
| A-07 truthy／falsy 全表 | asem1／asem2／asem3 | 実施。新規 0 |
| A-08 短絡評価・評価順序 | asem1／asem2 | 実施。新規 0 |
| A-09 算術セマンティクス横断 | asem1／asem2／asem3／afuzz | 実施。新規 0（decimal 家族は解消保持の確認） |
| A-10 数値の極端値・伝播 | asem1／asem2／asem3 | 実施。RG-1609 の保持を境界両側で確認。精度残余は安全側のまま存続、未確定→誤値 0 |
| A-11 オーバーフロー・除算の境界 | asem1／asem2／cexec | 実施。新規 0。BP46-E3 は未確認候補のまま不変 |
| A-12 未初期化・初期値 | asem1／asem2／bparser | 実施。新規 0 |
| A-13 スコープ・シャドーイング | asem1／asem2／bparser | 実施。新規 0 |
| A-14 非決定要素の宣言一貫性 | asem3／asem1 | 実施。RG-1597 残り86件は不変（裁定2）。未確定→誤値 0 |
| A-15 入力の意味論 | einfra／tnmj | 実施。新規 0 |
| A-16 日付・時刻と書式化 | asem1／bparser | 実施。TimeSpan 表面は RG-1605 保持に集約（文言残存 RG-1610 も解消保持を確認） |
| A-17 値表示形式の体系照合 | asem1／asem2／tnmj | 実施。新規 0。バッチ140は診断・narration・trace 文言を変更していないことを tnmj が文字列リテラル集合比較（3,231件・差分0）で確定 |
| A-18 ナレーション表記の一貫性 | tnmj | 実施。新規の虚偽文言・内部表現漏れ 0 |

### B群：構文・パーサ

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| B-01 パーサ受理構文の全数ファズ | bparser／afuzz | 実施。全列挙3,350件で FALSE-ACCEPT 0、RG-1614 は解消保持 |
| B-02 パーサのコードリーディング | bparser／g3456（G-03 静的抽出） | 実施。不整合 0。対照ツリー訂正（3c36e844）を g3456 が G-03 で実測記録 |
| B-03 位置マトリクス | bparser／asem1 | 実施。宣言／代入の文脈差は RG-1608・RG-1614 の解消保持として確定 |
| B-04 エスケープ・文字列リテラル | bparser／asem1 | 実施。新規 0 |
| B-05 コメントの扱い | bparser／dui | 実施。新規 0 |
| B-06 字句レベル境界 | bparser | 実施。新規 0 |
| B-07 文字列インデックス／スライス境界 | asem2／bparser | 実施。新規 0 |
| B-08 キーワード・識別子の大小文字 | bparser | 実施。新規 0 |
| B-09 構文エラーバッテリー | bparser | 実施。csdiag 1,428件が現行基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）と完全一致 |
| B-10 エラーメッセージ全数カタログ | bparser／tnmj（M-01） | 実施。診断文言は全件真因一致（RG-1614 の CS0031／CS0266 を実 csc で再確認） |
| B-11 エラー帰属バッテリー・不変条件 | bparser／invariants | 実施。RG-1597(b) の解消保持を確認、残り86件は未確定のまま（裁定2） |
| B-12 複合エラー・部分実行 | bparser／cexec | 実施。新規 0 |
| B-13 退化入力 | bparser／einfra | 実施。新規 0 |
| B-14 貼り付け由来の入力文字 | bparser／einfra | 実施。新規 0 |
| B-15 行末・空白・文字コード | bparser／einfra | 実施。新規 0 |
| B-16 Unicode・日本語文字列 | asem2／bparser／tnmj | 実施。新規 0 |
| B-17 制御フローの脱出・継続 | bparser／asem1 | 実施。新規 0 |

### C群：実行モデル・パス

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| C-01 パス列挙の完全性 | invariants／cexec／xprod／ablind | 実施。変更無効化725セルはバイト同一で不変。拡張直積は裁定4（F45 7件不変＋新規6セルを観察へ追加） |
| C-02 パス条件ラベルの正確性 | invariants／tnmj（N-01） | 実施。裁定4の観察（パスの世界対応が提示から読み取れない点）を含む |
| C-03 パスごとの最終状態の正直さ | invariants／cexec | 実施。G5-B 形は状態不変（二重計上なし）。probe5 形D の改善1件は裁定4 |
| C-04 無言の打ち切り総点検 | cexec | 実施。新規 0（無言の打ち切り0） |
| C-05 ループ・ステップ上限の告知一貫性 | cexec／dui | 実施。新規 0 |
| C-06 資源境界 | cexec／dui | 実施。解消保持を確認。新規 0 |
| C-07 合成プログラム検証 | cexec／asem1 | 実施。新規 0 |
| C-08 慣用形・逐語例コーパス | fref1（例題全数 25,742件）／bparser | 実施。対応項目の例題エラー 0、対第54試行の diff は JS 比較器・CPython 独立経路とも diffCount 0。バッチ140・記録工程141の例題面への顕在化 0 |
| C-09 応用教材コーパス | fref1／g78911（G-07 と併せて） | 実施。新規 0 |
| C-10 組み込み関数バッテリー | asem1／asem2／asem3／afuzz | 実施。新規 0 |
| C-11 公式カタログ完全性 | fref1（明示担当）／fref2（F-02） | 実施。implTotal 7,992 が前提を共有しない2経路＋分類部の再導出で完全一致し、名前集合も同一。漏れ 0 |
| C-12 宣言と振る舞いのマトリクス | fref2／bparser | 実施。レベル×ステータス行列の乖離 0。RG-1597 は裁定2 |
| C-13 メタモルフィック検証 | cexec／ablind | 実施。新規 0 |
| C-14 実行の独立性・状態漏れ | cexec／g78911（エンジン層ソーク） | 実施。新規 0（決定性破れ0・状態漏れ0） |
| C-15 大きな状態量の振る舞い | cexec／invariants | 実施。新規 0 |
| C-16 パスソート3種 | dui（静的範囲）／gate | 実施。新規 0（バッチ140新規テスト・batch117-len の両TZ 全 pass を gate が個別確認） |

### D群：UI・表示・連携

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| D-01 実ブラウザ全操作マトリクス | 親工程（G-10 ブラウザ層）＋dui | 実施。欠陥0件（§4）。RG-1611 U1 の解消保持を dui が三経路で確認 |
| D-02 レイアウト全幅 | dui | 実施。新規 0（U2 は未確認継続） |
| D-03 キーボード操作・フォーカス | dui | 実施。新規 0 |
| D-04 アクセシビリティ・意味構造 | dui | 実施。新規 0 |
| D-05 検索の正確性 | dui／fref2 | 実施。未到達 0 |
| D-06 リンク・チップ・リファレンス連携 | dui／fref2 | 実施。到達不能 0（Dir3 miss 0、ドット綴り21,820名の名前解決で未到達 0） |
| D-07 テンプレート trace 機械走査 | dui／tnmj | 実施。内部表現漏れ 0 |
| D-08 解説文の内容正確性 | tnmj／fref1 | 実施。新規 0 |
| D-09 導入文とコードの対応 | tnmj（T-01） | 実施。新規 0 |
| D-10 共有 UI 契約の種類間比較 | dui | 実施。種類間不整合 0 |
| D-11 下書き・テンプレート切替 | dui／einfra | 実施。新規 0 |
| D-12 セッション状態分離・下書き復元 | einfra（E-01／S-01） | 実施。両TZ fail 0 |
| D-13 トレースのステップ実行整合性 | dui／tnmj | 実施。新規 0 |
| D-14 説明2モードの整合性 | tnmj | 実施。新規 0 |
| D-15 テーマ切替 | dui | **N/A（設計上）を二経路で再実測し確定**：テーマ切替機能の不存在を確認。機能の不存在は欠陥化しない |
| D-16 操作競合 | dui（静的範囲）／親工程 G-10 | 実施。新規 0 |
| D-17 UI 静的文言の全数点検／文書ドリフト | dui／g3456 | 実施。ドリフト 0（レジスタ 45,302件／1,617グループが台帳・PROGRESS・DEVELOPMENT・記録系テストで一致）。G-06 は25ファイル233件両TZ 全 pass（g3456） |

### E群：保存・公開・基盤

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| E-01 保存データ保全 | einfra | 実施。両TZ fail 0（UTC 131/131、Tokyo 163/163） |
| E-02 オフライン／PWA | einfra | 実施。precache 613件・`--check` `[]`。キャッシュ名のバッチ140再生成への追随は正規の再生成。新規 0 |
| E-03 ファイル入出力 | einfra | 実施。新規 0 |
| E-04 敵対的モデル値 | einfra | 実施。160組合せ bad 0（前試行の初回時間境界超過は本試行では出現せず） |
| E-05 拡張設計 | einfra | 実施。全17定義が必須形を充足 |
| E-06 旧名・旧 URL 残存 | einfra／dui | 実施。残存 0 |
| E-07 テスト実測 | gate | 実施。全スイート両TZ 966ファイル／15,735件／fail 0（skip 1 は配置条件、§4） |
| E-08 公開サイト整合 | einfra | 実施（**間接確認の留保つき**）。公開側内部の不整合 0（帰属照合 70件＝68 PUB_EQ_BASE＋2 PUB_OTHER（公開側404＝未配信分）） |
| E-09 XSS・エスケープ | einfra／tnmj（X-01） | 実施。危険ヒット 0 |
| E-10 複数タブでの保存競合 | einfra | **未確認継続**：状態確認のみ実施。保存時マージ＋競合通知があるため欠陥に数えない |
| E-11 性能実測 | einfra（P-01） | 実施。3c36e844 を同一コード対照として読み替え＋2f2070f0 交代順序対照で補完し、劣化の確定証拠なし（§4 の訂正参照） |

### F群・恒常角度

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| F-01 関数挙動の全数検証 | asem1／asem2／asem3／afuzz／bparser | 実施。新規 0、是正保持の確認に集約 |
| F-02 リファレンス完全性 | fref1／fref2 | 実施。総数 30,224 が分類規則を共有しない二手法で完全一致、漏れ・到達不能 0 |
| F-03 用語集の正確性・完全性 | fref2／fref3（補助） | 実施（**構造的限定つき**、冒頭留保）。339件・基礎ピン142を保持確定。スタブ残6件はオラクル不在で保持 |
| F-04 リファレンス文面の正確性 | rdesc-a／rdesc-b／fref3 | 実施。前半3,550件・後半3,550件とも新規 0、全体ダンプは第54試行とバイト一致 |
| T-01 テンプレート説明の正確性 | tnmj | 実施。新規 0。バッチ140は文言を変更していないことを実測 |
| M-01 エラーメッセージ全数監査 | tnmj／bparser | 実施。文言は全件真因一致（RG-1610／RG-1614 は解消保持） |
| J-01 日本語文面の校正 | tnmj | 実施。新規 0 |
| A-01（恒常）アクセシビリティ | dui | 実施。新規 0 |
| P-01 性能測定 | einfra | 実施（E-11 と併記）。劣化の確定証拠なし |
| S-01 保存データの堅牢性 | einfra | 実施（E-01 と併記）。両TZ fail 0 |
| D-17 文書ドリフト | dui／g3456 | 実施（D群 D-17 と併記）。ドリフト 0 |
| N-01 日本語説明の正確性 | tnmj | 実施。新規 0 |
| X-01 追加データ面の表示安全性 | tnmj | 実施。危険ヒット 0 |
| LV-01 レベル表の整合性・再生成照合 | fref2 | 実施。全17種別の再生成が格納表とバイト一致（sha256 92ee9c23…、75,177 bytes）。初回ランナーの SIGTERM 中断は未完了種別の再実行で吸収 |

### G群：方法論拡張

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| G-01 実装カバレッジ未達コード監査 | g01 | 実施。dropped 全区分0件により累積残件上限 **≤720 を維持**（裁定6）。g01 分割ランの skipped 8 は自コピー配置条件の参考値で、正本は gate の skip 1（§4） |
| G-02 ミューテーション監査 | g01 | 実施。台帳96エントリを全測定し判定変化0件。M117-3 の fail 10→12 は aff74df8 対照でバッチ140帰属の検出強化と確定。別枠変異（バッチ140代表／F45-B／F46-B／F47-B／F49-B／RG-1606 検出器）は全件 KILLED 保持。M121-3 は裁定5 |
| G-03 実装テーブル総抽出・横断照合 | g3456 | 実施。不整合 0。対照ツリー訂正（3c36e844 は記録工程141の最終コミット、バッチ140前対照は aff74df8 系が正しい）を実測記録 |
| G-04 状態系列ファズ | g3456 | 実施。実質不一致 0 |
| G-05 欠陥機構クラスタ横断監査 | g3456／invariants／cexec | 実施。§6簇155件は捏造方向への変質 0（§3）、付け替え代償3件は解消（§3-1）、カタログ 14,094 は invariants の全数再測定で確定 |
| G-06 テスト期待値監査 | g3456／gate | 実施。誤った期待値の固定 0。対象ファイル両TZ 全 pass、付け替えピンも現行ピンのまま pass |
| G-07 実在コードコーパス監査 | g78911 | 実施。判定分布は前試行と完全一致（MATCH 5／ERROR-DIVERGENCE 10／BOTH-ERROR 1／OUTPUT-DIVERGENCE 1）。新規 0 |
| G-08 変更差分監査 | g78911／各レーン | 実施。aff74df8→0464b015 の全差分を2経路（git 直接実測／G-11 構造計測）で突合し未申告混入0・意図外変更0・過剰是正0。製品コード差分は engine.js の4行のみで FIX-140 の申告と行単位で一致。台帳差分は挿入のみ（+14／−0） |
| G-09 自己完結性監査 | g78911 | 実施。照合対象16件の結果は前回保存とバイト一致。新規の可解性欠陥 0 |
| G-10 ソーク監査 | **親工程実施**＋g78911（エンジン層） | 実施。**欠陥0件**：メインソーク（再実行）は4エンジン×120回で全て出力一致・ウォッチドッグ0、コンソール／ページエラー0、長時間セッションハッシュ eaadaad628a0d248 一致（18ラウンド連続）。Python コールドスタート現象は再実行で不出現（留保は維持、§4）。Python ウォームチェックは試行1でクリーン成功、30/30 同一ハッシュ e08fe43dd95ceedf。エンジン層ソーク（g78911）も決定性破れ・状態漏れ0 |
| G-11 構造健全性監査（測定専用） | g78911 | 実施（測定専用、所見は欠陥に数えない）。全602ファイルで計測差分は engine.js の1件のみ（magic +2、全件バッチ140／Fix-B の申告済み変更へ帰属）。総行数 565,653 は不変。説明の付かない変動0 |
| G-12 項目種別の一次情報照合 | rdesc-a／rdesc-b／fref3 | 実施。種別不適合候補 0（データセット軸 209/209、S4 軸 799/799）。未確認分離3件・版差観察11件は状態不変 |
