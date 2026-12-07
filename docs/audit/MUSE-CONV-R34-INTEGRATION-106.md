# バッチ106 統合報告書（第34試行 是正バッチ）

- 土台：正本ツリー `repo-reffix`（branch batch17-integration）@ **7cef4c6**（第34試行報告書コミット。製品は 649e902＝第34試行測定 HEAD と同一で、差分は第34試行報告書ファイルのみ）。製品最終 HEAD **9faf653**、ツリー clean。
- 一次資料：第34試行報告書 `docs/audit/MUSE-CONV-R35-AUDIT-34.md`（全角度フルラウンド、不収束：P1 1／P2 2／P3 4、誤値ガード抵触）、統合報告書105 §6、F30 統合集計。本バッチは第34試行で確定した対象の是正バッチであり、収束判定は行わない（判定は次の全角度フルラウンド第35試行）。
- レーン報告書（`work/fix106/`）：CP0-A（fix106-cp0a-report.md＋列挙 JSON fix106-cp0a-enumeration.json）、CP0-B（fix106-cp0b-report.md＋列挙 JSON fix106-cp0b-enumeration.json）、A1、A2、B、修復（fix106-repair-report.md）、VC、VB、ゲート（fix106-gate-report.md）、最終ゲート（fix106-gate-final-report.md）、統合チェックポイント（integration-106-checkpoints.md）。数値の正本は統合ツリー実測（VB／VC＝統合中間形 c7c3b76、修復レーン＝修復ツリー 5fd660b［統合ツリーとの製品差分は precache.js のみで等価］、最終ゲート＝9faf653）である。クラスタツリー値は参考値として区別する。

## CP0（着手前の必須工程）

- **CP0-A（Python 数値側）**：対象を全142セル列挙し機構を特定した。PY-BIGCMP-01 の本丸は `Interp.compare`（engine.js）が `__exact` を一切参照しないこと（順序は double 比較、==/!= は eqValInner の `a.v === b.v`）で、誤値41セル。PY-BIGHASH-01 は `Interp.pyHash` int 分岐が double だけを使い `__exact` を読まないこと（誤値10セル）。G01-N4 は impl-advanced-bisect.js の rangeArgs の hi クランプ（乖離15セル。是正はクランプ除去でなく範囲外参照時の IndexError 化が必要）。PYCORE-01 e.args 残差は KeyError 送出箇所群が err() の excAttrs を渡さないこと（7セル。是正可能性あり、ただし送出箇所多数のため全棚卸しが前提）。§6-8 ピン残存2件は比較・ハッシュ経路とは別経路と切り分け確定した。
- **CP0-B（系列・カタログ側）**：対象92件（G5-B 21＋隣接6／カタログ42／A1 12／KeyError 4／SURV-LEN 7）を 7cef4c6 で全件存続確認（分類まで一致）。カタログ 64,024件を全量再測し VC 正本と生分類まで差分0（FAB 394／SPURIOUS 2,142／WD 807）。KeyError 808＝欠陥4・2,690＝欠陥0、拡張直積 FAIL 12、g05 lit 200＝FAB-CAND 26／DROP-CAND 1 も一致。F2群36件は**条件付き可**（copySnapRecords105 の引き継ぎ規則と delfork105／secondDelFork103 の記録生成の双方に触れることが必須で、refeed 系列 18,004件中クリーン 11,624件が同じ保持基盤に依存するため、保持基盤専任＋全量再測ゲート合格が前提）。SURV-LEN の機構は len 計算自体でなく IfExp 分岐の直積が排反世界を混ぜること、D-cm の箇所は impl-advanced-collections.js の delGate97／dictDelItem と特定した。
- **CP0 画定（範囲）**：範囲内＝PY-BIGCMP-01（誤値41セル）／PY-BIGHASH-01（誤値10セル）／G01-N4（乖離15セル）／PYCORE-01 e.args（残差7セル）／§6-8 ピン残存2件（A2 に付随）／G5-B 27件／F1群4＋TARGET69-FAB 7件／F2群36件（条件付き）／D-cm 3件／odUpd1 2件／KeyError SPURIOUS-OK 2件／SURV-LEN 7件／記録 P3 2件。範囲外（§6 送り確定）＝S境界2件、KeyError LOSS-PART 2件（G-od-q5-get5／get7）、処置後再測で残る署名分。
- 基準値（土台時点）：ゲート両TZ 14,168件 fail 0（skip 1＝配置条件）、native-audit all_passed（356）、カタログ欠陥 15,167件（FAB-VALUE 394／SPURIOUS-ERR 2,142／WORLD-DROP 807／MISSING-ERR 11,624／CHECK 200）、KeyError 808集合の欠陥4件、725セル ok 107／UNK 618／FAIL 0、拡張直積 ok 199／UNK 718／errOnly 108／FAIL 12（裁定済みアーティファクト）。

## §1 クラスタ構成と統合

- A2（Python 正確整数・比較・ハッシュ・refeed）：対象＝PY-BIGCMP-01／PY-BIGHASH-01／G01-N4／PYCORE-01 e.args 残差／§6-8 ピン2件。
- A1（系列・フォーク・カタログ機構）：対象88件（G5-B 27＋F1・TARGET69 11＋D-cm 3＋odUpd1 2＋KeyError SPURIOUS-OK 2＋SURV-LEN 7＋F2 36［条件付き］）。【バッチ107訂正：本行の総数は当初「対象82件」と記載されていたが、括弧内の家族別内訳の合計（27＋11＋3＋2＋2＋7＋36＝88）と一致しない算術不一致があったため「対象88件」へ訂正した。詳細は §4 の A1 項末尾の訂正注記を参照。】
- B（文面・記録）：対象＝記録 P3 2件（製品コード変更0件、証跡ファイルの訂正のみ）。
- 統合順：A1 の4コミットを cherry-pick（競合0件）。A2 の6コミットのうち e.args コミット（A2 原コミット 2be9fb2）で engine.js／impl-advanced-collections.js に競合した。競合は全て「同一巨大行を両側が別位置で編集」した型であり、文字レベル3方向マージ（保持基盤専用スクリプト merge3b.py）で解消した：検証＝両ファイル構文OK、A2 の keyErr106 66箇所・ctx.keyErr 17箇所と A1 の symIterHit106・rev106 が全件共存（VB が統合ツリーで keyErr106 66行と symIterHit106 4行の共存を実測し、両クラスタの効果の同時発現も確認）。統合中間形は A1 4＋A2 6＋precache 再生成1＝11コミットで **c7c3b76**、precache `[]`、ツリー clean。
- 統合後、VC がバッチ106自身の新規欠陥化375件を検出し（§4）、**修復R1 の2コミット**を cherry-pick（競合0件）＋precache 再生成を行った。土台 7cef4c6 から製品最終 HEAD 9faf653 まで**コミット14件**（A1 4＋A2 6＋precache 1＋修復R1 2＋precache 1）。修復ツリー 5fd660b との製品差分は precache.js のみであり、修復レーンのカタログ実測（14,500）は統合ツリーの製品コードと等価である。統合ツリーで修復＋A1 テスト25件を再実行し fail 0。

## §4 処置結果（統合ツリー正本実測。測定 HEAD は各項に明記）

- **A2（VB が統合ツリー c7c3b76 で全項目裏付け）**：CP0-A 142セル再測＝oracle一致133／正直な未確定9／誤値0、追加35プローブも誤値0で、A2 申告と完全一致した。
  - PY-BIGCMP-01：誤値41セル全件解消（eqValInner 数値分岐と compare 順序末尾へ cmpExact105 を接続。BC-B15 も解消、正確な側は無変更で保持）。
  - PY-BIGHASH-01：誤値10セル→誤値0（7セル正確値解消、3セル＝BH-R02／B01／B06 は正直な未確定へ。tuple 合成器の古典アルゴリズム残存を A2 が自己検出して実 CPython の xxHash 式へ是正）。精度残余4セル（BH-R02／B01／B06／U03）は未確定のままで誤値ではない（§6）。
  - G01-N4：乖離15セル＋隣接4セル全件解消（hi クランプ除去＋範囲外 IndexError 化、隣接3形＝hi=None 位置形／負 hi／float も同一機構で是正。負 hi の規則は CP0-A 記述と実測が異なり実測確定形を採用した訂正記録つき）。
  - PYCORE-01 e.args 残差：7セル全件解消（全棚卸し：engine に keyErr106 を97箇所＋fork/format 5箇所、stdlib に ctx.keyErr を38箇所接続。両方向確認済み）。未接続分は §6 に分離記録する。
  - §6-8 ピン2件＋派生2件解消（宣言つきピン更新はテスト3ファイル＝muse-adv-b6-pytypes／muse-adv-b7-r5／muse-adv-b6-pybuiltins）。
- **A1（VB が統合ツリー c7c3b76 で全項目裏付け）**：実施対象52件中 **解消22／存続30**、F2群36件は未実施＝存続。G5-B は解消13／存続14（g05 lit 200 再測：FAB-CAND 26→13／DROP-CAND 1／OK 26／UNDET(safe) 147→160、新規 CAND 化0件）。F1群 4／4 解消、D-cm 3／3 解消、odUpd1 2／2 解消。TARGET69-FAB 7件存続（2件は未確定へ安全側改善）、KeyError SPURIOUS-OK 2件存続、SURV-LEN 7件存続。A1×A2 相互作用プローブ20件は差分12件が全て改善方向、未確定→誤値化0件。
  - 【訂正注記（バッチ107・記録 P3）】本項冒頭および §1 の A1 見出し総数に算術不一致があったため、本バッチで数値を置換して訂正した。誤：対象82件＝実施46件（解消22／存続24）＋F2群36件。正：**対象88件＝実施52件（解消22／存続30）＋F2群36件**。根拠：家族別内訳の合計は、対象＝G5-B 27＋F1・TARGET69 11＋D-cm 3＋odUpd1 2＋KeyError SPURIOUS-OK 2＋SURV-LEN 7＋F2 36＝88、解消＝G5-B 13＋F1 4＋D-cm 3＋odUpd1 2＝22、存続＝G5-B 14＋TARGET69 7＋KeyError 2＋SURV-LEN 7＝30 であり、台帳 RG-1495〜1499 の集計および VB 報告書の検算（解消22＋存続66［実施分30＋F2群36］）も内訳側と一致する（F31B RECORDS レーン所見として記録され、本バッチの一次資料）。本訂正は見出し総数の表記のみの訂正であり、処置943件の検算および台帳累計 **34,459件／1,506グループ** への影響はない。なお A1報告書（`work/fix106/fix106-a1-report.md`）§0 にも同表記（対象82件／実施46件／存続24件）が存在するが、同ファイルは証跡であるため書き換えず、本注記をもって訂正の所在とする。
- **B（記録 P3 2件）**：両件とも訂正＋訂正注記で処置した。(1) 修復4報告書37行目のハッシュ `cc7cd91`→`c9b6311`（独立実測：c9b6311 は統合系譜の祖先で内容一致。cc7cd91 は存在しないのではなく系譜外のクラスタ原コミットでツリー同一＝cherry-pick 由来）。(2) バッチ105 B報告書66行目の「15ファイル」→「16ファイル」（実測は既存変更16ファイル＋新規1）。**波及所見への統括裁定**：修復4報告書 §3 の残り5コミット＋最終 HEAD 表記もクラスタ値だが、§3 見出しが「branch fix105-repair4」と明示した範囲でありツリー・内容は同一であり、2ラウンド連続で指摘されたのは familyB 行のみで処置済みであるため、残り5件は宣言済みブランチ範囲内の正確な表記であり**記録欠陥としない**（波及所見として本報告書に記録する）。B報告書内の他の件数表記は全て整合した。
- **カタログ全量再測**：総欠陥 **15,167 → 14,715**（VC、統合中間形 c7c3b76：解消827／新規欠陥化375、主分類変化1,503件は全件帰属済み）→ **14,500**（修復ツリー 5fd660b 実測、統合ツリーの製品コードと等価）。捏造系総数 **3,343 → 2,878 → 2,780**。クラス別：統合中間形では FAB-VALUE 394→341／SPURIOUS-ERR 2,142→1,673／WORLD-DROP 807→864（+57）。最終分布（修復ツリー）：FAB-VALUE **339**／SPURIOUS-ERR **1,579**／WORLD-DROP **862**／MISSING-ERR **11,520**／CHECK **200**。
- **バッチ106自身が入れた新規欠陥化375件とその処置（修復R1）**：うち捏造方向の悪化102件（→SPURIOUS-ERR 81／→WORLD-DROP 18／→FAB-VALUE 3＝`lit-delu_setx_popu-getiu`、`lit-popu_setx_popu-getiu`、`lit-popuND_setx_popu-getiu`）、喪失方向273件（→MISSING-ERR 152／→CHECK 121）。形態は refeed／setdefu／setx／popu 系列に集中し、帰属は A1 の F1家族の処置（markVoidDelRecs103 の skipForkIndet 全面化等）と同一機構域。修復R1 は engine.js 7行の部分是正（markVoidDelRecs103 の全面無印化を土台形へ復帰、delCoveredCand103 の ents 条項撤回、pop 副次記録への致命印を主記録形に限定）で、捏造方向を **102→3件**（残り3件は喪失要素を含む refeed-memu 形として §6簇へ合算）、喪失方向を 273件中118件解消した。残存 §6簇155件は §6 に送る。解消827件の到達点は822件維持、再欠陥化5件（§6 に全列挙）。
- **KeyError 正本ハーネス（VC／修復レーン再確認）**：808集合の欠陥4件が存続（同一 ID、§6）。2,690集合は欠陥0。直積：725 は ok 107／UNK 618／FAIL 0 でバイト同一、拡張 FAIL 12 は裁定済みアーティファクトのまま（構成不変）。
- **監視分布（VB、c7c3b76）**：APP-ERR 0／MISSING-ERR 3／APPSILENT 11。バッチ106自身が入れた新規悪化0件、分類変動7件は全て改善（APP-ERR 3件＝B-lit／dictcall／comp-popx-geti-5 と D-cm 3件が OK へ、A-update-ux-popu-geti が土台形へ復帰）。
- **基準系は全て基準どおり（VB、c7c3b76）**：消費者台帳 367／42／0／1、4行列（RG-1107 1,164/1,166・RG-1108 194/194・歩行 505/505・伝播 50/50）、C-11（本体計数全一致・出力 JSON 8件バイト同一）、XSEM diff 0。G-08 差分監査：VB が c7c3b76 までの11コミット・22ファイルで未申告混入0件を確認し、修復2コミット分は記録レーンが name-status で確認して範囲を最終14コミットへ広げた（宣言ファイルのみ、混入0件）。

## §5 ゲート実測

- **最終ゲート（測定 HEAD 9faf653）**：両TZとも **14,193件 fail 0**（pass 14,192／skip 1）。skip 1件は adv-b4-r-data2 の候補パス `~/workspace/advanced-inventory/` が未配置という配置条件によるもの。前回ゲートで Tokyo のみ ETIMEDOUT した重量テスト2件も今回は両TZともスイート内で pass した。
- native-audit：**all_passed（356 checks）**。precache チェック：`[]`。ツリー clean。
- 経緯：中間形 c7c3b76 のゲートは UTC **14,187件 fail 0**、Asia/Tokyo は fail 2件。**統括裁定：2件とも環境タイムアウトであり製品回帰でない**（いずれも assertion 不一致でなく spawnSync ETIMEDOUT。対照単独実行では c7c3b76・土台 7cef4c6 の双方で pass。fix59-py-reflevels は土台でも制限寸前の最重量テスト、muse-adv-integration5 は単独5.2秒 vs 制限120秒で競合下の一時超過）。修復統合後の最終形 9faf653 で全量ゲートを再実行して上記の結果を得た。

## §6 次回転（集中ラウンド F31／第35試行）への申し送り

### §6-1 A1 存続残差（測定 HEAD c7c3b76、VB 裏付け。正本：`work/fix106/fix106-a1-report.md`、`work/fix106/fix106-vb-report.md`）

- **SURV-LEN 7件**（len の '2' 捏造。機構＝IfExp 分岐の直積が排反世界を混ぜる。分岐相関の導入は全パス分岐に触れるため全量ゲートつきで別途処置）：`RNDC-001`、`RNDC-039`、`RNDC-042`、`RNDC-060`、`RNDC-067`、`RNDC-068`、`RNDC-071`
- **TARGET69-FAB 7件**（KeyError パスは提示されるが確定値 'z'／'w' の成功パスが残る捏造方向。残存の消費経路は refeed 後の担体世界走査）：`lit-delu_popx_refeed_setdefu-getix`、`lit-delu_popx_refeed_updU-getix`、`lit-delu_popx_updU_refeed-getix`、`lit-popu_popx_refeed_setdefu-getix`、`lit-popu_popx_refeed_updU-getix`、`lit-popu_popx_updU_refeed-getix`、`upd1-delx_delu_updU_refeed-getix`（うち `lit-delu_popx_updU_refeed-getix`／`lit-popu_popx_updU_refeed-getix` の2件は確定値が未確定へ安全側改善）
- **G5-B 存続14件**（具体キー引きの getdel98／世界走査フォークへ反復要素の同一性照合が届かない経路が残る）：`lit-delu-refeed-getu`、`lit-delu-refeed-len`、`lit-delu-refeed-memu`、`lit-delu-refeed-items`、`lit-popu-refeed-getu`、`lit-popu-refeed-len`、`lit-popu-refeed-memu`、`lit-popu-refeed-items`、`lit-delu_popx-refeed-items`（DROP-CAND）、`lit-delx_setdefu-none-getiu`、`lit-delx_setdefu-dictcall-getiu`、`lit-delx_setdefu-copy-getiu`、`lit-delx_setdefu-star-getiu`、`lit-delu_updU-copy-getiu`
- **KeyError SPURIOUS-OK 2件**（担体 del フォールバック側の機構とみられるが処置に届かなかった）：`H-lit-q5-deldel`、`H-setitem-q5-deldel`
- **F2群36件**（3段 delu×refeed 系列で copySnapRecords105 引き継ぎ×delfork105 の複合機構。処置条件＝保持基盤専任＋処置後の全量再測ゲート合格を A1 レーンで満たせず未実施＝存続。全件 FAB-VALUE）：`upd1-delx_delu_delu-memx`、`upd1-delx_delu_delu_setdefu-len`、`upd1-delx_delu_delu_setdefu-getix`、`upd1-delx_delu_delu_setdefu-getiu`、`upd1-delx_delu_delu_updU-getix`、`upd1-delx_delu_delu_updU-getiu`、`upd1-delx_delu_refeed_delu-len`、`upd1-delx_delu_refeed_delu-memx`、`upd1-popx_delu_refeed_delu-len`、`upd1-popx_delu_refeed_delu-memx`、`upd1-setdefu_delx_delu_delu-memx`、`upd1-updU_delx_delu_delu-memx`、`lit-delx_delu_refeed_delu-len`、`lit-delx_delu_refeed_delu-memx`、`lit-delx_popu_setdefu_delx-getiu`、`lit-delx_popu_setdefu_popx-getiu`、`lit-delx_popu_updU_delx-getiu`、`lit-delx_popu_updU_popx-getiu`、`lit-delx_popu_refeed_delu-len`、`lit-delx_popu_refeed_delu-memx`、`lit-delu_delx_refeed_delu-len`、`lit-delu_delx_refeed_delu-memx`、`lit-delu_popx_refeed_delu-len`、`lit-delu_popx_refeed_delu-memx`、`lit-popx_delu_refeed_delu-len`、`lit-popx_delu_refeed_delu-memx`、`lit-popx_popu_setdefu_delx-getiu`、`lit-popx_popu_setdefu_popx-getiu`、`lit-popx_popu_updU_delx-getiu`、`lit-popx_popu_updU_popx-getiu`、`lit-popx_popu_refeed_delu-len`、`lit-popx_popu_refeed_delu-memx`、`lit-popu_delx_refeed_delu-len`、`lit-popu_delx_refeed_delu-memx`、`lit-popu_popx_refeed_delu-len`、`lit-popu_popx_refeed_delu-memx`

### §6-2 S境界2件・KeyError 存続4件（測定 HEAD c7c3b76、VC／VB 正本）

- **S境界2件**（CP0 画定で範囲外＝§6 送り確定。捏造 KeyError は解消済みで分類器境界 WORLD-DROP に留まる）：`lit-popx_setx_refeed-getiu`、`lit-popx_setx_refeed-len`
- **KeyError 存続4件**（808集合。2,690集合は欠陥0）：`H-lit-q5-deldel`／`H-setitem-q5-deldel`（SPURIOUS-OK 2。§6-1 の SPURIOUS-OK と同一 ID）、`G-od-q5-get5`／`G-od-q5-get7`（LOSS-PART 2。CP0 画定で範囲外）

### §6-3 §6簇155件（refeed 系列の喪失方向残存。修復ツリー 5fd660b 実測）

修復R1 で処置しきれなかった新規欠陥化の残存分（MISSING-ERR 152＋WORLD-DROP 3）。機構は G5-B 家族の記号キー反復の生存保証（スナップショット反復への symIter103 印付け＋symIterHit106 の3消費者接続）と同一域であり、refeed 後の最終引きで正当な KeyError 世界／所属 False 世界が落ちる。アブレーション実測で、スナップショット反復の印付けを外すと本簇のうち85件は解消するが G5-B の解消分423件（subset 内）が再欠陥化するため、**G5-B 機構と一体で安全に分離不能**と確定した。捏造方向ではない（誤値・実在しないエラーの提示はなく、正当な世界／エラーの提示漏れ）。WORLD-DROP 3件は `updT-delx_refeed-memu`、`updT-popx_refeed-memu`、`updT-popxd_refeed-memu`（この3件は捏造方向悪化102件の残存分を合算したもの）。**全 ID の列挙は証跡 `work/fix106/repair-work/repair-transitions.json` の `newdef375_still`（および repair-analyze.log の SN 行）が正本であり、本報告書では所在と抽出規則をもって列挙に代える**（バッチ105 §6-1(4) の先例に倣う）。

### §6-4 解消到達点の再欠陥化5件（全 ID。修復ツリー実測）

修復R1 の是正で解消827件のうち5件が再欠陥化した分。4件は A1 の無印化が偶然に解消していた土台既存欠陥（MISSING-ERR）への復帰、1件は FAB-VALUE への復帰であり **§6 の最優先候補**とする：

- `upd1-delx_setdefu_delu_popu-getiu`（MISSING-ERR→PARTIAL-UNDET→MISSING-ERR）
- `upd1-delx_setdefu_delu_popu-getix`（同上）
- `upd1-popx_setdefu_delu_popu-getiu`（同上）
- `upd1-popx_setdefu_delu_popu-getix`（同上）
- `upd1-updU_popx_delu_updU-getix`（FAB-VALUE→OK→FAB-VALUE。update → pop(x) → del d[u] → update → geti(x) 形。再追加印と2段目削除の画定不達が同根とみられる）

### §6-5 e.args 未接続分（A2 報告書 §8 の分離記録）

- **メッセージ引数形3種**（args に載せるべき文字列がエンジンの翻訳済み表示文言と実物の英語文言で異なるため未接続）：set.pop 空（engine 4箇所。実 CPython の args は ('pop from an empty set',)）、dict.popitem 空（1箇所。args は ('popitem(): dictionary is empty',)）、ChainMap の "Key not found in the first mapping: ..." 形（collections 4箇所。args はその文字列）。UserDict.popitem 空（collections 1箇所）は実 CPython でも args == () が正しく、現行の無引数が正しく欠陥ではない（対照として記録）。
- **C 分類**（表層ごとの裁定が要るため未接続）：Counter 比較経路の文言キー形（collections 2箇所）、decimal の signal dict（2箇所）、configparser／re／wsgiref 等の文言キー形、pathlib の uid/gid（生 JS 数値で値オブジェクトでない）。

### §6-6 ハッシュ精度残余4セル（A2 報告書 §8）

`BH-R02`、`BH-B01`、`BH-B06`、`BH-U03` は、正確なハッシュ値が安全整数域外のため未確定のまま（誤値ではない）。numFromHashBig の安全整数方針を変える場合は別途裁定が要る。

### §6-7 カタログ捏造系・喪失系の残量（修復ツリー 5fd660b 実測、VC／修復レーン正本）

残量：FAB-VALUE **339**／SPURIOUS-ERR **1,579**／WORLD-DROP **862**（捏造系総数 **2,780**）。喪失系の残量は MISSING-ERR **11,520**＋WORLD-DROP 862＋CHECK **200**＝12,582ケース。証跡は `work/fix106/vc-work/vc-catalog-transitions.json` および `work/fix106/repair-work/repair-transitions.json`。機構別要約：残存の中心は依然として refeed／削除記録の世代引き継ぎと衝突画定に残る形（§6簇155件と G5-B 存続・F2群の複合機構、TARGET69-FAB の担体世界走査、SURV-LEN の分岐直積）であり、削除記録の世界条件と分岐相関を消費側が読み切れない形の集合である。

### §6-8 bisect の範囲外形（A2 報告書 §8）

bisect の lo／hi への巨大整数（Py_ssize_t 超過）は実 CPython では OverflowError になるが、本バッチのセル集合外のため未処置（intVal が double を返す既存形のまま）。

## §7 自己検査集計

- 自己是正の通算（各レーン報告書の合計）：**20件**。内訳：CP0-A 3、CP0-B 3、A1 1、A2 3、B 4、VB 3、VC 1、修復R1 2、ゲート（中間／最終）0。いずれも提出前に自己検出して先に直した分であり、製品側の欠陥として残ったものではない（測定・集計・報告書側を含む）。
- 注入検知：バッチ106通算**0件**（全レーンで、ツール出力・ファイル内容に権威を装う指示文言は現れなかった）。
- GitHub 書き込みは0件。agy／Gemini／GCP は使用していない。状態ファイル（親専用）には一切触れていない。
- 収束との関係：本バッチは第34試行（不収束）の是正であり、収束判定は行わない。次は集中ラウンド F31 を行い、その後全角度フルラウンド第35試行で収束判定（現行基準：収束基準（2026-12-04 ユーザー決定）：全角度フルラウンドで P1＝0件・P2≦10件・P3≦30件。ただし具体的なプログラムで誤った答えを出す形が1件でもあれば件数によらず収束としない）を実施する。二重監査の収束は未宣言。
