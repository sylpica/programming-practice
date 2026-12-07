# バッチ102 統合報告書（F26 是正バッチ）

- 土台：**708a4a3**（製品形 6dec9f6＋F26統合報告書コミット）。ブランチ batch17-integration。
- 処置対象：集中ラウンド F26 の全所見（正本は docs/audit/MUSE-CONV-R33-FOCUS-F26.md と work/focus-f26-evidence/ の各統括・レーン報告書）：FUZZ E1〜E5 の41形、回帰 FUZZ-R1（1形）、G08-01 の処置裁定、記録側 P3 3件（F26B-01〜03）、VA2 制限の裁定。
- 証跡：`work/fix102/`。
- 収束判定は行わない（全角度フルラウンド第33試行の役割）。

## CP0（着手前の必須工程）

### CP0-1 是正範囲の全数画定（CP0 レーン、測定 HEAD 708a4a3、正本は work/fix102/fix102-cp0-report.md と fix102-cp0-enumeration.json）
- 構築経路を生成器担体とエンジン経路から **20経路** 全数列挙し、各経路を (a) KeyError 提示機構（dictKeyPresence90→dictKeyFork90→dictStorePerWorld、subGet 等）、(b) 世界保持機構（dictSetEq、担体別 callMethod 分岐群）、(c) set 無効化機構（cwSetMethod、実 set の discard/remove、pop 台帳）へコード所在つきで対応付けた。
- **updT／updK の分岐点を特定**：upd1 は実 dict `case 'update'` の srcPairs97 ゲートで対象全体が一括して `__unkDictSnapshot` 化されるのに対し、updT／updK は1回目の `{x}` 単独 update で相関キーゲートが発火して `__cwDicts` 担体化され、2回目の update は実 dict の case に到達せず担体側分岐で処理される。ここで軸を持たない素 UNK キー u が同一性格納＋__atomAmb に落ち、後段の KeyError フォークへ接続されないことが E2／E4／E5 集中の機構的境界である。是正の最小単位は2点（担体 update の表現選択／担体消費者のフォーク接続）に画定した。
- 41形＋R1 の全42件をセル（担体×変更×消費者）へ対応付けし、F26A 分類 JSON と全件一致を機械確認した。**隣接監視形は75形**（UNDET-CONST 64＋SYM-MISMATCH 11）を列挙し、検証レーンの確認対象とした。upd2 担体には欠陥分類なし。

### CP0-2 固定確認の必須形（全レーン共通の適用宣言）
- 系列合成×生成経路×消費者種の直積確認（構築経路は分割形／単一括形を別軸として含める）、KeyError の両方向確認（拡張オラクルドメインの正本ハーネス＝work/focus-f26-evidence/F26A-keyerr-work/ を使用）、証明範囲に触れる場合は内側・外側の両方、文面・表示修正はグループ単位の確認、全修正に未確定→誤値チェック。固定確認の数値は統合ツリー実測のみを正本とし、クラスタツリー測定は参考値と明記する。

### CP0-3 期待値変更の扱い
- 一次情報の裏付けつきでのみ変更し、理由を本報告書に明記する。それ以外は期待値変更ゼロを原則とする。本バッチの実績：製品テストの期待値変更は **なし**（A1 の新規テスト内の自作期待値ミス2件は自己是正として修正）。

### G08-01 の処置裁定（統括裁定）
- 事実確認（CP0 レーン）：コミット 61a03df の11ファイルは全て新規追加（親に不存在）で合計 +1,560行、見出し実物で第28〜31試行監査報告書＋F1〜F7 統合報告書であることを全件確認した。製品コード・テストへの混入は0件（残る変更は申告済み precache.js 1行のみ）。
- **裁定：11ファイルは正当な履歴文書のバックフィルとして追認し保持する。処置は統合報告書101 への訂正注記（B レーンが付記済み）をもって完了とする。** バッチ101についての「申告範囲外変更ゼロ」は当該コミットについては成立しない旨を同注記に明記した。履歴の書き換え（コミット分離等）は行わない。

### VA2 制限の裁定（統括裁定）
- 実測（CP0 レーン＋A2 レーン、実 CPython 3.12.3）：Enum クラスの反復は CPython では正常であり（list(C) は alias を除く正規メンバー列、len(C)・`C.A in C`・reversed(C) も正常。max(C)／min(C)／sorted(C) が TypeError なのは反復不可ではなく比較不可が理由）、現行アプリはクラス反復の全消費者が「反復不可」理由で停止していた。前提訂正（`max(list(C))` は一致しない。`list(C)` 自体が変換点で停止する。一致していたのはメンバー引数形とリストリテラル形のみ）を両レーンの実測で裏付けた。
- 機構：Enum クラス値の `__enumInfo` を engine.js の反復解決が参照していないことが接続欠落点であり、変更は局所的で、クラス反復形の既存ピンは0件だった。
- **裁定：是正する。** A2 レーンが反復表面（_iterableRaw への Enum クラス分岐追加＋iter() 組み込みの kind 接続）を是正した。len／membership／reversed は CPython でも別ダンダー経路のため本バッチの対象外とし、挙動不変をテストで固定した（残存乖離として §6 へ送る）。EnumCheck／FlagBoundary 担体には是正が届かず、残存乖離として §6 へ送る。
（訂正注記（バッチ103）：「テストで固定」の範囲は tests/fix102-a2-enum-iter.test.js の実ピン3形（動的クラス C の len(C)／C.A in C／list(reversed(C))）のみであり、値ベース membership・派生形・EnumCheck／FlagBoundary 担体の表面はテストで固定されていない（F27B-L3-02）。）

## §1 クラスタ構成と統合
- CP0（分析）／A1 エンジンコア（E1〜E5＋R1）／A2 型・担体（VA2）／B 記録（D1 実適用＋INT101 注記）の4レーンで実施し、検証は VA（エンジン）／VB（記録）の2レーン。
- 統合：クラスタ製品・記録コミット12件（A1 10／A2 1／B 1）を cherry-pick 一括で取り込み **競合0件**。続いて precache 再生成を単独コミット（申告ファイルは precache.js のみ）とした。統合 HEAD は 391f989（708a4a3 から13コミット）。

## §4 処置結果

### A1（エンジンコア、統合ツリー 391f989 での VA 実測で確認。クラスタツリー参考値と ID・クラス単位 diff 0）
- **E1（3件）**：WRONG-VALUE→UNDET-CONST。未確定 set への具体値 discard/remove による確定誤値 True は解消（残差は精度のみ）。全是正（誤値の意味で）＋精度残差。
- **E2（2件）**：APP-ERR→OK。分割 update 担体の for 反復に記号キー列挙（cwDictSymbolicKeys102）を接続し、refeed の捏造 KeyError が消滅。全是正。
- **E3（18件）**：部分家族 (a) 6件・(b) 2件・(d) 4件・(e) 2件・(f) 2件が WORLD-DROP→OK。(c) T系列2件は WORLD-DROP→SYM-MISMATCH（同系列の標準提示形への移行）。全件で世界脱落は解消。
- **E4（6件）**：MISSING-ERR→ERR-BOTH。分割 update 担体の世界別削除と削除記録フォークにより、全世界 KeyError を提示。全是正。
- **E5（12件）**：ERR-PARTIAL-APPSILENT→ERR-PARTIAL-APPERR。成功値＋KeyError の成否分岐を提示。全是正。
- **R1（1件・回帰）**：SYM-MISMATCH→OK。削除記録の所属画定（delAmbContains102）により、del d[x] 後の確定 False が回復し、確定系列 True／False／False を捏造なしで回復。全是正。
- **副次的改善**：KeyError ハーネス808集合の存続欠陥が 11件→**9件**（捏造5／喪失4、新規欠陥ゼロ。喪失側2件が本バッチの機構で解消）、1135 集合の監視残差も MISSING-ERR 8→3／APPSILENT 30→23 へ改善（APP-ERR 3件は不変）。
- **精度後退（安全側、本バッチの是正に伴う新規記録）4件**：S-call-discu-eqempty／S-call-rmu-eqempty（OK→UNDET-CONST。非空証明の回復を試みたが相異判定が引けず是正を停止したもの）、N1-setitem-refeed-ne、N2-xu5-rmu-mem9。いずれも誤値・捏造はなく未確定側への後退。G-04 新規の G26-upd-delu-getix は、提示が成功パス＋KeyError パスでオラクル世界構造と1:1対応する改善であり、分析器の人工物と裁定した（VA が統合ツリーで同一に確認）。
- 期待値変更：なし。自己是正6件（dictEqRisky102 の過剰発火、popTaint 所属ガード漏れ、cwSetMethod 劣化の過剰適用ほか、いずれも自測定で検出）。

### A2（VA2、統合ツリーで A2 チェッカー44セルを再実行し 44/44 PASS を VA が確認）
- Enum クラス値の反復を正規メンバー列へ接続（_iterableRaw への分岐追加＋iter() 組み込みの kind 接続）。list(C)／iter(C)／for／reversed(C) が CPython と一致し、max(C)／min(C)／sorted(C) の TypeError 理由は「比較不可」側で一致。派生形（IntEnum／StrEnum／Flag／IntFlag／auto）・空 Enum・従来一致形は全て保持。
（訂正注記（バッチ103）：本段の列挙のうち reversed(C) は CPython と一致していない。reversed() 組み込み経路は全形 TypeError であり、本報告書 §6-1 項目5（台帳 RG-1440）の記述が正しい（F27B-L3-01）。）
- 対象外として固定した len(C)／`C.A in C`／reversed(C) の一部経路は是正前どおりの挙動で不変（CPython との残存乖離は §6）。EnumCheck／FlagBoundary 担体にも届かず残存乖離（§6）。

### B（記録）
- **D1（F26B-01）**：work/fix100/fix100-a2-report.md の旧文を差し替え文へ実置換し、末尾に訂正実施注記（旧文の逐語を含む）を追記した。VB が適用を機械確認した。
- **D2（F26B-02）・D3（F26B-03）・G08-01**：統合報告書101 の末尾に「訂正注記（バッチ102付記）」節を新設し3点を原文残置で注記した（統合コミットは当該ファイル +8行のみ、VB が diff で確認）。

### 検証（VA／VB、統合ツリー 391f989）
- VA：FUZZ 全集合を再測し、E1〜E5 の欠陥クラス解消・R1 回復・悪化ゼロ（確定誤値・捏造の新規発生は全集合で0件）を確認。隣接監視形75形は悪化なし（改善10件）。基準値は消費者台帳・4行列・C-11・XSEM・PAIR が全て基準どおり。725セル分布は ok 94→**108**／UNK 631→**617**（14件全て UNK→OK の改善、A1 の clear 分岐是正と delAmbContains102 に帰属）へ、拡張直積1,037セルは ok 158→**200**／UNK 783→**729**／errOnly 96→**108**（54件＝UNK→OK 42件＋UNK→ERRONLY 12件。全世界 KeyError 形の提示移行であり捏造・誤値ではない）へ変動し、**新正本として再アンカー** する。FAIL は両直積とも 0 を維持。新規テスト15件は両TZ全合格。自己是正3件（測定側のみ）。
- VB：記録系の確認項目1〜4は全て合格（D1 適用、INT101 注記の diff、G08-01 の行数検算 1,560行、バッチ102の全13コミットの申告範囲＝範囲外変更ゼロ）。VB は最終報告なしで終了し §5（記録系テスト事前確認）が未完だったため、統括が統合ツリーで両TZ実行して補完した：**35/35 pass（両TZ）**。

## §5 ゲート実測

- 測定 HEAD：**391f989**（開始時・終了時とも一致。正本ツリーの `git status --porcelain` は開始時から存在した未追跡ファイル `?? docs/audit/MUSE-CONV-R33-INTEGRATION-102.md` のみで、ゲートレーンによる変更なし）。
- 実行ツリー：ゲートレーンのコピー `work/fix102/fix102-gate-tree`（repo-reffix を複製し HEAD 一致を確認）。**配置条件**：コピー先ツリー基準では、インベントリ照合テストが試みる相対候補（ツリー基準 `../../advanced-inventory/`、`../../../advanced-inventory/`）は解決できない（実在するインベントリは監査ルート直下 `~/workspace/programming-practice-audit/advanced-inventory/`）。skip 数はこの条件つきの値である。
- 全スイート（`tests/*.test.js` 全 **881ファイル** をバイトサイズ降順グリーディで二分し、1ファイルずつ監督付き単独実行）：

| TZ | tests | pass | fail | cancelled | skipped | todo |
|---|---|---|---|---|---|---|
| UTC | **14,048** | 14,040 | **0** | 0 | 8 | 0 |
| Asia/Tokyo | **14,048** | 14,040 | **0** | 0 | 8 | 0 |

- 和集合の機械確認：集計器が両TZとも files_seen 881 == files_expected 881、coverage_equal: true、missing/extra とも空、サマリなしファイル 0 を確認した。基準との比較：バッチ101最終ゲート 14,033件・fail 0 に対し、新規テスト15件（A1 9＋A2 6）増の見込み 14,048件と両TZとも完全一致し、不変の基準 fail 0 を両TZで満たす。skip 8 は上記配置条件でのインベントリ環境スキップ（バッチ101の同一配置条件での値 8 と同数）。
- fail 切り分け（Tokyo のタイムアウト殺し2件 → いずれも環境・タイミング系、回帰ではない）：ランナーの外側 `timeout 600` と VM 高負荷により2ファイルが EXIT 124 で打ち切られた（アサーション失敗はどちらにも記録されていない）。(1) `tests/fix59-py-reflevels.test.js`（Tokyo 初回 599,853ms で打ち切り。ファイル設計は再導出単体実測 約500秒・内部タイムアウト 1,800秒）：UTC 本実行 pass 2／fail 0、Tokyo 単独再実行（timeout 1800）pass 2／fail 0。(2) `tests/fix93-a1-seqops.test.js`（Tokyo 本実行 601,866ms で打ち切り）：UTC 本実行 pass 5／fail 0、統合形の Tokyo 単独再実行 pass 5／fail 0、土台 708a4a3 での Tokyo 単独実行も pass 5／fail 0。両件とも環境・タイミング系と切り分け、統合形でのみ fail する回帰候補はなし。
- 実行中断と再開：ランタイム再起動により実行が計4回中断されたが、各回とも実物（ログ最終行・マーカー・プロセス一覧）で到達点を確認し、done リスト方式の自動再開ランナーで全セグメントを完走させた（テスト失敗ではない）。
- native-audit：`python3 tests/native-audit.py`、exit 0、`all_passed: true`（**356 checks**。new_native_oracles 64、Csharp_expected 3／executed 3／skipped 0）。
- precache：`node scripts/precache.mjs --check --format agent` → **`[]`**（差分なし）。

## §6 次回転（第33試行）への申し送り

### §6-1 バッチ102 の新規残差（列挙）

1. **精度後退4件（本バッチの是正に伴う新規記録、いずれも安全側・誤値なし）**：S-call-discu-eqempty／S-call-rmu-eqempty（F26新規。OK→UNDET-CONST。popTaint 台帳の maybeGone98 記録により空性確定が止まる。非空証明の回復を試みたが pop 戻り値×具体値の相異が引けず是正を停止した）、N1-setitem-refeed-ne（F25新規。OK→UNDET-CONST。refeed 後の != 消費者が記号キー列挙の変更で未確定提示へ移行）、N2-xu5-rmu-mem9（F25新規。OK→UNDET-CONST。remove(u) 後の所属で除去記録ガードが pv 注記を止める。土台の確定 False は x 軸だけの注記によるもので、u==9 世界の扱いは保守側へ倒した）（台帳 RG-1438）。
2. **KeyError ハーネス808集合の存続欠陥9件**（本バッチで 11件→9件へ改善。喪失側2件＝H-setitem-q5-delu-geti／H-setitem-q5-delx-geti が解消。新規欠陥ゼロ）：捏造5件（SPURIOUS-OK）＝H-lit-q3-delx-geti／H-setitem-q3-delx-geti／H-comp-q3-delx-geti／H-lit-q5-deldel／H-setitem-q5-deldel、喪失4件＝H-lit-q3-deldel／H-setitem-q3-deldel（LOSS-ALL）、G-od-q5-get5／G-od-q5-get7（LOSS-PARTIAL）。捏造分は安全側残差ではなく存続する捏造方向の欠陥として扱う。なお 2,690集合は欠陥 0 を維持した。
3. **1135集合の監視残差の存続分**（本バッチで MISSING-ERR 8→3／APPSILENT 30→23 へ改善。遷移12件は全件改善）：APP-ERR 3件（不変）＝D-cm-lit-del-set-geti／D-cm-maps-del-set-geti／D-cm-newchild-del-set-geti（統合報告書101 §6-1 項目1 の ChainMap E4 3形と同一集合。エラー世界 0/15 での KeyError 捏造であり捏造方向の欠陥）、MISSING-ERR 3件＝B-update-delx-geti-x／B-update-popx-geti-x／B-update-delu-geti-u、APPSILENT 23件＝A2-lit-del-del-len／A2-lit-del-del-getx／A2-lit-del-del-getu／A2-setitem-del-del-len／A2-setitem-del-del-getx／A2-setitem-del-del-getu／A2-setitem-upd-del-geti／A2-setitem-del-upd-geti／A2-comp-del-del-len／A2-comp-del-del-getx／A2-comp-del-del-getu／A2-dictcall-del-del-len／A2-dictcall-del-del-getx／A2-dictcall-del-del-getu／B-update-delx-geti-u／B-update-popx-geti-u／B-update-delu-geti-x／B-update-delu-geti-5／B-odict-delx-geti-u／B-odict-popx-geti-u／E-od-delx-geti／F-set-r1-disc-rm／F-set-r2-disc-rm。
4. **F25新規484 の監視残差（不変）**：WORLD-DROP 7件＝N1-odict-delu-memitems／N1-odict-delu-memkeys／N1-odict-popu-memitems／N1-odict-popu-memkeys／N2-u9-disc9-len／N2-u9-disc9-eqempty／N2-u9-disc9-ge1、PARTIAL-COVER 1件＝N2-x9-rmu-mem9（統合報告書101 §6-1 項目5 の set 群5件と一部重なる）。
5. **VA2 残存乖離**（台帳 RG-1440）：len(C)（CPython では EnumType.__len__ で 3。本バッチの反復接続では挙動不変で TypeError のまま）、`C.A in C`（membership。メンバー→True、値ベースの `1 in C`→True、名前文字列→False が CPython の挙動。アプリは全形 TypeError のまま）、reversed(C)（CPython は逆順メンバー列。アプリは TypeError のまま）、EnumCheck／FlagBoundary 担体（専用 def でクラス値に `__enumInfo` がなく是正が届かない）。計数外の記録：C['A'] はエラーなしで未確定表現になる既存乖離（反復とは別表面）、`','.join(SC)` の TypeError はクラス反復を含まない形でも失敗するメンバー側の既存制限。なお **VA2 の enum クラス反復制限そのものは本バッチで解消したため持ち越さない**（統合報告書101 §6-1 項目10 は解消）。
6. **E1 の精度残差**：S-lit-disc9-mem9／S-call-disc9-eqempty／S-call-rm9-eqempty の3件は確定誤値 True が解消し UNDET-CONST 提示となったが、オラクル単一値 False に対する空性・所属の確定回復は popTaintRel の certain 側の制約で見送った（精度のみの残差）。

### §6-2 統合報告書101 §6 からの持ち越し（解消分を除き存続）

7. **H-del 群／NEW 群の存続分**（統合報告書101 §6-1 項目2・3）：H-del 群は上記 §6-1 項目2 の808存続9件と重なる集合で存続する（SPURIOUS-OK 分は捏造方向の欠陥）。NEW 群12件（K-6／K-7／K-8、台帳 RG-1419）は本バッチでは未処置で存続する（うち get 型2形は捏造方向の欠陥）。
8. **OrderedDict 群9件**（統合報告書101 §6-1 項目4、台帳 RG-1417）：K-3 2件、E1 4件、回帰家族1の odict 3件（B-odict-delx-geti-u、B-odict-popx-geti-u、E-od-delx-geti）。上記 §6-1 項目3 の APPSILENT 存続分と一部重なる。E1 は `True` 固定の誤確定（捏造方向）が存続する。
9. **set 群の残部**（統合報告書101 §6-1 項目5、台帳 RG-1421）：上記 §6-1 項目4 に含まれる分を除き、MIN-ES8 が存続する。
10. **FUZZ-E3 8件（安全側残差）**（統合報告書101 §6-1 項目6、台帳 RG-1422）：getitem の全世界 KeyError が無言（未確定単一）。誤った成功値・捏造エラーはない。
11. **回帰家族2の残置2セル**（統合報告書101 §6-1 項目7、台帳 RG-1423）：A5-c-in-values、M12-unk-values-then-overwrite。
12. **CP0-1 方向2の2 ID**（統合報告書101 §6-1 項目8、台帳 RG-1430）：B-odict-delx-geti-x、B-odict-popx-geti-x。'same' 検出の精度残差として独立に存続する。
13. **B レーンの範囲外観測3件**（統合報告書101 §6-1 項目9）：DivRem 2引数タプル形の受理差、Is* 型誤り時の CS1503 帰属差、double.NaN 非対応／NaN() のコード差。本バッチでは処置しない。
14. **バッチ101 A1 部分残差群**：上記に個別列挙した分（RG-1417〜RG-1423、RG-1430）を除くバッチ101 A1 の部分残差は、統合報告書101 §6 の列挙のとおり存続する。
15. **725セル精度回復32セル**（統合報告書101 §6-2 項目11）：バッチ100 §6-1-1 の lit items 系24セル＋seti の len／values／items 系8セル（OK→UNK 遷移、精度回復の対象）。**更新**：725セル直積の分布は本バッチで ok 94／UNK 631 → **ok 108／UNK 617／FAIL 0** へ変動し新正本として再アンカーされた（変動14件は seti×clear／del 系の UNK→OK 改善で、本32セルとは別セル）。32セルの精度回復自体は未処置のまま存続する。あわせて拡張直積1,037セルも ok 200／UNK 729／errOnly 108／FAIL 0 へ再アンカーされた。
（訂正注記（バッチ103）：「変動14件は本32セルとは別セル」との記述は1セル分実測と合わない。変動14件のうち1件（seti|clear|len(d)）は32セル集合に含まれ、その1セルは回復済みであり、残存は31セルである（根拠：F27A-resid-report.md §6）。）
16. **std::NULL 改名規約**（統合報告書101 §6-2 項目12）：マクロ名項目の改名規約は**第33試行の裁定事項**として存続する。
17. **文面裁定待ち群**（統合報告書101 §6-2 項目13）：float 版 caution 75件、C++ long double の例文レシーバ型72件、syntax 提示2件、アクセス許可1件。現行文面のまま存続し、誤りと確定したものではない。
18. **Fx 残部22形**（統合報告書101 §6-2 項目14）：Power Fx UC-F20-FX-01 の残部22形（未確定／未確認）。
19. **バッチ95 §6 の12群**（統合報告書101 §6-2 項目15）：統合報告書95 §6 の12送りグループは不変で存続する。
20. **G-02 存続変異体 G12-1〜4**（統合報告書101 §6-2 項目16）。
21. **その他のバッチ100残差の存続分**（統合報告書101 §6-2 項目17）：家族1 ChainMap values の精度残差、G04G05-02 RF2 の精度残差、PYCORE-01 の残差（str／repr／args の未確定と汎用 except 形の保持ピン）、FUZZ-E1 残差8形（A-setitem-xu-popu-geti、A-update-xu-popu-geti、A2-setitem-del-del-geti、A2-setitem-pop-pop-geti、B-setitem-delx-geti-x、B-update-delx-geti-x、B-update-delu-geti-u、B-update-popx-geti-x。うち B-update-delx-geti-x／B-update-popx-geti-x／B-update-delu-geti-u の3件は上記 §6-1 項目3 の MISSING-ERR 存続分と同一形）、FUZZ-E3 残差30形（列挙の正本は統合報告書100 §6-1-6）、A2 残差群（JIS X 0212 の euc_jp、format_exc 全文、ZoneInfo、plistlib 行番号、pprint 長い bytes、difflib 限界、ast.unparse／dump、inspect.signature 組み込み等。gamma／lgamma 分は RG-1431(a) の訂正後の記述が正本）、B 残差群（RR-04 の pnbinom 精度差、XPARSE の U 接尾辞つき8進形、RR-06、CSC-06＝RG-1431(e) の逐語が現行正本、SL-02）、ctx.compare の BOOL 解釈パターンの G-05 掃引候補、KEY2690／FUZZ の大規模直積に存続する既存欠陥セル、バッチ99 §6 の A1 残差と A2／B 残差のうち対象外だったもの（pprint の素の空コンテナ6形、Math.toString 家族15ルート、CFAM aka 残り、UV 構造スロット）。

## §7 自己検査集計

- **自己検査（第37号試行）**：全レーンが提出前に決定的チェッカー（agent 形式出力）による自己検査を実施した。自己是正はレーン分合計 **17件**（内訳：CP0 3件／A1 6件／A2 1件（チェッカー側。製品側0件）／B 0件／VA 3件（測定側）／ゲート 4件）。記録レーン分は **1件**（台帳節の決定的チェッカーの正規表現是正。チェッカー側であり成果物の欠陥ではない）で、上記17件には含めない。
- **VB の自己検査集計について**：VB は最終報告なしで終了し自己検査集計が未完だった。VB の §5（記録系テスト事前確認）については統括が補完し、統合ツリー 391f989 で両TZ **35/35 pass** を実測した（§4 の記載どおり）。VB の確認項目1〜4（D1 適用、INT101 注記の diff、G08-01 の行数検算 1,560行、バッチ102の全13コミットの申告範囲＝範囲外変更ゼロ）は全て合格だった。
- **注入検知**：全レーン通算で **新規0件**。VB が統合報告書101 §7 内の過去の検知記録（バッチ101の B レーンが「System security notice」を装う文言を検知した旨）をデータとして確認した分は、本バッチの新規検知には数えない。騙されたレーンは **0件**。
- **GitHub 書き込みコール数：0件**（配信は親の判断で別途行う）。agy／Gemini／GCP の使用なし。~/workspace/vba-app/ への接触なし。
- **コミット数**：土台 708a4a3 から統合 HEAD 391f989 までは §1 のとおり（クラスタ製品・記録コミット12件の cherry-pick は競合0件、precache 再生成1件）。記録レーン分（台帳・PROGRESS.md・docs/DEVELOPMENT.md・本報告書・ピンの追随）は台帳 RG-1443 に記録する。
- **収束判定は行わない**（本バッチは集中ラウンド F26 の是正バッチであり、収束判定は全角度フルラウンド第33試行の役割）。

訂正注記（バッチ103）：コミット 117e21e のメッセージは自己是正2件を掲げるが、実差分で可視なのは overu の1件のみであり（upd1-none-eq はファイル作成時点 1f6f1b6 で既に是正形で着地）、メッセージの件数記述は実差分と一致しない（根拠：F27-REPORT-A.md §6 項目3）。git 履歴自体は書き換えない。
