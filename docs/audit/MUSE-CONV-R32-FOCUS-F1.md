# 集中ラウンド F1 統合報告書（バッチ75検証／収束判定ラウンドではない）

- 位置づけ：集中ラウンド方式（ユーザー決定 2026-11-27）の第1回。バッチ75（HEAD 5113a85→491fc34、現 HEAD 7ff3045 は道具整備1コミットのみで製品コード同一）の是正が一般形で固定されているかの検証と、同一家族内の隣接・複合形の探索を目的とする範囲限定の監査。**収束／未収束の判定は行わない**（判定は最終の全角度ラウンドの専管）。本報告書が書くのは「集中集合がクリーンか」まで。
- 証跡：`~/workspace/programming-practice-audit/work/focus-f1-evidence/`（レーン別報告15件）。
- 入力：バッチ75統合報告書（MUSE-CONV-R32-INTEGRATION-75）、第31試行報告書（MUSE-CONV-R32-AUDIT-31）。

## §0 要約

- **集中集合はクリーンではない**：新規の実質的欠陥は **固有44件（P1 0件／P2 12件／P3 32件）**。レーン申告は52件で、統括の重複排除により8件を統合した（裁定根拠は §3）。
- 家族別内訳：XFUNC-CFN 11（P2 7／P3 4）、PYENGINE-HASH 12（P2 1／P3 11。G-04／G-05 の横断検出の帰属分を含む）、PYENGINE-TYPE 3（P3）、CFAM-CS 7（P2 1／P3 6。G-05 の横断検出2件を含む）、XSEM 1（P2）、XPARSE-B 4（P2 2／P3 2）、XFUNC-FX 1（P3）、R-MATCHARG 2（P3）、R-PMATCH 3（P3）。JS／XPARSE-A／CFAM-CC／G-08 は新規欠陥0件。
- 性質は従来型：バッチ75の是正は全 RG 項目で「宣言範囲内は固定」が確認でき（詳細は §4）、新規欠陥はほぼ全て宣言範囲外の隣接表面・複合形・他レシーバへの未展開に集中する。確定した回帰（是正範囲内の再発）は0件。
- RG 固定確認の結果：RG-1104〜1117 のうち、一般形まで完全固定は RG-1109（隣接残余は別表面）、RG-1111、RG-1112、RG-1113、RG-1114、RG-1115。宣言範囲固定・隣接未固定を含むものは RG-1104／1105（宣言範囲は全件固定）、RG-1106（R32-01 の直接 `==` のみ未固定）、RG-1110（非コレクション側に残余）、RG-1116（宣言範囲固定、c() 型強制の隣接残余）。**部分未固定は RG-1107 と RG-1108**（計数・台帳の残余入口群）。
- バッチ75 §6 項目は全件裁定済み（§5）：欠陥化7群（OD del、sNaN、deque `==`、影キー ChainMap、XPARSE-B の Rank／ジャグ IndexOf、CS の Math／Parse、formatC の list(NA_character_)、FX の生値照合の FX 表面）、候補維持3群（Dictionary.Contains(kvp,kvp)、Dictionary.CopyTo、XPARSE-B の CS1950／CS0029）、保持・受理の確認3件（PYTYPE Concatenate、変数経由 list(NA)、UC-R-MATCHARG-R32-02）。
- 自己検査の集計（第37号試行）：全15レーンが対象テスト群（全件 pass）と precache `--check --format agent`（全レーン `[]`）を自己実行。**自己検出して提出前に直した測定・プローブの誤りは全レーン合計35件**。native-audit `--format agent` は3レーンで完走（G-08／XPARSE-A／CFAM-CC）、12レーンは内部例題の3秒タイムアウト（共有 CPU 環境）で未達だったが、真因は標準入力の継承と切り分けられ、統括が標準入力クローズで再実行し `[]`（all_passed）を確認した（§8）。
- 統括フルスイート（TZ=Asia/Tokyo）：**12,349件／pass 12,348／fail 0／skip 1** で基準値と完全一致。
- 注入検知：**全15レーンでなし**（前試行で誤認停止した家族を含む）。

## §1 対象レーンと差分接触の裁定

実施レーン15件：第31試行で欠陥のあった10家族（XFUNC-CFN、PYENGINE-HASH、PYENGINE-TYPE、CFAM-CS、JS、XPARSE-B、XFUNC-FX、XSEM、R-MATCHARG、R-PMATCH）、差分接触レーン XPARSE-A（共有パーサ primary() 変更のため）、G-04／G-05（対象を集中集合に限定）、G-08（バッチ75の全15コミット）。

**差分接触で追加したレーン：CFAM-CC（1件）**。統括が開始時に `git diff --name-only 5113a85..491fc34` を機械的に確認した結果、対象外家族の実装ファイルとして `js/core/c-family.js`（C／C++／C# 共有コア）が含まれていたため追加した。変更3ハンクは全て C# 矩形配列（`__rectRank`）の経路で、CFAM-CC レーンがコードリーディング（`managed` ガード）・差分プローブ（C／C++ 隣接27セルの旧版／新版バイト一致、実 gcc／g++ 13.3.0 とも一致）・回帰バッテリー（365/365 pass）の3経路で **C／C++ 表面への影響なし** を確定した。新規欠陥0件。

DOCS 家族は追加しなかった：差分に含まれる docs 関連はテストのピン追随（tests/fix67-docs.test.js、tests/muse-fix-batch9-docs.test.js）と記録ファイル（PROGRESS.md、docs/DEVELOPMENT.md）のみで、DOCS 家族の製品実装ファイルは触れられていないため（統括裁定として明記）。

## §2 固有欠陥一覧（44件）

### XFUNC-CFN 11件（P2 7／P3 4）— RG-1104／1105 の宣言範囲外
- F1-01（P2）反転由来部分 pick の for-append 2回目の重なり未解消
- F1-02（P2）dict.update の供給源が dict 内包表記・dict() 構築だと値が更新されない
- F1-03（P2）OrderedDict 書き込み（update・添字代入）未接続で pop が旧値を返す
- F1-07（P2）連結結果の第2セグメント pick を dict キーにすると既存キーを見落とす
- F1-08（P2）スライス再抽出レシーバの count が 0 を誤確定
- F1-10（P2）pop→同一 pick キー再代入後の読みが KeyError・既定値化
- F1-11（P2）defaultdict レシーバで get・setdefault・pop が既存キーを見落とす
- F1-04（P3）`|=` 更新形の同一性喪失
- F1-05（P3）スライス代入源が自己反転・内包表記の形で喪失
- F1-06（P3）−2ステップ代入で対象外スロットの等価が未確定
- F1-09（P3）dict.copy()・dict(d) 経由の pop・get 喪失

### PYENGINE-HASH 12件（P2 1／P3 11）
- GF1-G04-01（P2、G-04 検出）set の `__eq__` 計数が線形走査で過大（構築・discard・remove・`in` ヒット／ミス・add 重複・update 新規。実 0〜1／アプリ 3〜5。`__hash__` 計数と dict 側 get は一致）
- F1-01（P3）deque 同士の直接 `==` が同一性比較のまま（§6 保持の欠陥化）＋入れ子 deque 要素の count が 0
- F1-02（P3）Decimal sNaN のハッシュ時 TypeError 未実装（§6 保持の欠陥化。dict／set／`in`／`==` で実物は TypeError／InvalidOperation、アプリは受理・False）
- F1-03（P3）OrderedDict `del` の `__eq__` 計数差（§6-1 必須再実測。実 e4／アプリ e2、ヒット・ミス両形）
- F1-04（P3）影キー形 ChainMap 等値の計数差（衝突ハッシュ形 実 e12／アプリ e13、相異ハッシュ形 実 e4／アプリ e11 の2形状で測定）
- F1-05（P3）items ビュー演算（`<=`／`==`／`^`／`&`／`>=`）の計数残存（`-`／`|` は固定）
- F1-06（P3）`|` の OrderedDict 関与形（dict|OD、OD|dict）の計数残存（実 e8／アプリ e3）
- F1-07（P3）計数残存小群：set `-=`（実 e2／アプリ e4）、isdisjoint ミス形（実 e3／アプリ e2）、proxy(UD) keys `^`（実 e8／アプリ e7）
- G05-F1-09（P3、G-05 検出）set `&=` と Counter.update で `__eq__` が −1 過少
- RG-1108 残余3件（P3、§3 の統合裁定 (a)〜(c)）：(a) pop＋二項演算子再代入形（`-`／`^`）で確定不在台帳が未接続、(b) copy 経由 `s = t - {2}` 形、(c) 二重 pop 後の `s = s - {1, 2}` 形——いずれも remove の虚偽成功

### PYENGINE-TYPE 3件（P3）
- F1-01 Union 同一性で `None` リテラル書式が潰れる（実物は `Union[int, None] is Union[int, type(None)]` = False 等、アプリは全て True）
- F1-02 パラメータ化別名の `__name__`／`__qualname__` が虚偽 AttributeError／不存在（実物は起源名へ委譲）
- F1-03 `collections.abc.Callable[...]` が GenericAlias 扱いで `__class__`・型名・`__args__`・repr が一括でずれる（他の abc 総称別名は一致、Callable レシーバのみ）

### CFAM-CS 7件（P2 1／P3 6）
- F1-01（P2）非コレクションレシーバの Equals／ToString 値捏造（`ai.Equals()`→False／実 CS1501、`ai.Equals(1,2)`→False／実 CS0176、`dec.Equals()`→False／実 CS1501、`ch.ToString(1)`→"a"／実 CS1503。全件2経路確認）
- F1-02（P3）`Enumerable.Empty<int>(1).Count()` が誤受理され 0 を出力（実 CS1501）
- F1-03（P3）Math の個数不正形が汎用停止（Pow／Sign／Clamp／Round／Sqrt／Floor／Log／Sin。実 CS7036／CS1501。是正は Abs／Max／Min のみ到達）
- F1-04（P3）string の個数不正形が汎用停止（PadLeft／PadRight／Equals／Join／Format。実 CS1501）
- F1-05（P3）Char.Parse／DateTime.Parse／TimeSpan.Parse の追加引数形が汎用停止（実 CS7036／CS1501）
- G05-F1-02（P3、G-05 検出）Convert クラス全体が帰属表の外（ToInt32 の 0引数・3引数とも汎用停止／実 CS1501）
- G05-F1-04（P3、G-05 検出）StringBuilder が帰属表・Object 検証の双方の外（ToString(1)／Append()／Equals(1,2) が汎用停止／実 CS7036／CS1501／CS0176）

### XSEM 1件（P2）
- XF1-XSEM-02 `dict.Contains(1)`／`dict.Contains("a")` が False を捏造（実 CS1929。他全レシーバの Contains 型不一致形と ContainsKey／ContainsValue は CS1503 で正しく止まるため Dictionary.Contains 固有の型検査欠落）

### XPARSE-B 4件（P2 2／P3 2）
- F1-01（P2、§6-1 の欠陥化）`Array a = m; a.Rank` が 1（実物 2、ランク3では 1 vs 3）、`a.Length` も 2 vs 6。型付き直接と GetLength は正しく、プロパティ表面だけ外形を読む無言の誤値
- F1-02（P2、§6-2 の欠陥化）型付きジャグ直接検索 `IndexOf(j, j[1])` が -1（実物 1）。LastIndexOf・範囲形・string[][]・行変数形でも再現
- F1-03（P3）多次元への `Array.Reverse` が実物の RankException でなく無言で受理（no-op）
- F1-04（P3）多次元への `Array.Clear` が虚偽の IndexOutOfRangeException（実物は平坦化範囲で正常実行）

### XFUNC-FX 1件（P3）
- XFUNC-FX-F1-01 `Set(y, 1) "<eof>"` がエラーなしで受理され後続文まで実行される（区切り忘れの無言受理。§6 の生値 `.v` 終端照合が FX 表面でも到達可能だったもの。対照の `"x"`／`5` 並置は正直に停止し、parseExpression 経路は peek() のガードで安全と切り分け済み）

### R-MATCHARG 2件（P3）
- F1-R-MATCHARG-01（§6-1 の欠陥化）formatC の marks=list(NA_character_) は実 R では経路によらず停止するが、アプリは未使用経路で値を返し、decimal.mark／small.mark では文字列 "NA" を挿入し、使用経路では別文言で停止する（8形で確認、formatC ハンドラ側に限局）
- F1-R-MATCHARG-02 .ctype 伝播の第3波：intersect／setdiff／union の空結果が `"double"` に落ちる、c() の型階層昇格で空引数が上位階層の形になると値の型自体が変わる、duplicated の空結果が `"double"`（実は全入力で `"logical"`）

### R-PMATCH 3件（P3）
- F1-R-PMATCH-01 `c(1.5, NA_complex_)`／`c(TRUE, NA_complex_)` で複素型への強制変換が落ちる（typeof が実 "complex"／アプリ "double"。prettyNum で `1.5+0i` 化と複素幅が両方欠落）
- F1-R-PMATCH-02 `c(NA_complex_, 文字列)` で文字型強制が効かず複素幅を誤適用。`c(NA_complex_, "a")` では第1要素が `[object Object]` になるセンチネル漏出（値の破損）
- F1-R-PMATCH-03 複素混合＋big.mark で NA 要素の幅が1字ずれる（preserve.width 既定形・individual 形の両方。big.mark なしでは一致）

## §3 統合裁定（重複排除の記録）

レーン申告52件から8件を統合し固有44件とした。裁定根拠：

1. **XSEM XF1-XSEM-01 → CFAM-CS-F1-01 へ統合**：配列レシーバ Equals の捏造は CFAM-CS-F1-01 の測定範囲（`ai.Equals()`／`ai.Equals(1,2)`）に完全に含まれる。同一表面・同一機構（二重計上回避）。
2. **G05-F1-05 → CFAM-CS-F1-01 へ統合＋付随形は F1-04 へ**：中核の `a.Equals(1,2)` 捏造は F1-01 と同一表面。付随の string 形（Equals()／Join()／Format() の汎用停止）は CFAM-CS-F1-04（string 個数帰属の残余）へ寄せて1件とした。`a.ToString(1)` の汎用停止は XSEM レーンの扱い（両者停止・帰属差のみ）に倣い欠陥に含めず候補水準の観察として記録する。
3. **G05-F1-01（Math）→ CFAM-CS-F1-03 へ統合**：同一表面（Pow／Sign／Clamp）。G-05 の Round 形（別原因文言）を F1-03 の範囲へ追加した。
4. **G05-F1-03（Parse）→ CFAM-CS-F1-05 へ統合**：同一表面（Char.Parse／DateTime.Parse）。
5. **G05-F1-06（OD del）→ PYENGINE-HASH F1-03 へ統合**：同一形状・同一数値（実 e4／アプリ e2、ヒット・ミス両形）。
6. **G05-F1-07（ChainMap 影キー）→ PYENGINE-HASH F1-04 へ統合**：同一入口（ChainMap 等値）・同一機構（計数歩行）であり、式の形状も同一。数値が異なるのはフィクスチャのハッシュ性（衝突／相異）の差による測定形状の違いであり、F1-04 の第2測定形状として記録した（第31試行で同一セルを統合した先例に倣う）。
7. **G05-F1-08（items `==`）→ PYENGINE-HASH F1-05 へ統合**：同一形状・同一数値（実 e2／アプリ e3）。F1-05 の演算子集合に含まれる。
8. **G-04 GF1-G04-02 と PYENGINE-HASH F1-08 → RG-1108 残余 (a) として統合**：`s={1,2,3}; s.pop(); s = s - {2}; s.remove(2)` の形状が文字どおり同一。F1-08 の `^` 形・`in` 形も (a) に含める。G-04 の copy 形 (b) と二重 pop 形 (c) は PYHASH 側にない別形状のため独立に数えた。

統合しなかった近接組（理由）：XSEM XF1-XSEM-02（Dictionary.Contains の1引数型不一致形＝値捏造）と CFAM-CS §6-1 裁定（Contains(kvp,kvp) の2引数形＝両者停止の帰属差）は引数形と深刻度が異なる別表面として分離した。G-04 GF1-G04-01（set 基本操作の過大計数）、PYHASH F1-07（`-=` 等の小群）、G05-F1-09（`&=`／Counter.update の過少計数）は操作と方向が異なる別入口として分離した。

## §4 RG-1104〜RG-1117 固定確認の結果

| RG | 判定 | 根拠の要約 |
|---|---|---|
| RG-1104／1105（CFN） | 宣言範囲は全件固定 | 11項目全て宣言範囲内で固定（fix75 テスト 11/11＋一般形プローブ）。新規11件は全て宣言範囲外の隣接・複合形 |
| RG-1106（PYHASH-A） | 部分固定 | R32-02（NaN 分離）／R32-03（range）／R32-04（reversed proxy）は一般形まで固定。R32-01 は宣言範囲固定、直接 `==` が未固定（F1-01） |
| RG-1107（PYHASH-B＋G-05 由来） | **部分未固定** | 固定面は広い（proxy `|`、OD pop／setdefault、set `|`・各 *_update、discard、ChainMap 消費・get・del、set.update、OD 由来内包、keys ビュー演算等）。残余は F1-03〜F1-07 と計数群（G04-01、G05-F1-09） |
| RG-1108（PYSET） | **部分未固定** | 演算子形（-=／^=／&=
...[truncated 7373 chars]