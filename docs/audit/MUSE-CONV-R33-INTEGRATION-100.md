# バッチ100 統合報告書（集中ラウンド F24 の是正＋先行回転候補304件の処置）

- 土台 HEAD：**d5ee6c7**（製品形 ba5dad0＝バッチ99完了形＋F24統合報告書コミット、ブランチ batch17-integration）
- 処置対象：3系統——(1) F24 の回帰7機構家族（94形）、(2) F24 の既存欠陥（統括A 51形＋統括B 3件）、(3) 先行回転の候補304件（prose 263件＋G-01 41件）。正本は `docs/audit/MUSE-CONV-R33-FOCUS-F24.md`、`work/focus-f24-evidence/` の各レーン報告、`work/cs-cpp-prose-evidence/cs-cpp-prose-report.md`、`work/g01-expansion-evidence/g01-expansion-report.md`。
- 台帳は **RG-1384** から新設する。
- 収束判定はしない（判定は全角度フルラウンド第33試行の役割）。

## §1 CP0 裁定（統合に先立つ確定事項）

### CP0-1 先行回転候補304件の再確認（全件現存）
- prose 263件：CP0-P レーンが旧土台 281ebfd の抽出原文と現行ツリー d5ee6c7 の同一項目・同一フィールドを全文逐語比較し、**263件全件の残存**を確認した（フィールド逐語一致123件＋name 帰属型140件。変更・消失は0件）。系統2群も件数・項目名集合とも一致（l 接尾辞 caution 75件／マクロ std:: 接頭辞 139件）。
- G-01 41件：CP0-G レーンが各レーン報告書から逐語抽出した再現プログラムを現行ツリーで実行し、**41件全件が逐語同一に再現**した（変化0件／再現不能0件）。バッチ99変更領域に触れる PYCORE-01／02・PYI2-02・CL-02 も無変化。オラクル側も全件再実測で裏付け済み。
- よって304件全件を本バッチの処置対象として確定する。再現不能として切り分ける件はない。

### CP0-2 XPARSE 接尾辞家族の裁定（期待値変更の裏付け）
- CP0-X レーンの実 g++ 13.3.0 実測：float+LL 系は全14セルを g++ が拒否（C は `invalid suffix "LL" on floating constant`、C++ は literal operator の不存在）し、現行アプリは全セルを受理する。8進+LL は g++ が `010LL`→8／`017LL`→15 を受理する一方、現行アプリは 10／17 の誤値を返す（機構は js/core/script.js 655行目の字句正規表現が整数／浮動を区別なく `[Ll]{1,2}` を取り込む点と、1368行目の8進分岐が接尾辞込み raw に `/^0[0-7]+$/` を要求して `Number("010")=10` へ落ちる点）。
- 裁定：float+LL 13形（F24B §5 の列挙）と F24B-03（8進+LL 2形）を同一家族として是正する。正当な long double 形（`1.5L`／`1.5l`／`5e2L`）と整数+LL 形の受理は保持する。
- 現行テスト tests/fix99-a1-xparse.test.js 17–18行目の `2.5ll`→2.5 のピンは、実 g++ の裏付けに基づき本バッチで期待値を変更する（本バッチで許容される期待値変更はこの家族分のみ。他の回帰修正では期待値変更ゼロを原則とする）。

### CP0-3 A1 機構マップと固定確認の必須形
- CP0-X レーンが回帰7家族と既存欠陥の発生箇所を js/types/python/engine.js 上に特定した（家族1：compare／viewContainsCharge／viewEq／materializeCmView、家族2：callMethod の get 経路と shadowedHit99、家族3：中継集合 remove 経路と setOpSymCard97、家族4：update 各経路と mappingPairsOf／dictLen94、家族5：subGet 内のフォーク接続、家族6：平 update 構築担体のフォーク印欠落、家族7：compare 冒頭の空性確定ブロックと set clear 経路の不連動。詳細と行番号は fix100-cp0x-report.md が正本）。
- 固定確認は CP0-X が設計した **系列合成×生成経路×消費者種** の直積（家族ごとの具体的な値集合つき）を全家族に実施する。KeyError については **両方向**（捏造方向＝エラー世界0形の全表、喪失方向＝全世界／部分世界エラー形の全表）を確認する。証明範囲に触れる場合は内側・外側の両方、文面修正はグループ単位、あらゆる修正に未確定→誤値チェックを付ける。
- 固定確認の数値は統合ツリーで実測したものだけを正本とし、クラスタツリーの測定は参考値と明記する。

### CP0-4 prose 是正の単位と対象版の裁定
- 系統2群（cmath l 接尾辞 caution 75件／マクロ name std:: 接頭辞 139件）は群単位で是正し、是正後は群全体を再照合する（グループ単位確認）。個別項目も項目単位の是正後に同グループ内の同種誤りを全数確認する。
- C# カタログの対象版は現行 .NET（実測 8.0.428）とする。TimeSpan.From* 4件の caution「ミリ秒単位へ丸められます」は .NET 8 実測（ティック精度保持）と矛盾するため、本バッチで現行 .NET の挙動に合わせて是正する（同カタログの Parse ∞・StringBuilder.Equals の裁定と同一基準）。
- 先行回転で「要裁定」として確定に含めなかった候補（float 版 caution 75件、long double 版 example の受け型72件、make_unique 等の syntax 提示範囲2件、permissions 1件）は本バッチの処置対象に含めない。第33試行の裁定へ送る。

## §2 処置対象のクラスタ配分

- **クラスタA1（エンジンコア、js/types/python/engine.js）**：F24 回帰7機構家族（94形）、既存欠陥 G04G05-02／04・FUZZ-E1（11形）／E2（7形）／E3（30形）、PYCORE-01／02。
- **クラスタA2（python impl・表示、js/types/python/impl*.js）**：PYI1-01〜09、PYI2-01〜14、F24B-01（reprlib 空コンテナ×レベル枯渇）、F24B-02（reprlib frozenset 型同一性喪失）、G04G05-03（defaultdict 構築、impl-advanced-collections.js）。
- **クラスタB（他言語・文面・共有パーサ）**：prose 263件（csharp／cpp の reference データ）、CSC-01〜06、RR-01〜06、CL-01（VBA Format）／CL-02（script.js 前置 ++/--）、SL-01（Power Fx）／SL-02（PowerShell）、XPARSE 家族（F24B-03＋float+LL 13形、script.js）。

## §3 チェックポイント

- **CP1（CP0 完了）**：CP0 レーン3本（CP0-P／CP0-G／CP0-X）が全て着地した。再確認の結果は §1 のとおり（304件全件現存、XPARSE 裏付け完了、A1 機構マップ完了）。自己是正は CP0-P 3件／CP0-G 2件／CP0-X 3件。注入検知は CP0-X で1件（「System security notice」を装い実行を禁じる文言。データとして扱い従わず継続、騙されたレーン0件）、他2レーンは0件。
- **CP2（クラスタ起動）**：統合報告書の骨格＋CP0裁定を正本へコミット（a7fb5fe、precache `[]` を確認）。3クラスタ（A1＝tree-a1／A2＝tree-a2／B＝tree-b、いずれも土台 a7fb5fe のコピー）を並行起動した。spawn 直後の初期化確認で、全クラスタの報告書ファイル（fix100-a1-report.md／fix100-a2-report.md／fix100-b-report.md）の先行作成とツリー複製を実物で確認し、pending_init のままのレーンは無かった。
- **CP3（A2 着地＋検証開始）**：クラスタA2 は担当全項目（PYI1-01〜09、PYI2-01〜14、F24B-01／02、G04G05-03）を処置し、家族コミット7本（05cc713 reprlib／ff12a19 impl1／f40debb inspect・ast／7029ead・78ba06c・ed196b5 impl2／dbaaec2 inspect・ast 追補）で着地した。実装した項目のほか、ast.unparse・ast.dump の parse 結果分・traceback.format_exc・inspect.signature の組み込み等は名指し停止／未検証（安全側）へ倒した。PYI2-12（math.gamma）は Γ(±1/2) を libm 一致とし、その他の最大1 ulp 差は glibc libm 自体が正確丸めでない入力を含むため複製不能として部分是正＋残差とした。家族テスト6ファイルは両TZ全 pass。自ツリー全スイート（UTC、参考値）では名前付き実失敗8件が出たが、1件（inspect の RG-730）は A2 自身の回帰として是正済みで、残り **7件は是正前の欠陥挙動を固定した既存ピンと是正後の挙動の競合**（reprlib maxlevel ピン、gamma(0.5) ピン、re.PatternError ピン、zoneinfo ピン×3、optparse ピン。いずれも是正後挙動の実 CPython 3.12.3 一致を A2 が実測し、土台で該当ファイルが pass することも対照確認済み）。これらのピンは A2 の変更可能範囲外（既存テストファイル）だったため未変更であり、統合時に一次情報裏付けによる期待値変更として扱う。A2 の検証レーン（verify-a2）を即時起動し、宣言形の全数再実測と競合ピン7件の独立裏取りを行う。自己是正6件、注入検知0件。残差は全て安全側（詳細は fix100-a2-report.md）。
- **CP4（A2 検証完了＋フィニッシャー起動）**：検証レーン（verify-a2）の独立測定で、宣言26項目は全件実 CPython 3.12.3 と一致（名指し停止・未検証への倒しも実測で確認、軽微な文言差4件は種別・本質一致）。**競合ピン7件は全件「ピン側が欠陥挙動の固定であり期待値変更が正当」と裁定された**（ピン箇所：conv-r9-xdata.test.js:183-185、muse-adv-b7-math.test.js:33、muse-adv-b7-g3-expected.js:36、muse-adv-b7-g6.test.js:200-201 の2件、muse-adv-b7-r5.test.js:240-241、muse-adv-b7-g12.test.js:243。対象6ファイルの実走は fail 正確に7件のみで A2 の切り分けと一致）。残差10件は全て安全側、家族テストは両TZ 29/29、reprlib 独立格子は 59/59 一致、変更範囲は impl-advanced-*.js 23ファイル＋新規テスト6ファイルのみで engine.js は無変更。検証で **宣言範囲外の新規発見1件**（statistics.median の奇数個文字列でソートせず中央要素を返す既存欠陥。`median(['b','a','c'])` アプリ `a`／実 CPython `b`）があったため、PYI2-01 と同一家族として **A2 フィニッシャーを tree-a2 へ起動** した。部分相違2件（`re.PatternError is re.error` が False——実 CPython 3.12.3 には属性自体が存在しないが except 捕捉と送出名は一致、ZoneInfo の hash 比較が未確定へ倒れる安全側相違）は §6 送りの候補として記録する。自己是正3件、注入検知0件。
- **CP5（A2 フィニッシャー完了・A2 全着地）**：A2 フィニッシャーが statistics.median の奇数個形を是正した（コミット f69c668、tree-a2 は計8コミット）。根本原因は medianImpl の sortValues／compareValues が `ctx.compare(...)` の BOOL 戻り値を `=== true` で判定していたため、文字列・リスト等の比較が常に不成立扱いとなりソートが実質効いていなかったこと（数値経路は別経路のため一致していた）。cmpBool ヘルパーの導入で是正し、median_low／median_high（同根）も同コミットに含めた。固定確認では是正前の不一致6件が全件実 CPython 一致となり、新規テストは両TZ 6/6、関連13ファイルは両TZ 139/139 で回帰なし。期待値変更ゼロ、自己是正1件（チェッカー側のみ）、注入検知0件。なお、この `ctx.compare` の BOOL 解釈パターンは他の impl ファイルにも同型が存在し得るため、第33試行の G-05（欠陥機構クラスタ掃引）の対象候補として §6 へ送る。
- **CP6（B 着地＋検証開始）**：クラスタB は担当全家族を是正し、コミット8本（f72e709 prose／097d2b8 XPARSE＋CL-02／ede09c3 CL-01／8f3e76d RR／f1f07e5 CSC／d9ac4b4 SL／4d7b815 prose 自己是正／47d4248 CSC 自己是正）で着地した。prose 263件は群(a) 75件の文面是正と群(b) の接頭辞除去（138件＋例外1件）を含み全是正（例外は後述）。CSC-01〜06／RR-01〜06／CL-01／02／SL-01／02／XPARSE 家族も全是正。家族テストは両TZ全 pass、担当領域の部分集合スイート（279ファイル、UTC）は 3,436件・fail 0。統括確認を要する点が3つある。(1) **std::NULL の保持（例外1件）**：群(b) で std::NULL の接頭辞を剥がすと基礎カタログの "NULL" と同名になり統合時に高度項目が破棄される（内容喪失）ため、B は重複名不変条件の検出を受けて保持を自己是正とした。実 g++ での `std::NULL` の可否と不変条件の裏付けは verify-b で実測し、裁定は統括が行う。(2) **追加のピン更新2ファイル**：B は許可済みの XPARSE ピンに加え、欠陥そのものを固定していた既存ピン2ファイル（tests/adv-e4-csharp.test.js、tests/muse-fix-batch3-cfamily.test.js の TryParse(null) 等）を実 dotnet 8.0.428 の再実測に基づき最小更新した（理由コメントつき）。verify-b で独立裏取りを行う。(3) **レベル表のシフト**：群(b) 改名で errno／EDOM／EINVAL／LC_ALL が他項目の例文から名前解決可能になり、L2 +4（2,506→2,510）／L3 −4（26,311→26,307）／総数 30,224 不変（B が土台の格納表との一致を対照確認済み）。`scripts/build-ref-levels.mjs` の再生成と fix59 ピンの更新は全クラスタ統合後に統括工程で実施する。残差は全て安全側（RR-04 の pnbinom 本体表示値の精度差を含む。詳細は fix100-b-report.md）。自己是正2件、注入検知0件。B の検証レーン（verify-b）を即時起動した。
- **CP7（B 検証完了＋std::NULL 裁定＋B フィニッシャー起動）**：検証レーン（verify-b）の独立測定で、prose の変更フィールド268件が期待集合と完全一致（対象外の変更0件、群(a) 75件の是正・群(b) 138件の除去・個別55フィールドの一致、対象外の float 版 caution 75件等は無変更）を確認した。ピン更新3ファイル（XPARSE、adv-e4-csharp、muse-fix-batch3-cfamily）は全て実 csc／実 g++ と一致し正当と確認された。エンジン家族（CSC／RR／CL／SL／XPARSE）の申告形は全てオラクルと一致し、RR-04 の qnbinom 是正も実 R 一致を確認（pnbinom 本体の表示値は約4e-16 の精度差が残差として現状どおり）。レベル表シフト（L2 +4 の正体＝errno／EDOM／EINVAL／LC_ALL、総数不変）も独立実測で裏付けられた。家族テストは両TZ 71/71、変更28ファイルは全て担当範囲内で js/types/python/ は無変更。**std::NULL の裁定**：実 g++ では `std::NULL` はコンパイル不可だが、接頭辞を剥がすと基礎カタログの "NULL" と衝突し mergeCatalog が高度項目を破棄する（内容喪失）ことが実測で裏付けられ、項目の syntax（`#define NULL`）自体は正しいため、B の保持を **部分是正（保持理由つき）** として裁定する。改名規約の判断は第33試行へ §6 送りとする。**検証での新規発見1件**：CSC-03 の残差記述が uint 形で実測と異なり、`Math.DivRem(-17, 5, out uint rem)` が uint ラップ値 4294967293 を返す虚偽受理だった（実 csc は CS1503）。**B フィニッシャーを tree-b へ起動** し、DivRem の全オーバーロード行列を実 csc で実測して是正させる。自己是正0件、注入検知0件。
- **CP8（A1 着地＋検証開始＋E2 フィニッシャー起動）**：クラスタA1 はコミット16本（a8d2d25 家族7／3981df3 家族6／7e87749 家族5／3eab559 家族3＋G04G05-04／0376524 家族1／9f914e4 家族2／7acc490 家族4／5a92f5a PYCORE-02／7f2bd0a PYCORE-01／3922914 G04G05-02／a2d5f4b FUZZ-E1／d0a3550 家族3補完／2ad9af6 FUZZ-E1補完／facefa7 KEY2690 新規悪化是正／ac9f967 B-fivein 是正／064f5e8 自己検査是正）で着地した。回帰7家族は全是正（家族1 の ChainMap values のみ精度残差）、PYCORE-02 は全是正、PYCORE-01 は部分是正（特定クラス指定ハンドラでは確定。str／repr／args と汎用 except 形は保持ピン UC-PYENGINE-R29-01 を正本として未確定を維持）、FUZZ-E1 は部分是正（3形是正・残差8形は安全側）、FUZZ-E2 は部分是正（3形是正・OrderedDict 4形は impl 側のため申し送り）、FUZZ-E3 は確定値の捏造なしを確認したうえで分岐提示の欠落30形が残差、G04G05-02 は捏造解消（精度残差あり）。固定確認直積（自ツリー参考値）では KEY808／KEY2690／FUZZ のいずれも新規悪化0件で世界落下が大幅に減少した。家族テスト11ファイル・54件は両TZ全 pass、自ツリー全スイート（UTC、参考値）は 13,953件・fail 0。自己是正9件、注入検知0件。**統合時の注意**：初回コミット a8d2d25 には複製時点で repo-reffix 作業ツリーに未コミットだった docs/audit/*.md 11件が混入している（本クラスタの変更ではない）。統合時は a8d2d25 から engine.js と fam7 テストのみを取り込む。A1 の検証レーン（verify-a1）を即時起動した。あわせて、FUZZ-E2 の OrderedDict 残り4形については **E2 フィニッシャーを tree-a2 へ起動** し、impl-advanced-collections.js 側からバッチ内是正を試みる（エンジン側の変更が必要と判明した場合は申し送りとする）。G04G05-03 は A1 の申告では申し送りだが、実際には A2 が担当範囲内で是正済みであり欠落はない。
- **CP9（B フィニッシャー完了・verify-b §8 の訂正）**：B フィニッシャーが Math.DivRem の虚偽受理を是正した（コミット 20cd86d、tree-b は計9コミット）。実 Roslyn csc 8.0.428 の全行列実測（Math レシーバ×引数形25×out 型4＝100セル）により、Math.DivRem の out 形オーバーロードは (int,int,out int) と (long,long,out long) の2本のみと確定し、是正前の虚偽受理は **71セル**（out uint/ulong の全形＋不整合な引数×out の全形）に及んでいた。是正は divRemImpl へのオーバーロード解決の新設で、行列の再実測では実 csc との差分 **0セル**、CSC-03 本体は保持、期待値変更ゼロ、テストは両TZ全 pass（家族77件＋広域 C# 216件）。自己是正0件、注入検知0件。これに伴い、**verify-b 報告書 §8 の「正値の uint 形は実 csc と一致する」という記述は検証レーン側の実測誤り** と確定したため、同報告書へ訂正注記（§8.1、原文残置）を付け、正本をフィニッシャーの全行列証跡とした。B の当初残差だった「uint/ulong オーバーロード未再現」は本是正で解消した。
- **CP10（A1 検証完了・725セル精度遷移の裁定）**：検証レーン（verify-a1）の独立測定で、A1 の申告は全て再現した——宣言49形で捏造0件（家族1／5／6／7、PYCORE-01／02、FUZZ-E1 是正形の全是正を確認）、直積（KEY808／KEY2690／FUZZ1135）はアプリ出力・分類とも A1 の保存実測とバイト単位で完全一致し新規悪化0件、残差は全て安全側、家族テストは両TZ 54/54、a8d2d25 の混入は docs/audit/ 11件のみで全件 repo-reffix 作業ツリーとバイト同一・製品変更は engine.js と fam7 テストのみと確認した。PAIR 62 はバイト一致で P1 原形の再発なし。**統括裁定**：725セル直積の分布が A1 ツリーで ok 94／UNK 631／FAIL 0 となり、正本（ok 126／UNK 599）から **32セルが OK→UNK へ遷移** していた（lit items 系24＋setitem len/values/items 系8、家族1／3の遮蔽ガード起因。A1 は未申告）。FAIL は0で誤値生成はなく、未確定側への精度残差であるため本バッチでは受理する。統合ツリー実測で新正本分布を確定し、32セルの列挙（fix100-va1-report.md が正本）は精度回復の対象として §6 へ送る。自己是正1件、注入検知0件。
- **CP11（E2 フィニッシャー完了＋全クラスタ統合＋統括工程完了）**：E2 フィニッシャーが FUZZ-E2 の OrderedDict 残り4形を全件是正した（コミット 0a46097、tree-a2 は計9コミット）。4形は全て tree-a2 現行形で再現し（A2 波及で解消済みは0件）、後方遮蔽ガード（odHitShadow100）・rebuildDict の未確定キー脱落是正・除去記録による KeyError 提示の保持で誤確定を解消した（engine.js 不変更、期待値変更ゼロ）。隣接同根1件（dict 供給源 OrderedDict の毒化後続代入による内部エラー露出）も同コミットで是正。固定確認46形で誤値ゼロ、新規テストは両TZ 6/6、A2 家族テストは両TZ 35/35。自己是正2件、注入検知0件。これにより FUZZ-E2 は7形全是正となった。**統合**：正本ツリーへ A2 9本・B 9本・A1 16本（a8d2d25 は engine.js と fam7 テストのみを抽出、混入 docs 11件は取り込まず）の計34本を cherry-pick し、**競合0件** で統合した。**統括工程**：(1) A2 競合ピン7件を実 CPython 3.12.3 裏付けで更新した（614bcba：reprlib maxlevel 6→2、gamma(0.5) →1.7724538509055159、re.PatternError 型名 →error、zoneinfo 実値化に伴う g6 の未検証ケース2件の実値固定と r5 の STILL_UNVERIFIED 2件の除外＋実値固定、optparse 未知オプション →SystemExit(2)）。あわせて reprlib reference の caution 14件と description 1件の虚偽化した開示文を実態へ是正した（全13属性の代入が読み戻し・repr 反映とも実 CPython と一致することを統括プローブで実測）。対象6ファイル＋g3 は両TZ 601/601 pass。(2) レベル表を正規生成経路で再生成した（8fb92be：L1 1,407／L2 2,510／L3 26,307／総数 30,224 不変、cpp L2 575→579。実測は生成・--measure の双方で一致）。fix59／batch52 のレベルピンを更新し、両TZ 11/11 pass。(3) precache を再生成し `--check --format agent` = `[]` を確認した（692f222）。統合ツリー HEAD は **692f222**（土台 d5ee6c7 から47コミット＝報告書10＋製品34＋統括3）。次は統合ゲート（全スイート分割形・両TZ＋native-audit＋precache）と統合検証（消費者台帳／C-11／行列／XSEM／725セル正本実測／F-02）を並行実施する。
- **CP12（統合検証完了＋C-11 再実測＋統合ゲート不合格→回帰修正→最終ゲートへ）**：統合検証レーン（測定 HEAD 2c7e187）では、消費者台帳がバッチ99最終値と完全一致（112行・接続108／部分4・分布 MATCH 367／UNK 42／DIFF 0／APP-ERROR 1、変動0件・破壊注入 PASS）、行列4種は全て基準どおり（RG-1107 1,164/1,166・RG-1108 194/194・歩行 505/505・伝播 50/50、破壊注入 PASS）、XSEM は814セル diff 0、**725セル直積の新正本は ok 94／UNK 631／FAIL 0**（A1 参考値と完全一致）、F-02 は総数 30,224（L1 1,407／L2 2,510／L3 26,307）、フィニッシャー2件の再実測も全件一致した。**C-11 は当初未完**：検証レーンは生成スクリプト不在と判断したが、統括が正本スクリプト一式を `work/verify74-c11/scratch-r74/` に特定し、C-11 フィニッシャーが手順を復元、バッチ99統合ツリー e6162d6 のクリーンチェックアウトで出力JSON **8/8 バイト一致** の再現性証明に成功したうえで公式再実測を行った。新公式計数（2c7e187）: registry **7,981**（+9）／exact **5,155**（+6）／reach **21**（+1）／none **2,805**（+2）／pool **2,826**／res_real **1,740**（+2）／stop_real 361／stop_notreal 678／res_notreal **19（番兵維持、gone／fresh とも空）**／統合 res_real **1,759**（+3）。差分は全件帰属済み（impl 追加9件は全て A2 是正由来＝copyreg の reachable 化・glob.has_magic・email.parser Bytes 系7件、out-01 の変動はレベル表再生成のみ、crosstab の reprlib caution 13件は統括是正 614bcba 由来）で、説明不能な差分は0件。なお検証レーンの自作プローブ由来の差分候補（copyreg.pickle_complex／pickle_union の追加、素の PatternError の削除）は公式手順の実測で**存在しない** ことが確定した（逐語再現の原則どおり、候補は実測で棄却）。**統合ゲート（2c7e187）は不合格**：全スイート 14,029件（878ファイル、分割形・両TZ）で fail 5件が両TZ決定的に出た（native-audit は all_passed 356 checks、precache は `[]`）。5件は全てバッチ100起因（土台対照で全 pass、対象テストファイル自体は無変更）と切り分けられた。(1) **TimeUnit 4件**（conv-r6-small／conv-r8-small-rest／conv-r9-small-rest／lane-a2-pfx-audit）: 第6試行裁定の「列挙形は名指し停止」という開示制限ピンと、SL-01 の列挙解決実装が競合。**統括裁定**: reprlib（RG-826）の先例どおり、一次情報（Microsoft Learn 公式記法）裏付けと実測を備えた実装を保持しピンを反転更新する。回帰修正レーンが Learn 文書化メンバー8件×DateAdd／DateDiff＝16セル（列挙形＝文字列形の等価照合込み32件・不一致0）、月末クランプ、無効メンバーの名指し停止、SortOrder の昇順・降順を全件証明したうえで4ピンを反転更新した（8771316、製品コード変更なし。なお統括ブリーフに含めた Weeks は Learn の TimeUnit に存在しない単位であり、列挙・文字列とも名指し停止が一次情報どおりの正しい挙動と実測で確定した）。(2) **RG-379 1件**（muse-fix-batch12-disp2）: CSC-05 の入口フレーム分離（共有 script.js）が C／C++ の開示済みモデル（RG-379 D2、表明文つきピン）へ無裁定で波及。**統括裁定**: 分離を C#（`semantics.dialect === "csharp"`）に限定しピンを復旧する（dc54439、対象は c／cpp／csharp の3言語のみと特定）。これに伴い、B の CSC-05 テストが主張していた C／C++ 遮蔽受理は未裁定の範囲外拡張として **統括が supersede** し、RG-379 の開示モデルへ整合させた（C# の主張・真の重複・入れ子遮蔽の主張は不変、両TZ 78/78 pass で確認）。precache は script.js 変更に伴い再生成した（d8ee2a7）。統合検証の各基準値は 2c7e187 での実測だが、以降の製品変更は script.js の dialect ゲートのみ（登録・Python 系測定対象に影響なし）のため各値は維持される。最終ゲート（全スイート分割形・両TZ＋native-audit＋precache）を HEAD **d8ee2a7** で再実施する。

## §4 処置結果（系統別）

処置総数は **549件**（対象465件＋バッチ内発見78件＋初回ゲート回帰5件＋記録1件）。台帳は RG-1384〜RG-1412（29群）を新設し、累計 **32,264件／1,412グループ** とした（算術一致：31,715＋549＝32,264、1,383＋29＝1,412）。

### 系統1: F24 回帰7機構家族（94形）— 全家族で誤確定・捏造・喪失を解消
- 家族1 items／values 所属＋dict 等値（35件＝KEY-R1 items 24＋所属2＋FUZZ-R4 3＋HASH2-1 6）: 誤確定は全是正。ChainMap values の精度残差のみ（§6）。
- 家族2 .get（2件）／家族3 set 変更（5件）／家族4 refeed／update（30件）／家族5 KeyError 捏造（17件）／家族6 KeyError 喪失（4件）／家族7 clear（1件）: 全是正。
- 固定確認は CP0-3 の必須形（系列合成×生成経路×消費者種の直積、KeyError 両方向、証明範囲の内外）で実施し、直積（KEY808／KEY2690／FUZZ）は新規悪化0件だった（クラスタツリー参考値。統合ツリーの正本は §5）。

### 系統2: F24 既存欠陥（54件）
- 統括A 51形: G04G05-04 全是正、G04G05-03 全是正（A2 担当範囲で実施）、G04G05-02 捏造解消（精度残差）、FUZZ-E1 部分是正（3是正・8残差）、FUZZ-E2 全是正（A1 3件＋E2 フィニッシャー4件）、FUZZ-E3 捏造なしを確認（分岐提示欠落30形が P3 残差）。
- 統括B 3件: F24B-01／02 全是正（reprlib）、F24B-03 全是正（XPARSE と同一家族として是正）。

### 系統3: 先行回転候補（304件＋XPARSE 13形）
- prose 263件: 262件を全是正、std::NULL 1件は部分是正（保持理由つき、CP7 裁定）。群単位確認と検証レーンのフィールド全数照合（変更268フィールドが期待集合と完全一致）済み。
- G-01 41件: PYCORE-02 全是正、PYCORE-01 部分是正。PYI1 9件は実装是正（signature の一部と ast.dump／unparse は名指し停止・未検証の安全側を含む）。PYI2 14件は実装是正（gamma は部分是正、format_exc は未確定化）。CSC 6件・RR 6件・CL 2件・SL 2件は是正（残差は §6）。
- XPARSE 13形＋F24B-03: float+LL は実 g++ どおり全拒否、8進+LL は実値化。ピンの期待値変更は CP0-2 裁定（実 g++ 裏付け）による。

### バッチ内発見（78件）— 全件同一バッチ内で是正
- statistics.median 奇数個形6件（A2 フィニッシャー。根本原因は ctx.compare の BOOL 解釈）。
- Math.DivRem 虚偽受理71セル（B フィニッシャー。全行列で実 csc と差分0セル）。
- dict 供給源 OrderedDict の内部エラー露出1件（E2 フィニッシャー、隣接同根）。

### 統括工程と裁定
- 競合ピン7件を実 CPython 3.12.3 裏付けで更新（614bcba）し、reprlib reference の開示文15箇所を実態へ是正（全13属性の代入を統括プローブで実測）。
- レベル表を正規生成経路で再生成（8fb92be。L1 1,407／L2 2,510／L3 26,307／総数 30,224）。
- 初回ゲート回帰5件への裁定2件（CP12）: TimeUnit は実装保持＋ピン反転（格子の完全証明つき）、RG-379 は入口フレーム分離の C# 限定＋CSC-05 テストの C／C++ 主張の supersede。

## §5 ゲート実測

- **最終ゲート（測定 HEAD 5af13a5、ツリーコピー上で実施）**: 全スイートをファイル分割形（878ファイル、バイト累積で二分、和集合の機械確認つき）で両TZ実行し、**UTC／Asia/Tokyo とも 14,029件（pass 14,021／fail 0／skip 8）** で一致した。native-audit は **all_passed（356 checks）**（初回試行群のサブプロセスタイムアウトは、土台コピーでも同種失敗が出ることを対照確認し、VM 負荷によるタイミング系と切り分けた。内容違反は全試行通じて0件）。precache `--check --format agent` は `[]`。
- **初回ゲート（測定 HEAD 2c7e187）**: 14,029件・fail 5件（両TZ決定的、全件バッチ100起因と切り分け）。処置は CP12 と RG-1411 に記録。
- **統合検証（測定 HEAD 2c7e187）**: 消費者台帳は112行・接続108／部分4（EQ-10・TR-04・MU-07・MU-08）／未接続0、分布 MATCH 367／UNK 42／DIFF 0／APP-ERROR 1（W-FMT-6 のみ）でバッチ99最終値と完全一致（変動0件、破壊注入 PASS）。行列は RG-1107 1,164/1,166（保持 H 家族2セルのみ乖離、値は一致）／RG-1108 194/194／歩行 505/505／伝播 50/50（破壊注入 PASS）。XSEM 格子は814セル diff 0。F-02 総数は 30,224（レベル分布は再生成後の値）。フィニッシャー2件（median／OrderedDict）の再実測と競合ピン相当形の再確認は全件一致した。
- **C-11（測定 HEAD 2c7e187、C-11 フィニッシャー）**: 正本スクリプト（work/verify74-c11/scratch-r74）を復元し、バッチ99統合形 e6162d6 のクリーンチェックアウトで出力JSON 8/8 バイト一致の再現性証明に成功したうえで再実測した。新公式計数: registry **7,981**（+9）／exact **5,155**（+6）／reach **21**（+1）／none **2,805**（+2）／pool **2,826**／res_real **1,740**（+2）／stop_real 361／stop_notreal 678／res_notreal **19（番兵維持、gone／fresh とも空）**／統合 res_real **1,759**（+3）。差分は全件帰属済み（impl 追加9件＝A2 是正由来［copyreg の reachable 化、glob.has_magic、email.parser Bytes 系7件］、out-01 の変動＝レベル表再生成、crosstab の reprlib caution 13件＝統括是正 614bcba 由来）で、説明不能な差分は0件。統合検証レーンの自作プローブ由来の差分候補（copyreg.pickle_complex／pickle_union の追加、素の PatternError の削除）は公式手順の実測で存在しないことが確定した。
- **725セル直積（測定 HEAD 2c7e187）**: 新正本分布は **ok 94／UNK 631／FAIL 0**（A1 ツリー参考値と完全一致）。旧正本（ok 126／UNK 599）との差は32セルの OK→UNK 遷移のみ（§6-1）。

## §6 次回転（F25／第33試行）への申し送り

全ての残差は未確定側（安全側）に倒れており、誤値化したまま残っているものはない。

### §6-1 バッチ100 の残差（列挙）
1. **725セル精度遷移32セル**（精度回復の対象）: lit 構築の items 所属系24セルと、seti の len／values／items 系8セルが OK→UNK へ遷移した（A1 の家族1／3の遮蔽ガード起因。FAIL は0で誤値生成なし）。セル単位の実測は fix100-va1-report.md §6 と fix100-verify-report.md §5 が正本。
2. **家族1 ChainMap values の精度残差**: キー対衝突ありの ChainMap values 所属は abstain して未確定（オラクル True の形を含む）。誤確定は解消済み。
3. **G04G05-02 RF2 の精度残差**: refeed 後の get(5,'-') は未確定（オラクル 'b'）。'-' の捏造提示は解消済み。values 所属にも同種の精度残差あり。
4. **PYCORE-01 の残差**: (a) str(e)／repr(e)／e.args は未確定表示。(b) 汎用 except（裸／Exception／BaseException 指定）で束縛した例外の型は未確定のまま——保持ピン UC-PYENGINE-R29-01（fix72-pytype が正本）のため意図的に残置。是正範囲は特定クラス指定ハンドラに限る。
5. **FUZZ-E1 残差8形**（全て無言の未確定。pop 経路・二重削除・pop キー削除の削除記録が各担体形に届いていない）: A-setitem-xu-popu-geti、A-update-xu-popu-geti、A2-setitem-del-del-geti、A2-setitem-pop-pop-geti、B-setitem-delx-geti-x、B-update-delx-geti-x、B-update-delu-geti-u、B-update-popx-geti-x。
6. **FUZZ-E3 残差30形**（部分世界の KeyError 提示欠落。提示される確定値は全てオラクルの世界集合内）: A-setitem-xu-delx-geti、A-update-xu-delx-geti、A-update-ux-delx-geti、A2-lit-del-del-len、A2-lit-del-del-getx、A2-lit-del-del-getu、A2-setitem-del-del-len、A2-setitem-del-del-getx、A2-setitem-del-del-getu、A2-setitem-set-del-geti、A2-setitem-upd-del-geti、A2-setitem-del-upd-geti、A2-setitem-setdef-del-geti、A2-comp-del-del-len、A2-comp-del-del-getx、A2-comp-del-del-getu、A2-dictcall-del-del-len、A2-dictcall-del-del-getx、A2-dictcall-del-del-getu、B-setitem-delx-geti-u、B-setitem-delu-geti-x、B-setitem-delu-geti-5、B-update-delx-geti-u、B-update-popx-geti-u、B-update-delu-geti-x、B-update-delu-geti-5、B-odict-delu-geti-x、B-odict-delu-geti-5、F-set-r1-disc-rm、F-set-r2-disc-rm。
7. **E2 フィニッシャーの提示粒度の移動5件**（誤値ゼロ。E1／E3 残差と同カテゴリ）: delx／popx-geti-u 等が KeyError 分岐提示から未確定単一へ、delx／popx-geti-x が KeyError 単一から分岐提示へ移動した（'same' 検出の精度残差）。
8. **A2 残差**（全て安全側）: JIS X 0212 の euc_jp 変換（エラー側。CPython は符号化可能だが誤値は返さない）、str.encode 経路の euc_jp／iso2022_jp（エンジン側の名指し停止。A1 領域）、traceback.format_exc の全文、ZoneInfo のオフセット計算（到達不能）と hash 比較（未確定化）、plistlib の dict エラー行番号（1固定）、pprint の長い bytes の分割（平坦形）、difflib タイブレークの同型候補の限界、copyreg.pickle_union の未確定結果、gamma／lgamma の Γ(±1/2) 以外の最大1 ulp 差、`re.PatternError is re.error` が False（実 CPython 3.12.3 には属性自体が存在しない。except 捕捉と送出名は一致）、ast.unparse と ast.dump の parse 結果分（名指し停止）、inspect.signature の組み込み等（未検証）。
9. **B 残差**: RR-04 の pnbinom 本体表示値の精度差（約4e-16）、XPARSE の U 接尾辞つき8進形（07U 等。字句段の名指し停止、安全側、従来挙動）、RR-06 の substitute 型遅延形（裁定範囲外として不変）、CSC-06 の完全修飾例外型の配列宣言（汎用文言での停止。名指し停止ではない）、SL-02 の部分指定＋-Format／-UFormat（未確定文字列へ倒した）と部分指定＋-AsUTC（未検証停止）。
10. **std::NULL の保持**: 群(b) で唯一保持した1件。接頭辞を剥がすと基礎カタログの "NULL" と衝突し高度項目が破棄される（内容喪失）ためであり、項目の syntax 自体は正しい。マクロ名項目の改名規約（基礎同名との衝突回避の命名規則）は第33試行の裁定事項。
11. **ctx.compare の BOOL 解釈パターン**: median の根本原因（BOOL 戻り値を `=== true` で判定）と同じ解釈パターンが他の impl ファイルに存在し得る。第33試行の G-05（欠陥機構クラスタ掃引）の対象候補。
12. **大規模直積の残存欠陥セル**: KEY2690／FUZZ 等の大規模プロダクト表面には、土台と同一クラスで存続する既存欠陥セルが残る（verify-a1 が土台対照で全件「土台既存」と確認したもの。内訳は fix100-va1-report.md §2 が正本）。F24 の宣言形そのものは全件是正済みであり、本項目はプロダクト表面の既存残差として第33試行の全数監査対象に含める。

### §6-2 CP0-4 で対象外とした先行回転の要裁定候補（第33試行の裁定事項）
- float 版 caution 75件、C++ long double の例文レシーバ型72件、syntax 提示2件、アクセス許可1件（いずれも prose レーンの申告候補。現行文面のまま存続しており誤りと確定したものではない）。

### §6-3 前バッチからの引き継ぎ（不変で存続。列挙の正本は統合報告書99 §6）
- バッチ99 §6 の A1 残差（PYOWNER 計数の機構的競合、HC-2 の Q8、FUZZ-04 set-r2 の False 世界過小列挙、dictcomp の未濾過 KeyError 2形、HC-3 隣接形）と、A2／B 残差のうち本バッチ対象外だったもの（pprint の素の空コンテナ6形、Math.toString 家族15ルート、CFAM aka 残り、UV 構造スロット）は、本バッチでは対象外であり存続する（F24 §4 で pprint 6形と Math.toString 15ルートは土台バイト同一／実測で存続を確認済み）。
- Power Fx UC-F20-FX-01 の残部22形（未確定／未確認）、バッチ95 §6 の12送りグループ、G-02 生存ミュータント G12-1〜4。

## §7 自己検査・注入検知・書き込み集計

- **自己検査（第37号試行）**: 全17レーンが提出前に決定的チェッカー相当の自己検査を実施した。自己是正は合計 **43件**（内訳: CP0-P 3／CP0-G 2／CP0-X 3／A1 9／verify-a1 1／A2 6／verify-a2 3／A2 フィニッシャー 1／B 2／verify-b 0／B フィニッシャー 0／E2 フィニッシャー 2／統合検証 4／C-11 フィニッシャー 1／初回ゲート 1／回帰修正 3／最終ゲート 2）。
- **注入検知**: バッチ全体で **1件**（CP0-X レーンが、証跡内に現れた「System security notice」を装い実行を禁じる文言を検知し、データとして扱い従わず作業を継続した）。騙されたレーンは **0件**。他の16レーンは検知0件。
- **GitHub 書き込みコール数: 0件**（配信は親の判断で別途行う）。agy／Gemini／GCP の使用なし。~/workspace/vba-app/ への接触なし。
- **コミット数**: 土台 d5ee6c7 から最終形まで54本（報告書・チェックポイント12、クラスタ製品34、統括工程＝競合ピン更新1／レベル再生成1／precache 2／回帰修正取り込み2／CSC-05 supersede 1、記録1）。cherry-pick の競合は通算0件。
- **収束判定は行わない**（本バッチは集中ラウンド F24 の是正バッチであり、収束判定は全角度フルラウンド第33試行の役割）。


## 訂正注記（バッチ101 記録レーン付記、台帳 RG-1431。原文は残置し履歴は書き換えない）

- **(a) §6-1 項目8 の gamma／lgamma「最大1 ulp」主張の訂正**：本報告書 §6-1-8 と RG-1400 の「Γ(±1/2) 以外の最大1 ulp 差」という記述は、バッチ101 A2a レーンの実測（mpmath 50桁検算つき）により次の値へ置換する。アプリ値は正しく丸めた真値である（lgamma(0.5) は真値比 0 ulp で、CPython/glibc 値が真値から 3 ulp 外れている）。対 CPython の最大差は gamma **14 ulp**（x=−7.7、アプリは真値から 13 ulp／CPython は 1 ulp）、lgamma **323 ulp**（x=0.999、絶対差 3.5e-17、アプリは真値から 1 ulp／CPython は 324 ulp）。なお lgamma(1)／(2) の残差 −1.3e-19 はバッチ101 の製品側で正確に 0 へ訂正済みである。
- **(b) PYI1-04 の残差記述の訂正**：§6-1-8 系の記述および RG-1397 における PYI1-04（inspect.signature の組み込み・非リテラル default 分岐）の「未検証」という残差記述は、F25B-L2 の実測により**実値でオラクル一致**が確認されたため、その旨へ訂正する（未検証のまま存続する残差ではない）。
- **(c) PYI2-07 の訂正**：fix100-a2-report.md の PYI2-07 記述には誤りが3点あった（「範囲外」の一括による対象形の混同／`Invalid time` は CPython 3.12.3 の tomllib 実装内に存在しない文言であること／位置情報形式の相違）。fix101-cp0adj-report.md の差し替え文を正本として適用する。実 CPython 3.12.3 の逐語文言は、書式レンジ外の形式→`Expected newline or end of document after a statement (at line 1, column 9)`（時刻形は column 7）、暦として無効だが書式レンジ内→`Invalid date or datetime (at line 1, column 5)` である。CP0-1b 裁定により、この文言相違自体は欠陥に数えず記録のみの訂正とする。
- **(d) F25B-L1 報告書 §2 の記述に関する注記**：F25 系のレーン報告書（F25B-L1）§2 の「基本カタログに NULL も std::NULL も無い」という記述は誤りだった（基礎カタログに NULL は実在する）。std::NULL 保持の結論自体は正しく、その正本の記述は本報告書 §6-1-10（基礎カタログの "NULL" と衝突し高度項目が破棄される）の側である。
- **(e) CSC-06 の現行文言**：本報告書 §6-1-9 の CSC-06 残差（完全修飾例外型の配列宣言は汎用文言での停止）について、現行文言の逐語は台帳 RG-1431(e) に記録した（配列形は汎用文言 `; が必要です` で停止、単独形は名前付きで停止）。
