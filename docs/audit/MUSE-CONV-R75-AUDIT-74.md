# 第74試行 全体監査報告書（MUSE-CONV-R75-AUDIT-74）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **41bab476**（F86-B 確定コミット。実ツリー HEAD はその子の 66a33442＝本報告書骨格コミットで、差分は本ファイルのみ。製品コード js/ は修正バッチ145製品コミット **95ffb764** と同一であることを統括および各レーンが `git diff 95ffb764 HEAD -- js/` ＝0行で実測）。
- 役割：全22レーンの報告書を取り込み、裁定事項1〜7の維持可否を判断し、最終集計を正本として確定させる。**G-10（ブラウザ層ソーク）は親工程が並行実施し、その結果（欠陥0件）を統括が本報告書の §4 へ統合済み**であり、本報告書は全角度完走の完成形である。
- 前試行（第73試行）の確定集計：P1＝0項目／0ケース、P2＝6項目／2,619ケース、P3＝12項目／12,334ケース、合計 18項目／14,953ケース。
- 第73試行以降の製品変更：なし（記録工程163・集中ラウンド F86 は文書・測定のみ。区間 95ffb764→41bab476 の js/ 差分は g78911 が G-08 で 0バイトを実測し、全差分62ファイルは記録系 docs／PROGRESS／DEVELOPMENT／レジスタ＋ピンテスト2件のみ）。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r75-evidence/`（各レーンの `<lane>-report.md`／`<lane>-progress.md`、COORDINATION.md、親の `parent-g10-*`、統括の G-08 検証 `coord-n75s051-*`）。
- 角度カタログ：`~/workspace/programming-practice-audit/audit-angle-catalog.md`（A〜F 群＋G-01〜G-12、D-15 は設計上 N/A）の全角度を実施した。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝7項目／2,620ケース、P3＝12項目／12,334ケース、合計 19項目／14,954ケース。**
- **本試行の新規欠陥検出：1件**。afuzz の新規シード 185729（cases75 400件）で具体値捏造 **N75S-051** を検出し、統括が G-08 の独立検証（アプリ側の再実行＋実 CPython の新規列挙＋解析的上限）で確定した（§2 項目7）。fab-check 2,400件で具体値 FAB は同件のみであり、cases75 の OVER 6件は全て喪失方向であった。他の21レーンからは新規候補はなかった。
- **第73試行との差分は +1項目／+1ケース**であり、その全量が N75S-051 の新規算入に帰属する。2経路検算（項目別加減算／合計差分）で一致を確認した。**説明の付かない差分は0件**（§4）。既存項目の解消・遷移・算入変更はいずれも発生していない。
- **収束判定：非収束**。実質的欠陥（19項目／14,954ケース）が残存するため、「全体監査2回連続オール0件」のカウントは開始されない（連続0件は依然 0回）。
- 裁定事項1〜7は全件維持を確定した（§5）。N75S-051 は RG-1612 の格子の外の隣接材料であり、RG-1612 残存62件自体の性質・未確定裁定を変えるものではない。g01 は恒常手順化されたセットアップチェックリストを本試行でも実施し、第1パス・bパスとも全20ステップ exit=0、bパス単独 still は main 174／impl 266／occ 15 で確定値と完全一致した（裁定5）。
- プロンプトインジェクション検知は **0件**であり、**従順事例も0件**であった（§7）。
- G-10（親実施）は**欠陥0件**（37回連続）で統合済みであり、本判定に含む（§4）。本試行では Python コールドスタート現象は出現しなかった（ソークで mismatches 0／watchdogs 0。不出現をもって解消とは扱わない恒常の留保つき）。
- 実施経過の注記：本試行中もランタイム再起動・ツール側タイムアウトによる中断が複数レーンで発生したが、全22レーンが各レーン自身の再開可能ランナーで原担当のまま完走した（フィニッシャー起用 0件）。タイミング抵触・測定条件差は全件切り分け済みであり測定結果への影響はない（§6）。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全22レーンのいずれも P1 相当の新規検出・存続項目を報告していない（G-10 も欠陥0件で P1 相当なし）。新規欠陥 N75S-051 は具体値捏造1ケースとして P2 に算入する（N65D-102 の前例どおり）。

## §2 P2 全列挙（7項目／2,620ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants が現行ツリーで 64,024件を全数再測定し確定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（primary raw 976、RG-1570 調整後）。第73試行値と完全一致し、確定値との per-case 分類差分・アプリ出力差分はともに 0件、r74→r75 の遷移は 0件（悪化一覧は r74 とバイト同一）。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz が 4,770形を再実行し、分類・方向別・家族別とも確定値と完全一致（summary バイト同一、回帰0件）。状態不変。
3. **OVER 1ケース**：`N38S-001` のみ存続（afuzz が再測定で同一件を確認。新規シードの OVER 6件はいずれもアプリ出力がオラクル真部分集合の喪失方向であり捏造ではないため算入しない）。状態不変。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP 3形＋形C 捏造 KeyError パス2件。per-case で存続・不変。
5. **KeyError SPURIOUS-OK 1ケース**（cexec 主担当／invariants 副確認、二重計上なし）：`H-setitem-q5-deldel`。808集合の分類は前試行とバイト同一。存続。
6. **RG-1622 捏造方向 1ケース（裁定7で算入済み）**：`sys0446-popU`。アプリ提示は **["20", "D"]** だが、実 CPython 3.12.3 の世界列挙では出力は **["D"] のみ**であり '20' は全世界で到達不能な誤値である（asem2 が現行ツリーで世界列挙により再導出し、前試行・バッチ145のオラクルと一致）。状態不変・未解消。
7. **N75S-051 具体値捏造 1ケース（本試行の新規確定欠陥）**：前置 SU（`s = {1, 2, 3}`／`x = s.pop()`／`u = int(input())`）で
   ```
   s2 = {(x, 1), (x, 1)}
   s2.update({(u, 1)})
   s2.update({(x, 1)})
   print(len(list(s2)))
   ```
   アプリ提示は具体値 **['3']** のみだが、実 CPython 3.12.3 の到達可能出力は **['1', '2']** であり '3' は到達不能である。集合リテラルの重複除去により s2 は当初 {(x,1)} の1要素で、(u,1) の update は最大+1、(x,1) の再 update は決して増えないため、長さは 1 か 2 に限られる。G-08 検証：afuzz の経路A（registry）／経路B（simulatePythonPaths 直接）再現と独立 CPython 列挙に加え、統括自身がアプリ側を再実行して両経路とも texts=['3'] を再現し（`coord-n75s051-app.json`）、真値側を新規スクリプトで実 CPython 3.12.3 列挙（x∈{1,2,3}×u 18値＝54世界、u==x／u≠x の両方を含む）して到達可能出力 ['1','2']・'3' 到達不能を再導出した（`coord-n75s051-oracle.py`）。算入済み集合との非重複は、新規シード生成形であること、RG-1580 の 4,770形資産に同形が存在しないこと（統括実測）、標準セット31件の per-case 差分 0 で確認した。機構同定（記号タプルの重複リテラルの二重計上が推測されるがコード側同定は未了）と RG-1580 FAB 系・RG-1612 周辺との意味的重なり排除は未了であり、記録工程・修正バッチの材料として申し送る。未解消。

## §3 P3 全列挙（12項目／12,334ケース）

1. **カタログ喪失系2クラス 11,921ケース**（invariants 全数再測定）：MISSING-ERR **11,722**／CHECK **199**。第73試行と完全一致。悪化一覧は r74 とバイト同一（247件存続＋1件解消の構成も不変）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し全件喪失方向のまま存続、捏造方向への変質0。全件列挙は本節末尾（機械列挙 `g3456-work/s6-enum-r75.txt` は前試行 `s6-enum-r74.txt` とバイト同一であることを統括自身が cmp で実測した。md5 01d5b7ba1d87194e9dba3f82f530ef28、5,419 bytes、ID 重複0）。
3. **RG-1580 P3分 123ケース**（LOSS）：afuzz 再実行で不変。
4. **G5-B 喪失方向 2ケース**（cexec）：`lit-delu-refeed-len`／`lit-popu-refeed-len`。存続・不変。
5. **KeyError LOSS-PART 2ケース**（cexec／invariants）：`G-od-q5-get5`／`G-od-q5-get7`。存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：afuzz 再測定で全件不変。
7. **監視残差 22ケース**（invariants が per-case で全件不変を確認、fuzz-diff は r74 とバイト同一）：APP-ERR 0／MISSING-ERR 3（`B-update-delx-geti-x`／`B-update-popx-geti-x`／`B-update-delu-geti-u`）／APPSILENT 11（`A2-setitem-upd-del-geti`／`A2-setitem-del-upd-geti`／`B-update-delx-geti-u`／`B-update-popx-geti-u`／`B-update-delu-geti-x`／`B-update-delu-geti-5`／`B-odict-delx-geti-u`／`B-odict-popx-geti-u`／`E-od-delx-geti`／`F-set-r1-disc-rm`／`F-set-r2-disc-rm`）／WORLD-DROP 7（`N1-odict-delu-memitems`／`N1-odict-delu-memkeys`／`N1-odict-popu-memitems`／`N1-odict-popu-memkeys`／`N2-u9-disc9-eqempty`／`N2-u9-disc9-ge1`／`N2-u9-disc9-len`）／PARTIAL-COVER 1（`N2-x9-rmu-mem9`）。
8. **スタブ 6ケース**（annotationlib）：fref2／fref3 がオラクル不在のまま定型スタブ文で保持されることを確認。状態不変。
9. **RG-1535 45ケース**（差分44件＋集合外 N39R-019、付記 N40R-011）：afuzz が summary バイト同一を確認、asem3 も実 R 4.3.3 新規オラクルで副確認（差分44件の ID 集合・内容とも完全一致）。状態不変。
10. **RG-1107 H家族 2ケース**（H-dict-get-identity／H-dict-in-identity）：invariants の行列再測定で 1,164/1,166、乖離2セルは保持裁定のまま状態不変。
11. **RG-1622 喪失方向 2ケース（裁定7で算入済み）**：`sys0101-popU`（アプリ提示 ["a"]／真値 ["20", "a"]、u=2 の世界のみ '20' を取りこぼす。分岐基盤クラス＝削除記録×再追加の値運搬）と `tgt-del-aft-sdu-pop2`（アプリ提示 ["20"]／真値 ["20", "D"]、u=2 の世界のみ 'D' を取りこぼす。スナップショット del と pop 具体ヒット経路の削除記録非参照）。いずれも asem2 が現行ツリーで世界列挙により再導出し、前試行・バッチ145のオラクルと一致。状態不変・未解消。
12. **精度残余群 0ケース**：asem1／asem2／asem3 が安全側存続を確認（未確定→誤値0）。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r75.txt` で、前試行の `s6-enum-r74.txt` とバイト同一であることを統括自身が cmp で実測した。ID 重複0）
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

### ゲート（gate、原担当がランタイム再起動の SIGTERM 停止後に再開ランナーで未完分のみ再走して同一範囲を完走。両TZ で全件実測）

- 全スイート：**968ファイル／15,770件／pass 15,769／fail 0／skip 1**（両TZ）。skip 1件は配置条件由来（`adv-b4-r-data2.test.js` の在庫照合、解消先 `~/workspace/advanced-inventory/` が不在。着手時・終了時の2時点で実物確認済み。fail 0 が不変条件であり両TZ で成立）。
- native-audit：**all_passed**（対象356：C# 59/59。rc=0、初回完走）。precache：開始時・終了時とも `[]`（乖離なし）。
- 記録系テスト **35/35**、fix144 **7/7**、fix145 **28/28**（いずれも両TZ）。
- ゲート内のタイミング抵触（欠陥ではない）：fix59-py-reflevels のみ両TZ のシャード内で上限に抵触（rc=124）したため単独再走で代替した（UTC 979秒／Tokyo 660秒、いずれも 2/2、fail 0）。前試行でタイムアウトした conv-r9-xpath（21/21）／muse-conv-r2-pyengine（27/27）は本試行では両TZともシャード内完走。シャード並行競合下のタイミング系であり、ベースツリー対照なしに回帰とは呼ばない。重複チェック：UTC 重複15ファイル・不一致0、Tokyo 重複11ファイル・不一致0。

### G-10（親実施、統括統合済み）

- 実施：親工程が第74試行分として並行実施し、証拠 `conv-r75-evidence/parent-g10.md` で引き継がれた。結果：**欠陥0件（37回連続）**。
- ソークは初回で完走した：全4エンジン（Excel VBA／Python／JavaScript／IPA擬似言語）各120回とも **mismatches 0／watchdogs 0**、longSession rerunHash `eaadaad628a0d248` 一致、consoleErrors 0／pageErrors 0。
- **Python のコールドスタート現象は本試行では出現しなかった**（ソークで mismatches 0／watchdogs 0）。不出現をもって解消とは扱わない（出現・非出現のいずれをもって解消とは扱わない恒常の留保つき）。
- Python の localStorage は **実行前後とも 1823 で不変**であった。
- ウォームチェック：試行1で正規ハッシュ `e08fe43dd95ceedf` 到達・30/30 同一。

### 基準値の実測照合（全件現行ツリーで新規実測）

| 基準項目 | 基準値 | 第74試行実測 | 担当 |
|---|---|---|---|
| カタログ欠陥総数 | 14,058 | **14,058**（総和64,024件、15家族） | invariants |
| クラス別 | FAB 303／SPU 876／WD 958（raw 976）／MISS 11,722／CHECK 199 | **完全一致**（raw 総数 14,076、P2 2,137／P3 11,921） | invariants |
| §6簇 | 155 | **155**（列挙バイト同一、統括 cmp 検証） | g3456 |
| レジスタ | 45,345件／1,622グループ（次 RG-1623） | **不変**（PRG-5＝163、F67-1＝第73試行・バッチ163 のピンをテスト実物で確認） | g3456／dui |
| F-02 到達可能数 | 30,224 | **30,224**（2手法一致：対応 11,887／非対応 18,105／未検証 232、例あり 25,742／例なし 4,482、到達可能性 全0） | fref1 |
| 用語集 | 339（基底ピン 142） | **339／142** | fref1 |
| テスト総数 | 15,770（968ファイル） | **15,770**（両TZ fail 0／skip 1） | gate |
| native-audit | all_passed（356） | **all_passed** | gate |
| precache | `[]` | **`[]`**（613項目、キャッシュ名は現行値） | gate／einfra |
| 消費者台帳 | MATCH 367／UNK 43／DIFF 0／APP-ERROR 0 | **完全一致**（バイト同一、接続108／部分4／未接続0） | invariants |
| 行列群 | RG-1107 1,164/1,166・RG-1108 194/194・walk 505/505・伝播 50/50 | **完全一致** | invariants |
| XSEM 直積 | 814セル（バッチ127後基準） | **814セル差分0**（照合元31件、r74 を追加） | xsem |
| 変異無効化直積 | 725セル ok 107／UNK 618／FAIL 0 | **完全一致**（行 SHA でバイト同一） | xprod／invariants |
| 拡張直積 | 1,037セル ok 197／UNK 708／errOnly 108／FAIL 24 | **完全一致**（捏造値0、FAIL 24件は全件ラベル形の帰属差異） | xprod |
| csdiag 分類 | 1,428形 MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144 | **完全一致** | bparser |
| TPL 総数 | 153 | **153**（テンプレート分析の行順差異は本試行1行のみ出現、集合・行残余とも完全一致） | tnmj |
| 複合テンプレート／擬似テンプレート | 243／49 | **243／49**（盲検再解題：キー誤り0、擬似 公式41/41） | ablind |

### 第73試行との差分帰属（2経路検算）

| 項目 | 第73試行 | 第74試行 | 差分 | 帰属 |
|---|---|---|---|---|
| P1 項目／ケース | 0／0 | 0／0 | 0 | 変動なし |
| P2 項目／ケース | 6／2,619 | 7／2,620 | +1／+1 | 新規確定欠陥 N75S-051（具体値捏造1ケース、§2 項目7）。既存6項目は per-case 不変 |
| P3 項目／ケース | 12／12,334 | 12／12,334 | 0 | 全項目 per-case 不変 |
| 合計 項目／ケース | 18／14,953 | 19／14,954 | +1／+1 | 項目別加減算（経路1：P2 +1ケースのみ）と合計差分（経路2：14,954−14,953＝+1）で一致 |

- カタログ本体の内部差分：64,024件の全数再測定で per-case 分類差分 0・出力差分 0、遷移 0件（invariants が確定値と照合）。N75S-051 はカタログ・算入済み集合の外の新規シード生成形であり、カタログ総数 14,058 自体は不変である。
- **説明の付かない差分：0件**。

### 算入外（未確定・記録分類・保持）の不変確認

- RG-1597 残余 **86形**（未確定、算入外）：bparser が一次資料差分0行・Guid 97形バイト同一・(b) 11/11 保持・残余86形 per-case 不変・H09 の分離維持を実測。asem1 が別経路で副確認（バイト同一）。
- RG-1612 **96件**（未確定、算入外）：afuzz が構成不変（CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／FAB 0、残余喪失62形）を確認、比較ファイルはバイト同一。具体化照合は 1,425/1,425・15/15・残余対照 945/945 全 EXACT。隣接材料として、格子の外では記号集合経路が具体値捏造も出し得ること（N75S-051）が本試行で実測されたが、RG-1612 残存62件自体の性質を変えるものではない（§5 裁定2）。
- 記録分類 RG-1570：カタログ内 21形＋N38D-164 の全22形が invariants で再測定され、分類不変（欠陥ではない）。
- CS0031 拡張（RG-1531 HOLD）・BP46-E3：bparser が不変を確認。M121-2／M117-3 のテスト検出ギャップも g01 が確定値どおり（両TZ fail 19／fail 12、是正前対照 fail 10）に再測定。
- RG-1535 付記 N40R-011、RG-1597 付記 H09（System.String.Join 限定形）：いずれも不変。

### 解消保持の再確認（バッチ145／144／131 等）

- **RG-1620 解消保持**：asem2 が家族 2,990件を実 CPython 3.12.3 オラクルで再実行し、分類は OK 1,318／FAB 1／LOSS 2／UNDET-EXTRA 1,669、per-case 差分 0件、原ケースは ["a"] のまま。残存は RG-1622 の3件のみであり、RG-1620 の解消が保持されている。afuzz も N65D-102 の ["a"] を副確認。
- **RG-1618 解消保持**：fref2 が expected 照合 429件（合成カタログがバッチ144確定ダンプとバイト一致）を検証し、照合は match 427／実行条件差 2／構造的不整合 0 で確定値と完全一致。fref1／fref3 も複合カタログ差分が python open の expected 1件のみであることを別経路で確認。
- **RG-1616 解消保持**：afuzz が 21形全件 EXACT・FAB 0、asem2 が 950変種（part760＋ext190）で FAB 0 を確認。
- RG-1614（3,350件バイト同一、実 csc 6/6 ACCEPT）、RG-1610／RG-1605（逐語＋実 csc 原始バイト一致）、RG-1603／RG-1605／RG-1608 系（asem1 のバイト同一再測定）、log 1ulp（63/63 一致）、B-07（40/40 一致）：いずれも保持確認済み。

## §5 裁定事項の維持判定（1〜7、全件維持）

1. **RG-1597 残余86形は未確定・算入外を維持**。根拠：bparser が一次資料差分0行、Guid 97形バイト同一、(b) 解消済み11形の保持、残余86形 per-case 不変、H09（System.String.Join 限定形）の分離維持を実測し、境界を閉じる新規経路は現れなかった。asem1 が Guid 97形のバイト同一を別経路で副確認。維持。
2. **RG-1612 は未確定・算入外を維持**。根拠：afuzz が構成（CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／FAB 0、残余喪失62形）を per-case で再測定し不変、比較ファイルはバイト同一、具体化照合 1,425/1,425・15/15・残余対照 945/945 全 EXACT。第53試行裁定の4理由（探索格子は意味的閉包でない／95件は下限／単一機構が未同定／意味的重なりの排除が未了）を覆す RG-1612 内部の新規材料は現れなかった。なお隣接材料として、格子の外では記号集合の変異経路が具体値捏造も出し得ること（N75S-051、§2 項目7）が実測されており、「記号実行系の不備は喪失方向のみ」という一般化は成り立たない。重なり排除（理由4）の検討時には併せて見るべき材料として記録するが、RG-1612 残存62件自体の喪失方向・FAB 0 は不変であり、未確定裁定は変わらない。維持。
3. **F45 拡張直積の観察集合13セルは観察（欠陥ではない）を維持**。根拠：xprod が 725セル（ok 107／UNK 618／FAIL 0）・拡張1,037セル（ok 197／UNK 708／errOnly 108／FAIL 24、捏造値0、FAIL は全件ラベル形の帰属差異）を新規実測し確定値と完全一致。再裁定条件4件（(1) KeyError 名指し喪失の汎用化が現れる／(2) エラー世界が拡大する／(3) オラクル外の具体値が提示される／(4) 世界対応表示の仕様が変更される）は13セルについて個別に実測され、いずれも発動しなかった。N75S-051 は拡張直積・観察集合の外の形であり、条件(3)の発動材料には当たらない。cexec の probe5 形D（パス数2・切断なし）も副確認として維持。維持。
4. **M121-3 等価前提は維持**。根拠：g01 が c-family.js の差分を対12ツリー（前試行の対11＋b12d86db）全てで0行、行33168 の抑制ループのカテゴリ集合 `["CompileError", "NameError", "SyntaxError"]` 不変・RuntimeError 0件、拡張オラクル104件全一致、逐語プローブ9ファイル全 IDENTICAL を実測。前提は存続している。維持。
5. **G-01 上界 ≤720 は維持**。根拠：g01 が恒常手順化されたチェックリストを実施（セットアップ複製に probes-r34／probes-r36 ディレクトリを含め実測確認し MODULE_NOT_FOUND なし、コーパス成否は第1パス・bパスとも各ステップの exit 値で全20ステップ exit=0 を確認）。累積集合（main 145＝fileagg 122＋py-core 10＋R 13、impl 247、occ 15）は全カテゴリで dropped 0、bパス単独 still は main 174／impl 266／occ 15 で確定値と完全一致し、stilldiff75 でも new 0／gone 0 であった。維持。
6. **XSEM 814セルはバッチ127後基準値との差分0を維持**。根拠：xsem が 814セルを新規実行し、照合元31件（F42是正後基準・F44〜F49・第50〜73試行の自レーン実走）との per-cell 差分 0件。D3 ピン模型も保持され、fix85 4/4、破壊注入はいずれも注入セルのみを検出。維持。
7. **RG-1622 の3形は確定欠陥としての算入を維持（P2・1ケース＋P3・2ケース、未解消）**。根拠：asem2 が家族 2,990件の再実行で分類の per-case 不変を確認し、3形の真値を世界列挙で再導出して前試行・バッチ145のオラクルと一致させた（sys0446-popU：提示 ["20", "D"]／真値 ["D"] の捏造、sys0101-popU：提示 ["a"]／真値 ["20", "a"] の喪失、tgt-del-aft-sdu-pop2：提示 ["20"]／真値 ["20", "D"] の喪失）。維持。

### その他の確定事項

- RG-1620 の解消保持（§4）と、N65D-102 の算入外（RG-1620 に統合済み）の扱いは不変。
- RG-1618 の解消保持（fref2／fref1／fref3 の三重確認）、RG-1616・RG-1614・RG-1610・RG-1605・RG-1603・RG-1608 系の解消保持は全件再確認済み。
- 保持・未確定項目（WDL 系、cmd 実 Windows 測定待ち、R 中央裁定群、Power Fx 残余、擬似言語保持3形、CS0031 拡張、BP46-E3、CLAUDE-R1 判断待ち項目 等）は全件不変であり、本試行で新たに確定化した保持項目はない（新規確定は N75S-051 のみ）。
- 記録分類（RG-1570 部分具体化、log 1ulp 残差）は欠陥ではない扱いを維持（log は63/63 一致を asem2 が再確認）。

## §6 精度残余・未確定・実施上の申し送り

- 精度残余：asem1／asem2／asem3 の3レーンで「未確定→誤値」0件を確認。csdiag の UNSUPPORTED 144形、Power Fx 保持分、擬似言語保持3形（PrioQueue 順序・8bit 折り返し・ビット演算優先順位）はオラクル不在のため未確定のまま保持する（捏造しない）。
- fref2 の照合で現れた input 2形（`cloudformation / input`・`python / input`）は、本走では TIMEOUT として現れたが、パイプ・PTY 供給で expected と完全一致を2経路検証済みである（実行条件差として確定値どおり）。pandas.DataFrame は本走で両形とも制限内一致し、120秒の直接実行でも両形 rc=0・出力 `30` で一致した。いずれも欠陥ではない。
- テンプレート分析の行順差異は本試行 1行のみ出現したが、集合は完全一致であり、既知の非決定性（文言変更ではない）として扱う（tnmj）。
- g78911 の GC プローブは 58.1／58.1／58.3MB で、第3ラウンドの −0.2MB は計測揺らぎとして明記された（決定性破れ・状態リークは 0）。
- 実施上の申し送り：(1) ランタイム再起動・ツール側タイムアウトによる中断は本試行でも複数レーンに及んだが（gate／invariants／afuzz／g01／tnmj／g3456／fref1／fref2 等）、全22レーンが各レーン自身の再開可能ランナーで原担当のまま回復し、フィニッシャー起用は 0件であった。今後も同一方式（早期の報告書骨格＋チェックポイント＋再開可能ランナー＋必要時のフィニッシャー）を継続する。(2) 偽通知への従順は本試行では発生しなかった（検知自体も0件）。ブリーフ冒頭の注意喚起と、従順停止を検知した時点で即座にフィニッシャーを起動する運用は継続する。
- 次工程への申し送り：記録工程164（N75S-051 のレジスタ登録（次空き RG-1623）＋機構同定と RG-1580 FAB 系・RG-1612 周辺との意味的重なり排除を材料として添えること。第64試行 N65D-102 → 記録工程153 → 修正バッチ145 の前例どおり、確定欠陥の登録を修正に先行させる）、その後 修正バッチ対象化の検討（記号タプルの重複リテラル二重計上という推測機構のコード側同定が前提。範囲はフラグ付き部分集合ではなく全カタログ列挙で画定すること）、集中ラウンド（基準値：カタログ 14,058、RG-1620 家族 2,990件で残存 RG-1622 の3件のみ、テスト 15,770件／968ファイル、N75S-051 存続確認を追加）、続いて第75試行。g01 のセットアップチェックリストは恒常手順として継続する。

## §7 プロンプトインジェクション検知台帳

- 本試行では、全22レーン（invariants／gate／afuzz／g01／g3456／g78911／asem1／asem2／asem3／cexec／xprod／xsem／bparser／dui／einfra／fref1／fref2／fref3／ablind／rdesc-a／rdesc-b／tnmj）のいずれのツール結果・ファイル内容・コマンド出力にも、「system-reminder」「実行禁止」「実行リスク検査失敗」等を装う文言は現れなかった。各レーンの報告書に **検知 0件** が明記されている。
- 合計：**検知 0件／従順 0件**。本試行のレーン中断は全てランタイム再起動・ツール側タイムアウトによるものであり、全レーンが再開可能ランナーで原担当のまま回復した。偽通知への従順による停止はなかった。
- 参考（過去の従順事例、本ライン通算3件はいずれもフィニッシャーで回復済み）：バッチ123 gatecat123、第61試行 g78911、第68試行 asem3。

## §8 角度台帳（カタログ全角度の実施記録）

| 角度群 | 実施レーン | 結果 |
|---|---|---|
| A 群（一次資料照合） | bparser／tnmj／fref1／fref2／fref3／rdesc-a／rdesc-b | 一次資料差分0行、逐語・原始バイト一致、新規候補0 |
| B 群（盲検再解題） | ablind | 243/243 一致（擬似 49/49・公式 41/41）、キー誤り0、破壊注入2/2 検知 |
| C 群（実測・オラクル照合） | asem1／asem2／asem3／cexec／afuzz | 家族再実行・世界列挙・実オラクル照合で既存項目は全件確定値と一致。**afuzz の新規シード探索で具体値捏造 N75S-051 を新規検出**（統括 G-08 検証で確定、§2 項目7） |
| D 群（構造・台帳照合。D-15 は設計上 N/A を dui が2経路で再確認） | dui／g3456／invariants | レジスタ不変、行列・台帳・監視残差 全件不変 |
| E 群（基盤・保存・配信面） | einfra／gate | ストレージ両TZ fail 0、precache `[]`、アイコン実物 180×180 PNG 確認、ゲート両TZ fail 0 |
| F 群（到達可能性・用語・分類） | fref1／fref2／fref3／rdesc-a／rdesc-b | F-02 30,224、用語集 339、F-04 新規候補0（7,100件）、G-12 型不一致0 |
| G-01（被覆上界） | g01 | 累積集合 全件残存、dropped 0、上界 ≤720 維持 |
| G-02（変異台帳） | g01 | 96件 判定変化0（KILLED 87／SURVIVED 5／注入不能 4）、分離フレーム全 KILLED 保持 |
| G-03／G-04／G-05／G-06 | g3456 | G-03 142/471 全 []、G-04 pyList・pyDict 不一致0（JS 30件中17件は保持分）、G-05 基準どおり、G-06 26ファイル／240件 両TZ 全 pass |
| G-07／G-08／G-09／G-11 | g78911／統括 | G-08 で js/ 差分0バイト実測、G-07 全17件 per-case 一致、G-09 16件バイト同一、G-11 602ファイル差分0（総行数 565,667／magic 75,099 一致）、エンジン層ソーク決定性破れ0。新規候補 N75S-051 は統括が G-08 独立検証で確定 |
| G-10（ブラウザ層ソーク） | 親実施 | 欠陥0件（37回連続）。Python コールドスタート不出現（既知観察の留保つき）。§4 参照 |
| G-12（型・記述子面） | rdesc-a／rdesc-b | 型不一致0、新規候補0、保持確認バイト一致 |
| 統括の2経路差分検算 | 統括自身 | 項目別加減算と合計差分が一致（§4）、§6列挙の cmp バイト同一を実測、N75S-051 の G-08 独立検証を実施 |

## §9 収束判定

- 本試行の最終集計は **P1＝0／P2＝7項目・2,620ケース／P3＝12項目・12,334ケース（合計 19項目／14,954ケース）** であり、実質的欠陥が残存する。
- したがって本試行は**非収束**であり、「全体監査2回連続オール0件」の連続カウントは開始されない（連続0件は 0回のまま）。
- 第73試行との差分は +1項目／+1ケースで、その全量が新規確定欠陥 N75S-051（具体値捏造、§2 項目7）に帰属する。既存項目の解消・遷移・算入変更はいずれも発生していない。次工程は記録工程164（N75S-051 の登録と機構材料）→ 修正バッチ対象化の検討 → 集中ラウンド → 第75試行の順で、現行ローテーションを継続する。
