# 第65試行 全体監査報告書（MUSE-CONV-R66-AUDIT-65）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **9bfc9c06**（F69-B 確定コミット。製品コード js/ は修正バッチ145製品コミット **95ffb764** と同一であることを統括および各レーンが `git diff 95ffb764 HEAD -- js/` ＝0行で実測。報告書骨格コミット 25ba30bb 以後のツリー差分も js/・tests/・scripts/ について 0行であることを各レーンが実測）。
- 役割：全22レーンの報告書を取り込み、裁定事項1〜7を行い、最終集計を正本として確定させる。**G-10（ブラウザ層ソーク）は親工程が並行実施し、その結果（欠陥0件）を統括が本報告書の §4 へ統合済み**であり、本報告書は全角度完走の完成形である。
- 前試行（第64試行）の確定集計：P1＝0項目／0ケース、P2＝6項目／2,655ケース、P3＝11項目／12,332ケース、合計 17項目／14,987ケース。
- 第64試行以降の製品変更：修正バッチ145（RG-1620 是正、製品コミット 95ffb764、js/types/python/engine.js のみ）と記録工程153・154（レジスタ・文書のみ）。集中ラウンド F68／F69 は測定のみ。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r66-evidence/`（各レーンの `<lane>-report.md`／`<lane>-progress.md`、COORDINATION.md、親の `parent-g10-*`）。
- 角度カタログ：`~/workspace/programming-practice-audit/audit-angle-catalog.md`（A〜F 群＋G-01〜G-12、D-15 は設計上 N/A）の全角度を実施した。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝6項目／2,619ケース、P3＝12項目／12,334ケース、合計 18項目／14,953ケース。**
- **本試行の新規欠陥検出：0件**。全22レーン＋G-10 のいずれからも新規候補はなかった（afuzz の新規シード 672419・cases66 400件でも新規候補 0件）。
- **第64試行との差分は −1項目ではなく +1項目／−34ケース**であり、全件帰属する：カタログ解消36件の保持確定（−36ケース）、RG-1620（N65D-102）の解消・算入除外（−1項目／−1ケース）、RG-1622 残存3件の新規算入（裁定7：+2項目／+3ケース）。解消・遷移の内訳は §4 の差分帰属で全件検算した。
- **本試行の新規裁定（裁定7）**：記録工程154で未解消・深刻度未裁定として登録された RG-1622（残存3件）について、深刻度を方向分類の作法で確定し集計へ算入した。捏造方向の sys0446-popU を P2（1項目／1ケース）、喪失方向の sys0101-popU・tgt-del-aft-sdu-pop2 を P3（1項目／2ケース）とする（§5 裁定7）。
- **収束判定：非収束**。実質的欠陥（18項目／14,953ケース）が残存するため、「全体監査2回連続オール0件」のカウントは開始されない（連続0件は依然 0回）。
- 裁定事項1〜6は全件維持を確定し、裁定7を新規に確定した（§5）。G-10（親実施）は**欠陥0件**（28回連続）で統合済みであり、本判定に含む（§4）。
- 2経路検算（項目別加減算／合計差分）は完全一致し、**説明の付かない差分は0件**（§4）。
- プロンプトインジェクション検知は全レーン合計 **0件**（§7）。
- 実施経過の注記：本試行の区間（第64試行測定点 5cb8dc05→9bfc9c06）には申告済み修正バッチ145が含まれるため、g78911 の G-08／G-11 は「区間差分0」という前試行型の期待値ではなく、区間差分がバッチ145単体の差分とバイト同一であること（未申告混入 0）をもって確認した。レーン側では invariants／gate／g01／afuzz／fref1 がランタイム再起動や SIGTERM による中断を再開ランナーで回復し完走した。gate のシャード timeout 抵触・fref2 の本走 TIMEOUT 3件はいずれも直接再実行等で全件切り分け済みであり測定結果への影響はない（§5・§6）。いずれも各レーン報告書に記録がある。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全22レーンのいずれも P1 相当の新規検出・存続項目を報告していない（G-10 も欠陥0件で P1 相当なし）。

## §2 P2 全列挙（6項目／2,619ケース）

1. **カタログ捏造系3クラス 2,137ケース**（invariants が現行ツリーで 64,024件を全数再測定し確定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **958**（primary raw 976、RG-1570 調整後）。第64試行値（2,173ケース）から **−36ケース**であり、全件が修正バッチ145による WORLD-DROP 解消36件の保持確定に帰属する（per-case 分類差分は F69-A・バッチ145確定値と 0件、解消36件は全件保持、clean→defect 0件）。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz が 4,770形を再実行し、分類・方向別・家族別とも確定値と完全一致（summary バイト同一、回帰0件）。状態不変。
3. **OVER 1ケース**：`N38S-001` のみ存続（afuzz が同一件を確認）。状態不変。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1 `lit-delu_popx-refeed-items`＋形C 捏造 KeyError パス2件。per-case で存続・不変。
5. **KeyError SPURIOUS-OK 1ケース**（cexec 主担当／invariants 副確認、二重計上なし）：`H-setitem-q5-deldel`。808集合の分類は前試行とバイト同一。存続。
6. **RG-1622 捏造方向 1ケース（本試行で新規算入、裁定7）**：`sys0446-popU`。RG-1620 家族（2,990件）の全数再実行で残存した3件のうち捏造方向の1件。アプリ提示は **["20", "D"]** だが、実 CPython 3.12.3 の世界列挙では出力は **["D"] のみ**であり '20' は全世界で到達不能な誤値である（asem2 が現行ツリーで世界列挙により再導出）。修正バッチ145で対照実験により別根（pop 連鎖の削除記録相互作用）と実証済みで、回帰テストに真値付き残存ピンとして固定されている。深刻度と算入の裁定根拠は §5 裁定7。

## §3 P3 全列挙（12項目／12,334ケース）

1. **カタログ喪失系2クラス 11,921ケース**（invariants 全数再測定）：MISSING-ERR **11,722**／CHECK **199**。第64試行と完全一致。悪化集合は247件が主クラス MISSING-ERR で存続し残り1件は解消済み OK（悪化一覧は r65 とバイト同一、md5 8d03f72f…）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し全件喪失方向のまま存続、捏造方向への変質0。全件列挙は本節末尾（機械列挙 `g3456-work/s6-enum-r66.txt` は前試行 `s6-enum-r65.txt` とバイト同一であることを統括自身が cmp で実測した。md5 01d5b7ba1d87194e9dba3f82f530ef28、5,419 bytes、ID 重複0）。
3. **RG-1580 P3分 123ケース**（LOSS）：afuzz 再実行で不変。
4. **G5-B 喪失方向 2ケース**（cexec）：`lit-delu-refeed-len`／`lit-popu-refeed-len`。存続・不変。
5. **KeyError LOSS-PART 2ケース**（cexec／invariants）：`G-od-q5-get5`／`G-od-q5-get7`。存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：afuzz 再測定で全件不変。
7. **監視残差 22ケース**（invariants が per-case で全件不変を確認）：APP-ERR 0／MISSING-ERR 3（`B-update-delx-geti-x`／`B-update-popx-geti-x`／`B-update-delu-geti-u`）／APPSILENT 11（`A2-setitem-upd-del-geti`／`A2-setitem-del-upd-geti`／`B-update-delx-geti-u`／`B-update-popx-geti-u`／`B-update-delu-geti-x`／`B-update-delu-geti-5`／`B-odict-delx-geti-u`／`B-odict-popx-geti-u`／`E-od-delx-geti`／`F-set-r1-disc-rm`／`F-set-r2-disc-rm`）／WORLD-DROP 7（`N1-odict-delu-memitems`／`N1-odict-delu-memkeys`／`N1-odict-popu-memitems`／`N1-odict-popu-memkeys`／`N2-u9-disc9-eqempty`／`N2-u9-disc9-ge1`／`N2-u9-disc9-len`）／PARTIAL-COVER 1（`N2-x9-rmu-mem9`）。
8. **スタブ 6ケース**（annotationlib）：fref2／fref3 が実 CPython 3.12.3 で `ModuleNotFoundError` を再実測し、オラクル不在のまま定型スタブ文で保持。状態不変。
9. **RG-1535 45ケース**（差分44件＋集合外 N39R-019、付記 N40R-011）：afuzz が summary 完全一致を確認、asem3 も実 R 4.3.3 新規オラクルで副確認（差分44件の ID 集合・内容とも完全一致）。状態不変。
10. **RG-1107 H家族 2ケース**（H-dict-get-identity／H-dict-in-identity）：invariants の行列再測定で 1,164/1,166、乖離2セルは保持裁定のまま状態不変。
11. **RG-1622 喪失方向 2ケース（本試行で新規算入、裁定7）**：`sys0101-popU`（アプリ提示 ["a"]／真値 ["20", "a"]、u=2 の世界のみ '20' を取りこぼす。分岐基盤クラス＝削除記録×再追加の値運搬）と `tgt-del-aft-sdu-pop2`（アプリ提示 ["20"]／真値 ["20", "D"]、u=2 の世界のみ 'D' を取りこぼす。スナップショット del と pop 具体ヒット経路の削除記録非参照）。いずれも asem2 が現行ツリーで世界列挙により再導出し、修正バッチ145で別根と実証済み、回帰テストに真値付き残存ピンとして固定されている。深刻度と算入の裁定根拠は §5 裁定7。
12. **精度残余群 0ケース**：asem1／asem2／asem3 が安全側存続を確認（未確定→誤値0）。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r66.txt` で、前試行の `s6-enum-r65.txt` とバイト同一であることを統括自身が cmp で実測した。ID 重複0）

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

## §4 ゲート・ベースライン要約と G-10（測定 HEAD 9bfc9c06）

### ゲート

（gate レーン実測、証拠 `gate-report.md`）全スイート（ファイル分割形）は UTC・Asia/Tokyo とも **968ファイル／15,770件／pass 15,769／fail 0／skip 1** で基準完全一致。skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみであり、その前提条件である `~/workspace/advanced-inventory/` の不在を gate レーンが開始時・終了時に実物確認した（配置条件：不在のためインベントリ照合が skip される。fail 0 が不変条件）。native-audit は rc=0・`all_passed: true`・checks 356・C# 59/59。precache は開始時・終了時とも `[]`（rc=0）。記録系5ファイルは両TZとも 35/35、fix144 は両TZ 7/7、fix145 は両TZ 28/28。シャード timeout（600秒）抵触は fix59-py-reflevels（両TZ）と conv-r9-xpath（Tokyo）で、単独再実行ではいずれも基準値どおり完走したためタイミング要因と切り分け、製品欠陥ではない。実行中のランタイム再起動による全シャード SIGTERM 中断は、既存行スキップ形の再開ランナーで回復し完走した（dupcheck：UTC 重複36・Tokyo 重複41、いずれも不一致0）。

### G-10（親実施）

- 親工程が v3 ハーネスで実施し、結果は証拠 `parent-g10.md`（同ディレクトリの `parent-g10-results.json`／`parent-g10-python-warm.json`／`parent-g10-soak.log`）として着地。統括が内容を確認し本節へ統合した。
- 結果：**欠陥 0件**（28回連続）。本ソークは初回で完走した（結果ファイル 16:31 JST 着地。その後のランタイム再起動でローカルサーバのみ停止したがソーク本体は完走済み）。
- 本ソーク（各エンジン120回）：Excel VBA／JavaScript／IPA擬似言語は mismatches 0／watchdogs 0 で完走。longSession rerunHash `eaadaad628a0d248` 一致。consoleErrors 0／pageErrors 0。
- Python はベースライン自体が起動ウォッチドッグに到達（mismatches 98／watchdogRuns 22 はタイムアウト提示基底の集計差異で、誤値・破損なし。第53・57〜64試行と同型のコールドスタート観察として記録し、欠陥に数えていない）。
- ウォームチェック：試行1で正規ハッシュ `e08fe43dd95ceedf` 到達・30/30 同一。
- 観察：Python localStorage 1790→1812（+22、第57〜64試行と同一パターン、他3エンジン不変、破損・誤提示なし）を裁定材料として記録。

### ベースライン要約

- レジスタ：**45,345件・1,622グループ（RG-01〜RG-1622、次の空き RG-1623）**。dui／g3456 が台帳・PROGRESS・DEVELOPMENT・記録系テストで一致確認（ドリフト 0件、RG 数値集合 1〜1622 に欠番なしを機械抽出で実測）。PRG-5 ピンは **154**、F67-1 も第64試行・バッチ154へ前進済み（dui がテスト実物で確認）。
- F-02 総数 **30,224**（対応 11,887／宣言範囲外 18,105／未検証 232）が分類規則を共有しない二手法で完全一致（fref1）、漏れ・到達不能 0・重複名の影 0。用語集 **339**／基礎ピン **142** 保持。C-11 implTotal **7,992** が3経路で完全一致（fref1）。LV-01 は全17種別の再生成が格納表とバイト一致（L1 1,407／L2 2,516／L3 26,301＝合計 30,224）。
- カタログ欠陥 **14,058**（invariants が 64,024件を現行ツリーで全数再測定し新基準と完全一致、per-case 分類差分・アプリ出力差分とも F69-A・バッチ145確定値と 0件）：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 958（primary raw 976）／MISSING-ERR 11,722／CHECK 199。バッチ145の遷移77件（WORLD-DROP→UNDET 36／UNDET→OK 37／PARTIAL-UNDET→OK 3／UNDET→PARTIAL-UNDET 1）は確定値と完全一致し、解消36件は全件保持、新規欠陥（clean→defect）0。
- 行列群：RG-1107 1,164/1,166（乖離2セル＝H家族・保持）／RG-1108 194/194／walk 505/505／伝播 50/50。消費者台帳112行は MATCH 367／UNK 43／DIFF 0／APP-ERROR 0 で前試行とバイト同一（接続108／部分4＝EQ-10／TR-04／MU-07／MU-08／未接続0 の内訳は従来どおり）。XSEM 814セルは xsem が全件新規実走し、バッチ127是正後の基準を含む全照合先（22照合先）と per-cell 差分0（裁定6）。csdiag 基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）は bparser が 1,428件で完全一致を確認。
- 変更無効化直積725セル：ok 107／UNK 618／FAIL 0（行ファイル SHA が前試行とバイト同一）。拡張直積1,037セル：ok 197／UNK 708／errOnly 108／FAIL 24（裁定3参照）。
- G-01 被覆残件上限：**≤720 を維持**（裁定5）。G-02 変異台帳96エントリは判定変化0件（KILLED 87／SURVIVED 5＝M106-2 stale・M113-4・M115-1・M115-9・M121-3 等価／注入不能4は後継で KILLED）、別枠変異も全件 KILLED 保持を g01 が再確認し、バッチ145代表変異3件（MUT-1 fail 12／MUT-2 fail 3／MUT-3 fail 1）を新規追加して全件 KILLED を確認した。
- 保存系は両TZ fail 0（einfra：UTC 131/131、Tokyo 163/163）。precache 613件不変、キャッシュ名 `programming-practice-8663b6615b852e` は現行値（einfra 実測。前試行値からの変化はバッチ145による正規の再生成）。
- **計数基準の注記（tnmj）**：python engine.js の一意リテラルは同一抽出器で **3,203件** であり、対称差 0。バッチ145の engine.js 変更（+7/−4行）でも新規・変更リテラルは 0件だった。

### 第64試行との差分帰属（全件・2経路検算）

#### 経路1：項目別加減算

| 項目 | 第64試行 | 変動 | 第65試行 | 帰属 |
|---|---:|---:|---:|---|
| P2 カタログ捏造系3クラス | 2,173 | −36 | 2,137 | 修正バッチ145の WORLD-DROP 解消36件の保持確定（invariants が per-case で確定） |
| P2 RG-1580 | 476 | 0 | 476 | 不変 |
| P2 OVER | 1 | 0 | 1 | 不変 |
| P2 G5-B 捏造方向 | 3 | 0 | 3 | 不変 |
| P2 KeyError SPURIOUS-OK | 1 | 0 | 1 | 不変 |
| P2 RG-1620（N65D-102） | 1 | −1 | 0 | 修正バッチ145で解消し、解消保持を asem2（家族 2,990件再実行）・afuzz（原典ケース fresh 再実行で ['a'] 一致）が確認。算入除外 |
| P2 RG-1622 捏造方向 | 0 | +1 | 1 | 裁定7で新規算入（sys0446-popU、§5） |
| **P2 小計** | **2,655（6項目）** | **−36** | **2,619（6項目）** | 項目数は −1（RG-1620）＋1（RG-1622）で相殺 |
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
| P3 RG-1622 喪失方向 | 0 | +2 | 2 | 裁定7で新規算入（sys0101-popU・tgt-del-aft-sdu-pop2、§5） |
| P3 精度残余群 | 0 | 0 | 0 | 不変 |
| **P3 小計** | **12,332（11項目）** | **+2** | **12,334（12項目）** | |
| **合計** | **14,987（17項目）** | **−34** | **14,953（18項目）** | |

#### 経路2：合計差分

- 14,953 − 14,987 ＝ **−34**。内訳：解消 −37件（カタログ36＋RG-1620 の1）・新規算入 +3件（RG-1622）・新規検出 0件・遷移 0件。項目数は 17→18（−1 RG-1620、+1 RG-1622 P2分、+1 RG-1622 P3分）。経路1と完全一致。**説明の付かない差分は0件。**

#### 裁定対象で算入しなかったもの（差分に現れないことの確認）

- RG-1597 残り86件（裁定1で未確定・不算入を維持）。H09 は別機構の未確定候補として分離維持。
- RG-1612 の残存喪失62件（裁定2で未確定・不算入を維持）。
- F45 拡張直積の観察集合13件（裁定3で観察維持、欠陥化しない）。cexec probe5 形D の改善方向の状態も観察のまま。
- afuzz 新規シード 672419（400件）：オラクル外の具体値提示は0件で計数外。標準セットの per-case 差分9件は全て喪失回復または UNK 付加であり、確定値への影響なし。
- fref2 の expected 照合における実行条件差2件（`cloudformation / input`・`python / input`）は欠陥としない（§5）。本試行の本走では3件が TIMEOUT となったが、直接再実行・入力供給・長時間実行の各経路で全件切り分け済みであり、ペア自体の正しさは独立経路で確認した。

#### 是正保持の確定

- バッチ145是正そのもの：RG-1620 解消保持を asem2（家族 2,990件全数再実行で分類が確定値と完全一致、残存は RG-1622 の3件のみ、原典ケースは提示 ["a"] でオラクル一致）・afuzz（原典ケース N65D-102 の fresh 再実行で解消を確認）が確認。fix145 新規テスト両TZ 28/28（gate）。バッチ145代表変異3件は全件 KILLED（g01 が新規追加して確認、F68-A／F69-A の確定値・ケース内訳まで一致）。
- バッチ144是正：RG-1618 解消保持を fref2（expected 全件照合で構造的不整合0、合成カタログはバッチ144確定ダンプとバイト一致）・fref1（合成カタログ差分は python open の expected 削除1件のみ）・fref3（全体ダンプは第64試行ダンプとバイト一致、md5 aabdab98…）が確認。
- バッチ140是正：RG-1616 解消保持を afuzz（欠陥範囲21件全件 EXACT）・asem2（950変種 FAB 0、バッチ140 C分類と per-case 差分0）が確認。
- 既存是正群：RG-1588／1589／1581／1577／1575／1530／1519／1529＋1551／1609／1603／1605／1608／1610／1614 の解消・是正保持を asem1／asem2／asem3／bparser／tnmj／rdesc-a／rdesc-b／fref3 が全件確認。RG-1611 U1 解消保持を dui が三経路で確認。消費者ガード57/57・統合相互作用37件 37/37（invariants）。変異台帳の検出力保持は g01 が別枠変異まで含め全件再確認。

## §5 裁定事項の結論

### 裁定1：RG-1597 残り86件 — **未確定・不算入の維持を確定**

- 根拠（bparser）：宣言側一次資料2ファイルの diff は **0行**（`js/types/csharp/` ディレクトリ全体でも0行。第64試行測定点→9bfc9c06 の js 差分56行は `js/types/python/engine.js` のみでバッチ145分）、言及数は前試行と完全一致（Guid 0／BitConverter 0／Version 0／Uri 0／GC 0／Path 0／Encoding 0／Environment 1（説明的使用のみ）／Random 24、`Random.Shared` 連鎖 0）し、Guid 列挙97件はバイト同一、RG-1597(b) 11件の解消保持（11/11）と残余86件の不変（うち NameError 言及24件）を per-case で確認した。asem1 も別経路で Guid 97件バイト同一を確認。実 csc は受理側の資料であり宣言範囲を定める資料にはならず、**境界を閉じる新規経路は得られなかった**。
- `System.String.Join` 修飾形1件（H09）は別機構の未確定候補として分離を維持する（CS1501 FALSE-REJECT 提示のまま不変）。
- 結論：一次資料に変化がない以上、欠陥確定の根拠は生じない。未確定・不算入を維持する。

### 裁定2：RG-1612（記録区分96件）— **未確定・不算入の維持を確定（第50試行裁定 (c) の4理由への新規材料なし）**

- 現行構成（afuzz が再分類し確定値と一致）：**CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／FAB 0**。全表面で FAB 0 を維持。残存喪失は62件。
- 4理由の再審（afuzz）：本試行でも裁定 (c) の4理由のいずれについても前提を変える新規材料は得られなかった（ext／abl／dedup／conc 等の全 summary がバイト同一）。
- 結論：再裁定条件（機構の単一同定、または格子の意味的閉包の論証＋重なり排除の意味的水準での完了）は満たされていない。**未確定・不算入を維持**する。喪失の実在（残存62件方向、全件 P3 方向）と FAB 0 は確定材料として記録する。

### 裁定3：F45 拡張直積の観察集合13件 — **観察維持を確定（再裁定条件4件はいずれも発動せず）**

- 根拠（xprod）：変更無効化直積725セルは ok 107／UNK 618／FAIL 0（行ファイル SHA が前試行・F47基準とバイト同一）。拡張直積1,037セルは ok 197／UNK 708／errOnly 108／FAIL 24、捏造値は全セルで **0件**、対前試行 per-case 差分 0件。第50試行報告書の再裁定条件4件を条件ごとに実測し、**いずれも発動なし**（KeyError 名指し保持、エラー世界は実 CPython の世界集合と一致、オラクル外具体値 0、提示形式に変更なし）。
- cexec probe5 形D は改善方向の状態を保持（xprod も副確認）。観察として記録し、欠陥に数えない。
- 結論：13件は観察のまま欠陥に数えない。

### 裁定4：M121-3 前提存続 — **等価前提の存続・失効条件不発動を確定（不算入のまま）**

- 根拠（g01）：(i) c-family.js 差分は対 9308cc08／0464b015／aff74df8／5cb8dc05 のいずれも **0行**（本試行区間の js 差分は engine.js のバッチ145分のみ）。(ii) 第2抑制ループの対象カテゴリは現行 c-family.js 行33168 で `["CompileError", "NameError", "SyntaxError"]` 不変。(iii) `RuntimeError` は現行 c-family.js 内0件。(iv) 拡張オラクル104件が正本・変異とも全一致し、逐語プローブは全9ファイルでバイト一致。
- 結論：失効条件（第2抑制ループの対象カテゴリ縮小）への該当はなく、M121-3 の等価変異分類は存続する。テスト検出ギャップにも製品欠陥にも数えない。将来カテゴリ縮小の変更が入れば本裁定は失効するという留保は維持する。

### 裁定5：G-01 上界 ≤720 — **維持を確定（更新なし）**

- 根拠（g01）：累積集合の残存確認で main 145（fileagg 122＋py-core 10＋R 13）／impl 247キー／occ 15 の全キーが本試行の still に残存し、**main／impl／occ の dropped は全区分0件**。区分別上限（fileagg ≤122・py-core ≤10・R ≤13・occ ≤156・py-impl ≤419）全て不変。
- 留意点（欠陥ではない）：本試行**単独**の still は main 186（前試行174、+12＝engine.js py-core 既存行）／impl 273（同266、+7）／occ 15 で、増加分は全て累積集合外（前試行で reached だったキー）であり上限に影響しない。バッチ145の変更行は含まれず、被覆トップアップでも不変だったため到達揺れと考察し、キー内訳つきで g01 報告書 §1.2 に記録した。次試行での同値回帰確認を残件として送る。
- 結論：累積残件上限 **≤720 を維持**する。

### 裁定6：XSEM 814セル照合 — **実施完了・差分0を確定**

- 根拠（xsem）：全814セルを現行ツリーで新規実走し、バッチ127是正後の基準を含む全照合先（22照合先）と **per-cell 差分 0**。記録工程126更新5セルは CompileError で基準一致、ピン8セルは全件 CompileError／CS0266 で保持。D3 ピンモデルは保持、fix85 は 4/4 pass、比較器への破壊注入は PASS。
- 結論：XSEM 照合は実施され、差分0が実測で確定した。

### 裁定7（新規）：RG-1622（残存3件）の深刻度と算入可否 — **深刻度を確定し集計へ算入する**

- 対象：記録工程154で未解消・深刻度未裁定として登録された3件。いずれも RG-1620 家族（2,990件）の全数列挙の残存であり、修正バッチ145で対照実験により RG-1620 の機構（`__sdAmb98` 標識の未参照）とは**別根**であることが実証され、回帰テスト `tests/fix145-python-rg1620.test.js` に真値付き残存ピンとして固定されている。
- 本試行の実測（asem2）：家族 2,990件を現行ツリーで全数再実行し、分類 OK 1,318／FAB 1／LOSS 2／UNDET-EXTRA 1,669 がバッチ145・F69-A の確定値と per-case 差分 0 で一致。残存欠陥は本3件のみであることを確定した。3件の提示値と実 CPython 3.12.3 の真値は世界列挙により本試行で再導出された：
  - `sys0446-popU`（捏造方向）：提示 ["20", "D"]／真値 ["D"] のみ。'20' は全世界で到達不能な誤値。
  - `sys0101-popU`（喪失方向）：提示 ["a"]／真値 ["20", "a"]。u=2 の世界のみ '20' を取りこぼす。機構は分岐基盤クラス（削除記録×再追加の値運搬）。
  - `tgt-del-aft-sdu-pop2`（喪失方向）：提示 ["20"]／真値 ["20", "D"]。u=2 の世界のみ 'D' を取りこぼす。機構はスナップショット del と pop 具体ヒット経路の削除記録非参照。
- 裁定の根拠：(1) 3件はいずれも具体プログラムに対する提示値と真値の乖離が、バッチ145の対照実験と本試行の世界列挙再導出という2経路で確定している。(2) 家族の全数列挙（2,990件）により範囲は閉じており、RG-1612 の不算入理由（範囲未閉鎖・機構未同定・重なり未排除）はいずれも本3件には該当しない（機構クラスは件ごとに同定済みで、RG-1620 本体・§6簇・RG-1580 のいずれとも重ならないことが修正バッチ145で確認されている）。(3) 深刻度は方向分類の作法に従う：到達不能な具体値の提示（捏造方向）は P2、到達可能な値の取りこぼし（喪失方向）は P3。RG-1580 の方向別分割算入の先例に倣い、RG-1622 は P2 に 1項目／1ケース、P3 に 1項目／2ケースとして算入する。
- 結論：**RG-1622 を確定欠陥として算入する**（P2：sys0446-popU、P3：sys0101-popU・tgt-del-aft-sdu-pop2）。次工程（記録工程）へ RG-1622 の状態注記（本裁定による深刻度確定・算入開始）の追記を送る。是正は修正バッチの仕事であり本試行では行わない。sys0101-popU が §6簇と同級の分岐基盤クラスに属する点は、是正設計時の留意として記録する。

### その他の確定事項

- **RG-1620 の解消確定**（asem2 主担当＋afuzz 副確認）：家族 2,990件の再実行で解消68件相当の保持と原典ケースの解消を確認し、第64試行で算入した 1ケースは本試行から算入除外とした。レジスタ側は記録工程154で解消として反映済み。
- **RG-1618 の解消保持**（fref2 主担当＋fref1／fref3 副確認）：fref2 が現行ツリー（9bfc9c06）で expected 全件照合を再実測し、対象 **429件**／一致 **427**／実行条件差 **2**（`cloudformation / input`・`python / input`）／構造的不整合 **0** を確定した。合成カタログ上で python open の expected キーは存在せず（明示削除が機能継続）、str.format の正しい expected 継承は保持され、合成カタログはバッチ144確定ダンプとバイト一致する。新規 RG 提案はなし。
- **RG-1614**：不算入確定済みの扱いを維持し、是正保持を bparser（3,350形バイト同一・28件解消保持・裸形6件は実 csc 6/6 ACCEPT）・asem1・tnmj が確認した。
- **記録分類**（RG-1546／1553／1563 M27／1570／1574、配列初期化子の診断番号相違）は欠陥に数えない扱いを維持。RG-1570 はカタログ内21件＋N38D-164 の計22件構成で存続することを invariants が確認した（主 WORLD-DROP 18＝記録区分／主 MISSING-ERR 3、N38D-164 は OK-UNK で注入により判定変化）。
- **保持項目**（RG-1531 HOLD、BP46-E3、E-10、UC 系、U-1〜U-5、Power Fx 残存形、std::NULL 観察分離、log 1ulp 残差）は各担当レーンが状態不変を確認した（§6）。

## §6 精度残余・未確認事項・送り事項

### 精度残余（確定材料・欠陥には数えない）

- **P-01（einfra）**：製品由来の確定劣化は認められない（ベースツリー ca9202da 対照で現行・ベースとも完走し、時間分布の重なりが大きく測定環境起因と切り分け）。
- **gate のシャード timeout 抵触ファイル**（fix59-py-reflevels 両TZ、conv-r9-xpath Tokyo）：共有 CPU 競合によるタイミング要因であり、単独再実行で基準値どおり完走に確定。回帰ではない。g01 の全テスト集計における初回 cancelled 2件も単独再実行で全 pass と切り分け済み。
- **fref2 の本走 TIMEOUT 3件**（input×2、python pandas.DataFrame×1）：本走中は共有CPU枯渇状態であり、pandas 形は制限120秒の直接実行で両形とも出力 `30` 一致、input 2形は stdin／PTY 供給の独立経路でペア自体の正しさを確認した。実行条件差として裁定し、欠陥ではない。
- **g01 の本試行単独 still 増加**（main +12／impl +7）：累積集合外の到達揺れであり、上界・欠陥集計に影響しない（裁定5の留意点）。次試行での回帰確認を残件とする。
- **rg-desc の未確認分離3件**（mccollect／mcparallel／zstdfile）：いずれもカタログ外語彙の診断不達であり、アプリ側の欠陥ではない。バージョン差観察11件も状態不変。
- **tnmj の tpl-analyze missingNums 順序差2行**：集合完全一致の既知非決定性であり、文言変化ではない。

### 未確認・保持のまま次回へ送る事項

- **E-10（einfra）**：未確認のまま（storage リスナ 0件、沈黙喪失は認められない）。
- **E-08 の間接確認（einfra）**：配布側の直接確認が構造上不可能なため、帰属 72件（PUB_EQ_BASE 70／PUB_OTHER 2）の間接確認にとどまる。前試行と同状態。
- **保持項目群**：RG-1531 HOLD／BP46-E3／UC 系／U-1〜U-5／Power Fx 残存形／std::NULL 観察分離／log 1ulp 残差（asem2 が逐語63形で 63/63 完全一致を確認）——いずれも状態不変。
- **F-03（構造的限界）**：本ラウンドの全レーンが認識した構造的限界であり、欠陥としては数えない。製品コード・テスト・レジスタへの変更は本試行の禁止事項であり、是正は次工程の判断に送る。

### 次工程への送り

- G-10 節は親工程の結果（欠陥0件、28回連続）を統括が統合済みである。本報告書は全角度完走の完成形である。
- §5 の裁定1〜6はいずれも前試行の裁定を維持したものであり、再裁定条件の発動はなかった。条件を変える新規証拠が出た場合は次試行で再審する。
- **RG-1622 の状態注記追記を次工程（記録工程155）へ送る**：本試行の裁定7（深刻度確定：sys0446-popU＝P2、sys0101-popU・tgt-del-aft-sdu-pop2＝P3、算入開始）を RG-1622 のレジスタ項目へ注記すること。レジスタ件数・グループ数の変化はない見込みだが、実物で確認すること。
- 集中ラウンド（F70／F71）は記録工程155の後に従来の回転で実施し、カタログ新基準 14,058 と RG-1622 の3件の存続を保持確認の対象に含めること。
- g01 の単独 still 到達揺れ（main +12／impl +7）は次試行で同値回帰を確認すること。

## §7 プロンプトインジェクション検知集計

全22レーンの報告に明示された検知件数を集計した（統括の集計値。出典は各レーン報告書のインジェクション節）。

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

- 本試行ではいずれのレーンも権威を装う指示文言に遭遇しなかった。第61試行で偽通知への従順が発生した g78911 レーンも、本試行は同種文言に遭遇せず担当範囲を完走した（第62〜第64試行に続き4回連続）。

## §8 角度別実施台帳（全角度・剪定なし）

| 角度 | 担当レーン | 実施結果 |
|---|---|---|
| 盲検（キーを見ない解き直し） | ablind | 盲検 243/243・公式 41/41・キー誤り 0。エンジン出力は前試行とバイト同一。CHECK 16＋REVIEW-MIXED 1 は表現差・意図的誤りであり欠陥でない。破壊注入 2/2 検知 |
| ファズ・敵対的入力 | afuzz | 既存全表面で FAB 0 を維持。RG-1612 構成不変・RG-1580 summary バイト同一・OVER は N38S-001 のみ・精度喪失54全件不変・RG-1616 21件全件 EXACT。N65D-102（RG-1620 原典）の解消を fresh 再実行で確認。新規シード 672419×400件で新規候補 0 |
| 意味監査 A（RG-1603/1605/1608+1614・PAD／Power Fx） | asem1 | 是正保持は全件バイト同一・分類同一。PAD／Power Fx 逐語出力バイト同一、STDNULL 不変、std::NULL 観察分離不変。Guid 97件を別経路で副確認。未確定→誤値 0 |
| 意味監査 B（RG-1616 副確認・RG-1620 家族・log 残差・B-07） | asem2 | 950変種（part760／ext190）で FAB 0、バッチ140 C分類と per-case 差分 0・前試行実測とバイト同一。RG-1620 家族 2,990件全数再実行で分類が確定値と完全一致し、残存は RG-1622 の3件のみ（裁定7の材料）。log 1ulp 残差は逐語63形で 63/63 完全一致。B-07 40/40 |
| 意味監査 C（RG-1535 副確認・境界・トラップ） | asem3 | RG-1535 は実 R 4.3.3 新規オラクルで差分44件の ID 集合・内容とも完全一致、N39R-019／N40R-011 不変。境界プローブ286件＋補充36件 diffs=0（2^53／2^61／2^64 の ±1 と負数の両側確認）。未確定→誤値 0。破壊注入 PASS |
| パーサ／C# 宣言境界 | bparser | 裁定1（RG-1597）の一次資料 diff 0行を実測。Guid 97件バイト同一・残余86件不変・H09 分離維持。csdiag 1,428件基準完全一致。RG-1614 3,350形バイト同一・裸形6件 実 csc 6/6 ACCEPT。RG-1531 HOLD／BP46-E3 不変 |
| 実行系（G5-B・KeyError・プローブ） | cexec | G5-B 捏造3・喪失2 が per-case 存続。KeyError 808集合は前試行とバイト同一（SPURIOUS-OK 1・LOSS-PART 2 存続）。プローブ12件バイト一致、probe5 形D 改善形維持。沈黙切り捨て 0 |
| UI・レジスタ整合 | dui | レジスタ 45,345件／1,622グループ・ドリフト 0。PRG-5 ピン 154・F67-1 の第64試行・バッチ154追随をテスト実物で確認。D-15 は静的走査＋headless の二経路で N/A を再確認。RG-1611 U1 解消保持を三経路で確認。記録系35/35・UI系 102/102・Part3 156,016組合せ violations 0 |
| インフラ・保存・precache | einfra | 保存系両TZ fail 0（UTC 131/131、Tokyo 163/163）。precache 613件不変、キャッシュ名は現行値、アイコン実物 180×180 PNG。E-08 間接確認で同状態、E-10 未確認のまま。P-01 は製品由来の確定劣化なし |
| 参照実装 1（F-02・C-11・LV-01） | fref1 | F-02 30,224 を二手法で確認（到達不能 0・重複名の影 0）。C-11 implTotal 7,992 を3経路で確定。LV-01 再生成バイト同一。RG-1618 の影響は合成カタログ差分1件（python open の expected 削除）のみ |
| 参照実装 2（RG-1618・expected 照合） | fref2 | expected 照合 429件で構造的不整合 0 → RG-1618 解消保持を確定。本走 TIMEOUT 3件は環境要因と実測特定し直接再実行等で切り分け済み。スタブ6件不変。破壊注入 PASS |
| 参照実装 3（全体ダンプ差分） | fref3 | 全体ダンプは第64試行ダンプとバイト一致（md5 aabdab98…）。対是正前基準の差分は python/open の expected 1件のみ。スタブ6件不変 |
| G-01 被覆・G-02 変異・M121-3 | g01 | 裁定4（前提存続）・裁定5（≤720 維持）を実測で確定。変異台帳96件の判定変化 0、別枠変異は全件 KILLED、バッチ145代表変異3件を新規追加し全件 KILLED。本試行単独 still の到達揺れは累積集合外で上限に影響なし（§5 裁定5） |
| G-03〜G-06・§6簇・レジスタドリフト | g3456 | §6簇155件が全件喪失方向で存続（機械列挙は前試行とバイト同一、統括が cmp で実測）。G-06 は 26ファイル／240件両TZ 240/240。レジスタドリフト 0。G-03／G-04／G-05 は判定変化なし |
| G-07〜G-09・G-11（差分・分布・ソーク・行数） | g78911 | G-08 は区間 js/ 差分がバッチ145単体の差分とバイト同一であることを2経路で確認（95ffb764→9bfc9c06 は 0バイト、未申告混入 0）。G-07 全17件 per-case 完全一致（破壊注入 DETECTED）。G-09 16件バイト一致。エンジン層ソーク 6プログラム×240回で決定性破れ 0・状態漏れ 0。G-11 は計測差分が engine.js 1ファイルのみで全てバッチ145で説明可能（総行数 565,667＝+3、マジック 75,099＝−3） |
| ゲート（全スイート・native-audit・precache） | gate | 両TZ 968ファイル／15,770件／pass 15,769／fail 0／skip 1（配置条件＝`~/workspace/advanced-inventory/` 不在を実物確認）。native-audit all_passed（356件）。precache は開始・終了とも `[]`。記録系 35/35・fix144 7/7・fix145 28/28（両TZ）。シャード timeout 抵触とランタイム再起動による中断は再開ランナー・単独再実行で基準どおり完走しタイミング要因と切り分け |
| 不変条件・カタログ全数・行列・消費者台帳 | invariants | 64,024件全数再測定で新基準 14,058 と完全一致（per-case 差分 0）。バッチ145の解消36件は全件保持、clean→defect 0。行列4種・消費者台帳112行・監視残差22件を per-case で確認。破壊注入は FAB／LOSS／SPURIOUS 各 5/5 検出（WORLD-SWAP 非検出は既知特性） |
| 参照記述 A（F-04 前半・G-12） | rdesc-a | F-04 前半 3,550件で新規候補 0。G-12 種別不一致 0（結果 JSON は前試行とバイト一致）。R 節バイト同一。是正保持全件バイト一致。破壊注入 compare 5/5・g12 2/2 |
| 参照記述 B（F-04 後半・S4 軸） | rdesc-b | F-04 後半 3,550件で新規候補 0。S4 軸 799/799 一致。是正保持全件バイト一致。破壊注入 5/5 |
| 文言・文字列リテラル | tnmj | python engine.js の一意リテラル 3,203件で対称差 0（バッチ145の変更でも新規・変更リテラル 0）。RG-1610 7形・RG-1614・RG-1605 列挙・decimal 列挙いずれも保持。回帰テスト 190件全 pass。破壊注入 3/3 |
| 直積（変更無効化・拡張） | xprod | 裁定3（観察集合13件の維持）を実測で確定。725セル ok 107／UNK 618／FAIL 0、拡張1,037セル ok 197／UNK 708／errOnly 108／FAIL 24、捏造値 0 |
| XSEM 814セル | xsem | 全814セルを新規実走し全照合先（22照合先）と per-cell 差分 0（裁定6）。D3 ピンモデル保持、fix85 4/4、破壊注入 PASS |
| G-10 ブラウザ層ソーク | 親工程（並行実施） | **実施完了・欠陥0件**（28回連続）。本ソークは初回で完走。VBA／JS／IPA は正規ハッシュで mismatches 0。Python はベースライン自体が起動ウォッチドッグに到達するコールドスタート現象が出現した（mismatches 98／watchdogRuns 22）が、誤値・破損はなくウォームは試行1で正規ハッシュ到達・30/30 同一。localStorage +22 の変化は観察として記録（§4） |
| RG-1622 裁定の材料検証 | 統括 | 実施：asem2 の家族全数再実行（2,990件、per-case 差分 0）と世界列挙による3件の真値再導出をもって、裁定7の確定材料とした。新規欠陥の新規検出がなかったため、本試行では G-08 型の新規確定検証は発生しなかった |
| 差分帰属の2経路検算 | 統括 | 実施：項目別加減算と合計差分が完全一致し、差分 −34件の全件帰属（解消 −37・新規算入 +3）と、説明の付かない差分 0 を確認（§4）。§6簇の機械列挙は統括自身が cmp で前試行とバイト同一を実測 |

### 未実施・留保の理由

- **G-10**：親工程が並行実施し、結果（欠陥0件、28回連続）を統括が §4 へ統合済み。未実施の角度ではない。
- **D-15（テーマ切替）**：dui が二経路で対象機能の不存在を確認し N/A とした（未実施ではなく対象なしの確定）。
- **F-03**：構造的限界として全レーンが認識したものであり、角度の欠落ではない。欠陥には数えない。
- **E-08**：配布側の直接確認が構造上不可能なため間接確認にとどまる（角度自体は実施済み）。
- 上記以外に未実施の角度はない。

## §9 収束判定

- 基準：「全体監査2回連続オール0件」。
- 本試行の結果は P1＝0／P2＝6項目・2,619ケース／P3＝12項目・12,334ケース（合計 18項目／14,953ケース）であり、実質的欠陥が残存する。**非収束**であり、連続オール0件のカウントは開始されない（連続0件は依然 0回）。
- 本試行で確定した変化は、解消保持の確定による −37件（カタログ36件＋RG-1620 の1件）と、RG-1622 の新規算入 +3件であり、新規検出は 0件、その他の全項目は第64試行から不変であった。
- G-10 は統合済みで欠陥0件であり、本判定に含む（G-10 由来の新規の実質的欠陥はなかった）。
