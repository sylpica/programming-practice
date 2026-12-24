# 修正バッチ136 報告書

- 起点 HEAD：2f2070f0（第51試行報告書確定時点）
- 測定 HEAD：f6835d94（RG-1614 是正＋precache 再生成済みの統合ツリー。全ての是正確認はこの統合ツリーで実施した。報告書確定コミット後の記録系再実行結果は §8 に追記する）
- 正本：第51試行報告書 `docs/audit/MUSE-CONV-R52-AUDIT-51.md`（確定集計 P1=0／P2=5項目・2,656ケース／P3=12項目・12,341ケース）、裁定の詳細は `work/conv-r52-evidence/adjud-report.md` §2 裁定1、`docs/audit/MUSE-FIX-135.md`、`docs/audit/MUSE-RECORDS-136.md`
- 証跡：`~/workspace/programming-practice-audit/work/fix136/`（レーン報告書 a-report.md／b-report.md／e-report.md／g-report.md）

## §1 修正対象

1. **RG-1614（6件、P3 で確定）**：メンバー定数隣接の虚偽拒否。`System.Int32.MaxValue→uint` 宣言・代入／`→ulong` 宣言・代入／`System.Int64.MaxValue→ulong` 宣言・代入の6形は、実 csc（Roslyn 8.0.428）が定数式の暗黙変換で 6/6 受理するが、アプリは裸形・観測形・印字形の全18形で CS0266 拒否・outputs=[] を提示する。バッチ135で新設したメンバー定数解決器（`memberConstSrc135`）の隣接表面。修正範囲は6件の部分集合ではなく、メンバー定数ソース（System. 修飾の有無×型種×MinValue／MaxValue）×目標型（全数値型＋bool／string／char）×宣言／代入／キャストの全列挙で切り分ける。

## §2 RG-1614 の全列挙と機構（確定範囲は28件へ拡大・全件解消）

- **全列挙 3,350件**（レーンA）：バッチ135レーンAと同一のケース集合（メンバー定数72形＝源型12種×キーワード／CLR別名／System. 修飾×MinValue／MaxValue、×目標15型×宣言／代入／キャスト3文脈＝3,240件＋変数対照40件＋リテラル境界対照70件）を再生成し（fix135 とバイト同一）、全件を実 Roslyn csc 8.0.428 で裏取りした。土台分類は MATCH-ACCEPT 1,367／MATCH-REJECT-SAME 1,222／MATCH-REJECT-DIFF 601／APP-UNSUPPORTED 152／FALSE-REJECT 8／FALSE-ACCEPT 0 で、**バッチ135修正後の分類と per-case バイト同一**（RG-1608 の FA 135件は解消済みのまま、FR 8件＝RG-1614 の6件＋リテラル境界対照2件が存続）。
- **確定範囲**：RG-1614 の実範囲は **28件**（全件 System. 修飾ソース、宣言・代入文脈）と確定した。内訳は、虚偽拒否6件（System.Int32.MaxValue→uint 宣言・代入／→ulong 宣言・代入／System.Int64.MaxValue→ulong 宣言・代入。実 csc は定数式の暗黙変換で受理、アプリは CS0266 で拒否）と、番号ずれ22件（実 csc は CS0031、アプリは CS0266：System.Int32.MinValue→sbyte／byte／short／ushort／uint／ulong の宣言・代入12件、System.Int32.MaxValue→sbyte／byte／short／ushort の宣言・代入8件、System.Int64.MinValue→ulong の宣言・代入2件）。登録6件はこの28件の部分集合として全件含まれる。
- **範囲外として分離した表面**：System. 形キャスト文脈の DIFF 62件（拒否方向は一致しアプリが CS 番号を提示しない型で、キーワード／別名形にも同型で存在する既存表面）、その他 DIFF 140件（同型の番号なし拒否表面）、APP-UNSUPPORTED 152件（object 目標）、リテラル境界対照2件（litlmax→ulong 宣言・代入の FR。RG-1614 とは別件）。これらは修正前後とも不変であることを §4 で確認した。
- **機構**（レーンB が実測で確定。統括の当初想定どおり H1／H2 が同根だった）：
  - `System.Int32.MaxValue` はパーサ上 `member(member(var "System", "Int32"), "MaxValue")` になる。`csMemberConstIntValue` は `node.target.k === "var"` を要求するため System. 形は定数整数式として認識されず、`isConstantIntegerExpr` が false → 評価段 cast() の R7-57 ブロックが発火し、srcT=int のまま暗黙変換なしとして CS0266 になっていた（H1）。
  - long／ulong メンバー定数は CS_MEMBER_CONST_INT_VALUES の対象外（バッチ119の精度裁定）で、ulong 目標では `hasMemberConst127` の免除が walkDiag1585 の定数診断へ委ねる設計だが、これも `target.k === "var"` を要求するため `System.Int64.MaxValue→ulong` では免除が効かず R7-57 が CS0266 を出していた（H2）。
  - 切り分けの実測：キャスト文脈は土台で既に正しい（欠陥は宣言・代入の暗黙変換判定に限局）。walkDiag1585 の宣言分岐は constEval1585 経由で System. 形を正しく評価するが、静的診断の提示は「評価パスが無エラー／未確認の場合のみ」のため、符号付き狭型（sbyte／short）の宣言と全代入形では番号ずれを CS0031 に揃える評価段ガードが別途必要だった。また符号なし型の代入形は、免除だけでは評価段の折り返しで虚偽受理化すること（例：`byte v=0; v=System.Int32.MinValue;` が 0 で受理）も実測した。

## §3 修正

- **修正**：`js/core/c-family.js` の cast() 内ローカル変更のみ（+208／−6行）。共有述語（`csMemberConstIntValue`／`isConstantIntegerExpr`／`constIntExprValue`）は無変更。
  1. ローカル述語3点を追加（hasMemberConst127 の直前）：`csSysMemberConstIntValue136`（System. 修飾形のメンバー定数値。表は既存 CS_MEMBER_CONST_INT_VALUES を共用）、`isSysInt32ConstExpr136`（葉が System.Int32 の場合のみ定数式として数える。文法範囲は isConstantIntegerExpr と同一）、`constIntExprValue136`（System. 形の葉も評価する値取得）。
  2. R7-57 の免除条件を拡張：目標が定数式変換の対象型（sbyte／byte／short／ushort／uint／ulong）の場合に限り `isSysInt32ConstExpr136(node.value)` を免除に追加。char 目標は定数式変換の対象外としてきた従来の帰属（バッチ125／RG-1594）を保持し含めない。
  3. `hasMemberConst127` に System.Int64／System.UInt64 修飾形を追加（ulong 目標の免除が System. 形でも効くように）。
  4. 新規ガード（RG-1614）：宣言・代入文脈で System.Int32 メンバー定数の直接形が対象型の範囲外なら、walkDiag1585 の宣言診断と同一文面の CS0031 で止める。キーワード／別名形は RG-1531 の保持表面（OverflowException）のため対象外。明示キャスト・複合代入も対象外。
  5. RG-1600 ガード（代入専用）に System. 修飾形を追加し、値取得を `constIntExprValue136` に変更（`System.Int64.MinValue→ulong` 代入の CS0031 化に必要）。
  6. バッチ127パート2 の定数値取得 `cvB` を `constIntExprValue136` に変更（`(int)System.Int32.MaxValue→uint` 等のキャスト包み形を別名形と一致させる）。
- **棄却した代替経路**（レーンB が実測で確認）：(A) `csMemberConstIntValue` 自体の System. 形受理への拡張は、消費者がファイル全体に30箇所以上（バッチ127パート2、RG-1600、constTernary71、isNullPtrConstExpr、複合代入の定数判定、配列長・三項・高度側の定数判定、walkDiag1585 周辺等）あり RG-1614 の範囲を超える提示変化が避けられないため不採用。(B) R7-57 の免除を全メンバー定数源の System. 形へ広げる経路は、保持表面の変化（宣言 `sbyte v = System.Byte.MaxValue;` が CS0266→OverflowException、代入 `byte／ushort／uint／ulong ← System.Int32.MinValue` が折り返し値で虚偽受理、等）を実測したため不採用。定数式変換が効くのは int 定数と long→ulong だけであり、免除はその範囲に限定した。
- **消費者の洗い出し**：共有述語は無変更のため全消費者は定義上無影響。`hasMemberConst127` の消費者は R7-57 条件とバッチ127パート2 の免除条件の2箇所のみ（grep で確認）。新規ローカル述語の消費者は R7-57 条件、パート2 の cvB、RG-1600 の val131、新規 CS0031 ガードの4箇所のみ。
- **値・境界の確認**（レーンB、統合ツリーでの再確認は §4）：uint 境界は `System.Int32.MaxValue→uint` が受理・値 2147483647（宣言・代入とも観測）、`System.UInt32.MaxValue→uint` は受理・値 4294967295（従来どおり）、`System.Int32.MinValue→uint／ulong` は CS0031。ulong 境界は `System.Int64.MaxValue→ulong` が受理（宣言・代入）。その提示は別名形・キーワード形と同一の「実行時に決まる：(ulong) Int64.MaxValue（64ビット境界値）」であり、64ビット境界値を数値として実体化しないのはバッチ119の精度裁定によるアプリ全体の設計上の保持表面（別名形でも 9223372036854775807 の数値提示は行われない）。`System.Int64.MinValue→ulong` は宣言・代入とも CS0031。同一型の `System.UInt64.MaxValue→ulong` は受理で不変。包み形（列挙外プローブ）も `(int)System.Int32.MaxValue→uint` 受理・2147483647、`(long)System.Int64.MinValue→ulong` CS0031、`System.Int32.MaxValue + 0→uint` 受理等、全て別名形と一致した。
- **分離記録の訂正（統括裁定）**：レーンB報告書 §4 は `System.Int64.MaxValue→uint` を「実 csc では CS0031 のはず」と分離記録したが、レーンAの per-case オラクル（a-oracle.tsv）は同セルを REJECT CS0266 と記録していた。統括が実 Roslyn csc 8.0.428 で直接再測定したところ、`uint v = System.Int64.MaxValue;`／`uint v = long.MaxValue;`／`uint v = 9223372036854775807L;` は**全て CS0266**（long 定数の定数式変換は ulong 方向のみで、long→uint の暗黙変換自体が存在しない）であり、レーンAのオラクルが正しく、レーンBの記述は推定に基づく誤りだった。よって同セルは現行提示 CS0266 が正しい MATCH-REJECT-SAME であり、番号差異・残件は存在しない（本バッチでの変更も不要だった）。
- 回帰テスト：新規 `tests/fix136-csharp-rg1614.test.js`（6テスト、対象6件＋境界の両側＋保持対照＝キーワード・別名形、RG-1608／RG-1600 代表形、RG-1531 HOLD 表面）。レーンB のスクラッチコピー上で関連テスト第1群76件・第2群138件も全 pass（fail 0）。

## §4 修正確認（統合ツリー）

最終統合ツリー（f6835d94）で全列挙3,350件を再測定した（レーンE）。

- 分類は MATCH-ACCEPT 1,373／MATCH-REJECT-SAME 1,244／MATCH-REJECT-DIFF 579／APP-UNSUPPORTED 152／FALSE-REJECT 2／FALSE-ACCEPT 0。土台との raw 差分は**対象28件のみ**で、内訳は FR 6件→MATCH-ACCEPT、番号ずれ DIFF 22件→MATCH-REJECT-SAME（全件 CS0031 化）。**悪化は0件**。レーンB最終（b-app-after.txt／b-compare-after.tsv）とは raw・分類とも per-case 差分0で、レーン側測定と統合ツリー測定が一致した。
- 残存 FALSE-REJECT 2件は別件のリテラル境界対照（litlmax→ulong 宣言・代入）のみで、土台と不変。
- **RG-1614 は確定範囲28件の全件解消**（登録6件は全件含まれる）。
- 値提示の確認：観測プローブで System.Int32.MaxValue→uint／ulong が宣言・代入とも 2147483647 を提示した。System.Int64.MaxValue→ulong の提示は別名形 Int64.MaxValue→ulong とバイト同一（64ビット境界値を実体化しない保持表面、§3）。
- 未確定→誤値：新たに受理される形はいずれも正値または従来形と同一の未確定提示であり、誤値化は0件。

## §5 無波及・保持確認

- **RG-1608 の解消保持**：62件は全件 MATCH-REJECT-SAME で、番号分布は per-case オラクル正本と完全一致（CS0221 31／CS0030 12／CS0266 11／CS0029 7／CS0031 1）。
- fix131 列挙666件（RG-1600・RG-1594・RG-1531 HOLD の DIFF 104件を含む）と csdiag 1,428件のアプリ出力は土台対照とバイト同一。**RG-1531 HOLD は無波及**。
- 範囲外として分離した表面（System. 形キャスト文脈の DIFF 62件、その他 DIFF、APP-UNSUPPORTED 152件）は全て土台と不変（§4 の raw 差分が対象28件のみであることによる）。

## §6 カタログ全数再測定（基準と完全一致・差分0・新規欠陥0件）

最終統合ツリーで全数再測定（64,024件、レーンE）を実施した。

- 欠陥総数：primary raw **14,116**、調整後 **14,098** で、基準と完全一致。分類別（調整後）：FAB-VALUE 304／SPURIOUS-ERR 876／WORLD-DROP 994／MISSING-ERR 11,725／CHECK 199、全て基準どおり。
- バッチ133最終の保存結果との per-case 照合では、primary 遷移0件・分類変更0件・アプリ出力差分0件。本バッチの変更はカタログ表面の外側にあり、カタログへの波及は0件だった。
- 新規欠陥（clean→defect）は **0件**。RG-1570 区分21件は全件不変（ALL OK）。比較器の破壊注入チェックは FAB／LOSS／SPURIOUS 各 5/5 検出（WORLD-SWAP は従来どおり同値ペア観測として記録）。

## §7 新規 RG 提案

記録工程へ次を提案する（次に空いている番号は RG-1615）：

1. **RG-1614 の状態更新注記**：第51試行で P3 確定・算入された6件を含む拡張列挙の28件（虚偽拒否6件＋番号ずれ22件、全件 System. 修飾ソースの宣言・代入）を全件解消した（§2・§4）。次回以降は P 集計に算入しない。
2. **バッチ136実施記録（新規 RG）**：RG-1614 解消28件／cast() 内ローカル述語3点の新設と免除・ガードの拡張／保持ピンの付け替えなし、を含む実施記録。件数の数え方は先例に従い記録工程で確定する。
3. **残件の記録（別件・不変）**：リテラル境界対照2件（litlmax→ulong 宣言・代入の FR）は RG-1614 とは別件で、本バッチでも不変だった。登録するか記録のみとするかは従来どおり記録工程の判断に委ねる。なお `System.Int64.MaxValue→uint` は統括の直接再測定で実 csc も CS0266 と確定し、現行提示が正しい MATCH-REJECT-SAME であるため残件には含めない（§3 の訂正を参照）。

## §8 ゲート結果（全て最終統合ツリーで測定・全合格）

- 全スイート両TZ（ファイル分割形、レーンG）：UTC・Asia/Tokyo とも 965ファイル／**15,732件**（バッチ135最終の 964ファイル／15,726件＋新規1ファイル6件と完全一致）／pass 15,731／**fail 0**／skip 1。skip 1 は `tests/adv-b4-r-data2.test.js` の棚卸し照合で、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件を実物確認した（fail ではない）。両TZとも中断なしで完走した。
- 新規テスト `tests/fix136-csharp-rg1614.test.js`（6件）は両TZとも全 pass。
- native-audit：all_passed（checks 356、C# native 59/59、python_execution 217、exit 0）。
- precache：統括が是正コミット時に再生成し、`--check --format agent` は `[]`。
- 記録系テスト5ファイル両TZ：35/35・fail 0（レーンG）。報告書確定コミット（8f57bd58）後の再実行でも両TZ 35/35・fail 0、precache `--check` は `[]` を確認した（統括実施）。
- 測定中の作業ツリー変化について（レーンG からの注意への統括回答）：ゲート測定中に現れた `docs/audit/MUSE-FIX-136.md` の変更は、統括自身による本報告書の逐次追記であり、製品コード・テストではない。レーンG は変化後に記録系両TZの再実行（35/35）と precache 再確認（`[]`）を行い、JST 全スイートは変化後の状態で fail 0 完走しているため、ゲート結果への影響はない。
