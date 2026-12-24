# 第64試行 全体監査報告書（MUSE-CONV-R65-AUDIT-64）— 全体監査フルラウンド

- 対象：sylpica/programming-practice、測定ツリー `~/workspace/programming-practice-audit/repo-reffix/`、測定 HEAD **5cb8dc05**（F67-B 確定コミット。製品コード js/ はバッチ144製品コミット **e6282988** と同一であることを統括および各レーンが `git diff e6282988 HEAD -- js/` ＝0行で実測。報告書骨格コミット 74ca97e3 以後のツリー差分も js/・tests/・scripts/ について 0行であることを各レーンが実測）。
- 役割：全22レーンの報告書を取り込み、裁定事項1〜6を行い、最終集計を正本として確定させる。**G-10（ブラウザ層ソーク）は親工程が並行実施し、その結果（欠陥0件）を統括が本報告書の §4 へ統合済み**であり、本報告書は全角度完走の完成形である。
- 前試行（第63試行）の確定集計：P1＝0項目／0ケース、P2＝5項目／2,654ケース、P3＝11項目／12,332ケース、合計 16項目／14,986ケース。
- 第63試行以降の製品変更はなし（記録工程152、集中ラウンド F66／F67 は測定のみ）。
- 証拠：`~/workspace/programming-practice-audit/work/conv-r65-evidence/`（各レーンの `<lane>-report.md`／`<lane>-progress.md`、COORDINATION.md、親の `parent-g10-*`、統括の G-08 検証記録 `coord-work/coord-g08-n65d102.md`）。
- 角度カタログ：`~/workspace/programming-practice-audit/audit-angle-catalog.md`（A〜F 群＋G-01〜G-12、D-15 は設計上 N/A）の全角度を実施した。

## §0 判定（結論先行）

- **最終集計：P1＝0項目／0ケース、P2＝6項目／2,655ケース、P3＝11項目／12,332ケース、合計 17項目／14,987ケース。**
- **本試行の新規欠陥検出：1件**（N65D-102、P2、1ケース、捏造方向）。afuzz レーンが新規シード 415937（cases65 400件）で検出し、統括が G-08 の作法で2つの独立経路（自作ハーネスによる現行ツリー実走／実 CPython 3.12.3 の27世界列挙）により確定した（§2 項目6、証拠 `coord-work/coord-g08-n65d102.md`）。これ以外の新規検出は全22レーン＋G-10 のいずれからもなかった。
- **第63試行との差分は +1項目／+1ケース**であり、全件が N65D-102 の新規確定に帰属する。解消 0件・遷移 0件（§4 の差分帰属で全件検算）。
- **収束判定：非収束**。実質的欠陥（17項目／14,987ケース）が残存するため、「全体監査2回連続オール0件」のカウントは開始されない（連続0件は依然 0回）。
- 裁定事項1〜6は全件確定した（§5）。G-10（親実施）は**欠陥0件**（27回連続）で統合済みであり、本判定に含む（§4）。
- 2経路検算（項目別加減算／合計差分）は完全一致し、**説明の付かない差分は0件**（§4）。
- プロンプトインジェクション検知は全レーン合計 **0件**（§7）。
- 実施経過の注記：レーン側では invariants／g01 がランタイム再起動による中断を再開ランナーで回復し完走した。invariants の初回カタログ起動は runner が複製済み r64 家族出力を検出して全家族を skip したため、レーンが工程を停止し生成物を全削除して再実走した（本報告書の invariants 値は全て再実走分）。fref1 の LV-01 初回 exit=1 は自レーン資産読み替えによるスクラッチ側改名が原因の測定側人工物であり、現行ツリー無傷・復元後の全種別 MATCH で確定した。fref2 の本走 TIMEOUT 3件・gate のシャード timeout 抵触は、制限を広げた直接再実行等で全件切り分け済みであり測定結果への影響はない（§5・§6）。いずれも各レーン報告書に記録がある。

## §1 P1 全列挙（0項目／0ケース）

- 該当なし。全22レーンのいずれも P1 相当の新規検出・存続項目を報告していない（G-10 も欠陥0件で P1 相当なし）。

## §2 P2 全列挙（6項目／2,655ケース）

1. **カタログ捏造系3クラス 2,173ケース**（invariants が現行ツリーで 64,024件を全数再測定し確定）：FAB-VALUE **303**／SPURIOUS-ERR **876**／WORLD-DROP **994**。第63試行値と完全一致（per-case 差分0件・分類差分0件、家族別アプリ出力 md5 は 15/15 一致）。状態不変。
2. **RG-1580 P2分 476ケース**（FAB 459＋BOTH 17）：afuzz が 4,770形＋599形を再測定し、分類・方向別・家族別とも第63試行と完全一致（summary バイト同一、回帰0件）。状態不変。
3. **OVER 1ケース**：`N38S-001` のみ存続（afuzz が同一件を確認）。状態不変。
4. **G5-B 捏造方向 3ケース**（cexec）：DROP #1 `lit-delu_popx-refeed-items`＋形C 捏造 KeyError パス2件。per-case で存続・不変（g3456 も副確認し分類一致）。
5. **KeyError SPURIOUS-OK 1ケース**（cexec 主担当／invariants 副確認、二重計上なし）：`H-setitem-q5-deldel`。808集合の分類は前試行とバイト同一。存続。
6. **N65D-102（新規確定、1ケース、捏造方向）**：Python の dict 操作列で、実 CPython では到達不能な具体値 `'20'` をアプリが提示する。ケース（pre=SU、afuzz 新規シード 415937 の cases65 より）：
   ```
   d = {x: 'b', 5: 'b'}
   d[5] = 'a'
   d.clear()
   d[u] = 'a'
   d.setdefault(2, 20)
   print(d.pop(u, 'D'))
   ```
   アプリ出力は提示値 **["20", "a"]**（nPaths 2）に対し、オラクル（実 CPython 3.12.3）は **['a']** のみ。clear 後に残るキーは u（値 'a'）と、u≠2 のとき setdefault で入る 2（値 20）のみであり、pop(u) は全世界で 'a' を返す（u==2 では setdefault は既存キー u に対して無効）。'20' の提示は捏造である。確定は G-08 の作法による2経路：経路A＝統括自作ハーネスが現行ツリーの registry から python 定義を取得し `py.simulate` を直接実行（提示値 ["20", "a"] を再現）、経路B＝実 CPython 3.12.3 で x∈{1,2,3}×u∈{0,1,2,3,5,9,20,-1,100} の27世界を列挙し出力は {'a': 27} のみで '20' は到達不能（記録 `coord-work/coord-g08-n65d102.md`、証拠 `afuzz-n65d102-case.json`／`afuzz-n65d102-app.json`／`afuzz-fab65-check-out.txt`）。既存項目との重なりなし：RG-1612 は FAB 0 で方向が異なり、RG-1616 は pop/del の削除記録漏れで機構が異なり（本件の仮説機構は setdefault のキー既存性保持漏れ）、§6簇は getitem の喪失方向である。出所は新規シード corpus でありカタログ corpus と二重計上にならない（cases63／64／38 の同種確認では 0件）。家族の全数列挙と修正は修正バッチの仕事であり本試行では行わない。次工程（記録工程153）へ新規 RG として登録を提案する（次空き RG-1620）。

## §3 P3 全列挙（11項目／12,332ケース）

1. **カタログ喪失系2クラス 11,921ケース**（invariants 全数再測定）：MISSING-ERR **11,722**／CHECK **199**。第63試行と完全一致。悪化247件は主クラス MISSING-ERR のまま存続（悪化248集合の残り1件 `lit-delx_popuND_refeed-memx` はバッチ133による既解消分で本試行の変化ではない。悪化一覧は r64 とバイト同一、md5 8d03f72f…）。
2. **§6簇 155ケース**（LOSS-WITH-UNDET 126／DROP-DIRECTION 29）：g3456 が逐語再実行し全件喪失方向のまま存続、捏造方向への変質0。全件列挙は本節末尾（機械列挙 `g3456-work/s6-enum-r65.txt` は前試行 `s6-enum-r64.txt` とバイト同一であることを統括自身が cmp で実測した。md5 01d5b7ba1d87194e9dba3f82f530ef28、5,419 bytes、ID 重複0）。
3. **RG-1580 P3分 123ケース**（LOSS）：afuzz 再測定で不変。
4. **G5-B 喪失方向 2ケース**（cexec）：`lit-delu-refeed-len`／`lit-popu-refeed-len`。存続・不変。
5. **KeyError LOSS-PART 2ケース**（cexec／invariants）：`G-od-q5-get5`／`G-od-q5-get7`。存続。
6. **精度喪失 54ケース**（UNDER 53＋`N38D-031`）：afuzz 再測定で全件不変。
7. **監視残差 22ケース**（invariants が per-case で全件不変を確認）：APP-ERR 0／MISSING-ERR 3（`B-update-delx-geti-x`／`B-update-popx-geti-x`／`B-update-delu-geti-u`）／APPSILENT 11（`A2-setitem-upd-del-geti`／`A2-setitem-del-upd-geti`／`B-update-delx-geti-u`／`B-update-popx-geti-u`／`B-update-delu-geti-x`／`B-update-delu-geti-5`／`B-odict-delx-geti-u`／`B-odict-popx-geti-u`／`E-od-delx-geti`／`F-set-r1-disc-rm`／`F-set-r2-disc-rm`）／WORLD-DROP 7（`N1-odict-delu-memitems`／`N1-odict-delu-memkeys`／`N1-odict-popu-memitems`／`N1-odict-popu-memkeys`／`N2-u9-disc9-eqempty`／`N2-u9-disc9-ge1`／`N2-u9-disc9-len`）／PARTIAL-COVER 1（`N2-x9-rmu-mem9`）。
8. **スタブ 6ケース**（annotationlib）：fref2／fref3 が実 CPython 3.12.3 で `ModuleNotFoundError` を再実測し、オラクル不在のまま定型スタブ文で保持。状態不変。
9. **RG-1535 45ケース**（差分44件＋集合外 N39R-019、付記 N40R-011）：afuzz が実 R 4.3.3 新規オラクルで summary 完全一致を確認、asem3 も R 側独立経路で副確認（差分44件の ID 集合・内容とも完全一致）。状態不変。
10. **RG-1107 H家族 2ケース**（H-dict-get-identity／H-dict-in-identity）：invariants の行列再測定で 1,164/1,166、乖離2セルは保持裁定のまま状態不変。
11. **精度残余群 0ケース**：asem1／asem2／asem3 が安全側存続を確認（未確定→誤値0）。

### §6簇 155件の全件列挙（g3456 逐語再実行、LOSS-WITH-UNDET 126／DROP-DIRECTION 29、捏造方向への変質0。正本は機械生成列挙 `g3456-work/s6-enum-r65.txt` で、前試行の `s6-enum-r64.txt` とバイト同一であることを統括自身が cmp で実測した。ID 重複0）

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

## §4 ゲート・ベースライン要約と G-10（測定 HEAD 5cb8dc05）

### ゲート

（gate レーン実測、証拠 `gate-report.md`／`gate-final-utc.rows`／`gate-final-tokyo.rows`／`gate-individual.txt`／`gate-native-audit.log`）全スイート（ファイル分割形）は UTC・Asia/Tokyo とも **967ファイル／15,742件／pass 15,741／fail 0／skip 1** で基準完全一致、前試行差分 0。skip 1 は両TZとも `adv-b4-r-data2` のみであり、その前提条件である `~/workspace/advanced-inventory/` の不在を gate レーンが開始時・終了時に実物確認した（配置条件：不在のためインベントリ照合が skip される。fail 0 が不変条件）。native-audit は rc=0・`all_passed: true`・checks 356・C# 59/59・python_execution 217（初回は内部 timeout で不完走だったが、単独再実行で基準どおり完走しタイミング要因と切り分け）。precache は開始時・終了時とも `[]`（rc=0）。記録系5ファイルは両TZとも 35/35、バッチ144回帰テスト（fix144-python-rg1618）は両TZとも 7/7（参考継続確認の fix140 3/3・batch117-len 38/38 も両TZ全 pass）。シャード timeout（600秒）抵触は fix59-py-reflevels（両TZ）と conv-r9-xpath（Tokyo のみ）で、単独再実行ではいずれも基準値どおり完走したためタイミング要因と切り分け、製品欠陥ではない。シャードはランタイム再起動による SIGTERM 中断を再開形式（完了済み行をスキップ）で回復し、全8シャードが DONE に到達した。重複行は全件同一内容であることを dupcheck で確認した（UTC 967一意／重複41ファイル・不一致0、Tokyo 967一意／重複39ファイル・不一致0）。測定条件の注記：実 HEAD 74ca97e3（報告書骨格コミット）時点で `git diff 5cb8dc05 HEAD -- js/` ＝0行であることを各レーンが実測した。

### G-10（親実施）

- 親工程が v3 ハーネスで実施し、結果は証拠 `parent-g10.md`（同ディレクトリの `parent-g10-results.json`／`parent-g10-python-warm.json`／`parent-g10-soak.log`）として着地。統括が内容を確認し本節へ統合した。
- 結果：**欠陥 0件**（27回連続）。本ソークは初回で完走した。
- 本ソーク（各エンジン120回）：Excel VBA／JavaScript／IPA擬似言語は mismatches 0／watchdogs 0 で完走。longSession rerunHash `eaadaad628a0d248` 一致。consoleErrors 0／pageErrors 0。
- Python はベースライン自体が起動ウォッチドッグに到達（mismatches 98／watchdogRuns 22 はタイムアウト提示基底の集計差異で、誤値・破損なし。第53・57〜63試行と同型のコールドスタート観察として記録し、欠陥に数えていない）。
- ウォームチェック：試行1で正規ハッシュ `e08fe43dd95ceedf` 到達・30/30 同一。
- 観察：Python localStorage 1790→1812（+22、第57〜63試行と同一パターン、他3エンジン不変、破損・誤提示なし）を裁定材料として記録。

### ベースライン要約

- レジスタ：**45,304件・1,619グループ（RG-01〜RG-1619、次の空き RG-1620）**。dui／g3456 が台帳・PROGRESS・DEVELOPMENT・記録系テストで一致確認（ドリフト 0件）。記録工程152の台帳差分は **0行**（注記挿入なし・レジスタ不変）。PRG-5 ピンは **152**、F67-1 も第63試行・バッチ152へ前進済み（dui がテスト実物で確認）。
- F-02 総数 **30,224**（対応 11,887／宣言範囲外 18,105／未検証 232）が分類規則を共有しない二手法で完全一致（fref1）、漏れ・到達不能 0・重複名の影 0。用語集 **339**／基礎ピン **142** 保持。C-11 implTotal **7,992** が3経路で完全一致（fref1）。LV-01 は全17種別の再生成が格納表とバイト一致し、組み立て再生成物も格納表とバイト同一（L1 1,407／L2 2,516／L3 26,301＝合計 30,224）。
- カタログ欠陥 **14,094**（invariants が 64,024件を現行ツリーで全数再測定し基準完全一致）：FAB-VALUE 303／SPURIOUS-ERR 876／WORLD-DROP 994（raw 1,012）／MISSING-ERR 11,722／CHECK 199、primary raw 14,112。新規欠陥（clean→defect）0。
- 行列群：RG-1107 1,164/1,166（乖離2セル＝H家族・保持）／RG-1108 194/194／walk 505/505／伝播 50/50。消費者台帳112行は MATCH 367／UNK 43／DIFF 0／APP-ERROR 0 で前試行とバイト同一（接続108／部分4＝EQ-10／TR-04／MU-07／MU-08／未接続0 の内訳は従来どおり）。XSEM 814セルは xsem が全件新規実走し、バッチ127是正後の基準を含む全照合先（21照合先）と per-cell 差分0（裁定6）。csdiag 基準（MA 670／MRS 550／MRD 61／FR 3／FA 0／UNSUPPORTED 144）は bparser が 1,428件で完全一致を確認。
- 変更無効化直積725セル：ok 107／UNK 618／FAIL 0（行ファイル SHA が前試行とバイト同一）。拡張直積1,037セル：ok 197／UNK 708／errOnly 108／FAIL 24（裁定3参照）。
- G-01 被覆残件上限：**≤720 を維持**（裁定5）。G-02 変異台帳96エントリは判定変化0件（KILLED 87／SURVIVED 5＝M106-2 stale・M113-4・M115-1・M115-9・M121-3 等価／注入不能4は後継で KILLED）、別枠変異（バッチ144代表3件／バッチ140代表／F45-B／RG-1606／F46-B／F47-B／F49-B）も全件 KILLED 保持を g01 が再確認。
- 保存系は両TZ fail 0（einfra：UTC 131/131、Tokyo 163/163）。precache 613件不変、キャッシュ名 `programming-practice-8de05c5f353a7f` は現行値（einfra 実測）。
- **計数基準の注記（tnmj）**：python engine.js の一意リテラルは同一抽出器で **3,203件** であり、対称差 0。engine.js に変化はない（差分0行）。

### 第63試行との差分帰属（全件・2経路検算）

#### 経路1：項目別加減算

| 項目 | 第63試行 | 変動 | 第64試行 | 帰属 |
|---|---:|---:|---:|---|
| P2 カタログ捏造系3クラス | 2,173 | 0 | 2,173 | 不変 |
| P2 RG-1580 | 476 | 0 | 476 | 不変 |
| P2 OVER | 1 | 0 | 1 | 不変 |
| P2 G5-B 捏造方向 | 3 | 0 | 3 | 不変 |
| P2 KeyError SPURIOUS-OK | 1 | 0 | 1 | 不変 |
| P2 N65D-102（新規） | 0 | +1 | 1 | afuzz 新規シード 415937 で検出、統括が G-08 の2経路で確定（§2 項目6） |
| **P2 小計** | **2,654（5項目）** | **+1** | **2,655（6項目）** | |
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
| **P3 小計** | **12,332（11項目）** | **0** | **12,332（11項目）** | |
| **合計** | **14,986（16項目）** | **+1** | **14,987（17項目）** | |

#### 経路2：合計差分

- 14,987 − 14,986 ＝ **+1**。新規追加 1件（N65D-102）・解消 0件・遷移 0件。項目数は 16→17（N65D-102 の新規項目化）。経路1と完全一致。**説明の付かない差分は0件。**

#### 裁定対象で算入しなかったもの（差分に現れないことの確認）

- RG-1597 残り86件（裁定1で未確定・不算入を維持）。H09 は別機構の未確定候補として分離維持。
- RG-1612 の残存喪失62件（裁定2で未確定・不算入を維持）。
- F45 拡張直積の観察集合13件（裁定3で観察維持、欠陥化しない）。cexec probe5 形D の改善方向の状態も観察のまま。
- afuzz 新規シード 415937（400件）：N65D-102 の1件を除き、オラクル外の具体値提示は0件で計数外。
- fref2 の expected 照合における実行条件差2件（`cloudformation / input`・`python / input`）は欠陥としない（§5）。本試行の本走では3件が TIMEOUT となったが、制限を広げた直接再実行等で全件切り分け済みであり、ペア自体の正しさは独立経路で確認した。

#### 是正保持の確定

- バッチ144是正そのもの：RG-1618 解消保持を fref2（expected 全件照合で構造的不整合0、合成カタログはバッチ144確定ダンプとバイト一致）・fref1（合成カタログ全件比較で差分は python open の expected 削除1件のみ）・fref3（全体ダンプは第63試行ダンプとバイト一致、md5 aabdab98…、対是正前基準の差分は当該1フィールドのみ）が確認。fix144 新規テスト両TZ 7/7（gate）。バッチ144代表変異3件は全件 KILLED（g01）。
- バッチ140是正：RG-1616 解消保持を afuzz（欠陥範囲21件全件 EXACT、部分具体化760＋拡張190で FAB 0）・asem2（950変種 FAB 0、バッチ140 C分類と per-case 差分0）が確認。
- 既存是正群：RG-1588／1589／1581／1577／1575／1530／1519／1529＋1551／1609／1603／1605／1608／1610／1614 の解消・是正保持を asem1／asem2／asem3／bparser／tnmj／rdesc-a／rdesc-b／fref3 が全件確認。RG-1611 U1 解消保持を dui が三経路で確認。消費者ガード57/57・統合相互作用37件 37/37（invariants）。変異台帳の検出力保持は g01 が別枠変異まで含め全件再確認。

## §5 裁定事項の結論

### 裁定1：RG-1597 残り86件 — **未確定・不算入の維持を確定**

- 根拠（bparser）：宣言側一次資料2ファイルの diff は **0行**（第63試行基底→5cb8dc05 の js/ 差分自体が0行、`js/types/csharp/` ディレクトリ全体でも0行）、言及数は前試行と完全一致（Guid 0／BitConverter 0／Version 0／Uri 0／GC 0／Path 0／Encoding 0／Environment 1（説明的使用のみ）／Random 24、`Random.Shared` 連鎖 0）し、Guid 列挙97件はバイト同一、RG-1597(b) 11件の解消保持（11/11）と残余86件の不変（うち NameError 言及24件）を per-case で確認した。asem1 も別経路で Guid 97件バイト同一を確認。実 csc は受理側の資料であり宣言範囲を定める資料にはならず、**境界を閉じる新規経路は得られなかった**。
- `System.String.Join` 修飾形1件（H09）は別機構の未確定候補として分離を維持する（FALSE-REJECT 提示のままバイト不変）。
- 結論：一次資料に変化がない以上、欠陥確定の根拠は生じない。未確定・不算入を維持する。

### 裁定2：RG-1612（記録区分96件）— **未確定・不算入の維持を確定（第50試行裁定 (c) の4理由への新規材料なし）**

- 現行構成（afuzz が再分類し第63試行確定値と一致）：**CLEAN 33／LOSS-PART 60／LOSS-STRICT 1／UNDET 1／FAB 0**。全表面で FAB 0 を維持。
- 4理由の再審（afuzz）：本試行では裁定 (c) の4理由のいずれについても前提を変える新規材料は得られなかった（格子外拡張150件で喪失136件を本試行も実測し探索格子の意味的閉包の論証なし、残存62件については単一機構の同定なし、RG-1580 との重なり0・ID 空間分離は再確認したが意味的水準での重なり排除は未完了のまま）。
- 結論：再裁定条件（機構の単一同定、または格子の意味的閉包の論証＋重なり排除の意味的水準での完了）は満たされていない。**未確定・不算入を維持**する。喪失の実在（残存62件方向、全件 P3 方向）と FAB 0 は確定材料として記録する。

### 裁定3：F45 拡張直積の観察集合13件 — **観察維持を確定（再裁定条件4件はいずれも発動せず）**

- 根拠（xprod）：変更無効化直積725セルは ok 107／UNK 618／FAIL 0（行ファイル SHA が前試行とバイト同一）。拡張直積1,037セルは ok 197／UNK 708／errOnly 108／FAIL 24、捏造値は全セルで **0件**。第50試行報告書の再裁定条件4件を条件ごとに実測し、**いずれも発動なし**。現行の直積集計値は第63試行報告書の値を正として一致を確認した。
- cexec probe5 形D は改善方向の状態を保持（xprod も副確認）。観察として記録し、欠陥に数えない。
- 結論：13件は観察のまま欠陥に数えない。

### 裁定4：M121-3 前提存続 — **等価前提の存続・失効条件不発動を確定（不算入のまま）**

- 根拠（g01）：(i) c-family.js 差分は対 9308cc08／0464b015／aff74df8 のいずれも **0行**。(ii) 第2抑制ループの対象カテゴリは現行 c-family.js 行33168 で `["CompileError", "NameError", "SyntaxError"]` 不変。(iii) `RuntimeError` は現行 c-family.js 内0件。(iv) 拡張オラクル104件（71+13+14+6）が正本・変異とも全一致し、逐語プローブは全9ファイルで IDENTICAL。
- 結論：失効条件（第2抑制ループの対象カテゴリ縮小）への該当はなく、M121-3 の等価変異分類は存続する。テスト検出ギャップにも製品欠陥にも数えない。将来カテゴリ縮小の変更が入れば本裁定は失効するという留保は維持する。

### 裁定5：G-01 上界 ≤720 — **維持を確定（更新なし）**

- 根拠（g01）：累積集合の残存確認で main 145（fileagg 122＋py-core 10＋R 13）／impl 247キー／occ 15 の全キーが本試行の still に残存し、**main／impl／occ の dropped は全区分0件**。本試行単独の still は main 174／impl 266／occ 15 で前試行と全て同値。catalog.js は regions 8／reached 8／still 0 でバッチ144の被覆変化なし。第63試行基底→5cb8dc05 の js/ 差分自体が0行。
- 結論：累積残件上限 **≤720 を維持**する。

### 裁定6：XSEM 814セル照合 — **実施完了・差分0を確定**

- 根拠（xsem）：全814セルを現行ツリーで新規実走し、バッチ127是正後の基準を含む全照合先（21照合先）と **per-cell 差分 0**。D3 ピンモデルは保持、fix85 は 4/4 pass、比較器への破壊注入は PASS。
- 結論：XSEM 照合は実施され、差分0が実測で確定した。

### その他の確定事項

- **RG-1618 の解消保持**（fref2 主担当＋fref1／fref3 副確認）：fref2 が現行ツリー（5cb8dc05）で expected 全件照合を再実測し、対象 **429件**／一致 **427**／実行条件差 **2**（`cloudformation / input`・`python / input`）／構造的不整合 **0** を確定した。合成カタログ上で python open の expected キーは存在せず（明示削除が機能継続）、str.format の正しい expected 継承は保持され、合成カタログはバッチ144確定ダンプとバイト一致する。新規 RG 提案はなし。
- **RG-1614**：不算入確定済みの扱いを維持し、是正保持を bparser（3,350形バイト同一・28件解消保持・裸形6件は実 csc 6/6 ACCEPT）・asem1・tnmj が確認した。
- **記録分類**（RG-1546／1553／1563 M27／1570／1574、配列初期化子の診断番号相違）は欠陥に数えない扱いを維持。RG-1570 はカタログ内21件＋N38D-164 の計22件構成で存続することを invariants が確認した（主 WORLD-DROP 18＝記録区分／主 MISSING-ERR 3、N38D-164 は OK-UNK で注入により判定変化）。
- **保持項目**（RG-1531 HOLD、BP46-E3、E-10、UC 系、U-1〜U-5、Power Fx 残存形、std::NULL 観察分離、log 1ulp 残差）は各担当レーンが状態不変を確認した（§6）。

## §6 精度残余・未確認事項・送り事項

### 精度残余（確定材料・欠陥には数えない）

- **P-01（einfra）**：製品由来の確定劣化は認められない（ベースツリー対照つきで測定環境起因と切り分け）。
- **gate のシャード timeout 抵触ファイル**（fix59-py-reflevels、両TZ）：共有 CPU 競合によるタイミング要因であり、単独再実行で基準値どおり完走に確定。回帰ではない。g01 の全テスト集計における初回 cancelled 2件（conv-r9-xpath／fix59-py-reflevels）も単独再実行で全 pass と切り分け済み。
- **fref2 の本走 TIMEOUT 3件**（input×2、python pandas.DataFrame×1）：本走中は共有CPU枯渇状態であり、pandas 形は制限120秒の直接実行で出力一致（両形とも `30`）、input 2形は stdin／PTY 供給の独立経路でペア自体の正しさを確認した。実行条件差として裁定し、欠陥ではない。
- **rg-desc の未確認分離3件**（mccollect／mcparallel／zstdfile）：いずれもカタログ外語彙の診断不達であり、アプリ側の欠陥ではない。バージョン差観察11件も状態不変。

### 未確認・保持のまま次回へ送る事項

- **E-10（einfra）**：未確認のまま（沈黙喪失は認められない）。
- **E-08 の間接確認（einfra）**：配布側の直接確認が構造上不可能なため、帰属 72件（PUB_EQ_BASE 70／PUB_OTHER 2）の間接確認にとどまる。前試行と同状態。
- **保持項目群**：RG-1531 HOLD／BP46-E3／UC 系／U-1〜U-5／Power Fx 残存形／std::NULL 観察分離／log 1ulp 残差（asem2 が逐語63形で 63/63 完全一致を確認）——いずれも状態不変。
- **F-03（構造的限界）**：本ラウンドの全レーンが認識した構造的限界であり、欠陥としては数えない。製品コード・テスト・レジスタへの変更は本試行の禁止事項であり、是正は次工程の判断に送る。

### 次工程への送り

- G-10 節は親工程の結果（欠陥0件、27回連続）を統括が統合済みである。本報告書は全角度完走の完成形である。
- §5 の裁定1〜6はいずれも前試行の裁定を維持したものであり、再裁定条件の発動はなかった。条件を変える新規証拠が出た場合は次試行で再審する。
- **N65D-102（本試行の新規確定欠陥、P2、1ケース）の登録を次工程（記録工程153）へ送る**：新規 RG として次空き **RG-1620** への登録を提案する。家族の全数列挙と修正は修正バッチの仕事であり、本試行では行っていない。
- RG-1618 は解消確定としてレジスタ（記録工程145／146）にも反映済み。次の空き番号は RG-1620（上記 N65D-102 の登録提案先）。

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

- 本試行ではいずれのレーンも権威を装う指示文言に遭遇しなかった。第61試行で偽通知への従順が発生した g78911 レーンも、本試行は同種文言に遭遇せず担当範囲を完走した（第62・第63試行に続き3回連続）。

## §8 角度別実施台帳（全角度・剪定なし）

| 角度 | 担当レーン | 実施結果 |
|---|---|---|
| 盲検（キーを見ない解き直し） | ablind | 盲検 243/243・公式 41/41・キー誤り 0。エンジン出力は前試行とバイト同一。CHECK 16＋REVIEW-MIXED 1 は表現差・意図的誤りであり欠陥でない。破壊注入 2/2 検知 |
| ファズ・敵対的入力 | afuzz | 既存全表面で FAB 0 を維持。RG-1612 構成不変・RG-1580 summary バイト同一・OVER は N38S-001 のみ・精度喪失54全件不変・RG-1616 21件全件 EXACT。新規シード 415937×400件で新規候補1件（N65D-102）を検出し、統括が G-08 の2経路で確定（§2 項目6）。分類器破壊注入 8/8 |
| 意味監査 A（RG-1603/1605/1608+1614・PAD／Power Fx） | asem1 | 是正保持は全件バイト同一・分類同一。PAD／Power Fx 逐語出力バイト同一、STDNULL 不変、std::NULL 観察分離不変。Guid 97件を別経路で副確認。未確定→誤値 0 |
| 意味監査 B（RG-1616 副確認・log 残差・B-07） | asem2 | 950変種（part760／ext190）で FAB 0、バッチ140 C分類と per-case 差分 0・前試行実測とバイト同一。log 1ulp 残差は逐語63形で 63/63 完全一致。B-07 40/40。担当全 2,205ケースで差分 0 |
| 意味監査 C（RG-1535 副確認・境界・トラップ） | asem3 | RG-1535 は実 R 4.3.3 新規オラクルで差分44件の ID 集合・内容とも完全一致、N39R-019／N40R-011 不変。境界プローブ286件＋補充36件 diffs=0（2^53／2^61／2^64 の ±1 と負数の両側確認）。未確定→誤値 0。破壊注入 PASS |
| パーサ／C# 宣言境界 | bparser | 裁定1（RG-1597）の一次資料 diff 0行を実測。Guid 97件バイト同一・残余86件不変・H09 分離維持。csdiag 1,428件基準完全一致。RG-1614 3,350形バイト同一・裸形6件 実 csc 6/6 ACCEPT。RG-1531 HOLD／BP46-E3 不変 |
| 実行系（G5-B・KeyError・プローブ） | cexec | G5-B 捏造3・喪失2 が per-case 存続。KeyError 808集合は前試行とバイト同一（SPURIOUS-OK 1・LOSS-PART 2 存続）。プローブ12件バイト一致、probe5 形D 改善形維持。沈黙切り捨て 0 |
| UI・レジスタ整合 | dui | レジスタ 45,304件／1,619グループ・ドリフト 0。PRG-5 ピン 152・F67-1 の第63試行・バッチ152追随をテスト実物で確認。D-15 は静的走査＋headless の二経路で N/A を再確認。RG-1611 U1 解消保持を三経路で確認。記録系35/35・UI系 102/102・Part3 156,016組合せ violations 0 |
| インフラ・保存・precache | einfra | 保存系両TZ fail 0（UTC 131/131、Tokyo 163/163）。precache 613件不変、キャッシュ名は現行値、アイコン実物 180×180 PNG。E-08 間接確認で同状態、E-10 未確認のまま |
| 参照実装 1（F-02・C-11・LV-01） | fref1 | F-02 30,224 を二手法で確認（到達不能 0・重複名の影 0）。C-11 implTotal 7,992 を3経路で確定。LV-01 再生成バイト同一。RG-1618 の影響は合成カタログ差分1件（python open の expected 削除）のみ |
| 参照実装 2（RG-1618・expected 照合） | fref2 | expected 照合 429件で構造的不整合 0 → RG-1618 解消保持を確定。本走 TIMEOUT 3件は環境要因と実測特定し制限120秒の直接再実行等で切り分け済み。スタブ6件不変。破壊注入 PASS |
| 参照実装 3（全体ダンプ差分） | fref3 | 全体ダンプは第63試行ダンプとバイト一致（md5 aabdab98…）。対是正前基準の差分は python/open の expected 1件のみ。スタブ6件不変 |
| G-01 被覆・G-02 変異・M121-3 | g01 | 裁定4（前提存続）・裁定5（≤720 維持）を実測で確定。変異台帳96件の判定変化 0、バッチ144代表変異・別枠変異は全件 KILLED、新規の非等価 SURVIVED 0 |
| G-03〜G-06・§6簇・レジスタドリフト | g3456 | §6簇155件が全件喪失方向で存続（機械列挙は前試行とバイト同一、統括が cmp で実測）。G-06 は 26ファイル／240件両TZ 240/240。レジスタドリフト 0。G-03／G-04／G-05 は判定変化なし |
| G-07〜G-09・G-11（差分・分布・ソーク・行数） | g78911 | G-08 は区間 js/ 差分 0行を2経路で確認（未申告混入 0）。G-07 全17件 per-case 完全一致（破壊注入 DETECTED）。G-09 16件バイト一致。エンジン層ソーク 6プログラム×240回で決定性破れ 0・状態漏れ 0。G-11 は計測差分 0ファイル、総行数 565,664／マジック 75,102 で基準と完全同一。本試行は同種文言に遭遇せず完走 |
| ゲート（全スイート・native-audit・precache） | gate | 両TZ 967ファイル／15,742件／pass 15,741／fail 0／skip 1（配置条件＝`~/workspace/advanced-inventory/` 不在を実物確認）。native-audit all_passed（356件、初回内部 timeout は単独再実行で完走）。precache は開始・終了とも `[]`。シャード timeout 抵触（fix59 両TZ・conv-r9-xpath Tokyo）は単独再実行で基準どおり完走しタイミング要因と切り分け |
| 不変条件・カタログ全数・行列・消費者台帳 | invariants | 64,024件全数再測定で欠陥 14,094・対前試行 per-case 差分 0。行列4種・消費者台帳112行・監視残差22件を per-case で確認。破壊注入は FAB／LOSS／SPURIOUS 各 5/5 検出（WORLD-SWAP 非検出は既知特性） |
| 参照記述 A（F-04 前半・G-12） | rdesc-a | F-04 前半 3,550件で新規候補 0。G-12 種別不一致 0（結果 JSON は前試行とバイト一致）。R 節バイト同一。是正保持全件バイト一致。破壊注入 compare 5/5・g12 2/2 |
| 参照記述 B（F-04 後半・S4 軸） | rdesc-b | F-04 後半 3,550件で新規候補 0。S4 軸 799/799 一致。是正保持全件バイト一致。破壊注入 5/5 |
| 文言・文字列リテラル | tnmj | python engine.js の一意リテラル 3,203件で対称差 0。RG-1610 7形・RG-1614・RG-1605 列挙・decimal 列挙いずれも保持。回帰テスト 190件全 pass。破壊注入 3/3 |
| 直積（変更無効化・拡張） | xprod | 裁定3（観察集合13件の維持）を実測で確定。725セル ok 107／UNK 618／FAIL 0、拡張1,037セル ok 197／UNK 708／errOnly 108／FAIL 24、捏造値 0 |
| XSEM 814セル | xsem | 全814セルを新規実走し全照合先（20照合先）と per-cell 差分 0（裁定6）。D3 ピンモデル保持、fix85 4/4、破壊注入 PASS |
| G-10 ブラウザ層ソーク | 親工程（並行実施） | **実施完了・欠陥0件**（27回連続）。本ソークは初回で完走。VBA／JS／IPA は正規ハッシュで mismatches 0。Python はベースライン自体が起動ウォッチドッグに到達するコールドスタート現象が出現した（mismatches 98／watchdogRuns 22）が、誤値・破損はなくウォームは試行1で正規ハッシュ到達・30/30 同一。localStorage +22 の変化は観察として記録（§4） |
| G-08 自前検証（新規欠陥確定主張への独立2経路検証） | 統括 | 実施：afuzz の新規候補 N65D-102 を、自作ハーネスによる現行ツリー実走（経路A）と実 CPython 3.12.3 の27世界列挙（経路B）の2経路で検証し、捏造方向の新規欠陥として確定した（§2 項目6、記録 `coord-work/coord-g08-n65d102.md`） |
| 差分帰属の2経路検算 | 統括 | 実施：項目別加減算と合計差分が完全一致し、差分 +1件の全件が N65D-102 に帰属すること、説明の付かない差分 0 を確認（§4）。§6簇の機械列挙は統括自身が cmp で前試行とバイト同一を実測 |

### 未実施・留保の理由

- **G-10**：親工程が並行実施し、結果（欠陥0件、27回連続）を統括が §4 へ統合済み。未実施の角度ではない。
- **D-15（テーマ切替）**：dui が二経路で対象機能の不存在を確認し N/A とした（未実施ではなく対象なしの確定）。
- **F-03**：構造的限界として全レーンが認識したものであり、角度の欠落ではない。欠陥には数えない。
- **E-08**：配布側の直接確認が構造上不可能なため間接確認にとどまる（角度自体は実施済み）。
- 上記以外に未実施の角度はない。

## §9 収束判定

- 基準：「全体監査2回連続オール0件」。
- 本試行の結果は P1＝0／P2＝6項目・2,655ケース／P3＝11項目・12,332ケース（合計 17項目／14,987ケース）であり、実質的欠陥が残存する。**非収束**であり、連続オール0件のカウントは開始されない（連続0件は依然 0回）。
- 本試行で確定した変化は新規 1件（N65D-102、P2、捏造方向）のみであり、解消 0件・遷移 0件、その他の全項目は第63試行から不変であった。
- G-10 は統合済みで欠陥0件であり、本判定に含む（G-10 由来の新規の実質的欠陥はなかった）。
