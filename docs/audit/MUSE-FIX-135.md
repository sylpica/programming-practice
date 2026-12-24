# 修正バッチ135 報告書

- 起点 HEAD：d4e8687c（第50試行報告書確定時点）
- 測定 HEAD：7f2287ca（全レーン統合＋保持ピン付け替え＋precache 再生成済みの統合ツリー。全ての是正確認はこの統合ツリーで実施した（レーンE・レーンG が開始時・終了時の git status 不変を確認）。報告書確定コミット後の記録系再実行結果は §8 に追記する）
- 正本：第50試行報告書 `docs/audit/MUSE-CONV-R51-AUDIT-50.md`（確定集計 P1=0／P2=5項目・2,656ケース／P3=15項目・12,411ケース）、裁定の詳細は `work/conv-r51-evidence/adjud-report.md`、`docs/audit/MUSE-FIX-133.md`、`docs/audit/MUSE-RECORDS-134.md`
- 証跡：`~/workspace/programming-practice-audit/work/fix135/`（レーン報告書 a-report.md／b-report.md／c-report.md／d-report.md／e-report.md／g-report.md）

## §1 修正対象

1. **RG-1608（62件、P3）**：メンバー定数ソースの虚偽受理（宣言形・CLR別名源18＋キャスト形43＋System 宣言形プローブ1。全件実 csc REJECT：CS0221 31／CS0030 12／CS0266 11／CS0029 7／CS0031 1）。修正範囲はメンバー定数ソース×全目標型×宣言／代入／キャストの全列挙で切り分ける。
2. **decimal Context 属性家族（RG-1609 提案分、10件、P3）**：Python decimal の Context 属性（prec／Emin／Emax）代入で |値|≧2^53 が無言 no-op（範囲内＝読戻し誤値7＋範囲外＝ValueError 欠落3）。家族範囲の全列挙（属性種×値の大きさ×操作種）で範囲を確定してから是正する。
3. **U1（RG-1611 提案分、1件、P3）**：初期表示（vba）時と r への切替時に `js/types/vba/advanced-manifest.js`／`js/types/r/advanced-manifest.js` が404＋コンソールエラー（機能影響なし、advFailed 全種別0）。
4. **文言残存3形（RG-1610 提案分、3件、P3）**：初期化済み char 変数への TimeSpan÷TimeSpan 代入3形で、診断文言の変換元名指しが実 csc の 'double' でなく 'int' のまま残存（拒否方向・CS0266 番号は正しい）。

## §2 RG-1608 の全列挙と修正（62件全件解消・拡張列挙の虚偽受理135件も全件解消）

- **全列挙 3,350件**（レーンA）：メンバー定数72形（源型12種の MinValue／MaxValue：キーワード24形＋CLR別名24形＋System. 修飾24形＝バッチ133レーンA列挙の不足分を補ったもの）×目標15型×宣言／代入／キャスト3文脈＝3,240件＋変数対照40件＋リテラル境界対照70件。全件を実 Roslyn csc 8.0.428 で裏取りした。土台の虚偽受理は **135件**。
- **確定範囲**：RG-1608 の62件は FA 135件の部分集合として全件含まれる（非System形61件＝宣言・別名源18＋キャスト43、System. 修飾形74件＝宣言 bool／string 6＋キャスト68、のうち System 宣言プローブ1件が62件目）。System. 形はキーワード形と異なり変換元自体が認識されず全源型で素通りしていた同一機構のため、修正範囲に含めた。
- **機構**：(1) 宣言形——`constEval1585`／`typeOf1585` のメンバー定数分岐が変換元名をキーワード整数型名のみで照合していたため、CLR別名・System. 修飾形が定数として認識されず、`walkDiag1585` の宣言分岐が発火しなかった。(2) キャスト形——別名・System. 源は定数評価できず、bool／string 目標へのキャストと float／double 源のメンバー定数には静的診断が元々立たず、未確定素通りで受理されていた。
- **修正**：`js/core/c-family.js` にメンバー定数解決器 `memberConstSrc135`／`memberConstVal135` を新設し（キーワード形・CLR別名形・System. 修飾形をキーワード型名へ正規化）、`constEval1585`／`typeOf1585` のメンバー分岐と `walkDiag1585` の宣言分岐（別名・System. 形の整数メンバー定数→bool／string 宣言の CS0029 番号一致化）・キャスト分岐（bool／string 目標は CS0030、整数／char 目標は checked 文脈で範囲外なら CS0221、unchecked では不発）へ接続した。
- **修正確認（統合ツリーで per-case 再確認済み）**：全列挙の再測定で **FA 135→0**、MATCH-ACCEPT 1,367 不変、MATCH-REJECT-SAME 988→1,222、悪化0件。**RG-1608 の62件は全件 MATCH-REJECT-SAME** で、番号分布は per-case オラクル正本と完全一致（CS0221 31／CS0030 12／CS0266 11／CS0029 7／CS0031 1）。土台比の出力変化234件＝FA解消135件＋番号一致化99件（float／double 系キャストの未確認提示→CS0221 一致化、全件拒否方向のまま）。未確定→誤値0件。統合ツリー再測定（レーンE）でもレーンA最終とバイト同一で、レーンD変更との相互作用なし。
- **無波及**：fix131 列挙666件（RG-1600・RG-1594・RG-1531 HOLD の DIFF 104件）と csdiag 1,428件のアプリ出力は土台とバイト同一（レーンA・レーンE の両方で確認）。RG-1531 HOLD は無波及。
- **保持ピンの付け替え（統括裁定）**：`tests/fix133-csharp-rg1603.test.js` の保持面アサーション（代入文脈の明示キャスト `v = (bool)long.MaxValue;` の受理保持）が本是正と両立しなくなった。ピンを立てた前提はバッチ133時点の範囲除外（「明示キャストは対象外」）であり、本バッチの RG-1608 がキャスト形を対象化し実 csc も CS0030 で拒否するため前提は失効している。前提を確認のうえ、同アサーションを CS0030 拒否へ付け替えた（理由をテスト内コメントに明記）。統合ツリーで同テストは両TZ 3/3 pass。
- **残存（分離記録）**：FR 8件（System.Int32／Int64.MaxValue→uint／ulong の宣言・代入6件＝定数式変換の受理をアプリが CS0266 で拒否する既存表面＋リテラル境界対照2件）は修正前後とも不変で、本件のメンバー定数 FA とは別機構のため対象外とした（§7 で扱いを記す）。
- 回帰テスト：新規 `tests/fix135-csharp-rg1608.test.js`（5テスト、両TZ 全 pass）。

## §3 decimal Context 属性家族の全列挙と修正（確定範囲は179件へ拡大・全件解消）

- **全列挙 286件**（レーンB）：属性5種（prec／Emin／Emax＋対照 capitals／clamp）×値32種（0／1／−1／小値／2^53−1／2^53／2^53+1／10^16／10^17／9999999999999999／999999999999999999／10^18／2^61／2^64／2^63−1／2^63／−2^63／−2^63−1／負数側の鏡像 等）×操作種3形式（リテラル直接代入／変数経由／`**` 式経由）、全件で代入後に読戻し。全件を実 CPython 3.12.3 で裏取りした。土台の不一致は **179件**で、第50試行の確定10件は全件含まれる。
- **確定範囲**：範囲内＝読戻し誤値38件（prec 15／Emin 8／Emax 15）＋範囲外＝ValueError 欠落106件＋**ssize 外＝OverflowError 欠落35件**。列挙で新たに判明した規則：属性の整数変換は C ssize_t 経由であり、値が [−2^63, 2^63−1] の外では属性ごとの範囲検証より先に OverflowError `Python int too large to convert to C ssize_t` になる（全5属性共通、境界は符号両側で実測）。対照属性 capitals／clamp も同一機構の欠陥（38件）を持つことが確定したため、同一関数で分離不能なものとして合わせて是正した。
- **機構**：`js/types/python/impl-advanced-decimal.js` の `needInt` が `Number.isSafeInteger` 不成立で null を返し未確定化する設計だったが、属性代入の入口 `CX_CLASS.setattr` がその戻り値を捨てるため、検証・適用の双方が無言で落ちていた。エンジン int の保持する正確値 `__exact` を `needInt` が参照していなかったことも一因。
- **修正**：`needInt` を BigInt 化（`__exact` から正確に解釈）、ssize 変換チェック（OverflowError、文言は実 CPython と逐語一致）を追加、範囲検証を BigInt 化（prec [1, MAX_PREC]／Emin [MIN_EMIN, 0]／Emax [0, MAX_EMAX]、文言は実 CPython と逐語一致）、正確値を `precExact`／`EminExact`／`EmaxExact` に併記保持し、getter／repr／Etiny・Etop は正確値で全桁提示する。
- **修正確認（統合ツリーで per-case 再確認済み）**：全列挙の再測定で **286/286 全件が実 CPython と一致**（不一致179→0）。境界の両側（2^53±1、2^61、2^64、有効範囲の端±1、ssize 境界、負数側の鏡像）は全てオラクル一致。統合ツリー再測定（レーンB最終とバイト同一、diffs=0）。
- **付随する状態変化（破壊ではない）**：`Context(...)` コンストラクタ形は共有経路のため、安全側未確定から実 CPython 一致へ変化した（追加確認18件で実測。従来の未確定提示が正値・正エラーに置き換わったもので、誤値化ではない）。`localcontext` の RG-735 模型限界は状態不変。RG-1529＋RG-1551 は asem3 traps プローブ23件が修正前とバイト同一で保持。既存 decimal 系テスト（422件＋209件）も両TZ 全 pass。
- 回帰テスト：新規 `tests/fix135-python-decimal-context.test.js`（64テスト、両TZ 全 pass）。

## §4 U1（advanced-manifest 404）の是正と判断根拠

- **実効構成の確定**（レーンC）：dui の監査と同じ registry→loadAdvanced 経路で全17種別を駆動した実測では、修正前の vba・r は loaded＝既定3ファイル（reference-advanced.js／templates-advanced.js／glossary-advanced.js）、missing＝[advanced-manifest.js]、failed＝全17種別0。集約件数は vba 201／ovr 10／tpl 5／gloss 13、r 7579／ovr 0／tpl 7／gloss 14、engine は両種別 null で、dui の監査数値と完全一致した。r の reference-advanced.js は part1〜16＋overrides を集約する単一ファイルである。
- **判断**：製品側で解消可能であり、manifest 新設が適切と判断した。根拠：(i) 他の11種別は全て manifest を実在させており、vba・r の欠落だけが異例である。(ii) 新設する manifest の宣言を現在の実効構成（既定マニフェストと等価：referenceParts ["reference-advanced.js"]＋templates／glossary 既定名＋engineFile null）に限れば、読み込み内容は不変のまま 404 と missing 記録だけが消える。(iii) 代替案の `advancedFiles=false` 化は、高度ファイルを多数持つ vba・r では高度コンテンツ自体を失わせるため不適切。ローダー等の共有コードは変更していない。
- **修正**：`js/types/vba/advanced-manifest.js` と `js/types/r/advanced-manifest.js` を新設した。
- **修正確認（統合ツリーで再確認済み）**：修正後は missing が全17種別で空、loaded は manifest 自身の追加のみ、集約内容の SHA-256 ハッシュは全17種別で修正前と完全一致、failed 0 のまま。vba・r の manifest 欠落をピン留めした既存テストは存在しなかった（付け替え不要）。precache へは統合時に2ファイルを追加した（§8）。
- 回帰テスト：新規 `tests/fix135-advanced-manifest-u1.test.js`（5テスト、両TZ 全 pass）。

## §5 文言残存3形（char 代入の変換元名指し）の是正

- **経路特定（当初の想定と異なる機構）**（レーンD）：計装実測で確定した実機構は代入文の経路差ではなかった。1文目 `char v = 0;` の宣言 cast（RG-1587 の char 定数ブロック、`srcTC=typeOf→"int"`）が発火して文単位評価が停止し、2文目の代入が RG-1605 ガード（resolveSrc133）に到達しないことが原因だった。対照として `'a'`／`(char)0` 初期化ではガードが発火し 'double'（正常）。
- **実 csc の診断との関係**：文字どおりの3形プログラムに対し実 csc は CS0266 を2件報告する（初期化子位置の int→char と、代入位置の double→char）。第50試行 adjud の裁定（代入側の double を正とする）に基づき、RG-1585 の先例方式（静的に記録し後処理で寄せる）で、この形に限り代入側診断を提示するよう是正した。なお tnmj の csc プローブは初期化子を `(char)0` 形にしていたため代入側診断のみを実測していたことも、あわせて記録する。
- **修正**：`js/core/c-family.js` に追加のみ（+154行／−0行、resolveSrc133／containsTsDiv133 本体は無変更）。simulate() の静的走査部に RG-1610 の静的記録（int 定数式で初期化された char 宣言＋後続の TS/TS を含む通常代入のパターンを保守的に記録）を追加し、後処理で提示文言を「double から char への暗黙の変換はできません（CS0266：明示キャストが必要です）」へ差し替えて行番号を代入文へ寄せる。
- **修正確認（統合ツリーで再確認済み）**：対象3形は全て変換元 'double'・目標 'char'・CS0266 に是正され、実 csc の代入位置診断と一致した。受理→受理の出力変化0件、未確定→誤値0件。RG-1605 全列挙1,242件はバッチ133確定出力とバイト同一（列挙の代入形は `char v = 'a';` 初期化であり本形を含まない）。csdiag 1,428件もバイト同一。統合ツリー再測定（レーンE）でもレーンD最終とバイト同一で、土台比の変化は対象3形＋下記の一般化4形のみ。
- **分離記録（機構上あわせて是正された一般化4形）**：修正を機構単位で入れたため、同機構の4形（`char v = 65;` 初期化／負比／括弧形／三項形）も int→double に変化した。全件について実 csc が代入位置に double→char CS0266 を報告することを実測済みであり、方向は対象3形と同一である。不変を確認した隣接形（非TS右辺、Ticks/Ticks（対象外の既存表面）、接尾辞付き初期化子、Divide 形、複合形等）はレーンD報告書 §4 に全件記録した。
- 回帰テスト：新規 `tests/fix135-csharp-rg1610-wording.test.js`（4テスト、両TZ 全 pass）。

## §6 カタログ全数再測定（基準と完全一致・差分0・新規欠陥0件）

最終統合ツリーで全数再測定（64,024件、レーンG）を実施した。

- 欠陥総数：primary raw **14,116**、調整後 **14,098** で、新基準と完全一致。分類別（調整後）：FAB-VALUE 304／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,725／CHECK 199、全て基準どおり。
- バッチ133最終の保存結果との per-case 照合では、primary 遷移0件・分類変更0件・アプリ出力差分0件（15サブセット全てバイト同一）。本バッチの全変更（RG-1608／decimal 家族／U1／文言3形）はカタログ表面の外側にあり、カタログへの波及は0件だった。
- 新規欠陥（clean→defect）は **0件**。RG-1570 区分21件は全件不変。比較器の破壊注入チェックは FAB／LOSS／SPURIOUS 各 5/5 検出（WORLD-SWAP はバッチ133と同一の同値ペア観測として記録）。

## §7 新規 RG 提案

記録工程へ次を提案する（次に空いている番号は RG-1609）：

1. **RG-1609 の登録（解消済み）**：decimal Context 属性家族。全列挙286件の範囲で、範囲内読戻し誤値38件・ValueError 欠落106件・OverflowError 欠落35件の計179件を全件解消（§3）。第50試行の確定10件は部分集合である旨を明記する。対照属性 capitals／clamp の同機構38件を含む。
2. **RG-1610 の登録（解消済み）**：初期化済み char 変数への TimeSpan÷TimeSpan 代入の診断文言で変換元名指しが 'int' のまま残存した3形。一般化4形とあわせて7形を是正（§5）。
3. **RG-1611 の登録（解消済み）**：U1。vba・r の advanced-manifest.js 欠落による404＋コンソールエラー。実効構成と等価な manifest の新設で解消（§4）。
4. **RG-1608 の状態更新注記**：第50試行で P3 確定・算入された62件を含む拡張列挙の虚偽受理135件（System. 修飾形74件を含む）を全件解消した（§2）。次回以降は P 集計に算入しない。
5. **バッチ135実施記録（新規 RG）**：RG-1608 解消（62件＋拡張分73件）／decimal 家族解消179件／U1 解消／文言3形＋一般化4形の是正／保持ピン付け替え1件（RG-1603 テスト、キャスト形の CS0030 化）／decimal コンストラクタ形の未確定→実 CPython 一致への変化を含む実施記録。件数の数え方は先例に従い記録工程で確定する。
6. **残件の新規登録（未解消）**：メンバー定数隣接の虚偽拒否8件のうち、System.Int32／Int64.MaxValue→uint／ulong の宣言・代入6件（定数式変換の受理をアプリが CS0266 で拒否する既存表面。レーンA列挙で不変を確認）。リテラル境界対照2件は記録のみとし、登録は記録工程の判断に委ねる。深刻度は次回ラウンドの裁定事項とする。

## §8 ゲート結果（全て最終統合ツリーで測定・全合格）

- 全スイート両TZ（ファイル分割形、レーンG）：UTC・Asia/Tokyo とも 964ファイル／**15,726件**（バッチ133時点の 15,648＋新規78と一致）／pass 15,725／**fail 0**／skip 1。新規テスト4ファイル（rg1608 5／decimal-context 64／manifest-u1 5／rg1610-wording 4＝78件）は両TZとも全 pass、付け替え済みの `tests/fix133-csharp-rg1603.test.js` も両TZ 3/3 pass。skip 1 は `tests/adv-b4-r-data2.test.js` の棚卸し照合で、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件を実物確認した（fail ではない）。
- native-audit：all_passed（checks 356、C# native 59/59、python_execution 217、exit 0。2回実行で一致）。
- precache：統括が再生成し（vba・r の manifest 2ファイルを追加）、`--check --format agent` は `[]`。
- 記録系テスト5ファイル両TZ：35/35・fail 0（レーンG）。報告書確定コミット（d9b4a565）後の再実行でも両TZ 35/35・fail 0、precache `--check` は `[]` を確認した（統括実施）。
- 統合ツリー再測定（レーンE）：4表面（RG-1608 列挙3,350件／decimal 列挙286件／U1 全17種別／文言7形＋RG-1605 列挙1,242件）のいずれもレーン最終結果と per-case 差分0。意図した変化は保持ピン付け替えに伴う明示キャスト1形（受理→CS0030 拒否）のみで、他は全てバイト同一。

## §9 プロンプトインジェクション検知

- 全レーン（A・B・C・D・E・G）＋統括：検知 **0件**。ツール出力・ファイル内容の中に「システム通知」「実行禁止」等を装う文言は現れなかった。
