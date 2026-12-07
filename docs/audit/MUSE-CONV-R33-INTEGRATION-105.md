# バッチ105 統合報告書（第33試行 是正バッチ）

- 土台：正本ツリー `repo-reffix`（branch batch17-integration）@ **4a1aaca**（第33試行報告書コミット）。製品最終 HEAD **1042613**、ツリー clean。
- 一次資料：第33試行報告書 `docs/audit/MUSE-CONV-R34-AUDIT-33.md`（全角度フルラウンド、不収束：P1 0／P2 9／P3 30、ガード抵触）。本バッチは第33試行で確定した対象の是正バッチであり、収束判定は行わない（判定は次の全角度フルラウンド第34試行）。
- レーン報告書（`work/fix105/`）：CP0（fix105-cp0-report.md＋列挙 JSON fix105-cp0-enumeration.json）、A1、A2、B、統合修復、VA、VB、VC、ゲート裁定（fix105-gate-adjudge-report.md）、ピン更新、修復2、修復3、修復4、統合チェックポイント（integration-105-checkpoints.md）。数値の正本は統合ツリー実測（VA＝統合 HEAD b2edb24、VC＝製品 HEAD 4ae4f9e、最終ゲート＝1042613）である。クラスタツリー値は参考値として区別する。

## CP0（着手前の必須工程）

- 第33試行の対象を機構単位で照合・重複排除し、**機構レコード48件**を画定した。画定：**範囲内44／範囲外4**（範囲外は全て喪失方向＝悪化喪失・CHECK 50件、存続ターゲット喪失31件、KeyError LOSS 4件、カタログ喪失クラス 11,764ケース。全列挙つきで §6-1 へ送付）。
- 回帰コミット特定の訂正：第33試行報告書の「バッチ95 R33-18 と引き換え」という帰属は CP0 実測で訂正した。FREF1-R34-01 の導入はバッチ97〜98（スカラ getitem＝dd66e44、タプル getitem＝34a85a2、.get タプル＝b3ce96d）であり、afuzz R1 の初出は 0d3b44e（fix96）。
- 基準系の固定：カタログ 64,024ケース（土台欠陥 15,701）、KeyError 808／2,690集合、725／拡張1,037直積、消費者台帳・4行列・C-11・XSEM の基準値を CP0 で固定し、検証レーン（VA／VB／VC）が同一測定系で再測した。

## §1 クラスタ構成と統合

- A1（系列・フォーク・カタログ機構）：対象47件（TARGET69-FAB／CM、WORSEN57、KEYERR6、afuzz R1／R2／R5／R6／R7／R8、SURV 系）。
- A2（refeed・担体・参照機構、Python）：対象12項目（FREF1-R34-01、afuzz R3／R4、G5-A／B／C、G01-N2／N3、G01-PYCORE-01、G01-PYI2-08／PYI2-12、CAT-FAB／SPU 機構単位）。
- B（文面・記録・UI・他言語）：対象15件（DUI 3件、ABLIND-JS-ADV-MAP-SET、CSC-05、文面 adjud 8件、FREF3 2件、ASEM3 2件、G78911-Q11、G01-N1、G01-RR-04、G12-2、BPARSER-UC01。件数の数え方は B 報告書の対象表による）。
- 統合順：B（9コミット）→ A1（3コミット＝家族1・家族2＋A1 回帰修復 HASH2-1）→ A2（4コミット）。**クラスタ16コミット**を cherry-pick で取り込み競合0件（自動マージ1件＝engine.js）。統合後スモークで A1×A2 相互作用回帰1件（POPu-refeed-in の世界喪失）を検出し、**統合修復1コミット**（b2edb24、copySnapRecords105 の引き継ぎ条件精密化）で修復した。
- その後の処置コミット：修復2（3件）、修復3（3件）、宣言つきピン更新（1件、29d0ca7）、修復4（6件＝製品修復4家族＋ピン更新1＋precache 再生成1）。土台 4a1aaca から製品最終 HEAD 1042613 まで**コミット30件**（16＋1＋3＋3＋1＋6）。

## §4 処置結果（統合ツリー正本実測。測定 HEAD は各項に明記）

- **A1 47件分類（統合正本、VA＝b2edb24／VC＝4ae4f9e で再確認し不変）：解消35／存続12／新規悪化0**。A1 自ツリー値（解消34／存続13）との差は V-setdefb-refeed-memx 1件で、A2 の refeed 記録引き継ぎが統合で効いて追加解消した。存続12件は §6-2 に列挙する。
- **B 対象15件：全件解消**（VB が統合ツリーで保持を再測：DUI チップ落ち 99種／101出現→27種／28出現で申告一致、G12-2、CSC-05、Map/Set、pnbinom 実 R、G01-N1 は全て保持）。
- **A2**：AFUZZ-R3／R4、G5-A（3家族）／G5-B／G5-C、G01-N3、G01-PYCORE-01、G01-PYI2-08 を解消。G01-N2 は 7実例中6件解消（存続1形は §6-6）。PYI2-12 は do-not-fix を VA が独立再計算で支持した（アプリ値 0 ulp、CPython（libm）側が 1〜3 ulp ずれている。バッチ100／101 の lgamma 先行裁定と同型）。
- **FREF1-R34-01 は測定アーティファクトとして確定（製品欠陥ではない）**：VA が fref1 プローブ逐語と A2 ハーネス逐語の両方を統合ツリーで再実行し、fref1 プローブの run() が paths[0] のみを返却する実装であること、対象18形の全パス実測では全て両世界フォークすること、提示層（app.js のパスナビゲーション）でも両世界が提示されることを確認した。A2 の「コード変更なし＋現行挙動のテスト固定」は正しかった。**教訓：第33試行の P2 確認は paths[0] 前提を共有する経路同士の照合であり、独立した裏付けになっていなかった。同一前提を共有する照合は1角度として数える（台帳 RG-1480 に記録）。**
- **PYCORE-01 は KeyError e.args 残差つき解消**（残差は §6-7）。
- **カタログ全量再測（VC 正本、測定 HEAD 4ae4f9e）**：総欠陥 **15,701 → 15,167**（−534）。クラス別：FAB-VALUE 1,145→**394**／SPURIOUS-ERR 2,792→2,163（b2edb24）→**2,142**（最終）／WORLD-DROP 969→**807**／CHECK 223→**200**／MISSING-ERR 10,572→**11,624**。MISSING-ERR の増加（+1,052）は喪失方向への遷移増であり、捏造を止めた是正（未確定化・エラー世界提示の是正）が、確定していた誤値・捏造エラーを「未確定→エラー喪失」側へ倒した分である。捏造方向（FAB＋SPURIOUS）は合計 3,937→2,536 へ減少し、新規の捏造方向悪化は修復後の最終形でゼロ（§4 末尾）。方向別の内訳を隠さず記録する：本バッチの改善は捏造方向の大幅削減と引き換えに、喪失方向の残差を増やした。
- **KeyError 正本ハーネス（VC、4ae4f9e）**：808集合の欠陥は 6→**4**（LOSS-ALL 2件解消／SPURIOUS-OK 2件存続／LOSS-PART 2件存続）。A1 の「KEYERR6-SPU 解消」申告は `5:'c'` を含む非正本変形での測定であり、正本形では SPURIOUS-OK 2件が存続する（測定形の相違として明記。§6-5）。2,690集合は欠陥0・遷移0。
- **バッチ105自身が入れた新規悪化とその処置**：
  - 監視集合（FUZZ1135）で APP-ERR 3件＋MISSING-ERR 悪化1件（VB 検出、A1 の pop 変更に帰属）→ 修復2で全件修復。
  - カタログ新規捏造悪化73件（VA 検出）→ 修復2で14件＋修復3で17件＝**解消31件／存続42件**（F1群4・F2群36・S境界2。存続分は §6-4 に全列挙）。
  - ゲート fail 3件（統合中間形）→ 裁定のうえ全件ピン更新が正当（製品回帰0件）と確定し、宣言つきピン更新で処置。
  - ゲート fail 7件（最終ゲート29d0ca7）→ 修復4で処置：製品回帰5件を修復（うち UC-R20-01 は保持の前提消滅により CPython ハッシュ縮約を実装して解消し、保持ピンを supersede）、正当な変更2件はピン更新。
- **ピン更新の全件（宣言つき）**：裁定3件（UC-PYENGINE-R29-01、CP0-1、R29-N5）＋棚卸し追加3件（fix96-a2 F20-DISP-2、muse-lane-a7-exec の isqrt、muse-e3 の dis.stack_effect）＋修復4の3件（UC-R20-01、fix91-a1 IfExp BigInt、PFX-02）＝**9件**。ピン棚卸しの残存2件は §6-8。
- **基準系は不変（VB 検証、b2edb24）**：消費者台帳 367／42／0／1、4行列、C-11、XSEM diff 0。G-08 差分監査（17コミット）で未宣言の変更内容0件。直積（VC、4ae4f9e）：725 は ok 107／UNK 618／FAIL 0、拡張 FAIL 12 は裁定済みアーティファクトのまま（構成不変）。監視分布は APP-ERR 3／MISSING-ERR 3／APPSILENT 11（改善を保持）。

## §5 ゲート実測

- **最終ゲート（測定 HEAD 1042613）**：両TZとも **14,168件 fail 0**（UTC：h1 6,250件［pass 6,249／skip 1］＋h2 7,918件／JST：h1 6,250件［同］＋h2 7,918件）。skip 1件は adv-b4-r-data2 の候補パス `~/workspace/advanced-inventory/` が未配置という配置条件によるもの。
- native-audit：**all_passed（356 checks）**。precache チェック：`[]`。ツリー clean。
- 経緯：中間形 b2edb24 のゲートは fail 3件（裁定済みピン分）を確認した時点でランナーが消失し完走していない（合格とは扱わない）。ピン更新後の 29d0ca7 では両TZとも h2 で同一の fail 7件が出て、土台 4a1aaca 対照（74/74 pass）でバッチ105起因と確定し、修復4で処置したうえで最終 HEAD 1042613 で全量を再実行して上記の結果を得た。

## §6 次回転（集中ラウンド F30／第34試行）への申し送り

### §6-1 CP0 範囲外4レコード（喪失方向。測定 HEAD は土台 4a1aaca＝第33試行実測）

(1) **WORSEN57-LOSS：50件**（MISSING-ERR 38＋CHECK 12。正本：`work/focus-f29-evidence/F29A-WORSEN-class57-534af63.json`）

MISSING 38件：
`upd1-popx_refeed-getiu`、`upd1-popx_refeed_delu-len`、`upd1-popx_refeed_delu-memx`、`upd1-popx_refeed_delu_popu-len`、`upd1-popx_refeed_delu_popu-memx`、`upd1-popx_refeed_delu_setdefu-getiu`、`upd1-popx_refeed_delu_setdefu-len`、`upd1-popx_refeed_delu_setdefu-memx`、`upd1-popx_refeed_delu_updU-getiu`、`upd1-popx_refeed_delu_updU-len`、`upd1-popx_refeed_delu_updU-memx`、`upd1-popx_refeed_popuND-len`、`upd1-popx_refeed_popuND-memx`、`upd1-popx_refeed_refeed-getiu`、`upd1-popx_refeed_refeed_delu-len`、`upd1-popx_refeed_refeed_delu-memx`、`upd1-popx_refeed_refeed_refeed-getiu`、`upd1-popxd_refeed-getiu`、`upd1-setdefu_popx_refeed-getiu`、`upd1-setdefu_popx_refeed_delu-len`、`upd1-setdefu_popx_refeed_delu-memx`、`upd1-setdefu_popx_refeed_refeed-getiu`、`upd1-setdefu_setdefu_popx_refeed-getiu`、`upd1-setdefu_updU_popx_refeed-getiu`、`upd1-setx_popx_refeed-getiu`、`upd1-updU_popx_refeed-getiu`、`upd1-updU_popx_refeed_delu-len`、`upd1-updU_popx_refeed_delu-memx`、`upd1-updU_popx_refeed_refeed-getiu`、`upd1-updU_setdefu_popx_refeed-getiu`、`upd1-updU_updU_popx_refeed-getiu`、`updK-delx_refeed-getiu`、`updK-popx_refeed-getiu`、`updK-popxd_refeed-getiu`、`updV-popx_refeed-getiu`、`updV-popxd_refeed-getiu`、`updc-popx_refeed-getiu`、`updc-popxd_refeed-getiu`

CHECK 12件：
`lit-delx_setdefu_delx_updU-getix`、`lit-delx_setdefu_popx_updU-getix`、`lit-delx_updU_delx_updU-getix`、`lit-delx_updU_popx_updU-getix`、`lit-popx_setdefu_delx_updU-getix`、`lit-popx_setdefu_popx_updU-getix`、`lit-popx_updU_delx_updU-getix`、`lit-popx_updU_popx_updU-getix`、`updT-delx_refeed_setdefu-getix`、`updT-delx_setdefu_refeed-getix`、`updT-popx_refeed_setdefu-getix`、`updT-popx_setdefu_refeed-getix`

(2) **TARGET69-LOSS：31件**（正本：`work/fix104/cp0-work/target-enumeration.json`）

RG3（16件。うち逐語同一プログラムの別名8レコードを含み、逐語一意では27件）：
`W-updT-refeed-delx-getix`、`W-updK-refeed-delx-getix`、`R27-updT-loop-delx-getix`、`R27-updT-loop-delu-getiu`、`R27-updT-loop-popu-getiu`、`R27-updK-loop-delx-getix`、`R27-updK-loop-delu-getiu`、`R27-updK-loop-popu-getiu`、`W-updT-refeed-delx-getiu`、`W-updK-refeed-delx-getiu`、`R27-updT-loop-delx-getiu`、`R27-updT-loop-delu-getix`、`R27-updT-loop-popu-getix`、`R27-updK-loop-delx-getiu`、`R27-updK-loop-delu-getix`、`R27-updK-loop-popu-getix`

M5（7件、全件 MISSING-ERR）：
`V-setdefb-delx-getix`、`V-setdefb-delu-getiu`、`V-setdefb-popx-getix`、`V-setdefb-popu-getiu`、`V-setdefb-popuND-getiu`、`V-setdefb-clear-getix`、`V-setdefb-clear-getiu`

MECH-1 MISSING（8件）：
`lit-delu_updU_refeed_delu-getiu`、`lit-delu_updU_refeed_delx-getix`、`lit-delu_updU_refeed_popu-getiu`、`lit-delu_updU_refeed_popx-getix`、`lit-popu_updU_refeed_delu-getiu`、`lit-popu_updU_refeed_delx-getix`、`lit-popu_updU_refeed_popu-getiu`、`lit-popu_updU_refeed_popx-getix`

(3) **KEYERR6-LOSS：4件**：`H-lit-q3-deldel`／`H-setitem-q3-deldel`（LOSS-ALL 2）、`G-od-q5-get5`／`G-od-q5-get7`（LOSS-PART 2）。なお LOSS-PART 2件は §6-5 の KeyError 存続4件と同一 ID であり、本バッチでも存続した（LOSS-ALL 2件は本バッチで解消したため、次回転では LOSS-PART 2件のみが残る）。

(4) **CAT-LOSS：11,764ケース**（クラス別内訳：MISSING-ERR 10,572＋WORLD-DROP 969＋CHECK 223）。ケース ID 単位の列挙そのものは証跡 `work/focus-f29-evidence/F29A-CATALOG-class-534af63.json`（64,024レコードのうち主分類がこの3クラスのケース集合）が正本であり、本報告書では所在と抽出規則（主分類の優先順位 FAB-VALUE ＞ SPURIOUS-ERR ＞ MISSING-ERR ＞ WORLD-DROP ＞ CHECK）をもって列挙に代える。参考：土台時点のカタログ欠陥総数 15,701件の機構別内訳は M1 1,814／M3 6,587／M4 2,849／M5 2,368／M6 1,318／M7 158／clear 607。本バッチ後の喪失系残量は MISSING-ERR 11,624＋WORLD-DROP 807＋CHECK 200＝12,631ケース（測定 HEAD 4ae4f9e、VC 正本）。

### §6-2 A1 存続12件（測定 HEAD 4ae4f9e、VC 再確認。正本：`work/fix105/vc-work/vc-a1-classify.txt`）

- TARGET69-FAB getix 7件（再追加時の削除記録失効で値が誤確定する捏造方向）：`lit-delu_popx_refeed_setdefu-getix`、`lit-delu_popx_refeed_updU-getix`、`lit-delu_popx_updU_refeed-getix`、`lit-popu_popx_refeed_setdefu-getix`、`lit-popu_popx_refeed_updU-getix`、`lit-popu_popx_updU_refeed-getix`、`upd1-delx_delu_updU_refeed-getix`
- TARGET69-CM D-cm 3件（ChainMap の del→set→getitem で実在しない KeyError パスを提示。原因箇所は impl-advanced-collections.js 側と目されるが未特定）：`D-cm-lit-del-set-geti`、`D-cm-maps-del-set-geti`、`D-cm-newchild-del-set-geti`
- WORSEN57 odUpd1 2件（OrderedDict の2回目 pop が KeyError を出さず len=0 の成功パスを返す）：`odUpd1-delx_popx_clear-len`、`odUpd1-popx_popx_clear-len`

### §6-3 SURV-LEN 7件（測定 HEAD b2edb24、VA 再実行。gen34r 集合）

len の '2' 捏造が存続する7件：`RNDC-001`、`RNDC-039`、`RNDC-042`、`RNDC-060`、`RNDC-067`、`RNDC-068`、`RNDC-071`（機構上の限界として A1 が申告し、統合ツリーでも存続を確認）。

### §6-4 カタログ存続42件（測定 HEAD 4ae4f9e、VC 正本。正本：`work/fix105/vc-work/vc-catalog-transitions.json` の `surviving42`）

バッチ105自身が入れた新規捏造悪化73件のうち、修復2・修復3で解消しきれなかった分。次回転の最優先対象とする。

- **F1群4件**（markVoidDelRecs103 の世界盲目失効＝既存存続機構。全件 FAB-VALUE）：`lit-delx_popuND_setdefu-getix`、`lit-delx_popuND_updU-getix`、`lit-popx_popuND_setdefu-getix`、`lit-popx_popuND_updU-getix`
- **F2群36件**（3段 delu×refeed 系列で copySnapRecords105 引き継ぎ×delfork105 の複合機構。機構は特定済みだが、統合修復の保持基盤に触れるため波及リスクを理由に別途処置とした。全件 FAB-VALUE）：
`upd1-delx_delu_delu-memx`、`upd1-delx_delu_delu_setdefu-len`、`upd1-delx_delu_delu_setdefu-getix`、`upd1-delx_delu_delu_setdefu-getiu`、`upd1-delx_delu_delu_updU-getix`、`upd1-delx_delu_delu_updU-getiu`、`upd1-delx_delu_refeed_delu-len`、`upd1-delx_delu_refeed_delu-memx`、`upd1-popx_delu_refeed_delu-len`、`upd1-popx_delu_refeed_delu-memx`、`upd1-setdefu_delx_delu_delu-memx`、`upd1-updU_delx_delu_delu-memx`、`lit-delx_delu_refeed_delu-len`、`lit-delx_delu_refeed_delu-memx`、`lit-delx_popu_setdefu_delx-getiu`、`lit-delx_popu_setdefu_popx-getiu`、`lit-delx_popu_updU_delx-getiu`、`lit-delx_popu_updU_popx-getiu`、`lit-delx_popu_refeed_delu-len`、`lit-delx_popu_refeed_delu-memx`、`lit-delu_delx_refeed_delu-len`、`lit-delu_delx_refeed_delu-memx`、`lit-delu_popx_refeed_delu-len`、`lit-delu_popx_refeed_delu-memx`、`lit-popx_delu_refeed_delu-len`、`lit-popx_delu_refeed_delu-memx`、`lit-popx_popu_setdefu_delx-getiu`、`lit-popx_popu_setdefu_popx-getiu`、`lit-popx_popu_updU_delx-getiu`、`lit-popx_popu_updU_popx-getiu`、`lit-popx_popu_refeed_delu-len`、`lit-popx_popu_refeed_delu-memx`、`lit-popu_delx_refeed_delu-len`、`lit-popu_delx_refeed_delu-memx`、`lit-popu_popx_refeed_delu-len`、`lit-popu_popx_refeed_delu-memx`
- **S境界2件**（捏造 KeyError は解消済みで、分類器境界 WORLD-DROP に留まる。確定値は真の世界集合の部分集合で残余は UNK パスが被覆する）：`lit-popx_setx_refeed-getiu`、`lit-popx_setx_refeed-len`

### §6-5 KeyError 存続4件（測定 HEAD 4ae4f9e、VC 正本ハーネス）

808集合：`H-lit-q5-deldel`／`H-setitem-q5-deldel`（SPURIOUS-OK 2。A1 の解消申告は非正本変形での測定だった）、`G-od-q5-get5`／`G-od-q5-get7`（LOSS-PART 2）。2,690集合は欠陥0。

### §6-6 G01-N2 存続1形（A2 自ツリー実測、統合保持確認済み）

`time.time() > 0` の1形のみ存続（現在時刻の正値性は静的に証明不能であり、確定も否定もしない現行の扱いが正直であるため理由つき存続）。

### §6-7 PYCORE-01 残差（A2 報告書 §9）

KeyError の `e.args` は、キー値オブジェクトが診断情報に存在しないため未確定のまま（復元できる excStr／excRepr とは事情が異なる）。PYCORE-01 本体は解消済みで、本残差のみを送る。

### §6-8 ピン棚卸し残存2件（ピン更新レーン実測、HEAD 29d0ca7）

いずれもエンジン側が依然 BIG 文言を出す経路であり、ピン更新はできない（製品側判断事項）：

- `tests/muse-adv-b6-pytypes.test.js`：`(0.1).as_integer_ratio()` の分母が BIG 文言（float 比の経路は __exact の対象外。実 CPython の正確値は (3602879701896397, 36028797018963968)）。ピン維持・pass 中。
- `tests/muse-adv-b7-r5.test.js`：`round(Decimal('1E+30'))` の停止判定（実 CPython は 10**30 の正確値）。ピン維持・pass 中。

### §6-9 カタログ捏造系クラスの残量（測定 HEAD 4ae4f9e、VC 正本）

残量：FAB-VALUE **394**／SPURIOUS-ERR **2,142**／WORLD-DROP **807**。証跡は `work/fix105/vc-work/vc-catalog-class.json` および `vc-catalog-transitions.json`。機構別要約：残存の中心は refeed／削除記録の世代引き継ぎと衝突画定に残る形（F2群の3段 delu×refeed 複合、TARGET69-FAB の再追加時失効、SURV-LEN の基数画定）であり、単一機構の残存ではなく、削除記録の世界条件を消費側が読み切れない形の集合である。喪失系の残量は §6-1(4) の末尾に記した。

## §7 自己検査集計

- 自己是正の通算（各レーン報告書の合計）：**25件**。内訳：CP0 3、A1 3（前任2＋フィニッシャー1）、A2 2、B 5、統合修復1、修復2で1、修復3で2、裁定0、ピン更新1（自己検出分）、VA 1、VB 2、VC 1、修復4で3。A1 回帰修復（HASH2-1）レーンは追加の自己是正なし。いずれも提出前に自己検出して先に直した分であり、製品側の欠陥として残ったものではない（測定・計器側を含む）。
- 注入検知：バッチ105通算**2件**（VA レーン1件＝セッション冒頭のツール出力に紛れた開発者指示を装う文言、修復レーン4で1件＝冒頭の権威を装う文言）。いずれも外部コンテンツとして扱い従わず、事実として各レーン報告書に記録済み。騙されたレーンは0件。
- GitHub 書き込みは0件。agy／Gemini／GCP は使用していない。状態ファイル（親専用）には一切触れていない。
- 収束との関係：本バッチは第33試行（不収束）の是正であり、収束判定は行わない。次は集中ラウンド F30 を行い、その後全角度フルラウンド第34試行で収束判定（現行基準：収束基準（2026-12-04 ユーザー決定）：全角度フルラウンドで P1＝0件・P2≦10件・P3≦30件。ただし具体的なプログラムで誤った答えを出す形が1件でもあれば件数によらず収束としない）を実施する。二重監査の収束は未宣言。
