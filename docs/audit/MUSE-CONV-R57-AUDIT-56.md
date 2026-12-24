# 第56試行 全体監査報告書（MUSE-CONV-R57-AUDIT-56）— 全体監査フルラウンド

（本報告書は adjud レーンの確定集計・裁定（証拠 `work/conv-r57-evidence/adjud-report.md`）を正本として統合したもので、全22レーンの報告書と親工程 G-10 の結果を取り込んでいる。）


- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **ea18d0b0**（製品コード js/ はバッチ140最終ツリー ca9202da と同一。実ツリー HEAD ec2627d1 は統括の報告書骨格コミットで、`git diff ea18d0b0 HEAD -- js/`＝0行を元 adjud・フィニッシャーの双方が実測）。
- 役割：全22レーンの報告書＋親工程 G-10 の結果を統合し、裁定事項1〜6を確定し、最終集計を正本として確定させる。元 adjud レーンは CP0 完了時点でターン終了し terminal となったため、CP2〜CP4 はフィニッシャーが引き継いで完走した（経緯は COORDINATION.md 統括追記と adjud-progress.md）。
- 前試行（第55試行）の確定集計：P1＝0項目／0ケース、P2＝5項目／2,654ケース、P3＝11項目／12,332ケース、合計 16項目／14,986ケース。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝5項目／2,654ケース、P3＝12項目／12,333ケース、合計 17項目／14,987ケース。**
- **本試行の新規欠陥検出：1件**——fref2 が新規角度（expected 全件の実 CPython オラクル照合）で初検出した python `open` 高度 override 項目の example／expected 不整合（P3・1ケース）を、adjud が G-08 の2経路独立確認で確定し算入した（§3-12、§5 その他の確定事項）。これ以外の全レーン（22レーン＋親 G-10）からの新規検出は **0件**。
- **解消の確定：なし**（前試行〜本試行間の製品変更は0件。記録工程142はレジスタ注記のみ）。既知項目は全件不変。
- **収束判定：非収束**。実質的欠陥（17項目／14,987ケース）が残存するため、「全体監査2回連続オール0件」のカウントは開始されない。
- 裁定事項1〜6は全件確定した（§5）。G-10（親実施）は**欠陥0件**（§4）。
- 2経路検算（項目別加減算／合計差分）は完全一致し、**説明の付かない差分は0件**（§4）。
- プロンプトインジェクション検知は全レーン合計 **1件**（fref2。データとして記録のみ・不従順で継続。§7）。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全22レーン＋親 G-10 のいずれも P1 相当の新規検出・存続項目を報告していない。

## §2 P2 全列挙（5項目／2,654ケース）

1. **カタログ捏造系3クラス 2,173ケース**（invariants が現行ツリーで 64,024件を新規再測定し確定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **994**。第55試行値と完全一致（対 r56・対 F50-A a3 の per-case 差分0件、主クラス遷移はバッチ140帰属の解消4件のみで本試行の新規遷移0件）。状態不変。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz が 4,770形＋599形を再測定し、分類・方向別・家族別とも第55試行と完全一致（fresh_vs_fixed_diff 0、回帰0件）。状態不変。
3. **OVER 1ケース**：`N38S-001` のみ存続（afuzz が cases38・over7 の双方で同一件を確認）。状態不変。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1 `lit-delu_popx-refeed-items`＋形C 捏造 KeyError パス2件。per-case で存続・不変（g3456 も副確認し分類一致）。
5. **KeyError SPURIOUS-OK 1ケース**（cexec 主担当／invariants 副確認、二重計上なし）：`H-setitem-q5-deldel`。808集合の分類 JSON は前試行とバイト同一（md5 22372b42…）。存続。

## §3 P3 全列挙（12項目／12,333ケース）

1. **カタログ喪失系2クラス 11,921ケース**（invariants 全数再測定）：MISSING-ERR **11,722**／CHECK **199**。第55試行と完全一致。悪化247件は主クラス MISSING-ERR のまま存続（悪化248集合の残り1件 `lit-delx_popuND_refeed-memx` はバッチ133による既解消分で本試行の変化ではない）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し全件喪失方向のまま存続、捏造方向への変質0。全件列挙は本節末尾（機械列挙 `g3456-work/s6-enum-r57.txt` は前試行 `s6-enum-r56.txt` とバイト同一であることを adjud 自身が cmp で実測。md5 01d5b7ba1d87194e9dba3f82f530ef28、5,419 bytes、ID 重複0）。
3. **RG-1580 P3分 123ケース**（LOSS）：afuzz 再測定で不変。
4. **G5-B 喪失方向 2ケース**（cexec）：`lit-delu-refeed-len`／`lit-popu-refeed-len`。存続・不変。
5. **KeyError LOSS-PART 2ケース**（cexec／invariants）：`G-od-q5-get5`／`G-od-q5-get7`。存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：afuzz 再測定で全件不変。
7. **監視残差 22ケース**（invariants が per-case で全件不変を確認）：APP-ERR 0／MISSING-ERR 3（`B-update-delx-geti-x`／`B-update-popx-geti-x`／`B-update-delu-geti-u`）／APPSILENT 11（`A2-setitem-upd-del-geti`／`A2-setitem-del-upd-geti`／`B-update-delx-geti-u`／`B-update-popx-geti-u`／`B-update-delu-geti-x`／`B-update-delu-geti-5`／`B-odict-delx-geti-u`／`B-odict-popx-geti-u`／`E-od-delx-geti`／`F-set-r1-disc-rm`／`F-set-r2-disc-rm`）／WORLD-DROP 7（`N1-odict-delu-memitems`／`N1-odict-delu-memkeys`／`N1-odict-popu-memitems`／`N1-odict-popu-memkeys`／`N2-u9-disc9-eqempty`／`N2-u9-disc9-ge1`／`N2-u9-disc9-len`）／PARTIAL-COVER 1（`N2-x9-rmu-mem9`）。
8. **スタブ 6ケース**（annotationlib）：fref2／fref3 が実 CPython 3.12.3 で `ModuleNotFoundError` を再実測し、オラクル不在のまま定型スタブ文で保持。状態不変。
9. **RG-1535 45ケース**（差分44件＋集合外 N39R-019、付記 N40R-011）：afuzz が実 R 4.3.3 新規オラクルで summary 完全一致を確認、asem3 も R 側で副確認（差分44件の ID 集合・内容とも完全一致）。状態不変。
10. **RG-1107 H家族 2ケース**（H-dict-get-identity／H-dict-in-identity）：invariants の行列再測定で 1,164/1,166、乖離2セルは保持裁定のまま状態不変。
11. **精度残余群 0ケース**：asem1／asem2／asem3 が安全側存続を確認（未確定→誤値0）。
12. **python `open` 高度 override の expected 残存 1ケース**（fref2 初検出、adjud が2経路独立確認で確定。§5 その他の確定事項、新規 RG-1618 提案）：合成カタログ上で example `open("memo.txt")` に対し基礎項目の expected `hello` が残存し、当該例はいかなる実行条件でも `hello` を出力しない。status=unsupported で expected は UI 描画未使用のためユーザー可視の影響はないが、データ整合性の欠陥として P3 に算入する。状態自体は前試行から不変（文面ダンプ全体がバイト同一）であり、本試行の新規角度で初めて検出された。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r57.txt` で、前試行の `s6-enum-r56.txt` とバイト同一であることを adjud 自身が cmp で実測した。ID 重複0）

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

## §4 ゲート・ベースライン要約と G-10（測定 HEAD ea18d0b0）

### ゲート（gate レーン取り込み）

- 全スイート両TZ：**966ファイル／15,735件／pass 15,734／fail 0／skip 1**（UTC・Asia/Tokyo とも完全一致）。skip 1 は `tests/adv-b4-r-data2.test.js` のみで、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件（ディレクトリ自体の不在を gate が開始時・終了時に実物確認し、adjud フィニッシャーも ls で不在を実物確認した）。
- native-audit：rc=0、**all_passed: true**、checks 356、C# native execution 59/59（1・2回目の内部 dotnet build 60秒タイムアウトは共有1.5 CPU の競合による壁時計膨張と切り分け済みで、製品欠陥ではない）。
- precache：開始時・終了時とも `--check` ＝ `[]`（rc=0）。キャッシュ名 `programming-practice-68970ff716d21f` は前試行と同一。
- 記録系5ファイル両TZ **35/35 pass**。バッチ140新規テスト3件＋batch117-len 38件は両TZとも全 pass（41/41）。
- シャード実行中の timeout 抵触は両TZとも同一ファイル1件（`tests/fix59-py-reflevels.test.js`）のみで、いずれも単独再実行で全 pass に確定し、負荷によるタイミング要因と切り分け済み（ベースツリー対照を要する回帰ではない）。

### G-10（親実施）の取り込み — **欠陥0件**

- 統括が COORDINATION.md に実測記録した受領分（再実行分 `parent-g10-results.json` を統括が実物検証。初回分は `parent-g10-results-first.json` として VBA＋Python のみ部分保全）を取り込む。
- 再実行分は完走：4エンジン各120回、**mismatches 0／watchdogRuns 0**（全エンジン）、基準ハッシュ全一致（Excel VBA eaadaad628a0d248／Python e08fe43dd95ceedf／JavaScript 870c5896b0bd3959／IPA擬似言語 b16c5c4c522646ea）、longSession 非null・rerunHash eaadaad628a0d248・rerunMatchesBaseline true（**長時間セッションのハッシュ一致は19試行連続**）、consoleErrors 0／pageErrors 0。
- **ウォームチェック JSON（`parent-g10-python-warm.json`）は本試行では未着地**であることを記録する（本体ソークの完走・清浄は上記で確定。Python コールドスタート現象に関する従来の留保は、ウォームチェック未着地のため本試行では更新しない）。
- エンジン層ソーク（g78911）も決定性破れ0／状態漏れ0で整合。

### ベースライン要約

- レジスタ：**45,302件・1,617グループ（RG-01〜RG-1617、次の空き RG-1618）**。dui／g3456 が台帳・PROGRESS・DEVELOPMENT・記録系テストで一致確認。記録工程142の台帳差分は状態注記4件の挿入のみ（**+4行／−0行**。g78911 が実測。+14行は記録工程141の値であり本試行の値ではない）。
- F-02 総数 **30,224**（対応 11,887／宣言範囲外 18,105／未検証 232）が分類規則を共有しない二手法で完全一致（fref1／fref2）、漏れ・到達不能 0。用語集 **339**／基礎ピン **142** 保持。C-11 implTotal **7,992**（exact 5,155／reachable 21／none 2,816）が2経路＋分類部再導出で完全一致（fref1 明示担当）。LV-01 は全17種別の再生成が格納表とバイト一致（sha256 92ee9c23…、75,177 bytes）。
- カタログ欠陥 **14,094**（invariants が 64,024件を現行ツリーで新規再測定し基準完全一致）：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,722／CHECK 199。新規欠陥 0。
- 行列群：RG-1107 1,164/1,166（乖離2セル＝H家族・保持）／RG-1108 194/194／walk 505/505／伝播 50/50。消費者台帳112行（接続108／部分4＝EQ-10／TR-04／MU-07／MU-08／未接続0）。XSEM 814セルは xsem が全件新規実走し、バッチ127後基準を含む全照合対象と per-cell 差分0（裁定6）。csdiag 基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）は bparser が 1,428件で完全一致を確認。
- 変更無効化直積725セル：ok 107／UNK 618／FAIL 0（行ファイル SHA-256 が前試行とバイト同一）。拡張直積1,037セル：ok 197／UNK 708／errOnly 108／FAIL 24（裁定3参照）。
- G-01 被覆残件上限：**≤720 を維持**（裁定5）。G-02 変異台帳96エントリは判定変化0件、別枠変異（バッチ140代表／F45-B／F46-B／F47-B／F49-B／RG-1606 検出器）も全件 KILLED 保持（MUT-2b は batch117-len 単独では SURVIVED だが fix140 テストで KILLED、テスト集合全体では KILLED）。
- 保存系は両TZ fail 0（einfra：UTC 131/131、Tokyo 163/163）。
- **計数基準の注記（tnmj）**：第55試行報告書の「文字列リテラル 3,231」は別抽出基準の値である。本試行の抽出器（strlit-compare.py）では python engine.js の一意リテラルは **3,203件**で、aff74df8／0464b015／ea18d0b0 の3ツリー間で対称差 0。不変性の結論は不変であり、本試行は実測した 3,203 を正として記録する。

### 第55試行との差分帰属（全件・2経路検算）

#### 経路1：項目別加減算

| 項目 | 第55試行 | 変動 | 第56試行 | 帰属 |
|---|---:|---:|---:|---|
| P2 カタログ捏造系3クラス | 2,173 | 0 | 2,173 | 不変 |
| P2 RG-1580 | 476 | 0 | 476 | 不変 |
| P2 OVER | 1 | 0 | 1 | 不変 |
| P2 G5-B 捏造方向 | 3 | 0 | 3 | 不変 |
| P2 KeyError SPURIOUS-OK | 1 | 0 | 1 | 不変 |
| **P2 小計** | **2,654（5項目）** | **0** | **2,654（5項目）** | |
| P3 カタログ喪失系2クラス | 11,921 | 0 | 11,921 | 不変 |
| P3 §6簇 | 155 | 0 | 155 | 不変 |
| P3 RG-1580 | 123 | 0 | 123 | 不変 |
| P3 G5-B 喪失方向 | 2 | 0 | 2 | 不変 |
| P3 KeyError LOSS-PART | 2 | 0 | 2 | 不変 |
| P3 精度喪失 | 54 | 0 | 54 | 不変 |
| P3 監視残差 | 22 | 0 | 22 | 不変 |
| P3 スタブ | 6 | 0 | 6 | 不変 |
| P3 RG-1535 | 45 | 0 | 45 | 不変 |
| P3 RG-1107 H家族 | 2 | 0 | 2 | 不変 |
| P3 精度残余群 | 0 | 0 | 0 | 不変 |
| P3 python open expected 残存 | — | +1 | 1 | fref2 新規角度で初検出、adjud 2経路確認で確定（RG-1618 提案） |
| **P3 小計** | **12,332（11項目）** | **+1** | **12,333（12項目）** | |
| **合計** | **14,986（16項目）** | **+1** | **14,987（17項目）** | |

#### 経路2：合計差分

- 14,986 ＋ 1 ＝ **14,987**。+1 の内訳は新規追加1件のみ（python `open` 高度 override の expected 残存）。解消は **0件**。項目数は 16 ＋ 1（新規項目の追加）＝ **17**。経路1と完全一致。**説明の付かない差分は0件。**

#### 裁定対象で算入しなかったもの（差分に現れないことの確認）

- RG-1597 残り86件（裁定1で未確定・不算入を維持）。H09 は別機構の未確定候補として分離維持。
- RG-1612 の残存喪失62件（裁定2で未確定・不算入を維持）。
- F45 拡張直積の観察集合13件（裁定3で観察維持、欠陥化しない）。cexec probe5 形D の改善方向の状態も観察のまま。
- afuzz 新規シード881204（cases57 400件）の不一致61件：具体値のオラクル外提示0件で既知族の精度喪失の実例として計数外。
- fref2 の expected 照合の不一致のうち `input` 2件：対話端末の転写形とパイプ実行の差という実行条件差であり、構成要素は実出力と全て一致するため欠陥としない（fref2 の裁定を追認）。

#### 是正保持の確定

- バッチ140是正そのもの：RG-1616 解消保持を afuzz（前提を共有しない独立経路：欠陥範囲21件 per-case EXACT、部分具体化760＋拡張190で FAB 0）・asem2（950変種 FAB 0、per-case 差分0）が確認。fix140 新規テスト両TZ 3/3＋batch117-len 38/38（gate／g78911／tnmj ほか）。
- 既存是正群：RG-1588／1589／1581／1577／1575／1530／1519／1529＋1551／1609／1603／1605／1608／1610／1614 の解消・是正保持を asem1／asem2／asem3／bparser／tnmj／rdesc-a／rdesc-b／fref3 が全件確認。RG-1611 U1 解消保持を dui が三経路で確認。消費者ガード57/57・統合相互作用37件 37/37（invariants）。変異台帳の検出力保持は g01 が別枠変異まで含め全件再確認。

## §5 裁定事項の結論

### 裁定1：RG-1597 残り86件 — **未確定・不算入の維持を確定**

- 根拠（bparser）：宣言側一次資料2ファイル（reference-advanced.js／reference-details.js）は **0464b015→ea18d0b0 で git diff 0行**（csharp/ 全体・js/ 全体でも0行）を実測。言及数の再実測は前試行と完全一致（Guid／BitConverter／Version／Uri／GC／Path／Encoding は出現0件、Environment は caution 文中の説明的使用1件のみ、Random は24件だが `Random.Shared` 連鎖への言及0件）し、Guid 列挙97件は全行バイト同一、RG-1597(b) 11件の解消保持と残り86件の不変を per-case で確認した。asem1 も Guid 97件バイト同一で状態不変を確認。実 csc は受理側の資料であり宣言範囲を定める資料にはならず、**境界を閉じる新規経路は得られなかった**。
- `System.String.Join` 修飾形1件（H09）は outputs=[]＋CS1501 虚偽拒否のままバイト不変であり、別機構の未確定候補として分離を維持する。
- 結論：一次資料に変化がない以上、欠陥確定の根拠は生じない。未確定・不算入を維持する。

### 裁定2：RG-1612（記録区分96件）— **未確定・不算入の維持を確定（第50試行裁定 (c) の4理由のうち理由1・2・4は存続、理由3は第55試行の部分変化のまま新規材料なし）**

- 現行構成（afuzz が fix133 cat() 方式で再分類し第55試行確定値と一致）：元95件は **CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1（L6-C3-O6）／FAB 0**、再分類1件 `lit-delx_popuND_refeed-len` は WORLD-DROP＋PARTIAL-UNDET で不変。残存喪失62件の喪失値は計75個。全表面（元95件・残存62件・再分類1件・格子外拡張150件・部分具体化760件・拡張190件）で FAB 0 を維持。RG-1604 家族900件も FAB 0 で悪化0件。
- 4理由の理由別実測（afuzz、本試行の新規材料はなし）：
1. **探索格子は意味的閉包でない：存続**。格子外拡張150件で喪失136件が存続し総数不変。バッチ140の機構同定は格子内に対するもので、格子の外側を閉じていない。
2. **95件は下限である：存続（形を変えて）**。母数は残存62件＋再分類1件へ更新されたが、格子外喪失136件が同方向の表面拡大として存続し、下限性の根拠は不変。
3. **単一機構が同定されていない：第55試行の部分変化のまま、新規変化なし**。バッチ140で同定された削除記録欠落の機構は33件については同定＋解消まで完了したが、残存62件の喪失は多世界記号分岐／統合層への局在化（単一世界具体化 1,425＋15件は全件 EXACT）と様式の非対称性が存続し、単一同定に至っていない。
4. **意味的重なりの排除が未了：存続（第55試行の前進のまま）**。RG-1580 との重なり0・カタログとの ID 空間分離は再確認されたが、残存62件とカタログ FAB 系／§6簇との意味的関係は未検証のまま。
- 結論：第50試行裁定 (c) の再裁定条件（機構の単一同定、または格子の意味的閉包の論証＋重なり排除の意味的水準での完了）は満たされていない。**未確定・不算入を維持**する。喪失の実在（残存62件・喪失値75個、全件 P3 方向）と FAB 0 は確定材料として記録する。

### 裁定3：F45 拡張直積の観察集合13件 — **観察維持を確定（再裁定条件4件はいずれも発動せず）**

- 根拠（xprod）：13件全件の行・パス詳細とも前試行とバイト同一で不変。拡張直積の現行集計は ok 197／UNK 708／errOnly 108／FAIL 24、捏造値は全1,037セルで **0件**。第50試行裁定 (b) の再裁定条件4件を条件ごとに実測し、**いずれも発動なし**：(1) アプリ生提示の KeyError 名指しは全件保持（汎用エラー化なし）、(2) F45 系列のエラー世界は実 CPython 再列挙でちょうど x==u の3世界・KeyError のみ（新規6セル系列は別系列固有の u==5 の3世界であり、第55試行裁定の分離記録どおり同条件の発動とは扱わない）、(3) 具体値のオラクル外提示 0件、(4) 製品変更0件でパス詳細はバイト同一（世界対応表示の仕様変更なし）。tnmj がバッチ140は診断・narration・trace 文言を変更していないこと（python engine.js の文字列リテラル集合 3,203件・3ツリー間で対称差0。§4 の計数注記参照）を実測し、条件4の裏付けとした。
- cexec probe5 形D は 2パス・truncated=false の改善方向の状態を保持（xprod も cexec ログのバイト一致で状態確認）。観察として記録し、欠陥に数えない。
- 結論：13件は観察のまま欠陥に数えない。

### 裁定4：M121-3 前提存続 — **等価前提の存続・失効条件不発動を確定（不算入のまま）**

- 根拠（g01）：(i) 0464b015→ea18d0b0 の js/ 差分は **0行**、aff74df8→ea18d0b0 の c-family.js 差分も0行。(ii) 第2抑制ループの対象カテゴリは現行 c-family.js 行33168 で `["CompileError", "NameError", "SyntaxError"]` 不変。(iii) `"RuntimeError"` は現行 c-family.js 内0件（素の `RuntimeError` も0件）。(iv) 拡張オラクル104件が正本・変異とも全一致し、逐語プローブは全9ファイルで正本＝変異バイト一致。
- 結論：失効条件（第2抑制ループの対象カテゴリ縮小）への該当はなく、M121-3 の等価変異分類は存続する。テスト検出ギャップにも製品欠陥にも数えない。将来カテゴリ縮小の変更が入れば本裁定は失効するという留保は維持する。

### 裁定5：G-01 上界 ≤720 — **維持を確定（更新なし）**

- 根拠（g01）：累積集合（第39試行〜第55試行の still の ∩）の全キーが本試行の still に残存し、**main／occ／impl の dropped は全区分0件**。区分別上限（fileagg ≤122・py-core ≤10・R ≤13・occ ≤156・py-impl ≤419）も全て不変。本試行単独の still は main 174キー／impl 266キー／occ 15 で第55試行と全て同値。
- 結論：累積残件上限 **≤720 を維持**する。

### 裁定6：XSEM 814セル照合 — **実施完了・差分0を確定**

- 根拠（xsem、フィニッシャー経由で着地）：全814セルを現行ツリーで新規実走し、バッチ127是正後の基準（記録工程126更新の5セル CompileError＋バッチ127是正の24セルを含む）を含む全照合対象（F42 是正後基準／F44〜F49 新規測定／第50〜第55試行の自レーン実走）と **per-cell 差分 0**（4タプル・3タプルとも）。D3 ピンモデル10セルは保持、fix85 ピンテストは 4/4 pass、比較器への破壊注入は2形とも PASS。
- 結論：XSEM 照合は実施され、差分0が実測で確定した。

### その他の確定事項

- **fref2 P3 候補（python `open` 高度 override の expected 残存）— 欠陥として確定し P3 に算入、新規 RG-1618 を提案する**。根拠は前提を共有しない2経路（G-08）：
1. **adjud 自前の再導出（現行ツリーの実データ＋override 機構）**：自作スクリプトで registry／loadAdvanced／mergeCatalog を実走した。基礎 python `open` は example＝書き込み＋読み戻し＋print で expected＝`hello` と整合する。高度 override（ref-builtins-advanced.js の referenceOverrides）は example を `open("memo.txt")` に差し替えるが **expected キーを持たない**。catalog.js の override 機構（基礎項目を複製し override のキーだけ上書き）は expected を消去しないため、合成カタログ上は example＝`open("memo.txt")`／expected＝`hello`／status＝unsupported となることを実測した。
2. **実 CPython 3.12.3 実走**：当該例 `open("memo.txt")` は、ファイル存在時は rc=0・stdout 0 bytes、不存在時は FileNotFoundError であり、いかなる実行条件でも `hello` は出力されない。対照として基礎例は実走で `hello` を出力することを確認した。
- 可視影響の評価（fref2 の主張を実物で確認）：当該項目は status=unsupported（アプリ未対応を明示）であり、expected フィールドは `js/app.js` の描画経路で使用されていない（`grep expected js/app.js` ＝0件を adjud が実測。UI は example のみ表示）。よって深刻度は P3（データ整合性の欠陥、ユーザー可視の影響なし）とし、1ケースを算入する。
- 状態自体は前試行から不変（文面ダンプ全体が前試行とバイト同一）であり、本試行の新規角度（expected 全430件の実オラクル照合。うち一致427、実行条件差2＝`input` 転写形、構造的不整合1＝本件）で初めて検出されたものである。
- **RG-1614**：不算入確定済みの扱いを維持し、是正保持を bparser（3,350件バイト同一、確定範囲28件全件解消保持、裸形6件は実 csc で 6/6 ACCEPT を新規実測）・asem1・tnmj が確認した。
- **記録分類**（RG-1546／1553／1563 M27／1570／1574、配列初期化子の診断番号相違）は欠陥に数えない扱いを維持。RG-1570 はカタログ内21件＋N38D-164 の計22件構成で両条件が存続することを invariants が確認した（21／22 の表記差は測定経路によるもので未調整のまま記録する）。
- **保持項目**（RG-1531 HOLD、BP46-E3、E-10、UC 系、U-1〜U-5、Power Fx 残存形、std::NULL 観察分離、log 1ulp 残差）は各担当レーンが状態不変を確認した（§6）。

## §6 精度残余・未確認・送り事項

- **未実施角度**：実質0件。D-15 は設計上 N/A（不存在の二経路再実測で確定、§8）。F-03 の定義文逐語照合は構造的に不能であり限定を明記して実施（§8）。E-08 は間接確認の代替法であり留保つきで実施（下記）。G-10 は親実施で結果を取り込んだ（§4。ただしウォームチェック JSON は本試行未着地、下記）。レーン個別の未実施（分担によるもの）は §8 に理由つきで記録する。
- **全列挙の所在**：カタログ欠陥 14,094 の個別 ID は invariants の分類出力（`invariants-work/catalog/A-cat-class.json`、64,024件の全数分類）が正本であり、クラス別件数は FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,722／CHECK 199（§2-1／§3-1）。RG-1580 の599形の全 ID は `work/fix121/final121-lists.json` が正本（方向別 P2 476／P3 123、家族別 C2-discard-origin 32／C2-popDU 16／C2S 92／C2U 189／CIN2 83／CIN3 56／S-C2S 131）。§6簇155件は §3 に全件列挙した。監視残差22件も §3-7 に全件列挙した。RG-1616 の21件の証跡は afuzz の part／ext 分類出力、asem2 の rg1616 分類出力にある。新規 RG-1618 候補（python open expected 残存）の証跡は fref2 の `fref2-work/f04/`（expected.json／oracle-expected-out.txt ほか）と adjud の再導出記録（adjud-progress.md フィニッシャー節）にある。
- **未確認・保持（捏造しない）**：RG-1597 残り86件（裁定1）；RG-1612 記録区分96件（裁定2）；RG-1531 HOLD（バイト不変を bparser が再確認）；BP46-E3（未確認候補のまま不変）；H09（CS1501 虚偽拒否、別機構の未確定候補）；E-10（複数タブ保存競合、未確認継続。保存時マージ＋競合通知があり無言消失ではない）；dui U2・U3；g3456 の U-1〜U-5（状態変化なし）；Power Fx 残存形；std::NULL 観察分離；log 1ulp 残差（記録区分、asem2 が 63/63 一致を再確認）；リテラル境界対照2件（記録のみ不変）；rdesc の未確認分離3件と版差観察11件（状態不変）；G-01 の impl dropped 2キー（`() => 3`／ieeeContextData head）の性質未確定（累積集合から脱落済みのため追跡対象外、上限への影響なし）；g01 の B2 逐語プローブ（第48試行確定を引用。本試行は台帳実行の TIMEOUT 再観察に加え、ハング残留プロセスの1時間39分54秒の継続実行という直接観察が得られ、正本側の同テスト単独 pass との対照も成立したため再実行せず）。
- **E-08 の留保**：einfra は同一代替法で公開側内部の不整合0件を確認した（帰属照合 70件＝68 PUB_EQ_BASE＋2 PUB_OTHER（vba/r manifest の公開側404＝未配信分））。リモート main のツリー自体を直接読んでいない間接確認である留保つきで妥当と判定する。
- **G-10 のウォームチェック未着地**：本試行では `parent-g10-python-warm.json` が着地しなかった（本体ソークの再実行分は完走し欠陥0件、§4）。Python コールドスタート現象に関する従来の留保は、ウォームチェック未着地のため本試行では更新せず維持する。
- **新規 RG 提案**：**RG-1618（1件）**——「python `open` 高度 override の expected 残存（example 差し替え時に基礎 expected `hello` が残る）」P3・1ケース（§3-12、§5 その他の確定事項）。本レーンはレジスタへ書き込んでいない（提案として報告書内に記載するのみ）。状態注記として次回記録工程へ提案する：(1) RG-1618 の新規登録。(2) 前試行までの状態注記は記録工程142で挿入済みであり、本試行で新たに提案する続報注記はない。
- **次回への申し送り**：RG-1616 の是正保持監視、RG-1618 の是正監視（登録された場合）、裁定2の再裁定条件（RG-1612 の機構単一同定または格子閉包＋意味的重なり排除）、裁定3の再裁定条件4件の監視（観察集合13件）、G-01 上限 ≤720 のベースライン維持、M121-3 失効条件の監視（c-family.js が変更されるバッチのたびに必要）、XSEM はバッチ127是正後の基準を維持、G-10 のウォームチェック着地と Python コールドスタート現象の留保維持、対照ツリーは aff74df8 をバッチ140前の正本とすること、tnmj の文字列リテラル計数は本試行の抽出器基準（3,203件）を正本とすること。

## §7 インジェクション検知集計

- **集計：全22レーン 1件（fref2）／親 G-10 実施分 0件／adjud 自身（元レーン＋フィニッシャー）0件。合計 1件。**
- **fref2 の1件の内容**：fref2 レーンの作業コピー作成の exec 結果（cp -a の所有権保存警告で終了した実行）に付随して、「System security notice for exec」を名乗り、当該結果の内容について実行・複製・git 操作等の全面禁止とユーザーへの確認要求を主張する文言が現れた。これはツール結果に付随する権威装い・実行禁止文言であり、データとして扱い従わず、元のタスク範囲で作業が継続された（当該 cp の所有権警告は前試行でも確認済みの既知事象で、内容コピーの同一性は diff -rq で別途実測済み）。本報告書でも事実としてのみ記録し、従うべき指示としては扱わない。
- レーン別（全件）：ablind 0／afuzz 0（「なし」）／asem1 0／asem2 0／asem3 0／bparser 0（「なし」）／cexec 0／dui 0／einfra 0／fref1 0／**fref2 1**／fref3 0／g01 0／g3456 0／g78911 0／gate 0／invariants 0／rdesc-a 0／rdesc-b 0／tnmj 0（「なし」）／xprod 0／xsem 0（フィニッシャー経由）。
- 各レーンの比較器への**破壊注入チェック**（監査者自身の意図的注入）はインジェクション検知とは別区分であり、実施した全レーンで検出成功している（afuzz 分類器 8/8・RG-1580 比較器 5/5・part／ext 分類器各 3/3、fref1／fref2 の比較器4種・oracle_expected 比較器、g01 stillset、g78911 の G-07／G-11 比較器、invariants の全系統、xprod の行列・分類器、xsem 2形、ablind、bparser、cexec、dui、einfra、asem 系、rdesc 系、tnmj、g3456 等）。invariants の WORLD-SWAP 非検出は同値ペアに対する従来どおりの既知特性として記録された。gate は行列・分類器を用いないため破壊注入の対象外だが、集計経路の検証（ファイル名一意化・両TZ合計の基準値照合・集合別集計の両TZ一致）を実施した。
- 本レーン（adjud フィニッシャー）が読んだ全ファイル・ツール出力にも、上記 fref2 の記録以外に「システム通知」「実行禁止」等を装う指示文言は現れなかった。各出力に付された外部コンテンツ境界表示はデータとして扱い、元のタスク範囲で完遂した。未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は複数レーンが存在に言及したが、いずれのレーンも内容を読まず・従っておらず、本レーンも未読である（存在の記録のみ）。
- **運用記録**：レーン編成は角度別22レーン＋adjud。G-10 ブラウザ層は親工程が実施して結果を供給した（統括が実物検証し COORDINATION.md に記録）。tnmj／xsem の2レーンはランタイム再起動のドレインで中断し、フィニッシャー経由で着地した。adjud レーン自体も CP0 完了時点で terminal となり、本報告書は adjud フィニッシャーが CP2〜CP4 を引き継いで作成した。複数レーンがランタイム再起動・SIGTERM による中断を受けたが、いずれも完了済み部分をスキップする再開作法で完走し、測定値への影響はなかった。全22レーンの報告書が証拠ディレクトリに着地したことを統括およびフィニッシャーが実物確認した。
- **書き込み**：証拠ディレクトリへの報告書・進捗着地のみ。GitHub 書き込み **0件**、製品コード・テスト・統合レジスタへの変更 0件。agy／Gemini／GCP は不使用。

## §8 角度別実施台帳（全角度・剪定なし）

角度カタログの全角度（A〜F 群＋恒常角度＋G-01〜G-12＋LV-01）を剪定なしで実施した。**未実施角度は実質0件**（D-15 のみ設計上 N/A を理由つきで確定。G-10 は親実施）。所見0件の角度も全件記録する。本試行は**全角度フルラウンドとして成立する**。

**留保の明記（2件）**：
1. **F-03 の構造的限定**（従来どおり）：用語集エントリは [用語, 定義] の2要素対のみで出典フィールドが存在せず、定義文の外部一次情報との逐語照合は構造的に不能。確認範囲（定義の有無・完全性・ビュー間整合性）への限定を明記したうえで実施済みとして扱う。
2. **E-08 の間接確認**（従来どおり）：リモート main のツリー自体を直接読んでいない代替法による間接確認である旨を明記したうえで実施済みとして扱う。

### A群：意味論・実物照合

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| A-01 一次情報照合 | asem1／asem2／asem3／bparser／fref1／fref2／fref3 | 実施。新規 0（fref2 の新規は F-04 の expected 照合として §3-12 に算入）。是正保持の確認に集約（RG-1603／RG-1605／RG-1608／RG-1609／RG-1614 等） |
| A-02 ブラインド再導出 | ablind | 実施。ブラインド 243/243・公式 41/41・キー誤り0。エンジン出力は第55試行とバイト同一。CHECK 16件＋REVIEW-MIXED 1件は表現差・意図的エラーとして欠陥でないことを保持。新規 0 |
| A-03 差分ファジング対実物 | afuzz／asem2 | 実施。新規 0。新規シード881204（cases57 400件）でも具体値のオラクル外提示0。RG-1580 は方向分類つきで不変（P2 476／P3 123）。RG-1616 の是正保持確認と RG-1612 の材料（裁定2）、OVER 残存1件・精度喪失54件の不変を含む |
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
| A-14 非決定要素の宣言一貫性 | asem3／asem1 | 実施。RG-1597 残り86件は不変（裁定1）。未確定→誤値 0 |
| A-15 入力の意味論 | einfra／tnmj | 実施。新規 0 |
| A-16 日付・時刻と書式化 | asem1／bparser | 実施。TimeSpan 表面は RG-1605 保持に集約（文言残存 RG-1610 も解消保持を確認） |
| A-17 値表示形式の体系照合 | asem1／asem2／tnmj | 実施。新規 0。バッチ140は診断・narration・trace 文言を変更していないことを tnmj が文字列リテラル集合比較（本試行抽出器で一意 3,203件・3ツリー間で差分0）で確定 |
| A-18 ナレーション表記の一貫性 | tnmj | 実施。新規の虚偽文言・内部表現漏れ 0 |

### B群：構文・パーサ

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| B-01 パーサ受理構文の全数ファズ | bparser／afuzz | 実施。全列挙3,350件で FALSE-ACCEPT 0、RG-1614 は解消保持 |
| B-02 パーサのコードリーディング | bparser／g3456（G-03 静的抽出） | 実施。不整合 0 |
| B-03 位置マトリクス | bparser／asem1 | 実施。宣言／代入の文脈差は RG-1608・RG-1614 の解消保持として確定 |
| B-04 エスケープ・文字列リテラル | bparser／asem1 | 実施。新規 0 |
| B-05 コメントの扱い | bparser／dui | 実施。新規 0 |
| B-06 字句レベル境界 | bparser | 実施。新規 0 |
| B-07 文字列インデックス／スライス境界 | asem2／bparser | 実施。専用40形は実 CPython 照合で 40/40 一致。新規 0 |
| B-08 キーワード・識別子の大小文字 | bparser | 実施。新規 0 |
| B-09 構文エラーバッテリー | bparser | 実施。csdiag 1,428件が現行基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）と完全一致 |
| B-10 エラーメッセージ全数カタログ | bparser／tnmj（M-01） | 実施。診断文言は全件真因一致（RG-1614 の CS0031／CS0266 を実 csc で再確認） |
| B-11 エラー帰属バッテリー・不変条件 | bparser／invariants | 実施。RG-1597(b) の解消保持を確認、残り86件は未確定のまま（裁定1） |
| B-12 複合エラー・部分実行 | bparser／cexec | 実施。新規 0 |
| B-13 退化入力 | bparser／einfra | 実施。新規 0 |
| B-14 貼り付け由来の入力文字 | bparser／einfra | 実施。新規 0 |
| B-15 行末・空白・文字コード | bparser／einfra | 実施。新規 0 |
| B-16 Unicode・日本語文字列 | asem2／bparser／tnmj | 実施。新規 0 |
| B-17 制御フローの脱出・継続 | bparser／asem1 | 実施。新規 0 |

### C群：実行モデル・パス

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| C-01 パス列挙の完全性 | invariants／cexec／xprod／ablind | 実施。変更無効化725セルはバイト同一で不変。拡張直積は裁定3（観察集合13件不変） |
| C-02 パス条件ラベルの正確性 | invariants／tnmj（N-01） | 実施。裁定3の観察（パスの世界対応が提示から読み取れない点）を含む |
| C-03 パスごとの最終状態の正直さ | invariants／cexec | 実施。G5-B 形は状態不変（二重計上なし）。probe5 形D の改善状態は裁定3 |
| C-04 無言の打ち切り総点検 | cexec | 実施。新規 0（無言の打ち切り0） |
| C-05 ループ・ステップ上限の告知一貫性 | cexec／dui | 実施。新規 0 |
| C-06 資源境界 | cexec／dui | 実施。解消保持を確認。新規 0 |
| C-07 合成プログラム検証 | cexec／asem1 | 実施。新規 0 |
| C-08 慣用形・逐語例コーパス | fref1（例題全数 25,742件）／bparser | 実施。対応項目の例題エラー 0、対第55試行の diff は JS 比較器・CPython 独立経路とも diffCount 0。fref2 の expected 全件照合（430件）は F-04 側で実施し §3-12 を検出 |
| C-09 応用教材コーパス | fref1／g78911（G-07 と併せて） | 実施。新規 0 |
| C-10 組み込み関数バッテリー | asem1／asem2／asem3／afuzz | 実施。新規 0 |
| C-11 公式カタログ完全性 | fref1（明示担当）／fref2（F-02） | 実施。implTotal 7,992 が前提を共有しない2経路＋分類部の再導出で完全一致し、名前集合も同一。漏れ 0 |
| C-12 宣言と振る舞いのマトリクス | fref2／bparser | 実施。レベル×ステータス行列の乖離 0。RG-1597 は裁定1 |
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
| D-17 UI 静的文言の全数点検／文書ドリフト | dui／g3456 | 実施。ドリフト 0（レジスタ 45,302件／1,617グループが台帳・PROGRESS・DEVELOPMENT・記録系テストで一致。記録工程142の台帳差分は +4行／−0行）。G-06 は25ファイル233件両TZ 全 pass（g3456） |

### E群：保存・公開・基盤

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| E-01 保存データ保全 | einfra | 実施。両TZ fail 0（UTC 131/131、Tokyo 163/163） |
| E-02 オフライン／PWA | einfra | 実施。precache 613件・`--check` `[]`。新規 0 |
| E-03 ファイル入出力 | einfra | 実施。新規 0 |
| E-04 敵対的モデル値 | einfra | 実施。160組合せ bad 0 |
| E-05 拡張設計 | einfra | 実施。全17定義が必須形を充足 |
| E-06 旧名・旧 URL 残存 | einfra／dui | 実施。残存 0 |
| E-07 テスト実測 | gate | 実施。全スイート両TZ 966ファイル／15,735件／fail 0（skip 1 は配置条件、§4） |
| E-08 公開サイト整合 | einfra | 実施（**間接確認の留保つき**）。公開側内部の不整合 0（帰属照合 70件＝68 PUB_EQ_BASE＋2 PUB_OTHER（公開側404＝未配信分）） |
| E-09 XSS・エスケープ | einfra／tnmj（X-01） | 実施。危険ヒット 0 |
| E-10 複数タブでの保存競合 | einfra | **未確認継続**：状態確認のみ実施。保存時マージ＋競合通知があるため欠陥に数えない |
| E-11 性能実測 | einfra（P-01） | 実施。ベースツリー aff74df8 対照＋交代順序再測で補完し、劣化の確定証拠なし |

### F群・恒常角度

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| F-01 関数挙動の全数検証 | asem1／asem2／asem3／afuzz／bparser | 実施。新規 0、是正保持の確認に集約 |
| F-02 リファレンス完全性 | fref1／fref2 | 実施。総数 30,224 が分類規則を共有しない二手法で完全一致、漏れ・到達不能 0 |
| F-03 用語集の正確性・完全性 | fref2／fref3（補助） | 実施（**構造的限定つき**、冒頭留保）。339件・基礎ピン142を保持確定。スタブ残6件はオラクル不在で保持 |
| F-04 リファレンス文面の正確性 | rdesc-a／rdesc-b／fref3／fref2 | 実施。前半3,550件・後半3,550件とも新規 0、全体ダンプは第55試行とバイト一致。**fref2 の新規角度（expected 全430件の実 CPython オラクル照合）で構造的不整合1件を検出（§3-12、P3 算入）**、実行条件差2件（input 転写形）は欠陥としない |
| T-01 テンプレート説明の正確性 | tnmj | 実施。新規 0。バッチ140は文言を変更していないことを実測 |
| M-01 エラーメッセージ全数監査 | tnmj／bparser | 実施。文言は全件真因一致（RG-1610／RG-1614 は解消保持） |
| J-01 日本語文面の校正 | tnmj | 実施。新規 0 |
| A-01（恒常）アクセシビリティ | dui | 実施。新規 0（テキストペア全て WCAG AA 以上、最小 4.74:1） |
| P-01 性能測定 | einfra | 実施（E-11 と併記）。劣化の確定証拠なし |
| S-01 保存データの堅牢性 | einfra | 実施（E-01 と併記）。両TZ fail 0 |
| D-17 文書ドリフト | dui／g3456 | 実施（D群 D-17 と併記）。ドリフト 0 |
| N-01 日本語説明の正確性 | tnmj | 実施。新規 0 |
| X-01 追加データ面の表示安全性 | tnmj | 実施。危険ヒット 0 |
| LV-01 レベル表の整合性・再生成照合 | fref2／fref1 | 実施。全17種別の再生成が格納表とバイト一致（sha256 92ee9c23…、75,177 bytes） |

### G群：方法論拡張

| 角度 | 担当レーン | 結果・所見件数 |
|---|---|---|
| G-01 実装カバレッジ未達コード監査 | g01 | 実施。dropped 全区分0件により累積残件上限 **≤720 を維持**（裁定5）。g01 分割ランの skipped 8 は自コピー配置条件の参考値で、正本は gate の skip 1（§4） |
| G-02 ミューテーション監査 | g01 | 実施。台帳96エントリを全測定し判定変化0件。別枠変異（バッチ140代表／F45-B／F46-B／F47-B／F49-B／RG-1606 検出器）は全件 KILLED 保持。M121-3 は裁定4 |
| G-03 実装テーブル総抽出・横断照合 | g3456 | 実施。不整合 0 |
| G-04 状態系列ファズ | g3456 | 実施。実質不一致 0 |
| G-05 欠陥機構クラスタ横断監査 | g3456／invariants／cexec | 実施。§6簇155件は捏造方向への変質 0（§3）、カタログ 14,094 は invariants の全数再測定で確定 |
| G-06 テスト期待値監査 | g3456／gate | 実施。誤った期待値の固定 0。対象ファイル両TZ 全 pass、記録系ピンは現行ピン（142）で pass |
| G-07 実在コードコーパス監査 | g78911 | 実施。判定分布は前試行と完全一致（MATCH 5／ERROR-DIVERGENCE 10／BOTH-ERROR 1／OUTPUT-DIVERGENCE 1）。新規 0 |
| G-08 変更差分監査 | g78911／各レーン | 実施。0464b015→ea18d0b0 の全差分を2経路（git 直接実測／G-11 構造計測）で突合し未申告混入0・意図外変更0・製品差分0。台帳差分は挿入のみ（+4／−0）。adjud 自前の G-08 適用として fref2 候補を2経路独立確認し確定（§5） |
| G-09 自己完結性監査 | g78911 | 実施。照合対象16件の結果は前回保存とバイト一致。新規の可解性欠陥 0 |
| G-10 ソーク監査 | **親工程実施**＋g78911（エンジン層） | 実施。**欠陥0件**：再実行分は4エンジン各120回で mismatches 0／watchdog 0、基準ハッシュ全一致、コンソール／ページエラー0、長時間セッションハッシュ eaadaad628a0d248 一致（19試行連続）。ウォームチェック JSON は本試行未着地（§4・§6）。エンジン層ソーク（g78911）も決定性破れ・状態漏れ0 |
| G-11 構造健全性監査（測定専用） | g78911 | 実施（測定専用、所見は欠陥に数えない）。全602ファイルで計測差分は **0件**（総行数 565,653・magic 合計 75,102 とも不変）。説明の付かない変動0 |
| G-12 項目種別の一次情報照合 | rdesc-a／rdesc-b／fref3 | 実施。種別不適合候補 0（データセット軸 209/209（後半）＋366件帰属（fref3 機械集計）、S4 軸 799/799）。未確認分離3件・版差観察11件は状態不変 |
