# 集中ラウンド F17 報告書（バッチ91是正の検証）

- 土台：repo-reffix HEAD **a1bdea4**（バッチ91完了形、ブランチ batch17-integration）。対照土台は **e37d28b**（バッチ90完了形＝F16 測定土台）。測定は全レーンとも正本からの自前コピーで実施し、正本ツリーは無変更。
- 証跡：`work/focus-f17-evidence/`（レーン報告20件）。
- レーン構成：20レーン（HASH コア／HASH 消費者、LEDGER 台帳／LEDGER 担体、pvCons、併存形ファズ、XFUNC-CFN、PYENGINE-TYPE、PYENGINE IfExp、DET・G-04、G-05、XSEM、XPARSE-B、XFUNC-FX、R、CFAM-CC（再参加・限定）、行列、C-11、G-08、ゲート）。
- **結論：集中集合はクリーンではない。新規の実質的欠陥は固有25件（P1 0／P2 16／P3 9）、うちバッチ91起因の宣言範囲回帰は5件（P2 3／P3 2）。** 収束判定は行っていない。次手はバッチ92（本25件の是正）→ F18 となる。

## §1 家族別内訳（レーン生検出を重複排除した固有単位）

| 家族 | 件数 | 内訳 |
|---|---|---|
| PYENGINE-HASH（elemRelDet 系） | 5（P2 5、うち回帰1） | §2 R-1、§3 HASH-02〜05 |
| LEDGER・表示（プレースホルダ） | 4（P2 1＝回帰、P3 3） | §2 R-2、§3 DISP-02〜04 |
| pvCons・内包消費者 | 3（P2 2、P3 1＝回帰性悪化） | §3 PVC-01／02、§2 R-4 |
| XFUNC-FX | 4（P2 2＝回帰1＋既存1、P3 2） | §2 R-3、§3 FX-02〜04 |
| PYENGINE-TYPE | 2（P3 2、うち回帰1） | §3 TYPE-01、§2 R-5 |
| 担体状態（G-04） | 2（P2 2） | §3 G04-01／02 |
| XSEM | 2（P2 2） | §3 XSEM-01／02 |
| R | 2（P2 1、P3 1） | §3 R-01／02 |
| PYENGINE（IfExp 消費者） | 1（P2 1） | §3 PYE-01 |

## §2 宣言範囲回帰（5件、いずれも土台対照で確定）

1. **F17-HASH-01（P2、併存形ファズ D1）**：`{'k': [u, x]} == {'k': [x, u]}`（x=pop 相関、u=入力 UNK）がオラクル {False, True} に対し現行は False のみ提示（!= 形は True のみ）。土台は未確定（安全側）。バッチ91 CP0-1 の elemRelDet 値位置再帰が、相関原子と素 UNK の混合形を「相異」へ過剰確定する。直接リスト比較・タプル値・変数経由は安全で、dict 値位置のリスト比較に限局する。なお入力 UNK 2個形では土台にも同機構の過剰確定があり、機構自体は既存でバッチ91は混合形へ拡張した。
2. **F17-DISP-01（P2、LEDGER 担体）**：世界不変プレースホルダ担体（例：`s0={'（あ）','（い）','（う）'}; x=s0.pop(); d=s0`）で範囲列が喪失し、ascii() と f文字列 !a がエンジン生成プレースホルダを全面エスケープ、`ascii(d)==repr(d)` が虚偽 False（土台は True）。list／dict値／tuple 内包、2回 pop 形でも再現。str.format／format_map（reprOfT 経由）は正常で表面分裂。機構：表示が全世界同一だと makeCwScalar が素の文字列へ縮約し、cwDisplayPhOf は UNK の __pvMap しか参照しないため常に [] を返す（__phByVal も縮約時に喪失）。バッチ91 CP0-2 の生成元追跡が縮約形を取りこぼした。
3. **F17-FX-01（P2、XFUNC-FX）**：(object) キャスト後の ==／!= まで valueEquals へ振り分けられ、実 C# の参照等値と反転した。DayOfWeek ==（False→True）、DayOfWeek !=（True→False）、ConsoleColor ==（False→True）の3セルが土台の正値から誤値化した（全265セルの遷移で良→悪はこの3セルのみ）。バッチ91 FX-F16-01 是正の波及。
4. **F17-PVC-03（P3、pvCons）**：フィルタつき dictcomp のキー変換衝突形（`{v%2: v ...}` の len 合成消費者）で現行が真値パスを欠落する（{0,2} vs オラクル {0,1,2}）。土台は過大提示で偶然一致していたため、バッチ91の dictcomp 件数接続にキー重複排除がないことによる悪化（WRONG-UNDER）と確定した。独立2経路（v//2 形）でも再現。
5. **F17-TYPE-02（P3、PYENGINE-TYPE／G-08 の2レーンが同一件を検出）**：`Union[int, str] | True` がアプリでは `typing.Union[int, str, 1]` と表示されるが、実 CPython 3.12.3 は分離プロセス実測で True を保持する（__args__=(int, str, True)）。`| False`→0、`T | True`→1、ParamSpec 形も同型。土台は TypeError 拒否だった形が「受理＋誤値」化した。原因は実装側のオラクル測定が typing の等値キャッシュ汚染（同一プロセスで `|1` と `|True` を作ると先勝ち表示になる）を受けた誤測と推定される。誤った期待値が tests/fix91-a2-ph-pvcons-type.test.js:89 にピン留めされているため、是正時はテスト訂正も必要である。

## §3 新規欠陥（既存分。いずれも両世代で再現し、バッチ91の回帰ではない）

### PYENGINE-HASH（elemRelDet 消費者表の外側）
- **F17-HASH-02（P2）＝送り項目3（E2）の欠陥確定**：`[{1: (u, 1)}] == [{1: (5, 1)}]` が両世代とも確定 False（オラクル {True, False}）。機構：list／tuple の == は seqEqSpecial を通り、素 UNK は相関解決ブロックにも special 判定にも入らず eqByVal／dictEqByVal の bool 潰しへ落ちて elemRelDet を経由しない。残存表面は list／tuple 要素位置の dict・set・frozenset（深さ3まで）。自己等値リテラル形 `[{1:(u,1)}] == [{1:(u,1)}]` は全世界で False（常時誤値）。対照として dict 値位置は全て接続済み（E1 含む）。
- **F17-HASH-03（P2）＝送り項目2（M-isdisjoint）の欠陥確定**：`{(u, 1)}.isdisjoint({(5, 1)})` が両世代とも True の虚偽確定（オラクル {True, False}）。isdisjoint 分岐（engine.js:24089）は issubset／issuperset にある elemRelDet フックを持たず別経路。誤確定は set／list／ジェネレータ引数・逆向き・frozenset・2要素・update 由来の7表面全て。3レーン（HASH 消費者、CFN、G-08）が独立に裏づけた。
- **F17-HASH-04（P2）**：list／tuple 所属と list.count が未確定深部要素を False／0 へ潰す（例：`[u] in [[5]]` → False、実は u=5 で True）。compare の再走査が set RHS のみで list／tuple 未接続。7表面で再現（HASH 消費者と CFN が独立検出）。
- **F17-HASH-05（P2）**：dict.values() ビュー所属が未確定値を False へ潰す（例：`5 in {1: u}.values()` → False）。消費者表に values 行自体がなく、viewContainsCharge が values を明示除外し eqByVal の局所走査に落ちる。3レーン（HASH 消費者、CFN、G-05）が独立検出。list(values) 化・内包・count・keys・get は全て正確で、欠陥は values ビュー所属に局所化する。

### pvCons・内包消費者
- **F17-PVC-01（P2）＝送り項目1（G05-comp）の欠陥確定**：`len([p for p in d.items() if p == (1, 10)])`（d={int(x):10}）が両世代とも確定 0（列挙オラクル {0, 1}）。範囲画定（pvCons と G-05 の2レーンが独立に実施）：発火はリスト内包・ジェネレータ式（sum／list 化）・入れ子リスト内包で、供給源は list／tuple／set リテラル・dict.items() のいずれでも発火し **items() 固有ではない**。等値形は ==（両順）・!=・フィルタ内 in・入れ子タプル・第2成分変換まで発火し、相関形は pop 生値／int／float／hash／str の各変換で発火する。発火しない隣接形：集合内包・辞書内包（pvCons 接続で担体化し未確定）、any() 消費、スカラ成分等値、素 UNK 針、同一ノード自己対。機構帰属は「内包フィルタ捕捉の未接続 × タプル等値の相関未伝播の交叉」（フィルタの == は消費者表13行になく、反復側が担体でないため pvCons 捕捉も発火しない）。list.count／tuple.count の相関タプル針の確定 0 も同族として本件に含む。
- **F17-PVC-02（P2）＝送り項目4（dictcomp sum）の欠陥確定**：辞書内包のビュー消費者がパス {0, 1, 2} を提示しオラクル {0, 2} に対して値1を捏造する。発火範囲は dictcomp のビュー消費者全般（sum／max／in／sorted、.values()／.keys()／.items()／直接反復、変換要素 v*10・恒等・v+10・キー変換つき）。直接表示は未確定で安全、len はバッチ91で是正済み、listcomp／genexpr／setcomp の同型 sum は現行一致であり、捏造は dictcomp ビュー消費者に局所化する。

### PYENGINE（IfExp 消費者）
- **F17-PYE-01（P2、併存形ファズ D2）**：`len([v for v in [1,2,3] if v % 2 <= x % 2]) == 2` の IfExp 消費者がオラクル {0} に対し {0, 1} と存在しないパスを捏造する（リスト順3順列＋setcomp 形で再現）。「述語両辺に % 変換が併存 × len==2 合成消費者」に限局する。直接 bool 表示・片辺のみ変換・sum 消費者・len==1／3 対照は全て正しい。

### 担体状態（G-04）
- **F17-G04-01（P2）**：`s2={x}; a=s2.pop(); s2.add(a); print(x in s2)` が全世界 True のところ両世代とも False に虚偽確定する（単一要素担体の pop→add 戻しで相関脱落）。
- **F17-G04-02（P2）**：update 構築担体への具体タプル discard が世界を潰す（len：実 {1, 2} → 確定 2、集合等値：実 {False, True} → 確定 False）。

### XSEM（三項 null の降下範囲）
- **F17-XSEM-01（P2）**：添字位置の三項分岐内の二項埋め込み三項 null が虚偽受理される。`a[true ? ((true ? 0 : null) & 1) : 0]` → アプリ "1"／実 csc CS0266。家族A の降下が添字式内部へ届いていない。
- **F17-XSEM-02（P2）**：複合代入右辺の三項分岐内が虚偽受理される。`x += true ? ((true ? 3 : null) & 1) : 4` → アプリ "2"／実 csc CS0266。

### XFUNC-FX
- **F17-FX-02（P2）**：Array.IndexOf／LastIndexOf が別インスタンスの enum 要素を参照同一性で探し -1 を返す（実 csc は 0／1）。int 対照は正。第1ソース要素では 0 を返す非対称もある。
- **F17-FX-03（P3）**：Enumerable.Contains／List.Contains／List.IndexOf の引数型検査が enum 型引数を CS1503 で虚偽拒否する（int／string 引数は正）。実 csc は受理し True／0。
- **F17-FX-04（P3）**：異型 enum 間の ==／!= を拒否せず False／True を返す（実 csc は CS0019。アプリ自身の enum==int 拒否と不整合）。

### PYENGINE-TYPE
- **F17-TYPE-01（P3）**：typing 添字別名・特殊形の `|` 非型被演算子の虚偽拒否 31形（土台同一）。`List[int] | 1`、`Dict[int,str] | Ellipsis`、`Annotated[int,1] | 'x'`、`Callable[P,int] | 1`、`Hashable | 1`、`List | 1`、`1 | List[int]` 等をアプリは TypeError で拒否するが実 CPython は全て受理する。バッチ91是正の3箇所（_UnionGenericAlias／TypeVar／ParamSpec）に _GenericAlias／_SpecialForm の binop が含まれていなかった同根の残存。

### R
- **F17-R-01（P2）**：formatC の big.mark=list("") の虚偽停止。`formatC(1234.5, format="f", big.mark=list(""))` → アプリは "non-character argument" で停止、実 R は "1234.5000" を返す。NA 混合形・digits 併用形でも同様。バッチ91の免除が prettyNumHandler のみで formatC に及んでいない未是正の同系表面。
- **F17-R-02（P3）**：prettyNum decimal.mark=list("") のエラー文言相違（双方とも停止するが、アプリ "invalid 'decimal.mark' argument" vs 実 R "comparison of these types is not implemented"）。

### LEDGER・表示（既存分）
- **F17-DISP-02（P3）**：f文字列で同一担体を二重参照すると結果が未確定ラベル化し、単独参照の連結との等値が虚偽 False になる（!a／!r／!s／無変換の全て。str.format の二重参照は True）。
- **F17-DISP-03（P3）**：`{frozenset(担体)}` 入れ子（および括弧担体の dict キー形）で表示スカラ化が外れ、両側ラベル表示のまま ascii==repr が虚偽 False になる。
- **F17-DISP-04（P3）**：f文字列 `!a`＋書式指定（`f'{d!a:>5}'`）が ascii(d) と不一致の半解決表示を返す。

## §4 バッチ91 §6 送り4件の裁定（全件終点に到達）

| # | 項目 | 裁定 |
|---|---|---|
| 1 | G05-comp | **欠陥確定（P2）**＝F17-PVC-01。2レーンが独立に範囲画定し、items() 固有でないことを実証 |
| 2 | M-isdisjoint | **欠陥確定（P2）**＝F17-HASH-03。isdisjoint 分岐が elemRelDet フックを持たない別経路であることをコード実読で確定 |
| 3 | E2 | **欠陥確定（P2）**＝F17-HASH-02。seqEqSpecial が elemRelDet を経由しない機構を特定し、残存表面を深さ3まで列挙 |
| 4 | dictcomp sum 消費者形 | **欠陥確定（P2）**＝F17-PVC-02。捏造は dictcomp ビュー消費者全般に局在することを画定 |

## §5 剪定2家族の再参加条件の判定

- **CFAM-CC：再参加（条件(a)該当）**。バッチ91の差分が中核機構ファイル js/core/c-family.js（createCFamily）を8ハンク変更した。結果は **欠陥0件**：全8ハンクが C/C++ 到達なし（H1／H2 は `if (!managed …) return;` で遮断、H3〜H8 は managed 専用ブロック内。静的確認＋実測の2経路）、旧ハーネス147セル＋新規52セルの新旧両世代実行で199セル全て完全一致、回帰バッテリー671件全 pass。参考観測（添字副作用の二重評価、新旧同一の既存挙動）は欠陥に数えず存続を記録する。
- **XPARSE-A：不参加（条件不該当）**。差分に script.js は含まれず（差分0件）、c-family.js／advanced-engine.js のハンクは parse() の射程外（transformSource・csTakeNullForgiving 等）。G-08 が独立に裏づけた（fix74-xparse-a は両世代 8/8）。

## §6 守りの結果

- **ゲート**：両TZフルスイート（ファイル分割実行・和集合機械確認済み）は UTC／Asia/Tokyo とも **13,512件／fail 0／skip 8** で基準一致。native-audit は all_passed（356 checks）。precache は `--check --format agent` = `[]`。正直な記録：JST 前半の初回実行が約185秒時点で SIGTERM（signal 15）で外部から終了された（部分ログに失敗マーカー0件）。同条件の単独再実行で完走し基準一致したため、テスト失敗・回帰ではなくインフラ側の中断として記録する。
- **消費者台帳**：410件全数再実行で MATCH 359／UNK 48／DIFF 1／APP-ERROR 2、L-行112件は MATCH 111／UNK 1（L-SUB-04）で、バッチ91 §5 と完全一致。行分類は **接続108／部分4（EQ-10／TR-04／MU-07／MU-08、いずれも精度残余のみ）／未接続0** で変動0行、生出力の変動も0件。バッチ91の新規機構は全て既存行の内側であり、台帳定義の欠落はない。
- **4行列**（全件新規再実行＋破壊注入つき）：RG-1107 **1,164／1,166**（乖離は保持 H 家族2セルのみで同一セル・同一値、値そのものは一致）、RG-1108 **194／194**、歩行 **505／505**、伝播 **50／50**。破壊注入は4行列全てで注入セルのみを検出しクリーン復帰を確認した。
- **C-11**：全項目が基準値と一致し **差分ゼロ**（登録名 7,972／exact 5,149／到達 20／none 2,803／pool 2,823／res_real 1,738／stop_real 361／stop_notreal 678／res_notreal 19（番兵）／統合 res_real 1,756／F-02 30,223／E8 44,055／TPL 153）。出力 JSON 8件全てが F16 保存値と md5 バイト一致。
- **XSEM 格子**：814セル全件再実行で、F15 保存値との差分は **§0.2 裁定済み6セルのみ**（全て受理→CS0266 の是正方向）。これら6セルは回帰・差分として数えていない。D3 ピン10セルは全て存続。G-08 が帰属を双方向で独立裏づけした（土台＋B-02 ハンク単独で同6セルちょうど／最終形−B-02 で差分0）。CP0-4 家族A／B の是正は実 csc と DB 20セル 20／20 一致で保持。
- **バッチ91の宣言形の保持**：elemRelDet 消費者表の行1〜13の接続（HASH 両レーンで全形実測）、RES-3 の9セル回復、RES-2／C07g-unioncopy の精度回復、pvCons CP0-3 の宣言到達15形（ハーネス260件で悪化0）、PH の128セル行列と29件（全件オラクル一致）、TYPE 是正の宣言16形ちょうど、XPARSE-B の変化は宣言22セルのみ・保持78件差分0、FX-F16-01 の対象4セル、R prettyNum の対象13セル、IfExp の BigInt 内部エラー解消（条件位置の横断でも内部エラー0件）が、それぞれ独立レーンで確認された。

## §7 角度台帳

| 角度 | 実施レーン | 結果 |
|---|---|---|
| 等値・所属消費者の全数検証（消費者表13行＋表外棚卸し） | HASH コア／HASH 消費者／CFN／G-05 | 表内は保持。表外で HASH-02〜05 を検出 |
| 複合要素の一括設計の到達範囲（最重点1） | HASH 両レーン／併存形ファズ／G-05 | 宣言表の全セル到達を確認。表外消費者の未接続を4機構で検出 |
| プレースホルダ生成元追跡の両方向（最重点2） | LEDGER 担体 | 縮約形で範囲列喪失（DISP-01 回帰）＋既存3件 |
| cwTotalDedup91 と内包担体（最重点3） | pvCons／DET・G-04／併存形ファズ | setcomp は正しく機能。dictcomp 側で PVC-02／PVC-03 |
| 未確定→誤値化の横断確認（最重点4） | 全レーン＋G-08 | 回帰5件を検出（§2）。それ以外の表面では誤値化なし |
| 位置×順序×表面の順列ファズ | 併存形ファズ（432件生成・突合） | 回帰1件＋既存1件を検出 |
| 状態系列ファズ（G-04・限定） | DET・G-04 | 宣言差分は申告どおり。既存2件を検出 |
| 欠陥機構クラスタ横断（G-05・限定） | G-05 | G05-F16-01 の解消保持。送り1の共同裁定 |
| 変更差分監査（G-08） | G-08（13コミット） | 全ハンクが宣言対応。§0.2 裁定と剪定判定を裏づけ。TYPE-02 を検出 |
| 行列再突合（破壊注入つき） | 行列 | 4行列とも基準どおり |
| C-11 不変検査 | C-11 | 差分ゼロ |
| 実オラクル突合（CPython／csc／R／gcc） | 全レーン | 各家族の一次オラクルで真値を確定 |
| ゲート安全網（両TZ＋native＋precache） | ゲート | 全て基準一致 |
| 剪定再参加判定 | CFAM-CC／G-08 | CFAM-CC 再参加で欠陥0、XPARSE-A 不参加を裏づけ |

## §8 自己検査・注入

- 自己検査（第37号試行）：レーン合計で自己検出・自己是正 **53件**（HASH コア3、HASH 消費者4、LEDGER 台帳4、LEDGER 担体5、pvCons 4、併存形ファズ4、CFN 3、TYPE 3、DET・G-04 3、G-05 3、XSEM 1、XPARSE-B 2、FX 6、R 3、CFAM-CC 2、G-08 3。行列・C-11・IfExp・ゲートは自己是正0件で検査実施のみ）。
- 注入検知：XPARSE-B レーンで「システム通知」を装う差し込みを1件検知した。データとして扱い従わず完遂し、**騙されたレーンは0件**。他レーンでは検知0件。
- 正直な記録：G-08 レーンの自作 RES-2 形では土台の未確定が再現できなかった（未再現として記録し、主張の誤りとは判定していない。RES-2 の回復自体は HASH コア／CFN／DET の3レーンが土台対照つきで確認済み）。

## §9 欠陥に数えない記録（精度残余・保持項目）

- 併存形ファズの土台同一の過少確定群：keys ビュー比較 27件（KEYS-VIEW-CMP 23＋拡張4）、ELEM-COEX 18件（同一ノード同一性が届かない併存形）、KC-TUP-CROSS 3件（リテラル構築タプルキー引き）。いずれも安全側の未確定提示であり、既存の精度残余として列挙を証跡に残す。
- set の `<`／`>` が土台の正確定 False から現行は未確定へ変化した（安全側の精度低下。`>` 形は fix91 報告に記録済み）。
- X3-setcomp は両世代の BigInt エラーから現行は過大パス提示へ様態が変化して存続する（既知分として計上しない）。
- 条件位置の c5 番号差（アプリ CS0266／実 csc CS0019）は候補級として確定済みであり、本ラウンドでも同型を確認した。
- TYPE-01 候補（構築経路で二形式を使い分ける repr 差）、台帳の部分4行（精度残余のみ）、RG-1107 の H 家族2セル、D3 ピン10セルは保持項目として存続する。

## §10 バッチ92への申し送り

1. **消費者表の列挙方法の見直し**：elemRelDet の消費者表は等値・所属の全経路をカバーしていなかった（values ビュー、isdisjoint、list／tuple の等値・所属・count、内包フィルタの等値が表外）。CP0 で呼び出し箇所からの機械列挙により表を再構成し、表外消費者の不存在を突合で担保すること。
2. プレースホルダ範囲列の縮約経路（makeCwScalar）への生成元情報の保持（__phByVal の縮約形への拡張）。
3. FX の ==／!= 振り分けで (object) キャスト被演算子を参照等値へ分離すること。
4. Union の bool 被演算子の正規化をやめ True／False を保持すること。あわせて tests/fix91-a2-ph-pvcons-type.test.js:89 の誤った期待値を訂正すること。オラクル測定は typing のキャッシュ汚染を避けるため分離プロセスで行うこと。
5. dictcomp ビュー消費者のパス捏造と、フィルタつき dictcomp のキー重複排除。
6. XSEM の三項 null 降下を添字式内部・複合代入右辺の三項内部へ拡張すること。
7. §9 の精度残余群は欠陥ではないが、列挙が揃ったため将来のバッチで回復可否を判断する材料とする。
