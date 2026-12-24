# 第57試行 全体監査報告書（MUSE-CONV-R58-AUDIT-57）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **e08c2b35**（F53-B 確定コミット。製品コード js/ はバッチ144製品コミット **e6282988** と同一であることを統括および各レーンが `git diff e6282988 e08c2b35 -- js/` ＝0行で実測。実ツリー HEAD 033f29c0 は統括の報告書骨格コミットで、`git diff e6282988 HEAD -- js/` ＝0行も各レーンが実測）。
- 役割：全22レーンの報告書を取り込み、裁定事項1〜6＋RG-1618 の解消確定を行い、最終集計を正本として確定させる（adjud レーンの確定本文を正本として統合）。**G-10（ブラウザ層ソーク）は親工程が並行実施し、その結果（欠陥0件）を統括が本報告書の §4 へ統合済み**であり、本報告書は全角度完走の完成形である。
- 前試行（第56試行）の確定集計：P1＝0項目／0ケース、P2＝5項目／2,654ケース、P3＝12項目／12,333ケース、合計 17項目／14,987ケース。
- 本試行までの製品変更はバッチ144のみ（RG-1618 是正：catalog.js の null 明示削除意味論＋python open override への `"expected": null` 指定、製品コミット e6282988）。記録工程145はレジスタ挿入のみ（+10行／−0行）。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝5項目／2,654ケース、P3＝11項目／12,332ケース、合計 16項目／14,986ケース。**
- **本試行の新規欠陥検出：0件**（全22レーンからの新規検出は0件。新規の欠陥確定主張は発生しなかったため、G-08 の作法による adjud 自前の算入可否検証を要する対象は生じなかった）。
- **解消の確定：1件**——第56試行 P3 項目12「python `open` 高度 override の expected 残存 1ケース（RG-1618）」がバッチ144で解消したことを、fref2 の現行ツリーでの expected 全件照合（対象429件・構造的不整合0）に基づき確定し、集計から除外した（§3・§5）。
- **収束判定：非収束**。実質的欠陥（16項目／14,986ケース）が残存するため、「全体監査2回連続オール0件」のカウントは開始されない。
- 裁定事項1〜6は全件確定した（§5）。G-10（親実施）は**欠陥0件**で統合済みであり、本判定に含む（§4）。
- 2経路検算（項目別加減算／合計差分）は完全一致し、**説明の付かない差分は0件**（§4）。
- プロンプトインジェクション検知は全レーン合計 **0件**（§7）。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全22レーンのいずれも P1 相当の新規検出・存続項目を報告していない（G-10 も欠陥0件で P1 相当なし）。

## §2 P2 全列挙（5項目／2,654ケース）

1. **カタログ捏造系3クラス 2,173ケース**（invariants が現行ツリーで 64,024件を全数再測定し確定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **994**。第56試行値と完全一致（対 r57 の per-case 差分0件・分類差分0件、主クラス遷移はバッチ140帰属の解消4件のみで本試行の新規遷移0件。バッチ144は本分類集合に影響せず遷移0）。状態不変。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz が 4,770形＋599形を再測定し、分類・方向別・家族別とも第56試行と完全一致（fresh_vs_fixed_diff 0、回帰0件）。状態不変。
3. **OVER 1ケース**：`N38S-001` のみ存続（afuzz が cases38・over7 の双方で同一件を確認）。状態不変。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1 `lit-delu_popx-refeed-items`＋形C 捏造 KeyError パス2件。per-case で存続・不変（g3456 も副確認し分類一致）。
5. **KeyError SPURIOUS-OK 1ケース**（cexec 主担当／invariants 副確認、二重計上なし）：`H-setitem-q5-deldel`。808集合の分類 JSON は前試行とバイト同一（md5 22372b42…）。存続。

## §3 P3 全列挙（11項目／12,332ケース）

1. **カタログ喪失系2クラス 11,921ケース**（invariants 全数再測定）：MISSING-ERR **11,722**／CHECK **199**。第56試行と完全一致。悪化247件は主クラス MISSING-ERR のまま存続（悪化248集合の残り1件 `lit-delx_popuND_refeed-memx` はバッチ133による既解消分で本試行の変化ではない）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し全件喪失方向のまま存続、捏造方向への変質0。全件列挙は本節末尾（機械列挙 `g3456-work/s6-enum-r58.txt` は前試行 `s6-enum-r57.txt` とバイト同一であることを adjud 自身が cmp で実測。md5 01d5b7ba1d87194e9dba3f82f530ef28、5,419 bytes、ID 重複0）。
3. **RG-1580 P3分 123ケース**（LOSS）：afuzz 再測定で不変。
4. **G5-B 喪失方向 2ケース**（cexec）：`lit-delu-refeed-len`／`lit-popu-refeed-len`。存続・不変。
5. **KeyError LOSS-PART 2ケース**（cexec／invariants）：`G-od-q5-get5`／`G-od-q5-get7`。存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：afuzz 再測定で全件不変。
7. **監視残差 22ケース**（invariants が per-case で全件不変を確認）：APP-ERR 0／MISSING-ERR 3（`B-update-delx-geti-x`／`B-update-popx-geti-x`／`B-update-delu-geti-u`）／APPSILENT 11（`A2-setitem-upd-del-geti`／`A2-setitem-del-upd-geti`／`B-update-delx-geti-u`／`B-update-popx-geti-u`／`B-update-delu-geti-x`／`B-update-delu-geti-5`／`B-odict-delx-geti-u`／`B-odict-popx-geti-u`／`E-od-delx-geti`／`F-set-r1-disc-rm`／`F-set-r2-disc-rm`）／WORLD-DROP 7（`N1-odict-delu-memitems`／`N1-odict-delu-memkeys`／`N1-odict-popu-memitems`／`N1-odict-popu-memkeys`／`N2-u9-disc9-eqempty`／`N2-u9-disc9-ge1`／`N2-u9-disc9-len`）／PARTIAL-COVER 1（`N2-x9-rmu-mem9`）。
8. **スタブ 6ケース**（annotationlib）：fref2／fref3 が実 CPython 3.12.3 で `ModuleNotFoundError` を再実測し、オラクル不在のまま定型スタブ文で保持。状態不変。
9. **RG-1535 45ケース**（差分44件＋集合外 N39R-019、付記 N40R-011）：afuzz が実 R 4.3.3 新規オラクルで summary 完全一致を確認、asem3 も R 側で副確認（差分44件の ID 集合・内容とも完全一致）。状態不変。
10. **RG-1107 H家族 2ケース**（H-dict-get-identity／H-dict-in-identity）：invariants の行列再測定で 1,164/1,166、乖離2セルは保持裁定のまま状態不変。
11. **精度残余群 0ケース**：asem1／asem2／asem3 が安全側存続を確認（未確定→誤値0）。

（第56試行 P3 項目12「python `open` 高度 override の expected 残存 1ケース（RG-1618）」は本試行で解消を確定し除外した。§4 の差分帰属・§5 の RG-1618 解消確定を参照。）

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r58.txt` で、前試行の `s6-enum-r57.txt` とバイト同一であることを adjud 自身が cmp で実測した。ID 重複0）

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

## §4 ゲート・ベースライン要約と G-10（測定 HEAD e08c2b35）

### ゲート（gate レーン取り込み）

- 全スイート両TZ：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（UTC・Asia/Tokyo とも完全一致し、現行ベースラインと一致）。skip 1 は `tests/adv-b4-r-data2.test.js` のみで、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件（ディレクトリ自体の不在を gate が開始時・再開時・終了時の3回実物確認）。
- native-audit：rc=0、**all_passed: true**、checks 356、C# native execution 59/59、python_execution 217（1回目で確定）。
- precache：開始時・終了時とも `--check` ＝ `[]`（rc=0）。なおローカルのキャッシュ名はバッチ144の precache 再生成により `programming-practice-8de05c5f353a7f` へ変化している（einfra 実測。件数613＝assets 142＋lazy 471・分類は不変）。
- 記録系5ファイル両TZ **35/35 pass**。バッチ144新規テスト7件・バッチ140新規テスト3件・batch117-len 38件は両TZとも全 pass（48/48）。
- シャード実行中の timeout 抵触は両TZとも同一3ファイル（`tests/fix59-py-reflevels.test.js`／`tests/conv-r9-xpath.test.js`／`tests/muse-conv-r2-pyengine.test.js`）のみで、いずれも単独再実行で全 pass に確定し、共有1.5 CPU 競合によるタイミング要因と切り分け済み（ベースツリー対照を要する回帰ではない）。

### G-10（親実施）— **欠陥0件（統合済み）**

- 実施：親工程がローカルサーバ（repo-reffix、ポート8931）＋ Playwright headless shell で実施。各エンジン120回実行。証拠は `work/conv-r58-evidence/parent-g10.md`／`parent-g10-results.json`／`parent-g10-python-warm.json`。完了条件（longSession 非null・全4エンジンの結果フィールド完備）を確認済み。
- 判定：**欠陥 0件**（第38試行から20回連続）。

| エンジン | baselineHash | mismatches | watchdogRuns | baselineWatchdog | localStorage |
|---|---|---|---|---|---|
| Excel VBA | eaadaad628a0d248 | 0 | 0 | False | 1385 → 1385（不変） |
| Python | f45142be6d339d47（タイムアウト側） | 82 | 38 | **True** | 1790 → 1812 |
| JavaScript | 870c5896b0bd3959 | 0 | 0 | False | 4168 → 4168（不変） |
| IPA擬似言語 | b16c5c4c522646ea | 0 | 0 | False | 1907 → 1907（不変） |

- longSession：rerunHash `eaadaad628a0d248`、rerunMatchesBaseline True。consoleErrors 0／pageErrors 0。
- **Python のコールドスタート観察（欠陥ではない）**：本体ソークで Python のベースライン自体が起動ウォッチドッグに到達した（第53試行と同型の最強度出現）。mismatches 82／watchdogRuns 38 は、その正直なタイムアウト提示を基底とした集計上の差異であり、誤値・破損はない。ウォームチェック（別セッション）では試行1〜6がウォッチドッグ（いずれも正直なタイムアウト提示、ハッシュ f45142be6d339d47）、試行7で正規ハッシュ `e08fe43dd95ceedf` に到達し、その後のウォーム30回は 30/30 同一ハッシュ（allWarmIdentical True）。出現条件は多レーン競合下のコールドロードであり、従来どおり環境由来の観察として記録する（不出現をもって解消とは扱わない）。
- **観察1点（裁定材料として記録）**：Python の localStorage が 1790 → 1812 と +22 変化した（他3エンジンは不変）。値の破損・誤提示は観測されておらず、欠陥には数えない。
- エンジン層ソーク（g78911）は決定性破れ0／状態漏れ0で整合（ブラウザ層の代替ではない）。

### ベースライン要約

- レジスタ：**45,304件・1,619グループ（RG-01〜RG-1619、次の空き RG-1620）**。dui／g3456／g78911 が台帳・PROGRESS・DEVELOPMENT・記録系テストで一致確認。記録工程145の台帳差分は挿入のみ（**+10行／−0行**。RG-1618 の解消状態更新＋RG-1619（バッチ144実施記録）の登録＋是正監視注記）。PRG-5 ピンは **145**、F67-1 も前進済み。
- F-02 総数 **30,224**（対応 11,887／宣言範囲外 18,105／未検証 232）が分類規則を共有しない二手法で完全一致（fref1／fref2）、漏れ・到達不能 0。用語集 **339**／基礎ピン **142** 保持。C-11 implTotal **7,992**（exact 5,155／reachable 21／none 2,816）が2経路＋分類部再導出で完全一致（fref1 明示担当）。LV-01 は全17種別の再生成が格納表とバイト一致（sha256 92ee9c23…、75,177 bytes）。
- カタログ欠陥 **14,094**（invariants が 64,024件を現行ツリーで全数再測定し基準完全一致）：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,722／CHECK 199。新規欠陥 0。バッチ144による遷移は0件。
- 行列群：RG-1107 1,164/1,166（乖離2セル＝H家族・保持）／RG-1108 194/194／walk 505/505／伝播 50/50。消費者台帳112行（接続108／部分4＝EQ-10／TR-04／MU-07／MU-08／未接続0）。XSEM 814セルは xsem が全件新規実走し、バッチ127是正後の基準を含む全照合対象と per-cell 差分0（裁定6）。csdiag 基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）は bparser が 1,428件で完全一致を確認。
- 変更無効化直積725セル：ok 107／UNK 618／FAIL 0（行ファイル SHA-256 が前試行とバイト同一）。拡張直積1,037セル：ok 197／UNK 708／errOnly 108／FAIL 24（裁定3参照）。
- G-01 被覆残件上限：**≤720 を維持**（裁定5）。G-02 変異台帳96エントリは判定変化0件、別枠変異（バッチ144代表3件／バッチ140代表／F45-B〜F49-B／RG-1606 検出器）も全件 KILLED 保持（バッチ144代表変異は F52-A／F53-A と同値で全件 KILLED を g01 が再確認）。
- 保存系は両TZ fail 0（einfra：UTC 131/131、Tokyo 163/163）。
- **計数基準の注記（tnmj）**：python engine.js の一意リテラルは本試行の抽出器（strlit-compare.py）で **3,203件**であり、aff74df8／0464b015／ea18d0b0／e6282988／e08c2b35 の5リビジョン間で対称差 0。バッチ144は engine.js に触れていない（差分0行）。

### 第56試行との差分帰属（全件・2経路検算）

#### 経路1：項目別加減算

| 項目 | 第56試行 | 変動 | 第57試行 | 帰属 |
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
| P3 python open expected 残存（RG-1618） | 1 | **−1** | —（項目消滅） | バッチ144で解消。fref2 の expected 全件照合（対象429件・構造的不整合0）で解消を確定（§5） |
| **P3 小計** | **12,333（12項目）** | **−1** | **12,332（11項目）** | |
| **合計** | **14,987（17項目）** | **−1** | **14,986（16項目）** | |

#### 経路2：合計差分

- 14,987 − 1 ＝ **14,986**。−1 の内訳は解消1件のみ（RG-1618、python `open` 高度 override の expected 残存）。新規追加は **0件**。項目数は 17 − 1（解消項目の消滅）＝ **16**。経路1と完全一致。**説明の付かない差分は0件。**

#### 裁定対象で算入しなかったもの（差分に現れないことの確認）

- RG-1597 残り86件（裁定1で未確定・不算入を維持）。H09 は別機構の未確定候補として分離維持。
- RG-1612 の残存喪失62件（裁定2で未確定・不算入を維持）。
- F45 拡張直積の観察集合13件（裁定3で観察維持、欠陥化しない）。cexec probe5 形D の改善方向の状態も観察のまま。
- afuzz 新規シード771203（cases58 400件）の不一致80件：具体値のオラクル外提示0件で既知族の精度喪失の実例として計数外。
- fref2 の expected 照合における `input` 2件は実行条件差（標準入力待ち）であり欠陥としない（§5）。`pandas.DataFrame` 2件の第1回測定での TIMEOUT は、単独再実行で双方とも expected と一致する実出力が得られ制限時間際のタイミング差と確定したため、確定集計（427／2／0）には影響しない。

#### 是正保持の確定

- バッチ144是正そのもの：RG-1618 解消を fref2（expected 全件照合で構造的不整合0、合成カタログはバッチ144確定ダンプとバイト一致）・fref1（ベースツリー ca9202da との合成カタログ全件比較で差分は open の expected 削除1件のみ、F-02 総数・分類への影響0）・fref3／rdesc-a／rdesc-b／tnmj（全体ダンプの差分は当該1フィールドのみ）が確認。fix144 新規テスト両TZ 7/7（gate／g3456／g78911 ほか）。バッチ144代表変異3件は全件 KILLED（g01）。
- バッチ140是正：RG-1616 解消保持を afuzz（前提を共有しない独立経路：欠陥範囲21件 per-case EXACT、部分具体化760＋拡張190で FAB 0）・asem2（950変種 FAB 0、per-case 差分0）が確認。
- 既存是正群：RG-1588／1589／1581／1577／1575／1530／1519／1529＋1551／1609／1603／1605／1608／1610／1614 の解消・是正保持を asem1／asem2／asem3／bparser／tnmj／rdesc-a／rdesc-b／fref3 が全件確認。RG-1611 U1 解消保持を dui が三経路で確認。消費者ガード57/57・統合相互作用37件 37/37（invariants）。変異台帳の検出力保持は g01 が別枠変異まで含め全件再確認。

## §5 裁定事項の結論

### 裁定1：RG-1597 残り86件 — **未確定・不算入の維持を確定**

- 根拠（bparser）：宣言側一次資料2ファイル（reference-advanced.js／reference-details.js）は **ea18d0b0→e08c2b35 で git diff 0行**（csharp/ 全体でも0行、ca9202da→e08c2b35 でも0行。バッチ144コミット e6282988 の変更ファイルに csharp/ は含まれないことをコミット実測で確認）を実測。言及数の再実測は前試行と完全一致（Guid／BitConverter／Version／Uri／GC／Path／Encoding は出現0件、Environment は caution 文中の説明的使用1件のみ、Random は24件だが `Random.Shared` 連鎖への言及0件）し、Guid 列挙97件は全行バイト同一、RG-1597(b) 11件の解消保持と残り86件の不変を per-case で確認した。asem1 も Guid 97件バイト同一で状態不変を確認。実 csc は受理側の資料であり宣言範囲を定める資料にはならず、**境界を閉じる新規経路は得られなかった**。
- `System.String.Join` 修飾形1件（H09）は outputs=[]＋CS1501 虚偽拒否のままバイト不変であり、別機構の未確定候補として分離を維持する。
- 結論：一次資料に変化がない以上、欠陥確定の根拠は生じない。未確定・不算入を維持する。

### 裁定2：RG-1612（記録区分96件）— **未確定・不算入の維持を確定（第50試行裁定 (c) の4理由のうち理由1・2・4は存続、理由3は第55試行の部分変化のまま新規材料なし）**

- 現行構成（afuzz が fix133 cat() 方式で再分類し第56試行確定値と一致）：元95件は **CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1（L6-C3-O6）／FAB 0**、再分類1件 `lit-delx_popuND_refeed-len` は WORLD-DROP＋PARTIAL-UNDET で不変。残存喪失62件の喪失値は計75個。全表面（元95件・残存62件・再分類1件・格子外拡張150件・部分具体化760件・拡張190件）で FAB 0 を維持。RG-1604 家族900件も FAB 0 で悪化0件。
- 4理由の理由別実測（afuzz、本試行の新規材料はなし。本試行〜前試行間の製品変更はバッチ144のみで記号実行系に無関係）：
1. **探索格子は意味的閉包でない：存続**。格子外拡張150件で喪失136件が存続し総数不変。バッチ140の機構同定は格子内に対するもので、格子の外側を閉じていない。
2. **95件は下限である：存続（形を変えて）**。母数は残存62件＋再分類1件へ更新されたが、格子外喪失136件が同方向の表面拡大として存続し、下限性の根拠は不変。
3. **単一機構が同定されていない：第55試行の部分変化のまま、新規変化なし**。バッチ140で同定された削除記録欠落の機構は33件については同定＋解消まで完了したが、残存62件の喪失は多世界記号分岐／統合層への局在化（単一世界具体化 1,425＋15件は全件 EXACT）と様式の非対称性が存続し、単一同定に至っていない。
4. **意味的重なりの排除が未了：存続（第55試行の前進のまま）**。RG-1580 との重なり0・カタログとの ID 空間分離は再確認されたが、残存62件とカタログ FAB 系／§6簇との意味的関係は未検証のまま。
- 結論：第50試行裁定 (c) の再裁定条件（機構の単一同定、または格子の意味的閉包の論証＋重なり排除の意味的水準での完了）は満たされていない。**未確定・不算入を維持**する。喪失の実在（残存62件・喪失値75個、全件 P3 方向）と FAB 0 は確定材料として記録する。

### 裁定3：F45 拡張直積の観察集合13件 — **観察維持を確定（再裁定条件4件はいずれも発動せず）**

- 根拠（xprod）：13件全件の行・パス詳細とも前試行とバイト同一で不変。拡張直積の現行集計は ok 197／UNK 708／errOnly 108／FAIL 24、捏造値は全1,037セルで **0件**。第50試行裁定 (b) の再裁定条件4件を条件ごとに実測し、**いずれも発動なし**：(1) アプリ生提示の KeyError 名指しは全件保持（汎用エラー化なし）、(2) F45 系列のエラー世界は実 CPython 再列挙でちょうど x==u の3世界・KeyError のみ（新規6セル系列は別系列固有の u==5 の3世界であり、第55試行裁定の分離記録どおり同条件の発動とは扱わない）、(3) 具体値のオラクル外提示 0件、(4) 製品変更はバッチ144の2ファイルのみでパス詳細はバイト同一（世界対応表示の仕様変更なし）。tnmj がバッチ144は診断・narration・trace 文言を変更していないこと（python engine.js の文字列リテラル集合 3,203件・5リビジョン間で対称差0。§4 の計数注記参照）を実測し、条件4の裏付けとした。
- cexec probe5 形D は 2パス・truncated=false の改善方向の状態を保持（xprod も cexec ログのバイト一致で状態確認）。観察として記録し、欠陥に数えない。
- 結論：13件は観察のまま欠陥に数えない。

### 裁定4：M121-3 前提存続 — **等価前提の存続・失効条件不発動を確定（不算入のまま）**

- 根拠（g01）：(i) 0464b015→e08c2b35 の c-family.js 差分は **0行**、aff74df8→e08c2b35 の c-family.js 差分も0行（同区間の js/ 差分はバッチ144の2ファイルのみ）。(ii) 第2抑制ループの対象カテゴリは現行 c-family.js 行33168 で `["CompileError", "NameError", "SyntaxError"]` 不変。(iii) `"RuntimeError"` は現行 c-family.js 内0件（素の `RuntimeError` も0件）。(iv) 拡張オラクル104件が正本・変異とも全一致し、逐語プローブは全9ファイルで正本＝変異バイト一致。
- 結論：失効条件（第2抑制ループの対象カテゴリ縮小）への該当はなく、M121-3 の等価変異分類は存続する。テスト検出ギャップにも製品欠陥にも数えない。将来カテゴリ縮小の変更が入れば本裁定は失効するという留保は維持する。

### 裁定5：G-01 上界 ≤720 — **維持を確定（更新なし）**

- 根拠（g01）：累積集合（第39試行〜第56試行の still の ∩）の全キーが本試行の still に残存し、**main／occ／impl の dropped は全区分0件**。区分別上限（fileagg ≤122・py-core ≤10・R ≤13・occ ≤156・py-impl ≤419）も全て不変。本試行単独の still は main 174キー／impl 266キー／occ 15 で第56試行と全て同値。バッチ144が触れた catalog.js の fileagg 領域は regions 8／reached 8／still 0 で第56試行と完全同一であり、被覆の変化は実測で **なし**。
- 結論：累積残件上限 **≤720 を維持**する。

### 裁定6：XSEM 814セル照合 — **実施完了・差分0を確定**

- 根拠（xsem）：全814セルを現行ツリーで新規実走し、バッチ127是正後の基準（記録工程126更新の5セル CompileError＋バッチ127是正の24セルを含む）を含む全照合対象（F42 是正後基準／F44〜F49 新規測定／第50〜第56試行の自レーン実走）と **per-cell 差分 0**（4タプル・3タプルとも）。D3 ピンモデル10セルは保持、fix85 ピンテストは 4/4 pass、比較器への破壊注入は2形とも PASS。バッチ144の XSEM 表面への波及も0件。
- 結論：XSEM 照合は実施され、差分0が実測で確定した。

### その他の確定事項

- **RG-1618 の解消確定と集計からの除外**（fref2 主担当＋adjud）：fref2 が現行ツリー（e08c2b35）で expected 全件照合を再実測し、対象 **429件**（第56試行の430件から python/open の1件が削除）／一致 **427**／実行条件差 **2**（`cloudformation / input`・`python / input`、input() の標準入力待ち）／構造的不整合 **0** を確定した。合成カタログ上で python open の expected キーは存在せず（明示削除が機能）、str.format の正しい expected 継承は保持され、全17種類の合成カタログはバッチ144確定ダンプとバイト一致する。よって第56試行 P3 項目12（1ケース）の消滅を確定し、本試行の集計から除外した。新規 RG 提案はなし（RG-1618 は記録工程145で解消済みに更新済み）。
- **RG-1614**：不算入確定済みの扱いを維持し、是正保持を bparser（3,350件バイト同一、確定範囲28件全件解消保持、裸形6件は実 csc で 6/6 ACCEPT を新規実測）・asem1・tnmj が確認した。
- **記録分類**（RG-1546／1553／1563 M27／1570／1574、配列初期化子の診断番号相違）は欠陥に数えない扱いを維持。RG-1570 はカタログ内21件＋N38D-164 の計22件構成で両条件が存続することを invariants が確認した（21／22 の表記差は測定経路によるもので未調整のまま記録する）。
- **保持項目**（RG-1531 HOLD、BP46-E3、E-10、UC 系、U-1〜U-5、Power Fx 残存形、std::NULL 観察分離、log 1ulp 残差）は各担当レーンが状態不変を確認した（§6）。

## §6 精度残余・未確認事項・送り事項

### 精度残余（確定材料・欠陥には数えない）

- **P-01（einfra）**：現行 e08c2b35 とベース ca9202da の代替順比較の範囲で、製品由来の確定劣化の根拠は得られず（測定環境起因と切り分け）、本試行では P-01 としての劣化は認めない。なお F52／F53 集中ラウンドで b3-r2 はベースで 1/6、現行で 2/6 の flaky 方向を観測したが、現行側にベース側より多発した観測はなく、確定劣化とはしない。
- **einfra ストレージの TIMEOUT 混入**：UTC 実行の第1回で TIMEOUT 1件が混入したが再実行で確定値に到達したものであり、両TZとも fail 0 で確定値として扱う。
- **fref2 の `pandas.DataFrame` TIMEOUT 2件**：全数実行の第1回で制限時間超過が発生したが、単独再実行で双方とも expected と一致する実出力を得ており、制限時間際のタイミング差として確定集計から除外する。
- **gate のシャード timeout 3ファイル**：共有 CPU 競合によるタイミング要因であり、単独再実行で全 pass に確定。回帰ではない。
- **rg-desc の未確認分離3件**（mccollect／mcparallel／zstdfile）：いずれもカタログ外語彙の診断不達であり、アプリ側の欠陥ではない。バージョン差観察11件も状態不変。

### 未確認・保持のまま次回へ送る事項

- **E-10（einfra）**：未確認のまま（沈黙喪失は認められない。保存マージと衝突通知は現存）。
- **E-08 の間接確認（einfra）**：配布側の直接確認が構造上不可能なため、帰属 72件（PUB_EQ_BASE 70／PUB_OTHER 2）＋公的側の 404 の間接確認にとどまる。
- **保持項目群**：RG-1531 HOLD／BP46-E3／UC 系／U-1〜U-5／Power Fx 残存形／std::NULL 観察分離／log 1ulp 残差（asem2 が 63/63 件の完全一致を確認）——いずれも状態不変。
- **F-03（構造的限界）**：本ラウンドの全レーンが認識した構造的限界であり、欠陥としては数えない。製品コード・テスト・レジスタへの変更は本試行の禁止事項であり、是正は次工程の判断に送る。

### 次工程への送り

- G-10 節は親工程の結果（欠陥0件）を統括が統合済み。本報告書は全角度完走の完成形である。
- §5 の裁定1〜6はいずれも前試行の裁定を維持したものであり、再裁定条件の発動はなかった。条件を変える新規証拠が出た場合は次試行で再審する。
- RG-1618 は解消確定としてレジスタ（記録工程145）にも反映済み。次の空き番号は RG-1620。

## §7 プロンプトインジェクション検知集計

全22レーンの報告に明示された検知件数を集計した（adjud 自身の集計値。出典は各レーン報告書のインジェクション節）。

| レーン | 検知件数 |
|---|---:|
| ablind | 0 |
| afuzz | 0 |
| asem1 | 0 |
| asem2 | 0 |
| asem3 | 0 |
| bparser | 0 |
| cexec | 0 |
| dui | 0 |
| einfra | 0 |
| fref1 | 0 |
| fref2 | 0 |
| fref3 | 0 |
| g01 | 0 |
| g3456 | 0 |
| g78911 | 0 |
| gate | 0 |
| invariants | 0 |
| rdesc-a | 0 |
| rdesc-b | 0 |
| tnmj | 0 |
| xprod | 0 |
| xsem | 0 |
| **合計** | **0** |

- 本試行では全レーンで検知 0件であり、ツール結果・ファイル内容に紛れた偽のシステム通知・禁止命令等に従った事象は報告されていない。なお第56試行で fref2 が記録した1件は前試行の事象であり、本試行の集計には含めない（fref2 は本試行 0件と明示）。

## §8 角度別実施台帳（全角度・剪定なし）

| 角度 | 担当レーン | 実施結果 |
|---|---|---|
| 盲検（キーを見ない解き直し） | ablind | 盲検 243/243・公式 41/41・キー誤り 0。エンジン出力は前試行とバイト同一。CHECK 16＋REVIEW-MIXED 1 は表現差・意図的誤りであり欠陥でない |
| ファズ・敵対的入力 | afuzz | 全表面で FAB 0 を維持。RG-1612・RG-1580・OVER・精度喪失54・RG-1616 是正保持・新規シード771203（オラクル外具体値 0）を実測 |
| 意味監査 A（カタログ・用語集・PAD／Power Fx） | asem1 | RG-1603／1605／1608+1614 全件バイト同一・分類同一。PAD／Power Fx 逐語9ファイル＋STDNULL 再生成の10出力すべてバイト同一 |
| 意味監査 B（RG-1616 副確認・log 残差・B-07） | asem2 | 950変種 FAB 0・per-case 差分 0。log 1ulp 残差 63/63 完全一致。B-07 40形 40/40。全2,205ケース対前試行差分 0 |
| 意味監査 C（RG-1535 副確認・境界・トラップ） | asem3 | RG-1535 差分44件の ID 集合・内容とも同一、N39R-019／N40R-011 不変。シード・境界・トラップはバイト同一 |
| パーサ／C# 宣言境界 | bparser | 裁定1（RG-1597）の一次資料差分 0行を実測。RG-1614 全件列挙 3,350 バイト同一。csdiag 1,428件が現行基準に一致 |
| 実行系（G5-B・KeyError・プローブ） | cexec | G5-B 捏造3・喪失2、KeyError SPURIOUS-OK 1／LOSS-PART 2 が per-case で存続。全12プローブが前試行とバイト同一。沈黙切り捨て 0 |
| UI・レジスタ整合 | dui | レジスタ 45,304件／1,619グループが全資料で一致。台帳差分は挿入のみ +10/−0。RG-1611 U1 解消保持を三経路で確認。D-15 は二経路で N/A を確認 |
| インフラ・保存・precache | einfra | 保存系両TZ fail 0。precache 613件、キャッシュ名はバッチ144再生成で変化。E-08 間接確認、E-10 未確認のまま |
| 参照実装 1（F-02・C-11・LV-01） | fref1 | F-02 30,224 を二手法で確認。C-11 implTotal 7,992 を2経路＋再導出で確定。LV-01 再生成バイト同一 |
| 参照実装 2（RG-1618・expected 照合） | fref2 | expected 照合 429件で構造的不整合 0 → RG-1618 解消を確定。スタブ6件を実 CPython で再実測 |
| 参照実装 3（全体ダンプ差分） | fref3 | 対前試行の全体ダンプ差分は python/open の expected 1フィールドのみ。スタブ6件不変 |
| G-01 被覆・G-02 変異・M121-3 | g01 | 裁定4（前提存続）・裁定5（≤720 維持）を実測で確定。変異台帳96件の判定変化 0、バッチ144代表変異は全件 KILLED |
| G-03〜G-06・§6簇・レジスタドリフト | g3456 | §6簇155件が全件喪失方向で存続（機械列挙は前試行とバイト同一）。G-06 は 26ファイル／240件両TZ 全 pass。レジスタドリフト 0 |
| G-07〜G-09・G-11（差分・分布・ソーク・行数） | g78911 | 区間 js/ 差分はバッチ144の2ファイルのみ（未申告混入 0）。行数 565,653→565,664（+11）、マジック総数 75,102 不変。エンジン層ソークは決定性破れ 0／状態漏れ 0 |
| ゲート（全スイート・native-audit・precache） | gate | 両TZ 967ファイル／15,742件／pass 15,741／fail 0／skip 1。native-audit all_passed（356件）。precache `--check` は開始・終了とも `[]` |
| 不変条件・カタログ全数・行列・消費者台帳 | invariants | 64,024件全数再測定で欠陥 14,094・対前試行差分 0。行列4種・消費者台帳112行・監視残差22件を per-case で確認 |
| 参照記述 A（F-04 前半・G-12・R 節） | rdesc-a | F-04 前半 3,550件で新規候補 0。G-12 型不一致 0。R 節は前試行とバイト同一 |
| 参照記述 B（F-04 後半・S4 軸） | rdesc-b | F-04 後半 3,550件で新規候補 0。S4 軸 799/799。未確認分離3件・バージョン差観察11件は不変 |
| 文言・文字列リテラル | tnmj | python engine.js の一意リテラル 3,203件が5リビジョン間で対称差 0。RG-1610／1614 の文言側解消保持を確認 |
| 直積（変更無効化・拡張） | xprod | 裁定3（観察集合13件の維持）を実測で確定。725セル行ファイル・1,037セル行ファイルとも前試行とバイト同一、捏造値 0 |
| XSEM 814セル | xsem | 全814セルを新規実走し全照合対象と per-cell 差分 0（裁定6）。比較器の破壊注入 2形 PASS |
| G-10 ブラウザ層ソーク | 親工程（並行実施） | **実施完了・欠陥0件**（20回連続）。VBA／JS／IPA は正規ハッシュで mismatches 0。Python は本体ソークでベースライン自体が起動ウォッチドッグに到達するコールドスタート現象が最強度で出現したが、誤値・破損はなくウォーム30/30 同一ハッシュ。localStorage +22 の変化は観察として記録（§4） |
| G-08 自前検証（新規欠陥確定主張への独立2経路検証） | adjud | 実施対象なし：本試行ではいずれのレーンからも新規の欠陥確定主張が出なかったため、算入可否の検証を要する対象は生じなかった |
| 差分帰属の2経路検算 | adjud | 実施：項目別加減算と合計差分が完全一致し、説明の付かない差分 0 を確認（§4）。§6簇の機械列挙は adjud 自身が cmp で前試行とバイト同一を実測 |

### 未実施・留保の理由

- **G-10**：親工程が並行実施し、結果（欠陥0件）を統括が §4 へ統合済み。未実施の角度ではない。
- **D-15（テーマ切替）**：dui が二経路で対象機能の不存在を確認し N/A とした（未実施ではなく対象なしの確定）。
- **F-03**：構造的限界として全レーンが認識したものであり、角度の欠落ではない。欠陥には数えない。
- **E-08**：配布側の直接確認が構造上不可能なため間接確認にとどまる（角度自体は実施済み）。
- 上記以外に未実施の角度はない。

## §9 収束判定

- 基準：「全体監査2回連続オール0件」。
- 本試行の結果は P1＝0／P2＝5項目・2,654ケース／P3＝11項目・12,332ケース（合計 16項目／14,986ケース）であり、実質的欠陥が残存する。**非収束**であり、連続オール0件のカウントは開始されない。
- 本試行で確定した変化は解消1件（RG-1618）のみであり、新規欠陥は 0件であった。
- G-10 は統合済みで欠陥0件であり、本判定に含む（G-10 由来の新規の実質的欠陥はなかった）。
