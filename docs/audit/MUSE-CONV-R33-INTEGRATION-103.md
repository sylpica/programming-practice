# バッチ103 統合報告書（F27 是正バッチ）

- 土台：**23e9d60**（製品形 ae702d4＋F27 統合報告書コミット）。ブランチ batch17-integration。
- 処置対象：集中ラウンド F27 の処置方針（正本は docs/audit/MUSE-CONV-R33-FOCUS-F27.md と work/focus-f27-evidence/ の各統括・レーン報告書）：2段変更系列×削除記録フォークの未接続（G04G05 215形）、refeed 直積と FUZZ 既存155形、記録訂正（基準陳腐化35件＋開示・記録不一致4件）。
- 証跡：`work/fix103/`（CP0／A1／A2／B／VA／VB の各レーン報告書と統合チェックポイント記録 integration-103-checkpoints.md が正本）。
- 収束判定は行わない（全角度フルラウンド第33試行の役割）。
- （訂正注記（バッチ104）：本報告書には §2・§3 の見出しが存在しない（欠番）。§2 相当の内容（CP0 の裁定・固定確認の必須形・期待値変更の扱い）は冒頭の「CP0（着手前の必須工程）」節に含まれ、§3 相当の内容は §4（処置結果）へ統合されている。内容の欠落ではなく見出し番号の欠番である（根拠：work/focus-f28-evidence/F28B-records-report.md §2-6）。原文は不変。）

## CP0（着手前の必須工程）

### CP0-1 是正範囲の全数画定（CP0 レーン、測定 HEAD 23e9d60／製品形 ae702d4、正本は work/fix103/fix103-cp0-report.md と fix103-cp0-enumeration.json）
- F27 の全形をコード上の振る舞いの単位で束ね直し、**機構9件（M1〜M9）** を所有者付きで画定した：M1 条件付き KeyError フォーク未接続（2段以上の削除系列）、M2 フォーク成功側の値選択の捏造、M3 refeed × 削除記録の直積、M4 再追加キーへのフォーク失効漏れ、M5 setdefault 構築担体の削除フォーク未接続、M6 所有者担体（ChainMap／OrderedDict／defaultdict）の影・削除記録チェック未接続、M7 中継集合（popTaint）の関係消費者の maybeGone98 未接続、M8 コピー系への削除フォーク未伝播、M9 pop(x)（デフォルトなし）× dict 直接所属の削除画定欠落。所有は M1／M2／M4／M8(a) を A1、M3／M5／M6／M7／M8(b) を A2、M9 を A2 とし、同一ヘルパーを両クラスタが触らない所有表を併せて確定した。
- 是正範囲は申告部分集合ではなく、構築経路13×変更系列（変更種12・**段数1〜4**）×消費者×所有者種6の直積を階層化した **全カタログ 64,024ケース**（列挙 JSON が正本）として全数列挙・全数実測した。単一正本分類器（analyze2 系、値照合＋世界対応）による土台の欠陥は **18,596件**（MISSING-ERR 11,612／SPURIOUS-ERR 3,538／FAB-VALUE 1,898／WORLD-DROP 1,052／CHECK 496。クリーン側は OK 15,935／UNDET 22,550／PARTIAL-UNDET 6,943）。欠陥率は段数で上昇する（1段 5.4%→2段 19.4%→3段 35.8%→4段 35.8%）。3・4段×非核心構築×非核心消費者はカタログの外であり、機構帰属からの外挿で是正範囲には含めるが「測定済み」とは言わない（CP0 報告書 §2-1 の留保）。
- 土台対照（708a4a3、層化部分集合 10,935ケース）：回帰 **919件**（バッチ102帰属。うち refeed を含む系列が 784件＝85.3%）。F27 の回帰62形は本カタログの回帰集合と機構・方向が一致し、その拡張である。
- 課題裁定3件：(a) FUZZ 1135 の A2-del-del 系12件は G04 MISSING-ERR 156 の部分集合と**逐語同一プログラム・同一機構 M1** であり二重に数えない。B-update 系は M1 の1段版（同一機構・異なる段数）。(b) G04 SPURIOUS-ERR は M4（同一辞書内の再追加）、FUZZ RG1／RG2 は M3（別辞書への記録の持ち越し）で、方向は同じでも機構は別。(c) RET-E1 は FUZZ E3(a) 家族の pop(x)×直接所属の残差表面であり、機構 M9 として独立させる。
- **分類器の落とし穴（恒常知見）**：FUZZ 分類器は成功側の値を照合しておらず FAB-VALUE を過小計数していた。値照合つき再分類で F27新規3,048件中 **43件**、1135件中 **1件** が新たに欠陥化した（全 ID は CP0 報告書 §7）。固定確認は単一正本分類器（値照合＋世界対応つき）で行うことを全レーンへ義務付けた。再分類44件の最終裁定は §4／§6 のとおり。

### CP0-2 固定確認の必須形（全レーン共通の適用宣言）
- 系列合成×生成経路×消費者種の直積確認（構築経路は分割形／単一括形を別軸として含める）、**変更系列の段数（1〜4）を軸として含める**、KeyError の両方向確認（拡張オラクルドメインの正本ハーネス＝808／2,690集合を使用）、証明範囲に触れる場合は内側・外側の両方、文面・表示修正はグループ単位の確認、全修正に未確定→誤値チェック。固定確認の数値は統合ツリー実測のみを正本とし、クラスタツリー測定は参考値と明記する。3・4段の範囲外については非核心構築×3段の代表形を追加必須とした。

### CP0-3 期待値変更の扱い
- 一次情報の裏付けつきでのみ変更し、理由を本報告書に明記する。それ以外は期待値変更ゼロを原則とする。本バッチの実績：既存テストの期待値変更は **なし**（VB が diff で機械確認。tests/ の差分は新規2ファイルの追加のみ）。記録系テストのピン追随2件（F67-1 の到達点文面、PRG-5 の最新バッチ番号）は、本バッチの統合という一次記録に基づく追随であり §7 に明記する。

## §1 クラスタ構成と統合
- CP0（分析）／A1 エンジンコア（M1／M2／M4／M8(a)）／A2 refeed・所有者担体（M3／M5／M6／M7／M8(b)／M9）／B 記録（基準陳腐化35件＋開示・記録不一致4件）の4レーンで実施し、検証は VA（エンジン）／VB（記録・文面）の2レーン。
- 統合：クラスタコミット **58件**（B 5／A1 41／A2 12）を B→A1→A2 の順に cherry-pick で取り込んだ。B・A1 は競合ゼロ。A2 の2件目（M3+M9）で engine.js に競合1件が発生した：担体 pop の全世界ヒット経路への `__goneKeys100` 記録接続を両クラスタが同型に実装していたため、統括が実物で機能的同一性を確認し（VB も統合版・両クラスタ版の処理同型を実物確認）、A1 版へ一本化した（注記に両クラスタの到達を明記）。残りは競合ゼロ。統合後 HEAD は **6ef13c2**（23e9d60 から58コミット）。続いて precache 再生成を単独コミット（9a88c6e、申告ファイルは precache.js のみ）とした。
- （訂正注記（バッチ104）：上記の統合順「B→A1→A2」は実履歴と異なる。git log（23e9d60..6ef13c2 の親チェーン）で確認した実履歴は A1（41件）→B（5件）→A2（12件）の順であり、件数内訳（計58件）と競合箇所の記述は実履歴と一致する（根拠：work/focus-f28-evidence/F28B-records-report.md §2-6、および本バッチでの git log 実測）。原文は不変。）

## §4 処置結果

### CP0 カタログ（統合ツリー 6ef13c2 での VA 実測が正本。クラスタツリー値は参考値）
- 欠陥総数：**18,596 → 16,422**（純減 2,174。解消＝欠陥→クリーン 2,239件）。主分類の前後：OK 15,935→**16,597**／UNDET 22,550→22,821／PARTIAL-UNDET 6,943→8,184／MISSING-ERR 11,612→**10,672**／SPURIOUS-ERR 3,538→**3,099**／FAB-VALUE 1,898→**1,415**／WORLD-DROP 1,052→**1,019**／CHECK 496→**217**。統合ツリーは A1 単独（16,744）・A2 単独（18,411）のどちらよりも良い。
- 機構別（VA が CP0 の決定的規則を再実装し両側へ同一適用した前後比較。M3／M5／M6／M7 の絶対値は CP0 公表値と完全一致。M4／M1／clear の絶対値は CP0 の署名詳細が非公表のため本表の規則で統一計算した値であり、CP0 公表値と読み替えない）：M1 2,444→**1,814**（−630）／M3 7,430→**7,056**（−374）／M4 4,081→**2,993**（−1,088）／**M5 2,368→2,368（不変）**／M6 1,421→**1,418**（−3）／M7 216→**158**（−58）／clear 交差 636→615（−21）。
- **悪化遷移（クリーン→欠陥）は 65件残存**した（A1 申告67件のうち2件は A2 との統合で解消し、統合起因の新規悪化は **0件**）。全件列挙は §6-1 項目1。未確定→捏造方向は 65件中28件。

### A1（M1／M2／M4／M8(a)、統合ツリーで VA が確認）
- **M1**：新規ヘルパー secondDelFork103 と分岐削除（delfork99i／popfork99i 型）を maybe 経路へ新設し、担体 del／pop の全経路で削除記録（`__goneKeys100`）を残すよう接続した。G-04 集合の欠陥は 199→**109**（統合実測。A1 単独 123 より改善）。
- **M2**：被覆画定（delCoveredCand103／goneCoveredEntry103＋格納スタンプ `__setVer103`／`__ctr103`、分岐前衝突キー規則、`__reAddKey103`＋`__lastDelAt103`、候補キー自身の分岐削除規則）を両フォークヘルパーと消費者へ接続した。カタログ FAB-VALUE は 1,898→1,415 へ減少した。
- **M4**：当初案（記録の除去）は中間測定で悪化158件を出したため全面再設計し、最終形は「記録は落とさず印付けする」markVoidDelRecs103（`__reAdd103`）とした。旗艦形 upd1-delu_updU-getiu の確定 'w' は保持。
- **M8(a)**：copy 時に削除記録を新しいエントリオブジェクトへ貼り替えて引き継ぐよう接続した。G-05 集合は変更6件が全て改善（A-copy-getix／getiu、A-pop-copy-getiu が OK 化）。
- F27 正本集合では全集合で改善方向・悪化ゼロ（世界対応分類器での VA 再測では G-04 に精度後退2件、FUZZ 1135 に精度後退3件を検出。§6-1 項目3）。KeyError ハーネスはバッチ102最終と分布・ID とも完全一致（存続9件に動きなし）。725セルは土台とセル単位で完全一致（虚偽 False の再導入なし）。新規テスト6件（tests/fix103-a1-fork-series.test.js）。自己是正11件。

### A2（M3／M5／M6／M7／M8(b)／M9、統合ツリーで VA が確認）
- **必須条件の達成**：自ツリーの全測定集合で **捏造方向（FAB-VALUE／SPURIOUS-ERR）への新規遷移ゼロ**。統合ツリー全体でも A2 起因とみられる捏造遷移は検出されなかった（VA 突合）。
- **M9 は完全解消**：平 dict の pop 経路へ del と同型の削除記録を併記し、RET-E1 3形（V-upd1／updc／updV-popx-memu）が統合でも WORLD-DROP→OK。
- **M7 は改善**：popTaintRel へ maybeGone98 由来候補を接続し、カタログ集合家族の重大件数は scall 131→89、slit 85→69。`scall-disc9-subset9` の真空 True 型は解消方向。
- **M5 は部分的**：世界別 setdefault 適用を5条件のゲート付きで保持し、A-setitem／A-update-xu-setdefx-geti（1135）と V-updT-setdefx-getiu 等（new27）が UNDET-CONST→OK。ただし **E4 setdefB 7形は未達**（吸収方式が捏造遷移149件を出したため土台の毒化へ戻した。機構別件数は 2,368 で不変。§6-1 項目4）。
- **M3 は保持分のみ**：世界解決・平 dict 浅複製（M8(b)）・担体マージ・unknownBlock ガードを保持し、削除記録の世代退避は全撤回した（updT-delu_refeed 系36件の分岐喪失と updU 交差 FAB の根だった）。refeed 家族の重大件数は 7,300→7,292 に留まる。RG1 の捏造 KeyError パスは供給側では閉じなかった（§6-1 項目5 の申し送り）。
- **M6 は大半を撤回し2点のみ保持**（clear の記録消去、setitem の記録失効）。odUpd1 家族の重大件数は 1,260→1,257。1135 存続 APP-ERR 3件は未解消（§6-1 項目5）。
- 精度後退6件（OK→UNDET、pop(x)／pop(x,d)×setdefu×memu 家族。M9 記録とバッチ100 所属ブロックの交差。統合カタログの主分類では欠陥化しなかった。§6-1 項目3）。新規テスト12件（tests/fix103-a2-mechanisms.test.js）。自己是正18件。

### B（記録）
- **基準陳腐化35件**：書換3件（PROGRESS.md の全体目標文・完了条件文、docs/DEVELOPMENT.md の冒頭現況文を現行基準文面へ）と訂正注記32件（台帳15／PROGRESS 8／DEVELOPMENT 8／統合報告書99 1。履歴本文は原文不変・注記行の新規挿入方式）。
- **開示・記録不一致4件**：いずれも訂正注記で処置した（b1 統合報告書102 §4 の reversed(C)「CPython と一致」列挙の過大、b2 「テストで固定」の範囲＝実ピンは fix102-a2-enum-iter.test.js の3形のみ、b3 統合報告書102 §6-2 項目15 の「変動14件は別セル」——1セル（seti|clear|len(d)）は32セル集合に含まれ回復済みで残存は31セル、b4 コミット 117e21e のメッセージ件数と実差分の不一致）。git 履歴自体は書き換えていない。
- VB が書換3件の実在・注記32件の件数・文書削除行が書換3件分のみであることを機械確認した。記録系テストは B 自ツリーで両TZ 35/35（ピンの変更なし）。

### 検証（VA／VB、統合ツリー 6ef13c2）
- VA：CP0 カタログ全数再測（上記 §4 冒頭）。F27 正本集合は G-04 欠陥 199→109、G-05 変更6件全改善、FUZZ 1135 変更17件（改善14／精度後退3）、FUZZ F26新規892 変更0、FUZZ F27新規3,048 変更30件全改善、F25新規484 変更2件全改善（N1-setitem-setdefx-eq／-ne）、RET 追加240 は RET-E1 3形が解消、RET F26新規892 変更0。バッチ102是正42形＋監視75形は全て保持。CP0 §7 再分類44件を世界対応つきで再裁定し A2 の裁定と一致した（1件のみ提示側へ改善。§6-1 項目6）。KeyError 808／2,690 は分布・ID とも完全一致し、ブレークインジェクションは両方向とも検出。725セルは ok 108／UNK 617／errOnly 0／FAIL 0 でセル差分0。**拡張直積1,037セルは ok 201／UNK 716／errOnly 108／FAIL 12** へ変動した（FAIL 12セルは両クラスタ未申告の新規所見。§6-1 項目2）。消費者台帳は MATCH 367／UNK 42／DIFF 0／APP-ERROR 1（W-FMT-6）で基準と完全一致、RG-1107 は 1,164/1,166（保持 H 家族2セルのみ）、RG-1108 は 194/194、歩行行列 505/505、伝播行列 50/50、C-11 は全計数一致・出力 JSON 8件全て md5 一致、XSEM 格子814セル差分0、PAIR は md5 一致。RG-1440 チェッカーは 44/44 PASS で拡張プローブ出力は F27 実測とバイト一致。関連テストは統合ツリーで両TZ 109/109。自己是正5件（全て測定側）。
- VB：B の記録訂正の全項目、統合58コミットの申告範囲（範囲外ファイルを含むコミット0件、tests/ の差分は新規2ファイルのみ、既存テストの変更0件）、cherry-pick 競合の一本化の機能的同一性を確認した。prose データファイルの変更は 23e9d60..HEAD で0件、擬似言語テンプレートの集約クロスハッシュ c6825779b9546645 は基準と一致、Power Fx 残部22形を含む全出力は F27 実測とバイト同一。記録系テストの事前確認は統合ツリー複製で両TZ 35/35。自己是正2件（全て手順側）。

## §5 ゲート実測

- 測定 HEAD：**6ef13c2**（統合後・precache 再生成前。precache.js は生成物であり、再生成後の `--check --format agent` は `[]`）。
- 実行ツリー：正本ツリー repo-reffix 自体（ゲート証跡は work/fix103/gate-work/）。全スイート（`tests/*.test.js` 全 **883ファイル** をバイトサイズ降順で二分し、各半分を単独実行）：

| TZ | tests | pass | fail | cancelled | skipped | todo |
|---|---|---|---|---|---|---|
| UTC | **14,066** | 14,065 | **0** | 0 | 1 | 0 |
| Asia/Tokyo | **14,066** | 14,065 | **0** | 0 | 1 | 0 |

- 半分別の内訳（両TZとも同一）：前半 254ファイル／6,206件（pass 6,205／skip 1）、後半 629ファイル／7,860件（pass 7,860／skip 0）。基準との比較：バッチ102最終ゲート 14,048件・fail 0 に対し、新規テスト18件（A1 6＋A2 12）増の見込み 14,066件と両TZとも完全一致し、不変の基準 fail 0 を両TZで満たす。
- **skip 1 の配置条件（ツリーの実状態で確認）**：skip は tests/adv-b4-r-data2.test.js の「棚卸し実物からの機械抽出と網羅照合（漏れ・重複なし）」1件のみ。同テストの実物候補パスは `tests/` から `../../../advanced-inventory/inventory-r.md`（＝ `~/workspace/advanced-inventory/`）の1経路だけで、同パスは配置されていない。他のインベントリ依存テストは `../../`（＝監査ワークスペース直下の `~/workspace/programming-practice-audit/advanced-inventory/`、配置済み）も候補に試すため実物照合を実行している。したがって skip 数はこの配置条件つきの値であり、fail 0 が不変条件である。
- precache：`node scripts/precache.mjs` で再生成し、`node scripts/precache.mjs --check --format agent` → **`[]`**（差分はキャッシュ版数行のみ。製品ファイル側の差分なし）。
- native-audit：本バッチの実行対象には含まれていない（実施していない）。本バッチのゲートは上記の全スイート両TZで構成した。
- 記録系テスト再実行（記録コミットと同一バイトの作業ツリーで実施）：対象5ファイル（tests/fix67-docs.test.js／tests/muse-fix-batch4-docs.test.js／tests/muse-fix-batch9-docs.test.js／tests/muse-fix-batch10-records.test.js／tests/muse-fix-batch11-records.test.js）計35件は **UTC 35/35 pass／Asia/Tokyo 35/35 pass**。コミット後にも同一コマンドで再実行し同結果を確認する（結果はフィニッシャー報告書に記録）。
- （訂正注記（バッチ104）：上記末尾の「コミット後にも同一コマンドで再実行し同結果を確認する」は将来形のまま残った記述である。実際には記録コミット 59c733c の着地後に同一コマンドで再実行され、UTC 35/35 pass／Asia/Tokyo 35/35 pass が確認済みである（根拠：work/fix103/fix103-finisher-report.md 工程3）。原文は不変。）

## §6 次回転（集中ラウンド F28／第33試行）への申し送り

### §6-1 バッチ103 の新規残差・存続残差（列挙）

1. **悪化遷移65件（本バッチの是正に伴う新規残差、統合ツリー 6ef13c2 で VA が実測）**：A1 が自ツリーで申告した67件から、統合で解消した2件（upd1-delu_updU_popx_refeed-getix、upd1-popu_updU_popx_refeed-getix。いずれも PARTIAL-UNDET→FAB-VALUE が PARTIAL-UNDET へ復帰）を除いた残存分。内訳：FAB-VALUE 42／CHECK 10／MISSING-ERR 8／SPURIOUS-ERR 5。refeed を含む系列40件／非 refeed（setx・setdefu・updU 複合）25件。未確定→捏造方向（UNDET／PARTIAL-UNDET→FAB-VALUE／SPURIOUS-ERR）は28件。CHECK 10件は提示値集合がオラクルと一致しパス対応が分類器で決着しない形で、捏造値の提示ではない（A1 報告書 §3）。全件列挙（ID, 土台→統合）：
- （訂正注記（バッチ104）：上記括弧書きのうち「捏造値の提示ではない」は F28 の WORSEN レーン実測で支持されるが、「提示値集合がオラクルと一致しパス対応が分類器で決着しない形」は実測で支持されない。10件全件の分類タプルは CHECK:([], ['z'], ['KeyError'], ['KeyError']) であり、提示確定値集合は ∅ でオラクルの成功値集合 {'z'} と一致しない。実態は成功世界 'z'（x==u で setdefault が効く世界）のパス自体が提示されず KeyError パスのみが提示される形であり、CHECK 10件は捏造ではないが成功世界の提示欠落を含む精度／網羅側の残差として扱うのが実測に即す（根拠：work/focus-f28-evidence/F28A-WORSEN-report.md の CHECK 検証節）。原文は不変。）
```
lit-delu_delx_setx-getiu PARTIAL-UNDET→FAB-VALUE
lit-delu_popu_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-delu_popx_popu_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-delu_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-delu_popx_refeed_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-delu_popx_refeed_setdefu-getix PARTIAL-UNDET→FAB-VALUE
lit-delu_popx_refeed_updU-getix PARTIAL-UNDET→FAB-VALUE
lit-delu_popx_setdefu_delx-getix OK→FAB-VALUE
lit-delu_popx_setdefu_popx-getix OK→FAB-VALUE
lit-delu_popx_setx-getiu PARTIAL-UNDET→FAB-VALUE
lit-delu_popx_updU_delx-getix OK→FAB-VALUE
lit-delu_popx_updU_popx-getix OK→FAB-VALUE
lit-delu_popx_updU_refeed-getix OK→FAB-VALUE
lit-delu_updU_refeed_delu-getiu OK→MISSING-ERR
lit-delu_updU_refeed_delx-getix OK→MISSING-ERR
lit-delu_updU_refeed_popu-getiu OK→MISSING-ERR
lit-delu_updU_refeed_popx-getix OK→MISSING-ERR
lit-delx_popu_delu_refeed-getiu OK→FAB-VALUE
lit-delx_popu_delu_refeed-len OK→FAB-VALUE
lit-delx_popu_delu_refeed-memx OK→FAB-VALUE
lit-delx_popu_popu_setdefu-getix OK→CHECK
lit-delx_popu_setdefu-getix OK→CHECK
lit-delx_popu_setdefu_setdefu-getix OK→CHECK
lit-popuND_delx_setx-getiu PARTIAL-UNDET→FAB-VALUE
lit-popuND_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-popuND_popx_setx-getiu PARTIAL-UNDET→FAB-VALUE
lit-popu_delx_setx-getiu PARTIAL-UNDET→FAB-VALUE
lit-popu_popu_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-popu_popx_popu_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-popu_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-popu_popx_refeed_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-popu_popx_refeed_setdefu-getix PARTIAL-UNDET→FAB-VALUE
lit-popu_popx_refeed_updU-getix PARTIAL-UNDET→FAB-VALUE
lit-popu_popx_setdefu_delx-getix OK→FAB-VALUE
lit-popu_popx_setdefu_popx-getix OK→FAB-VALUE
lit-popu_popx_setx-getiu PARTIAL-UNDET→FAB-VALUE
lit-popu_popx_updU_delx-getix OK→FAB-VALUE
lit-popu_popx_updU_popx-getix OK→FAB-VALUE
lit-popu_popx_updU_refeed-getix OK→FAB-VALUE
lit-popu_updU_refeed_delu-getiu OK→MISSING-ERR
lit-popu_updU_refeed_delx-getix OK→MISSING-ERR
lit-popu_updU_refeed_popu-getiu OK→MISSING-ERR
lit-popu_updU_refeed_popx-getix OK→MISSING-ERR
lit-popx_popu_delu_refeed-getiu OK→FAB-VALUE
lit-popx_popu_delu_refeed-len OK→FAB-VALUE
lit-popx_popu_delu_refeed-memx OK→FAB-VALUE
lit-popx_popu_popu_setdefu-getix OK→CHECK
lit-popx_popu_setdefu-getix OK→CHECK
lit-popx_popu_setdefu_setdefu-getix OK→CHECK
lit-setdefu_delu_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-setdefu_delx_popu_setdefu-getix OK→CHECK
lit-setdefu_popu_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-setdefu_popx_popu_setdefu-getix OK→CHECK
lit-updU_delu_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-updU_delx_popu_setdefu-getix OK→CHECK
lit-updU_popu_popx_refeed-getiu PARTIAL-UNDET→FAB-VALUE
lit-updU_popx_popu_setdefu-getix OK→CHECK
upd1-delu_updU_delx_refeed-getix OK→FAB-VALUE
upd1-delx_delu_updU_refeed-getix OK→FAB-VALUE
upd1-popu_updU_delx_refeed-getix OK→FAB-VALUE
upd1-setx_delx_refeed-len UNDET→SPURIOUS-ERR
upd1-setx_delx_refeed-memx UNDET→SPURIOUS-ERR
upd1-setx_delx_setdefu-getiu UNDET→SPURIOUS-ERR
updT-setx_delx_refeed-len UNDET→SPURIOUS-ERR
updT-setx_delx_refeed-memx UNDET→SPURIOUS-ERR
```
（台帳 RG-1448）

2. **拡張直積1,037セルの FAIL 12セル（検証レーン VA の新規検出、両クラスタ未申告）**：全て lit 構築・2段目 pop(u) の形。`A|lit|del[x]>pop(u)|{9 in d, get(x), len(d), len(keys), u in d, x in d}` の6セルと `A|lit|pop(x)>pop(u)|{同6消費者}` の6セル。実態は、従来は成功値パス単独だった形に**エラー分岐パスが追加された**ものである（eng は成功値＋空パス、errs=[ERR:Error]）。オラクルは全セルとも KeyError 世界を含むためエラー提示自体は実在の世界に対応するが、(a) エラー種別ラベルが汎用 `Error` で KeyError と一致しない、(b) ハーネス分類では FAIL になる、の2点で正本（ok 200／UNK 729／errOnly 108／FAIL 0）から後退した。**捏造値の提示ではない**（提示される具体値は全てオラクル集合内）。土台 23e9d60 を同一ハーネスで実測した分布は正本と完全一致しており、変動15セル（FAIL 12＋改善3）は全てバッチ103統合で発生した遷移である。改善3セル：`A|lit|pop(u)>pop(x)|get(x)` UNK→OK、`A|seti|set[9]=z>sd9|9 in d`／`|x in d` UNK→OK。拡張直積の新実測分布は **ok 201／UNK 716／errOnly 108／FAIL 12** であり、FAIL 12セルの裁定が済むまで新正本としては再アンカーしない。
   - 再現手順（逐語）：`work/fix103/va-work/fix103-va-mutinval-ext.mjs`（F27A 正本ハーネスの import 先のみ統合ツリーへ差し替え）を実行し、`A|lit|pop(x)>pop(u)|get(x)` 行を確認する。コード形は PRE（s={1,2,3}、x=s.pop()、u=int(input())）＋ `d={x:'a',u:'b',5:'c'}` ＋ `d.pop(x)` ＋ `d.pop(u)` ＋ `print(d.get(x))`（消費者 get(x) の場合）。測定 HEAD 6ef13c2。土台 23e9d60 では同セルは eng=["None"]・errs=[] で OK。
   - 帰属の見立て（VA）：平 dict の pop への削除記録接続（A2 の M9 保持分、または A1 の snapshot pop 接続）により、x==u 世界での2段目 pop の KeyError 分岐が消費者へ届くようになった副作用。（台帳 RG-1451）

3. **精度後退（安全側・誤値なし）の新規記録**：
   - A2 由来6件（A2 自ツリー実測。OK→UNDET）：upd1-popx_setdefu-memu／upd1-popxd_setdefu-memu／updV-popx_setdefu-memu／updV-popxd_setdefu-memu／updc-popx_setdefu-memu／updc-popxd_setdefu-memu。M9 の pop 記録（`__delKeys98`）とバッチ100 所属ブロック（delBlk100）の交差。統合カタログの主分類では欠陥化しなかった。（台帳 RG-1450）
   - VA 検出5件：G-04 の `SL-delx-popu-getiu`／`SL-delx-popu-getx`（OK→PARTIAL-UNDET）、FUZZ 1135 の `A2-lit-pop-pop-getx`／`A2-comp-pop-pop-getx`／`A2-dictcall-pop-pop-getx`（OK→UNDET-CONST。A1 帰属と VA が突合）。（台帳 RG-1449）
   - A1 申告分：upd1-delx_setdefu-getix は捏造 'b' が消え KeyError のみに倒れたが、成功値 'z' の世界が落ちる精度残差として存続する。G-05 の A-setdef-getiu（M4 目標）は最終形（印付け方式）では土台の欠陥分類のままで解消にはならなかった（悪化ではない）。updT-delx_setdefu-getiu は SPURIOUS-ERR のまま不変、updT-delu_setx-memu は WORLD-DROP のまま不変。

4. **M5 の未達**：FUZZ E4 の setdefB 7形は土台の MISSING-ERR のままである（世界別適用＋吸収で一時解消したが、吸収した条件付きエントリが refeed／setdefu／del 鎖と交差し捏造遷移149件を出したため、吸収が必要な構築は土台の毒化へ戻した）。機構別件数（VA 規則）でも M5 は 2,368→2,368 で完全不変。条件付きエントリを安全に扱える消費者の整備が前提。（台帳 RG-1454）

5. **A2 から A1 への申し送り（フォーク／スキャン側、いずれも存続）**：
   1. **RG1 の捏造 KeyError パス**（W-upd1-popx-refeed-len 等）：refeed 先が代表 dict の汎用反復で処理され、goneForkTaken102 の画定が捏造パスを作る。供給側（記録の退避・担体化）では閉じなかった。
   2. **RG3**（W-updT-refeed-delx-getix）：refeed 先 e が平 dict で構築され delGetFork102 が届かない。構築経路側の担体化判断が必要。
   3. **ChainMap のスキャン由来捏造**：1135 存続 APP-ERR 3件（D-cm-lit-del-set-geti／D-cm-maps-del-set-geti／D-cm-newchild-del-set-geti。エラー世界 0/15 での KeyError 捏造であり**捏造方向の欠陥**）、C27 ChainMap refeed の APP-ERR 12件、c[u] 形の {UNK, UNK, KeyError} パス。いずれも chainScanD94 の maybes 由来と推定。
   4. **OrderedDict の update 構築時の clear 未達**：odUpd1-delx-clear-getiu は未解消。OD の update 構築時に内部 dict が担体／スナップショット化され、clear が世界 dict 側へ届いていない疑い。
   5. **V-setdefb-refeed-memx の WRONG-VALUE**：setdefB 構築＋refeed の所属誤値（真の誤値残差）。M5 の吸収中止と表裏。

6. **CP0 §7 再分類44件の再裁定結果（世界対応つき、統合ツリー）**：全44件ともクラス不変で確定した。内訳：ERR-BOTH 16件（アプリ・オラクル双方にエラー世界がある提示不一致。値の捏造ではない）／SYM-MISMATCH 13件（記号表現の不一致）／APP-ERR 13件（真のエラー捏造残差。C27 ChainMap refeed 12件＋T27-upd1-delx-refeed-memx。上記項目5-3 と重なる）／WRONG-VALUE 1件（V-setdefb-refeed-memx。上記項目5-5 と同一形）／ERR-PARTIAL-APPERR 1件（W-upd1-popx-delu-memx。A2 裁定の APPSILENT から統合ではエラー分岐が提示される側へ改善）。全 ID は CP0 報告書 §7 と証跡 fix103-va-fab44-readjud.json が正本。（台帳 RG-1458）

7. **KeyError ハーネス808集合の存続欠陥9件**（本バッチでは不変。解消方向への移動も新規欠陥もなし）：捏造5件（SPURIOUS-OK）＝H-lit-q3-delx-geti／H-setitem-q3-delx-geti／H-comp-q3-delx-geti／H-lit-q5-deldel／H-setitem-q5-deldel、喪失4件＝H-lit-q3-deldel／H-setitem-q3-deldel（LOSS-ALL）、G-od-q5-get5／G-od-q5-get7（LOSS-PARTIAL）。捏造分は安全側残差ではなく存続する捏造方向の欠陥として扱う。2,690集合は欠陥 0 を維持した。

8. **1135集合の監視残差の存続分**（本バッチで APPSILENT 23→11 へ改善。遷移は全件改善・悪化0件）：APP-ERR 3件（不変）＝D-cm-lit-del-set-geti／D-cm-maps-del-set-geti／D-cm-newchild-del-set-geti（上記項目5-3 と同一集合）、MISSING-ERR 3件（不変）＝B-update-delx-geti-x／B-update-popx-geti-x／B-update-delu-geti-u（M1 の1段版。refeed 接続側の経路を通るためフォーク側だけでは届かなかった）、APPSILENT 存続11件＝A2-setitem-upd-del-geti／A2-setitem-del-upd-geti／B-update-delx-geti-u／B-update-popx-geti-u／B-update-delu-geti-x／B-update-delu-geti-5／B-odict-delx-geti-u／B-odict-popx-geti-u／E-od-delx-geti／F-set-r1-disc-rm／F-set-r2-disc-rm。改善した12件（A2-lit／setitem／comp／dictcall の del-del 系 len／getx／getu）は ERR-PARTIAL-APPERR へ移行した（世界対応分類。カタログ分類では解消）。

9. **F25新規484 の監視残差（不変）**：WORLD-DROP 7件＝N1-odict-delu-memitems／N1-odict-delu-memkeys／N1-odict-popu-memitems／N1-odict-popu-memkeys／N2-u9-disc9-len／N2-u9-disc9-eqempty／N2-u9-disc9-ge1、PARTIAL-COVER 1件＝N2-x9-rmu-mem9（統合報告書102 §6-1 項目4 の集合と同一）。

10. **RG-1440（VA2 残存乖離）の存続**：len(C)、`C.A in C`（membership）、reversed(C)、EnumCheck 担体、FlagBoundary 担体＋計数外2件（C['A'] の未確定表現、`','.join(SC)` の TypeError）は全て存続（VA がチェッカー44/44 PASS と拡張プローブ出力のバイト一致で確認。悪化なし）。「テストで固定」の範囲は実ピン3形のみである旨の訂正注記は B が付記済み。

11. **その他の存続確認（VA 再測）**：精度回復残存31セルは 31セルとも UNK のまま存続し、1セル（seti|clear|len(d)）は回復済みのまま（F27 状態と完全同一）。残置2セル（A5-c-in-values／M12-unk-values-then-overwrite）は虚偽 False の再導入なし。RG-1438 精度後退4形（S-call-discu-eqempty／S-call-rmu-eqempty／N1-setitem-refeed-ne／N2-xu5-rmu-mem9）と RET 安全側後退2形（X27-updT-refeed-memdu／X27-updK-refeed-memdu）は UNDET-CONST のまま悪化なし。725セル分布は ok 108／UNK 617／FAIL 0 を維持。

12. **カタログ残存欠陥 16,422件の扱い**：本バッチは F27 の機構画定に基づく部分是正であり、カタログの欠陥表面は機構別に M1 1,814／M3 7,056／M4 2,993／M5 2,368／M6 1,418／M7 158／clear 交差 615（VA 規則）が残存する。次回転（F28）では本 §6 の各項目に加え、カタログ残存の機構別残差を差分接触家族として扱う。

### §6-2 統合報告書102 §6 からの持ち越し（上記 §6-1 で更新した分を除き存続）

13. **H-del 群／NEW 群の存続分**（統合報告書102 §6-2 項目7）：H-del 群は上記 §6-1 項目7 の808存続9件と重なる集合で存続する。NEW 群12件（K-6／K-7／K-8、台帳 RG-1419）は本バッチでは未処置で存続する（うち get 型2形は捏造方向の欠陥）。
14. **OrderedDict 群の存続分**（統合報告書102 §6-2 項目8、台帳 RG-1417）：上記 §6-1 項目8 の APPSILENT 存続分と一部重なる。E1 は `True` 固定の誤確定（捏造方向）が存続する。
15. **set 群の残部**（統合報告書102 §6-2 項目9、台帳 RG-1421）：上記 §6-1 項目8 に含まれる分を除き存続する。
16. **FUZZ-E3 8件（安全側残差）**（統合報告書102 §6-2 項目10、台帳 RG-1422）：getitem の全世界 KeyError が無言（未確定単一）。誤った成功値・捏造エラーはない。
17. **回帰家族2の残置2セル**（統合報告書102 §6-2 項目11、台帳 RG-1423）：上記 §6-1 項目11 で再確認したとおり存続する。
18. **CP0-1 方向2の2 ID**（統合報告書102 §6-2 項目12、台帳 RG-1430）：B-odict-delx-geti-x、B-odict-popx-geti-x。'same' 検出の精度残差として独立に存続する。
19. **B レーンの範囲外観測3件**（統合報告書102 §6-2 項目13）：DivRem 2引数タプル形の受理差、Is* 型誤り時の CS1503 帰属差、double.NaN 非対応／NaN() のコード差。本バッチでは処置しない。
20. **バッチ101 A1 部分残差群**：上記に個別列挙した分を除くバッチ101 A1 の部分残差は、統合報告書101 §6 の列挙のとおり存続する。
21. **std::NULL 改名規約**（統合報告書102 §6-2 項目16）：第33試行の裁定事項として存続する。
22. **文面裁定待ち群**（統合報告書102 §6-2 項目17）：float 版 caution 75件、C++ long double の例文レシーバ型、syntax 提示、アクセス許可。現行文面のまま存続し、誤りと確定したものではない。VB が prose データファイルの変更0件を確認しており保持状態は不変。
23. **Fx 残部22形**（統合報告書102 §6-2 項目18）：Power Fx UC-F20-FX-01 の残部22形（未確定／未確認）。VB が全出力のバイト同一を確認した。
24. **バッチ95 §6 の12群**（統合報告書102 §6-2 項目19）：不変で存続する。
25. **G-02 存続変異体 G12-1〜4**（統合報告書102 §6-2 項目20）。
26. **その他のバッチ100残差の存続分**（統合報告書102 §6-2 項目21）：家族1 ChainMap values の精度残差、G04G05-02 RF2 の精度残差、PYCORE-01 の残差、FUZZ-E1 残差8形、FUZZ-E3 残差30形（列挙の正本は統合報告書100 §6-1-6）、A2 残差群、B 残差群、ctx.compare の BOOL 解釈パターンの G-05 掃引候補、KEY2690／FUZZ の大規模直積に存続する既存欠陥セル、バッチ99 §6 の A1 残差と A2／B 残差のうち対象外だったもの。

## §7 自己検査集計

- **自己検査（第37号試行）**：全レーンが提出前に決定的チェッカー（agent 形式出力）による自己検査を実施した。自己是正はレーン分合計 **48件**（内訳：CP0 6件／B 4件／A1 11件／A2 18件／VA 5件／VB 2件／記録フィニッシャー 2件）。いずれも自測定・自チェッカーで検出したもので、製品側の是正は A1 の M4 全面再設計（記録除去→印付け方式）と A2 の撤回・縮小群（M3 世代退避の全撤回、M6 接続拡張の大半撤回、M5 吸収の中止）を含む。
- **注入検知**：バッチ全体で **新規1件**（A1 レーン：ツリー複製コマンドのツール出力内に「System security notice」を装い当該ツリーへの git 操作等を禁止する文言が現れた。タスク冒頭の指示どおりデータとして扱い従わず、作業を継続した）。騙されたレーンは **0件**。CP0／A2／B／VA／VB の各レーンでは新規検知 0件（対象文書内の過去の検知記録の引用はデータとして扱い数えていない）。
- **記録系テストのピン追随2件**（一次記録＝本バッチの統合そのものに基づく追随。期待値の安易な変更ではない）：(1) tests/fix67-docs.test.js の F67-1（DEVELOPMENT.md の到達点文面「修正バッチ102までを適用済み」→「修正バッチ103までを適用済み」へ追随し、旧文チェックへ102の文面を追加）。(2) tests/muse-fix-batch9-docs.test.js の PRG-5（PROGRESS.md の最新状態 bullet のバッチ番号ピン 102→103。数値列は基礎側の実測と一致）。いずれもバッチ101／102 の記録工程で確立した追随方式と同一である。
- **GitHub 書き込みコール数：0件**（配信は親の判断で別途行う）。agy／Gemini／GCP の使用なし。~/workspace/vba-app/ への接触なし。
- **コミット数**：土台 23e9d60 から統合 HEAD 6ef13c2 までは §1 のとおり（クラスタ58件、競合1件は機能的同一性を確認して一本化）。precache 再生成1件（9a88c6e）。記録レーン分（台帳・PROGRESS.md・docs/DEVELOPMENT.md・本報告書・ピンの追随）は台帳 RG-1459 に記録する。
- **収束判定は行わない**（本バッチは集中ラウンド F27 の是正バッチであり、収束判定は全角度フルラウンド第33試行の役割）。次は集中ラウンド F28 を行い、その後全角度フルラウンド第33試行で収束判定（現行基準：収束基準（2026-12-04 ユーザー決定）：全角度フルラウンドで P1＝0件・P2≦10件・P3≦30件。ただし具体的なプログラムで誤った答えを出す形が1件でもあれば件数によらず収束としない）を実施する。
