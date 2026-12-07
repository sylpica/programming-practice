# 修正バッチ92 統合報告書（集中ラウンド F17 の是正）

- 土台：repo-reffix HEAD **cd5b10e**（バッチ91完了＋F17報告書、ブランチ batch17-integration）。対照土台は **a1bdea4**（バッチ91完了形＝F17 測定土台）。
- 処置対象：集中ラウンド F17 の固有25件（P1 0／P2 16／P3 9）。うち宣言範囲回帰5件（F17-HASH-01、F17-DISP-01、F17-FX-01、F17-PVC-03、F17-TYPE-02）を最優先で是正する。
- 台帳：RG-1293 から新設する。
- 証跡：`work/fix92/`。
- 本バッチは F17 の是正であり、収束判定は行わない。

## §0 CP0 裁定

### CP0-1 elemRelDet 消費者表の再構成（列挙方法の見直し）
- **裁定**：消費者表は、従来の手作業による行列挙を廃し、**「等値・所属・集合演算の全消費者の呼び出し箇所からの機械列挙」** で再構成する。母集合は js/engine.js（および js/core/script.js 経由で等値判定へ到達する経路）における、等値判定・所属判定・集合演算の内部関数の全呼び出し箇所とする。再構成した表は本報告書 §0 の追補として添付し、各消費者について「表内（接続済み）／対象外（理由つき）」のいずれかであることを、母集合との突合結果つきで担保する。
- 表の外側にいた消費者は全て接続する：dict.values() ビュー所属（F17-HASH-05）、isdisjoint（F17-HASH-03）、list／tuple の等値・所属・count（F17-HASH-02／04、seqEqSpecial 経由の経路を含む）、内包フィルタの等値（F17-PVC-01 のフィルタ側）。
- 固定確認は「位置（キー／値）×順序×表面」の全組合せ＋未確定→誤値化チェックを必須とする。

### CP0-2 範囲列の縮約経路への生成元保持
- **裁定**：F17-DISP-01 の根因は、表示が全世界同一のとき makeCwScalar が素の文字列へ縮約し、範囲列（__phByVal 等の生成元情報）が喪失することにある。縮約経路全般を機械列挙し、縮約後も範囲列と生成元情報が保持されるよう担保する。列挙結果は §0 追補に添付する。対象は makeCwScalar を含む表示スカラ化の縮約経路全てとし、str.format／format_map（reprOfT 経由）の正常表面との分裂が解消されることを確認形に含める。

### CP0-3 FX のキャスト被演算子の分離
- **裁定**：(object) へのキャスト後の ==／!= は参照等値の経路へ分離し、valueEquals へ振り分けない。他の参照型キャスト（object 以外の参照型へのキャスト被演算子）についても同種の振り分け誤りがないかを CP0 確認形に含め、結果を記録する。F17-FX-01 の3セル（DayOfWeek ==／!=、ConsoleColor ==）の回復と、全265セルの遷移で良→悪が0であることを必須確認とする。

### CP0-4 bool 正規化の撤廃＋ピン留めテストの訂正＋オラクル測定の衛生
- **裁定**：Union の bool 被演算子の正規化（True→1、False→0）を撤廃し、実 CPython 3.12.3 の表示（`typing.Union[int, str, True]`、__args__=(int, str, True)）に従う。tests/fix91-a2-ph-pvcons-type.test.js:89 の誤ったピンを訂正する。
- **オラクル測定の衛生（恒常化）**：typing の等値・表示の測定は、等値キャッシュ汚染を避けるため **分離プロセスで測定した値のみ** を根拠とする。同一プロセスで `|1` と `|True` を作る測定は根拠として採用しない。本バッチの全ての typing 測定はこの規則に従い、測定したツリーの HEAD を記録する。

### CP0-5 dictcomp のキー重複排除とビュー消費者の捏造解消
- **裁定**：フィルタつき dictcomp の件数接続へキー重複排除を入れる（F17-PVC-03）。あわせて dictcomp のビュー消費者（sum／max／in／sorted／.values()／.keys()／.items()／直接反復）の提示パスがオラクルの範囲内に収まること（F17-PVC-02 の捏造解消）を必須確認とする。直接表示・len・listcomp／genexpr／setcomp の同型表面が不変であることも確認形に含める。

### CP0-6 XSEM 降下範囲の拡張
- **裁定**：三項 null の降下（家族A）を添字式内部と複合代入右辺の三項内部へ届かせる（F17-XSEM-01／02）。拡張は実 csc の CS0266 帰属と突合し、受理モデルの既存セル（D3 ピン等）を壊さないことを格子再実行で確認する。

### §0 追補1 CP0-1 消費者表（機械列挙＋突合結果、A1 レーン実施）

列挙方法：是正後（クラスタA1 最終形 0817d0a）の js/types/python/engine.js に対し、等値・所属・集合演算の内部関数（elemRelDet／dictElemRel／elemCwRel／setRelIndet／subsetRelDet／disjointIndet／seqEqSpecial／dictEqTop／dictEqDet／viewContainsCharge／cwContains／setEqIndet／setPairRel／seqCountDet／seqCountIndet92／filterCapture*／compare／callMethod の各分岐）の全呼び出し箇所を grep で機械列挙し、消費者表面ごとに分類した。verify-a1 が独立 grep で再列挙して突合し、37消費者は全て実在の呼び出し箇所に対応し、未分類の消費者は独立列挙でも見つからなかった（取りこぼし0件）。

**等値の消費者**：E-1 dict ==/!=（表内、バッチ91 行1・5）／E-2 dict 同士の三値等値（表内）／E-3 list/tuple ==/!=（**表内、バッチ92 HASH-02 で新規接続**）／E-4 set/frozenset ==/!=（表内、行4）／E-5 keys/items ビュー ==/!=・関係（表内、行2・8）／E-6 set 関係 <=/</>=/>（表内、行3）／E-7 集合要素対の単一同一性（表内）／E-8 中継列の ==（表内、compare 再入）／E-9 循環列の ==（表内、同上）／E-10 deque ==/!=（対象外：要素は __eq__ 発火系のみが対象で、未確定深部要素の表面は F17 で検出なし）／E-11 インスタンス／__ucls の ==（対象外：ユーザー定義 __eq__ の発火回数・副作用が正本）／E-12 数値・文字列等のスカラ ==（対象外：未確定スカラは冒頭の UNK 短絡で未確定化済み）。

**所属・引きの消費者**：M-1 set への in（表内、行7）／M-2 list/tuple への in（**表内、バッチ92 HASH-04 で新規接続**）／M-3 dict keys への in（表内、行13）／M-4 dict items への in（表内、行8）／M-5 dict values への in（**表内、バッチ92 HASH-05 で新規接続**）／M-6 dict 本体への in／get／pop／setdefault／添字（表内、行11）／M-7 相関担体への in（表内）／M-8 イテレータへの in（対象外：未確定要素に当たれば未確定へ倒れる設計で誤値化しない）／M-9 range／bytes／memoryview／文字列への in（対象外：要素が全て具体スカラ）／M-10 ABC ビュー（ChainMap 等）への in（一部対象外：desc.kind==='values' の場合は abcPrepareOther が対象外として null を返す → §6 送り R92-A1-2。なお verify-a1 の実測で keys 所属にも同型の誤確定が及ぶことが判明した）。

**集合演算・メソッドの消費者**：S-1 issubset／issuperset（表内、行3）／S-2 isdisjoint（**表内、バッチ92 HASH-03 で新規接続**）／S-3 set &／−／^／| とメソッド形（表内、行12）／S-4 set.update の要素解決（表内、行9）／S-5 keys ビューの isdisjoint（対象外：両世代とも「未対応」の明示エラーで正直停止しており誤値ではない。F17 でも保持項目）／S-6 set 構築・重複排除・キー化（表内、F17 hash-core で誤値なしを確認済み）。

**計数・内包・その他の消費者**：C-1 list.count／tuple.count（**表内、バッチ92 HASH-04／PVC-01 で新規接続**）／C-2 中継列の count／index（表内）／C-3 range.count（表内）／C-4 list.index（具体列）（対象外と分類したが、verify-a1 の実測で未確定深部針の形では理由が成立しないことが判明 → §6 送り R92-A1-3）／C-5 内包フィルタの ==/!=/in（**表内、バッチ92 PVC-01 で新規接続。バッチ91 の表13行には無かった行**）／C-6 内包フィルタの順序比較（表内、compare 再入）／C-7 sum／min／max の要素集計（表内）／C-8 sorted の要素比較（表内）／C-9 str.count／bytes.count 等（対象外：具体スカラのみ）。

**突合結果**：全37消費者が「表内」または「対象外（理由つき）」のいずれかに分類され、未分類は0件。バッチ91 の消費者表13行は全て本表に存続する。バッチ92 の新規接続は5機構（E-3、M-2、M-5、S-2、C-1、C-5。C-1 は HASH-04 と PVC-01 の共有のため行数上は6行）。js/core/script.js 経由の経路は simulatePython／registry への参照が0件（grep 実測）であり、Python の等値判定へ到達する経路は存在しない。

### §0 追補2 CP0-2 縮約経路列挙（A2 レーン実施）

| # | 縮約経路 | 範囲列・生成元情報の扱い | 処置 |
|---|---|---|---|
| 1 | 表示文字列経由（cwSetDisplayStringT／cwContainerDisplayStringT が表示文字列をスカラへ縮約） | 縮約時に範囲列と __phByVal が喪失し、cwDisplayPhOf が UNK の __pvMap しか見ないため常に [] | **本是正で担保**：cwDisplayWorldsT が世界ごとの表示文字列＋範囲列を縮約を経由せず再導出。競合時は []（安全側） |
| 2 | cwScalarApply 経由の文字列 | エスケープは縮約前に世界ごとに適用され、範囲列の消費者は存在しない | 変更なし（喪失しても観測可能な欠陥にならないことを確認） |
| 3 | 数値／bool スカラ | プレースホルダ範囲列は概念上存在しない | 対象外 |
| 4 | 非 T 系の表示文字列 | repr／str はエスケープしないため範囲列を必要としない | 対象外 |

verify-a2 がコード棚卸しと実測表面（ascii／repr 直接テキスト、list・tuple・dict値内包、format／format_map、f文字列 !a、実体化境界）で突合し、取りこぼしは検出されなかった。

## §1 統合の進め方（実測）

- 3クラスタ並行で実施した。A1（エンジンコア：PYENGINE-HASH／elemRelDet 再構成）は作業コピー work/fix92/cluster-a1 で土台 cd5b10e の上に8コミット（最終 HEAD 0817d0a）、A2（型と担体：PYENGINE-TYPE／LEDGER・表示／pvCons・内包消費者／担体状態／IfExp 消費者）は work/fix92/cluster-a2 で7コミット（最終 HEAD 415be85）、B（C#／R系：XSEM／XFUNC-FX／R）は work/fix92/cluster-b で4コミット（最終 HEAD dbb2344）。
- 検証レーンはクラスタ着地ごとに開始した（verify-a1／verify-a2／verify-b）。verify-a2 が A2 固定形の隣接形で宣言範囲回帰（G04-02 隣接形の自己等値の誤値化）と PVC-02 直接反復の捏造残余を検出し、A2 フィニッシャー（cluster-a2 上に3コミット、最終 HEAD 5c45d3f）が両件を是正した。
- **前任統括は A1 の8コミットと A2＋フィニッシャーの10コミット（計18コミット）を正本へ取り込んだ時点で最終報告なく終了した。本フィニッシャーが残工程（クラスタB の取り込み→統合ツリー検証→両TZゲート→記録工程→記録後再実行）を完遂した。**
- クラスタB の取り込み（フィニッシャー）：cluster-b の4コミット（16c4426／a4a41ca／dd8c03c／dbb2344）を fetch のうえ cherry-pick した。変更ファイル（js/core/c-family.js、js/types/csharp/advanced-engine.js、js/types/r/functions-advanced-char.js、tests/fix92-b-cs-r.test.js）が A1／A2 の変更ファイルと重ならず、**競合は0件**だった。取り込み後の正本 HEAD は 2e77454。続いて precache を再生成した（f7f34ae、`--check --format agent` = `[]`）。
- 土台 cd5b10e からのコミット総数は **25本**（A1 8＋A2 7＋A2フィニッシャー 3＋B 4＋precache 1＋記録 2）。
- 検証で見つかった宣言範囲外の残差は本バッチで直さず、実測と列挙つきで §6 に「F18送り」として記録した（例外：宣言範囲回帰と P1 級）。

## §2 是正内容

### A1（PYENGINE-HASH／elemRelDet 消費者表の再構成、CP0-1）
- F17-HASH-01（P2・回帰）：素 UNK×相関の混合形が「相異」へ過剰確定する形を、`hasPlainUnkDeep`（割当て軸を持たない素 UNK の深部検出。担体内部は世界解決が担うため対象外）の新設と elemCwRel／seqEqSpecial の三値判定で未確定へ復帰させた。宣言済み接続（バッチ91 消費者表13行）は保持した。入力 UNK 2個形は土台・是正後とも未確定で過剰確定を再現せず、追加処置は行っていない（§6 送り R92-A1-1）。
- F17-HASH-02（P2）：list／tuple の == が elemRelDet を経由しない形（要素位置の dict・set・frozenset、深さ3まで）を seqEqSpecial 冒頭ゲートで三値判定へ接続した。
- F17-HASH-03（P2）：isdisjoint 分岐へ `disjointIndet` フックを新設・接続し、7表面の虚偽確定を解消した。
- F17-HASH-04（P2）：compare の所属再走査を set RHS から list／tuple RHS へ拡張し、`seqCountIndet92` で list／tuple.count を三値化した（7表面）。
- F17-HASH-05（P2）：viewContainsCharge に values 分岐を新設し、compare の values フォールバック走査にも elemRelDet 再走査を追加した。
- F17-PVC-01 フィルタ側（P2）：内包フィルタ捕捉（filterCaptureGeneral／filterCaptureInner）の両経路に割当てごとの深い解決（cwResolveDeep）を接続し、フィルタ等値を消費者として接続した。list／tuple.count の相関タプル針は HASH-04 の機構で同族是正した。

### A2（型と担体）
- F17-DISP-01（P2・回帰、CP0-2）：表示スカラ化の縮約で範囲列が喪失する形を、cwDisplayPhOf の再導出方式（cwDisplayWorldsT が世界ごとの表示文字列と範囲列を縮約を経由せず再計算）で是正した。縮約経路の列挙は §0 追補2 に添付する。なお「残余1要素の2回 pop 形」の False は実 CPython 3.12.3 の世界列挙で全世界 False が正解と裁定し（a2-report 裁定記録1、verify-a2 が独立再測で同意）、是正対象から外した（§6 送り R92-A2-2）。
- F17-DISP-02（P3）：f文字列の二重参照で未確定ラベル化する形を、複数 pv の合同解決経路の追加で是正した。
- F17-DISP-03（P3）：{frozenset(担体)} 入れ子の表示スカラ化を cwDeepDisplayString 系の新設で是正した（数値担体形）。文字列担体の括弧・入れ子サブ形は実 CPython 世界列挙で全世界 False が正解と裁定し（verify-a2 が独立再測で A2 の判断を支持、F17 の「虚偽 False」分類はハーネスのオラクル欄 null 由来の誤り）、アプリ変更は行っていない（§6 送り R92-A2-1）。
- F17-DISP-04（P3）：f文字列の担体分岐で変換 !a 付き書式指定を変換後の文字列へ適用する fmtStr92 を新設し是正した。
- F17-PVC-02（P2、CP0-5）：dictcomp のビュー消費者へ世界別要素列 __cwWorldLists を併記し、cwWorldAgg92 で sum／min／max／in を割当てごとに集計する形へ是正した。検証で残った直接反復 sum の捏造は A2 フィニッシャーが __cwDicts 担体のキー列接続で是正した（下記フィニッシャー項）。
- F17-PVC-03（P3・回帰、CP0-5）：フィルタつき dictcomp の件数接続へキー重複排除（countsDedup、世界ごとの last-wins）を入れた。
- F17-PYE-01（P2）：内包フィルタ捕捉の prepTree が「述語の片辺にループ変数式を含む比較」を受理するよう拡張し、IfExp 消費者の存在しないパス捏造を是正した。
- F17-TYPE-01（P3）：_GenericAlias／_SpecialForm の binop がバッチ91是正の3箇所に含まれていなかった同根の残存を、非型被演算子の受理経路へ接続して是正した（31形＋追加形が分離プロセス CPython と表示一致、拒否形は保持）。
- F17-TYPE-02（P3・回帰、CP0-4）：Union の bool 被演算子の正規化（True→1、False→0）を撤廃した。あわせて誤った期待値をピン留めしていた tests/fix91-a2-ph-pvcons-type.test.js:89 を実 CPython（分離プロセス実測）どおり 'typing.Union[int, str, True]' へ訂正した。
- F17-G04-01（P2）：popValContains の集合分岐で未確定要素との elemRelDet 走査を不在確定の前に行う形へ是正した。
- F17-G04-02（P2）：getElemsCw の発火条件へ要素内部の深部相関を追加し、cwSetMethod の受け手側も対称化した（67dee9b）。

### A2 フィニッシャー（検証検出分の是正）
- G04-02 隣接形の回帰：verify-a2 が検出した「update 構築担体の自己等値が土台 True → A2 固定形 False の誤値化」を、getCw の popVal 分岐と synthSetCw の深部解決で是正した。位置×順序×表面の組合せで是正を確認し、宣言形（G04-02 是正そのもの）を壊していないことも確認した。付随して `s2.add((x, 1))` 構築の自己等値（土台・A2 とも False、オラクル True）が同一機構で True へ改善した（土台誤値の改善として記録）。
- PVC-02 直接反復 sum：dictcomp 担体の直接反復（sum(dictcomp)、genexpr 経由、変数経由、変換・条件つき）が {0,1,2} を捏造していた形を、__cwDicts 担体のキー列を __cwWorldLists として構成し cwWorldAgg92 へ接続する形で是正した。ビュー経由の是正済み形と同型 sum の不変、直接表示・len の未確定保持を確認した。

### B（C#／R系）
- F17-FX-01（P2・回帰、CP0-3）：(object) キャスト後の ==／!= が valueEquals へ振り分けられ参照等値と反転していた形を、両辺の静的型が object の場合は参照等値へ分離する形で是正した。片側だけ object で相手が enum 型の形は実 csc どおり CS0019 で拒否する。FX 全265セルの遷移は11セルのみで全て悪→良、良→悪 0件（verify-b が独立再測で一致を確認）。
- F17-FX-02（P2）：Zip の第2シーケンス要素型が引けず IndexOf が参照同一性へ倒れる形を、第2引数の静的型から要素型を引く形で是正した。
- F17-FX-03（P3）：FX-02 と同根の引数照合の誤判定（CS1503 虚偽拒否）を是正した。
- F17-FX-04（P3）：異型 enum 間の ==／!= を CS0019 で拒否する形へ是正した（両側 object 化した異型は参照比較 False で合法のまま）。
- F17-XSEM-01／02（P2、CP0-6）：三項 null の降下を添字式内部（読み／書き）と複合代入右辺の三項内部へ拡張した。XSEM 格子814セルは差分0件で、D3 ピン10セルを含む受理モデルは全て存続した（verify-b が独立再実行で確認）。
- F17-R-01（P2）：formatC の big.mark=list("") に prettyNum と共通の免除判定（pnMarkListEmptyStrVal）を接続し、虚偽停止を是正した（実 R 4.3.3 と全形一致）。
- F17-R-02（P3）：prettyNum の decimal.mark list 形の文言を、宣言形（文字入力・他 mark 無指定・input.d.mark 無指定）に限り実 R の "comparison of these types is not implemented" へ是正した。数値入力形の "invalid 'decimal.mark' argument" は実 R 一致で保持した。

## §3 検証結果

### クラスタ別検証（固定形ごと）
- **verify-a1**（固定形 0817d0a／土台 cd5b10e）：独自拡張プローブ112形が固定形で **112/112 オラクル一致**（土台では77形が誤確定）。A1 プローブ66形の独立再実行で未確定→誤値化の遷移は **0件**。バッチ91 消費者表13行の到達25形は両ツリーともオラクル一致で保持を確認。CP0-1 消費者表37件の突合は取りこぼし0件（分類理由に2点の実測との差 → §6 送り R92-A1-2／R92-A1-3）。宣言範囲回帰なし。
- **verify-a2**（固定形 415be85／土台 cd5b10e）：DISP-01〜04、TYPE-01／02（独立31形が分離プロセス CPython と 31/31 一致、ピン訂正一致）、PVC-03、PYE-01、G04-01 は一致。ただし2件を検出した：(1) **G04-02 隣接形の誤値化**（update 構築担体の自己等値が土台 True → 固定形 False、オラクル全世界 True）→ A2 フィニッシャーが是正。(2) **PVC-02 直接反復 sum の捏造残余**（{0,1,2} 提示、オラクル {0,2}、両世代同一で回帰ではないが F17 の発火範囲内）→ A2 フィニッシャーが是正。DISP-01 残余1要素形と DISP-03 括弧サブ形については A2 の裁定（全世界 False が正解）に独立再測で同意した。A2 自レーン回帰2件（fix91-a1 の len 過大化、fix80-pyhash の計数形）の解消も確認した。
- **verify-b**（固定形 dbb2344／土台 cd5b10e）：FX 265セル遷移の独立再測で遷移11セル全て悪→良・良→悪0件（B 報告と完全一致）。実 csc オラクル再実測で R92-B-1／R92-B-3 の裏づけを確定（加えて (object)int 同士の同型を新規に確認）。XSEM 格子814セルは差分0件（対 F17 保存値・対土台とも）、D3 ピン10/10 存続、自前拡張6格納位置が全て実 csc CS0266 と一致。R は17形で実 R 4.3.3 と一致し、R-02 併用経路の虚偽受理化は0件。家族テスト合計461件 fail 0。

### 統合ツリー検証（フィニッシャー実施、測定 HEAD 2e77454）
- **消費者台帳**（verify-ledger）：410件全件新規再実行で **MATCH 359／UNK 48／DIFF 1／APP-ERROR 2**、基準（バッチ91 §5／F17 §6）と完全一致。対バッチ91・対 F16 とも分類変動0件・生出力変動0件。新規 DIFF（誤値）0件。行分類は **接続108／部分4（EQ-10／TR-04／MU-07／MU-08）／未接続0** で変動なし。バッチ92の是正コミットが測定ツリーに実在することを確認済みで、「変動なし」は是正表面が台帳410件のケース外にあるための実測結果である。DIFF 1件（V-TR04-10）は保持項目（表示プレースホルダ規約）で、実 CPython でオラクル値を再確認した。
- **4行列**（verify-matrix）：RG-1107 **1,164/1,166**（乖離は保持 H 家族2セル＝H-dict-get-identity／H-dict-in-identity で同一セル・同一値、値は一致）、RG-1108 **194/194**、歩行 **505/505**、伝播 **50/50**。破壊注入確認は4行列全てで「注入セルのみ検出→クリーン復帰」を確認した。期待値の変更なし。
- **C-11**（verify-c11）：全項目が基準値と完全一致（登録名 7,972／exact 5,149／到達 20／none 2,803／pool 2,823／res_real 1,738／stop_real 361／stop_notreal 678／res_notreal 19（gone=[]・fresh=[]）／skip 7／統合 res_real 1,756／F-02 30,223／E8 ピン 44,055／TPL_TOTAL 153）。出力 JSON 8件全て F17 保存値と md5 バイト一致。差分が生じた登録名はゼロ。

## §4 ゲート実測（統合ツリー、測定 HEAD f7f34ae）

- 両TZフルスイート（ファイル分割実行：テストファイル786件をバイト量で2分割＝各393ファイル、和集合が全集合と一致することを機械確認。各半分を監督付き単独実行）：**UTC 13,540件（pass 13,539／fail 0／skip 1）、Asia/Tokyo 13,540件（pass 13,539／fail 0／skip 1）** で両TZ完全一致。バッチ91比で +28件は fix92 系の新規テスト分（fix92-a1-hash 6＋fix92-a2-display-type 11＋fix92-a2-finisher 3＋fix92-b-cs-r 8）。
- skip 1件は adv-b4 r-data2（棚卸し実物ファイル `advanced-inventory/inventory-r.md` 未配置の環境での条件付きスキップ）。F17 ゲート（コピー環境）では同系が8件だったが、正本ツリー環境では1件であり、配置条件で 1〜8件の範囲で変動する裁定済みの系である。
- native-audit：**all_passed（356 checks）**。
- precache：統合形で再生成済み（f7f34ae）、`--check --format agent` = `[]`。
- ゲートで宣言範囲回帰は確定しなかった（検証レーンの検出2件はいずれもゲート前に A2 フィニッシャーが是正済み）。

## §5 台帳・行列・C-11（集約）

- 消費者台帳（112行）：**接続108／部分4（EQ-10／TR-04／MU-07／MU-08、いずれも精度残余のみ）／未接続0**。410件の分類・生出力ともバッチ91基準から変動0件（§3 参照）。
- 4行列：RG-1107 1,164/1,166（保持 H 家族2セルのみ）／RG-1108 194/194／歩行 505/505／伝播 50/50。破壊注入確認つき（§3 参照）。
- C-11：全項目差分ゼロ、出力 JSON 8件 md5 バイト一致（§3 参照）。
- 台帳：RG-1293〜RG-1302 を新設し、累計 **31,410件／1,302グループ**（RG-01〜RG-1302）。

## §6 F18送り（宣言範囲外の残差。全件、実測と列挙つき。「土台でも同じ」の主張には土台ツリーでの実測を添付した）

### B 系（測定 HEAD はクラスタB固定形 dbb2344、対照は土台 cd5b10e。verify-b が裏づけ済み）
1. **R92-B-1（FX／CP0-3 隣接）**：(object)DateTime／(object)decimal 同士の ==（配列既定要素・Zip 経由）がアプリ True／実 csc **False**。値は `__adv` を持たず advancedBinaryOp ゲート経由ではない別経路であり、FX-01 の宣言表面（enum）とは機構が異なる。土台でも True で両世代同一の既存分。verify-b の拡張で **(object)int 同士も同型**（固定形 True／実 csc False／土台 True）を確認し、同族として併記する。
2. **R92-B-2（R）**：prettyNum の decimal.mark=list 形の併用経路。実 R 4.3.3 の分離実測による列挙：(a) 文字入力＋big.mark=","＋list("") → 実 R は "'input.d.mark' has no characters" で停止、アプリは "invalid..." で停止（両者停止・文言差）。(b) 文字入力＋big.mark=","＋list(",") → 実 R は "1,234.5" を返す、アプリは停止（**虚偽拒否**）。(c) 文字入力＋input.d.mark=","＋list("") → 実 R は "1234.5" を返す、アプリは停止（**虚偽拒否**）。いずれも土台でも同一の既存分であり、R-02 の是正は宣言形に限定され併用経路の虚偽受理化は0件だった。
3. **R92-B-3（FX 隣接）**：Join の結果セレクタ第2仮引数も Zip と同型に型が引けず、`Array.IndexOf(new DayOfWeek[2], b)` がアプリ -1／実 csc **0**（実走で確認）。固定形・土台とも -1 で両世代同一の既存分。Join は本バッチの宣言表面外のため未是正。

### A1 系（測定は土台 cd5b10e と A1 固定形 0817d0a の対照。verify-a1 が裏づけ済み）
4. **R92-A1-1（HASH-01 の入力 UNK 2個形）**：実測した形 `{'k': [u, v]} == {'k': [v, u]}`（u, v は別々の入力 UNK）は土台・固定形とも未確定で、F17 が指摘した過剰確定を再現できなかった（verify-a1 でも同一結果）。F17 の指摘形（併存形ファズ D1 の生成形）と同形での再画定が必要。
5. **R92-A1-2（ABC ビューの values／keys 所属の誤確定）**：`5 in ChainMap({1: u}).values()` は **土台・固定形とも False の誤確定**（オラクル {False, True}）。さらに `5 in ChainMap({u: 1}).keys()` も **土台・固定形とも False の誤確定**（オラクル {False, True}）であり、消費者表 M-10 の対象外範囲は values だけでなく keys にも及ぶ。一方 items 所属・本体所属は両ツリーとも未確定で正常。
6. **R92-A1-3（list.index の未確定深部針）**：`[{1:(u,1)}].index({1:(5,1)})` は土台・固定形とも無条件に ValueError を提示する（オラクルは u=5 の世界で 0、それ以外で ValueError）。消費者表 C-4 の対象外理由「未確定深部要素でも誤値化しない」はこの形では成立せず、分類理由の再画定が必要。両世代同一の既存挙動であり A1 の回帰ではない。
7. **R92-A1-4（isdisjoint の __eq__ 計数）**：disjointIndet が先行する形（未確定深部要素を含む場合のみ）では探査歩行の __eq__ 計数を経由しない。値の正誤は verify-a1 の全形で一致を確認済みであり実害は未確認。HASH-COUNT 行列での突合が残る。

### A2 系（測定は土台 cd5b10e、A2 固定形 415be85、フィニッシャー是正後の3世代対照）
8. **R92-A2-1（DISP-03 括弧担体サブ形の分類相違）**：{frozenset(d): 1}／[frozenset(d)]／{1: frozenset(d)}／{frozenset(d)}（文字列担体）は、実 CPython 3.12.3 の世界列挙で ascii==repr が **全世界 False** であり、アプリの提示（全て False）も一致する（verify-a2 が独立再測で裏づけ）。F17 レーンの「虚偽 False」分類はハーネスのオラクル欄 null 由来とみられ、F18 では分類器側の再裁定を推奨する。アプリ変更は不要という測定結論。
9. **R92-A2-2（DISP-01 残余1要素形の分類境界）**：3要素集合を2回 pop（残余1要素）する形の ascii(d)==repr(d) は実 CPython 世界列挙で全世界 False であり、アプリの False はオラクルどおり（verify-a2 が同意）。欠陥形は残余2要素以上（4要素・2 pop で是正確認済み）。F18 の分類器が残余1要素形を欠陥として拾わないよう、残余要素数による境界を明記する。
10. **R92-A2-3（DISP-04 合成比較の精度残余、裏づけ未確定）**：A2 は「`f'{d!a:>30}'` と rjust／ljust／center 合成との等値比較は未確定（安全側）」と申告したが、verify-a2 の実測形では固定形で全て True（オラクル True）となり未確定にはならなかった。A2 申告に具体形の記載がないため、未確定になる形が別に存在するかは未確定として残す。値としてはオラクルどおりであり欠陥とはしない。
11. **R92-A2-4（入れ子 dictcomp のビュー消費者）**：`sum({k: v * 2 for k, v in dictcomp.items()}.values())` 合成は土台／A2 固定形／フィニッシャー是正後の全てで {0, 1, 2} を提示し、オラクル {0, 2} に対して値1を捏造する（3世代同一）。
12. **R92-A2-5（dictcomp 直接反復の sum 以外の消費者）**：`max(dictcomp)`・`min(dictcomp)`・`3 in dictcomp`・`[k for k in dictcomp]` の合成形は全世代 {0, 1, 2}（オラクル {0, 2}）。本バッチで接続されたのは直接反復の sum 経路のみ。
13. **R92-A2-6（sum の start 引数形）**：`sum(dictcomp, 10)` 合成は全世代 {0, 1, 2}（オラクル {0, 2}）。start 側の接続は従来どおり中継要素列のみで、__cwDicts 担体は未接続。
14. **R92-A2-7（集合等値の割当て内分岐）**：割当て内部の可能性集合の中で等値が割れる形は、相関 bool 符号化の対象外で素の未確定へ落ちる（安全側）。G04-02 の是正範囲外として記録する。
15. **R92-A2-8（観測：DISP-02 回帰テストの判別力）**：A2 の回帰テストはプレースホルダ担体を使っており、その担体では f文字列二重参照は土台でも True になる（判別力があるのは format 形のみ）。是正自体は F17 原形（数値担体＋区切り形）で効いていることを verify-a2 が確認済み。テスト強化は F18 候補とする。

## §7 記録系テスト再実行結果

- 記録コミット（7f6242d）の後に、記録系テスト全5ファイル（tests/fix67-docs.test.js、tests/muse-fix-batch4-docs.test.js、tests/muse-fix-batch9-docs.test.js、tests/muse-fix-batch10-records.test.js、tests/muse-fix-batch11-records.test.js）を両TZで再実行した：**UTC 35/35 pass、Asia/Tokyo 35/35 pass（fail 0）**。
- 内訳には PRG-H（PROGRESS.md 冒頭ヘッダと最新 bullet の一致）、PRG-5（最新 bullet のバッチ番号ピン＝92）、DEV-H1／DEV-H2（DEVELOPMENT.md 冒頭の RG 範囲終端＝台帳最大 RG-1302 との一致）、F67-1（到達点文面の追随）が含まれ、全て初回で合格した（バッチ87で起きた見出し追随漏れの再発なし）。
- 土台 cd5b10e からのコミット総数は **25本**（A1 8＋A2 7＋A2フィニッシャー 3＋B 4＋precache 1＋記録 1＋本追補 1）。
